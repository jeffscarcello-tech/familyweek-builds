/* Send details: one event, or one whole day, as a ready-written message for whoever gives a ride, minds the kids or wants to watch.
   Only what is on that event or day. Never the app's address, the time to leave home, or a family member who drives; a note only when asked for. */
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

  /* a whole day for the people picked (ids), or for everybody (null). Without notes, called-off events or map links; the address is there. */
  const dayOf = (d, ids) => M.on(d).filter(x => !x.x && !M.away(x) && x.who.length && (!ids || x.who.some(m => ids.indexOf(m) >= 0)));
  function dayText(d, ids) {
    const l = dayOf(d, ids).map(x => { const t = M.times(x), p = x.p && M.get(x.p), q = WG.duty.plan(x), a = q.a && q.a.r, b = q.b && q.b.r, w = x.who.filter(m => !ids || ids.indexOf(m) >= 0).map(m => M.get(m).n), o = [U.list(w) + ': ' + M.title(x)];
      o.push(x.all ? 'All day' : x.tbd ? 'Time not known yet' : T.clock(x.s) + (x.e ? ' to ' + T.clock(x.e) : '') + (t.early ? ', be there by ' + T.clock(T.wall(t.arrive).t) : '')); if (p) o.push(p.n + (p.a ? ', ' + p.a : ''));
      if (a && a === b) o.push('Ride there and home: ' + a); else { if (a) o.push('Ride there: ' + a); if (b) o.push('Ride home: ' + b); } return o.join('\n'); });
    return [T.name(d) + ', ' + T.md(d)].concat(l.length ? l : ['Nothing on']).join('\n\n');
  }
  /* a day is kept under @<day>|<ids>, or @<day>|* for everybody */
  const dayKey = (d, ids) => '@' + d + '|' + (ids ? ids.slice().sort().join() : '*'), unKey = k => { const m = /^@(\d{4}-\d\d-\d\d)\|(.+)$/.exec(k); return m && { d: m[1], ids: m[2] === '*' ? null : m[2].split(',') }; };

  /* ---------- what this phone sent, to say so when it is no longer right ----------
     st.sent: {date key: {t: the message without the note, d: the day, at, v}}. Only on this phone. If the wording of text() or dayText() changes, raise V. */
  const V = 1, box_ = () => { const s = A().st(); return s.sent || (s.sent = {}); };
  const mark = (key, t, d) => { box_()[key] = { t, d, at: T.now(), v: V }; A().save(); };
  /* [{key, x, day, was, now}]: now is null when the event was deleted */
  function stale() {
    if (!A().parent() || !A().st().syncAt || !M.people().length) return []; const s = box_(), out = []; let cut = false;
    Object.keys(s).forEach(k => {
      const e = s[k], y = unKey(k); if (y && e && typeof e.t === 'string' && y.d >= T.today()) { const now = dayText(y.d, y.ids); if (now !== e.t) { if (e.v !== V) { e.t = now; e.v = V; cut = true; } else out.push({ key: k, day: y, was: e.t, now }); } return; }
      const x = y ? null : M.find(k); if (y || !e || typeof e.t !== 'string' || (x ? M.over(x) : e.d < T.today() || /^Called off: /.test(e.t))) { delete s[k]; cut = true; return; }
      const now = x ? text(x) : null; if (now === e.t) return; if (x && e.v !== V) { e.t = now; e.v = V; cut = true; return; } out.push({ key: k, x, was: e.t, now });
    });
    if (cut) A().save(); return out;
  }
  const strip = () => { const n = stale().length; return n ? '<button class="warn chgs" id="sdOld"><span>🔔 ' + (n === 1 ? 'A plan you sent has changed' : n + ' plans you sent have changed') + '</span><span aria-hidden="true">›</span></button>' : ''; };
  const line = x => { const e = A().parent() && box_()[x.key]; return !e || M.over(x) ? '' : stale().some(o => o.key === x.key) ? '<p class="err" style="margin:8px 0 0">Changed since you sent the details</p>' : '<p class="dim sm" style="margin:8px 0 0">Details sent ' + T.short(T.wall(e.at).d) + '</p>'; };
  /* what is different, line by line; the map follows the place */
  function diff(o) {
    const a = o.was.split('\n'), b = o.now === null ? [] : o.now.split('\n'), show = l => !/^Map: /.test(l), P = (l, s) => (s ? '<s>' + U.esc(l) + '</s>' : U.esc(l));
    if (o.now === null) return 'It is no longer on the schedule.'; if (o.x && o.x.x) return 'It was called off.';
    /* two events can share a line, such as the rink: each line is matched once */
    const left = (m, n) => { const r = n.slice(); return m.filter(l => { const i = r.indexOf(l); if (i >= 0) r.splice(i, 1); return i < 0 && l && show(l); }); };
    return left(a, b).map(l => P(l, true)).concat(left(b, a).map(l => '<b>' + P(l) + '</b>')).join('<br>') || 'The address changed.';
  }
  function list() {
    const l = stale(); if (!l.length) { A().closeSheet(); return A().render(); }
    A().sheet('<h3>Plans you sent</h3><p class="dim">These changed since you sent them. Whoever got the message does not know yet.</p>' + l.map((o, i) => '<div class="calb"><p><b>' + U.esc(o.day ? 'All of ' + o.was.split('\n')[0] : o.was.split('\n').slice(0, 2).join(', ')) + '</b></p><p>' + diff(o) + '</p><div class="row"><button class="btn" data-sdno="' + i + '">They know</button><button class="btn pri" data-sdgo="' + i + '">Send again</button></div></div>').join(''));
    const on = (d, f) => document.querySelectorAll('#sheet [data-' + d + ']').forEach(b => { b.onclick = () => f(l[+b.dataset[d]]); });
    on('sdno', o => { if (o.now !== null) mark(o.key, o.now, o.day ? o.day.d : o.x.d); else { delete box_()[o.key]; A().save(); } A().render(); list(); });
    on('sdgo', o => (o.day ? daySheet(o.day.d, o) : sheet(o.x, o)));
  }
  const bindStrip = () => { if ($('#sdOld')) $('#sdOld').onclick = list; };

  /* the Copy and Send buttons */
  function hand(box, done) {
    const copy = () => { const no = () => { box.focus(); box.select(); A().toast('Could not copy it. The message is selected, so copy it from there.', 5000); }; try { navigator.clipboard.writeText(box.value).then(() => done('Copied'), no); } catch (e) { no(); } };
    $('#sdC').onclick = copy; if ($('#sdS')) $('#sdS').onclick = () => navigator.share({ text: box.value }).then(() => done(), e => { if (!e || e.name !== 'AbortError') copy(); });
  }
  /* o: a message that is out of date, to send again */
  function sheet(x, o) {
    const plain = x ? text(x) : 'Called off: ' + o.was.split('\n').slice(0, 2).join('\n'), was = (o && !/^Called off: /.test(plain) ? 'Change of plan\n' : '') + plain, xn = x ? x.note : ''; let note = false; const can = !!navigator.share;
    const done = say => { if (x) mark(x.key, plain, x.d); else { delete box_()[o.key]; A().save(); } A().closeSheet(); A().render(); if (say) A().toast(say); };
    A().sheet('<h3>Send details</h3><label for="sdT">Your message. You can change it.</label><textarea class="field" id="sdT" maxlength="2000" style="min-height:236px">' + U.esc(was) + '</textarea>' +
      (xn ? '<div class="seg" id="sdN" style="margin-top:10px"><button aria-pressed="true">Without the note</button><button aria-pressed="false">With the note</button></div>' : '') +
      '<p class="dim sm">It says who, when and where, so send it only to people you trust. ' + (x && !x.x ? 'If something changes later, this phone reminds you to tell them.' : '') + '</p><div class="row"><button class="btn' + (can ? '' : ' pri') + '" id="sdC">Copy</button>' + (can ? '<button class="btn pri" id="sdS">Send</button>' : '') + '</div>', { form: false, x: A().closeSheet });
    const box = $('#sdT'); hand(box, done);
    const seg = [...document.querySelectorAll('#sdN button')];
    /* the note goes in or out without losing what was typed */
    seg.forEach((b, i) => { b.onclick = () => { if (note === !!i) return; note = !!i; const nl = '\nNote: ' + xn, map = box.value.lastIndexOf('\nMap: '); seg.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); box.value = !note ? box.value.replace(nl, () => '') : map >= 0 ? box.value.slice(0, map) + nl + box.value.slice(map) : box.value + nl; }; });
  }
  /* every coming day with something on it has a Send button */
  const dayBtn = d => (A().parent() && d >= T.today() && dayOf(d).length ? '<button class="dsend" data-dsend="' + d + '" aria-label="Send ' + T.name(d) + '\'s plan">Send</button>' : '');
  function daySheet(d, o) {
    const can = !!navigator.share, all = M.people().filter(m => dayOf(d).some(x => x.who.indexOf(m.id) >= 0)); let ids = o ? o.day.ids : null, auto = ''; const one = !o && all.length > 1 && WG.days.who(); if (one && all.some(m => m.id === one)) ids = [one];   // This week shows one person: only theirs
    const write = () => (auto = (o ? 'Change of plan\n\n' : '') + dayText(d, ids)), done = say => { mark(dayKey(d, ids), dayText(d, ids), d); A().closeSheet(); A().render(); if (say) A().toast(say); };
    A().sheet('<h3>Send ' + T.name(d) + '\'s plan</h3>' + (!o && all.length > 1 ? '<div class="lb" style="margin-top:0">For</div><div class="chips g2" id="sdW">' + all.map(m => '<button data-sdw="' + m.id + '" aria-pressed="' + (!ids || ids.indexOf(m.id) >= 0) + '">' + U.esc(m.n) + '</button>').join('') + '</div>' : '') +
      '<label for="sdT">Your message. You can change it.</label><textarea class="field" id="sdT" maxlength="6000" style="min-height:236px">' + U.esc(write()) + '</textarea><p class="dim sm">It says who, when and where, so send it only to people you trust. Notes are not in it. If something changes later, this phone reminds you to tell them.</p><div class="row"><button class="btn' + (can ? '' : ' pri') + '" id="sdC">Copy</button>' + (can ? '<button class="btn pri" id="sdS">Send</button>' : '') + '</div>', { form: false, x: A().closeSheet });
    const box = $('#sdT'), bs = [...document.querySelectorAll('[data-sdw]')], isOn = b => b.getAttribute('aria-pressed') === 'true'; hand(box, done);
    bs.forEach(b => { b.onclick = () => { if (isOn(b) && bs.filter(isOn).length === 1) return A().toast('Pick at least one person'); b.setAttribute('aria-pressed', String(!isOn(b))); const typed = box.value !== auto, l = bs.filter(isOn).map(x => x.dataset.sdw); ids = l.length === bs.length ? null : l; box.value = write(); if (typed) A().toast('The message was written again'); }; });
  }
  const bindDays = root => root.querySelectorAll('[data-dsend]').forEach(b => { b.onclick = () => daySheet(b.dataset.dsend); });
  WG.send = { dayBtn, bindDays, daySheet, dayText, sheet, text, strip, bindStrip, line, stale };
})();
