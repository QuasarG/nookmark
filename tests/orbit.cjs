const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const home = pathToFileURL(path.resolve(__dirname, '../extension/newtab.html')).href;
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true });
});
after(async () => browser?.close());

async function demo(t, viewport = {width: 1360, height: 840}) {
  const page = await browser.newPage({viewport});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.context().route(/^https?:/, route => { errors.push('Unexpected network request'); return route.abort(); });
  await page.addInitScript(() => {
    window.testOpens = [];
    window.open = () => ({ location: { replace: url => testOpens.push(url) } });
  });
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  await page.goto(home);
  await ready(page);
  return page;
}
async function ready(page) {
  await page.waitForSelector('html[data-ready=true]');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(430);
}
async function center(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  assert.ok(box, selector);
  return [box.x + box.width/2, box.y + box.height/2];
}
async function paste(page, text, target = 'body') {
  await page.evaluate(([value, target]) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    document.querySelector(target).dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles:true, cancelable:true}));
  }, [text, target]);
}
const opened = page => page.evaluate(() => testOpens);
const pill = id => '#grid a.pill[data-bid="'+id+'"]';

test('Space brings targets to the pointer, cancel is inert, dwell shows siblings, release opens exactly one', async t => {
  const page = await demo(t);
  await page.evaluate(() => { settings.openInNewTab = true; });
  await page.mouse.move(520, 400);
  await page.keyboard.down('Space');
  await page.waitForTimeout(230);
  const [x,y] = await center(page, '#orbitHub');
  assert.ok(Math.abs(x - 520) < 2 && Math.abs(y - 400) < 2);
  await page.keyboard.up('Space');
  assert.equal(await page.locator('#orbit').isVisible(), false);
  assert.deepEqual(await opened(page), []);
  await page.keyboard.down('Space');
  await page.waitForTimeout(200);
  const target = await center(page, '.orbit-item');
  await page.mouse.move(...target, {steps:8});
  await page.keyboard.up('Space');
  assert.deepEqual(await opened(page), ['https://chatgpt.com']);
  await page.click('#orbitOpen');
  await page.locator('.orbit-item').first().hover();
  await page.waitForSelector('.orbit-related');
  await page.click('.orbit-back');
  assert.equal(await page.locator('.orbit-pages').isVisible(), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#orbit').isVisible(), false);
});

test('long press on unused paper triggers an orbit and releases without changing the grid', async t => {
  const page = await demo(t);
  const order = await page.evaluate(() => folderOrder.slice());
  await page.mouse.move(265, 370);
  await page.mouse.down();
  await page.waitForSelector('#orbit[open]');
  await page.mouse.up();
  await page.waitForSelector('#orbit', {state:'hidden'});
  assert.deepEqual(await page.evaluate(() => folderOrder), order);
  assert.deepEqual(await opened(page), []);
});

test('a pasted error can sweep through three tools with Space and only transmits on confirmation', async t => {
  const page = await demo(t);
  const error = 'TypeError: demo-only sentinel #318';
  await page.mouse.move(675, 400);
  await paste(page, error);
  await page.waitForTimeout(230);
  await page.keyboard.down('Space');
  for (const key of ['chatgpt','github','stackoverflow']) {
    await page.mouse.move(...await center(page, '[data-key="'+key+'"]'), {steps:8});
  }
  assert.ok(await page.locator('#routeTrace').isVisible());
  await page.keyboard.up('Space');
  assert.equal(await page.locator('#routeLineup button').count(), 3);
  assert.deepEqual(await opened(page), []);
  assert.equal(await page.locator('.route-form').count(), 0);
  await page.click('#routeActions .strong');
  const urls = (await opened(page)).map(value => new URL(value));
  assert.deepEqual(urls.map(u => u.hostname), ['chatgpt.com', 'github.com', 'stackoverflow.com']);
  assert.ok(urls.every(u => u.searchParams.get('q').includes(error)));
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('demo-only')), false);
  assert.equal(await page.locator('#orbit').isVisible(), false);
});

test('native text inputs stay untouched, drops preselect matching tools, editing resets recipients, credentials stay local', async t => {
  const page = await demo(t);
  await page.focus('#search');
  await paste(page, 'normal search', '#search');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#orbit').isVisible(), false);
  await page.evaluate(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', 'This is a sentence');
    document.querySelector('#grid a[data-bid="100"]').dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true}));
  });
  assert.match(await page.locator('#routeLineup').textContent(), /chatgpt.com/);
  await page.fill('#orbitText', 'API_KEY=example-for-tests');
  assert.equal(await page.locator('.orbit-item').count(), 0);
  assert.equal(await page.locator('#routeTray').isVisible(), false);
  assert.match(await page.locator('#orbitStatus').textContent(), /密钥/);
  await page.fill('#orbitText','https://github.com/owner/project');
  assert.equal(await page.locator('[data-key=github-issues]').count(), 1);
  assert.deepEqual(await opened(page), []);
});

test('Shift trace passes through three bookmarks once, saves, reopens, renames and removes a local scene', async t => {
  const page = await demo(t);
  const first = await center(page, pill('100'));
  const end = await center(page, pill('102'));
  await page.mouse.move(...first);
  await page.keyboard.down('Shift');
  await page.mouse.move(...end, {steps:8});
  assert.ok(await page.locator('#routeTrace').isVisible());
  await page.keyboard.up('Shift');
  assert.equal(await page.locator('#routeLineup button').count(), 3);
  assert.equal(await page.locator('#grid [data-step]').count(), 3);
  assert.deepEqual(await opened(page), []);
  await page.click('#routeActions button:nth-child(2)');
  await page.fill('.route-form input','日常 <work>');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.scene-chip');
  await page.reload(); await ready(page);
  await page.click('.scene-chip');
  assert.deepEqual(await opened(page), ['https://chatgpt.com','https://claude.ai','https://yiyan.baidu.com']);
  await page.click('#orbitOpen');
  await page.click('button[data-mode=scenes]');
  await page.click('.scene-row button:nth-of-type(2)');
  await page.fill('.route-form input','写作');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#orbit', {state:'hidden'});
  assert.match(await page.locator('.scene-chip').innerText(), /写作/);
  await page.click('#orbitOpen');
  await page.click('button[data-mode=scenes]');
  await page.click('.scene-row button:last-child');
  await page.click('.scene-row button:last-child');
  await page.waitForSelector('.scene-row', {state:'hidden'});
  assert.equal(await page.locator('.scene-chip').count(), 0);
});

test('repeated batches leave the home page and scene library empty even after reload', async t => {
  const page = await demo(t);
  for (let i=0; i<2; i++) {
    await page.click('#routeStart');
    await page.click(pill('100'));
    await page.click(pill('101'));
    await page.click('#routeActions .strong');
  }
  assert.equal((await opened(page)).length, 4);
  await page.waitForFunction(async () => (await chrome.storage.local.get('shortcutMemory')).shortcutMemory?.events.length === 2);
  assert.equal(await page.locator('#sceneStrip').isVisible(), false);
  await page.reload(); await ready(page);
  assert.equal(await page.locator('#sceneStrip button').count(), 0);
  await page.click('#orbitOpen');
  await page.click('button[data-mode=scenes]');
  assert.equal(await page.locator('.scene-row').count(), 0);
  assert.equal(await page.locator('#orbitLibrary .scene-note').count(), 1);
});

test('blocked batch opens leave manual links', async t => {
  const page = await demo(t);
  await page.click('#routeStart');
  await page.click(pill('100'));
  await page.click(pill('101'));
  await page.evaluate(() => { window.open = () => null; });
  await page.click('#routeActions .strong');
  assert.equal(await page.locator('#routeLineup a').count(), 2);
  assert.deepEqual(await opened(page), []);
});

test('mobile image tools are local, small windows have no horizontal overflow', async t => {
  const page = await demo(t, { width: 375, height: 740 });
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([blob], 'tiny.png', {type:blob.type}));
    document.body.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles:true,cancelable:true}));
  });
  await page.waitForSelector('[data-key=image-color]');
  assert.equal(await page.locator('.orbit-item').count(), 5);
  assert.ok(await page.locator('#orbit').evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.deepEqual(await opened(page), []);
});

test('hover in a held orbit can launch a second-level link, with the page still at rest afterwards', async t => {
  const page = await demo(t);
  await page.evaluate(() => { settings.openInNewTab = true; });
  await page.mouse.move(675, 400);
  await page.keyboard.down('Space');
  await page.mouse.move(...await center(page, '.orbit-item'), {steps: 7});
  await page.waitForSelector('.orbit-related');
  await page.mouse.move(...await center(page, '.orbit-related'), {steps: 6});
  await page.keyboard.up('Space');
  assert.deepEqual(await opened(page), ['https://claude.ai']);
  assert.equal(await page.locator('#orbit').isVisible(), false);
});

test('Shift plus a pressed drag keeps the first bookmark and Escape clears the selection', async t => {
  const page = await demo(t);
  const [x, y] = await center(page, pill('100'));
  await page.mouse.move(x - 50, y);
  await page.keyboard.down('Shift');
  await page.mouse.move(x, y, {steps: 4});
  await page.mouse.down();
  await page.mouse.move(...await center(page, pill('101')), {steps: 5});
  await page.mouse.up();
  await page.keyboard.up('Shift');
  assert.equal(await page.locator('#routeLineup button').count(), 2);
  assert.equal(await page.locator(pill('100')).getAttribute('data-step'), '1');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[data-step]').count(), 0);
  assert.deepEqual(await opened(page), []);
});

test('demo shortcut starts with a local example, the browser backstop never opens a site on paste', async t => {
  const page = await demo(t);
  await page.goto(home + '?demo=orbit');
  await ready(page);
  assert.match(await page.locator('#orbitText').inputValue(), /TypeError/);
  assert.equal(await page.locator('.orbit-item').count(), 4);
  assert.deepEqual(await opened(page), []);
  await page.keyboard.press('Escape');
  await page.click('#orbitOpen');
  const directions = () => page.locator('.orbit-item').evaluateAll(els => els.map(el => el.title));
  const before = await directions();
  await page.keyboard.press('Escape');
  await page.evaluate(() => orbit.learn(['https://www.figma.com']));
  await page.click('#orbitOpen');
  assert.deepEqual(await directions(), before);
});
