/* Dates and times. Events keep Winnipeg wall-clock time ("2027-01-09", "18:00"), so 6:00 pm stays 6:00 pm through the clock
   change. Exact moments (ms) are worked out only for leave-by times and countdowns. */
(function (root) {
  const WG = root.WG = root.WG || {};
  const pad = n => (n < 10 ? '0' : '') + n;
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* Manitoba stopped changing its clocks: since November 1, 2026 it stays 5 hours behind UTC all year (Manitoba Standard Time,
     gov.mb.ca/timechange). The rule is kept here, not read from the phone, because an iPhone without the newest iOS still has the
     old one and would be an hour off. If the rule ever changes, add a line: [from this moment, minutes from UTC]. */
  const RULES = root.__wgRules || [[0, -300]];
  const utc = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  function offset(ms) { let o = RULES[0][1]; RULES.forEach(r => { if (ms >= r[0]) o = r[1]; }); return o * 60000; }
  /* a moment -> Winnipeg wall clock */
  function wall(ms) { const s = new Date(ms + offset(ms)).toISOString(); return { d: s.slice(0, 10), t: s.slice(11, 16) }; }
  const T = WG.t = {
    DAY, MON, wall,
    now: () => (root.__wgNow ? root.__wgNow() : Date.now()),
    today: () => wall(T.now()).d,
    /* a phone set to Winnipeg whose own clock is off (its iOS does not know the new rule): how many minutes */
    phoneOff() { try { if (Intl.DateTimeFormat().resolvedOptions().timeZone !== 'America/Winnipeg') return 0; } catch (e) { return 0; } return -new Date().getTimezoneOffset() - offset(Date.now()) / 60000; },
    /* Winnipeg wall clock -> a moment. A time skipped by the clock change lands just after it. */
    at(d, t) { const g = utc(d) + (+t.slice(0, 2) * 60 + +t.slice(3, 5)) * 60000; let ms = g - offset(g - offset(g)); if (wall(ms).t !== t) ms = g - Math.min(offset(g - 864e5), offset(g + 864e5)); return ms; },
    add: (d, n) => iso(utc(d) + n * 864e5),
    diff: (a, b) => Math.round((utc(b) - utc(a)) / 864e5),       // days from a to b
    dow: d => (new Date(utc(d)).getUTCDay() + 6) % 7,            // 0 = Monday
    monday: d => T.add(d, -T.dow(d)),
    ok: d => /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(utc(d)) && iso(utc(d)) === d,
    okT: t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || ''),
    clock(t) { if (!t) return ''; const h = +t.slice(0, 2); return (h % 12 || 12) + ':' + t.slice(3, 5) + (h < 12 ? ' am' : ' pm'); },
    name: d => DAY[(T.dow(d) + 1) % 7],
    short: d => T.name(d).slice(0, 3) + ' ' + MON[+d.slice(5, 7) - 1] + ' ' + +d.slice(8, 10),      // Sat Jan 9
    md: d => MON[+d.slice(5, 7) - 1] + ' ' + +d.slice(8, 10),
    /* Today, Tomorrow, then the day name, then the date */
    rel(d) { const n = T.diff(T.today(), d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 && n < 7 ? T.name(d) : T.short(d); },
    /* minutes -> "45 min", "1 hour", "1 hour 5 min" */
    mins(m) { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), x = m % 60; return h ? h + (h === 1 ? ' hour' : ' hours') + (x ? ' ' + x + ' min' : '') : x + ' min'; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
