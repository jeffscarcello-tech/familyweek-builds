/* Recently deleted: put an event back. The list itself is made in model.js, deleted(). */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, A = () => WG.app, DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], SOME = 50; let shown = [];
  const ago = ms => { const n = Math.floor((Date.now() - ms) / 864e5); return n < 1 ? 'in the last day' : U.n(n, 'day') + ' ago'; };
  const what = o => (o.kind === 'later' ? 'All dates from ' + T.short(o.from) : o.kind === 'one' ? 'Only ' + T.short(o.from) : o.rep ? 'Every ' + U.list(Object.values(o.rep.days).sort().map(d => DN[d])) + ', from ' + T.short(o.from) : T.short(o.from)) + (o.x.s ? ', ' + T.clock(o.x.s) : '');
  function html() {
    shown = M.deleted().slice(0, SOME);
    return '<div class="card"><h2>Recently deleted</h2><p class="dim sm">Events stay here for 30 days. Put one back and every phone gets it again, with its driver, packing and note.</p>' + (shown.length ? '' : '<p class="none">Nothing here. If you delete an event by mistake, this is where to get it back.</p>') +
      shown.map((o, i) => '<div class="calb"><p><b>' + U.esc(WG.days.names(o.x) + ': ' + M.title(o.x)) + '</b></p><p>' + U.esc(what(o)) + '<br><span class="dim sm">Deleted ' + ago(o.at) + '</span></p><div class="row"><button class="btn" data-bin="' + i + '" aria-label="' + U.esc('Put back ' + M.title(o.x) + ', ' + what(o)) + '">Put back</button></div></div>').join('') + '</div>';
  }
  const bind = () => document.querySelectorAll('[data-bin]').forEach(b => { b.onclick = () => {
    /* by its id, from a fresh list: another phone may have put it back a moment ago */
    const was = shown[+b.dataset.bin], o = was && M.deleted().find(q => q.id === was.id && q.kind === was.kind); if (o) o.back(); A().render(); A().toast(o ? 'Back on every phone' : 'Another phone already put it back');
  }; });
  WG.bin = { html, bind };
})();
