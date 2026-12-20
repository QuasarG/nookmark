// Page-only controller. Model output always passes through an editable plan for manual runs.
function bindOrganizer() {
  const dialog = $('organizeDialog'), nav = $('organizeNav'), body = $('organizeBody');
  const foot = $('organizeFoot'), status = $('organizeStatus'), exit = $('organizeClose');
  const digest = $('organizeDigest'), count = $('organizeCount'), storage = chrome.storage.local;
  const store = createOrganizerStore(chrome.bookmarks, storage);
  const tr = (zh, en) => settings.lang === 'zh' ? zh : en;
  let view, inbox = [], tree, plan = [], controller, writing = false, revision = 0;
  const make = (tag, css, label) => {
    const node = document.createElement(tag);
    if (css) node.className = css;
    if (label != null) node.textContent = label;
    return node;
  };
  function button(label, action, css = 'text-button') {
    const el = make('button', css, label);
    el.type = 'button';
    el.onclick = async () => {
      if (writing) return;
      try { await action(); } catch (err) { warn(err); }
    };
    return el;
  }
  const note = label => make('p', 'org-note', label);
  const primary = (label, action) => button(label, action, 'primary-button');
  function say(text = '', bad = false) {
    status.hidden = !text;
    status.textContent = text;
    status.classList.toggle('bad', bad);
  }
  function warn(err) {
    if (err?.name === 'AbortError') return;
    const errors = {
      baseUrl: tr('请填写 HTTPS 接口地址，本机可用 HTTP。', 'Use HTTPS or a local HTTP endpoint.'),
      apiKey: tr('请填写有效的 API Key。变更接口后需重新输入。', 'Enter an API key. Re-enter it if you changed the endpoint.'),
      model: tr('请填写模型名称。', 'Enter a model name.'),
      permission: tr('尚未获得此接口的访问权限。', 'Access to the endpoint has not been granted.'),
      network: tr('无法连接接口，请检查地址、网络和访问权限。', 'Cannot reach the endpoint. Check its URL and access permissions.'),
      notFound: tr('找不到接口，请确认 Base URL 是否需要带 /v1。', 'Endpoint not found. Check whether the base URL needs /v1.'),
      auth: tr('鉴权失败，请检查密钥和模型权限。', 'Authentication failed. Check the key and model access.'),
      server: tr('接口暂时不可用。', 'The provider is unavailable.'),
      badRequest: tr('请求被拒绝，请检查模型名及 Chat Completions 兼容性。', 'Check the model and Chat Completions support.'),
      rateLimit: tr('请求过于频繁或额度不足，请稍后再试。', 'Rate or quota limit reached. Try again later.'),
      timeout: tr('等待模型回复超时，请重试。', 'The request timed out. Please retry.'),
      invalidResponse: tr('模型没有返回完整的文本。', 'The model did not return a complete response.'),
      invalidPlan: tr('未获得有效的分类方案，书签保持不变。', 'No valid classification plan. No changes were made.'),
    };
    say(errors[err?.code] || tr('操作未完成，请检查存储和权限，已移动的书签可在整理历史中查看。', 'Check storage and permissions. See History for completed moves.'), true);
  }
  function header(title, description) {
    const section = make('div', 'org-intro');
    section.append(make('h3', '', title), note(description));
    body.append(section);
  }
  function rootTitle(id) {
    return tree?.roots.find(root => root.id === id)?.title || bookmarkNodes.get(id)?.title || tr('书签栏', 'Bookmarks');
  }
  const labelOf = row => row.title || organizerHost(row.url);
  const fullPath = (id, path) => [rootTitle(id), ...path].join(' / ');
  const pathKey = path => JSON.stringify(path.map(name => name.trim().normalize('NFC').toLowerCase()));
  const samePath = (a, b) => pathKey(a) === pathKey(b);
  const notices = kind => inbox.filter(n => n.kind === kind);
  const recordCount = kind => notices(kind).reduce((total, n) => total + n.records.length, 0);

  function showDigest() {
    const auto = recordCount('auto'), pending = recordCount('review');
    count.textContent = pending || auto || '!';
    digest.hidden = count.hidden = !inbox.length;
    digest.replaceChildren();
    if (digest.hidden) return;
    const text = [
      auto && tr('已整理 ' + auto + ' 个新书签', auto + ' bookmarks filed'),
      pending && tr(pending + ' 个待确认', pending + ' to review'),
      notices('error').length && tr('有书签未能整理', 'Some bookmarks were skipped'),
    ].filter(Boolean).join(' · ');
    digest.append(make('span', '', text), button(tr('查看', 'Review'), () => open('inbox')));
    const last = notices('auto')[0];
    if (last) digest.append(button(tr('撤销最近一批', 'Undo latest'), async () => {
      await open('inbox');
      if (dialog.open) await undo(last.batchId);
    }));
    const dismiss = button('×', () => acknowledge(inbox), 'org-x');
    dismiss.setAttribute('aria-label', tr('忽略这批通知并保留当前分类', 'Dismiss and keep current folders'));
    dismiss.title = dismiss.getAttribute('aria-label');
    digest.append(dismiss);
  }
  async function readInbox() {
    inbox = (await storage.get('organizerInbox')).organizerInbox || [];
    showDigest();
  }
  async function acknowledge(batch, ids) {
    if (!batch.length) return;
    const result = await chrome.runtime.sendMessage({ type: 'organizer:dismiss', keys: batch.map(n => n.key), ids });
    if (!result?.ok) throw new Error('dismiss');
    await readInbox();
  }
  function tabs() {
    nav.replaceChildren();
    for (const [id, text] of [
      ['plan', tr('全量整理', 'Organize')], ['inbox', tr('新收藏', 'New bookmarks')],
      ['history', tr('整理历史', 'History')], ['settings', tr('接口设置', 'Connection')],
    ]) {
      const tab = button(text, () => navigate(id), 'org-tab');
      tab.dataset.page = id;
      tab.setAttribute('aria-pressed', String(view === id));
      nav.append(tab);
    }
  }
  async function open(page) {
    closeSidebarMobile();
    $('organizeMode').textContent = HAS_CHROME ? '' : tr('本地演示', 'Local demo');
    if (!dialog.open) dialog.showModal();
    await readInbox();
    if (!dialog.open) return;
    await navigate(page || (inbox.length ? 'inbox' : 'plan'));
  }
  async function navigate(next) {
    if (controller || writing) return;
    const version = ++revision;
    view = next;
    tabs();
    body.replaceChildren(); foot.replaceChildren(); say();
    body.scrollTop = 0;
    if (view === 'history') {
      const batches = await store.history();
      if (revision === version) historyView(batches);
    } else if (view === 'settings') {
      const saved = (await storage.get('organizerSettings')).organizerSettings;
      if (revision === version) settingsView(saved);
    } else if (view === 'inbox') {
      await readInbox();
      if (revision !== version) return;
      if (recordCount('review')) {
        tree = await organizerSnapshot(chrome.bookmarks);
        if (revision !== version) return;
      }
      inboxView();
    } else if (plan.length) review(plan);
    else {
      const config = HAS_CHROME ? await organizerConfig(storage) : null;
      if (revision === version) startView(config);
    }
  }
  function lock(value) {
    nav.inert = body.inert = value;
    exit.disabled = writing;
    for (const el of foot.querySelectorAll('button')) el.inert = value;
  }

  function settingsView(saved) {
    header(tr('连接你的模型', 'Connect a model'), tr('使用兼容 OpenAI Chat Completions 的接口。密钥仅保存在本机扩展存储中，不会跟随浏览器同步。', 'Use an OpenAI-compatible Chat Completions endpoint. The key stays in local extension storage, outside browser sync.'));
    if (!HAS_CHROME) {
      body.append(note(tr('演示页面不接收密钥。请在已安装的扩展里设置接口。', 'The demo never accepts keys. Configure the installed extension.')));
      foot.append(primary(tr('查看演示', 'Try the demo'), () => navigate('plan')));
      return;
    }
    const form = make('form', 'org-settings');
    form.autocomplete = 'off';
    function field(id, label, placeholder, value = '') {
      const group = make('label', '', label), input = make('input');
      input.id = id; input.placeholder = placeholder; input.value = value;
      input.spellcheck = false;
      group.append(input); form.append(group);
      return input;
    }
    const base = field('orgBase', 'Base URL', 'https://api.example.com/v1', saved?.baseUrl);
    const model = field('orgModel', tr('模型名称', 'Model'), tr('按服务商提供的名称填写', 'Provider model ID'), saved?.model);
    const key = field('orgKey', 'API Key', saved?.apiKey ? tr('已保存，留空沿用原密钥', 'Saved. Leave empty to reuse.') : 'sk-…');
    key.type = 'password'; key.autocomplete = 'new-password';
    const toggle = make('label', 'org-toggle'), automatic = make('input');
    automatic.type = 'checkbox'; automatic.id = 'orgAuto'; automatic.checked = !!saved?.automatic;
    toggle.append(automatic, make('span', '', tr('自动整理新收藏', 'Automatically file new bookmarks')));
    form.append(toggle, note(tr('新收藏保留约 30 秒供你调整。模型把握达到 90% 时允许新建文件夹并移动，其余由你确认。下次打开新标签页可查看结果和撤销。', 'Allow about 30 seconds for edits. At 90% model confidence, create folders and move automatically. Review other suggestions or undo on your next new tab.')));
    const privacy = note(tr('开启后，新收藏的标题、域名、标签及文件夹名会发给该接口，可能产生费用。不会发送网址路径、查询参数或网页正文。', 'When enabled, new titles, hosts, tags and folder names go to this endpoint. Charges may apply. URL paths, query strings and page content are excluded.'));
    form.append(privacy);
    form.onsubmit = e => e.preventDefault();
    body.append(form);
    const disconnect = button(tr('断开接口', 'Disconnect'), async () => {
      await storage.set({ organizerSettings: null });
      plan = [];
      await navigate('settings');
      say(tr('已停用自动整理并清除保存的接口和密钥。', 'Saved credentials cleared. Automatic filing is off.'));
    });
    disconnect.hidden = !saved;

    async function connect(testOnly) {
      const baseUrl = base.value.trim(), modelName = model.value.trim();
      const endpoint = organizerEndpoint(baseUrl);
      const reuse = saved?.baseUrl && organizerEndpoint(saved.baseUrl).href === endpoint.href;
      const config = { baseUrl, model: modelName, apiKey: key.value.trim() || (reuse ? saved.apiKey : ''),
        automatic: automatic.checked, lang: settings.lang };
      organizerClient(config);
      const token = revision;
      controller = new AbortController();
      lock(true);
      try {
        const granted = await chrome.permissions.request(organizerPermission(baseUrl));
        if (revision !== token) return;
        if (!granted) throw organizerError('permission');
        if (reuse && !key.value.trim()) {
          const current = (await storage.get('organizerSettings')).organizerSettings;
          if (revision !== token) return;
          if (!current || current.baseUrl !== saved.baseUrl || current.apiKey !== saved.apiKey) throw organizerError('apiKey');
        }
        if (testOnly) {
          say(tr('正在测试连接，不发送书签…', 'Testing without bookmarks…'));
          await organizerTest(config, controller.signal);
          if (revision !== token) return;
          say(tr('连接成功。测试没有保存设置。', 'Connected. Settings were not saved.'));
        } else {
          await storage.set({ organizerSettings: config });
          if (revision !== token) return;
          saved = config;
          disconnect.hidden = false;
          key.value = '';
          key.placeholder = config.apiKey ? tr('已保存，留空沿用原密钥', 'Saved. Leave empty to reuse.') : 'sk-…';
          plan = [];
          say(config.automatic ? tr('已保存，自动整理仅对新收藏生效。', 'Saved. Auto filing applies to new bookmarks only.') : tr('已保存，自动整理已关闭。', 'Saved. Automatic filing is off.'));
        }
      } finally {
        if (revision === token) { controller = null; lock(false); }
      }
    }
    foot.append(disconnect, button(tr('测试连接', 'Test connection'), () => connect(true)),
      primary(tr('保存设置', 'Save settings'), () => connect(false)));
  }

  function startView(config) {
    if (HAS_CHROME && !config) {
      header(tr('先连接一个模型', 'Connect a model first'), tr('保存接口之后，才可以生成全量方案。你可以先预览，再决定要移动哪些书签。', 'Save your endpoint before requesting a plan. Review each destination before applying.'));
      foot.append(primary(tr('设置接口', 'Set up'), () => navigate('settings')));
      return;
    }
    header(tr('按用途整理已有书签', 'Group bookmarks by purpose'), tr('根据书签标题、标签、网站域名和已有分组规划目录。保留合适的分组，必要时建立最多四级子文件夹。', 'Use titles, tags, hosts and existing folders to plan up to four levels of subfolders.'));
    const details = make('div', 'org-steps');
    for (const [title, description] of [
      [tr('选范围', 'Choose scope'), tr('先在本机统计可分析的网页书签。', 'Count eligible bookmarks on this device.')],
      [tr('看方案', 'Review'), tr('确认发送范围后生成方案，可逐项改路径。', 'Confirm the data scope and edit proposed paths.')],
      [tr('再移动', 'Apply'), tr('只移动你选中的书签，30 天内可撤销。', 'Move selected items only. Undo within 30 days.')],
    ]) {
      const tile = make('div');
      tile.append(make('strong', '', title), note(description));
      details.append(tile);
    }
    body.append(details);
    if (config) body.append(note(organizerEndpoint(config.baseUrl).host + ' · ' + config.model));
    else body.append(note(tr('此处仅使用演示书签与预设建议，不连接模型。', 'Sample bookmarks and preset suggestions only. No model connection.')));
    foot.append(primary(tr('选择范围', 'Choose scope'), async () => {
      const version = revision;
      const snapshot = await organizerSnapshot(chrome.bookmarks);
      if (version !== revision) return;
      tree = snapshot;
      scopeView(config);
    }));
  }
  function scopeView(config) {
    body.replaceChildren(); foot.replaceChildren();
    header(tr('选择分析范围', 'Choose scope'), tr('不同根目录分开整理，书签不会在根目录间移动。', 'Each browser root is organized independently.'));
    const select = make('select');
    select.id = 'orgScope';
    select.setAttribute('aria-label', tr('分析范围', 'Scope'));
    select.add(new Option(tr('全部可用书签', 'All eligible bookmarks'), ''));
    for (const root of tree.roots) select.add(new Option(root.title, root.id));
    const summary = make('p', 'org-summary');
    const submit = primary(tr('生成方案', 'Generate plan'), async () => {
      const rows = tree.records.filter(row => !select.value || row.rootId === select.value);
      await analyze(config, rows);
    });
    select.onchange = () => {
      const rows = tree.records.filter(row => !select.value || row.rootId === select.value);
      const calls = tree.roots.reduce((n, r) => n + Math.ceil(rows.filter(x => x.rootId === r.id).length / 16), 0);
      summary.textContent = tr('将分析 ' + rows.length + ' 个书签', rows.length + ' eligible bookmarks') +
        (config ? tr('，约 ' + calls + ' 次请求', ' · About ' + calls + ' requests') : '');
      submit.disabled = !rows.length;
    };
    select.onchange();
    body.append(select, summary, note(config ?
      tr('生成时，将向 ' + organizerEndpoint(config.baseUrl).host + ' 发送标题、域名、标签和文件夹名（包括隐藏文件夹），可能产生费用。不发送网址路径、参数或网页正文。', 'Sends titles, hosts, tags and folder names (including hidden folders) to ' + organizerEndpoint(config.baseUrl).host + '. Charges may apply. No URL paths, query or page contents.') :
      tr('使用本地演示数据，不调用外部接口。', 'Local demo only. No external requests.')));
    foot.append(button(tr('返回', 'Back'), () => navigate('plan')), submit);
  }

  function example(rows) {
    const news = [tr('资讯', 'News'), tr('科技', 'Technology')];
    const demos = new Map([
      ['17', [news, .96]], ['18', [news, .93]],
      ['21', [[tr('生活', 'Life'), tr('天气', 'Weather')], .98]],
      ['160', [[tr('设计灵感', 'Design'), 'UI'], .74]],
    ]);
    return rows.filter(r => demos.has(r.id)).map(r => {
      const [path, confidence] = demos.get(r.id);
      return { id: r.id, path, confidence, reason: tr('本地演示建议', 'Sample suggestion') };
    });
  }
  async function analyze(config, rows) {
    if (controller) return;
    const version = revision;
    controller = new AbortController();
    const signal = controller.signal;
    lock(true);
    const oldFoot = [...foot.children];
    foot.replaceChildren(button(tr('停止生成', 'Stop'), () => controller.abort()));
    const progress = n => say(tr('正在分析 ', 'Analyzing ') + n + ' / ' + rows.length);
    progress(0);
    try {
      const suggestions = [];
      let done = 0;
      for (const root of tree.roots) {
        const records = rows.filter(r => r.rootId === root.id);
        if (!records.length) continue;
        const predictions = config ? await organizerPlan(config, records, tree.foldersByRoot[root.id], signal,
          n => progress(done + n)) : example(records);
        done += records.length;
        const byId = new Map(predictions.map(p => [p.id, p]));
        for (const row of records) {
          const proposal = byId.get(row.id);
          if (!config && !proposal) continue;
          const suggested = proposal?.path || [];
          if (suggested.length && samePath(row.path, suggested)) continue;
          suggestions.push({ ...row, suggested, confidence: proposal?.confidence || 0,
            reason: proposal?.reason || '', selected: !!suggested.length && proposal.confidence >= .90 });
        }
      }
      if (signal.aborted || revision !== version) return;
      plan = suggestions;
      if (!plan.length) {
        say(tr('当前范围没有需要移动的书签。', 'No changes suggested for this scope.'));
        return;
      }
      say();
      review(plan);
    } catch (err) {
      if (revision === version) {
        if (signal.aborted) say(tr('生成已停止，未修改书签。', 'Stopped. Bookmarks are unchanged.'));
        else warn(err);
      }
    } finally {
      if (revision === version) {
        controller = null;
        if (!plan.length) foot.replaceChildren(...oldFoot);
        lock(false);
      }
    }
  }
  function line(row, from, to) {
    const info = make('div', 'org-info');
    info.append(make('strong', '', labelOf(row)), note(from + ' → ' + to));
    return info;
  }
  function receipt(row, action) {
    const el = make('div', 'org-receipt');
    el.append(line(row, fullPath(row.oldRootId, row.oldPath), fullPath(row.rootId, row.path)));
    if (action) el.append(action);
    return el;
  }
  const entryFor = row => ({ ...row, oldRootId: row.rootId, oldPath: row.path, path: row.suggested });
  function review(rows, messages = []) {
    const incoming = messages.length > 0;
    if (!incoming) {
      body.replaceChildren(); foot.replaceChildren(); body.scrollTop = 0;
    }
    header(incoming ? tr('等你确认', 'Needs your review') : tr('检查建议目录', 'Review destinations'),
      incoming ? tr('可用 / 修改层级。「移到这里」会直接移动这条书签，可在历史中撤销。', 'Edit levels with /. Move here files one bookmark immediately. Undo from History.') :
        tr('用 / 分隔层级，最多四级。只勾选想移动的书签。百分比是模型自评。', 'Separate up to four levels with /. Select what to move. Percentages are model estimates.'));
    const lists = new Map();
    const group = make('div', 'org-review');
    const confirm = primary('', () => confirmView(rows.filter(r => r.selected), messages, () => {
      if (incoming) inboxView(rows, messages);
      else review(rows);
    }));
    const boxes = [];
    const all = button('', () => {
      const select = boxes.some(b => !b.disabled && !b.checked);
      boxes.forEach((b, i) => { rows[i].selected = b.checked = !b.disabled && select; });
      update();
    });
    function update() {
      const n = rows.filter(row => row.selected).length;
      confirm.disabled = !n;
      confirm.textContent = tr('核对 ' + n + ' 项', 'Review ' + n);
      all.textContent = boxes.some(b => !b.disabled && !b.checked) ? tr('全选', 'Select all') : tr('全不选', 'Deselect all');
    }
    for (const row of rows) {
      if (!lists.has(row.rootId)) {
        const list = make('datalist');
        list.id = 'orgPaths' + lists.size;
        const options = [...(tree.foldersByRoot[row.rootId] || []), ...rows.filter(r => r.rootId === row.rootId).map(r => r.suggested)];
        const unique = new Set(options.filter(path => path.length && path.length <= 4 && path.every(s => !s.includes('/'))).map(path => path.join(' / ')));
        for (const name of unique) list.append(new Option(name, name));
        group.append(list);
        lists.set(row.rootId, list.id);
      }
      const el = make('div', 'org-row');
      const box = make('input'), field = make('input'), info = make('label', 'org-info');
      box.type = 'checkbox'; box.id = 'orgPick' + boxes.length;
      boxes.push(box); info.htmlFor = box.id;
      info.append(make('strong', '', labelOf(row)), note(organizerHost(row.url) + ' · ' + fullPath(row.rootId, row.path)));
      const dest = make('div', 'org-destination');
      field.type = 'text'; field.setAttribute('list', lists.get(row.rootId));
      field.setAttribute('aria-label', labelOf(row) + tr(' 的目标目录', ' destination'));
      field.value = row.suggested.join(' / ');
      field.placeholder = tr('输入目标目录', 'Enter a destination');
      const hint = note('');
      dest.append(field, hint);
      const reason = row.confidence ? Math.floor(row.confidence * 100) + '% · ' + row.reason :
        row.reason || tr('没有明确建议，请自行选择目录。', 'No suggestion. Pick a folder.');
      const accept = incoming && button(tr('移到这里', 'Move here'), () => commit([entryFor(row)], messages));
      function validate(edited) {
        const path = field.value.split('/').map(s => s.trim());
        const valid = path.length <= 4 && path.every(s => s && !/[\\\x00-\x1f\x7f]|^\.{1,2}$/.test(s) && [...s].length <= 48);
        const same = valid && samePath(row.path, path);
        box.disabled = !valid || same;
        if (accept) accept.disabled = box.disabled;
        if (edited) {
          row.suggested = path;
          row.edited = true;
        }
        row.selected = box.checked = !box.disabled && (edited || !!row.selected);
        const invalid = !valid && !!field.value.trim();
        field.setAttribute('aria-invalid', String(invalid));
        hint.textContent = invalid ? tr('请填写 1–4 级目录，每级最多 48 字。', 'Use 1–4 names of at most 48 characters.') :
          same ? tr('已在此目录', 'Already there') : row.edited ? tr('手动指定', 'Edited') : reason;
      }
      validate(false);
      box.onchange = () => { row.selected = box.checked; update(); };
      field.oninput = () => { validate(true); update(); };
      el.append(box, info, dest);
      if (incoming) {
        const actions = make('div', 'org-actions');
        actions.append(accept, button(tr('忽略', 'Skip'), async () => {
          const version = revision;
          await acknowledge(messages, [row.id]);
          if (version !== revision) return;
          const rest = rows.filter(r => r !== row);
          if (rest.length) inboxView(rest, messages);
          else await navigate('inbox');
        }));
        el.append(actions);
      }
      group.append(el);
    }
    body.append(group);
    if (!incoming) foot.append(button(tr('重新选择', 'Start over'), async () => {
      plan = [];
      await navigate('plan');
    }));
    foot.append(all, confirm);
    update();
  }
  function confirmView(rows, messages, back) {
    body.replaceChildren(); foot.replaceChildren(); say(); body.scrollTop = 0;
    const additions = new Set();
    const known = new Set();
    const folderKey = (rootId, path) => rootId + ':' + pathKey(path);
    for (const [id, paths] of Object.entries(tree.foldersByRoot)) {
      for (const path of paths) known.add(folderKey(id, path));
    }
    const entries = rows.map(row => {
      row.suggested.forEach((_, i) => {
        const key = folderKey(row.rootId, row.suggested.slice(0, i + 1));
        if (!known.has(key)) additions.add(key);
      });
      return entryFor(row);
    });
    header(tr('移动 ' + rows.length + ' 个书签，预计新建 ' + additions.size + ' 个文件夹',
      'Move ' + rows.length + ' bookmarks · ' + additions.size + ' new folders expected'),
      HAS_CHROME ? tr('确认后将直接更改浏览器书签，可能同步至其他设备。原文件夹会保留。', 'Changes browser bookmarks and may sync across devices. Original folders stay in place.') :
        tr('演示仅会更改此页的样例书签。', 'Only local sample bookmarks will change.'));
    for (const entry of entries) body.append(receipt(entry));
    foot.append(button(tr('返回修改', 'Edit'), back), primary(tr('确认移动', 'Move bookmarks'), () => commit(entries, messages)));
  }


  function inboxView(edited, messages = notices('review')) {
    body.replaceChildren(); foot.replaceChildren(); body.scrollTop = 0;
    if (!inbox.length) {
      header(tr('没有待处理的新收藏', 'Nothing to review'), tr('开启自动整理后，结果和待确认的书签会出现在这里。', 'Enable automatic filing to see results and suggestions here.'));
      foot.append(button(tr('接口设置', 'Connection'), () => navigate('settings')));
      return;
    }
    const failed = notices('error');
    if (failed.length) {
      const el = make('div', 'org-receipt');
      el.append(note(tr('有新收藏未完成整理，请检查接口或整理历史。', 'Some bookmarks could not be filed. Check Connection and History.')),
        button(tr('知道了', 'Dismiss'), async () => { await acknowledge(failed); await navigate('inbox'); }));
      body.append(el);
    }
    if (messages.length) review(edited || messages.flatMap(m => m.records.map(row => ({ ...row, selected: false }))), messages);
    for (const batch of notices('auto')) {
      const group = make('div', 'org-section');
      group.append(make('strong', '', tr('已自动整理', 'Auto filed') + ' · ' + batch.records.length),
        button(tr('撤销本批', 'Undo batch'), () => undo(batch.batchId)),
        button(tr('知道了', 'Dismiss'), async () => { await acknowledge([batch]); await navigate('inbox'); }));
      body.append(group);
      for (const row of batch.records) {
        body.append(receipt(entryFor(row)));
      }
    }
    if (!messages.length) {
      const shown = inbox;
      foot.append(primary(tr('全部已读', 'Dismiss all'), async () => {
        await acknowledge(shown);
        await navigate('inbox');
      }));
    }
  }

  function historyView(batches) {
    header(batches.length ? tr('最近 30 天', 'Last 30 days') : tr('暂无可撤销的移动', 'No moves to undo'),
      tr('撤销会尝试恢复原目录和顺序。保留新建的文件夹，跳过已改动的书签。', 'Restore the original folder and order where possible. New folders stay and modified bookmarks are skipped.'));
    for (const batch of batches) {
      const group = make('div', 'org-section');
      const when = new Date(batch.at).toLocaleString(settings.lang, { dateStyle: 'medium', timeStyle: 'short' });
      const source = batch.source === 'monthly' ? tr('每月清理', 'Monthly review') :
        batch.source === 'auto' ? tr('自动', 'Automatic') : tr('手动', 'Manual');
      group.append(make('strong', '', [source, when, batch.moved.length].join(' · ')),
        button(tr('撤销本批', 'Undo batch'), () => undo(batch.id)));
      body.append(group);
      for (const row of batch.moved) {
        body.append(receipt(row, button(tr('撤销', 'Undo'), () => undo(batch.id, [row.id]))));
      }
    }
    foot.append(button(tr('完成', 'Done'), () => dialog.close()));
  }

  async function write(operation, next) {
    writing = true;
    lock(true);
    let result, refreshError = false;
    try {
      result = await operation((done, total) => say(tr('处理中 ', 'Working ') + done + ' / ' + total));
      try { await refreshBookmarks(); } catch { refreshError = true; }
    } finally {
      writing = false;
      lock(false);
    }
    await navigate(next);
    const n = (result.restored || result.moved).length;
    const summary = result.restored ? tr('已恢复 ' + n + ' 个书签', n + ' restored') : tr('已移动 ' + n + ' 个书签', n + ' moved');
    const skipped = result.skipped.length;
    const detail = skipped ? tr('，跳过 ' + skipped + ' 个。请检查书签变动、同名目录或存储空间。', ' · ' + skipped + ' skipped. Check for changes, duplicate folders or storage issues.') :
      !n ? tr('。记录已过期或已撤销。', '. This batch has expired or was undone.') : '';
    say(summary + detail + (refreshError ? tr(' 请刷新页面。', ' Refresh this page.') : ''), !!skipped || refreshError);
  }
  async function commit(entries, messages) {
    await write(async progress => {
      const result = await store.apply(entries, progress);
      const moved = new Set(result.moved.map(row => row.id));
      plan = plan.filter(row => !moved.has(row.id));
      if (messages.length && moved.size) await acknowledge(messages, [...moved]);
      return result;
    }, messages.length ? 'inbox' : 'history');
  }
  async function undo(batchId, ids) {
    const messages = notices('auto').filter(n => n.batchId === batchId);
    await write(async progress => {
      const result = await store.undo(batchId, ids, progress);
      if (messages.length && !result.skipped.length && !ids) await acknowledge(messages);
      else if (messages.length && result.restored.length) await acknowledge(messages, result.restored.map(row => row.id));
      return result;
    }, view === 'inbox' ? 'inbox' : 'history');
  }

  $('organizeOpen').onclick = async () => {
    try { await open(); } catch (err) { warn(err); }
  };
  exit.onclick = () => { if (!writing) dialog.close(); };
  dialog.addEventListener('cancel', event => {
    if (writing) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    revision++;
    controller?.abort();
    controller = null;
    lock(false);
    body.replaceChildren(); foot.replaceChildren(); say();
    plan = []; tree = null;
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.organizerInbox) {
      inbox = changes.organizerInbox.newValue || [];
      showDigest();
    }
    if (changes.organizerSettings) {
      plan = [];
      if (view === 'plan' && dialog.open && !writing) {
        controller?.abort();
        controller = null;
        lock(false);
        navigate('plan').catch(warn);
      }
    }
  });
  async function init() {
    await readInbox();
    if (HAS_CHROME) await chrome.runtime.sendMessage({ type: 'organizer:process' });
  }
  init().catch(() => { /* The worker can restart independently of the new tab. */ });
}
