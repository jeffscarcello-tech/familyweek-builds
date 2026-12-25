/* Find: one box over everything on this phone, a year back and a year ahead. Every word typed has to start a word of the event. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, A = () => WG.app, $ = s => document.querySelector(s), YEAR = 366, STEP = 20;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const pair = (l, k) => (l.find(o => o[0] === k) || ['', ''])[1];
  const day = d => T.name(d) + ' ' + MONTHS[+d.slice(5, 7) - 1] + ' ' + +d.slice(8, 10) + ' ' + d.slice(0, 4);
  function words(x) {
    const p = x.p && M.get(x.p);
    return ' ' + plain([M.title(x), WG.days.names(x), p ? p.n + ' ' + (p.a || '') : '', x.sp === 'other' ? '' : pair(M.SPORTS, x.sp), M.away(x) ? 'away' : x.kd === 'other' ? '' : pair(M.KINDS, x.kd), x.note, x.x ? 'called off' : '', day(x.d), x.end > x.d ? day(x.end) : ''].join(' ')) + ' ';
  }
  /* { next: soonest first, past: latest first } */
  function look(q) {
    const w = plain(q).split(' ').filter(Boolean), d = T.today(); if (!w.length) return null;
    const l = M.between(T.add(d, -YEAR), T.add(d, YEAR)).filter(x => { const h = words(x); return w.every(k => h.indexOf(' ' + k) >= 0); }).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)), old = x => (x.x ? x.end < d : M.over(x));
    return { next: l.filter(x => !old(x)), past: l.filter(old).reverse() };
  }
  let last = '';
  const when = x => T.short(x.d) + (x.d.slice(0, 4) !== T.today().slice(0, 4) ? ', ' + x.d.slice(0, 4) : '') + (x.all ? (x.end > x.d ? ' to ' + T.short(x.end) : '') : x.tbd ? ', time TBD' : ', ' + T.clock(x.s)) + (x.x ? ', called off' : '');
  const row = x => { const p = x.p && M.get(x.p); return '<button class="item" data-fd="' + U.esc(x.key) + '"><span class="l"><b>' + U.esc(M.title(x)) + '</b><small>' + U.esc(when(x)).replace(/ (am|pm)\b/g, '&nbsp;$1') + '</small><small>' + U.esc([WG.days.names(x)].concat(p ? [p.n] : []).join(' · ')) + '</small></span><span class="r" aria-hidden="true">›</span></button>'; };
  function open() {
    const many = { next: STEP, past: STEP }; A().sheet('<h3>Find an event</h3><label for="fdQ">Team, place, person or month</label><input class="field" id="fdQ" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="Jets" value="' + U.esc(last) + '"><p class="dim sm" id="fdN" role="status"></p><div id="fdR"></div>', { x: A().closeSheet });
    const q = $('#fdQ');
    const part = (r, k, t) => (r[k].length ? '<div class="lb">' + t + '</div><div class="list flat">' + r[k].slice(0, many[k]).map(row).join('') + '</div>' + (r[k].length > many[k] ? '<button class="btn" data-fm="' + k + '" style="margin-top:10px">Show more</button>' : '') : '');
    const draw = () => {
      last = q.value; const r = look(last), n = r && r.next.length + r.past.length;
      $('#fdN').textContent = !r ? 'Looks a year back and a year ahead. More words narrow it down, like “hockey January”.' : n ? (r.next.length ? U.n(r.next.length, 'event') + ' coming up' : 'Nothing coming up') + (r.past.length ? ', ' + r.past.length + ' earlier' : '') : 'Nothing found. Try fewer words or just the start of one.';
      $('#fdR').innerHTML = r ? part(r, 'next', 'Coming up') + part(r, 'past', 'Earlier') : '';
      document.querySelectorAll('[data-fd]').forEach(b => { b.onclick = () => WG.events.detail(b.dataset.fd); });
      document.querySelectorAll('[data-fm]').forEach(b => { b.onclick = () => { const k = b.dataset.fm, i = many[k]; many[k] += STEP; draw(); const l = r[k][i], f = l && [...document.querySelectorAll('[data-fd]')].find(e => e.dataset.fd === l.key); if (f) f.focus({ preventScroll: true }); }; });
    };
    q.oninput = () => { many.next = many.past = STEP; draw(); }; q.onkeydown = e => { if (e.key === 'Enter') q.blur(); };
    draw(); q.focus({ preventScroll: true }); q.select();
  }
  const btn = () => '<button class="btn" id="fdGo" aria-label="Find an event"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg></button>';
  const bind = () => { const b = $('#fdGo'); if (b) b.onclick = open; };
  WG.find = { btn, bind, open, look, reset: () => { last = ''; } };
})();
