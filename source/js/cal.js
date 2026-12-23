/* Calendar links and league schedules: the Calendars page, what changed since you last looked, and "is this the same game?".
   The server reads the calendars. Links are never on a phone after they are added.
   c_<id>.v = one calendar: {n name, h site, who, sp, adj, ok last good check, err}
   f_<event>.v = what its calendar says: {src, w when, p place, t title, x called off, chg: [{a at, f what, o old}], gone, like}
   z_<event> = answers: {<parent>: seen up to, keep, no} */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, esc = U.esc, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = () => WG.app;
  const LEAGUE = [['hwm', 'Hockey Winnipeg A, male'], ['hwf', 'Hockey Winnipeg A, female'], ['aa', 'Winnipeg AA']], LATE = 6 * 3600000;
  const me = () => A().st().me.mem, par = () => A().parent(), say = r => r.message || 'Something went wrong. Try again.', OFF = 'That needs a connection. Try again.';
  const cals = () => M.all('c').filter(c => c.v).sort((a, b) => a.v.n.localeCompare(b.v.n)), calOf = f => { const c = f && M.get('c_' + f.src); return c && c.v ? c.v : null; };
  const fOf = x => { const f = M.get('f_' + x.ev.slice(2)); return f && f.v && !x.rep ? f.v : null; };

  /* ---------- what changed ---------- */
  const whenT = (w, ref) => (ref && ref.d === w.d ? '' : T.short(w.d) + (w.all && !w.end ? ', ' : w.all ? '' : ', ')) + (w.tbd ? 'time TBD' : w.all ? (w.end ? ' to ' + T.short(w.end) : 'all day') : T.clock(w.s));
  const placeT = id => { const p = id && M.get(id); return p ? p.n : 'no place'; };
  /* [[old, new]] this parent has not seen yet. Two moves in a row show as one. */
  function changes(x) {
    const f = fOf(x), out = []; if (!f || !par()) return out; const seen = (M.get('z_' + x.ev.slice(2)) || {})[me()] || 0, done = {};
    (f.chg || []).filter(c => c.a > seen).forEach(c => {
      if (done[c.f]) return; done[c.f] = 1; if (c.f === 'new') return out.push(['', 'New on the calendar']);
      if (c.f === 'x') return !!c.o !== !!f.x && out.push(['', f.x ? 'Cancelled on the calendar' : 'Back on']);
      if (c.f === 'w' && f.w && !U.same(c.o, f.w)) out.push([whenT(c.o, f.w), whenT(f.w, c.o)]); if (c.f === 'p' && M.place(c.o) !== M.place(f.p)) out.push([placeT(c.o), placeT(f.p)]);
    });
    return out;
  }
  const seen = x => { const f = fOf(x), l = f && f.chg && f.chg[f.chg.length - 1]; if (l) M.put('z_' + x.ev.slice(2), { [me()]: l.a }); };
  const goneOf = x => { const f = fOf(x); return !!(par() && f && f.gone && calOf(f) && !((M.get('z_' + x.ev.slice(2)) || {}).keep >= f.gone)); };
  const twinOf = x => { const f = fOf(x), y = par() && f && f.like && calOf(f) && !(M.get('z_' + x.ev.slice(2)) || {}).no && M.get(f.like); const t = y && !y.rep && M.find(f.like.slice(2)); return t && !M.over(t) ? t : null; };
  /* every coming event with something to tell or to ask */
  const news = () => (par() ? M.cache('cal' + T.today() + me(), () => M.all('f').filter(f => f.v && (f.v.gone || f.v.like || (f.v.chg || []).length)).map(f => M.find(f.id.slice(2))).filter(x => x && (changes(x).length || goneOf(x) || twinOf(x))).sort((a, b) => (a.d + (a.s || '') < b.d + (b.s || '') ? -1 : 1))).filter(x => !M.over(x)) : []);
  const chHtml = c => (c[0] ? '<s>' + esc(c[0]) + '</s> now ' : '') + esc(c[1]);
  const lineHtml = x => (par() ? changes(x).map(c => '<small class="chgd">🔔 ' + (c[0] ? '<s>' + esc(c[0]) + '</s>' : esc(c[1])) + '</small>').join('') + (goneOf(x) ? '<small class="bad">No longer on the calendar</small>' : '') + (twinOf(x) ? '<small class="chgd">🔔 Is this one twice?</small>' : '') : '');

  /* ---------- calendars that stopped working ---------- */
  const at = ms => { const w = T.wall(ms), r = T.rel(w.d); return (/^(Today|Yesterday)$/.test(r) ? r.toLowerCase() : T.short(w.d)) + ' at ' + T.clock(w.t); };
  const WHY = { gone: 'The link does not work any more.', private: 'The calendar is private now.', empty: 'It came back empty.', not: 'The link opens a page, not a calendar.', changed: 'The league changed its page.', team: 'The team is not on the schedule.', blocked: 'The league\'s site would not let the app in.' };
  const late = c => { const s = A().st().syncAt || 0; return s - c.v.ok > LATE; };
  const status = v => { const m = Math.max(0, Math.round((T.now() - v.ok) / 60000)); return m < 1 ? 'Updated just now' : m < 60 ? 'Updated ' + T.mins(m) + ' ago' : 'Updated ' + at(v.ok); };
  const stat = c => (c.v.err || late(c) ? '<small class="bad">⚠️ Not updated since ' + esc(at(c.v.ok)) + '</small>' : '<small>' + esc(status(c.v)) + '</small>');
  function strip() {
    if (!par()) return ''; const n = news().length, l = cals().filter(late);
    return l.map(c => '<button class="warn" data-cal="' + c.id + '"><span>⚠️ ' + esc(c.v.n) + ' not updated since ' + esc(at(c.v.ok)) + '</span><span aria-hidden="true">›</span></button>').join('') + (n ? '<button class="warn chgs" id="toChg"><span>🔔 ' + U.n(n, 'schedule change') + '</span><span aria-hidden="true">›</span></button>' : '');
  }
  const bindCals = () => $$('[data-cal]').forEach(b => { b.onclick = () => one(b.dataset.cal); });
  function bindStrip() { bindCals(); if ($('#toChg')) $('#toChg').onclick = newsSheet; }

  /* one block for one event: changes, a missing game, or a question. In the list and in the event's own pop-up. */
  function block(x, own) {
    const f = fOf(x), k = esc(x.key), ch = changes(x), t = twinOf(x), g = goneOf(x), b = (d, l, c) => '<button class="btn' + (c || '') + '" data-' + d + '="' + k + '">' + l + '</button>', c = calOf(f);
    return (ch.length ? '<p>' + ch.map(chHtml).join('<br>') + '</p><div class="row">' + b('seen', 'Seen it') + '</div>' : '') +
      (g ? '<p><b>No longer on ' + esc(c.n) + '.</b> It may be off, or moved to another list.</p><div class="row">' + b('keep', 'Keep it') + b('drop', 'Delete it', ' bad') + '</div>' : '') +
      (t ? '<p><b>Is this the same game?</b><br>' + esc(M.title(t) + ', ' + whenT(M.pack(t))) + '<br>' + esc(M.title(x) + ', ' + whenT(M.pack(x))) + '</p><div class="row">' + b('two', 'No, two games') + b('same', 'Yes, same') + '</div>' : '') +
      (own ? differ(x, f) : '');
  }
  /* a time, place or "called off" that a parent changed by hand */
  function differ(x, f) {
    const l = []; if (!f || !calOf(f)) return ''; if (f.w && !U.same(f.w, M.pack(x))) l.push(whenT(f.w, x)); if (f.p && M.place(f.p) !== x.p) l.push(placeT(f.p)); if (!!f.x !== x.x) l.push(f.x ? 'cancelled' : 'still on');
    return l.length ? '<p>The calendar says: <b>' + esc(l.join(', ')) + '</b>. Yours stays until you change it.</p><div class="row"><button class="btn" id="calUse">Use the calendar\'s</button></div>' : '';
  }
  function section(x) { const f = par() && fOf(x), c = calOf(f), b = c ? block(x, true) : ''; return c ? '<div class="calb"><p class="dim sm">From ' + esc(c.n) + (c.err ? ', not updated since ' + esc(at(c.ok)) : '') + '</p>' + b + '</div>' : ''; }
  function bindBlocks(after) {
    const on = (d, fn) => $$('#sheet [data-' + d + ']').forEach(b => { b.onclick = () => { const x = M.find(b.dataset[d]); if (x) fn(x, b); else after(); }; });
    on('seen', x => { seen(x); after(); }); on('keep', x => { M.put('z_' + x.ev.slice(2), { keep: fOf(x).gone }); after(); }); on('two', x => { M.put('z_' + x.ev.slice(2), { no: true }); after(); });
    on('drop', x => A().ask('Delete this event?', 'It goes from every phone, with its note, driver and packing.', 'Delete', () => { M.remove(x, 'all'); after(); A().toast('Deleted'); }));
    on('same', (x, b) => {
      const t = twinOf(x); if (!t) return after(); ['d', 'k', 'n'].forEach(q => { const a = M.get(q + '_' + x.key); if (a && !M.get(q + '_' + t.key)) { const o = Object.assign({}, a); delete o.id; M.put(q + '_' + t.key, o); } });   // a driver, tick or note already put on the second one
      b.disabled = true; WG.sync.post('cal-same', { ev: x.ev }).then(r => { b.disabled = false; if (!r.ok) A().toast(say(r)); return WG.sync.run().then(after); }).catch(() => { b.disabled = false; A().toast(OFF); });
    });
  }
  function bindSection(x) { const back = () => { A().render(); if (M.find(x.key)) WG.events.detail(x.key); else A().closeSheet(); }; bindBlocks(back); if ($('#calUse')) $('#calUse').onclick = () => { const f = fOf(x), o = { when: f.w, x: !!f.x }; if (f.p) o.p = f.p; M.put(x.ev, o); back(); A().toast('It follows the calendar again'); }; }
  function newsSheet() {
    const l = news(), after = () => { A().render(); if (news().length) newsSheet(); else { A().closeSheet(); A().toast('All seen'); } }; if (!l.length) return A().closeSheet();
    const many = l.filter(x => changes(x).length);
    A().sheet('<h3>Schedule changes</h3>' + (many.length > 1 ? '<button class="btn pri" id="chAll" style="margin:14px 0 12px">Seen all ' + many.length + '</button>' : '') + l.map(x => '<div class="calb"><p><b>' + esc(M.title(x)) + '</b><br><span class="dim">' + esc(whenT(M.pack(x)) + ' · ' + WG.days.names(x)) + '</span></p>' + block(x) + '</div>').join(''));
    bindBlocks(after); if ($('#chAll')) $('#chAll').onclick = () => { many.forEach(seen); after(); };
  }

  /* ---------- Settings, Calendars ---------- */
  const whoT = v => U.list(v.who.map(M.get).filter(Boolean).map(m => m.n)) || 'Nobody';
  const html = () => { const l = cals(); return '<div class="card"><h2>Calendars</h2>' + (l.length ? '<div class="list">' + l.map(c => '<button class="item" data-cal="' + c.id + '"><span class="l"><b>' + esc(c.v.n) + '</b><small>' + esc(whoT(c.v) + ' · ' + c.v.h) + '</small>' + stat(c) + '</span><span class="r">›</span></button>').join('') + '</div>' : '<p class="dim">None yet. Add your team app\'s calendar link, or pick your team from a league, and the games come in by themselves.</p>') + '<p class="dim sm" style="margin-top:12px">Checked every 30 minutes. Team apps and Google can be hours late with changes, so look at the team app itself on game day.</p></div><button class="btn pri" id="caAdd">Add a calendar</button>'; };
  function bind() { bindCals(); if ($('#caAdd')) $('#caAdd').onclick = add; }
  let D = null;
  const wait = (btn, on, t) => { if (!btn) return; if (on) { btn.dataset.t = btn.textContent; btn.textContent = t || 'Looking…'; } else btn.textContent = btn.dataset.t || btn.textContent; btn.disabled = on; };
  /* send something, with the button waiting and any trouble in plain words under it */
  const send = (op, body, btn, err, t) => { const e = $(err); if (e) e.textContent = ''; wait(btn, true, t); return WG.sync.post(op, body).then(r => { wait(btn, false); if (r.ok) return r; if ($(err)) $(err).textContent = say(r); return null; }, () => { wait(btn, false); if ($(err)) $(err).textContent = OFF; return null; }); };
  function add() {
    A().sheet('<h3>Add a calendar</h3><label>Calendar link<input class="field" id="caUrl" type="url" inputmode="url" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="https:// or webcal://"></label><p class="dim sm">In the team app, look for Subscribe, Sync or Export calendar, then copy the link. It is a secret, like a key: it gets locked away online, and no phone can see it again.</p><div class="err" id="caErr" role="alert"></div><button class="btn pri" id="caLook">Look it up</button><h2 style="margin-top:20px">Or pick a league</h2><div class="list flat">' + LEAGUE.map(l => '<button class="item" data-lg="' + l[0] + '"><span class="l"><b>' + l[1] + '</b></span><span class="r">›</span></button>').join('') + '</div><button class="btn" id="caNo" style="margin-top:14px">Cancel</button>', { x: A().closeSheet });
    $('#caNo').onclick = A().closeSheet;
    $('#caLook').onclick = () => { const url = $('#caUrl').value.trim(); if (!url) { $('#caErr').textContent = 'Paste the link first'; return; } send('cal-try', { url }, $('#caLook'), '#caErr').then(r => { if (!r) return; if (r.teams) return teams(r); D = { url }; preview(r); }); };
    $$('[data-lg]').forEach(b => { b.onclick = () => { const r = b.querySelector('.r'); r.textContent = 'Looking…'; send('cal-try', { lg: b.dataset.lg }, null, '#caErr').then(j => { r.textContent = '›'; if (j) teams(j); }); }; });
  }
  function teams(r) {
    const dv = [...new Set(r.teams.map(t => t.d))]; let d = '';
    A().sheet('<h3>' + esc(r.name) + '</h3><label>Division<select class="field" id="caDiv"><option value="">Pick one</option>' + dv.map(x => '<option>' + esc(x) + '</option>').join('') + '</select></label><label>Team<select class="field" id="caTeam" disabled><option value="">Pick a division first</option></select></label><div class="err" id="caErr" role="alert"></div><div class="row"><button class="btn" id="caNo">Cancel</button><button class="btn pri" id="caLook">Show games</button></div>', { x: A().closeSheet });
    $('#caNo').onclick = A().closeSheet; $('#caDiv').onchange = () => { d = $('#caDiv').value; const t = $('#caTeam'); t.disabled = !d; t.innerHTML = '<option value="">' + (d ? 'Pick one' : 'Pick a division first') + '</option>' + r.teams.filter(x => x.d === d).map(x => '<option value="' + esc(x.v) + '">' + esc(x.t) + '</option>').join(''); };
    $('#caLook').onclick = () => { const v = $('#caTeam').value; if (!v) { $('#caErr').textContent = 'Pick a division and a team'; return; } const t = r.teams.find(x => x.v === v); D = { lg: r.lg, team: v, tm: (t.d + ' ' + t.t).trim(), n: t.t, sp: 'hockey' }; send('cal-try', D, $('#caLook'), '#caErr').then(j => { if (j) preview(j); }); };
  }
  const chip = (d, arr, on) => arr.map(o => '<button data-' + d + '="' + esc(o[0]) + '" aria-pressed="' + on(o[0]) + '">' + (o[2] || '') + '<span>' + esc(o[1]) + '</span></button>').join('');
  const fields = lg => '<div class="lb">Who is it for</div><div class="who">' + chip('cw', M.people().map(m => [m.id, m.n, WG.days.badge(m, D.sp)]), i => D.who.indexOf(i) >= 0) + '</div><div class="lb">Sport</div><div class="chips g2">' + chip('cs', M.SPORTS.map(s => [s[0], s[1]]), i => D.sp === i) + '</div><label>Name<input class="field" id="caN" maxlength="40" autocomplete="off" placeholder="Hockey team" value="' + esc(D.n || '') + '"></label>' + (lg ? '' : '<div class="lb">Times</div><div class="seg">' + chip('ca', [['-60', '1 h earlier'], ['0', 'As given'], ['60', '1 h later']], i => (D.adj || 0) === +i) + '</div><p class="dim sm">Manitoba stopped changing its clocks in 2026. If a calendar still does, its times are 1 hour off: fix that here.</p>');
  function bindFields(again) {
    const keep = () => { D.n = $('#caN').value.trim(); };
    $$('[data-cw]').forEach(b => { b.onclick = () => { keep(); const i = D.who.indexOf(b.dataset.cw), m = M.get(b.dataset.cw); if (i >= 0) D.who.splice(i, 1); else D.who.push(b.dataset.cw); if (!D.sp && i < 0 && m && (m.sports || []).length === 1) D.sp = m.sports[0]; again(); }; });
    $$('[data-cs]').forEach(b => { b.onclick = () => { keep(); D.sp = b.dataset.cs; again(); }; }); return keep;
  }
  const needs = () => (!D.who.length ? 'Pick who it is for' : !D.sp ? 'Pick the sport' : '');
  /* what was found. Nothing is saved until Add. */
  function preview(r) {
    D.who = D.who || []; const again = () => { const y = $('#sheetBody').scrollTop; draw(); $('#sheetBody').scrollTop = y; };
    function draw() {
      A().sheet('<h3>Found ' + U.n(r.count, 'coming event') + '</h3><ul class="found">' + r.first.map(i => '<li><b>' + esc(whenT(i.w)) + '</b>' + (i.x ? ' (cancelled)' : '') + '<br>' + esc(i.t || 'No title') + (i.loc ? '<small>' + esc(i.loc) + '</small>' : '') + '</li>').join('') + '</ul>' + (r.count > r.first.length ? '<p class="dim sm">And ' + (r.count - r.first.length) + ' more. Check that these times look right.</p>' : '<p class="dim sm">Check that these times look right.</p>') + fields(D.lg) + '<div class="foot"><div class="err" id="caErr" role="alert"></div><div class="row"><button class="btn" id="caNo">Cancel</button><button class="btn pri" id="caOk">Add ' + (r.count === 1 ? 'it' : 'all ' + r.count) + '</button></div></div>', { form: true, x: A().closeSheet });
      const keep = bindFields(again); $('#caNo').onclick = A().closeSheet;
      $$('[data-ca]').forEach(b => { b.onclick = () => { keep(); const adj = +b.dataset.ca; send('cal-try', Object.assign({}, D, { adj }), null, '#caErr').then(j => { if (!j) return; D.adj = adj; r = j; again(); }); }; });
      $('#caOk').onclick = () => { keep(); if (needs()) { $('#caErr').textContent = needs(); return; } send('cal-add', D, $('#caOk'), '#caErr', 'Adding…').then(j => { if (!j) return; WG.sync.run().then(() => { A().closeSheet(); A().render(); added(j); }); }); };
    }
    draw();
  }
  function added(j) {
    const n = M.places().filter(p => p.m == null).length, dup = j.coming - j.made;
    A().sheet('<h3>' + U.n(j.coming, 'event') + ' in</h3><p>' + (dup > 0 ? (dup === j.coming ? 'All of them were' : U.n(dup, 'was', 'were')) + ' here already, so nothing is doubled. ' : '') + 'They stay up to date by themselves.' + (n ? ' ' + U.n(n, 'place needs', 'places need') + ' a drive time before the app can say when to leave.' : '') + '</p><div class="row">' + (n ? '<button class="btn" id="caNo">Later</button><button class="btn pri" id="caPl">Set drive times</button>' : '<button class="btn pri" id="caNo">OK</button>') + '</div>');
    $('#caNo').onclick = A().closeSheet; if ($('#caPl')) $('#caPl').onclick = () => { A().closeSheet(); A().go('settings', 'places'); };
  }
  /* one calendar */
  function one(id) {
    const c = M.get(id); if (!c || !c.v) { A().closeSheet(); return A().render(); } const v = c.v, was = { n: v.n, who: v.who.slice(), sp: v.sp, adj: v.adj || 0 }, raw = id.slice(2); D = U.copy(was);
    const done = m => WG.sync.run().then(() => { A().closeSheet(); A().render(); A().toast(m); });
    const again = () => { const y = $('#sheetBody').scrollTop; draw(); $('#sheetBody').scrollTop = y; }, pull = () => { D.n = $('#caN').value.trim(); };
    const save = () => { pull(); if (needs()) { $('#caErr').textContent = needs(); return; } if (U.same(D, was)) return A().closeSheet(); send('cal-save', Object.assign({ id: raw }, D), $('#caOk'), '#caErr', 'Saving…').then(r => { if (r) done('Saved'); }); };
    function draw() {
      A().sheet('<h3>' + esc(v.n) + '</h3><p>' + (v.lg ? esc(v.tm) + ', ' : '') + esc(v.h) + '<br><span class="' + (v.err || late(c) ? 'drv bad sm' : 'dim') + '">' + (v.err || late(c) ? '⚠️ Not updated since ' + esc(at(v.ok)) + '. ' + (WHY[v.err] || 'The site did not answer.') + ' Everything stays as it was.' : esc(status(v))) + '</span></p><div class="row"><button class="btn" id="caNow">Check now</button>' + (v.lg ? '' : '<button class="btn" id="caNew">Replace link</button>') + '</div>' + fields(v.lg) + '<button class="btn bad" id="caDel" style="margin-top:14px">Delete this calendar</button><div class="foot"><div class="err" id="caErr" role="alert"></div><div class="row"><button class="btn" id="caNo">Cancel</button><button class="btn pri" id="caOk">Save</button></div></div>', { form: true, dirty: () => { pull(); return !U.same(D, was); }, save });
      bindFields(again); $('#caNo').onclick = A().closeSheet; $('#caOk').onclick = save; $$('[data-ca]').forEach(b => { b.onclick = () => { pull(); D.adj = +b.dataset.ca; again(); }; });
      $('#caNow').onclick = () => send('cal-now', { id: raw }, $('#caNow'), '#caErr', 'Checking…').then(r => { if (r) return done('Up to date'); WG.sync.run(); });
      if ($('#caNew')) $('#caNew').onclick = () => replace(id, raw, v, done); $('#caDel').onclick = () => remove(raw, v, done);
    }
    draw();
  }
  function replace(id, raw, v, done) {
    A().sheet('<h3>Replace the link</h3><p class="dim">For ' + esc(v.n) + '. The old link cannot be shown. It stays in use until the new one is seen to work.</p><label>New calendar link<input class="field" id="caUrl" type="url" inputmode="url" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="https:// or webcal://"></label><div class="err" id="caErr" role="alert"></div><div class="row"><button class="btn" id="caNo">Cancel</button><button class="btn pri" id="caOk">Replace</button></div>', { x: A().closeSheet });
    $('#caNo').onclick = A().closeSheet; $('#caOk').onclick = () => { const url = $('#caUrl').value.trim(); if (!url) { $('#caErr').textContent = 'Paste the link first'; return; } send('cal-link', { id: raw, url }, $('#caOk'), '#caErr').then(r => { if (r) done('Link replaced'); }); };
  }
  function remove(raw, v, done) {
    A().sheet('<h3>Delete ' + esc(v.n) + '?</h3><p>The link is wiped and it stops updating. What about its events?</p><div class="err" id="caErr" role="alert"></div><button class="btn" id="caKeep">Keep the events</button><button class="btn bad" id="caAll" style="margin-top:10px">Delete its coming events too</button><button class="btn" id="caNo" style="margin-top:10px">Cancel</button>', { x: A().closeSheet });
    const go = (b, events) => { b.onclick = () => send('cal-del', { id: raw, events }, b, '#caErr', 'Deleting…').then(r => { if (r) done(events ? 'Calendar and ' + U.n(r.n, 'event') + ' deleted' : 'Calendar deleted. Its events stay.'); }); };
    go($('#caKeep'), false); go($('#caAll'), true); $('#caNo').onclick = A().closeSheet;
  }
  WG.cal = { html, bind, strip, bindStrip, lineHtml, section, bindSection, news, changes, add, one };
})();
