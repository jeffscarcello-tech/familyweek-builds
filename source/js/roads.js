/* Slow roads: minutes added to every drive on one day, each way, for the whole family. Set from Today, for today or tomorrow. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, A = () => WG.app, $ = s => document.querySelector(s), MINS = [0, 5, 10, 15, 20, 30, 45, 60];
  const days = () => [T.today(), T.add(T.today(), 1)], left = d => M.on(d).some(x => !x.x && M.times(x).leave != null && M.times(x).drive > 0 && !M.over(x));
  const word = d => (d === T.today() ? 'today' : 'tomorrow');
  /* on Today: what is set, for everyone who still has a drive that day */
  function strip() {
    const l = days().filter(d => M.slow(d) && left(d)); if (!l.length) return '';
    const s = '❄️ Slow roads: ' + U.list(l.map(d => T.mins(M.slow(d)) + ' more for each drive ' + word(d))) + '. Leave times include it.', p = A().parent();
    return p ? '<button class="warn chgs" id="rdSlow"><span>' + s + '</span><span aria-hidden="true">›</span></button>' : '<div class="warn chgs"><span>' + s + '</span></div>';
  }
  const btn = () => (A().parent() && days().some(left) && !days().some(d => M.slow(d) && left(d)) ? '<button class="btn" id="rdSlow" style="margin-top:16px">Slow roads?</button>' : '');
  function open() {
    const ds = days(), draw = () => {
      A().sheet('<h3>Slow roads</h3><p class="dim">Snow, ice or traffic? This adds time to every drive that day, each way, so everyone leaves earlier.</p>' + ds.map((d, i) => { const n = M.slow(d), f = M.on(d).filter(x => !x.x && !M.over(x) && M.times(x).leave != null && M.times(x).drive > 0).sort((a, b) => M.times(a).leave - M.times(b).leave)[0];
        return '<div class="lb">' + (i ? 'Tomorrow' : 'Today') + ', ' + T.short(d) + '</div><div class="chips g4">' + MINS.map(m => '<button data-slow="' + d + '.' + m + '" aria-pressed="' + (n === m) + '" aria-label="' + (m ? T.mins(m) + ' more ' : 'Normal roads ') + word(d) + '">' + (m ? '+' + m : 'Normal') + '</button>').join('') + '</div><p class="dim sm">' + (f ? 'First to leave: ' + U.esc(WG.days.names(f)) + ' at ' + WG.days.leaveText(f, M.times(f).leave) : 'No drives left with a leave time') + '</p>'; }).join('') +
        '<p class="dim sm">Everyone\'s phone shows it, and so do emails sent after this. It is only for that day.</p><button class="btn pri" id="rdDone">Done</button>', { x: A().closeSheet });
      $('#rdDone').onclick = A().closeSheet;
      document.querySelectorAll('[data-slow]').forEach(b => { b.onclick = () => { const [d, m] = b.dataset.slow.split('.'), s = b.dataset.slow; M.setSlow(d, +m); A().render(); draw(); document.querySelector('[data-slow="' + s + '"]').focus({ preventScroll: true }); }; });
    }; draw();
  }
  const bind = () => { const b = $('#rdSlow'); if (b && b.tagName === 'BUTTON') b.onclick = open; };
  WG.roads = { strip, btn, open, bind };
})();
