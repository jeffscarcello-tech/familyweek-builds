/* Today and This week: who is where, when to leave. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u; let off = 0;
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
    if (x.note) a.push('📝 ' + x.note);
    return a;
  }
  function card(x) {
    const t = M.times(x), done = M.over(x) && !x.x;
    return '<button class="ev' + (x.x ? ' x' : '') + (done ? ' done' : '') + '" data-ev="' + U.esc(x.key) + '" style="--c:' + stripe(x) + '">' + avs(x) + '<span class="l"><b>' + U.esc(M.title(x)) + '</b>' + lines(x, t).map(l => '<small>' + U.esc(l).replace(/ (am|pm)\b/g, '&nbsp;$1') + '</small>').join('') + (done ? '' : WG.cal.lineHtml(x) + WG.drives.lineHtml(x) + WG.drives.packLine(x)) + '</span><span class="t">' + (done ? '<b class="w">Done</b>' : right(x, t)) + '</span></button>';
  }
  /* the next time someone has to leave, looking a week ahead */
  function next() {
    const n = T.now(), d = T.today(); let best = null;
    M.between(d, T.add(d, 7)).forEach(x => { if (x.x || !x.s) return; const t = M.times(x), at = t.leave != null ? t.leave : t.start; if (at + 5 * 60000 >= n && (!best || at < best.at)) best = { x, t, at }; });
    if (!best) return ''; const w = T.wall(best.at), left = Math.round((best.at - n) / 60000), go = best.t.leave != null, same = w.d === d, p = best.x.p && M.get(best.x.p), dl = WG.drives.line(best.x);
    /* everyone leaving within 10 minutes of that is part of it */
    return '<button class="next" data-ev="' + U.esc(best.x.key) + '"><small>' + (go ? (left <= 0 ? 'Time to leave' : 'Next, leave at') : 'Next, starts at') + '</small><span class="big">' + T.clock(w.t) + '</span><span class="in">' + (left <= 0 ? 'Now' : same || left < 180 ? 'In ' + T.mins(left) : T.rel(w.d)) + '</span><span class="wh">' + avs(best.x).replace(' many', '') + '<span>' + U.esc(names(best.x) + ': ' + M.title(best.x) + (p ? ' at ' + p.n : '')) + '</span></span>' + (dl ? '<span class="who2">' + dl.ic + ' ' + U.esc(dl.t) + '</span>' : '') + '</button>';
  }
  function setup() {
    if (!parent() || M.all('e').length) return '';
    const steps = [['people', 'Add your family', 'Names, colours and cartoon looks', M.people().length > 1], ['places', 'Add your places', 'With how long the drive takes', M.all('p').length > 0], ['add', 'Add the first event', 'Then it shows here', false], ['phones', 'Add the other phones', 'Each one joins with a code', false]];
    return '<div class="card"><h2>Getting started</h2><div class="list">' + steps.map((s, i) => '<button class="item' + (s[3] ? ' ok' : '') + '" data-step="' + s[0] + '"><span class="stepn">' + (s[3] ? '✓' : i + 1) + '</span><span class="l"><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="r">›</span></button>').join('') + '</div></div>';
  }
  function today() {
    const d = T.today(), list = M.on(d), tom = T.add(d, 1), later = M.on(tom);
    return '<div class="dayh">' + T.name(d) + ' <span>' + T.md(d) + '</span></div>' + WG.drives.newsHtml() + next() + WG.cal.strip() + WG.drives.strip(d, tom) + setup() +
      (list.length ? list.map(WG.drives.claimCard).join('') : '<p class="none">' + (M.all('e').length || !parent() ? 'Nothing on today.' : 'No events yet. Example: “Hockey practice, leave 4:55 pm”.') + '</p>') +
      (later.length ? '<div class="dayh">Tomorrow <span>' + T.short(tom) + '</span></div>' + later.map(WG.drives.claimCard).join('') : '');
  }
  function week() {
    const a = T.add(T.today(), off * 7), days = Array.from({ length: 7 }, (_, i) => T.add(a, i));
    return '<div class="wkn"><button class="btn" id="wkP" aria-label="Earlier week">‹</button><b>' + (off === 0 ? 'Next 7 days' : T.md(a) + ' to ' + T.md(days[6])) + '</b><button class="btn" id="wkN" aria-label="Later week">›</button></div>' + (off ? '<button class="btn" id="wkT">Back to this week</button>' : '') + WG.cal.strip() + WG.drives.strip(a, days[6]) +
      days.map(d => { const l = M.on(d), r = T.rel(d); return '<div class="dayh">' + (r === T.short(d) ? T.name(d) : r) + ' <span>' + (r === T.short(d) || r === T.name(d) ? T.md(d) : T.short(d)) + '</span></div>' + (l.length ? l.map(card).join('') : '<p class="none">Nothing on.</p>'); }).join('');
  }
  function bind(root) {
    WG.drives.bind(root); WG.cal.bindStrip();
    root.querySelectorAll('[data-ev]').forEach(b => { b.onclick = () => WG.events.detail(b.dataset.ev); });
    root.querySelectorAll('[data-step]').forEach(b => { b.onclick = () => { const s = b.dataset.step; if (s === 'add') WG.events.add(); else WG.app.go('settings', s); }; });
    const go = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = () => { off = f(); WG.app.render(true); }; };
    go('wkP', () => off - 1); go('wkN', () => off + 1); go('wkT', () => 0);
  }
  WG.days = { card, today, week, bind, badge, crew, names, leaveText, reset: () => { off = 0; } };
})();
