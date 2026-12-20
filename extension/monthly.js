// Monthly review is entirely local. The organizer is used only to move or restore explicit selections.
const MONTHLY_DAY = 86400000;
function monthlyKey(now) {
  const date = new Date(now);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

function monthlyExclusive(task) {
  const locks = globalThis.navigator?.locks;
  if (locks) return locks.request('nookmark-monthly', task);
  const previous = monthlyExclusive.pending;
  const pending = (async () => {
    try { await previous; } catch { /* A failed write must not block the next operation. */ }
    return task();
  })();
  monthlyExclusive.pending = pending;
  return pending;
}

// Keep a single timestamp per URL. Existing daily buckets only give a local date,
// so protect that whole day, without presenting an inferred time as an actual click.
function monthlyActivity(data, now) {
  const recent = Object.create(null);
  const cutoff = now - 30 * MONTHLY_DAY;
  for (const [url, at] of Object.entries(data.monthlyLastClicks || {})) {
    if (Number.isFinite(at) && at >= cutoff && at <= now) recent[url] = at;
  }
  for (const [day, clicks] of Object.entries(data.recentClicks || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const start = new Date(day + 'T00:00:00').getTime();
    const end = Math.min(now, new Date(day + 'T23:59:59.999').getTime());
    if (!(start <= now && end >= cutoff)) continue;
    for (const [url, count] of Object.entries(clicks || {})) {
      if (Number.isFinite(count) && count > 0 && (!recent[url] || recent[url] < start)) recent[url] = end;
    }
  }
  return recent;
}

async function monthlyClick(url) {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return;
  const at = Date.now();
  await monthlyExclusive(async () => {
    const storage = chrome.storage.local;
    const data = await storage.get('monthlyLastClicks');
    const recent = monthlyActivity(data, Date.now());
    recent[url] = Math.max(recent[url] || 0, at);
    await storage.set({ monthlyLastClicks: recent });
  });
}

// Ignore decorative prefixes when comparing names, but pass the exact existing
// title to the organizer so its normal destination and undo checks still apply.
function monthlyFolderName(title = '') {
  return title.trim().replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D\s]+/u, '');
}

function monthlyDestination(root, fallback) {
  const folders = (root.children || []).filter(node => !node.url);
  const existing = folders.filter(node => /^(待清理|to review)$/i.test(monthlyFolderName(node.title)));
  if (existing.length > 1) return null;
  if (existing.length === 1) return existing[0].title;
  return folders.some(node => monthlyFolderName(node.title) !== (node.title || '').trim()) ? '🧹 ' + fallback : fallback;
}

function monthlyCandidates(tree, data, now) {
  const counts = data.clickCounts || {}, recent = monthlyActivity(data, now);
  const review = data.monthlyReview || {};
  const available = Object.keys(recent).length > 0 || Object.values(counts).some(n => Number.isFinite(n) && n > 0);
  if (!available) return { available, rows: [] };
  const pinned = new Set(data.pinnedUrls || []), hidden = new Set(data.hiddenFolderIds || []);
  const protectedFolder = /^(?:待清理|历史归档|归档|to review|archive|archived|history archive)$/i;
  const rows = [];
  function walk(node, root, parent, path, bar) {
    if (node.managed || node.unmodifiable || node.folderType === 'managed' || hidden.has(node.id)) return;
    if (!node.url) {
      if (protectedFolder.test(monthlyFolderName(node.title))) return;
      const next = node === root ? path : path.concat(node.title);
      for (const child of node.children || []) walk(child, root, node, next, bar);
      return;
    }
    const { id, title, url, dateAdded } = node;
    if (!parent || (bar && parent === root) || pinned.has(url) || review.kept?.[id] === url ||
        !Number.isFinite(dateAdded) || dateAdded <= 0 || now - dateAdded <= 90 * MONTHLY_DAY ||
        recent[url] || !/^https?:\/\//i.test(url)) return;
    const count = counts[url] ?? 0;
    if (!Number.isSafeInteger(count) || count < 0 || count > 2) return;
    let host;
    try {
      const parsed = new URL(url);
      if (parsed.username || parsed.password) return;
      host = parsed.host;
    } catch { return; }
    rows.push({ id, title, url, dateAdded, count, host, parentId: parent.id, rootTitle: root.title,
      rootId: root.id, oldRootId: root.id, oldPath: path });
  }
  for (const root of tree[0]?.children || []) {
    const bar = root.folderType === 'bookmarks-bar' || (!root.folderType &&
      (root.id === '1' || /^(?:bookmarks bar|favorites bar|书签栏|收藏夹栏|收藏栏)$/i.test(monthlyFolderName(root.title))));
    walk(root, root, null, [], bar);
  }
  const batch = review.batch;
  if (batch?.month === monthlyKey(now) && Array.isArray(batch.entries)) {
    const candidates = new Map(rows.map(row => [row.id, row]));
    const kept = [];
    for (const entry of batch.entries.slice(0, 10)) {
      const row = candidates.get(entry?.id);
      if (row && row.url === entry.url) kept.push(row);
      candidates.delete(entry?.id);
    }
    return { available, rows: kept };
  }
  rows.sort((a, b) => a.count - b.count || a.dateAdded - b.dateAdded || a.id.localeCompare(b.id));
  return { available, rows: rows.slice(0, 10) };
}

function bindMonthly() {
  const dialog = $('monthlyDialog'), digest = $('monthlyDigest'), group = $('monthlySettings');
  const storage = chrome.storage.local, api = chrome.bookmarks;
  const store = createOrganizerStore(api, storage);
  const tr = (zh, en) => settings.lang === 'zh' ? zh : en;
  const title = () => tr('书签新陈代谢', 'Monthly bookmark review');
  const destination = () => tr('待清理', 'To review');
  let state, busy = false, refreshTimer, undoId, bannerMonth;
  const selection = new Map();
  function sameBookmark(row, original) {
    return row.id === original.id && row.url === original.url && row.title === original.title &&
      row.rootId === original.rootId && row.parentId === original.parentId &&
      row.dateAdded === original.dateAdded && JSON.stringify(row.oldPath) === JSON.stringify(original.oldPath);
  }
  function element(tag, label, css) {
    const el = document.createElement(tag);
    if (label != null) el.textContent = label;
    if (css) el.className = css;
    return el;
  }
  function button(id, label, action, css = 'text-button') {
    const el = element('button', label, css);
    if (id) el.id = id;
    el.type = 'button';
    el.onclick = () => run(action);
    return el;
  }
  const info = element('p');
  info.id = 'monthlyStatus';
  info.setAttribute('role', 'status');
  function say(message) {
    info.hidden = !message;
    info.textContent = message;
  }
  function lock(value) {
    busy = value;
    for (const area of [digest, group, dialog]) {
      for (const node of area.querySelectorAll('button,input')) node.disabled = value;
    }
    if (!value) updateCount();
  }
  async function run(action) {
    if (busy) return;
    lock(true);
    try { await action(); }
    catch {
      if (dialog.open) say(tr('未能完成，请检查存储和书签权限。已完成的移动可在整理历史查看。',
        'Check storage and bookmark permissions. See History for completed moves.'));
      else featureNotice('storage_failed');
      if ($('monthlyEnabled')) $('monthlyEnabled').checked = state?.review.enabled !== false;
    } finally { lock(false); }
  }

  // All read-modify-write steps, including first-batch assignment, use the same
  // lock. Opening another tab must not replace a batch or discard a Keep decision.
  async function load(update, fresh = true, announce = false) {
    const [data, prefs, tree] = await Promise.all([
      storage.get(['monthlyReview', 'monthlyLastClicks', 'clickCounts', 'recentClicks']),
      chrome.storage.sync.get(['pinnedUrls', 'hiddenFolderIds']),
      fresh || !bookmarkNodes.get('0') ? api.getTree() : [bookmarkNodes.get('0')],
    ]);
    if (!tree[0]?.children) throw new Error('Bookmarks unavailable');
    const now = Date.now(), month = monthlyKey(now);
    const before = data.monthlyReview || {};
    const review = { enabled: true, ...before, kept: { ...before.kept } };
    const recent = monthlyActivity(data, now);
    const result = monthlyCandidates(tree, { ...data, ...prefs, monthlyReview: review }, now);
    if (update) update(review, month, result);
    if (result.available && result.rows.length && (review.enabled || update) && review.batch?.month !== month) {
      review.batch = { month, entries: result.rows.map(({ id, url }) => ({ id, url })) };
    }
    // Only the first visible new tab claims the reminder. The fixed batch
    // remains reachable from Settings, even if that tab is closed right away.
    const claim = announce && !document.hidden && review.enabled && result.rows.length &&
      review.dismissed !== month && review.presented !== month;
    if (claim) review.presented = month;
    const changes = {};
    if (JSON.stringify(recent) !== JSON.stringify(data.monthlyLastClicks || {})) changes.monthlyLastClicks = recent;
    if (JSON.stringify(review) !== JSON.stringify(before) && (update || review.batch)) changes.monthlyReview = review;
    if (Object.keys(changes).length) await storage.set(changes);
    if (claim) bannerMonth = month;
    result.rows = result.rows.filter(row => review.kept[row.id] !== row.url);
    const targets = Object.fromEntries(tree[0].children.map(root => [root.id, monthlyDestination(root, destination())]));
    return { review, month, lang: settings.lang, targets, ...result };
  }
  function drawHome() {
    const { review, rows, month } = state;
    group.replaceChildren(element('h3', title(), 'drawer-group-title'));
    const label = element('label', null, 'drawer-row'), text = element('span', null, 'drawer-row-info');
    text.append(element('span', tr('每月提醒', 'Monthly reminder'), 'drawer-row-label'),
      element('span', tr('有建议时，每月在新标签页提醒一次。只用本机点击记录。', 'Show one reminder each month when suggestions are available. Uses local clicks only.'), 'drawer-row-desc'));
    const toggle = element('span', null, 'toggle-switch'), input = element('input');
    input.type = 'checkbox'; input.id = 'monthlyEnabled'; input.checked = review.enabled !== false;
    input.onchange = () => {
      const value = input.checked;
      run(async () => {
        state = await monthlyExclusive(() => load(review => { review.enabled = value; }));
        drawHome();
      });
    };
    toggle.append(input, element('span', null, 'toggle-slider'));
    label.append(text, toggle);
    group.append(label, button('monthlyReview', tr('查看本月建议', 'Review this month'), open));
    digest.hidden = bannerMonth !== month || !review.enabled || review.dismissed === month || !rows.length;
    digest.replaceChildren();
    if (digest.hidden) return;
    digest.append(element('strong', title()),
      element('span', tr('本月有 ' + rows.length + ' 个少用书签可以检查', rows.length + ' rarely used bookmarks to review')),
      button('monthlyOpen', tr('查看建议', 'Review'), open),
      button('monthlyDismiss', tr('本月不再提示', 'Dismiss this month'), async () => {
        state = await monthlyExclusive(() => load(dismiss));
        drawHome();
      }));
  }
  function dismiss(review, month) { review.dismissed = month; }
  function updateCount() {
    const move = $('monthlyMove');
    if (!move) return;
    move.disabled = busy || !selection.size;
    move.textContent = tr('移入待清理', 'Move to review') + ' · ' + selection.size;
  }
  function rowView(row) {
    const el = element('div', null, 'monthly-row'), label = element('label'), box = element('input');
    el.dataset.id = row.id;
    box.type = 'checkbox'; box.checked = selection.has(row.id);
    box.onchange = () => {
      if (box.checked) selection.set(row.id, row); else selection.delete(row.id);
      updateCount();
    };
    const copy = element('span');
    const date = new Date(row.dateAdded).toLocaleDateString(settings.lang);
    copy.append(element('strong', row.title || row.host),
      element('small', [row.host, row.rootTitle, ...row.oldPath].join(' / ')),
      element('small', tr(date + ' 收藏 · ' + row.count + ' 次点击', 'Saved ' + date + ' · ' + row.count + ' recorded clicks')));
    label.title = row.url;
    label.append(box, copy);
    const keep = button('', tr('保留', 'Keep'), async () => {
      state = await monthlyExclusive(() => load((review, month, result) => {
        if (result.rows.some(other => sameBookmark(other, row))) review.kept[row.id] = row.url;
      }));
      selection.delete(row.id);
      drawDialog();
      say(state.review.kept[row.id] === row.url ?
        tr('已保留，今后不再建议这条书签。', 'Kept. This bookmark will no longer be suggested.') :
        tr('书签已变化，请重新检查。', 'Bookmark changed. Review it again.'));
    });
    keep.dataset.keep = row.id;
    const inspect = element('a', tr('打开', 'Open'), 'text-button');
    inspect.href = row.url;
    inspect.target = '_blank';
    inspect.rel = 'noopener noreferrer';
    inspect.setAttribute('aria-label', tr('打开新标签查看 ', 'Open in a new tab · ') + (row.title || row.host));
    // Inspecting a candidate should not silently turn it into a recent favorite.
    el.append(label, inspect, keep);
    return el;
  }
  function drawDialog() {
    const scroll = dialog.open ? dialog.querySelector('section')?.scrollTop : 0;
    const head = element('header'), h = element('h2', title(), 'display');
    h.id = 'monthlyTitle';
    const close = button('monthlyClose', '×', () => dialog.close(), 'icon-btn');
    close.setAttribute('aria-label', tr('关闭', 'Close'));
    head.append(h, close);
    const body = element('section'), list = element('div'), foot = element('footer');
    list.id = 'monthlyList';
    const note = element('p', tr('每月最多 10 条。收藏超过 90 天，本机记录至多 2 次点击，近 30 天未见点击记录。早期记录可能不完整，仅统计通过 Nookmark 打开的链接。',
      'Up to 10 per month. Saved over 90 days ago, at most 2 recorded clicks and none known in 30 days. Local Nookmark records can be incomplete.'));
    body.append(note, list);
    for (const [id, original] of selection) {
      if (state.rows.some(row => sameBookmark(row, original))) continue;
      selection.delete(id);
      say(tr('书签已变化，已取消对应勾选。请重新检查。', 'Changed bookmarks were deselected. Please review them again.'));
    }
    for (const row of state.rows) list.append(rowView(row));
    if (!state.rows.length) list.append(element('p', state.available ?
      tr('本月没有更多建议。', 'No more suggestions this month.') :
      tr('还没有本机点击记录。使用 Nookmark 打开书签后再来看看。', 'No local clicks yet. Open bookmarks through Nookmark to start.'), 'monthly-empty'));
    if (state.rows.length) body.append(element('p', tr('保留后不再推荐。仅移动勾选项至原根目录下的「待清理」，不删除。可在整理历史中撤销，记录保留 30 天。',
      'Keep excludes a bookmark from future reviews. Only selected bookmarks move to “To review” in the same root. Nothing is deleted. Undo in History for 30 days.')));
    if (undoId) foot.append(button('monthlyUndo', tr('撤销移动', 'Undo move'), undo));
    foot.append(button('monthlyDone', tr('完成', 'Done'), () => dialog.close()));
    if (state.rows.length) foot.append(button('monthlyMove', '', move, 'primary-button'));
    dialog.replaceChildren(head, info, body, foot);
    if (scroll) body.scrollTop = scroll;
    updateCount();
  }
  async function open() {
    state = await monthlyExclusive(() => load(dismiss));
    selection.clear(); undoId = null; say('');
    drawHome(); drawDialog();
    if (drawer.classList.contains('open')) closeDrawer();
    dialog.showModal();
  }
  async function finish(result, skipped, reversing) {
    const count = (result.moved || result.restored).length;
    let message = reversing ? tr('已恢复 ' + count + ' 个书签', count + ' bookmarks restored') :
      tr('已移动 ' + count + ' 个书签至「待清理」', count + ' moved to “To review”');
    if (skipped) message += tr('，跳过 ' + skipped + ' 个，请检查同名目录、书签变动或权限。', '. Skipped ' + skipped + '. Check duplicate folders, changes or permissions.');
    selection.clear();
    try {
      await refreshBookmarks();
      state = await monthlyExclusive(() => load());
    } catch {
      message += tr(' 请重新加载页面。', ' Reload this page.');
    }
    drawHome(); drawDialog(); say(message);
  }
  async function move() {
    const approved = [...selection.values()];
    if (!approved.length) return;
    const result = await monthlyExclusive(async () => {
      const fresh = await load();
      const entries = approved.filter(row => fresh.month === state.month && fresh.targets[row.rootId] &&
        fresh.rows.some(other => sameBookmark(other, row)))
        .map(row => ({ ...row, path: [fresh.targets[row.rootId]] }));
      return entries.length ? store.apply(entries, undefined, 'monthly') : { moved: [], skipped: [] };
    });
    if (result.moved.length) undoId = result.batchId;
    await finish(result, approved.length - result.moved.length, false);
  }
  async function undo() {
    const result = await store.undo(undoId);
    if (!result.skipped.length) undoId = null;
    await finish(result, result.skipped.length, true);
  }
  async function refresh(announce = false) {
    if (busy) return;
    try {
      const latest = await monthlyExclusive(() => load(undefined, dialog.open, announce));
      if (busy || JSON.stringify(state) === JSON.stringify(latest)) return;
      state = latest;
      drawHome();
      if (dialog.open) drawDialog();
    } catch {
      digest.hidden = true;
      if (!group.children.length) group.append(button('monthlyReview', tr('重试本月建议', 'Retry monthly review'), open));
      if (dialog.open) say(t('storage_failed'));
    }
  }
  function schedule() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 150);
  }
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.monthlyReview || changes.monthlyLastClicks) ||
        area === 'sync' && (changes.pinnedUrls || changes.hiddenFolderIds)) schedule();
  });
  for (const name of ['onChanged', 'onRemoved', 'onCreated', 'onMoved', 'onImportEnded']) api[name]?.addListener(schedule);
  if (document.hidden) document.addEventListener('visibilitychange', () => refresh(true), { once: true });
  refresh(true);
  return { refresh };
}
