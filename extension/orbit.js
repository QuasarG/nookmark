// Two surfaces share one ordered selection. Pasted material never goes into bookmark memory.
function installOrbitTranslations() {
  Object.assign(T.zh, {
    orbit_name: '快捷环', orbit_key: '按住空格，或长按页面空白处', orbit_space: '空格',
    orbit_links: '常用书签', orbit_tools: '处理内容', orbit_scenes: '我的场景',
    route_name: '一笔连开', route_hint: '按住 Shift 划过多个书签，松开后预览',
    route_saved: '场景已保存', route_full: '最多保存 24 个场景', route_error: '有页面未能打开，请单独打开下方链接。',
  });
  Object.assign(T.en, {
    orbit_name: 'Orbit', orbit_key: 'Hold Space or press and hold an empty area', orbit_space: 'Space',
    orbit_links: 'Bookmarks', orbit_tools: 'Tools', orbit_scenes: 'Scenes',
    route_name: 'Trace', route_hint: 'Hold Shift and sweep over links, then release to review',
    route_saved: 'Scene saved', route_full: 'Up to 24 saved scenes', route_error: 'Some tabs were blocked. Open the links below individually.',
  });
}

function bindOrbit() {
  const layer = $('orbit'), wheel = $('orbitWheel'), hub = $('orbitHub'), field = $('orbitField');
  const targets = $('orbitItems'), controls = $('orbitShortcuts'), status = $('orbitStatus');
  const tray = $('routeTray'), lineup = $('routeLineup'), actions = $('routeActions'), trace = $('routeTrace');
  const library = $('orbitLibrary'), strip = $('sceneStrip'), start = $('routeStart');
  const memory = createShortcutMemory(chrome.storage.local);
  const tr = (cn, en) => settings.lang === 'zh' ? cn : en;
  const example = "TypeError: Cannot read properties of undefined (reading 'map')";
  let history = { scenes: [], favorites: [], suggestion: null };
  let mode, items = [], links = [], selected = [], page = 0, sticky = false;
  let photo, generation = 0, anchor, hoverTimer, savePending = false, launching = false;
  const make = (tag, css, label) => {
    const el = document.createElement(tag);
    if (css) el.className = css;
    if (label !== undefined) el.textContent = label;
    return el;
  };
  function button(label, fn, css = 'orbit-button') {
    const el = make('button', css, label);
    el.type = 'button';
    el.onclick = fn;
    return el;
  }
  function safe(url) {
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password;
    } catch { return false; }
  }
  function bookmark(url, name, group) {
    return { url, label: name || urlMap.get(url)?.title || extractDomain(url), detail: extractDomain(url), group };
  }
  function bookmarkAt(el) {
    return el && safe(el.dataset.url) ? bookmark(el.dataset.url, el.querySelector('.bm-name, .suggestion-name')?.textContent) : null;
  }
  function orderLinks() {
    const pool = new Map(), groups = new Set(), first = [];
    for (const { b, from } of searchPool()) {
      if (!safe(b.url) || pool.has(b.url)) continue;
      pool.set(b.url, bookmark(b.url, b.title, from));
      if (!groups.has(from)) { first.push(b.url); groups.add(from); }
    }
    // Pins have stable positions. Surface one item per folder before filling the remaining pages.
    const order = new Set([...pinnedUrls, ...history.favorites, ...recentTopBookmarks(6).map(x => x.bookmark.url), ...first, ...pool.keys()]);
    const ranked = [...order].map(url => pool.get(url)).filter(Boolean);
    // Preserve a familiar direction while a bookmark remains in the leading six.
    // Store only IDs, never the contents of a paste or a generated search.
    const leading = ranked.slice(0, 6);
    const key = 'nookmark-orbit-directions';
    const id = item => urlMap.get(item.url)?.id;
    try {
      const previous = JSON.parse(localStorage.getItem(key)) || [];
      const directions = Array(leading.length).fill(null);
      for (const [i, item] of leading.entries()) {
        const slot = pinnedUrls.includes(item.url) ? i : previous.indexOf(id(item));
        if (slot >= 0 && slot < directions.length && !directions[slot]) directions[slot] = item;
      }
      for (const item of leading) {
        if (!directions.includes(item)) directions[directions.indexOf(null)] = item;
      }
      localStorage.setItem(key, JSON.stringify(directions.map(id)));
      return directions.concat(ranked.slice(6));
    } catch { return ranked; }
  }
  function setHistory(value) {
    history = value;
    drawStrip();
    if (layer.open && mode === 'scenes' && tray.hidden) showLibrary();
  }
  function learn(urls) {
    return memory.remember(urls.filter(url => urlMap.has(url))).then(setHistory).catch(() => featureNotice('storage_failed'));
  }
  function suggestionForPage() {
    if (!history.suggestion) return null;
    const visible = new Set(searchPool().map(({ b }) => b.url));
    return history.suggestion.every(url => visible.has(url)) ? history.suggestion : null;
  }
  function drawStrip() {
    strip.replaceChildren();
    for (const scene of history.scenes.slice(-4).reverse()) {
      const chip = button(scene.name, () => launch(scene.urls.map(url => bookmark(url))), 'scene-chip');
      chip.title = scene.urls.map(url => bookmark(url).label).join(' → ');
      chip.append(make('small', '', scene.urls.length));
      strip.append(chip);
    }
    if (suggestionForPage()) {
      const hint = button(tr('经常一起打开 · 存为场景', 'Often opened together · Save'), () => show('scenes'), 'scene-suggest');
      hint.title = history.suggestion.map(url => bookmark(url).label).join(' → ');
      strip.append(hint);
    }
    strip.hidden = !strip.childElementCount;
  }
  function showLibrary() {
    library.replaceChildren(make('h2', 'display', t('orbit_scenes')));
    const suggestion = suggestionForPage();
    if (suggestion) {
      library.append(make('p', 'scene-note', tr('你经常一起打开这些书签，要存成场景吗？', 'You open these together. Save them as a scene?')));
      sceneRow({ name: tr('常用组合', 'Suggested'), urls: suggestion });
    }
    for (const scene of history.scenes.slice().reverse()) sceneRow(scene);
    if (!history.scenes.length) {
      library.append(make('p', 'scene-note', tr('按住 Shift 划过首页上的多个书签，松手后就能为这条路线命名。', 'Hold Shift and sweep over bookmarks on the page. Release to name your scene.')));
    }
    library.append(button(tr('在首页画一条路线', 'Trace on the home page'), startTrace));
  }
  function sceneRow({ name, urls, id }) {
    const row = make('div', 'scene-row'), info = make('div');
    const list = urls.map(url => bookmark(url));
    info.append(make('strong', '', name), make('p', '', list.map(x => x.label).join(' → ')));
    info.title = urls.join('\n');
    row.append(info, button(tr('打开', 'Open'), () => launch(list), 'orbit-button strong'));
    row.append(button(id ? tr('改名', 'Rename') : tr('保存', 'Save'), () => {
      selected = list;
      renderTray();
      saveForm(id ? { id, name } : undefined);
    }));
    if (id) row.append(button(tr('移除', 'Remove'), async e => {
      const el = e.currentTarget;
      if (!el.dataset.confirm) {
        el.dataset.confirm = 'yes';
        el.textContent = tr('确认移除', 'Confirm');
        setTimeout(() => { el.dataset.confirm = ''; el.textContent = tr('移除', 'Remove'); }, 3500);
        return;
      }
      try { clearRoute(); setHistory(await memory.forget(id)); }
      catch { status.textContent = t('storage_failed'); }
    }));
    library.append(row);
  }

  // Use the extension tab API when installed. In a plain demo page, keep blocked URLs accessible.
  async function launch(list, forceHere = false) {
    if (launching) return;
    launching = true;
    try { await openBatch(list, generation, forceHere); }
    finally { launching = false; }
  }
  async function openBatch(list, token, forceHere) {
    const batch = list.filter(x => safe(x.url));
    if (!batch.length) return;
    const singleHere = batch.length === 1 && !batch[0].shares && (forceHere || !settings.openInNewTab);
    const opened = [], failed = [];
    for (const item of batch) {
      try {
        if (!singleHere) {
          if (HAS_CHROME && chrome.tabs?.create) {
            await chrome.tabs.create({ url: item.url, active: batch.length === 1 });
          } else {
            const tab = window.open('about:blank', '_blank');
            if (!tab) throw new Error('blocked');
            tab.opener = null;
            tab.location.replace(item.url);
          }
        }
        if (!item.shares && urlMap.has(item.url)) opened.push(item.url);
      } catch { failed.push(item); }
    }
    for (const url of opened) bumpCount(url, false);
    const recorded = opened.length ? learn(opened) : Promise.resolve();
    if (singleHere) {
      await recorded;
      if (token === generation) location.assign(batch[0].url);
      return;
    }
    if (token !== generation) return;
    if (!failed.length) {
      close();
      return;
    }
    clearRoute();
    tray.hidden = false;
    lineup.replaceChildren(make('span', '', t('route_error')));
    for (const item of failed) {
      const a = make('a', 'orbit-chip', item.label);
      a.href = item.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      lineup.append(a);
    }
    actions.replaceChildren(button(t('close'), close));
  }

  function saveForm(expected) {
    const form = make('form', 'route-form');
    const input = make('input');
    input.placeholder = tr('场景名称，例如「开发」', 'Scene name, e.g. Develop');
    input.setAttribute('aria-label', input.placeholder);
    input.maxLength = 32; input.required = true; input.value = expected?.name || '';
    const submit = make('button', 'orbit-button strong', tr('保存', 'Save'));
    form.append(input, submit, button(t('cancel'), () => renderTray()));
    form.onsubmit = async e => {
      e.preventDefault();
      if (savePending || !input.value.trim()) { input.focus(); return; }
      savePending = true;
      submit.disabled = true;
      try {
        const data = await memory.save(input.value, selected.map(x => x.url), expected);
        if (form.isConnected) { close(); featureNotice('route_saved'); }
        setHistory(data);
      } catch (err) {
        submit.disabled = false;
        input.setCustomValidity(err.name === 'ConflictError' ? tr('场景已在其他窗口修改，请重新选择。', 'Scene changed elsewhere. Select it again.') : t(err instanceof RangeError ? 'route_full' : 'storage_failed'));
        input.reportValidity();
        input.oninput = () => input.setCustomValidity('');
      } finally { savePending = false; }
    };
    actions.replaceChildren(form);
    input.focus(); input.select();
  }
  function clearRoute() {
    sticky = false;
    selected = [];
    tray.hidden = true;
    actions.replaceChildren();
    lineup.replaceChildren();
    start.setAttribute('aria-pressed', 'false');
    document.body.classList.remove('route-active');
    clearMarks();
    trace.setAttribute('hidden', '');
    layer.classList.remove('has-route');
    controls.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', 'false');
  }
  function clearMarks() {
    document.querySelectorAll('[data-step]').forEach(el => el.removeAttribute('data-step'));
  }
  function startTrace() {
    close();
    sticky = true;
    document.body.classList.add('route-active');
    start.setAttribute('aria-pressed', 'true');
    renderTray();
  }
  function renderTray() {
    clearMarks();
    const sharing = selected.some(x => x.shares);
    tray.hidden = !selected.length && !sticky;
    layer.classList.toggle('has-route', !tray.hidden);
    lineup.replaceChildren(); actions.replaceChildren();
    if (tray.hidden) return;
    if (!selected.length) {
      lineup.append(make('span', '', tr('点选或按住划过书签，最多 8 个', 'Click or trace up to 8 bookmarks')));
    }
    selected.forEach((item, i) => {
      const chip = button((i + 1) + '  ' + (sharing ? item.host : item.label) + '  ×', () => choose(item, true), 'orbit-chip');
      chip.title = item.shares ? item.detail + ' · ' + item.host : item.url;
      lineup.append(chip);
    });
    for (const el of layer.open ? targets.children : document.querySelectorAll('a[data-url]')) {
      const url = el.dataset.url || items[el.dataset.index]?.url;
      const step = selected.findIndex(x => x.url === url);
      if (step >= 0) el.dataset.step = step + 1;
    }
    if (selected.length) {
      const label = sharing ? tr('确认传递并打开', 'Share & open') : tr('打开所选', 'Open selected');
      actions.append(button(label + ' · ' + selected.length, () => launch(selected), 'orbit-button strong'));
      if (!sharing) actions.append(button(tr('存为场景', 'Save scene'), () => saveForm()));
    }
    actions.append(button(t('cancel'), () => {
      clearRoute();
      layer.classList.remove('has-route');
    }));
  }
  function choose(item, toggle = false) {
    if (!item?.url || !safe(item.url)) return;
    const i = selected.findIndex(x => x.url === item.url);
    if (i >= 0 && !toggle) return;
    if (i >= 0) selected.splice(i, 1);
    else if (selected.length < 8) selected.push(item);
    else return;
    renderTray();
  }

  function position() {
    const rect = field.getBoundingClientRect();
    const clamp = (n, size, margin) => Math.max(margin, Math.min(n, size - margin));
    const x = clamp(anchor ? anchor.x - rect.left : rect.width / 2, rect.width, wheel.offsetWidth / 2 + 98);
    const y = clamp(anchor ? anchor.y - rect.top : rect.height / 2, rect.height, wheel.offsetHeight / 2 + 42);
    wheel.style.left = x + 'px';
    wheel.style.top = y + 'px';
  }
  function foldIntoOrbit() {
    if (matchMedia('(prefers-reduced-motion: reduce), (max-width: 720px)').matches) return;
    const sources = new Map();
    for (const pill of grid.querySelectorAll('a.pill[data-url]')) {
      if (!sources.has(pill.dataset.url)) sources.set(pill.dataset.url, pill);
    }
    // Fly the marks, leaving the actual hit areas in place for a fast flick.
    for (const target of targets.children) {
      const icon = target.querySelector('.orbit-initial');
      const origin = sources.get(items[target.dataset.index].url)?.getBoundingClientRect();
      if (!origin?.width || origin.bottom < 0 || origin.top > innerHeight) continue;
      const end = icon.getBoundingClientRect();
      const x = origin.left + origin.width / 2 - end.left - end.width / 2;
      const y = origin.top + origin.height / 2 - end.top - end.height / 2;
      icon.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.48)', opacity: .45 },
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
      ], {duration: 260, easing: 'cubic-bezier(.2,.78,.2,1)'});
    }
  }
  function paintItems() {
    targets.replaceChildren();
    items.forEach((item, i) => {
      const el = button('', () => {
        if (item.run) { runImage(item); return; }
        if (item.shares || sticky || selected.length) choose(item, true);
        else launch([item]);
      }, 'orbit-item');
      el.dataset.index = i;
      if (item.key) el.dataset.key = item.key;
      const angle = 2 * Math.PI * i / items.length;
      el.style.left = 50 + Math.sin(angle) * 50 + '%';
      el.style.top = 50 - Math.cos(angle) * 50 + '%';
      el.style.setProperty('--tone', [16, 152, 212, 37, 320, 265][i]);
      const icon = make('span', 'orbit-initial');
      icon.setAttribute('aria-hidden', 'true');
      const symbols = { github: 'GH', stackoverflow: 'SO', translate: '译', source: '“”', chatgpt: 'AI',
        'image-webp': 'W', 'image-png': 'P', 'image-jpeg': 'J', 'image-size': '↔', 'image-color': '●' };
      icon.textContent = symbols[item.key] || Array.from(item.label.trim())[0]?.toUpperCase() || '↗';
      if (item.key === 'image-color' && /^#[a-f\d]{6,8}$/i.test(item.detail)) icon.style.color = item.detail;
      const title = make('span', 'orbit-copy');
      title.append(make('strong', '', item.label), make('small', '', item.detail));
      el.append(icon, title);
      el.title = item.host || item.url || item.detail;
      if (mode === 'links') {
        el.addEventListener('pointerenter', () => {
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(() => related(item), 580);
        });
        el.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      }
      targets.append(el);
    });
    renderTray();
  }
  function related(item) {
    if (!layer.open || mode !== 'links' || sticky || selected.length > 1) return;
    const same = links.filter(other => other !== item && other.group === item.group);
    let nearby = same;
    if (item.detail === 'github.com') {
      const repo = intentTools(item.url, settings.lang);
      nearby = repo.kind === 'github' ? repo.items.slice(1, 4) : [
        bookmark('https://github.com/pulls', 'Pull requests'), bookmark('https://github.com/issues', 'Issues'),
        bookmark('https://github.com/stars', 'Stars')];
    }
    if (!nearby.length) return;
    hub.replaceChildren(button('‹ ' + item.label, showLinks, 'orbit-back'));
    for (const x of nearby.slice(0, 3)) {
      const link = button(x.label, () => launch([x]), 'orbit-related');
      link.title = x.url;
      hub.append(link);
    }
  }
  function showLinks() {
    clearTimeout(hoverTimer);
    items = links.slice(page * 6, page * 6 + 6);
    hub.replaceChildren(make('small', '', 'Nookmark'), make('h2', 'display', t('orbit_name')));
    hub.append(make('p', '', items.length ? tr('停留展开同组书签', 'Hover for related links') : tr('还没有网页书签', 'No web bookmarks yet')));
    if (links.length > 6) {
      const pages = Math.ceil(links.length / 6);
      const pager = make('div', 'orbit-pages');
      const turn = delta => { page = (page + delta + pages) % pages; showLinks(); };
      const prev = button('‹', () => turn(-1)), next = button('›', () => turn(1));
      prev.setAttribute('aria-label', tr('上一组', 'Previous'));
      next.setAttribute('aria-label', tr('下一组', 'Next'));
      pager.append(prev, make('small', '', (page + 1) + ' / ' + pages), next);
      hub.append(pager);
    }
    status.textContent = tr('按住空格划向书签，松手打开 · 也可以直接粘贴文字或图片', 'Hold Space and sweep to a bookmark, or paste text or an image');
    controls.replaceChildren(button(tr('试试一段报错', 'Try a sample error'), () => show('tools', example)));
    const multi = button(t('route_name'), () => {
      if (sticky) clearRoute(); else sticky = true;
      multi.setAttribute('aria-pressed', String(sticky));
      renderTray();
    });
    multi.setAttribute('aria-pressed', String(sticky));
    controls.append(multi);
    paintItems();
  }
  function showTools(content) {
    const input = make('textarea');
    input.id = 'orbitText'; input.spellcheck = false;
    input.value = content;
    input.placeholder = tr('在这里粘贴、输入或拖入内容', 'Paste, type or drop content here');
    input.setAttribute('aria-label', input.placeholder);
    const label = make('strong');
    hub.replaceChildren(label, input);
    const refresh = () => {
      clearRoute();
      const result = intentTools(input.value, settings.lang);
      items = result.items;
      label.textContent = result.kind === 'empty' ? t('orbit_tools') : result.label;
      status.textContent = result.warning || (items.length
        ? tr('划过或点击工具进行多选 · 确认后内容将进入目标网址和浏览记录', 'Select tools by click or sweep. Confirmed text can appear in URLs and browser history.')
        : tr('支持报错、代码、网址、中英文和图片 · 在本机识别', 'Errors, code, links, text and images · Recognized locally'));
      paintItems();
    };
    input.oninput = refresh;
    controls.replaceChildren(button(tr('报错示例', 'Sample error'), () => show('tools', example)),
      button(tr('仓库示例', 'Sample repo'), () => show('tools', 'https://github.com/QuasarG/nookmark')),
      button(tr('选择图片', 'Choose image'), pickImage));
    refresh();
    if (!content) input.focus();
  }
  function pickImage() {
    const input = make('input');
    input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp';
    input.onchange = () => { if (input.files[0]) loadImage(input.files[0]); };
    input.click();
  }
  async function loadImage(file) {
    show('tools');
    const token = generation;
    status.textContent = t('wallpaper_loading');
    try {
      const result = await prepareIntentImage(file, settings.lang);
      if (token !== generation) { result.dispose(); return; }
      photo = result;
      const img = make('img');
      img.src = photo.preview; img.alt = '';
      hub.replaceChildren(img, make('strong', '', photo.label));
      items = photo.items;
      status.textContent = tr('图片仅在本机处理 · 点击工具执行', 'Processed on this device · Click a tool to run');
      controls.replaceChildren(button(tr('更换图片', 'Choose image'), pickImage), button(tr('输入文字', 'Text'), () => show('tools')));
      paintItems();
    } catch (err) { if (token === generation) status.textContent = err.message; }
  }
  async function runImage(item) {
    const token = generation;
    try {
      const message = await item.run();
      if (generation === token) status.textContent = message;
    } catch (err) { if (generation === token) status.textContent = err.message; }
  }
  function reset() {
    clearTimeout(hoverTimer);
    generation++;
    photo?.dispose(); photo = null;
    items = []; page = 0;
    clearRoute();
    hub.replaceChildren(); targets.replaceChildren(); controls.replaceChildren(); status.textContent = '';
    layer.classList.remove('has-route');
  }
  function close() {
    gestures.cancel();
    reset();
    if (layer.open) layer.close();
    document.body.append(trace, tray);
  }
  function show(next, content = '', point = null) {
    reset();
    anchor = point;
    mode = next;
    layer.dataset.mode = mode;
    layer.append(trace, tray);
    wheel.hidden = mode === 'scenes';
    library.hidden = !wheel.hidden;
    for (const btn of $('orbitModes').children) btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    if (!layer.open) layer.showModal();
    if (mode === 'links') { links = orderLinks(); showLinks(); }
    if (mode === 'tools') showTools(content);
    if (mode === 'scenes') showLibrary();
    if (mode === 'links' || mode === 'tools' && content) {
      hub.tabIndex = -1;
      hub.focus({ preventScroll: true });
    }
    position();
    if (mode === 'links') foldIntoOrbit();
  }
  function receive(data, over) {
    const file = data.files?.[0];
    if (file) { loadImage(file); return; }
    const value = data.getData('text/plain') || data.getData('text/uri-list');
    if (!value.trim()) return;
    show('tools', value);
    if (over && safe(over.dataset.url)) {
      const domain = extractDomain(over.dataset.url);
      const match = items.find(x => extractDomain(x.url) === domain);
      if (match) choose(match);
      else if (items.length) status.textContent = tr('该书签没有对应动作，请选择其他工具。', 'No action for this bookmark. Choose a tool instead.');
    }
  }
  $('orbitOpen').onclick = () => show('links');
  $('orbitClose').onclick = close;
  start.onclick = () => sticky ? close() : startTrace();
  for (const el of $('orbitModes').children) el.onclick = () => show(el.dataset.mode);
  layer.addEventListener('cancel', e => { e.preventDefault(); close(); });
  layer.addEventListener('click', e => { if (e.target === field || e.target === layer) close(); });
  window.addEventListener('resize', () => { if (layer.open) position(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.shortcutMemory) memory.read().then(setHistory).catch(() => featureNotice('storage_failed'));
  });
  const gestures = bindOrbitGestures({
    layer, trace, tray, start, show, close, receive, choose, launch, bookmarkAt,
    get active() { return sticky; }, get selected() { return selected; },
    get mode() { return mode; }, get items() { return items; },
  });
  memory.read().then(setHistory).catch(() => featureNotice('storage_failed'));
  if (!HAS_CHROME && new URLSearchParams(location.search).get('demo') === 'orbit') show('tools', example);
  function follow(e, link) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button ||
        link.target === '_blank' || !safe(link.dataset.url)) {
      bumpCount(link.dataset.url);
      return;
    }
    e.preventDefault();
    launch([bookmarkAt(link)]);
  }
  return { learn, drawStrip, follow, launch };
}
