/* Paste a message: reads a coach's text or email on this phone (nothing is sent anywhere) and fills in the Add form. It looks for usual ways
   to write days, times, places and what it is. It never saves by itself: a parent checks every one. */
(function (root) {
  const WG = root.WG, M = WG.m, T = WG.t, U = WG.u, A = () => WG.app, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const MON = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', DOW = 'mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday|s)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?';
  const monN = s => ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(s.slice(0, 3).toLowerCase()) + 1, dowN = s => ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(s.slice(0, 3).toLowerCase()), p2 = n => String(n).padStart(2, '0');
  /* a reply-by date or a payment date is not the event */
  const DUE = /\b(rsvp|repl(y|ies)|respond|let (me|us) know|confirm|regist(er|ration)|sign[- ]?up|deadline|due|pay(ment)?|fees?|forms?|e-?transfer)\b/i;

  /* every day named in the text: [{i, j, d, end?}]. Weekday words next to a date belong to it. */
  function dates(s, today) {
    const out = [], used = [], free = (i, j) => !used.some(u => i < u[1] && j > u[0]), add = (i, j, d, o) => { if (!T.ok(d) || !free(i, j)) return; used.push([i, j]); out.push(Object.assign({ i, j, d }, o)); };
    const near = (m, d, y) => { if (y) return (y < 100 ? 2000 + y : y) + '-' + p2(m) + '-' + p2(d); const t = today.slice(0, 4) + '-' + p2(m) + '-' + p2(d); return T.ok(t) && T.diff(t, today) > 60 ? +today.slice(0, 4) + 1 + t.slice(4) : t; };   // no year: this one, unless that is over two months ago
    const go = (re, f) => { for (const m of s.matchAll(re)) f(m, m.index, m.index + m[0].length); }, W = '(?:\\b(?:' + DOW + ')\\b\\.?,?\\s*(?:the\\s+)?)?';
    go(new RegExp('\\b(\\d{4})-(\\d\\d)-(\\d\\d)\\b', 'g'), (m, i, j) => add(i, j, m[0]));
    go(new RegExp(W + '\\b(' + MON + ')\\b\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)(?:\\s*(?:-|–|to|and|&)\\s*(?:(?:' + DOW + ')\\b\\.?,?\\s*)?(?:(' + MON + ')\\b\\.?\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?::|[ap]\\.?m|-|–|to\\b)))?(?:,?\\s+(20\\d\\d)\\b)?', 'gi'), (m, i, j) => { const d = near(monN(m[1]), +m[2], +m[5] || 0), e = m[4] ? near(m[3] ? monN(m[3]) : monN(m[1]), +m[4], +m[5] || 0) : ''; add(i, j, d, T.ok(e) && e > d && T.diff(d, e) < 15 ? { end: e } : {}); });
    go(new RegExp(W + '\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+(' + MON + ')\\b\\.?(?:,?\\s+(20\\d\\d)\\b)?', 'gi'), (m, i, j) => add(i, j, near(monN(m[2]), +m[1], +m[3] || 0)));
    go(new RegExp(W + '(?<![\\d/-])(\\d{1,2})/(\\d{1,2})(?:/(\\d{2}|\\d{4}))?(?![\\d/-])', 'gi'), (m, i, j) => { let a = +m[1], b = +m[2]; if (a > 12) [a, b] = [b, a]; if (a >= 1 && a <= 12) add(i, j, near(a, b, +m[3] || 0)); });   // 1/9 is January 9
    go(/\b(today|tonight|this (?:morning|afternoon|evening)|tomorrow|tmrw|tmr)\b/gi, (m, i, j) => add(i, j, /^t(omorrow|mrw?)/i.test(m[0]) ? T.add(today, 1) : today));
    go(new RegExp('\\b(next\\s+)?(' + DOW + ')\\b(?:\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)\\b)?', 'gi'), (m, i, j) => {
      if (/^(sat|sun|wed|mon)$/.test(m[2]) && /[a-z]$/i.test(s.slice(Math.max(0, i - 4), i).replace(/\s+$/, '')) && /\b(i|we|he|she|they|who) $/i.test(s.slice(0, i))) return;   // "she sat"
      let d = T.add(today, (dowN(m[2]) - T.dow(today) + 7) % 7); if (m[1]) d = T.add(T.monday(today), 7 + dowN(m[2])); if (m[3]) for (let k = 0; k < 9; k++) { const q = T.add(T.add(today, (dowN(m[2]) - T.dow(today) + 7) % 7), k * 7); if (+q.slice(8) === +m[3]) { d = q; break; } } add(i, j, d, { word: true });
    });
    return out.sort((a, b) => a.i - b.i);
  }
  /* every clock time: [{i, j, t, sure, e?}]. "6-7:30 pm" gives both ends. Without am or pm: 7 to 11 stays unsure, the rest is afternoon. */
  function times(s) {
    const out = [], N = '(\\d{1,2})(?:[:.h](\\d\\d))?(?:\\s*([ap])(?:\\.?m\\b\\.?|\\b))?', re = new RegExp('(?<![\\d/$#:.-])\\b' + N + '(?:\\s*(?:-|–|—|to|until|till|til)\\s*' + N + ')?(?![\\d/%])', 'gi'), up = (h, m, a) => { if (h > 23 || m > 59) return ''; if (a) { if (h < 1 || h > 12) return ''; h = h % 12 + (a === 'p' ? 12 : 0); } return p2(h) + ':' + p2(m); };
    for (const m of s.matchAll(/\b(noon|midnight)\b/gi)) out.push({ i: m.index, j: m.index + m[0].length, t: /noon/i.test(m[0]) ? '12:00' : '00:00', sure: true });
    for (const m of s.matchAll(re)) {
      const at = m.index, before = s.slice(Math.max(0, at - 12), at), hasA = m[2] != null || m[3], hasB = m[4] != null && (m[5] != null || m[6]);
      if (!hasA && !hasB && m[4] == null && !( /(?:\b(?:at|from|starts?|for)|@)\s*$/i.test(before) && +m[1] >= 1 && +m[1] <= 12 && !/^\s*(min|hour|hr|day|week|player|kid|people|of\b|goal|year|buck|dollar)/i.test(s.slice(at + m[0].length)))) continue;
      if (/\d$/.test(before) || (m[4] != null && !hasA && !hasB && !(/\u0002[\s,:-]*$/.test(before) && [1, 2, 3].indexOf((+m[4] - +m[1] + 12) % 12) >= 0))) continue; const b = m[4] != null ? (m[6] || '').toLowerCase() : '', a = (m[3] || '').toLowerCase(), h = +m[1], mi = +(m[2] || 0); let t, e = '', sure = !!a || h > 12 || h === 0;
      if (m[4] != null) { e = up(+m[4], +(m[5] || 0), b || (+m[4] <= 12 ? (a === 'a' && +m[4] % 12 > h % 12 ? 'a' : 'p') : '')); if (!a && b && h <= 12) { t = up(h, mi, b); if (t > e) t = up(h, mi, b === 'p' ? 'a' : 'p'); sure = true; } }
      if (!t) t = up(h, mi, a || (h >= 1 && h <= 12 ? 'p' : '')); if (!t) continue; out.push({ i: at, j: at + m[0].length, t, sure, e: e && e !== t ? e : '' });
    }
    return out.sort((a, b) => a.i - b.i);
  }
  const has = (s, w) => { const k = String(w || '').toLowerCase().trim(); if (k.length < 2) return -1; const q = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), m = new RegExp('(^|[^\\p{L}\\p{N}])' + q + '($|[^\\p{L}\\p{N}])', 'iu').exec(s); return m ? m.index : -1; };
  const kindOf = s => (/\b(cancel+ed|called off)\b/i.test(s) && !/\b(practi[cs]e|game|match|tourn)/i.test(s) ? '' : /\btourn(ament|ey)?s?\b|\bregatta\b|\bjamboree\b/i.test(s) ? 'tournament' : /\bpracti[cs]es?\b|\bice times?\b|\btraining\b|\bskills\b/i.test(s) ? 'practice' : /\bdry-?land\b|\bwork-?outs?\b|\bconditioning\b/i.test(s) ? 'workout' : /\bgames?\b|\bmatch(es)?\b|\bvs?\.?\s+[A-Z]|\bpuck drop\b|\bscrimmage\b|\bexhibition\b|\bplay(ing|off)?\b/i.test(s) ? 'game' : '');
  const sportOf = s => (/\bhockey\b|\bpuck\b|\bskates?\b|\brink\b|\bice\b|\bgoalies?\b|\barena\b/i.test(s) ? 'hockey' : /\bvolleyball\b|\bcourt\b|\bvball\b/i.test(s) ? 'volleyball' : /\brow(ing|ers?)\b|\bregatta\b|\bboat ?house\b|\bergs?\b|\bon the water\b/i.test(s) ? 'rowing' : /\bcycling\b|\bbikes?\b|\bcriterium\b|\bvelodrome\b/i.test(s) ? 'cycling' : '');
  /* the place: one the family has, else what follows Where:, Location: or at */
  function placeOf(s) {
    let best = null; M.all('p').forEach(p => { const i = has(s, p.n); if (i >= 0 && (!best || p.n.length > best.n)) best = { id: M.place(p.id), n: p.n.length }; }); if (best) return { id: best.id };
    const trim = t => t.replace(new RegExp('\\s*(?:\\b(?:on|from|at|for|starting|until|and|please|be|arrive|vs?|then|this|next|tomorrow|today|tonight|' + DOW + ')\\b|@|[.!?;(]|,\\s*(?=\\d+[:ap ]|on\\b|at\\b)|\\s-\\s|\\d{1,2}:\\d\\d).*$', 'i'), '').replace(/,\s+[a-z].*$/, '').replace(/[,:\s]+$/, '').trim(), L = /\b(?:where|location|place|venue|arena|rink|gym)\s*[:=-]\s*([^\n]+)/i.exec(s);
    const tail = /\d\s*(?:[ap]\.?m\.?)?\s*[-–|,]\s+([A-Z][\w'’. ]{2,40}?)\s*(?:$|\n)/.exec(s);
    if (L) { const full = L[1].trim().replace(/[.!]+$/, ''), n = full.split(/,|\(/)[0].trim(); if (n.length > 1 && !/^t\.?b\.?[acd]/i.test(n)) return { n: n.slice(0, 60), a: full.length > n.length + 2 ? full.slice(0, 120) : '' }; }
    for (const m of s.matchAll(/(?:\bat|@|\bin)\s+(?:the\s+)?([A-Z][^\n]*)/g)) { const n = trim(m[1]); if (n.length > 2 && n.length < 61 && !new RegExp('^(?:' + MON + '|' + DOW + '|noon|home)\\b', 'i').test(n)) return { n, a: '' }; }
    if (tail && !kindOf(tail[1]) && !M.people().some(m => has(tail[1], m.n) >= 0) && !new RegExp('^(?:' + MON + '|' + DOW + ')\\b', 'i').test(tail[1])) return { n: tail[1], a: '' };
    return null;
  }

  /* one event from its part of the message. all: the whole message, for what is only said once */
  function one(s, day, all, today) {
    let q = s; dates(s, today).forEach(d => { q = q.slice(0, d.i) + ' '.repeat(Math.max(0, d.j - d.i - 1)) + '\u0002' + q.slice(d.j); });   // the same text without its dates, so "Jan 11 - 5:30" is not a time from 11
    const o = { d: day ? day.d : today, noday: !day, src: s.trim(), note: '', guess: false }, ctx = i => { const b = q.slice(0, i), k = Math.max(b.lastIndexOf('\n'), b.search(/[^.!?\n]*$/) - 1); return b.slice(k + 1); }, after = j => q.slice(q[j - 1] === '.' ? j - 1 : j).split(/[\n.!?]/)[0];
    let l = times(q).filter(t => { const b = ctx(t.i), last = b.slice(-46); return !/\b(was|were|instead of|not|originally|previously|old time|rather than)\s*(at\s*)?$/i.test(b.slice(-26)) && !(DUE.test(last) && /\b(by|before|until)\b[^,;]*$/i.test(last)); });
    if (/\b(moved?|chang(ed?|ing)|resched\w*|push(ed)?|bump(ed)?|now)\b/i.test(s)) { const r = l.find(t => t.e && /\bfrom\s*$/i.test(ctx(t.i)) && /\bto\b/i.test(s.slice(t.i, t.j))); if (r) { r.t = r.e; r.e = ''; } else { const k = l.findIndex(t => /\bfrom\s*$/i.test(ctx(t.i))); if (k >= 0 && l[k + 1] && /^\s*to\b/i.test(s.slice(l[k].j))) l.splice(k, 1); } }
    /* a bare 10 or 11, or 8 and 9 on a weekend, is more often the morning. It is marked to check either way. */
    l.forEach(t => { const h = +t.t.slice(0, 2) - 12; if (!t.sure && (h === 10 || h === 11 || (h >= 8 && h < 12 && T.dow(o.d) > 4))) { t.t = p2(h) + t.t.slice(2); if (t.e && +t.e.slice(0, 2) - 12 > h && +t.e.slice(0, 2) < 24) t.e = p2(+t.e.slice(0, 2) - 12) + t.e.slice(2); } });
    let arr = null, end = null, st = null;
    l.forEach(t => {
      const b = ctx(t.i).slice(-40), a = after(t.j).slice(0, 24); if (!end && /\b(ends?|finish(es)?|done|over|until|till|pick[- ]?up)\b[^,;]{0,14}$/i.test(b)) { end = t; return; }
      if (!arr && (/\b(arriv(e|al)|be there|be at|meet(ing)?|show up|get there|dressed|doors|warm[- ]?ups?|be ready|check[- ]?in)\b[^,;]{0,30}$/i.test(b) || /^\s*(arrival|arrive|warm|meet|dressed|check[- ]?in)\b/i.test(a)) && !/\b(starts?|puck|game|ice)\b[^,;]{0,12}$/i.test(b)) { arr = t; return; } if (!st) st = t; else if (!st.x && /\b(starts?|games?|match|races?|puck drop|game time|face-?off|first serve|on the ice|ice time|kick-?off)\b[^,;]{0,14}$/i.test(b)) st = Object.assign(t, { x: 1 });
    });
    if (!st && arr) { st = arr; arr = null; o.onlyArrive = true; } if (st) { o.s = st.t; o.guess = !st.sure; if (st.e) o.e = st.e; else if (end) o.e = end.t; } if (o.s && o.e && o.e <= o.s && end && !end.sure) o.e = ''; if (o.e === o.s) o.e = '';
    if (arr && o.s) { const mm = t => +t.slice(0, 2) * 60 + +t.slice(3); let a = mm(arr.t); if (!arr.sure && mm(o.s) < 720 && a >= 720) a -= 720; const n = mm(o.s) - a; if (n > 0 && n <= 240) o.early = n; } else { const m = /\b(\d{1,3})\s*(?:min(?:ute)?s?)\s*(?:early|before|prior|ahead)/i.exec(s) || /\b(?:an?|1|one)\s+(hour)\s+(?:early|before|prior|ahead)/i.exec(s); if (m) o.early = m[1] === 'hour' || m[1] === 'Hour' ? 60 : Math.min(+m[1], 240); }
    if (day && day.end) { o.end = day.end; delete o.s; delete o.e; } else if (!o.s && /\bt\.?b\.?[acd]\b|time (?:to follow|not known|to be)/i.test(s)) o.tbd = true;
    o.kd = kindOf(s) || kindOf(all) || (o.end ? 'tournament' : ''); o.sp = sportOf(s) || sportOf(all);
    const pl = placeOf(s) || (day ? placeOf(all.split(/\n/).filter(x => /\b(where|location|venue)\s*[:=-]|\ball\b/i.test(x)).join('\n')) : null); if (pl) { if (pl.id) o.p = pl.id; else { o.pn = pl.n; o.pa = pl.a; } }
    const ppl = M.people(), hit = t => ppl.filter(m => has(t, m.n) >= 0).map(m => m.id); o.who = hit(s); if (!o.who.length) o.who = hit(all); o.who = o.who.filter(i => M.get(i).role !== 'parent').length ? o.who.filter(i => M.get(i).role !== 'parent') : [];
    const plays = sp => ppl.filter(m => (m.sports || []).indexOf(sp) >= 0 && m.role !== 'parent'), kids = ppl.filter(m => m.role !== 'parent'); if (!o.who.length && o.sp && plays(o.sp).length === 1) o.who = [plays(o.sp)[0].id]; if (!o.who.length && kids.length === 1) o.who = [kids[0].id];
    if (!o.sp) { const own = [...new Set([].concat(...o.who.map(i => M.get(i).sports || [])))]; if (own.length === 1) o.sp = own[0]; }
    const vs = /\b(?:vs?\.?|versus|against)\s+(?:the\s+)?((?:St\.|[A-Z0-9][\w'’&-]*)(?:\s+[A-Z][\w'’&-]*){0,3})/.exec(s); if (vs && (o.kd === 'game' || !o.kd)) { o.kd = 'game'; const n = vs[1].replace(/[.\s]+$/, ''); o.t = ((o.sp && o.sp !== 'other' ? M.sport(o.sp)[1] + ' ' : 'Game ') + 'vs ' + n).slice(0, 60); }
    o.off = /\b(cancel+ed|cancel+ing|called off|no (practi[cs]e|game))\b/i.test(s); o.moved = /\b(moved?|chang(ed?|ing)|resched\w*|instead|pushed|bumped|new time)\b|\bwas\b.*\bnow\b|\bnow (at|on|starts?)\b/i.test(s);
    /* what to bring or wear goes in the note */
    o.note = s.split(/\n|(?<=[.!?])\s+/).map(x => x.trim()).filter(x => /\b(bring|wear|jerseys?|remember|don'?t forget|snacks?|water bottles?|pack|fees?|cash|forms?|rsvp|reply)\b/i.test(x)).join(' ').slice(0, 400);
    return o;
  }
  /* the events in a message, first day first. Never more than 20. */
  function read(text, now) {
    const today = now || T.today(), s = String(text || '').replace(/\r\n?/g, '\n').replace(/[\u0001\u0002]/g, '').replace(/\u00a0|\u202f/g, ' ').slice(0, 6000).replace(/^[> ]*(?:On .{5,120} wrote:|(?:Sent|From|To|Cc|Reply-To):.*)$/gmi, ''); if (!s.trim()) return [];
    const ds = dates(s, today).filter(d => { const b = s.slice(0, d.i).split(/[\n.!?]/).pop(); return !(DUE.test(b.slice(-60)) && /\b(by|before|until|due|deadline)\b[^,;]*$/i.test(b.slice(-40))) && !/\b(was|instead of|not|from)\s*$/i.test(b); });
    let days = []; ds.forEach(d => { if (!days.some(x => x.d === d.d || (x.end && d.d >= x.d && d.d <= x.end))) days.push(d); });
    if (days.some(d => (d.end || d.d) >= today)) days = days.filter(d => (d.end || d.d) >= today);   // an old date beside a new one is not the event
    /* "the game on Jan 13 is moved to Jan 20" is one event */
    let old = ''; if (days.length === 2 && /\b(moved|resched\w*|changed|pushed|bumped|postponed)\b[^.\n]*\b(to|until)\s*$/i.test(s.slice(days[0].j, days[1].i))) old = days.shift().d;
    if (days.length < 2) return [one(s, days[0], s, today)].filter(o => { if (old) o.old = old; return days.length || o.s; });
    /* several days: each one's part runs from the start of its line (or its sentence, when a line has more than one) to the next one's */
    const at = days.map((d, k) => { const ln = s.lastIndexOf('\n', d.i - 1) + 1, prev = k ? days[k - 1].j : 0; if (ln >= prev) return ln; const b = s.slice(prev, d.i), c = Math.max(b.lastIndexOf('. '), b.lastIndexOf(', '), b.lastIndexOf('; '), b.lastIndexOf(' and '), b.lastIndexOf('! ')); return c >= 0 ? prev + c + 1 : d.i; });
    return days.map((d, k) => one(s.slice(at[k], k + 1 < days.length ? at[k + 1] : s.length), d, s, today)).filter(o => o.s || o.tbd || o.end || o.kd || o.off).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).slice(0, 20);
  }
  /* events already there that this may be about: the same person or sport that day; for a move also within a week */
  function same(o) {
    const l = o.d < T.today() ? [] : M.between(o.moved && !o.noday ? T.add(o.d, -7) : o.d, o.moved && !o.noday ? T.add(o.d, 7) : o.d).filter(x => !M.away(x) && !M.over(x) && (o.sp ? x.sp === o.sp : true) && (!o.who.length || x.who.some(m => o.who.indexOf(m) >= 0)) && (o.sp || o.who.length) && (!o.kd || x.kd === o.kd)); if (o.old) M.between(o.old, o.old).forEach(x => { if (!M.away(x) && !M.over(x) && l.every(y => y.key !== x.key) && (o.sp ? x.sp === o.sp : x.who.some(m => o.who.indexOf(m) >= 0))) l.push(x); });
    const far = x => (x.d === o.old ? -1 : Math.abs(T.diff(o.d, x.d))); return l.sort((a, b) => far(a) - far(b)).slice(0, 2);
  }

  /* ---------- the pop-ups ---------- */
  let L = [], done = {}, last = '';
  const whenT = o => (o.noday ? 'No day found' : T.rel(o.d) === T.short(o.d) ? T.short(o.d) : T.rel(o.d) + ', ' + T.md(o.d)) + (o.end ? ' to ' + T.short(o.end) : o.s ? ', ' + T.clock(o.s) + (o.e ? ' to ' + T.clock(o.e) : '') : o.tbd ? ', time TBD' : ', no time found');
  const nameT = o => o.t || M.title({ t: '', sp: o.sp || 'other', kd: o.kd || 'other' });
  function open() {
    L = []; done = {}; const can = !!(navigator.clipboard && navigator.clipboard.readText);
    A().sheet('<h3>Paste a message</h3><p class="dim">Copy the coach\'s text or email, then paste it here. The app looks for the day, time and place. You check it before anything is added.</p><p class="dim sm">Example: “Practice Tuesday 6:15 pm at North Rink. Be there by 5:30.”</p><label for="cmT">The message</label><textarea class="field" id="cmT" maxlength="6000" style="min-height:150px" placeholder="Paste it here">' + U.esc(last) + '</textarea><div class="err" id="cmErr" role="alert"></div>' + (can ? '<div class="row"><button class="btn" id="cmGet">Paste</button><button class="btn pri" id="cmGo">Read it</button></div>' : '<button class="btn pri" id="cmGo">Read it</button>') + '<p class="dim sm">It is read on this phone and not sent anywhere.</p>', { x: () => { last = ''; A().closeSheet(); } });
    const go = () => { const t = $('#cmT').value; if (!t.trim()) { $('#cmErr').textContent = 'Paste the message first'; return; } last = t; L = read(t); if (!L.length) { $('#cmErr').textContent = 'No day or time found in it. Add the event by hand instead.'; return; } found(); };
    $('#cmGo').onclick = go; if (can) $('#cmGet').onclick = () => navigator.clipboard.readText().then(t => { if (!$('#cmT')) return; if (!t.trim()) { $('#cmErr').textContent = 'Nothing is copied yet'; return; } $('#cmT').value = t; $('#cmErr').textContent = ''; }, () => { if ($('#cmErr')) { $('#cmErr').textContent = 'Tap the box, hold, then choose Paste.'; $('#cmT').focus(); } });
  }
  function found() {
    const n = L.filter((_, i) => !done[i]).length;
    A().sheet('<h3>' + (L.length === 1 ? 'Is this right?' : U.n(L.length, 'event') + ' found') + '</h3><p class="dim">' + (n ? (n < L.length ? 'Tap the next one to check it and save.' : 'Nothing is added yet. ' + (n > 1 ? 'Tap one to check it and save.' : 'Tap below to check it and save.')) : 'All done.') + '</p>' + L.map((o, i) => {
      const x = done[i] ? [] : same(o), p = o.p && M.get(o.p), who = U.list(o.who.map(m => M.get(m)).filter(Boolean).map(m => m.n));
      return '<div class="calb"><p><b>' + (done[i] ? '✓ ' : '') + U.esc((who ? who + ': ' : '') + nameT(o)) + '</b></p><p>' + U.esc(whenT(o)) + (o.guess ? ' <b>Check am or pm.</b>' : '') + (p || o.pn ? '<br>' + U.esc(p ? p.n : o.pn + ' (new place)') : '') + (o.early ? '<br>Be there ' + T.mins(o.early) + ' early' : '') + '</p>' +
        (done[i] ? '<p class="dim sm">' + done[i] + '</p>' : (o.off ? '<p class="err">The message says it is cancelled.</p>' : '') + x.map(y => '<div class="row"><button class="btn" data-cmo="' + i + '|' + U.esc(y.key) + '">' + (o.off ? 'Open ' : 'Change ') + U.esc(M.title(y)) + ', ' + T.short(y.d) + (y.s ? ', ' + T.clock(y.s) : '') + '</button></div>').join('') + (o.off && x.length ? '' : '<div class="row"><button class="btn' + (x.length && o.moved ? '' : ' pri') + '" data-cma="' + i + '">Check and add' + (x.length ? ' as new' : '') + '</button></div>')) + '</div>'; }).join('') +
      '<div class="row"><button class="btn" id="cmBack">' + (n ? 'Back to the message' : 'Paste another') + '</button><button class="btn' + (n ? '' : ' pri') + '" id="cmDone">' + (n ? 'Cancel' : 'Done') + '</button></div>', { x: end });
    $('#cmBack').onclick = () => { if (!n) last = ''; open(); }; $('#cmDone').onclick = end;
    $$('[data-cma]').forEach(b => { b.onclick = () => { const i = +b.dataset.cma; WG.events.fill(L[i], () => saved(i, 'Added')); }; });
    $$('[data-cmo]').forEach(b => { b.onclick = () => { const k = b.dataset.cmo, c = k.indexOf('|'), i = +k.slice(0, c), y = M.find(k.slice(c + 1)); if (!y) { A().toast('That event is gone'); return found(); } if (L[i].off) { end(); return WG.events.detail(y.key); } WG.events.form(y, L[i], () => saved(i, 'Changed')); }; });
  }
  /* after one is saved: back to the list while there are more */
  function saved(i, t) { done[i] = t; if (L.length > 1) { found(); return true; } last = ''; return false; }
  const end = () => { last = ''; A().closeSheet(); };
  WG.paste = { read, open };
})(typeof window !== 'undefined' ? window : globalThis);
