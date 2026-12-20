// Only original bookmark URLs belong here. Clipboard contents and generated searches
// are not part of either the activity log or a saved scene.
function createShortcutMemory(store) {
  const key = 'shortcutMemory';
  const week = 7 * 24 * 60 * 60 * 1000;
  const windowMs = 5 * 60 * 1000;
  const maxOpens = 160;
  const maxLinks = 8, maxScenes = 24, maxName = 32;
  const list = values => Array.isArray(values) ? values : [];

  function links(values) {
    const valid = new Set();
    for (const url of typeof values === 'string' ? [values] : list(values)) {
      if (typeof url !== 'string' || !/^https?:\/\/[^/\s]/i.test(url) || /[\u0000-\u001f\u007f]/.test(url)) continue;
      try {
        const parsed = new URL(url);
        if (!parsed.username && !parsed.password) valid.add(url);
      } catch { /* Ignore malformed entries from storage. */ }
    }
    return [...valid];
  }

  function trimActivity(events, now) {
    const recent = [];
    let remaining = maxOpens;
    for (let i = events.length - 1; i >= 0 && remaining > 0; i--) {
      const at = events[i]?.at;
      if (!Number.isFinite(at) || at < now - week || at > now) continue;
      const urls = links(events[i].urls);
      if (!urls.length || urls.length > maxLinks) continue;
      // Keep whole gestures. Trimming half a gesture could suggest a made-up sequence.
      if (urls.length > remaining) break;
      recent.push({ at, urls });
      remaining -= urls.length;
    }
    return recent.reverse();
  }

  function summarize({ scenes, events }) {
    const counts = new Map(), patterns = new Map();
    function observe(urls) {
      const id = JSON.stringify(urls);
      if (!patterns.has(id)) patterns.set(id, { urls, count: 0 });
      patterns.get(id).count++;
    }

    // A batch is one explicit path. Single opens may span tabs, but must form
    // a short, contiguous sequence of distinct bookmarks within five minutes.
    const trail = [];
    for (const { at, urls } of events) {
      for (const url of urls) counts.set(url, (counts.get(url) || 0) + 1);
      if (urls.length > 1) {
        trail.length = 0;
        observe(urls);
        continue;
      }
      const url = urls[0];
      if (trail.at(-1)?.url === url && at - trail.at(-1).at <= windowMs) continue;
      const repeated = trail.findIndex(item => item.url === url);
      if (repeated !== -1) trail.splice(0, repeated + 1);
      while (trail.length && (trail.length >= maxLinks || at - trail[0].at > windowMs)) trail.shift();
      trail.push({ at, url });
      for (let i = 0; i < trail.length - 1; i++) observe(trail.slice(i).map(item => item.url));
    }
    const favorites = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
    const best = [...patterns.values()]
      .filter(item => item.count >= 2 && !scenes.some(scene => item.urls.every(url => scene.urls.includes(url))))
      .sort((a, b) => b.urls.length - a.urls.length || b.count - a.count)[0];
    return { scenes, favorites, suggestion: best?.urls ?? null };
  }

  async function access(change) {
    const data = (await store.get(key))?.[key];
    const now = Date.now();
    const scenes = [];
    for (const scene of list(data?.scenes)) {
      if (!scene || typeof scene.id !== 'string' || !scene.id || typeof scene.name !== 'string') continue;
      const name = scene.name.trim();
      if (!name || [...name].length > maxName || scenes.some(entry => entry.id === scene.id)) continue;
      const urls = links(scene.urls);
      if (urls.length && urls.length <= maxLinks) scenes.push({ id: scene.id, name, urls });
      if (scenes.length === maxScenes) break;
    }
    const state = { scenes, events: list(data?.events).slice(-maxOpens) };
    if (change) change(state, now);
    state.events = trimActivity(state.events, now);
    if (change) await store.set({ [key]: state });
    return summarize(state);
  }

  // Use the browser's per-origin lock across tabs where available. Serialize
  // calls locally as well, so a failed write cannot poison a later operation.
  let pending = Promise.resolve();
  function run(change) {
    const locks = globalThis.navigator?.locks;
    const task = pending.then(() => locks ? locks.request(key, () => access(change)) : access(change));
    pending = task.catch(() => {});
    return task;
  }

  return {
    read: () => run(),
    remember(values) {
      const urls = links(values);
      if (!urls.length || urls.length > maxLinks) return run();
      return run((state, at) => state.events.push({ at, urls }));
    },
    save(name, values, expected) {
      const urls = links(values);
      const title = typeof name === 'string' ? name.trim() : '';
      const expectedId = expected?.id, expectedName = expected?.name;
      return run(({ scenes }, now) => {
        if (!urls.length || !title) throw new TypeError('A scene needs a name and at least one web bookmark.');
        if (urls.length > maxLinks || [...title].length > maxName) throw new RangeError('Scene is too long.');
        const existing = scenes.find(scene => scene.urls.length === urls.length && scene.urls.every((url, i) => urls[i] === url));
        // Check the original form snapshot inside the write lock. A stale rename
        // must never fall through to creating a scene or renaming its replacement.
        if (expected && (!existing || existing.id !== expectedId || existing.name !== expectedName)) {
          const conflict = new Error('This scene was changed or removed in another tab.');
          conflict.name = 'ConflictError';
          throw conflict;
        }
        if (existing) { existing.name = title; return; }
        if (scenes.length >= maxScenes) throw new RangeError('Too many scenes.');
        // Distinguish even a remove/recreate pair in one clock tick.
        let id = globalThis.crypto?.randomUUID?.() ?? (now + '-' + Math.random().toString(36).slice(2)), suffix = 0;
        while (scenes.some(scene => scene.id === id)) id = now + '-' + (++suffix);
        scenes.push({ id, name: title, urls });
      });
    },
    forget: id => run(state => { state.scenes = state.scenes.filter(scene => scene.id !== id); }),
  };
}
