// Shared by the extension page and service worker. Each mutation has a durable
// intent before it reaches Chrome. A stopped worker can resume from that intent.
function createOrganizerStore(api, storage) {
  const retention = 30 * 86400000;
  const locked = node => !!(node.managed || node.unmodifiable || node.folderType === 'managed');
  const normalize = name => name.trim().normalize('NFC').toLowerCase();
  class Skip extends Error {}
  function writable(node) {
    if (!node) throw new Skip('missing');
    if (locked(node)) throw new Skip('managed');
    return node;
  }
  function folder(node) {
    writable(node);
    if (node.url || !node.parentId) throw new Skip('invalid');
    return node;
  }
  function root(node) {
    folder(node);
    if (node.parentId !== '0') throw new Skip('invalid');
    return node;
  }
  function same(node, item) {
    return node && node.id === item.id && node.title === item.title && node.url === item.url;
  }
  async function snapshot() {
    const nodes = new Map();
    function visit(children, parent) {
      children.forEach((node, index) => {
        const row = {
          id: node.id, title: node.title, url: node.url, folderType: node.folderType,
          parentId: parent?.id, index, managed: parent?.managed || locked(node),
          childIds: node.children?.map(child => child.id) || [],
        };
        nodes.set(row.id, row);
        if (node.children) visit(node.children, row);
      });
    }
    visit(await api.getTree());
    return nodes;
  }
  function location(nodes, node) {
    const path = [];
    while (folder(node).parentId !== '0') {
      path.unshift(node.title);
      node = nodes.get(node.parentId);
    }
    return { path, rootId: root(node).id };
  }
  async function verify(expected) {
    const [current] = await api.get(expected.id);
    if (!same(writable(current), expected) || current.parentId !== expected.parentId) throw new Skip('stale');
    return current;
  }
  async function currentIndex(node, from) {
    const current = await verify(node);
    const index = current.index ?? from.childIds.indexOf(node.id);
    if (from.childIds[index] !== node.id) throw new Skip('stale');
    return index;
  }
  async function validateMove(nodes, node, from, to) {
    const ancestors = new Set();
    for (let dir of [from, to]) {
      while (dir && dir.id !== '0' && !ancestors.has(dir)) {
        ancestors.add(dir);
        dir = nodes.get(dir.parentId);
      }
    }
    // Check every visible name in the approved paths; an unchanged immediate
    // parent ID alone doesn't detect a folder being moved or renamed elsewhere.
    const [index] = await Promise.all([currentIndex(node, from), ...Array.from(ancestors, verify)]);
    return index;
  }

  // Keep the per-item write small. Flush at most 32 receipts at a time into
  // history, clearing the journal in the same storage.set operation.
  async function commit(history, log) {
    const batch = history.find(b => b.id === log.id) || { id: log.id, at: log.at, source: log.source, moved: [], created: [] };
    const undone = new Set(log.restored);
    const merged = {
      ...batch, created: batch.created.concat(log.created),
      moved: batch.moved.filter(row => !undone.has(row.id)).concat(log.moved),
    };
    // Preserve insertion order when several jobs share the same millisecond.
    const next = history.slice();
    const i = history.indexOf(batch);
    if (i >= 0 && !merged.moved.length) next.splice(i, 1);
    else if (i >= 0) next[i] = merged;
    else if (merged.moved.length) next.unshift(merged);
    await storage.set({ organizerHistory: next, organizerJournal: null });
    return next;
  }
  async function read() {
    const [saved, pending] = await Promise.all([storage.get('organizerHistory'), storage.get('organizerJournal')]);
    const cutoff = Date.now() - retention;
    const records = saved.organizerHistory || [];
    const history = records.filter(b => b.at > cutoff);
    const log = pending.organizerJournal;
    if (log?.at > cutoff) {
      // Only the last operation can be in doubt. Never repeat a mutation on recovery.
      const { op, row } = log.pending;
      const nodes = await snapshot();
      if (op === 'create') {
        const matches = [...nodes.values()].filter(n => !n.url && n.parentId === row.parentId && n.title === row.title);
        if (matches.length === 1) log.created.push({ ...row, id: matches[0].id });
      } else {
        const live = nodes.get(row.id);
        if (same(live, row)) {
          if (op === 'move' && live.parentId === row.targetId) log.moved.push(row);
          if (op === 'undo' && live.parentId === row.parentId) log.restored.push(row.id);
        }
      }
      return commit(history, log);
    }
    if (log || records.length !== history.length) await storage.set({ organizerHistory: history, organizerJournal: null });
    return history;
  }

  async function destination(nodes, entry, node, from, checkpoint, onCreate) {
    let parent = root(nodes.get(entry.rootId));
    const path = entry.path;
    if (!Array.isArray(path) || !path.length || path.length > 4 ||
        path.some(name => typeof name !== 'string' || !name.trim() || /[\x00-\x1f\x7f]/.test(name))) throw new Skip('invalid');
    for (const name of path) {
      const title = name.trim(), key = normalize(title);
      const match = n => !n.url && normalize(n.title) === key;
      const matches = parent.childIds.map(id => nodes.get(id)).filter(match);
      if (matches.length > 1) throw new Skip('ambiguous');
      if (matches.length) {
        parent = folder(matches[0]);
        continue;
      }
      const details = { parentId: parent.id, title };
      // A folder created elsewhere since this batch began requires a fresh plan.
      const children = api.getChildren ? await api.getChildren(parent.id)
        : [...(await snapshot()).values()].filter(n => n.parentId === parent.id);
      if (children.some(match)) throw new Skip('stale');
      await checkpoint('create', details);
      await validateMove(nodes, node, from, parent);
      const result = await api.create(details);
      const receipt = { ...details, id: result.id };
      onCreate(receipt);
      parent.childIds.push(result.id);
      parent = { ...receipt, childIds: [] };
      nodes.set(parent.id, parent);
    }
    return parent;
  }

  async function run({ entries, source, batchId, ids, progress }) {
    const reversing = !entries;
    let history = await read();
    const prior = history.find(b => b.id === batchId);
    if (reversing && !prior) return { restored: [], skipped: [] };
    const selection = ids == null ? null : new Set(typeof ids === 'string' ? [ids] : ids);
    const plan = reversing ? prior.moved.filter(row => !selection || selection.has(row.id)).sort((a, b) => a.index - b.index) : entries;
    const nodes = await snapshot();
    const moved = [], restored = [], skipped = [], created = [], seen = new Set();
    const at = prior?.at ?? Date.now();
    const id = prior?.id ?? globalThis.crypto?.randomUUID?.() ?? at + '-' + Math.random();
    const log = { id, at, source: prior?.source ?? source, moved: [], restored: [], created: [] };
    const onCreate = receipt => { created.push(receipt); log.created.push(receipt); };
    let failed = false, dirty = false;
    async function flush() {
      if (!dirty) return;
      history = await commit(history, log);
      log.moved = []; log.restored = []; log.created = [];
      dirty = false;
    }
    async function checkpoint(op, row) {
      try {
        if (log.moved.length + log.restored.length >= 32) await flush();
        await storage.set({ organizerJournal: { ...log, moved: log.moved.slice(), created: log.created.slice(),
          restored: log.restored.slice(), pending: { op, row } } });
        dirty = true;
      } catch {
        failed = true;
        throw new Skip('storage');
      }
    }
    for (const [i, entry] of plan.entries()) {
      try {
        if (failed) throw new Skip('storage');
        if (!entry.id || !entry.parentId || !entry.url || typeof entry.title !== 'string') throw new Skip('invalid');
        if (seen.has(entry.id)) throw new Skip('duplicate');
        seen.add(entry.id);
        const node = writable(nodes.get(entry.id));
        if (!same(node, entry) || node.parentId !== (reversing ? entry.targetId : entry.parentId)) throw new Skip('stale');
        const from = folder(nodes.get(node.parentId));
        const original = location(nodes, from);
        const expectedPath = reversing ? entry.path : entry.oldPath;
        if (expectedPath != null && JSON.stringify(original.path) !== JSON.stringify(expectedPath)) throw new Skip('stale');
        if (!reversing && entry.oldRootId != null && entry.oldRootId !== original.rootId) throw new Skip('stale');
        const to = reversing ? folder(nodes.get(entry.parentId))
          : await destination(nodes, entry, node, from, checkpoint, onCreate);
        if (from.id === to.id) throw new Skip('same');
        const target = location(nodes, to);
        const receipt = reversing ? entry : {
          id: node.id, title: node.title, url: node.url, parentId: from.id, index: node.index,
          oldPath: original.path, oldRootId: original.rootId, targetId: to.id, ...target,
        };
        let insert = to.childIds.length;
        if (reversing) {
          if (!Number.isInteger(entry.index) || entry.index < 0 || target.rootId !== entry.oldRootId ||
              original.rootId !== entry.rootId || JSON.stringify(target.path) !== JSON.stringify(entry.oldPath)) throw new Skip('stale');
          // Partial undo: earlier siblings that are still away don't occupy a slot yet.
          const absent = prior.moved.filter(s => s.parentId === to.id && s.index < entry.index &&
            nodes.get(s.id)?.parentId !== to.id).length;
          insert = Math.min(insert, Math.max(0, entry.index - absent));
        }
        await checkpoint(reversing ? 'undo' : 'move', receipt);
        const index = await validateMove(nodes, node, from, to);
        await api.move(node.id, reversing ? { parentId: to.id, index: insert } : { parentId: to.id });
        from.childIds.splice(index, 1);
        to.childIds.splice(insert, 0, node.id);
        node.parentId = to.id;
        if (reversing) { restored.push(receipt); log.restored.push(node.id); }
        else { moved.push(receipt); log.moved.push(receipt); }
      } catch (error) {
        skipped.push({ id: entry.id, reason: error instanceof Skip ? error.message : 'failed' });
      }
      try { await progress?.(i + 1, plan.length); } catch { /* The journal is independent of the view. */ }
    }
    try { await flush(); } catch { /* Last durable checkpoint will reconcile on the next read. */ }
    return reversing ? { restored, skipped } : { batchId: id, moved, skipped, created };
  }

  function exclusive(task) {
    const locks = globalThis.navigator?.locks;
    if (locks) return locks.request('nookmark-organizer-store', task);
    const previous = createOrganizerStore.pending;
    const result = (async () => {
      try { await previous; } catch { /* A previous failure must not poison later requests. */ }
      return task();
    })();
    createOrganizerStore.pending = result;
    return result;
  }
  return {
    history: () => exclusive(read),
    apply(entries, progress, source = 'manual') {
      const plan = entries.map(e => ({ ...e, path: Array.isArray(e?.path) && e.path.slice(),
        oldPath: Array.isArray(e?.oldPath) ? e.oldPath.slice() : e?.oldPath }));
      return exclusive(() => run({ entries: plan, source, progress }));
    },
    undo: (batchId, ids, progress) => exclusive(() => run({ batchId, ids, progress })),
  };
}
