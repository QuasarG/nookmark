const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { readFile } = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const home = pathToFileURL(path.join(root, 'extension/newtab.html')).href;
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined }); });
after(async () => browser?.close());

async function open(t, extension = false) {
  const page = await browser.newPage({viewport: {width: 1280, height: 850}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.context().route(/^https?:/, route => { errors.push('Unexpected network request'); return route.abort(); });
  page.setDefaultTimeout(5000);
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  if (extension) await page.addInitScript(simulatedExtension);
  await page.goto(home);
  await page.waitForSelector('html[data-ready=true]');
  return page;
}
const click = (page, name) => page.getByRole('button', {name, exact: true}).click();
const tab = (page, view) => page.click('#organizeNav [data-page=' + view + ']');
const locationOf = (page, id) => page.evaluate(async id => {
  const [row] = await chrome.bookmarks.get(id);
  return { parentId: row.parentId, index: row.index };
}, id);

// Only synthetic bookmarks, an in-memory provider and stub permissions are used.
function simulatedExtension() {
  const data = {}, watchers = [];
  const local = {
    get: async keys => Object.fromEntries([keys].flat().filter(k => k in data).map(k => [k, structuredClone(data[k])])),
    set: async updates => {
      Object.assign(data, structuredClone(updates));
      const changes = Object.fromEntries(Object.keys(updates).map(k => [k, {newValue: structuredClone(data[k])}]));
      watchers.forEach(fn => fn(changes, 'local'));
    },
  };
  const tree = [{id:'0', children:[{id:'1', folderType:'bookmarks-bar', title:'Bar', children:[
    {id:'10', title:'【设计】素材', url:'https://sample.example/private?token=hidden'},
    {id:'11', title:'Without a prediction', url:'https://unknown.example'},
    {id:'12', title:'Local', url:'http://localhost/secret'},
  ]}]}];
  window.probes = {requests:[], permissions:[], allowed:true};
  window.chrome = {
    bookmarks:{getTree: async () => structuredClone(tree)},
    runtime:{getURL: () => 'data:,', sendMessage: async () => ({ok:true})},
    storage:{local, sync:{get:async()=>({}),set:async()=>{}}, onChanged:{addListener:fn=>watchers.push(fn)}},
    permissions:{
      request:async opts=>{ probes.permissions.push(opts); return probes.allowed; },
      contains:async ()=>probes.allowed,
    },
  };
  window.fetch = async (url, init) => {
    const messages = JSON.parse(init.body).messages;
    probes.requests.push({url, messages});
    if (probes.wait) return new Promise((_, reject) => init.signal.addEventListener('abort', () => {
      probes.aborted = true; reject(new Error('aborted'));
    }));
    const content = messages.length === 1 ? 'OK' : JSON.stringify({items:[
      {index:0, path:['设计','素材'], confidence:.94, reason:'资源库', tags:['图形']},
    ]});
    return {ok:true, json:async()=>({choices:[{message:{content}}]})};
  };
}
test('manifest resolves the worker, relative imports and page assets', async () => {
  const manifest = require('../manifest.json');
  const worker = path.resolve(root, manifest.background.service_worker);
  const html = path.resolve(root, manifest.chrome_url_overrides.newtab);
  const [src, markup] = await Promise.all([readFile(worker, 'utf8'), readFile(html,'utf8')]);
  const imports = [...src.match(/importScripts\((.*?)\)/)[1].matchAll(/'([^']+)'/g)];
  assert.equal(imports.length, 3);
  for (const [, name] of imports) await readFile(path.resolve(path.dirname(worker), name));
  for (const [, name] of markup.matchAll(/(?:src|href)="(organize[^"]+)"/g)) await readFile(path.resolve(path.dirname(html), name));
  assert.ok(manifest.permissions.includes('alarms'));
  assert.equal(manifest.host_permissions, undefined);
});

test('sample plan edits a nested path, requires confirmation, and survives a reload for individual and batch undo', async t => {
  const p = await open(t);
  const before = await locationOf(p, '17');
  await p.click('#organizeOpen');
  await tab(p, 'settings');
  assert.equal(await p.locator('#orgKey').count(), 0);
  await tab(p, 'plan');
  await click(p, '选择范围');
  await click(p, '生成方案');
  assert.equal(await p.locator('.org-row').count(), 4);
  assert.equal(await p.locator('.org-row :checked').count(), 3);
  const edit = p.locator('.org-row').filter({hasText:'Hacker News'}).locator('input[type=text]');
  await edit.fill('a/b/c/d/e');
  assert.equal(await edit.getAttribute('aria-invalid'), 'true');
  await edit.fill('阅读 / 科学 / 社区');
  await click(p, '核对 3 项');
  assert.deepEqual(await locationOf(p, '17'), before);
  await click(p, '返回修改');
  assert.equal(await edit.inputValue(), '阅读 / 科学 / 社区');
  await click(p, '核对 3 项');
  await click(p, '确认移动');
  await p.waitForSelector('#organizeStatus:has-text("已移动 3")');
  assert.notEqual((await locationOf(p, '17')).parentId, before.parentId);
  assert.equal(await p.locator('.org-receipt').count(), 3);
  await p.reload();
  await p.waitForSelector('html[data-ready=true]');
  await p.click('#organizeOpen');
  await tab(p, 'history');
  await p.locator('.org-receipt').filter({hasText:'Hacker News'}).getByRole('button').click();
  await p.waitForSelector('#organizeStatus:has-text("已恢复 1")');
  assert.deepEqual(await locationOf(p, '17'), before);
  await click(p, '撤销本批');
  await p.waitForSelector('#organizeStatus:has-text("已恢复 2")');
  assert.equal((await locationOf(p, '18')).index, before.index + 1);
  assert.equal(await p.locator('.org-receipt').count(), 0);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#organizeDialog', {state:'hidden'});
});

test('connection, permission rejection, sanitized plan and endpoint changes are isolated', async t => {
  const p = await open(t, true);
  await p.click('#organizeOpen');
  await click(p, '设置接口');
  assert.equal(await p.locator('#orgAuto').isChecked(), false);
  await p.fill('#orgBase', 'https://provider.example:8443/v1');
  await p.fill('#orgModel', 'test');
  await p.fill('#orgKey', 'fake-only');
  await p.evaluate(()=>{probes.allowed=false});
  await click(p, '测试连接');
  assert.match(await p.innerText('#organizeStatus'), /权限/);
  assert.equal(await p.evaluate(()=>probes.requests.length), 0);
  await p.evaluate(()=>{probes.allowed=true});
  await click(p, '测试连接');
  assert.deepEqual(await p.evaluate(()=>probes.permissions[0]), {origins:['https://provider.example/*']});
  assert.deepEqual(await p.evaluate(()=>probes.requests[0].messages), [{role:'user',content:'Reply with OK.'}]);
  assert.deepEqual(await p.evaluate(()=>chrome.storage.local.get('organizerSettings')), {});
  await click(p, '保存设置');
  assert.equal(await p.inputValue('#orgKey'), '');
  await p.fill('#orgBase', 'https://elsewhere.example/v1');
  await click(p, '测试连接');
  assert.match(await p.innerText('#organizeStatus'), /API Key/);
  assert.equal(await p.evaluate(()=>probes.requests.length), 1);
  await tab(p, 'plan');
  await click(p, '选择范围');
  assert.match(await p.innerText('.org-summary'), /2 个书签/);
  await click(p, '生成方案');
  const request = await p.evaluate(()=>probes.requests.at(-1));
  assert.equal(request.url, 'https://provider.example:8443/v1/chat/completions');
  const payload = request.messages[1].content;
  assert.doesNotMatch(payload, /private|token|hidden|fake-only|localhost/);
  assert.deepEqual(JSON.parse(payload).bookmarks[0].tags, ['设计']);
  assert.equal(await p.locator('.org-row :checked').count(), 1);
  assert.equal(await p.locator('.org-row').count(), 2);
  await click(p, '重新选择');
  await click(p, '选择范围');
  await p.evaluate(()=>{probes.wait=true});
  await click(p, '生成方案');
  await click(p, '停止生成');
  await p.waitForFunction(()=>probes.aborted);
  await tab(p, 'settings');
  await click(p, '断开接口');
  assert.deepEqual(await p.evaluate(()=>chrome.storage.local.get('organizerSettings')), {organizerSettings:null});
});

test('inbox on a narrow screen waits for explicit selection and preserves incoming notices', async t => {
  const p = await open(t);
  await p.setViewportSize({width:375,height:650});
  await p.evaluate(async () => {
    const storage = chrome.storage.local;
    chrome.runtime.sendMessage = async ({keys}) => {
      const {organizerInbox} = await storage.get('organizerInbox');
      await storage.set({organizerInbox:organizerInbox.filter(n => !keys.includes(n.key))});
      return {ok:true};
    };
    const {records} = await organizerSnapshot(chrome.bookmarks);
    const row = records.find(r => r.id==='17');
    await storage.set({organizerInbox:[{kind:'review',key:'first',records:[
      {...row,suggested:['阅读','资讯'],confidence:.64,reason:'技术新闻'},
    ]}]});
  });
  await p.locator('#organizeDigest button').first().click();
  assert.equal(await p.locator('.org-row input[type=checkbox]').isChecked(),false);
  assert.equal(await p.locator('#organizeFoot .primary-button').isDisabled(),true);
  assert.ok(await p.locator('#organizeBody').evaluate(e=>e.scrollWidth <= e.clientWidth));
  await p.locator('.org-row input[type=checkbox]').check();
  await click(p, '核对 1 项');
  await p.evaluate(async () => {
    const {organizerInbox} = await chrome.storage.local.get('organizerInbox');
    await chrome.storage.local.set({organizerInbox:[...organizerInbox,{key:'later',kind:'error',records:[]}]});
  });
  await click(p, '确认移动');
  await p.waitForSelector('#organizeStatus:has-text("已移动 1")');
  assert.match(await p.innerText('#organizeDigest'), /未能整理/);
  assert.equal(await p.locator('.org-row').count(),0);
});

test('an uncertain bookmark moves only on explicit approval and the next digest can undo an automatic move', async t => {
  const p = await open(t);
  const before = await locationOf(p, '17');
  await p.evaluate(async () => {
    const storage = chrome.storage.local;
    chrome.runtime.sendMessage = async ({keys}) => {
      const {organizerInbox} = await storage.get('organizerInbox');
      await storage.set({organizerInbox:organizerInbox.filter(n => !keys.includes(n.key))});
      return {ok:true};
    };
    const {records} = await organizerSnapshot(chrome.bookmarks);
    const row = records.find(r => r.id==='17');
    await storage.set({organizerInbox:[{kind:'review',key:'ask',records:[
      {...row,suggested:[],confidence:0,reason:'待定'},
    ]}]});
  });
  await p.reload();
  await p.evaluate(() => {
    chrome.runtime.sendMessage = async ({keys}) => {
      const storage = chrome.storage.local;
      const {organizerInbox} = await storage.get('organizerInbox');
      await storage.set({organizerInbox:organizerInbox.filter(n => !keys.includes(n.key))});
      return {ok:true};
    };
  });
  await p.locator('#organizeDigest button').first().click();
  assert.ok(await p.getByRole('button', {name:'移到这里'}).isDisabled());
  await p.fill('.org-destination input', '阅读 / 新闻');
  assert.deepEqual(await locationOf(p, '17'), before);
  await click(p, '移到这里');
  await p.waitForSelector('#organizeStatus:has-text("已移动 1")');
  assert.notEqual((await locationOf(p, '17')).parentId, before.parentId);
  await p.click('#organizeClose');
  const original = await locationOf(p, '21');
  await p.evaluate(async () => {
    const storage = chrome.storage.local;
    const {records} = await organizerSnapshot(chrome.bookmarks);
    const row = records.find(r => r.id==='21');
    const suggested = ['信息','气象'];
    const {batchId} = await createOrganizerStore(chrome.bookmarks, storage)
      .apply([{...row, oldPath:row.path, path:suggested, oldRootId:row.rootId}], undefined, 'auto');
    await storage.set({organizerInbox:[{kind:'auto',key:'filed',batchId,records:[{...row,suggested}]}]});
  });
  await click(p, '撤销最近一批');
  await p.waitForSelector('#organizeStatus:has-text("已恢复 1")');
  assert.deepEqual(await locationOf(p, '21'), original);
  assert.equal(await p.locator('#organizeDigest').isVisible(),false);
});
