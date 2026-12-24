/* Send details: one event as a ready-written message for whoever gives a ride or wants to watch.
   Only what is on this one event. Never the app's address, the time to leave home, or a family member who drives; a note only when asked for. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, A = () => WG.app, $ = s => document.querySelector(s);
  function text(x, note) {
    const t = M.times(x), p = x.p && M.get(x.p), q = WG.duty.plan(x), who = U.list(WG.days.crew(x).map(m => m.n)), l = [], date = d => T.name(d) + ', ' + T.md(d), a = q.a && q.a.r, b = q.b && q.b.r;
    l.push((x.x ? 'Called off: ' : '') + (who ? who + ': ' : '') + M.title(x), date(x.d) + (x.all && x.end > x.d ? ' to ' + date(x.end) : '')); if (x.x) return l.join('\n');
    l.push(x.all ? 'All day' : x.tbd ? 'Time not known yet' : 'Starts ' + T.clock(x.s) + (x.e ? ', ends ' + T.clock(x.e) : '')); if (x.s && t.early) l.push('Be there by ' + T.clock(T.wall(t.arrive).t));
    if (p) l.push('Where: ' + p.n + (p.a ? ', ' + p.a : ''));
    if (a && a === b) l.push('Ride there and home: ' + a); else { if (a) l.push('Ride there: ' + a); if (b) l.push('Ride home: ' + b); }
    if (note && x.note) l.push('Note: ' + x.note);
    if (p && p.a) l.push('Map: https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.a));
    return l.join('\n');
  }
  function sheet(x) {
    let note = false, was = text(x), can = !!navigator.share;
    A().sheet('<h3>Send details</h3><label for="sdT">Your message. You can change it.</label><textarea class="field" id="sdT" maxlength="2000" style="min-height:236px">' + U.esc(was) + '</textarea>' +
      (x.note ? '<div class="seg" id="sdN" style="margin-top:10px"><button aria-pressed="true">Without the note</button><button aria-pressed="false">With the note</button></div>' : '') +
      '<p class="dim sm">It says who, when and where, so send it only to people you trust. If something changes later, they will not be told.</p><div class="row"><button class="btn' + (can ? '' : ' pri') + '" id="sdC">Copy</button>' + (can ? '<button class="btn pri" id="sdS">Send</button>' : '') + '</div>', { form: false, x: A().closeSheet });
    const box = $('#sdT'), copy = () => { const no = () => { box.focus(); box.select(); A().toast('Could not copy it. The message is selected, so copy it from there.', 5000); }; try { navigator.clipboard.writeText(box.value).then(() => { A().closeSheet(); A().toast('Copied'); }, no); } catch (e) { no(); } };
    const seg = [...document.querySelectorAll('#sdN button')];
    /* the note goes in or out without losing what was typed */
    seg.forEach((b, i) => { b.onclick = () => { if (note === !!i) return; note = !!i; const line = '\nNote: ' + x.note, map = box.value.lastIndexOf('\nMap: '); seg.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); box.value = !note ? box.value.replace(line, () => '') : map >= 0 ? box.value.slice(0, map) + line + box.value.slice(map) : box.value + line; }; });
    $('#sdC').onclick = copy; if (can) $('#sdS').onclick = () => navigator.share({ text: box.value }).then(A().closeSheet, e => { if (!e || e.name !== 'AbortError') copy(); });
  }
  WG.send = { sheet, text };
})();
