// Who does the driving. Run: node source/tests/browser/tally.test.mjs
import path from 'node:path'; import { chromium, startSite, installBuild, seed, phone, counter, post, layout, basics, notch, clear, DIST, SHOTS } from './kit.mjs';
const C = counter(), ok = C.log, site = await startSite(); await installBuild(site.DB, DIST); const browser = await chromium.launch(), errs = [], S = await seed(site), me = S.me.mem, u = Date.now() - 1000, ch = []; let day = 0;
const rec = (id, o) => { for (const [f, v] of Object.entries(o)) ch.push([id, f, v, u]); }, D = n => new Date(Date.UTC(2029, 0, 1 + n)).toISOString().slice(0, 10);
/* each case has a day of its own, far away from the made-up family's events */
const cases = [], add = (say, want, evs, more) => { const n = day++; evs.forEach((e, i) => { const id = 't' + n + 'x' + i; rec('e_' + id, Object.assign({ who: ['m_al'], sp: 'hockey', kd: 'game', p: 'p_nr', when: { d: D(n * 3), s: '10:00', e: '11:00' } }, e.o, e.at && { when: Object.assign({ d: D(n * 3) }, e.at) })); if (e.d) rec('d_' + id, e.d); }); cases.push([say, want, D(n * 3), D(n * 3 + (more || 0))]); };
const pat = { a: { m: me }, b: { same: 1 } }, rob = { a: { m: 'm_ro' }, b: { same: 1 } }, W = (o, s, e) => ({ s, e });
add('there and back is one drive of 40 min', 'pat 1/40', [{ d: pat }]);
add('two kids, same place, same time: one drive', 'pat 1/40', [{ d: pat }, { o: { who: ['m_sa'] }, at: { s: '10:30', e: '11:30' }, d: pat }]);
add('same place twice in a day: two drives', 'pat 2/80', [{ d: pat }, { at: { s: '18:00', e: '19:00' }, d: pat }]);
add('dropping off and coming back: two drives', 'pat 2/80', [{ d: { a: { m: me }, b: { m: me } } }]);
add('one there, the other home', 'pat 1/40,robin 1/40', [{ d: { a: { m: 'm_ro' }, b: { m: me } } }]);
add('only the way there is covered', 'robin 1/40', [{ d: { a: { m: 'm_ro' }, b: {} } }]);
add('a ride, and the same family with another spelling', 'ride Dana 2', [{ d: { a: { r: 'Dana' }, b: { same: 1 } } }, { at: { s: '18:00', e: '19:00' }, d: { a: { r: 'dana ' }, b: { same: 1 } } }]);
add('nobody written down', 'none 1', [{}]);
add('called off, no drive needed and time away do not count', '', [{ o: { x: true }, d: pat }, { d: { a: { n: 1 } } }, { o: { who: [me], kd: 'away', t: 'Work', p: null } }]);
add('a parent going alone does not count', '', [{ o: { who: [me], kd: 'workout' } }]);
add('a parent going with a kid does', 'pat 1/40', [{ o: { who: [me, 'm_al'] } }]);
add('a tournament with its games: only the games', 'pat 1/40', [{ o: { kd: 'tournament' }, at: { all: true }, d: rob }, { d: pat }]);
add('a tournament without games is one', 'robin 1/40', [{ o: { kd: 'tournament' }, at: { all: true }, d: rob }]);
add('no place: counted, time not known', 'pat 1/0 blank 1', [{ o: { p: null }, d: pat }]);
await post(site, 'sync', { since: 0, changes: ch }, S.key);
try {
  const P = await phone(browser, site, S), p = P.page; await P.synced(); const T = s => p.textContent(s);
  for (const [say, want, a, b] of cases) { const r = await p.evaluate(([a, b]) => { const r = __WG.WG.tally.look(a, b), n = m => __WG.WG.m.get(m).n.toLowerCase(); return r.people.filter(o => o.n).map(o => [n(o.m), o]).sort().map(o => o[0] + ' ' + o[1].n + '/' + o[1].min).join() + r.rides.map(o => 'ride ' + o.r + ' ' + o.n).join() + (r.none ? 'none ' + r.none : '') + (r.blank ? ' blank ' + r.blank : ''); }, [a, b]); ok(r === want, say, r); }
  /* the screen */
  await P.tap('[data-v=drives]'); const before = await p.evaluate(() => JSON.stringify(__WG.WG.m.dump())); await P.tap('#tlGo'); ok(/Last 4 weeks/.test(await T('#tlM [aria-pressed=true]')), 'opens on the last 4 weeks'); await P.tap('#tlM button:nth-child(2)'); let t = await T('#sheetBody'); ok(/Next 2 weeks/.test(await T('#tlM [aria-pressed=true]')) && /still needs? a driver/.test(t) && /Robin/.test(t) && /Pat/.test(t), 'the next 2 weeks, with everyone who can drive', t); await P.tap('#tlX'); ok(!(await p.isVisible('#sheet')), 'Close');
  await p.evaluate(d => { window.__shift = Date.parse(d + 'T12:00:00Z') - Date.now(); }, D(25)); await p.evaluate(() => __WG.WG.tally.open(false)); t = await T('#sheetBody'); const n = await p.evaluate(() => { const T = __WG.WG.t; return __WG.WG.tally.look(T.add(T.today(), -28), T.today(), __WG.WG.m.over); }); ok(n.people[0].n > 1 && new RegExp('Pat' + n.people.find(o => o.m !== 'm_ro').n + ' drives, about').test(t) && /Rides from othersDana2 drives/.test(t) && /had no driver written down/.test(t) && !/1 drives|1 events/.test(t), 'the last 4 weeks, with rides from others', t); await p.screenshot({ path: path.join(SHOTS, 'tally.png') });
  ok(before === await p.evaluate(() => JSON.stringify(__WG.WG.m.dump())), 'looking changes nothing');
  for (const [wd, h] of [[320, 568], [375, 667], [393, 852], [430, 932], [852, 393], [1280, 800]]) for (const [th, tx] of [['light', ''], ['dark', 'xl']]) { await p.setViewportSize({ width: wd, height: h }); await p.evaluate(([a, b]) => { document.documentElement.dataset.theme = a; document.documentElement.dataset.text = b; }, [th, tx]); await notch(p, wd < 1000, wd === 852); await p.evaluate(() => __WG.WG.tally.open(false)); await p.waitForTimeout(150); const r = (await layout(p)).concat(await basics(p), wd < 1000 ? await clear(p, wd === 852) : []); ok(!r.length, wd + ' ' + th + ' ' + tx + ': layout', r); if (wd === 393) await p.screenshot({ path: path.join(SHOTS, 'tally-' + th + '.png') }); }
  await p.evaluate(() => { window.__shift = 864e5 * 9000; }); await p.evaluate(() => __WG.WG.app.closeSheet()); await p.evaluate(() => { __WG.WG.m.all('e').forEach(e => __WG.WG.m.put(e.id, { _del: true })); __WG.WG.tally.open(false); }); ok(/No drives in the last four weeks/.test(await T('#sheetBody')) && !/One drive is/.test(await T('#sheetBody')), 'nothing yet: it says so');
  const K = await phone(browser, site, await S.invite('m_al')); await K.synced(); ok(!(await K.page.locator('[data-v=drives]').count()), 'kids do not have it'); errs.push(...P.errs, ...K.errs);
} catch (e) { ok(false, 'stopped: ' + String(e && e.stack || e).split('\n').slice(0, 8).join(' | ')); }
ok(!errs.length, 'no page errors', errs); await browser.close(); await site.close(); process.exit(C.end());
