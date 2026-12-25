/* Who does the driving: how many drives each person has, and about how long, from what is on this phone. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, A = () => WG.app, $ = s => document.querySelector(s), BACK = 28, AHEAD = 14;
  /* { people: [{ m, n, min }], rides: [{ r, n }], none, blank }. One drive is out and back. Taking two kids to the same place at the same time is one drive; dropping off and coming back later is two.
     Somebody driving only themselves is not counted. none: events nobody was written down for. blank: drives without a drive time. */
  function look(from, to, keep) {
    const trips = {}, rides = {}, out = { people: [], rides: [], none: 0, blank: 0 };
    M.between(from, to).forEach(x => {
      const p = x.p && M.get(x.p), q = D.plan(x); if (x.x || M.away(x) || (keep && !keep(x)) || (p && p.m === 0) || (q.a && q.a.n)) return;
      if (x.all && M.between(x.d, x.end).some(y => !y.all && !y.x && !M.away(y) && y.who.some(m => x.who.indexOf(m) >= 0))) return;   // its games have the drives
      if (!q.a && !q.b) { if (p || x.kd !== 'workout') out.none++; return; }
      const s = D.span(x), a0 = T.at(x.d, '00:00'), a1 = T.at(T.add(x.end, 1), '00:00'), min = p && p.m ? p.m * 2 : 0;
      const leg = (w, a, b) => { if (!w) return; if (w.r) { const k = 'r' + w.r.trim().toLowerCase(); (trips[k] = trips[k] || []).push({ a, b, p: x.p || x.key, min, r: w.r.trim() }); } else if (x.who.some(m => m !== w.m)) (trips[w.m] = trips[w.m] || []).push({ a, b, p: x.p || x.key, min }); };
      if (!q.split) leg(q.a, s ? s.leave : a0, s ? s.home : a1); else { leg(q.a, s ? s.leave : a0, s ? s.arrive + s.dr : a0 + 1); leg(q.b, s ? s.end - s.dr : a1 - 1, s ? s.home : a1); }
    });
    Object.keys(trips).forEach(k => {
      const one = []; trips[k].sort((a, b) => a.a - b.a).forEach(t => { const w = one.find(o => o.p === t.p && t.a < o.b && o.a < t.b); if (w) w.b = Math.max(w.b, t.b); else one.push(t); });
      if (one[0].r) return out.rides.push({ r: one[0].r, n: one.length }); out.blank += one.filter(t => !t.min).length; out.people.push({ m: k, n: one.length, min: one.reduce((s, t) => s + t.min, 0) });
    });
    D.drivers().forEach(m => { if (!out.people.some(o => o.m === m.id)) out.people.push({ m: m.id, n: 0, min: 0 }); });
    const nm = o => (M.get(o.m) || {}).n || ''; out.people = out.people.filter(o => M.get(o.m)).sort((a, b) => b.n - a.n || b.min - a.min || (nm(a) < nm(b) ? -1 : 1)); out.rides.sort((a, b) => b.n - a.n || (a.r < b.r ? -1 : 1)); return out;
  }
  const past = () => look(T.add(T.today(), -BACK), T.today(), M.over), next = () => look(T.today(), T.add(T.today(), AHEAD - 1), x => !M.over(x));
  function open(ahead) {
    const r = ahead ? next() : past(), top = Math.max(1, ...r.people.map(o => o.n)), any = r.people.some(o => o.n) || r.rides.length, on = b => ' aria-pressed="' + b + '"';
    A().sheet('<h3>Who does the driving</h3><div class="seg" id="tlM"><button' + on(!ahead) + '>Last 4 weeks</button><button' + on(!!ahead) + '>Next 2 weeks</button></div>' +
      (any ? '<div class="tl">' + r.people.map(o => { const m = M.get(o.m); return '<div class="tlr">' + WG.days.badge(m, '') + '<div class="l"><b>' + U.esc(m.n) + '</b><small>' + U.n(o.n, 'drive') + (o.min ? ', about ' + T.mins(o.min) : '') + '</small><i style="--w:' + Math.round(o.n * 100 / top) + '%;--c:' + M.color(m) + '"></i></div></div>'; }).join('') + '</div>' : '<p class="none">' + (ahead ? 'Nobody is down to drive in the next two weeks yet.' : 'No drives in the last four weeks. Once you have some, they are counted here.') + '</p>') +
      (r.rides.length ? '<div class="lb">Rides from others</div><div class="list flat">' + r.rides.map(o => '<div class="item"><span class="l"><b>' + U.esc(o.r) + '</b></span><span class="r">' + U.n(o.n, 'drive') + '</span></div>').join('') + '</div>' : '') +
      (r.none ? '<p class="sm" style="margin-top:12px">' + U.n(r.none, 'event') + (ahead ? (r.none === 1 ? ' still needs' : ' still need') + ' a driver.' : ' had no driver written down.') + '</p>' : '') +
      (any ? '<p class="dim sm" style="margin-top:12px">One drive is there and back. Dropping off and coming back later counts as two. Time is only time on the road' + (r.blank ? ', and ' + U.n(r.blank, 'drive') + (r.blank === 1 ? ' has' : ' have') + ' no drive time set' : '') + '. Driving only yourself is not counted.</p>' : '') + '<button class="btn" id="tlX">Close</button>', { x: A().closeSheet });
    document.querySelectorAll('#tlM button').forEach((b, i) => { b.onclick = () => { open(!!i); document.querySelectorAll('#tlM button')[i].focus({ preventScroll: true }); }; }); $('#tlX').onclick = A().closeSheet;
  }
  const btn = () => '<button class="btn" id="tlGo" style="margin-top:16px">Who does the driving</button>', bind = () => { const b = $('#tlGo'); if (b) b.onclick = () => open(false); };
  WG.tally = { look, open, btn, bind };
})();
