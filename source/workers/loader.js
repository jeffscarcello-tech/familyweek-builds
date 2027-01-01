/* parts copied from Scarce workers/loader.js (read only original): one-time codes, phone keys, install page */
// Who's Got Who site Worker (loader): serves the app installed in D1 by whosgotwho-updater,
// keeps the family's records, and decides what each phone may see.
// Settings you might change are right here:
const LOADER = 'l14';
const APP_KIND = 'whosgotwho';
const MAX_PHONES = 15;      // phones that can be connected
const INVITE_HOURS = 48;    // "Add a phone" codes work this long, once
const BAD_CODES = 10;       // wrong codes allowed per network per hour
// Set in Cloudflare, never here: SETUP_CODE (first parent phone, works once), ADMIN_PASSWORD (backup install page), SUPPORT_EMAIL,
// LINK_KEY (locks the saved calendar links and the key phone alerts are signed with; changing it means adding the calendars again),
// RESEND_API_KEY (sends the emails), MAIL_ONLY_TO (who may get email: addresses with commas, or the word anyone; empty means nobody),
// OWNER_EMAIL (may be left out: the one address that can start an empty family by email)
const MAIL_FROM = "Who's Got Who <whosgotwho@shotpulse.app>";
/* the app's own schedule code, put in by worker.mjs */
/*__SHARED__*/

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
  p: ['n', 'a', 'm', 'as', '_del'],   // as: the same place under another name
  e: ['who', 'sp', 'kd', 't', 'p', 'when', 'early', 'rep', 'x', 'root', '_del'],
  o: ['sp', 'kd', 't', 'p', 'when', 'early', 'x', 'gone', '_del'],
  n: ['t', '_del'],
  s: ['early', '_del'],
  d: ['a', 'b', 'all', 'with', 'withs', 'go', '_del'],   // go: on the way, or got them
  i: ['sp', 'k', 't', 'o', '_del'],
  j: ['k', 't', 'm', 'r', 'o', '_del'],   // a team job on one date
  z: ['no', 'keep'],   // answers about calendar changes, and one "seen until" time per parent, see SEEN
  k: ['_del'],   // and one field per tick, see TICK
};
const ID_RE = /^([mpeonsdikjz])_[A-Za-z0-9]{1,24}(_\d{8}_[a-z])?$/;
const TICK = /^(m_[A-Za-z0-9]{1,24})\.i_[A-Za-z0-9]{1,24}$/;   // person.thing to pack
const SEEN = /^m_[A-Za-z0-9]{1,24}$/;
/* c_ (calendars) and f_ (what a calendar says about an event) are written here only, never by a phone */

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
    db.prepare('CREATE TABLE IF NOT EXISTS src (id TEXT PRIMARY KEY, enc TEXT NOT NULL, host TEXT NOT NULL, cfg TEXT NOT NULL, ok INTEGER NOT NULL, err TEXT NOT NULL, busy INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS srcev (src TEXT NOT NULL, k TEXT NOT NULL, base TEXT NOT NULL, ev TEXT NOT NULL, miss INTEGER NOT NULL, PRIMARY KEY (src, k))'),
    db.prepare("CREATE TABLE IF NOT EXISTS mailset (mem TEXT PRIMARY KEY, addr TEXT NOT NULL DEFAULT '', t TEXT NOT NULL DEFAULT '06:30', live INTEGER NOT NULL DEFAULT 0, want TEXT NOT NULL DEFAULT '', code TEXT NOT NULL DEFAULT '', tries INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL DEFAULT 0, tok TEXT NOT NULL, site TEXT NOT NULL, u INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, bad INTEGER NOT NULL DEFAULT 0)"),
    db.prepare('CREATE TABLE IF NOT EXISTS way (mem TEXT PRIMARY KEY, addr TEXT NOT NULL)'),
    db.prepare("CREATE TABLE IF NOT EXISTS mailin (k TEXT PRIMARY KEY, code TEXT NOT NULL DEFAULT '', tries INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL, n INTEGER NOT NULL, hr INTEGER NOT NULL)"),
    db.prepare('CREATE TABLE IF NOT EXISTS mailed (k TEXT PRIMARY KEY, at INTEGER NOT NULL, st TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS face (id TEXT PRIMARY KEY, mem TEXT NOT NULL, k TEXT NOT NULL, cnt INTEGER NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, last INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS facephone (face TEXT NOT NULL, phone TEXT NOT NULL, PRIMARY KEY (face, phone))'),
    db.prepare('CREATE TABLE IF NOT EXISTS pkch (ch TEXT PRIMARY KEY, kind TEXT NOT NULL, uid TEXT NOT NULL, exp INTEGER NOT NULL)'),
    db.prepare("CREATE TABLE IF NOT EXISTS push (phone TEXT PRIMARY KEY, ep TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, cfg TEXT NOT NULL, site TEXT NOT NULL, last INTEGER NOT NULL DEFAULT 0, bad INTEGER NOT NULL DEFAULT 0)"),
    db.prepare('CREATE TABLE IF NOT EXISTS alerted (k TEXT PRIMARY KEY, phone TEXT NOT NULL, at INTEGER NOT NULL, till INTEGER NOT NULL, st TEXT NOT NULL, msg TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS feed (mem TEXT PRIMARY KEY, h TEXT NOT NULL UNIQUE, made INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)'),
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
  const [id, f, v] = c, m = ID_RE.exec(id || ''); if (!m || v === undefined || (FIELDS[m[1]].indexOf(f) < 0 && !(m[1] === 'k' && TICK.test(f) && typeof v === 'boolean') && !(m[1] === 'z' && SEEN.test(f) && typeof v === 'number'))) return null;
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
    if (id[0] === 'i' && (rec[id].k == null || date(rec[id].k))) ok.add(id);
    if (id[0] === 'j' && rec[id].k != null && date(rec[id].k)) ok.add(id); }
  [...places].forEach(p => { if (rec[p] && rec[p].as) places.add(rec[p].as); });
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
  for (const m of drop) await db.batch([db.prepare('DELETE FROM push WHERE phone IN (SELECT id FROM phone WHERE mem = ?1)').bind(m), db.prepare('UPDATE phone SET gone = 1 WHERE mem = ?1').bind(m), db.prepare('DELETE FROM invite WHERE mem = ?1').bind(m), db.prepare('DELETE FROM mailset WHERE mem = ?1').bind(m), db.prepare('DELETE FROM way WHERE mem = ?1').bind(m), db.prepare('DELETE FROM feed WHERE mem = ?1').bind(m), db.prepare('DELETE FROM face WHERE mem = ?1').bind(m)]);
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
const tooMany = () => json({ error: 'full', message: 'This family already has ' + MAX_PHONES + ' phones. Remove one in Settings first.' }, 400);
async function newPhone(db, mem, dev) {
  const key = rand(40), id = 'ph' + rand(10), now = Date.now();
  await db.prepare('INSERT INTO phone (id, mem, dev, keyhash, created, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?5)').bind(id, mem, dev, await sha('wgkey:' + key), now).run();
  return { ok: true, key, me: { id, mem }, face: !!(await db.prepare('SELECT id FROM face WHERE mem = ?1 LIMIT 1').bind(mem).first()) };
}
/* the parent with this first name, made if there is none yet */
async function parentNamed(db, name) {
  const rows = (await db.prepare("SELECT a.id AS id, a.v AS v FROM fld a JOIN fld r ON r.id = a.id AND r.f = 'role' AND r.v = '\"parent\"' WHERE a.f = 'n' AND NOT EXISTS (SELECT 1 FROM fld d WHERE d.id = a.id AND d.f = '_del' AND d.v = 'true')").all()).results || [];
  const old = rows.find(r => String(parse(r.v)).toLowerCase() === name.toLowerCase()), mem = old ? old.id : 'm_' + rand(12);
  if (!old) { const u = Date.now(); await db.batch([['n', name], ['role', 'parent'], ['drv', true], ['c', rows.length], ['o', u]].map(x => putField(db, mem, x[0], x[1], u, 'setup'))); }
  return mem;
}
/* ---------- getting in with an email address ----------
   Only an address the family already knows gets a code: one a parent confirmed for their emails (mailset), one a parent typed for somebody
   (way), or the owner's (OWNER_EMAIL, a secret), who can also start an empty family. Any other address gets the very same answer and no
   email, so nobody can find out who is in here. An empty address in way means a parent turned email off for that person. */
const ADDR = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/, cleanAddr = a => { a = String(a || '').trim().toLowerCase(); return a.length <= 120 && ADDR.test(a) ? a : ''; }, IN_MINUTES = 15;
async function whoseAddr(env, a) {
  const db = env.DB, gone = "NOT EXISTS (SELECT 1 FROM fld d WHERE d.id = q.mem AND d.f = '_del' AND d.v = 'true')";
  const all = (await db.prepare("SELECT q.mem AS mem, n.v AS n, w.addr AS w FROM (SELECT mem FROM mailset WHERE LOWER(addr) = ?1 UNION SELECT mem FROM way WHERE addr = ?1) q JOIN fld n ON n.id = q.mem AND n.f = 'n' LEFT JOIN way w ON w.mem = q.mem WHERE " + gone + ' ORDER BY n.v').bind(a).all()).results || [];
  const on = all.filter(x => x.w !== '').map(x => ({ mem: x.mem, n: String(parse(x.n)) })); let owner = false;
  if (!on.length && String(env.OWNER_EMAIL || '').trim().toLowerCase() === a) owner = !all.length || !(await db.prepare("SELECT p.id FROM phone p JOIN fld r ON r.id = p.mem AND r.f = 'role' AND r.v = '\"parent\"' WHERE p.gone = 0 LIMIT 1").first());   // turned off after a lost phone: only when no parent is left to help
  return { on, owner };
}
async function mailIn(request, env, op, ctx) {
  const db = env.DB, now = Date.now(), no = (error, message, st) => json({ error, message }, st || 400); let b; try { b = await body(request, 2000); } catch (e) { return json({ error: 'bad' }, 400); }
  const a = cleanAddr(b.addr); if (!a) return no('addr', 'That does not look like an email address.'); const k = await sha('in:' + a);
  if (op === 'in-code') {
    if (!env.RESEND_API_KEY || !env.MAIL_ONLY_TO) return no('setup', NOMAIL.setup);
    const s = await strikes(db, request, 'in'); if (s.n >= 12) return no('locked', 'That is a lot of emails. Try again in an hour.', 429); await s.add();
    const hr = Math.floor(now / 3600000), r = await db.prepare("INSERT INTO mailin (k, exp, n, hr) VALUES (?1, ?2, 1, ?3) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN hr = excluded.hr THEN n + 1 ELSE 1 END, hr = excluded.hr RETURNING n").bind(k, now + IN_MINUTES * 60000, hr).first();
    if (r.n > 5) return no('locked', 'That is a lot of emails. Use the newest code, or try again in an hour.', 429);
    /* after the answer, so how long it takes says nothing about the address either */
    const later = (async () => {
      await db.prepare('DELETE FROM mailin WHERE exp < ?1').bind(now - 7200000).run(); const w = await whoseAddr(env, a); if (!w.on.length && !w.owner) return;
      const c = rand(6, '0123456789'); await db.prepare('UPDATE mailin SET code = ?2, tries = 0, exp = ?3 WHERE k = ?1').bind(k, await sha('in:' + a + ':' + c), now + IN_MINUTES * 60000).run();
      await send(env, a, withFamily([], W => W.code(c)), 'wgw-in-' + rand(24));
    })().catch(e => console.error('in', e && e.message)); if (ctx && ctx.waitUntil) ctx.waitUntil(later); else await later;
    return json({ ok: true });
  }
  const s = await strikes(db, request, 'join'); if (s.n >= BAD_CODES) return no('locked', 'Too many tries from this network. Try again in an hour.', 429);
  const wrong = async () => { await s.add(); return no('code', 'That code is not right, or it has run out. Check the newest email.'); };
  /* a try is counted before it is checked, so guesses sent all at once do not get extra tries */
  const row = await db.prepare("UPDATE mailin SET tries = tries + 1 WHERE k = ?1 AND code != '' AND tries < 5 AND exp > ?2 RETURNING code").bind(k, now).first();
  if (!row || !same(row.code, await sha('in:' + a + ':' + String(b.code || '').replace(/\D/g, '')))) return wrong();
  const more = async x => { await db.prepare('UPDATE mailin SET tries = 0 WHERE k = ?1').bind(k).run(); return json(x, 400); };   // the code is right and still good
  const w = await whoseAddr(env, a), name = cleanName(b.name), me = w.on.length === 1 ? w.on[0] : w.on.find(x => x.mem === b.who); if (!w.on.length && !w.owner) return wrong();
  if (w.on.length && !me) return more({ error: 'who', people: w.on }); if (!w.on.length && !name) return more({ error: 'name', message: 'What is your first name?' });
  if ((await db.prepare('SELECT COUNT(*) AS n FROM phone WHERE gone = 0').first()).n >= MAX_PHONES) { await more({}); return tooMany(); }
  if (!await db.prepare("UPDATE mailin SET code = '' WHERE k = ?1 AND code = ?2 RETURNING k").bind(k, row.code).first()) return wrong();
  let mem = me && me.mem; if (!mem) { mem = await parentNamed(db, name); await db.prepare('INSERT OR REPLACE INTO way (mem, addr) VALUES (?1, ?2)').bind(mem, a).run(); }
  return json(await newPhone(db, mem, cleanName(b.device) || 'Phone'));
}
/* for parents: who can get in by email. An address a parent confirmed for their own emails is not shown to the others. */
async function ways(db) {
  const w = {}; ((await db.prepare("SELECT mem FROM mailset WHERE addr != ''").all()).results || []).forEach(r => { w[r.mem] = { own: true }; });
  ((await db.prepare('SELECT mem, addr FROM way').all()).results || []).forEach(r => { w[r.mem] = r.addr ? { addr: r.addr } : { off: true }; }); return w;
}
async function join(request, env) {
  const db = env.DB, s = await strikes(db, request, 'join');
  if (s.n >= BAD_CODES) return json({ error: 'locked', message: 'Too many tries from this network. Try again in an hour.' }, 429);
  let b; try { b = await body(request, 2000); } catch (e) { return json({ error: 'bad' }, 400); }
  const code = cleanCode(b.code), dev = cleanName(b.device) || 'Phone', name = cleanName(b.name);
  const wrong = async m => { await s.add(); return json({ error: 'code', message: m }, 400); };
  const n = await db.prepare('SELECT COUNT(*) AS n FROM phone WHERE gone = 0').first();
  const setup = cleanCode(env.SETUP_CODE);
  if (setup.length >= 8 && same(code, setup)) {          // the first parent phone (or a new code after every parent phone was lost)
    const k = 'setup:' + await sha('setup:' + setup);
    if (await db.prepare('SELECT v FROM appmeta WHERE k = ?1').bind(k).first()) return wrong('That code was already used. Ask a parent for a new one.');
    if (!name) return json({ error: 'name', message: 'What is your first name?' }, 400);
    if (n.n >= MAX_PHONES) return tooMany();
    const got = await db.prepare("INSERT INTO appmeta (k, v) VALUES (?1, '1') ON CONFLICT(k) DO NOTHING RETURNING k").bind(k).first();
    if (!got) return wrong('That code was already used. Ask a parent for a new one.');
    return json(await newPhone(db, await parentNamed(db, name), dev));
  }
  const h = await sha('inv:' + code), inv = code.length === 8 ? await db.prepare('SELECT mem, exp, used FROM invite WHERE code = ?1').bind(h).first() : null;
  if (!inv) return wrong('That code is not right. Check it and try again.');
  if (inv.used) return wrong('That code was already used. Ask for a new one.');
  if (inv.exp < Date.now()) return wrong('That code has expired. Ask for a new one.');
  if (n.n >= MAX_PHONES) return tooMany();
  if (!await db.prepare('UPDATE invite SET used = 1 WHERE code = ?1 AND used = 0 RETURNING code').bind(h).first()) return wrong('That code was already used. Ask for a new one.');
  return json(await newPhone(db, inv.mem, dev));
}

/* ---------- calendars and league schedules ----------
   A link is a secret: it is kept encrypted here (table src), and no answer, record or log ever has it in it.
   What a calendar says about an event is kept apart (record f_<event>) from the family's event (e_<event>). The event follows
   the calendar only while the two agree, so a time or place changed by hand stays. Drivers, packing and notes are never touched. */
const CAL_MAX = 3000000, CAL_AHEAD = 400, CAL_MANY = 400;     // biggest file read, days ahead, events from one calendar
const AGENT = 'Mozilla/5.0 (compatible; WhosGotWho family schedule reader)';
const LEAGUES = {
  hwm: { name: 'Hockey Winnipeg A, male', host: 'hockeywinnipeg.ca', kind: 'hw', urls: ['https://www.hockeywinnipeg.ca/a-male-team-schedules', 'https://www.hockeywinnipeg.ca/a-male-hockey-2nd-half-schedule'] },
  hwf: { name: 'Hockey Winnipeg A, female', host: 'hockeywinnipeg.ca', kind: 'hw', urls: ['https://www.hockeywinnipeg.ca/a-female-team-schedules', 'https://www.hockeywinnipeg.ca/a-female-hockey-2nd-half-schedule'] },
  aa: { name: 'Winnipeg AA', host: 'winnipegaa.com', kind: 'aa', url: 'https://winnipegaa.com/schedule' },
};
const SAY = {
  link: 'That does not look like a calendar link. It should start with https:// or webcal://', secret: 'Calendars are not switched on for this site yet.',
  gone: 'That link does not work any more.', private: 'That calendar is private. Ask the team for its share or subscribe link.', slow: 'The site took too long to answer.', down: 'The site is not working right now.',
  big: 'That calendar is too big to read.', not: 'That link opens a page, not a calendar. Look for Subscribe or Export in the team app.', empty: 'There are no upcoming events on it.', changed: 'The league changed its page, so the app cannot read it. Please report it.', team: 'That team is not on the schedule.', blocked: 'The league\'s site would not let the app in. Try again later.',
};
class CalError extends Error { constructor(code) { super(code); this.code = code; } }
const bad = code => { throw new CalError(code); };
const iso = ms => new Date(ms).toISOString().slice(0, 10), plus = (d, n) => iso(day(d) + n * 864e5), pad = n => String(n).padStart(2, '0');
const WPG = -300 * 60000;                                      // Manitoba: 5 hours behind UTC all year since November 1, 2026 (js/time.js)
const local = ms => { const s = new Date(ms + WPG).toISOString(); return { d: s.slice(0, 10), t: s.slice(11, 16) }; };
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const cut = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();

async function linkKey(env) { if (!env.LINK_KEY) bad('secret'); return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wg-links:' + env.LINK_KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function lock(env, t) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await linkKey(env), new TextEncoder().encode(t))); return btoa(String.fromCharCode(...iv, ...c)); }
async function unlock(env, s) { const b = b64bytes(s); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await linkKey(env), b.slice(12))); }

/* only public https addresses */
function safeUrl(s) {
  let u; try { u = new URL(s); } catch (e) { bad('link'); }
  const h = u.hostname.toLowerCase(); if (u.protocol !== 'https:' || u.port || u.username || u.password || !/^[a-z0-9.-]+\.[a-z][a-z0-9-]*[a-z0-9]$/.test(h) || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|onion|arpa)$/.test(h)) bad('link');
  return u;
}
/* what a parent pasted -> {url, lg}. Google's page and "add" links are turned into its calendar file. */
function cleanLink(raw) {
  let s = String(raw || '').replace(/[\s"'<>]+/g, ''); if (s.length > 2000) bad('link'); s = s.replace(/^((webcals?|https?):)?\/\//i, 'https://'); if (/^[a-z0-9-]+(\.[a-z0-9-]+)+[/?]/i.test(s)) s = 'https://' + s; if (!/^https:\/\//i.test(s)) bad('link');   // some phones and browsers copy a link without its beginning
  const u = safeUrl(s), h = u.hostname.toLowerCase().replace(/^www\./, '');
  if (h === 'hockeywinnipeg.ca' && /team-schedules|2nd-half/.test(u.pathname)) return { lg: /female/.test(u.pathname) ? 'hwf' : 'hwm' }; if (h === 'winnipegaa.com') return { lg: 'aa' };
  if (h === 'calendar.google.com' && !/\/ical\//.test(u.pathname)) { let id = u.searchParams.get('src') || ''; const c = u.searchParams.get('cid'); if (!id && c) { if (/@/.test(c)) id = c; else try { id = atob(c.replace(/-/g, '+').replace(/_/g, '/')); } catch (e) {} } if (/@/.test(id)) return { url: 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics' }; }
  return { url: u.href };
}
async function read(url) {
  const stop = AbortSignal.timeout(15000);
  try {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(safeUrl(url).href, { redirect: 'manual', signal: stop, headers: { 'User-Agent': AGENT, Accept: 'text/calendar, text/html, application/json;q=0.9, */*;q=0.5' } });
      if (r.status >= 300 && r.status < 400 && r.headers.get('Location')) { url = new URL(r.headers.get('Location'), url).href; continue; }
      if (r.status === 404 || r.status === 410) bad('gone'); if (r.status === 401 || r.status === 403) bad('private'); if (!r.ok) bad('down');
      const parts = [], rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > CAL_MAX) { rd.cancel().catch(() => {}); bad('big'); } parts.push(value); }
      const all = new Uint8Array(n); let p = 0; parts.forEach(x => { all.set(x, p); p += x.length; }); return new TextDecoder().decode(all).replace(/^\ufeff/, '');
    }
    bad('gone');
  } catch (e) { if (e instanceof CalError) throw e; bad(stop.aborted ? 'slow' : 'down'); }
}

/* ---- time zones: Winnipeg times are taken as they are written, everything else is turned into Winnipeg time ---- */
const ZONES = { 'eastern standard time': 'America/Toronto', 'mountain standard time': 'America/Edmonton', 'pacific standard time': 'America/Vancouver', 'atlantic standard time': 'America/Halifax', 'canada central standard time': 'America/Regina', utc: 'UTC', gmt: 'UTC', 'etc/utc': 'UTC' };
const fmts = {};
function zone(id) {
  const s = String(id || '').replace(/^\/[^/]+\/[^/]+\//, '').trim(), l = s.toLowerCase(); if (!s || /winnipeg/.test(l) || l === 'central standard time') return '';   // Outlook's name for a Winnipeg calendar
  const z = ZONES[l] || s; if (fmts[z] === undefined) try { fmts[z] = new Intl.DateTimeFormat('en-CA', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { fmts[z] = null; }
  return fmts[z] ? z : '';
}
const wallMs = (d, t) => day(d) + (+t.slice(0, 2) * 60 + +t.slice(3, 5)) * 60000;
function moment(d, t, z) {
  const g = wallMs(d, t); if (!z) return g - WPG; if (z === 'UTC') return g;
  const off = ms => { const p = {}; fmts[z].formatToParts(ms).forEach(x => { p[x.type] = x.value; }); return wallMs(p.year + '-' + p.month + '-' + p.day, p.hour + ':' + p.minute) - Math.floor(ms / 60000) * 60000; };
  return g - off(g - off(g));
}

/* ---- calendar files (ICS) ---- */
const untext = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
function lines(text) {
  const out = []; let ev = null, skip = 0;
  text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).forEach(l => {
    const m = /^([A-Za-z0-9-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:]*))*):(.*)$/.exec(l); if (!m) return; const n = m[1].toUpperCase(), v = m[3].trim();
    if (n === 'BEGIN') { if (!ev && v.toUpperCase() === 'VEVENT') { ev = {}; out.push(ev); } else if (ev) skip++; return; } if (n === 'END') { if (skip) skip--; else if (v.toUpperCase() === 'VEVENT') ev = null; return; }
    if (!ev || skip) return; const par = {}; (m[2].match(/;[^=;:]+=(?:"[^"]*"|[^;:]*)/g) || []).forEach(p => { const i = p.indexOf('='); par[p.slice(1, i).toUpperCase()] = p.slice(i + 1).replace(/"/g, ''); }); (ev[n] = ev[n] || []).push({ v, par });
  });
  return out;
}
function dt(p, v) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(?:\d\d)?(Z)?)?$/.exec(v || (p && p.v) || ''); if (!m) return null; const d = m[1] + '-' + m[2] + '-' + m[3]; if (isNaN(day(d)) || iso(day(d)) !== d) return null;
  if (!m[4]) return { d, all: true, ms: day(d) }; const t = m[4] + ':' + m[5], z = m[6] ? 'UTC' : zone(p.par.TZID); return { d, t, z, ms: moment(d, t, z) };
}
const DOWS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], dow = d => (new Date(day(d)).getUTCDay() + 6) % 7, mon = d => plus(d, -dow(d));
/* the dates a rule makes, from its first date on (own time zone), up to `to` */
function ruleDates(R, s, to) {
  const f = R.FREQ, iv = Math.max(1, +R.INTERVAL || 1), max = R.COUNT ? +R.COUNT : 5000, by = (R.BYDAY || '').split(',').filter(Boolean).map(x => { const m = /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(x); return m && [m[1] ? +m[1] : 0, DOWS.indexOf(m[2])]; }).filter(Boolean), md = (R.BYMONTHDAY || '').split(',').filter(Boolean).map(Number), mo = (R.BYMONTH || '').split(',').filter(Boolean).map(Number), pos = (R.BYSETPOS || '').split(',').filter(Boolean).map(Number), out = [];
  const U = R.UNTIL ? dt({ par: {} }, R.UNTIL) : null, ends = d => (U ? (U.all ? d > U.d : s.all ? d > local(U.ms).d : moment(d, s.t, /Z$/.test(R.UNTIL) ? s.z : '') > (/Z$/.test(R.UNTIL) ? U.ms : wallMs(U.d, U.t) - WPG)) : false);
  const month = (y, m) => { const n = new Date(Date.UTC(y, m, 0)).getUTCDate(), all = Array.from({ length: n }, (_, i) => y + '-' + pad(m) + '-' + pad(i + 1)); let l;
    if (by.length) l = all.filter((d, i) => by.some(b => b[1] === dow(d) && (!b[0] || (b[0] > 0 ? Math.floor(i / 7) + 1 === b[0] : Math.floor((n - 1 - i) / 7) + 1 === -b[0]))) && (!md.length || md.indexOf(i + 1) >= 0)); else l = (md.length ? md : [+s.d.slice(8)]).map(x => all[x < 0 ? n + x : x - 1]).filter(Boolean).sort();
    return pos.length ? pos.map(x => l[x < 0 ? l.length + x : x - 1]).filter(Boolean).sort() : l; };
  for (let i = 0; i < 5000; i++) {
    let l;
    if (f === 'DAILY') { const d = plus(s.d, i * iv); l = by.length && !by.some(b => b[1] === dow(d)) ? [] : [d]; if (d > to) break; }
    else if (f === 'WEEKLY') { const w = plus(R.WKST === 'SU' ? plus(s.d, -((dow(s.d) + 1) % 7)) : mon(s.d), i * iv * 7); if (w > to) break; const days = by.length ? by.map(b => b[1]) : [dow(s.d)]; l = Array.from({ length: 7 }, (_, k) => plus(w, k)).filter(d => days.indexOf(dow(d)) >= 0); }
    else if (f === 'MONTHLY') { const k = +s.d.slice(0, 4) * 12 + +s.d.slice(5, 7) - 1 + i * iv, y = Math.floor(k / 12), m = k % 12 + 1; if (y + '-' + pad(m) > to.slice(0, 7)) break; l = month(y, m); }
    else if (f === 'YEARLY') { const y = +s.d.slice(0, 4) + i * iv; if (String(y) > to.slice(0, 4)) break; l = [].concat(...(mo.length ? mo : [+s.d.slice(5, 7)]).map(m => month(y, m))); }
    else return [s.d];
    for (const d of l) { if (d < s.d || (mo.length && mo.indexOf(+d.slice(5, 7)) < 0)) continue; if (d > to || ends(d) || out.length >= max) return out; out.push(d); }
  }
  return out;
}
function when(a, b, adj) {      // start and end -> how the app writes it down
  if (a.all) { const last = b && b.all && b.d > a.d ? plus(b.d, -1) : a.d; return last > a.d ? { d: a.d, all: true, end: last } : { d: a.d, all: true }; }
  const s = local(a.ms + adj), e = b && !b.all && b.ms > a.ms ? local(b.ms + adj) : null; if (e && b.ms - a.ms > 20 * 3600000) return e.d > s.d ? { d: s.d, all: true, end: e.d } : { d: s.d, all: true };
  return e ? { d: s.d, s: s.t, e: e.t } : { d: s.d, s: s.t };
}
const kindOf = t => (/practi[cs]e|\bice time\b|training/i.test(t) ? 'practice' : /tourn|regatta|jamboree/i.test(t) ? 'tournament' : /workout|dryland/i.test(t) ? 'workout' : /\bgame\b|\bmatch\b|\bvs?\b\.?|\sat\s|@/i.test(t) ? 'game' : 'other');
const OFF = /\bcancel+ed\b|\bpostponed\b/i, TBD = /\bT\.?B\.?[DAC]\b/i;
function readIcs(text, from, to, adj) {
  if (!/BEGIN:VCALENDAR/i.test(text.slice(0, 5000))) bad('not');
  const one = (e, k) => (e[k] ? e[k][0] : null), byUid = {}, out = [], used = {};
  lines(text).forEach((e, i) => { const s = dt(one(e, 'DTSTART')); if (!s) return; const uid = (one(e, 'UID') || { v: 'x' + i }).v.replace(/_R\d{8}(T\d{6}Z?)?(?=@|$)/, ''), u = (byUid[uid] = byUid[uid] || { main: [], over: [] }); (one(e, 'RECURRENCE-ID') ? u.over : u.main).push({ e, s }); });
  const make = (e, s, k, base) => {
    let b = dt(one(e, 'DTEND')); if (!b && one(e, 'DURATION')) { const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(one(e, 'DURATION').v); if (m) { const ms = (((+m[1] || 0) * 7 + (+m[2] || 0)) * 24 + (+m[3] || 0)) * 3600000 + (+m[4] || 0) * 60000; b = s.all ? { all: true, d: plus(s.d, Math.round(ms / 864e5)) } : { ms: s.ms + ms }; } }
    else if (b) { const s0 = dt(one(e, 'DTSTART')); b = s0.all ? (b.all ? { all: true, d: plus(s.d, Math.round((day(b.d) - day(s0.d)) / 864e5)) } : null) : b.all ? null : { ms: s.ms + b.ms - s0.ms }; }
    const t = cut(untext((one(e, 'SUMMARY') || { v: '' }).v), 80), loc = cut(untext((one(e, 'LOCATION') || { v: '' }).v), 200); let w = when(s, b, adj);
    if (TBD.test(t) && (w.all ? !w.end : w.s === '00:00')) w = { d: w.d, tbd: true };
    if (w.d < from || w.d > to) return; while (used[k]) k += '+'; used[k] = 1; out.push({ k, base, t, w, loc: TBD.test(loc) && loc.length < 8 ? '' : loc, x: /^CANCELLED$/i.test((one(e, 'STATUS') || { v: '' }).v) || OFF.test(t), kd: kindOf(t) });
  };
  Object.keys(byUid).forEach(uid => {
    const { main, over } = byUid[uid], occ = {}, seq = m => +((one(m.e, 'SEQUENCE') || { v: 0 }).v) || 0, solo = main.filter(m => !m.e.RRULE && !m.e.RDATE), rep = main.filter(m => m.e.RRULE || m.e.RDATE);
    solo.sort((a, b) => seq(b) - seq(a)).forEach((m, i) => { if (!over.length || !i) occ[m.s.ms] = { k: uid + (i ? '#' + m.s.d : ''), e: m.e, s: m.s }; });
    rep.forEach(m => {
      const R = {}; if (m.e.RRULE) m.e.RRULE[0].v.toUpperCase().split(';').forEach(p => { const i = p.indexOf('='); R[p.slice(0, i)] = p.slice(i + 1); });
      const ex = {}; (m.e.EXDATE || []).forEach(p => p.v.split(',').forEach(v => { const x = dt(p, v); if (x) ex[x.ms] = 1; if (x && x.all) ex['d' + x.d] = 1; }));
      const l = m.e.RRULE ? ruleDates(R, m.s, plus(to, 31)) : [m.s.d]; if (l[0] !== m.s.d) l.unshift(m.s.d);
      const pts = l.map(d => (m.s.all ? { d, all: true, ms: day(d) } : { d, t: m.s.t, z: m.s.z, ms: moment(d, m.s.t, m.s.z) })); (m.e.RDATE || []).forEach(p => p.v.split(',').forEach(v => { const x = dt(p, v.split('/')[0]); if (x) pts.push(x); }));
      /* named by its week and place in that week, so moving Tuesdays to Wednesdays keeps every date's driver */
      const n = {}; pts.forEach(p => { const w = mon(p.d), i = (n[w] = (n[w] || 0) + 1); if (p.d < plus(from, -31) || ex[p.ms] || ex['d' + p.d]) return; occ[p.ms] = { k: uid + '#' + w + '.' + i, e: m.e, s: p }; });
    });
    over.forEach(m => { const r = dt(one(m.e, 'RECURRENCE-ID')), o = occ[r && r.ms] || (r && r.all && Object.values(occ).find(z => z.s.d === r.d)); if (o) { o.e = m.e; o.s = m.s; o.own = 1; } else if (r && !rep.length) occ['o' + r.ms] = { k: uid + '#' + r.d, e: m.e, s: m.s }; else if (r && m.s.d >= from) occ['o' + r.ms] = { k: uid + '#' + mon(r.d) + '.' + r.d, e: m.e, s: m.s }; });
    Object.values(occ).forEach(o => make(o.e, o.s, o.k, uid));
  });
  return out.sort((a, b) => (a.w.d + (a.w.s || '') < b.w.d + (b.w.s || '') ? -1 : 1));
}

/* ---- league pages ---- */
const cell = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#0?39;|&rsquo;|&#8217;/g, "'").replace(/&quot;/g, '"').replace(/&amp;|&#038;/g, '&').replace(/\s+/g, ' ').trim();
/* "7:15" is evening unless it says AM */
function clock(s) { const m = /^(\d{1,2}):(\d\d)\s*([ap])?\.?m?\.?$/i.exec(s || ''); if (!m || +m[1] > 23) return null; let h = +m[1]; if (h < 13) h = h % 12 + ((m[3] || 'p').toLowerCase() === 'p' ? 12 : 0); return pad(h) + ':' + m[2]; }
/* Hockey Winnipeg: a table with each game once per team. The rows are in the page, or in a second file the page asks for. */
async function hwRows(url) {
  const h = await read(url), at = h.indexOf('TSDiv'); if (at < 0) bad('changed'); let out = [];
  const heads = (/<tr[^>]*>((?:(?!<\/tr>)[\s\S])*TSTeam[\s\S]*?)<\/tr>/.exec(h) || ['', ''])[1].split(/<\/th>/).map(cell), ix = ['Division', 'Team', 'Date', 'Time', 'Arena', 'Home', 'Visitor'].map(n => heads.indexOf(n)), re = /<tr[^>]*ninja_table_row_\d+[^>]*>([\s\S]*?)<\/tr>/g; let m;
  if (ix.every(i => i >= 0)) while ((m = re.exec(h))) { const c = m[1].split(/<\/td>/).map(cell); if (c.length >= 10) out.push(ix.map(i => c[i])); }
  if (!out.length) {
    for (const q of h.matchAll(/"data_request_url":"([^"]+)"/g)) { const u = q[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'); if (!u.startsWith('https://www.hockeywinnipeg.ca/')) continue; const j = parse(await read(u)); if (!Array.isArray(j)) continue; const r = j.map(x => x.value || x); if (r[0] && r[0].TSTeam) { out = r.map(x => [x.TSDiv, x.TSTeam, x.TSDateOnly, x.TSTime, x.TSArena, x.TST1, x.TST2].map(v => cell(String(v == null ? '' : v)))); break; } }
  }
  if (!out.length) bad('changed'); return out;
}
/* each half of the season has its own page. One that is not there yet is fine, as long as no game is known from it (see part). */
async function hwBoth(lg) {
  const part = [], got = await Promise.all(LEAGUES[lg].urls.map((u, i) => hwRows(u).then(l => l.map(r => r.concat(i + 1)), e => { if (['gone', 'changed'].indexOf(e.code) < 0) throw e; part.push((i + 1) + '|'); return []; })));
  if (part.length === got.length) bad('changed'); return { rows: got[0].concat(got[1]), part };
}
function hwGames(rows, team) {
  const n = {}, out = [];
  rows.filter(r => r[0] + '|' + r[1] === team && r[6] && !/unavail/i.test(r[4])).map(r => { const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(r[2]); return [m && +m[1] > 2000 ? m[1] + '-' + pad(m[2]) + '-' + pad(m[3]) : '', r]; }).sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([d, r]) => {
    const pair = [r[7], r[0], r[5], r[6]].join('|'), i = (n[pair] = (n[pair] || 0) + 1), home = r[5] === r[1], s = clock(r[3]);   // no game numbers here: a game is its two teams, so a new date keeps its driver
    out.push({ k: pair + '|' + i, base: pair + '|' + i, t: cut('Hockey ' + (home ? 'vs ' + r[6] : 'at ' + r[5]), 80), w: d ? (s ? { d, s } : { d, tbd: true }) : null, loc: cut(r[4], 80), x: !d, kd: 'game' });
  });
  return out;
}
const hwTeams = rows => { const s = {}; rows.forEach(r => { if (r[0] && r[1]) s[r[0] + '|' + r[1]] = [r[0], r[1]]; }); return Object.keys(s).map(v => ({ d: s[v][0], t: s[v][1], v })); };
/* Winnipeg AA: one row per game, visitor first, each with its own number */
async function aaRows(team, from) {
  const us = d => d.slice(5, 7) + '-' + d.slice(8) + '-' + d.slice(0, 4), h = await read(LEAGUES.aa.url + '?from=' + us(from) + '&to=' + us(plus(from, 300)) + (team ? '&team=' + encodeURIComponent(team) : '')); if (!/Games? from/.test(h)) bad('changed'); const out = [];
  for (const m of h.matchAll(/<tr class="d-none d-lg-block"[^>]*>([\s\S]*?)<\/tr>/g)) {
    const r = m[1], d = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s*<br/.exec(r), tm = [...r.matchAll(/<a href="[^"]*\/team\/(\d+)\/home"[^>]*>\s*([^<\s][^<]*)<\/a>\s*<span[^>]*>([^<]*)/g)], c = r.split(/<\/td>/)[2] || '', id = /\/(?:game|scoresheet)[a-z-]*\/(\d+)/.exec(r); if (!d || tm.length < 2 || !id) continue;
    const ar = /<a href="[^"]*\/arena\/\d+"([^>]*)>([^<]*)/.exec(c), ti = ar && /title="([^"]+)"/.exec(ar[1]), clk = /\d{1,2}:\d\d\s*[AP]M/i.exec(cell(c));
    out.push({ id: id[1], d: d[3] + '-' + pad(d[1]) + '-' + pad(d[2]), away: [tm[0][1], cell(tm[0][2]), cell(tm[0][3])], home: [tm[1][1], cell(tm[1][2]), cell(tm[1][3])], s: clk ? clock(clk[0]) : null, done: !clk && /final|\d+\s*-\s*\d+/i.test(cell(c)), x: OFF.test(cell(c)), loc: ar ? cell(ti ? ti[1] : ar[2]) : '' });
  }
  return out;
}
const aaGames = (rows, team) => rows.filter(g => g.home[0] === team || g.away[0] === team).map(g => ({ k: 'g' + g.id, base: 'g' + g.id, t: cut('Hockey ' + (g.home[0] === team ? 'vs ' + g.away[1] : 'at ' + g.home[1]), 80), w: g.s ? { d: g.d, s: g.s } : { d: g.d, tbd: true }, loc: cut(g.loc, 80), x: g.x, kd: 'game', done: g.done }));
const aaTeams = rows => { const s = {}; rows.forEach(g => [g.home, g.away].forEach(t => { s[t[0]] = t; })); return Object.values(s).map(t => ({ d: t[2], t: t[1], v: t[0] })); };

/* everything on one calendar, the same shape whatever it is */
async function gather(o) { try { return await reading(o); } catch (e) { if (o.lg && e.code === 'private') bad('blocked'); throw e; } }
async function reading(o) {
  const today = local(Date.now()).d, adj = [-60, 60].indexOf(o.adj) >= 0 ? o.adj * 60000 : 0; if (!o.lg) return { list: readIcs(await read(o.url), plus(today, -30), plus(today, CAL_AHEAD), adj) };
  const aa = o.lg === 'aa', both = aa ? null : await hwBoth(o.lg), rows = aa ? await aaRows(o.team, plus(today, -2)) : both.rows; if (!o.team) { const t = (aa ? aaTeams : hwTeams)(rows); if (!t.length) bad('empty'); return { teams: t.sort((a, b) => (a.d + a.t < b.d + b.t ? -1 : 1)) }; }
  const list = (aa ? aaGames : hwGames)(rows, o.team); if (!list.length) bad(aa ? 'empty' : 'team'); return { list, part: aa ? [] : both.part };
}
const last = w => (w.all && w.end) || w.d, sameW = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
const coming = (list, today) => list.filter(i => i.w && last(i.w) >= today && !i.done);
/* "Example Arena, 1 Example Road" -> its name and its address */
function placeOf(loc) { const a = loc.split(/\s*,\s*/), n = /[a-z]/i.test(a[0]) ? a[0] : loc; return { n: cut(n, 60), a: loc.length > n.length ? cut(loc, 120) : '' }; }

/* ---- putting one reading into the schedule ---- */
async function reconcile(db, src, cfg, list, part) {
  const now = Date.now(), today = local(now).d, rec = {}, st = [], up = coming(list, today);
  ((await db.prepare("SELECT id, f, v, u FROM fld WHERE substr(id, 1, 1) IN ('e', 'f', 'p', 'c')").all()).results || []).forEach(r => { (rec[r.id] = rec[r.id] || {})[r.f] = { v: parse(r.v, null), u: r.u }; });
  const val = (id, f) => { const x = rec[id] && rec[id][f]; return x ? x.v : undefined; }, known = {}, rows = (await db.prepare('SELECT k, base, ev, miss FROM srcev WHERE src = ?1').bind(src.id).all()).results || []; rows.forEach(r => { known[r.k] = r; });
  const first = !rows.length, live = r => { const w = val(r.ev, 'when'); return !!w && !val(r.ev, '_del') && last(w) >= today; }; if (!up.length && rows.some(live)) bad('empty'); if ((part || []).some(x => rows.some(q => q.k.startsWith(x) && live(q)))) bad('changed');
  /* an edit made on a phone always wins: our own write only counts as a moment newer than the value it replaces */
  const put = (id, f, v, u) => { const o = rec[id] && rec[id][f]; if (o && JSON.stringify(o.v) === JSON.stringify(v)) return; const t = u || (o ? o.u + 1 : now); (rec[id] = rec[id] || {})[f] = { v, u: t }; st.push(putField(db, id, f, v, t, 'calendar')); };
  const seeP = async loc => {
    const l = norm(loc); if (!l) return null; const id = 'p_' + (await sha('place:' + l)).slice(0, 16); if (rec[id]) return val(id, '_del') ? null : id; const o = placeOf(loc);
    const have = Object.keys(rec).find(i => i[0] === 'p' && !val(i, '_del') && [norm(o.n), l].indexOf(norm(val(i, 'n'))) >= 0); if (have) return have; put(id, 'n', o.n); if (o.a) put(id, 'a', o.a); return id;
  };
  const link = (k, base, ev) => st.push(db.prepare('INSERT INTO srcev (src, k, base, ev, miss) VALUES (?1, ?2, ?3, ?4, 0) ON CONFLICT(src, k) DO UPDATE SET ev = excluded.ev, miss = 0').bind(src.id, k, base, ev));
  const here = {}; list.forEach(i => { here[i.k] = 1; }); const lost = rows.filter(r => !here[r.k] && live(r)), bases = {}; rows.forEach(r => { bases[r.base] = 1; });
  const mineF = ev => { const v = val('f_' + ev.slice(2), 'v'); return !v || v.src === src.id || !rec['c_' + v.src] || val('c_' + v.src, '_del') ? 1 : 0; };
  const singles = {}, spot = (w, t) => w.d + (w.s || (norm(t) ? '|' + norm(t) : '')); Object.keys(rec).forEach(id => { const w = val(id, 'when'); if (id[0] !== 'e' || !w || val(id, 'kd') === 'away' || val(id, 'rep') || val(id, '_del')) return; const k = spot(w, val(id, 't')); if (k !== w.d) (singles[k] = singles[k] || []).push(id); });
  const ours = id => (val(id, 'sp') || 'other') === cfg.sp && (val(id, 'who') || []).some(m => cfg.who.indexOf(m) >= 0), mins = s => +s.slice(0, 2) * 60 + +s.slice(3);
  /* not surely the same game, but close: parents are asked. Either it went missing here and came back with another ID and time, or another calendar (or a parent) has it within the hour. */
  const like = it => {
    const l = lost.find(q => { const v = val('f_' + q.ev.slice(2), 'v'); return v && norm(v.t) === norm(it.t) && Math.abs(day(v.w.d) - day(it.w.d)) <= 14 * 864e5; }); if (l) return l.ev; if (!it.w.s) return;
    for (const k in singles) if (k.startsWith(it.w.d) && k[10] !== '|' && Math.abs(mins(k.slice(10)) - mins(it.w.s)) <= 60) { const id = singles[k].find(i => ours(i) && !val(i, 'x') && !rows.some(q => q.ev === i)); if (id) return id; }
  };
  let made = 0;
  for (const it of list) {
    let r = known[it.k], isNew = false;
    if (!r) {
      if (!it.w || it.done || last(it.w) < today) continue;
      /* a calendar that gives the same game a new ID: nothing else about it changed */
      const i = lost.findIndex(l => sameW((val('f_' + l.ev.slice(2), 'v') || {}).w, it.w) && norm((val('f_' + l.ev.slice(2), 'v') || {}).t) === norm(it.t));
      if (i >= 0) { r = lost.splice(i, 1)[0]; st.push(db.prepare('DELETE FROM srcev WHERE src = ?1 AND k = ?2').bind(src.id, r.k)); link(it.k, it.base, r.ev); }
      else {
        /* the same person at the same sport at the same minute is the same game, whoever put it there first */
        const twin = (singles[spot(it.w, it.t)] || []).find(id => ours(id) && !rows.some(q => q.ev === id));
        const ev = twin || 'e_' + (await sha(src.id + '|' + it.k)).slice(0, 20); if (!twin && (rec[ev] || made >= CAL_MANY)) { if (rec[ev]) link(it.k, it.base, ev); continue; }
        link(it.k, it.base, ev); r = { ev, base: it.base }; if (!twin) { made++; isNew = true; }
      }
    } else if (r.miss) st.push(db.prepare('UPDATE srcev SET miss = 0 WHERE src = ?1 AND k = ?2').bind(src.id, it.k));
    const ev = r.ev, fid = 'f_' + ev.slice(2), was = val(fid, 'v'); if (val(ev, '_del') || !mineF(ev) || it.done) continue; if (!isNew && !it.w) { if (was && !was.x) { const v = Object.assign({}, was, { x: true, chg: (was.chg || []).concat([{ a: now, f: 'x', o: false }]).slice(-6) }); if (!val(ev, 'x')) put(ev, 'x', true); put(fid, 'v', v); } continue; }
    const l = norm(it.loc), p = was && was.l === l ? was.p : await seeP(it.loc), v = { src: src.id, w: it.w, p, l, t: it.t, x: !!it.x }, chg = was && was.src === src.id ? (was.chg || []).slice() : [];
    if (isNew) {
      put(ev, 'who', cfg.who); put(ev, 'sp', cfg.sp); put(ev, 'kd', it.kd); put(ev, 't', it.t); put(ev, 'when', it.w); if (p) put(ev, 'p', p); if (it.x) put(ev, 'x', true); const q = like(it); if (q) v.like = q; if (!first && !bases[it.base]) chg.push({ a: now, f: 'new' });
    } else if (was) {
      if (was.like) v.like = was.like;
      [['w', 'when'], ['p', 'p'], ['x', 'x'], ['t', 't']].forEach(([a, b]) => { if (sameW(was[a], v[a])) return; if (a !== 't') chg.push({ a: now, f: a, o: was[a] == null ? null : was[a] }); const c = val(ev, b); if (a === 'w' && val(ev, 'rep')) return; if (a === 'x' ? !!c === !!was.x : a === 'w' ? sameW(c, was.w) : (c || '') === (was[a] || '')) put(ev, b, v[a]); });
    }
    if (chg.length) v.chg = chg.slice(-6); if (JSON.stringify(v) !== JSON.stringify(was)) put(fid, 'v', v, now);
  }
  /* missing: nothing is taken away. After two good readings in a row without it, parents are told. */
  for (const r of lost) { const fid = 'f_' + r.ev.slice(2), v = val(fid, 'v'); st.push(db.prepare('UPDATE srcev SET miss = miss + 1 WHERE src = ?1 AND k = ?2').bind(src.id, r.k)); if (r.miss + 1 >= 2 && v && v.src === src.id && !v.gone) put(fid, 'v', Object.assign({}, v, { gone: now })); }
  for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50));
  return { made, coming: up.length };
}
/* what parents see about a calendar. Never the link. */
const shown = (s, cfg) => ({ n: cfg.n, h: s.host, lg: cfg.lg || '', tm: cfg.tm || '', who: cfg.who, sp: cfg.sp, adj: cfg.adj || 0, ok: s.ok || 0, err: s.err || '' });
const tell = (db, s, cfg) => putField(db, 'c_' + s.id, 'v', shown(s, cfg), Date.now(), 'calendar').run();
async function check(env, id) {
  const db = env.DB, now = Date.now(), s = await db.prepare('UPDATE src SET busy = ?1 WHERE id = ?2 AND busy < ?3 RETURNING *').bind(now, id, now - 120000).first(); if (!s) return { error: 'busy', message: 'It is being checked right now. Try again in a minute.' };
  const cfg = parse(s.cfg, {}); let r = null;
  try { const g = await gather(Object.assign({}, cfg, { url: s.enc ? await unlock(env, s.enc) : '' })); r = await reconcile(db, s, cfg, g.list, g.part); s.ok = now; s.err = ''; }
  catch (e) { s.err = e instanceof CalError ? e.code : 'down'; if (!(e instanceof CalError)) console.error('calendar', id, e && e.name); }   // the kind of trouble only, never the link
  await db.prepare('UPDATE src SET busy = 0, ok = ?1, err = ?2 WHERE id = ?3').bind(s.ok || 0, s.err, id).run(); if (await db.prepare('SELECT id FROM src WHERE id = ?1').bind(id).first()) await tell(db, s, cfg);
  return s.err ? { error: s.err, message: SAY[s.err] || SAY.down } : Object.assign({ ok: true }, r);
}
async function checkAll(env) { await ensure(env.DB); for (const s of (await env.DB.prepare('SELECT id FROM src ORDER BY ok').all()).results || []) await check(env, s.id).catch(e => console.error('calendar', s.id, e && e.name)); }

/* what parents can do with calendars */
async function calendars(env, op, b, request) {
  const db = env.DB, id = String(b.id || ''), row = op === 'cal-try' || op === 'cal-add' ? null : await db.prepare('SELECT * FROM src WHERE id = ?1').bind(id).first();
  const people = () => (Array.isArray(b.who) ? b.who.filter(x => /^m_[A-Za-z0-9]{1,24}$/.test(x)).slice(0, 12) : []), sport = /^[a-z]{3,12}$/.test(b.sp || '') ? b.sp : 'other', adj = [-60, 60].indexOf(b.adj) >= 0 ? b.adj : 0;
  const target = () => { const o = LEAGUES[b.lg] ? { lg: b.lg } : cleanLink(b.url); return Object.assign(o, { team: o.lg && b.team ? cut(b.team, 80) : '', adj }); }, hostOf = o => (o.lg ? LEAGUES[o.lg].host : new URL(o.url).hostname.replace(/^www\./, ''));
  try {
    if (op === 'cal-try') {
      const s = await strikes(db, request, 'cal'); if (s.n >= 60) return json({ error: 'locked', message: 'Too many tries. Wait an hour.' }, 429); await s.add();
      const o = target(), g = await gather(o); if (g.teams) return json({ ok: true, lg: o.lg, name: LEAGUES[o.lg].name, teams: g.teams }); const l = coming(g.list, local(Date.now()).d); if (!l.length) bad('empty');
      return json({ ok: true, lg: o.lg || '', host: hostOf(o), count: l.length, kd: l[0].kd, first: l.slice(0, 6).map(i => ({ t: i.t, w: i.w, loc: placeOf(i.loc).n, x: i.x })) });
    }
    if (op === 'cal-add') {
      const o = target(), who = people(); if (!who.length) return json({ error: 'who', message: 'Pick who it is for.' }, 400); if (o.lg && !o.team) bad('team');
      const n = (await db.prepare('SELECT COUNT(*) AS n FROM src').first()).n; if (n >= 20) return json({ error: 'full', message: 'That is 20 calendars already. Delete one first.' }, 400);
      const s = { id: rand(12), enc: o.lg ? '' : await lock(env, o.url), host: hostOf(o) }, cfg = { n: cut(b.n, 40) || s.host, who, sp: sport, adj, lg: o.lg || '', team: o.team, tm: cut(b.tm, 60) };
      await db.prepare("INSERT INTO src (id, enc, host, cfg, ok, err, busy) VALUES (?1, ?2, ?3, ?4, 0, '', 0)").bind(s.id, s.enc, s.host, JSON.stringify(cfg)).run(); const r = await check(env, s.id);
      if (!r.ok) { await db.batch([db.prepare('DELETE FROM src WHERE id = ?1').bind(s.id), putField(db, 'c_' + s.id, '_del', true, Date.now(), 'calendar')]); return json(r, 400); } return json(Object.assign(r, { id: s.id }));
    }
    if (op === 'cal-same') {     // "yes, the same game": the older event stays, with its driver, packing and note, and follows the calendar
      const ev = String(b.ev || ''), g = await db.prepare("SELECT v FROM fld WHERE id = ?1 AND f = 'v'").bind('f_' + ev.slice(2)).first(), f = g && parse(g.v, null), now = Date.now(); if (!f || !f.like) return json({ error: 'unknown', message: 'That was already answered on another phone.' }, 404);
      await db.batch([db.prepare('DELETE FROM srcev WHERE src = ?1 AND ev = ?2').bind(f.src, f.like), db.prepare('UPDATE srcev SET ev = ?1, miss = 0 WHERE ev = ?2').bind(f.like, ev), putField(db, ev, '_del', true, now, 'calendar'), putField(db, 'f_' + ev.slice(2), 'v', null, now, 'calendar')]); await check(env, f.src); return json({ ok: true });
    }
    if (!row) return json({ error: 'unknown', message: 'That calendar was deleted on another phone.' }, 404); const cfg = parse(row.cfg, {});
    if (op === 'cal-now') { const r = await check(env, id); return json(r, r.ok ? 200 : 400); }
    if (op === 'cal-link') {
      const o = target(); if (o.lg || cfg.lg) return json({ error: 'link', message: 'A league schedule has no link to replace. Delete it and add the new one.' }, 400); o.adj = cfg.adj; const l = coming((await gather(o)).list, local(Date.now()).d); if (!l.length) bad('empty');   // the old link stays until the new one is seen to work
      await db.prepare('UPDATE src SET enc = ?1, host = ?2 WHERE id = ?3').bind(await lock(env, o.url), hostOf(o), id).run(); const r = await check(env, id); return json(r, r.ok ? 200 : 400);
    }
    const mine = async () => ((await db.prepare("SELECT e.ev AS id, a.v AS who, a.u AS wu, p.v AS sp, p.u AS pu, w.v AS w, f.v AS f FROM srcev e JOIN fld w ON w.id = e.ev AND w.f = 'when' JOIN fld f ON f.id = 'f_' || substr(e.ev, 3) AND f.f = 'v' LEFT JOIN fld a ON a.id = e.ev AND a.f = 'who' LEFT JOIN fld p ON p.id = e.ev AND p.f = 'sp' WHERE e.src = ?1").bind(id).all()).results || []).filter(r => (parse(r.f) || {}).src === id && last(parse(r.w) || { d: '' }) >= local(Date.now()).d);
    if (op === 'cal-save') {
      const who = people(); if (!who.length) return json({ error: 'who', message: 'Pick who it is for.' }, 400); const c = Object.assign({}, cfg, { n: cut(b.n, 40) || cfg.n, who, sp: sport, adj }), st = [];
      /* its coming events change too, except where someone was changed by hand */
      for (const r of await mine()) { if (r.who === JSON.stringify(cfg.who) && !sameW(cfg.who, who)) st.push(putField(db, r.id, 'who', who, r.wu + 1, 'calendar')); if (r.sp === JSON.stringify(cfg.sp) && cfg.sp !== sport) st.push(putField(db, r.id, 'sp', sport, r.pu + 1, 'calendar')); }
      st.push(db.prepare('UPDATE src SET cfg = ?1 WHERE id = ?2').bind(JSON.stringify(c), id)); for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50)); await tell(db, row, c);
      if (cfg.adj !== adj) { const r = await check(env, id); if (!r.ok) return json(r, 400); } return json({ ok: true });
    }
    if (op === 'cal-del') {
      const now = Date.now(), st = b.events ? (await mine()).map(r => putField(db, r.id, '_del', true, now, 'calendar')) : []; const n = st.length;
      st.push(putField(db, 'c_' + id, '_del', true, now, 'calendar'), putField(db, 'c_' + id, 'v', null, now, 'calendar'), db.prepare('DELETE FROM src WHERE id = ?1').bind(id), db.prepare('DELETE FROM srcev WHERE src = ?1').bind(id)); for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50)); return json({ ok: true, n });
    }
    return json({ error: 'unknown' }, 404);
  } catch (e) { if (e instanceof CalError) return json({ error: e.code, message: SAY[e.code] || SAY.down }, 400); throw e; }
}

/* ---------- emails ----------
   Each parent's address is kept here (table mailset), on no phone but their own, and is used only after they typed the code sent to it.
   Table mailed has one row per parent and plan, taken before sending, so a plan goes out once even if the timer runs twice. */
/* run fn on the family's records. fn must not wait for anything: the records are shared by everything running here. */
const withFamily = (rows, fn) => { const W = globalThis.WG; W.m.load(null); W.m.take(out(rows), true); try { return fn(W.write, W); } finally { W.m.load(null); } };
const mayMail = (env, to) => { const l = String(env.MAIL_ONLY_TO || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean); return l.indexOf('anyone') >= 0 || l.indexOf(to.toLowerCase()) >= 0; };
/* '' when sent, else why not. idem: the mail service sends one email per idem, however often it is asked */
async function send(env, to, m, idem, off) {
  if (!mayMail(env, to)) return 'only'; if (!env.RESEND_API_KEY) return 'setup';
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': idem }, body: JSON.stringify({ from: MAIL_FROM, to: [to], subject: m.subject, html: m.html, text: m.text, headers: off ? { 'List-Unsubscribe': '<' + off + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined }) });
    if (r.ok) return ''; const j = parse(await r.text(), {}); if (r.status === 409 && j.name === 'invalid_idempotent_request') return '';   // it already went out
    console.error('email', r.status, j.name); return 'service';
  } catch (e) { console.error('email', e && e.name); return 'service'; }
}
const offUrl = s => s.site + '/off/' + s.tok;
async function mailRun(env) {
  const db = env.DB; await ensure(db); const sets = (await db.prepare("SELECT * FROM mailset WHERE live = 1 AND addr != ''").all()).results || []; if (!sets.length) return;
  const now = Date.now(), rows = await everything(db), plans = withFamily(rows, W => sets.map(s => W.due(Object.assign({ off: offUrl(s) }, s), now).map(p => ({ k: p.k, m: p.m() })).filter(p => p.m)));
  for (let i = 0; i < sets.length; i++) for (const p of plans[i]) {
    const got = await db.prepare("INSERT INTO mailed (k, at, st) VALUES (?1, ?2, 'sending') ON CONFLICT(k) DO UPDATE SET at = excluded.at, st = 'sending' WHERE mailed.st = 'failed' OR (mailed.st = 'sending' AND mailed.at < ?3) RETURNING k").bind(p.k, now, now - 600000).first(); if (!got) continue;
    const no = await send(env, sets[i].addr, p.m, 'wgw-' + (await sha(sets[i].site + p.k)).slice(0, 40), offUrl(sets[i]));
    await db.batch([db.prepare('UPDATE mailed SET st = ?2 WHERE k = ?1').bind(p.k, no ? 'failed' : 'sent'), no ? db.prepare('UPDATE mailset SET bad = ?2 WHERE mem = ?1').bind(sets[i].mem, now) : db.prepare('UPDATE mailset SET last = ?2, bad = 0 WHERE mem = ?1').bind(sets[i].mem, now)]);
  }
  await db.prepare('DELETE FROM mailed WHERE at < ?1').bind(now - 40 * 864e5).run();
}
/* what a parent can do with their own emails and their own calendar link */
const NOMAIL = { only: 'This is the test site. It only emails its owner.', setup: 'Emails are not set up on this site yet.', service: 'The email could not be sent. Try again in a few minutes.' };
async function mine(env, me, op, b, request) {
  const db = env.DB, site = new URL(request.url).origin, no = (error, message, st) => json({ error, message }, st || 400), get = () => db.prepare('SELECT * FROM mailset WHERE mem = ?1').bind(me.mem).first();
  const state = async () => { const s = await get(), f = await db.prepare('SELECT made, used FROM feed WHERE mem = ?1').bind(me.mem).first(); return json({ ok: true, addr: s ? s.addr : '', t: s ? s.t : '06:30', on: !!(s && s.live), last: s ? s.last : 0, bad: s ? s.bad : 0, feed: f ? { made: f.made, used: f.used } : null }); };
  if (op === 'mail-get') return state();
  if (op === 'mail-code' || op === 'mail-now') { const s = await strikes(db, request, 'mail'); if (s.n >= 12) return no('locked', 'That is a lot of emails. Try again in an hour.', 429); await s.add(); }
  if (op === 'mail-code') {
    const to = String(b.addr || '').trim(); if (to.length > 120 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/.test(to)) return no('addr', 'That does not look like an email address.');
    const c = rand(6, '0123456789'), h = await sha('mail:' + me.mem + ':' + c), why = await send(env, to, withFamily([], W => W.code(c)), 'wgw-code-' + rand(24)); if (why) return no(why, NOMAIL[why]);
    await db.prepare('INSERT INTO mailset (mem, want, code, tries, exp, tok, site) VALUES (?1, ?2, ?3, 0, ?4, ?5, ?6) ON CONFLICT(mem) DO UPDATE SET want = excluded.want, code = excluded.code, tries = 0, exp = excluded.exp').bind(me.mem, to, h, Date.now() + 900000, rand(32), site).run(); return json({ ok: true });
  }
  if (op === 'mail-ok') {
    /* a try is counted before it is checked, so guesses sent all at once do not get extra tries */
    const s = await db.prepare("UPDATE mailset SET tries = tries + 1 WHERE mem = ?1 AND code != '' AND tries < 5 AND exp > ?2 RETURNING code, want, addr").bind(me.mem, Date.now()).first(); if (!s) return no('code', 'That code has run out. Ask for a new one.');
    if (!same(s.code, await sha('mail:' + me.mem + ':' + String(b.code || '').replace(/\D/g, '')))) return no('code', 'That code is not right. Check the newest email.');
    await db.prepare("UPDATE mailset SET addr = want, want = '', code = '', live = 1, site = ?2, u = ?3, bad = 0 WHERE mem = ?1").bind(me.mem, site, Date.now()).run(); return state();
  }
  if (op === 'mail-set') {
    const s = await get(); if (!s || !s.addr) return no('addr', 'Add your email address first.'); const t = /^((0[5-9]|1[01]|1[7-9]|2[01]):(00|15|30|45)|22:00)$/.test(b.t || '') ? b.t : s.t, on = b.on === undefined ? s.live : b.on ? 1 : 0;
    await db.prepare('UPDATE mailset SET t = ?2, live = ?3, site = ?4, u = ?5 WHERE mem = ?1').bind(me.mem, t, on, site, t !== s.t || on !== s.live ? Date.now() : s.u).run(); return state();
  }
  if (op === 'mail-del') { await db.prepare('DELETE FROM mailset WHERE mem = ?1').bind(me.mem).run(); return state(); }
  if (op === 'mail-now') {
    const s = await get(); if (!s || !s.addr) return no('addr', 'Add your email address first.'); const m = withFamily(await everything(db), W => W.next(me.mem, offUrl(s))); if (!m) return no('none', 'Nothing is on in the next 14 days, so there is nothing to send.');
    const why = await send(env, s.addr, m, 'wgw-now-' + rand(24), offUrl(s)); if (why) return no(why, NOMAIL[why]); return json({ ok: true });
  }
  if (op === 'feed-make') { const tok = rand(40); await db.prepare('INSERT INTO feed (mem, h, made) VALUES (?1, ?2, ?3) ON CONFLICT(mem) DO UPDATE SET h = excluded.h, made = excluded.made, used = 0').bind(me.mem, await sha('feed:' + tok), Date.now()).run(); return json({ ok: true, url: site + '/cal/' + tok + '.ics' }); }
  if (op === 'feed-del') { await db.prepare('DELETE FROM feed WHERE mem = ?1').bind(me.mem).run(); return state(); }
  return no('unknown', 'Something went wrong. Try again.', 404);
}
/* a parent's calendar link. A cancelled one and one that never was look the same. */
async function feed(env, tok) {
  const db = env.DB, none = () => new Response('This calendar link does not work any more.', { status: 404, headers: Object.assign({}, SAFE, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }) }); await ensure(db);
  const f = await db.prepare('SELECT mem, used FROM feed WHERE h = ?1').bind(await sha('feed:' + tok)).first(); if (!f) return none();
  const text = withFamily(await everything(db), (W, G) => { const m = G.m.get(f.mem); return m && m.role === 'parent' ? W.ics() : null; }); if (!text) return none();
  if (Date.now() - f.used > 600000) await db.prepare('UPDATE feed SET used = ?2 WHERE mem = ?1').bind(f.mem, Date.now()).run();
  return new Response(text, { headers: Object.assign({}, SAFE, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': 'inline; filename="whos-got-who.ics"' }) });
}
/* the "Turn these emails off" link. Opening it changes nothing (mail apps open links by themselves); the button does. */
async function offPage(request, env, tok) {
  const db = env.DB, say = (h, t, st) => new Response(`<!doctype html><html lang="en"><meta name=viewport content="width=device-width,initial-scale=1"><title>Who's Got Who</title><body style="${PLAIN}"><h2>${h}</h2>${t}`, { status: st || 200, headers: Object.assign({}, SAFE, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }) }); await ensure(db);
  const s = await db.prepare('SELECT mem, live FROM mailset WHERE tok = ?1').bind(tok).first(); if (!s) return say('This link does not work any more', '<p>You can turn emails on and off in the app: Settings, Emails and my calendar.</p>', 404);
  if (request.method === 'POST') await db.prepare('UPDATE mailset SET live = 0, u = ?2 WHERE mem = ?1').bind(s.mem, Date.now()).run();
  return request.method === 'POST' || !s.live ? say('Your emails are off', '<p>To turn them on again, open the app: Settings, Emails and my calendar.</p>') : say('Turn your emails off?', '<p>The daily plan and the Sunday week ahead stop. Nothing changes for anyone else.</p><form method="post"><button style="font-size:18px;min-height:52px;width:100%;border:0;border-radius:14px;background:#a8400c;color:#fff;font-weight:bold">Turn them off</button></form>');
}

/* ---------- Face ID, Touch ID, a fingerprint or Windows Hello (passkeys), copied from CrankPulse loader c12 (read only original) ----------
   Another way to connect a phone as the same person, without a code. The device keeps the private key; here is only the public key.
   A key works on this exact address only. Codes always keep working. */
const MAX_PASSKEYS = 10, PK_MINUTES = 5;
const pkBytes = s => { if (typeof s !== 'string' || !/^[A-Za-z0-9_-]{1,8000}$/.test(s)) throw new Error('b64'); return b64bytes(s.replace(/-/g, '+').replace(/_/g, '/')); };
const sameBytes = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
/* the small part of CBOR that passkeys use; returns [value, next position] */
function cbor(b, o, depth) {
  if (o >= b.length || depth > 6) throw new Error('cbor');
  const major = b[o] >> 5, low = b[o] & 31; let n = low; o++;
  if (low >= 24) { const k = { 24: 1, 25: 2, 26: 4 }[low]; if (!k || o + k > b.length) throw new Error('cbor'); n = 0; for (let i = 0; i < k; i++) n = n * 256 + b[o++]; }
  if (major === 0) return [n, o];
  if (major === 1) return [-1 - n, o];
  if (major === 2 || major === 3) { if (o + n > b.length) throw new Error('cbor'); const v = b.slice(o, o + n); return [major === 2 ? v : new TextDecoder().decode(v), o + n]; }
  if (major === 4) { const a = []; for (let i = 0; i < n; i++) { const r = cbor(b, o, depth + 1); a.push(r[0]); o = r[1]; } return [a, o]; }
  if (major === 5) { const m = new Map(); for (let i = 0; i < n; i++) { const k = cbor(b, o, depth + 1), v = cbor(b, k[1], depth + 1); m.set(k[0], v[0]); o = v[1]; } return [m, o]; }
  if (major === 7 && low < 24) return [null, o];
  throw new Error('cbor');
}
const b64u = u8 => btoa(String.fromCharCode(...new Uint8Array(u8))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pkChallenge(env, kind, uid) {
  const ch = b64u(crypto.getRandomValues(new Uint8Array(32))), now = Date.now();
  await env.DB.prepare('DELETE FROM pkch WHERE exp < ?1').bind(now).run();
  await env.DB.prepare('INSERT INTO pkch (ch, kind, uid, exp) VALUES (?1, ?2, ?3, ?4)').bind(await sha('pk:' + ch), kind, uid, now + PK_MINUTES * 60000).run();
  return ch;
}
/* checks what the browser signed: the right kind, our address, and a challenge we gave out, used once */
async function pkClient(env, url, cdj, type, kind, uid) {
  const c = JSON.parse(new TextDecoder().decode(cdj));
  if (c.type !== type || c.origin !== url.origin || c.crossOrigin === true || typeof c.challenge !== 'string') throw new Error('client');
  const row = await env.DB.prepare('DELETE FROM pkch WHERE ch = ?1 AND kind = ?2 AND uid = ?3 AND exp > ?4 RETURNING ch').bind(await sha('pk:' + c.challenge), kind, uid, Date.now()).first();
  if (!row) throw new Error('challenge');
}
/* the authenticator's part: made for this address, by a person (0x01) who passed the face, finger or passcode check (0x04) */
async function pkAuthData(ad, url) {
  if (ad.length < 37 || !sameBytes(ad.slice(0, 32), new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url.hostname)))) || (ad[32] & 5) !== 5) throw new Error('authdata');
  return { flags: ad[32], count: ((ad[33] << 24) | (ad[34] << 16) | (ad[35] << 8) | ad[36]) >>> 0 };
}
function pkKey(k) {
  if (!(k instanceof Map)) throw new Error('key');
  const by = (v, n) => { if (!(v instanceof Uint8Array) || (n ? v.length !== n : v.length < 256 || v.length > 512)) throw new Error('key'); return b64u(v); };
  if (k.get(1) === 2 && k.get(3) === -7 && k.get(-1) === 1) return { kty: 'EC', crv: 'P-256', x: by(k.get(-2), 32), y: by(k.get(-3), 32) };
  if (k.get(1) === 3 && k.get(3) === -257 && k.get(-2) instanceof Uint8Array && k.get(-2).length <= 4) return { kty: 'RSA', n: by(k.get(-1)), e: b64u(k.get(-2)) };
  throw new Error('key');
}
const pkImport = k => crypto.subtle.importKey('jwk', k, k.kty === 'EC' ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
/* a phone's ECDSA signature is DER (two numbers); the crypto here wants them as 64 plain bytes */
function derToRaw(d) {
  const out = new Uint8Array(64); let o = 2; if (d[0] !== 0x30 || d[1] !== d.length - 2) throw new Error('der');
  for (const at of [32, 64]) { if (d[o] !== 2) throw new Error('der'); const n = d[o + 1]; let v = d.slice(o + 2, o + 2 + n); if (!n || v.length !== n) throw new Error('der'); o += 2 + n; while (v.length > 32 && v[0] === 0) v = v.slice(1); if (v.length > 32) throw new Error('der'); out.set(v, at - v.length); }
  if (o !== d.length) throw new Error('der'); return out;
}
const PKSAY = { bad: 'That did not work. Try again, or use a code.', none: 'That one was turned off. Use a code from a parent.', many: 'That is the most one person can have. Remove an old one first.', slow: 'Too many tries. Wait an hour, or use a code.' }, pkNo = (e, st) => json({ error: e, message: PKSAY[e] }, st || 400);
/* the person a key belongs to, if they are still in the family */
const pkName = async (db, mem) => { const r = await db.prepare("SELECT v FROM fld a WHERE id = ?1 AND f = 'n' AND NOT EXISTS (SELECT 1 FROM fld d WHERE d.id = a.id AND d.f = '_del' AND d.v = 'true')").bind(mem).first(); return r ? String(parse(r.v, '')) : null; };
async function pkSignIn(request, env, op) {
  const db = env.DB, url = new URL(request.url), s = await strikes(db, request, 'face'); if (s.n >= 120) return pkNo('slow', 429); await s.add();
  if (op === 'face-go') return json({ ok: true, challenge: await pkChallenge(env, 'get', ''), rpId: url.hostname });
  let b, row, count;
  try {
    b = await body(request, 20000); const cdj = pkBytes(b.cdj), ad = pkBytes(b.ad), sig = pkBytes(b.sig); pkBytes(b.id);
    await pkClient(env, url, cdj, 'webauthn.get', 'get', ''); count = (await pkAuthData(ad, url)).count;
    row = await db.prepare('SELECT id, mem, k, cnt FROM face WHERE id = ?1').bind(b.id).first(); if (!row || (await pkName(db, row.mem)) === null) return pkNo('none');
    if (b.uh && new TextDecoder().decode(pkBytes(b.uh)) !== row.mem) throw new Error('user');
    const k = parse(row.k), h = new Uint8Array(await crypto.subtle.digest('SHA-256', cdj)), data = new Uint8Array(ad.length + 32); data.set(ad); data.set(h, ad.length);
    const good = await crypto.subtle.verify(k.kty === 'EC' ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5', await pkImport(k), k.kty === 'EC' ? derToRaw(sig) : sig, data);
    if (!good || ((count || row.cnt) && count <= row.cnt)) throw new Error('signature');   // a counter that does not grow means a copied key (Apple's stay at 0)
  } catch (e) { return pkNo('bad'); }
  if ((await db.prepare('SELECT COUNT(*) AS n FROM phone WHERE gone = 0').first()).n >= MAX_PHONES) return tooMany();
  const r = await newPhone(db, row.mem, cleanName(b.device) || 'Phone');
  /* still there? (it may have been turned off this very moment) */
  if (!await db.prepare('UPDATE face SET cnt = ?2, last = ?3 WHERE id = ?1 RETURNING id').bind(row.id, count, Date.now()).first()) { await db.prepare('DELETE FROM phone WHERE id = ?1').bind(r.me.id).run(); return pkNo('none'); }
  await db.prepare('INSERT OR IGNORE INTO facephone (face, phone) VALUES (?1, ?2)').bind(row.id, r.me.id).run(); return json(Object.assign(r, { face: true }));
}
/* a person's own keys: see, add, remove */
async function faces(request, env, me, op, b) {
  const db = env.DB, url = new URL(request.url), list = async () => (await db.prepare('SELECT id, name, at, last FROM face WHERE mem = ?1 ORDER BY at').bind(me.mem).all()).results || [];
  if (op === 'face-list') return json({ ok: true, list: await list() });
  if (op === 'face-del') { const id = String(b.id || ''); if (await db.prepare('DELETE FROM face WHERE id = ?1 AND mem = ?2 RETURNING id').bind(id, me.mem).first()) await db.prepare('DELETE FROM facephone WHERE face = ?1').bind(id).run(); return json({ ok: true, list: await list() }); }
  const s = await strikes(db, request, 'faceadd'); if (s.n >= 40) return pkNo('slow', 429); await s.add(); const have = await list(); if (have.length >= MAX_PASSKEYS) return pkNo('many');
  if (op === 'face-start') return json({ ok: true, challenge: await pkChallenge(env, 'create', me.id), rpId: url.hostname, uh: b64u(new TextEncoder().encode(me.mem)), name: (await pkName(db, me.mem)) || 'Family', have: have.map(p => p.id) });
  if (op !== 'face-add') return json({ error: 'unknown' }, 404);
  let id, k, count;
  try {
    const cdj = pkBytes(b.cdj), ao = pkBytes(b.ao); await pkClient(env, url, cdj, 'webauthn.create', 'create', me.id);
    const m = cbor(ao, 0, 0)[0], ad = m instanceof Map && m.get('authData'); if (!(ad instanceof Uint8Array)) throw new Error('attestation');
    const a = await pkAuthData(ad, url); if (!(a.flags & 0x40) || ad.length < 56) throw new Error('no key');
    const n = (ad[53] << 8) | ad[54]; if (!n || n > 1023 || 55 + n >= ad.length) throw new Error('id');
    id = b64u(ad.slice(55, 55 + n)); if (id !== b.id) throw new Error('id'); k = pkKey(cbor(ad, 55 + n, 0)[0]); await pkImport(k); count = a.count;
  } catch (e) { return pkNo('bad'); }
  if (!await db.prepare('INSERT INTO face (id, mem, k, cnt, name, at, last) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0) ON CONFLICT(id) DO NOTHING RETURNING id').bind(id, me.mem, JSON.stringify(k), count, cleanName(b.name) || 'Device', Date.now()).first()) return pkNo('bad');
  await db.prepare('INSERT OR IGNORE INTO facephone (face, phone) VALUES (?1, ?2)').bind(id, me.id).run(); return json({ ok: true, list: await list() });
}
/* a phone a parent removed must not come back by itself: every key added on it or used from it goes too */
const dropFaces = (db, phone) => [db.prepare('DELETE FROM face WHERE id IN (SELECT face FROM facephone WHERE phone = ?1)').bind(phone), db.prepare('DELETE FROM facephone WHERE face NOT IN (SELECT id FROM face)')];

/* ---------- API ---------- */
const phones = async (db, me) => ((await db.prepare('SELECT id, mem, dev, created, seen, EXISTS (SELECT 1 FROM feed WHERE feed.mem = phone.mem) AS link FROM phone WHERE gone = 0 ORDER BY created').all()).results || []).map(p => Object.assign(p, { me: p.id === me.id, link: !!p.link }));
async function api(request, env, op, ctx) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const db = env.DB; await ensure(db);
  if (op === 'join') return join(request, env);
  if (op === 'in-code' || op === 'in-ok') return mailIn(request, env, op, ctx);
  if (op === 'face-go' || op === 'face-in') return pkSignIn(request, env, op);
  const me = await whoIs(request, env); if (me.err) return me.err;
  try {
    const b = await body(request, 2000000);
    if (op === 'sync') return json(await sync(env, me, b));
    if (op === 'leave') { await db.batch([db.prepare('UPDATE phone SET gone = 1 WHERE id = ?1').bind(me.id), db.prepare('DELETE FROM push WHERE phone = ?1').bind(me.id), db.prepare('DELETE FROM alerted WHERE phone = ?1').bind(me.id)]); return json({ ok: true }); }
    if (op.startsWith('alert-')) return await alerts(env, me, op, b, request);   // kids too: only their own events
    if (op.startsWith('face-')) return await faces(request, env, me, op, b);
    if (me.role !== 'parent') return json({ error: 'parents', message: 'Only a parent can do that.' }, 403);
    if (op.startsWith('cal-')) return await calendars(env, op, b, request);
    if (/^(mail|feed)-/.test(op)) return await mine(env, me, op, b, request);
    if (op === 'phones') return json({ ok: true, phones: await phones(db, me), ways: await ways(db) });
    if (op === 'way-set') {   // an address for somebody, or '' to turn email off for them
      const mem = String(b.mem || ''), a = b.addr ? cleanAddr(b.addr) : '', m = await db.prepare("SELECT (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = 'n') AS n, (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = '_del' AND v = 'true') AS d").bind(mem).first();
      if (mem[0] !== 'm' || !m.n || m.d) return json({ error: 'person', message: 'Add this person to the family first.' }, 400);
      if (b.addr && !a) return json({ error: 'addr', message: 'That does not look like an email address.' }, 400); if (a && !mayMail(env, a)) return json({ error: 'only', message: NOMAIL.only }, 400);
      await db.prepare('INSERT OR REPLACE INTO way (mem, addr) VALUES (?1, ?2)').bind(mem, a).run(); return json({ ok: true, ways: await ways(db) });
    }
    if (op === 'invite') {
      const mem = String(b.mem || ''), m = await db.prepare("SELECT (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = 'n') AS n, (SELECT COUNT(*) FROM fld WHERE id = ?1 AND f = '_del' AND v = 'true') AS d").bind(mem).first();
      if (mem[0] !== 'm' || !m.n || m.d) return json({ error: 'person', message: 'Add this person to the family first.' }, 400);
      await db.prepare('DELETE FROM invite WHERE exp < ?1').bind(Date.now() - 6048e5).run();
      const code = rand(8, CODE_ABC), exp = Date.now() + INVITE_HOURS * 3600000;
      await db.prepare('INSERT INTO invite (code, mem, exp) VALUES (?1, ?2, ?3)').bind(await sha('inv:' + code), mem, exp).run();
      return json({ ok: true, code, exp });
    }
    if (op === 'remove-phone') { const id = String(b.id || ''); /* a lost phone: codes made on it stop too, and its owner's calendar link if asked */
      await db.batch([db.prepare('UPDATE phone SET gone = 1 WHERE id = ?1').bind(id), db.prepare('DELETE FROM push WHERE phone = ?1').bind(id), db.prepare('DELETE FROM alerted WHERE phone = ?1').bind(id), db.prepare('DELETE FROM invite WHERE used = 0')].concat(b.link === true ? [db.prepare('DELETE FROM feed WHERE mem = (SELECT mem FROM phone WHERE id = ?1)').bind(id)] : [], b.way === true ? [db.prepare("INSERT OR REPLACE INTO way (mem, addr) SELECT mem, '' FROM phone WHERE id = ?1").bind(id)] : [], dropFaces(db, id))); return json({ ok: true, phones: await phones(db, me), ways: await ways(db) }); }
    return json({ error: 'unknown' }, 404);
  } catch (e) {
    const big = e && e.message === 'too_big';
    if (!big) console.error('api', op, e && e.message);
    return json({ error: big ? 'too_big' : 'server', message: big ? 'That is too much at once.' : 'Something went wrong. Try again.' }, big ? 413 : 500);
  }
}

/* ---------- phone alerts ----------
   A phone that turned alerts on has a row in push: its private address at Apple, Google, Mozilla or Microsoft, and its choices. Every
   minute alertRun works out what is due (workers/alert.js), writes it down once in alerted, then sends it locked so only that phone can read it.
   The site's own signing key is made here the first time, and kept in appmeta locked with LINK_KEY. */
const PUSH_HOSTS = /^([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const unb64u = s => b64bytes(String(s).replace(/-/g, '+').replace(/_/g, '/')), utf = t => new TextEncoder().encode(t), join8 = l => { const n = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; l.forEach(b => { n.set(b, i); i += b.length; }); return n; };
async function pushKey(env) {
  const db = env.DB, get = () => db.prepare("SELECT v FROM appmeta WHERE k = 'pushkey'").first(); let r = await get();
  if (!r) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), v = { pub: b64u(await crypto.subtle.exportKey('raw', p.publicKey)), prv: await lock(env, JSON.stringify(await crypto.subtle.exportKey('jwk', p.privateKey))) }; await db.prepare("INSERT OR IGNORE INTO appmeta (k, v) VALUES ('pushkey', ?1)").bind(JSON.stringify(v)).run(); r = await get(); }
  const v = parse(r.v), key = await unlock(env, v.prv).catch(() => null);
  if (!key) { await db.batch([db.prepare("DELETE FROM appmeta WHERE k = 'pushkey'"), db.prepare('DELETE FROM push')]); return pushKey(env); }   // LINK_KEY was changed: a new key, and phones turn alerts on again by themselves
  return { pub: v.pub, key: await crypto.subtle.importKey('jwk', JSON.parse(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
}
async function pushToken(k, ep, site) { const h = b64u(utf('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u(utf(JSON.stringify({ aud: new URL(ep).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: site }))); return 'vapid t=' + h + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.key, utf(h))) + ', k=' + k.pub; }
async function hkdf(salt, ikm, info, n) { return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8)); }
/* RFC 8291: only the phone that made p256dh can open it */
async function sealed(row, text) {
  const ua = unb64u(row.p256dh), my = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', my.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, my.privateKey, 256)), ikm = await hkdf(unb64u(row.auth), shared, join8([utf('WebPush: info\0'), ua, pub]), 32);
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, utf('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, utf('Content-Encoding: nonce\0'), 12);
  return join8([salt, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join8([utf(text), new Uint8Array([2])])))]);
}
/* '' when the phone's service took it, 'gone' when the phone no longer wants alerts, else 'later' */
async function pushOne(env, k, row, m, ttl) {
  try {
    const r = await fetch(row.ep, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { Authorization: await pushToken(k, row.ep, row.site), 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: String(Math.max(60, Math.round(ttl / 1000))), Urgency: 'high' }, body: await sealed(row, JSON.stringify(m)) });
    if (r.ok) return ''; if (r.status === 404 || r.status === 410) { await env.DB.prepare('DELETE FROM push WHERE phone = ?1 AND ep = ?2').bind(row.phone, row.ep).run(); return 'gone'; }
    console.error('alert', r.status, (await r.text().catch(() => '')).slice(0, 80)); return 'later';
  } catch (e) { console.error('alert', e && e.name); return 'later'; }
}
const pushRows = async db => (await db.prepare('SELECT p.phone, p.ep, p.p256dh, p.auth, p.cfg, p.site, h.mem FROM push p JOIN phone h ON h.id = p.phone WHERE h.gone = 0').all()).results || [];
async function alertRun(env) {
  const db = env.DB; await ensure(db); const subs = await pushRows(db), now = Date.now(), saved = await db.prepare("SELECT v FROM appmeta WHERE k = 'alerts'").first(), st = saved && parse(saved.v);
  if (!subs.length) { if (saved) await db.batch([db.prepare("DELETE FROM appmeta WHERE k = 'alerts'"), db.prepare('DELETE FROM alerted')]); return; }
  /* nothing changed and nothing is due yet: done, without reading the records */
  const s = await top(db), sig = subs.map(r => r.phone + r.cfg).join(), wait = await db.prepare("SELECT COUNT(*) AS n FROM alerted WHERE st = 'new'").first();
  if (!st || st.s !== s || st.sig !== sig || now >= st.next) {
    const rows = await everything(db), phones = {}; ((await db.prepare('SELECT id, mem FROM phone').all()).results || []).forEach(p => { phones[p.id] = p.mem; });
    const fresh = st ? rows.filter(r => r.s > st.s && (r.id[0] === 'e' || r.id[0] === 'o' || r.id[0] === 'f')) : [], typing = st && fresh.some(r => r.u > now - 40000 && r.u <= now + 5000 && phones[r.by]);   // somebody is still changing it: look again in a minute
    const by = (key, ev) => { const l = fresh.filter(r => r.id === ev || r.id === 'o_' + key || r.id.slice(2) === key.split('_')[0] || (r.id[0] === 'e' && r.f === 'root')); return l.length ? phones[l[l.length - 1].by] || '' : ''; };
    const d = withFamily(rows, (_, W) => W.alert.due(now, subs.map(r => ({ phone: r.phone, mem: r.mem, role: W.alert.roleOf(r.mem), cfg: W.alert.clean(parse(r.cfg, {})) })).filter(u => u.role), typing ? null : st && st.snap, by, st ? st.s : 0));
    const add = d.list.map(a => db.prepare("INSERT OR IGNORE INTO alerted (k, phone, at, till, st, msg) VALUES (?1, ?2, ?3, ?4, 'new', ?5)").bind(a.to + ':' + a.k, a.to, now, a.till, JSON.stringify({ t: a.t.slice(0, 140), b: a.b.slice(0, 400), e: a.e, k: a.k })));
    const keep = typing ? { s: st.s, sig: '', next: 0, snap: st.snap } : { s, sig, next: d.next, snap: d.snap };
    add.push(db.prepare("INSERT OR REPLACE INTO appmeta (k, v) VALUES ('alerts', ?1)").bind(JSON.stringify(keep))); for (let i = 0; i < add.length; i += 50) await db.batch(add.slice(i, i + 50));   // the new comparison is saved last, so nothing is skipped if this stops half way
  } else if (!wait.n) return;
  const list = (await db.prepare("SELECT k, phone, till, msg FROM alerted WHERE st = 'new' AND till > ?1 ORDER BY at LIMIT 40").bind(now).all()).results || []; if (list.length) {
    const k = await pushKey(env), have = {}; (await pushRows(db)).forEach(r => { have[r.phone] = r; });
    await Promise.all(list.map(async a => {
      const got = await db.prepare("UPDATE alerted SET st = 'sending', at = ?2 WHERE k = ?1 AND st = 'new' RETURNING k").bind(a.k, now).first(); if (!got) return; const r = have[a.phone], no = r ? await pushOne(env, k, r, parse(a.msg, {}), a.till - now) : 'gone';
      await db.batch([db.prepare("UPDATE alerted SET st = ?2, msg = CASE WHEN ?2 = 'new' THEN msg ELSE '' END WHERE k = ?1").bind(a.k, no === 'later' ? 'new' : 'done'), no === 'later' ? db.prepare('UPDATE push SET bad = ?2 WHERE phone = ?1').bind(a.phone, now) : db.prepare('UPDATE push SET last = ?2, bad = 0 WHERE phone = ?1').bind(a.phone, now)]);
    }));
  }
  await db.prepare("DELETE FROM alerted WHERE at < ?1 OR (st = 'new' AND till <= ?2)").bind(now - 5 * 864e5, now).run();
}
/* what a phone can do with its own alerts */
async function alerts(env, me, op, b, request) {
  const db = env.DB, W = globalThis.WG.alert, no = (error, message, st) => json({ error, message }, st || 400), get = () => db.prepare('SELECT * FROM push WHERE phone = ?1').bind(me.id).first();
  if (!env.LINK_KEY) return no('setup', 'Alerts are not set up on this site yet.');
  const state = async () => { const k = await pushKey(env), r = await get(); return json({ ok: true, pub: k.pub, on: !!r, ep: r ? (await sha(r.ep)).slice(0, 16) : '', cfg: W.clean(r ? parse(r.cfg, {}) : {}), last: r ? r.last : 0, bad: r ? r.bad : 0 }); };
  if (op === 'alert-get') return state();
  if (op === 'alert-on') {
    const s = b.sub || {}, keys = s.keys || {}, ep = String(s.endpoint || ''); let u; try { u = new URL(ep); } catch (e) {}
    const size = (v, n) => { try { return typeof v === 'string' && v.length < 200 && unb64u(v).length === n; } catch (e) { return false; } };
    if (!u || u.protocol !== 'https:' || u.port || u.username || !PUSH_HOSTS.test(u.hostname) || ep.length > 1000 || !size(keys.p256dh, 65) || !size(keys.auth, 16)) return no('phone', 'This phone\'s alerts cannot be used here.');
    const old = await get(), cfg = JSON.stringify(W.clean(Object.assign({}, old ? parse(old.cfg, {}) : {}, b.cfg)));
    await db.batch([db.prepare('DELETE FROM push WHERE ep = ?1 AND phone != ?2').bind(ep, me.id), db.prepare('INSERT INTO push (phone, ep, p256dh, auth, cfg, site) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(phone) DO UPDATE SET ep = excluded.ep, p256dh = excluded.p256dh, auth = excluded.auth, cfg = excluded.cfg, site = excluded.site, bad = 0').bind(me.id, ep, keys.p256dh, keys.auth, cfg, new URL(request.url).origin)]); return state();
  }
  if (op === 'alert-off') { await db.batch([db.prepare('DELETE FROM push WHERE phone = ?1').bind(me.id), db.prepare('DELETE FROM alerted WHERE phone = ?1').bind(me.id)]); return state(); }
  const r = await get(); if (!r) return no('off', 'Alerts are off on this phone. Turn them on first.');
  if (op === 'alert-set') { await db.prepare('UPDATE push SET cfg = ?2 WHERE phone = ?1').bind(me.id, JSON.stringify(W.clean(Object.assign({}, parse(r.cfg, {}), b.cfg)))).run(); return state(); }
  if (op === 'alert-test') {
    const s = await strikes(db, request, 'alert'); if (s.n >= 12) return no('locked', 'That is a lot of tests. Try again in an hour.', 429); await s.add();
    const e = await pushOne(env, await pushKey(env), r, { t: 'Alerts work on this phone', b: 'This is how a time to leave will look.', e: '', k: 'test' }, 300000); if (!e) await db.prepare('UPDATE push SET last = ?2, bad = 0 WHERE phone = ?1').bind(me.id, Date.now()).run(); return e ? no(e, e === 'gone' ? 'This phone stopped taking alerts. Turn them on again.' : 'The alert could not be sent. Try again in a few minutes.') : state();
  }
  return no('unknown', '', 404);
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
  /* every minute: phone alerts that are due. The calendars at :15 and :45, and any email that is due every 15 minutes. Trouble with one never stops the others. */
  async scheduled(event, env, ctx) { const q = event && event.scheduledTime ? new Date(event.scheduledTime).getUTCMinutes() : 15; ctx.waitUntil((async () => { await alertRun(env).catch(e => console.error('alerts', e && e.message)); if (q % 30 === 15) await checkAll(env).catch(e => console.error('calendars', e && e.message)); if (q % 15 === 0) await mailRun(env).catch(e => console.error('emails', e && e.message)); })()); },
  async fetch(request, env, ctx) {
    const p = new URL(request.url).pathname;
    if (p.startsWith('/api/') && p !== '/api/health') return api(request, env, p.slice(5), ctx);
    let m; if ((m = /^\/cal\/([A-Za-z0-9]{40})\.ics$/.exec(p)) && /^(GET|HEAD)$/.test(request.method)) return feed(env, m[1]);
    if ((m = /^\/off\/([A-Za-z0-9]{32})$/.exec(p))) return offPage(request, env, m[1]);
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
