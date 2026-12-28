/* On my way, and Got them: one tap by whoever is driving, seen on every phone. The rules and words are in duty.js. */
(function () {
  const WG = window.WG, M = WG.m, U = WG.u, D = WG.duty, A = () => WG.app, me = () => A().st().me.mem;
  const lineHtml = x => { const r = D.run(x); return r ? '<small class="dr' + (r.got ? ' okk' : '') + '">' + r.ic + ' ' + U.esc(r.t) + '</small>' : ''; };
  /* the buttons that make sense now. any: on the event's pop-up every parent has them, on Today only the driver. */
  function acts(x, any) {
    if (!A().parent()) return []; const leg = D.legNow(x, me()), q = D.plan(x), r = D.run(x), mine = leg === 'home' ? q.b && q.b.m === me() : q.a && q.a.m === me(); if (!leg || !(any || mine) || (r && r.got)) return [];
    const out = r && r.g.m === me() && !!r.home === (leg === 'home'); return (out ? [] : ['out']).concat(leg === 'home' ? ['got'] : []);
  }
  const btns = (x, l) => l.map(a => '<button class="btn' + (a === 'got' || l.length === 1 ? ' pri' : '') + '" data-go' + a + '="' + U.esc(x.key) + '">' + (a === 'got' ? 'Got them' : 'I\'m on my way') + '</button>').join('');
  const card = x => { const l = acts(x); return l.length ? '<div class="dv">' + WG.days.card(x) + '<div class="row">' + btns(x, l) + '</div></div>' : WG.days.card(x); };
  function html(x) { const r = D.run(x), l = acts(x, true); return (r ? '<p class="drv" style="margin-top:12px">' + r.ic + ' ' + U.esc(r.t) + '</p>' : '') + (l.length || (r && A().parent()) ? '<div class="row">' + (r && A().parent() ? '<button class="btn" id="rnUndo">Undo</button>' : '') + btns(x, l) + '</div>' : ''); }
  function bind(root, back) {
    ['out', 'got'].forEach(a => root.querySelectorAll('[data-go' + a + ']').forEach(b => { b.onclick = () => { const x = M.find(b.getAttribute('data-go' + a)); if (!x) { A().closeSheet(); A().render(); return A().toast('That event is gone'); } D.mark(x, me(), a); A().render(); if (back) back(); A().toast(WG.sync.state === 'off' ? 'Saved. The others see it when you have signal.' : 'The others can see it now'); }; }));
  }
  function bindEvent(x, back) { bind(document.querySelector('#sheetBody'), back); const u = document.querySelector('#rnUndo'); if (u) u.onclick = () => { if (M.find(x.key)) D.mark(x, me(), null); A().render(); back(); }; }
  WG.run = { lineHtml, card, html, bind, bindEvent };
})();
