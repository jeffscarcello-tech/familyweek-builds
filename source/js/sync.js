/* Keeps this phone and the server in step: sends waiting edits, then takes what is new. Checks every 10 seconds while the app
   is on screen, slower after errors, and right away when signal or the app comes back. */
(function () {
  const WG = window.WG, M = WG.m; let timer, busy = null, wait = 10000, again = false;
  const S = WG.sync = { state: 'ok', run, soon, post };
  function post(op, body) {
    const st = WG.app.st(), c = new AbortController(), t = setTimeout(() => c.abort(), /^cal-/.test(op) ? 45000 : 20000);
    return fetch('/api/' + op, { method: 'POST', cache: 'no-store', signal: c.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, st.key ? { 'X-WG-Key': st.key } : {}), body: JSON.stringify(body || {}) })
      .then(r => r.json().then(j => { j._ = r.status; return j; })).finally(() => clearTimeout(t));
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(run, ms == null ? 300 : ms); }
  async function round() {
    const st = WG.app.st(), key = st.key; let more = true, news = false;
    for (let i = 0; more && i < 200; i++) {
      const list = M.outbox(300), r = await post('sync', { since: st.since || 0, changes: list });
      if (st.key !== key) return news;   // disconnected meanwhile
      if (r.error === 'removed' || r.error === 'key') { WG.app.out('This phone was disconnected. Ask a parent for a new code.'); return false; }
      if (!r.ok) throw new Error(r.error || 'server');
      M.clock(r.now); st.syncAt = r.now; const was = st.me && st.me.role; st.me = r.me; st.support = r.support;
      if (was && was !== r.me.role) { st.since = 0; M.sent(list); M.take([], true); news = true; continue; }   // moved between parent and kid: start clean
      M.sent(list); M.take(r.rows, r.full); st.since = r.top; if (r.rows.length || r.full || list.length) news = true;
      more = r.more || M.waiting() > 0;
    }
    return news;
  }
  function run() {
    clearTimeout(timer); const st = WG.app.st(); if (!st.key) return Promise.resolve(); if (busy) { again = true; return busy; }
    const was = S.state;
    busy = round().then(news => { S.state = 'ok'; wait = 10000;  if (st.key) WG.app.save(); if (news || was !== 'ok') WG.app.refresh(); })
      .catch(() => { S.state = 'off'; wait = Math.min(60000, wait * 1.6); if (was !== 'off') WG.app.refresh(); })
      .then(() => { busy = null; if (again) { again = false; soon(50); } else if (document.visibilityState === 'visible') soon(M.waiting() && S.state === 'ok' ? 300 : wait); });
    return busy;
  }
  WG.changed = () => { WG.app.save(); soon(250); };
  addEventListener('online', () => { wait = 10000; soon(100); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wait = 10000; soon(50); } });
})();
