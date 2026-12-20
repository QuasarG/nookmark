const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');

// Exercise the actual worker, planner, snapshots and undo store on a synthetic tree.
// No Chrome profile is used and the VM has only an in-memory fake transport.
function worker() {
  const root = { id: '0', title: '', children: [] };
  const nodes = new Map([['0', root]]);
  let clock = 100000, sequence = 0, alarm, scope;
  const requests = [], locks = new Map();
  const settings = { automatic: true, baseUrl: 'https://model.example/v1', model: 'test', apiKey: 'private-key' };
  const db = { organizerSettings: settings };
  const local = {
    get: async key => structuredClone({ [key]: db[key] }),
    set: async obj => Object.assign(db, structuredClone(obj)),
  };
  function add(parentId, title, url) {
    const node = { id: String(++sequence), parentId, title, ...(url ? { url } : { children: [] }) };
    nodes.set(node.id, node);
    nodes.get(parentId).children.push(node);
    return node;
  }
  const bar = add('0', 'Bookmarks Bar'), other = add('0', 'Other Bookmarks');
  const events = {};
  const event = name => ({ addListener(fn) { events[name] = fn; } });
  const api = {
    onCreated: event('created'), onChanged: event('edit'), onMoved: event('moved'), onRemoved: event('removed'),
    onImportBegan: event('importing'), onImportEnded: event('imported'),
    getTree: async () => structuredClone([root]),
    get: async id => structuredClone([nodes.get(id)]),
    create: async details => {
      const folder = add(details.parentId, details.title);
      await events.created(folder.id, folder);
      return structuredClone(folder);
    },
    move: async (id, { parentId, index }) => {
      const node = nodes.get(id);
      const from = nodes.get(node.parentId), to = nodes.get(parentId);
      from.children.splice(from.children.indexOf(node), 1);
      to.children.splice(index ?? to.children.length, 0, node);
      node.parentId = parentId;
      await events.moved(id);
      return structuredClone(node);
    },
  };
  async function lock(key, options, fn) {
    const previous = locks.get(key);
    if (previous && options.ifAvailable) return fn(null);
    let release;
    const done = new Promise(resolve => { release = resolve; });
    locks.set(key, done);
    try { await previous; return await (fn || options)({ name: key }); }
    finally { release(); if (locks.get(key) === done) locks.delete(key); }
  }
  function script(file) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../extension', file), 'utf8'), scope, { filename: file });
  }
  function restart() {
    scope = vm.createContext({
      importScripts: (...files) => files.forEach(script), URL, AbortController, AbortSignal, TextEncoder, crypto: webcrypto,
      navigator: { locks: { request: lock } }, Date: { now: () => clock },
      chrome: {
        storage: { local, onChanged: event('settings') }, bookmarks: api,
        permissions: { contains: async () => true, onRemoved: event('revoked') },
        runtime: { id: 'test', onMessage: event('message'), onInstalled: event('installed'), onStartup: event('startup') },
        alarms: { onAlarm: event('tick'), get: async () => alarm,
          create: async (name, { when }) => { alarm = { name, scheduledTime: when }; } },
      },
      fetch: async (endpoint, options) => {
        assert.equal(endpoint, 'https://model.example/v1/chat/completions');
        const payload = JSON.parse(JSON.parse(options.body).messages[1].content);
        requests.push(payload);
        await events.respond?.(options.signal);
        const items = payload.bookmarks.map(({ title }, index) => ({
          index, path: title === 'unknown' ? [] : ['Development', 'Docs'],
          confidence: title === 'review' ? .89 : .90, reason: 'test', tags: ['web'],
        }));
        return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ items }) } }] }) };
      },
    });
    script('organize-background.js');
  }
  restart();
  return {
    bar, other, nodes, db, events, requests, settings, add, restart,
    async create(title, parent = bar, url = 'https://www.example.org/doc?secret=not-public') {
      const item = add(parent.id, title, url);
      await events.created(item.id, item);
      return item;
    },
    advance(ms = 30000) { clock += ms; },
    async fire() {
      assert.ok(alarm && clock >= alarm.scheduledTime);
      const pending = alarm;
      alarm = undefined;
      await events.tick(pending);
    },
    send(message = { type: 'organizer:process' }) {
      return new Promise(resolve => {
        assert.equal(events.message(message, { id: 'test' }, result => resolve(result.ok)), true);
      });
    },
    undo: id => scope.createOrganizerStore(api, local).undo(id),
  };
}

test('automatic classification waits, survives restart, moves into nested folders and supports undo', async () => {
  const b = worker();
  const record = await b.create('Developer docs');
  assert.doesNotMatch(JSON.stringify(b.db.organizerPending), /private-key|not-public|Developer docs|example/);
  b.advance(29000);
  assert.ok(await b.send());
  assert.equal(b.requests.length, 0);
  b.restart();
  b.advance(1000);
  await Promise.all([b.fire(), b.send(), b.send()]);
  assert.equal(b.requests.length, 1);
  assert.doesNotMatch(JSON.stringify(b.requests), /not-public/);
  const [entry] = b.db.organizerInbox;
  assert.equal(entry.kind, 'auto');
  assert.equal(b.nodes.get(record.parentId).title, 'Docs');
  assert.equal(b.db.organizerPending.jobs.length, 0);
  assert.equal(b.db.organizerHistory[0].source, 'auto');
  assert.equal((await b.undo(entry.batchId)).restored.length, 1);
  assert.equal(record.parentId, b.bar.id);
});

test('deletion undo cannot trigger automatic filing regardless of event ordering', async () => {
  const b = worker();
  const first = await b.create('Restored A');
  assert.ok(await b.send({ type: 'organizer:restored', id: first.id }));
  const second = b.add(b.bar.id, 'Restored B', 'https://second.example/');
  assert.ok(await b.send({ type: 'organizer:restored', id: second.id }));
  b.restart();
  await b.events.created(second.id, second);
  b.advance();
  await b.send();
  assert.equal(b.requests.length, 0);
  assert.equal(b.db.organizerPending.jobs.length, 0);
});

test('isolates roots and keeps unknown and low-confidence predictions for individual review', async () => {
  const b = worker();
  b.add(b.bar.id, 'Bookmarks only');
  b.add(b.other.id, 'Other only');
  const x = await b.create('review'), y = await b.create('unknown');
  await b.create('Developer docs', b.other);
  b.advance();
  await b.send();
  assert.deepEqual(b.requests.map(req => req.folders), [[['Bookmarks only']], [['Other only']]]);
  const review = b.db.organizerInbox.find(note => note.kind === 'review');
  assert.deepEqual(review.records.map(item => item.suggested), [['Development', 'Docs'], []]);
  assert.equal(x.parentId, b.bar.id);
  assert.equal(y.parentId, b.bar.id);
  await b.send({ type: 'organizer:dismiss', keys: [review.key], ids: [x.id] });
  assert.deepEqual(b.db.organizerInbox.find(note => note.key === review.key).records.map(r => r.id), [y.id]);
  await b.send({ type: 'organizer:dismiss', keys: [review.key] });
  assert.deepEqual(b.db.organizerInbox.map(note => note.kind), ['auto']);
});

test('ignores disabled automation, imports, rapid bursts, managed nodes, internal sites and edits', async () => {
  const b = worker();
  b.settings.automatic = false;
  await b.create('disabled');
  b.settings.automatic = true;
  await b.events.importing();
  await b.create('import');
  b.restart();
  await b.create('import after worker restart');
  await b.events.imported();
  await Promise.all(Array.from({ length: 9 }, (_, i) => b.create('bulk' + i)));
  b.advance(31000);
  const managed = b.add(b.bar.id, 'Protected');
  managed.unmodifiable = 'managed';
  await b.create('managed child', managed);
  await b.create('private', b.bar, 'https://127.0.0.1/private');
  const synced = b.add(b.bar.id, 'synced', 'https://www.example.org/');
  await b.events.created(synced.id, { ...synced, dateAdded: 1 });
  for (const name of ['moved', 'removed', 'edit']) await b.events[name]((await b.create(name)).id);
  b.advance();
  await b.send();
  assert.equal(b.requests.length, 0);
});

test('unchanged destinations are skipped, and settings changes or permission loss clear the queue', async () => {
  const b = worker();
  const docs = b.add(b.add(b.bar.id, 'Development').id, 'Docs');
  await b.create('already filed', docs);
  b.advance();
  await b.send();
  assert.equal(b.requests.length, 1);
  assert.equal(b.db.organizerInbox, undefined);
  await b.create('first');
  await b.events.revoked();
  b.advance();
  await b.send();
  await b.create('second');
  b.settings.model = 'different-model';
  b.advance();
  await b.send();
  assert.equal(b.requests.length, 1);
  assert.equal(b.db.organizerPending.jobs.length, 0);
});

test('changing a record during the request or disabling the provider prevents stale writes', async () => {
  const b = worker();
  const row = await b.create('original');
  b.events.respond = () => { row.title = 'changed elsewhere'; };
  b.advance();
  await b.send();
  assert.equal(row.parentId, b.bar.id);
  const second = await b.create('more');
  b.events.respond = async signal => {
    b.settings.automatic = false;
    await b.events.settings({ organizerSettings: {} }, 'local');
    assert.ok(signal.aborted);
  };
  b.advance();
  await b.send();
  b.settings.automatic = true;
  b.advance(300000);
  await b.send();
  assert.equal(b.requests.length, 2);
  assert.equal(b.db.organizerPending.jobs.length, 0);
  assert.equal(second.parentId, b.bar.id);
});

test('retries are alarm-backed, bounded and do not expose provider errors', async () => {
  const b = worker();
  await b.create('temporary failure');
  b.events.respond = () => { throw new Error('confidential failure'); };
  for (const wait of [30000, 60000, 120000]) {
    b.advance(wait);
    await b.fire();
  }
  b.advance(300000);
  await b.send();
  assert.equal(b.requests.length, 3);
  assert.equal(b.db.organizerPending.jobs.length, 0);
  assert.equal(b.db.organizerInbox[0].kind, 'error');
  assert.doesNotMatch(JSON.stringify(b.db.organizerInbox), /confidential/);
});
