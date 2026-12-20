const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

test('offline typography loads the two UI weights, keeps clock slots stable and fits mixed titles', async t => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true, viewport:{width:1360,height:780}});
  const failures = [];
  page.on('pageerror', e => failures.push(e.message));
  page.on('requestfailed', req => failures.push(req.url()));
  page.on('request', req => { if (/^https?:/.test(req.url())) failures.push(req.url()); });
  await page.goto(pathToFileURL(path.resolve(__dirname, '../extension/newtab.html')).href);
  await page.waitForSelector('html[data-ready=true]');
  const result = await page.evaluate(async () => {
    const faces = [];
    for (const face of ['400 14px "Nookmark Sans"', '500 16px "Nookmark Sans"', '800 24px "Glow Sans SC"']) {
      const loaded = await document.fonts.load(face, '书签 Aa 12');
      faces.push(loaded.map(f => f.status));
    }
    await document.fonts.ready;
    const style = selector => getComputedStyle(document.querySelector(selector));
    return { faces, weight:style('.card-name').fontWeight, size:style('.pill').fontSize };
  });
  assert.deepEqual(result, {faces:[['loaded'],['loaded'],['loaded']], weight:'500',size:'14px'});

  for (const animate of [true,false]) {
    const widths = [];
    for (const time of ['11:11:11','20:08:09']) {
      await page.clock.setFixedTime(new Date('2026-06-02T' + time));
      widths.push(await page.evaluate(roll => {
        settings.showSeconds = true;
        settings.clockRoll = roll;
        updateClock();
        return [...document.querySelectorAll('#clock .digit-char')].map(e => e.getBoundingClientRect().width);
      },animate));
    }
    assert.equal(widths[0].length,8);
    assert.deepEqual(widths[0],widths[1]);
  }
  await page.setViewportSize({width:375,height:740});
  await page.evaluate(() => {
    settings.density = 'compact';
    applyDensity();
    allGroups[0].folderName = '📚 论文 · Papers';
    allGroups[0].bookmarks[0].title = '课程资料 Python'.repeat(20);
    render(true);
  });
  await page.waitForTimeout(350);
  const size = await page.evaluate(() => {
    const pill = document.querySelector('.card[data-folder-id="10"] .bm-name');
    return [getComputedStyle(pill).fontSize, pill.scrollWidth > pill.clientWidth,
      document.documentElement.scrollWidth <= document.documentElement.clientWidth];
  });
  assert.deepEqual(size,['13px',true,true]);
  assert.deepEqual(failures,[]);
});
