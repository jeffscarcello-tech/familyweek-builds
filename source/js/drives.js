/* The Drives tab, choosing a driver, clashes, packing, and "someone took your drive". */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, esc = U.esc, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = () => WG.app;
  const me = () => A().st().me.mem, nm = m => (M.get(m) || {}).n || 'Someone', AHEAD = 14, gone = () => { A().closeSheet(); A().toast('That event was deleted on another phone'); A().render(); };
  const one = a => (a.m ? nm(a.m) : a.r);
  const line = x => D.words(x, A().parent());   // who drives, in a few words
  const also = (m, y) => nm(m) + (M.away(y) ? ' is away then' + (M.title(y) === 'Away' ? '' : ' (' + M.title(y) + ')') : ' also has ' + M.title(y) + ' then');
  const lineHtml = x => { const l = line(x), c = A().parent() ? D.clashOf(x) : []; return (l ? '<small class="dr' + (l.bad ? ' bad' : '') + '">' + l.ic + ' ' + esc(l.t) + '</small>' : '') + (c.length ? '<small class="dr bad">⚠️ ' + esc(M.away(x) ? 'Clashes with ' + M.title(D.missed(c[0])) + (c.length > 1 ? ' and ' + (c.length - 1) + ' more' : '') : c.map(k => (D.missed(k) ? nm(k.mem) + ' is away' : k.drive ? nm(k.mem) + ' can\'t do both drives' : nm(k.mem) + ' is in two places')).filter((t, i, a) => a.indexOf(t) === i).join('. ')) + '</small>' : ''); };
  /* the strip on Today and This week */
  function strip(from, to) {
    if (!A().parent()) return ''; const n = D.needs(from, to).length, c = D.clashes(from, to).length; if (!n && !c) return '';
    return '<button class="warn" id="toDr"><span>⚠️ ' + [n ? U.n(n, 'drive needs', 'drives need') + ' a driver' : '', c ? U.n(c, 'clash', 'clashes') : ''].filter(Boolean).join(', ') + '</span><span aria-hidden="true">›</span></button>';
  }

  /* ---------- the tab ---------- */
  const when = x => T.short(x.d), about = (s, ms) => (s.guess ? 'about ' : '') + T.clock(T.wall(ms).t);
  function clashHtml(c, i) {
    const m = M.get(c.mem), g = D.suggest(c), mx = D.missed(c), hrs = b => (b.s.whole ? 'All day' + (b.x.end > b.x.d ? ', ' + T.short(b.x.d) + ' to ' + T.short(b.x.end) : '') : T.clock(b.x.s) + ' to ' + about(b.s, b.to)), row = b => '<button class="item" data-ev="' + esc(b.x.key) + '"><span class="l"><b>' + esc(M.title(b.x) + ' (' + WG.days.names(b.x) + ')') + '</b><small>' + (M.away(b.x) || b.s.whole ? hrs(b) : b.drive ? (b.from === b.s.leave ? 'Leave ' : 'Pick up, leave ') + T.clock(T.wall(b.from).t) + ', back ' + (b.to === b.s.home ? about(b.s, b.to) : T.clock(T.wall(b.to).t)) : 'Be there ' + T.clock(T.wall(b.from).t) + ', ends ' + about(b.s, b.to)) + '</small></span><span class="r">›</span></button>';
    return '<div class="card clash"><div class="crew"><span>' + WG.days.badge(m, '') + '<span>' + esc(m.n) + (mx ? ' is away' : c.a.drive && c.b.drive ? ' can\'t do both drives' : c.drive ? ' can\'t drive and be there' : ' is in two places at once') + '<small class="dim">' + when(mx || c.a.x) + '</small></span></span></div><div class="list flat">' + row(c.a) + row(c.b) + '</div>' +
      g.list.map((o, j) => '<button class="btn" data-fix="' + i + '.' + j + '">' + esc(o.text) + '</button>').join('') + g.mine.map(x => '<button class="btn" data-lift="' + esc(x.key) + '">Find a ride for ' + esc(WG.days.names(x)) + '</button>').join('') + (g.list.length || g.mine.length ? '' : '<p class="dim sm">Tap one to move it or call it off.</p>') + '</div>';
  }
  /* an event with "I'll drive" under it while it needs a driver */
  function claimCard(x) {
    const n = A().parent() && D.need(x); if (!n) return WG.run.card(x);
    return '<div class="dv">' + WG.days.card(x) + '<div class="row">' + (D.canDrive(M.get(me())) ? '<button class="btn pri" data-mine="' + esc(x.key) + '">I\'ll drive' + ({ home: ' home', there: ' there' }[n] || '') + '</button>' : '') + '<button class="btn" data-pick="' + esc(x.key) + '">Someone else</button></div></div>';
  }
  const range = () => [T.today(), T.add(T.today(), AHEAD - 1)];
  const byDay = (l, f) => { let d = ''; return l.map(x => { const day = x.d < T.today() ? T.today() : x.d, h = day !== d ? '<div class="dayh">' + (T.rel(day) === T.short(day) ? T.name(day) : T.rel(day)) + ' <span>' + (T.rel(day) === T.short(day) || T.rel(day) === T.name(day) ? T.md(day) : T.short(day)) + '</span></div>' : ''; d = day; return h + f(x); }).join(''); };
  function html() {
    const [a, b] = range(), all = M.between(a, b).filter(x => !x.x && !M.away(x) && !M.over(x)), need = all.filter(D.need), cl = D.clashes(a, b), sort = l => l.slice().sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : 0)), set = sort(all.filter(x => !D.need(x) && line(x) && line(x).ic === '🚗'));
    return (cl.length ? '<div class="sec">' + U.n(cl.length, 'clash', 'clashes') + '</div>' + cl.slice(0, 20).map(clashHtml).join('') : '') +
      (need.length ? '<div class="sec">' + U.n(need.length, 'drive needs', 'drives need') + ' a driver</div>' + byDay(sort(need), claimCard) : '') +
      (set.length ? '<div class="sec">Covered</div>' + byDay(set, WG.days.card) : '') +
      (all.length ? (need.length || cl.length ? '' : '<p class="none">Every drive in the next two weeks has a driver.</p>') : '<p class="none">No drives in the next two weeks. Example: “Hockey practice, Pat drives, leave 4:55 pm”.</p>') + WG.tally.btn();
  }
  /* "I'll drive": the part nobody has */
  function claim(x, m) { const n = D.need(x); D.set(x.key, n === 'home' ? { b: { m } } : n === 'there' ? { a: { m }, b: D.plan(x).b ? undefined : { same: 1 } } : { a: { m }, b: { same: 1 } }, me()); said(x, m); }
  function said(x, m) { const y = M.find(x.key), c = y && D.clashFor(m, y, {}); A().render(); A().toast(c ? 'Saved, but ' + also(m, c) : nm(m) + ' drives'); }
  function bind(root) {
    WG.tally.bind(); WG.run.bind(root);
    const all = (s, f) => root.querySelectorAll('[data-' + s + ']').forEach(b => { b.onclick = () => f(b.dataset[s], b); }), get = k => { const x = M.find(k); if (!x) gone(); return x; }, r = range(), cl = root.querySelector('[data-fix]') ? D.clashes(r[0], r[1]).map(c => D.suggest(c).list) : [];
    all('mine', k => { const x = get(k); if (x) claim(x, me()); }); all('pick', k => { const x = get(k); if (x) pick(x, D.need(x) === 'home' ? 'b' : 'a'); }); all('lift', k => { const x = get(k); if (x) lift(x, 'a', () => A().closeSheet()); });
    all('fix', k => { const [i, j] = k.split('.'); D.apply(cl[i][j].t, me()); A().render(); A().toast(cl[i][j].text); }); if ($('#toDr')) $('#toDr').onclick = () => A().go('drives');
    all('news', k => { const st = A().st(); st.news = (st.news || []).filter(n => n.id !== k); A().save(); A().render(); });
  }

  /* ---------- on an event's pop-up ---------- */
  function section(x) {
    const why = k => '<p class="drv bad">⚠️ ' + esc(M.away(x) ? nm(k.mem) + ' has ' + M.title(D.missed(k)) + ' on ' + when(D.missed(k)) : also(k.mem, k.a.x.key === x.key ? k.b.x : k.a.x)) + '</p>';
    const par = A().parent(), l = line(x) || (par && !x.x ? WG.events.games(x).length ? { ic: '🚗', t: 'Drivers are set on each game' } : { ic: '🏠', t: 'No drive needed' } : null), q = D.plan(x), c = par ? D.clashOf(x) : []; let h = '';
    if (M.away(x)) return c.slice(0, 5).map(why).join('') + (c.length > 5 ? '<p class="drv bad">And ' + (c.length - 5) + ' more in Drives</p>' : '');
    if (l) {
      h += '<div class="lb">Who is driving</div><p class="drv' + (l.bad ? ' bad' : '') + '">' + l.ic + ' ' + esc(l.t) + (q.src === 'auto' ? ' (going anyway)' : '') + '</p>' + c.map(why).join('');
      if (par && !M.over(x)) {
        const n = D.need(x), can = D.canDrive(M.get(me())), full = q.a && !q.a.n && !q.split; h += '<div class="row">' + (n && can ? '<button class="btn pri" id="drMe">I\'ll drive' + ({ home: ' home', there: ' there' }[n] || '') + '</button>' : '') + '<button class="btn" id="drPick">' + (n === 'both' ? 'Someone else' : 'Change') + '</button></div>';
        if (full) h += '<div class="row"><button class="btn" id="drOff">Drop-off only</button><button class="btn" id="drHome">Someone else drives home</button></div>'; else if (q.split && q.a) h += '<div class="row"><button class="btn" id="drBoth">' + esc(q.a.r ? 'Same ride both ways' : one(q.a) + ' drives both ways') + '</button>' + (q.b ? '<button class="btn" id="drHome">Change who drives home</button>' : '') + '</div>';
        if (x.rep && q.a && q.src === 'own' && !n && !D.isEvery(x)) h += '<div class="row"><button class="btn" id="drAll">Same every ' + T.name(x.od) + '</button></div>';
      }
      h += WG.along.html(x) + WG.run.html(x);
    }
    const pk = who(x); if (pk.length && D.things(x).length + (par ? 1 : 0)) h += '<div class="lb">Packing</div><button class="btn" id="evPack">🎒 ' + esc(D.things(x).length ? pk.slice(0, 3).map(m => (pk.length > 1 ? nm(m) + ' ' : '') + count(x, m)).join(', ') : 'Add something to pack') + '</button>';
    return h + WG.jobs.html(x);
  }
  const count = (x, m) => { const c = D.packed(x, m); return c[0] === c[1] ? 'All packed' : c[0] + ' of ' + c[1] + ' packed'; };
  function bindSection(x) {
    const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = () => { const y = M.find(x.key); if (!y) return gone(); f(y); }; }, back = () => WG.events.detail(x.key), put = o => { D.set(x.key, o, me()); A().render(); back(); }, q = D.plan(x), solid = q.src === 'own' ? {} : { a: q.a };
    on('drMe', y => { claim(y, me()); back(); }); on('drPick', y => pick(y, 'a', back)); on('drHome', y => pick(y, 'b', back)); on('drOff', () => put(Object.assign({}, solid, { b: {} }))); on('drBoth', () => put(Object.assign({}, solid, { b: { same: 1 } })));
    on('drAll', y => { D.every(y, me()); A().render(); back(); A().toast('Set for every ' + T.name(y.od) + ' from here on'); }); WG.along.bind(x, back, also); WG.run.bindEvent(x, back); WG.jobs.bind(x, back); on('evPack', y => pack(y, null, back));
  }
  /* leg a: the driver (both ways unless the way home was set on its own). leg b: only the way home */
  function pick(x, leg, back) {
    const q = D.plan(x), cur = leg === 'b' ? (q.split ? q.b : null) : q.a, bk = back || (() => A().closeSheet()), full = leg === 'a' && !(q.split && q.b);
    const item = (v, pic, t, s, on) => '<button class="item" data-dr="' + v + '"' + (on ? ' aria-pressed="true"' : '') + '>' + pic + '<span class="l"><b>' + esc(t) + '</b>' + (s ? '<small' + (s[1] ? ' class="bad"' : '') + '>' + esc(s[0]) + '</small>' : '') + '</span><span class="r">' + (on ? '✓' : '') + '</span></button>', ic = e => '<span class="sgic" aria-hidden="true">' + e + '</span>';
    const busy = m => { const t = { [x.key]: leg === 'b' ? { a: q.a || {}, b: { m } } : { a: { m }, b: full ? { same: 1 } : q.b } }, c = D.clashFor(m, x, t); return c ? [M.away(c) ? 'Away then' + (M.title(c) === 'Away' ? '' : ' (' + M.title(c) + ')') : 'Busy with ' + M.title(c) + ' (' + WG.days.names(c) + ')', 1] : x.s ? ['Free then'] : null; };
    A().sheet('<h3>' + (leg === 'b' ? 'Who drives home?' : 'Who drives' + (full ? '?' : ' there?')) + '</h3><p class="dim">' + esc(M.title(x)) + ', ' + when(x) + '</p><div class="list flat">' + D.drivers().map(m => item(m.id, WG.avatar.av(m.n, M.color(m), m.look), m.n, busy(m.id), cur && cur.m === m.id)).join('') + item('ride', ic('🚙'), 'Getting a ride with…', cur && cur.r ? [cur.r] : null, cur && cur.r) + (leg === 'a' ? item('none', ic('🏠'), 'No drive needed', null, cur && cur.n) : '') + item('nobody', ic('❔'), 'Nobody yet', null, !cur && q.src === 'own') + '</div><button class="btn" id="drNo" style="margin-top:12px">Cancel</button>', { x: bk });
    $('#drNo').onclick = bk; $$('[data-dr]').forEach(b => { b.onclick = () => { if (!M.find(x.key)) return gone(); const v = b.dataset.dr; if (v === 'ride') return lift(x, leg, bk); const a = v === 'none' ? { n: 1 } : v === 'nobody' ? {} : { m: v }; save(x, leg, a, full); A().render(); bk(); if (a.m) { const y = M.find(x.key), c = D.clashFor(a.m, y, {}); A().toast(c ? 'Saved, but ' + also(a.m, c) : 'Saved'); } }; });
  }
  function save(x, leg, a, full) { const q = D.plan(x); D.set(x.key, leg === 'b' ? Object.assign(q.src === 'own' || !q.a ? {} : { a: q.a }, { b: a }) : full || a.n || (!a.m && !a.r) ? { a, b: { same: 1 } } : { a }, me()); }
  function lift(x, leg, back) {
    const used = {}; M.all('d').forEach(r => [r.a, r.b].forEach(a => { if (a && a.r) used[a.r] = 1; })); const q = D.plan(x), full = leg === 'a' && !(q.split && q.b), names = Object.keys(used).slice(-6);
    A().sheet('<h3>Getting a ride with…</h3><p class="dim">' + esc(M.title(x)) + ', ' + when(x) + '</p><label>Who is driving?<input class="field" id="rdN" maxlength="40" autocomplete="off" placeholder="The neighbours"></label>' + (names.length ? '<div class="chips">' + names.map(n => '<button data-rd="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' : '') + '<div class="err" id="rdErr" role="alert"></div><div class="row"><button class="btn" id="rdNo">Cancel</button><button class="btn pri" id="rdOk">Save ride</button></div>', { x: back });
    const go = n => { if (!M.find(x.key)) return gone(); save(x, leg, { r: n }, full); A().render(); back(); A().toast('Saved'); };
    $('#rdNo').onclick = back; $('#rdOk').onclick = () => { const n = $('#rdN').value.trim(); if (!n) { $('#rdErr').textContent = 'Type a name'; return; } go(n); }; $$('[data-rd]').forEach(b => { b.onclick = () => go(b.dataset.rd); });
  }

  /* ---------- packing ---------- */
  const who = x => (A().parent() ? D.packers(x) : D.packers(x).filter(m => m === me()));
  function pack(x, mem, back) {
    const ppl = who(x), m = mem && ppl.indexOf(mem) >= 0 ? mem : ppl.indexOf(me()) >= 0 ? me() : ppl[0], l = D.things(x), par = A().parent(), c = D.packed(x, m), again = k => { const y = M.find(x.key); if (!y) return gone(); const s = $('#sheetBody').scrollTop; pack(y, k || m, back); $('#sheetBody').scrollTop = s; };
    A().sheet('<h3>Packing</h3><p class="dim">' + esc(M.title(x)) + ', ' + when(x) + '</p>' + (ppl.length > 1 ? '<div class="who">' + ppl.map(i => '<button data-pw="' + i + '" aria-pressed="' + (i === m) + '">' + WG.days.badge(M.get(i), x.sp) + '<span>' + esc(nm(i)) + '</span></button>').join('') + '</div>' : '') + '<p class="pkn" role="status">' + (l.length ? esc((ppl.length > 1 || par ? nm(m) + ': ' : '') + (c[0] === c[1] ? 'all packed 🎉' : c[0] + ' of ' + c[1] + ' packed')) : 'Nothing to pack yet.') + '</p>' +
      '<div class="list flat">' + l.map(i => { const on = D.ticked(x.key, m, i.id); return '<div class="pk"><button class="item" data-tick="' + i.id + '" role="checkbox" aria-checked="' + on + '"><span class="box" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="l"><b>' + esc(i.t) + '</b>' + (i.extra ? '<small>Just for this one</small>' : '') + '</span></button>' + (i.extra && par ? '<button class="rm" data-rm="' + i.id + '" aria-label="Remove ' + esc(i.t) + '">✕</button>' : '') + '</div>'; }).join('') + '</div>' +
      (par ? '<label for="pkN">Something extra for this one</label><div class="adder"><input class="field" id="pkN" maxlength="60" autocomplete="off" placeholder="White jersey"><button class="btn" id="pkAdd">Add</button></div>' : '') + '<button class="btn pri" id="pkOk" style="margin-top:12px">Done</button>', { x: back });
    $('#pkOk').onclick = back; $$('[data-pw]').forEach(b => { b.onclick = () => again(b.dataset.pw); });
    $$('[data-tick]').forEach(b => { b.onclick = () => { const i = b.dataset.tick; D.tick(x.key, m, i, !D.ticked(x.key, m, i)); A().render(); again(); const n = $('[data-tick="' + i + '"]'); if (n) n.focus({ preventScroll: true }); }; }); $$('[data-rm]').forEach(b => { b.onclick = () => { M.put(b.dataset.rm, { _del: true }); A().render(); again(); }; });
    if ($('#pkAdd')) { const add = () => { const t = $('#pkN').value.trim(); if (!t) return; M.put('i_' + U.rid(), { k: x.key, t, o: Date.now() }); A().render(); again(); $('#pkN').focus({ preventScroll: true }); }; $('#pkAdd').onclick = add; $('#pkN').onkeydown = e => { if (e.key === 'Enter') add(); }; }
  }
  const packLine = x => { const m = me(); if (A().parent() || x.x || M.over(x) || who(x).indexOf(m) < 0 || !D.things(x).length) return ''; return '<small>🎒 ' + count(x, m) + '</small>'; };
  const listsHtml = () => '<div class="card"><h2>Packing lists</h2><p class="dim sm">Each event starts with its sport\'s list. Changing a list keeps what is already ticked.</p><div class="list">' + M.SPORTS.map(s => { const n = D.list(s[0]).length; return '<button class="item" data-pl="' + s[0] + '"><span class="sgic" aria-hidden="true">' + s[2] + '</span><span class="l"><b>' + (s[0] === 'other' ? 'Everything else' : s[1]) + '</b><small>' + (n ? U.n(n, 'thing') : 'Empty') + '</small></span><span class="r">›</span></button>'; }).join('') + '</div></div>';
  function listSheet(sp) {
    const l = D.list(sp), again = () => { const s = $('#sheetBody').scrollTop; listSheet(sp); $('#sheetBody').scrollTop = s; };
    const keep = () => { let n = 0; $$('[data-it]').forEach(e => { const i = l.find(z => z.id === e.dataset.it), t = e.value.trim(); if (i && t && t !== i.t) { M.put(i.id, { t }); n++; } }); return n; }, done = () => { keep(); A().closeSheet(); A().render(); };
    A().sheet('<h3>' + (sp === 'other' ? 'Everything else' : M.sport(sp)[1]) + '</h3><p class="dim">What to pack each time. Tap a name to change it.</p>' + (l.length ? l.map(i => '<div class="adder"><input class="field" data-it="' + i.id + '" maxlength="60" autocomplete="off" aria-label="Thing to pack" value="' + esc(i.t) + '"><button class="rm" data-rl="' + i.id + '" aria-label="Remove ' + esc(i.t) + '">✕</button></div>').join('') : '<p class="none">Nothing on this list. Example: “Water bottle”.</p>') + '<label for="plT">Add to the list</label><div class="adder"><input class="field" id="plT" maxlength="60" autocomplete="off" placeholder="Water bottle"><button class="btn" id="plGo">Add</button></div><button class="btn pri" id="plDone" style="margin-top:12px">Done</button>', { x: done });
    $('#plDone').onclick = done; $$('[data-rl]').forEach(b => { b.onclick = () => { keep(); M.put(b.dataset.rl, { _del: true }); again(); }; });
    const add = () => { const t = $('#plT').value.trim(); if (!t) return; keep(); M.put('i_' + U.rid(), { sp, t, o: Date.now() }); again(); $('#plT').focus({ preventScroll: true }); }; $('#plGo').onclick = add; $('#plT').onkeydown = e => { if (e.key === 'Enter') add(); };
  }

  /* ---------- "Robin is driving now, not you" ---------- */
  /* st.mine: the drives this person had at the last look, by what they rest on (a date, or an every-week plan) */
  function watch() {
    const st = A().st(); if (!st.key || !st.me || !A().parent()) return; const m = me(), now = {}, r = range(), old = st.mine, news = st.news || [];
    M.between(T.today(), T.add(r[1], 14)).forEach(x => { if (x.x || M.over(x)) return; const q = D.plan(x); if (q.src === 'auto') return; [['a', q.a, q.w], ['b', q.split ? q.b : null, q.wb]].forEach(z => { if (!z[1] || z[1].m !== m) return; const p = x.key.split('_'), id = z[0] + ':' + (q.src === 'all' ? 'all' + p[0] + (p[2] || 'a') : x.key); if (!now[id]) now[id] = { k: x.key, w: z[2] }; }); });
    if (old) {
      const say = (k, t) => { const x = M.find(k); if (!x) return; const id = k + t[0]; news.push({ id: U.rid(), t: t + ' ' + M.title(x) + ', ' + T.short(x.d) + '.' }); return id; }, told = {};
      Object.keys(old).forEach(id => { if (now[id]) return; const k = old[id].k, x = M.find(k); if (!x || x.x || M.over(x) || told[k]) return; const q = D.plan(x), leg = id[0] === 'b' && q.split ? q.b : q.a, w = id[0] === 'b' && q.split ? q.wb : q.w; if ((leg && leg.m === m) || (q.b && q.b.m === m) || !w || w === m) return; told[k] = 1; say(k, leg && (leg.m || leg.r) ? one(leg) + ' is driving now, not you:' : nm(w) + ' took you off the drive:'); });
      Object.keys(now).forEach(id => { const w = now[id].w, k = now[id].k; if (old[id] || !w || w === m || told[k] || Object.values(old).some(o => o.k === k)) return; told[k] = 1; say(k, nm(w) + ' put you down to drive:'); });
    }
    if (!U.same(old, now)) { st.mine = now; st.news = news.slice(-8); A().save(); }
  }
  const newsHtml = () => (A().st().news || []).map(n => '<div class="news" role="status"><span>🚗 ' + esc(n.t) + '</span><button class="btn" data-news="' + n.id + '">OK</button></div>').join('');

  WG.drives = { html, claimCard, bind, line, lineHtml, strip, section, bindSection, pick, pack, packLine, listsHtml, listSheet, watch, newsHtml };
})();
