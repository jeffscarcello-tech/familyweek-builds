/* copied from CrankPulse build.mjs (read only original) */
// Builds dist/app.json + dist/build.txt for the auto-updater.  Run: node source/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { workerCode } from './worker.mjs'; import { whatsNew } from './whatsnew.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const here = path.dirname(fileURLToPath(import.meta.url)), out = process.env.WG_OUT || path.join(here, '..', 'dist'); fs.mkdirSync(out, { recursive: true });
const v = JSON.parse(fs.readFileSync(path.join(here, 'version.json'), 'utf8')), build = process.env.WG_BUILD || v.build, label = v.label;   // the override is for tests only
if (!/^[A-Za-z0-9._-]{3,40}$/.test(build)) throw new Error('bad build name'); if (/['"]/.test(label)) throw new Error('no quotes in label');
const news = whatsNew(here, build, 'wgw_lastbuild', !!process.env.WG_BUILD);   // the lines at Update now (news.json)
const sub = t => t.replaceAll('__BUILD__', build).replaceAll('__LABEL__', label), read = f => fs.readFileSync(path.join(here, f), 'utf8');
const MODULES = ['util', 'time', 'model', 'duty', 'chg', 'sync', 'avatar', 'people', 'events', 'start', 'days', 'drives', 'tally', 'roads', 'send', 'find', 'fridge', 'along', 'run', 'jobs', 'paste', 'alerts', 'bin', 'cal', 'mail', 'face', 'help', 'app'];
/* text size (Settings, Look): sizes up to 26px grow with --ts, which is 1 unless Large or Largest is chosen */
const grow = t => t.replace(/font-size:(\d+(?:\.\d+)?)px/g, (m, n) => (+n <= 26 ? 'font-size:calc(' + n + 'px*var(--ts,1))' : m)).replace(/font-size:min\((\d+)px,([\d.]+)vw\)/g, 'font-size:min($1px,$2vw)');
const js = grow(MODULES.map(m => read('js/' + m + '.js')).join('\n')); if (/<\/script/i.test(js)) throw new Error('script end tag inside js'); new Function(js);
const html = sub(grow(read('index.html')).replace('/*__JS__*/', () => js)).replace('</head>', () => news.head + '</head>'), sw = sub(read('sw.js')) + news.sw, svg = read('icon.svg'); if (/__BUILD__|__LABEL__/.test(html + sw)) throw new Error('placeholder left');
const browser = await pw.chromium.launch();
async function png(size, square) { const s = square ? svg.replace(/ rx="112"/, '') : svg, pg = await browser.newPage({ viewport: { width: size, height: size } }); await pg.setContent(`<body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px">${s.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div>`); const b = await pg.screenshot({ omitBackground: !square, clip: { x: 0, y: 0, width: size, height: size } }); await pg.close(); return b.toString('base64'); }
const manifest = JSON.stringify({ name: "Who's Got Who", short_name: "Who's Got Who", start_url: '/', scope: '/', display: 'standalone', background_color: '#fff3dc', theme_color: '#fff3dc', icons: [{ src: `/icon-192.png?v=${build}`, sizes: '192x192', type: 'image/png' }, { src: `/icon-512.png?v=${build}`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] });
const app = { app: 'whosgotwho', build, label, html, sw, manifest, icon_svg: svg, i192: await png(192), i512: await png(512, true), apple: await png(180, true), files: {}, worker: workerCode() };   // the Worker's own code rides along so it can be taken from the database, checked by hash and put in place. It is never served.
await browser.close();
/* plain ASCII only: the updater stores 50,000-character parts, and an emoji cut in half would make its read-back check fail */
const ascii = JSON.stringify(app).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); if (JSON.stringify(JSON.parse(ascii)) !== JSON.stringify(app)) throw new Error('escape check failed');
fs.writeFileSync(path.join(out, 'app.json'), ascii); fs.writeFileSync(path.join(out, 'build.txt'), build + '\n'); console.log('built', build, label, ascii.length, 'bytes');
