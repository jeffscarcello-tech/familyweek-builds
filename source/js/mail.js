/* Settings, Emails and my calendar: this parent's own address and email times, and a private link for the phone's own calendar.
   The address is kept online, never in the family's records, so it is on no other phone and in no backup. */
(function () {
  const WG = window.WG, T = WG.t, U = WG.u, esc = U.esc, $ = s => document.querySelector(s), A = () => WG.app, OFF = 'That needs a connection. Try again.';
  /* the day's plan comes that morning, or the evening before: a time after noon means the evening before */
  const two = n => (n < 10 ? '0' : '') + n, range = (a, b) => { const l = []; for (let q = a * 4; q <= b * 4; q++) l.push(two(Math.floor(q / 4)) + ':' + two(q % 4 * 15)); return l; }, eve = () => R.t >= '12', plan = () => (eve() ? 'Evening' : 'Morning') + ' plan at';
  let R = null, whose = '';
  const at = ms => { const w = T.wall(ms), r = T.rel(w.d); return (/^(Today|Yesterday)$/.test(r) ? r.toLowerCase() : T.short(w.d)) + ' at ' + T.clock(w.t); };
  const err = t => { const e = $('#mlErr'); if (e) e.textContent = t; };
  /* one request, with its button waiting and any trouble in plain words */
  function ask(op, body, btn) { err(''); if (btn) btn.disabled = true; return WG.sync.post(op, body).then(r => { if (btn) btn.disabled = false; if (r.ok) return r; err(r.message || 'Something went wrong. Try again.'); return null; }, () => { if (btn) btn.disabled = false; err(OFF); return null; }); }
  const keep = r => { R = r; const b = $('#mlBox'); if (b) { b.innerHTML = body(); hook(); } };

  const item = (id, t, s, go) => (go ? '<button class="item" id="' + id + '">' : '<div class="item">') + '<span class="l"><b>' + t + '</b><small>' + s + '</small></span>' + (go ? '<span class="r">›</span></button>' : '</div>');
  function mail() {
    if (!R.addr) return '<div class="card"><h2>Emails</h2><p>Get the day\'s plan by email: who is where, when to leave and who is driving. On Sundays you also get the week ahead.</p><p class="dim sm">Example: “Today: 3 events, first leaves at 4:55 pm”</p><button class="btn pri" id="mlAdd">Set up my emails</button></div>';
    return '<div class="card"><h2>Emails</h2><p style="overflow-wrap:anywhere">To <b>' + esc(R.addr) + '</b></p><div class="seg"><button data-ml="1" aria-pressed="' + R.on + '">On</button><button data-ml="0" aria-pressed="' + !R.on + '">Off</button></div>' +
      (R.on ? '<label>The day\'s plan comes</label><div class="seg"><button data-mw="21:00" aria-pressed="' + eve() + '">Evening before</button><button data-mw="06:30" aria-pressed="' + !eve() + '">That morning</button></div><div class="list" style="margin:8px 0">' + item('mlTime', plan() + ' ' + T.clock(R.t), eve() ? 'When the next day has something on' : 'On days with something on', true) + item('', 'Week ahead', 'Sundays at 7:00 pm') + '</div><p class="dim sm">' + (eve() ? 'Changes made after the email are in the app.' : 'If someone leaves before the morning email, that plan comes at 8:00 pm the night before instead.') + '</p>' : '<p class="dim">Nothing is sent to you.</p>') +
      (R.bad ? '<p class="drv bad sm">⚠️ An email could not be sent ' + esc(at(R.bad)) + '</p>' : R.last ? '<p class="dim sm">Last sent ' + esc(at(R.last)) + '</p>' : '') + '<div class="row"><button class="btn" id="mlCh">New address</button><button class="btn" id="mlNow">Send one now</button></div></div>';
  }
  const cal = () => '<div class="card"><h2>My calendar link</h2><p>See everyone\'s events in the calendar on your phone.</p>' + (R.feed ? '<p class="dim sm">Made ' + esc(at(R.feed.made)) + '. ' + (R.feed.used ? 'Last read ' + esc(at(R.feed.used)) + '.' : 'Not read by a calendar yet.') + '</p><div class="row"><button class="btn bad" id="fdDel">Cancel link</button><button class="btn" id="fdNew">Replace link</button></div>' : '<p class="dim sm">It is a private link. Anyone who has it can see where the kids will be.</p><button class="btn" id="fdAdd">Make my link</button>') + '</div>';
  const body = () => mail() + '<div class="err" id="mlErr" role="alert"></div>' + cal();
  const html = () => { const me = A().st().me; if (!me || whose !== me.mem) { R = null; whose = me ? me.mem : ''; } return '<div id="mlBox">' + (R ? body() : '<p class="none">Loading…</p>') + '</div>'; };

  function hook() {
    const on = (id, f) => { const b = $('#' + id); if (b) b.onclick = () => f(b); };
    on('mlAdd', address); on('mlCh', address);
    document.querySelectorAll('[data-ml]').forEach(b => { b.onclick = () => ask('mail-set', { on: b.dataset.ml === '1' }, b).then(r => { if (r) keep(r); }); });
    document.querySelectorAll('[data-mw]').forEach(b => { b.onclick = () => { if (b.getAttribute('aria-pressed') !== 'true') ask('mail-set', { t: b.dataset.mw }, b).then(r => { if (r) { keep(r); A().toast('Saved'); } }); }; });
    on('mlTime', () => A().choose(plan(), (eve() ? range(17, 22) : range(5, 11.75)).map(t => [t, T.clock(t)]), R.t, t => ask('mail-set', { t }).then(r => { if (r) { keep(r); A().toast('Saved'); } })));
    on('mlNow', b => ask('mail-now', {}, b).then(r => { if (r) A().toast('Sent. Look in your inbox, and in spam.'); }));
    on('fdAdd', b => make(b)); on('fdNew', () => A().ask('Replace your link?', 'The old link stops working at once. You add the new one to your calendar again.', 'Replace', () => make($('#akOk'))));
    on('fdDel', () => A().ask('Cancel your link?', 'It stops working at once. A calendar that already has the events may keep them until you remove it there.', 'Cancel link', () => { A().closeSheet(); ask('feed-del').then(r => { if (r) { keep(r); A().toast('Link cancelled'); } }); }));
  }
  /* what is on the server now. The page is drawn from the last answer meanwhile. */
  function load() {
    if (!$('#mlBox')) return; if (R) hook();
    WG.sync.post('mail-get').then(r => { if (!r.ok) throw 0; if (!U.same(Object.assign({}, R, { _: 0 }), Object.assign({}, r, { _: 0 }))) keep(r); }).catch(() => { if (!R && $('#mlBox')) $('#mlBox').innerHTML = '<div class="card"><h2>Emails and my calendar</h2><p class="dim">This page needs a connection.</p><button class="btn" id="mlTry">Try again</button></div>'; if ($('#mlTry')) $('#mlTry').onclick = load; });
  }

  /* ---------- the address, checked with a code so the family's plans never go to a mistyped one ---------- */
  function address() {
    A().sheet('<h3>' + (R.addr ? 'Change address' : 'Your email address') + '</h3><label>Email<input class="field" id="mlA" type="email" inputmode="email" autocapitalize="off" autocorrect="off" autocomplete="email" spellcheck="false" maxlength="120" placeholder="you@example.com"></label><p class="dim sm">We send a code first, to be sure the address is yours. Other phones never see it.</p><div class="err" id="shErr" role="alert"></div><div class="row"><button class="btn" id="mlNo">Cancel</button><button class="btn pri" id="mlSend">Send code</button></div>' + (R.addr ? '<button class="btn bad" id="mlDel" style="margin-top:14px">Remove my address</button>' : ''), { x: A().closeSheet });
    $('#mlNo').onclick = A().closeSheet; $('#mlSend').onclick = () => { const a = $('#mlA').value.trim(); if (!a) { $('#shErr').textContent = 'Type your email address first'; return; } inSheet('mail-code', { addr: a }, $('#mlSend')).then(r => { if (r) code(a); }); };
    if ($('#mlDel')) $('#mlDel').onclick = () => inSheet('mail-del', {}, $('#mlDel')).then(r => { if (r) { A().closeSheet(); keep(r); A().toast('Address removed. No more emails.'); } });
  }
  const inSheet = (op, b, btn) => { const e = $('#shErr'); e.textContent = ''; btn.disabled = true; return WG.sync.post(op, b).then(r => { btn.disabled = false; if (r.ok) return r; e.textContent = r.message || 'Something went wrong. Try again.'; return null; }, () => { btn.disabled = false; e.textContent = OFF; return null; }); };
  function code(a) {
    A().sheet('<h3>Type the code</h3><p style="overflow-wrap:anywhere">We sent it to <b>' + esc(a) + '</b>. It can take a minute. Look in spam too.</p><label>6-digit code<input class="field" id="mlC" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label><div class="err" id="shErr" role="alert"></div><div class="row"><button class="btn" id="mlBack">Back</button><button class="btn pri" id="mlOk">Turn on emails</button></div>', { x: A().closeSheet });
    $('#mlBack').onclick = address; $('#mlOk').onclick = () => { const c = $('#mlC').value.trim(); if (!c) { $('#shErr').textContent = 'Type the code from the email'; return; } inSheet('mail-ok', { code: c }, $('#mlOk')).then(r => { if (r) { A().closeSheet(); keep(r); A().toast('Emails are on'); } }); };
  }

  /* ---------- the calendar link, shown once ---------- */
  function make(btn) { btn.disabled = true; WG.sync.post('feed-make').then(r => { if (!r.ok) throw 0; show(r.url); load(); }).catch(() => { btn.disabled = false; A().closeSheet(); err(OFF); }); }
  function show(url) {
    A().sheet('<h3>Your calendar link</h3><p><b>Anyone with this link can see where the kids will be. Don\'t share it.</b></p><a class="btn pri" id="fdOpen" href="' + esc(url.replace(/^https?:/, 'webcal:')) + '">Add to iPhone Calendar</a><button class="btn" id="fdCopy" style="margin-top:10px">Copy the link</button><p class="dim sm">On an iPhone, tap the first button, then Subscribe. For Google Calendar, copy the link and add it on a computer under “From URL”.</p><p class="dim sm">This is the only time the link is shown. If you lose it, replace it. Calendars look for changes when they like, sometimes hours later, so on game day look in this app.</p><button class="btn" id="fdOk">Done</button>', { x: A().closeSheet });
    $('#fdOk').onclick = A().closeSheet; $('#fdCopy').onclick = () => { const no = () => A().toast('Could not copy it. Use the first button, or replace the link and try again.'); try { navigator.clipboard.writeText(url).then(() => A().toast('Copied'), no); } catch (e) { no(); } };
  }
  WG.mail = { html, load };
})();
