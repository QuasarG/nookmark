const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../extension/organize-client.js'), 'utf8');
const config = { baseUrl: 'https://gateway.example.org/v1', model: 'demo-model', apiKey: 'mock-private-key', lang: 'zh' };
const bookmark = {
  id: 'local-bookmark-id', title: '色彩搭配', url: 'https://art.example.org:8080/private-path?view=private-value#private-hash',
  parentId: 'local-folder-id', rootId: 'local-root-id', path: ['设计', '配色'], tags: ['界面'],
};
const prediction = {index: 0, path: ['设计', '配色'], confidence: 0.9, reason: '配色指南', tags: ['视觉']};
const reply = content => ({ok: true, json: async () => ({ choices: [{message: {content}}] })});
const plan = items => reply(JSON.stringify({items}));
const expectCode = code => ({code, message:code});

// No real model or network, including for error cases.
function client(respond = () => plan([prediction]), signals = AbortSignal) {
  const calls = [];
  const ctx = vm.createContext({
    URL, AbortSignal: signals,
    fetch: async (url, options) => {
      const call = {url, ...options, body: JSON.parse(options.body)};
      calls.push(call);
      return respond(call);
    },
  });
  vm.runInContext(source, ctx);
  return {calls, ctx, run: async (rows = [bookmark], folders = [], signal, progress) =>
    structuredClone(await ctx.organizerPlan(config, rows, folders, signal, progress))};
}

test('normalizes gateway prefixes and full endpoints while rejecting insecure or ambiguous URLs', () => {
  const {ctx} = client();
  for (const base of ['https://gateway.org', 'https://gateway.org/custom/v1', 'http://localhost:1234/v1', 'http://127.0.0.1:8000']) {
    const expected = base + '/chat/completions';
    for (const input of [base, base+'/', expected, expected+'//']) assert.equal(ctx.organizerEndpoint(input).href, expected);
  }
  for (const base of ['http://gateway.org', 'http://localhost.evil.org', 'http://127.0.1.1', 'http://[::1]',
    'https://user@demo.org', 'https://name:secret@demo.org', 'https://@demo.org', 'https://gateway.org/?', 'https://gateway.org/#',
    'https://gateway.org/?token=secret', 'https://example.org/a b', 'https:///example.org', 'ftp://localhost', 'not a host']) {
    assert.throws(() => ctx.organizerEndpoint(base), expectCode('baseUrl'));
  }
});

test('connection test sends only a fixed greeting, omits ambient credentials and rejects redirects', async () => {
  const {ctx, calls} = client(() => reply('OK'));
  assert.equal(await ctx.organizerTest({...config, bookmarks: [bookmark]}), true);
  const call = calls[0];
  assert.equal(call.method, 'POST');
  assert.equal(call.url, 'https://gateway.example.org/v1/chat/completions');
  assert.equal(call.headers.Authorization, 'Bearer ' + config.apiKey);
  assert.equal(call.credentials, 'omit');
  assert.equal(call.redirect, 'error');
  assert.equal(call.cache, 'no-store');
  assert.equal(call.referrerPolicy, 'no-referrer');
  assert.deepEqual(call.body, {model:config.model, stream:false, messages:[{role:'user',content:'Reply with OK.'}]});
  await ctx.organizerTest({...config, baseUrl:'http://localhost:9090', apiKey:''});
  assert.equal(calls[1].headers.Authorization, undefined);
  await assert.rejects(ctx.organizerTest({...config, apiKey:''}), expectCode('apiKey'));
  await assert.rejects(ctx.organizerTest({...config, apiKey:'a\r\nInjected: field'}), expectCode('apiKey'));
  await assert.rejects(ctx.organizerTest({...config, model:' '}), expectCode('model'));
  assert.equal(calls.length, 2);
  await assert.rejects(client(() => ({...reply('OK'), redirected:true})).run(), expectCode('network'));
});

test('redacts URL details, IDs and embedded secrets, skips private hosts, bounds hints and folder paths', async () => {
  const {ctx, calls, run} = client();
  const blocked = ['http://localhost', 'https://127.0.0.1', 'http://[::1]', 'https://nas.home', 'https://mail.internal',
    'https://app.local.', 'https://user:pass@site.org', 'http://intranet', 'ftp://site.net', 'file:///private', 'javascript:alert(1)'];
  for (const url of blocked) assert.equal(ctx.organizerEligible(url), false);
  assert.equal(ctx.organizerEligible(bookmark.url), true);
  const result = await run([...blocked.map(url => ({url})), bookmark, {
    ...bookmark, id:'another-id', title:'https://site.org/private?token=hidden', tags:['password:abc','API Key: secret','素材'],
  }, {...bookmark, title:'图'.repeat(180), tags:['A','B','C','D','E']}],
  Array.from({length:50}, (_, i) => ['设计', '颜色'+i]));
  const sent = JSON.parse(calls[0].body.messages[1].content);
  assert.deepEqual(sent.bookmarks[0], {index:0,host:'art.example.org',title:bookmark.title,path:bookmark.path,tags:bookmark.tags});
  assert.equal(sent.bookmarks[1].title, '');
  assert.deepEqual(sent.bookmarks[1].tags, ['素材']);
  assert.equal(sent.bookmarks[2].title.length, 96);
  assert.equal(sent.bookmarks[2].tags.length, 4);
  assert.equal(sent.folders.length, 40);
  assert.doesNotMatch(JSON.stringify(calls[0].body), /local-.+-id|private-path|private-value|private-hash|mock-private-key|8080/);
  assert.equal(result[0].id, bookmark.id);
  await run(blocked.map(url => ({url})));
  assert.equal(calls.length, 1);
});

test('batches use local integer indices, reassemble in input order and await progress', async () => {
  const records = Array.from({length:33}, (_, i) => ({...bookmark, id:'id-'+i}));
  const steps = [];
  const {calls, run} = client(call => {
    assert.equal(calls.length, steps.length + 1);
    const rows = JSON.parse(call.body.messages[1].content).bookmarks;
    assert.ok(rows.length <= 16);
    assert.equal(rows[0].index, 0);
    return plan(rows.map(({index}) => ({...prediction, index})).reverse());
  });
  const result = await run(records, [], undefined, async (n,total) => {
    await new Promise(resolve => setImmediate(resolve));
    steps.push([n,total]);
  });
  assert.deepEqual(result.map(r => r.id), records.map(r => r.id));
  assert.deepEqual(result[0], {id:'id-0',path:prediction.path,
    confidence:0.9, reason:prediction.reason, tags:prediction.tags});
  assert.deepEqual(steps, [[16,33],[32,33],[33,33]]);
});

test('carry forward bounded, unique, validated category hints without using them as existing folders or identifiers', async () => {
  const records = Array.from({length: 49}, (_, i) => ({...bookmark, id:'key'+i}));
  const {run, calls} = client(call => {
    const {bookmarks} = JSON.parse(call.body.messages[1].content);
    if (calls.length === 1) return plan([
      prediction,
      {...prediction, index:1, path:['Research', 'UX']},
      {...prediction, index:2, path:['research', 'ＵＸ']},
      {...prediction, index:3, path:['Uncertain'], confidence:0.1},
      {...prediction, index:4, path:['unsafe'], id:'key17'},
    ]);
    return plan(bookmarks.map(({index}) => ({...prediction,index,path:['Batch '+calls.length,'Page '+index]})));
  });
  const result = await run(records, [['设计','配色'], ['设计','配色'], ['API key: secret', 'private']]);
  const batches = calls.map(call => JSON.parse(call.body.messages[1].content));
  assert.deepEqual(batches[0].proposedPaths, []);
  assert.deepEqual(batches[1].proposedPaths, [['Research','UX']]);
  for (const batch of batches) {
    assert.deepEqual(batch.folders, [['设计','配色']]);
    assert.deepEqual(batch.bookmarks[0].path, bookmark.path);
    assert.equal(batch.bookmarks[0].index, 0);
  }
  assert.equal(batches[3].proposedPaths.length,16);
  assert.equal(result.at(-1).id, 'key48');
  assert.ok(result.every(item => item.path[0] !== 'unsafe'));
});

test('only validated model classifications survive. No model-supplied IDs, actions or URLs', async () => {
  for (const invalid of [
    {index:1}, {index:'0'}, {index:-1}, {id:'evil'}, {action:'delete'}, {url:'https://bad.org'},
    {path:['Bookmarks Bar','Design']}, {path:['书签栏']}, {path:['.']}, {path:['a','b','c','d','e']},
    {path:['../evil']}, {path:['<img>']}, {path:['\x00']}, {path:'a'}, {path:[null]}, {confidence:2},
    {confidence:-1}, {confidence:'1'}, {reason:null}, {tags:'design'}, {tags:['https://bad.org']},
  ]) await assert.rejects(client(() => plan([{...prediction,...invalid}])).run(), expectCode('invalidPlan'));
  const {run} = client(() => plan([prediction, prediction, {...prediction,index:2,path:[]}]));
  const result = await run([bookmark, bookmark, {...bookmark,id:'third'}]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id,'third');
  assert.deepEqual(result[0].path, []);
  assert.equal(result[0].confidence,0);
  await assert.rejects(client(() => reply('OK')).run(), expectCode('invalidPlan'));
  const fence = String.fromCharCode(96).repeat(3);
  assert.equal((await client(() => reply(fence + 'json\n' + JSON.stringify({items:[prediction]}) + '\n' + fence)).run()).length, 1);
});

test('sanitized HTTP, network and malformed response errors never echo server contents', async () => {
  for (const [status,code] of [[400,'badRequest'],[401,'auth'],[403,'auth'],[404,'notFound'],[408,'timeout'],[429,'rateLimit'],[503,'server']]) {
    await assert.rejects(client(() => ({ok:false,status, json:async () => {throw Error(config.apiKey);}})).run(), expectCode(code));
  }
  await assert.rejects(client(() => {throw Error(config.apiKey);}).run(), expectCode('network'));
  await assert.rejects(client(() => ({ok:true, json:async () => { throw Error(config.apiKey); }})).run(), expectCode('invalidResponse'));
  await assert.rejects(client(() => reply('   ')).run(), expectCode('invalidResponse'));
});

test('cancellation stops pending requests, deadlines cover slow response decoding, no partial plan on batch failure', async () => {
  const controller = new AbortController();
  const {run,calls} = client(() => { controller.abort(config.apiKey); return new Promise(() => {}); });
  await assert.rejects(run([bookmark],[],controller.signal), {name:'AbortError',message:'aborted'});
  await assert.rejects(run([bookmark],[],controller.signal), {name:'AbortError'});
  assert.equal(calls.length,1);
  const timeout = new AbortController();
  const timed = client(() => ({ok:true, json:async () => { timeout.abort(); return new Promise(() => {}); }}),
    {timeout: ms => {assert.equal(ms,24000); return timeout.signal;}});
  await assert.rejects(timed.run(), expectCode('timeout'));
  const multi = client(() => multi.calls.length === 1 ? plan([prediction]) : {ok:false,status:429});
  await assert.rejects(multi.run(Array(17).fill(bookmark)), expectCode('rateLimit'));
});
