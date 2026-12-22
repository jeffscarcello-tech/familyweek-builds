/* Small helpers shared by every screen. */
(function (root) {
  const WG = root.WG = root.WG || {};
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  WG.u = {
    esc: t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    n: (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's'),
    rid() { let s = ''; crypto.getRandomValues(new Uint8Array(14)).forEach(x => { s += ABC[x % 62]; }); return s; },
    /* "Ann", "Ann and Bo", "Ann, Bo and Cy" */
    list: a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1],
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    copy: o => JSON.parse(JSON.stringify(o))
  };
})(typeof window !== 'undefined' ? window : globalThis);
