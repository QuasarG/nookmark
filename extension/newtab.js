// ============================================================
// Nookmark v2 — 淡彩档案馆
// 左侧栏导航 + 瀑布流淡彩卡片 + 频率统计 + 搜索升级
// ============================================================

// ===== i18n =====
const T = {
  en: {
    tab_title: 'Start Here~',
    settings: 'Settings', settings_appearance: 'Appearance', close: 'Close',
    settings_lang: 'Language', settings_lang_desc: 'Select the UI language.',
    settings_theme: 'Theme', settings_theme_desc: 'Paper or ink.',
    theme_light: 'Light', theme_dark: 'Dark', theme_system: 'System',
    settings_density: 'Density', settings_density_desc: 'Card size and spacing.',
    density_comfy: 'Comfy', density_compact: 'Compact',
    settings_search: 'Search',
    settings_engine: 'Web Search Engine', settings_engine_desc: 'Used when no bookmarks match and you press Enter.',
    settings_search_other: 'Include Other Bookmarks', settings_search_other_desc: 'Also search outside the bookmarks bar.',
    settings_behavior: 'Behavior',
    settings_show_clock: 'Show Clock', settings_show_clock_desc: 'Display the clock and greeting in the sidebar.',
    settings_show_seconds: 'Show Seconds', settings_show_seconds_desc: 'Display seconds on the clock.',
    settings_clock_roll: 'Clock Roll Effect', settings_clock_roll_desc: 'Rolling transition when digits change.',
    settings_open_new_tab: 'Open in New Tab', settings_open_new_tab_desc: 'Open bookmarks in a new tab instead of the current one.',
    saved: 'Saved.',
    nav_all: 'All Bookmarks', nav_recent: 'Recently Added',
    sec_bar: 'Bookmarks Bar', sec_pinned: 'Pinned', pinned_empty: 'Right-click a link to pin it', pin: 'Pin link', unpin: 'Unpin link', sec_recent_top: 'Last 7 Days · Top 5', sec_recent_empty: 'No clicks yet', sec_other: 'Other Bookmarks', sec_hidden: 'Hidden',
    drag_hint: 'Click a title to edit its layout or drag to move', order_saved: 'Card order saved', undo: 'Undo',
    menu_link: 'Bookmark link', menu_folder: 'Folder', menu_page: 'This page', menu_input: 'Search box',
    menu_open: 'Open link', menu_open_new: 'Open in new tab', menu_copy_link: 'Copy link', menu_copy_text: 'Copy selected text',
    menu_show_folder: 'Open folder', menu_hide_folder: 'Hide folder', menu_restore_folder: 'Restore folder',
    menu_search: 'Search bookmarks', menu_select_all: 'Select all', menu_cut: 'Cut', menu_copy: 'Copy', menu_paste: 'Paste', menu_clear_search: 'Clear search',
    menu_all: 'All bookmarks', menu_settings: 'Settings', menu_reload: 'Refresh page', menu_top: 'Back to top',
    menu_copied: 'Copied to clipboard', menu_copy_failed: 'Clipboard unavailable',
    sidebar_restore: 'Restore', sidebar_no_bookmarks: 'No bookmarks',
    card_bookmarks_bar: 'Bookmarks Bar',
    search_placeholder: 'Search bookmarks — Enter searches the web',
    results_title: 'Results',
    no_results_title: 'No bookmarks match',
    search_web_with: 'Search with', search_press_enter: 'Press Enter to search with',
    recent_empty: 'Nothing has been bookmarked yet.',
    card_hide: 'Hide folder',
    card_resize: 'Drag horizontally or use Left/Right to resize by whole columns · Double-click or press Enter for automatic width', width_saved: 'Card width saved',
    loading: 'Loading your archive…',
    empty_title: 'Your bookmarks bar is empty.',
    empty_desc: 'Curate your collection and return.',
    error_desc: 'Could not load bookmarks.',
    greeting_night: 'Late night reading.',
    greeting_morning: 'Good morning, archivist.',
    greeting_noon: 'Good afternoon, curator.',
    greeting_evening: 'Good evening, collector.',
    greeting_late: 'Night browsing, keeper of bookmarks.',
  },
  zh: {
    tab_title: '从这里启程~',
    settings: '设置', settings_appearance: '外观', close: '关闭',
    settings_lang: '语言', settings_lang_desc: '选择界面语言。',
    settings_theme: '主题', settings_theme_desc: '纸面或墨色。',
    theme_light: '浅色', theme_dark: '深色', theme_system: '跟随系统',
    settings_density: '密度', settings_density_desc: '卡片大小与间距。',
    density_comfy: '舒适', density_compact: '紧凑',
    settings_search: '搜索',
    settings_engine: '默认网页搜索引擎', settings_engine_desc: '没有匹配书签时，按回车使用此引擎搜索。',
    settings_search_other: '搜索包含其他书签', settings_search_other_desc: '搜索范围扩展到书签栏之外。',
    settings_behavior: '行为',
    settings_show_clock: '显示时钟', settings_show_clock_desc: '在侧栏顶部显示时钟与问候。',
    settings_show_seconds: '显示秒数', settings_show_seconds_desc: '时钟显示秒。',
    settings_clock_roll: '时钟滚动效果', settings_clock_roll_desc: '数字变化时使用滚动动画。',
    settings_open_new_tab: '在新标签页打开', settings_open_new_tab_desc: '书签在新标签页而不是当前页打开。',
    saved: '已保存。',
    nav_all: '全部内容', nav_recent: '最近新增',
    sec_bar: '书签栏', sec_pinned: '置顶链接', pinned_empty: '右键链接即可置顶', pin: '置顶链接', unpin: '取消置顶', sec_recent_top: '近 7 天点击 Top 5', sec_recent_empty: '暂无点击记录', sec_other: '其他书签', sec_hidden: '已隐藏',
    drag_hint: '点击标题调整布局，按住拖动换位', order_saved: '卡片顺序已保存', undo: '撤销',
    menu_link: '书签链接', menu_folder: '文件夹', menu_page: '当前页面', menu_input: '搜索框',
    menu_open: '打开链接', menu_open_new: '在新标签页打开', menu_copy_link: '复制链接', menu_copy_text: '复制选中文字',
    menu_show_folder: '打开文件夹', menu_hide_folder: '隐藏文件夹', menu_restore_folder: '恢复文件夹',
    menu_search: '搜索书签', menu_select_all: '全选', menu_cut: '剪切', menu_copy: '复制', menu_paste: '粘贴', menu_clear_search: '清空搜索',
    menu_all: '全部书签', menu_settings: '设置', menu_reload: '刷新页面', menu_top: '回到顶部',
    menu_copied: '已复制到剪贴板', menu_copy_failed: '剪贴板不可用',
    sidebar_restore: '恢复', sidebar_no_bookmarks: '无书签',
    card_bookmarks_bar: '收藏栏',
    search_placeholder: '搜索书签，回车搜索网页',
    results_title: '搜索结果',
    no_results_title: '没有匹配的书签',
    search_web_with: '使用', search_press_enter: '按回车使用',
    recent_empty: '还没有任何书签。',
    card_hide: '隐藏文件夹',
    card_resize: '左右拖动或按方向键按整列调宽 · 双击或回车恢复自动宽度', width_saved: '卡片宽度已保存',
    loading: '加载中书签档案…',
    empty_title: '你的收藏栏是空的。',
    empty_desc: '去收藏一些网页再回来吧。',
    error_desc: '无法加载书签。',
    greeting_night: '夜深了，还在翻阅吗。',
    greeting_morning: '早上好，档案管理员。',
    greeting_noon: '下午好，策展人。',
    greeting_evening: '晚上好，收藏家。',
    greeting_late: '夜晚浏览，书签的守护者。',
  }
};
function t(key) { return T[settings.lang]?.[key] || T.en[key] || key; }

// ===== Search engines =====
const ENGINES = {
  google: { url: 'https://www.google.com/search?q=', label: 'Google' },
  bing:   { url: 'https://www.bing.com/search?q=',   label: 'Bing' },
  baidu:  { url: 'https://www.baidu.com/s?wd=',      label: '百度' },
  ddg:    { url: 'https://duckduckgo.com/?q=',       label: 'DuckDuckGo' },
  sogou:  { url: 'https://www.sogou.com/web?query=', label: '搜狗' },
  so360:  { url: 'https://www.so.com/s?q=',          label: '360 搜索' },
};

// ===== Pastel palette (card hues) =====
const PALETTE = [350, 18, 42, 88, 145, 172, 202, 224, 262, 292];
function hueOf(fid) { const n = parseInt(fid, 10); return PALETTE[(isNaN(n) ? 0 : n) % PALETTE.length]; }

// ===== DOM refs =====
const $ = (id) => document.getElementById(id);
const grid = $('grid'), searchEl = $('search'), clockEl = $('clock'),
  dateEl = $('dateLine'), greetEl = $('greeting'),
  settingsBtn = $('settingsBtn'), drawer = $('drawer'), backdrop = $('drawerBackdrop'),
  drawerClose = $('drawerClose'), langSelect = $('langSelect'), themeSelect = $('themeSelect'),
  densitySelect = $('densitySelect'), engineSelect = $('engineSelect'),
  showSecondsCb = $('showSecondsCb'), clockRollCb = $('clockRollCb'),
  openNewTabCb = $('openNewTabCb'), searchOtherCb = $('searchOtherCb'),
  drawerSaved = $('drawerSaved'),
  sidebar = $('sidebar'), sidebarBackdrop = $('sidebarBackdrop'), navToggle = $('navToggle'),
  folderNav = $('folderNav'), pinnedList = $('pinnedList'), recentTopList = $('recentTopList'), otherHead = $('otherHead'), otherNav = $('otherNav'),
  hiddenHead = $('hiddenHead'), hiddenList = $('hiddenList'), hiddenCountEl = $('hiddenCount'),
  viewTitleEl = $('viewTitle'), viewCountEl = $('viewCount'),
  cntAll = $('cntAll'), cntRecent = $('cntRecent'),
  scrollTopBtn = $('scrollTop'), searchSuggestions = $('searchSuggestions'), dragHint = $('dragHint'),
  linkMenu = $('linkMenu'), actionToast = $('actionToast'), undoToast = $('undoToast'), undoText = $('undoText'), undoButton = $('undoButton');

// ===== State =====
let allGroups = [];        // 书签栏文件夹（递归）
let barDirect = [];        // 书签栏顶层散书签
let otherGroups = [];      // 其他书签里的文件夹
let otherDirect = [];      // 其他书签顶层散书签
let urlMap = new Map();    // url -> bm
let hiddenFolderIds = new Set();
let folderOrder = [];
let folderColumns = {};     // 拖动后的列分配，按列数分别保存：{ 列数: [[folderId, ...], ...] }
let folderSpans = {};       // 用把手调过的卡片宽度：{ folderId: 列数 }，自动排布也照它来
let drag = null;            // 进行中的指针拖拽，见 Drag 一节
let pinnedUrls = [];
let clickCounts = {};      // url -> count (storage.local)
let recentClicks = {};     // local day -> url -> count
let collapsedSubs = new Set();
let state = { view: 'all', query: '' };
let settings = {
  lang: 'zh', theme: 'light', density: 'comfy', engine: 'google',
  searchOther: true, showClock: true, showSeconds: false, clockRoll: false, openInNewTab: false,
};
const systemMQ = window.matchMedia('(prefers-color-scheme: dark)');

// ===== Mock (file:// 预览用；扩展环境中 chrome 真实存在) =====
const HAS_CHROME = Boolean(typeof chrome !== 'undefined' && chrome.bookmarks && chrome.storage);
function ensureMock() {
  if (HAS_CHROME) return;
  let mem;
  try { mem = JSON.parse(localStorage.getItem('nookmark-preview-storage')) || { sync: {}, local: {} }; } catch { mem = { sync: {}, local: {} }; }
  const storageListeners = new Set();
  const wrap = (store, area) => ({
    get: async (keys) => {
      const out = {};
      for (const k of (keys == null ? Object.keys(store) : Array.isArray(keys) ? keys : [keys])) if (k in store) out[k] = store[k];
      return out;
    },
    set: async (obj) => {
      const changes = {};
      for (const [key, value] of Object.entries(obj)) {
        if (JSON.stringify(store[key]) === JSON.stringify(value)) continue;
        changes[key] = { oldValue: store[key], newValue: structuredClone(value) };
      }
      Object.assign(store, structuredClone(obj));
      localStorage.setItem('nookmark-preview-storage', JSON.stringify(mem));
      queueMicrotask(() => { for (const listener of storageListeners) listener(changes, area); });
    },
    remove: async keys => {
      const changes = {};
      for (const key of Array.isArray(keys) ? keys : [keys]) { changes[key] = { oldValue: store[key] }; delete store[key]; }
      localStorage.setItem('nookmark-preview-storage', JSON.stringify(mem));
      queueMicrotask(() => { for (const listener of storageListeners) listener(changes, area); });
    },
  });
  const F = (dateOffset) => Date.now() - dateOffset * 86400000;
  const BM = (id, title, url, d) => ({ id, title, url, dateAdded: F(d) });
  window.chrome = {
    storage: { sync: wrap(mem.sync, 'sync'), local: wrap(mem.local, 'local'), onChanged: { addListener: listener => storageListeners.add(listener) } },
    runtime: { getURL: (p) => location.href.replace(/[^/]*$/, p.replace(/^\//, '')) },
    bookmarks: {
      getTree: async () => [{
        id: '0', children: [{
          id: '1', folderType: 'bookmarks-bar', title: 'Bookmarks Bar', children: [
            { id: '10', title: '聊天助手', dateAdded: F(15), children: [
              BM('100', 'ChatGPT', 'https://chatgpt.com', 14),
              BM('101', 'Claude', 'https://claude.ai', 10),
              BM('102', '文心一言', 'https://yiyan.baidu.com', 9),
              BM('103', 'Kimi', 'https://kimi.moonshot.cn', 9),
              BM('104', '豆包', 'https://www.doubao.com', 8),
              BM('105', 'DeepSeek', 'https://chat.deepseek.com', 8),
              BM('106', '通义千问', 'https://tongyi.aliyun.com', 7),
              BM('107', '讯飞星火', 'https://xinghuo.xfyun.cn', 7),
              BM('108', '智谱清言', 'https://chatglm.cn', 6),
              BM('109', 'Gemini', 'https://gemini.google.com', 6),
              BM('110', '腾讯元宝', 'https://yuanbao.tencent.com', 5),
              BM('111', '秘塔AI搜索', 'https://metaso.cn', 5),
            ]},
            { id: '11', title: '平台控制台', dateAdded: F(40), children: [
              BM('112', '阿里云控制台', 'https://home.console.aliyun.com', 39),
              BM('113', '腾讯云', 'https://console.cloud.tencent.com', 38),
              BM('114', '华为云', 'https://console.huaweicloud.com', 38),
              BM('115', '百度智能云', 'https://console.bce.baidu.com', 30),
              BM('116', 'Cloudflare', 'https://dash.cloudflare.com', 30),
              BM('117', 'Vercel', 'https://vercel.com/dashboard', 25),
              BM('118', 'Railway', 'https://railway.app', 25),
              BM('119', 'OSS 管理控制台', 'https://oss.console.aliyun.com', 20),
              BM('120', '域名管理', 'https://dc.console.aliyun.com', 18),
              BM('121', 'SSL 证书', 'https://yundun.console.aliyun.com', 12),
              BM('122', '计费中心', 'https://expense.console.aliyun.com', 9),
            ]},
            { id: '12', title: '学习', dateAdded: F(50), children: [
              BM('130', 'CSDN', 'https://www.csdn.net', 49),
              BM('131', '掘金', 'https://juejin.cn', 48),
              BM('132', '知乎', 'https://www.zhihu.com', 45),
              BM('133', 'Stack Overflow', 'https://stackoverflow.com', 44),
              BM('134', 'LeetCode', 'https://leetcode.cn', 40),
              BM('135', '牛客网', 'https://www.nowcoder.com', 38),
              BM('136', 'Codeforces', 'https://codeforces.com', 35),
              BM('137', '菜鸟教程', 'https://www.runoob.com', 33),
              BM('138', 'W3School', 'https://www.w3school.com.cn', 30),
              BM('139', '廖雪峰的官方网站', 'https://www.liaoxuefeng.com', 28),
              BM('140', 'MDN', 'https://developer.mozilla.org', 25),
              BM('141', '极客时间', 'https://time.geekbang.org', 22),
              BM('142', '慕课网', 'https://www.imooc.com', 20),
              BM('143', '哔哩哔哩', 'https://www.bilibili.com', 18),
              BM('144', '中国大学MOOC', 'https://www.icourse163.org', 15),
              BM('145', '网易公开课', 'https://open.163.com', 12),
              BM('146', 'TED', 'https://www.ted.com', 10),
              BM('147', 'Coursera', 'https://www.coursera.org', 8),
              BM('148', 'edX', 'https://www.edx.org', 6),
              BM('149', '学堂在线', 'https://www.xuetangx.com', 5),
              BM('150', '有道精品课', 'https://xue.youdao.com', 4),
              BM('151', '粉笔网', 'https://www.fenbi.com', 3),
              BM('152', '洛谷', 'https://www.luogu.com.cn', 2),
              BM('153', '企鹅辅导', 'https://www.fenbi.com/page', 1),
              BM('154', '万门大学', 'https://www.wanmen.org', 1),
            ]},
            { id: '13', title: '设计灵感', dateAdded: F(60), children: [
              BM('160', 'Figma', 'https://www.figma.com', 59),
              BM('161', 'Dribbble', 'https://dribbble.com', 58),
              BM('162', 'Behance', 'https://www.behance.net', 55),
              BM('163', 'Coolors', 'https://coolors.co', 50),
              BM('164', 'Google Fonts', 'https://fonts.google.com', 45),
              BM('165', 'Unsplash', 'https://unsplash.com', 40),
              BM('166', 'Openverse', 'https://openverse.org', 30),
              BM('167', 'Wikimedia Commons', 'https://commons.wikimedia.org', 20),
            ]},
            { id: '14', title: '软件', dateAdded: F(70), children: [
              BM('170', 'Everything', 'https://www.voidtools.com', 69),
              BM('171', 'Snipaste', 'https://www.snipaste.com', 68),
              BM('172', 'PowerToys', 'https://learn.microsoft.com/powertoys', 66),
              BM('173', 'Listary', 'https://www.listary.com', 65),
              { id: '15', title: '下载清单', dateAdded: F(64), children: [
                BM('180', 'IDM', 'https://www.internetdownloadmanager.com', 64),
                BM('181', 'Motrix', 'https://motrix.app', 60),
                BM('182', 'qBittorrent', 'https://www.qbittorrent.org', 58),
              ]},
              { id: '16', title: '系统镜像', dateAdded: F(56), children: [
                BM('190', 'MSDN 我告诉你', 'https://msdn.itellyou.cn', 56),
                BM('191', 'HelloWindows', 'https://hellowindows.cn', 54),
              ]},
            ]},
            BM('17', 'Hacker News', 'https://news.ycombinator.com', 2),
            BM('18', '少数派', 'https://sspai.com', 1),
          ]
        }, {
          id: '2', folderType: 'other', title: 'Other Bookmarks', children: [
            { id: '20', title: '临时收藏', dateAdded: F(5), children: [
              BM('200', 'Chrome 扩展开发文档', 'https://developer.chrome.com/docs/extensions', 4),
              BM('201', 'Chrome Web Store', 'https://chromewebstore.google.com', 3),
            ]},
            BM('21', 'Weather', 'https://weather.com', 3),
          ]
        }]
      }]
    },
  };
}

// ===== Entry =====
init().catch(err => {
  console.error("Nookmark startup failed", err);
  localizeHTML();
  startClock();
  grid.innerHTML = `<div class="state-hint">${t("error_desc")}</div>`;
  document.documentElement.dataset.startupFonts = "fallback";
  document.documentElement.dataset.ready = "true";
});
async function init() {
  ensureMock();
  const startupFonts = loadStartupFonts();
  installPreferenceTranslations();
  installMapTranslations();
  installOrbitTranslations();
  T.zh.organize_title = 'AI 整理';
  T.en.organize_title = 'AI organizer';
  await preparePreviewBookmarks();
  const [treeResult, countsResult, settingsResult] = await Promise.allSettled([
    chrome.bookmarks.getTree(),
    chrome.storage.local.get(["clickCounts", "recentClicks"]),
    loadSettings(),
    loadWindowLayoutHint(),
  ]);
  localizeHTML();
  startClock();

  if (treeResult.status === 'fulfilled') applyBookmarkTree(treeResult.value);
  else bookmarkLoadFailed = true;
  if (settingsResult.status === 'rejected' || countsResult.status === 'rejected') featureNotice('storage_failed');

  const s = countsResult.status === "fulfilled" ? countsResult.value : {};
  clickCounts = s.clickCounts || {};
  recentClicks = s.recentClicks || {};

  await loadPreferences();

  render();
  // Don't fade in the first set of cards from transparent; later views still animate.
  grid.querySelectorAll('.card').forEach(card => card.classList.add('settled'));
  await settleStartupFonts(startupFonts);
  if (arranged) syncLayout();
  else if (!state.query.trim() && state.view.startsWith('folder:') && grid.firstElementChild?.matches('.card')) {
    capHeights([grid.firstElementChild]);
  }
  bindEvents();
  layoutMap = bindLayoutMap();
  orbit = bindOrbit();
  bindPreferenceEvents();
  bindBookmarkChanges();
  document.documentElement.dataset.ready = 'true';
  bindOrganizer();
  monthlyReviewUI = bindMonthly();
}

function loadStartupFonts() {
  if (!document.fonts?.load) return Promise.resolve(false);
  const sample = '书签 Aa 12';
  return Promise.all([
    document.fonts.load('400 14px "Nookmark Sans"', sample),
    document.fonts.load('500 16px "Nookmark Sans"', sample),
    document.fonts.load('800 38px "Glow Sans SC"', sample),
  ]).then(faces => faces.every(loaded => loaded.length > 0), () => false);
}

async function settleStartupFonts(startupFonts) {
  let timer;
  const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(false), 160); });
  const loaded = await Promise.race([startupFonts, deadline]);
  clearTimeout(timer);
  // A slow or broken font must not keep bookmarks hidden or cause a later reflow.
  if (!loaded) document.documentElement.dataset.startupFonts = 'fallback';
}

// ===== Bookmarks parsing =====
function findRoots(tree) {
  let bar = null, other = null;
  const walk = (nodes) => {
    for (const n of nodes) {
      if (n.folderType === 'bookmarks-bar') bar = n;
      else if (n.folderType === 'other') other = n;
      if (n.children) walk(n.children);
    }
  };
  walk(tree);
  if (!bar || !other) {
    const titles = { bar: ['Bookmarks Bar', '书签栏'], other: ['Other Bookmarks', '其他书签'] };
    const walk2 = (nodes) => {
      for (const n of nodes) {
        if (!bar && titles.bar.includes(n.title)) bar = n;
        else if (!other && titles.other.includes(n.title)) other = n;
        if (n.children) walk2(n.children);
      }
    };
    walk2(tree);
  }
  return { bar, other };
}

// 把某一层 children 解析为散书签 + 文件夹（递归）
function parseLevel(children, zone) {
  for (const c of children || []) {
    if (c.url) {
      const bm = bmData(c);
      (zone === 'bar' ? barDirect : otherDirect).push(bm);
      if (!urlMap.has(bm.url)) urlMap.set(bm.url, bm);
    } else if (c.children?.length) {
      const f = parseFolderNode(c);
      if (countAll(f) > 0) {
        (zone === 'bar' ? allGroups : otherGroups).push(f);
        indexFolder(f);
      }
    }
  }
}
function parseFolderNode(node) {
  const b = [], sf = [];
  for (const c of node.children || []) {
    if (c.url) b.push(bmData(c));
    else if (c.children?.length) sf.push(parseFolderNode(c));
  }
  return { folderName: node.title, folderId: node.id, bookmarks: b, subfolders: sf };
}
function bmData(n) { return { id: n.id, title: n.title, url: n.url, dateAdded: n.dateAdded || 0 }; }
function indexFolder(f) { for (const b of f.bookmarks) if (!urlMap.has(b.url)) urlMap.set(b.url, b); for (const sf of f.subfolders) indexFolder(sf); }
function countAll(f) { return f.bookmarks.length + f.subfolders.reduce((s, sf) => s + countAll(sf), 0); }
function flattenFolder(f) { return f.bookmarks.concat(...f.subfolders.map(flattenFolder)); }

// ===== Folder order =====
function cleanupFolderOrder() {
  const ids = new Set([...allGroups, ...otherGroups].map(g => g.folderId));
  folderOrder = folderOrder.filter(id => ids.has(id));
  for (const g of [...allGroups, ...otherGroups]) if (!folderOrder.includes(g.folderId)) folderOrder.push(g.folderId);
}
function applyFolderOrder() {
  const om = new Map(folderOrder.map((id, i) => [id, i]));
  const key = (g) => om.get(g.folderId) ?? Infinity;
  allGroups.sort((a, b) => key(a) - key(b));
  otherGroups.sort((a, b) => key(a) - key(b));
}
// ===== Storage 回声防护：自己写入触发的 onChanged 不再重渲染 =====
const echoGuard = new Set();
function guardedSet(obj) {
  Object.keys(obj).forEach(k => echoGuard.add(k));
  (async () => { try { await chrome.storage.sync.set(obj); } catch { featureNotice('storage_failed'); } })();
  setTimeout(() => Object.keys(obj).forEach(k => echoGuard.delete(k)), 600);
}
function readFolderColumns(value) {
  const valid = {};
  if (value && typeof value === 'object') {
    for (const [cap, columns] of Object.entries(value)) {
      if (/^\d+$/.test(cap) && Array.isArray(columns) && columns.every(col => Array.isArray(col) && col.every(id => typeof id === 'string'))) valid[cap] = columns;
    }
  }
  return valid;
}
function readFolderSpans(value) {
  const valid = {};
  if (value && typeof value === 'object') {
    for (const [id, span] of Object.entries(value)) if (Number.isInteger(span) && span >= 1 && span <= LEGACY_MAX_SPAN) valid[id] = span;
  }
  return valid;
}
let undoOrder = null, undoLayout = null;
let undoTimer = 0;
function showOrderUndo(previous) {
  removedBookmark = null;
  undoOrder = previous.width || previous.map ? null : previous.order;
  undoLayout = previous.layout;
  undoText.textContent = t(previous.map ? 'map_saved' : previous.width ? 'width_saved' : 'order_saved');
  undoToast.hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { undoToast.hidden = true; undoOrder = null; undoLayout = null; }, 8000);
}
function togglePin(url) {
  if (!urlMap.has(url)) return;
  pinnedUrls = pinnedUrls.includes(url) ? pinnedUrls.filter(item => item !== url) : [...pinnedUrls, url];
  guardedSet({ pinnedUrls });
  updateNav();
}

// ===== Hidden folders =====
let bookmarkLoadFailed = false;
function validateHiddenIds() {
  const ids = new Set([...allGroups, ...otherGroups].map(g => g.folderId));
  let changed = false;
  for (const id of hiddenFolderIds) if (!ids.has(id)) { hiddenFolderIds.delete(id); changed = true; }
  if (changed) guardedSet({ hiddenFolderIds: [...hiddenFolderIds] });
}
function hideFolder(fid) {
  if (hiddenFolderIds.has(fid)) return;
  hiddenFolderIds.add(fid);
  guardedSet({ hiddenFolderIds: [...hiddenFolderIds] });
  if (state.view === 'folder:' + fid) state.view = 'all';
  render();
}
function restoreFolder(fid) {
  if (!hiddenFolderIds.has(fid)) return;
  hiddenFolderIds.delete(fid);
  guardedSet({ hiddenFolderIds: [...hiddenFolderIds] });
  render();
}

// ===== Frequency =====
let orbit;
let monthlyReviewUI;
function bumpCount(url, learn = true) {
  if (learn) orbit?.learn([url]);
  monthlyClick(url).catch(() => featureNotice('storage_failed'));
  clickCounts[url] = (clickCounts[url] || 0) + 1;
  const day = localDay(Date.now());
  recentClicks[day] ||= {};
  recentClicks[day][url] = (recentClicks[day][url] || 0) + 1;
  pruneRecentClicks();
  const entries = Object.entries(clickCounts);
  if (entries.length > 3000) {
    entries.sort((a, b) => b[1] - a[1]);
    clickCounts = Object.fromEntries(entries.slice(0, 1500));
  }
  (async () => { try { await chrome.storage.local.set({ clickCounts, recentClicks }); } catch { renderTop5(); featureNotice('storage_failed'); } })();
}
function localDay(time) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function pruneRecentClicks() {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 6);
  const firstDay = localDay(cutoff.getTime());
  for (const day of Object.keys(recentClicks)) if (day < firstDay) delete recentClicks[day];
}
function recentTopBookmarks(n) {
  pruneRecentClicks();
  const counts = new Map();
  for (const day of Object.values(recentClicks)) {
    for (const [url, count] of Object.entries(day)) counts.set(url, (counts.get(url) || 0) + count);
  }
  return [...counts].filter(([url]) => urlMap.has(url))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([url, count]) => ({ bookmark: urlMap.get(url), count }));
}
function recentBookmarks(n) {
  const all = [];
  for (const g of [...allGroups, ...otherGroups]) all.push(...flattenFolder(g));
  all.push(...barDirect, ...otherDirect);
  return all.sort((a, b) => b.dateAdded - a.dateAdded).slice(0, n);
}

// ===== Views =====
function visibleGroups() { return allGroups.filter(g => !hiddenFolderIds.has(g.folderId)); }
function totalVisible() {
  return visibleGroups().reduce((s, g) => s + countAll(g), 0) + barDirect.length;
}

function render(skipAnim = false) {
  if (bookmarkLoadFailed) {
    grid.innerHTML = `<div class="state-hint" role="alert">${t('error_desc')}</div>`;
    return;
  }
  if (resize) stopResize();
  if (drag?.active) cancelDrag(); // 重绘会换掉全部卡片节点，进行中的拖拽只能放弃
  applyFolderOrder();
  const q = state.query.trim().toLowerCase();
  orbit?.drawStrip();
  grid.classList.toggle('search-results', !!q);
  updateNav();
  if (q) renderSearch(q);
  else if (state.view === 'all') renderAll(skipAnim);
  else if (state.view === 'recent') renderRecent();
  else if (state.view === 'duplicates') {
    renderDuplicates();
    if (copyConfirmation) drawCopyConfirmation();
  }
  else if (state.view.startsWith('folder:')) renderFolder(state.view.slice(7), skipAnim);
  dragHint.hidden = state.view !== 'all' || !!q || !visibleGroups().length;
  syncLayout();
  if (skipAnim) { grid.classList.add('skip-anim'); setTimeout(() => grid.classList.remove('skip-anim'), 60); }
  observeFavicons();
}

function setView(view) {
  if (state.view === view && !state.query.trim() && !grid.classList.contains('search-results')) {
    closeSidebarMobile();
    return;
  }
  state.view = view;
  render();
  closeSidebarMobile();
}

// 卡片 HTML
function cardHTML({ hue, name, count, folderId, cls = '', hideable, body }) {
  const fidAttr = folderId ? ` data-folder-id="${escapeAttr(folderId)}"` : '';
  const hideBtn = hideable
    ? `<button class="card-hide" title="${t('card_hide')}" data-hide-id="${escapeAttr(folderId)}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button>`
    : '';
  const heading = folderId && state.view === 'all' && !state.query.trim()
    ? `<button type="button" class="map-jump" aria-haspopup="dialog" title="${t('drag_hint')}">${escapeHTML(name)}</button>`
    : escapeHTML(name);
  return `<section class="card${cls ? ' ' + cls : ''}" style="--h:${hue}"${fidAttr}>
    <header class="card-head"><span class="card-dot"></span><h2 class="card-name">${heading}</h2><span class="card-count">${count}</span>${hideBtn}</header>
    <div class="card-pills">${body}</div>${folderId ? `\n    <button class="card-resize" type="button" title="${t('card_resize')}" aria-label="${t('card_resize')}"></button><button class="card-resize card-resize-start" type="button" title="${t('card_resize')}" aria-label="${t('card_resize')}"></button>` : ''}
  </section>`;
}

function pillHTML(bm, from) {
  const d = extractDomain(bm.url), fl = d.slice(0, 2).toUpperCase();
  const tip = (from ? from + ' — ' : '') + bm.title + '\n' + bm.url;
  return `<a class="pill" href="${escapeAttr(bm.url)}" target="${linkTarget()}" rel="noopener noreferrer" data-url="${escapeAttr(bm.url)}" data-bid="${escapeAttr(bm.id)}" title="${escapeAttr(tip)}"><img class="bm-favicon" src="${escapeAttr(faviconSrc(bm.url))}" alt="" loading="lazy" data-domain="${escapeAttr(d)}" data-url="${escapeAttr(bm.url)}"><span class="bm-fallback">${escapeHTML(fl)}</span><span class="bm-name">${escapeHTML(bm.title) || escapeHTML(d)}</span></a>`;
}

function groupBody(g) {
  let html = g.bookmarks.map(b => pillHTML(b)).join('');
  for (const sf of g.subfolders) html += subHTML(sf);
  return html;
}
// ===== 弹簧动画系统（卡片让位 / 归位，手机桌面手感） =====
// JS 刚度/阻尼积分驱动，不依赖 CSS transition（会被高频重排打断显得像瞬移）。
// k=170, c=20 → 阻尼比约 0.77，轻微回弹后归位。
// 循环用自排程 setTimeout 而非 rAF：rAF 在部分环境（内嵌浏览器后台标签等）会停摆。
const springs = new Map(); // el -> {x, y, s, vx, vy, vs}
let springTimer = 0, springLast = 0;
const FRAME_MS = 16;
function springTick() {
  springTimer = 0;
  const now = performance.now();
  // 子步进积分：定时器被节流（后台标签等）时也能按真实时间推进动画
  const real = Math.min((now - (springLast || now - FRAME_MS)) / 1000, 0.5);
  springLast = now;
  const steps = Math.max(1, Math.min(8, Math.round(real / (1 / 60))));
  const dt = real / steps;
  const k = 170, c = 20;
  for (let i = 0; i < steps; i++) {
    for (const [el, sp] of springs) {
      sp.vx += (-k * sp.x - c * sp.vx) * dt;
      sp.vy += (-k * sp.y - c * sp.vy) * dt;
      sp.vs += (-k * (sp.s - 1) - c * sp.vs) * dt;
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.s += sp.vs * dt;
    }
  }
  let active = false;
  for (const [el, sp] of springs) {
    if (Math.abs(sp.x) < 0.5 && Math.abs(sp.y) < 0.5 && Math.abs(sp.s - 1) < 0.003 &&
        Math.abs(sp.vx) < 8 && Math.abs(sp.vy) < 8 && Math.abs(sp.vs) < 0.1) {
      springs.delete(el);
      el.style.transform = '';
      el.style.willChange = '';
      el.classList.remove('springing');
    } else {
      el.style.transform = `translate(${sp.x}px, ${sp.y}px) scale(${sp.s})`;
      active = true;
    }
  }
  if (active) springTimer = setTimeout(springTick, FRAME_MS);
  else springLast = 0;
}
function springShift(el, dx, dy) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // 布局跳变了 dx/dy：视觉上先留在原地，弹簧归位；已有弹簧则合并位移、保留动量。
  // 必须同步写 transform（与 DOM 变更同一任务）——否则节流环境下卡片会先画在新位置再弹回，
  // 看起来就是瞬移 + 弹簧失效。
  let sp = springs.get(el);
  if (!sp) {
    sp = { x: dx, y: dy, s: 1, vx: 0, vy: 0, vs: 0 };
    springs.set(el, sp);
  } else { sp.x += dx; sp.y += dy; }
  el.classList.add('springing', 'settled'); // 接管位移：入场动画若还没播完就到此为止
  el.style.willChange = 'transform';
  el.style.transform = `translate(${sp.x}px, ${sp.y}px) scale(${sp.s})`;
  if (!springTimer) { springLast = 0; springTimer = setTimeout(springTick, FRAME_MS); }
}
function springFrom(el, x, y, s = 1) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.transform = ''; return; }
  // 以给定视觉偏移启动弹簧（拖拽松手时从指针位置弹回槽位）
  springs.set(el, { x, y, s, vx: 0, vy: 0, vs: 0 });
  el.classList.add('springing', 'settled'); // 接管位移：入场动画若还没播完就到此为止
  el.style.willChange = 'transform';
  el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  if (!springTimer) { springLast = 0; springTimer = setTimeout(springTick, FRAME_MS); }
}
// 布局变化 → 其余卡片从原视觉位置弹簧过渡到新位置
function animMove(container, mutate, excludeEl = null) {
  const els = [...container.querySelectorAll('.card')].filter(el => el !== excludeEl && !el.classList.contains('drag-lift'));
  const before = els.map(el => el.getBoundingClientRect());
  mutate();
  els.forEach((el, i) => {
    const after = el.getBoundingClientRect();
    const dx = before[i].left - after.left, dy = before[i].top - after.top;
    if (dx || dy) springShift(el, dx, dy);
  });
}

// ===== Arranged layout：卡片由脚本定位 =====
// "全部内容"视图不再交给 CSS 多列：多列只能按顺序一列排满再排下一列，遇到高低不一的卡片就会留下一列很长、
// 另一列大片空白。全部书签先实测卡片，再均衡等宽卡片或紧凑排放不同宽度的矩形。
let arranged = null;        // { cols: [[card, ...], ...], auto: 是否为自动排布 }：#grid 处于脚本定位状态时的列分配
const slots = new Map();    // card -> { col, left, top, height }：布局位置，不含弹簧和拖拽位移
let watchedWidth = 0;
const layoutObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(onLayoutResize) : null;

// 与 CSS 多列的列几何一致：容得下的列数，以及均分后每列的宽度和间距
function gridGeometry() {
  const style = getComputedStyle(grid), gap = parseFloat(style.columnGap) || 0, preferred = parseFloat(style.columnWidth) || 0;
  const width = grid.clientWidth;
  const cap = Math.max(1, Math.floor((width + gap) / (preferred + gap)));
  return { cap, gap, width: (width - (cap - 1) * gap) / cap };
}

// 高度上限（CSS 变量 --card-max-h）：内容超过上限的卡片带 .scrolls，停在上限，内容区在卡片里滚动（见 CSS）。
// 上限之下内容自然撑开，所以每次定位都按实测高度判断；放得下了就把 .scrolls 撤掉。
const CARD_MAX_H = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-max-h')) || Infinity;
function capHeights(cards) {
  const flip = [];
  for (const card of cards) {
    const capped = card.classList.contains('scrolls');
    if (capped ? naturalHeight(card) <= CARD_MAX_H : naturalHeight(card) > CARD_MAX_H + 1) flip.push(card);
    else if (capped) hintScroll(card);
  }
  for (const card of flip) {
    const capped = card.classList.toggle('scrolls');
    card.classList.remove('above', 'below');
    if (capped) hintScroll(card);
  }
}
// 滚不到头的那一侧渐隐（.above / .below，见 CSS）：滚动条只在滚动时出现，靠它说明那里还有内容
function hintScroll(card, pills = card.querySelector(':scope > .card-pills')) {
  card.classList.toggle('above', pills.scrollTop > 1);
  card.classList.toggle('below', pills.scrollTop + pills.clientHeight < pills.scrollHeight - 1);
}
// 内容的自然高度。封顶的卡片量不出来：它的盒高度停在上限，要加上内容区滚出去的那一截
function naturalHeight(card) {
  const height = card.getBoundingClientRect().height;
  if (!card.classList.contains('scrolls')) return height;
  const pills = card.querySelector(':scope > .card-pills');
  return height + pills.scrollHeight - pills.clientHeight;
}

// 每张卡片覆盖哪些列：从第一次出现的那一列起，连续列出了它的那几列（自动排布、拖动和保存的排列都这样写）
function covering(cols) {
  const cover = new Map(), n = cols.length;
  cols.forEach((list, c) => { for (const card of list) if (!cover.has(card)) cover.set(card, { anchor: c, span: 1 }); });
  for (const [card, at] of cover) while (at.anchor + at.span < n && cols[at.anchor + at.span].includes(card)) at.span++;
  return cover;
}

// 自上而下放：窄卡片轮到就放；宽卡片要等它覆盖的每一列都轮到它，顶取这些列里已经用到的高度的最大值，
// 所以各列逐轮推进，直到全部放下。返回每张卡片的布局位置（slots 里存的内容）和各列用到的高度（含间距）。
// cols 会被就地整理：不在覆盖范围内的重复条目去掉；顺序成环时（保存的排列被改动过才会这样）把卡住的宽卡片提前
function stackCards(cols, cover, height, geo) {
  const n = cols.length, step = geo.width + geo.gap, cards = [...cover.keys()];
  const placed = new Map();
  const next = Array(n).fill(0), used = Array(n).fill(0);
  let left = cards.length;
  for (let rounds = 0; left && rounds <= cards.length * n + n; rounds++) {
    let progress = false;
    for (let c = 0; c < n; c++) {
      const list = cols[c];
      while (next[c] < list.length) {
        const card = list[next[c]], at = cover.get(card);
        if (at.anchor !== c) {
          if (c >= at.anchor + at.span) { list.splice(next[c], 1); continue; }
          break;
        }
        if (cols.slice(at.anchor, at.anchor + at.span).some((other, j) => other[next[at.anchor + j]] !== card)) break;
        const top = Math.max(...used.slice(at.anchor, at.anchor + at.span)), leftPx = at.anchor * step, h = height(card);
        placed.set(card, { col: at.anchor, span: at.span, left: leftPx, top, height: h });
        for (let j = at.anchor; j < at.anchor + at.span; j++) { used[j] = top + h + geo.gap; next[j]++; }
        left--; progress = true;
      }
    }
    if (!left) break;
    if (progress) continue;
    // 顺序成了环：把最先卡住的宽卡片提到它覆盖的各列的最前面
    const c = next.findIndex((at, col) => {
      const card = cols[col][at];
      return card && cover.get(card).anchor === col && cover.get(card).span > 1;
    });
    if (c < 0) break;
    const card = cols[c][next[c]], { anchor, span } = cover.get(card);
    for (let j = anchor; j < anchor + span; j++) {
      const list = cols[j], from = list.indexOf(card);
      if (from !== next[j]) { list.splice(from, 1); list.splice(next[j], 0, card); }
    }
  }
  return { placed, used };
}

function placeArranged() {
  const geo = gridGeometry(), cover = covering(arranged.cols), step = geo.width + geo.gap;
  const cards = [...cover.keys()];
  for (const card of cards) {
    const width = (cover.get(card).span * step - geo.gap) + 'px';
    if (card.style.width !== width) card.style.width = width;
  }
  capHeights(cards);
  // getBoundingClientRect 给出小数高度；offsetHeight 会取整，同列下方的卡片会逐张累积偏差
  const heights = new Map(cards.map(card => [card, card.getBoundingClientRect().height]));
  slots.clear();
  const { placed, used } = stackCards(arranged.cols, cover, card => heights.get(card), geo);
  for (const [card, at] of placed) { card.style.left = at.left + 'px'; card.style.top = at.top + 'px'; slots.set(card, at); }
  arranged.used = used;
  grid.style.height = Math.max(0, Math.max(...used, 0) - geo.gap) + 'px';
}

// 自动均衡：把卡片分到 count 列，先让最高的一列尽量矮（页面最短、空白总面积最小），再让各列尽量一样高。
// 高的先放进当前最矮的一列，然后反复尝试"一张换列""两张对调"，有改进就接受；换若干个随机起点取最好的结果。
// 随机数用固定种子，同样的卡片每次得到同样的排布。pinned 里的卡片固定在第 0 列（散书签卡片）。
// base 是各列在这批卡片之上已经占用的高度（宽卡片压在上面时）：新卡片摆在它之上，目标不变。
// 返回每列的卡片下标：列内按下标升序，各列按自己的第一张卡片从左到右。
function balanceColumns(heights, count, gap, pinned = [], seed = 1, base = []) {
  const total = heights.length;
  if (!total || count < 1) return [];
  // 以 0.1px 为单位做整数运算，浮点误差不会影响比较
  const size = heights.map(height => Math.round(height * 10)), space = Math.round(gap * 10), held = base.map(height => Math.round(height * 10));
  if (total <= count && !held.some(Boolean)) return heights.map((_, index) => [index]); // 一列放得下一张，各列一样空：就是原顺序从左到右
  const free = [...Array(total).keys()].filter(index => !pinned.includes(index));
  let state = seed >>> 0;
  const random = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
  let bestKey = null, bestColumns = null;
  const attempt = order => {
    const columns = Array.from({ length: count }, () => []), where = Array(total).fill(-1), sum = Array(count).fill(0);
    const height = c => (held[c] || 0) + (columns[c].length ? sum[c] + space * (columns[c].length - 1) : 0);
    // [最高的一列, 各列高度的平方和]：先比前者，相同再比后者
    const key = () => {
      let tallest = 0, squares = 0;
      for (let c = 0; c < count; c++) { const h = height(c); if (h > tallest) tallest = h; squares += h * h; }
      return [tallest, squares];
    };
    const better = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const place = (card, c) => { columns[c].push(card); where[card] = c; sum[c] += size[card]; };
    const take = card => { const c = where[card]; columns[c].splice(columns[c].indexOf(card), 1); sum[c] -= size[card]; };
    for (const card of pinned) place(card, 0);
    for (const card of order) {
      let choice = 0, choiceKey = null;
      for (let c = 0; c < count; c++) { place(card, c); const k = key(); take(card); if (!choiceKey || better(k, choiceKey)) { choiceKey = k; choice = c; } }
      place(card, choice);
    }
    let current = key(), improved = true;
    while (improved) {
      improved = false;
      for (const card of free) {
        const from = where[card];
        for (let to = 0; to < count; to++) {
          if (to === from) continue;
          take(card); place(card, to);
          const k = key();
          if (better(k, current)) { current = k; improved = true; break; }
          take(card); place(card, from);
        }
      }
      for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) {
        const i = free[a], j = free[b], ci = where[i], cj = where[j];
        if (ci === cj) continue;
        take(i); take(j); place(j, ci); place(i, cj);
        const k = key();
        if (better(k, current)) { current = k; improved = true; }
        else { take(i); take(j); place(j, cj); place(i, ci); }
      }
    }
    const k = key();
    if (!bestKey || better(k, bestKey)) { bestKey = k; bestColumns = columns.map(column => column.slice()); }
  };
  attempt(free.slice().sort((a, b) => size[b] - size[a] || a - b));
  // 卡片越多每次尝试越费时，起点数相应递减
  const restarts = free.length <= 14 ? 60 : free.length <= 30 ? 20 : free.length <= 50 ? 8 : 4;
  for (let round = 0; round < restarts; round++) {
    const order = free.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    attempt(order);
  }
  const columns = bestColumns.map(column => column.sort((a, b) => a - b));
  // 各列一样空时按第一张卡片从左到右；列里已经有东西时列的位置是定的，下标就是列号
  return held.some(Boolean) ? columns : columns.sort((a, b) => a[0] - b[0]);
}

const LEGACY_MAX_SPAN = 3;

let layoutKey = '', layoutPreference = {};
let windowHintKey = 'nookmark-window-layout', windowLayoutHint = null;
let layoutMap;

function layoutViewport() {
  return [innerWidth, innerHeight, grid.clientWidth, settings.density].join(':');
}
function currentLayoutKey() {
  // 屏幕坐标用于区分尺寸相同的显示器。窗口尺寸用 CSS 像素，与卡片拖动的单位一致。
  const { width, height, availLeft, availTop } = screen;
  return 'nookmark-card-layout:' + [
    width, height, availLeft ?? 0, availTop ?? 0, devicePixelRatio, layoutViewport(),
  ].join(':');
}
// 地址栏持有焦点时，浏览器可能暂时报出另一块屏幕。只记同一窗口最近命中的键，
// 不复制布局，也不把不同显示器上尺寸相同的窗口混在一起。
async function loadWindowLayoutHint() {
  try {
    if (HAS_CHROME) {
      const win = await chrome.windows.getCurrent();
      windowHintKey = 'nookmark-window-layout:' + win.id;
      windowLayoutHint = (await chrome.storage.session.get(windowHintKey))[windowHintKey];
    } else {
      windowLayoutHint = JSON.parse(sessionStorage.getItem(windowHintKey));
    }
  } catch { /* The exact local layout still works without session storage. */ }
}
function windowFrame() {
  return [screenX, screenY, outerWidth, outerHeight].join(':');
}
async function rememberWindowLayout() {
  if (!layoutKey || document.hidden) return;
  try {
    const frame = windowFrame();
    if (windowLayoutHint?.key === layoutKey && windowLayoutHint.frame === frame) return;
    if (!localStorage.getItem(layoutKey)) return;
    windowLayoutHint = { key: layoutKey, frame };
    if (HAS_CHROME) await chrome.storage.session.set({ [windowHintKey]: windowLayoutHint });
    else sessionStorage.setItem(windowHintKey, JSON.stringify(windowLayoutHint));
  } catch { /* Optional hint, never required to save a layout. */ }
}
function readLayoutPreference(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (!stored || typeof stored !== 'object') return {};
    const { columns, widths, spans, anchor } = stored;
    const value = {};
    if (stored.ignoreLegacy === true) value.ignoreLegacy = true;
    if (Array.isArray(columns) && columns.every(col => Array.isArray(col) && col.every(id => typeof id === 'string'))) value.columns = columns;
    const geo = gridGeometry();
    const source = spans ?? widths;
    if (source && typeof source === 'object') {
      value.spans = Object.fromEntries(Object.entries(source).filter(([, size]) => size === null || Number.isFinite(size)).map(([id, size]) => [
        id, size === null ? null : clampSpan(spans ? Math.round(size) : widthSpan(size, geo), geo.cap),
      ]));
    }
    if (typeof anchor?.id === 'string' && Number.isFinite(anchor.left) && Number.isFinite(anchor.top)) value.anchor = anchor;
    return value;
  } catch { return {}; }
}
function writeLayoutPreference(key, value) {
  try {
    if (Object.keys(value).length) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch { featureNotice('storage_failed'); return false; }
  if (key === layoutKey) {
    layoutPreference = value;
    rememberWindowLayout();
  }
  return true;
}
function layoutSnapshot() {
  return { order: folderOrder.slice(), layout: { key: layoutKey, value: layoutPreference } };
}
function boardWidth(geo) { return geo.cap * (geo.width + geo.gap) - geo.gap; }
function spanWidth(span, geo) { return span * (geo.width + geo.gap) - geo.gap; }
function widthSpan(width, geo) { return Math.round((width + geo.gap) / (geo.width + geo.gap)); }
function clampSpan(span, limit) { return Math.min(limit, Math.max(1, span)); }

// 同一轮先统一写宽度，再读浏览器实测高度。大卡片扩到能容下内容的最小整列宽度。
function measureCards(cards, geo, preference = layoutPreference) {
  const widths = new Map();
  let pending = cards.filter(card => {
    const id = card.dataset.folderId;
    const preferred = preference.spans?.[id];
    const legacy = preferred === null || preference.ignoreLegacy ? undefined : folderSpans[id];
    if (!Number.isFinite(preferred) && !legacy) return true;
    const width = spanWidth(clampSpan(preferred ?? legacy, geo.cap), geo);
    widths.set(card, width);
    card.style.width = width + 'px';
    return false;
  });
  for (let span = 1; pending.length && span <= geo.cap; span++) {
    const width = spanWidth(span, geo);
    for (const card of pending) {
      widths.set(card, width);
      card.style.width = width + 'px';
    }
    const heights = measureNatural(pending);
    pending = pending.filter((_, i) => heights[i] > CARD_MAX_H);
  }
  return widths;
}

function dealSingleWidth(cards, geo) {
  capHeights(cards);
  const heights = cards.map(card => card.getBoundingClientRect().height);
  const pinned = cards[0] && !cards[0].dataset.folderId ? [0] : [];
  const seed = heights.reduce((sum, height) => sum + Math.round(height * 10) + 13, 0);
  const columns = balanceColumns(heights, geo.cap, geo.gap, pinned, seed);
  return Array.from({ length: geo.cap }, (_, c) => (columns[c] || []).map(index => cards[index]));
}

// 内容折叠只改变当前卡片的高度，原列内受影响的卡片依次让位。
function updateCardHeight(card) {
  if (resize || drag?.active) return;
  capHeights([card]);
  const slot = slots.get(card);
  if (!slot) return;
  const geo = gridGeometry();
  const height = card.getBoundingClientRect().height;
  if (Math.abs(height - slot.height) < 0.01) return;

  const before = Array(geo.cap).fill(0), after = before.slice();
  const ordered = [...slots].sort((a, b) => a[1].top - b[1].top);
  for (const [item, at] of ordered) {
    const end = at.col + at.span;
    const oldFloor = Math.max(...before.slice(at.col, end)), newFloor = Math.max(...after.slice(at.col, end));
    const top = at.top + newFloor - oldFloor;
    const nextHeight = item === card ? height : at.height;
    before.fill(at.top + at.height + geo.gap, at.col, end);
    after.fill(top + nextHeight + geo.gap, at.col, end);
    if (top !== at.top) item.style.top = top + 'px';
    at.top = top;
    at.height = nextHeight;
  }
  arranged.used = after;
  grid.style.height = Math.max(0, Math.max(...after) - geo.gap) + 'px';
}

// 各卡片在当前宽度下的自然高度。封顶的卡片先松开再量：封顶时内容高度只能从取整的滚动尺寸推算，
// 差的那一点会让两次量出的排布不一样（页面打开后自己跳一次，刷新前后也不同）
function measureNatural(cards) {
  const capped = cards.filter(card => card.classList.contains('scrolls')).map(card => {
    const pills = card.querySelector(':scope > .card-pills');
    return { card, pills, scrollTop: pills.scrollTop };
  });
  for (const { card } of capped) card.classList.remove('scrolls');
  const heights = cards.map(card => card.getBoundingClientRect().height);
  for (const { card } of capped) card.classList.add('scrolls');
  for (const { pills, scrollTop } of capped) if (scrollTop) pills.scrollTop = scrollTop;
  return heights;
}

// 在已有矩形边缘找可放入的最低位置。逐个跨过相交矩形的底边，列中间的空位也可以利用。
function packCards(items, width, gap, fixed) {
  const placed = fixed.slice();
  for (const item of items) {
    let best = null;
    const maxLeft = Math.max(0, width - item.width);
    const edges = new Set([0, maxLeft]);
    for (const other of placed) {
      edges.add(Math.max(0, Math.min(maxLeft, other.left + other.width + gap)));
      edges.add(Math.max(0, Math.min(maxLeft, other.left - item.width - gap)));
    }
    for (const left of [...edges].sort((a, b) => a - b)) {
      let top = 0;
      for (const other of placed) {
        if (other.top >= top + item.height + gap - 0.01) break;
        if (left + item.width + gap > other.left + 0.01 && other.left + other.width + gap > left + 0.01) {
          top = Math.max(top, other.top + other.height + gap);
          if (best && top + item.height >= best.top + best.height) break;
        }
      }
      if (!best || top + item.height < best.top + best.height) {
        best = { ...item, left, top };
      }
      if (top === 0) break;
    }
    const next = placed.findIndex(other => other.top > best.top);
    placed.splice(next < 0 ? placed.length : next, 0, best);
  }
  return placed;
}

// 最大高度和被卡片压住的空白都计入代价，避免只为了让列底齐而留出大洞。
function packingCost(placed, width, gap) {
  const bottom = Math.max(0, ...placed.map(item => item.top + item.height));
  const edges = [...new Set(placed.flatMap(item => [item.left, item.left + item.width]))].sort((a, b) => a - b);
  let holes = 0;
  for (let i = 1; i < edges.length; i++) {
    let floor = -gap;
    for (const item of placed) {
      if (item.left >= edges[i] || item.left + item.width <= edges[i - 1]) continue;
      holes += (edges[i] - edges[i - 1]) * Math.max(0, item.top - floor - gap);
      floor = item.top + item.height;
    }
  }
  return bottom * width + holes;
}

function placePacked(cards, geo, anchor, preview = false) {
  const width = boardWidth(geo);
  capHeights(cards);
  const items = cards.map(card => ({ card, width: parseFloat(card.style.width), height: card.getBoundingClientRect().height }));
  const fixed = [];
  const pinned = items.find(item => !item.card.dataset.folderId);
  if (pinned && pinned.card !== anchor?.card) fixed.push({ ...pinned, left: 0, top: 0 });
  const moving = items.find(item => item.card === anchor?.card);
  if (moving) {
    const step = geo.width + geo.gap;
    const span = widthSpan(moving.width, geo);
    const left = Math.max(0, Math.min(geo.cap - span, Math.round(anchor.left / step))) * step;
    let top = Math.max(0, anchor.top);
    if (pinned && pinned !== moving && left + 0.01 < pinned.width + geo.gap) top = Math.max(top, pinned.height + geo.gap);
    fixed.push({ ...moving, left, top });
  }
  const free = items.filter(item => item !== pinned && item !== moving);
  const byHeight = free.slice().sort((a, b) => b.height - a.height);
  let placed = packCards(byHeight, width, geo.gap, fixed);
  if (!preview) {
    let cost = packingCost(placed, width, geo.gap);
    for (const order of [
      free,
      free.slice().sort((a, b) => b.width * b.height - a.width * a.height),
      free.slice().sort((a, b) => a.height - b.height),
    ]) {
      const candidate = packCards(order, width, geo.gap, fixed);
      const nextCost = packingCost(candidate, width, geo.gap);
      if (nextCost < cost) { placed = candidate; cost = nextCost; }
    }
  }
  arranged.packed = true;
  arranged.cols = Array.from({ length: geo.cap }, () => []);
  slots.clear();
  const step = geo.width + geo.gap;
  let bottom = 0;
  for (const item of placed) {
    const { card, left, top, width, height } = item;
    const col = Math.max(0, Math.min(geo.cap - 1, Math.floor((left + 0.01) / step)));
    const end = Math.min(geo.cap, Math.ceil((left + width - 0.01) / step));
    for (let c = col; c < end; c++) arranged.cols[c].push(card);
    card.style.width = width + 'px';
    card.style.left = left + 'px';
    card.style.top = top + 'px';
    slots.set(card, { col, span: end - col, left, top, width, height });
    bottom = Math.max(bottom, top + height);
  }
  grid.style.height = bottom + 'px';
}

function layoutCards(preference = layoutPreference) {
  const geo = gridGeometry(), cards = [...grid.querySelectorAll(':scope > .card')];
  const saved = preference.columns ?? (preference.ignoreLegacy ? undefined : folderColumns[geo.cap]);
  const widths = measureCards(cards, geo, preference);
  const anchor = preference.anchor;
  const anchoredCard = anchor && cards.find(card => card.dataset.folderId === anchor.id);
  const custom = cards.some(card => Object.hasOwn(preference.spans || {}, card.dataset.folderId));
  const wide = [...widths.values()].some(width => Math.abs(width - geo.width) > 0.01);
  const savedIds = saved?.flat() || [];
  const legacyWide = new Set(savedIds).size < savedIds.length;
  if (!preference.columns && (custom || anchoredCard || wide && !legacyWide)) {
    arranged.auto = !anchoredCard;
    placePacked(cards, geo, anchoredCard ? { ...anchor, card: anchoredCard } : null);
    // 老版本的像素落点只用于恢复相对顺序，再把卡片贴回各列的实际槽位。
    if (anchoredCard) {
      arranged.packed = false;
      placeArranged();
    }
    return;
  }
  arranged.packed = false;
  arranged.auto = !saved;
  if (!saved) {
    arranged.cols = dealSingleWidth(cards, geo);
    placeArranged();
    return;
  }

  // 读取旧版按列保存的排序。新排序保存到当前屏幕和窗口的布局。
  const byId = new Map(cards.map(card => [card.dataset.folderId, card]));
  const cols = Array.from({ length: geo.cap }, () => []);
  const placed = new Set();
  saved.forEach((ids, c) => {
    for (const id of c < cols.length ? ids : []) {
      const card = byId.get(id);
      if (card && !cols[c].includes(card)) { cols[c].push(card); placed.add(card); }
    }
  });
  // 先按原列序取得兼容各列的放置顺序，再按实测宽度恢复覆盖范围。
  const cover = covering(cols);
  const { placed: sequence } = stackCards(cols, cover, () => 1, geo);
  for (const col of cols) col.length = 0;
  for (const card of cards) if (!card.dataset.folderId) {
    placed.add(card);
    for (const col of cols.slice(0, widthSpan(widths.get(card), geo))) col.push(card);
  }
  for (const [card, at] of sequence) {
    // 旧版同步布局直接用跨列次数表示宽度。
    const span = preference.columns ? widthSpan(widths.get(card), geo) : at.span;
    const start = Math.min(at.col, geo.cap - span);
    for (let c = start; c < start + span; c++) cols[c].push(card);
  }
  arranged.cols = cols;
  placeArranged();
  for (const card of cards) {
    if (placed.has(card)) continue;
    const span = widthSpan(widths.get(card), geo);
    let anchor = 0, lowest = Infinity;
    for (let c = 0; c + span <= geo.cap; c++) {
      const top = Math.max(...arranged.used.slice(c, c + span));
      if (top < lowest) { anchor = c; lowest = top; }
    }
    for (let c = anchor; c < anchor + span; c++) cols[c].push(card);
    placeArranged();
  }
}

function syncLayout() {
  const cards = grid.querySelectorAll(':scope > .card');
  layoutMap?.checkContext();
  if (state.view !== 'all' || state.query.trim() || !cards.length) {
    if (arranged) leaveArranged(); else watchLayout();
    return;
  }
  const key = currentLayoutKey();
  if (key !== layoutKey) {
    if (resize) stopResize();
    if (drag?.active) cancelDrag();
    layoutPreference = readLayoutPreference(key);
    const hint = windowLayoutHint;
    if (!layoutKey && !document.hasFocus() && !Object.keys(layoutPreference).length &&
        typeof hint?.key === 'string' && hint.key.startsWith('nookmark-card-layout:') &&
        hint.frame === windowFrame() && hint.key.endsWith(':' + layoutViewport())) {
      layoutPreference = readLayoutPreference(hint.key);
    }
    layoutKey = key;
    if (Object.keys(layoutPreference).length) rememberWindowLayout();
  }
  if (drag?.active || resize) return;
  if (!arranged) { grid.classList.add('arranged'); arranged = { cols: [], auto: true }; }
  if (!layoutMap?.preview()) layoutCards();
  watchLayout();
}

function refreshLayoutContext() {
  if (arranged && currentLayoutKey() !== layoutKey) syncLayout();
}
let layoutResizeTimer;
function scheduleLayoutContext() {
  clearTimeout(layoutResizeTimer);
  layoutResizeTimer = setTimeout(refreshLayoutContext, 120);
}
function onLayoutResize(entries) {
  if (!arranged) return;
  const box = entries.find(entry => entry.target === grid)?.contentRect;
  if (box && Math.abs(box.width - watchedWidth) > 0.5) scheduleLayoutContext();
}

function leaveArranged() {
  for (const card of slots.keys()) { card.style.left = card.style.top = card.style.width = ''; }
  slots.clear();
  grid.style.height = '';
  grid.classList.remove('arranged');
  arranged = null;
  watchLayout();
}

function watchLayout() {
  watchedWidth = grid.clientWidth;
  layoutObserver?.observe(grid);
}

// ===== Drag：按住卡片标题拖动换位，落点就是松手处 =====
// 拖动期间 #grid 处于脚本定位状态（见 Arranged layout）。被拖卡片始终占着一个槽位：取它左上角
// 最近的列，以及该列内离它最近的空隙（上一张卡片的下半段归下面的空隙）。槽位只取决于指针位置
// 和各卡片的布局尺寸，与弹簧动画的进度无关，所以不会在两个位置之间来回抖动。
function bindDrag() {
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (!drag && !resize)) return;
    e.preventDefault();
    if (drag) abandonDrag();
    if (resize) cancelResize();
  });
  // 注意：不能用 elementFromPoint + pointer-events:none 的方案——
  // pointer-events:none 会隐式释放指针捕获，真实拖拽会断流。
  // 原生 dragstart（拖文字）会抢占事件流导致拖拽断流，拖拽中一律屏蔽
  window.addEventListener('dragstart', (e) => { if (drag?.active) e.preventDefault(); });
  grid.addEventListener('pointerdown', (e) => {
    if (drag || resize) return;
    if (e.button !== 0) return;
    if (e.target.closest('a, button:not(.map-jump)')) return;
    if (state.view !== 'all' || state.query.trim() || !e.target.closest('.card-head')) return;
    const card = e.target.closest('.card');
    if (!card?.dataset.folderId) return;
    e.preventDefault(); // 阻止文字选择/原生拖拽（链接和按钮已在前面排除，不受影响）
    const rect = card.getBoundingClientRect();
    drag = {
      card, id: e.pointerId,
      previous: layoutSnapshot(),
      startX: e.clientX, startY: e.clientY,
      lastX: e.clientX, lastY: e.clientY,
      grabX: e.clientX - rect.left, grabY: e.clientY - rect.top,
      active: false, overHidden: false, frame: 0, tx: 0, ty: 0, slot: null, moved: false,
    };
    // grid 不会在排序时被重新挂载，指针捕获不会因移动 card 而丢失。
    try { grid.setPointerCapture(e.pointerId); } catch {}
    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
    // 窗口失焦或标签页切走后，松开按键的事件不会再送达页面，不收尾的话拖拽状态会一直卡住
    window.addEventListener('blur', abandonDrag);
    document.addEventListener('visibilitychange', hideAbandonsDrag);
    window.addEventListener('scroll', queueDragFrame, { passive: true });
  });
}

function hideAbandonsDrag() { if (document.hidden) abandonDrag(); }
function queueDragFrame() { if (drag && !drag.frame) drag.frame = setTimeout(dragFrame, FRAME_MS); }

function onDragMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.lastX = e.clientX; drag.lastY = e.clientY;
  if (!drag.active) {
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
    drag.active = true;
    document.body.classList.add('drag-active');
    if (!arranged) syncLayout(); // 网格此时总是已经排好；万一没有，先按规则排
    const { col, span } = slots.get(drag.card);
    drag.slot = { col, at: Array.from({ length: span }, (_, j) => arranged.cols[col + j].indexOf(drag.card)) };
    // 参照：拿掉被拖卡片后的排布。找空隙按它来——卡片在预览里让位时位置在变，不能拿当时的位置判断
    drag.base = arranged.cols.map(list => list.filter(card => card !== drag.card));
    drag.tops = stackCards(drag.base.map(list => list.slice()), covering(drag.base), card => slots.get(card).height, gridGeometry()).placed;
    // 接管这张卡片的位移
    springs.delete(drag.card);
    drag.card.classList.remove('springing');
    drag.card.classList.add('settled', 'drag-lift');
    drag.card.style.transform = 'none';
  }
  drag.moved = true;
  queueDragFrame();
}

function dragFrame() {
  if (!drag) return;
  drag.frame = 0;
  const { card, lastX, lastY } = drag;

  // 边缘自动滚动。只在指针移动时滚：手一停页面就停，松手处的空隙才看得清。
  // 页面因滚动事件触发的帧只负责让卡片继续吸附指针。
  if (drag.moved) {
    drag.moved = false;
    const vh = window.innerHeight;
    if (lastY < 76) window.scrollBy(0, -14);
    else if (lastY > vh - 76) window.scrollBy(0, 14);
  }

  // 侧栏隐藏区判定（矩形包含）
  const sr = sidebar.getBoundingClientRect();
  const overHidden = lastX >= sr.left && lastX <= sr.right && lastY >= sr.top && lastY <= sr.bottom && sr.width > 0;
  drag.overHidden = overHidden;
  sidebar.classList.toggle('drag-target', overHidden);

  const box = grid.getBoundingClientRect();
  if (!overHidden) {
    const slot = dropSlot(lastX - drag.grabX - box.left, lastY - drag.grabY - box.top);
    if (slot.col !== drag.slot.col || slot.at.join() !== drag.slot.at.join()) animMove(grid, () => moveCard(slot), card);
  }

  // 拖拽卡片直接跟随指针（槽位变了、页面滚动了都保持吸附）
  const at = slots.get(card);
  const guide = $('dropGuide');
  guide.hidden = overHidden;
  if (!overHidden) {
    guide.style.left = box.left + scrollX + at.left + 'px';
    guide.style.top = box.top + scrollY + at.top + 'px';
    guide.style.width = card.style.width;
    guide.style.height = at.height + 'px';
  }
  drag.tx = lastX - drag.grabX - box.left - at.left;
  drag.ty = lastY - drag.grabY - box.top - at.top;
  card.style.transform = `translate(${drag.tx}px, ${drag.ty}px)`;
}

// 卡片左上角落在 (x, y)（grid 坐标）时该插到哪个槽位：col 是它从哪一列起，at 是它在覆盖的每一列里各自的位置。
// 按参照排布（drag.tops，拿掉被拖卡片后各卡片的位置）从上往下看：松手处过了哪张卡片的中点，就落到它下面；
// 宽卡片在覆盖的每一列里各找各的位置。同一张卡片在参照里只有一个位置，各列的判断因此一致，不会排出互相矛盾的顺序
function dropSlot(x, y) {
  const geo = gridGeometry();
  // 宽卡片从这一列起，右边还得留得出它覆盖的那几列
  const span = slots.get(drag.card).span;
  const col = Math.min(arranged.cols.length - span, Math.max(0, Math.round(x / (geo.width + geo.gap))));
  const at = [];
  for (let c = col; c < col + span; c++) {
    const others = drag.base[c];
    let index = 0;
    for (const card of others) {
      if (y < drag.tops.get(card).top + (slots.get(card).height + geo.gap) / 2) break;
      index++;
    }
    // 散书签卡片固定在左上角：它在的列，第一个空隙在它下面
    if (others[0] && !others[0].dataset.folderId) index = Math.max(index, 1);
    at.push(index);
  }
  return { col, at };
}

// 显示用的排列：参照排布加上被拖卡片插在当前空隙（预览：别的卡片给它让位）
function moveCard(slot) {
  drag.changed = true;
  arranged.packed = false;
  arranged.cols = drag.base.map(list => list.slice());
  slot.at.forEach((index, j) => arranged.cols[slot.col + j].splice(index, 0, drag.card));
  drag.slot = slot;
  placeArranged();
}

function releaseDrag() {
  const d = drag; drag = null;
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);
  window.removeEventListener('pointercancel', onDragEnd);
  window.removeEventListener('blur', abandonDrag);
  document.removeEventListener('visibilitychange', hideAbandonsDrag);
  window.removeEventListener('scroll', queueDragFrame);
  clearTimeout(d.frame);
  if (grid.hasPointerCapture(d.id)) grid.releasePointerCapture(d.id);
  sidebar.classList.remove('drag-target');
  $('dropGuide').hidden = true;
  document.body.classList.remove('drag-active');
  return d;
}

// 中途放弃：顺序和列分配都不变，被拖的卡片和其他卡片从当前位置弹回原位
// （pointercancel、窗口失焦、标签页切走）
function abandonDrag() {
  const d = drag;
  if (!d) return;
  const visual = d.active ? d.card.getBoundingClientRect() : null;
  cancelDrag();
  if (!visual) return;
  animMove(grid, syncLayout, d.card);
  const slot = d.card.getBoundingClientRect();
  springFrom(d.card, visual.left - slot.left, visual.top - slot.top);
}

// 只收尾并还原状态，不重绘、不动画；随后应重绘或重新 syncLayout
function cancelDrag() {
  if (!drag) return null;
  const d = releaseDrag();
  d.card.classList.remove('drag-lift');
  d.card.style.transform = '';
  return d;
}

function onDragEnd(e) {
  if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
  if (drag.active && e.type === 'pointerup') {
    drag.lastX = e.clientX; drag.lastY = e.clientY;
    dragFrame(); // 用最终指针位置结算槽位
  }
  const d = drag;
  if (d.active && e.type !== 'pointerup') { abandonDrag(); return; }
  releaseDrag();
  if (!d.active) {
    if (e.type === 'pointerup') layoutMap.open(d.card.dataset.folderId);
    return;
  }
  const card = d.card;
  card.classList.remove('drag-lift');
  if (d.overHidden) { card.style.transform = ''; hideFolder(card.dataset.folderId); return; }
  // 松手：从当前指针位置弹簧归位（带轻微回弹）
  springFrom(card, d.tx, d.ty);
  if (d.changed) persistArrangement(d.previous, card.dataset.folderId);
}

// 只移动被拖卡片在侧栏中的顺序，布局保存到当前屏幕和窗口。
function persistArrangement(previous, moved) {
  const reading = [...new Set(arranged.cols.flat().map(card => card.dataset.folderId).filter(Boolean))];
  const order = folderOrder.filter(id => reading.includes(id) && id !== moved);
  const at = reading.indexOf(moved);
  if (at > 0) order.splice(order.indexOf(reading[at - 1]) + 1, 0, moved);
  else if (at === 0) order.unshift(moved);
  folderOrder = [...order, ...folderOrder.filter(id => !reading.includes(id))];

  const next = { ...layoutPreference, columns: arranged.cols.map(col => col.map(card => card.dataset.folderId).filter(Boolean)) };
  delete next.anchor;
  arranged.auto = false;
  if (!writeLayoutPreference(layoutKey, next)) {
    folderOrder = previous.order;
    syncLayout();
    return;
  }
  guardedSet({ folderOrder });
  applyFolderOrder();
  updateNav();
  if (previous.order.join() !== folderOrder.join() || JSON.stringify(previous.layout.value) !== JSON.stringify(next)) showOrderUndo(previous);
}

// ===== 调宽：从左右侧边横向拖动 =====
let resize = null;
function bindResize() {
  grid.addEventListener('pointerdown', e => {
    const handle = e.target.closest('.card-resize');
    if (!handle || !arranged || drag || resize || e.button !== 0) return;
    const card = handle.closest('.card'), at = slots.get(card);
    const geo = gridGeometry();
    const fromLeft = handle.classList.contains('card-resize-start');
    const width = parseFloat(card.style.width);
    const fixed = fromLeft ? at.left + width : at.left;
    const limit = fromLeft ? widthSpan(fixed, geo) : widthSpan(boardWidth(geo) - fixed, geo);
    resize = { card, handle, id: e.pointerId, key: layoutKey, startX: e.clientX, x: e.clientX, span: widthSpan(width, geo), fixed, limit, fromLeft, top: at.top, geo, frame: 0 };
    handle.setPointerCapture(e.pointerId);
  });
  grid.addEventListener('pointermove', e => {
    if (!resize || e.pointerId !== resize.id) return;
    resize.x = e.clientX;
    if (!resize.frame) resize.frame = requestAnimationFrame(previewResize);
  });
  grid.addEventListener('pointerup', e => {
    if (!resize || e.pointerId !== resize.id) return;
    const active = resize;
    active.x = e.clientX;
    const span = pointerSpan(active);
    stopResize();
    if (active.key === currentLayoutKey() && span !== active.span) commitWidth(active.card, span);
    else if (active.key !== currentLayoutKey()) syncLayout();
    else restoreResize(active);
  });
  grid.addEventListener('pointercancel', cancelResize);
  grid.addEventListener('lostpointercapture', cancelResize);
  window.addEventListener('blur', cancelResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelResize(); });

  grid.addEventListener('dblclick', e => {
    const handle = e.target.closest('.card-resize');
    if (handle && arranged) commitWidth(handle.closest('.card'), null);
  });
  grid.addEventListener('click', e => {
    const handle = e.target.closest('.card-resize');
    if (handle && arranged && e.detail === 0) commitWidth(handle.closest('.card'), null);
  });
  grid.addEventListener('keydown', e => {
    const handle = e.target.closest('.card-resize');
    if (!handle || !arranged || !['ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    const card = handle.closest('.card');
    if (e.key === 'Enter') commitWidth(card, null);
    else {
      const delta = (e.key === 'ArrowRight' ? 1 : -1) * (handle.classList.contains('card-resize-start') ? -1 : 1);
      const geo = gridGeometry();
      const before = widthSpan(parseFloat(card.style.width), geo);
      const span = clampSpan(before + delta, geo.cap);
      if (span !== before) commitWidth(card, span);
    }
  });
}
function pointerSpan(active) {
  const dx = (active.x - active.startX) * (active.fromLeft ? -1 : 1);
  return clampSpan(Math.round(active.span + dx / (active.geo.width + active.geo.gap)), active.limit);
}
function previewResize() {
  if (!resize) return;
  resize.frame = 0;
  const { card, fixed, fromLeft, top, geo } = resize;
  const width = spanWidth(pointerSpan(resize), geo);
  if (Math.abs(parseFloat(card.style.width) - width) < 0.5) return;
  if (!resize.preview) {
    resize.preview = { packed: arranged.packed, cols: arranged.cols, slots: new Map(slots), height: grid.style.height };
    springs.delete(card);
    card.style.transform = '';
    card.style.willChange = '';
    card.classList.remove('springing');
    card.classList.add('settled', 'resizing');
  }
  card.style.width = width + 'px';
  placePacked([...grid.querySelectorAll(':scope > .card')], geo, { card, left: fromLeft ? fixed - width : fixed, top }, true);
}
function stopResize() {
  const active = resize;
  resize = null;
  cancelAnimationFrame(active.frame);
  active.card.classList.remove('resizing');
  if (active.handle.hasPointerCapture(active.id)) active.handle.releasePointerCapture(active.id);
}
function cancelResize(e) {
  if (!resize || e?.pointerId !== undefined && e.pointerId !== resize.id) return;
  const active = resize;
  stopResize();
  restoreResize(active);
}
function restoreResize(active) {
  const preview = active.preview;
  if (!preview) return;
  arranged.packed = preview.packed;
  arranged.cols = preview.cols;
  slots.clear();
  for (const [card, at] of preview.slots) {
    card.style.width = spanWidth(at.span, active.geo) + 'px';
    card.style.left = at.left + 'px';
    card.style.top = at.top + 'px';
    slots.set(card, at);
  }
  capHeights([active.card]);
  grid.style.height = preview.height;
}
function commitWidth(card, span) {
  const previous = { ...layoutSnapshot(), width: true };
  const spans = { ...layoutPreference.spans };
  const id = card.dataset.folderId;
  if (span === null) {
    if (!Object.hasOwn(spans, id) && !folderSpans[id]) return;
    // null blocks the old synced span while returning this window to automatic width.
    if (folderSpans[id]) spans[id] = null;
    else delete spans[id];
  } else {
    if (spans[id] === span) return;
    spans[id] = span;
  }
  const next = { ...layoutPreference, spans };
  if (!Object.keys(spans).length) delete next.spans;
  if (!writeLayoutPreference(layoutKey, next)) { syncLayout(); return; }
  animMove(grid, syncLayout);
  showOrderUndo(previous);
}

function subHTML(sf) {
  const collapsed = collapsedSubs.has(sf.folderId);
  const n = countAll(sf);
  const pills = sf.bookmarks.map(b => pillHTML(b, sf.folderName)).join('');
  const nested = sf.subfolders.map(s2 => subHTML(s2)).join(' ');
  return `<div class="subgroup${collapsed ? ' collapsed' : ''}" data-sfid="${escapeAttr(sf.folderId)}">
    <button class="sub-head" aria-expanded="${!collapsed}"><svg class="sub-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg><span class="sub-name">${escapeHTML(sf.folderName)}</span><span class="sub-count">${n}</span></button>
    <div class="sub-body">${pills}${nested}</div>
  </div>`;
}

// --- view: 全部 ---
function renderAll(skipAnim) {
  const vis = visibleGroups();
  viewTitleEl.textContent = t('nav_all');
  viewCountEl.textContent = totalVisible() ? `· ${totalVisible()}` : '';
  if (!vis.length && !barDirect.length) { renderEmpty(); return; }
  let html = '';
  if (barDirect.length) html += cardHTML({ hue: 45, name: t('card_bookmarks_bar'), count: barDirect.length, body: barDirect.map(b => pillHTML(b, t('card_bookmarks_bar'))).join('') });
  for (const g of vis) {
    const total = countAll(g);
    html += cardHTML({
      hue: hueOf(g.folderId), name: g.folderName, count: total,
      folderId: g.folderId,
      hideable: true,
      body: groupBody(g),
    });
  }
  grid.innerHTML = html;
}

// --- view: 单个文件夹 ---
function renderFolder(fid, skipAnim) {
  const g = [...allGroups, ...otherGroups].find(x => x.folderId === fid);
  if (!g) { state.view = 'all'; renderAll(); return; }
  const total = countAll(g);
  viewTitleEl.textContent = g.folderName;
  viewCountEl.textContent = `· ${total}`;
  grid.innerHTML = cardHTML({
    hue: hueOf(g.folderId), name: g.folderName, count: total,
    folderId: g.folderId, hideable: true,
    body: groupBody(g),
  });
  capHeights([grid.firstElementChild]);
}

// --- view: 最近新增 ---
function renderRecent() {
  const list = recentBookmarks(12);
  viewTitleEl.textContent = t('nav_recent');
  viewCountEl.textContent = list.length ? `· ${list.length}` : '';
  grid.innerHTML = list.length
    ? cardHTML({ hue: 205, name: t('nav_recent'), count: list.length, body: list.map(b => pillHTML(b)).join('') })
    : `<div class="state-hint"><span class="hint-icon">🕰️</span>${t('recent_empty')}</div>`;
}

// --- view: 搜索 ---
function searchPool() {
  const pool = [];
  for (const g of visibleGroups()) pool.push(...flattenFolder(g).map(b => ({ b, from: g.folderName })));
  for (const g of otherGroups) if (settings.searchOther) pool.push(...flattenFolder(g).map(b => ({ b, from: g.folderName })));
  pool.push(...barDirect.map(b => ({ b, from: t('card_bookmarks_bar') })));
  if (settings.searchOther) pool.push(...otherDirect.map(b => ({ b, from: t('sec_other') })));
  return pool;
}
function searchMatches(q) {
  return searchPool().filter(({ b }) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q));
}
function selectedEngine() { return ENGINES[settings.engine] || ENGINES.google; }
function webSearchUrl(query) { return selectedEngine().url + encodeURIComponent(query); }
let suggestionIndex = -1;
function showSuggestions(matches) {
  const q = searchEl.value.trim().toLowerCase();
  suggestionIndex = -1;
  searchEl.removeAttribute('aria-activedescendant');
  if (!q || document.activeElement !== searchEl) { searchSuggestions.hidden = true; return; }
  const seen = new Set();
  const hits = [];
  for (const hit of matches ?? searchMatches(q)) {
    if (seen.has(hit.b.url)) continue;
    seen.add(hit.b.url);
    hits.push(hit);
    if (hits.length === 8) break;
  }
  searchSuggestions.innerHTML = hits.length
    ? hits.map(({ b }, i) => `<a id="suggestion-${i}" class="suggestion" role="option" aria-selected="false" href="${escapeAttr(b.url)}" target="${linkTarget()}" rel="noopener noreferrer" data-url="${escapeAttr(b.url)}" data-bid="${escapeAttr(b.id)}"><span class="suggestion-name">${escapeHTML(b.title || extractDomain(b.url))}</span><span class="suggestion-domain">${escapeHTML(extractDomain(b.url))}</span></a>`).join('')
    : `<div class="suggestion-empty">${t('no_results_title')}</div><a class="suggestion-web" href="${escapeAttr(webSearchUrl(searchEl.value.trim()))}">${engineIconHTML()}<span>${t('search_press_enter')} ${escapeHTML(selectedEngine().label)} ${settings.lang === 'zh' ? '搜索网页' : 'the web'}</span><kbd>Enter</kbd></a>`;
  searchSuggestions.hidden = false;
  searchEl.setAttribute('aria-expanded', 'true');
}
function moveSuggestion(step) {
  const items = [...searchSuggestions.querySelectorAll('a.suggestion')];
  if (!items.length) return;
  suggestionIndex = suggestionIndex < 0 && step < 0 ? items.length - 1 : (suggestionIndex + step + items.length) % items.length;
  items.forEach((item, i) => { item.classList.toggle('active', i === suggestionIndex); item.setAttribute('aria-selected', String(i === suggestionIndex)); });
  searchEl.setAttribute('aria-activedescendant', items[suggestionIndex].id);
  items[suggestionIndex].scrollIntoView({ block: 'nearest' });
}
const SEARCH_BATCH = 60;
function renderSearch(q) {
  const eng = selectedEngine();
  const hits = searchMatches(q);
  showSuggestions(hits);
  viewTitleEl.textContent = t('results_title');
  viewCountEl.textContent = `· ${hits.length}`;
  if (!hits.length) {
    grid.innerHTML = `<div class="state-hint"><span class="hint-icon">🔍</span>${t('no_results_title')} “${escapeHTML(state.query.trim())}”<br><br><a href="${escapeAttr(webSearchUrl(state.query.trim()))}" target="_self" class="empty-web-link">${engineIconHTML()}${t('search_web_with')} ${escapeHTML(eng.label)} ${settings.lang === 'zh' ? '搜索' : 'to search for'} “${escapeHTML(state.query.trim())}” →</a></div>`;
    return;
  }
  const batch = start => hits.slice(start, start + SEARCH_BATCH).map(({ b, from }) => pillHTML(b, from)).join('');
  grid.innerHTML = cardHTML({ hue: 210, name: t('results_title'), count: hits.length, body: batch(0) });
  if (hits.length <= SEARCH_BATCH) return;
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'text-button search-more';
  more.textContent = t('search_more');
  grid.querySelector('.card-pills').append(more);
  let offset = SEARCH_BATCH;
  more.addEventListener('click', () => {
    const last = more.previousElementSibling;
    more.insertAdjacentHTML('beforebegin', batch(offset));
    offset += SEARCH_BATCH;
    observeFavicons(grid);
    last.nextElementSibling.focus({ preventScroll: true });
    more.hidden = offset >= hits.length;
  });
}

function renderEmpty() {
  grid.innerHTML = `<div class="state-hint"><span class="hint-icon">📚</span>${t('empty_title')}<br>${t('empty_desc')}</div>`;
}

// ===== Sidebar render =====
function updateNav() {
  cntAll.textContent = totalVisible();
  cntRecent.textContent = recentBookmarks(12).length;

  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === state.view && !state.query);
  });

  pinnedList.innerHTML = pinnedUrls.filter(url => urlMap.has(url))
    .map(url => pillMiniHTML(urlMap.get(url))).join('') || `<span class="recent-top-empty">${t('pinned_empty')}</span>`;

  // 书签栏文件夹列表
  folderNav.innerHTML = visibleGroups().map(g =>
    `<button class="f-item${state.view === 'folder:' + g.folderId && !state.query ? ' active' : ''}" data-fid="${escapeAttr(g.folderId)}"><span class="f-dot" style="--h:${hueOf(g.folderId)}"></span><span class="f-name">${escapeHTML(g.folderName)}</span><span class="f-count">${countAll(g)}</span></button>`
  ).join('');

  renderTop5();

  // 其他书签
  const hasOther = otherGroups.length || otherDirect.length;
  otherHead.hidden = !hasOther;
  otherNav.hidden = !hasOther;
  if (hasOther) {
    otherNav.innerHTML = otherGroups.map(g =>
      `<button class="f-item${state.view === 'folder:' + g.folderId && !state.query ? ' active' : ''}" data-fid="${escapeAttr(g.folderId)}"><span class="f-dot" style="--h:${hueOf(g.folderId)}"></span><span class="f-name">${escapeHTML(g.folderName)}</span><span class="f-count">${countAll(g)}</span></button>`
    ).join('') + otherDirect.map(b =>
      pillMiniHTML(b)
    ).join('');
  }

  renderHiddenSection();
  applyModules();
  updateDuplicateCount();
  observeFavicons();
}
function renderTop5() {
  const recentTop = recentTopBookmarks(5);
  recentTopList.innerHTML = recentTop.length
    ? recentTop.map(({ bookmark, count }, i) => `<div class="recent-top-row"><span class="recent-top-rank">${i + 1}</span>${pillMiniHTML(bookmark)}<span class="recent-top-count">${count}</span></div>`).join('')
    : `<span class="recent-top-empty">${t('sec_recent_empty')}</span>`;
  observeFavicons(recentTopList);
}
function updateLinkTargets() {
  for (const link of document.querySelectorAll('a.pill[data-url], a.suggestion[data-url]')) link.target = linkTarget();
}
function pillMiniHTML(b) {
  const d = extractDomain(b.url);
  return `<a class="pill pill-mini" href="${escapeAttr(b.url)}" target="${linkTarget()}" rel="noopener noreferrer" data-url="${escapeAttr(b.url)}" data-bid="${escapeAttr(b.id)}" title="${escapeAttr(b.title)}&#10;${escapeAttr(b.url)}"><img class="bm-favicon" src="${escapeAttr(faviconSrc(b.url))}" alt="" loading="lazy" data-domain="${escapeAttr(d)}" data-url="${escapeAttr(b.url)}"><span class="bm-fallback">${escapeHTML(d.slice(0, 2).toUpperCase())}</span><span class="bm-name">${escapeHTML(b.title) || escapeHTML(d)}</span></a>`;
}

function renderHiddenSection() {
  const hidden = [...allGroups, ...otherGroups].filter(g => hiddenFolderIds.has(g.folderId));
  hiddenHead.hidden = hiddenList.hidden = !hidden.length;
  hiddenCountEl.textContent = hidden.length;
  if (!hidden.length) { hiddenList.innerHTML = ''; return; }
  hiddenList.innerHTML = hidden.map(g => {
    const n = countAll(g);
    const mini = flattenFolder(g).slice(0, 20).map(b => pillMiniHTML(b)).join('');
    return `<div class="h-item-wrap${expandedHidden.has(g.folderId) ? ' expanded' : ''}" data-fid="${escapeAttr(g.folderId)}">
      <div class="h-item"><svg class="h-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg><span class="h-name">${escapeHTML(g.folderName)}</span><span class="f-count">${n}</span><button class="h-restore" data-restore-id="${escapeAttr(g.folderId)}" title="${t('sidebar_restore')}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg></button></div>
      <div class="h-body">${mini || `<span class="h-empty">${t('sidebar_no_bookmarks')}</span>`}</div>
    </div>`;
  }).join('');
}

// 图标仅使用浏览器本地缓存。预览和缓存未命中时直接显示文字。
function faviconSrc(url) {
  if (HAS_CHROME) {
    try { return chrome.runtime.getURL('/_favicon/?pageUrl=' + encodeURIComponent(url) + '&size=32'); }
    catch { /* 扩展上下文已失效 */ }
  }
  return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
}
function observeFavicons(root = document) {
  root.querySelectorAll('.bm-favicon:not([data-observed])').forEach(img => {
    img.dataset.observed = '1';
    const check = () => {
      if (img.naturalWidth > 1) return;
      img.style.display = 'none';
      const fallback = img.nextElementSibling;
      if (fallback?.classList.contains('bm-fallback')) fallback.style.display = 'flex';
    };
    if (img.complete) check();
    else {
      img.addEventListener('error', check, { once: true });
      img.addEventListener('load', check, { once: true });
    }
  });
}

// ===== Clock =====
function startClock() {
  updateClock();
  const tick = () => {
    updateClock();
    setTimeout(tick, 1020 - (Date.now() % 1000));
  };
  setTimeout(tick, 1020 - (Date.now() % 1000));
}
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0'),
    ss = String(now.getSeconds()).padStart(2, '0');
  const newStr = settings.showSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
  const minuteChanged = updateClock._lm !== mm;
  if (settings.showSeconds || minuteChanged || !updateClock._init) {
    updateClock._init = true;
    const prev = clockEl.dataset.prev || '';
    clockEl.replaceChildren(...Array.from(newStr, (char, i) => {
      const span = document.createElement('span');
      span.className = 'digit-char';
      if (char === ':') span.classList.add('digit-separator');
      else if (settings.clockRoll && char !== prev[i]) span.classList.add('roll');
      span.textContent = char;
      return span;
    }));
    clockEl.dataset.prev = newStr;
  }
  if (minuteChanged) {
    updateClock._lm = mm;
    // 日期
    const loc = settings.lang === 'zh' ? 'zh-CN' : 'en-US';
    const dStr = new Intl.DateTimeFormat(loc, { month: 'long', day: 'numeric' }).format(now);
    const wStr = new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(now);
    dateEl.textContent = `${dStr} · ${wStr}`;
    // 问候
    const h = now.getHours();
    const ks = ['greeting_night', 'greeting_morning', 'greeting_noon', 'greeting_evening', 'greeting_late'];
    const gi = h < 6 ? 0 : h < 12 ? 1 : h < 17 ? 2 : h < 21 ? 3 : 4;
    greetEl.textContent = t(ks[gi]);
  }
}

// ===== Settings / storage =====
async function loadSettings() {
  const keys = ['lang', 'theme', 'density', 'engine', 'searchOther', 'showClock', 'showSeconds', 'clockRoll', 'openInNewTab', 'hiddenFolderIds', 'folderOrder', 'folderColumns', 'folderSpans', 'pinnedUrls'];
  const s = await chrome.storage.sync.get(keys);
  settings.lang = s.lang || 'zh';
  settings.theme = s.theme || 'light';
  settings.density = s.density || 'comfy';
  settings.engine = ENGINES[s.engine] ? s.engine : 'google';
  settings.searchOther = s.searchOther !== false;
  settings.showClock = s.showClock !== false;
  settings.showSeconds = s.showSeconds === true;
  settings.clockRoll = s.clockRoll === true;
  settings.openInNewTab = s.openInNewTab === true;
  hiddenFolderIds = new Set(Array.isArray(s.hiddenFolderIds) ? s.hiddenFolderIds : []);
  folderOrder = Array.isArray(s.folderOrder) ? s.folderOrder : [];
  folderColumns = readFolderColumns(s.folderColumns);
  folderSpans = readFolderSpans(s.folderSpans);
  pinnedUrls = Array.isArray(s.pinnedUrls) ? s.pinnedUrls : [];
  langSelect.value = settings.lang;
  themeSelect.value = settings.theme;
  densitySelect.value = settings.density;
  engineSelect.value = settings.engine;
  searchOtherCb.checked = settings.searchOther;
  showSecondsCb.checked = settings.showSeconds;
  clockRollCb.checked = settings.clockRoll;
  openNewTabCb.checked = settings.openInNewTab;
  applyLang(settings.lang);
  applyTheme();
  applyDensity();
  // dev/preview hooks: ?theme=dark&view=recent&q=git
  try {
    const sp = new URLSearchParams(location.search);
    if (sp.get('theme')) { settings.theme = sp.get('theme'); applyTheme(); }
    if (sp.get('density')) { settings.density = sp.get('density'); applyDensity(); }
    if (['all', 'recent'].includes(sp.get('view'))) state.view = sp.get('view');
    if (sp.get('q')) { state.query = sp.get('q'); searchEl.value = sp.get('q'); searchEl.parentElement.classList.add('has-query'); }
  } catch {}
}
function applyLang(lang) { settings.lang = lang; document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.title = t('tab_title'); updateClock._lm = null; updateClock(); }
function resolveTheme() { return settings.theme === 'system' ? (systemMQ.matches ? 'dark' : 'light') : settings.theme; }
function applyTheme() {
  const theme = resolveTheme();
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  if (!new URLSearchParams(location.search).has('theme')) {
    try { localStorage.setItem('nookmark-startup-theme', settings.theme); } catch {}
  }
  applyAppearance();
}
// 密度会改变列宽和列数：保存的列分配可能刚好变得适用，或者不再适用
function applyDensity() { document.body.setAttribute('data-density', settings.density); syncLayout(); }
function onSystemThemeChange() { if (settings.theme === 'system') applyTheme(); }
systemMQ.addEventListener('change', onSystemThemeChange);

let saveTimer = null;
async function saveAndFlash() {
  clearTimeout(saveTimer);
  try { await chrome.storage.sync.set(settings); } catch { featureNotice('storage_failed'); return; }
  drawerSaved.textContent = t('saved');
  drawerSaved.classList.add('flash');
  saveTimer = setTimeout(() => drawerSaved.classList.remove('flash'), 1200);
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync') {
    if (changes.lang && changes.lang.newValue !== settings.lang) { langSelect.value = changes.lang.newValue; applyLang(changes.lang.newValue); localizeHTML(); render(true); }
    if (changes.theme) { settings.theme = changes.theme.newValue; themeSelect.value = settings.theme; applyTheme(); }
    if (changes.density && changes.density.newValue !== settings.density) { settings.density = changes.density.newValue; densitySelect.value = settings.density; applyDensity(); }
    if (changes.engine && changes.engine.newValue !== settings.engine) { settings.engine = changes.engine.newValue; engineSelect.value = settings.engine; if (state.query.trim()) render(true); }
    if (changes.searchOther && changes.searchOther.newValue !== settings.searchOther) { settings.searchOther = changes.searchOther.newValue; searchOtherCb.checked = settings.searchOther; if (state.query.trim()) render(true); }
    if (changes.showClock) { settings.showClock = changes.showClock.newValue; applyModules(); renderModuleControls(); }
    if (changes.showSeconds) { settings.showSeconds = changes.showSeconds.newValue; showSecondsCb.checked = settings.showSeconds; updateClock._init = false; updateClock(); }
    if (changes.clockRoll) { settings.clockRoll = changes.clockRoll.newValue; clockRollCb.checked = settings.clockRoll; }
    if (changes.openInNewTab && changes.openInNewTab.newValue !== settings.openInNewTab) { settings.openInNewTab = changes.openInNewTab.newValue; openNewTabCb.checked = settings.openInNewTab; updateLinkTargets(); }
    if (changes.hiddenFolderIds) { hiddenFolderIds = new Set(changes.hiddenFolderIds.newValue || []); if (!echoGuard.has('hiddenFolderIds')) render(true); }
    if (changes.folderOrder) { folderOrder = changes.folderOrder.newValue || []; if (!echoGuard.has('folderOrder')) { applyFolderOrder(); render(true); } }
    if (changes.folderColumns) { folderColumns = readFolderColumns(changes.folderColumns.newValue); if (!echoGuard.has('folderColumns')) render(true); }
    if (changes.folderSpans) { folderSpans = readFolderSpans(changes.folderSpans.newValue); if (!echoGuard.has('folderSpans')) render(true); }
    if (changes.pinnedUrls) { pinnedUrls = changes.pinnedUrls.newValue || []; if (!echoGuard.has('pinnedUrls')) updateNav(); }
  } else if (area === 'local' && (changes.clickCounts || changes.recentClicks)) {
    // 其他窗口的点击计数同步
    if (changes.clickCounts) clickCounts = changes.clickCounts.newValue || {};
    if (changes.recentClicks) {
      recentClicks = changes.recentClicks.newValue || {};
      renderTop5();
    }
  }
});

// ===== i18n apply =====
function localizeHTML() {
  orbit?.drawStrip();
  monthlyReviewUI?.refresh();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    let key = el.dataset.i18n;
    // data-i18n 空值属性：用当前文本内容作为键名并缓存
    if (!key) {
      if (!el.dataset.i18nCached) el.dataset.i18nCached = el.textContent.trim();
      key = el.dataset.i18nCached;
    }
    if (!key) return;
    if (el.tagName === 'OPTION') { el.textContent = t(key); return; }
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  localizePreferenceUI();
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
}

// ===== Drawer =====
function openDrawer() { drawer.classList.add('open'); backdrop.classList.add('open'); drawer.inert = false; drawerClose.focus(); }
function closeDrawer() { drawer.classList.remove('open'); backdrop.classList.remove('open'); drawer.inert = true; settingsBtn.focus(); }
function closeSidebarMobile() {
  if (window.innerWidth <= 1080) { sidebar.classList.remove('open'); sidebarBackdrop.classList.remove('open'); }
}

// ===== Keyboard =====
function focusSearch() { if (drawer.classList.contains('open')) closeDrawer(); searchEl.focus(); searchEl.select(); }

// ===== Events =====
function bindEvents() {
  // 侧栏导航
  document.querySelectorAll('.nav-item[data-view]').forEach(el => el.addEventListener('click', () => { state.query = ''; searchEl.value = ''; searchEl.parentElement.classList.remove('has-query'); setView(el.dataset.view); }));

  const folderClick = (e) => {
    const item = e.target.closest('[data-fid]');
    if (item) { state.query = ''; searchEl.value = ''; searchEl.parentElement.classList.remove('has-query'); setView('folder:' + item.dataset.fid); return; }
    const mini = e.target.closest('a.pill-mini');
    if (mini) orbit.follow(e, mini);
  };
  folderNav.addEventListener('click', folderClick);
  pinnedList.addEventListener('click', folderClick);
  recentTopList.addEventListener('click', folderClick);
  otherNav.addEventListener('click', folderClick);

  let menuContext = null, menuCloseTimer = 0, noticeTimer = 0;
  function closeMenu() {
    linkMenu.classList.remove('open');
    clearTimeout(menuCloseTimer);
    menuCloseTimer = setTimeout(() => { if (!linkMenu.classList.contains('open')) linkMenu.hidden = true; }, 170);
  }
  function showNotice(key) {
    actionToast.textContent = t(key);
    actionToast.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { actionToast.hidden = true; }, 1800);
  }
  async function copyText(value) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard API unavailable');
      await navigator.clipboard.writeText(value);
    } catch {
      try {
        const field = document.createElement('textarea');
        field.value = value;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('copy failed');
      } catch { showNotice('menu_copy_failed'); return false; }
    }
    showNotice('menu_copied');
    return true;
  }
  function menuItems(context) {
    if (context.kind === 'link') return [
      ['open', 'menu_open'], ['open-new', 'menu_open_new'], ['copy-link', 'menu_copy_link'],
      null, [pinnedUrls.includes(context.url) ? 'unpin' : 'pin', pinnedUrls.includes(context.url) ? 'unpin' : 'pin'],
      ['edit-bookmark', 'edit_bookmark'], ['move-bookmark', 'move_bookmark'],
      ['search', 'menu_search'],
      ...(context.target && !context.target.managed ? [null, ['delete-bookmark', 'delete_bookmark']] : []),
    ];
    if (context.kind === 'folder') return [
      ['show-folder', 'menu_show_folder'],
      [hiddenFolderIds.has(context.fid) ? 'restore-folder' : 'hide-folder', hiddenFolderIds.has(context.fid) ? 'menu_restore_folder' : 'menu_hide_folder'],
      null, ['search', 'menu_search'],
    ];
    if (context.kind === 'input') return [
      ['cut', 'menu_cut'], ['copy', 'menu_copy'], ['paste', 'menu_paste'],
      null, ['select-all', 'menu_select_all'], ...(context.input === searchEl ? [['clear-search', 'menu_clear_search']] : []),
      ...(context.input === searchEl ? [null, ['all', 'menu_all'], ['settings', 'menu_settings']] : []),
    ];
    return [
      ...(context.selection ? [['copy-selection', 'menu_copy_text'], null] : []),
      ['search', 'menu_search'], ['all', 'menu_all'], ['settings', 'menu_settings'],
      null, ['top', 'menu_top'], ['reload', 'menu_reload'],
    ];
  }
  function menuIcon(action) {
    const paths = {
      'edit-bookmark': '<path d="m15 4 5 5-11 11H4v-5zM13 6l5 5"/>',
      'delete-bookmark': '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
      'move-bookmark': '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 13h8m-3-3 3 3-3 3"/>',
      open: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      'open-new': '<path d="M13 5h6v6m0-6-8 8"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
      'copy-link': '<path d="M10 13a4 4 0 0 0 6 .3l2.5-2.5a4 4 0 0 0-5.7-5.6l-1.4 1.4"/><path d="M14 11a4 4 0 0 0-6-.3l-2.5 2.5a4 4 0 0 0 5.7 5.6l1.4-1.4"/>',
      'copy-selection': '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
      copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
      pin: '<path d="m16 3 5 5-2 1-3 3-1 4-2 2-7-7 2-2 4-1 3-3zM9 15l-6 6"/>',
      unpin: '<path d="m16 3 5 5-2 1-3 3-1 4-2 2-7-7 2-2 4-1 3-3zM9 15l-6 6M3 3l18 18"/>',
      search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      'show-folder': '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      'hide-folder': '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M4 20 20 4"/>',
      'restore-folder': '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m9 14 2 2 4-4"/>',
      cut: '<circle cx="6" cy="17" r="2"/><circle cx="6" cy="7" r="2"/><path d="m8 8 11 11M8 16 19 5"/>',
      paste: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-7 5h8m-8 4h6"/>',
      'select-all': '<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4"/>',
      'clear-search': '<path d="M5 5 19 19M19 5 5 19"/>',
      all: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
      top: '<path d="M12 20V5m-6 6 6-6 6 6"/>',
      reload: '<path d="M20 11a8 8 0 1 0-2 6m2-6V5m0 6h-6"/>',
    };
    return `<span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[action] || ''}</svg></span>`;
  }
  document.addEventListener('contextmenu', (e) => {
    if ($('layoutMap').open || $('orbit').open || $('organizeDialog').open || $('monthlyDialog').open || $('deleteBookmarkDialog').open) return;
    e.preventDefault();
    if (editorPending) return;
    const link = e.target.closest('a[data-url]');
    const folder = e.target.closest('.card[data-folder-id], .f-item[data-fid], .h-item-wrap[data-fid]');
    const input = e.target.closest('input[type="text"], input[type="url"], input:not([type]), textarea');
    if (link && (bookmarkNodes.has(link.dataset.bid) || urlMap.has(link.dataset.url))) {
      const target = bookmarkNodes.get(link.dataset.bid);
      if (link.dataset.bid && target?.url !== link.dataset.url) { featureNotice('bookmark_changed'); return; }
      const bookmark = target || urlMap.get(link.dataset.url);
      menuContext = { kind: 'link', target, bid: bookmark.id, url: bookmark.url,
        title: bookmark.title || extractDomain(bookmark.url), duplicateOnly: !!link.closest('.duplicate-row') };
    } else if (folder) {
      const fid = folder.dataset.folderId || folder.dataset.fid;
      const group = [...allGroups, ...otherGroups].find(item => item.folderId === fid);
      menuContext = group ? { kind: 'folder', fid, title: group.folderName } : { kind: 'page', title: t('menu_page') };
    } else if (input) {
      menuContext = { kind: 'input', input, title: input === searchEl ? t('menu_input') : t('menu_text_input'), start: input.selectionStart || 0, end: input.selectionEnd || 0 };
    } else {
      menuContext = { kind: 'page', title: t('menu_page'), selection: window.getSelection()?.toString().trim() || '' };
    }
    const items = menuItems(menuContext);
    linkMenu.innerHTML = `<div class="menu-title">${escapeHTML(menuContext.title)}</div>` + items.map(item => item
      ? `<button type="button" role="menuitem" class="${['pin', 'unpin', 'hide-folder', 'restore-folder'].includes(item[0]) ? 'menu-special' : ''}" data-menu-action="${item[0]}">${menuIcon(item[0])}<span class="menu-label">${escapeHTML(t(item[1]))}</span></button>`
      : '<div class="menu-divider" role="separator"></div>').join('');
    clearTimeout(menuCloseTimer);
    linkMenu.hidden = false;
    linkMenu.scrollTop = 0;
    linkMenu.classList.remove('open');
    const width = linkMenu.offsetWidth, height = linkMenu.offsetHeight;
    linkMenu.style.left = `${Math.max(8, Math.min(e.clientX, window.innerWidth - width - 8))}px`;
    linkMenu.style.top = `${Math.max(8, Math.min(e.clientY, window.innerHeight - height - 8))}px`;
    requestAnimationFrame(() => { linkMenu.classList.add('open'); linkMenu.querySelector('button')?.focus({ preventScroll: true }); });
  });
  linkMenu.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-menu-action]')?.dataset.menuAction;
    if (!action || !menuContext) return;
    const context = menuContext;
    closeMenu();
    if (action === 'open') {
      if (/^https?:\/\//i.test(context.url)) orbit.launch([{ url: context.url }], true);
      else { bumpCount(context.url); location.href = context.url; }
    }
    else if (action === 'open-new') { bumpCount(context.url); window.open(context.url, '_blank', 'noopener,noreferrer'); }
    else if (action === 'copy-link') copyText(context.url);
    else if (action === 'copy-selection') copyText(context.selection);
    else if (action === 'copy') await copyText(context.input.value.slice(context.start, context.end));
    else if (action === 'cut') {
      if (await copyText(context.input.value.slice(context.start, context.end))) {
        context.input.setRangeText('', context.start, context.end, 'start');
        context.input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } else if (action === 'paste') {
      try {
        const value = await navigator.clipboard.readText();
        context.input.setRangeText(value, context.start, context.end, 'end');
        context.input.dispatchEvent(new Event('input', { bubbles: true }));
      } catch { showNotice('menu_copy_failed'); }
    }
    else if (action === 'edit-bookmark' || action === 'move-bookmark') openBookmarkEditor(context.bid, action === 'move-bookmark');
    else if (action === 'delete-bookmark') {
      linkMenu.hidden = true;
      openBookmarkDeletion(context.target, context.duplicateOnly);
    }
    else if (action === 'pin' || action === 'unpin') { togglePin(context.url); showNotice(action === 'pin' ? 'bookmark_pinned' : 'bookmark_unpinned'); }
    else if (action === 'show-folder') { state.query = ''; searchEl.value = ''; searchEl.parentElement.classList.remove('has-query'); searchSuggestions.hidden = true; setView('folder:' + context.fid); }
    else if (action === 'hide-folder') { hideFolder(context.fid); showNotice('folder_hidden'); }
    else if (action === 'restore-folder') { restoreFolder(context.fid); showNotice('folder_restored'); }
    else if (action === 'search') focusSearch();
    else if (action === 'select-all') { context.input.focus(); context.input.select(); }
    else if (action === 'clear-search') { searchEl.value = ''; state.query = ''; searchSuggestions.hidden = true; searchEl.parentElement.classList.remove('has-query'); render(true); searchEl.focus(); }
    else if (action === 'all') { state.query = ''; searchEl.value = ''; searchEl.parentElement.classList.remove('has-query'); searchSuggestions.hidden = true; setView('all'); }
    else if (action === 'settings') { if ($('bookmarkEditor').open) $('bookmarkEditor').close(); openDrawer(); }
    else if (action === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (action === 'reload') location.reload();
  });
  document.addEventListener('pointerdown', (e) => { if (!linkMenu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', (e) => {
    if (linkMenu.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const buttons = [...linkMenu.querySelectorAll('button')];
      const index = buttons.indexOf(document.activeElement);
      buttons[(index + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
    }
  });
  window.addEventListener('scroll', closeMenu, { passive: true });

  undoButton.addEventListener('click', async () => {
    if (await undoRemovedBookmark()) return;
    if (!undoLayout || !writeLayoutPreference(undoLayout.key, undoLayout.value)) return;
    if (undoOrder) {
      folderOrder = undoOrder;
      guardedSet({ folderOrder });
    }
    undoOrder = null; undoLayout = null;
    clearTimeout(undoTimer);
    undoToast.hidden = true;
    render(true);
  });

  // 隐藏区：展开 / 恢复（拖入隐藏由 Pointer 拖拽模块处理）
  hiddenList.addEventListener('click', (e) => {
    const rb = e.target.closest('[data-restore-id]');
    if (rb) { e.stopPropagation(); restoreFolder(rb.dataset.restoreId); return; }
    const mini = e.target.closest('a.pill-mini');
    if (mini) { orbit.follow(e, mini); return; }
    const hd = e.target.closest('.h-item');
    if (hd) {
      const wrap = hd.closest('.h-item-wrap');
      wrap.classList.toggle('expanded') ? expandedHidden.add(wrap.dataset.fid) : expandedHidden.delete(wrap.dataset.fid);
      saveLayoutMemory();
    }
  });

  // 卡片区：点击（药丸计数 / 隐藏 / 子分组折叠）
  grid.addEventListener('click', (e) => {
    const pill = e.target.closest('a.pill');
    if (pill) { orbit.follow(e, pill); return; }
    const hide = e.target.closest('[data-hide-id]');
    if (hide) { hideFolder(hide.dataset.hideId); return; }
    const sub = e.target.closest('.sub-head');
    if (sub) {
      const sg = sub.closest('.subgroup');
      const fid = sg.dataset.sfid;
      animMove(grid, () => {
        const collapsed = sg.classList.toggle('collapsed');
        collapsed ? collapsedSubs.add(fid) : collapsedSubs.delete(fid);
        sub.setAttribute('aria-expanded', String(!collapsed));
        updateCardHeight(sg.closest('.card'));
      });
      saveLayoutMemory();
    }
  });

  // 卡片拖动排序。入场动画播完即固定（.settled），之后让位、换位都不会重播淡入
  grid.addEventListener('animationend', (e) => { if (e.animationName === 'fadeUp' && e.target.classList.contains('card')) e.target.classList.add('settled'); });
  bindDrag();
  bindResize();
  window.addEventListener('resize', scheduleLayoutContext);
  window.addEventListener('focus', () => {
    refreshLayoutContext();
    if (arranged) rememberWindowLayout();
  });
  window.addEventListener('pageshow', refreshLayoutContext);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshLayoutContext();
  });
  requestAnimationFrame(refreshLayoutContext);
  window.addEventListener('storage', event => {
    if (undoLayout && event.key === undoLayout.key) {
      clearTimeout(undoTimer);
      undoLayout = null; undoOrder = null;
      undoToast.hidden = true;
    }
    if (event.key !== layoutKey) return;
    layoutPreference = readLayoutPreference(layoutKey);
    syncLayout();
  });
  // Chromium may move a same-size window between displays without firing resize.
  setInterval(() => { if (!document.hidden) refreshLayoutContext(); }, 1000);
  // 内容区的 scroll 事件不冒泡，只能在捕获阶段接住
  grid.addEventListener('scroll', (e) => { const card = e.target.closest?.('.card'); if (card) hintScroll(card); }, true);
  // 字体加载后按实际换行重新计算卡片尺寸。
  document.fonts?.addEventListener('loadingdone', () => {
    // 已限高或跨列的卡片外框可能不变，单列自然高度仍会随字体改变。
    if (arranged) syncLayout();
    else if (!state.query.trim() && state.view.startsWith('folder:') && grid.firstElementChild?.matches('.card')) {
      capHeights([grid.firstElementChild]);
    }
  });

  // 搜索
  searchEl.addEventListener('input', () => {
    state.query = searchEl.value;
    searchEl.parentElement.classList.toggle('has-query', !!searchEl.value);
    render(true);
    if (!state.query.trim()) searchSuggestions.hidden = true;
  });
  searchEl.addEventListener('focus', () => showSuggestions());
  searchEl.addEventListener('blur', () => setTimeout(() => { searchSuggestions.hidden = true; }, 150));
  searchSuggestions.addEventListener('click', (e) => {
    const link = e.target.closest('a.suggestion');
    if (link) orbit.follow(e, link);
  });
  searchEl.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSuggestion(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSuggestion(-1); }
    else if (e.key === 'Enter') {
      const items = [...searchSuggestions.querySelectorAll('a.suggestion')];
      if (items.length && !searchSuggestions.hidden) {
        e.preventDefault();
        items[suggestionIndex >= 0 ? suggestionIndex : 0].click();
      } else if (state.query.trim()) {
        e.preventDefault();
        location.href = webSearchUrl(state.query.trim());
      }
    }
    else if (e.key === 'Escape') {
      searchEl.value = ''; state.query = '';
      searchEl.parentElement.classList.remove('has-query');
      searchSuggestions.hidden = true;
      searchEl.blur(); render(true);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target.closest('#routeTray')) return;
    if (e.key === 'Delete' && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const link = e.target.closest('a[data-bid][data-url]');
      if (link) {
        e.preventDefault();
        const target = bookmarkNodes.get(link.dataset.bid);
        if (target?.url !== link.dataset.url) { featureNotice('bookmark_changed'); return; }
        openBookmarkDeletion(target, !!link.closest('.duplicate-row'));
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); focusSearch(); }
    else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !$('bookmarkEditor').open) { e.preventDefault(); focusSearch(); }
  });

  // 设置抽屉
  settingsBtn.addEventListener('click', openDrawer);
  backdrop.addEventListener('click', closeDrawer);
  drawerClose.addEventListener('click', closeDrawer);
  langSelect.addEventListener('change', () => { applyLang(langSelect.value); localizeHTML(); saveAndFlash(); render(true); });
  themeSelect.addEventListener('change', () => { settings.theme = themeSelect.value; applyTheme(); saveAndFlash(); });
  densitySelect.addEventListener('change', () => { settings.density = densitySelect.value; applyDensity(); saveAndFlash(); });
  engineSelect.addEventListener('change', () => { settings.engine = engineSelect.value; saveAndFlash(); if (state.query.trim()) render(true); });
  searchOtherCb.addEventListener('change', () => { settings.searchOther = searchOtherCb.checked; saveAndFlash(); if (state.query.trim()) render(true); });
  showSecondsCb.addEventListener('change', () => { settings.showSeconds = showSecondsCb.checked; updateClock._init = false; saveAndFlash(); });
  clockRollCb.addEventListener('change', () => { settings.clockRoll = clockRollCb.checked; saveAndFlash(); });
  openNewTabCb.addEventListener('change', () => { settings.openInNewTab = openNewTabCb.checked; updateLinkTargets(); saveAndFlash(); });

  // 移动端侧栏
  navToggle.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    sidebarBackdrop.classList.toggle('open', open);
  });
  sidebarBackdrop.addEventListener('click', closeSidebarMobile);

  // 回到顶部
  scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { scrollTopBtn.classList.toggle('visible', window.scrollY > 400); ticking = false; });
    }
  }, { passive: true });
}

// ===== Helpers =====
function escapeHTML(s) { const m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }; return String(s).replace(/[&<>"']/g, c => m[c]); }
function escapeAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function linkTarget() { return settings.openInNewTab ? '_blank' : '_self'; }
function extractDomain(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } }
