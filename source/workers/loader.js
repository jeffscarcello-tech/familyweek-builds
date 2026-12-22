/* parts copied from Scarce workers/loader.js (read only original): one-time codes, phone keys, install page */
// Who's Got Who site Worker (loader): serves the app installed in D1 by whosgotwho-updater,
// keeps the family's records, and decides what each phone may see.
// Settings you might change are right here:
const LOADER = 'l3';
const APP_KIND = 'whosgotwho';
const MAX_PHONES = 15;      // phones that can be connected
const INVITE_HOURS = 48;    // "Add a phone" codes work this long, once
const BAD_CODES = 10;       // wrong codes allowed per network per hour
// Set in Cloudflare, never here: SETUP_CODE (first parent phone, works once), ADMIN_PASSWORD (backup install page), SUPPORT_EMAIL

/* ---------- small helpers ---------- */
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const SAFE = { 'X-Frame-Options': 'DENY', 'Content-Security-Policy': CSP, 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({}, SAFE, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }) });
const res = (body, type, extra) => new Response(body, { headers: Object.assign({}, SAFE, { 'Content-Type': type, 'Cache-Control': 'no-cache' }, extra || {}) });
const KEEP = 'no-cache, no-transform';   // no-transform: Cloudflare must not add its visitor-counting script to the page
const b64bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
function same(a, b) { a = String(a || ''); b = String(b || ''); let ok = a.length === b.length && a.length > 0; for (let i = 0; i < Math.max(a.length, b.length); i++) ok = ok && a.charCodeAt(i) === b.charCodeAt(i); return ok; }
/* random text with no favourite letters (values past the last full run of the alphabet are skipped) */
const rand = (n, abc) => { abc = abc || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; const top = 256 - 256 % abc.length; let s = ''; while (s.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < top && s.length < n) s += abc[x % abc.length]; return s; };
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no look-alikes (0/O, 1/I/L)
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
const cleanName = s => String(s || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 30);
const parse = (v, d) => { try { return JSON.parse(v); } catch (e) { return d; } };

/* what each kind of record may hold; anything else is refused */
const FIELDS = {
  m: ['n', 'c', 'look', 'sports', 'role', 'drv', 'o', '_del'],
  p: ['n', 'a', 'm', '_del'],
  e: ['who', 'sp', 'kd', 't', 'p', 'when', 'early', 'rep', 'x', 'root', '_del'],
  o: ['sp', 'kd', 't', 'p', 'when', 'early', 'x', 'gone', '_del'],
  n: ['t', '_del'],
  s: ['early', '_del'],
  d: ['a', 'b', 'all', '_del'],
  i: ['sp', 'k', 't', 'o', '_del'],
  k: ['_del'],   // and one field per tick, see TICK
};
const ID_RE = /^([mpeonsdik])_[A-Za-z0-9]{1,24}(_\d{8}_[a-z])?$/;
const TICK = /^(m_[A-Za-z0-9]{1,24})\.i_[A-Za-z0-9]{1,24}$/;   // person.thing to pack

let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS appmeta (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS apppart (ver TEXT NOT NULL, i INTEGER NOT NULL, d TEXT NOT NULL, PRIMARY KEY (ver, i))'),
    db.prepare('CREATE TABLE IF NOT EXISTS fld (id TEXT NOT NULL, f TEXT NOT NULL, v TEXT NOT NULL, u INTEGER NOT NULL, by TEXT NOT NULL, s INTEGER NOT NULL, PRIMARY KEY (id, f))'),
    db.prepare('CREATE INDEX IF NOT EXISTS fld_s ON fld (s)'),
    db.prepare('CREATE TABLE IF NOT EXISTS phone (id TEXT PRIMARY KEY, mem TEXT NOT NULL, dev TEXT NOT NULL, keyhash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, seen INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS invite (code TEXT PRIMARY KEY, mem TEXT NOT NULL, exp INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS strike (k TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)'),
  ]);
  ready = true;
}
/* wrong codes lock out only that network address, for the rest of the hour */
async function strikes(db, request, kind) {
  const ip = request.headers.get('CF-Connecting-IP') || 'x', k = kind + ':' + (await sha('ip:' + ip)).slice(0, 20) + ':' + Math.floor(Date.now() / 3600000);
  const r = await db.prepare('SELECT n FROM strike WHERE k = ?1').bind(k).first();
  return { n: r ? r.n : 0, add: async () => { await db.prepare('INSERT INTO strike (k, n, at) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1').bind(k, Date.now()).run(); await db.prepare('DELETE FROM strike WHERE at < ?1').bind(Date.now() - 7200000).run(); } };
}
async function body(request, max) { const t = await request.text(); if (t.length > max) throw new Error('too_big'); const b = JSON.parse(t || '{}'); return b && typeof b === 'object' ? b : {}; }
const top = async db => (await db.prepare('SELECT COALESCE(MAX(s), 0) AS m FROM fld').first()).m;

/* ---------- writing: each field on its own, the newest edit of that field wins ---------- */
const putField = (db, id, f, v, u, by) => db.prepare(`INSERT INTO fld (id, f, v, u, by, s) VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MAX(s), 0) + 1 FROM fld))
  ON CONFLICT(id, f) DO UPDATE SET v = excluded.v, u = excluded.u, by = excluded.by, s = excluded.s
  WHERE excluded.u > fld.u OR (excluded.u = fld.u AND excluded.by > fld.by)`).bind(id, f, JSON.stringify(v), u, by);
function cleanChange(c) {
  if (!Array.isArray(c) || c.length < 4) return null;
  const [id, f, v] = c, m = ID_RE.exec(id || ''); if (!m || v === undefined || (FIELDS[m[1]].indexOf(f) < 0 && !(m[1] === 'k' && TICK.test(f) && typeof v === 'boolean'))) return null;
  if (JSON.stringify(v).length > 4000) return null;
  const u = Math.floor(+c[3]); if (!(u > 1.6e12)) return null;
  return { id, f, v, u: Math.min(u, Date.now() + 5000) };   // a phone with a fast clock cannot win for ever
}

/* ---------- who is asking: each phone sends its own key ---------- */
async function whoIs(request, env) {
  const key = request.headers.get('X-WG-Key') || '', db = env.DB;
  const r = key.length >= 32 && key.length < 80 ? await db.prepare('SELECT id, mem, seen, gone FROM phone WHERE keyhash = ?1').bind(await sha('wgkey:' + key)).first() : null;
  if (!r) return { err: json({ error: 'key', message: 'This phone is not connected.' }, 401) };
  if (r.gone) return { err: json({ error: 'removed', message: 'This phone was removed.' }, 401) };
  if (Date.now() - r.seen > 600000) await db.prepare('UPDATE phone SET seen = ?1 WHERE id = ?2').bind(Date.now(), r.id).run();
  const role = await db.prepare("SELECT v FROM fld WHERE id = ?1 AND f = 'role'").bind(r.mem).first();
  return { id: r.id, mem: r.mem, role: role && parse(role.v) === 'parent' ? 'parent' : 'kid' };   // anything unclear gets the smaller view
}

/* ---------- what a kid's phone may see: only events that include them ---------- */
const day = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const monday = s => { const t = day(s), w = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - w * 864e5).toISOString().slice(0, 10).replace(/-/g, ''); };
function kidSees(rows, mem) {
  const rec = {}; rows.forEach(r => { (rec[r.id] = rec[r.id] || {})[r.f] = parse(r.v); });
  const spans = {}, ok = new Set(), places = new Set();
  for (const id in rec) { const e = rec[id]; if (id[0] !== 'e' || e._del || !Array.isArray(e.who) || e.who.indexOf(mem) < 0 || !e.when || !/^\d{4}-\d\d-\d\d$/.test(e.when.d || '')) continue;
    ok.add(id); if (e.p) places.add(e.p); const root = e.root || id.slice(2);
    (spans[root] = spans[root] || []).push(e.rep ? [monday(e.when.d), /^\d{4}-\d\d-\d\d$/.test(e.rep.until || '') ? monday(e.rep.until) : '99999999'] : null); }
  /* a date key (root, or root_week_letter) that belongs to this kid */
  const date = k => { const p = String(k).split('_'), sp = spans[p[0]]; return !!sp && (p.length === 1 || sp.some(x => x && p[1] >= x[0] && p[1] <= x[1])); };
  for (const id in rec) { if ('ondk'.indexOf(id[0]) >= 0 && date(id.slice(2))) { ok.add(id); if (rec[id].p) places.add(rec[id].p); }
    if (id[0] === 'i' && (rec[id].k == null || date(rec[id].k))) ok.add(id); }
  return { date, rows: rows.filter(r => (r.id[0] === 'm' || r.id[0] === 's' || ok.has(r.id) || places.has(r.id)) && (r.id[0] !== 'k' || r.f.startsWith(mem + '.'))) };
}
const everything = async db => (await db.prepare('SELECT id, f, v, u, by, s FROM fld ORDER BY s').all()).results || [];
const out = rows => rows.map(r => [r.id, r.f, parse(r.v, null), r.u, r.by]);
async function sync(env, me, b) {
  const db = env.DB, list = Array.isArray(b.changes) ? b.changes.slice(0, 300) : [], st = [], drop = [];
  let refused = 0;
  /* a kid may only tick their own packing, on their own events */
  const kid = me.role !== 'parent' && list.length ? kidSees(await everything(db), me.mem) : null, tick = c => (c && c.id[0] === 'k' && c.f.startsWith(me.mem + '.') && kid.date(c.id.slice(2)) ? c : null);
  for (const raw of list) {
    const c = me.role === 'parent' ? cleanChange(raw) : tick(cleanChange(raw));
    if (!c || (c.id === me.mem && ((c.f === 'role' && c.v !== 'parent') || (c.f === '_del' && c.v)))) { refused++; continue; }   // nobody can lock themselves out
    if (c.id[0] === 'm' && c.f === '_del' && c.v) drop.push(c.id);
    st.push(putField(db, c.id, c.f, c.v, c.u, me.id));
  }
  for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50));
  for (const m of drop) await db.batch([db.prepare('UPDATE phone SET gone = 1 WHERE mem = ?1').bind(m), db.prepare('DELETE FROM invite WHERE mem = ?1').bind(m)]);
  const since = Math.max(0, Math.floor(+b.since || 0)), t = await top(db), who = { id: me.id, mem: me.mem, role: me.role };
  const base = { ok: true, me: who, refused, now: Date.now(), support: env.SUPPORT_EMAIL || '' };
  if (since === t) return Object.assign(base, { rows: [], top: t });
  if (me.role !== 'parent') {
    const all = await everything(db);
    return Object.assign(base, { full: true, rows: out(kidSees(all, me.mem).rows), top: all.length ? all[all.length - 1].s : 0 });
  }
  const rows = (await db.prepare('SELECT id, f, v, u, by, s FROM fld WHERE s > ?1 ORDER BY s LIMIT 1000').bind(since > t ? 0 : since).all()).results || [];
  return Object.assign(base, { full: since > t, rows: out(rows), more: rows.length === 1000, top: rows.length ? rows[rows.length - 1].s : t });
}

/* ---------- joining ---------- */
async function newPhone(db, mem, dev) {
  const key = rand(40), id = 'ph' + rand(10), now = Date.now();
  await db.prepare('INSERT INTO phone (id, mem, dev, keyhash, created, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?5)').bind(id, mem, dev, await sha('wgkey:' + key), now).run();
  return { ok: true, key, me: { id, mem } };
}
async function join(request, env) {
  const db = env.DB, s = await strikes(db, request, 'join');
  if (s.n >= BAD_CODES) return json({ error: 'locked', message: 'Too many tries from this network. Try again in an hour.' }, 429);
  let b; try { b = await body(request, 2000); } catch (e) { return json({ error: 'bad' }, 400); }
  const code = cleanCode(b.code), dev = cleanName(b.device) || 'Phone', name = cleanName(b.name);
  const wrong = async m => { await s.add(); return json({ error: 'code', message: m }, 400); };
  const n = await db.prepare('SELECT COUNT(*) AS n FROM phone WHERE gone = 0').first();
  const full = () => json({ error: 'full', message: 'This family already has ' + MAX_PHONES + ' phones. Remove one in Settings first.' }, 400);
  const setup = cleanCode(env.SETUP_CODE);
  if (setup.length >= 8 && same(code, setup)) {          // the first parent phone (or a new code after every parent phone was lost)
    const k = 'setup:' + await sha('setup:' + setup);
    if (await db.prepare('SELECT v FROM appmeta WHERE k = ?1').bind(k).first()) return wrong('That code was already used. Ask a parent for a new one.');
    if (!name) return json({ error: 'name', message: 'What is your first name?' }, 400);
    if (n.n >= MAX_PHONES) return full();
    const got = await db.prepare("INSERT INTO appmeta (k, v) VALUES (?1, '1') ON CONFLICT(k) DO NOTHING RETURNING k").bind(k).first();
    if (!got) return wrong('That code was already used. Ask a parent for a new one.');
    const rows = (await db.prepare("SELECT a.id AS id, a.v AS v FROM fld a JOIN fld r ON r.id = a.id AND r.f = 'role' AND r.v = '\"parent\"' WHERE a.f = 'n' AND NOT EXISTS (SELECT 1 FROM fld d WHERE d.id = a.id AND d.f = '_del' AND d.v = 'true')").all()).results || [];
    const old = rows.find(r => String(parse(r.v)).toLowerCase() === name.toLowerCase()), mem = old ? old.id : 'm_' + rand(12);
    if (!old) { const u = Date.now(); await db.batch([['n', name], ['role', 'parent'], ['drv', true], ['c', rows.length], ['o', u]].map(x => putField(db, mem, x[0], x[1], u, 'setup'))); }
    return json(await newPhone(db, mem, dev));
  }
  const h = await sha('inv:' + code), inv = code.length === 8 ? await db.prepare('SELECT mem, exp, used FROM invite WHERE code = ?1').bind(h).first() : null;
  if (!inv) return wrong('That code is not right. Check it and try again.');
  if (inv.used) return wrong('That code was already used. Ask for a new one.');
  if (inv.exp < Date.now()) return wrong('That code has expired. Ask for a new one.');
  if (n.n >= MAX_PHONES) return full();
  if (!await db.prepare('UPDATE invite SET used = 1 WHERE code = ?1 AND used = 0 RETURNING code').bind(h).first()) return wrong('That code was already used. Ask for a new one.');
  return json(await newPhone(db, inv.mem, dev));
}

/* ---------- API ---------- */
const phones = async (db, me) => ((await db.prepare('SELECT id, mem, dev, created, seen FROM phone WHERE gone = 0 ORDER BY created').all()).results || []).map(p => Object.assign(p, { me: p.id === me.id }));
async function api(request, env, op) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const db = env.DB; await ensure(db);
  if (op === 'join') return join(request, env);
  const me = await whoIs(request, env); if (me.err) return me.err;
  try {
    const b = await body(request, 2000000);
    if (op === 'sync') return json(await sync(env, me, b));
    if (op === 'leave') { await db.prepare('UPDATE phone SET gone = 1 WHERE id = ?1').bind(me.id).run(); return json({ ok: true }); }
    if (me.role !== 'parent') return json({ error: 'parents', message: 'Only a parent can do that.' }, 403);
    if (op === 'phones') return json({ ok: true, phones: await phones(db, me) });
    if (op === 'invite') {
      const mem = String(b.mem || ''), m = await db.prepare("SELECT (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = 'n') AS n, (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = '_del' AND v = 'true') AS d").bind(mem).first();
      if (mem[0] !== 'm' || !m.n || m.d) return json({ error: 'person', message: 'Add this person to the family first.' }, 400);
      await db.prepare('DELETE FROM invite WHERE exp < ?1').bind(Date.now() - 6048e5).run();
      const code = rand(8, CODE_ABC), exp = Date.now() + INVITE_HOURS * 3600000;
      await db.prepare('INSERT INTO invite (code, mem, exp) VALUES (?1, ?2, ?3)').bind(await sha('inv:' + code), mem, exp).run();
      return json({ ok: true, code, exp });
    }
    if (op === 'remove-phone') { await db.prepare('UPDATE phone SET gone = 1 WHERE id = ?1').bind(String(b.id || '')).run(); return json({ ok: true, phones: await phones(db, me) }); }
    return json({ error: 'unknown' }, 404);
  } catch (e) {
    const big = e && e.message === 'too_big';
    if (!big) console.error('api', op, e && e.message);
    return json({ error: big ? 'too_big' : 'server', message: big ? 'That is too much at once.' : 'Something went wrong. Try again.' }, big ? 413 : 500);
  }
}

/* ---------- the app, installed in D1 by the updater (or the /admin page) ---------- */
let appCache = null, appChecked = 0;
async function loadApp(db) {
  if (appCache && Date.now() - appChecked < 15000) return appCache;
  await ensure(db);
  const m = await db.prepare("SELECT v FROM appmeta WHERE k = 'cur'").first();
  appChecked = Date.now();
  if (!m) return (appCache = null);
  const cur = JSON.parse(m.v);
  if (appCache && appCache.ver === cur.ver) return appCache;
  const rows = (await db.prepare('SELECT d FROM apppart WHERE ver = ?1 ORDER BY i').bind(cur.ver).all()).results || [];
  if (rows.length !== cur.n) return appCache;
  try { const b = JSON.parse(rows.map(r => r.d).join('')); b.ver = cur.ver; appCache = b; } catch (e) {}
  return appCache;
}
const PLAIN = 'font-family:-apple-system,sans-serif;max-width:480px;margin:30px auto;padding:0 16px;background:#fff6e6;color:#3b2a1e';
const ADMIN_PAGE = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Install</title>
<body style="${PLAIN}"><h2>Manual install</h2><p>Backup only. Updates normally install by themselves.</p>
<form method=post enctype=multipart/form-data><p><label>Password<br><input name=pw type=password style="width:100%;padding:10px"></label></p>
<p><label>app.json file<br><input name=f type=file accept=".json,application/json"></label></p><p><button style="padding:12px 20px">Install</button></p></form>`;
async function adminInstall(request, env) {
  const db = env.DB; await ensure(db);
  const s = await strikes(db, request, 'admin'); if (s.n >= 10) return res('Locked for an hour after too many wrong passwords', 'text/plain');
  let fd; try { fd = await request.formData(); } catch (e) { return res('No file', 'text/plain'); }
  if (!env.ADMIN_PASSWORD || !same(fd.get('pw'), env.ADMIN_PASSWORD)) { await s.add(); return res('Wrong password', 'text/plain'); }
  const f = fd.get('f'); if (!f || typeof f === 'string') return res('No file', 'text/plain');
  const text = await f.text(), b = parse(text);
  if (!b || b.app !== APP_KIND || typeof b.html !== 'string' || !b.build) return res('That is not a Who\'s Got Who app file', 'text/plain');
  const PART = 50000, ver = String(b.build).replace(/[^A-Za-z0-9]/g, '').slice(0, 14) + Date.now().toString(36), n = Math.ceil(text.length / PART);
  for (let i = 0; i < n; i += 8) { const st = []; for (let j = i; j < Math.min(n, i + 8); j++) st.push(db.prepare('INSERT OR REPLACE INTO apppart (ver, i, d) VALUES (?1, ?2, ?3)').bind(ver, j, text.slice(j * PART, (j + 1) * PART))); await db.batch(st); }
  await db.prepare("INSERT OR REPLACE INTO appmeta (k, v) VALUES ('cur', ?1)").bind(JSON.stringify({ ver, n })).run();
  await db.prepare('DELETE FROM apppart WHERE ver != ?1').bind(ver).run();
  appCache = null;
  return res('Installed ' + b.build, 'text/plain');
}

export default {
  async fetch(request, env) {
    const p = new URL(request.url).pathname;
    if (p.startsWith('/api/') && p !== '/api/health') return api(request, env, p.slice(5));
    if (p === '/robots.txt') return res('User-agent: *\nDisallow: /\n', 'text/plain');
    if (p === '/admin') return request.method === 'POST' ? adminInstall(request, env) : res(ADMIN_PAGE, 'text/html; charset=utf-8');
    const app = await loadApp(env.DB);
    if (p === '/api/health') {
      const g = await env.DB.prepare("SELECT v FROM appmeta WHERE k = 'ghlast'").first().catch(() => null);
      return json({ ok: !!app, app: APP_KIND, build: app ? app.build : null, label: app ? app.label : null, loader: LOADER, updater: g ? parse(g.v, null) : null });
    }
    if (!app) return res(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="${PLAIN};text-align:center"><h2>Almost ready</h2><p>The first version is being installed. Try again in a few minutes.</p>`, 'text/html; charset=utf-8');
    if (p === '/' || p === '/index.html') {
      const tag = '"' + app.ver + '"';
      if (request.headers.get('If-None-Match') === tag) return new Response(null, { status: 304, headers: { ETag: tag, 'Cache-Control': KEEP } });
      return res(app.html, 'text/html; charset=utf-8', { ETag: tag, 'Cache-Control': KEEP });
    }
    if (p === '/sw.js') return res(app.sw, 'application/javascript; charset=utf-8');
    if (p === '/manifest.webmanifest') return res(app.manifest, 'application/manifest+json');
    if (p === '/icon.svg') return res(app.icon_svg, 'image/svg+xml');
    if (p === '/icon-192.png') return res(b64bytes(app.i192), 'image/png');
    if (p === '/icon-512.png') return res(b64bytes(app.i512), 'image/png');
    if (p === '/apple-touch-icon.png' || p === '/apple-touch-icon-precomposed.png') return res(b64bytes(app.apple), 'image/png');
    return new Response('Not found', { status: 404, headers: SAFE });
  }
};
