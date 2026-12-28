/* Today and This week: who is where, when to leave. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, AHEAD = 180, STEP = 30;
  /* This week: weeks away, one person only, the list of what is coming up, with practices, how many of it. All back to normal when the tab is tapped or left. */
  let off = 0, who = null, ahead = false, prac = false, many = STEP;
  const parent = () => WG.app.parent();
  const badge = (m, sp) => WG.avatar.av(m.n, M.color(m), m.look ? WG.avatar.dress(m.look, sp) : null);
  const crew = x => x.who.map(M.get).filter(Boolean);
  const names = x => U.list(crew(x).map(m => m.n)) || 'Nobody yet';
  const avs = x => { const c = crew(x); return '<span class="avs' + (c.length > 2 ? ' many' : '') + '">' + c.slice(0, 5).map(m => badge(m, x.sp)).join('') + '</span>'; };
  const stripe = x => { const c = crew(x).map(M.color); if (c.length < 2) return c[0] || '#999'; return 'linear-gradient(' + c.map((k, i) => k + ' ' + (i * 100 / c.length) + '% ' + ((i + 1) * 100 / c.length) + '%').join(',') + ')'; };
  /* "4:55 pm", with the day when it is not the event's own day */
  const leaveText = (x, ms) => { const w = T.wall(ms); return T.clock(w.t) + (w.d !== x.d ? ' ' + T.name(w.d).slice(0, 3) : ''); };
  function right(x, t) {
    if (x.x) return '<b class="w off">Called off</b>';
    if (x.all) return '<b class="w">All day</b>'; if (x.tbd) return '<b class="w">Time TBD</b>';
    if (t.leave != null) return '<small>Leave</small><b>' + leaveText(x, t.leave) + '</b>';
    return '<small>Starts</small><b>' + T.clock(x.s) + '</b>';
  }
  function lines(x, t) {
    const p = x.p && M.get(x.p), a = [names(x) + (p ? ' · ' + p.n : '')];
    if (x.all && x.end > x.d) a.push(T.short(x.d) + ' to ' + T.short(x.end));
    if (x.s && t.leave != null) a.push((t.early ? 'Be there ' + T.clock(T.wall(t.arrive).t) + ' · ' : '') + 'Starts ' + T.clock(x.s));
    else if (x.s && parent() && !x.x) a.push(t.why === 'place' ? 'Add a place to see when to leave' : 'Add drive time to see when to leave');
    if (t.slow && !x.x && !M.over(x)) a.push('❄️ ' + T.mins(t.slow) + ' added for slow roads');
    if (!M.over(x) && WG.duty.kin(x)) a.push('🧒 ' + WG.duty.kin(x));
    if (!M.over(x) && WG.duty.jobT(x)) a.push('🙋 ' + WG.duty.jobT(x));
    if (x.note) a.push('📝 ' + x.note);
    return a;
  }
  const hours = x => (x.s ? T.clock(x.s) + (x.e ? ' to ' + T.clock(x.e) : '') : 'All day' + (x.end > x.d ? ', until ' + T.short(x.end) : ''));
  function card(x) {
    if (M.away(x)) return '<button class="ev aw' + (M.over(x) ? ' done' : '') + '" data-ev="' + U.esc(x.key) + '" style="--c:' + stripe(x) + '">' + avs(x) + '<span class="l"><b>' + U.esc(names(x) + ': ' + M.title(x)) + '</b><small>' + hours(x).replace(/ (am|pm)\b/g, '&nbsp;$1') + '</small>' + (M.over(x) ? '' : WG.drives.lineHtml(x)) + '</span></button>';
    const t = M.times(x), done = M.over(x) && !x.x;
    return '<button class="ev' + (x.x ? ' x' : '') + (done ? ' done' : '') + '" data-ev="' + U.esc(x.key) + '" style="--c:' + stripe(x) + '">' + avs(x) + '<span class="l"><b>' + U.esc(M.title(x)) + '</b>' + lines(x, t).map(l => '<small>' + U.esc(l).replace(/ (am|pm)\b/g, '&nbsp;$1') + '</small>').join('') + WG.run.lineHtml(x) + (done ? '' : WG.cal.lineHtml(x) + WG.drives.lineHtml(x) + WG.drives.packLine(x)) + '</span><span class="t">' + (done ? '<b class="w">Done</b>' : right(x, t)) + '</span></button>';
  }
  /* the next time someone has to leave, looking a week ahead */
  function next() {
    const n = T.now(), d = T.today(); let best = null;
    M.between(d, T.add(d, 7)).forEach(x => { if (x.x || !x.s || M.away(x)) return; const t = M.times(x), at = t.leave != null ? t.leave : t.start; if (at + 5 * 60000 >= n && (!best || at < best.at)) best = { x, t, at }; });
    if (!best) return ''; const w = T.wall(best.at), left = Math.round((best.at - n) / 60000), go = best.t.leave != null, same = w.d === d, p = best.x.p && M.get(best.x.p), dl = WG.drives.line(best.x);
    /* everyone leaving within 10 minutes of that is part of it */
    return '<button class="next" data-ev="' + U.esc(best.x.key) + '"><small>' + (go ? (left <= 0 ? 'Time to leave' : 'Next, leave at') : 'Next, starts at') + '</small><span class="big">' + T.clock(w.t) + '</span><span class="in">' + (left <= 0 ? 'Now' : same || left < 180 ? 'In ' + T.mins(left) : T.rel(w.d)) + '</span><span class="wh">' + avs(best.x).replace(' many', '') + '<span>' + U.esc(names(best.x) + ': ' + M.title(best.x) + (p ? ' at ' + p.n : '')) + '</span></span>' + (dl ? '<span class="who2">' + dl.ic + ' ' + U.esc(dl.t) + '</span>' : '') + (WG.duty.run(best.x) ? '<span class="who2">' + U.esc(WG.duty.run(best.x).t) + '</span>' : '') + '</button>';
  }
  function today() {
    const d = T.today(), list = M.on(d), tom = T.add(d, 1), later = M.on(tom);
    return '<div class="dayh">' + T.name(d) + ' <span>' + T.md(d) + '</span>' + WG.send.dayBtn(d) + '</div>' + WG.drives.newsHtml() + next() + WG.roads.strip() + WG.send.strip() + WG.cal.strip() + WG.drives.strip(d, tom) + WG.start.html(true) +
      (list.length ? list.map(WG.drives.claimCard).join('') : '<p class="none">' + (M.all('e').length || !parent() ? 'Nothing on today.' : 'No events yet. Example: “Hockey practice, leave 4:55 pm”.') + '</p>') +
      (later.length ? '<div class="dayh">Tomorrow <span>' + T.short(tom) + '</span>' + WG.send.dayBtn(tom) + '</div>' + later.map(WG.drives.claimCard).join('') : '') + WG.roads.btn() + WG.start.html(false);
  }
  const only = l => (who ? l.filter(x => x.who.indexOf(who) >= 0) : l), press = on => ' aria-pressed="' + !!on + '"';
  function picks() {
    const l = parent() ? M.people() : []; if (who && !l.some(m => m.id === who)) who = null;
    return (l.length > 1 ? '<div class="pf" role="group" aria-label="Whose events">' + [['', 'All', '<span class="av" aria-hidden="true">👪</span>']].concat(l.map(m => [m.id, m.n, badge(m, '')])).map(o => '<button data-pf="' + o[0] + '"' + press((who || '') === o[0]) + ' aria-label="' + (o[0] ? 'Only ' + U.esc(o[1]) : 'Everybody') + '">' + o[2] + '<span class="nm">' + U.esc(o[1]) + '</span></button>').join('') + '</div>' : '') +
      '<div class="fdr"><div class="seg" id="wkM"><button' + press(!ahead) + '>Week</button><button' + press(ahead) + '>Coming up</button></div>' + WG.find.btn() + '</div>';
  }
  const none = () => 'Nothing on' + (who ? ' for ' + U.esc(M.get(who).n) : '') + '.';
  /* what is still to come, only the days that have something */
  function coming() {
    const d = T.today(), l = only(M.between(d, T.add(d, AHEAD))).filter(x => (prac || (x.kd !== 'practice' && x.kd !== 'workout' && !(M.away(x) && x.rep))) && (x.x ? x.end >= d : !M.over(x))).map(x => [x.d < d ? d : x.d, x]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); let day = '';
    return '<div class="seg" id="wkK"><button' + press(!prac) + '>No practices</button><button' + press(prac) + '>Everything</button></div>' +
      (l.length ? l.slice(0, many).map(o => { const h = o[0] !== day, r = T.rel(o[0]); day = o[0]; return (h ? '<div class="dayh">' + (/^(Today|Tomorrow)$/.test(r) ? r : T.name(day)) + ' <span>' + T.md(day) + '</span></div>' : '') + card(o[1]); }).join('') : '<p class="none">' + (prac ? 'Nothing coming up' + (who ? ' for ' + U.esc(M.get(who).n) : '') + '.' : 'No games or tournaments coming up' + (who ? ' for ' + U.esc(M.get(who).n) : '') + '. Tap Everything to see practices too.') + '</p>') +
      (l.length > many ? '<button class="btn" id="wkMore" style="margin-top:12px">Show more</button>' : '');
  }
  function week() {
    if (ahead) return picks() + coming();
    const a = T.add(T.today(), off * 7), days = Array.from({ length: 7 }, (_, i) => T.add(a, i));
    return picks() + '<div class="wkn"><button class="btn" id="wkP" aria-label="Earlier week">‹</button><b>' + (off === 0 ? 'Next 7 days' : T.md(a) + ' to ' + T.md(days[6])) + '</b><button class="btn" id="wkN" aria-label="Later week">›</button></div>' + (off ? '<button class="btn" id="wkT">Back to this week</button>' : '') + WG.cal.strip() + WG.drives.strip(a, days[6]) +
      days.map(d => { const l = only(M.on(d)), r = T.rel(d); return '<div class="dayh">' + (r === T.short(d) ? T.name(d) : r) + ' <span>' + (r === T.short(d) || r === T.name(d) ? T.md(d) : T.short(d)) + '</span>' + WG.send.dayBtn(d) + '</div>' + (l.length ? l.map(card).join('') : '<p class="none">' + none() + '</p>'); }).join('') + WG.fridge.btn(a);
  }
  function bind(root) {
    WG.drives.bind(root); WG.cal.bindStrip(); WG.send.bindStrip(); WG.send.bindDays(root);
    root.querySelectorAll('[data-ev]').forEach(b => { b.onclick = () => WG.events.detail(b.dataset.ev); });
    WG.start.bind(root); WG.find.bind(); WG.roads.bind(); WG.fridge.bind();
    const go = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = () => { off = f(); WG.app.render(true); }; };
    go('wkP', () => off - 1); go('wkN', () => off + 1); go('wkT', () => 0);
    root.querySelectorAll('[data-pf]').forEach(b => { b.onclick = () => { who = b.dataset.pf || null; many = STEP; again('[data-pf="' + b.dataset.pf + '"]'); }; });
    const seg = (id, f) => root.querySelectorAll('#' + id + ' button').forEach((b, i) => { b.onclick = () => { f(!!i); many = STEP; again('#' + id + ' button:nth-child(' + (i + 1) + ')'); }; }); seg('wkM', v => { ahead = v; }); seg('wkK', v => { prac = v; });
    const mo = document.getElementById('wkMore'); if (mo) mo.onclick = () => { many += STEP; WG.app.render(); };
  }
  /* VoiceOver and the keyboard stay on the button that was tapped */
  const again = s => { WG.app.render(true); const b = document.querySelector(s); if (b) b.focus({ preventScroll: true }); };
  WG.days = { card, today, week, bind, badge, crew, names, leaveText, who: () => who, reset: () => { off = 0; who = null; ahead = prac = false; many = STEP; WG.find.reset(); } };
})();
