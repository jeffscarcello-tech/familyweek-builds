/* Writes the emails and the calendar file from the family's records. Only words and times in here: sending is in loader.js.
   What goes in an email: first names, times, places, drivers, clashes and changes. Never notes or packing. */
(function (root) {
  const WG = root.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, C = WG.chg, esc = U.esc, MAX = 60;
  const names = x => U.list(x.who.map(M.get).filter(Boolean).map(m => m.n)) || 'Nobody yet', colour = x => { const m = x.who.map(M.get).filter(Boolean)[0]; return m ? M.color(m) : '#999999'; };
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], long = d => T.name(d) + ', ' + FULL[+d.slice(5, 7) - 1] + ' ' + +d.slice(8, 10);
  const word = d => { const n = T.diff(T.today(), d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : T.name(d); }, clk = (x, ms) => { const w = T.wall(ms); return T.clock(w.t) + (w.d !== x.d ? ' ' + T.name(w.d) : ''); };
  const on = d => M.on(d).filter(x => !M.over(x)), live = l => l.filter(x => !x.x), plans = l => live(l).filter(x => !M.away(x)).length;   // time away is shown, but it is not a plan of its own
  /* the first moment someone has to go: when they leave, or the start when the drive is not known */
  const first = l => { let b = null; live(l).forEach(x => { if (!x.s || M.away(x)) return; const t = M.times(x), at = t.leave != null ? t.leave : t.arrive; if (!b || at < b.at) b = { at, x, go: t.leave != null }; }); return b; };
  const place = x => { const p = x.p && M.get(x.p); return p ? p.n : ''; };
  const big = x => { if (x.x) return ['', 'Called off']; if (x.all) return ['', 'All day']; if (x.tbd) return ['', 'Time TBD']; if (M.away(x)) return ['', T.clock(x.s) + (x.e ? ' to ' + T.clock(x.e) : '')]; const t = M.times(x); return t.leave != null ? ['Leave', clk(x, t.leave)] : ['Starts', T.clock(x.s)]; };
  function facts(x) {
    const t = M.times(x), l = []; if (x.all && x.end > x.d) l.push(T.short(x.d) + ' to ' + T.short(x.end));
    if (x.x && x.s) l.push('Was at ' + T.clock(x.s)); else if (x.s && t.leave != null) l.push((t.early ? 'Be there ' + clk(x, t.arrive) + ' · ' : '') + 'Starts ' + T.clock(x.s)); if (place(x)) l.push(place(x)); if (t.slow && !x.x && t.leave != null) l.push(T.mins(t.slow) + ' added for slow roads'); if (D.kin(x)) l.push(D.kin(x)); if (D.jobT(x)) l.push(D.jobT(x)); return l;
  }
  const about = x => names(x) + ', ' + M.title(x) + (x.s ? ' at ' + T.clock(x.s) : x.tbd ? ', time TBD' : ', all day');
  /* what still has to be sorted out, one line each */
  function trouble(from, to) {
    const day = x => (from === to ? '' : T.name(x.d).slice(0, 3) + ': ');
    return D.needs(from, to).map(x => day(x) + D.words(x, true).t.split('. ')[0] + ' for ' + about(x)).concat(D.clashes(from, to).map(c => { const x = D.missed(c); return x ? day(x) + M.get(c.mem).n + ' is away: ' + about(x) : day(c.a.x) + M.get(c.mem).n + (c.drive ? ' can\'t do both drives: ' : ' is in two places: ') + about(c.a.x) + ', and ' + about(c.b.x); }));
  }
  /* changes this parent has not marked Seen it, on other days than the ones in the email */
  const elsewhere = (from, to, mem) => M.all('f').map(f => M.find(f.id.slice(2))).filter(x => x && !M.over(x) && (x.end < from || x.d > to)).map(x => [x, C.changes(x, mem), C.gone(x)]).filter(a => a[1].length || a[2]).sort((a, b) => (a[0].d < b[0].d ? -1 : 1)).slice(0, 8);
  const chT = c => (c[0] ? 'Was ' + c[0] + ', now ' : '') + c[1], chH = c => (c[0] ? '<s>' + esc(c[0]) + '</s> now ' : '') + '<b>' + esc(c[1]) + '</b>';

  /* ---------- the look: one light card, tables and inline styles only ---------- */
  const F = 'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Arial,Helvetica,sans-serif;', TX = '#3b2a1e', DIM = '#6d5644', ACC = '#a8400c', BAD = '#b3261e';
  const p = (t, s) => '<div style="' + F + 'font-size:16px;line-height:1.4;color:' + TX + ';' + (s || '') + '">' + t + '</div>';
  const box = (t, bg, line) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px"><tr><td bgcolor="' + bg + '" style="background-color:' + bg + ';border:1px solid ' + line + ';border-radius:14px;padding:14px 16px">' + t + '</td></tr></table>';
  function page(o) {
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>' + esc(o.subject) + '</title></head><body style="margin:0;padding:0;background-color:#fff3dc" bgcolor="#fff3dc"><div style="display:none;max-height:0;overflow:hidden">' + esc(o.pre) + '</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fff3dc" style="background-color:#fff3dc"><tr><td align="center" style="padding:18px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td align="left">' +
      p('Who\'s Got Who', 'font-weight:bold;font-size:15px;color:' + ACC + ';margin:0 0 4px') + p(o.head, 'font-weight:bold;font-size:26px;line-height:1.2;margin:0 0 14px') + o.body + p(o.foot + (o.off ? ' <a href="' + esc(o.off) + '" style="color:' + ACC + '">Turn these emails off</a>' : ''), 'font-size:14px;color:' + DIM + ';margin:16px 0 0') + '</td></tr></table></td></tr></table></body></html>';
  }
  const row = (x, mem, small) => {
    const b = big(x), w = D.words(x, true), ch = C.changes(x, mem), s = x.x ? 'text-decoration:line-through;' : '';
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 ' + (small ? 8 : 12) + 'px"><tr><td width="6" bgcolor="' + colour(x) + '" style="background-color:' + colour(x) + ';border-radius:14px 0 0 14px;font-size:1px">&nbsp;</td><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #ecd9b8;border-left:0;border-radius:0 14px 14px 0;padding:' + (small ? '10px 14px' : '14px 16px') + '">' +
      p(esc(names(x)), 'font-weight:bold;font-size:18px') + p(esc(M.title(x)), s) + p((b[0] ? b[0] + ' ' : '') + '<b style="font-size:' + (small ? 18 : 24) + 'px">' + esc(b[1]) + '</b>', 'margin:4px 0 2px;color:' + (x.x ? BAD : ACC)) + facts(x).map(l => p(esc(l), 'color:' + DIM)).join('') +
      (w ? p(esc(w.t), 'font-weight:bold;margin-top:4px' + (w.bad ? ';color:' + BAD : '')) : '') + ch.map(c => p('Changed: ' + chH(c), 'color:' + ACC + ';margin-top:4px')).join('') + (C.gone(x) ? p('No longer on the calendar', 'color:' + BAD + ';margin-top:4px') : '') + '</td></tr></table>';
  };
  const rowT = (x, mem) => { const b = big(x), w = D.words(x, true); return ['* ' + names(x) + ': ' + M.title(x), '  ' + (b[0] ? b[0] + ' ' : '') + b[1]].concat(facts(x).map(l => '  ' + l), w ? ['  ' + w.t] : [], C.changes(x, mem).map(c => '  Changed: ' + chT(c)), C.gone(x) ? ['  No longer on the calendar'] : []).join('\n'); };
  const FOOT = () => 'As of ' + T.clock(T.wall(T.now()).t) + '. For the latest, open Who\'s Got Who from your Home Screen. The time and address are in Settings, Emails and my calendar.';
  const warnH = l => (l.length ? box(p('Still to sort out', 'font-weight:bold;color:' + BAD) + l.map(t => p(esc(t), 'margin-top:4px')).join(''), '#ffffff', BAD) : ''), warnT = l => (l.length ? 'STILL TO SORT OUT\n' + l.map(t => '* ' + t).join('\n') + '\n\n' : '');
  const elseH = l => (l.length ? box(p('Also changed', 'font-weight:bold') + l.map(a => p(esc(T.short(a[0].d) + ', ' + names(a[0]) + ', ' + M.title(a[0])) + ': ' + a[1].map(chH).concat(a[2] ? ['no longer on the calendar'] : []).join(', '), 'margin-top:4px')).join(''), '#ffffff', '#ecd9b8') : ''), elseT = l => (l.length ? 'ALSO CHANGED\n' + l.map(a => '* ' + T.short(a[0].d) + ', ' + names(a[0]) + ', ' + M.title(a[0]) + ': ' + a[1].map(chT).concat(a[2] ? ['no longer on the calendar'] : []).join(', ')).join('\n') + '\n\n' : '');
  const finish = o => ({ subject: o.subject, html: page(o), text: o.plain + o.foot + (o.off ? '\nTurn these emails off: ' + o.off : '') + '\n' });

  /* one day's plan, or null when nothing is on */
  function day(d, mem, off) {
    const l = on(d), n = plans(l); if (!n) return null; const f = first(l), bad = trouble(d, d).slice(0, 12), el = elsewhere(d, d, mem), show = l.slice(0, MAX), more = l.length - show.length, W = word(d);
    const lead = f ? (f.go ? 'First to leave: ' : 'First start: ') + (f.go ? clk(f.x, f.at) : T.clock(f.x.s)) : '';
    return finish({ off, subject: W + ': ' + U.n(n, 'event') + (f ? (f.go ? ', first leaves at ' + clk(f.x, f.at) : ', first starts at ' + T.clock(f.x.s)) : ''), pre: bad.length ? U.n(bad.length, 'thing') + ' still to sort out' : 'Every drive has a driver', head: esc(W === T.name(d) ? long(d) : W + ', ' + long(d)), foot: FOOT(),
      body: (f ? box(p(f.go ? 'First to leave' : 'First start', 'color:#ffffff') + p(esc(f.go ? clk(f.x, f.at) : T.clock(f.x.s)), 'color:#ffffff;font-weight:bold;font-size:34px;line-height:1.15') + p(esc(names(f.x) + ', ' + M.title(f.x)), 'color:#ffffff'), ACC, ACC) : '') + warnH(bad) + show.map(x => row(x, mem)).join('') + (more ? p('And ' + more + ' more in the app.') : '') + elseH(el),
      plain: W.toUpperCase() + ', ' + long(d) + '\n' + (lead ? lead + '\n' : '') + '\n' + warnT(bad) + show.map(x => rowT(x, mem)).join('\n\n') + '\n\n' + (more ? 'And ' + more + ' more in the app.\n\n' : '') + elseT(el) });
  }
  /* Monday to Sunday */
  function week(mon, mem, off) {
    const days = Array.from({ length: 7 }, (_, i) => T.add(mon, i)), sun = days[6], all = M.between(mon, sun).filter(x => !M.over(x)), n = plans(all); if (!n) return null; let left = MAX, cut = 0;
    const bad = trouble(mon, sun), nd = D.needs(mon, sun).length, nc = D.clashes(mon, sun).length, el = elsewhere(mon, sun, mem), sum = [U.n(n, 'event')].concat(nd ? [U.n(nd, 'drive needs', 'drives need') + ' a driver'] : [], nc ? [U.n(nc, 'clash', 'clashes')] : []).join(', ');
    const list = days.map(d => { const l = on(d), s = l.slice(0, left); left -= s.length; cut += l.length - s.length; return [d, s, l.length]; }), warn = bad.slice(0, 12).concat(bad.length > 12 ? ['And ' + (bad.length - 12) + ' more in the app'] : []);
    return finish({ off, subject: 'Week ahead: ' + sum, pre: T.md(mon) + ' to ' + T.md(sun), head: 'Week ahead<br><span style="font-size:18px;font-weight:normal">' + esc(T.md(mon) + ' to ' + T.md(sun) + ': ' + sum) + '</span>', foot: FOOT(),
      body: warnH(warn) + list.map(a => p(esc(long(a[0])), 'font-weight:bold;font-size:18px;margin:16px 0 8px') + (a[2] ? a[1].map(x => row(x, mem, true)).join('') : p('Nothing on.', 'color:' + DIM))).join('') + (cut ? p('And ' + cut + ' more in the app.') : '') + elseH(el),
      plain: 'WEEK AHEAD, ' + T.md(mon) + ' to ' + T.md(sun) + '\n' + sum + '\n\n' + warnT(warn) + list.map(a => long(a[0]).toUpperCase() + '\n' + (a[2] ? a[1].map(x => rowT(x, mem)).join('\n') : 'Nothing on.')).join('\n\n') + '\n\n' + (cut ? 'And ' + cut + ' more in the app.\n\n' : '') + elseT(el) });
  }
  /* the code that proves an address belongs to the parent. Nothing about the family is in it. */
  const code = c => finish({ subject: c + ' is your Who\'s Got Who code', pre: 'Type it in the app within 15 minutes', head: 'Your code', body: box(p(c, 'font-weight:bold;font-size:38px;letter-spacing:4px;color:' + ACC), '#ffffff', '#ecd9b8') + p('Type it in the app within 15 minutes.'), foot: 'If you did not ask for this, ignore it and nothing more will be sent.', plain: 'Your code: ' + c + '\nType it in the app within 15 minutes.\n\n' });

  /* ---------- which plans are due for one parent: [{k: the plan, at, till, m: () => the email or null}] ---------- */
  function due(set, now) {
    const me = M.get(set.mem); if (!me || me.role !== 'parent') return []; const HR = 3600000, d = T.wall(now).d, tom = T.add(d, 1), l = [], mk = (k, at, hrs, m) => { if (now >= at && now < at + hrs * HR && at >= set.u) l.push({ k: set.mem + ':' + k, m }); };
    if (set.t >= '12') mk(tom + ':day', T.at(d, set.t), 4, () => day(tom, set.mem, set.off));   // an afternoon or evening time means the evening before
    else { mk(d + ':day', T.at(d, set.t), 3, () => day(d, set.mem, set.off));
    mk(tom + ':day', T.at(d, '20:00'), 4, () => { const f = first(M.on(tom)); return f && f.at <= T.at(tom, set.t) ? day(tom, set.mem, set.off) : null; }); }   // someone leaves before the morning email
    if (T.dow(d) === 6) mk(tom + ':week', T.at(d, '19:00'), 4, () => week(tom, set.mem, set.off));
    return l;
  }
  /* the next day with something on, for "Send me one now" */
  function next(mem, off) { for (let i = 0, d = T.today(); i < 14; i++, d = T.add(d, 1)) { const m = day(d, mem, off); if (m) return m; } return null; }

  /* ---------- the calendar file ---------- */
  const E = t => String(t).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  /* lines of at most 75 bytes, never cutting a letter in half */
  const fold = s => { let out = '', n = 0; for (const c of s) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  const Z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), day8 = d => d.replace(/-/g, '');
  function ics() {
    const t = T.today(), now = Z(T.now()), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Whos Got Who//Family schedule//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Who\'s Got Who', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
    M.between(T.add(t, -14), T.add(t, 200)).slice(0, 1500).forEach(x => {
      const s = D.span(x), pl = x.p && M.get(x.p), w = D.words(x, true), tm = M.times(x), say = [tm.leave != null && !x.x ? 'Leave ' + clk(x, tm.leave) : '', x.s && tm.early && !x.x ? 'Be there ' + clk(x, tm.arrive) : '', w ? w.t : '', D.kin(x), D.jobT(x), s && s.guess ? 'The end time is a guess' : ''].filter(Boolean);
      L.push('BEGIN:VEVENT', 'UID:' + x.key + '@whosgotwho', 'DTSTAMP:' + now); if (s) L.push('DTSTART:' + Z(s.start), 'DTEND:' + Z(s.end)); else L.push('DTSTART;VALUE=DATE:' + day8(x.d), 'DTEND;VALUE=DATE:' + day8(T.add(x.end, 1)), 'TRANSP:TRANSPARENT');
      L.push('SUMMARY:' + E((x.x ? 'Called off: ' : '') + names(x) + ': ' + M.title(x) + (x.tbd ? ' (time TBD)' : ''))); if (pl) L.push('LOCATION:' + E(pl.n + (pl.a ? ', ' + pl.a : ''))); if (say.length) L.push('DESCRIPTION:' + E(say.join('\n'))); L.push('STATUS:' + (x.x ? 'CANCELLED' : 'CONFIRMED'), 'END:VEVENT');
    });
    return L.concat('END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
  }
  WG.write = { day, week, code, due, next, ics };
})(globalThis);
