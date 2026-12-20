const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(process.env.NOOKMARK_UI || path.join(__dirname, '..', 'extension'));
let browser, server, url;
before(async () => {
  server = createServer(async (req, res) => {
    const f = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!f.startsWith(root + path.sep)) return res.writeHead(403).end();
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
    try {
      const bytes = await readFile(f);
      res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}/newtab.html`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox'] });
});
after(async () => { await browser?.close(); await new Promise(resolve => server?.close(resolve)); });

for (const { theme, width, reducedMotion } of [
  { theme: 'light', width: 1360, reducedMotion: 'no-preference' },
  { theme: 'dark', width: 1360, reducedMotion: 'no-preference' },
  { theme: 'light', width: 410, reducedMotion: 'no-preference' },
  { theme: 'dark', width: 410, reducedMotion: 'reduce' },
]) {
  test(`${theme}/${width}/${reducedMotion}: stable startup, search, settings, and context menu`, async t => {
    const page = await browser.newPage({ reducedMotion, viewport: { width, height: 830 } });
    t.after(() => page.close());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://**/*', route => route.abort());
    await page.goto(url + '?theme=' + theme);
    await page.locator('html[data-ready=true]').waitFor();
    const card = page.locator('.card').first();
    assert.equal(await card.evaluate(e => getComputedStyle(e).animationName), 'none');
    const settings = page.locator('#settingsBtn');
    await settings.focus();
    assert.equal(await settings.evaluate(e => getComputedStyle(e).outlineStyle), 'solid');
    await settings.press('Enter');
    const drawer = page.locator('#drawer.open');
    await drawer.waitFor();
    const duration = await drawer.evaluate(e => getComputedStyle(e).transitionDuration);
    assert.equal(duration, reducedMotion === 'reduce' ? '0s' : '0.225s');
    assert.equal(await drawer.getAttribute('inert'), null);
    if (process.env.NOOKMARK_CAPTURE && width === 1360)
      await page.screenshot({ path: theme + '-settings.png', animations: 'disabled' });
    await page.locator('#drawerClose').click();
    assert.equal(await page.locator('#drawer').getAttribute('inert'), '');
    const search = page.locator('#search');
    await search.fill('Git');
    const suggestions = page.locator('#searchSuggestions');
    await suggestions.waitFor();
    assert.equal(await suggestions.evaluate(e => getComputedStyle(e).animationName), reducedMotion === 'reduce' ? 'none' : 'micro-reveal');
    if (process.env.NOOKMARK_CAPTURE && width === 410)
      await page.screenshot({ path: theme + '-search.png', animations: 'disabled' });
    await search.fill('');
    await card.locator('.pill').first().click({ button: 'right' });
    const menu = page.locator('#linkMenu.open');
    await menu.waitFor();
    assert.equal(await menu.evaluate(e => getComputedStyle(e).transitionDuration), reducedMotion === 'reduce' ? '0s' : '0.165s');
    await page.keyboard.press('Escape');
    assert.equal(await menu.count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
  });
}

test('navigation keeps the label in place and press feedback is transient', async t => {
  const page = await browser.newPage({ viewport: { width: 1360, height: 830 } });
  t.after(() => page.close());
  await page.goto(url);
  await page.locator('html[data-ready=true]').waitFor();
  const nav = page.locator('#navRecent');
  const position = () => nav.locator('.nav-label').evaluate(e => {
    const { x, y, height } = e.getBoundingClientRect();
    return [x, y, height];
  });
  const before = await position();
  await nav.click();
  assert.deepEqual(await position(), before);
  const b = page.locator('#settingsBtn');
  await b.hover();
  await page.mouse.down();
  const pressed = await b.evaluate(e => e.matches(':active'));
  const scale = await b.evaluate(async e => {
    for (const a of e.getAnimations()) a.finish();
    return getComputedStyle(e).scale;
  });
  await page.mouse.up();
  assert.equal(pressed, true);
  assert.equal(scale, '0.98');
  await b.evaluate(async e => {
    for (const a of e.getAnimations()) a.finish();
  });
  assert.equal(await b.evaluate(e => getComputedStyle(e).scale), 'none');
});

for (const reducedMotion of ['no-preference', 'reduce']) test(`layout dialog keyboard flow: ${reducedMotion}`, async t => {
  const page = await browser.newPage({ reducedMotion, viewport: { width: 1360, height: 830 } });
  t.after(() => page.close());
  await page.goto(url);
  await page.locator('html[data-ready=true]').waitFor();
  const opener = page.locator('#mapOpen');
  await opener.focus();
  await opener.press('Enter');
  const dialog = page.locator('#layoutMap[open]');
  await dialog.waitFor();
  assert.equal(await dialog.evaluate(e => getComputedStyle(e).animationName), reducedMotion === 'reduce' ? 'none' : 'micro-reveal');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await opener.evaluate(e => document.activeElement === e), true);
});
