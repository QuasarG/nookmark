const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const home = pathToFileURL(path.resolve(__dirname, '../extension/newtab.html')).href;
const unique = { id: '101', title: '唯一的手册', url: 'https://guide.example/docs?v=2#setup' };
const shared = 'https://shared.example/';
const tree = [{ id: '0', title: '', children: [
  { id: '1', folderType: 'bookmarks-bar', title: '书签栏', children: [
    { id: '10', title: '学习', children: [
      { id: '100', title: '首页', url: 'https://home.example/' },
      unique,
      { id: '102', title: '先收藏的副本', url: shared },
    ] },
    { id: '11', title: '工作', children: [{ id: '110', title: '另一份收藏', url: shared }] },
  ] },
  { id: '2', folderType: 'other', title: '其他书签', children: [] },
] }];
const dialog = '#deleteBookmarkDialog';
const link = id => '#grid a.pill[data-bid="' + id + '"]';
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true });
});
after(async () => browser?.close());

async function open(t, withClock = false) {
  // A new temporary context per test. Seed only once, so reloads see actual preview changes.
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 }, offline: true });
  const errors = [];
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  await context.route(/^https?:/, route => {
    errors.push('Unexpected network request while deleting a preview bookmark');
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  if (withClock) await page.clock.install();
  await page.addInitScript(nodes => {
    if (!localStorage.getItem('nookmark-preview-bookmarks')) {
      localStorage.setItem('nookmark-preview-bookmarks', JSON.stringify(nodes));
    }
  }, tree);
  await page.goto(home);
  await page.waitForSelector('html[data-ready=true]');
  assert.equal(await page.evaluate(() => HAS_CHROME), false, 'Only the local preview may be modified');
  await page.evaluate(() => {
    const api = chrome.bookmarks;
    const remove = api.remove;
    window.removeCalls = [];
    api.remove = async id => {
      window.removeCalls.push(id);
      if (window.rejectRemoval) throw new Error('Preview API refused to remove bookmark');
      return remove(id);
    };
  });
  return page;
}

const calls = page => page.evaluate(() => window.removeCalls);
const children = (page, id = '10') => page.evaluate(async id => {
  const [folder] = await chrome.bookmarks.get(id);
  return folder.children.map(({ id, title, url }) => ({ id, title, url }));
}, id);

async function promptRemoval(page, id = unique.id) {
  await page.locator(link(id)).click({ button: 'right' });
  await page.click('#linkMenu [data-menu-action="delete-bookmark"]');
  await page.waitForSelector('dialog' + dialog + '[open]');
  assert.equal(await page.isVisible('#deleteBookmarkConfirm'), true);
  assert.equal(await page.isVisible('#deleteBookmarkCancel'), true);
}

async function confirmRemoval(page, id = unique.id) {
  await page.click('#deleteBookmarkConfirm');
  await page.waitForSelector(dialog, { state: 'hidden' });
  await page.waitForSelector('#undoButton');
  await page.waitForSelector(link(id), { state: 'detached' });
  assert.deepEqual(await calls(page), [id]);
}

async function expectFailure(page) {
  await page.waitForFunction(() => [...document.querySelectorAll(
    '#deleteBookmarkDialog [role="alert"], #deleteBookmarkError, #actionToast'
  )].some(el => el.getClientRects().length && el.textContent.trim()));
  assert.equal(await page.isVisible('#undoButton'), false);
  assert.equal(await page.isVisible(link(unique.id)), true);
}

test('a unique bookmark can be cancelled, deleted and restored in its original sibling slot', async t => {
  const page = await open(t);
  const original = await children(page);
  await promptRemoval(page);
  assert.deepEqual(await calls(page), []);
  await page.click('#deleteBookmarkCancel');
  await page.waitForSelector(dialog, { state: 'hidden' });
  assert.deepEqual(await calls(page), []);
  assert.deepEqual(await children(page), original);
  assert.equal(await page.isVisible('#undoButton'), false);

  await promptRemoval(page);
  await confirmRemoval(page);
  assert.deepEqual(await children(page), [original[0], original[2]]);
  await page.click('#undoButton');
  await page.waitForSelector('#undoButton', { state: 'hidden' });
  const restored = await children(page);
  // Recreating a Chrome bookmark gives it a new ID. The siblings must keep theirs.
  assert.deepEqual(restored, [original[0], { ...unique, id: restored[1].id }, original[2]]);
  await page.reload();
  await page.waitForSelector(link(restored[1].id));
  assert.deepEqual(await children(page), restored);
});

test('deleting the second copy targets its bookmark ID, not the first URL match', async t => {
  const page = await open(t);
  const untouched = await children(page);
  await promptRemoval(page, '110');
  await confirmRemoval(page, '110');
  assert.deepEqual(await children(page, '11'), []);
  assert.deepEqual(await children(page), untouched);
  assert.equal(await page.isVisible(link('102')), true);
});

test('a rename in another tab invalidates the open deletion confirmation', async t => {
  const page = await open(t);
  await promptRemoval(page);
  await page.evaluate(() => chrome.bookmarks.update('101', { title: '其他窗口改名' }));
  await page.waitForFunction(() => document.querySelector('#grid a[data-bid="101"] .bm-name')?.textContent === '其他窗口改名');
  await page.click('#deleteBookmarkConfirm');
  await expectFailure(page);
  assert.deepEqual(await calls(page), []);
  assert.deepEqual((await children(page))[1], { ...unique, title: '其他窗口改名' });
});

test('a rejected bookmark removal keeps the original and offers no misleading undo', async t => {
  const page = await open(t);
  const original = await children(page);
  await page.evaluate(() => { window.rejectRemoval = true; });
  await promptRemoval(page);
  await page.click('#deleteBookmarkConfirm');
  await expectFailure(page);
  assert.deepEqual(await calls(page), [unique.id]);
  assert.deepEqual(await children(page), original);
});

test('after eight seconds the undo action expires and a reload preserves the deletion', async t => {
  const page = await open(t, true);
  await promptRemoval(page);
  await confirmRemoval(page);
  await page.clock.fastForward(8100);
  assert.equal(await page.isVisible('#undoButton'), false);
  await page.reload();
  await page.waitForSelector('html[data-ready=true]');
  assert.deepEqual((await children(page)).map(row => row.id), ['100', '102']);
  assert.equal(await page.locator(link(unique.id)).count(), 0);
});

test('Delete opens a confirmation for the focused link and Escape cancels', async t => {
  const page = await open(t);
  await page.locator(link(unique.id)).focus();
  await page.keyboard.press('Delete');
  await page.waitForSelector(dialog + '[open]');
  assert.equal(await page.textContent('#deleteBookmarkName'), unique.title);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'deleteBookmarkCancel');
  await page.keyboard.press('Escape');
  await page.waitForSelector(dialog, { state: 'hidden' });
  assert.deepEqual(await calls(page), []);
});

test('an unrelated refresh keeps a duplicate confirmation attached to the correct ID', async t => {
  const page = await open(t);
  await page.click('#navDuplicates');
  const copy = page.locator('[data-delete-bookmark="110"]');
  await copy.click();
  await page.evaluate(async () => {
    await chrome.bookmarks.update('100', { title: 'Changed elsewhere' });
    await refreshBookmarks();
  });
  assert.equal(await copy.innerText(), '确认删除');
  await copy.click();
  await page.waitForSelector('#undoButton');
  assert.deepEqual(await calls(page), ['110']);
});

test('a managed folder does not offer deletion even when its children lack the managed flag', async t => {
  const page = await open(t);
  await page.evaluate(async () => {
    const read = chrome.bookmarks.getTree;
    chrome.bookmarks.getTree = async () => {
      const nodes = await read();
      nodes[0].children[0].children[0].unmodifiable = 'managed';
      return nodes;
    };
    await refreshBookmarks();
  });
  await page.locator(link(unique.id)).click({ button: 'right' });
  await page.waitForSelector('#linkMenu.open');
  assert.equal(await page.locator('[data-menu-action="delete-bookmark"]').count(), 0);
  assert.deepEqual(await calls(page), []);
});
