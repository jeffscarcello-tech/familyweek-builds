/* copied from CrankPulse tests/harness.mjs (read only original) */
// Test harness: runs the REAL loader.js and updater.js against node:sqlite standing in for D1.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { fileURLToPath } from 'node:url'; import { workerCode } from '../worker.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const wdir = path.join(here, '..', 'workers');
export function makeD1() {
  const db = new DatabaseSync(':memory:');
  const stmt = sql => { let args = []; const o = {
    bind(...a) { args = a; return o; },
    first() { try { return Promise.resolve(db.prepare(sql).get(...args) ?? null); } catch (e) { return Promise.reject(e); } },
    all() { try { return Promise.resolve({ results: db.prepare(sql).all(...args) }); } catch (e) { return Promise.reject(e); } },
    run() { try { db.prepare(sql).run(...args); return Promise.resolve({ success: true }); } catch (e) { return Promise.reject(e); } },
    _run() { db.prepare(sql).run(...args); } }; return o; };
  return { prepare: stmt, batch: async list => { for (const s of list) s._run(); return []; }, _db: db };
}
export async function load(name) { const src = name === 'loader.js' ? workerCode() : fs.readFileSync(path.join(wdir, name), 'utf8'); const tmp = path.join(here, '.tmp-' + name.replace('.js', '') + '-' + Math.random().toString(36).slice(2) + '.mjs'); fs.writeFileSync(tmp, src); const m = await import(tmp); fs.unlinkSync(tmp); return m.default; }
/* fake GitHub for the updater: serves files from a directory map */
export function fakeGithub(files) {
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    const s = String(u);
    const m = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(.+?)\?/.exec(s);
    if (m) { const f = files[m[1]]; return f == null ? new Response('no', { status: 404 }) : new Response(f); }
    return real(u, o);
  };
  return () => { globalThis.fetch = real; };
}
/* a made-up web: pages is {address: text, a number (status), or a function(url)}. Addresses seen are kept in web.asked. */
export function fakeWeb(pages) {
  const real = globalThis.fetch, web = { pages, asked: [], stop: () => { globalThis.fetch = real; } };
  globalThis.fetch = async (u, o) => { const s = String(u && u.url || u); if (/^http:\/\/localhost/.test(s)) return real(u, o); web.asked.push(s); let p = web.pages[s]; if (p === undefined) p = web.pages[s.split('?')[0]]; if (typeof p === 'function') p = p(s); if (p instanceof Response) return p; if (p === 'dead') throw new TypeError('connect failed at ' + s); return typeof p === 'number' ? new Response('', { status: p }) : p == null ? new Response('no', { status: 404 }) : new Response(p); };
  return web;
}
/* a made-up mail service: keeps every email instead of sending it. Turn it on after fakeWeb. */
export function fakeMail() { const inner = globalThis.fetch, box = []; box.down = false; globalThis.fetch = async (u, o) => { if (String(u) !== 'https://api.resend.com/emails') return inner(u, o); if (box.down) return new Response('{}', { status: 500 }); box.push(JSON.parse(o.body)); return new Response('{"id":"1"}'); }; box.code = to => /\b\d{6}\b/.exec(box.filter(m => m.to[0] === to).pop().text)[0]; return box; }
/* a calendar file. Each event: {id, t, s: '20270112T180000' or '20270112', e, loc, tz, raw: [more lines]} */
export const ics = l => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VTIMEZONE', 'TZID:America/Winnipeg', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'END:STANDARD', 'END:VTIMEZONE'].concat(...l.map(x => { const at = (k, v) => (v.length === 8 ? k + ';VALUE=DATE:' + v : /Z$/.test(v) ? k + ':' + v : k + ';TZID=' + (x.tz || 'America/Winnipeg') + ':' + v); return ['BEGIN:VEVENT', 'UID:' + x.id, at('DTSTART', x.s)].concat(x.e ? at('DTEND', x.e) : [], 'SUMMARY:' + (x.t || 'Game vs Comets'), x.loc ? 'LOCATION:' + x.loc.replace(/,/g, '\\,') : [], x.raw || [], 'BEGIN:VALARM', 'DESCRIPTION:not the title', 'SUMMARY:alarm', 'END:VALARM', 'END:VEVENT'); }), 'END:VCALENDAR').join('\r\n');
export async function startSite(opts = {}) {
  const loader = await load('loader.js'), DB = makeD1();
  const env = Object.assign({ DB, SETUP_CODE: 'SETUP234', ADMIN_PASSWORD: 'pw', SUPPORT_EMAIL: 'help@example.com', LINK_KEY: 'a made-up key for tests' }, opts.env || {});
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = new Request('http://' + (req.headers.host || 'localhost') + req.url, { method: req.method, headers: Object.assign({ 'CF-Connecting-IP': req.headers['x-test-ip'] || '1.1.1.1' }, req.headers), body: ['GET', 'HEAD'].includes(req.method) ? undefined : body, duplex: 'half' });
    try { const out = await loader.fetch(r, env, { waitUntil() {} }); res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer())); }
    catch (e) { res.writeHead(500); res.end(String(e && e.stack || e)); }
  });
  await new Promise(r => server.listen(opts.port || 0, r));
  return { url: 'http://localhost:' + server.address().port, env, DB, loader, timer: async () => { const w = []; await loader.scheduled({}, env, { waitUntil: p => w.push(p) }); await Promise.all(w); }, close: () => new Promise(r => server.close(r)) };
}
export async function installBuild(DB, dist) {
  const updater = await load('updater.js');
  const files = { 'test/build.txt': fs.readFileSync(path.join(dist, 'build.txt'), 'utf8'), 'test/app.json': fs.readFileSync(path.join(dist, 'app.json'), 'utf8') };
  const restore = fakeGithub(files);
  try { const waits = []; await updater.scheduled({}, { TEST_DB: DB }, { waitUntil: p => waits.push(p) }); await Promise.all(waits); } finally { restore(); }
}
