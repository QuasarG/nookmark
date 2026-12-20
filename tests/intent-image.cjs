const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('local image actions are opt-in, preserve alpha in PNG, and limit JPEG dimensions', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ acceptDownloads: false });
  await page.route('**/*', route => route.abort());
  await page.addScriptTag({ path: path.join(__dirname, '../extension/intent-image.js') });
  const result = await page.evaluate(async () => {
    // No clipboard or filesystem interaction: intercept both browser APIs.
    const downloads = [], clipboard = [];
    let output;
    URL.createObjectURL = blob => { output = blob; return 'blob:test'; };
    HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download, blob: output }); };
    window.ClipboardItem = class { constructor(data) { this.png = data['image/png']; } };
    Object.defineProperty(navigator, 'clipboard', { value: {
      write: async ([item]) => clipboard.push(await item.png),
      writeText: async value => clipboard.push(value),
    } });
    const canvas = document.createElement('canvas');
    canvas.width = 2000; canvas.height = 200;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#238067';
    ctx.fillRect(0, 0, 500, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    const image = await prepareIntentImage(new File([blob], 'sample.png', { type: 'image/png' }), 'zh');
    const initial = [downloads.length, clipboard.length];
    for (const action of image.items) await action.run();

    async function inspect(blob) {
      const bitmap = await createImageBitmap(blob);
      ctx.clearRect(0, 0, 1, 1);
      ctx.drawImage(bitmap, -1000, 0);
      const info = [blob.type, bitmap.width, bitmap.height, ...ctx.getImageData(0, 0, 1, 1).data];
      bitmap.close();
      return info;
    }
    image.dispose();
    image.dispose();
    const errors = [];
    for (const run of [
      () => image.items[0].run(),
      () => prepareIntentImage(new Blob(['text'], { type: 'text/plain' }), 'en'),
      () => prepareIntentImage(new Blob(['bad'], { type: 'image/webp' }), 'zh'),
      () => prepareIntentImage({ size: 21 * 1024 * 1024, type: 'image/jpeg' }, 'en'),
    ]) {
      try { await run(); } catch (error) { errors.push(error.message); }
    }
    return {
      initial, thumb: image.preview.startsWith('data:image/png;base64,'), label: image.label,
      names: downloads.map(entry => entry.name), webp: await inspect(downloads[0].blob),
      jpeg: await inspect(downloads[1].blob), png: await inspect(clipboard[0]), text: clipboard.slice(1), errors,
    };
  });
  assert.deepEqual(result.initial, [0, 0]);
  assert.equal(result.thumb, true);
  assert.equal(result.label, '2000 × 200');
  assert.deepEqual(result.names, ['sample-compressed.webp', 'sample-web.jpg']);
  assert.deepEqual(result.webp, ['image/webp', 2000, 200, 0, 0, 0, 0]);
  assert.deepEqual(result.jpeg, ['image/jpeg', 1600, 160, 255, 255, 255, 255]);
  assert.deepEqual(result.png, ['image/png', 2000, 200, 0, 0, 0, 0]);
  assert.deepEqual(result.text, ['#238067', '2000 × 200']);
  assert.equal(result.errors.length, 4);
  assert.match(result.errors[0], /粘贴/);
  assert.match(result.errors[1], /PNG/);
  assert.match(result.errors[2], /读取/);
  assert.match(result.errors[3], /20 MB/);
});
