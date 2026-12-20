const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Run the unmodified extension script without a document, storage or network.
const browser = vm.createContext({ URL, URLSearchParams });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../extension/intent-tools.js'), 'utf8'), browser);
function tools(input, language = 'zh') {
  const result = structuredClone(browser.intentTools(input, language));
  const { items } = result;
  assert.ok(items.length <= 6);
  assert.equal(new Set(items.map(item => item.url)).size, items.length);
  assert.equal(new Set(items.map(item => item.key)).size, items.length);
  for (const item of items) {
    const url = new URL(item.url);
    assert.match(url.protocol, /^https?:$/);
    assert.equal(url.hostname, item.host);
    assert.equal(item.shares, true);
    assert.ok(item.label && item.detail && item.key);
    if (language === 'zh') assert.ok(item.detail.length <= 9);
  }
  return result;
}

test('empty input has no destinations or warning', () => {
  for (const value of ['', '\n ', null]) {
    const result = tools(value);
    assert.equal(result.kind, 'empty');
    assert.deepEqual(result.items, []);
    assert.equal(result.warning, undefined);
  }
});

test('an error gets an explanation prompt and three diagnostic searches', () => {
  const message = 'TypeError: invalid x&y=#% (+中文)';
  const trace = 'Traceback (most recent call last):\n  File "app.py", line 1\n' + message;
  const { kind, items } = tools(trace);
  assert.equal(kind, 'error');
  assert.deepEqual(items.map(item => item.host), ['chatgpt.com', 'github.com', 'stackoverflow.com', 'www.google.com']);
  assert.ok(new URL(items[0].url).searchParams.get('q').endsWith(trace));
  for (const item of items.slice(1)) {
    assert.equal(new URL(item.url).searchParams.get('q'), message);
    assert.ok(!item.url.includes('app.py'));
  }
  assert.equal(new URL(items[1].url).searchParams.get('type'), 'issues');
  for (const line of ['Uncaught ReferenceError: x is undefined', 'Error: boom', '错误：读取失败', 'HTTP 404 Not Found']) {
    assert.equal(tools(line).kind, 'error');
  }
});

test('code routes to code search and translation follows the text language', () => {
  const code = tools('const a = x => x * 2;', 'en');
  assert.equal(code.kind, 'code');
  assert.equal(new URL(code.items[1].url).searchParams.get('type'), 'code');
  for (const [input, language, kind, target] of [
    ['Nookmark & tea? key=1+2', 'zh', 'english', 'zh-CN'],
    ['搜索 Nookmark 的使用说明', 'en', 'text', 'en'],
  ]) {
    const result = tools(input, language);
    assert.equal(result.kind, kind);
    const [translation, polish, search, source] = result.items.map(item => new URL(item.url));
    assert.equal(translation.searchParams.get('tl'), target);
    assert.equal(translation.searchParams.get('text'), input);
    assert.ok(polish.searchParams.get('q').endsWith(input));
    assert.equal(search.searchParams.get('q'), input);
    assert.equal(source.searchParams.get('q'), '"' + input + '"');
  }
});

test('GitHub repository destinations stay inside the repository, including deep links', () => {
  const link = 'https://github.com/owner/repo/issues/18#top';
  const { kind, items } = tools(link, 'en');
  assert.equal(kind, 'github');
  assert.deepEqual(items.map(item => new URL(item.url).pathname),
    ['', '/issues', '/pulls', '/releases', '/actions', '/issues/18'].map(suffix => '/owner/repo' + suffix));
  assert.equal(items.at(-1).url, link);
  assert.equal(tools('https://github.com/owner/repo.git').items[0].url, 'https://github.com/owner/repo');
  assert.equal(tools('https://github.com/owner/repo/issues').items.length, 5);
  for (const value of ['https://github.com', 'https://github.com/orgs/company', 'https://github.com.evil.example/owner/repo']) {
    assert.equal(tools(value).kind, 'url');
  }
});

test('web links disclose only the site name to a search, and local links stay local', () => {
  const link = 'https://docs.example.org/team?view=notes#top';
  const { items } = tools(link);
  assert.equal(items[0].url, link);
  assert.equal(items[1].url, 'https://docs.example.org/');
  assert.equal(new URL(items[2].url).searchParams.get('q'), 'site:docs.example.org');
  for (const host of ['localhost', 'app.local', '192.168.1.2', '[::1]']) {
    const local = tools('http://' + host + ':3000/demo');
    assert.equal(local.kind, 'url');
    assert.deepEqual(local.items.map(item => item.host), [host, host]);
  }
});

test('unsafe links, likely secrets and oversized input produce no shareable URL', () => {
  for (const input of [
    'javascript:alert(1)', 'java\nscript:alert(1)', 'data:text/plain,hello', 'file:///tmp/demo', 'ftp://demo.org',
    'https://', 'https://a:b@demo.org', 'https://demo.org/?%74oken=abc', 'https://demo.org/#access_token=abc',
    'Authorization: Bearer short', 'API_KEY = ABC', '-----BEGIN PRIVATE KEY-----', '密码：test', 'a'.repeat(4001), '语'.repeat(1000),
  ]) {
    const result = tools(input);
    assert.ok(result.warning);
    assert.deepEqual(result.items, []);
  }
});
