/* Team jobs on one event: snacks, timekeeping, a volunteer shift, and who does it. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, A = () => WG.app, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const KIND = ['Snacks', 'Timekeeper', 'Scorekeeper', 'Volunteer shift'];
  function html(x) {
    const l = D.jobs(x), p = A().parent() && !x.x && !M.away(x) && !M.over(x); if (!l.length && !p) return '';
    const row = j => { const w = D.jobWho(j), t = '<span class="l"><b>' + U.esc(j.t) + '</b><small' + (w ? '' : ' class="bad"') + '>' + U.esc(w || 'Nobody yet') + '</small></span>'; return p ? '<button class="item" data-job="' + U.esc(j.id) + '">' + t + '<span class="r">›</span></button>' : '<div class="item">' + t + '</div>'; };
    return '<div class="lb">Team jobs</div>' + (l.length ? '<div class="list flat">' + l.map(row).join('') + '</div>' : '') + (p ? '<button class="btn" id="jbAdd"' + (l.length ? ' style="margin-top:10px"' : '') + '>🙋 Add a team job</button>' : '');
  }
  /* names typed before, for somebody outside the family */
  const others = () => [...new Set(M.all('j').map(j => j.r).filter(Boolean))].slice(-6);
  function open(x, j, back) {
    let t = j ? (KIND.indexOf(j.t) >= 0 ? j.t : 'other') : '', w = j ? (j.m && M.get(j.m) ? j.m : j.r ? 'else' : '') : '', name = j && j.r || '', text = j && t === 'other' ? j.t : '';
    const press = on => ' aria-pressed="' + !!on + '"', err = m => { $('#jbErr').textContent = m || ''; };
    const pull = () => { if ($('#jbT')) text = $('#jbT').value.trim(); if ($('#jbR')) name = $('#jbR').value.trim(); };
    const draw = () => {
      $('#jbF').innerHTML = '<div class="lb" style="margin-top:0">What</div><div class="chips g2">' + KIND.map(k => '<button data-jt="' + k + '"' + press(t === k) + '>' + k + '</button>').join('') + '<button data-jt="other"' + press(t === 'other') + '>Something else</button></div>' + (t === 'other' ? '<label>Name it<input class="field" id="jbT" maxlength="60" autocomplete="off" placeholder="Bring the jerseys" value="' + U.esc(text) + '"></label>' : '') +
        '<div class="lb">Who does it</div><div class="chips g2">' + M.people().map(m => '<button data-jw="' + m.id + '"' + press(w === m.id) + '>' + U.esc(m.n) + '</button>').join('') + '<button data-jw="else"' + press(w === 'else') + '>Another person</button><button data-jw=""' + press(w === '') + '>Nobody yet</button></div>' +
        (w === 'else' ? '<label>Their name<input class="field" id="jbR" maxlength="40" autocomplete="off" placeholder="The neighbours" value="' + U.esc(name) + '"></label>' + (others().length ? '<div class="chips">' + others().map(n => '<button data-jr="' + U.esc(n) + '">' + U.esc(n) + '</button>').join('') + '</div>' : '') : '');
      const tap = (d, f) => $$('#jbF [data-' + d + ']').forEach(b => { b.onclick = () => { pull(); f(b.dataset[d]); err(); draw(); const n = $$('#jbF [data-' + d + ']').find(e => e.dataset[d] === b.dataset[d]); if (n) n.focus({ preventScroll: true }); }; }); tap('jt', v => { t = v; }); tap('jw', v => { w = v; }); tap('jr', v => { name = v; });
    };
    A().sheet('<h3>' + (j ? 'Team job' : 'Add a team job') + '</h3><p class="dim">' + U.esc(M.title(x)) + ', ' + T.short(x.d) + '</p><div id="jbF"></div><div class="err" id="jbErr" role="alert"></div><div class="row"><button class="btn" id="jbNo">Cancel</button><button class="btn pri" id="jbOk">' + (j ? 'Save' : 'Add job') + '</button></div>' + (j ? '<button class="btn bad" id="jbDel" style="margin-top:14px">Delete this job</button>' : ''), { x: back }); draw();
    $('#jbNo').onclick = back; if ($('#jbDel')) $('#jbDel').onclick = () => { M.put(j.id, { _del: true }); A().render(); back(); A().toast('Deleted'); };
    $('#jbOk').onclick = () => {
      pull(); if (!t) return err('Pick a job'); if (t === 'other' && !text) return err('Name the job'); if (w === 'else' && !name) return err('Type their name'); if (!M.find(x.key)) { A().closeSheet(); A().render(); return A().toast('That event is gone'); }
      const o = { t: t === 'other' ? text : t, m: w && w !== 'else' ? w : null, r: w === 'else' ? name : null }; if (j) M.put(j.id, o); else M.put('j_' + U.rid(), Object.assign({ k: x.key, o: Date.now() }, o)); A().render(); back(); A().toast('Saved');
    };
  }
  function bind(x, back) {
    const go = j => { const y = M.find(x.key); if (y) return open(y, j, back); A().closeSheet(); A().render(); A().toast('That event is gone'); };
    if ($('#jbAdd')) $('#jbAdd').onclick = () => go(null); $$('[data-job]').forEach(b => { b.onclick = () => { const j = M.get(b.dataset.job); if (j) go(j); else back(); }; });
  }
  WG.jobs = { html, bind };
})();
