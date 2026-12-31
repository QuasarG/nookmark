const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '../extension/shortcut-memory.js'), 'utf8');
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(label => 'https://' + label + '.example/');
const minute = 60_000;
const week = 7 * 24 * 60 * minute;

function fixture() {
  let now = 2 * week;
  const data = {};
  const store = {
    async get(key) { return { [key]: structuredClone(data[key]) }; },
    async set(changes) { Object.assign(data, structuredClone(changes)); },
  };
  const tab = () => runInNewContext(source + '\ncreateShortcutMemory(store)', { store, URL, Date: { now: () => now } });
  return { tab, data, store, advance: ms => { now += ms; } };
}

test('repeating a sequence across tabs only ranks individual favorites', async () => {
  const { tab, advance } = fixture();
  assert.deepEqual(structuredClone(await tab().read()), { scenes: [], favorites: [] });
  for (const url of [a, b, c]) await tab().remember(url);
  advance(45 * minute);
  for (const url of [a, b, b, c]) await tab().remember([url]);
  assert.deepEqual(structuredClone(await tab().read()), { scenes: [], favorites: [b, a, c] });
});

test('existing repeated batches retain saved scenes and favorites without generating suggestions', async () => {
  const { tab, data } = fixture();
  const scenes = [{ id: 'old', name: 'Keep', urls: [d, c] }];
  data.shortcutMemory = { scenes, events: [
    { at: 2 * week - minute, urls: [a, b] },
    { at: 2 * week, urls: [a, b] },
  ] };
  assert.deepEqual(structuredClone(await tab().read()), { scenes, favorites: [a, b] });
  assert.deepEqual(structuredClone(await tab().remember([b, c, c])), { scenes, favorites: [b, a, c] });
});

test('recent use is bounded and expires independently of saved scenes', async () => {
  const { tab, advance, data } = fixture();
  const m = tab();
  await m.save('Keep', [d, c]);
  await m.remember([a, b]);
  await m.remember([a, b]);
  for (let i = 0; i < 20; i++) await m.remember(Array.from({ length: 8 }, (_, j) => a + j));
  assert.equal(data.shortcutMemory.events.flatMap(event => event.urls).length, 160);
  assert.ok(!(await m.read()).favorites.includes(b));
  advance(week + 1);
  const state = structuredClone(await tab().read());
  assert.deepEqual(state.favorites, []);
  assert.deepEqual(state.scenes[0].urls, [d, c]);
  await m.remember([c]);
  assert.equal(data.shortcutMemory.events.length, 1);
});

test('scene URLs retain their order, query and anchor, identical saves rename in place', async () => {
  const { tab } = fixture();
  const m = tab();
  const urls = [b, a + '?page=2', a + '#docs', 'http://localhost:3000'];
  const { scenes: [first] } = await m.save('  开发  ', [...urls, b]);
  assert.deepEqual(structuredClone(first.urls), urls);
  assert.equal(first.name, '开发');
  await m.save('Work', urls);
  const { scenes } = await tab().save('Reversed', urls.slice().reverse());
  assert.equal(scenes.length, 2);
  assert.equal(scenes[0].id, first.id);
  assert.equal(scenes[0].name, 'Work');
  assert.notEqual(scenes[1].id, first.id);
  const after = await m.forget(first.id);
  assert.deepEqual(structuredClone(after.scenes), [structuredClone(scenes[1])]);
});

test('guarded rename preserves a newer name and accepts a refreshed snapshot', async () => {
  const { tab } = fixture();
  const editor = tab(), other = tab();
  const { scenes: [{ id, name }] } = await editor.save('Original', [a, b]);
  await other.save('Newer', [a, b], { id, name });
  await assert.rejects(editor.save('Stale', [a, b], { id, name }), { name: 'ConflictError' });
  const { scenes: [current] } = await editor.read();
  assert.equal(current.name, 'Newer');
  const result = await editor.save('Accepted', [a, b], current);
  assert.deepEqual(structuredClone(result.scenes), [{ id, name: 'Accepted', urls: [a, b] }]);
});

test('stale rename cannot resurrect a removed scene or rename a new scene with identical links', async () => {
  const { tab } = fixture();
  const editor = tab(), other = tab();
  const { scenes: [original] } = await editor.save('Work', [a, b]);
  await other.forget(original.id);
  await assert.rejects(editor.save('Stale', [a, b], original), { name: 'ConflictError' });
  assert.equal((await editor.read()).scenes.length, 0);
  const { scenes: [replacement] } = await other.save('Work', [a, b]);
  assert.notEqual(replacement.id, original.id);
  await assert.rejects(editor.save('Stale', [a, b], original), { name: 'ConflictError' });
  await assert.rejects(editor.save('Changed order', [b, a], replacement), { name: 'ConflictError' });
  assert.deepEqual(structuredClone((await other.read()).scenes), [structuredClone(replacement)]);
});

test('invalid links, embedded credentials and corrupt persisted entries stay out of the launcher', async () => {
  const { tab, data } = fixture();
  const invalid = ['javascript:void(0)', 'https://user:pwd@host/', 'data:text/html,a', 'file:///tmp/demo',
    'https://', 'https://[', 'https://test.example/\nabc', null, {}, 1];
  data.shortcutMemory = {
    scenes: [null, { id: '1', name: 'OK', urls: [...invalid, a] }, { id: '1', name: 'duplicate', urls: [d] }],
    events: [null, { at: 2 * week, urls: invalid }, { at: 3 * week, urls: [b] }],
  };
  const m = tab();
  assert.deepEqual(structuredClone(await m.remember(invalid)), {
    scenes: [{ id: '1', name: 'OK', urls: [a] }], favorites: [],
  });
  await assert.rejects(m.save('Nothing valid', invalid), { name: 'TypeError' });
  await assert.rejects(m.save('   ', [b]), { name: 'TypeError' });
  assert.deepEqual(structuredClone((await m.remember([...invalid, c])).favorites), [c]);
});

test('rapid opens and saves serialize, and a failed write allows retry', async () => {
  const { tab, store } = fixture();
  const m = tab();
  const set = store.set;
  store.set = async () => { store.set = set; throw new Error('quota'); };
  await assert.rejects(m.save('Retry', [d]), /quota/);
  await Promise.all([m.remember(a), m.save('Retry', [d]), m.remember(b), m.remember(a), m.remember(b)]);
  const saved = structuredClone(await m.read());
  assert.equal(saved.scenes.length, 1);
  assert.deepEqual(saved.favorites, [a, b]);
});

test('length and scene caps reject excess without overwriting an existing scene', async () => {
  const { tab } = fixture();
  const m = tab();
  const urls = Array.from({ length: 9 }, (_, i) => a + i);
  await assert.rejects(m.save('Overflow', urls), { name: 'RangeError' });
  await assert.rejects(m.save('星'.repeat(33), [a]), { name: 'RangeError' });
  for (let i = 0; i < 24; i++) await m.save('Scene ' + i, [b + i]);
  await assert.rejects(m.save('Too many', [d]), { name: 'RangeError' });
  const { scenes } = await m.save('🌟'.repeat(32), [b + 0]);
  assert.equal(scenes.length, 24);
  assert.equal(scenes[0].name, '🌟'.repeat(32));
});
