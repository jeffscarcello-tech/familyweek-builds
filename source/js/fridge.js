/* A week on one page, for the fridge: made into a PDF on the phone and handed to its share menu (Print, Files, Mail). window.print() does nothing in many Home Screen apps. */
(function () {
  const WG = window.WG, M = WG.m, T = WG.t, U = WG.u, D = WG.duty, A = () => WG.app, $ = s => document.querySelector(s);

  /* ---------- a small PDF writer: Letter, Helvetica, text, boxes and lines ---------- */
  const W = [[278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]];
  const base = c => c.normalize('NFD')[0], SWAP = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2212': '-', '\u2026': '...', '\u00a0': ' ', '\u0141': 'L', '\u0142': 'l', '\u0152': 'OE', '\u0153': 'oe', '\u2022': '\u00b7' };
  /* what Helvetica can show. Other accents lose the accent, emoji go. */
  const clean = t => [...String(t).normalize('NFC')].map(c => { const v = SWAP[c] || c, n = v.charCodeAt(0); if (c.length > 1) return ''; return v.length === 1 && (n > 255 || (n > 126 && n < 160)) ? (base(c).charCodeAt(0) < 127 ? base(c) : '') : v === '\n' ? ' ' : n < 32 ? '' : v; }).join('').replace(/ +/g, ' ').trim();
  const wide = (t, size, b) => [...t].reduce((s, c) => { const n = (c.charCodeAt(0) > 126 ? base(c) : c).charCodeAt(0) - 32; return s + (W[b ? 1 : 0][n] || 611); }, 0) * size / 1000;
  function wrap(t, size, b, max) {
    const out = []; let line = '';
    clean(t).split(' ').forEach(w => { while (wide(w, size, b) > max && w.length > 1) { let i = w.length; while (i > 1 && wide(w.slice(0, i), size, b) > max) i--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, i)); w = w.slice(i); } const n = line ? line + ' ' + w : w; if (line && wide(n, size, b) > max) { out.push(line); line = w; } else line = n; });
    if (line) out.push(line); return out;
  }
  const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '), f = n => (Math.round(n * 100) / 100).toString();
  /* pages: lists of drawing commands, y counted from the top */
  function pdf(pages, title) {
    const hex = t => '<' + [...t].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('') + '>', objs = [], n = pages.length;
    objs.push('<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Count ' + n + ' /Kids [' + pages.map((_, i) => 6 + i * 2 + ' 0 R').join(' ') + '] >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', '<< /Title ' + hex(clean(title)) + ' >>');
    pages.forEach((p, i) => { const s = p.map(c => (c.t != null ? 'BT /F' + (c.b ? 2 : 1) + ' ' + f(c.size) + ' Tf ' + rgb(c.c || '#1c1410') + ' rg ' + f(c.x) + ' ' + f(792 - c.y) + ' Td ' + hex(c.t) + ' Tj ET' : rgb(c.c) + ' rg ' + f(c.x) + ' ' + f(792 - c.y - c.h) + ' ' + f(c.w) + ' ' + f(c.h) + ' re f')).join('\n');
      objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + i * 2) + ' 0 R >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream'); });
    let out = '%PDF-1.4\n'; const at = objs.map((o, i) => { const p = out.length; out += i + 1 + ' 0 obj\n' + o + '\nendobj\n'; return p; }), x = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + x + '\n%%EOF\n'; return Uint8Array.from(out, c => c.charCodeAt(0));
  }

  /* ---------- what is on the page: one shape for the preview and the PDF ---------- */
  function rows(a, ids, notes) {
    return Array.from({ length: 7 }, (_, i) => T.add(a, i)).map(d => ({ d, l: M.on(d).filter(x => !x.x && (!ids || x.who.some(m => ids.indexOf(m) >= 0))).map(x => {
      const t = M.times(x), p = x.p && M.get(x.p), aw = M.away(x), q = aw ? '' : D.need(x), w = aw ? null : D.words(x), o = { bar: x.who.map(m => M.get(m)).filter(Boolean).map(m => M.color(m)), name: WG.days.names(x) + ': ' + M.title(x), lab: '', time: '', sub: [], drv: '', blank: '' };
      if (x.all) o.time = 'All day'; else if (x.tbd) o.time = 'Time TBD'; else if (aw) { o.lab = 'From'; o.time = T.clock(x.s); if (x.e) o.sub.push('Until ' + T.clock(x.e)); } else if (t.leave != null && t.drive > 0) { o.lab = 'Leave'; o.time = WG.days.leaveText(x, t.leave); } else { o.lab = 'Starts'; o.time = T.clock(x.s); }
      if (x.all && x.end > x.d) o.sub.push(T.short(x.d) + ' to ' + T.short(x.end)); if (o.lab === 'Leave') o.sub.push((t.early ? 'Be there ' + T.clock(T.wall(t.arrive).t) + ', starts ' : 'Starts ') + T.clock(x.s)); else if (!aw && x.s && t.early) o.sub.push('Be there ' + T.clock(T.wall(t.arrive).t));
      if (p) o.sub.push(p.n); if (D.kin(x)) o.sub.push(D.kin(x)); if (D.jobT(x)) o.sub.push(D.jobT(x)); if (notes && x.note) o.sub.push('Note: ' + x.note);
      if (q === 'both') o.blank = 'Driver'; else { if (w && w.ic === '🚗') o.drv = w.t; if (q) o.blank = q === 'home' ? 'Home' : 'There'; } return o; }) }));
  }
  const head = a => T.md(a) + ' to ' + T.md(T.add(a, 6)), stamp = () => { const w = T.wall(T.now()); return 'Made ' + T.short(w.d) + ', ' + T.clock(w.t) + '. Times can change, so check the app.'; };
  /* as large as fits on one page, down to a size that can still be read across a kitchen counter. A very full week runs on to more pages. */
  function lay(a, days, s) {
    const L = 36, R = 576, TOP = 78, BOT = 752, tx = L + 10, mx = L + 10 + 84 * Math.max(s, .8), dw = 140, dx = R - dw, pages = [], INK = '#1c1410', DIM = '#5c4a3e'; let p, y;
    const page = () => { p = []; pages.push(p); p.push({ x: L, y: 34, w: 24, h: 24, c: '#b93a0a' }, { t: '?', x: L + 6.5, y: 53, size: 20, b: 1, c: '#ffffff' }, { t: "Who's Got Who", x: L + 32, y: 45, size: 11, b: 1, c: DIM }, { t: clean(head(a)), x: L + 32, y: 60, size: 15, b: 1, c: INK }); const st = clean(stamp()); p.push({ t: st, x: R - wide(st, 8, 0), y: 772, size: 8, c: DIM }); y = TOP; };
    const dayHead = (d, more, none) => { p.push({ x: L, y, w: R - L, h: 17 * s, c: '#f6e3c6' }, { t: T.name(d) + ', ' + T.md(d) + (more ? ', continued' : ''), x: L + 6, y: y + 12.4 * s, size: 11.5 * s, b: 1, c: INK }); if (none) p.push({ t: 'Nothing on', x: R - 6 - wide('Nothing on', 10 * s, 0), y: y + 12.2 * s, size: 10 * s, c: DIM }); y += 17 * s; };
    page();
    days.forEach(o => {
      const cells = o.l.map(r => { const nm = wrap(r.name, 11.5 * s, 1, dx - mx - 10), sb = r.sub.reduce((l, t) => l.concat(wrap(t, 9.5 * s, 0, dx - mx - 10)), []), dv = r.drv ? wrap(r.drv, 10 * s, 0, dw - 4) : []; return { r, nm, sb, dv, h: Math.max(nm.length * 13.5 * s + sb.length * 11.5 * s, (r.lab ? 24 : 14) * s, dv.length * 12 * s + (r.blank ? 18 * s : 0)) + 7 * s }; });
      if (y + 17 * s + (cells[0] ? cells[0].h : 0) > BOT) page(); dayHead(o.d, false, !cells.length);
      cells.forEach((c, i) => {
        if (y + c.h > BOT) { page(); dayHead(o.d, true); } else if (i) p.push({ x: L, y, w: R - L, h: .5, c: '#d9c7b0' });
        const bh = (c.h - 5 * s) / Math.max(1, c.r.bar.length), y0 = y + 3.5 * s; c.r.bar.forEach((k, j) => p.push({ x: L, y: y + 2.5 * s + j * bh, w: 5, h: bh, c: k }));
        if (c.r.lab) p.push({ t: c.r.lab, x: tx, y: y0 + 7.5 * s, size: 8 * s, c: DIM }); const ts = Math.min(13 * s, 13 * s * (mx - tx - 6) / wide(clean(c.r.time), 13 * s, 1)); p.push({ t: clean(c.r.time), x: tx, y: y0 + (c.r.lab ? 20 : 10) * s, size: ts, b: 1, c: INK });
        c.nm.forEach((t, j) => p.push({ t, x: mx, y: y0 + 9.5 * s + j * 13.5 * s, size: 11.5 * s, b: 1, c: INK })); c.sb.forEach((t, j) => p.push({ t, x: mx, y: y0 + 9 * s + c.nm.length * 13.5 * s + j * 11.5 * s - 1.5 * s, size: 9.5 * s, c: DIM })); c.dv.forEach((t, j) => p.push({ t, x: dx, y: y0 + 9 * s + j * 12 * s, size: 10 * s, c: INK }));
        if (c.r.blank) { const by = y0 + (9 + 4 + c.dv.length * 12) * s, t = c.r.blank + ':', w = wide(t, 10 * s, 0) + 5; p.push({ t, x: dx, y: by, size: 10 * s, c: DIM }, { x: dx + w, y: by + 1, w: dw - w, h: .8, c: DIM }); } y += c.h;
      }); y += 5 * s;
    }); return pages;
  }
  function make(a, ids, notes) { const days = rows(a, ids, notes); let s = 1.25, p = lay(a, days, s); while (p.length > 1 && s > .72) { s -= .05; p = lay(a, days, s); } if (p.length > 1) p = lay(a, days, .9); p.forEach((q, i) => { if (p.length > 1) q.push({ t: 'Page ' + (i + 1) + ' of ' + p.length, x: 36, y: 772, size: 8, c: '#5c4a3e' }); }); return pdf(p, "Who's Got Who, " + head(a)); }
  const seen = (a, ids, notes) => '<div class="fgh"><b>' + head(a) + '</b></div>' + rows(a, ids, notes).map(o => '<div class="fgd"><b>' + T.name(o.d) + ', ' + T.md(o.d) + '</b>' + (o.l.length ? '' : '<span>Nothing on</span>') + '</div>' + o.l.map(r => '<div class="fgr" style="--c:' + (r.bar.length > 1 ? 'linear-gradient(' + r.bar.map((k, i) => k + ' ' + i * 100 / r.bar.length + '% ' + (i + 1) * 100 / r.bar.length + '%').join(',') + ')' : r.bar[0] || '#999') + '"><span class="fgt">' + (r.lab ? '<small>' + r.lab + '</small>' : '') + '<b>' + r.time + '</b></span><span class="l"><b>' + U.esc(r.name) + '</b>' + r.sub.map(t => '<small>' + U.esc(t) + '</small>').join('') + (r.drv ? '<small>' + U.esc(r.drv) + '</small>' : '') + (r.blank ? '<small>' + r.blank + ': <i></i></small>' : '') + '</span></div>').join('')).join('') + '<div class="fgs">' + stamp() + '</div>';

  function open(a) {
    const on = new Set(M.between(a, T.add(a, 6)).filter(x => !x.x).reduce((l, x) => l.concat(x.who), [])), all = M.people().filter(m => on.has(m.id)), one = WG.days.who(); let ids = all.length > 1 && all.some(m => m.id === one) ? [one] : null, notes = true;
    A().sheet('<h3>Print this week</h3>' + (all.length > 1 ? '<div class="lb" style="margin-top:0">For</div><div class="chips g2" id="fgW">' + all.map(m => '<button data-fgw="' + m.id + '" aria-pressed="' + (!ids || ids.indexOf(m.id) >= 0) + '">' + U.esc(m.n) + '</button>').join('') + '</div>' : '') +
      '<div class="lb">Notes</div><div class="seg" id="fgN"><button aria-pressed="true">With notes</button><button aria-pressed="false">Without</button></div><p class="dim sm">It shows where the kids will be and when nobody is home, so hang it where only people you trust see it.</p><div class="row">' + (matchMedia('(hover:hover) and (pointer:fine)').matches ? '<button class="btn" id="fgD">Print</button>' : '') + '<button class="btn pri" id="fgS">Save as PDF</button></div><p class="dim sm" style="margin-top:10px">Then pick Print, Save to Files or Mail from your phone\'s menu.</p><div class="fg" id="fgP"></div>', { x: A().closeSheet });
    const draw = () => { $('#fgP').innerHTML = seen(a, ids, notes); }, bs = [...document.querySelectorAll('[data-fgw]')], isOn = b => b.getAttribute('aria-pressed') === 'true'; draw();
    bs.forEach(b => { b.onclick = () => { if (isOn(b) && bs.filter(isOn).length === 1) return A().toast('Pick at least one person'); b.setAttribute('aria-pressed', String(!isOn(b))); const l = bs.filter(isOn).map(x => x.dataset.fgw); ids = l.length === bs.length ? null : l; draw(); }; });
    document.querySelectorAll('#fgN button').forEach((b, i, l) => { b.onclick = () => { notes = !i; l.forEach((c, j) => c.setAttribute('aria-pressed', String(i === j))); draw(); }; });
    /* made and handed over inside the tap: a phone refuses to share after any wait */
    $('#fgS').onclick = () => { const name = 'Whos-Got-Who-' + a + '.pdf', file = new File([make(a, ids, notes)], name, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).then(() => {}, e => { if (e && e.name !== 'AbortError') save(file, name); }); save(file, name); };
    if ($('#fgD')) $('#fgD').onclick = () => { try { window.print(); } catch (e) { A().toast('Use Save as PDF'); } };
  }
  const save = (file, name) => { const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = name; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 2000); A().toast('PDF saved'); };
  const btn = a => (A().parent() ? '<button class="btn" id="fgGo" data-d="' + a + '" style="margin-top:16px">Print this week</button>' : ''), bind = () => { const b = $('#fgGo'); if (b) b.onclick = () => open(b.dataset.d); };
  WG.fridge = { btn, bind, open, make, wide };
})();
