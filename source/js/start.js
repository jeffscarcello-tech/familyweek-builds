/* Getting started, then Finish setting up: the first steps on Today, ticked off by what is really there.
   st.setup: 1 while a newly joined phone is setting up, 2 when asked for in Help, 0 when hidden or done. */
(function () {
  const WG = window.WG, M = WG.m, A = () => WG.app; let asked = 0;
  const steps = () => { const did = A().st().did || {}; return [
    ['people', 'Add your family', 'Names, colours and cartoon looks', M.people().length > 1],
    ['places', 'Add your places', 'With how long the drive takes', M.all('p').length > 0],
    ['cals', 'Add your calendars', 'A team app link or a league schedule', M.all('c').some(c => c.v)],
    ['add', 'Add the first event', 'Then it shows here', M.all('e').length > 0],
    ['phones', 'Add the other phones', 'Each one joins with an email or a code', did.phones],
    ['mail', 'Get the daily email', 'The night before or that morning', did.mail]]; };
  const on = () => { const s = A().st(); return A().parent() && (s.setup > 0 || (s.setup == null && !M.all('e').length)); };
  /* the whole list while there is nothing yet or when asked for. After that only what is left; not a step nobody has checked yet. */
  const whole = () => A().st().setup === 2 || !M.all('e').length, list = () => (whole() ? steps() : steps().filter(s => s[3] === false));
  /* once everything was done it does not come back, even if a calendar is deleted later */
  const finish = () => { const st = A().st(); if (st.setup === 1 && steps().every(s => s[3])) { st.setup = 0; A().save(); } };
  /* phones and emails are known by the server only */
  function look() {
    if (!A().st().key || Date.now() - asked < 60000) return; asked = Date.now(); const st = A().st();
    Promise.all([WG.sync.post('phones'), WG.sync.post('mail-get')]).then(([p, m]) => {
      if (!p.ok || !m.ok || A().st() !== st) return; st.did = { phones: p.phones.some(x => x.mem !== st.me.mem), mail: !!m.on };
      if (st.setup == null && on()) st.setup = 1; A().save(); if (A().view() === 'today') A().refresh();
    }).catch(() => {});
  }
  function html(top) {
    if (!on() || top !== whole()) return ''; setTimeout(() => { finish(); look(); }, 0); const l = list(); if (!l.length) return '';
    return '<div class="card"' + (top ? '' : ' style="margin-top:18px"') + '><h2>' + (whole() ? 'Getting started' : 'Finish setting up') + '</h2><div class="list">' + l.map((s, i) => '<button class="item' + (s[3] ? ' ok' : '') + '" data-step="' + s[0] + '"' + (s[3] ? ' aria-label="' + s[1] + ', done"' : '') + '><span class="stepn">' + (s[3] ? '✓' : i + 1) + '</span><span class="l"><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="r">›</span></button>').join('') + '</div></div>' +
      (M.all('e').length ? '<button class="btn" id="stHide" style="margin-bottom:12px">Hide this list</button>' : '<button class="btn" id="stBack" style="margin-bottom:12px">I have a backup file</button>');
  }
  function bind(root) {
    root.querySelectorAll('[data-step]').forEach(b => { b.onclick = () => { const s = b.dataset.step; if (s === 'add') WG.events.add(); else A().go('settings', s); }; });
    const h = root.querySelector('#stHide'), k = root.querySelector('#stBack'); if (k) k.onclick = () => A().go('settings', 'backup');
    if (h) h.onclick = () => { A().st().setup = 0; A().save(); A().render(); A().toast('Hidden. It is in Help if you want it back.', 4000); };
  }
  WG.start = { html, bind, stale: () => { asked = 0; }, again: () => { A().st().setup = 2; A().save(); A().go('today'); } };
})();
