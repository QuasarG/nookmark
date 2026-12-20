const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const code = readFileSync(join(__dirname, '../extension/organize-store.js'), 'utf8');
const link = id => ({ id, title: id.toUpperCase(), url: 'https://' + id + '.example/' });
const dir = (id, title, ...children) => ({ id, title, children });
const entry = (id, path = ['Code'], parentId = 'A', rootId = '1') => ({ ...link(id), parentId, rootId, path });
const copy = structuredClone;

function fixture() {
  const a = dir('A', 'Design', ...['a', 'b', 'c', 'd'].map(link));
  const b = dir('B', 'Code', link('x'), link('y'));
  const bar = { ...dir('1', 'Bookmarks Bar', a, b, link('s')), folderType: 'bookmarks-bar' };
  const policy = { ...dir('P', 'Admin', dir('Q', 'Locked', link('r'))), unmodifiable: 'managed' };
  const mobile = { ...dir('3', 'Mobile'), folderType: 'mobile' };
  const root = dir('0', '', bar, dir('2', 'Other Bookmarks'), policy, mobile);
  const lookup = (id, node = root, parent, index) => {
    if (node.id === id) return { node, parent, index };
    for (const [i, child] of (node.children ?? []).entries()) {
      const found = lookup(id, child, node, i);
      if (found) return found;
    }
  };
  const record = id => {
    const { node, parent, index } = lookup(id);
    const { children, ...rest } = node;
    return { ...rest, parentId: parent?.id, index };
  };
  const data = {}, log = [];
  const storage = {
    async get(key) { return { [key]: copy(data[key]) }; },
    async set(values) { Object.assign(data, copy(values)); },
  };
  let count = 0, now = Date.now();
  const api = {
    async getTree() { return copy([root]); },
    async get(id) { return [record(id)]; },
    async getChildren(id) { return lookup(id).node.children.map(node => record(node.id)); },
    async move(id, { parentId, index }) {
      log.push(copy(data.organizerJournal?.pending));
      const target = lookup(parentId).node, source = lookup(id);
      if (index > target.children.length || !source.node.url) throw new Error('Bad operation');
      source.parent.children.splice(source.index, 1);
      target.children.splice(index ?? target.children.length, 0, source.node);
      return record(id);
    },
    async create({ parentId, title }) {
      log.push(copy(data.organizerJournal?.pending));
      const node = dir('added' + ++count, title);
      lookup(parentId).node.children.push(node);
      return record(node.id);
    },
  };
  const locks = [];
  let tail = Promise.resolve();
  const navigator = { locks: { request(key, callback) {
    locks.push(key);
    const task = tail.then(callback);
    tail = task.catch(() => {});
    return task;
  } } };
  const tab = () => runInNewContext(code + '\ncreateOrganizerStore(api, storage)', {
    api, storage, navigator, Date: { now: () => now },
  });
  return { a, b, bar, api, tab, data, storage, log, locks, ids: id => lookup(id).node.children.map(x => x.id),
    advance: ms => { now += ms; } };
}

test('nested destinations, mixed sources and durable undo restore exact sibling order', async () => {
  const { tab, api, log, ids } = fixture();
  const before = await api.getTree();
  const progress = [];
  const result = await tab().apply([entry('c'), entry('a'), entry('x', ['Design'], 'B'), {...entry('s', ['Design'], '1'), oldPath: []}],
    async (done, total) => progress.push([done, total]), 'auto');
  assert.deepEqual(progress, [[1, 4], [2, 4], [3, 4], [4, 4]]);
  assert.equal(result.skipped.length, 0);
  assert.deepEqual(ids('A'), ['b', 'd', 'x', 's']);
  const [batch] = await tab().history();
  assert.equal(batch.id, result.batchId);
  assert.equal(batch.source, 'auto');
  assert.deepEqual(Array.from(batch.moved, item => item.index), [2, 0, 0, 2]);
  assert.deepEqual(copy(batch.moved[0].oldPath), ['Design']);
  assert.equal((await tab().undo(result.batchId)).restored.length, 4);
  assert.deepEqual(await api.getTree(), before);
  assert.equal((await tab().history()).length, 0);
  assert.deepEqual(copy(await tab().undo(result.batchId)), {restored: [], skipped: []});
  assert.deepEqual(log.map(item => item.op), [...Array(4).fill('move'), ...Array(4).fill('undo')]);
});

test('selective undo in arbitrary batches accounts for earlier siblings still away', async () => {
  const { ids, tab } = fixture();
  const { batchId } = await tab().apply(['c', 'a', 'b'].map(id => entry(id)));
  await tab().undo(batchId, ['c']);
  assert.deepEqual(ids('A'), ['c', 'd']);
  assert.equal((await tab().history())[0].moved.length, 2);
  await tab().undo(batchId, new Set(['b']));
  assert.deepEqual(ids('A'), ['b', 'c', 'd']);
  await tab().undo(batchId, 'a');
  assert.deepEqual(ids('A'), ['a', 'b', 'c', 'd']);
});

test('four levels, matching folder reuse, mobile and other roots, no removal on undo', async () => {
  const { tab, api, ids, log } = fixture();
  api.getChildren = undefined; // The plain HTML preview has no getChildren.
  const path = ['Code', 'JS', 'Chrome', 'Docs'];
  const {batchId, moved, created, skipped} = await tab().apply([
    entry('a', path), entry('b', ['code', 'JS', 'Chrome', ' docs ']), entry('c', ['Web'], 'A', '2'),
    entry('d', ['Read'], 'A', '3'),
  ]);
  assert.equal(skipped.length, 0);
  assert.equal(created.length, 5);
  assert.deepEqual(copy(moved[0].path), path);
  assert.deepEqual(ids('added3'), ['a','b']);
  assert.equal(log.filter(row => row.op === 'create').length, 5);
  assert.equal((await tab().undo(batchId)).restored.length, 4);
  assert.deepEqual(ids('added3'), []);
  assert.deepEqual(ids('A'), ['a','b','c','d']);
});

test('rejects managed ancestors, folder moves, renamed sources, invalid and ambiguous paths', async () => {
  const { bar, api, tab, log } = fixture();
  bar.children.push(dir('C', 'Code'));
  const before = await api.getTree();
  const result = await tab().apply([entry('r', ['Z'], 'Q'), entry('a'), entry('b', []),
    entry('c', ['x','y','z','w','v']), entry('d', ['invalid'], 'A', 'P'), entry('A', ['foo'], '1'),
    { ...entry('x', ['bar'], 'B'), oldPath: ['Renamed'] }, entry('y', ['Tools'], 'B', 'A'),
    entry('s', ['Foo', '  '], '1')]);
  assert.equal(result.skipped.length, 9);
  assert.equal(log.length, 0);
  assert.deepEqual(await api.getTree(), before);
});

test('continues after failed items and preserves conflicts during undo', async () => {
  const { a,b,tab,api,ids } = fixture();
  const move = api.move;
  api.move = async (id, dest) => {
    if (id === 'b') throw new Error('denied');
    return move(id, dest);
  };
  const {batchId,moved,skipped} = await tab().apply(['a','b','c','d','d'].map(id => entry(id)), done => {
    if (done === 1) a.children[1].title = 'changed';
    throw new Error('Broken progress UI');
  });
  assert.deepEqual(Array.from(moved, item => item.id), ['a','d']);
  assert.deepEqual(Array.from(skipped, item => item.reason), ['failed','stale','duplicate']);
  b.children[2].url = 'https://changed.example/';
  const result = await tab().undo(batchId);
  assert.deepEqual(Array.from(result.restored, item => item.id), ['d']);
  assert.equal(result.skipped[0].reason, 'stale');
  assert.deepEqual(ids('A'), ['b','c','d']);
  assert.equal((await tab().history())[0].moved.length, 1);
});

test('storage quota failure blocks unjournaled writes, including folder creation', async () => {
  const {storage,tab,log,ids} = fixture();
  const set = storage.set;
  storage.set = async () => { throw new Error('Quota'); };
  const result = await tab().apply([entry('a', ['New']), entry('b')]);
  assert.deepEqual(Array.from(result.skipped, item => item.reason), ['storage','storage']);
  assert.deepEqual(ids('A'), ['a','b','c','d']);
  assert.equal(log.length, 0);
  storage.set = set;
  const {batchId} = await tab().apply([entry('a')]);
  storage.set = async () => { throw new Error('Quota'); };
  assert.equal((await tab().undo(batchId)).skipped[0].reason,'storage');
  assert.deepEqual(ids('B'), ['x','y','a']);
});

test('quota loss between moves leaves the first move recoverable and suppresses all subsequent writes', async () => {
  const {tab, storage, ids, data} = fixture();
  const set = storage.set;
  const result = await tab().apply(['a','b','c'].map(id => entry(id)), done => {
    if (done === 1) storage.set = async () => { throw new Error('Quota'); };
  });
  assert.deepEqual(ids('B'), ['x','y','a']);
  assert.deepEqual(Array.from(result.skipped, s => s.reason), ['storage','storage']);
  assert.equal(data.organizerJournal.pending.row.id, 'a');
  storage.set = set;
  assert.equal((await tab().undo(result.batchId)).restored.length, 1);
  assert.deepEqual(ids('A'), ['a','b','c','d']);
});

test('a renamed ancestor during a batch prevents subsequent moves into the stale path', async () => {
  const {tab,b,ids} = fixture();
  b.children.push(dir('C', 'JavaScript'));
  const result = await tab().apply(['a','b'].map(id => entry(id, ['Code', 'JavaScript'])), done => {
    if (done === 1) b.title = 'Unrelated';
  });
  assert.deepEqual(ids('C'), ['a']);
  assert.equal(result.skipped[0].reason, 'stale');
  const undo = await tab().undo(result.batchId);
  assert.equal(undo.skipped[0].reason, 'stale');
  assert.deepEqual(ids('C'), ['a']);
});

test('recovers an interrupted apply and undo from the last durable checkpoint without replay', async () => {
  const {storage,tab,data,log,ids} = fixture();
  const set = storage.set;
  function interruptFinalCommit() {
    storage.set = async values => {
      if ('organizerHistory' in values) {
        storage.set = set;
        throw new Error('Worker stopped');
      }
      await set(values);
    };
  }
  interruptFinalCommit();
  const {batchId} = await tab().apply([entry('b'), entry('d')]);
  assert.equal(data.organizerJournal.pending.row.id, 'd');
  assert.equal((await tab().history())[0].moved.length, 2);
  assert.equal(log.length, 2);
  interruptFinalCommit();
  await tab().undo(batchId);
  assert.equal(data.organizerJournal.pending.op, 'undo');
  assert.deepEqual(ids('A'), ['a','b','c','d']);
  assert.equal((await tab().history()).length, 0);
  assert.equal(log.length, 4);
});

test('history expires at 30 days and a Web Lock serializes overlapping page and worker batches', async () => {
  const {tab,advance,data,locks} = fixture();
  const day = 86400000;
  const [first,second] = await Promise.all([tab().apply([entry('a')]), tab().apply([entry('a')])]);
  assert.equal(first.moved.length, 1);
  assert.equal(second.skipped[0].reason, 'stale');
  advance(day);
  const latest = await tab().apply([entry('b')]);
  assert.deepEqual(Array.from(await tab().history(), batch => batch.id), [latest.batchId, first.batchId]);
  advance(29 * day);
  assert.deepEqual(Array.from(await tab().history(), batch => batch.id), [latest.batchId]);
  assert.equal(data.organizerHistory.length, 1);
  assert.ok(locks.length >= 5 && locks.every(key => key === 'nookmark-organizer-store'));
});

test('multi-chunk persistence retains all receipts and all created folders', async () => {
  const {a,tab,ids} = fixture();
  const batch = Array.from({length: 68}, (_,i) => entry('id'+i, ['tags', String(Math.floor(i/32))]));
  a.children.push(...batch.map(item => link(item.id)));
  const before = ids('A');
  const result = await tab().apply(batch);
  assert.equal(result.created.length, 4);
  assert.equal(result.moved.length, 68);
  assert.equal((await tab().history())[0].created.length, 4);
  assert.equal((await tab().undo(result.batchId)).restored.length, 68);
  assert.deepEqual(ids('A'), before);
});
