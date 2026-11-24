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
  const before = await cardRects(page), cols = columnsOf(before);
  assert.equal(cols.length, 3);
  // Top of column 3 -> empty space at the bottom of column 1.
  await dragCardTo(page, '13', bottomOf(cols[0]));
  let after = await cardRects(page);
  assert.ok(sameRect(after.find(c => c.id === '13'), bottomOf(cols[0]), 2), '13 should rest where it was released');
  assert.ok(sameRect(after.find(c => c.id === '12'), before.find(c => c.id === '12')), 'column 2 is not involved and must not move');
  assert.deepEqual(columnsOf(after).map(c => c.map(x => x.id)), [['bar', '10', '11', '13'], ['12'], ['14']]);
  // Column 3 -> directly under the loose bookmarks card, on top of card 10.
  await dragCardTo(page, '14', { l: cols[0][0].l, t: after.find(c => c.id === '10').t });
  after = await cardRects(page);
  // An emptied column holds no cards, so only two columns remain — and none in the third column's lane.
  assert.deepEqual(columnsOf(after).map(c => c.map(x => x.id)), [['bar', '14', '10', '11', '13'], ['12']]);
  assert.ok(!after.some(c => Math.abs(c.l - cols[2][0].l) < 1), 'column 3 should be empty');
  assert.ok(sameRect(after.find(c => c.id === '12'), before.find(c => c.id === '12')), 'column 2 still must not move');
  // Second card of column 1 -> the top of the column that was just emptied.
  await dragCardTo(page, '10', cols[2][0]);
  after = await cardRects(page);
  assert.ok(sameRect(after.find(c => c.id === '10'), cols[2][0], 2), '10 should open the emptied column');
  assert.deepEqual(columnsOf(after).map(c => c.map(x => x.id)), [['bar', '14', '11', '13'], ['12'], ['10']]);
  // Reading order: down column 1, then column 2, then column 3; folders outside the bookmarks bar stay at the end.
  assert.deepEqual(await page.evaluate(() => folderOrder.slice()), ['14', '11', '13', '12', '10', '20']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a saved arrangement is restored after reload and Undo puts every card back', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const before = await cardRects(page), cols = columnsOf(before);
  await dragCardTo(page, '14', bottomOf(cols[0]));
  const moved = await cardRects(page);
  assert.notDeepEqual(moved.map(c => c.id), before.map(c => c.id));
  await reload(page); await settled(page);
  const reloaded = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(reloaded.find(x => x.id === c.id), c), c.id + ' should be where it was dropped');
  await dragCardTo(page, '13', bottomOf(columnsOf(reloaded)[1]));
  await page.locator('#undoButton').click();
  await page.waitForTimeout(700);
  const undone = await cardRects(page);
  for (const c of moved) assert.ok(sameRect(undone.find(x => x.id === c.id), c), c.id + ' should return after Undo');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a saved arrangement yields to the reading order at another column count and returns afterwards', async () => {
  const { page, errors } = await openPage();
  await settled(page);
  const cols = columnsOf(await cardRects(page));
  await dragCardTo(page, '14', bottomOf(cols[0]));
  const arranged = await cardRects(page);
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForTimeout(250);
  const narrow = columnsOf(await cardRects(page));
  assert.equal(narrow.length, 2);
  assert.deepEqual(narrow.flat().map(c => c.id), ['bar', '10', '11', '14', '12', '13']);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(250);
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
  await dragCardTo(page, '14', bottomOf(cols[0]));
  const moved = await cardRects(page);
  const structure = async () => columnsOf(await cardRects(page)).map(c => c.map(x => x.id));
  const expected = [['bar', '10', '11', '14'], ['12'], ['13']];
  // Compact density keeps three columns at 1440px, so the arrangement still applies.
  await settings(page);
  await page.locator('#densitySelect').selectOption('compact');
  await closeSettings(page);
  assert.deepEqual(await structure(), expected);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(250);
  assert.deepEqual(await structure(), expected);
  // Comfortable density fits only two columns there: back to the reading order.
  await settings(page);
  await page.locator('#densitySelect').selectOption('comfy');
  await closeSettings(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(250);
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
  // 12 (column 2) -> top of column 3: 13 and 14 have to move down.
  await dragCardTo(page, '12', { l: cols[2][0].l, t: cols[2][0].t });
  await page.waitForTimeout(900);
  const fades = await page.evaluate(() => { clearInterval(window.__sampler); return window.__fades; });
  assert.deepEqual(fades, []);
  assert.deepEqual(columnsOf(await cardRects(page)).map(c => c.map(x => x.id)), [['bar', '10', '11'], ['12', '13', '14']]);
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
