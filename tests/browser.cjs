const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
let server, browser, base;
const root = path.resolve(__dirname, '..', 'extension');
before(async () => {
  server = createServer(async (request, response) => {
    const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) { response.writeHead(403); response.end(); return; }
    try {
      const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
      response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      response.end(await readFile(file));
    } catch { response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/newtab.html`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true, args: ['--no-sandbox'] });
});
after(async () => { await browser?.close(); await new Promise(resolve => server?.close(resolve)); });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://**/*', route => route.abort());
  await page.goto(base);
  await page.waitForSelector('html[data-ready="true"]');
  return { page, errors };
}
async function reload(page) { await page.reload(); await page.waitForSelector('html[data-ready="true"]'); }
async function settings(page) { await page.locator('#settingsBtn').click(); await page.waitForTimeout(330); }
async function closeSettings(page) { await page.locator('#drawerClose').click(); await page.waitForTimeout(330); }
async function waitStored(page, predicate) { await page.waitForFunction(predicate); }
const GAP = 20; // card gap in the default (comfortable) density
// Document coordinates, so that rects stay comparable when the page scrolls during a drag.
const cardRects = page => page.evaluate(() => [...document.querySelectorAll('#grid > .card')].map(c => {
  const r = c.getBoundingClientRect();
  return { id: c.dataset.folderId || 'bar', l: r.left, t: r.top + scrollY, w: r.width, h: r.height };
}));
const columnsOf = rects => [...new Set(rects.map(c => c.l))].sort((a, b) => a - b).map(l => rects.filter(c => c.l === l).sort((a, b) => a.t - b.t));
const sameRect = (a, b, tolerance = 1) => !!a && !!b && Math.abs(a.l - b.l) <= tolerance && Math.abs(a.t - b.t) <= tolerance;
const bottomOf = col => ({ l: col[0].l, t: col.at(-1).t + col.at(-1).h + GAP });
const columnSizes = rects => {
  const top = Math.min(...rects.map(c => c.t));
  return columnsOf(rects).map(col => col.at(-1).t + col.at(-1).h - top);
};
// Which cards are in which column, left to right and top to bottom.
const dealOf = page => page.evaluate(() => arranged.cols.map(col => col.map(card => card.dataset.folderId)));
// Shows folders with the given numbers of bookmarks instead of the demo content.
async function showFolders(page, counts) {
  await page.evaluate(list => {
    allGroups = list.map(([folderId, pills]) => ({ folderId, folderName: 'Folder ' + folderId, subfolders: [], bookmarks: Array.from({ length: pills }, (_, i) => ({ id: folderId + 'b' + i, title: 'Site ' + i, url: 'https://' + folderId + 'x' + i + '.example.com/', dateAdded: i })) }));
    otherGroups = []; barDirect = []; otherDirect = []; folderOrder = list.map(([folderId]) => folderId);
    hiddenFolderIds = new Set(); expandedCards = new Set(); collapsedSubs = new Set();
    render(true);
  }, counts);
  await settled(page);
}
async function settled(page) { await page.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(600); }
// Drags a card by its header until its top-left corner sits on `slot`, then releases.
async function dragCardTo(page, id, slot) {
  const header = page.locator(`.card[data-folder-id="${id}"] .card-head`);
  await header.scrollIntoViewIfNeeded();
  const rects = await cardRects(page), scroll = await page.evaluate(() => scrollY);
  const head = await header.boundingBox();
  const grabX = head.x + 60 - rects.find(c => c.id === id).l, grabY = head.y + 12 - (rects.find(c => c.id === id).t - scroll);
  await page.mouse.move(head.x + 60, head.y + 12);
  await page.mouse.down();
  await page.mouse.move(head.x + 63, head.y + 15);
  await page.mouse.move(slot.l + grabX, slot.t + grabY - scroll, { steps: 16 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(700);
}

test('all search engines have a local logo in the no-match prompt, including offline', async () => {
  const { page, errors } = await openPage();
  for (const engine of ['google', 'bing', 'baidu', 'ddg', 'sogou', 'so360']) {
    await settings(page);
    await page.locator('#engineSelect').selectOption(engine);
    await closeSettings(page);
    await page.locator('#search').fill('45984-no-match');
    await page.waitForFunction(() => document.querySelector('.suggestion-web .engine-icon')?.naturalWidth === 32);
    assert.match(await page.locator('.suggestion-web .engine-icon').getAttribute('src'), new RegExp(engine + '\\.png$'));
    const href = await page.locator('.suggestion-web').getAttribute('href');
    assert.ok(href.includes('45984-no-match'));
    assert.equal(await page.locator('#search').getAttribute('aria-expanded'), 'true');
  }
  await page.locator('#search').fill('ChatGPT');
  await page.locator('#search').press('ArrowDown');
  assert.equal(await page.locator('.suggestion[aria-selected="true"]').count(), 1);
  assert.equal(await page.locator('#search').getAttribute('aria-activedescendant'), 'suggestion-0');
  await page.locator('#search').press('Escape');
  assert.equal(await page.locator('#search').getAttribute('aria-expanded'), 'false');
  assert.deepEqual(errors, []);
  await page.close();
});

test('wallpaper upload, live controls, palette and module ordering survive reload', async () => {
  const { page, errors } = await openPage();
  await settings(page);
  await page.locator('[data-wallpaper="dawn"]').click();
  await page.waitForFunction(() => document.body.classList.contains('has-wallpaper'));
  await page.locator('[data-palette="sage"]').last().click();
  await page.locator('#cardStyleSelect').selectOption('translucent');
  await page.locator('#wallpaperBlur').fill('8');
  await page.locator('#cardOpacity').fill('80');
  await page.locator('#wallpaperFile').setInputFiles(path.join(root, 'assets/icons/icon128.png'));
  await page.waitForFunction(() => document.querySelector('#wallpaperSelect').value === 'custom');
  await page.locator('#wallpaperPositionX').fill('25');
  await page.locator('[data-module-toggle="top"]').uncheck();
  await page.locator('[data-module-move="pinned"][data-step="-1"]').click();
  await waitStored(page, () => {
    const saved = JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.newtabPreferences;
    return saved.appearance.positionX === 25 && saved.appearance.opacity === 80 && saved.layout.visible.top === false;
  });
  const before = await page.evaluate(() => ({ appearance, layout: homeLayout }));
  await reload(page);
  assert.deepEqual(await page.evaluate(() => ({ appearance, layout: homeLayout })), before);
  assert.ok(before.appearance.image.startsWith('data:image/webp;base64,'));
  assert.equal(await page.locator('[data-module="top"]').isVisible(), false);
  const order = await page.locator('#sidebarModules > section').evaluateAll(items => items.map(item => item.dataset.module));
  assert.deepEqual(order, before.layout.order);
  await settings(page);
  await page.locator('#resetAppearance').click();
  await page.waitForFunction(() => !document.body.classList.contains('has-wallpaper'));
  assert.equal(await page.locator('body').getAttribute('data-palette'), 'amber');
  await page.locator('#wallpaperFile').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('invalid-image') });
  await page.waitForFunction(() => document.querySelector('#actionToast').textContent.includes('图片无法读取'));
  assert.equal(await page.locator('body').getAttribute('class'), '');
  assert.deepEqual(errors, []);
  await page.close();
});

test('card, subfolder and hidden preview states persist after counting clicks and reopening', async () => {
  const { page, errors } = await openPage();
  await page.locator('[data-toggle-id="12"]').click();
  await page.locator('[data-sfid="15"] > .sub-head').click();
  await page.locator('[data-hide-id="13"]').click();
  await page.locator('.h-item-wrap[data-fid="13"] .h-item').click();
  await page.evaluate(() => bumpCount('https://chatgpt.com'));
  await page.waitForFunction(() => document.querySelector('.h-item-wrap[data-fid="13"]').classList.contains('expanded'));
  await waitStored(page, () => JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.layoutMemory?.expandedHidden.includes('13'));
  await reload(page);
  assert.equal(await page.locator('.card[data-folder-id="12"]').getAttribute('class'), 'card');
  assert.equal(await page.locator('[data-sfid="15"] > .sub-head').getAttribute('aria-expanded'), 'false');
  assert.ok((await page.locator('.h-item-wrap[data-fid="13"]').getAttribute('class')).includes('expanded'));
  assert.deepEqual(errors, []);
  await page.close();
});

test('right-click edit and move update the selected bookmark, and pin follows an edited URL', async () => {
  const { page, errors } = await openPage();
  const link = page.locator('#grid a[data-bid="100"]');
  await link.click({ button: 'right' });
  await page.locator('[data-menu-action="pin"]').click();
  await link.click({ button: 'right' });
  await page.locator('[data-menu-action="edit-bookmark"]').click();
  await page.locator('#bookmarkName').fill('My GPT');
  await page.locator('#bookmarkUrl').fill('https://chatgpt.com/?source=nookmark');
  await page.locator('#bookmarkFolder').selectOption('11');
  await page.locator('#editorSave').click();
  await page.waitForFunction(() => !document.querySelector('#bookmarkEditor').open);
  const record = await page.evaluate(async () => (await chrome.bookmarks.get('100'))[0]);
  assert.equal(record.title, 'My GPT'); assert.equal(record.parentId, '11');
  assert.equal(await page.locator('#pinnedList a').getAttribute('data-url'), record.url);
  await reload(page);
  assert.equal(await page.locator('#grid a[data-bid="100"] .bm-name').innerText(), 'My GPT');
  await page.locator('#grid a[data-bid="100"]').click({ button: 'right' });
  await page.locator('[data-menu-action="move-bookmark"]').click();
  await page.locator('#bookmarkFolder').selectOption('15');
  await page.locator('#editorSave').click();
  await page.waitForFunction(() => !document.querySelector('#bookmarkEditor').open);
  assert.equal((await page.evaluate(async () => (await chrome.bookmarks.get('100'))[0])).parentId, '15');
  assert.deepEqual(errors, []);
  await page.close();
});

test('duplicates preserve distinct parameters and anchors; deleting a chosen copy can be undone', async () => {
  const { page, errors } = await openPage();
  await page.evaluate(async () => {
    await chrome.bookmarks.create({ parentId: '11', title: 'GPT duplicate', url: 'https://chatgpt.com' });
    await chrome.bookmarks.create({ parentId: '11', title: 'GPT query', url: 'https://chatgpt.com/?x=1' });
    await chrome.bookmarks.create({ parentId: '11', title: 'GPT anchor', url: 'https://chatgpt.com/#settings' });
    await refreshBookmarks();
  });
  await page.locator('#navDuplicates').click();
  assert.equal(await page.locator('.duplicate-row').count(), 2);
  const remove = page.locator('[data-delete-bookmark="100"]');
  await remove.click();
  assert.equal(await remove.innerText(), '确认删除');
  await remove.click();
  await page.waitForSelector('.duplicate-empty');
  await page.locator('#undoButton').click();
  await page.waitForSelector('.duplicate-row');
  assert.equal(await page.locator('.duplicate-row').count(), 2);
  assert.equal(await page.locator('.duplicate-path').count(), 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('narrow and dark settings have no horizontal overflow, and labels switch language', async () => {
  const { page, errors } = await openPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await settings(page);
  await page.locator('#themeSelect').selectOption('dark');
  await page.locator('#langSelect').selectOption('en');
  assert.equal(await page.locator('[data-palette="sage"]').last().innerText(), 'Sage');
  assert.equal(await page.locator('#navDuplicates').innerText(), 'Duplicates\n0');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await page.locator('#drawer').getAttribute('inert'), null);
  await closeSettings(page);
  assert.equal(await page.locator('#drawer').getAttribute('inert'), '');
  assert.deepEqual(errors, []);
  await page.close();
});

test('drag only starts on a header, saves a new order and offers undo', async () => {
  const { page, errors } = await openPage();
  const previous = await page.evaluate(() => folderOrder.slice());
  const source = await page.locator('.card[data-folder-id="10"] .card-head').boundingBox();
  const target = await page.locator('.card[data-folder-id="11"]').boundingBox();
  await page.mouse.move(source.x + 45, source.y + 12);
  await page.mouse.down();
  await page.mouse.move(target.x + 45, target.y + target.height - 16, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForSelector('#undoToast:not([hidden])');
  assert.notDeepEqual(await page.evaluate(() => folderOrder.slice()), previous);
  await page.locator('#undoButton').click();
  assert.deepEqual(await page.evaluate(() => folderOrder.slice()), previous);
  assert.deepEqual(errors, []);
  await page.close();
});

test('dragged cards land where they are released, and only the source and target columns move', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const first = await cardRects(page), cols = columnsOf(first);
  assert.equal(cols.length, 3);
  const left = cols[0][0].l, right = cols[2][0].l;
  // Cards outside the two lanes a drag touches must not move at all.
  const bystanders = rects => rects.filter(c => Math.abs(c.l - left) > 1 && Math.abs(c.l - right) > 1);
  const landed = async (id, slot) => {
    const rects = await cardRects(page);
    assert.ok(sameRect(rects.find(c => c.id === id), slot, 2), `${id} should rest where it was released`);
    return rects;
  };
  // Last card of the last column -> empty space at the bottom of the first column.
  await dragCardTo(page, cols[2].at(-1).id, bottomOf(cols[0]));
  let after = await landed(cols[2].at(-1).id, bottomOf(cols[0]));
  for (const c of bystanders(first)) assert.ok(sameRect(after.find(x => x.id === c.id), c), `${c.id} is in an untouched column and must not move`);
  // Last card of the middle column -> directly under the loose bookmarks card, so the card that was second there has to move down.
  let deal = columnsOf(after);
  const dropped = deal[1].at(-1), pushed = deal[0][1], landing = { l: pushed.l, t: pushed.t };
  await dragCardTo(page, dropped.id, landing);
  after = await landed(dropped.id, landing);
  assert.ok(Math.abs(after.find(c => c.id === pushed.id).t - pushed.t - dropped.h - GAP) <= 2, `${pushed.id} moved down by exactly the height of the card dropped above it`);
  // Second card of the first column -> the top of the column that was emptied first.
  deal = columnsOf(after);
  const opening = { l: right, t: deal[0][0].t }, before = after;
  await dragCardTo(page, deal[0][1].id, opening);
  after = await landed(deal[0][1].id, opening);
  for (const c of bystanders(before)) assert.ok(sameRect(after.find(x => x.id === c.id), c), `${c.id} is in an untouched column and must not move`);
  // Every card is still on the page once, and every column is stacked without gaps or overlaps.
  assert.deepEqual(after.map(c => c.id).sort(), first.map(c => c.id).sort());
  for (const col of columnsOf(after)) for (let i = 1; i < col.length; i++) assert.ok(Math.abs(col[i].t - col[i - 1].t - col[i - 1].h - GAP) <= 1.5, `${col[i].id} sits right below ${col[i - 1].id}`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('cards can be dragged when there are fewer of them than columns', async () => {
  const { page, errors } = await openPage();
  await page.setViewportSize({ width: 2560, height: 1440 }); // six columns
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9]]); // three cards, one per column; three columns stay empty
  const cols = columnsOf(await cardRects(page));
  assert.equal(cols.length, 3);
  await dragCardTo(page, '12', bottomOf(cols[0]));
  const after = await cardRects(page);
  assert.ok(sameRect(after.find(c => c.id === '12'), bottomOf(cols[0]), 2), '12 should rest under the first card');
  assert.deepEqual(columnsOf(after).map(col => col.map(c => c.id)), [['10', '12'], ['11']]);
  // It is also a drop into a column that is still empty.
  const empty = { l: cols[0][0].l + 3 * (cols[1][0].l - cols[0][0].l), t: cols[0][0].t };
  await dragCardTo(page, '12', empty);
  const moved = await cardRects(page);
  assert.ok(sameRect(moved.find(c => c.id === '12'), empty, 2), '12 should open the fourth column');
  await reload(page);
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9]]);
  for (const c of moved) assert.ok(sameRect((await cardRects(page)).find(x => x.id === c.id), c), `${c.id} should be where it was dropped`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a saved arrangement is restored after reload and Undo puts every card back', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const before = await dealOf(page), cols = columnsOf(await cardRects(page));
  await dragCardTo(page, cols.at(-1).at(-1).id, bottomOf(cols[0]));
  const moved = await cardRects(page), movedDeal = await dealOf(page);
  assert.notDeepEqual(movedDeal, before, 'the drag changed the arrangement');
  await reload(page); await settled(page);
  const reloaded = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(reloaded.find(x => x.id === c.id), c), c.id + ' should be where it was dropped');
  const second = columnsOf(reloaded);
  await dragCardTo(page, second.at(-1).at(-1).id, bottomOf(second[0]));
  assert.notDeepEqual(await dealOf(page), movedDeal, 'the second drag changed the arrangement');
  await page.locator('#undoButton').click();
  await page.waitForTimeout(700);
  const undone = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(undone.find(x => x.id === c.id), c), c.id + ' should return after Undo');
  assert.deepEqual(errors, []);
  await page.close();
});

test('another column count gets its own automatic layout, and the saved arrangement returns afterwards', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  await dragCardTo(page, cols.at(-1).at(-1).id, bottomOf(cols[0]));
  const arranged = await cardRects(page);
  await page.setViewportSize({ width: 1100, height: 900 }); // two columns, never arranged by hand
  await page.waitForTimeout(900);
  const narrow = await cardRects(page), sizes = columnSizes(narrow);
  assert.equal(sizes.length, 2);
  assert.ok(Math.max(...sizes) <= bestSplit(narrow.map(c => c.h), 2, GAP, [0]).tallest + 1, `the two columns are balanced automatically (${sizes.map(size => size.toFixed(0)).join(' / ')})`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(400);
  const wide = await cardRects(page);
  for (const c of arranged) assert.ok(sameRect(wide.find(x => x.id === c.id), c), c.id + ' should be arranged again');
  assert.deepEqual(errors, []);
  await page.close();
});

test('arranging cards at one column count leaves the arrangement at another column count alone', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  let cols = columnsOf(await cardRects(page));
  await dragCardTo(page, '14', bottomOf(cols[0]));
  const wide = await cardRects(page);
  // Two columns: nothing saved for this width yet.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(250);
  cols = columnsOf(await cardRects(page));
  assert.equal(cols.length, 2);
  await dragCardTo(page, '13', bottomOf(cols[0]));
  assert.ok(sameRect((await cardRects(page)).find(c => c.id === '13'), bottomOf(cols[0]), 2), '13 should end the first of the two columns');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(250);
  const back = await cardRects(page);
  for (const c of wide) assert.ok(sameRect(back.find(x => x.id === c.id), c), c.id + ' should be back in the three-column arrangement');
  assert.deepEqual(errors, []);
  await page.close();
});

test('an arrangement saved at another column count returns as soon as the window is resized back', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  await dragCardTo(page, '14', bottomOf(cols[0]));
  const wide = await cardRects(page);
  // The page is reopened at a width with two columns, so the arrangement does not apply yet.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(250);
  await reload(page); await settled(page);
  assert.equal(columnsOf(await cardRects(page)).length, 2);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(250);
  const back = await cardRects(page);
  for (const c of wide) assert.ok(sameRect(back.find(x => x.id === c.id), c), c.id + ' should be arranged again without a re-render');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a saved arrangement follows density changes while the column count holds, and yields otherwise', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  await dragCardTo(page, cols.at(-1).at(-1).id, bottomOf(cols[0]));
  const moved = await cardRects(page), deal = await dealOf(page);
  // Compact density keeps three columns at 1440px, so the arrangement still applies.
  await settings(page);
  await page.locator('#densitySelect').selectOption('compact');
  await closeSettings(page);
  assert.deepEqual(await dealOf(page), deal);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(900);
  assert.deepEqual(await dealOf(page), deal);
  // Comfortable density fits only two columns there: the page falls back to an automatic layout.
  await settings(page);
  await page.locator('#densitySelect').selectOption('comfy');
  await closeSettings(page);
  await page.waitForTimeout(900);
  const narrow = await cardRects(page), sizes = columnSizes(narrow);
  assert.equal(sizes.length, 2);
  assert.ok(Math.max(...sizes) <= bestSplit(narrow.map(c => c.h), 2, GAP, [0]).tallest + 1, `the two columns are balanced automatically (${sizes.map(size => size.toFixed(0)).join(' / ')})`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(400);
  const wide = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(wide.find(x => x.id === c.id), c), c.id + ' should be arranged again');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a drag that never receives pointer-up does not leave the page stuck', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const before = await cardRects(page);
  const head = await page.locator('.card[data-folder-id="10"] .card-head').boundingBox();
  await page.mouse.move(head.x + 60, head.y + 12);
  await page.mouse.down();
  await page.mouse.move(head.x + 60, head.y + 260, { steps: 8 });
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.card.drag-lift').count(), 1);
  // The window loses focus while the button is still held; the release happens outside the page.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.card.drag-lift').count(), 0);
  assert.equal(await page.evaluate(() => document.body.classList.contains('drag-active')), false);
  // Everything glides back to where it was.
  await page.waitForTimeout(900);
  assert.equal(await page.locator('#grid .springing').count(), 0);
  const cancelled = await cardRects(page);
  for (const c of before) assert.ok(sameRect(cancelled.find(x => x.id === c.id), c), c.id + ' should be back in place');
  await page.mouse.move(1200, 900);
  await page.mouse.up();
  const cols = columnsOf(before);
  await dragCardTo(page, '13', bottomOf(cols[1]));
  assert.ok(sameRect((await cardRects(page)).find(c => c.id === '13'), bottomOf(cols[1]), 2), 'the next drag must still work');
  assert.deepEqual(errors, []);
  await page.close();
});

test('cards making way, and the dropped card itself, never fade in again', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  // Sample in the page so that no frame between two polls is missed.
  await page.evaluate(() => {
    window.__fades = [];
    window.__sampler = setInterval(() => {
      for (const card of document.querySelectorAll('#grid > .card')) {
        const opacity = Number(getComputedStyle(card).opacity);
        if (opacity < 0.999) window.__fades.push(`${card.dataset.folderId}:${opacity.toFixed(2)}`);
      }
    }, 16);
  });
  // Last card of the last column -> directly under the loose bookmarks card, so every card in the first column moves down.
  const moved = cols[2].at(-1).id;
  await dragCardTo(page, moved, { l: cols[0][0].l, t: cols[0][1].t });
  await page.waitForTimeout(900);
  const fades = await page.evaluate(() => { clearInterval(window.__sampler); return window.__fades; });
  assert.deepEqual(fades, []);
  const deal = await dealOf(page);
  assert.equal(deal[0][1], moved, 'the dropped card sits right under the loose bookmarks');
  for (const c of cols[0].slice(1)) assert.ok(deal[0].includes(c.id), `${c.id} made way inside the first column`);
  assert.deepEqual(errors, []);
  await page.close();
});

// References for the balancing tests, written on the test side so they do not reuse the code under test.
const tallestOf = (columns, heights, gap) => Math.max(...keyOf(columns, heights, gap).sizes);
const keyOf = (columns, heights, gap) => {
  const sizes = columns.map(col => col.reduce((sum, i) => sum + heights[i], 0) + gap * Math.max(0, col.length - 1));
  return { sizes, tallest: Math.max(...sizes), squares: sizes.reduce((sum, size) => sum + size * size, 0) };
};
// Tiny inputs only: tries every way of dealing the free cards to the columns and keeps the most even result.
function bestSplit(heights, count, gap, pinned = []) {
  const columns = Array.from({ length: count }, () => []);
  for (const card of pinned) columns[0].push(card);
  const free = heights.map((_, index) => index).filter(index => !pinned.includes(index));
  let best = null;
  const deal = at => {
    if (at === free.length) {
      const key = keyOf(columns, heights, gap);
      if (!best || key.tallest < best.tallest || (key.tallest === best.tallest && key.squares < best.squares)) best = key;
      return;
    }
    for (const column of columns) { column.push(free[at]); deal(at + 1); column.pop(); }
  };
  deal(0);
  return best;
}
const sameKey = (actual, expected, label) => {
  assert.equal(actual.tallest, expected.tallest, `${label}: tallest column`);
  assert.equal(actual.squares, expected.squares, `${label}: how even the columns are`);
};
const balance = (page, heights, count, pinned = []) => page.evaluate(([h, c, gap, fixed]) => balanceColumns(h, c, gap, fixed, 5), [heights, count, GAP, pinned]);

test('balanceColumns deals every card exactly once, reading down each column in the original order', async () => {
  const { page, errors } = await openPage();
  let seed = 3;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let trial = 0; trial < 40; trial++) {
    const heights = Array.from({ length: 1 + Math.floor(next() * 30) }, () => Math.round(100 + next() * 500));
    const columns = await balance(page, heights, 1 + Math.floor(next() * 7));
    assert.deepEqual(columns.flat().sort((a, b) => a - b), heights.map((_, index) => index), `every card exactly once (trial ${trial})`);
    for (const column of columns) assert.deepEqual(column, [...column].sort((a, b) => a - b), `a column reads top to bottom in the original order (trial ${trial})`);
    const firsts = columns.map(column => column[0]);
    assert.deepEqual(firsts, [...firsts].sort((a, b) => a - b), `columns run left to right by their first card (trial ${trial})`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('with no more cards than columns, balanceColumns deals one card per column in the original order', async () => {
  const { page, errors } = await openPage();
  assert.deepEqual(await balance(page, [300, 100, 200], 3), [[0], [1], [2]]);
  assert.deepEqual(await balance(page, [300, 100], 4), [[0], [1]]);
  assert.deepEqual(await balance(page, [], 3), []);
  assert.deepEqual(errors, []);
  await page.close();
});

test('balanceColumns makes the columns as even as any split can', async () => {
  const { page, errors } = await openPage();
  // Worked out by hand: the 609 px card needs a column of its own; 253 + 217 and 177 + 216 + 177 fill the other two.
  const heights = [177, 253, 216, 609, 177, 217];
  const columns = await balance(page, heights, 3);
  sameKey(keyOf(columns, heights, GAP), { tallest: 610, squares: 610 * 610 + 490 * 490 + 609 * 609 }, 'hand-checked case');
  let seed = 11;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let trial = 0; trial < 80; trial++) {
    const heights = Array.from({ length: 4 + Math.floor(next() * 4) }, () => Math.round(100 + next() * 500));
    const count = 2 + Math.floor(next() * 2);
    const columns = await balance(page, heights, count);
    sameKey(keyOf(columns, heights, GAP), bestSplit(heights, count, GAP), `trial ${trial}: [${heights}] in ${count} columns`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('balanceColumns keeps the pinned card in the first column and counts its height there', async () => {
  const { page, errors } = await openPage();
  // 104 stays in the first column and the 600 px card fits under it (724); the four 300 px cards pair up in the other two columns (620 each).
  const heights = [104, 600, 300, 300, 300, 300];
  const columns = await balance(page, heights, 3, [0]);
  assert.equal(columns[0][0], 0);
  sameKey(keyOf(columns, heights, GAP), { tallest: 724, squares: 724 * 724 + 620 * 620 + 620 * 620 }, 'pinned card');
  assert.deepEqual(errors, []);
  await page.close();
});

test('balanceColumns gives the same layout for the same cards every time', async () => {
  const { page, errors } = await openPage();
  const heights = [412, 150, 620, 288, 95, 330, 505, 210, 176, 440, 260, 380];
  const first = await balance(page, heights, 4);
  assert.equal(first.flat().length, heights.length, 'a complete deal, so an empty result cannot pass');
  assert.deepEqual(await balance(page, heights, 4), first);
  assert.deepEqual(errors, []);
  await page.close();
});

test('on a large page balanceColumns is never worse than tallest-first and answers quickly', async () => {
  const { page, errors } = await openPage();
  let seed = 23;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let trial = 0; trial < 5; trial++) {
    const heights = Array.from({ length: 60 }, () => Math.round(100 + next() * 500));
    // Reference: tallest card first, each into the shortest column so far.
    const loads = Array(10).fill(0);
    for (const height of [...heights].sort((a, b) => b - a)) {
      const shortest = loads.indexOf(Math.min(...loads));
      loads[shortest] = loads[shortest] ? loads[shortest] + GAP + height : height;
    }
    const started = Date.now();
    const columns = await balance(page, heights, 10);
    const elapsed = Date.now() - started;
    assert.equal(columns.flat().length, heights.length, `trial ${trial}: every card is placed`);
    assert.ok(tallestOf(columns, heights, GAP) <= Math.max(...loads), `trial ${trial}: taller page than plain tallest-first`);
    assert.ok(elapsed < 500, `trial ${trial}: took ${elapsed} ms`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('without a manual arrangement, cards are dealt so that no page is shorter than necessary', async () => {
  const { page, errors } = await openPage();
  // One tall card in the middle of the order: dealt strictly column by column, the page ends up 845 px tall.
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9], ['13', 20], ['14', 5], ['15', 12]]);
  const rects = await cardRects(page);
  const dealt = columnSizes(rects), best = bestSplit(rects.map(c => c.h), 3, GAP);
  assert.equal(dealt.length, 3);
  assert.ok(Math.abs(Math.max(...dealt) - best.tallest) <= 1, `tallest column is ${Math.max(...dealt).toFixed(0)} px, but ${best.tallest.toFixed(0)} px is possible (${dealt.map(size => size.toFixed(0)).join(' / ')})`);
  assert.equal(columnsOf(rects)[0][0].id, '10', 'the first folder stays top left');
  assert.deepEqual(errors, []);
  await page.close();
});

test('with no more cards than columns, each column holds one card and the row reads left to right in the original order', async () => {
  const { page, errors } = await openPage();
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.waitForTimeout(400);
  const rects = await cardRects(page);
  assert.deepEqual(columnsOf(rects).map(col => col[0].id), ['bar', '10', '11', '12', '13', '14']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the automatic layout comes out the same when the page is reopened', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9], ['13', 20], ['14', 5], ['15', 12], ['16', 8], ['17', 16], ['18', 4]]);
  const before = await cardRects(page);
  await reload(page); await showFolders(page, [['10', 6], ['11', 14], ['12', 9], ['13', 20], ['14', 5], ['15', 12], ['16', 8], ['17', 16], ['18', 4]]);
  const after = await cardRects(page);
  for (const c of before) assert.ok(sameRect(after.find(x => x.id === c.id), c), `${c.id} should be dealt to the same place`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('after a drag the arrangement is kept, and later renders do not rebalance it', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9], ['13', 20], ['14', 5], ['15', 12]]);
  // Make the page deliberately lopsided: drop the tallest card under the shortest of the other columns.
  const cols = columnsOf(await cardRects(page));
  const tall = cols.flat().reduce((a, b) => a.h > b.h ? a : b);
  const shortest = cols.filter(col => !col.some(c => c.id === tall.id)).reduce((a, b) => a.at(-1).t + a.at(-1).h < b.at(-1).t + b.at(-1).h ? a : b);
  await dragCardTo(page, tall.id, bottomOf(shortest));
  const kept = await cardRects(page);
  const lopsided = Math.max(...columnSizes(kept)) - bestSplit(kept.map(c => c.h), 3, GAP).tallest;
  assert.ok(lopsided > 40, `the arrangement should now be lopsided on purpose (tallest column is ${lopsided.toFixed(0)} px taller than necessary)`);
  // Hiding a folder redraws the page; the cards the user arranged must stay where they were put.
  const victim = cols.flat().find(c => c.id !== tall.id).id;
  await page.locator(`[data-hide-id="${victim}"]`).click();
  await page.waitForTimeout(700);
  const after = await cardRects(page);
  for (const c of kept.filter(c => c.id !== victim)) assert.ok(Math.abs(after.find(x => x.id === c.id).l - c.l) <= 1, `${c.id} keeps its column`);
  for (const col of columnsOf(after)) assert.deepEqual(col.map(c => c.id), kept.filter(c => c.l === col[0].l && c.id !== victim).sort((a, b) => a.t - b.t).map(c => c.id), 'a column keeps its cards in the same order');
  assert.deepEqual(errors, []);
  await page.close();
});

test('expanding a card keeps every card in its column', async () => {
  const { page, errors } = await openPage();
  // '12' holds more bookmarks than a card shows at once, so it starts collapsed behind a "show all" button.
  // With these cards, expanding it makes the automatic deal obsolete: keeping it leaves the page 43 px taller than necessary.
  await showFolders(page, [['10', 1], ['11', 21], ['12', 38], ['13', 10], ['14', 18], ['15', 22]]);
  const before = await cardRects(page);
  await page.locator('[data-toggle-id="12"]').click();
  await page.waitForTimeout(900); // longer than the pause after which a resize is balanced again
  const after = await cardRects(page);
  assert.ok(after.find(c => c.id === '12').h > before.find(c => c.id === '12').h + 50, 'the card shows all of its bookmarks');
  for (const c of before) assert.ok(Math.abs(after.find(x => x.id === c.id).l - c.l) <= 1, `${c.id} keeps its column`);
  for (const col of columnsOf(after)) for (let i = 1; i < col.length; i++) assert.ok(Math.abs(col[i].t - col[i - 1].t - col[i - 1].h - GAP) <= 1.5, `${col[i].id} sits right below ${col[i - 1].id}`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('resizing the window within the same column count rebalances once the resize settles', async () => {
  const { page, errors } = await openPage(); // 1440 px wide: three columns
  // With these cards, the deal that is ideal at 1440 px leaves the page 39 px taller than necessary once the cards are wider.
  await showFolders(page, [['10', 9], ['11', 6], ['12', 28], ['13', 20], ['14', 3], ['15', 4]]);
  const before = await cardRects(page), dealBefore = await dealOf(page);
  // 1700 px is the widest window that still has three columns; each card gets about 87 px wider.
  await page.setViewportSize({ width: 1700, height: 1000 });
  await page.waitForTimeout(50);
  // While the window may still be moving, the cards only get wider and keep their columns.
  assert.deepEqual(await dealOf(page), dealBefore, 'cards keep their columns while the window is moving');
  await page.waitForTimeout(900);
  const after = await cardRects(page), dealt = columnSizes(after);
  assert.equal(dealt.length, 3);
  assert.ok(after[0].w > before[0].w + 80, 'the cards got wider');
  assert.ok(Math.abs(Math.max(...dealt) - bestSplit(after.map(c => c.h), 3, GAP).tallest) <= 1, `tallest column is ${Math.max(...dealt).toFixed(0)} px, but ${bestSplit(after.map(c => c.h), 3, GAP).tallest.toFixed(0)} px is possible (${dealt.map(size => size.toFixed(0)).join(' / ')})`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('dragging a card moves only that card in the folder order', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['10', 6], ['11', 14], ['12', 9], ['13', 20], ['14', 5], ['15', 12]]);
  const previous = await page.evaluate(() => folderOrder.slice());
  const cols = columnsOf(await cardRects(page));
  // The last card of the last column goes under the last card of the first column.
  const moved = cols.at(-1).at(-1).id, above = cols[0].at(-1).id;
  await dragCardTo(page, moved, bottomOf(cols[0]));
  const expected = previous.filter(id => id !== moved);
  expected.splice(expected.indexOf(above) + 1, 0, moved);
  assert.deepEqual(await page.evaluate(() => folderOrder.slice()), expected, 'only the dragged card changes place');
  assert.deepEqual(await page.locator('#folderNav .f-item').evaluateAll(items => items.map(item => item.dataset.fid)), expected, 'the sidebar lists the folders in that order');
  assert.deepEqual(errors, []);
  await page.close();
});

test('when fonts finish loading after the first layout, the deal is corrected at once', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['10', 2], ['11', 21], ['12', 11], ['13', 9], ['14', 3], ['15', 12]]);
  // Stand in for web fonts that arrive late: the link text gets wider and wraps differently, and the deal made
  // with the fallback font now leaves the page 63 px taller than necessary.
  await page.addStyleTag({ content: '.pill { font-size: 1.2rem !important; }' });
  await page.waitForTimeout(80);
  await page.evaluate(() => document.fonts.dispatchEvent(new Event('loadingdone')));
  await page.waitForTimeout(80); // sooner than the pause after which a resize is balanced again
  const rects = await cardRects(page), dealt = columnSizes(rects), best = bestSplit(rects.map(c => c.h), 3, GAP).tallest;
  assert.ok(Math.max(...dealt) <= best + 1, `tallest column is ${Math.max(...dealt).toFixed(0)} px, but ${best.toFixed(0)} px is possible (${dealt.map(size => size.toFixed(0)).join(' / ')})`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('failed moves restore the original bookmark and leave the editor available to retry', async () => {
  const { page, errors } = await openPage();
  const original = await page.evaluate(async () => (await chrome.bookmarks.get('100'))[0]);
  await page.locator('#grid a[data-bid="100"]').click({ button: 'right' });
  await page.locator('[data-menu-action="edit-bookmark"]').click();
  await page.locator('#bookmarkName').fill('Must roll back');
  await page.locator('#bookmarkFolder').selectOption('11');
  await page.evaluate(() => { chrome.bookmarks.move = async () => { throw new Error('managed destination'); }; });
  await page.locator('#editorSave').click();
  await page.waitForSelector('#editorError:not([hidden])');
  const after = await page.evaluate(async () => (await chrome.bookmarks.get('100'))[0]);
  assert.equal(after.title, original.title);
  assert.equal(after.parentId, original.parentId);
  assert.equal(await page.locator('#editorSave').isEnabled(), true);
  assert.deepEqual(errors, []);
  await page.close();
});

test('startup never displays untranslated placeholders while scripts are delayed', async () => {
  const page = await browser.newPage();
  let releaseScript;
  const gate = new Promise(resolve => { releaseScript = resolve; });
  await page.route('**/newtab.js', async route => { await gate; await route.continue(); });
  await page.goto(base, { waitUntil: 'commit' });
  await page.waitForSelector('#navAll', { state: 'attached' });
  assert.equal(await page.locator('#navAll').isVisible(), false);
  assert.equal(await page.locator('#clock').isVisible(), false);
  assert.equal((await page.locator('#grid').textContent()).trim(), '');
  releaseScript();
  await page.waitForSelector('html[data-ready="true"]');
  assert.equal(await page.locator('#navAll').isVisible(), true);
  assert.ok(!(await page.locator('#navAll').textContent()).includes('nav_all'));
  await page.close();
});
