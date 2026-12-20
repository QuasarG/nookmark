const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../extension/monthly.js'), 'utf8');
const load = (globals = {}) => vm.runInNewContext(source +
  '\n({monthlyKey, monthlyCandidates, monthlyClick, monthlyActivity, monthlyDestination})', { URL, ...globals });
const { monthlyKey, monthlyCandidates, monthlyActivity, monthlyDestination } = load();
const day = 86_400_000;
const now = new Date(2026, 11, 19, 9, 30).getTime();
const link = (id, age = 180) => ({ id, title: id, url: 'https://a.example/' + id, dateAdded: now - age * day });
const folder = (id, title, ...children) => ({ id, title, children });
const tree = (...children) => [folder('0', '', { ...folder('1', 'Bar', ...children), folderType: 'bookmarks-bar' })];
const data = { clickCounts: { 'https://active.example/': 3 } };
const ids = result => Array.from(result.rows, row => row.id);

test('monthly review requires evidence and honors age, usage, URL and ancestor protections', () => {
  const nodes = tree(link('direct'), folder('1a', '待清理', link('review')),
    folder('1b', '历史归档', folder('nested', 'Archive child', link('archived'))),
    folder('1c', 'Hidden', link('secret')), { ...folder('1d', 'Managed', link('managed')), managed: true },
    folder('1e', 'Normal', link('old'), link('age', 90), link('click'), link('frequent'), link('pin'),
      link('recent'), link('kept'), { ...link('x'), url: 'javascript:alert(1)' }));
  assert.equal(monthlyCandidates(nodes, {}, now).available, false);
  const result = monthlyCandidates(nodes, {
    hiddenFolderIds: ['1c'], pinnedUrls: [link('pin').url],
    monthlyReview: { kept: { kept: link('kept').url } },
    monthlyLastClicks: { [link('recent').url]: now - 30 * day },
    clickCounts: { [link('click').url]: 2, [link('frequent').url]: 3 },
  }, now);
  assert.deepEqual(ids(result), ['old', 'click']);
  assert.equal(result.rows[0].rootId, '1');
  assert.deepEqual(Array.from(result.rows[0].oldPath), ['Normal']);
});

test('emoji-prefixed roots and protected folders keep their descendants out of monthly review', () => {
  const bar = folder('nonstandard', '🔖 书签栏', link('direct'),
    folder('1a', '🧹 待清理', link('review')),
    folder('1b', '📦 历史归档', folder('nested', '教程', link('archive'))),
    folder('1c', '📂 资料', link('candidate')));
  const result = monthlyCandidates([folder('0', '', bar)], data, now);
  assert.deepEqual(ids(result), ['candidate']);
  assert.deepEqual(Array.from(result.rows[0].oldPath), ['📂 资料']);
});

test('monthly destination reuses aliases, respects per-root decoration and skips ambiguous targets', () => {
  const resolve = (...titles) => monthlyDestination(folder('root', '书签栏',
    ...titles.map((title, i) => folder(String(i), title))), '待清理');
  assert.equal(resolve('资料'), '待清理');
  assert.equal(resolve('📦 历史归档'), '🧹 待清理');
  assert.equal(resolve('📦 历史归档', '待清理'), '待清理');
  assert.equal(resolve('🧹待清理'), '🧹待清理');
  assert.equal(resolve('🗂️ To review'), '🗂️ To review');
  assert.equal(resolve('🧹 待清理', '待清理'), null);
  assert.equal(resolve('待清理', '待清理'), null);
  assert.equal(resolve('To review', '🧹 待清理'), null);
});

test('legacy click dates extend protection for up to 30 days without future or overwritten timestamps', () => {
  const values = monthlyActivity({
    recentClicks: {
      '2026-12-19': { a: 1, b: 1 }, '2026-12-18': { c: 2 }, '2026-12-20': { d: 1 },
      '2026-11-01': { e: 1 }, '2026-11-20': { f: 1 },
    },
    monthlyLastClicks: { a: now - 10, g: now + day },
  }, now);
  assert.deepEqual({ ...values }, {
    a: now - 10, b: now,
    c: new Date(2026, 11, 18, 23, 59, 59, 999).getTime(),
    f: new Date(2026, 10, 20, 23, 59, 59, 999).getTime(),
  });
});

test('same-month keep and URL replacement shrink the frozen batch without filling more slots', () => {
  const folderA = folder('a', 'Folder', ...Array.from({ length: 20 }, (_, i) => link(String(i), 200 - i)));
  const nodes = tree(folderA);
  const { rows } = monthlyCandidates(nodes, data, now);
  assert.equal(rows.length, 10);
  const review = { kept: { '0': rows[0].url }, batch: { month: monthlyKey(now), entries: rows } };
  folderA.children[1].url += '?changed';
  assert.deepEqual(ids(monthlyCandidates(nodes, { ...data, monthlyReview: review }, now)),
    ['2', '3', '4', '5', '6', '7', '8', '9']);
  const next = new Date(2027, 0, 1, 0, 0, 1).getTime();
  assert.equal(monthlyKey(next), '2027-01');
  assert.equal(monthlyCandidates(nodes, { ...data, monthlyReview: review }, next).rows.length, 10);
});

test('failed writes do not block queued clicks and timestamps remain distinct', async () => {
  let fail = true;
  const state = {};
  const local = {
    async get(key) { return { [key]: structuredClone(state[key]) }; },
    async set(values) {
      if (fail) { fail = false; throw new Error('quota'); }
      Object.assign(state, structuredClone(values));
    },
  };
  const { monthlyClick } = load({ chrome: { storage: { local } } });
  await assert.rejects(monthlyClick(link('failed').url), /quota/);
  await Promise.all([monthlyClick(link('a').url), monthlyClick(link('b').url)]);
  assert.deepEqual(Object.keys(state.monthlyLastClicks).sort(), [link('a').url, link('b').url]);
});
