/* One event: its details, and the Add / Edit form. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = () => WG.app;
  const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], gone = () => { A().closeSheet(); A().toast('That event was deleted on another phone'); A().render(); };

  /* the games of a tournament that are on the schedule: the same person and sport on its days */
  const cup = x => x.kd === 'tournament' && x.all, games = x => (cup(x) ? M.between(x.d, x.end).filter(y => !y.all && y.sp === x.sp && !M.away(y) && y.who.some(m => x.who.indexOf(m) >= 0)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) : []);
  function detail(key) {
    const x = M.find(key); if (!x) return gone();
    const t = M.times(x), p = x.p && M.get(x.p), par = A().parent(), kv = [];
    kv.push(['When', x.all ? T.short(x.d) + (x.end > x.d ? ' to ' + T.short(x.end) : '') + ', all day' : (T.name(x.d) === T.rel(x.d) || T.rel(x.d) === T.short(x.d) ? T.name(x.d) + ', ' + T.md(x.d) : T.rel(x.d) + ', ' + T.short(x.d)) + '\n' + (x.tbd ? 'Time TBD' : T.clock(x.s) + (x.e ? ' to ' + T.clock(x.e) : ''))]);
    if (x.s && t.early) kv.push(['Be there', T.clock(T.wall(t.arrive).t) + ' (' + T.mins(t.early) + ' early)']);
    if (t.leave != null) kv.push(['Leave', '<span class="big">' + WG.days.leaveText(x, t.leave) + '</span>', 1]);
    if (!M.away(x)) kv.push(['Place', p ? p.n + (p.a ? '\n' + p.a : '') + (p.m != null ? '\n' + T.mins(p.m) + ' drive' + (t.slow ? ', and ' + T.mins(t.slow) + ' for slow roads' : '') : '') : 'Not set']);
    if (x.rep) { const e = M.get(x.ev); kv.push(['Repeats', U.list(Object.values(e.rep.days).sort().map(d => DN[d])) + (e.rep.until ? ' until ' + T.short(e.rep.until) : ' every week')]); }
    if (x.note) kv.push(['Note', x.note]);
    A().sheet('<h3>' + U.esc(M.title(x)) + '</h3>' + (x.x ? '<p class="err">Called off</p>' : '') + '<div class="crew">' + WG.days.crew(x).map(m => '<span>' + WG.days.badge(m, x.sp) + U.esc(m.n) + '</span>').join('') + '</div><dl class="kv">' + kv.map(r => '<dt>' + r[0] + '</dt><dd>' + (r[2] ? r[1] : U.esc(r[1])) + '</dd>').join('') + '</dl>' + WG.cal.section(x) + gamesHtml(x) + WG.drives.section(x) + '<div class="gap"></div>' +
      (par && t.why === 'drive' && p ? '<button class="btn" id="evDrive">Add drive time</button><p></p>' : '') +
      '<div class="row">' + (p && p.a ? '<a class="btn" id="evMap" target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/?daddr=' + encodeURIComponent(p.a) + '">Directions</a>' : '') + (par && !M.away(x) && !M.over(x) && x.who.length ? '<button class="btn" id="evSend">Send details</button>' : '') + '</div>' + WG.send.line(x) +
      (par ? '<div class="row">' + (M.away(x) ? '' : '<button class="btn" id="evOff">' + (x.x ? 'Back on' : 'Call it off') + '</button>') + '<button class="btn bad" id="evDel">Delete</button></div><div class="row">' + (x.x || cup(x) ? '' : '<button class="btn" id="evMore">Add another</button>') + '<button class="btn' + (WG.duty.need(x) ? '' : ' pri') + '" id="evEdit">Edit</button></div>' : ''));
    WG.drives.bindSection(x); $$('[data-gm]').forEach(b => { b.onclick = () => detail(b.dataset.gm); }); if (!par) return; WG.cal.bindSection(x);
    if ($('#evSend')) $('#evSend').onclick = () => { const y = M.find(key); if (!y) return gone(); WG.send.sheet(y); };
    if ($('#evMore')) $('#evMore').onclick = () => { const y = M.find(key); if (!y) return gone(); add(y); };
    if ($('#evDrive')) $('#evDrive').onclick = () => WG.people.place(p.id);
    if ($('#evOff')) $('#evOff').onclick = () => { if (!M.find(key)) return gone(); M.callOff(x, !x.x); A().closeSheet(); A().render(); A().toast(x.x ? 'Back on' : 'Called off. It stays on the list, crossed out.'); };
    $('#evEdit').onclick = () => { const y = M.find(key); if (!y) return gone(); form(y); };
    $('#evDel').onclick = () => (x.rep ? scope('Delete which ones?', x, s => del(x, s), true) : A().ask('Delete this event?', 'It goes from every phone, with its note, driver and packing. For 30 days you can put it back in Settings.', 'Delete', () => del(x, 'all')));
  }
  function gamesHtml(x) {
    const l = games(x), add = cup(x) && !x.x && A().parent() ? '<button class="btn" id="evMore"' + (l.length ? ' style="margin-top:10px"' : '') + '>Add a game</button>' : ''; return (l.length || add ? '<div class="lb">Games</div>' : '') + (l.length ? '<div class="list flat">' + l.map(y => { const p = y.p && M.get(y.p); return '<button class="item" data-gm="' + U.esc(y.key) + '"><span class="l"><b>' + T.name(y.d).slice(0, 3) + ', ' + (y.x ? 'called off' : y.tbd ? 'time TBD' : T.clock(y.s)) + '</b><small>' + U.esc([M.title(y)].concat(p ? [p.n] : []).join(' · ')) + '</small></span><span class="r">›</span></button>'; }).join('') + '</div>' : '') + add;
  }
  function del(x, s) { M.remove(x, s); A().closeSheet(); A().render(); A().toast('Deleted. To undo it: Settings, Recently deleted.', 4000); }
  function scope(title, x, cb, bad) {
    A().sheet('<h3>' + title + '</h3><p class="dim">' + U.esc(M.title(x)) + ' repeats.</p>' + [['one', 'Only ' + T.short(x.d)], ['later', 'This one and all later'], ['all', 'All of them']].map(o => '<button class="btn' + (bad ? ' bad' : '') + '" data-sc="' + o[0] + '" style="margin-top:10px">' + o[1] + '</button>').join('') + '<button class="btn" id="scNo" style="margin-top:10px">Cancel</button>');
    $$('[data-sc]').forEach(b => { b.onclick = () => cb(b.dataset.sc); }); $('#scNo').onclick = A().closeSheet;
  }

  /* ---------- add and edit ---------- */
  let F = null, X = null, was = '', more = false, from = null, src = '', after = null;   // from: the tournament a game is added to
  /* like: an event to copy who, what and where from. A tournament gets a game on one of its days; anything else the same weekday, a week on. The driver, packing and note are not copied. */
  function add(like) {
    if (!M.people().length) return; X = null; more = false; from = null; src = ''; after = null;
    F = { who: [], sp: '', kd: 'practice', t: '', d: T.today(), s: '', pm: true, mode: 'time', end: '', e: '', p: null, early: null, rep: false, days: [], until: '', note: '', dr: '', rd: '' };
    if (like && like.key) {
      const td = T.today(), g = cup(like), aw = M.away(like); let d = like.d;
      if (g) { from = like.key; d = d < td && td <= like.end ? td : d; } else { d = T.add(d, 7); if (d < td) d = T.add(d, Math.ceil(T.diff(d, td) / 7) * 7); }
      Object.assign(F, { who: like.who.slice(), sp: like.sp, kd: g ? 'game' : like.kd, t: aw ? (like.t === 'Away' ? '' : like.t) : !g && (like.sp === 'other' || like.kd === 'other') ? like.t : '', d, p: like.p, early: like.early == null ? null : like.early });
      if (!g) Object.assign(F, { mode: like.all ? 'all' : like.tbd ? 'tbd' : 'time', s: like.s || '', e: like.e || '', pm: like.s ? +like.s.slice(0, 2) >= 12 : true, end: like.all && like.end > like.d ? T.add(d, T.diff(like.d, like.end)) : '' });
      more = !aw && !!(F.e || F.early != null);
    }
    open('Add an event');
  }
  /* o: an event read from a pasted message (paste.js), to check and save. cb: called once it is saved, true when it opened something itself */
  const take = o => {
    Object.assign(F, { d: o.noday ? F.d : o.d, mode: o.end ? 'all' : o.s ? 'time' : o.tbd ? 'tbd' : F.mode }); if (o.end) F.end = o.end; if (o.s) { F.s = o.s; F.pm = +o.s.slice(0, 2) >= 12; F.e = o.e || ''; } if (o.early) F.early = o.early;
    if (o.p) F.p = o.p; else if (o.pn) { F.p = 'new'; F.pn = o.pn; F.pa = o.pa; } if (F.rep && F.days.length === 1) F.days = [T.dow(F.d)]; if (o.note && F.note.indexOf(o.note) < 0) F.note = (F.note ? F.note + ' ' : '') + o.note;
  };
  function fill(o, cb) { add(); if (!F) return; Object.assign(F, { who: o.who.slice(), sp: o.sp || '', kd: o.kd || 'practice', t: o.t || '' }); take(o); src = o.src; after = cb; more = !!(F.e || F.note || F.early != null); paint(); }
  function form(x, o, cb) {
    X = x; from = null; src = ''; after = null; const e = M.get(x.ev); more = false;
    F = { who: x.who.slice(), sp: x.sp, kd: x.kd, t: M.away(x) && x.t === 'Away' ? '' : x.t, d: x.d, s: x.s || '', pm: x.s ? +x.s.slice(0, 2) >= 12 : true, mode: x.all ? 'all' : x.tbd ? 'tbd' : 'time', end: x.end > x.d ? x.end : '', e: x.e || '', p: x.p, early: x.early == null ? null : x.early, rep: !!e.rep, days: e.rep ? Object.values(e.rep.days).sort() : [], until: e.rep && e.rep.until || '', note: x.note };
    const keep = F; more = !!(F.rep || F.e || F.note || F.early != null); open('Edit event'); if (o) { take(o); src = o.src; after = cb; more = more || !!(keep.e || keep.note || keep.early != null); paint(); }
  }
  function open(title) {
    A().sheet('<h3>' + title + '</h3><div id="fm"></div><div class="foot"><p class="sum" id="fmSum" role="status"></p><div class="row"><button class="btn" id="fmNo">Cancel</button><button class="btn pri" id="fmOk">' + (X ? 'Save' : 'Add event') + '</button></div></div>', { form: true, dirty: () => { pull(); return !!X && JSON.stringify(F) !== was; }, save });
    was = JSON.stringify(F); paint(); $('#fmNo').onclick = A().closeSheet; $('#fmOk').onclick = save;
  }
  const press = on => ' aria-pressed="' + !!on + '"';
  const chips = (k, arr, cur, cls) => '<div class="chips' + (cls ? ' ' + cls : '') + '">' + arr.map(o => '<button data-f="' + k + '" data-v="' + U.esc(o[0]) + '"' + press(o[0] === cur) + (o[2] ? ' aria-label="' + U.esc(o[2]) + '"' : '') + '>' + U.esc(o[1]) + '</button>').join('') + '</div>';
  function paint() {
    const aw = F.kd === 'away', ppl = M.people(), h = F.s ? +F.s.slice(0, 2) : null, mi = F.s ? F.s.slice(3) : '', td = T.today(), places = M.places(), D = M.early(F.sp || 'other');
    const days = Array.from({ length: 7 }, (_, i) => { const d = T.add(td, i); return [d, i === 0 ? 'Today' : i === 1 ? 'Tmrw' : T.name(d).slice(0, 3) + ' ' + +d.slice(8), T.rel(d) + ' ' + T.md(d)]; });
    $('#shT').textContent = X ? (aw ? 'Edit time away' : 'Edit event') : aw ? 'Add time away' : 'Add an event'; if (!X) $('#fmOk').textContent = aw ? 'Add time away' : 'Add event';
    $('#fm').innerHTML = (src ? '<details class="psm"><summary>From the message</summary><p>' + U.esc(src) + '</p></details>' : '') + (X || src ? '' : '<div class="seg" id="fKind"><button data-aw="0"' + press(!aw) + '>An event</button><button data-aw="1"' + press(aw) + '>Time away</button></div>' + (aw || src || from ? '' : '<button class="btn" id="fPaste" style="margin-bottom:4px">Paste a coach\'s message</button>') + (aw ? '<p class="dim sm">At work or out of town. The app then warns you if they are down to drive.</p>' : '')) + '<div class="lb">Who</div><div class="who">' + ppl.map(m => '<button data-who="' + m.id + '"' + press(F.who.indexOf(m.id) >= 0) + '>' + WG.days.badge(m, F.sp) + '<span>' + U.esc(m.n) + '</span></button>').join('') + '</div>' +
      (aw ? '<label>What for (if you like)<input class="field" id="fT" maxlength="60" placeholder="Work trip" value="' + U.esc(F.t) + '"></label>' : '<div class="lb">What</div>' + chips('sp', M.SPORTS.map(s => [s[0], s[1]]), F.sp, 'g2') + '<div style="height:10px"></div>' + chips('kd', M.KINDS, F.kd, 'g2') +
      (F.kd === 'other' || F.sp === 'other' || F.t ? '<label>Name it<input class="field" id="fT" maxlength="60" placeholder="Team pictures" value="' + U.esc(F.t) + '"></label>' : '')) +
      '<div class="lb">Day</div>' + chips('d', days.concat([['pick', 'Other', 'Another day']]), F.pick || !days.some(x => x[0] === F.d) ? 'pick' : F.d, 'g4') + '<div class="row"' + (F.mode === 'all' || F.pick || !days.some(x => x[0] === F.d) ? '' : ' hidden') + '><label>' + (F.mode === 'all' ? 'First day' : 'Date') + '<input type="date" class="field" id="fD" value="' + U.esc(F.d) + '"></label>' + (F.mode === 'all' ? '<label>Last day<input type="date" class="field" id="fEnd" min="' + F.d + '" value="' + (F.end || F.d) + '"></label>' : '') + '</div>' +
      '<div class="lb">' + (aw ? 'How long' : 'Starts') + '</div><div class="seg">' + (aw ? [['all', 'All day'], ['time', 'Part of the day']] : [['time', 'Time'], ['tbd', 'TBD'], ['all', 'All day']]).map(o => '<button data-f="mode" data-v="' + o[0] + '"' + press(F.mode === o[0]) + '>' + o[1] + '</button>').join('') + '</div>' +
      (aw ? (F.mode === 'time' ? '<div class="row"><label>From<input type="time" class="field" id="fS" value="' + U.esc(F.s) + '"></label><label>Until<input type="time" class="field" id="fE" value="' + U.esc(F.e) + '"></label></div>' : '') : F.mode === 'time' ? '<div class="chips g6">' + Array.from({ length: 12 }, (_, i) => '<button data-h="' + (i + 1) + '"' + press(h != null && (h % 12 || 12) === i + 1) + ' aria-label="' + (i + 1) + ' o\'clock">' + (i + 1) + '</button>').join('') + '</div><div class="chips g6" style="margin-top:10px">' + ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => '<button data-m="' + m + '"' + press(mi === m) + ' aria-label="' + m + ' minutes">:' + m + '</button>').join('') + '</div><div class="seg" style="margin-top:10px"><button data-pm="0"' + press(!F.pm) + '>am</button><button data-pm="1"' + press(F.pm) + '>pm</button></div>' : F.mode === 'tbd' ? '<p class="dim sm">It shows at the top of the day until you set a time.</p>' : '') +
      (aw ? '' : '<div class="lb">Where</div><div class="chips">' + places.map(p => '<button data-f="p" data-v="' + p.id + '"' + press(F.p === p.id) + '>' + U.esc(p.n) + '</button>').join('') + '<button data-f="p" data-v="new"' + press(F.p === 'new') + '>+ New place</button></div>' +
      (F.p === 'new' ? '<div class="row" style="align-items:flex-end"><label>Place name<input class="field" id="fPn" maxlength="60" placeholder="North rink" value="' + U.esc(F.pn || '') + '"></label><label>Drive minutes<input class="field" id="fPm" inputmode="numeric" maxlength="3" placeholder="20" value="' + U.esc(F.pm_ || '') + '"></label></div>' : '') +
      (X ? '' : driver())) +
      (more ? '<div class="lb">Repeats every week</div><div class="seg"><button data-f="rep" data-v="0"' + press(!F.rep) + (X && X.rep ? ' disabled' : '') + '>No</button><button data-f="rep" data-v="1"' + press(F.rep) + '>Yes</button></div>' +
        (F.rep ? '<div class="chips g7">' + DN.map((n, i) => '<button data-day="' + i + '"' + press(F.days.indexOf(i) >= 0) + ' aria-label="' + T.DAY[(i + 1) % 7] + '">' + n + '</button>').join('') + '</div><label>Until (leave empty for no end)<input type="date" class="field" id="fU" min="' + F.d + '" value="' + U.esc(F.until) + '"></label>' : '') +
        (F.mode === 'time' && !aw ? '<label>Exact start<input type="time" class="field" id="fS" value="' + U.esc(F.s) + '"></label><label>Ends (if you know)<input type="time" class="field" id="fE" value="' + U.esc(F.e) + '"></label><label>Arrive early, in minutes<input class="field" id="fA" inputmode="numeric" maxlength="3" placeholder="' + D + '" value="' + (F.early == null ? '' : +F.early) + '"></label>' : '') +
        '<label>Note<textarea class="field" id="fN" maxlength="500" placeholder="White jersey, bring snacks">' + U.esc(F.note) + '</textarea></label>' : '<button class="btn" id="fMore" style="margin-top:14px">' + (aw ? 'Repeat every week, note' : 'Repeat, end time, note') + '</button>');
    bind(); sum();
  }
  /* who drives, on a new event. For an event that is already there it is on its pop-up. */
  function driver() {
    const me = A().st().me.mem, l = WG.duty.drivers(), mine = l.filter(m => m.id === me).map(m => [m.id, 'I\'m driving']);
    return '<div class="lb">Who is driving</div>' + chips('dr', mine.concat(l.filter(m => m.id !== me).map(m => [m.id, m.n]), [['ride', 'Ride with…'], ['none', 'No drive needed'], ['', 'Decide later']]), F.dr, 'g2') + (F.dr === 'ride' ? '<label>Who with?<input class="field" id="fRd" maxlength="40" autocomplete="off" placeholder="The neighbours" value="' + U.esc(F.rd) + '"></label>' : '');
  }
  /* typed boxes into the form */
  function pull() {
    const g = (id, k, f) => { const e = $('#' + id); if (e) F[k] = f ? f(e.value) : e.value; };
    g('fT', 't', v => v.trim()); g('fD', 'd', v => (T.ok(v) ? v : F.d)); g('fEnd', 'end', v => (T.ok(v) && v > F.d ? v : '')); g('fS', 's', v => (T.okT(v) ? v : '')); g('fE', 'e', v => (T.okT(v) ? v : '')); g('fU', 'until', v => (T.ok(v) ? v : '')); g('fN', 'note', v => v.trim()); g('fRd', 'rd', v => v.trim()); g('fPn', 'pn', v => v.trim()); g('fPm', 'pm_', v => v.trim()); g('fA', 'early', v => (/^\d{1,3}$/.test(v.trim()) ? +v : null));
  }
  function bind() {
    const tap = (sel, f) => $$('#fm ' + sel).forEach(b => { b.onclick = () => { pull(); f(b); const id = [...b.attributes].filter(a => /^data-/.test(a.name)).map(a => '[' + a.name + '="' + a.value + '"]').join(''); paint(); const n = $('#fm ' + id); if (n) n.focus({ preventScroll: true }); }; });
    tap('[data-who]', b => { const i = F.who.indexOf(b.dataset.who); if (i >= 0) F.who.splice(i, 1); else F.who.push(b.dataset.who); const m = M.get(b.dataset.who); if (!F.sp && i < 0 && m && (m.sports || []).length === 1) F.sp = m.sports[0]; });
    tap('[data-f]', b => { const k = b.dataset.f, v = b.dataset.v; if (k === 'rep') { F.rep = v === '1'; if (F.rep && !F.days.length) F.days = [T.dow(F.d)]; } else if (k === 'p') F.p = F.p === v ? null : v; else if (k === 'd' && v === 'pick') F.pick = true; else if (k === 'd') { F.pick = false; if (F.rep && F.days.length === 1) F.days = [T.dow(v)]; F.d = v; } else F[k] = v; });
    tap('[data-aw]', b => { const on = b.dataset.aw === '1'; if (on === (F.kd === 'away')) return; F.kd = on ? 'away' : 'practice'; F.mode = on ? 'all' : 'time'; F.t = ''; F.s = F.e = ''; F.p = null; if (on && !F.who.length) F.who = [A().st().me.mem]; });
    tap('[data-h]', b => { const n = +b.dataset.h % 12 + (F.pm ? 12 : 0); F.s = (n < 10 ? '0' : '') + n + ':' + (F.s ? F.s.slice(3) : '00'); });
    tap('[data-m]', b => { F.s = (F.s ? F.s.slice(0, 2) : F.pm ? '18' : '08') + ':' + b.dataset.m; });
    tap('[data-pm]', b => { F.pm = b.dataset.pm === '1'; if (F.s) { const n = +F.s.slice(0, 2) % 12 + (F.pm ? 12 : 0); F.s = (n < 10 ? '0' : '') + n + F.s.slice(2); } });
    tap('[data-day]', b => { const d = +b.dataset.day, i = F.days.indexOf(d); if (i >= 0) { if (F.days.length > 1) F.days.splice(i, 1); } else F.days = F.days.concat(d).sort(); });
    if ($('#fPaste')) $('#fPaste').onclick = () => WG.paste.open();
    if ($('#fMore')) $('#fMore').onclick = () => { pull(); more = true; paint(); };
    if ($('#fS')) $('#fS').onchange = () => { pull(); if (F.s) F.pm = +F.s.slice(0, 2) >= 12; paint(); };
    if ($('#fD')) $('#fD').onchange = () => { pull(); if (F.rep && F.days.length === 1) F.days = [T.dow(F.d)]; paint(); };
    $$('#fm input,#fm textarea').forEach(e => { e.oninput = () => { pull(); sum(); }; });
  }
  const when = () => (F.mode === 'all' ? Object.assign({ d: F.d, all: true }, F.end > F.d ? { end: F.end } : {}) : F.mode === 'tbd' ? { d: F.d, tbd: true } : Object.assign({ d: F.d, s: F.s }, F.e ? { e: F.e } : {}));
  function sum(msg) {
    const e = $('#fmSum'); if (!e) return; if (msg) { e.textContent = msg; e.style.color = 'var(--bad)'; return; } e.style.color = '';
    const mm = F.p === 'new' && /^\d{1,3}$/.test(F.pm_ || '') ? +F.pm_ : F.p && F.p !== 'new' && M.get(F.p) ? M.get(F.p).m : null;
    if (F.kd === 'away') { e.textContent = T.rel(F.d) + (F.mode === 'all' ? (F.end > F.d ? ' to ' + T.short(F.end) : '') + ', all day' : F.s && F.e ? ', ' + T.clock(F.s) + ' to ' + T.clock(F.e) + (F.e <= F.s ? ' the next day' : '') : ''); return; }
    if (F.mode !== 'time' || !F.s) { e.textContent = F.mode === 'time' ? 'Pick who and when' : T.rel(F.d) + (F.mode === 'tbd' ? ', time TBD' : ', all day'); return; }
    const st = T.at(F.d, F.s), ar = st - (F.early != null ? F.early : M.early(F.sp || 'other')) * 60000; e.textContent = mm != null ? T.rel(F.d) + ', leave ' + WG.days.leaveText({ d: F.d }, ar - (mm + (mm ? M.slow(F.d) + (X ? M.times(X).pick || 0 : 0) : 0)) * 60000) : T.rel(F.d) + ', starts ' + T.clock(F.s);
  }
  function save() {
    pull();
    const aw = F.kd === 'away'; if (!F.who.length) return sum(aw ? 'Pick who is away' : 'Pick who it is for'); if (aw && F.mode === 'time' && !(F.s && F.e)) return sum('Set both times'); if (F.mode === 'time' && !F.s) return sum('Pick a start time, TBD or All day');
    if (F.p === 'new' && !F.pn) return sum('Name the new place'); if (F.p === 'new' && F.pm_ && !/^\d{1,3}$/.test(F.pm_)) return sum('Drive minutes should be a number');
    if (F.rep && F.until && F.until < F.d) return sum('The last date is before the first');
    if (!X && F.dr === 'ride' && !F.rd) return sum('Type who the ride is with');
    if (F.p === 'new') { const have = M.places().find(p => p.n.toLowerCase() === F.pn.toLowerCase()); if (have) F.p = have.id; else { const id = 'p_' + U.rid(); M.put(id, Object.assign({ n: F.pn }, F.pm_ ? { m: +F.pm_ } : {}, F.pa ? { a: F.pa } : {})); F.p = id; } }
    const f = { who: F.who, sp: F.sp || 'other', kd: F.kd, t: aw ? F.t || 'Away' : F.kd === 'other' || F.sp === 'other' || !F.sp || src || (X && X.t) ? F.t : '', p: F.p, when: when(), early: F.early, rep: F.rep ? { days: F.days, until: F.until || undefined } : null, note: F.note };
    if (!X) { const y = M.find(M.create(f)); if (y && F.dr) WG.duty.first(y, F.dr === 'ride' ? { r: F.rd } : F.dr === 'none' ? { n: 1 } : { m: F.dr }, A().st().me.mem); const c = y && WG.duty.clashOf(y); const cu = from; const cb = after; done(c && c.length ? 'Added, but it clashes. See Drives.' : 'Added', cb); if (cu && M.find(cu)) detail(cu); return; }
    const x = X; if (!M.get(x.ev)) return gone();
    if (!x.rep) { M.edit(x, f, 'all'); return done('Saved'); }
    const e = M.get(x.ev), repCh = !U.same(Object.values(e.rep.days).sort(), F.days.slice().sort()) || (e.rep.until || '') !== F.until;
    if (repCh) { A().sheet('<h3>Change which ones?</h3><button class="btn" data-sc="later" style="margin-top:10px">This one and all later</button><button class="btn" data-sc="all" style="margin-top:10px">All of them</button><button class="btn" id="scNo" style="margin-top:10px">Cancel</button>'); $$('[data-sc]').forEach(b => { b.onclick = () => { M.edit(x, f, b.dataset.sc); done('Saved'); }; }); $('#scNo').onclick = A().closeSheet; return; }
    if (U.same(f.who, x.who) && f.sp === x.sp && f.kd === x.kd && f.t === x.t && f.p === x.p && U.same(f.when, M.pack(x)) && f.early === (x.early == null ? null : x.early)) { M.edit(x, f, 'one'); return done('Saved'); }   // only the note changed
    scope('Change which ones?', x, s => { M.edit(x, f, s); done('Saved'); });
  }
  function done(m, cb) { cb = cb || after; after = null; src = ''; A().closeSheet(); A().render(); if (cb) cb(); A().toast(m); }
  WG.events = { games, detail, add, fill, form, state: () => F };
})();
