importScripts('organize-shared.js', 'organize-client.js', 'organize-store.js');

// Alarm delivery and new tabs can race. Keep jobs in local storage across worker
// restarts, and serialize short queue updates separately from the slow AI call.
(() => {
  const { bookmarks, alarms, runtime, storage } = chrome;
  const local = storage.local;
  const alarmName = 'organizer:pending';
  const grace = 30_000, maxAttempts = 3, burst = 8;
  const locked = fn => navigator.locks.request('nookmark-new-bookmark-queue', fn);
  const digest = async value => {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
  };
  const signature = node => digest([node.id, node.parentId, node.title, node.url]);
  const provider = config => digest([config.baseUrl, config.model, config.apiKey, config.lang]);
  const notice = (kind, records = [], batchId) => ({
    key: crypto.randomUUID(), at: Date.now(), kind, records, ...(batchId ? { batchId } : {}),
  });
  // Only the current fetch has transient state. A lost worker leaves a timed retry.
  let inFlight, importing = false;

  async function schedule(state) {
    if (!state.jobs.length) return;
    const due = Math.min(...state.jobs.map(job => job.due));
    const when = Math.max(due, state.importUntil || 0, Date.now() + grace);
    const existing = await alarms.get(alarmName);
    if (!existing || existing.scheduledTime <= Date.now() || existing.scheduledTime > when) {
      await alarms.create(alarmName, { when });
    }
  }

  async function update(edit) {
    return locked(async () => {
      const { organizerPending: stored } = await local.get('organizerPending');
      const state = stored || { jobs: [] };
      const messages = [];
      const result = await edit(state, messages);
      if (result === false) return;
      const patch = { organizerPending: state };
      if (messages.length) {
        const { organizerInbox = [] } = await local.get('organizerInbox');
        patch.organizerInbox = [...messages, ...organizerInbox].slice(0, 80);
      }
      await schedule(state);
      await local.set(patch);
      return result;
    });
  }

  async function dismiss(keys, ids) {
    if (!Array.isArray(keys) || (ids !== undefined && !Array.isArray(ids))) return;
    await locked(async () => {
      const { organizerInbox = [] } = await local.get('organizerInbox');
      const next = [];
      for (const entry of organizerInbox) {
        if (!keys.includes(entry.key)) next.push(entry);
        else if (ids) {
          const records = entry.records.filter(row => !ids.includes(row.id));
          if (records.length) next.push({ ...entry, records });
        }
      }
      await local.set({ organizerInbox: next });
    });
  }

  async function enqueue(id, node) {
    if (importing || node.unmodifiable || !organizerEligible(node.url)) return;
    const now = Date.now();
    // A sync or restore can emit onCreated for an older bookmark.
    if (Number.isFinite(node.dateAdded) && node.dateAdded < now - grace) return;
    await update(async state => {
      if (state.importUntil > now) return false;
      if (state.restored?.some(item => item.id === id && item.until > now)) return false;
      const config = await organizerConfig(local);
      if (config?.automatic !== true) return false;
      // Some importers emit ordinary creates. Suppress the entire burst, including
      // any entries already waiting for the edit grace period to elapse.
      if (state.quietUntil > now || state.jobs.filter(job => now - job.at < grace).length >= burst) {
        state.jobs = state.jobs.filter(job => now - job.at >= grace);
        state.quietUntil = now + grace;
        return;
      }
      if (state.jobs.some(job => job.id === id)) return false;
      state.jobs.push({
        id, at: now, due: now + grace, attempts: 0, key: crypto.randomUUID(),
        fingerprint: await signature(node), provider: await provider(config),
      });
    });
  }

  function cancel(id) {
    return update(state => {
      if (!state.jobs.some(job => job.id === id)) return false;
      state.jobs = state.jobs.filter(job => job.id !== id);
    });
  }

  // Undo re-creates the bookmark. Its onCreated event can arrive before or
  // after the new tab reports the new ID, including across a worker restart.
  function markRestored(id) {
    if (typeof id !== 'string' || !id) return;
    return update(state => {
      const now = Date.now();
      state.jobs = state.jobs.filter(job => job.id !== id);
      state.restored = (state.restored || []).filter(item => item.until > now && item.id !== id);
      state.restored.push({ id, until: now + grace });
    });
  }

  async function claim(config) {
    return update(async (state, messages) => {
      if (!state.jobs.length) return false;
      if (config?.automatic !== true) { state.jobs = []; return; }
      const now = Date.now(), identity = await provider(config);
      if (state.importUntil > now) return;
      state.jobs = state.jobs.filter(job => job.provider === identity && now - job.at < 86400000);
      if (state.jobs.some(job => job.due <= now && job.attempts >= maxAttempts)) {
        messages.push(notice('error'));
        state.jobs = state.jobs.filter(job => job.due > now || job.attempts < maxAttempts);
      }
      const ready = state.jobs.filter(job => job.due <= now).slice(0, burst);
      for (const job of ready) {
        job.due = now + 60_000 * 2 ** job.attempts;
        job.attempts++;
      }
      return ready;
    });
  }

  async function live(jobs) {
    const tree = await organizerSnapshot(bookmarks);
    const byId = new Map(tree.records.map(row => [row.id, row]));
    const data = await locked(async () => {
      const config = await organizerConfig(local);
      const { organizerPending } = await local.get('organizerPending');
      if (config?.automatic !== true || !organizerPending || organizerPending.importUntil > Date.now()) return;
      return { identity: await provider(config), queued: new Set(organizerPending.jobs.map(job => job.key)) };
    });
    const records = [];
    for (const job of jobs) {
      const row = byId.get(job.id);
      if (row && data?.queued.has(job.key) && data.identity === job.provider &&
          await signature(row) === job.fingerprint) records.push(row);
    }
    return { tree, records };
  }

  async function complete(jobs, messages = [], retry = false) {
    const keys = new Set(jobs.map(job => job.key));
    await update((state, out) => {
      let exhausted = false;
      state.jobs = state.jobs.filter(job => {
        if (!keys.has(job.key)) return true;
        if (retry && job.attempts < maxAttempts) return true;
        if (retry) exhausted = true;
        return false;
      });
      if (exhausted) out.push(notice('error'));
      out.push(...messages);
    });
  }

  async function classifyRoot(config, jobs, root, signal, before) {
    before ??= await live(jobs);
    const rows = before.records.filter(row => row.rootId === root);
    if (!rows.length || signal.aborted) return complete(jobs);
    const folders = before.tree.foldersByRoot?.[root] ?? before.tree.folders;
    const plan = await organizerPlan(config, rows, folders, signal);
    const fresh = await live(jobs);
    const proposals = new Map(plan.map(item => [item.id, item]));
    const review = [], moves = [], messages = [];
    for (const row of fresh.records) {
      const original = rows.find(x => x.id === row.id);
      const prediction = proposals.get(row.id);
      if (!original || row.rootId !== root || JSON.stringify(row.path) !== JSON.stringify(original.path)) continue;
      if (prediction?.path?.length && JSON.stringify(prediction.path) === JSON.stringify(row.path)) continue;
      const { path: suggested, confidence, reason } = prediction ?? { path: [], confidence: 0, reason: '' };
      const dest = suggested.length && Number.isFinite(confidence) && confidence >= 0.90 && confidence <= 1 ? moves : review;
      dest.push({ ...row, suggested, confidence, reason });
    }
    if (signal.aborted) return complete(jobs);
    if (review.length) messages.push(notice('review', review));
    if (moves.length) {
      // The store revalidates at write time and owns undo history. Never retry a
      // partial write as a new prediction, even when a provider would return it.
      try {
        const entries = moves.map(row => ({ ...row, path: row.suggested, oldPath: row.path, oldRootId: row.rootId }));
        const result = await createOrganizerStore(bookmarks, local).apply(entries, undefined, 'auto');
        const moved = moves.filter(row => result.moved.some(done => done.id === row.id));
        if (moved.length) messages.push(notice('auto', moved, result.batchId));
        if (result.skipped.length) messages.push(notice('error'));
      } catch { messages.push(notice('error')); }
    }
    await complete(jobs, messages);
  }

  async function processQueue() {
    await navigator.locks.request('nookmark-new-bookmark-scan', { ifAvailable: true }, async lock => {
      if (!lock) return;
      const config = await organizerConfig(local);
      const jobs = await claim(config);
      if (!jobs?.length) return;
      const controller = new AbortController();
      inFlight = controller;
      try {
        const snapshot = await live(jobs);
        const byId = new Map(snapshot.records.map(row => [row.id, row.rootId]));
        const stale = jobs.filter(job => !byId.has(job.id));
        if (stale.length) await complete(stale);
        // Reuse the first snapshot unless another group was processed in between.
        let first = !stale.length;
        for (const root of new Set(byId.values())) {
          const batch = jobs.filter(job => byId.get(job.id) === root);
          try { await classifyRoot(config, batch, root, controller.signal, first ? snapshot : null); }
          catch { await complete(batch, [], true); }
          first = false;
        }
      } finally { inFlight = null; }
    });
  }

  function stop() {
    inFlight?.abort();
    return update(state => { state.jobs = []; });
  }
  // Register synchronously, before the first extension event arrives.
  bookmarks.onCreated.addListener(enqueue);
  bookmarks.onChanged.addListener(cancel);
  bookmarks.onMoved.addListener(cancel);
  bookmarks.onRemoved.addListener(cancel);
  bookmarks.onImportBegan.addListener(() => {
    importing = true;
    return update(state => { state.importUntil = Date.now() + 3600000; });
  });
  bookmarks.onImportEnded.addListener(() => {
    importing = false;
    return update(state => { state.importUntil = 0; });
  });
  storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.organizerSettings) return stop();
  });
  chrome.permissions.onRemoved.addListener(stop);
  alarms.onAlarm.addListener(alarm => { if (alarm.name === alarmName) return processQueue(); });
  runtime.onStartup.addListener(processQueue);
  runtime.onInstalled.addListener(processQueue);
  runtime.onMessage.addListener((message, sender, send) => {
    if (sender.id !== runtime.id) return;
    if (!['organizer:process', 'organizer:dismiss', 'organizer:restored'].includes(message?.type)) return;
    (async () => {
      try {
        if (message.type === 'organizer:process') await processQueue();
        else if (message.type === 'organizer:restored') await markRestored(message.id);
        else await dismiss(message.keys, message.ids);
        send({ ok: true });
      } catch { send({ ok: false }); }
    })();
    return true;
  });
})();
