/* parts copied from CrankPulse js/app.js (read only original): theme, full height, sheets, settings menu, updates, reports */
/* The frame around every screen: top bar, tabs, pop-ups, joining, Settings, backup, updates. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, esc = U.esc, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  /* both sites run this same file: the address says which one it is */
  const TEST = /^whosgotwhotest\./.test(location.hostname), TESTBAR = 'Test site. The family app is at whosgotwho.shotpulse.app';
  const APP = { build: '__BUILD__', label: '__LABEL__' + (TEST ? ', test site' : '') }, KEY = 'wgw_state', DATA = 'wgw_data';
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const fresh = o => Object.assign({ v: 1, key: null, me: null, since: 0, support: '', theme: 'auto', text: '', updSeen: null, updTo: null, updTries: 0, lastBackup: null, mine: null, news: [] }, o || {});
  let st = fresh(read(KEY)), view = 'today', SG = '', sgTop = 0, full = false; M.load(read(DATA));
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); if (st.key) localStorage.setItem(DATA, JSON.stringify(M.save())); full = false; } catch (e) { if (!full) toast('This phone has no room to save. Keep the app open until changes are sent.', 6000); full = true; } }
  const parent = () => !!(st.me && st.me.role === 'parent');

  /* ---------- look ---------- */
  function applyTheme() { let t = st.theme; if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; const h = document.documentElement; h.dataset.theme = t; h.dataset.text = st.text || ''; $('meta[name=theme-color]').content = t === 'dark' ? '#1c1410' : '#fff3dc'; }
  applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  /* iPhone Home Screen app: iOS can report the page 20 to 70 points shorter than the screen, which leaves a strip under the tabs */
  /* only when the page starts at the very top of the screen. When it starts under the clock (no top inset) it is meant to be shorter,
     and stretching it would push the tabs off the bottom */
  function fullHeight() { const p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;height:var(--sat)'; document.body.appendChild(p); const top = p.offsetHeight; p.remove(); const g = screen.height - innerHeight, on = navigator.standalone === true && top > 0 && innerHeight > innerWidth && g >= 20 && g <= 70; document.documentElement.style.setProperty('--ah', on ? screen.height + 'px' : 'auto'); }
  fullHeight(); addEventListener('resize', fullHeight); addEventListener('pageshow', fullHeight);
  function fit(el, min) { el.style.fontSize = ''; let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth + 1 && fs > (min || 12)) { fs -= 1; el.style.fontSize = fs + 'px'; } }

  /* ---------- toasts and pop-ups ---------- */
  let toastT; function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.classList.toggle('top', $('#sheet').style.display === 'flex'); t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, ms || 2600); }
  /* o: {form} keeps its button bar in view; {dirty, save} lets the X keep what was changed; {x} is where the X goes instead */
  let S = {}, from = null;
  function sheet(html, o) { const s = $('#sheet'), b = $('#sheetBody'); if (s.style.display !== 'flex') from = document.activeElement; S = o || {}; b.className = S.form ? 'form' : ''; b.innerHTML = html; s.style.display = 'flex'; b.scrollTop = 0; const h = b.firstElementChild && b.firstElementChild.tagName === 'H3' ? b.firstElementChild : null; $('#shT').textContent = h ? h.textContent : ''; if (h) h.remove(); $('#sheetBox').setAttribute('aria-label', h ? h.textContent : 'Pop-up'); $('#app').inert = true; b.focus({ preventScroll: true }); }
  function closeSheet() { S = {}; $('#sheet').style.display = 'none'; $('#app').inert = false; $('#sheetBody').innerHTML = ''; if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; }
  /* the X gets out and keeps changes to something that exists. It never adds, sends or deletes. */
  function sheetX() { if (S.x) return S.x(); if (S.dirty && S.dirty()) return S.save(); closeSheet(); }
  $('#sheetBody').tabIndex = -1; $('#shX').onclick = sheetX;
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && !S.form && !S.save && !S.x) closeSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').style.display === 'flex') sheetX(); });
  function choose(title, opts, cur, cb) { sheet('<h3>' + esc(title) + '</h3><div class="list" style="margin-bottom:12px">' + opts.map(o => '<button class="item" data-v="' + esc(o[0]) + '"' + (o[0] === cur ? ' aria-pressed="true"' : '') + '><span class="l"><b>' + esc(o[1]) + '</b></span><span class="r">' + (o[0] === cur ? '✓' : '') + '</span></button>').join('') + '</div><button class="btn" id="chNo">Cancel</button>'); $('#chNo').onclick = closeSheet; $$('#sheetBody .item').forEach(b => { b.onclick = () => { closeSheet(); cb(b.dataset.v); }; }); }
  function ask(title, text, yes, cb) { sheet('<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="row"><button class="btn" id="akNo">Cancel</button><button class="btn bad" id="akOk">' + esc(yes) + '</button></div>'); $('#akNo').onclick = closeSheet; $('#akOk').onclick = cb; }

  /* ---------- screens ---------- */
  const svg = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const ICON = { today: svg('<circle cx="12" cy="12" r="9"/><polyline points="12,7 12,12 15.5,14"/>'), week: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'), drives: svg('<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>'), add: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'), settings: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>') };
  const h1 = '<h1>Who\'s Got <b>Who</b></h1>', logo = c => '<img' + (c ? ' class="' + c + '"' : '') + ' src="/icon.svg?v=' + APP.build + '" alt="">';
  function bar() {
    const n = M.waiting(), off = T.phoneOff(), a = TEST ? [TESTBAR] : [];
    if (WG.sync.state === 'off') a.push('No signal. ' + (n ? U.n(n, 'change') + ' waiting to send' : 'Showing the last copy'));
    if (off) a.push('This phone\'s clock is ' + T.mins(Math.abs(off)) + ' ' + (off < 0 ? 'behind' : 'ahead of') + ' Manitoba time. Update the phone\'s software to fix it.');
    return a.map(t => '<div class="sync">' + esc(t) + '</div>').join('');
  }
  const bodyHtml = () => (view === 'settings' ? settingsHtml() : view === 'help' ? WG.help.html() : bar() + (view === 'week' ? WG.days.week() : view === 'drives' ? WG.drives.html() : WG.days.today()));
  let drawn = '';
  function render(top) {
    if (top) WG.start.stale();
    const app = $('#app'), id = view + (view === 'settings' ? SG : ''), om = $('#main'), keep = !top && om && render.id === id ? om.scrollTop : 0;
    if (!st.key) { render.id = ''; drawn = ''; app.innerHTML = joinHtml(); return bindJoin(); }
    if (!st.me || !st.me.role) { drawn = ''; app.innerHTML = '<div class="main"><div class="logo">' + logo() + h1 + '<p role="status">' + (WG.sync.state === 'off' ? 'No signal. It opens by itself when you are back online.' : 'Getting the schedule…') + '</p></div></div>'; return; }
    const me = M.get(st.me.mem), tab = (v, t) => '<button class="tab" data-v="' + v + '" aria-current="' + (view === v) + '">' + ICON[v] + t + '</button>'; drawn = bodyHtml();
    app.innerHTML = '<div class="top">' + logo('tlogo') + h1 + (view === 'help' ? '' : '<button class="thelp" id="tHelp" aria-label="Help">?</button>') + (me ? '<button class="mebtn" id="tMe" aria-label="' + esc(me.n) + ', this phone">' + WG.avatar.av(me.n, M.color(me), me.look) + '</button>' : '') + '</div><div class="main" id="main">' + drawn + '</div><nav class="tabs" aria-label="Main">' + tab('today', 'Today') + tab('week', 'This week') + (parent() ? tab('add', 'Add') + tab('drives', 'Drives') : '') + tab('settings', 'Settings') + '</nav>';
    $$('.tab').forEach(b => { b.onclick = () => { const v = b.dataset.v; if (v === 'add') return WG.events.add(); SG = ''; sgTop = 0; WG.days.reset(); view = v; render(true); }; });
    if ($('#tHelp')) $('#tHelp').onclick = () => WG.help.open(view); if ($('#tMe')) $('#tMe').onclick = () => (parent() ? WG.people.person(st.me.mem) : go('settings'));
    if (view === 'settings') bindSettings(); else if (view === 'help') WG.help.mount(); else WG.days.bind($('#main'));
    $$('#main .big').forEach(e => fit(e)); render.id = id; if (keep) $('#main').scrollTop = keep;
  }
  /* draw again only when something on the screen is different, so nothing jumps or loses its place */
  function refresh() { if (WG.sync.state === 'ok') WG.drives.watch(); if (view === 'drives' && !parent()) view = 'today'; if (!st.key || !st.me || !st.me.role || !drawn) return render(); if (view === 'help') return; if (bodyHtml() !== drawn) render(); }
  function go(v, part) { view = v; SG = part || ''; render(true); }
  setInterval(() => { if (document.visibilityState === 'visible' && (view === 'today' || view === 'week' || view === 'drives')) refresh(); }, 15000);

  /* ---------- joining ---------- */
  const iosTab = () => /iPhone|iPad/.test(navigator.userAgent) && navigator.standalone === false;
  let anyway = false;
  function joinHtml() {
    const head = '<div class="main"><div class="logo">' + logo() + h1 + '<p>Who is where, and when to leave.</p></div>' + (TEST ? '<div class="sync">' + TESTBAR + '</div>' : '') + (st.note ? '<div class="sync" role="status">' + esc(st.note) + '</div>' : '');
    if (iosTab() && !anyway) return head + '<div class="card"><h2>First, put it on your Home Screen</h2><ol class="steps"><li>Tap Share in Safari (the square with an arrow). Can\'t see it? Tap <b>•••</b> first.</li><li>Tap <b>Add to Home Screen</b>.</li><li>Open Who\'s Got Who from there and type your email address, or a code from a parent.</li></ol><p class="dim sm">A code works once, so save it for the Home Screen app.</p></div><button class="btn" id="jnAny">Use it here in Safari instead</button></div>';
    const jm = mailed(); if (jm) return head + '<div class="card"><h2>Type the code</h2><p style="overflow-wrap:anywhere">If <b>' + esc(jm.a) + '</b> is in the family, a code is on its way. It can take a minute. Look in spam too.</p><label for="jmC">6-digit code</label><input class="field codein" id="jmC" inputmode="numeric" autocomplete="one-time-code" maxlength="8"><div id="jmNameBox" hidden><label for="jmName">Your first name</label><input class="field" id="jmName" maxlength="30" autocomplete="given-name"></div><div id="jmWho" hidden></div><div class="err" id="jmErr" role="alert"></div><button class="btn pri" id="jmGo">' + (pc() ? 'Connect this computer' : 'Connect this phone') + '</button><div class="row" style="margin-top:10px"><button class="btn" id="jmBack">Back</button><button class="btn" id="jmAgain">Send again</button></div><p class="dim sm">Nothing came? Ask a parent to add your address: Settings, Phones, Get in by email.</p></div></div>';
    return head + '<div class="card"><h2>Get in with your email</h2><label for="jmA" style="margin-top:0">Your email address</label><input class="field" id="jmA" type="email" inputmode="email" autocapitalize="off" autocorrect="off" autocomplete="email" spellcheck="false" maxlength="120" placeholder="you@example.com"><div class="err" id="jmErr" role="alert"></div><button class="btn pri" id="jmSend">Email me a code</button></div>' +
      '<div class="card"><h2>Or use a code from a parent</h2><label for="jnCode" style="margin-top:0">Your code</label><input class="field codein" id="jnCode" maxlength="24" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD-EFGH"><div id="jnNameBox" hidden><label for="jnName">Your first name</label><input class="field" id="jnName" maxlength="30" autocomplete="given-name"></div><div class="err" id="jnErr" role="alert"></div><button class="btn" id="jnGo">' + (pc() ? 'Connect this computer' : 'Connect this phone') + '</button>' + WG.face.button() + (pc() ? '<h2 style="margin-top:18px">Where do I get a code?</h2><ol class="steps"><li>Open Who\'s Got Who on a parent\'s phone.</li><li>Go to Settings, <b>Phones</b>, <b>Add a phone</b>.</li><li>Tap your own name, then type the code here.</li></ol><p class="dim sm">It works once. Only use a computer you trust.</p>' : '<p class="dim sm">A parent makes the code in Settings, Phones. It works once.</p>') + '</div></div>';
  }
  /* the address a code went to, kept so the page is still there after looking in the Mail app */
  const mailed = () => { const j = st.mailIn; if (j && Date.now() - j.at < 900000 && Date.now() >= j.at) return j; st.mailIn = null; return null; };
  function bindMailIn(enter) {
    const e = $('#jmErr'), say = t => { e.textContent = t; }, net = 'That needs a connection. Try again.', bad = 'Something went wrong. Try again.';
    const send = (a, b, after) => { b.disabled = true; say(''); WG.sync.post('in-code', { addr: a }).then(r => { b.disabled = false; if (!r.ok) return say(r.message || bad); st.mailIn = { a, at: Date.now() }; save(); after(); }, () => { b.disabled = false; say(net); }); };
    if ($('#jmSend')) { $('#jmSend').onclick = () => { const a = $('#jmA').value.trim(); if (!a) return say('Type your email address'); send(a, $('#jmSend'), () => { render(); if ($('#jmC')) $('#jmC').focus(); }); }; $('#jmA').onkeydown = k => { if (k.key === 'Enter') $('#jmSend').click(); }; return; }
    const a = mailed().a, go = $('#jmGo'), box = $('#jmNameBox');
    $('#jmBack').onclick = () => { st.mailIn = null; save(); render(); }; $('#jmAgain').onclick = () => send(a, $('#jmAgain'), () => toast('Sent again. Use the newest code.', 4000));
    const tryIt = who => {
      const code = $('#jmC').value.trim(), name = $('#jmName').value.trim(); if (!code) return say('Type the code from the email'); if (!box.hidden && !name) return say('Type your first name');
      go.disabled = true; say(''); WG.sync.post('in-ok', { addr: a, code, name, who, device: device() }).then(r => {
        go.disabled = false; if (r.error === 'name') { box.hidden = false; $('#jmName').focus(); return; }
        if (r.error === 'who') { const w = $('#jmWho'); w.hidden = false; w.innerHTML = '<div class="lb">Whose is this ' + (pc() ? 'computer' : 'phone') + '?</div><div class="chips">' + r.people.map(p => '<button data-jw="' + esc(p.mem) + '">' + esc(p.n) + '</button>').join('') + '</div>'; go.hidden = true; w.querySelectorAll('[data-jw]').forEach(b => { b.onclick = () => tryIt(b.dataset.jw); }); return; }
        if (!r.ok) { go.hidden = false; $('#jmWho').hidden = true; return say(r.message || bad); } enter(r);
      }, () => { go.disabled = false; say(net); });
    };
    go.onclick = () => tryIt(); $$('#jmC,#jmName').forEach(i => { i.onkeydown = k => { if (k.key === 'Enter') go.click(); }; });
  }
  function bindJoin() {
    if ($('#jnAny')) { $('#jnAny').onclick = () => { anyway = true; render(); }; return; }
    const enter = r => { st = fresh({ theme: st.theme, text: st.text, faceAsk: st.faceAsk, setup: 1, alerts: 0, key: r.key, me: r.me }); M.load(null); view = 'today'; save(); render(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return WG.sync.run().then(() => WG.face.offer(r)); };
    bindMailIn(enter); if (!$('#jnGo')) return; WG.face.bind(enter);
    const e = $('#jnErr'), b = $('#jnGo'), box = $('#jnNameBox');
    b.onclick = () => {
      const code = $('#jnCode').value.trim(), name = $('#jnName').value.trim(); if (!code) { e.textContent = 'Type your code'; return; } if (!box.hidden && !name) { e.textContent = 'Type your first name'; return; }
      b.disabled = true; e.textContent = '';
      WG.sync.post('join', { code, name, device: device() }).then(r => {
        b.disabled = false; if (r.error === 'name') { box.hidden = false; $('#jnName').focus(); e.textContent = ''; return; } if (!r.ok) { e.textContent = r.message || 'Something went wrong. Try again.'; return; }
        enter(r);
      }).catch(() => { b.disabled = false; e.textContent = 'That needs a connection. Try again.'; });
    };
    $$('#jnCode,#jnName').forEach(i => { i.onkeydown = k => { if (k.key === 'Enter') b.click(); }; });
  }
  /* take the family off this phone */
  function out(note) { st = fresh({ theme: st.theme, text: st.text, faceAsk: st.faceAsk, note: note || '' }); M.load(null); try { localStorage.removeItem(DATA); } catch (e) {} save(); closeSheet(); view = 'today'; SG = ''; render(true); }
  function leave() { const n = M.waiting(); ask('Disconnect this phone?', (n ? U.n(n, 'change') + ' not sent yet will be lost. ' : '') + 'The schedule comes off this phone. To come back you need ' + WG.face.NAME + ', if you turned it on, a code sent to your email, or a new code from a parent. If this is the only parent phone, add another one first.', 'Disconnect', () => { WG.sync.post('leave').catch(() => {}); WG.alerts.drop(); out(''); }); }

  /* ---------- settings: a short menu, each part on its own page ---------- */
  function settingsHtml() {
    const seg = (id, k, arr, cur) => '<div class="seg" id="' + id + '">' + arr.map(o => '<button data-' + k + '="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>').join('') + '</div>', P = parent(), W = WG.people;
    const parts = (P ? [['people', '👪', 'Family', 'Names, colours, looks, sports', W.familyHtml()], ['places', '📍', 'Places', 'Rinks and gyms, with drive times', W.placesHtml()], ['packs', '🎒', 'Packing lists', 'What to bring for each sport', WG.drives.listsHtml()], ['cals', '📅', 'Calendars', 'Team apps and league schedules', WG.cal.html()], ['mail', '✉️', 'Emails and my calendar', 'Daily plan, week ahead, private link', WG.mail.html()], ['sports', '⏰', 'Arrive early', 'How long before the start', W.sportsHtml()], ['phones', '📱', 'Phones', 'Add or remove a phone', W.phonesHtml()]] : []).concat([
      ['alerts', '🔔', 'Phone alerts', P ? 'Time to leave, moved, nobody driving' : 'Time to leave, and what moved', WG.alerts.html()],
      ['face', '🔐', WG.face.TITLE, 'Connect again without a code', WG.face.html()],
      ['look', '🎨', 'Look and text size', 'Light or dark, larger text', '<div class="card"><h2>Look</h2>' + seg('themeSeg', 't', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], st.theme) + '<p class="dim sm">Auto follows the phone.</p></div><div class="card"><h2>Text size</h2>' + seg('textSeg', 'tx', [['', 'Normal'], ['l', 'Large'], ['xl', 'Largest']], st.text || '') + '<p class="dim sm">For this phone only.</p></div>']],
      P ? [['bin', '🗑️', 'Recently deleted', 'Put an event back', SG === 'bin' ? WG.bin.html() : ''], ['backup', '💾', 'Backup', 'Save or restore a file', '<div class="card"><h2>Backup</h2><p class="dim sm">The schedule is kept online and on every phone. A file is an extra copy. It has names, places and times in it, so keep it private. Calendar links and email addresses are not in it.</p><div class="list"><button class="item" id="sFile"><span class="l"><b>Save a backup file</b><small>' + (st.lastBackup ? 'Last saved ' + T.short(T.wall(st.lastBackup).d) : 'Not saved yet') + '</small></span><span class="r">›</span></button><button class="item" id="sRs"><span class="l"><b>Restore from a file</b><small>Puts back what is in the file. Newer events stay.</small></span><span class="r">›</span></button></div><input type="file" id="sRsF" accept=".json,application/json" hidden></div>']] : [],
      [['app', '⚙️', 'App', 'Version ' + esc(APP.label) + ', updates, help, problems', '<div class="card"><h2>App</h2><div class="list"><div class="item"><span class="l"><b>Version</b><small id="verLine">' + esc(APP.label) + ' (' + esc(APP.build) + ')</small></span></div><button class="item" id="sUpd"><span class="l"><b>Check for updates</b><small id="updSmall" role="status">Looks for a newer version</small></span></button><button class="item" id="sRep"><span class="l"><b>Report a problem</b><small>Your version and phone type are added for you</small></span></button><button class="item" id="sHelp"><span class="l"><b>Help and FAQ</b><small>Answers you can search, with or without signal</small></span><span class="r">›</span></button></div></div>']]);
    if (!SG) return '<div class="card"><div class="list sgl">' + parts.map(p => '<button class="item" data-sgo="' + p[0] + '"><span class="sgic" aria-hidden="true">' + p[1] + '</span><span class="l"><b>' + p[2] + '</b><small>' + p[3] + '</small></span><span class="r">›</span></button>').join('') + '</div></div><button class="btn bad" id="sOut">Disconnect this phone</button>';
    const p = parts.find(x => x[0] === SG); if (!p) { SG = ''; return settingsHtml(); }
    return '<button class="btn" id="sgBack" style="margin-bottom:12px">‹ Settings</button>' + p[4];
  }
  function bindSettings() {
    const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
    $$('[data-sgo]').forEach(b => { b.onclick = () => { sgTop = $('#main').scrollTop; go('settings', b.dataset.sgo); }; }); on('sgBack', () => { go('settings'); $('#main').scrollTop = sgTop; }); on('sOut', leave);
    $$('#themeSeg button').forEach(b => { b.onclick = () => { st.theme = b.dataset.t; save(); applyTheme(); render(); }; }); $$('#textSeg button').forEach(b => { b.onclick = () => { st.text = b.dataset.tx; save(); applyTheme(); render(); }; });
    WG.bin.bind(); on('sFile', fileBackup); on('sRs', () => $('#sRsF').click()); if ($('#sRsF')) $('#sRsF').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(restore, () => toast('Could not read that file')); };
    on('sUpd', checkButton); on('sRep', reportSheet); on('sHelp', () => WG.help.open('settings'));
    if (SG === 'face') WG.face.load(); if (SG === 'alerts') WG.alerts.load();
    if (parent()) { WG.people.bind(); WG.cal.bind(); if (SG === 'phones') WG.people.phones(); if (SG === 'mail') WG.mail.load(); }
  }

  /* ---------- backup ---------- */
  const snapshot = () => ({ app: 'whosgotwho', build: APP.build, at: Date.now(), data: M.dump() });
  function fileBackup() {
    const name = 'whos-got-who-backup-' + T.today() + '.json', file = new File([JSON.stringify(snapshot())], name, { type: 'application/json' }), did = () => { st.lastBackup = Date.now(); save(); render(); };
    if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).then(did, () => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); did(); toast('Backup saved');
  }
  function restore(text) {
    let b; try { b = JSON.parse(text); } catch (e) {} if (!b || b.app !== 'whosgotwho' || !b.data || typeof b.data !== 'object') return toast('That is not a Who\'s Got Who backup');
    /* a family moving to a new site: the person using this phone was made again by joining, under another id. In the file they become this one, so nobody is there twice. */
    const nm = o => String((o && o.n) || '').trim().toLowerCase(), I = M.get(st.me.mem), old = !b.data[st.me.mem] && I && Object.keys(b.data).filter(i => /^m_[A-Za-z0-9]{1,24}$/.test(i) && !M.get(i) && !(b.data[i] || {})._del && nm(b.data[i]) === nm(I)); if (old && old.length === 1) b.data = JSON.parse(JSON.stringify(b.data).split(old[0]).join(st.me.mem));
    const ids = Object.keys(b.data).filter(i => /^[mpeonsdikj]_[A-Za-z0-9]{1,24}(_\d{8}_[a-z])?$/.test(i) && b.data[i] && typeof b.data[i] === 'object'), n = k => ids.filter(i => i[0] === k).length, w = T.wall(Math.abs(+b.at) < 8e12 ? +b.at : 0);
    sheet('<h3>Restore this backup?</h3><p>From ' + T.short(w.d) + ' at ' + T.clock(w.t) + ': ' + U.n(n('m'), 'person', 'people') + ', ' + U.n(n('p'), 'place') + ' and ' + U.n(n('e'), 'event') + ', with drivers and packing.</p><p class="dim">Those go back to how they were, on every phone. Anything added since stays.</p><div class="row"><button class="btn" id="rsNo">Cancel</button><button class="btn pri" id="rsOk">Restore</button></div>');
    $('#rsNo').onclick = closeSheet; $('#rsOk').onclick = () => { ids.forEach(i => { const o = Object.assign({}, b.data[i], { _del: false }); if (i === st.me.mem) o.role = 'parent'; M.put(i, o); }); closeSheet(); render(); toast('Restored'); };
  }

  /* ---------- report a problem ---------- */
  const pc = () => /^(Mac|Windows|Browser)$/.test(device());
  function device() { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Macintosh/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Browser'; }
  const reportInfo = () => [['Build', APP.label + ' (' + APP.build + ')'], ['Device', (device() + ' ' + (navigator.userAgent.match(/(?:OS|Android) ([\d_.]+)/) || ['', ''])[1].replace(/_/g, '.')).trim()], ['Mode', navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'home-screen app' : 'browser'], ['Screen', screen.width + 'x' + screen.height + ', window ' + innerWidth + 'x' + innerHeight], ['Page', view + (SG ? ' ' + SG : '')], ['Online', navigator.onLine ? 'yes' : 'no'], ['Phone type', parent() ? 'parent' : 'kid'], ['Counts', M.all('m').length + ' people, ' + M.all('p').length + ' places, ' + M.all('e').length + ' events, ' + M.waiting() + ' waiting'], ['Time', new Date().toString()], ['User agent', navigator.userAgent]];
  function reportUrl(what, exp) {
    const clean = t => String(t || '').replace(/\s*[\r\n]+\s*/g, ' / ').trim().slice(0, 1000);
    return 'mailto:' + (st.support || '') + '?subject=' + encodeURIComponent('Who\'s Got Who problem (' + APP.build + ')') + '&body=' + encodeURIComponent('1) What happened: ' + clean(what) + '\r\n\r\n2) What I expected: ' + clean(exp) + '\r\n\r\n- Details for the fix (please leave) -\r\n' + reportInfo().map(p => '\u2022 ' + p[0] + ': ' + p[1]).join('\r\n'));
  }
  function reportSheet() {
    sheet('<h3>Report a problem</h3><label for="rpA">What happened?</label><textarea class="field" id="rpA" maxlength="1000" placeholder="I moved a practice and the leave time did not change."></textarea><label for="rpB">What did you expect?</label><textarea class="field" id="rpB" maxlength="1000" placeholder="The leave time to move too."></textarea><p class="dim sm">Your email app opens with this filled in, plus your version and phone type. Tap Send there. No names, places or events are included.</p><div class="row"><button class="btn" id="rpNo">Cancel</button><button class="btn pri" id="rpGo">Open email</button></div>', { form: false, x: closeSheet });
    $('#rpNo').onclick = closeSheet; $('#rpGo').onclick = () => { const u = reportUrl($('#rpA').value, $('#rpB').value); closeSheet(); location.href = u; setTimeout(() => toast('If no email opened, write to ' + st.support, 5000), 1200); };
    setTimeout(() => { const a = $('#rpA'); if (a) a.focus(); }, 50);
  }

  /* ---------- updates: the server says which build is current ---------- */
  const liveBuild = () => fetch('/api/health?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('http'); return r.json(); }).then(j => WhatsNew.now(j.build));
  function applyUpdate(build) {
    st.updTo = build; save(); let gone = false; const go = () => { if (gone) return; gone = true; caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('whosgotwho-') === 0).map(k => caches.delete(k)))).catch(() => {}).then(() => location.reload()); };
    if (!('serviceWorker' in navigator)) return go(); setTimeout(go, 4000); navigator.serviceWorker.getRegistration().then(reg => (reg ? reg.update().catch(() => {}) : 0)).then(go, go);
  }
  function checkButton() {
    const s = t => { const e = $('#updSmall'); if (e) e.textContent = t; }; s('Checking…'); if (!navigator.onLine) return s('Check for updates needs a connection');
    liveBuild().then(b => { if (!b) return s('Could not check right now'); if (b === APP.build) return s('You have the latest version (' + b + ')'); s('Updating to ' + b + '…'); applyUpdate(b); }).catch(() => s('Could not check right now'));
  }
  /* the banner makes room for itself above the top bar, so it never covers a button */
  if (window.ResizeObserver) new ResizeObserver(() => { const h = $('#banner').offsetHeight; document.documentElement.style.setProperty('--bh', h ? h + 8 + 'px' : '0px'); }).observe($('#banner'));
  let lastQuiet = 0;
  function quietUpdateCheck() { if (Date.now() - lastQuiet < 8000 || !navigator.onLine) return; lastQuiet = Date.now(); liveBuild().then(async b => { if (!b || b === APP.build || st.updSeen === b) return; const ls = await WhatsNew.get(b); if (st.updSeen === b) return; st.updSeen = b; save(); $('#bannerTx').textContent = 'A new version is ready' + (ls.length ? '' : ' (' + b + ')'); WhatsNew.banner($('#banner'), $('#bannerTx'), ls); $('#banner').style.display = 'flex'; $('#bannerGo').onclick = () => applyUpdate(b); }).catch(() => {}); }
  function afterReload() {
    const told = WhatsNew.after(); if (!st.updTo) return; const want = st.updTo;
    if (APP.build === want) { st.updTo = null; st.updSeen = null; st.updTries = 0; save(); return told ? 0 : toast('Updated to ' + APP.build, 3500); }
    /* the site can lag a few seconds: try once more, then give up */
    const n = (st.updTries || 0) + 1; if (n > 1) { st.updTo = null; st.updTries = 0; return save(); } st.updTries = n; save(); setTimeout(() => applyUpdate(want), 8000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { refresh(); quietUpdateCheck(); } });
  addEventListener('online', quietUpdateCheck);
  if ('serviceWorker' in navigator) { navigator.serviceWorker.addEventListener('controllerchange', quietUpdateCheck); addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }); }
  setTimeout(quietUpdateCheck, 2500);

  WG.app = { st: () => st, save, parent, device, toast, sheet, closeSheet, choose, ask, render, refresh, go, out, leave, view: () => view };
  render(); afterReload(); if (st.key) WG.sync.run().then(WG.alerts.start);
  window.__WG = { APP, WG, st: () => st, render, reportInfo, reportUrl, liveBuild, checkButton, quietUpdateCheck, snapshot, restore, sheetX, go };
})();
