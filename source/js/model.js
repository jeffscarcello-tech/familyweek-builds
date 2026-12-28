/* The family's records on this phone, and the dates they make.
   Every field of a record is saved on its own: base = what the server last said, pend = this phone's edits still waiting.
   A date of a repeating event has a key: root_<Monday of its week>_<letter of its weekday slot>. Moving Tuesdays to Wednesdays
   keeps the letter, so notes, drivers and packing stay with their dates. */
(function (root) {
  const WG = root.WG = root.WG || {}, U = WG.u, T = WG.t;
  const SPORTS = [['hockey', 'Hockey', '🏒', 45], ['rowing', 'Rowing', '🚣', 20], ['volleyball', 'Volleyball', '🏐', 30], ['cycling', 'Cycling', '🚴', 10], ['other', 'Something else', '📌', 10]];
  const KINDS = [['practice', 'Practice'], ['game', 'Game'], ['tournament', 'Tournament'], ['workout', 'Workout'], ['other', 'Other']];
  const COLORS = ['#ff9f43', '#5aa9ff', '#5fd07a', '#ff8ac4', '#b794ff', '#ffd166', '#3cc9c0', '#ff7d6e'];
  let base = {}, pend = {}, skew = 0, memo = {};
  const bump = () => { memo = {}; };
  const cur = (id, f) => { const b = base[id] && base[id][f], p = pend[id + '|' + f]; return p && (!b || p[1] >= b[1]) ? p : b; };
  /* One damaged value (an odd backup file) must never stop the app from opening, so every field is checked as it is read.
     A value that makes no sense counts as not filled in. */
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), text = v => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined), list = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : undefined);
  const mins = v => (typeof v === 'number' && v >= 0 && v <= 1440 ? v : undefined), lean = o => { Object.keys(o).forEach(k => { if (o[k] === undefined) delete o[k]; }); return o; }, day = d => (typeof d === 'string' && T.ok(d) ? d : undefined), hm = t => (typeof t === 'string' && T.okT(t) ? t : undefined);
  const when = v => { if (!isO(v) || !day(v.d)) return undefined; const s = hm(v.s); return lean(Object.assign({}, v, { s, e: hm(v.e), end: day(v.end), tbd: v.tbd || (!v.all && !s) || undefined })); };
  const rep = v => { if (!isO(v) || !isO(v.days)) return undefined; const days = {}; Object.keys(v.days).forEach(l => { const n = v.days[l]; if (/^[a-z]$/.test(l) && Number.isInteger(n) && n >= 0 && n <= 6) days[l] = n; }); return Object.keys(days).length ? lean(Object.assign({}, v, { days, until: day(v.until), one: day(v.one) })) : undefined; };
  const drv = v => (isO(v) ? v : undefined), whole = v => (isO(v) ? lean(Object.keys(v).reduce((o, k) => { o[k] = mins(v[k]); return o; }, {})) : undefined);
  const kin = v => (isO(v) ? { n: (list(v.n) || []).map(t => t.trim().slice(0, 30)).filter((t, i, l) => t && l.indexOf(t) === i).slice(0, 6), m: Math.min(mins(v.m) || 0, 120) } : undefined);   // others taken along: names, and minutes more each way
  const FIT = { m: { n: text, role: text, look: drv, sports: list }, p: { n: text, a: text, as: text, m: mins }, e: { t: text, sp: text, kd: text, p: text, root: text, who: list, early: mins, when, rep }, o: { t: text, sp: text, kd: text, p: text, early: mins, when },
    n: { t: text }, s: { early: whole }, j: { k: text, t: text, m: text, r: text }, d: { a: drv, b: drv, go: v => (isO(v) && (v.s === 'out' || v.s === 'got') && typeof v.m === 'string' && typeof v.at === 'number' && v.at > 0 && v.at < 8e12 ? { s: v.s, m: v.m, at: v.at } : undefined), with: kin, withs: v => (Array.isArray(v) ? v.filter(q => Array.isArray(q) && day(q[0]) && typeof q[1] === 'string').map(q => [q[0], q[1], kin(q[2]) || null]) : undefined), all: v => (Array.isArray(v) ? v.filter(q => Array.isArray(q) && day(q[0]) && typeof q[1] === 'string').map(q => [q[0], q[1], drv(q[2]) || null, drv(q[3]) || null]) : undefined) }, i: { t: text, sp: text, k: text } };
  const fit = (id, f, v) => { const c = v != null && FIT[id[0]] && FIT[id[0]][f]; return c ? c(v) : v; };
  function get(id) {
    if (memo[id] !== undefined) return memo[id];
    const o = { id }; let any = false; const fs = new Set(Object.keys(base[id] || {})); Object.keys(pend).forEach(k => { const i = k.indexOf('|'); if (k.slice(0, i) === id) fs.add(k.slice(i + 1)); });
    fs.forEach(f => { const c = cur(id, f); if (c) { any = true; const v = fit(id, f, c[0]); if (v !== undefined) o[f] = v; } });
    return (memo[id] = any && !o._del ? o : null);
  }
  function ids(kind) { const k = '#' + kind; if (memo[k]) return memo[k]; const s = new Set(); Object.keys(base).forEach(i => i[0] === kind && s.add(i)); Object.keys(pend).forEach(i => i[0] === kind && s.add(i.slice(0, i.indexOf('|')))); return (memo[k] = [...s]); }
  const all = kind => ids(kind).map(get).filter(Boolean);
  function put(id, o) {
    Object.keys(o).forEach(f => { const c = cur(id, f); if (c && U.same(c[0], o[f])) return; pend[id + '|' + f] = [o[f], Math.max(Date.now() + skew, c ? c[1] + 1 : 0)]; });
    bump(); if (WG.changed) WG.changed();
  }

  /* ---------- dates of an event ---------- */
  const root_ = e => e.root || e.id.slice(2);
  const compact = d => d.replace(/-/g, ''), wide = s => s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
  const keyOf = (e, week, l) => e.rep && !(e.rep.one === week && l === 'a') ? root_(e) + '_' + compact(week) + '_' + l : root_(e);
  /* a place marked "same place as" another one stands for that one */
  const place = id => { const p = id && get(id), q = p && p.as && get(p.as); return q ? q.id : id || null; };
  function inst(e, key, od, ghost) {
    const o = get('o_' + key) || {}; if (o.gone && !ghost) return null;
    const w = o.when || (od ? Object.assign({}, e.when, { d: od, end: e.when.end ? T.add(od, T.diff(e.when.d, e.when.end)) : undefined }) : e.when), n = get('n_' + key);
    const pick = f => (o[f] != null ? o[f] : e[f]);
    return { key, ev: e.id, od: od || e.when.d, rep: !!e.rep, one: Object.keys(o).some(k => k !== 'id' && o[k] != null), d: w.d, s: w.tbd || w.all ? null : w.s, e: w.tbd || w.all ? null : w.e, tbd: !!w.tbd, all: !!w.all, end: w.all && w.end && w.end > w.d ? w.end : w.d,
      who: (e.who || []).filter(m => get(m)), sp: pick('sp') || 'other', kd: pick('kd') || 'other', t: pick('t') || '', p: place(pick('p')), early: pick('early'), x: !!pick('x'), note: n && n.t || '' };
  }
  /* the days of one repeating event between two dates (by its plan, before one-date changes) */
  function slots(e, from, to) {
    const out = [], R = e.rep, until = R.until && R.until < to ? R.until : to, a = e.when.d > from ? e.when.d : from;
    for (let wk = T.monday(a), i = 0; wk <= until && i < 400; wk = T.add(wk, 7), i++) Object.keys(R.days || {}).forEach(l => { const d = T.add(wk, R.days[l]); if (d >= a && d <= until) out.push([keyOf(e, wk, l), d]); });
    return out;
  }
  const good = e => e && e.when && T.ok(e.when.d) && Array.isArray(e.who);
  function between(from, to) {
    const mk = '@' + from + to; if (memo[mk]) return memo[mk];
    const out = [], seen = {}, moved = {};
    ids('o').forEach(id => { const o = get(id); if (o && o.when) { const p = id.slice(2).split('_'); (moved[p[0]] = moved[p[0]] || []).push(p); } });
    const add = x => { if (x && !seen[x.key] && x.d <= to && x.end >= from) { seen[x.key] = 1; out.push(x); } };
    all('e').filter(good).forEach(e => {
      if (!e.rep) return add(inst(e, root_(e), null));
      const len = e.when.all && e.when.end ? T.diff(e.when.d, e.when.end) : 0;
      slots(e, T.add(from, -len), to).forEach(x => add(inst(e, x[0], x[1])));
      /* a date moved into these days from outside them */
      (moved[root_(e)] || []).forEach(p => { const wk = p[1] ? wide(p[1]) : e.rep.one, l = p[2] || 'a'; if (!wk || !(l in e.rep.days)) return; const od = T.add(wk, e.rep.days[l]); if (od >= e.when.d && (!e.rep.until || od <= e.rep.until)) add(inst(e, p.join('_'), od)); });
    });
    const rank = x => (x.all ? '0' : x.tbd ? '1' : '2' + x.s);
    return (memo[mk] = out.sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : a.key < b.key ? -1 : 1)));
  }
  const on = d => between(d, d);
  function find(key, ghost) {
    const p = key.split('_');
    for (const e of all('e').filter(good)) { if (root_(e) !== p[0]) continue; if (!e.rep) return inst(e, key, null, ghost);
      const wk = p[1] ? wide(p[1]) : e.rep.one, l = p[2] || 'a'; if (!wk || !(l in e.rep.days)) continue; const od = T.add(wk, e.rep.days[l]); if (od >= e.when.d && (!e.rep.until || od <= e.rep.until)) return inst(e, key, od, ghost); }
    return null;
  }

  /* ---------- leave-by: start, minus arrive-early, minus the drive ---------- */
  const early = sp => { const s = get('s_main'), v = s && s.early && s.early[sp]; return v != null ? v : (SPORTS.find(x => x[0] === sp) || SPORTS[SPORTS.length - 1])[3]; };
  /* slow roads on one day: minutes added each way. Kept as s_slowYYYYMMDD { early: { slow } }, a shape every phone and server since stage 1 accepts. */
  const slowId = d => 's_slow' + d.replace(/-/g, ''), slow = d => { const s = get(slowId(d)), v = s && s.early && s.early.slow; return v > 0 ? Math.min(v, 120) : 0; }, setSlow = (d, n) => put(slowId(d), { early: { slow: n } });
  /* Somebody else's kid in our car. d_<date> { with: { n: [names], m: minutes more } }, or for every week d_<event> { withs: [[from, letter, {n, m}]] }.
     go, home: the legs our family drives. On a ride with somebody else we take nobody along. */
  function along(x) {
    if (away(x)) return null; const p = x.key.split('_'), r = get('d_' + x.key) || {}, up = (x.rep && get('d_' + p[0])) || {}, last = l => (l || []).filter(q => q[1] === (p[2] || 'a') && q[0] <= x.od).pop() || [], w = r.with || last(up.withs)[2]; if (!w || !w.n.length) return null;
    const s = last(up.all), a = r.a || s[2], b = r.b || (r.a ? null : s[3]), ours = l => !(l && (l.r || l.n)), go = ours(a), home = a && a.n ? false : b && !b.same ? ours(b) : go; return go || home ? { n: w.n, m: w.m, go, home, own: !!r.with } : null;
  }
  function times(x) {
    if (!x.s) return { why: x.tbd ? 'tbd' : 'all' };
    const start = T.at(x.d, x.s), ea = away(x) ? 0 : x.early != null ? x.early : early(x.sp), arrive = start - ea * 60000, p = x.p && get(x.p);
    let end = x.e ? T.at(x.d, x.e) : null; if (end != null && end <= start) end = T.at(T.add(x.d, 1), x.e);   // ends after midnight
    const o = { start, arrive, early: ea, end, slow: p && p.m > 0 ? slow(x.d) : 0, drive: null, pick: 0, back: 0 }, w = p && p.m > 0 && along(x); if (w) { o.pick = w.go ? w.m : 0; o.back = w.home ? w.m : 0; } if (!p) o.why = 'place'; else if (p.m == null) o.why = 'drive'; else { o.drive = p.m + o.slow; o.leave = arrive - (o.drive + o.pick) * 60000; }
    return o;
  }
  const over = x => { const n = T.now(); if (!x.s) return x.end < T.today(); const t = times(x); return (t.end || t.start + 2 * 3600000) < n; };
  /* time away (at work, out of town) is an event of the kind 'away': no place, no drive, no packing, only somebody who is not there */
  const away = x => x.kd === 'away';
  const title = x => x.t || (away(x) ? 'Away' : x.sp === 'other' ? (x.kd === 'other' ? 'Event' : KINDS.find(k => k[0] === x.kd)[1]) : (SPORTS.find(s => s[0] === x.sp) || SPORTS[SPORTS.length - 1])[1] + (x.kd === 'other' ? '' : ' ' + (KINDS.find(k => k[0] === x.kd) || KINDS[KINDS.length - 1])[1].toLowerCase()));

  /* ---------- changing events ---------- */
  const EV = ['who', 'sp', 'kd', 't', 'p', 'when', 'early', 'rep'];
  /* keep each weekday's letter; a day swapped for another keeps its letter too */
  function letters(old, days) {
    const o = Object.assign({}, old || {}), out = {}, left = days.slice(); const free = [];
    Object.keys(o).sort().forEach(l => { const i = left.indexOf(o[l]); if (i >= 0) { out[l] = o[l]; left.splice(i, 1); } else free.push(l); });
    left.forEach(d => { let l = free.shift(); if (!l) { l = 'a'; while (l in out || l in o) l = String.fromCharCode(l.charCodeAt(0) + 1); } out[l] = d; });
    return out;
  }
  /* f: {who, sp, kd, t, p, when, early, rep:{days:[0..6], until}|null, note} */
  function create(f) {
    const id = 'e_' + U.rid(), o = {}; EV.forEach(k => { if (f[k] !== undefined && f[k] !== null && k !== 'rep') o[k] = f[k]; });
    if (f.rep) { o.rep = { days: letters(null, f.rep.days) }; if (f.rep.until) o.rep.until = f.rep.until; let d = f.when.d; while (f.rep.days.indexOf(T.dow(d)) < 0) d = T.add(d, 1); o.when = Object.assign({}, f.when, { d }); }
    put(id, o); const key = f.rep ? slots(get(id), o.when.d, T.add(o.when.d, 7))[0][0] : id.slice(2); if (f.note) put('n_' + key, { t: f.note }); return key;
  }
  /* a date that becomes another event brings its driver, packing ticks and extras along */
  function carry(from, to) {
    ['d', 'k'].forEach(k => { const c = Object.assign({}, get(k + '_' + from)); delete c.id; delete c.all; delete c.withs; if (Object.keys(c).length) put(k + '_' + to, c); });
    all('i').concat(all('j')).forEach(i => { if (i.k === from) put(i.id, { k: to }); });
  }
  const newRep = (e, days, until) => { const r = { days: letters(e.rep && e.rep.days, days) }; if (until) r.until = until; if (e.rep && e.rep.one) r.one = e.rep.one; return r; };
  /* when weekdays move inside a week, the first and last weeks must not lose their date */
  function edges(e, rep, start) {
    const wk = T.monday(start); let first = null, s = start;
    Object.keys(e.rep.days).forEach(l => { if (l in rep.days && T.add(wk, e.rep.days[l]) >= start) { const d = T.add(wk, rep.days[l]); if (!first || d < first) first = d; } });
    if (first && first < s) s = first;
    if (rep.until && rep.until === e.rep.until) { const w2 = T.monday(rep.until); Object.keys(e.rep.days).forEach(l => { if (l in rep.days && T.add(w2, e.rep.days[l]) <= e.rep.until) { const d = T.add(w2, rep.days[l]); if (d > rep.until) rep.until = d; } }); }
    return s;
  }
  /* a date that leaves its repeat takes the every-week driver with it */
  const standing = (x, to) => { const p = x.key.split('_'), s = ((get('d_' + p[0]) || {}).all || []).filter(q => q[1] === (p[2] || 'a') && q[0] <= x.od).pop(); if (s) put('d_' + to, { a: s[2], b: s[3] }); const w = ((get('d_' + p[0]) || {}).withs || []).filter(q => q[1] === (p[2] || 'a') && q[0] <= x.od).pop(); if (w && w[2] && !(get('d_' + x.key) || {}).with) put('d_' + to, { with: w[2] }); };
  function edit(x, f, scope) {
    const e = get(x.ev), ch = {}; if (!e) return x.key;
    EV.forEach(k => { if (k === 'rep' || k === 'when' || f[k] === undefined) return; const was = k === 'who' ? e.who : k === 'early' ? (x.early === undefined ? null : x.early) : x[k]; if (!U.same(was, f[k])) ch[k] = f[k]; });
    const wasW = pack(x), moved = !U.same(wasW, f.when);
    if (f.note !== undefined && f.note !== x.note) put('n_' + x.key, { t: f.note });
    if (!e.rep) {
      if (moved) ch.when = f.when;
      if (f.rep) { let d = f.when.d; while (f.rep.days.indexOf(T.dow(d)) < 0) d = T.add(d, 1); if (d !== f.when.d) ch.when = Object.assign({}, f.when, { d }); const wk = T.monday(d), i = f.rep.days.indexOf(T.dow(d)); const days = i > 0 ? [f.rep.days[i]].concat(f.rep.days.filter((_, j) => j !== i)) : f.rep.days; ch.rep = { days: letters(null, days), one: wk }; if (f.rep.until) ch.rep.until = f.rep.until; }
      if (Object.keys(ch).length) put(e.id, ch); return x.key;
    }
    if (scope === 'one') {
      if (ch.who) {   // different people for one date: it becomes its own event
        put('o_' + x.key, { gone: true }); const nk = create(Object.assign({}, x, { when: wasW }, f, { rep: null, note: f.note !== undefined ? f.note : x.note })); standing(x, nk); carry(x.key, nk); return nk;
      }
      if (moved) ch.when = f.when; if (Object.keys(ch).length) put('o_' + x.key, ch); return x.key;
    }
    /* this and later, or all */
    const days = f.rep ? f.rep.days.slice() : Object.values(e.rep.days), until = f.rep ? f.rep.until : e.rep.until;
    const from = T.dow(x.od), to = T.dow(f.when.d); if (moved && f.when.d !== x.d && days.indexOf(to) < 0 && days.indexOf(from) >= 0) days[days.indexOf(from)] = to;
    const rep = newRep(e, days, until), start = edges(e, rep, scope === 'all' ? e.when.d : x.od), when = Object.assign({}, f.when, { d: start });
    if (when.end) when.end = T.add(start, T.diff(f.when.d, f.when.end));
    /* times and place set for this date alone give way to the new plan */
    const mine = get('o_' + x.key); if (mine) { const z = {}; Object.keys(mine).forEach(k => { if (k !== 'id' && k !== 'x' && k !== 'gone') z[k] = null; }); if (Object.keys(z).length) put('o_' + x.key, z); }
    const first = slots(e, e.when.d, T.add(e.when.d, 14))[0];
    if (scope === 'all' || (first && first[1] >= x.od)) {
      const o = Object.assign({}, ch); if (!U.same(rep, e.rep)) o.rep = rep; if (!U.same(when, e.when)) o.when = when; put(e.id, o); return x.key;
    }
    const id = 'e_' + U.rid(), n = {}; EV.concat(['x']).forEach(k => { if (e[k] !== undefined) n[k] = e[k]; }); Object.assign(n, ch, { rep, when });
    if (!ch.who) n.root = root_(e);
    const short = Object.assign({}, e.rep, { until: T.add(x.od, -1) }); delete short.cut; put(e.id, { rep: short }); put(id, n);
    if (ch.who) { /* different people from here on: a new event, with the notes and one-date changes brought along */
      const ne = get(id), at = compact(T.monday(x.od)); ids('o').concat(ids('n')).forEach(i => { const p = i.split('_'); if (p[1] !== root_(e) || (p[2] || compact(e.rep.one || '')) < at) return; const c = Object.assign({}, get(i)); delete c.id; if (Object.keys(c).length) put(i[0] + '_' + root_(ne) + '_' + (p[2] ? p[2] + '_' + p[3] : compact(e.rep.one) + '_a'), c); });
      const nk = k => { const p = k.split('_'); return p[0] === root_(e) && (p[1] || compact(e.rep.one || '')) >= at ? root_(ne) + '_' + (p[1] ? p[1] + '_' + p[2] : compact(e.rep.one) + '_a') : null; }, done = {};
      ids('d').concat(ids('k')).map(i => i.slice(2)).concat(all('i').concat(all('j')).map(i => i.k || '')).forEach(k => { const t = nk(k); if (t && !done[k]) { done[k] = 1; carry(k, t); } });
      const st = (get('d_' + root_(e)) || {}).all; if (st) put('d_' + root_(ne), { all: st }); const wt = (get('d_' + root_(e)) || {}).withs; if (wt) put('d_' + root_(ne), { withs: wt });
      delete n.rep.one; put(id, { rep: Object.assign({}, n.rep) }); return root_(ne) + '_' + compact(T.monday(x.od)) + '_' + (x.key.split('_')[2] || 'a');
    }
    return x.key;
  }
  const pack = x => { const w = { d: x.d }; if (x.tbd) w.tbd = true; else if (x.all) { w.all = true; if (x.end > x.d) w.end = x.end; } else { w.s = x.s; if (x.e) w.e = x.e; } return w; };
  function remove(x, scope) {
    const e = get(x.ev); if (!e) return;
    if (!e.rep) return put(e.id, { _del: true });
    if (scope === 'one') return put('o_' + x.key, { gone: 'del' });   // just true: that date became an event of its own
    const first = slots(e, e.when.d, T.add(e.when.d, 14))[0], fam = all('e').filter(o => root_(o) === root_(e));
    if (scope === 'all') return fam.forEach(o => put(o.id, { _del: true }));
    if (first && first[1] >= x.od) put(e.id, { _del: true }); else put(e.id, { rep: Object.assign({}, e.rep, { until: T.add(x.od, -1), cut: { at: x.od, u: e.rep.until || '', c: e.rep.cut || null } }) });   // cut: how it was, for deleted(). Any later edit of the repeat drops it.
    fam.forEach(o => { if (o.id !== e.id && o.when.d > x.od) put(o.id, { _del: true }); });
  }
  /* what a parent deleted in the last 30 days, newest first: [{id, at, kind: all, later or one, x, from, back()}]. A deleted event keeps
     its record, driver, packing and note, so putting it back is taking the mark off. What a calendar took away is not in it. */
  const KEEP = 30 * 864e5, NEAR = 5000;
  function deleted() {
    const now = Date.now() + skew, out = [], stamp = (id, f, v) => { const c = cur(id, f); return c && c[0] === v && c[2] !== 'calendar' && now - c[1] < KEEP ? c[1] : 0; };
    const dead = ids('e').map(id => ({ id, at: stamp(id, '_del', true) })).filter(q => q.at).map(q => { const o = { id: q.id }; Object.keys(base[q.id] || {}).concat(Object.keys(pend).filter(k => k.startsWith(q.id + '|')).map(k => k.slice(q.id.length + 1))).forEach(f => { const v = f === '_del' ? undefined : fit(q.id, f, cur(q.id, f)[0]); if (v !== undefined) o[f] = v; }); return Object.assign(q, { e: o }); }).filter(q => good(q.e));
    const used = {}, mates = (e, at) => dead.filter(q => !used[q.id] && root_(q.e) === root_(e) && Math.abs(q.at - at) < NEAR), take = l => l.map(q => { used[q.id] = 1; return q.id; }), alive = l => l.forEach(id => put(id, { _del: false }));
    all('e').filter(good).forEach(e => { const c = e.rep && e.rep.cut; if (!isO(c) || !day(c.at)) return; const at = stamp(e.id, 'rep', cur(e.id, 'rep')[0]); if (!at) return; const l = take(mates(e, at));
      out.push({ id: e.id, at, kind: 'later', from: c.at, x: inst(e, root_(e), null, true), back() { const r = Object.assign({}, e.rep); delete r.cut; delete r.until; if (day(c.u)) r.until = c.u; if (isO(c.c)) r.cut = c.c; put(e.id, { rep: r }); alive(l); } }); });
    dead.slice().sort((a, b) => (a.e.when.d < b.e.when.d ? -1 : 1)).forEach(q => { if (used[q.id]) return; const l = take(mates(q.e, q.at)); out.push({ id: q.id, at: q.at, kind: 'all', from: q.e.when.d, x: inst(q.e, root_(q.e), null, true), rep: q.e.rep, back: () => alive(l) }); });
    ids('o').forEach(id => { const at = stamp(id, 'gone', 'del'), x = at && find(id.slice(2), true); if (x) out.push({ id, at, kind: 'one', from: x.d, x, back: () => put(id, { gone: false }) }); });
    return out.sort((a, b) => b.at - a.at);
  }
  const callOff = (x, on) => put(x.rep ? 'o_' + x.key : x.ev, { x: !!on });

  const M = WG.m = {
    carry, place, /* maybe the same game twice, and nobody has said it is two: not a clash */
    asked: (a, b) => [[a, b], [b, a]].some(k => { const f = get('f_' + k[0]), v = f && f.v; return !!v && v.like === 'e_' + k[1] && !(get('z_' + k[0]) || {}).no; }),
    aliases: id => all('p').filter(p => p.as === id),
    SPORTS, KINDS, COLORS, get, all, put, between, on, find, times, along, early, slow, setSlow, over, title, away, create, edit, remove, deleted, callOff, pack, slots,
    sport: k => SPORTS.find(s => s[0] === k) || SPORTS[SPORTS.length - 1],
    people: () => all('m').sort((a, b) => (a.role === 'parent' ? 0 : 1) - (b.role === 'parent' ? 0 : 1) || (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1)),
    color: m => COLORS[((m && +m.c) || 0) % COLORS.length],
    places: () => { const c = {}; all('e').forEach(e => { if (e.p) c[e.p] = (c[e.p] || 0) + 1; }); return all('p').filter(p => !(p.as && get(p.as))).sort((a, b) => (c[b.id] || 0) - (c[a.id] || 0) || String(a.n).localeCompare(b.n)); },
    raw: (id, f) => { const c = cur(id, f); return c && c[0]; },
    cache: (k, f) => { const i = '~' + k; return memo[i] !== undefined ? memo[i] : (memo[i] = f()); },   // forgotten at the next change
    /* ---- for the sync ---- */
    waiting: () => Object.keys(pend).length,
    outbox: n => Object.keys(pend).slice(0, n).map(k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1), pend[k][0], pend[k][1]]; }),
    sent(list) { list.forEach(c => { const k = c[0] + '|' + c[1]; if (pend[k] && pend[k][1] === c[3]) delete pend[k]; }); bump(); },
    take(rows, full) { if (full) base = {}; rows.forEach(r => { (base[r[0]] = base[r[0]] || {})[r[1]] = [r[2], r[3], r[4]]; }); bump(); },
    clock(server) { skew = Math.abs(server - Date.now()) > 3000 ? server - Date.now() : 0; },
    save: () => ({ base, pend, skew }), load(o) { base = (o && o.base) || {}; pend = (o && o.pend) || {}; skew = (o && o.skew) || 0; bump(); },
    /* every record in one list, for a backup file */
    dump() { const o = {}; 'mpeonsdikj'.split('').forEach(k => all(k).forEach(r => { const c = Object.assign({}, r); delete c.id; o[r.id] = c; })); return o; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
