/* layout checks copied from CrankPulse tests/browser/rideKit.mjs, tour.mjs and a11y.mjs (read only originals) */
// Shared by the browser tests: a made-up family, phones, and the layout, notch, tap-size and contrast checks.
import './no-news.mjs';
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
export const chromium = pw.chromium;
export { startSite, installBuild, fakeWeb, fakeMail, ics } from '../harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
export const DIST = process.env.WG_OUT || path.join(here, '..', '..', '..', 'dist'), SHOTS = process.env.SHOTS || path.join(here, '..', 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
export function counter() { const s = { n: 0, fails: 0 }; s.log = (ok, name, x) => { s.n++; if (!ok) { s.fails++; console.log('FAIL ' + name + (x === undefined || x === '' ? '' : '\n     ' + (typeof x === 'string' ? x : JSON.stringify(x)))); } else if (!s.quiet) console.log('ok   ' + name); }; s.end = () => { console.log('\n' + (s.n - s.fails) + ' of ' + s.n + ' passed'); return s.fails ? 1 : 0; }; return s; }

/* a made-up family. The clock is Saturday January 9, 2027, 8:20 am in Winnipeg. */
export const NOW = Date.UTC(2027, 0, 9, 13, 20), SAT = '2027-01-09';
/* the server's clock on that Saturday too (calendars only bring in what is still to come). Returns a function that moves it on. */
export function serverClock() { const t0 = Date.now(), real = Date.now.bind(Date); let by = 0; Date.now = () => NOW + real() - t0 + by; return ms => { by += ms; }; }
export const post = (site, op, body, key, ip) => fetch(site.url + '/api/' + op, { method: 'POST', headers: Object.assign({ 'x-test-ip': ip || '10.0.0.1' }, key ? { 'X-WG-Key': key } : {}), body: JSON.stringify(body || {}) }).then(r => r.json());
export const PEOPLE = [['m_pa', 'Pat', 'parent', 0, []], ['m_ro', 'Robin', 'parent', 1, []], ['m_al', 'Alex', 'kid', 2, ['hockey']], ['m_sa', 'Sam', 'kid', 3, ['rowing']], ['m_ki', 'Kit', 'kid', 4, ['volleyball']]];
export function family(kind) {
  const o = {}, long = kind === 'long';
  PEOPLE.forEach((p, i) => { o[p[0]] = { n: long ? ['Maximiliana-Josephine', 'Bartholomew-Alexander', 'Christopherson-Lee', 'Anastasia-Evangeline', 'Wilhelmina-Theodora'][i] : p[1], role: p[2], c: p[3], sports: p[4], o: i, look: i === 1 ? null : { body: i % 2 ? 'boy' : 'girl', skin: i, hairStyle: ['ponytail', 'short', 'curly', 'bun', 'long'][i], hairColor: i + 1, topColor: i * 2, accColor: i * 2 + 1, num: 10 + i } }; });
  Object.assign(o, { p_nr: { n: long ? 'The North Side Community Centre Arena, rink number two' : 'North rink', m: 20, a: '1 Example Road' }, p_bo: { n: 'Boathouse', m: 15 }, p_gy: { n: 'Big gym', m: 10 }, p_fa: { n: 'Far arena', m: 75 }, p_no: { n: 'New place' } });
  if (kind === 'none') return o;
  const t = long ? 'Under-13 provincial qualifying tournament round robin game against the visitors' : '', w = (s, e) => ({ d: SAT, s, e });
  Object.assign(o, {   // the packed Saturday: 8 events
    e_s1: { who: ['m_al'], sp: 'hockey', kd: 'game', p: 'p_nr', when: w('10:00', '11:15') }, e_s2: { who: ['m_sa'], sp: 'rowing', kd: 'practice', p: 'p_bo', when: w('07:00', '08:00') }, e_s3: { who: ['m_ki'], sp: 'volleyball', kd: 'game', p: 'p_gy', when: w('10:30') },
    e_s4: { who: ['m_ki'], sp: 'volleyball', kd: 'tournament', p: 'p_gy', when: { d: SAT, all: true, end: '2027-01-10' } }, e_s5: { who: ['m_al'], sp: 'hockey', kd: 'game', p: 'p_fa', when: { d: SAT, tbd: true } }, e_s6: { who: ['m_sa', 'm_ki'], sp: 'other', kd: 'other', t: t || 'Birthday party', p: 'p_no', when: w('14:00', '16:00') },
    e_s7: { who: ['m_al', 'm_sa', 'm_ki', 'm_pa', 'm_ro'], sp: 'hockey', kd: 'practice', t, p: 'p_nr', when: w('17:30') }, e_s8: { who: ['m_al'], sp: 'hockey', kd: 'practice', p: 'p_nr', when: w('20:00'), x: true },
    e_rp: { who: ['m_al'], sp: 'hockey', kd: 'practice', p: 'p_nr', when: { d: '2027-01-05', s: '18:00' }, rep: { days: { a: 1, b: 3 }, until: '2027-04-29' } }, n_s1: { t: long ? 'White jersey. '.repeat(20) : 'White jersey, bring snacks' }
  });
  if (kind === 'lots') for (let i = 0; i < 300; i++) o['e_x' + i] = { who: [PEOPLE[2 + i % 3][0]], sp: ['hockey', 'rowing', 'volleyball'][i % 3], kd: 'practice', p: 'p_nr', when: { d: new Date(Date.UTC(2027, 0, 4 + i % 40)).toISOString().slice(0, 10), s: String(6 + i % 16).padStart(2, '0') + ':15' } };
  return o;
}
/* a connected parent (and any kids asked for), with the family already on the server */
let ip = 1;
export async function seed(site, kind) {
  const a = await post(site, 'join', { code: 'SETUP234', name: 'Pat', device: 'iPhone' }), u = Date.now() - 60000, rows = [], fam = family(kind);
  fam[a.me.mem] = Object.assign({}, fam.m_pa); delete fam.m_pa; const swap = JSON.parse(JSON.stringify(fam).replaceAll('"m_pa"', '"' + a.me.mem + '"'));
  for (const id in swap) for (const f in swap[id]) rows.push([id, f, swap[id][f], u]);
  for (let i = 0; i < rows.length; i += 300) await post(site, 'sync', { since: 0, changes: rows.slice(i, i + 300) }, a.key);
  await post(site, 'sync', { since: 0, changes: [[a.me.mem, 'n', swap[a.me.mem].n, Date.now()], [a.me.mem, 'c', 0, Date.now()], [a.me.mem, 'look', swap[a.me.mem].look, Date.now()]] }, a.key);
  return { key: a.key, me: a.me, invite: async mem => { const c = await post(site, 'invite', { mem }, a.key); return post(site, 'join', { code: c.code, device: 'iPhone' }, null, '10.1.0.' + ip++); } };
}
export async function phone(browser, site, who, opt) {
  opt = opt || {}; const ctx = await browser.newContext(Object.assign({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: !opt.desk, hasTouch: !opt.desk, timezoneId: 'America/Winnipeg', serviceWorkers: opt.sw ? 'allow' : 'block', extraHTTPHeaders: { 'x-test-ip': '10.2.0.' + ip++ } }, opt.ctx || {}));
  await ctx.addInitScript(([w, now, st]) => { const t0 = Date.now(); window.__shift = 0; if (now) window.__wgNow = () => now + (Date.now() - t0) + window.__shift; if (w && !localStorage.getItem('wgw_state')) localStorage.setItem('wgw_state', JSON.stringify(Object.assign({ v: 1, key: w.key, me: w.me, since: 0, theme: 'light' }, st))); }, [who ? { key: who.key, me: who.me } : null, opt.now === undefined ? NOW : opt.now, opt.st || {}]);
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(4000); page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.goto(site.url + '/'); if (who) await page.waitForSelector('.tabs'); return { ctx, page, errs, tap: async s => { await (opt.desk ? page.click(s) : page.tap(s)); await page.waitForTimeout(60); }, synced: () => page.waitForFunction(() => __WG.WG.m.waiting() === 0 && __WG.WG.sync.state === 'ok') };
}

export const layout = page => page.evaluate(() => {
  const vw = innerWidth, vh = innerHeight, bad = [], open = document.querySelector('#sheet').style.display === 'flex', shown = e => e.offsetParent && !e.closest('[hidden]'), nm = e => e.tagName + '.' + e.className + ' "' + (e.textContent || '').slice(0, 22) + '"';
  document.querySelectorAll('#app *,#sheet *,#banner,#toast').forEach(e => {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('svg')) return; const b = e.getBoundingClientRect(); if (!b.width || !b.height) return; const inS = !!e.closest('#sheet'); if (open && !inS) return;
    if (b.right > vw + 1 || b.left < -1) bad.push('off screen: ' + nm(e)); if (!inS && !e.closest('.main') && b.bottom > vh + 1) bad.push('below the screen: ' + nm(e));
    if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && !e.classList.contains('ev')) bad.push('clipped button: ' + nm(e));
    if (e.matches('.big,.top h1,.code') && e.scrollWidth > e.clientWidth + 1) bad.push('does not fit: ' + nm(e));
  });
  if (document.scrollingElement.scrollWidth > vw + 1) bad.push('page scrolls sideways'); document.querySelectorAll('.main,#sheetBody').forEach(m => { if (shown(m) && m.scrollWidth > m.clientWidth + 1) bad.push('scrolls sideways: ' + m.className + m.id); });
  document.querySelectorAll('.row,.seg,.g2,.g4,.g6,.g7,.who').forEach(row => { if (!shown(row) || (open && !row.closest('#sheet'))) return; const k = [...row.children].filter(shown).map(c => c.getBoundingClientRect()), lines = {}; k.forEach(b => (lines[Math.round(b.top)] = lines[Math.round(b.top)] || []).push(b)); Object.values(lines).forEach(l => { if (Math.max(...l.map(b => b.width)) - Math.min(...l.map(b => b.width)) > 1.5 || Math.max(...l.map(b => b.height)) - Math.min(...l.map(b => b.height)) > 1.5) bad.push('uneven row: ' + nm(row)); }); if (row.matches('.row,.seg') && Object.keys(lines).length > 1) bad.push('row not level: ' + nm(row)); });
  document.querySelectorAll('.btn').forEach(b => { if (!shown(b)) return; const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), k = b.getBoundingClientRect(); if (Math.abs(t.left + t.right - k.left - k.right) > 6) bad.push('label off centre: ' + nm(b)); });
  if (open) { const x = document.querySelector('#shX').getBoundingClientRect(), k = document.querySelector('#sheetBox').getBoundingClientRect(); if (k.top < 0 || k.bottom > vh + 1 || x.top < k.top || x.right > k.right) bad.push('pop-up or its X does not fit'); const f = document.querySelector('.foot'); if (f && (f.getBoundingClientRect().bottom > vh + 1 || f.getBoundingClientRect().height > vh * 0.45)) bad.push('button bar too big or off screen'); }
  return [...new Set(bad)].slice(0, 6);
});
export const notch = (page, on, land) => page.evaluate(([on, land]) => { const v = !on ? [0, 0, 0, 0] : land ? [0, 21, 59, 59] : [59, 34, 0, 0]; ['--sat', '--sab', '--sal', '--sar'].forEach((k, i) => document.documentElement.style.setProperty(k, v[i] + 'px')); }, [on, land]);
export const clear = (page, land) => page.evaluate(land => {
  const out = [], vw = innerWidth, vh = innerHeight, sb = land ? 21 : 34, open = document.querySelector('#sheet').style.display === 'flex', side = b => land && (b.left < 59 || b.right > vw - 59);
  if (!open) { document.querySelectorAll('.top>*').forEach(c => { const b = c.getBoundingClientRect(); if ((!land && b.top < 59) || side(b)) out.push('top bar in the notch'); }); document.querySelectorAll('.tab').forEach(c => { const b = c.getBoundingClientRect(); if (b.bottom > vh - sb + 0.5 || side(b)) out.push('tab in the home bar'); }); }
  else { document.querySelector('#sheetBody').scrollTop = 1e6; document.querySelectorAll('#sheet button').forEach(c => { if (!c.offsetParent) return; const b = c.getBoundingClientRect(); if ((b.bottom > vh - sb + 0.5 && b.top < vh && !c.closest('.foot') && !document.querySelector('.foot')) || (c.closest('.foot') && b.bottom > vh - sb + 0.5) || side(b)) out.push('pop-up button in the home bar or notch: ' + c.textContent.slice(0, 20)); }); document.querySelector('#sheetBody').scrollTop = 0; }
  return [...new Set(out)];
}, land);
export const basics = page => page.evaluate(() => {
  const out = [], lum = c => { const m = c.match(/[\d.]+/g).map(Number), f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor, m = c.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] > 0.5)) return c; } return 'rgb(255,255,255)'; };
  const scope = document.querySelector('#sheet').style.display === 'flex' ? document.querySelector('#sheet') : document.querySelector('#app');
  scope.querySelectorAll('button,a,input,textarea,summary').forEach(e => { if (!e.offsetParent) return; const b = e.getBoundingClientRect(), label = (e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.innerText || '').trim(); if (!label) out.push('no name: ' + e.tagName + '#' + e.id + '.' + e.className); if (b.width < 43.5 || b.height < 43.5) out.push('small: "' + label.slice(0, 18) + '" ' + Math.round(b.width) + 'x' + Math.round(b.height)); });
  const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const e = n.parentElement; if (!n.textContent.trim() || !e.offsetParent || e.closest('svg') || e.closest('[disabled]')) continue; const cs = getComputedStyle(e), a = lum(cs.color), b = lum(bgOf(e)), cr = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), px = parseFloat(cs.fontSize); if (cr < (px >= 24 || (px >= 18.6 && +cs.fontWeight >= 700) ? 3 : 4.5)) out.push('contrast ' + cr.toFixed(2) + ': "' + n.textContent.trim().slice(0, 22) + '"'); }
  return [...new Set(out)].slice(0, 8);
});
/* a phone that can take alerts: the browser's own alert service cannot be reached from a test, so its two ends are stood in for */
export const pushable = async (P, perm) => { await P.ctx.addInitScript(([perm]) => {
  const b = new Uint8Array(65).fill(4), mk = k => ({ endpoint: 'https://web.push.apple.com/' + localStorage.getItem('t_sub'), options: { applicationServerKey: k.buffer || k }, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: btoa(String.fromCharCode(...b)), auth: btoa('0123456789abcdef') } }; }, unsubscribe: async () => { localStorage.removeItem('t_sub'); sub = null; return true; } }); let sub = null;
  const key = localStorage.getItem('t_key'); if (localStorage.getItem('t_sub') && key) sub = mk(new Uint8Array(JSON.parse(key)));
  const reg = { update: async () => {}, pushManager: { getSubscription: async () => sub, subscribe: async o => { localStorage.setItem('t_sub', 's' + Math.random().toString(36).slice(2)); localStorage.setItem('t_key', JSON.stringify([...o.applicationServerKey])); return (sub = mk(o.applicationServerKey)); } } }, l = [];
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg, addEventListener: (t, f) => { if (t === 'message') l.push(f); } } }); window.__swMessage = d => l.forEach(f => f({ data: d }));
  const N = { requestPermission: async () => { if (window.__say) localStorage.setItem('t_perm', window.__say); return N.permission; } }; Object.defineProperty(N, 'permission', { get: () => localStorage.getItem('t_perm') || perm }); Object.defineProperty(window, 'Notification', { configurable: true, value: N }); if (!window.PushManager) window.PushManager = function () {};
}, [perm || 'default']); await P.page.reload(); await P.page.waitForSelector('.tabs'); };
