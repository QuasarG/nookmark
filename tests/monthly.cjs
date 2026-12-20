const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const home = pathToFileURL(path.resolve(__dirname, '../extension/newtab.html')).href;
const now = Date.parse('2026-12-19T12:00:00+08:00');
const day = 86400000;
const url = id => 'https://' + id + '.example/';
const link = (id, title, age = 365) => ({ id, title, url: url(id), dateAdded: now - age * day });
const folder = (id, title, ...children) => ({ id, title, children });
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true });
});
after(async () => browser?.close());

// Each test owns a clean context. Seed the preview only once so reloads must use
// the app's own persisted decisions, bookmark tree and undo receipts.
async function open(t, { local = {}, sync = {}, children = [], viewport = { width: 1280, height: 850 } } = {}) {
  const page = await browser.newPage({ viewport, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route(/^https?:/, route => {
    errors.push('The monthly review must work offline');
    return route.abort();
  });
  page.setDefaultTimeout(5000);
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  await page.clock.setFixedTime(now);
  await page.addInitScript(({ local, sync, children }) => {
    if (localStorage.getItem('nookmark-preview-storage')) return;
    const bar = { id: '1', folderType: 'bookmarks-bar', title: '书签栏', children };
    const other = { id: '2', folderType: 'other', title: '其他书签', children: [] };
    localStorage.setItem('nookmark-preview-storage', JSON.stringify({ local, sync }));
    localStorage.setItem('nookmark-preview-bookmarks', JSON.stringify([{ id: '0', title: '', children: [bar, other] }]));
  }, { local, sync, children });
  await page.goto(home);
  await ready(page);
  return page;
}

async function ready(page) {
  await page.waitForSelector('html[data-ready=true]');
  await page.waitForSelector('#monthlySettings #monthlyReview', { state: 'attached' });
}
async function reopen(page, time) {
  if (time) await page.clock.setFixedTime(time);
  await page.reload();
  await ready(page);
}
const where = (page, id) => page.evaluate(async id => {
  const [{ parentId, index }] = await chrome.bookmarks.get(id);
  return { parentId, index };
}, id);

const january = Date.parse('2027-01-01T00:01:00+08:00');
const sample = () => ({
  children: [folder('10', '资料', link('a', '旧教程', 360), link('active', '常看资料'), link('b', '旧手册', 240))],
  local: { clickCounts: { [url('active')]: 5 } },
});
const rows = page => page.locator('#monthlyList .monthly-row').evaluateAll(els => els.map(el => el.dataset.id));
const review = async page => {
  await page.click('#settingsBtn');
  await page.click('#monthlySettings #monthlyReview');
  await page.waitForSelector('#monthlyDialog[open]');
};

test('monthly review stays quiet without usage data, then records a real preview click locally', async t => {
  const { children } = sample();
  const page = await open(t, { children });
  assert.equal(await page.isVisible('#monthlyDigest'), false);
  await review(page);
  assert.deepEqual(await rows(page), []);
  await page.click('#monthlyClose');
  if (await page.isVisible('#drawer.open')) await page.click('#drawerClose');
  const active = page.locator('#grid a.pill[data-bid="active"]');
  await active.evaluate(link => link.addEventListener('click', evt => evt.preventDefault(), { once: true }));
  await active.click();
  await page.waitForFunction(url => JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.monthlyLastClicks?.[url] === Date.now(), url('active'));
  await reopen(page, january);
  await review(page);
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), ['a', 'b']);
});

test('a visible reminder is only presented on one new tab, with manual access even after reload', async t => {
  const page = await open(t, sample());
  await page.waitForSelector('#monthlyOpen');
  await reopen(page);
  assert.equal(await page.isVisible('#monthlyDigest'), false);
  await review(page);
  const inspect = page.locator('.monthly-row[data-id="a"] a');
  assert.equal(await inspect.getAttribute('href'), url('a'));
  assert.equal(await inspect.getAttribute('target'), '_blank');
  assert.equal(await page.locator('#monthlyMove').isDisabled(), true);
  await reopen(page, january);
  await page.waitForSelector('#monthlyOpen');
});

test('dismissing the digest does not move anything, stays quiet on reload and resets at local New Year', async t => {
  const page = await open(t, sample());
  await page.click('#monthlyDismiss');
  await page.waitForSelector('#monthlyDigest', { state: 'hidden' });
  await reopen(page, january - 120000);
  assert.equal(await page.isVisible('#monthlyDigest'), false);
  assert.equal(await page.evaluate(async () => (await chrome.storage.local.get('monthlyReview')).monthlyReview.dismissed), '2026-12');
  await reopen(page, january);
  await page.waitForSelector('#monthlyOpen');
  assert.deepEqual(await where(page, 'a'), { parentId: '10', index: 0 });
  assert.deepEqual(await where(page, 'b'), { parentId: '10', index: 2 });
});

test('keeping a bookmark persists, while unreviewed bookmarks return next month', async t => {
  const page = await open(t, sample());
  await page.click('#monthlyOpen');
  await page.click('#monthlyList [data-keep="a"]');
  await page.waitForSelector('.monthly-row[data-id="a"]', { state: 'hidden' });
  assert.deepEqual(await rows(page), ['b']);
  await page.click('#monthlyDone');
  await reopen(page);
  assert.equal(await page.isVisible('#monthlyDigest'), false);
  await review(page);
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), ['b']);
  await reopen(page, january);
  await page.click('#monthlyOpen');
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), ['b']);
  assert.deepEqual(await where(page, 'a'), { parentId: '10', index: 0 });
});

test('monthly decisions exclude protected, recently clicked, frequent and recently added bookmarks', async t => {
  const page = await open(t, {
    children: [
      folder('10', '资料', link('new', '新收藏', 12), link('keep', '已保留'), link('active', '近七天'),
        link('recent', '本月打开'), link('popular', '常用'), link('pinned', '置顶'),
        link('rare', '打开过两次', 380), link('never', '尚未打开', 130)),
      { ...folder('11', '公司管理', link('managed','受管理')), unmodifiable: 'managed' },
      folder('12', '隐藏区域', folder('13', '子目录', link('hidden', '已隐藏'))),
      folder('14', 'Archive', link('archived', '已归档')),
      folder('15', '待清理', folder('16', '备份', link('reviewed', '已整理'))),
      link('root', '书签栏直链'),
    ],
    sync: { pinnedUrls: [url('pinned')], hiddenFolderIds: ['12'] },
    local: {
      clickCounts: { [url('popular')]: 3, [url('rare')]: 2, [url('active')]: 1 },
      recentClicks: { '2026-12-18': { [url('active')]: 1 } },
      monthlyLastClicks: { [url('recent')]: now - 25 * day, [url('rare')]: now - 100 * day },
      monthlyReview: { enabled: true, kept: { keep: url('keep') } },
    },
  });
  await page.click('#monthlyOpen');
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), ['never', 'rare']);
});

test('only selected items move, then undo restores the same IDs and exact sibling order', async t => {
  const page = await open(t, sample());
  await page.click('#monthlyOpen');
  const initial = await where(page, 'a');
  assert.ok(await page.isDisabled('#monthlyMove'));
  assert.equal(await page.locator('#monthlyList input:checked').count(), 0);
  await page.check('.monthly-row[data-id="a"] input[type="checkbox"]');
  assert.deepEqual(await where(page, 'a'), initial);
  await page.click('#monthlyMove');
  await page.waitForSelector('#monthlyUndo');
  const { parentId } = await where(page, 'a');
  assert.notEqual(parentId, initial.parentId);
  assert.equal(await page.evaluate(async id => (await chrome.bookmarks.get(id))[0].title, parentId), '待清理');
  assert.equal((await where(page, 'b')).parentId, initial.parentId);
  assert.equal((await where(page, 'active')).parentId, initial.parentId);
  await page.click('#monthlyUndo');
  await page.waitForSelector('#monthlyStatus:has-text("已恢复 1")');
  assert.deepEqual(await where(page, 'a'), initial);
  await reopen(page);
  assert.deepEqual(await where(page, 'a'), initial);
  assert.deepEqual(await where(page, 'b'), { parentId: '10', index: 2 });
});

test('a bookmark pinned in another tab immediately before confirmation stays in place', async t => {
  const page = await open(t, sample());
  await page.click('#monthlyOpen');
  await page.check('.monthly-row[data-id="a"] input[type="checkbox"]');
  // Confirm before the debounced UI refresh to exercise the write-time protection.
  await page.evaluate(async url => {
    await chrome.storage.sync.set({ pinnedUrls: [url] });
    document.querySelector('#monthlyMove').click();
  }, url('a'));
  await page.waitForSelector('#monthlyStatus:has-text("跳过 1")');
  assert.deepEqual(await where(page, 'a'), { parentId: '10', index: 0 });
  assert.deepEqual(await rows(page), ['b']);
  assert.equal(await page.locator('#monthlyUndo').count(), 0);
});

test('monthly reminder preference persists and does not prevent manual review', async t => {
  const page = await open(t, sample());
  await page.waitForSelector('#monthlyOpen');
  await page.click('#settingsBtn');
  const enabled = page.locator('#monthlyEnabled');
  assert.equal(await enabled.isChecked(), true);
  await page.click('#monthlySettings .toggle-slider');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.monthlyReview?.enabled === false);
  await reopen(page, january);
  assert.equal(await page.isVisible('#monthlyDigest'), false);
  await review(page);
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), ['a', 'b']);
});

test('monthly review caps suggestions at ten and fits long names on a phone-sized screen', async t => {
  const entries = Array.from({ length: 14 }, (_, i) => link('old' + i, '手册' + 'LongName'.repeat(32), 180 + i));
  const page = await open(t, {
    ...sample(), viewport: { width: 375, height: 680 },
    children: [folder('10', '手册', ...entries, link('active', '常用'))],
  });
  await page.click('#monthlyOpen');
  await page.waitForSelector('#monthlyList .monthly-row');
  assert.deepEqual(await rows(page), Array.from({ length: 10 }, (_, i) => 'old' + (13 - i)));
  for (const selector of ['#monthlyDialog', '#monthlyList']) {
    assert.ok(await page.locator(selector).evaluate(el => el.scrollWidth <= el.clientWidth + 1), selector);
  }
  await page.click('#monthlyList [data-keep="old13"]');
  await page.waitForSelector('.monthly-row[data-id="old13"]', { state: 'hidden' });
  assert.deepEqual(await rows(page), Array.from({ length: 9 }, (_, i) => 'old' + (12 - i)));
  await page.keyboard.press('Escape');
  await page.waitForSelector('#monthlyDialog', { state: 'hidden' });
  assert.equal(await page.isVisible('#monthlyDigest'), false);
});
