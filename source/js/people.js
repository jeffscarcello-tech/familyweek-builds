/* Settings parts for parents: family, looks, places, how early to arrive, phones. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = () => WG.app;
  const press = on => ' aria-pressed="' + !!on + '"';
  const familyHtml = () => '<div class="card"><h2>Family</h2><div class="list">' + M.people().map(m => '<button class="item" data-mem="' + m.id + '">' + WG.avatar.av(m.n, M.color(m), m.look) + '<span class="l"><b>' + U.esc(m.n) + '</b><small>' + (m.role === 'parent' ? 'Parent' : 'Kid') + ((m.sports || []).length ? ', ' + U.esc(U.list(m.sports.map(s => M.sport(s)[1].toLowerCase()))) : '') + '</small></span><span class="r">›</span></button>').join('') + '</div></div><button class="btn pri" id="fmAdd">Add a person</button>';
  const placesHtml = () => { const l = M.places().sort((a, b) => (a.m == null ? 0 : 1) - (b.m == null ? 0 : 1) || a.n.localeCompare(b.n)); return '<div class="card"><h2>Places</h2>' + (l.length ? '<div class="list">' + l.map(p => '<button class="item" data-plc="' + p.id + '"><span class="l"><b>' + U.esc(p.n) + '</b><small>' + (p.m != null ? T.mins(p.m) + ' drive' : 'Drive time not set') + '</small></span><span class="r">›</span></button>').join('') + '</div>' : '<p class="dim">No places yet. Example: “North rink, 20 min drive”.</p>') + '</div><button class="btn pri" id="plAdd">Add a place</button>'; };
  const sportsHtml = () => '<div class="card"><h2>Arrive early</h2><p class="dim sm">How long before the start you want to be there. You can change it for one event too.</p><div class="list">' + M.SPORTS.map(s => '<button class="item" data-spt="' + s[0] + '"><span class="sgic" aria-hidden="true">' + s[2] + '</span><span class="l"><b>' + (s[0] === 'other' ? 'Everything else' : s[1]) + '</b></span><span class="r">' + (M.early(s[0]) ? T.mins(M.early(s[0])) : 'On time') + ' ›</span></button>').join('') + '</div></div>';
  const phonesHtml = () => '<div class="card"><h2>Phones</h2><div id="phList"><p class="dim">Loading…</p></div></div><button class="btn pri" id="phAdd">Add a phone</button><div class="card" style="margin-top:14px"><h2>Get in by email</h2><p class="dim sm">A person with an address here can get in on a new phone by themselves: they type it on the first page and get a code.</p><div id="wyList"><p class="dim">Loading…</p></div></div>';
  /* who can get in by email. ways: {person: {addr}, {own} their own confirmed address, or {off}} */
  let W = {};
  function wayRows() {
    const box = $('#wyList'); if (!box) return;
    box.innerHTML = '<div class="list">' + M.people().map(m => { const w = W[m.id]; return '<button class="item" data-wy="' + m.id + '">' + WG.avatar.av(m.n, M.color(m), m.look) + '<span class="l"><b>' + U.esc(m.n) + '</b><small style="overflow-wrap:anywhere">' + (!w ? 'Not set up' : w.off ? 'Turned off' : w.addr ? U.esc(w.addr) : 'With the address their emails go to') + '</small></span><span class="r">›</span></button>'; }).join('') + '</div>';
    box.querySelectorAll('[data-wy]').forEach(b => { b.onclick = () => way(b.dataset.wy); });
  }
  function way(id) {
    const m = M.get(id), w = W[id] || {}, on = !!(w.addr || w.own); if (!m) return;
    A().sheet('<h3>' + U.esc(m.n) + ' gets in by email</h3><label>Email address<input class="field" id="wyA" type="email" inputmode="email" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="120" placeholder="name@example.com" value="' + U.esc(w.addr || '') + '"></label><p class="dim sm">Check the spelling. Whoever reads email at this address can connect a phone as ' + U.esc(m.n) + '. It is only used for that.</p><div class="err" id="wyErr" role="alert"></div>' + (on ? '<button class="btn bad" id="wyOff">Turn off for ' + U.esc(m.n) + '</button>' : '') + '<div class="row"><button class="btn" id="wyNo">Cancel</button><button class="btn pri" id="wyOk">Save</button></div>', { x: A().closeSheet });
    const put = async (addr, btn) => { const e = $('#wyErr'); btn.disabled = true; e.textContent = ''; try { await WG.sync.run(); if (M.waiting()) await WG.sync.run(); const r = await WG.sync.post('way-set', { mem: id, addr }); if (!$('#wyErr')) return; if (!r.ok) throw r.message || 'Could not save it. Try again.'; W = r.ways; A().closeSheet(); wayRows(); A().toast(addr ? 'Saved' : 'Turned off'); } catch (x) { btn.disabled = false; if ($('#wyErr')) $('#wyErr').textContent = typeof x === 'string' ? x : 'That needs a connection. Try again.'; } };
    $('#wyNo').onclick = A().closeSheet; $('#wyOk').onclick = () => { const a = $('#wyA').value.trim(); if (!a) { $('#wyErr').textContent = 'Type an email address'; return; } put(a, $('#wyOk')); }; if ($('#wyOff')) $('#wyOff').onclick = () => put('', $('#wyOff'));
  }

  /* ---------- a person ---------- */
  let P = null;
  function person(id) {
    const m = id ? M.get(id) : null, me = A().st().me; if (id && !m) return;
    P = m ? { n: m.n, role: m.role || 'kid', drv: m.drv == null ? null : !!m.drv, c: m.c || 0, sports: (m.sports || []).slice(), look: m.look || null } : { n: '', role: 'kid', drv: null, c: free(), sports: [], look: WG.avatar.random() };
    const was = JSON.stringify(P), self = me && me.mem === id;
    const paint = () => {
      const n = $('#psN'); if (n) P.n = n.value;
      $('#ps').innerHTML = '<div class="crew" style="justify-content:center"><button class="btn" id="psLook" style="width:auto;gap:12px">' + WG.avatar.av(P.n, M.COLORS[P.c % 8], P.look) + 'Change look</button></div>' +
        '<label>First name<input class="field" id="psN" maxlength="30" autocomplete="off" value="' + U.esc(P.n) + '"></label><div class="lb">This is a</div><div class="seg">' + [['parent', 'Parent'], ['kid', 'Kid']].map(o => '<button data-role="' + o[0] + '"' + press(P.role === o[0]) + (self ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</div>' +
        '<div class="lb">Can drive the others</div><div class="seg">' + [['1', 'Yes'], ['0', 'No']].map(o => '<button data-drv="' + o[0] + '"' + press(WG.duty.canDrive(P) === (o[0] === '1')) + '>' + o[1] + '</button>').join('') + '</div>' +
        '<div class="lb">Colour</div><div class="sw s4">' + M.COLORS.map((c, i) => '<button data-col="' + i + '" style="background:' + c + '" aria-label="' + ['Orange', 'Blue', 'Green', 'Pink', 'Purple', 'Yellow', 'Teal', 'Red'][i] + '"' + press(P.c % 8 === i) + '></button>').join('') + '</div>' +
        '<div class="lb">Sports</div><div class="chips">' + M.SPORTS.slice(0, -1).map(s => '<button data-sp="' + s[0] + '"' + press(P.sports.indexOf(s[0]) >= 0) + '>' + s[1] + '</button>').join('') + '</div>';
      $('#psLook').onclick = () => { P.n = $('#psN').value; look(P.look, l => { P.look = l; reopen(); }, reopen); };
      const tap = (k, f) => $$('#ps [data-' + k + ']').forEach(b => { b.onclick = () => { f(b.dataset[k]); paint(); }; });
      tap('role', v => { P.role = v; }); tap('drv', v => { P.drv = v === '1'; }); tap('col', v => { P.c = +v; }); tap('sp', v => { const i = P.sports.indexOf(v); if (i >= 0) P.sports.splice(i, 1); else P.sports.push(v); });
    };
    const save = () => { P.n = $('#psN').value.trim(); if (!P.n) { $('#psErr').textContent = 'Enter a first name'; return; } const o = Object.assign({}, P); if (!m) o.o = Date.now(); M.put(id || 'm_' + U.rid(), o); A().closeSheet(); A().render(); A().toast('Saved'); };
    const reopen = () => {
      A().sheet('<h3>' + (m ? U.esc(m.n) : 'Add a person') + '</h3><div id="ps"></div><div class="err" id="psErr" role="alert"></div>' + (m && !self ? '<button class="btn bad" id="psDel">Remove from the family</button>' : '') + '<div class="row"><button class="btn" id="psNo">Cancel</button><button class="btn pri" id="psOk">' + (m ? 'Save' : 'Add person') + '</button></div>', { dirty: () => { P.n = $('#psN').value; return !!m && JSON.stringify(P) !== was; }, save });
      paint(); $('#psNo').onclick = A().closeSheet; $('#psOk').onclick = save;
      if ($('#psDel')) $('#psDel').onclick = () => A().ask('Remove ' + m.n + '?', 'They come off every event and their phones are disconnected.', 'Remove', () => { M.put(id, { _del: true }); A().closeSheet(); A().render(); A().toast('Removed'); });
    };
    reopen();
  }
  const free = () => { const used = M.people().map(m => (m.c || 0) % 8); for (let i = 0; i < 8; i++) if (used.indexOf(i) < 0) return i; return 0; };

  /* copied from CrankPulse js/profile.js (read only original): the look maker, without the bikes */
  function look(start, ok, back) {
    let l = WG.avatar.fix(start || WG.avatar.def()); const L = WG.avatar.lists;
    const paint = () => {
      const mod = (k, v) => Object.assign({}, l, { [k]: v });
      const sw = (k, arr) => '<div class="sw' + (arr.length % 4 ? '' : ' s4') + '">' + arr.map((c, i) => '<button data-k="' + k + '" data-v="' + i + '"' + press(l[k] === i) + ' style="background:' + c[1] + '" aria-label="' + U.esc(c[0]) + '"></button>').join('') + '</div>';
      const th = (k, arr) => '<div class="th">' + arr.map(c => '<button class="' + (l[k] === c[0] ? 'on' : '') + '"' + press(l[k] === c[0]) + ' data-k="' + k + '" data-s="' + c[0] + '">' + WG.avatar.bust(k === 'hairStyle' ? Object.assign(mod(k, c[0]), { acc: 'none' }) : mod(k, c[0]), 48) + '<span>' + U.esc(c[1]) + '</span></button>').join('') + '</div>';
      const tx = (k, arr) => '<div class="chips">' + arr.map(c => '<button data-k="' + k + '" data-s="' + c[0] + '"' + press(l[k] === c[0]) + '>' + U.esc(c[1]) + '</button>').join('') + '</div>';
      const lb = t => '<div class="lb">' + t + '</div>', hair = l.body === 'boy' ? L.HAIR_STYLES : L.HAIR_STYLES.filter(h => L.BOY_ONLY.indexOf(h[0]) < 0);
      $('#avPv').innerHTML = WG.avatar.full(l, 130);
      $('#avOpts').innerHTML = lb('Body') + tx('body', L.BODIES) + lb('Skin') + sw('skin', L.SKIN) + lb('Hair') + th('hairStyle', hair) + sw('hairColor', L.HAIRC) + lb('Eyes') + sw('eyes', L.EYEC) + lb('Glasses') + th('glasses', L.GLASS_STYLES) + lb('Hats and extras') + th('acc', L.ACC_STYLES) + lb('Hat and helmet colour') + sw('accColor', L.TOPC) + lb('Top') + tx('top', L.TOP_STYLES) + sw('topColor', L.TOPC) + lb('Bottoms') + tx('bottom', L.BOTTOM_STYLES) + sw('pants', L.PANTC) + lb('Height') + tx('height', L.HEIGHTS) + lb('Freckles') + '<div class="chips"><button data-k="freckles" data-s="no"' + press(!l.freckles) + '>No</button><button data-k="freckles" data-s="yes"' + press(l.freckles) + '>Yes</button></div>';
      $$('#avOpts button[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k; l = WG.avatar.fix(Object.assign({}, l, { [k]: k === 'freckles' ? b.dataset.s === 'yes' : b.dataset.v != null ? +b.dataset.v : b.dataset.s })); paint(); }; });
    };
    A().sheet('<h3>Look</h3><div class="avpv" id="avPv"></div><p class="dim sm">On hockey, rowing, volleyball and cycling events they wear that sport\'s clothes in these colours.</p><div class="row"><button class="btn" id="avRnd">🎲 Random</button><button class="btn" id="avNone">Just a letter</button></div><div id="avOpts"></div><div class="row"><button class="btn" id="avNo">Cancel</button><button class="btn pri" id="avOk">Use this look</button></div>', { x: back });
    paint(); $('#avNo').onclick = back; $('#avRnd').onclick = () => { l = WG.avatar.random(); paint(); }; $('#avNone').onclick = () => ok(null); $('#avOk').onclick = () => ok(l);
  }

  /* ---------- a place ---------- */
  function place(id) {
    const p = id ? M.get(id) : null; if (id && !p) return;
    const val = () => [$('#plN').value.trim(), $('#plA').value.trim(), $('#plM').value.trim()], was = [p ? p.n : '', p && p.a || '', p && p.m != null ? String(p.m) : ''];
    const save = () => { const v = val(), e = t => { $('#plErr').textContent = t; }; if (!v[0]) return e('Name the place'); if (v[2] && !/^\d{1,3}$/.test(v[2])) return e('Drive minutes should be a number'); M.put(id || 'p_' + U.rid(), { n: v[0], a: v[1], m: v[2] ? +v[2] : null }); A().closeSheet(); A().render(); A().toast('Saved'); };
    A().sheet('<h3>' + (p ? U.esc(p.n) : 'Add a place') + '</h3><label>Name<input class="field" id="plN" maxlength="60" placeholder="North rink" value="' + U.esc(was[0]) + '"></label><label>Drive from home, in minutes<input class="field" id="plM" inputmode="numeric" maxlength="3" placeholder="20" value="' + U.esc(was[2]) + '"></label><div class="chips">' + [5, 10, 15, 20, 25, 30, 45].map(n => '<button data-min="' + n + '">' + n + '</button>').join('') + '</div><label>Address (for directions)<input class="field" id="plA" maxlength="120" placeholder="Optional" autocomplete="off" value="' + U.esc(was[1]) + '"></label><div class="err" id="plErr" role="alert"></div>' + (p ? M.aliases(id).map(a => '<div class="news"><span>Also called ' + U.esc(a.n) + '</span><button class="btn" data-unas="' + a.id + '" aria-label="Separate ' + U.esc(a.n) + '">Separate</button></div>').join('') + (M.places().length > 1 ? '<button class="btn" id="plAs" style="margin-bottom:10px">Same place as…</button>' : '') + '<button class="btn bad" id="plDel">Remove this place</button>' : '') + '<div class="row"><button class="btn" id="plNo">Cancel</button><button class="btn pri" id="plOk">' + (p ? 'Save' : 'Add place') + '</button></div>', { dirty: () => !!p && !U.same(val(), was), save });
    $$('[data-min]').forEach(b => { b.onclick = () => { $('#plM').value = b.dataset.min; }; }); $('#plNo').onclick = A().closeSheet; $('#plOk').onclick = save;
    $$('[data-unas]').forEach(b => { b.onclick = () => { M.put(b.dataset.unas, { as: null }); place(id); A().render(); }; });
    if ($('#plAs')) $('#plAs').onclick = () => A().choose(p.n + ' is the same place as', M.places().filter(q => q.id !== id).map(q => [q.id, q.n]), null, v => { M.aliases(id).forEach(a => M.put(a.id, { as: v })); M.put(id, { as: v }); A().render(); A().toast('Joined. ' + M.get(v).n + ' has its events now.'); });
    if ($('#plDel')) $('#plDel').onclick = () => A().ask('Remove ' + p.n + '?', 'Events there stay, but show no place or leave time.', 'Remove', () => { M.put(id, { _del: true }); A().closeSheet(); A().render(); A().toast('Removed'); });
  }

  /* ---------- phones ---------- */
  function phones() {
    const box = $('#phList'); if (!box) return;
    WG.sync.post('phones').then(r => { if (!box.isConnected) return; if (!r.ok) throw 0; W = r.ways || {}; wayRows();
      box.innerHTML = '<div class="list">' + r.phones.map(p => { const m = M.get(p.mem); return '<button class="item" data-ph="' + U.esc(p.id) + '">' + (m ? WG.avatar.av(m.n, M.color(m), m.look) : '') + '<span class="l"><b>' + U.esc((m ? m.n : 'Someone') + (p.me ? ' (this phone)' : '')) + '</b><small>' + U.esc(p.dev) + ', last seen ' + T.rel(T.wall(p.seen).d).replace(/^(Today|Yesterday)$/, w => w.toLowerCase()) + '</small></span><span class="r">' + (p.me ? '' : '›') + '</span></button>'; }).join('') + '</div>';
      box.querySelectorAll('[data-ph]').forEach(b => { b.onclick = () => { const p = r.phones.find(z => z.id === b.dataset.ph), m = M.get(p.mem); if (p.me) return A().leave(); const who = m ? m.n + '\'s' : 'This', text = (m ? m.n + '\'s ' : '') + p.dev + ' stops getting the schedule at once. Face ID or fingerprint sign-in from it is turned off too, and join codes nobody has used yet stop working.', w = W[p.mem]; let link = p.link, off = !!(w && !w.off);
        A().ask('Remove this phone?', text, 'Remove', () => { A().closeSheet(); WG.sync.post('remove-phone', { id: p.id, link, way: off }).then(q => { A().toast(q.ok ? 'Phone removed' : 'Could not remove it. Try again.'); phones(); }).catch(() => A().toast('That needs a connection')); });
        if (p.link) { $('#sheetBody .row').insertAdjacentHTML('beforebegin', '<p><b>' + U.esc(who) + ' private calendar link</b><br>If this phone is lost, cancel it: the calendar on the phone may still use it.</p><div class="seg" id="rpLink" style="margin-bottom:14px"><button aria-pressed="true">Cancel it too</button><button aria-pressed="false">Keep it</button></div>');
          const seg = [...document.querySelectorAll('#rpLink button')]; seg.forEach((x, i) => { x.onclick = () => { link = !i; seg.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); }; }); }
        if (off) { $('#sheetBody .row').insertAdjacentHTML('beforebegin', '<p><b>' + U.esc(who) + ' way in by email</b><br>If this phone is lost, turn it off: whoever has the phone may read the email on it. You can turn it on again later.</p><div class="seg" id="rpWay" style="margin-bottom:14px"><button aria-pressed="true">Turn it off too</button><button aria-pressed="false">Keep it</button></div>');
          const sg = [...document.querySelectorAll('#rpWay button')]; sg.forEach((x, i) => { x.onclick = () => { off = !i; sg.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); }; }); } }; });
    }).catch(() => { if (box.isConnected) box.innerHTML = '<p class="dim">The list needs a connection.</p>'; if ($('#wyList')) $('#wyList').innerHTML = '<p class="dim">This needs a connection.</p>'; });
  }
  function invite() {
    A().sheet('<h3>Whose phone is it?</h3><p class="dim">Kids see only their own events. Parents see and change everything.</p><div class="who">' + M.people().map(m => '<button data-inv="' + m.id + '">' + WG.avatar.av(m.n, M.color(m), m.look) + '<span>' + U.esc(m.n) + '</span></button>').join('') + '</div><div class="err" id="ivErr" role="alert"></div><button class="btn" id="ivNo">Cancel</button>');
    $('#ivNo').onclick = A().closeSheet;
    $$('[data-inv]').forEach(b => { b.onclick = async () => { const e = $('#ivErr'); b.disabled = true; e.textContent = '';
      try { await WG.sync.run(); if (M.waiting()) await WG.sync.run(); const r = await WG.sync.post('invite', { mem: b.dataset.inv }); if (!$('#ivErr')) return; if (!r.ok) throw r.message || 'Could not make a code. Try again.'; code(M.get(b.dataset.inv), r); } catch (x) { b.disabled = false; if ($('#ivErr')) e.textContent = typeof x === 'string' ? x : 'Making a code needs a connection'; } }; });
  }
  function code(m, r) {
    const c = r.code.slice(0, 4) + '-' + r.code.slice(4), w = T.wall(r.exp);
    A().sheet('<h3>' + U.esc(m.n) + '\'s phone</h3><div class="code" id="ivCode">' + c + '</div><p class="dim">Works once, until ' + T.short(w.d) + ' at ' + T.clock(w.t) + '.</p><ol class="steps"><li>On that phone, open <b>' + U.esc(location.host) + '</b> in Safari.</li><li>Tap Share, then <b>Add to Home Screen</b>.</li><li>Open Who\'s Got Who from the Home Screen and type the code there, under “Or use a code from a parent”.</li></ol><p class="dim sm">On a computer, open the same address in any browser and type the code.</p><div class="row"><button class="btn" id="ivShare">Send these steps</button><button class="btn pri" id="ivOk">Done</button></div>');
    $('#ivOk').onclick = A().closeSheet;
    $('#ivShare').onclick = () => { const t = 'Who\'s Got Who: open https://' + location.host + ' in Safari, tap Share, then Add to Home Screen. Open it from there and type this code: ' + c + ' (works once, for 48 hours).'; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => A().toast('Copied'), () => A().toast('Could not copy')); };
  }
  function bind() {
    const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };   // only one part of Settings is on the page
    $$('[data-mem]').forEach(b => { b.onclick = () => person(b.dataset.mem); }); on('fmAdd', () => person(null));
    $$('[data-plc]').forEach(b => { b.onclick = () => place(b.dataset.plc); }); on('plAdd', () => place(null)); on('phAdd', invite);
    $$('[data-pl]').forEach(b => { b.onclick = () => WG.drives.listSheet(b.dataset.pl); });
    $$('[data-spt]').forEach(b => { b.onclick = () => { const s = b.dataset.spt, cur = String(M.early(s)); A().choose('Arrive early', [0, 5, 10, 15, 20, 30, 45, 60, 75, 90].map(n => [String(n), n ? T.mins(n) : 'On time']), cur, v => { const o = M.get('s_main'); M.put('s_main', { early: Object.assign({}, o && o.early, { [s]: +v }) }); A().render(); }); }; });
  }
  WG.people = { familyHtml, placesHtml, sportsHtml, phonesHtml, bind, phones, person, place, invite };
})();
