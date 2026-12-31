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
// Every column starts at the top and is stacked without gaps or overlaps.
// With the grid's geometry every card is listed in each column it covers, so wide cards are checked where they lie.
function stacksOf(rects, geo) {
  const step = geo.width + geo.gap, left = Math.min(...rects.map(c => c.l));
  const columns = Array.from({ length: geo.columns }, () => []);
  for (const c of rects) {
    const first = Math.round((c.l - left) / step), span = Math.round((c.w + geo.gap) / step);
    for (let k = 0; k < span && first + k < columns.length; k++) columns[first + k].push(c);
  }
  for (const col of columns) col.sort((a, b) => a.t - b.t);
  return columns;
}
function assertTidy(rects, geo = null, gap = GAP) {
  const top = Math.min(...rects.map(c => c.t));
  for (const col of (geo ? stacksOf(rects, geo) : columnsOf(rects))) {
    if (!col.length) continue;
    assert.ok(Math.abs(col[0].t - top) <= 1.5, `${col[0].id} should start at the top of the grid`);
    for (let i = 1; i < col.length; i++) assert.ok(Math.abs(col[i].t - col[i - 1].t - col[i - 1].h - gap) <= 1.5, `${col[i].id} should sit right below ${col[i - 1].id}`);
  }
}
// Where a subfolder's title sits relative to the links around it.
const subTitleLayout = (page, folderId, subId) => page.evaluate(([folderId, subId]) => {
  const card = document.querySelector(`.card[data-folder-id="${folderId}"]`);
  const group = card.querySelector(`.subgroup[data-sfid="${subId}"]`);
  const title = group.querySelector(':scope > .sub-head').getBoundingClientRect();
  const link = group.querySelector(':scope > .sub-body > .pill').getBoundingClientRect();
  const inRow = el => { const r = el.getBoundingClientRect(); return r.top < title.bottom - 2 && r.bottom > title.top + 2; };
  const rowmates = [...card.querySelectorAll('.pill')].filter(inRow);
  return {
    sharesRow: rowmates.length > 0,                                   // links sit beside the title, so it has no row of its own
    leads: title.top < link.top - 2 || (Math.abs(title.top - link.top) <= 3 && title.right <= link.left + 1),
    above: title.bottom <= link.top + 1 && rowmates.length === 0,     // a full-width title row above the links
  };
}, [folderId, subId]);
// Which cards are in which column, left to right and top to bottom.
const dealOf = page => page.evaluate(() => arranged.cols.map(col => col.map(card => card.dataset.folderId)));
// Shows folders with the given numbers of bookmarks instead of the demo content.
async function showFolders(page, counts) {
  await page.evaluate(list => {
    allGroups = list.map(([folderId, pills]) => ({ folderId, folderName: 'Folder ' + folderId, subfolders: [], bookmarks: Array.from({ length: pills }, (_, i) => ({ id: folderId + 'b' + i, title: 'Site ' + i, url: 'https://' + folderId + 'x' + i + '.example.com/', dateAdded: i })) }));
    otherGroups = []; barDirect = []; otherDirect = []; folderOrder = list.map(([folderId]) => folderId);
    hiddenFolderIds = new Set(); collapsedSubs = new Set();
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

test('subfolder and hidden preview states persist after counting clicks and reopening', async () => {
  const { page, errors } = await openPage();
  await page.locator('[data-sfid="15"] > .sub-head').click();
  await page.locator('[data-hide-id="13"]').click();
  await page.locator('.h-item-wrap[data-fid="13"] .h-item').click();
  await page.evaluate(() => bumpCount('https://chatgpt.com'));
  await page.waitForFunction(() => document.querySelector('.h-item-wrap[data-fid="13"]').classList.contains('expanded'));
  await waitStored(page, () => JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.layoutMemory?.expandedHidden.includes('13'));
  await reload(page);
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
  // Wait past the 100 ms bookmark-event debounce. The explicit refresh
  // already consumed these creates and must leave confirmation intact.
  await page.waitForTimeout(150);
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
  await page.waitForTimeout(900); // the narrower window is dealt again once the resize settles
  cols = columnsOf(await cardRects(page));
  assert.equal(cols.length, 2);
  // A card from the second column, so that the first column does not shrink while it is dragged.
  const moved = cols.at(-1).at(-1).id;
  assert.notEqual(cols[0].some(c => c.id === moved), true);
  await dragCardTo(page, moved, bottomOf(cols[0]));
  assert.ok(sameRect((await cardRects(page)).find(c => c.id === moved), bottomOf(cols[0]), 2), moved + ' should end the first of the two columns');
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

test('a saved arrangement returns when the window returns to the saved density', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  await dragCardTo(page, cols.at(-1).at(-1).id, bottomOf(cols[0]));
  const moved = await cardRects(page), deal = await dealOf(page);
  await settings(page);
  await page.locator('#densitySelect').selectOption('compact');
  await closeSettings(page);
  assert.equal(await page.evaluate(() => arranged.auto), true);
  await settings(page);
  await page.locator('#densitySelect').selectOption('comfy');
  await closeSettings(page);
  assert.deepEqual(await dealOf(page), deal);
  for (const c of moved) assert.ok(sameRect((await cardRects(page)).find(x => x.id === c.id), c));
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
  const moved = cols.at(-1).find(card => card.id !== 'bar');
  await dragCardTo(page, moved.id, bottomOf(cols[0]));
  assert.ok(sameRect((await cardRects(page)).find(c => c.id === moved.id), bottomOf(cols[0]), 2), 'the next drag must still work');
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
const keyOf = (columns, heights, gap, base = []) => {
  const sizes = columns.map((col, c) => (base[c] || 0) + col.reduce((sum, i) => sum + heights[i], 0) + gap * Math.max(0, col.length - 1));
  return { sizes, tallest: Math.max(...sizes), squares: sizes.reduce((sum, size) => sum + size * size, 0) };
};
// Tiny inputs only: tries every way of dealing the free cards to the columns and keeps the most even result.
function bestSplit(heights, count, gap, pinned = [], base = []) {
  const columns = Array.from({ length: count }, () => []);
  for (const card of pinned) columns[0].push(card);
  const free = heights.map((_, index) => index).filter(index => !pinned.includes(index));
  let best = null;
  const deal = at => {
    if (at === free.length) {
      const key = keyOf(columns, heights, gap, base);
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
const balance = (page, heights, count, pinned = [], base = []) => page.evaluate(([h, c, gap, fixed, held]) => balanceColumns(h, c, gap, fixed, 5, held), [heights, count, GAP, pinned, base]);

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

test('resizing the window within the same column count rebalances for its actual new width', async () => {
  const { page, errors } = await openPage(); // 1440 px wide: three columns
  // With these cards, the deal that is ideal at 1440 px leaves the page 39 px taller than necessary once the cards are wider.
  await showFolders(page, [['10', 9], ['11', 6], ['12', 28], ['13', 20], ['14', 3], ['15', 4]]);
  const before = await cardRects(page);
  // 1700 px is the widest window that still has three columns; each card gets about 87 px wider.
  await page.setViewportSize({ width: 1700, height: 1000 });
  await settled(page);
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

test('late font changes trigger fresh size measurements and widen an overflowing card', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['10', 2], ['11', 21], ['12', 11], ['13', 9], ['14', 3], ['15', 12]]);
  const before = await widthOf(page, '11');
  await page.addStyleTag({ content: '.pill { font-size: 1.2rem !important; }' });
  await page.evaluate(() => document.fonts.dispatchEvent(new Event('loadingdone')));
  const geo = await geometry(page);
  assert.ok(Math.abs(await widthOf(page, '11') - (before * 2 + geo.gap)) < 1);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('subfolder titles retain their own row and nested links after reopening', async () => {
  const { page, errors } = await openPage();
  // Older versions could store the capsule style. A saved legacy preference should not flatten the folder.
  await page.evaluate(() => chrome.storage.sync.set({ inlineSubs: true }));
  await reload(page);
  await settled(page);
  for (const id of ['15', '16']) {
    const { above, sharesRow } = await subTitleLayout(page, '14', id);
    assert.ok(above && !sharesRow, `subfolder ${id} should have a separate heading`);
  }
  const folder = page.locator('[data-sfid="15"]');
  await folder.locator(':scope > .sub-head').click();
  assert.equal(await folder.locator(':scope > .sub-body').isVisible(), false);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('nookmark-preview-storage')).local.layoutMemory?.collapsedSubs.includes('15'));
  await reload(page);
  assert.equal(await folder.locator(':scope > .sub-head').getAttribute('aria-expanded'), 'false');
  assert.deepEqual(errors, []);
  await page.close();
});

// ===== 高度上限：超过 CARD_LIMIT 的卡片停在上限，内容在卡片里滚动 =====
// 这些测试用 160 个书签的卡片：就算加宽到三列也放不下
const CARD_LIMIT = 480;
// Where the parts of a card sit relative to the card, and how much of its bookmarks box is scrolled out of view.
const insideCard = (page, id) => page.evaluate(id => {
  const card = document.querySelector(`.card[data-folder-id="${id}"]`);
  const pills = card.querySelector(':scope > .card-pills');
  const box = card.getBoundingClientRect();
  // Positions relative to the card.
  const rel = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top - box.top, bottom: r.bottom - box.top }; };
  const items = [...pills.querySelectorAll('.pill')];
  return {
    height: box.height, hidden: pills.scrollHeight - pills.clientHeight,
    head: rel(card.querySelector(':scope > .card-head')),
    last: rel(items.at(-1)),
  };
}, id);

test('a card taller than the height limit stops at the limit and scrolls inside', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 160], ['b', 5]]);
  await page.waitForTimeout(900);
  const rects = await cardRects(page);
  const h = rects.find(c => c.id === 'a').h;
  assert.ok(Math.abs(h - CARD_LIMIT) <= 1, `the card is ${h}px tall, the limit is ${CARD_LIMIT}px`);
  const card = await insideCard(page, 'a');
  assert.ok(card.hidden > 100, `${card.hidden}px of bookmarks are waiting inside the card`);
  assert.ok(card.head.top >= 0 && card.head.bottom < 60, 'the title stays at the top of the card');
  assert.ok(card.last.top >= card.height - 1, 'the last bookmark starts out below what the card shows');
  assertTidy(rects);
  const scrolled = await page.evaluate(() => {
    const card = document.querySelector('.card[data-folder-id="a"]'), pills = card.querySelector(':scope > .card-pills');
    const top = card.getBoundingClientRect().top;
    pills.scrollTop = 9999;
    const box = card.getBoundingClientRect(), last = [...pills.querySelectorAll('.pill')].at(-1).getBoundingClientRect();
    return { page: scrollY, moved: box.top !== top, height: box.height, last: { top: last.top - box.top, bottom: last.bottom - box.top } };
  });
  assert.equal(scrolled.page, 0, 'scrolling inside the card does not scroll the page');
  assert.equal(scrolled.moved, false, 'the card itself stays where it is');
  assert.ok(Math.abs(scrolled.height - CARD_LIMIT) <= 1, 'the card keeps its height');
  assert.ok(scrolled.last.top > 60 && scrolled.last.bottom <= card.height + 1, 'scrolling inside the card brings the last bookmark into view');
  assert.deepEqual(errors, []);
  await page.close();
});

// Which edges of a scrolling card fade out because more content waits beyond them.
const fading = (page, id) => page.evaluate(id => {
  const mask = getComputedStyle(document.querySelector(`.card[data-folder-id="${id}"] > .card-pills`)).maskImage;
  // Chrome may or may not spell out the default direction "to bottom".
  return { above: /linear-gradient\((to bottom, )?rgba\(0, 0, 0, 0\),/.test(mask), below: /rgba\(0, 0, 0, 0\)\)$/.test(mask) };
}, id);

test('the wheel scrolls a card that has more inside, and its edges show where the rest waits', async () => {
  const { page, errors } = await openPage();
  // 300 bookmarks: more than fits even in a card three columns wide.
  await showFolders(page, [['a', 300], ['b', 5]]);
  await page.waitForTimeout(900);
  assert.deepEqual(await fading(page, 'a'), { above: false, below: true }, 'at the top of the card only the bottom edge hints at more');
  const box = await page.locator('.card[data-folder-id="a"]').boundingBox();
  const where = () => page.evaluate(() => { const p = document.querySelector('.card[data-folder-id="a"] > .card-pills'); return { top: p.scrollTop, left: p.scrollHeight - p.clientHeight - p.scrollTop, page: scrollY }; });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(500);
  const middle = await where();
  assert.ok(middle.top > 200 && middle.left > 200, `the wheel scrolled the card to ${middle.top}px, with ${middle.left}px still below`);
  assert.equal(middle.page, 0, 'the page did not move');
  assert.deepEqual(await fading(page, 'a'), { above: true, below: true }, 'in the middle both edges hint at more');
  await page.mouse.wheel(0, 5000);
  await page.waitForTimeout(500);
  const end = await where();
  assert.ok(end.left <= 1, 'the card is scrolled to its end');
  assert.equal(end.page, 0, 'the page still did not move while the card could scroll');
  assert.deepEqual(await fading(page, 'a'), { above: true, below: false }, 'at the end only the top edge hints at more');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card that fits under the height limit is shown whole', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 20]]);
  const card = await insideCard(page, 'a');
  assert.ok(card.height < CARD_LIMIT - 40, `the card is ${card.height}px tall`);
  assert.equal(card.hidden, 0, 'nothing of the card is scrolled away');
  assert.ok(card.last.bottom <= card.height - 10, 'the last bookmark is inside the card');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a folder view exposes all bookmarks inside the height limit', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 160]]);
  await page.locator('#folderNav [data-fid="a"]').click();
  const items = page.locator('#grid .card-pills');
  assert.equal(await items.locator('a.pill').count(), 160);
  assert.equal(await page.locator('#grid .card-more').count(), 0);
  const card = await insideCard(page, 'a');
  assert.ok(Math.abs(card.height - CARD_LIMIT) <= 1);
  assert.ok(card.hidden > 100);
  await items.locator('a.pill').last().scrollIntoViewIfNeeded();
  const last = await insideCard(page, 'a');
  assert.ok(last.last.bottom <= last.height + 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card that scrolls inside can still be dragged by its title', async () => {
  const { page, errors } = await openPage();
  // 160 bookmarks make the card three columns wide, covering every column, with one small card below in each.
  await showFolders(page, [['a', 160], ['b', 5], ['c', 5], ['d', 5]]);
  await page.waitForTimeout(900);
  const before = await cardRects(page), a = before.find(c => c.id === 'a');
  // Released low in the grid. The card covers every column, so the only other place is the bottom:
  // the small cards move up to the top and it sits right below them.
  const rest = before.filter(c => c.id !== 'a');
  const target = { l: a.l, t: Math.min(...before.map(c => c.t)) + Math.max(...rest.map(c => c.h)) + GAP };
  await dragCardTo(page, 'a', target);
  const rects = await cardRects(page);
  assert.ok(sameRect(rects.find(c => c.id === 'a'), target, 2), 'the scrolling card lands where it was released');
  assert.deepEqual(await dealOf(page), [['b', 'a'], ['c', 'a'], ['d', 'a']]);
  assertTidy(rects, await geometry(page));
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

// ===== 宽卡片：超过高度上限的卡片自动加宽，一次一列，最多三列 =====
const geometry = page => page.evaluate(() => { const g = gridGeometry(); return { columns: g.cap, width: g.width, gap: g.gap }; });
// How many whole columns a card this wide covers; 0 if it is not a whole number of them.
const spanOfWidth = (width, geo) => Math.round((width + geo.gap) / (geo.width + geo.gap));

test('a card taller than the height limit gets wider until it fits', async () => {
  const { page, errors } = await openPage();
  // 50 bookmarks: far more than one column may hold within the height limit, comfortably within two.
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5]]);
  const geo = await geometry(page);
  const rects = await cardRects(page), a = rects.find(c => c.id === 'a');
  assert.equal(spanOfWidth(a.w, geo), 2, `the card is ${a.w}px wide; a column is ${geo.width}px`);
  assert.ok(a.h <= CARD_LIMIT + 1, `two columns wide, the card is ${a.h}px tall`);
  assert.equal((await insideCard(page, 'a')).hidden, 0, 'nothing of it has to scroll');
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a large card can use all available columns and scrolls when that is still too short', async () => {
  const { page, errors } = await openPage();
  await page.setViewportSize({ width: 2000, height: 1000 });
  await showFolders(page, [['a', 600], ['b', 5]]);
  const geo = await geometry(page);
  assert.ok(geo.columns > 3);
  const rects = await cardRects(page), a = rects.find(c => c.id === 'a');
  assert.equal(spanOfWidth(a.w, geo), geo.columns, `the card is ${a.w}px wide; a column is ${geo.width}px`);
  assert.ok(Math.abs(a.h - CARD_LIMIT) <= 1, `the card is ${a.h}px tall`);
  assert.ok((await insideCard(page, 'a')).hidden > 100, 'the rest waits inside the card');
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a wide card takes whole columns from the top and the other cards fill what is left of the page', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5], ['d', 5]]);
  const geo = await geometry(page);
  const rects = await cardRects(page), a = rects.find(c => c.id === 'a');
  const left = Math.min(...rects.map(c => c.l)), top = Math.min(...rects.map(c => c.t));
  assert.ok(sameRect(a, { l: left, t: top }, 1), 'the wide card starts at the top-left corner of the grid');
  // Beside the wide card the three small cards end lower than stacking any of them underneath it would.
  assert.deepEqual(await dealOf(page), [['a'], ['a'], ['b', 'c', 'd']]);
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the bookmarks bar keeps the top of the first column and a wide card takes the columns beside it', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['12', 50], ['13', 5], ['14', 5]]);
  await page.evaluate(() => {
    barDirect = [allGroups[0].bookmarks[0]];
    render(true);
  });
  await settled(page);
  const geo = await geometry(page);
  const rects = await cardRects(page), bar = rects.find(c => c.id === 'bar'), wide = rects.find(c => c.id === '12');
  const left = Math.min(...rects.map(c => c.l)), top = Math.min(...rects.map(c => c.t));
  assert.ok(sameRect(bar, { l: left, t: top }, 1), 'the loose bookmarks card is still at the top of the first column');
  assert.equal(spanOfWidth(wide.w, geo), 2, `card 12 is ${wide.w}px wide`);
  assert.ok(sameRect(wide, { l: left + geo.width + geo.gap, t: top }, 1), 'the wide card lies beside the bookmarks bar, starting at the same height');
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('widening follows the window: two columns wide on a wide window, one column and scrolling on a phone-sized one', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5]]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(900);
  let geo = await geometry(page);
  assert.equal(geo.columns, 1);
  let a = (await cardRects(page)).find(c => c.id === 'a');
  assert.equal(spanOfWidth(a.w, geo), 1, 'there is no second column to spread over');
  assert.ok(Math.abs(a.h - CARD_LIMIT) <= 1, `the card is ${a.h}px tall`);
  assert.ok((await insideCard(page, 'a')).hidden > 100, 'so it scrolls inside');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(900);
  geo = await geometry(page);
  const rects = await cardRects(page);
  a = rects.find(c => c.id === 'a');
  assert.equal(spanOfWidth(a.w, geo), 2, 'wide again');
  assert.equal((await insideCard(page, 'a')).hidden, 0, 'nothing of it has to scroll');
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('next to a wide card, the other cards can still be dragged to where they are released', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5], ['d', 5], ['e', 5]]);
  const geo = await geometry(page);
  const before = await dealOf(page);
  // a small card from under the wide card goes to the end of the last column
  const moved = before[0].at(-1);
  assert.notEqual(moved, 'a');
  const stacks = stacksOf(await cardRects(page), geo);
  const target = bottomOf(stacks.at(-1));
  await dragCardTo(page, moved, target);
  const rects = await cardRects(page);
  assert.ok(sameRect(rects.find(c => c.id === moved), target, 2), `${moved} should end the last column`);
  assert.deepEqual((await dealOf(page)).at(-1).at(-1), moved);
  assertTidy(rects, geo);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the rectangle layout fills space above a wide card with smaller measured rectangles', async () => {
  const { page, errors } = await openPage();
  const positions = await page.evaluate(() => packCards([
    { id: 'wide', width: 815, height: 200 },
    { id: 'small', width: 492, height: 300 },
    { id: 'short', width: 250, height: 120 },
  ], 815, 20, [{ id: 'loose', width: 303, height: 300, left: 0, top: 0 }]));
  const byId = Object.fromEntries(positions.map(item => [item.id, [item.left, item.top]]));
  assert.deepEqual(byId, { loose: [0, 0], small: [323, 0], wide: [0, 320], short: [0, 540] });
  assert.deepEqual(errors, []);
  await page.close();
});

const LAYOUT_CHECK = () => {
  const grid = document.getElementById('grid').getBoundingClientRect();
  const geo = gridGeometry();
  const step = geo.width + geo.gap;
  const cards = [...document.querySelectorAll('#grid > .card')];
  const items = cards.map(card => ({ id: card.dataset.folderId || 'bar', r: card.getBoundingClientRect() }));
  const problems = [];
  for (const [i, a] of items.entries()) {
    const start = a.r.left - grid.left;
    const paddedWidth = a.r.width + geo.gap;
    if (Math.abs(start - Math.round(start / step) * step) > 1 ||
        Math.abs(paddedWidth - Math.round(paddedWidth / step) * step) > 1) {
      problems.push(`${a.id} is off the column grid`);
    }
    if (a.r.left < grid.left - 1 || a.r.right > grid.right + 1) problems.push(`${a.id} falls outside the grid`);
    if (a.r.top < grid.top - 1 || a.r.bottom > grid.bottom + 1) problems.push(`${a.id} falls outside the grid vertically`);
    if (a.r.height > CARD_MAX_H + 1) problems.push(`${a.id} is too tall`);
    for (const b of items.slice(i + 1)) {
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 1 && h > 1) problems.push(`${a.id} overlaps ${b.id}`);
    }
  }
  return problems;
};

// ===== 拖动宽卡片 =====
// Four cards at the default window: 'a' shown in full is two columns wide; the small ones go to the third column.
async function wideAndSmalls(page) {
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5], ['d', 5]]);
  const geo = await geometry(page);
  return geo;
}
const corners = rects => ({ left: Math.min(...rects.map(c => c.l)), top: Math.min(...rects.map(c => c.t)) });

test('a wide card snaps vertically to the next slot and keeps its column span', async () => {
  const { page, errors } = await openPage();
  const geo = await wideAndSmalls(page);
  const before = await cardRects(page), { left, top } = corners(before);
  // Released one column further right, under the three small cards.
  const rest = before.filter(c => c.id !== 'a');
  const target = { l: left + geo.width + geo.gap, t: Math.max(...rest.map(c => c.t + c.h)) + GAP };
  await dragCardTo(page, 'a', { ...target, t: target.t + 60 });
  const after = await cardRects(page), a = after.find(c => c.id === 'a');
  assert.ok(sameRect(a, target, 2), `the wide card is at ${a.l - left}/${a.t - top}, released at ${target.l - left}/${target.t - top}`);
  assert.equal(spanOfWidth(a.w, geo), 2, 'still two columns wide');
  assert.equal((await dealOf(page))[1].at(-1), 'a');
  assert.equal((await dealOf(page))[2].at(-1), 'a');
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a wide card lies below whatever is above it in each column it covers', async () => {
  const { page, errors } = await openPage();
  await wideAndSmalls(page);
  // An arrangement as drags leave it: one small card above the wide card in its first column, two in its second.
  await page.evaluate(() => { folderColumns = { [gridGeometry().cap]: [['b', 'a'], ['c', 'd', 'a']] }; render(true); });
  await settled(page);
  const rects = await cardRects(page), at = id => rects.find(c => c.id === id), { top } = corners(rects);
  assert.equal(at('a').t, at('d').t + at('d').h + GAP, 'the wide card sits under the taller of the two columns above it');
  assert.equal(at('b').t, top, 'the single card above it in the first column stays at the top');
  assert.equal(at('c').t, top);
  assert.equal(at('d').t, at('c').t + at('c').h + GAP);
  assert.deepEqual(await dealOf(page), [['b', 'a'], ['c', 'd', 'a'], []], 'the third column, not part of the arrangement, stays empty');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a wide card dropped into the cards of one of its columns slots in exactly there', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 12], ['c', 5], ['d', 5]]);
  // 'b' is taller than 'c' and 'd': the two columns above the wide card end at different heights.
  await page.evaluate(() => { folderColumns = { [gridGeometry().cap]: [['b', 'a'], ['c', 'd', 'a']] }; render(true); });
  await settled(page);
  const before = await cardRects(page), at = id => before.find(c => c.id === id), { left, top } = corners(before);
  // Released at 100 px: above the middle of 'b' in the first column, below the middle of 'c' in the second.
  await dragCardTo(page, 'a', { l: left, t: top + 100 });
  const after = await cardRects(page), now = id => after.find(c => c.id === id);
  assert.deepEqual(await dealOf(page), [['a', 'b'], ['c', 'a', 'd'], []], 'above b, between c and d');
  assert.equal(now('a').t, now('c').t + now('c').h + GAP, 'the wide card sits under c, the lowest card that stays above it');
  assert.equal(now('b').t, now('a').t + now('a').h + GAP, 'b makes way below it');
  assert.equal(now('d').t, now('a').t + now('a').h + GAP, 'd makes way below it');
  assert.equal(now('c').t, top);
  assert.deepEqual(errors, []);
  await page.close();
});

test('an arrangement with a wide card is restored after reload, and Undo puts the card back', async () => {
  const { page, errors } = await openPage();
  // Give a real demo folder a persistent two-column width so reload uses the same fixture.
  await resizeHandle(page, '12').press('ArrowRight');
  await settled(page);
  const geo = await geometry(page);
  const before = await cardRects(page), wide = before.find(c => c.id === '12');
  assert.equal(spanOfWidth(wide.w, geo), 2);
  // The automatic layout may already put this card last. Use the other pair
  // of columns so the pointer always crosses the drag threshold.
  const stacks = stacksOf(before, geo), top = Math.min(...before.map(c => c.t));
  const left = Math.min(...before.map(c => c.l));
  const start = Math.abs(wide.l - left) < 1 ? 1 : 0;
  const ends = stacks.slice(start, start + 2).map(col => top + col.filter(x => x.id !== '12').reduce((sum, x) => sum + x.h + GAP, 0));
  const target = { l: left + start * (geo.width + geo.gap), t: Math.max(...ends) };
  await dragCardTo(page, '12', target);
  const moved = await cardRects(page), movedDeal = await dealOf(page);
  assert.ok(await page.evaluate(() => !!layoutPreference.columns), 'drag must persist a column arrangement');
  assert.ok(sameRect(moved.find(c => c.id === '12'), target, 2), 'the wide card lands where it was released, under the cards of both its columns');
  await assertPacked(page);
  await reload(page); await settled(page);
  const reloaded = await cardRects(page);
  assert.deepEqual(await dealOf(page), movedDeal, 'each card still covers the same columns');
  for (const c of moved) {
    const restored = reloaded.find(x => x.id === c.id);
    assert.ok(sameRect(restored, c, 1), `${c.id} moved after reopening: ${JSON.stringify({ before: c, restored })}`);
  }
  // One more drag, then Undo: the arrangement with the wide card comes back.
  const again = stacksOf(reloaded, geo);
  const next = reloaded.find(card => card.id !== 'bar' && card.id !== '12' && !again[0].some(item => item.id === card.id));
  await dragCardTo(page, next.id, bottomOf(again[0]));
  assert.notDeepEqual(await dealOf(page), movedDeal, 'the second drag changed the arrangement');
  await page.locator('#undoButton').click();
  await page.waitForTimeout(700);
  const undone = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(undone.find(x => x.id === c.id), c, 1), `${c.id} should return after Undo`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card dropped where a wide card sits makes the wide card yield without overlap', async () => {
  const { page, errors } = await openPage();
  const geo = await wideAndSmalls(page);
  const before = await cardRects(page), { left, top } = corners(before);
  // The last card of the third column goes to the top of the first; the two above it in that column stay.
  const target = { l: left, t: top };
  await dragCardTo(page, 'd', target);
  const after = await cardRects(page), at = id => after.find(c => c.id === id);
  assert.ok(sameRect(at('d'), target, 2), 'd starts the first column');
  assert.ok(!sameRect(at('a'), before.find(c => c.id === 'a')), 'the wide card leaves the occupied position');
  assert.equal(spanOfWidth(at('a').w, geo), 2);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card released above a wide card that sits low in its column goes above it', async () => {
  const { page, errors } = await openPage();
  // 'a' covers all three columns and is held down by the capped card 'b' in the third; 'c' lies under it in the first.
  await showFolders(page, [['a', 50], ['b', 160], ['c', 5]]);
  const geo = await geometry(page);
  await page.evaluate(() => { folderColumns = { [gridGeometry().cap]: [['a', 'c'], ['a'], ['b', 'a']] }; render(true); });
  await settled(page);
  const before = await cardRects(page), at = id => before.find(c => c.id === id), { left, top } = corners(before);
  assert.equal(spanOfWidth(at('a').w, geo), 3);
  assert.ok(at('a').t > top + 400, `the wide card sits low (${Math.round(at('a').t - top)} px down), held by b`);
  // Released 300 px down the first column: visually that is in the empty space above the wide card.
  await dragCardTo(page, 'c', { l: left, t: top + 300 });
  const after = await cardRects(page), now = id => after.find(c => c.id === id);
  assert.deepEqual(await dealOf(page), [['c', 'a'], ['a'], ['b', 'a']], 'c goes above the wide card');
  assert.equal(now('c').t, top, 'to the top of the first column');
  assert.equal(now('a').t, at('a').t, 'the wide card stays where it was');
  assert.deepEqual(errors, []);
  await page.close();
});

// ===== Continuous width and window-specific preferences =====
const widthOf = async (page, id) => (await cardRects(page)).find(card => card.id === id).w;
const resizeHandle = (page, id, side = 'right') => page.locator(
  `.card[data-folder-id="${id}"] .card-resize${side === 'left' ? '.card-resize-start' : ':not(.card-resize-start)'}`
);
async function startResize(page, id, side) {
  const handle = resizeHandle(page, id, side);
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  return { x, y };
}
async function resizeBy(page, id, pixels, side) {
  const { x, y } = await startResize(page, id, side);
  await page.mouse.move(x + pixels, y, { steps: 4 });
  await page.mouse.up();
  await settled(page);
}
async function assertPacked(page) {
  await page.evaluate(`window.__check = (${LAYOUT_CHECK.toString()})`);
  assert.deepEqual(await page.evaluate(() => window.__check()), []);
}

test('the side grip snaps to whole columns and ignores vertical movement', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 10], ['b', 5], ['c', 5]]);
  const before = await widthOf(page, 'a');
  const original = await cardRects(page);
  const { x, y } = await startResize(page, 'a');
  await page.mouse.move(x, y + 90, { steps: 4 });
  await page.mouse.up();
  await settled(page);
  assert.deepEqual(await cardRects(page), original);
  assert.equal(await page.evaluate(() => layoutPreference.spans), undefined);

  const geo = await geometry(page), step = geo.width + geo.gap;
  await startResize(page, 'a');
  await page.mouse.move(x + step * 0.35, y + 90, { steps: 4 });
  await page.waitForTimeout(80);
  assert.equal(await widthOf(page, 'a'), before);
  await page.mouse.move(x + step * 0.75, y + 90, { steps: 4 });
  await page.waitForSelector('.card.resizing');
  await page.mouse.up();
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, 'a') - before - step) < 1);
  assert.equal(await page.evaluate(() => layoutPreference.spans.a), 2);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card at the right edge can grow past one column using its left grip', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 10], ['b', 5], ['c', 5]]);
  const before = await cardRects(page), right = before.slice().sort((a, b) => b.l - a.l)[0];
  const geo = await geometry(page);
  await resizeBy(page, right.id, -(geo.width + geo.gap + 45), 'left');
  assert.ok(Math.abs(await widthOf(page, right.id) - right.w - geo.width - geo.gap) < 1);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('returning to the starting width or losing capture leaves automatic width untouched', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 10], ['b', 5], ['c', 5]]);
  const before = await cardRects(page);
  const geo = await geometry(page), step = geo.width + geo.gap;
  let { x, y } = await startResize(page, 'a');
  await page.mouse.move(x + step, y, { steps: 4 });
  await page.waitForSelector('.card.resizing');
  await page.mouse.move(x, y);
  await page.mouse.up();
  assert.deepEqual(await cardRects(page), before);
  ({ x, y } = await startResize(page, 'a'));
  await page.mouse.move(x + step, y, { steps: 4 });
  await page.waitForSelector('.card.resizing');
  await page.evaluate(() => resize.handle.releasePointerCapture(resize.id));
  await page.mouse.move(x + step + 4, y);
  await page.mouse.up();
  await page.waitForFunction(() => !resize);
  assert.deepEqual(await cardRects(page), before);
  assert.equal(await page.evaluate(() => layoutPreference.spans), undefined);
  assert.deepEqual(errors, []);
  await page.close();
});

test('an unfocused new tab restores the saved cards before the first click reports the right display', async t => {
  const { page, errors } = await openPage();
  t.after(() => page.close());
  const positions = () => page.locator('#grid > .card').evaluateAll(cards =>
    cards.map(c => [c.dataset.folderId, c.offsetLeft, c.offsetTop, c.offsetWidth]));
  await resizeHandle(page, '10').press('ArrowRight');
  const saved = await positions();
  const stored = await page.evaluate(() => localStorage.getItem(layoutKey));
  await page.addInitScript(() => {
    // The address bar holds focus. The renderer initially reports the other monitor.
    Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => false });
    Object.defineProperty(screen, 'availLeft', { configurable: true, value: 1920 });
    window.addEventListener('pointerdown', () => {
      delete document.hasFocus;
      delete screen.availLeft;
      window.dispatchEvent(new Event('focus'));
    }, { once: true });
  });
  await reload(page);
  const before = await positions();
  assert.equal(await page.evaluate(() => localStorage.getItem(currentLayoutKey())), null);
  await page.mouse.click(4, 4);
  assert.deepEqual(await positions(), saved);
  assert.deepEqual(before, saved, 'the saved layout should already be visible before focus');
  assert.equal(await page.evaluate(() => localStorage.getItem(layoutKey)), stored);
  assert.deepEqual(errors, []);
});

test('returning to a visible tab restores its display layout immediately without focus or resize', async t => {
  const { page, errors } = await openPage();
  t.after(() => page.close());
  await resizeHandle(page, '10').press('ArrowRight');
  await settled(page);
  const saved = await widthOf(page, '10');
  await page.evaluate(() => {
    Object.defineProperty(screen, 'availLeft', { configurable: true, value: 1920 });
    window.dispatchEvent(new Event('focus'));
  });
  assert.ok(await widthOf(page, '10') < saved);
  const restored = await page.evaluate(() => {
    delete screen.availLeft;
    document.dispatchEvent(new Event('visibilitychange'));
    return grid.querySelector('[data-folder-id="10"]').getBoundingClientRect().width;
  });
  assert.equal(restored, saved);
  assert.deepEqual(errors, []);
});

test('an unfocused tab in another window does not borrow a layout from an equally sized display', async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(base);
  await page.waitForSelector('html[data-ready=true]');
  const original = await widthOf(page, '10');
  await resizeHandle(page, '10').press('ArrowRight');
  assert.ok(await widthOf(page, '10') > original);
  const other = await context.newPage();
  await other.addInitScript(() => {
    Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => false });
    Object.defineProperty(screen, 'availLeft', { value: 1920 });
  });
  await other.goto(base);
  await other.waitForSelector('html[data-ready=true]');
  const before = await widthOf(other, '10');
  await other.evaluate(() => {
    delete document.hasFocus;
    window.dispatchEvent(new Event('focus'));
  });
  assert.equal(await widthOf(other, '10'), original);
  assert.equal(before, original);
});

test('unfocused startup gives an exact saved display priority over the previous window layout', async t => {
  const { page } = await openPage();
  t.after(() => page.close());
  await resizeHandle(page, '10').press('ArrowRight');
  const wide = await widthOf(page, '10');
  await page.evaluate(() => {
    Object.defineProperty(screen, 'availLeft', { configurable: true, value: 1920 });
    window.dispatchEvent(new Event('focus'));
  });
  await resizeHandle(page, '11').press('ArrowRight');
  assert.equal(await widthOf(page, '11'), wide);
  await page.addInitScript(() => {
    Object.defineProperty(document, 'hasFocus', { value: () => false });
  });
  await reload(page);
  assert.equal(await widthOf(page, '10'), wide);
  assert.ok(await widthOf(page, '11') < wide);
});

test('manual widths restore independently for same-column windows and different displays', async () => {
  const { page, errors } = await openPage();
  const first = await geometry(page);
  await resizeBy(page, '10', first.width + first.gap);
  const saved = await widthOf(page, '10');
  await reload(page);
  await settled(page);
  assert.equal(await widthOf(page, '10'), saved);

  await page.setViewportSize({ width: 1460, height: 1000 });
  await settled(page);
  assert.equal((await geometry(page)).columns, first.columns);
  assert.ok(Math.abs(await widthOf(page, '10') - (await geometry(page)).width) < 1);
  await resizeBy(page, '10', first.width + first.gap);
  const second = await widthOf(page, '10');
  assert.notEqual(second, saved);
  await page.setViewportSize({ width: 1440, height: 980 });
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, '10') - first.width) < 1);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await settled(page);
  assert.equal(await widthOf(page, '10'), saved);
  await page.evaluate(() => {
    Object.defineProperty(screen, 'availLeft', { configurable: true, value: 1920 });
    window.dispatchEvent(new Event('focus'));
  });
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, '10') - first.width) < 1);
  await page.evaluate(delta => localStorage.setItem(layoutKey, JSON.stringify({ widths: { '10': delta } })), first.width * 1.8 + first.gap);
  await reload(page);
  await page.evaluate(() => {
    Object.defineProperty(screen, 'availLeft', { configurable: true, value: 1920 });
    window.dispatchEvent(new Event('focus'));
  });
  await settled(page);
  assert.equal(await page.evaluate(() => layoutPreference.spans['10']), 2);
  assert.equal(await widthOf(page, '10'), saved);
  await page.evaluate(() => {
    delete screen.availLeft;
    window.dispatchEvent(new Event('focus'));
  });
  await settled(page);
  assert.equal(await widthOf(page, '10'), saved);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a manual width can narrow an expanded card and still keep its height and scrolling bounded', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5]]);
  const before = await widthOf(page, 'a');
  await resizeBy(page, 'a', -340);
  const manual = await widthOf(page, 'a');
  assert.ok(manual < before - 300);
  let card = await insideCard(page, 'a');
  assert.ok(Math.abs(card.height - CARD_LIMIT) <= 1);
  assert.ok(card.hidden > 100);
  await page.evaluate(() => render(true));
  await settled(page);
  assert.equal(await widthOf(page, 'a'), manual);
  card = await insideCard(page, 'a');
  assert.ok(card.hidden > 100);
  await resizeHandle(page, 'a').dblclick();
  await settled(page);
  assert.equal(await widthOf(page, 'a'), before);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('keyboard steps, reset and Undo use the same width preference', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 10], ['b', 5], ['c', 5]]);
  const before = await widthOf(page, 'a');
  const geo = await geometry(page), step = geo.width + geo.gap;
  const handle = resizeHandle(page, 'a');
  await handle.press('ArrowRight');
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, 'a') - before - step) < 1);
  await handle.press('ArrowRight');
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, 'a') - before - 2 * step) < 1);
  await handle.press('Enter');
  await settled(page);
  assert.equal(await widthOf(page, 'a'), before);
  await page.locator('#undoButton').click();
  await settled(page);
  assert.ok(Math.abs(await widthOf(page, 'a') - before - 2 * step) < 1);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('with random folders at random widths, the automatic layout with wide cards stays sound', async () => {
  const { page, errors } = await openPage();
  await page.evaluate(`window.__check = (${LAYOUT_CHECK.toString()});`);
  const titles = ['GitHub', 'Stack Overflow', 'MDN', 'YouTube', 'Notion', 'Figma', 'Docker Hub', 'Wikipedia', 'LeetCode', 'Hacker News', 'Cloudflare', 'Postman'];
  let seed = 91;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pick = n => Math.floor(next() * n);
  const bookmarks = (id, n) => Array.from({ length: n }, (_, i) => ({ id: id + 'b' + i, title: titles[pick(titles.length)] + (next() < 0.3 ? ' ' + pick(90) : ''), url: `https://${id}b${i}.example.com/`, dateAdded: i }));
  for (let trial = 0; trial < 16; trial++) {
    const folders = 1 + pick(10);
    // Folders run up to about 180 bookmarks: some stay too tall for the limit even two columns wide.
    const groups = Array.from({ length: folders }, (_, f) => ({ folderId: 'f' + f, folderName: 'Folder ' + f, subfolders: Array.from({ length: pick(3) }, (_, k) => ({ folderId: `f${f}s${k}`, folderName: 'Group ' + k, subfolders: [], bookmarks: bookmarks(`f${f}s${k}`, pick(40)) })), bookmarks: bookmarks('f' + f, pick(60)) }));
    const loose = bookmarks('loose', pick(6));
    await page.setViewportSize({ width: 700 + pick(2100), height: 900 });
    await page.evaluate(([groups, loose]) => {
      allGroups = groups; otherGroups = []; barDirect = loose; otherDirect = []; folderOrder = groups.map(g => g.folderId);
      hiddenFolderIds = new Set(); collapsedSubs = new Set(); folderColumns = {};
      render(true);
    }, [groups, loose]);
    await page.waitForTimeout(700);
    const problems = [...new Set(await page.evaluate(() => window.__check()))];
    assert.deepEqual(problems.slice(0, 6), [], `trial ${trial} (${groups.length} folders, ${(await cardRects(page)).length} cards)`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('capped cards measure the same as uncapped ones, so a page does not deal itself differently after opening', async () => {
  const { page, errors } = await openPage();
  // Big folders shown in full: over the height limit even three columns wide, so they end up capped and scrolling.
  const sizes = [160, 3, 210, 12, 170, 8, 26, 190, 5, 52, 14, 9, 38, 47, 6, 22, 165, 11, 29, 17];
  const show = () => page.evaluate(sizes => {
    allGroups = sizes.map((n, i) => ({ folderId: String(10 + i), folderName: 'Folder ' + i, subfolders: [], bookmarks: Array.from({ length: n }, (_, k) => ({ id: `${i}b${k}`, title: 'Site ' + k, url: `https://${i}x${k}.example.com/`, dateAdded: k })) }));
    otherGroups = []; barDirect = []; otherDirect = []; folderOrder = allGroups.map(g => g.folderId);
    hiddenFolderIds = new Set(); collapsedSubs = new Set(); folderColumns = {};
    render(true);
  }, sizes);
  await show();
  await page.waitForTimeout(60);
  const opening = await dealOf(page);
  await page.waitForTimeout(1200); // past the deal that follows once the window counts as settled
  assert.deepEqual(await dealOf(page), opening, 'the page is not dealt differently once the window counts as settled');
  // What the next deal is computed from, with the cards capped as they are now, against the same cards with the cap taken off.
  const { capped, truth } = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#grid > .card')];
    measureCards(cards, gridGeometry());
    const capped = measureNatural(cards);
    cards.forEach(card => card.classList.remove('scrolls'));
    return { capped, truth: cards.map(card => card.getBoundingClientRect().height) };
  });
  assert.ok(truth.filter(height => height > CARD_LIMIT + 1).length >= 4, 'several cards really are over the limit');
  capped.forEach((height, i) => assert.ok(Math.abs(height - truth[i]) < 0.05, `card ${10 + i} measures ${truth[i].toFixed(2)}px without the cap but ${height.toFixed(2)}px with it`));
  await show();
  await page.waitForTimeout(60);
  assert.deepEqual(await dealOf(page), opening, 'reopening deals the page the same way');
  assert.deepEqual(errors, []);
  await page.close();
});

test('balanceColumns fills the columns wide cards leave free, on top of what they already hold', async () => {
  const { page, errors } = await openPage();
  assert.deepEqual(await balance(page, [300], 3, [], [500, 0, 0]), [[], [0], []], 'a lone card goes to the column with the least in it');
  assert.deepEqual(await balance(page, [300, 100, 200], 3, [], [0, 0, 0]), [[0], [1], [2]], 'nothing held yet: left to right as before');
  let seed = 23;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let trial = 0; trial < 60; trial++) {
    const heights = Array.from({ length: 1 + Math.floor(next() * 4) }, () => Math.round(100 + next() * 500));
    const count = 2 + Math.floor(next() * 2);
    const base = Array.from({ length: count }, () => Math.round(next() * 3) * 200);
    const columns = await balance(page, heights, count, [], base);
    sameKey(keyOf(columns, heights, GAP, base), bestSplit(heights, count, GAP, [], base), `trial ${trial}: [${heights}] onto [${base}] in ${count} columns`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('ordinary clicks and subfolder toggles leave packed card columns alone', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  await resizeHandle(page, '10').press('ArrowRight');
  await settled(page);
  const before = await page.evaluate(() => {
    const pack = packCards;
    window.layoutRuns = 0;
    window.originalNav = folderNav.firstElementChild;
    window.originalCard = grid.querySelector('[data-folder-id="10"]');
    grid.querySelector('a.pill').addEventListener('click', event => event.preventDefault(), { once: true });
    packCards = (...args) => {
      window.layoutRuns++;
      return pack(...args);
    };
    return [...slots].map(([card, slot]) => [card.dataset.folderId, slot.left]);
  });
  await page.locator('#navAll').click();
  await page.locator('#grid a.pill').first().click();
  await page.waitForSelector('#recentTopList .recent-top-row');
  assert.ok(await page.evaluate(() => folderNav.firstElementChild === window.originalNav &&
    grid.querySelector('[data-folder-id="10"]') === window.originalCard));
  await resizeHandle(page, '10').click();
  const subfolder = page.locator('[data-sfid="15"] > .sub-head');
  await subfolder.click();
  await subfolder.click();
  await settled(page);
  assert.equal(await page.evaluate(() => window.layoutRuns), 0);
  assert.deepEqual(await page.evaluate(() => [...slots].map(([card, slot]) => [card.dataset.folderId, slot.left])), before);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('old pixel-position layouts reopen in stacked slots without the saved vertical gaps', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 50], ['b', 5], ['c', 5], ['d', 5]]);
  await page.evaluate(() => {
    writeLayoutPreference(layoutKey, { anchor: { id: 'a', left: 0, top: 850 } });
    syncLayout();
  });
  await settled(page);
  const rects = await cardRects(page), geo = await geometry(page);
  const a = rects.find(card => card.id === 'a');
  const covering = stacksOf(rects, geo).slice(0, 2).flat().filter(card => card.id !== 'a' && card.t < a.t);
  assert.ok(covering.length > 0);
  assert.ok(Math.abs(a.t - Math.max(...covering.map(card => card.t + card.h)) - GAP) < 1);
  await assertPacked(page);
  assert.deepEqual(errors, []);
  await page.close();
});

test('width changes preserve manually placed cards and Undo leaves newer synced order alone', async () => {
  const { page, errors } = await openPage();
  const columns = [['12', '10'], ['11'], ['15']];
  await page.evaluate(columns => {
    writeLayoutPreference(layoutKey, { columns });
    syncLayout();
  }, columns);
  await resizeHandle(page, '10').press('ArrowRight');
  await reload(page);
  assert.deepEqual(await page.evaluate(() => layoutPreference.columns), columns);
  assert.equal((await dealOf(page)).filter(col => col.includes('10')).length, 2);
  assert.ok((await dealOf(page))[0].indexOf('12') < (await dealOf(page))[0].indexOf('10'));
  await resizeHandle(page, '10').press('Enter');
  const newer = await page.evaluate(async () => {
    const order = folderOrder.slice().reverse();
    await chrome.storage.sync.set({ folderOrder: order });
    return order;
  });
  await page.locator('#undoButton').click();
  assert.deepEqual(await page.evaluate(() => folderOrder), newer);
  assert.deepEqual(errors, []);
  await page.close();
});

test('saved columns retain the measured width of loose bookmarks', async () => {
  const { page } = await openPage();
  const span = await page.evaluate(() => {
    barDirect = Array.from({ length: 120 }, (_, i) => ({ ...barDirect[0], title: 'Long bookmark name ' + i }));
    writeLayoutPreference(layoutKey, { columns: [['10'], ['11']] });
    render(true);
    return slots.get(grid.querySelector('.card')).span;
  });
  assert.ok(span > 1);
  await page.close();
});

test('failed layout storage does not claim success or apply a phantom preference', async () => {
  const { page } = await openPage();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota'); }; });
  await resizeHandle(page, '10').press('ArrowRight');
  assert.equal(await page.locator('#undoToast').isVisible(), false);
  assert.equal(await page.evaluate(() => layoutPreference.spans), undefined);
  assert.equal(await page.evaluate(() => actionToast.textContent), await page.evaluate(() => t('storage_failed')));
  await page.close();
});

test('stale duplicate confirmation protects the last remaining bookmark', async () => {
  const { page } = await openPage();
  const result = await page.evaluate(async () => {
    const extra = await chrome.bookmarks.create({ parentId: '11', title: 'Copy', url: 'https://chatgpt.com/' });
    await refreshBookmarks();
    setView('duplicates');
    const button = document.querySelector('[data-delete-bookmark="100"]');
    await deleteDuplicateBookmark(button);
    await chrome.bookmarks.update(extra.id, { url: 'https://example.org/' });
    await deleteDuplicateBookmark(button);
    return (await chrome.bookmarks.get('100'))[0].title;
  });
  assert.ok(result);
  await page.close();
});

test('editor detects stale content and never rolls back a committed edit on refresh failure', async () => {
  const { page } = await openPage();
  const titles = await page.evaluate(async () => {
    const submit = () => saveBookmarkEditor({ preventDefault() {} });
    const title = async () => (await chrome.bookmarks.get('100'))[0].title;
    openBookmarkEditor('100');
    await chrome.bookmarks.update('100', { title: 'Remote' });
    await refreshBookmarks();
    await submit();
    const first = await title();
    $('bookmarkEditor').close();
    openBookmarkEditor('100');
    $('bookmarkName').value = 'Committed';
    $('bookmarkFolder').value = '11';
    chrome.bookmarks.getTree = async () => { throw new Error('transient'); };
    await submit();
    return [first, await title(), (await chrome.bookmarks.get('100'))[0].parentId];
  });
  assert.deepEqual(titles, ['Remote', 'Committed', '11']);
  await page.close();
});

test('IME confirmation does not open a suggestion and preview icons stay local', async () => {
  const { page } = await openPage();
  await page.waitForSelector('#grid .bm-fallback:visible');
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.bm-favicon')].every(img => img.src.startsWith('data:'))));
  await page.locator('#search').fill('chatgpt');
  const result = await page.evaluate(() => {
    let clicks = 0;
    searchSuggestions.addEventListener('click', event => { event.preventDefault(); clicks++; });
    searchEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, cancelable: true }));
    return [searchSuggestions.hidden, clicks];
  });
  assert.deepEqual(result, [false, 0]);
  await page.close();
});

test('search exposes all batches and ArrowUp starts on the final suggestion', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 125]]);
  const search = page.locator('#search');
  await search.fill('Site');
  await search.press('ArrowUp');
  assert.equal(await search.getAttribute('aria-activedescendant'), 'suggestion-7');
  const results = page.locator('#grid a.pill');
  assert.equal(await results.count(), 60);
  const more = page.locator('.search-more');
  await more.click();
  assert.equal(await results.count(), 120);
  await more.click();
  assert.equal(await results.count(), 125);
  assert.equal(await more.isVisible(), false);
  await search.fill('Site 124');
  assert.equal(await results.count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a transient startup failure retains hidden folders and recovers after refresh', async () => {
  const { page, errors } = await openPage();
  await page.evaluate(() => chrome.storage.sync.set({ hiddenFolderIds: ['13'] }));
  await page.route('**/newtab.js', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('await preparePreviewBookmarks();', `
      await preparePreviewBookmarks();
      const original = chrome.bookmarks.getTree;
      chrome.bookmarks.getTree = async () => {
        chrome.bookmarks.getTree = original;
        throw new Error('transient');
      };`);
    await route.fulfill({ response, body });
  });
  await reload(page);
  assert.equal(await page.locator('#grid [role="alert"]').count(), 1);
  assert.deepEqual(await page.evaluate(() => chrome.storage.sync.get('hiddenFolderIds')), { hiddenFolderIds: ['13'] });
  await page.evaluate(() => refreshBookmarks());
  assert.equal(await page.locator('#grid [role="alert"]').count(), 0);
  assert.equal(await page.locator('#grid [data-folder-id="13"]').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

const mapCard = (page, id) => page.locator(`#mapBoard [data-id="${id}"]`);
const mapSaved = page => page.evaluate(() => localStorage.getItem(layoutKey));
const closeMap = async page => {
  await page.keyboard.press('Escape');
  await page.waitForSelector('#layoutMap', { state: 'hidden' });
  await page.waitForFunction(() => !document.querySelector('#mapBoard').childElementCount);
};

test('layout map swaps slots without saving drafts, supports history, cancel and post-apply Undo', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const before = await dealOf(page), saved = await mapSaved(page);
  const swapped = before.map(col => col.map(id => id === '10' ? '11' : id === '11' ? '10' : id));
  await page.locator('[data-folder-id="10"] .map-jump').click();
  assert.equal(await mapCard(page, '10').getAttribute('aria-pressed'), 'true');
  await mapCard(page, '11').click();
  assert.deepEqual(await dealOf(page), swapped);
  assert.equal(await mapSaved(page), saved);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await dealOf(page), before);
  await page.keyboard.press('Control+Shift+z');
  assert.deepEqual(await dealOf(page), swapped);
  await closeMap(page);
  assert.deepEqual(await dealOf(page), before);
  assert.equal(await mapSaved(page), saved);
  await page.locator('#mapOpen').click();
  await mapCard(page, '10').click();
  await mapCard(page, '11').click();
  await page.locator('#mapApply').click();
  assert.deepEqual(await dealOf(page), swapped);
  assert.ok(await mapSaved(page));
  await page.locator('#undoButton').click();
  assert.deepEqual(await dealOf(page), before);
  assert.equal(await mapSaved(page), saved);
  assert.deepEqual(errors, []);
  await page.close();
});

test('layout map features a card, trades footprints and persists across reload', async () => {
  const { page, errors } = await openPage();
  await page.locator('#mapOpen').click();
  await mapCard(page, '14').click();
  await page.locator('#mapLead').click();
  const lead = await dealOf(page);
  assert.equal(lead[0][0], undefined);
  assert.equal(lead[1][0], '14');
  assert.equal(lead[2][0], '14');
  await mapCard(page, '14').click();
  await mapCard(page, '10').click();
  const swapped = await dealOf(page);
  assert.deepEqual(swapped, lead.map(c => c.map(id => id === '10' ? '14' : id === '14' ? '10' : id)));
  await page.locator('#mapApply').click();
  await reload(page);
  await settled(page);
  assert.deepEqual(await dealOf(page), swapped);
  await assertPacked(page);
  await page.locator('#mapOpen').click();
  await page.locator('#mapAuto').click();
  await page.locator('#mapApply').click();
  await reload(page);
  assert.equal(await page.evaluate(() => arranged.auto), true);
  assert.deepEqual(errors, []);
  await page.close();
});

test('layout map inserts into empty columns, adjusts widths and isolates window sizes', async () => {
  const { page, errors } = await openPage();
  await showFolders(page, [['a', 2], ['b', 4]]);
  await page.locator('#mapOpen').click();
  await mapCard(page, 'b').click();
  await page.locator('#mapBoard .map-gap').last().click();
  assert.deepEqual(await dealOf(page), [['a'], [], ['b']]);
  await mapCard(page, 'a').click();
  await page.locator('#mapWidths button').nth(2).click();
  assert.deepEqual(await dealOf(page), [['a'], ['a'], ['b']]);
  await page.locator('#mapUndo').click();
  assert.deepEqual(await dealOf(page), [['a'], [], ['b']]);
  await page.locator('#mapRedo').click();
  await assertPacked(page);
  await page.setViewportSize({ width: 900, height: 860 });
  await page.waitForSelector('#layoutMap', { state: 'hidden' });
  assert.equal(await mapSaved(page), null);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await settled(page);
  assert.deepEqual(await dealOf(page), [['a'], ['b'], []]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('layout map works with one column, keyboard, dark mode, and reduced motion', async () => {
  const { page, errors } = await openPage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 700 });
  await page.evaluate(() => { settings.theme = 'dark'; applyTheme(); applyLang('en'); localizeHTML(); render(true); });
  await page.locator('[data-folder-id="12"] .map-jump').press('Enter');
  assert.ok(await page.locator('#layoutMap').isVisible());
  assert.equal(await page.locator('#mapTitle').innerText(), 'Layout map');
  assert.ok(await page.locator('#mapWidths').isHidden());
  assert.ok(await page.locator('#layoutMap').evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.locator('#mapLead').click();
  assert.equal((await dealOf(page))[0][1], '12');
  assert.equal(await page.locator('#mapBoard').evaluate(el => el.getAnimations({ subtree: true }).filter(a => a instanceof Animation && a.effect.getTiming().duration === 200).length), 0);
  await page.locator('#mapApply').click();
  await reload(page);
  assert.equal((await dealOf(page))[0][1], '12');
  assert.deepEqual(errors, []);
  await page.close();
});

test('layout map reports failed writes and keeps the draft available to retry', async () => {
  const { page, errors } = await openPage();
  await page.locator('#mapOpen').click();
  await mapCard(page, '11').click();
  await page.locator('#mapLead').click();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function () { Storage.prototype.setItem = set; throw new Error('quota'); };
  });
  await page.locator('#mapApply').click();
  assert.equal(await mapSaved(page), null);
  assert.equal(await page.locator('#mapHint').innerText(), await page.evaluate(() => t('storage_failed')));
  await page.locator('#mapApply').click();
  assert.equal(JSON.parse(await mapSaved(page)).spans['11'], 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('direct drag displays the release slot and Escape cancels without entering the layout map', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const before = await dealOf(page);
  const head = await page.locator('[data-folder-id="10"] .card-head').boundingBox();
  await page.mouse.move(head.x + 38, head.y + 12);
  await page.mouse.down();
  await page.mouse.move(head.x + 50, head.y + 290, { steps: 5 });
  await page.waitForSelector('#dropGuide');
  assert.ok(await page.evaluate(() => {
    const box = grid.getBoundingClientRect(), guide = $('dropGuide').getBoundingClientRect(), slot = slots.get(drag.card);
    return Math.abs(guide.left - box.left - slot.left) < 1 && Math.abs(guide.top - box.top - slot.top) < 1;
  }));
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.equal(await page.locator('#dropGuide').isVisible(), false);
  assert.equal(await page.locator('#layoutMap').isVisible(), false);
  assert.deepEqual(await dealOf(page), before);
  assert.equal(await mapSaved(page), null);
  assert.deepEqual(errors, []);
  await page.close();
});
