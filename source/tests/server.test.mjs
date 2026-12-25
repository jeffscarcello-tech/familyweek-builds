// The real loader and updater against a stand-in database. Run: node source/tests/server.test.mjs
import { startSite, load, makeD1, fakeGithub } from './harness.mjs';
let fails = 0, n = 0; const ok = (c, name, x) => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c || x === undefined ? '' : '\n     ' + JSON.stringify(x))); };
const site = await startSite();
const call = async (op, body, key, ip, s = site) => { const r = await fetch(s.url + '/api/' + op, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-test-ip': ip || '9.9.9.9', ...(key ? { 'X-WG-Key': key } : {}) }, body: JSON.stringify(body || {}) }); const j = await r.json(); j._ = r.status; return j; };
let T = Date.now() - 1e6; const ch = (id, o, u) => Object.entries(o).map(([f, v]) => [id, f, v, u || ++T]);
const sync = (key, changes, since) => call('sync', { since: since || 0, changes: changes || [] }, key);
const val = (r, id, f) => { const x = r.rows.find(x => x[0] === id && x[1] === f); return x && x[2]; };

console.log('--- joining');
ok((await call('sync', {}))._ === 401, 'no key: nothing is given out');
ok((await call('join', { code: 'WRONG234' }, null, '1.0.0.1')).error === 'code', 'a wrong code is refused');
ok((await call('join', { code: 'setup-234' })).error === 'name', 'the setup code asks for a name first');
const A = await call('join', { code: 'setup 234', name: '<Alex>', device: 'iPhone' }); ok(A.ok && A.key.length === 40, 'the setup code connects the first phone', A);
ok((await call('join', { code: 'SETUP234', name: 'Eve' }, null, '1.0.0.2')).error === 'code', 'the setup code works once');
let r = await sync(A.key); ok(r.me.role === 'parent' && val(r, A.me.mem, 'n') === 'Alex', 'the first person is a parent', r);
await sync(A.key, [...ch('m_kid1', { n: 'Kid One', role: 'kid' }), ...ch('m_kid2', { n: 'Kid Two', role: 'kid' }), ...ch('m_par2', { n: 'Bo', role: 'parent' })]);
const inv = async m => (await call('invite', { mem: m }, A.key)).code;
const c1 = await inv('m_kid1'); ok(/^[A-HJKMNP-Z2-9]{8}$/.test(c1), 'invite code has 8 clear characters', c1);
ok(!JSON.stringify(site.DB._db.prepare('SELECT * FROM invite').all()).includes(c1) && !JSON.stringify(site.DB._db.prepare('SELECT * FROM phone').all()).includes(A.key), 'codes and phone keys are not stored readable');
const K = await call('join', { code: c1.toLowerCase() }); ok(K.ok, 'a kid joins with the code only');
ok((await call('join', { code: c1 }, null, '1.0.0.3')).error === 'code', 'an invite code works once');
const c2 = await inv('m_par2'); site.DB._db.prepare('UPDATE invite SET exp = 5 WHERE used = 0').run(); ok(/expired/.test((await call('join', { code: c2 }, null, '1.0.0.3')).message), 'an old code has expired');
const B = await call('join', { code: await inv('m_par2') }); ok(B.ok, 'a second parent joins');
ok((await call('invite', { mem: 'm_nobody' }, A.key)).error === 'person', 'no code for someone who is not in the family');
for (let i = 0; i < 10; i++) await call('join', { code: 'AAAAAAA' + (i % 8 + 2) }, null, '1.0.0.4');
ok((await call('join', { code: 'AAAAAAA2' }, null, '1.0.0.4'))._ === 429 && (await call('join', { code: 'AAAAAAA2' }, null, '1.0.0.5'))._ === 400, '10 wrong codes lock that network only');

console.log('--- each field on its own');
const when = { d: '2027-01-09', s: '10:00' };
await sync(A.key, [...ch('p_rink', { n: 'Rink', m: 20 }), ...ch('p_lake', { n: 'Lake', m: 9 }), ...ch('e_one', { who: ['m_kid1'], sp: 'hockey', when, p: 'p_rink' }), ...ch('e_two', { who: ['m_kid2'], sp: 'rowing', when, p: 'p_lake' }), ...ch('n_one', { t: 'Bring white jersey' }), ...ch('n_two', { t: 'Secret two' })]);
const t0 = Date.now() - 5000;
await sync(B.key, ch('e_one', { when: { d: '2027-01-09', s: '11:15' } }, t0 + 100));       // B was online and moved the time
await sync(A.key, ch('e_one', { p: 'p_lake', when: { d: '2027-01-09', s: '9:99' } }, t0));   // A was offline: older time, new place
r = await sync(B.key); ok(val(r, 'e_one', 'when').s === '11:15' && val(r, 'e_one', 'p') === 'p_lake', 'offline phone: its place is kept and the newer time wins');
ok(val(r, 'n_one', 't') === 'Bring white jersey', 'the note is untouched by a moved time');
const top = r.top; await sync(A.key, ch('e_one', { p: 'p_lake' }, t0)); ok((await sync(B.key, [], top)).rows.length === 0, 'sending the same edit twice changes nothing');
await sync(A.key, [['e_one', 't', 'Fast clock', Date.now() + 9e8]]); await new Promise(z => setTimeout(z, 20)); r = await sync(B.key); ok(r.rows.find(x => x[0] === 'e_one' && x[1] === 't')[3] <= Date.now() + 5000, 'a phone with a fast clock cannot win for ever');
r = await sync(A.key, [['e_one', 'evil', 1, t0], ['x_one', 'n', 1, t0], ['e_one', 't', 'x'.repeat(5000), t0], 'junk', null]); ok(r.refused === 5, 'unknown fields, kinds and huge values are refused', r.refused);
r = await sync(A.key, ch(A.me.mem, { role: 'kid', _del: true })); ok(r.refused === 2 && r.me.role === 'parent', 'a parent cannot lock themselves out');
ok((await sync(A.key, [], 1e9)).full === true, 'a phone that is ahead of the server starts over');

console.log('--- what a kid can get');
r = await sync(K.key); const text = JSON.stringify(r.rows);
ok(r.full && r.me.role === 'kid' && val(r, 'e_one', 'when') && val(r, 'n_one', 't'), 'a kid gets their own event and note');
ok(!/e_two|n_two|Secret two/.test(text), 'a kid is not sent a sibling event or its note');
await sync(A.key, ch('e_one', { p: 'p_rink' }, Date.now())); r = await sync(K.key); ok(val(r, 'p_rink', 'n') && !val(r, 'p_lake', 'n'), 'a kid gets only the places of their own events');
await sync(A.key, [...ch('d_one', { with: { n: ['Jo'], m: 5 }, withs: [] }, Date.now()), ...ch('d_two', { with: { n: ['Secret friend'], m: 5 } }, Date.now())]); r = await sync(K.key); ok(val(r, 'd_one', 'with').m === 5 && !/Secret friend/.test(JSON.stringify(r)), 'who comes along: kept, and a kid only sees it on their own events'); r = await sync(K.key, ch('d_one', { with: { n: [], m: 0 } }, Date.now())); ok(r.refused === 1, 'and cannot change it');
r = await sync(K.key, ch('e_one', { t: 'Hacked' }, Date.now())); ok(r.refused === 1 && val(r, 'e_one', 't') !== 'Hacked', 'a kid cannot change events');
for (const op of ['invite', 'phones', 'remove-phone']) ok((await call(op, { mem: 'm_kid1', id: A.me.id }, K.key))._ === 403, 'a kid cannot use ' + op);
await sync(A.key, [...ch('e_ser1', { who: ['m_kid2'], when: { d: '2027-01-04', s: '18:00' }, rep: { days: { a: 0 }, until: '2027-01-31' }, root: 'ser' }), ...ch('e_ser2', { who: ['m_kid1'], when: { d: '2027-02-01', s: '18:00' }, rep: { days: { a: 0 } }, root: 'ser' }), ...ch('o_ser_20270111_a', { x: true }), ...ch('o_ser_20270208_a', { x: true })]);
r = await sync(K.key); ok(!val(r, 'e_ser1', 'when') && !val(r, 'o_ser_20270111_a', 'x') && val(r, 'o_ser_20270208_a', 'x'), 'one repeat split between two kids: each gets only their own weeks');
{ /* drivers and packing */ const t = Date.now(), tk = (k, w, i, v, u) => ['k_' + k, w + '.' + i, v, u || Date.now()];
  await sync(A.key, [...ch('d_one', { a: { m: A.me.mem } }, t), ...ch('d_two', { a: { r: 'Secret ride' } }, t), ...ch('i_tape', { sp: 'hockey', t: 'Tape' }, t), ...ch('i_cake', { k: 'one', t: 'Cake' }, t), ...ch('i_hid', { k: 'two', t: 'Hidden thing' }, t), tk('one', 'm_kid2', 'i_tape', true), tk('two', 'm_kid2', 'i_tape', true)]);
  let q = await sync(K.key); const s = JSON.stringify(q.rows); ok(val(q, 'd_one', 'a').m === A.me.mem && val(q, 'i_tape', 't') && val(q, 'i_cake', 't'), 'a kid gets their driver, the lists and their extras'); ok(!/Secret ride|Hidden thing|d_two|k_two|m_kid2\.i_/.test(s), 'but no sibling driver, extras or ticks');
  q = await sync(K.key, [tk('one', 'm_kid1', 'i_tape', true)]); ok(q.refused === 0 && val(q, 'k_one', 'm_kid1.i_tape') === true, 'a kid ticks their own packing');
  q = await sync(K.key, [tk('one', 'm_kid2', 'i_tape', false), tk('two', 'm_kid1', 'i_tape', true), tk('ser_20270111_a', 'm_kid1', 'i_tape', true), tk('one', 'm_kid1', 'i_tape', 'text'), ...ch('d_one', { a: { m: 'm_kid1' } }, Date.now()), ...ch('i_new', { sp: 'hockey', t: 'x' }, Date.now()), ['k_one', '_del', true, Date.now()]]); ok(q.refused === 8, 'and nothing else: not a sibling\'s, not another event, not a driver, not a list', q.refused);
  q = await sync(A.key); ok(val(q, 'k_one', 'm_kid2.i_tape') === true && val(q, 'k_one', 'm_kid1.i_tape') === true && val(q, 'd_one', 'a').m === A.me.mem, 'the parent sees both kids\' ticks, unharmed');
  q = await sync(A.key, [['k_one', 'x', true, Date.now()], ['k_one', 'm_a.i_b.c', true, Date.now()], ['d_one', 'when', 1, Date.now()]]); ok(q.refused === 3, 'odd fields are refused'); }
await sync(A.key, ch('e_one', { who: ['m_kid2'] }, Date.now() + 1)); r = await sync(K.key, [], r.top); ok(r.full && !val(r, 'e_one', 'when'), 'taken off an event: it leaves the kid phone on the next check');
ok((await sync(K.key, [], r.top)).rows.length === 0, 'nothing new: nothing is sent');

console.log('--- phones');
r = await call('phones', {}, A.key); ok(r.phones.length === 3 && !/keyhash/.test(JSON.stringify(r)), 'the list shows 3 phones and no keys', r.phones);
const loose = (await call('invite', { mem: 'm_par2' }, B.key)).code, fl = await call('feed-make', {}, B.key), cal = async () => (await fetch(site.url + new URL(fl.url).pathname)).status, plist = await call('phones', {}, A.key);
ok(plist.phones.find(p => p.id === B.me.id).link === true && plist.phones.find(p => p.id === A.me.id).link === false && !JSON.stringify(plist).includes(new URL(fl.url).pathname.slice(5, 45)), 'the phone list says who has a calendar link, never the link');
const B2 = await call('join', { code: (await call('invite', { mem: 'm_par2' }, A.key)).code }, null, '1.0.0.8'); await call('remove-phone', { id: B2.me.id }, A.key); ok(await cal() === 200, 'removing an old phone keeps the link unless asked');
const loose2 = (await call('invite', { mem: 'm_par2' }, B.key)).code; await call('remove-phone', { id: B.me.id, link: true }, A.key); ok((await call('join', { code: loose }, null, '1.0.0.9')).error === 'code' && (await call('join', { code: loose2 }, null, '1.0.0.9')).error === 'code', 'codes made on a lost phone do not let it back in'); ok(await cal() === 404, 'and its calendar link stops when asked');
 r = await sync(B.key); ok(r._ === 401 && r.error === 'removed', 'a removed phone gets nothing');
for (let i = 0; i < 30; i++) await sync(B.key); ok((await sync(A.key)).ok, 'a removed phone that keeps asking does not lock out the family Wi-Fi');
await sync(A.key, ch('m_kid1', { _del: true }, Date.now())); ok((await sync(K.key)).error === 'removed', 'removing a person removes their phone');
await call('leave', {}, A.key); ok((await sync(A.key)).error === 'removed', 'a phone can disconnect itself');
site.env.SETUP_CODE = 'NEWSETUP99'; const A2 = await call('join', { code: 'NEWSETUP99', name: 'alex' }); ok(A2.ok && A2.me.mem === A.me.mem, 'every parent phone lost: a new setup code reconnects the same person');

console.log('--- public pages');
for (const p of ['/', '/api/health', '/admin', '/robots.txt', '/calendar.ics', '/api/sync']) { const q = await fetch(site.url + p), t = await q.text(); ok(!/Kid|Rink|Alex|jersey/.test(t) && /noindex/.test(q.headers.get('x-robots-tag') || ''), 'nothing about the family at ' + p); }
let fd = new FormData(); fd.append('pw', 'nope'); ok(/Wrong/.test(await (await fetch(site.url + '/admin', { method: 'POST', body: fd })).text()), 'the install page needs the password');

console.log('--- updater');
const up = await load('updater.js'), DB = makeD1(), mk = (o = {}) => JSON.stringify({ app: 'whosgotwho', build: 'b-1', html: 'x'.repeat(120000), sw: 's', manifest: 'm', icon_svg: 'i', i192: 'a', i512: 'a', apple: 'a', ...o });
const run = async files => { const un = fakeGithub(files), w = []; await up.scheduled({}, { TEST_DB: DB }, { waitUntil: p => w.push(p) }); await Promise.all(w); un(); return JSON.parse(DB._db.prepare("SELECT v FROM appmeta WHERE k = 'ghlast'").get().v).r; };
ok(await run({}) === 'nothing_to_install', 'empty repo: nothing to install');
ok(await run({ 'test/build.txt': 'b-1\n', 'test/app.json': mk({ app: 'crankpulse' }) }) === 'wrong_app', "another app's file is refused");
ok(await run({ 'test/build.txt': 'b-1\n', 'test/app.json': mk() }) === 'installed b-1' && await run({ 'test/build.txt': 'b-1\n', 'test/app.json': mk() }) === 'up_to_date', 'a build installs once');
const hk = await up.fetch(new Request('https://x/hook', { method: 'POST', body: '{}', headers: { 'X-Hub-Signature-256': 'sha256=bad' } }), { HOOK_SECRET: 'z', TEST_DB: DB }, { waitUntil() {} }); ok(hk.status === 401, 'a hook without the right signature is refused');
{ const { default: L } = await import('../workers/loader.js'), E = { DB }, g = h => L.fetch(new Request('https://x/', { headers: h || {} }), E), r = await g(), r2 = await g({ 'If-None-Match': r.headers.get('ETag') });
  ok(r.status === 200 && r2.status === 304 && [r, r2].every(x => /no-transform/.test(x.headers.get('Cache-Control')) && /no-cache/.test(x.headers.get('Cache-Control'))), 'the page tells Cloudflare to add nothing to it (seen on the real site)', [r.status, r2.status, r.headers.get('Cache-Control')]); }
await site.close(); console.log('\n' + (n - fails) + ' of ' + n + ' passed'); process.exit(fails ? 1 : 0);
