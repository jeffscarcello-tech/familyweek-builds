// The same file on the test site's address and on the live one. Run: node source/tests/browser/site.test.mjs
import path from 'node:path'; import { chromium, startSite, installBuild, seed, phone, counter, layout, basics, notch, clear, DIST, SHOTS } from './kit.mjs';
const C = counter(), ok = C.log, site = await startSite(); await installBuild(site.DB, DIST); const browser = await chromium.launch(), port = new URL(site.url).port, s = await seed(site), TXT = 'Test site. The family app is at whosgotwho.shotpulse.app';
const at = name => Object.assign({}, site, { url: 'http://' + name + '.localhost:' + port });   // *.localhost always means this computer
for (const [name, test] of [['whosgotwhotest', true], ['whosgotwho', false]]) {
  for (const [w, h] of [[320, 568], [393, 852], [852, 393], [1280, 800]]) for (const st of [{ theme: 'light' }, { theme: 'dark', text: 'xl' }]) {
    const n = name + ' ' + w + ' ' + st.theme, land = w === 852, desk = w === 1280, P = await phone(browser, at(name), s, { desk, st, ctx: { viewport: { width: w, height: h } } }), p = P.page; await P.synced();
    for (const v of ['today', 'week', 'drives', 'settings']) { await p.evaluate(v => __WG.go(v), v); const t = await p.textContent('#main'); ok(v === 'settings' ? t.includes('Version 1.6' + (test ? ', test site' : ',')) && t.includes('test site') === test : t.includes(TXT) === test, n + ' ' + v + ': ' + (test ? 'says test site' : 'does not')); if (!desk) await notch(p, true, land); const bad = (await layout(p)).concat(await basics(p), desk ? [] : await clear(p, land)); ok(!bad.length, n + ' ' + v + ' layout', bad); if (v === 'today' && test) await p.screenshot({ path: path.join(SHOTS, 'site-' + w + '-' + st.theme + '.png') }); }
    ok(await p.evaluate(() => __WG.reportInfo()).then(r => /test site/.test(JSON.stringify(r)) === test), n + ': a problem report says which site'); ok(!P.errs.length, n + ' no page errors', P.errs); await P.ctx.close();
  }
  const J = await phone(browser, at(name), null); await J.page.waitForSelector('#jnGo'); ok((await J.page.textContent('#app')).includes(TXT) === test, name + ': first page'); ok(!(await layout(J.page)).length, name + ': first page layout'); await J.page.screenshot({ path: path.join(SHOTS, 'site-join-' + name + '.png') }); await J.ctx.close();
}
await browser.close(); await site.close(); process.exit(C.end());
