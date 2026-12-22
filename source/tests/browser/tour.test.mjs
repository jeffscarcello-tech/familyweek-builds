// Every screen and pop-up, at 375, 393 and 430 px both ways and 1280 px, light and dark, with a fake notch and home bar, with
// long names, an empty family, lots of events and Largest text. Checks layout, tap sizes, button names and contrast.
// Run: node source/tests/browser/tour.test.mjs [plain|long|xl|none|lots|kid]   (all kinds run side by side)
import fs from 'node:fs'; import path from 'node:path'; import { chromium, startSite, installBuild, phone, seed, counter, layout, notch, clear, basics, DIST, SHOTS } from './kit.mjs';
const C = counter(), ok = C.log; C.quiet = true; const browser = await chromium.launch(), kinds = process.argv[2] ? [process.argv[2]] : ['plain', 'long', 'xl', 'none', 'lots', 'kid'];
const VIEWS = [['375p', 375, 667], ['393p', 393, 852], ['430p', 430, 932], ['375l', 667, 375], ['393l', 852, 393], ['430l', 932, 430], ['1280', 1280, 800]], dir = path.join(SHOTS, 'tour'); fs.mkdirSync(dir, { recursive: true });
async function run(kind) {
  const site = await startSite(); await installBuild(site.DB, DIST); const s = await seed(site, kind === 'xl' ? 'long' : kind), who = kind === 'kid' ? await s.invite('m_ki') : s, st = kind === 'xl' ? { text: 'xl' } : {}, P = await phone(browser, site, who, { st }), { page, tap } = P; let n = 0;
  async function look(name) {
    n++; const wide = kind === 'plain' || kind === 'long';
    for (const th of ['light', 'dark']) { await page.evaluate(t => { document.documentElement.dataset.theme = t; }, th);
      for (const [v, w, h] of VIEWS) { if (th === 'dark' && v !== '393p') continue; if (!wide && !['375p', '393p', '375l'].includes(v)) continue;
        await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => document.querySelector('#sheet').style.display !== 'flex' && __WG.WG.app.view() && document.querySelectorAll('#main .big').forEach(e => { e.style.fontSize = ''; })); await page.waitForTimeout(30); const land = w > h && w < 1000, at = kind + ', ' + name + ' ' + v + ' ' + th; let r = await layout(page); ok(!r.length, at, r);
        if (w < 1000) { await notch(page, true, land); r = (await layout(page)).concat(await clear(page, land)); ok(!r.length, at + ', notch', r); await notch(page, false); }
        if (v === '393p') { r = await basics(page); ok(!r.length, at + ', basics', r); } if (v === '393p' || (v === '375l' && th === 'light') || (v === '1280' && kind === 'plain')) await page.screenshot({ path: path.join(dir, kind + '-' + String(n).padStart(2, '0') + '-' + v + '-' + th + '.png') }); } }
    await page.setViewportSize({ width: 393, height: 852 });
  }
  const shut = () => page.evaluate(() => __WG.WG.app.closeSheet()), part = async p => { await page.evaluate(p => __WG.go('settings', p), p); await page.waitForTimeout(60); };
  await look('Today'); if (kind !== 'none') await page.evaluate(k => { const d = __WG.WG.duty, me = __WG.st().me.mem, long = k === 'long' || k === 'xl'; if (k !== 'kid') { d.set('s1', { a: { m: me }, b: { same: 1 } }, me); d.set('s3', { a: { m: me }, b: { same: 1 } }, me); d.set('s6', { a: { r: long ? 'The Featherstonehaugh-Cholmondeley family' : 'The neighbours' }, b: {} }, me); __WG.WG.m.put('i_aa', { k: 's1', t: long ? 'Snacks for the whole team and both of the visiting coaches' : 'Snacks', o: 1 }); d.tick('s1', 'm_al', 'i_hockey1', true); __WG.st().news = [{ id: 'n1', t: long ? 'Bartholomew-Alexander is driving now, not you: Under-13 provincial qualifying tournament, Sat Jan 9.' : 'Robin is driving now, not you: Rowing practice, Sat Jan 9.' }]; } __WG.render(); }, kind);
  await look('Today with drivers'); if (await page.$('.ev')) { await tap('.ev >> nth=2'); await look('Event'); await shut(); } await tap('[data-v=week]'); await look('This week'); await tap('[data-v=settings]'); await look('Settings'); await part('look'); await look('Look'); await part('app'); await look('App'); await tap('#sRep'); await look('Report'); await shut();
  await tap('#sHelp'); await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await look('Help');
  if (kind === 'kid') { await page.evaluate(() => __WG.WG.drives.pack(__WG.WG.m.find('s3'), null, __WG.WG.app.closeSheet)); await look('Packing'); await shut(); }
  if (kind !== 'kid') {
    await tap('[data-v=drives]'); await look('Drives');
    if (kind !== 'none') { await page.evaluate(() => __WG.WG.events.detail('s6')); await look('Event, one way'); await page.evaluate(() => __WG.WG.events.detail('s1')); await look('Event with a clash'); await tap('#drPick'); await look('Who drives'); await tap('[data-dr=ride]'); await look('Ride with'); await tap('#rdNo'); await tap('#evPack'); await look('Packing'); await page.evaluate(() => __WG.WG.drives.pack(__WG.WG.m.find('s6'), null, __WG.WG.app.closeSheet)); await look('Packing, two people'); await shut(); }
    await part('packs'); await look('Packing lists'); await tap('[data-pl=hockey]'); await look('Hockey list'); await shut();
    await page.evaluate(() => __WG.go('today')); await tap('[data-v=add]'); await look('Add'); await tap('.who button:nth-child(3)'); await tap('[data-h="6"]'); await tap('[data-v=new]'); await tap('[data-f=kd][data-v=other]'); await tap('#fMore'); await tap('[data-f=rep][data-v="1"]'); await look('Add, everything open'); await tap('[data-f=mode][data-v=all]'); await look('Add, all day'); await shut();
    for (const p of ['people', 'places', 'sports', 'backup']) { await part(p); await look(p); } await part('phones'); await page.waitForSelector('[data-ph]'); await look('phones'); await tap('#phAdd'); await look('Whose phone'); await page.tap('.who button:nth-child(2)'); await page.waitForSelector('#ivCode'); await look('Code'); await shut();
    await part('people'); await tap('[data-mem=m_al]'); await look('Person'); await tap('#psLook'); await look('Look maker'); await shut(); await part('places'); await tap('[data-plc]'); await look('Place'); await tap('#plDel'); await look('Ask'); await shut(); await part('sports'); await tap('[data-spt=hockey]'); await look('Choose'); await shut();
    if (await page.evaluate(() => !!__WG.WG.m.get('e_rp'))) { await page.evaluate(() => { const m = __WG.WG.m, x = m.on('2027-01-12')[0]; __WG.WG.events.detail(m.on('2027-01-12').find(x => x.rep).key); }); await look('Repeating event'); await tap('#evEdit'); await look('Edit'); await tap('[data-h="7"]'); await tap('#fmOk'); await look('Which ones'); await shut(); }
    await page.evaluate(() => { document.querySelector('#bannerTx').textContent = 'A new version is ready (dec30-t12)'; document.querySelector('#banner').style.display = 'flex'; }); await look('Update banner');
  }
  ok(!P.errs.length, kind + ': no page errors', P.errs); await P.ctx.close();
  if (kind === 'plain') { const Q = await phone(browser, site, null); for (const [v, w, h] of VIEWS) { await Q.page.setViewportSize({ width: w, height: h }); const r = (await layout(Q.page)).concat(await basics(Q.page)); ok(!r.length, 'Join ' + v, r); if (v === '393p' || v === '375l') await Q.page.screenshot({ path: path.join(dir, 'join-' + v + '.png') }); } await Q.ctx.close(); }
  await site.close(); console.log(kind + ': ' + n + ' screens');
}
await Promise.all(kinds.map(run)); await browser.close(); process.exit(C.end());
