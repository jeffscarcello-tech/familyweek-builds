/* Who drives, who is busy when, clashes and what to do about them, and packing. No screens in here. */
(function (root) {
  const WG = root.WG, M = WG.m, T = WG.t, U = WG.u, MIN = 60000;
  const LEN = { hockey: 75, rowing: 90, volleyball: 120, cycling: 90, other: 60 };   // minutes, when no end time is set
  const canDrive = m => !!m && (m.drv != null ? !!m.drv : m.role === 'parent');
  const drivers = () => M.people().filter(canDrive);

  /* ---------- who drives ---------- */
  const alive = a => (a && (a.m ? M.get(a.m) : a.r || a.n) ? a : null);
  /* the every-week driver that holds on this date: [a, b] or null */
  const standing = x => { if (!x.rep) return null; const p = x.key.split('_'); let hit = null; ((M.get('d_' + p[0]) || {}).all || []).forEach(q => { if (q[1] === (p[2] || 'a') && q[0] <= x.od) hit = [q[2], q[3]]; }); return hit; };
  const who = a => (a ? a.m || a.r || (a.n ? 'n' : a.same ? 's' : '') : 's');
  /* the driver picked while adding an event: on that event, or on every date of a new repeat */
  function first(x, a, w) { if (!x.rep) return set(x.key, { a, b: { same: 1 } }, w); const e = M.get(x.ev); M.put('d_' + x.key.split('_')[0], { all: Object.keys(e.rep.days).map(l => [T.monday(x.d), l, Object.assign({}, a, { w }), { same: 1 }]) }); }
  const isEvery = x => { const s = standing(x), q = plan(x); return !!s && who(s[0]) === who(q.a) && who(s[1]) === (q.split ? who(q.b) : 's'); };
  /* {a: there, b: home, split: the way home is set on its own, src: own, all (every week), auto (going anyway) or ''}
     try_ is a plan to try out without saving: {date key: {a, b}} */
  function plan(x, try_) {
    if (M.away(x)) return { a: null, b: null, split: false, src: '' };
    const r = M.get('d_' + x.key) || {}, o = (try_ && try_[x.key]) || {}; let a = o.a || r.a, b = o.b || r.b, src = a ? 'own' : '';
    const s = a ? null : standing(x); if (s) { a = s[0]; if (!o.b && !r.b) b = s[1]; src = 'all'; }
    const w = a && a.w; if (!a) { const m = x.who.find(i => canDrive(M.get(i))); if (m) { a = { m }; src = 'auto'; } }
    a = alive(a); if (a && a.n) return { a, b: a, split: false, src, w };
    const split = !!b && !b.same; return { a, b: split ? alive(b) : a, split, src, w, wb: split ? b.w : w };
  }
  /* '' when covered, else 'both', 'there' or 'home' */
  function need(x) {
    if (x.x || M.away(x) || M.over(x)) return ''; const p = x.p && M.get(x.p); if ((p && p.m === 0) || (!p && x.kd === 'workout')) return '';   // at home
    const q = plan(x); if (q.a && q.b) return '';
    if (x.all && M.between(x.d, x.end).some(y => !y.all && !y.x && !M.away(y) && y.who.some(m => x.who.indexOf(m) >= 0))) return '';   // its games ask for drivers themselves
    return q.a ? 'home' : q.b ? 'there' : 'both';
  }
  const needs = (from, to) => M.between(from, to).filter(need);
  const set = (key, o, w) => { const v = {}; ['a', 'b'].forEach(f => { if (o[f]) v[f] = Object.assign({}, o[f], { w }); }); M.put('d_' + key, v); };
  /* the same driver on this weekday from this date on. Dates that were set one by one stay as they are. */
  function every(x, w) {
    const p = x.key.split('_'), id = 'd_' + p[0], l = p[2] || 'a', q = plan(x), c = a => Object.assign({}, a || {}, { w }), old = ((M.get(id) || {}).all || []).filter(s => !(s[1] === l && s[0] >= x.od));
    M.put(id, { all: old.concat([[x.od, l, c(q.a), q.split ? c(q.b) : { same: 1 }]]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) });
  }

  /* ---------- when people are busy ---------- */
  function span(x) { const t = M.times(x); if (!t.start) return null; const guess = t.end == null, end = guess ? t.start + (LEN[x.sp] || 60) * MIN : t.end, dr = (t.drive || 0) * MIN; return { start: t.start, arrive: t.arrive, end, guess, dr, leave: t.arrive - dr - t.pick * MIN, home: end + dr + t.back * MIN }; }
  /* no start time: the whole day or days. It can only clash with somebody who is away all day. */
  function whole(x) { const a = T.at(x.d, '00:00'), b = T.at(T.add(x.end, 1), '00:00'); return { start: a, arrive: a, leave: a, end: b, home: b, dr: 0, whole: true }; }
  function busy(list, try_) {
    const out = [];
    list.forEach(x => {
      if (x.x) return; const s = span(x) || whole(x), q = plan(x, try_), add = (mem, from, to, go, drive) => out.push({ mem, x, from, to, go, drive, s }), dm = q.a && q.a.m, hm = q.b && q.b.m;
      if (s.whole) return x.who.concat(dm || [], hm || []).filter((m, i, l) => l.indexOf(m) === i).forEach(m => add(m, s.start, s.end, true, m === dm || m === hm));
      x.who.forEach(m => (m === dm || m === hm ? add(m, s.leave, s.home, true, true) : add(m, s.arrive, s.end, true, false)));
      if (dm && x.who.indexOf(dm) < 0) add(dm, s.leave, q.split ? s.arrive + s.dr : s.home, false, true);
      if (q.split && hm && x.who.indexOf(hm) < 0) add(hm, s.end - s.dr, s.home, false, true);
    });
    return out;
  }
  const gone = c => M.away(c.x), hits = (a, b) => (gone(a) && gone(b) ? false : (a.s.whole && !gone(a) && !(gone(b) && b.s.whole)) || (b.s.whole && !gone(b) && !(gone(a) && a.s.whole)) ? false : a.x.p && a.x.p === b.x.p ? a.go && b.go && a.s.start < b.s.end && b.s.start < a.s.end : a.from < b.to && b.from < a.to);
  /* [{id, mem, a, b, drive}]: a and b are the two busy times, the earlier first */
  function find(from, to, try_) {
    const by = {}, out = [], seen = {}; busy(M.between(T.add(from, -1), T.add(to, 1)), try_).forEach(c => (by[c.mem] = by[c.mem] || []).push(c));
    Object.keys(by).forEach(mem => { const l = by[mem].sort((a, b) => a.from - b.from); l.forEach((a, i) => { for (let j = i + 1; j < l.length && l[j].from < a.to + 864e5; j++) { const b = l[j]; if (a.x.key === b.x.key || !hits(a, b) || M.asked(a.x.key, b.x.key)) continue; const off = z => z.x.d > to || z.x.end < from; if (gone(a) ? off(b) : gone(b) ? off(a) : off(a) && off(b)) continue; /* away for weeks: only the days asked for */ const id = mem + ':' + [a.x.key, b.x.key].sort().join('+'); if (!seen[id]) { seen[id] = 1; out.push({ id, mem, a, b, drive: a.drive || b.drive }); } } }); });
    return out.sort((a, b) => a.a.from - b.a.from || (a.id < b.id ? -1 : 1));
  }
  const clashes = (from, to) => M.cache('clash' + from + to, () => find(from, to)).filter(c => !M.over(c.a.x) && !M.over(c.b.x));
  /* the event of a clash with somebody away, or null when it is not that kind */
  const missed = c => (gone(c.a) ? c.b.x : gone(c.b) ? c.a.x : null);
  const clashOf = x => (x.x ? [] : clashes(x.d, x.end).filter(c => c.a.x.key === x.key || c.b.x.key === x.key));
  /* what stops this person from driving there and home: another event, or null when free */
  function clashFor(mem, x, try_) { const c = find(x.d, x.d, try_ || { [x.key]: { a: { m: mem }, b: { same: 1 } } }).find(k => k.mem === mem && (k.a.x.key === x.key || k.b.x.key === x.key)); return c ? (c.a.x.key === x.key ? c.b.x : c.a.x) : null; }

  /* ---------- what to do about a clash: a free driver, then a swap, then not staying, (then a ride, offered by the screen) ---------- */
  function suggest(c) {
    const mx = missed(c), days = mx ? [mx.d, mx.d] : [c.a.x.d, c.b.x.d].sort(), before = {}; find(days[0], days[1]).forEach(k => { before[k.id] = 1; });
    const good = t => { const after = find(days[0], days[1], t); return !after.some(k => k.id === c.id || !before[k.id]); };
    const out = [], name = m => M.get(m).n, on = (m, x) => { const q = plan(x); return [q.a && q.a.m === m, q.b && q.b.m === m]; };
    const give = (x, from, to) => { const l = on(from, x); return l[0] && l[1] ? { a: { m: to }, b: { same: 1 } } : l[0] ? { a: { m: to }, b: plan(x).split ? plan(x).b || {} : { same: 1 } } : { b: { m: to } }; };
    const mine = [c.a.x, c.b.x].filter(x => x.who.indexOf(c.mem) < 0 && on(c.mem, x).some(Boolean)), others = drivers().filter(m => m.id !== c.mem).map(m => m.id), say = x => M.title(x) + (c.a.x.sp === c.b.x.sp ? ' (' + U.list(x.who.map(name)) + ')' : '');
    const add = (kind, t, text) => { if (out.length < 3 && !out.some(o => o.kind === 'free' && kind !== 'free') && good(t)) out.push({ kind, t, text }); };
    mine.forEach(x => others.forEach(d => add('free', { [x.key]: give(x, c.mem, d) }, name(d) + ' drives ' + say(x))));
    mine.forEach(x => others.forEach(d => { M.between(T.add(days[0], -1), T.add(days[1], 1)).forEach(z => { if (z.key === c.a.x.key || z.key === c.b.x.key || z.x || !z.s || z.who.indexOf(d) >= 0 || !on(d, z).some(Boolean) || M.over(z)) return; add('swap', { [x.key]: give(x, c.mem, d), [z.key]: give(z, d, c.mem) }, name(d) + ' drives ' + say(x) + ', ' + name(c.mem) + ' drives ' + say(z)); }); }));
    mine.forEach(x => { const q = plan(x); if (q.split || !q.a) return; add('back', { [x.key]: { b: { m: c.mem } } }, name(c.mem) + ' drops off ' + say(x) + ' and comes back'); others.forEach(d => { add('home', { [x.key]: { b: { m: d } } }, name(d) + ' drives home from ' + say(x)); add('there', { [x.key]: { a: { m: d }, b: { m: c.mem } } }, name(d) + ' drives to ' + say(x) + ', ' + name(c.mem) + ' drives home'); }); });
    return { list: out, mine };
  }
  /* who drives, in a few words. bad: somebody still has to. par: a parent is reading */
  function words(x, par) {
    const nm = m => (M.get(m) || {}).n || 'Someone', q = plan(x), n = need(x); if (x.x) return null;
    if (q.a && q.a.n) return { ic: '🏠', t: 'No drive needed' };
    if (!q.a && !q.b) return n ? (par ? { ic: '⚠️', t: 'Nobody is driving', bad: 1 } : { ic: '🚗', t: 'No driver picked yet' }) : null;
    const ride = a => (a.r ? 'ride with ' + a.r : nm(a.m));
    if (!q.split) return { ic: '🚗', t: q.a.r ? 'Getting a ride with ' + q.a.r : nm(q.a.m) + ' drives' };
    if (q.a && q.b) return { ic: '🚗', t: q.a.m && q.a.m === q.b.m ? nm(q.a.m) + ' drops off and picks up' : 'There: ' + ride(q.a) + '. Home: ' + ride(q.b) };
    const t = (q.a ? 'There: ' + ride(q.a) : 'Home: ' + ride(q.b)), m = q.a ? 'Nobody is driving home' : 'Nobody is driving there';
    return n && par ? { ic: '⚠️', t: m + '. ' + t, bad: 1 } : { ic: '🚗', t };   // what is missing comes first, so a long name never hides it
  }
  /* "Also taking Jo and Max, 10 min extra" or '' */
  function kin(x) { const w = x.x ? null : M.along(x), p = x.p && M.get(x.p); return w ? 'Also taking ' + U.list(w.n) + (w.go && w.home ? '' : w.go ? ' there' : ' home') + (w.m && p && p.m > 0 ? ', ' + T.mins(w.m) + ' extra' + (w.go && w.home ? ' each way' : '') : '') : ''; }
  /* v: {n: [names], m: minutes}. ev: from this date on, every week. Dates set one by one stay as they are. */
  function take(x, v, ev) {
    if (!ev) return M.put('d_' + x.key, { with: v }); const p = x.key.split('_'), id = 'd_' + p[0], l = p[2] || 'a', old = ((M.get(id) || {}).withs || []).filter(s => !(s[1] === l && s[0] >= x.od));
    M.put(id, { withs: old.concat([[x.od, l, v]]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) }); if ((M.get('d_' + x.key) || {}).with) M.put('d_' + x.key, { with: null });
  }
  const apply = (t, w) => Object.keys(t).forEach(k => set(k, t[k], w));

  /* ---------- packing ---------- */
  const BASIC = { hockey: ['Skates', 'Stick', 'Helmet', 'Gloves', 'Shin and elbow pads', 'Jersey and socks', 'Water bottle'], rowing: ['Water bottle', 'Warm layer', 'Rain jacket', 'Hat', 'Dry socks', 'Snack'], volleyball: ['Court shoes', 'Knee pads', 'Jersey', 'Hair tie', 'Water bottle'], cycling: ['Bike', 'Helmet', 'Cycling shoes', 'Gloves', 'Spare tube and pump', 'Lights', 'Water bottles'], other: [] };
  const byO = (a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1);
  function list(sp) {
    const own = (BASIC[sp] || []).map((t, i) => { const id = 'i_' + sp + (i + 1), r = M.get(id); return M.raw(id, '_del') ? null : { id, t: r && r.t || t, o: i }; }).filter(Boolean), fixed = /^i_(hockey|rowing|volleyball|cycling|other)\d+$/;
    return own.concat(M.all('i').filter(r => r.sp === sp && r.t && !fixed.test(r.id)).sort(byO));
  }
  const extras = key => M.all('i').filter(r => r.k === key && r.t).sort(byO);
  const things = x => (M.away(x) ? [] : list(x.sp).concat(extras(x.key).map(r => Object.assign({ extra: true }, r))));
  const packers = x => { const p = x.who.filter(m => (M.get(m).sports || []).indexOf(x.sp) >= 0); return p.length ? p : x.who; };
  const ticked = (key, mem, it) => !!(M.get('k_' + key) || {})[mem + '.' + it];
  const tick = (key, mem, it, on) => M.put('k_' + key, { [mem + '.' + it]: !!on });
  const packed = (x, mem) => { const l = things(x); return [l.filter(i => ticked(x.key, mem, i.id)).length, l.length]; };

  /* ---------- team jobs: snacks, timekeeping, a volunteer shift. j_<id> { k: date key, t: what, m: who in the family, or r: somebody else } ---------- */
  const jobs = x => (M.away(x) || x.x ? [] : M.all('j').filter(j => j.k === x.key && j.t).sort(byO)), jobWho = j => (j.m && M.get(j.m) ? M.get(j.m).n : j.r || '');
  /* "Snacks: Pat. Timekeeper: nobody yet" or '' */
  const jobT = x => jobs(x).map(j => j.t + ': ' + (jobWho(j) || 'nobody yet')).join('. ');

  /* ---------- on the way, and got them. d_<date> { go: { s: out or got, m: who tapped, at } } ---------- */
  const middle = s => (s.start + s.end) / 2;
  /* what was tapped last, in words, for everyone: { ic, t } or null. It only counts around the event itself, so a moved event starts clean. */
  function run(x) {
    const s = !x.x && !M.away(x) && span(x), g = s && (M.get('d_' + x.key) || {}).go; if (!g || !M.get(g.m) || g.at < s.leave - 12 * 36e5 || g.at > s.home + 12 * 36e5) return null;
    const n = M.get(g.m).n, at = T.clock(T.wall(g.at).t); if (g.s === 'got') return { ic: '✅', t: 'Picked up by ' + n + ', ' + at, got: true, g };
    const home = g.at > middle(s); return !home && T.now() > s.start + 30 * MIN ? null : { ic: '🚗', t: n + ' is on the way ' + (home ? 'to pick up' : 'there') + ', ' + at, home, g };
  }
  /* which leg of the drive it is about now: there, home or ''. For driving somebody else, from an hour before leaving until 3 hours after the end. */
  function legNow(x, mem) {
    const s = !x.x && !M.away(x) && span(x), p = x.p && M.get(x.p), n = T.now(); if (!s || (p && p.m === 0) || !x.who.some(m => m !== mem)) return ''; const q = plan(x); if (q.a && q.a.n) return '';
    return n < (p && p.m > 0 ? s.leave : s.arrive - 60 * MIN) - 60 * MIN || n > s.end + 180 * MIN ? '' : n < middle(s) ? 'there' : 'home';
  }
  const mark = (x, mem, s) => M.put('d_' + x.key, { go: s ? { s, m: mem, at: T.now() } : null });

  WG.duty = { jobs, jobWho, jobT, run, legNow, mark, words, kin, take, canDrive, drivers, plan, need, needs, set, every, first, isEvery, span, clashes, clashOf, clashFor, missed, suggest, apply, list, extras, things, packers, ticked, tick, packed, LEN };
})(typeof window !== 'undefined' ? window : globalThis);
