/* Connect with Face ID, Touch ID, a fingerprint or Windows Hello (a passkey), copied from CrankPulse passkey.js (read only original).
   The device keeps the key and does the check; the server only gets a public key and a signed answer. Codes always keep working. */
(function () {
  const WG = window.WG, T = WG.t, esc = WG.u.esc, A = () => WG.app, $ = s => document.querySelector(s);
  const ua = navigator.userAgent, ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const NAME = ipad ? 'Face ID or Touch ID' : /iPhone/.test(ua) ? 'Face ID' : /Macintosh/.test(ua) ? 'Touch ID' : /Windows/.test(ua) ? 'Windows Hello' : 'your fingerprint or face', TITLE = NAME[0].toUpperCase() + NAME.slice(1);
  const b64 = buf => { let s = ''; new Uint8Array(buf).forEach(c => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), day = ms => T.short(T.wall(ms).d);
  /* only where this device itself can check a face, a finger or its passcode */
  let can = null, L = null, whose = '';
  const ready = () => can || (can = (async () => { try { return !!(window.PublicKeyCredential && navigator.credentials && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } })());
  const post = (op, o) => WG.sync.post(op, o).then(r => { if (!r.ok) throw Object.assign(new Error('server'), { say: r.message || 'Something went wrong. Try again.' }); return r; }, () => { throw Object.assign(new Error('net'), { say: 'That needs a connection. Try again.' }); });
  /* what to say about trouble; null: the person stopped it, or the face did not match */
  const why = e => (e && e.say) || (e && e.name === 'InvalidStateError' ? 'It is already on for this device.' : e && /^(NotAllowed|Abort)Error$/.test(e.name) ? null : 'This browser could not do it. A code always works.');

  async function signIn() {
    const o = await post('face-go'), c = await navigator.credentials.get({ publicKey: { challenge: unb(o.challenge), rpId: o.rpId, userVerification: 'required', timeout: 120000 } }), r = c.response;
    return post('face-in', { id: b64(c.rawId), cdj: b64(r.clientDataJSON), ad: b64(r.authenticatorData), sig: b64(r.signature), uh: r.userHandle ? b64(r.userHandle) : '', device: A().device() });
  }
  async function turnOn() {
    const o = await post('face-start'), c = await navigator.credentials.create({ publicKey: { challenge: unb(o.challenge), rp: { id: o.rpId, name: 'Who\'s Got Who' }, user: { id: unb(o.uh), name: o.name, displayName: o.name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], excludeCredentials: o.have.map(id => ({ type: 'public-key', id: unb(id) })),
      authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, attestation: 'none', timeout: 120000 } });
    return post('face-add', { id: b64(c.rawId), cdj: b64(c.response.clientDataJSON), ao: b64(c.response.attestationObject), name: A().device() });
  }

  /* ---------- the first page ---------- */
  const button = () => '<button class="btn" id="jnFace" hidden style="margin-top:10px">Use ' + NAME + '</button>';
  function bind(done) {
    const b = $('#jnFace'), e = $('#jnErr'); if (!b) return; ready().then(ok => { if (ok) b.hidden = false; });
    b.onclick = () => { b.disabled = true; e.textContent = ''; signIn().then(done, x => { b.disabled = false; e.textContent = why(x) || 'Not connected. If you have not turned this on yet, use a code first.'; }); };
  }

  /* ---------- once, after joining with a code ---------- */
  function offer(r) {
    const st = A().st(), me = r.me.mem; if (r.face !== false || st.faceAsk === me) return;
    ready().then(ok => {
      if (!ok || !st.key || A().st() !== st || $('#sheet').style.display === 'flex') return; st.faceAsk = me; A().save(); $('#toast').style.display = 'none';
      A().sheet('<h3>Use ' + NAME + ' next time?</h3><p>Then you can connect again without a code, also after you delete the app or sign in on another of your own devices.</p><p class="dim sm">The check happens on your device. This app never sees your face or finger. Turn it on only on a device that is yours.</p><div class="err" id="shErr" role="alert"></div><div class="row"><button class="btn" id="fcNo">Not now</button><button class="btn pri" id="fcYes">Turn it on</button></div>');
      $('#fcNo').onclick = A().closeSheet; $('#fcYes').onclick = () => { const b = $('#fcYes'); b.disabled = true; $('#shErr').textContent = ''; turnOn().then(q => { L = q.list; A().closeSheet(); A().toast('On. Next time, use ' + NAME, 4000); }, x => { b.disabled = false; if ($('#shErr')) $('#shErr').textContent = why(x) || 'Not turned on'; }); };
    });
  }

  /* ---------- Settings ---------- */
  const body = ok => '<div class="card"><h2>' + TITLE + '</h2><p>' + (L.length ? 'On for you. You can connect again without a code.' : 'Connect again without a code, also after you delete the app or sign in on another of your own devices.') + '</p>' +
    (L.length ? '<div class="list" style="margin:8px 0">' + L.map(p => '<button class="item" data-fc="' + esc(p.id) + '"><span class="l"><b>' + esc(p.name) + '</b><small>Added ' + day(p.at) + (p.last ? ', used ' + day(p.last) : '') + '</small></span><span class="r">Remove</span></button>').join('') + '</div>' : '') +
    '<div class="err" id="fcErr" role="alert"></div>' + (ok ? '<button class="btn' + (L.length ? '' : ' pri') + '" id="fcOn">Turn on for this device</button>' : '<p class="dim">This browser or device cannot do it.</p>') + '<p class="dim sm">On Apple devices, one covers all your devices that share the same saved passwords. Codes from a parent keep working.</p></div>';
  const html = () => { const me = A().st().me; if (!me || whose !== me.mem) { L = null; whose = me ? me.mem : ''; } return '<div id="fcBox"><p class="none">Loading…</p></div>'; };
  async function load() {
    const say = t => { if ($('#fcErr')) $('#fcErr').textContent = t; }, draw = ok => {
      const x = $('#fcBox'); if (!x) return; x.innerHTML = body(ok); const b = $('#fcOn'); if (b) b.onclick = () => { b.disabled = true; say(''); turnOn().then(r => { L = r.list; draw(ok); A().toast('On. Next time, use ' + NAME, 4000); }, e => { b.disabled = false; say(why(e) || 'Not turned on'); }); };
      x.querySelectorAll('[data-fc]').forEach(q => { q.onclick = () => A().ask('Turn this off?', 'You then need a code from a parent to connect again. Phones that are connected now stay connected.', 'Turn off', () => { A().closeSheet(); post('face-del', { id: q.dataset.fc }).then(r => { L = r.list; draw(ok); A().toast('Turned off'); }, e => say(why(e))); }); });
    };
    const ok = await ready(); if (L) draw(ok);
    try { const r = await post('face-list'), same = L && WG.u.same(L, r.list); L = r.list; if (!same) draw(ok); } catch (e) { if (!L && $('#fcBox')) { $('#fcBox').innerHTML = '<div class="card"><h2>' + TITLE + '</h2><p class="dim">This page needs a connection.</p><button class="btn" id="fcTry">Try again</button></div>'; $('#fcTry').onclick = load; } }
  }
  WG.face = { NAME, TITLE, button, bind, offer, html, load };
})();
