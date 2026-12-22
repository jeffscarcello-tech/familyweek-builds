// Dates, repeats, leave-by and offline copies, run on the app's own files. Run: node source/tests/model.test.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js');
let fails = 0, n = 0; const ok = (c, name, x) => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c || x === undefined ? '' : '\n     ' + JSON.stringify(x))); };
/* pretend rules with a clock change (2 am on the second Sunday of March and first Sunday of November 2027), in case it ever comes back */
const CHANGES = [[0, -360], [Date.UTC(2027, 2, 14, 8), -300], [Date.UTC(2027, 10, 7, 7), -360]];
function phone(rules) { const c = vm.createContext({ console, crypto, Date, Intl }); c.globalThis = c; if (rules) c.__wgRules = rules; for (const f of ['util', 'time', 'model']) vm.runInContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), c); return c.WG; }
const J = o => JSON.parse(JSON.stringify(o));
{ const { t } = phone(), z = (d, h) => new Date(t.at(d, h)).toISOString().slice(0, 16);
  ok(z('2027-01-09', '18:00') === '2027-01-09T23:00' && z('2027-07-09', '18:00') === '2027-07-09T23:00' && z('2027-03-14', '02:30') === '2027-03-14T07:30', 'Manitoba today: the same time all year, no clock change'); }
let W = phone(CHANGES), { t: T, m: M } = W;

console.log('--- clock');
const at = (d, t) => new Date(T.at(d, t)).toISOString().slice(0, 16);
ok(at('2027-01-09', '18:00') === '2027-01-10T00:00' && at('2027-07-09', '18:00') === '2027-07-09T23:00', 'winter and summer time', [at('2027-01-09', '18:00'), at('2027-07-09', '18:00')]);
ok(at('2027-03-14', '07:00') === '2027-03-14T12:00' && at('2027-03-13', '07:00') === '2027-03-13T13:00', 'the day the clock changes');
ok(T.wall(T.at('2027-03-14', '02:30')).t === '03:30', 'a time that the clock change skips lands just after it', T.wall(T.at('2027-03-14', '02:30')).t);
ok(T.mins(60) === '1 hour' && T.mins(65) === '1 hour 5 min' && T.mins(120) === '2 hours' && T.mins(5) === '5 min', 'plain words for lengths of time');
ok(T.clock('00:05') === '12:05 am' && T.clock('12:00') === '12:00 pm', 'midnight and noon');

console.log('--- leave-by');
M.put('m_a', { n: 'Ann' }); M.put('m_b', { n: 'Bo' }); M.put('p_r', { n: 'Rink', m: 20 }); M.put('p_x', { n: 'No minutes' });
const mk = (o, k) => M.create(Object.assign({ who: ['m_a'], sp: 'hockey', kd: 'practice', p: 'p_r', when: { d: '2027-01-09', s: '18:00' } }, o));
const lv = k => { const t = M.times(M.find(k)); return t.leave ? T.wall(t.leave) : t.why; };
let k = mk(); ok(lv(k).t === '16:55', '18:00 less 45 early less 20 driving is 4:55 pm', lv(k));
ok(lv(mk({ early: 0 })).t === '17:40', 'arrive early can be 0'); ok(lv(mk({ p: 'p_x' })) === 'drive' && lv(mk({ p: null })) === 'place', 'no drive time or no place: no made-up leave time');
ok(lv(mk({ when: { d: '2027-01-09', tbd: true } })) === 'tbd' && lv(mk({ when: { d: '2027-01-09', all: true } })) === 'all', 'TBD and all-day have no leave time');
const nt = lv(mk({ when: { d: '2027-01-09', s: '00:30' } })); ok(nt.d === '2027-01-08' && nt.t === '23:25', 'leaving the night before shows the right day', nt);
ok(lv(mk({ when: { d: '2027-03-14', s: '03:30' }, early: 0 })).t === '03:10' && lv(mk({ when: { d: '2027-03-14', s: '03:10' }, early: 0 })).t === '01:50', 'leave time across the skipped hour', lv(mk({ when: { d: '2027-03-14', s: '03:10' }, early: 0 })));
M.put('s_main', { early: { hockey: 60 } }); ok(lv(k).t === '16:40', 'changing how early for a sport moves its events');

console.log('--- repeats');
W = phone(CHANGES); ({ t: T, m: M } = W); M.put('m_a', { n: 'Ann' }); M.put('m_b', { n: 'Bo' }); M.put('p_r', { n: 'Rink', m: 20 }); M.put('p_q', { n: 'Gym', m: 5 });
const ds = (a = '2027-01-01', b = '2027-12-31') => J(M.between(a, b)).map(x => x.d).sort(), on = d => M.on(d)[0];
k = mk({ when: { d: '2027-03-02', s: '18:00' }, rep: { days: [1], until: '2027-03-30' }, note: 'First night' });
ok(ds().join() === '2027-03-02,2027-03-09,2027-03-16,2027-03-23,2027-03-30', 'weekly until a date', ds());
ok(['2027-03-09', '2027-03-16'].every(d => T.wall(M.times(on(d)).leave).t === '16:55') && M.times(on('2027-03-16')).start - M.times(on('2027-03-09')).start === 7 * 864e5 - 36e5, 'a repeat across the spring clock change stays at 6:00 pm');
const fall = mk({ when: { d: '2027-11-02', s: '18:00' }, rep: { days: [1], until: '2027-11-09' } }); ok(M.times(on('2027-11-09')).start - M.times(on('2027-11-02')).start === 7 * 864e5 + 36e5, 'and across the fall one'); M.remove(on('2027-11-02'), 'all');
ok(on('2027-03-02').note === 'First night' && !on('2027-03-09').note, 'a note belongs to its own date');
M.put('n_' + on('2027-03-16').key, { t: 'Pictures' });
const F = (x, o) => Object.assign({ who: x.who, when: M.pack(x), rep: { days: [T.dow(x.od)], until: '2027-03-30' } }, o);
let x = on('2027-03-09'); M.edit(x, F(x, { when: { d: '2027-03-10', s: '19:00' } }), 'one'); ok(on('2027-03-10') && on('2027-03-10').s === '19:00' && !on('2027-03-09') && on('2027-03-16').s === '18:00', 'change this one: only that date moves');
x = on('2027-03-10'); M.edit(x, F(x, { when: { d: '2027-04-20', s: '19:00' } }), 'one'); ok(M.on('2027-04-20').length === 1 && !on('2027-03-10'), 'a date moved far past the end still shows');
x = on('2027-04-20'); M.edit(x, F(x, { when: { d: '2027-03-09', s: '18:00' } }), 'one');
x = on('2027-03-16'); M.edit(x, F(x, { when: { d: '2027-03-16', s: '17:15' }, p: 'p_q' }), 'later');
ok(on('2027-03-09').s === '18:00' && on('2027-03-16').s === '17:15' && on('2027-03-30').p === 'p_q' && ds().length === 5, 'this and later: earlier dates keep their time', ds());
ok(on('2027-03-16').note === 'Pictures', 'the note stays on its date after this and later');
x = on('2027-03-23'); M.put('n_' + x.key, { t: 'Bring cake' }); M.edit(x, F(x, { rep: { days: [2], until: '2027-03-30' } }), 'all');
ok(on('2027-03-17').note === 'Pictures' && on('2027-03-24').note === 'Bring cake' && on('2027-03-31') && ds().length === 5, 'Tuesdays moved to Wednesdays: notes move along, first and last weeks are kept', J(M.between('2027-03-01', '2027-04-30')).map(x => [x.d, x.note]));
x = on('2027-03-24'); M.edit(x, F(x, { rep: { days: [2, 4], until: '2027-03-31' } }), 'all'); ok(on('2027-03-24').note === 'Bring cake' && on('2027-03-26') && !on('2027-03-26').note, 'adding Fridays leaves the Wednesdays alone');
x = on('2027-03-24'); let nk = M.edit(x, F(x, { who: ['m_b'], rep: { days: [2, 4], until: '2027-03-31' } }), 'later'); ok(M.find(nk).who[0] === 'm_b' && M.find(nk).note === 'Bring cake' && on('2027-03-17').who[0] === 'm_a' && !on('2027-03-31').note, 'different people from here on: notes come along', M.find(nk));
x = on('2027-03-26'); nk = M.edit(x, F(x, { who: ['m_a', 'm_b'], when: M.pack(x) }), 'one'); ok(M.on('2027-03-26').length === 1 && M.find(nk).who.length === 2 && !M.find(nk).rep, 'different people on one date: that date stands alone');
M.callOff(on('2027-03-31'), true); ok(on('2027-03-31').x && !on('2027-03-24').x, 'called off: one date only, still shown');
M.remove(on('2027-03-24'), 'one'); ok(!on('2027-03-24') && on('2027-03-31'), 'delete one date'); M.remove(on('2027-03-16') || on('2027-03-17'), 'later'); ok(on('2027-03-09'), 'delete this and later keeps earlier ones');
const s1 = mk({ when: { d: '2027-05-04', s: '09:00' }, note: 'Keep me' }); M.edit(M.find(s1), { when: { d: '2027-05-04', s: '09:00' }, rep: { days: [0, 1], until: '2027-05-20' } }, 'all');
ok(M.find(s1).note === 'Keep me' && ds('2027-05-01', '2027-05-31').join() === '2027-05-04,2027-05-10,2027-05-11,2027-05-17,2027-05-18', 'a single event made weekly keeps its note', ds('2027-05-01', '2027-05-31'));
const s2 = mk({ when: { d: '2027-07-06', s: '09:00' }, note: 'Stay' }); M.edit(M.find(s2), { when: { d: '2027-07-06', s: '09:00' }, rep: { days: [0], until: '2027-07-20' } }, 'all');
ok(ds('2027-07-01', '2027-07-31').join() === '2027-07-12,2027-07-19' && on('2027-07-12').note === 'Stay', 'a Tuesday event made into Mondays starts the next Monday and keeps its note', [ds('2027-07-01', '2027-07-31'), on('2027-07-12').note]);
mk({ kd: 'tournament', when: { d: '2027-06-04', end: '2027-06-06', all: true } }); ok(M.on('2027-06-06').length === 1 && !M.on('2027-06-07').length, 'a tournament shows on each of its days');
mk({ when: { d: '2027-06-05', s: '08:00' } }); mk({ when: { d: '2027-06-05', tbd: true } }); mk({ when: { d: '2027-06-05', s: '07:00' } }); ok(J(M.on('2027-06-05')).map(x => x.all ? 'all' : x.tbd ? 'tbd' : x.s).join() === 'all,tbd,07:00,08:00', 'order of a day: all-day, TBD, then by time');

console.log('--- two phones, one offline');
const store = {}; let seq = 0; const srv = P => { const l = P.m.outbox(999); l.forEach(c => { const id = c[0] + '|' + c[1], o = store[id]; if (!o || c[3] > o.u) store[id] = { c, u: c[3], s: ++seq }; }); P.m.sent(l); P.m.take(J(Object.values(store)).map(o => [o.c[0], o.c[1], o.c[2], o.u, 'x']), true); };
const A = phone(), B = phone(); A.m.put('m_a', { n: 'Ann' }); A.m.put('p_r', { n: 'Rink', m: 20 }); k = A.m.create({ who: ['m_a'], sp: 'hockey', kd: 'game', when: { d: '2027-01-09', s: '18:00' } }); srv(A); srv(B);
B.m.edit(B.m.find(k), { when: { d: '2027-01-10', s: '10:00' } }, 'one'); A.m.edit(A.m.find(k), { p: 'p_r', note: 'Snacks', when: { d: '2027-01-09', s: '18:00' } }, 'one');
ok(B.m.waiting() === 1 && B.m.find(k).s === '10:00', 'the offline phone shows its own edit and counts it as waiting', B.m.outbox(9)); srv(A); B.m.load(J(B.m.save())); srv(B); srv(A);
ok(['s', 'd', 'p', 'note'].every(f => A.m.find(k)[f] === B.m.find(k)[f]) && A.m.find(k).s === '10:00' && A.m.find(k).p === 'p_r' && A.m.find(k).note === 'Snacks', 'both changes survive on both phones, also after closing the app', [A.m.find(k), B.m.find(k)]);
console.log('\n' + (n - fails) + ' of ' + n + ' passed'); process.exit(fails ? 1 : 0);
