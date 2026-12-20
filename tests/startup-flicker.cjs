const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(process.env.NOOKMARK_UI || path.join(__dirname, '..', 'extension'));
let browser, server, url;
before(async () => {
  server = createServer(async (request, response) => {
    const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
    try {
      const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
      const bytes = await readFile(file);
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}/newtab.html`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox'] });
});
after(async () => { await browser?.close(); await new Promise(resolve => server?.close(resolve)); });
async function start(t, { theme, os = 'light', delayFonts = false, failFonts = false }) {
  const page = await browser.newPage({ colorScheme: os, viewport: { width: 1280, height: 800 } });
  t.after(() => page.close());
  await page.addInitScript(({ theme }) => {
    localStorage.setItem('nookmark-startup-theme', theme);
    localStorage.setItem('nookmark-preview-storage', JSON.stringify({ sync: { theme }, local: {} }));
    window.startupFrames = [];
    function sample() {
      const card = document.querySelector('.card');
      if (document.body) {
        const style = card && getComputedStyle(card);
        window.startupFrames.push({
          ready: document.documentElement.dataset.ready === 'true',
          root: getComputedStyle(document.documentElement).backgroundColor,
          opacity: style?.opacity,
          animation: style?.animationName,
          geometry: card && [card.offsetTop, card.offsetLeft, card.offsetHeight, card.offsetWidth],
        });
      }
      if (window.startupFrames.length < 95) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }, { theme });
  // Make the pending paint observable while loading application state.
  await page.route('**/newtab.js', async route => { await new Promise(r => setTimeout(r, 110)); await route.continue(); });
  if (delayFonts || failFonts) await page.route('**/*.woff2', async route => {
    if (delayFonts) await new Promise(r => setTimeout(r, 590));
    if (failFonts) await route.abort(); else await route.continue();
  });
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.startupFrames.filter(f => f.ready && f.geometry).length >= 42);
  return page.evaluate(() => ({ frames: window.startupFrames, fallback: document.documentElement.dataset.startupFonts }));
}
for (const scenario of [
  { name: 'dark first frame', theme: 'dark', color: 'rgb(27, 26, 23)' },
  { name: 'explicit light overrides dark OS', theme: 'light', os: 'dark', color: 'rgb(247, 245, 240)' },
  { name: 'system tracks dark OS', theme: 'system', os: 'dark', color: 'rgb(27, 26, 23)' },
  { name: 'delayed fonts stay on the fallback for this tab', theme: 'dark', delayFonts: true, color: 'rgb(27, 26, 23)' },
  { name: 'failed fonts do not keep the first screen hidden', theme: 'light', failFonts: true, color: 'rgb(247, 245, 240)' },
]) test(scenario.name, async t => {
  const { frames, fallback } = await start(t, scenario);
  const visible = frames.filter(f => f.ready && f.geometry);
  assert.equal(visible[0].animation, 'none');
  assert.equal(visible[0].opacity, '1');
  assert.ok(frames.some(f => !f.ready), 'sampled the initial unready canvas');
  assert.ok(frames.every(f => f.root === scenario.color), 'canvas color remained stable');
  assert.equal(new Set(visible.map(f => JSON.stringify(f.geometry))).size, 1);
  if (scenario.delayFonts || scenario.failFonts) assert.equal(fallback, 'fallback');
});
