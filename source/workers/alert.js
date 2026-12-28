/* Decides which phone alerts are due, and writes them, from the family's records. Sending is in loader.js.
   What an alert says: first names, what it is, times, places and drivers. Never notes. It can show on a locked phone. */
(function (root) {
  const WG = root.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, C = WG.chg, MIN = 60000, HOUR = 60 * MIN, DAYS = 14;
  const LEADS = [5, 10, 15, 30, 45, 60], BASE = { lead: 15, all: false, leave: true, moved: true, nobody: true, got: true };
  const clean = o => { const r = Object.assign({}, BASE); Object.keys(BASE).forEach(k => { if (o && (k === 'lead' ? LEADS.indexOf(o[k]) >= 0 : typeof o[k] === 'boolean')) r[k] = o[k]; }); return r; };
  const names = l => U.list(l.map(M.get).filter(Boolean).map(m => m.n)), what = x => (names(x.who) ? names(x.who) + ', ' : '') + M.title(x), clk = ms => T.clock(T.wall(ms).t), place = x => { const p = x.p && M.get(M.place(x.p)); return p ? p.n : ''; }, dot = l => l.filter(Boolean).join('. ') + '.';
  const quiet = ms => { const t = T.wall(ms).t; return t >= '22:00' || t < '07:00'; }, morning = ms => { const w = T.wall(ms); return T.at(w.t < '07:00' ? w.d : T.add(w.d, 1), '07:00'); };
  const isMine = (x, mem) => x.who.indexOf(mem) >= 0;

  /* everything coming up that has a set time: [{ mem: [who], flag, k, at, till, t, b, e }]. at and till: when it may be sent. */
  function timed(now, people) {
    const out = [], today = T.wall(now).d, l = M.between(T.add(today, -1), T.add(today, 3)).filter(x => !x.x && !M.away(x));
    l.forEach(x => {
      const s = D.span(x), q = D.plan(x), need = D.need(x), g = D.run(x), p = place(x), dr = a => (a && a.m ? M.get(a.m).n : a && a.r) || '';
      if (s && !M.over(x)) people.forEach(u => {
        const kid = u.role !== 'parent', me = u.mem; if (kid ? !isMine(x, me) : !(u.cfg.all || isMine(x, me) || (q.a && q.a.m === me) || need === 'both' || need === 'there')) return;
        const go = s.dr || s.leave < s.arrive, at = go ? s.leave : s.arrive; if (g && !g.home) return;   // already on the way
        const early = s.arrive < s.start ? 'Be there ' + clk(s.arrive) : '', by = dr(q.a), d = u.cfg.lead;
        out.push({ to: u.phone, flag: 'leave', k: 'l:' + x.key + ':' + at, at: at - d * MIN, till: at + 5 * MIN, e: x.key, t: (go ? 'Leave at ' : early ? 'Be there ' : 'Starts at ') + clk(at) + ': ' + what(x), b: dot([p, go ? early : '', 'Starts ' + clk(s.start), q.a && q.a.n ? '' : by ? (q.a.m === me ? 'You are driving' : by + ' is driving') : need ? 'Nobody is driving yet' : '']) });
      });
      /* somebody else, or the same parent after going home, picks up */
      if (s && q.split && q.b && q.b.m) people.forEach(u => { if (u.role !== 'parent' || !(u.cfg.all || q.b.m === u.mem) || (g && (g.home || g.got))) return; const at = s.end - s.dr; out.push({ to: u.phone, flag: 'leave', k: 'h:' + x.key + ':' + at, at: at - u.cfg.lead * MIN, till: at + 5 * MIN, e: x.key, t: (s.dr ? 'Leave at ' : 'Be there ') + clk(at) + ' to pick up ' + (names(x.who.filter(m => m !== u.mem)) || 'them'), b: dot([M.title(x) + (p ? ' at ' + p : ''), (s.guess ? 'Ends about ' : 'Ends ') + clk(s.end), q.b.m === u.mem ? 'You are driving' : dr(q.b) + ' is driving']) }); });
      /* two hours before leaving. When that is at night: nine in the evening before. */
      if (need && s) { const go = need === 'home' ? s.end - s.dr : s.leave; let at = go - 120 * MIN; const w = T.wall(at); if (quiet(at)) at = T.at(w.t < '07:00' ? T.add(w.d, -1) : w.d, '21:00'); people.forEach(u => { if (u.role === 'parent') out.push({ to: u.phone, flag: 'nobody', k: 'n:' + x.key + ':' + x.d + need, at, till: go, e: x.key, t: 'Nobody is driving' + (need === 'home' ? ' home' : '') + ': ' + what(x), b: dot([(x.d === T.wall(at).d ? 'Today' : T.name(x.d)) + (need === 'home' ? ', ends ' + (s.guess ? 'about ' : '') + clk(s.end) : ', leave at ' + clk(s.leave)), p]) }); }); }
      if (g && (g.got || g.home || now < s.start)) { const m = names(x.who.filter(i => i !== g.g.m)) || M.title(x), n = M.get(g.g.m).n; people.forEach(u => { if (u.mem === g.g.m || (u.role !== 'parent' && !isMine(x, u.mem))) return; out.push({ to: u.phone, flag: 'got', k: 'g:' + x.key + ':' + g.g.at, at: g.g.at, till: g.g.at + 15 * MIN, e: x.key, t: g.got ? n + ' picked up ' + m : n + ' is on the way' + (g.home ? ' to pick up ' + m : ': ' + m), b: dot([M.title(x) + (p ? ' at ' + p : ''), clk(g.g.at)]) }); }); }
    });
    /* seven in the evening: tomorrow's drives nobody has */
    [today, T.add(today, 1)].forEach(d => { const n = l.filter(x => x.d === d && D.need(x)); if (!n.length) return; const at = T.at(T.add(d, -1), '19:00'); people.forEach(u => { if (u.role === 'parent') out.push({ to: u.phone, flag: 'nobody', k: 'e:' + d, at, till: at + 2 * HOUR, e: n.length === 1 ? n[0].key : '', t: 'Tomorrow: ' + U.n(n.length, 'drive') + ' with nobody driving', b: dot(n.slice(0, 3).map(x => what(x) + (x.s ? ' ' + T.clock(x.s) : '')).concat(n.length > 3 ? [U.n(n.length - 3, 'more', 'more')] : [])) }); }); });
    return out;
  }

  /* ---------- what moved: the coming two weeks as they were last time, beside how they are now ---------- */
  const snap = now => { const d = T.wall(now).d, o = {}; M.between(d, T.add(d, DAYS)).forEach(x => { if (!M.away(x)) o[x.key] = one(x); }); return o; };
  const one = x => { const o = { d: x.d, s: x.s || '', p: x.p ? M.place(x.p) : '', w: x.who, t: M.title(x), v: x.ev }; if (x.tbd) o.tbd = 1; if (x.all) o.all = 1; if (x.end !== x.d) o.end = x.end; if (x.x) o.x = 1; return o; };
  const whenT = (o, ref) => C.whenT({ d: o.d, s: o.s, tbd: o.tbd, all: o.all, end: o.end }, ref), sameW = (a, b) => a.d === b.d && a.s === b.s && !a.tbd === !b.tbd && !a.all === !b.all && (a.end || '') === (b.end || '');
  const startOf = o => T.at(o.d, o.s || '00:00');
  /* by(key, event id): the family member whose phone changed it, or ''. Returns { list, snap }: snap is what to compare with next time. */
  function moved(now, old, people, by, stamp) {
    const next = snap(now), today = T.wall(now).d, l = []; let held = 0;
    Object.keys(old).forEach(k => {
      const a = old[k], x = M.find(k), b = x && !M.away(x) ? one(x) : null; if ((a.end || a.d) < today || (a.s && startOf(a) < now - HOUR)) return;
      if (b && !!a.x === !!b.x && sameW(a, b) && a.p === b.p) return; if (!b && a.x) return;
      if (quiet(now) && startOf(a) - now > 10 * HOUR && !(b && startOf(b) - now < 10 * HOUR)) { next[k] = Object.assign({}, a, { by: a.by || by(k, a.v) }); held = morning(now); return; }   // it can wait for the morning
      if (b && a.x && b.x) return; const who = (b || a).w, n = (names(who) ? names(who) + ', ' : '') + (b || a).t, pn = id => { const p = id && M.get(id); return p ? p.n : 'no place'; };
      let t, s; if (!b) { t = 'Taken off'; s = 'It was ' + whenT(a); } else if (b.x) { t = 'Called off'; s = 'It was ' + whenT(a); } else if (a.x) { t = 'Back on'; s = [whenT(b), b.p ? pn(b.p) : ''].filter(Boolean).join(', '); }
      else if (!sameW(a, b)) { t = a.tbd && b.s && a.d === b.d ? 'Time set' : 'Moved'; s = 'Now ' + whenT(b) + (b.p !== a.p && b.p ? ', at ' + pn(b.p) : '') + '. It was ' + whenT(a, b); } else { t = 'New place'; s = 'Now at ' + pn(b.p) + '. ' + whenT(b); }
      l.push({ k, a, t: t + ': ' + n, s, w: who.concat(a.w), g: a.v + t, by: a.by || by(k, a.v), e: b ? k : '' });
    });
    /* a whole repeat that moved is one alert, for its next date */
    l.sort((p, q) => startOf(p.a) - startOf(q.a)); const groups = {}, list = []; l.forEach(c => (groups[c.g] = groups[c.g] || []).push(c));
    Object.values(groups).forEach(g => { const c = g[0]; people.forEach(u => { if (u.mem === c.by || (u.role !== 'parent' && c.w.indexOf(u.mem) < 0)) return; list.push({ to: u.phone, flag: 'moved', k: 'm:' + c.k + ':' + stamp, at: now, till: now + 6 * HOUR, e: c.e, t: c.t, b: dot([c.s, g.length > 1 ? 'And ' + U.n(g.length - 1, 'more date') : '']) }); }); });
    return { list, snap: next, held };
  }
  /* people: [{ phone, mem, role, cfg }]. now is due when at <= now < till. next: when to look again if nothing changes. */
  function due(now, people, old, by, stamp) {
    const all = timed(now, people), m = old ? moved(now, old, people, by, stamp) : { list: [], snap: snap(now), held: 0 }, on = {}; people.forEach(u => { on[u.phone] = u.cfg; });
    const later = all.map(a => a.at).filter(t => t > now).concat(m.held || [], now + 6 * HOUR);
    return { list: all.concat(m.list).filter(a => a.at <= now && now < a.till && on[a.to][a.flag]), snap: m.snap, next: Math.min(...later) };
  }
  const roleOf = mem => { const m = M.get(mem); return m ? (m.role === 'parent' ? 'parent' : 'kid') : ''; };
  WG.alert = { due, clean, snap, roleOf, LEADS };
})(globalThis);
