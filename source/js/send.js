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

  /* ---------- what this phone sent, to say so when it is no longer right ----------
     st.sent: {date key: {t: the message without the note, d: the day, at, v}}. Only on this phone. If the wording of text() changes, raise V. */
  const V = 1, box_ = () => { const s = A().st(); return s.sent || (s.sent = {}); };
  const mark = (key, t, d) => { box_()[key] = { t, d, at: T.now(), v: V }; A().save(); };
  /* [{key, x, was, now}]: now is null when the event was deleted */
  function stale() {
    if (!A().parent() || !A().st().syncAt || !M.people().length) return []; const s = box_(), out = []; let cut = false;
    Object.keys(s).forEach(k => {
      const e = s[k], x = M.find(k); if (!e || typeof e.t !== 'string' || (x ? M.over(x) : e.d < T.today() || /^Called off: /.test(e.t))) { delete s[k]; cut = true; return; }
      const now = x ? text(x) : null; if (now === e.t) return; if (x && e.v !== V) { e.t = now; e.v = V; cut = true; return; } out.push({ key: k, x, was: e.t, now });
    });
    if (cut) A().save(); return out;
  }
  const strip = () => { const n = stale().length; return n ? '<button class="warn chgs" id="sdOld"><span>🔔 ' + (n === 1 ? 'A plan you sent has changed' : n + ' plans you sent have changed') + '</span><span aria-hidden="true">›</span></button>' : ''; };
  const line = x => { const e = A().parent() && box_()[x.key]; return !e || M.over(x) ? '' : stale().some(o => o.key === x.key) ? '<p class="err" style="margin:8px 0 0">Changed since you sent the details</p>' : '<p class="dim sm" style="margin:8px 0 0">Details sent ' + T.short(T.wall(e.at).d) + '</p>'; };
  /* what is different, line by line; the map follows the place */
  function diff(o) {
    const a = o.was.split('\n'), b = o.now === null ? [] : o.now.split('\n'), show = l => !/^Map: /.test(l), P = (l, s) => (s ? '<s>' + U.esc(l) + '</s>' : U.esc(l));
    if (o.now === null) return 'It is no longer on the schedule.'; if (o.x.x) return 'It was called off.';
    return a.filter(l => show(l) && b.indexOf(l) < 0).map(l => P(l, true)).concat(b.filter(l => show(l) && a.indexOf(l) < 0).map(l => '<b>' + P(l) + '</b>')).join('<br>') || 'The address changed.';
  }
  function list() {
    const l = stale(); if (!l.length) { A().closeSheet(); return A().render(); }
    A().sheet('<h3>Plans you sent</h3><p class="dim">These changed since you sent them. Whoever got the message does not know yet.</p>' + l.map((o, i) => '<div class="calb"><p><b>' + U.esc(o.was.split('\n').slice(0, 2).join(', ')) + '</b></p><p>' + diff(o) + '</p><div class="row"><button class="btn" data-sdno="' + i + '">They know</button><button class="btn pri" data-sdgo="' + i + '">Send again</button></div></div>').join(''));
    const on = (d, f) => document.querySelectorAll('#sheet [data-' + d + ']').forEach(b => { b.onclick = () => f(l[+b.dataset[d]]); });
    on('sdno', o => { if (o.x) mark(o.key, o.now, o.x.d); else { delete box_()[o.key]; A().save(); } A().render(); list(); });
    on('sdgo', o => sheet(o.x, o));
  }
  const bindStrip = () => { if ($('#sdOld')) $('#sdOld').onclick = list; };

  /* o: a message that is out of date, to send again */
  function sheet(x, o) {
    const plain = x ? text(x) : 'Called off: ' + o.was.split('\n').slice(0, 2).join('\n'), was = (o && !/^Called off: /.test(plain) ? 'Change of plan\n' : '') + plain, xn = x ? x.note : ''; let note = false; const can = !!navigator.share;
    const done = say => { if (x) mark(x.key, plain, x.d); else { delete box_()[o.key]; A().save(); } A().closeSheet(); A().render(); if (say) A().toast(say); };
    A().sheet('<h3>Send details</h3><label for="sdT">Your message. You can change it.</label><textarea class="field" id="sdT" maxlength="2000" style="min-height:236px">' + U.esc(was) + '</textarea>' +
      (xn ? '<div class="seg" id="sdN" style="margin-top:10px"><button aria-pressed="true">Without the note</button><button aria-pressed="false">With the note</button></div>' : '') +
      '<p class="dim sm">It says who, when and where, so send it only to people you trust. ' + (x && !x.x ? 'If something changes later, this phone reminds you to tell them.' : '') + '</p><div class="row"><button class="btn' + (can ? '' : ' pri') + '" id="sdC">Copy</button>' + (can ? '<button class="btn pri" id="sdS">Send</button>' : '') + '</div>', { form: false, x: A().closeSheet });
    const box = $('#sdT'), copy = () => { const no = () => { box.focus(); box.select(); A().toast('Could not copy it. The message is selected, so copy it from there.', 5000); }; try { navigator.clipboard.writeText(box.value).then(() => done('Copied'), no); } catch (e) { no(); } };
    const seg = [...document.querySelectorAll('#sdN button')];
    /* the note goes in or out without losing what was typed */
    seg.forEach((b, i) => { b.onclick = () => { if (note === !!i) return; note = !!i; const nl = '\nNote: ' + xn, map = box.value.lastIndexOf('\nMap: '); seg.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); box.value = !note ? box.value.replace(nl, () => '') : map >= 0 ? box.value.slice(0, map) + nl + box.value.slice(map) : box.value + nl; }; });
    $('#sdC').onclick = copy; if (can) $('#sdS').onclick = () => navigator.share({ text: box.value }).then(() => done(), e => { if (!e || e.name !== 'AbortError') copy(); });
  }
  WG.send = { sheet, text, strip, bindStrip, line, stale };
})();
