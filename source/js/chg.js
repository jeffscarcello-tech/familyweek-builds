/* What a calendar changed about an event, in words. Used by the screens and by the emails. No screens in here. */
(function (root) {
  const WG = root.WG, M = WG.m, T = WG.t, U = WG.u;
  const fOf = x => { const f = M.get('f_' + x.ev.slice(2)); return f && f.v && !x.rep ? f.v : null; };
  const whenT = (w, ref) => (ref && ref.d === w.d ? '' : T.short(w.d) + (w.all && !w.end ? ', ' : w.all ? '' : ', ')) + (w.tbd ? 'time TBD' : w.all ? (w.end ? ' to ' + T.short(w.end) : 'all day') : T.clock(w.s));
  const placeT = id => { const p = id && M.get(id); return p ? p.n : 'no place'; };
  /* [[old, new]] this parent has not seen yet. Two moves in a row show as one. */
  function changes(x, mem) {
    const f = fOf(x), out = []; if (!f) return out; const seen = (M.get('z_' + x.ev.slice(2)) || {})[mem] || 0, done = {};
    (f.chg || []).filter(c => c.a > seen).forEach(c => {
      if (done[c.f]) return; done[c.f] = 1; if (c.f === 'new') return out.push(['', 'New on the calendar']);
      if (c.f === 'x') return !!c.o !== !!f.x && out.push(['', f.x ? 'Cancelled on the calendar' : 'Back on']);
      if (c.f === 'w' && f.w && !U.same(c.o, f.w)) out.push([whenT(c.o, f.w), whenT(f.w, c.o)]); if (c.f === 'p' && M.place(c.o) !== M.place(f.p)) out.push([placeT(c.o), placeT(f.p)]);
    });
    return out;
  }
  const gone = x => { const f = fOf(x), c = f && M.get('c_' + f.src); return !!(f && f.gone && c && c.v && !((M.get('z_' + x.ev.slice(2)) || {}).keep >= f.gone)); };
  WG.chg = { fOf, whenT, placeT, changes, gone };
})(typeof window !== 'undefined' ? window : globalThis);
