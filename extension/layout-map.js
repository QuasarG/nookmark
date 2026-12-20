// Layout map shares the page's measured columns. Only Apply writes a preference.
function installMapTranslations() {
  Object.assign(T.zh, {
    map_title: '布局地图', map_auto: '自动排布', map_redo: '重做', map_apply: '应用布局',
    map_pick: '点选一张卡片，调整位置或宽度。', map_choose: '点另一张卡片互换位置，点 ＋ 插入。',
    map_scope: '仅用于当前窗口尺寸', map_width: '卡片宽度', map_fit: '自动', map_cols: '列',
    map_lead: '设为主卡', map_first: '移到最前', map_fixed: '固定', map_insert: '插入到第',
    map_end: '末尾', map_saved: '布局已保存', map_change: '页面布局已变化，请重新打开布局地图。',
    map_selected: '已选中', map_swap: '互换', map_swap_size: '互换位置和宽度',
  });
  Object.assign(T.en, {
    map_title: 'Layout map', map_auto: 'Auto arrange', map_redo: 'Redo', map_apply: 'Apply layout',
    map_pick: 'Select a card to move or resize it.', map_choose: 'Select another card to swap, or ＋ to insert.',
    map_scope: 'For this window size', map_width: 'Card width', map_fit: 'Auto', map_cols: 'col',
    map_lead: 'Feature card', map_first: 'Move to top', map_fixed: 'Fixed', map_insert: 'Insert in column',
    map_end: 'at the end', map_saved: 'Layout saved', map_change: 'Layout changed. Reopen the layout map.',
    map_selected: 'Selected', map_swap: 'Swap', map_swap_size: 'Swap positions and widths',
  });
}

function bindLayoutMap() {
  const dialog = $('layoutMap'), board = $('mapBoard'), widths = $('mapWidths');
  const apply = $('mapApply'), undo = $('mapUndo'), redo = $('mapRedo');
  const idOf = card => card.dataset.folderId;
  const nameOf = card => card.querySelector('.card-name').textContent;
  const folderIds = () => [...grid.querySelectorAll('.card[data-folder-id]')].map(idOf).sort().join(',');
  const currentColumns = () => arranged.cols.map(col => col.map(idOf).filter(Boolean));
  let initial, ids, steps, cursor, selected, cards;
  const draft = () => steps[cursor];
  const columnLabel = n => n + ' ' + t('map_cols');

  // Build a consistent top-to-bottom sequence, including cards spanning several columns.
  function orderedCards() {
    return [...slots.keys()].filter(idOf).sort((a, b) => {
      const x = slots.get(a), y = slots.get(b);
      return x.top - y.top || x.col - y.col;
    });
  }
  function record(value, keepSelection = false) {
    if (!keepSelection) selected = null;
    if (JSON.stringify(value) !== JSON.stringify(draft())) {
      steps = steps.slice(0, cursor + 1);
      steps.push(value);
      cursor++;
    }
    preview();
  }
  function travel(delta) {
    if (!steps[cursor + delta]) return;
    cursor += delta;
    selected = null;
    preview();
  }
  function changeColumns(columns, changes = {}) {
    const spans = { ...draft().spans, ...changes };
    return { ...draft(), columns, spans };
  }
  function swap(target) {
    const a = slots.get(cards.get(selected)), b = slots.get(cards.get(target));
    const columns = currentColumns().map(col => col.map(id => id === selected ? target : id === target ? selected : id));
    // Different-size cards take the destination footprint, so other columns stay put.
    record(changeColumns(columns, a.span === b.span ? {} : { [selected]: b.span, [target]: a.span }));
  }
  function insert(col, before) {
    const moving = cards.get(selected), span = slots.get(moving).span;
    const order = orderedCards().filter(card => card !== moving);
    const start = Math.min(col, arranged.cols.length - span);
    const columns = arranged.cols.map(() => []);
    const index = before ? order.indexOf(before) : order.length;
    order.splice(index, 0, moving);
    for (const card of order) {
      const at = slots.get(card), first = card === moving ? start : at.col;
      for (let i = first; i < first + at.span; i++) columns[i].push(idOf(card));
    }
    record(changeColumns(columns));
  }
  function feature() {
    // Reserve the first free pair for the lead, then deal the rest once, shortest column first.
    const count = arranged.cols.length, span = Math.min(2, count);
    const fixed = arranged.cols.filter(col => col.length && !idOf(col[0])).length;
    const start = fixed + span <= count ? fixed : 0;
    const columns = arranged.cols.map((_, i) => i >= start && i < start + span ? [selected] : []);
    const gap = gridGeometry().gap;
    const heights = arranged.cols.map(col => col.length && !idOf(col[0]) ? slots.get(col[0]).height + gap : 0);
    const leadBottom = Math.max(...heights.slice(start, start + span)) + slots.get(cards.get(selected)).height + gap;
    heights.fill(leadBottom, start, start + span);
    for (const card of orderedCards()) {
      if (idOf(card) === selected) continue;
      const at = slots.get(card);
      let left = 0, top = Infinity;
      for (let i = 0; i + at.span <= count; i++) {
        const y = Math.max(...heights.slice(i, i + at.span));
        if (y < top) { top = y; left = i; }
      }
      for (let i = left; i < left + at.span; i++) columns[i].push(idOf(card));
      heights.fill(top + at.height + gap, left, left + at.span);
    }
    record(changeColumns(columns, { [selected]: span }));
    board.parentElement.scrollTop = 0;
  }

  function controls() {
    const card = cards.get(selected);
    $('mapHint').textContent = card && cards.size === 1 ? nameOf(card) : t(card ? 'map_choose' : 'map_pick');
    $('mapSelection').hidden = !card;
    undo.disabled = cursor === 0;
    redo.disabled = cursor === steps.length - 1;
    apply.disabled = cursor === 0;
    if (!card) return;
    $('mapName').textContent = nameOf(card);
    const cap = arranged.cols.length;
    $('mapLead').textContent = t(cap === 1 ? 'map_first' : 'map_lead');
    const span = draft().spans?.[selected];
    const width = span === null ? 0 : span ?? (draft().ignoreLegacy ? 0 : folderSpans[selected]) ?? 0;
    widths.hidden = cap < 2;
    if (widths.children.length !== cap + 1) {
      widths.replaceChildren();
      for (let i = 0; i <= cap; i++) {
        const button = document.createElement('button');
        button.textContent = i ? columnLabel(i) : t('map_fit');
        button.onclick = () => record(changeColumns(currentColumns(), { [selected]: i || null }), true);
        widths.append(button);
      }
    }
    [...widths.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === width)));
  }

  function tile(card, at) {
    const id = idOf(card), chosen = id && id === selected;
    const el = document.createElement(id ? 'button' : 'div');
    el.className = 'map-tile';
    el.style.setProperty('--h', card.style.getPropertyValue('--h'));
    el.style.setProperty('--col', at.col);
    el.style.setProperty('--span', at.span);
    el.style.top = at.top + 'px';
    el.style.height = at.height + 'px';
    const count = card.querySelector('.card-count').textContent;
    const name = nameOf(card);
    const wideSwap = selected && slots.get(cards.get(selected)).span !== at.span;
    const action = t(!id ? 'map_fixed' : chosen ? 'map_selected' : wideSwap ? 'map_swap_size' : 'map_swap');
    el.title = name;
    el.innerHTML = `<span class="map-label"><i></i><b>${escapeHTML(name)}</b><small>${escapeHTML(count)}</small></span>
      <span class="map-marks" aria-hidden="true"></span><span class="map-tag">${!id || chosen ? action : ''}</span>`;
    if (id) {
      el.dataset.id = id;
      el.setAttribute('aria-pressed', String(!!chosen));
      if (selected && !chosen) {
        el.dataset.action = action;
        el.setAttribute('aria-label', action + ' · ' + name);
      }
      el.onclick = () => {
        if (selected && !chosen) swap(id);
        else { selected = chosen ? null : id; draw(); }
      };
    }
    const marks = el.querySelector('.map-marks');
    const links = card.getElementsByClassName('bm-name');
    for (let i = 0; i < Math.min(20, links.length); i++) {
      const mark = document.createElement('i');
      mark.style.width = Math.min(64, 14 + links[i].textContent.length * 3) + 'px';
      marks.append(mark);
    }
    return el;
  }

  function gap(col, top, before) {
    const button = document.createElement('button');
    button.className = 'map-gap';
    button.style.setProperty('--col', col);
    button.style.top = top + 'px';
    const where = before ? (settings.lang === 'zh' ? nameOf(before) + '之前' : 'before ' + nameOf(before)) : t('map_end');
    button.title = t('map_insert') + ' ' + (settings.lang === 'zh' ? columnLabel(col + 1) : col + 1) + ' · ' + where;
    button.setAttribute('aria-label', button.title);
    button.innerHTML = '<span aria-hidden="true">+</span>';
    button.onclick = () => insert(col, before);
    return button;
  }

  function draw() {
    const focus = board.contains(document.activeElement) ? document.activeElement.dataset.id ||
      board.querySelector('[aria-pressed="true"]')?.dataset.id : null;
    const old = new Map([...board.querySelectorAll('[data-id]')].map(el => [el.dataset.id, el.getBoundingClientRect()]));
    const columns = arranged.cols.map(col => col.slice());
    const spacing = matchMedia('(pointer: coarse)').matches ? 44 : 40;
    const scale = columns.length === 1 ? 0.19 : 0.42;
    const { placed, used } = stackCards(columns, covering(columns),
      card => Math.max(68, Math.round(slots.get(card).height * scale)), { width: 1, gap: spacing });
    const fragment = document.createDocumentFragment();
    board.style.setProperty('--cols', columns.length);
    board.style.setProperty('--space', spacing + 'px');
    board.style.height = Math.max(...used) + spacing + 'px';
    for (const [card, at] of placed) fragment.append(tile(card, at));
    if (selected) {
      const moving = cards.get(selected);
      columns.forEach((list, col) => {
        if (col + slots.get(moving).span > columns.length) return;
        for (const [i, card] of list.entries()) {
          if (!idOf(card) || card === moving || (list[i - 1] === moving && slots.get(moving).col === col)) continue;
          fragment.append(gap(col, placed.get(card).top, card));
        }
        if (list.at(-1) !== moving || slots.get(moving).col !== col) fragment.append(gap(col, used[col]));
      });
    }
    board.replaceChildren(fragment);
    controls();
    const tiles = [...board.querySelectorAll('[data-id]')];
    if (focus) tiles.find(el => el.dataset.id === focus)?.focus({ preventScroll: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const el of tiles) {
        const from = old.get(el.dataset.id), to = el.getBoundingClientRect();
        if (!from || (from.left === to.left && from.top === to.top)) continue;
        el.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
          { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
  }

  function preview() {
    if (!dialog.open) return false;
    layoutCards(draft());
    cards = new Map(orderedCards().map(card => [idOf(card), card]));
    draw();
    return true;
  }
  function checkContext() {
    if (!dialog.open) return;
    if (currentLayoutKey() !== initial.key || initial.value !== layoutPreference || ids !== folderIds() ||
        state.view !== 'all' || state.query.trim()) {
      dialog.close();
      featureNotice('map_change');
    }
  }
  function open(id = null) {
    if (!arranged || resize || drag || dialog.open) return;
    if (currentLayoutKey() !== layoutKey) syncLayout();
    initial = layoutSnapshot().layout;
    ids = folderIds();
    steps = [initial.value]; cursor = 0; selected = id;
    dialog.showModal();
    cards = new Map(orderedCards().map(card => [idOf(card), card]));
    draw();
    board.parentElement.scrollTop = 0;
    const target = board.querySelector('[aria-pressed="true"]') || board.querySelector('button');
    target?.focus({ preventScroll: true });
    if (selected) target?.scrollIntoView({ block: 'nearest' });
  }
  $('mapOpen').onclick = () => open();
  grid.addEventListener('click', event => {
    if (event.detail === 0 && event.target.closest('.map-jump')) open(idOf(event.target.closest('.card')));
  });
  $('mapAuto').onclick = () => record({ ignoreLegacy: true });
  $('mapLead').onclick = feature;
  undo.onclick = () => travel(-1);
  redo.onclick = () => travel(1);
  $('mapCancel').onclick = () => dialog.close();
  apply.onclick = () => {
    checkContext();
    if (!dialog.open) return;
    if (!writeLayoutPreference(initial.key, draft())) {
      $('mapHint').textContent = t('storage_failed');
      return;
    }
    dialog.close();
    showOrderUndo({ layout: initial, map: true });
  };
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    board.replaceChildren();
    steps = cards = initial = null;
    syncLayout();
  });
  dialog.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    travel(e.shiftKey ? 1 : -1);
  });
  return { checkContext, preview, open };
}
