/* Taking somebody else's kid along: on an event's pop-up, with the minutes a pick-up adds. The times are worked out in model.js, the words in duty.js. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, A = () => WG.app, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const MIN = [0, 5, 10, 15, 20, 30, 45, 60];
  /* our family drives at least one way, and it is a real drive */
  const can = x => { const q = D.plan(x), p = x.p && M.get(x.p), no = l => l && (l.r || l.n); return A().parent() && !x.x && !M.over(x) && !(p && p.m === 0) && !(no(q.a) && no(q.b)) && !WG.events.games(x).length; };
  const html = x => { const t = D.kin(x); return (t ? '<p class="drv" style="margin-top:12px">🧒 ' + U.esc(t) + '</p>' : '') + (can(x) ? '<button class="btn" id="alGo" style="margin:10px 0 12px">' + (t ? 'Change who comes along' : 'Take someone along') + '</button>' : ''); };
  function names() { const s = new Set(); M.all('d').forEach(r => [r.with].concat((r.withs || []).map(q => q[2])).forEach(w => { if (w) w.n.forEach(n => s.add(n)); })); return [...s].slice(-8); }

  function open(x, back, also) {
    const w = M.along(x), t = M.times(x), p = x.p && M.get(x.p), all = names(); let on = w ? w.n.slice() : [], m = w ? w.m : 0, ev = !!(x.rep && w && !w.own); on.forEach(n => { if (all.indexOf(n) < 0) all.push(n); });
    A().sheet('<h3>Who else is coming?</h3><p class="dim">' + U.esc(M.title(x)) + ', ' + T.short(x.d) + '</p><div class="chips" id="alC"></div><label for="alN">Another name</label><div class="adder"><input class="field" id="alN" maxlength="30" autocomplete="off" placeholder="Jo"><button class="btn" id="alAdd">Add</button></div><div class="err" id="alErr" role="alert"></div>' +
      '<div class="lb">Minutes more each way</div><div class="chips g4" id="alM">' + MIN.concat(MIN.indexOf(m) < 0 ? [m] : []).map(k => '<button data-am="' + k + '" aria-pressed="' + (k === m) + '">' + (k ? '+' + k : 'None') + '</button>').join('') + '</div><p class="dim" id="alT" role="status"></p>' +
      (x.rep ? '<div class="lb">For</div><div class="seg"><button data-as="0" aria-pressed="' + !ev + '">Just this one</button><button data-as="1" aria-pressed="' + ev + '">Every ' + T.name(x.od) + '</button></div>' : '') +
      '<div class="row"><button class="btn" id="alNo">Cancel</button><button class="btn pri" id="alOk">Save</button></div>', { x: back });
    const say = () => { $('#alT').textContent = !on.length ? 'Nobody extra.' : t.leave != null ? 'Leave at ' + WG.days.leaveText(x, t.leave + (t.pick - (WG.duty.plan(x).a && WG.duty.plan(x).a.r ? 0 : m)) * 60000) + '.' : p && p.m > 0 ? '' : 'Add a place with a drive time to see when to leave.'; };
    const press = (l, b) => l.forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    const chips = () => { $('#alC').innerHTML = all.map((n, i) => '<button data-al="' + i + '" aria-pressed="' + (on.indexOf(n) >= 0) + '">' + U.esc(n) + '</button>').join(''); $$('[data-al]').forEach(b => { b.onclick = () => { const n = all[+b.dataset.al], i = on.indexOf(n); if (i < 0 && on.length >= 6) return full(); if (i < 0) on.push(n); else on.splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); $('#alErr').textContent = ''; say(); }; }); say(); };
    const full = () => { $('#alErr').textContent = 'Six is the most.'; return false; };
    const add = () => { const n = $('#alN').value.trim().replace(/\s+/g, ' '); if (!n) return true; const same = all.find(a => a.toLowerCase() === n.toLowerCase()) || n; if (on.indexOf(same) < 0) { if (on.length >= 6) return full(); on.push(same); } if (all.indexOf(same) < 0) all.push(same); $('#alN').value = ''; $('#alErr').textContent = ''; chips(); return true; };
    chips(); $('#alAdd').onclick = () => { if (!$('#alN').value.trim()) $('#alErr').textContent = 'Type a name'; else add(); $('#alN').focus({ preventScroll: true }); }; $('#alN').onkeydown = e => { if (e.key === 'Enter') add(); };
    $$('[data-am]').forEach((b, i, l) => { b.onclick = () => { m = +b.dataset.am; press(l, b); say(); }; }); $$('[data-as]').forEach((b, i, l) => { b.onclick = () => { ev = b.dataset.as === '1'; press(l, b); }; });
    $('#alNo').onclick = back; $('#alOk').onclick = () => {
      if (!add()) return; if (!M.find(x.key)) { A().closeSheet(); A().render(); return A().toast('That event is gone'); }
      if (!on.length && !w) return back(); D.take(x, { n: on, m: on.length ? m : 0 }, ev); const c = D.clashOf(M.find(x.key)).find(k => k.drive && !D.missed(k)); A().render(); back(); A().toast(c ? 'Saved, but ' + also(c.mem, c.a.x.key === x.key ? c.b.x : c.a.x) : 'Saved');
    };
  }
  const bind = (x, back, also) => { const b = $('#alGo'); if (b) b.onclick = () => { const y = M.find(x.key); if (y) open(y, back, also); else { A().closeSheet(); A().render(); A().toast('That event is gone'); } }; };
  WG.along = { html, bind };
})();
