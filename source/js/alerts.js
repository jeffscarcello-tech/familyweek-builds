/* Settings, Phone alerts: turned on by each person for their own phone. The server decides what is due and sends it (workers/alert.js). */
(function () {
  const WG = window.WG, U = WG.u, T = WG.t, M = WG.m, esc = U.esc, A = () => WG.app, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], OFF = 'That needs a connection. Try again.';
  const LEADS = [5, 10, 15, 30, 45, 60]; let R = null, whose = '';
  const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, ios = () => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const home = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, denied = () => can() && Notification.permission === 'denied';
  const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), sameKey = (k, pub) => { try { const a = new Uint8Array(k), b = raw(pub); return a.length === b.length && a.every((x, i) => x === b[i]); } catch (e) { return true; } };
  const reg = () => Promise.race([navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 10000))]);
  const sw = (id, t, s, on) => '<button class="item" role="switch" aria-checked="' + !!on + '" data-nt="' + id + '"><span class="l"><b>' + t + '</b><small>' + s + '</small></span><span class="r">' + (on ? 'On' : 'Off') + '</span></button>';
  const at = ms => { const w = T.wall(ms), r = T.rel(w.d); return (/^(Today|Yesterday)$/.test(r) ? r.toLowerCase() : T.short(w.d)) + ' at ' + T.clock(w.t); };
  function body() {
    const P = A().parent(), what = P ? 'when it is time to leave, when something moves, when nobody is driving, and when the kids are picked up' : 'when it is time to leave, when something of yours moves, and when someone is on the way to get you';
    const card = t => '<div class="card"><h2>Phone alerts</h2><p>Your phone tells you ' + what + '.</p>' + t + '</div>';
    if (!can()) return card(ios() && !home() ? '<p><b>First, put the app on your Home Screen.</b> An iPhone only allows alerts from there.</p><ol class="steps"><li>Tap Share in Safari (the square with an arrow).</li><li>Tap <b>Add to Home Screen</b>.</li><li>Open Who\'s Got Who from there and come back to this page.</li></ol>' : ios() ? '<p><b>This needs iOS 16.4 or newer.</b> On the phone, open Settings, General, Software Update.</p>' : '<p><b>This browser has no alerts.</b> Try it on your phone.</p>');
    if (denied()) return card('<p class="drv bad">Alerts are blocked for this app.</p><p>' + (ios() ? 'On the phone, open Settings, Notifications, Who\'s Got Who, and turn on <b>Allow Notifications</b>.' : 'Open this site\'s settings in the browser and allow notifications.') + ' Then come back here.</p><button class="btn" id="ntTry">Check again</button>');
    if (!R.on || !R.here) return card('<p class="dim sm">Example: “Leave at 4:55 pm: Alex, Hockey practice”</p><button class="btn pri" id="ntOn">Turn on alerts</button><p class="dim sm">Only for this phone. Your phone asks if that is OK. Alerts can show on a locked screen, with first names and places.</p>') + '<div class="err" id="ntErr" role="alert"></div>';
    const c = R.cfg; return '<div class="card"><h2>Phone alerts</h2><p>On for this phone.</p>' + (R.bad ? '<p class="drv bad sm">⚠️ An alert could not be sent ' + esc(at(R.bad)) + '</p>' : '') + '<div class="list">' + sw('leave', 'Time to leave', P ? 'Drives and events that are yours' : 'Your events', c.leave) + sw('moved', 'Something moved', 'New time or place, called off, taken off', c.moved) + (P ? sw('nobody', 'Nobody is driving', '7:00 pm the evening before, and 2 hours before leaving', c.nobody) : '') + sw('got', 'On my way, got them', P ? 'When someone else taps it' : 'When someone is coming to get you', c.got) + '</div></div>' +
      (c.leave ? '<div class="card"><h2>Time to leave</h2><div class="list"><button class="item" id="ntLead"><span class="l"><b>How long before</b><small>' + T.mins(c.lead) + '</small></span><span class="r">›</span></button></div>' + (P ? '<label>Tell me about</label><div class="seg"><button data-na="0" aria-pressed="' + !c.all + '">My drives</button><button data-na="1" aria-pressed="' + !!c.all + '">Everyone\'s</button></div><p class="dim sm">My drives also has events you are in, and ones with no driver yet.</p>' : '') + '</div>' : '') +
      '<div class="err" id="ntErr" role="alert"></div><div class="row"><button class="btn bad" id="ntOff">Turn off</button><button class="btn" id="ntTest">Send a test</button></div><p class="dim sm">Between 10:00 pm and 7:00 am, news about later days waits until morning.</p>';
  }
  const err = t => { const e = $('#ntErr'); if (e) e.textContent = t; };
  const keep = r => { if (r) R = Object.assign({}, r, { here: r.here != null ? r.here : R ? R.here : false }); const b = $('#ntBox'); if (b) { b.innerHTML = body(); hook(); } };
  const html = () => { const me = A().st().me; if (!me || whose !== me.mem) { R = null; whose = me ? me.mem : ''; } return '<div id="ntBox">' + (!can() || denied() || R ? body() : '<p class="none">Loading…</p>') + '</div>'; };
  function ask(op, b, btn) { err(''); if (btn) btn.disabled = true; return WG.sync.post(op, b).then(r => { if (btn) btn.disabled = false; if (r.ok) return r; err(r.message || 'Something went wrong. Try again.'); return null; }, () => { if (btn) btn.disabled = false; err(OFF); return null; }); }
  const local = () => reg().then(r => r.pushManager.getSubscription());
  /* this phone's private address for alerts, made with the site's key. An old one made with another key is dropped first. */
  async function sign(pub) { const r = await reg(); let s = await r.pushManager.getSubscription(); if (s && s.options && s.options.applicationServerKey && !sameKey(s.options.applicationServerKey, pub)) { await s.unsubscribe(); s = null; } return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(pub) }); }
  function hook() {
    const on = (id, f) => { const b = $('#' + id); if (b) b.onclick = () => f(b); };
    on('ntTry', () => { keep(); load(); });
    /* the phone's own question must come straight from the tap */
    on('ntOn', b => { err(''); b.disabled = true; Promise.resolve(Notification.requestPermission()).then(async p => {
      if (p !== 'granted') { b.disabled = false; if (denied()) return keep(); return err('Alerts stay off until you tap Allow.'); }
      const s = await sign(R.pub), r = await ask('alert-on', { sub: s.toJSON() }, b); if (r) { A().st().alerts = 1; A().save(); keep(Object.assign(r, { here: true })); A().toast('Alerts are on'); }
    }).catch(() => { b.disabled = false; err(navigator.onLine ? 'The phone could not turn on alerts. Try again.' : OFF); }); });
    $$('[data-nt]').forEach(b => { b.onclick = () => ask('alert-set', { cfg: { [b.dataset.nt]: b.getAttribute('aria-checked') !== 'true' } }, b).then(r => { if (r) { keep(r); const n = $('[data-nt="' + b.dataset.nt + '"]'); if (n) n.focus({ preventScroll: true }); } }); });
    $$('[data-na]').forEach(b => { b.onclick = () => ask('alert-set', { cfg: { all: b.dataset.na === '1' } }, b).then(r => { if (r) keep(r); }); });
    on('ntLead', () => A().choose('How long before leaving', LEADS.map(n => [String(n), T.mins(n)]), String(R.cfg.lead), v => ask('alert-set', { cfg: { lead: +v } }).then(r => { if (r) keep(r); })));
    on('ntTest', b => ask('alert-test', {}, b).then(r => { if (r) { keep(r); A().toast('Sent. It should show in a few seconds.'); } else load(); }));
    on('ntOff', b => ask('alert-off', {}, b).then(r => { if (r) { A().st().alerts = 0; A().save(); drop(); keep(Object.assign(r, { here: false })); A().toast('Alerts are off on this phone'); } }));
  }
  const drop = () => { if (can() && Notification.permission === 'granted') local().then(s => s && s.unsubscribe()).catch(() => {}); };
  function load() {
    if (!$('#ntBox')) return; if (!can() || denied()) return hook(); if (R) hook();
    Promise.all([WG.sync.post('alert-get'), local().catch(() => null)]).then(([r, s]) => { if (!r.ok) { if (!r.message) throw 0; const b = $('#ntBox'); if (b) b.innerHTML = '<div class="card"><h2>Phone alerts</h2><p class="dim">' + esc(r.message) + '</p></div>'; return; } r.here = !!s && Notification.permission === 'granted' && sameKey(s.options && s.options.applicationServerKey, r.pub); if (!R || !U.same(Object.assign({}, R, { _: 0 }), Object.assign({}, r, { _: 0 }))) keep(r); })
      .catch(() => { const b = $('#ntBox'); if (R || !b) return; b.innerHTML = '<div class="card"><h2>Phone alerts</h2><p class="dim">This page needs a connection.</p><button class="btn" id="ntGet">Try again</button></div>'; $('#ntGet').onclick = load; });
  }
  /* once per opening, when alerts were on here: a phone sometimes gets a new address for alerts, so tell the server again */
  function start() {
    open(); const st = A().st(); if (!st.key || !st.alerts || !can() || Notification.permission !== 'granted') return;
    WG.sync.post('alert-get').then(async r => { if (!r.ok) return; const s = await sign(r.pub), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16); if (!r.on || r.ep !== h) await WG.sync.post('alert-on', { sub: s.toJSON() }); }).catch(() => {});
  }
  /* a tapped alert opens its event */
  function show(k) { const x = k && A().st().key && M.find(k); if (x) { A().closeSheet(); if (A().view() !== 'today') A().go('today'); WG.events.detail(x.key); } }
  function open() { const m = /^#event=([\w%-]+)/.exec(location.hash); if (!m) return; history.replaceState(null, '', '/'); try { show(decodeURIComponent(m[1])); } catch (e) {} }
  /* an open form is never thrown away */
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const k = e.data && e.data.event; if (typeof k !== 'string' || !k) return; const go = () => { if ($('#sheet').style.display !== 'flex') show(k); }; WG.sync.run().then(go, go); });
  WG.alerts = { html, load, start, drop };
})();
