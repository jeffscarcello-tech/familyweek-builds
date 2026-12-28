// parts copied from CrankPulse sw.js (read only original)
// Who's Got Who service worker, build __BUILD__
const CACHE = 'whosgotwho-__BUILD__';
const CORE = ['/', '/manifest.webmanifest?v=__BUILD__', '/icon.svg?v=__BUILD__', '/icon-192.png?v=__BUILD__', '/apple-touch-icon.png?v=__BUILD__'];
const fill = c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(fill).then(() => self.skipWaiting())); });
/* on activate: drop old copies and refill this one (Update now may have cleared it mid-install) */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => caches.open(CACHE)).then(c => c.keys().then(k => (k.length ? 0 : fill(c)))).then(() => self.clients.claim())); });
/* phone alerts. Every one that arrives must be shown, or the phone turns alerts off. */
self.addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(m.t || 'Who\'s Got Who', { body: m.b || 'Open the app to see what is new.', tag: m.k || 'wg', icon: '/icon-192.png', data: { e: m.e || '' } })); });
/* a tap opens the app on that event */
self.addEventListener('notificationclick', e => { e.notification.close(); const k = (e.notification.data || {}).e || ''; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l[0]; if (!c) return self.clients.openWindow('/' + (k ? '#event=' + encodeURIComponent(k) : '')); c.postMessage({ event: k }); return c.focus ? c.focus() : 0; })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || /^\/(admin|cal\/|off\/)/.test(u.pathname)) return;
  /* this build's own copy, so the app opens with no signal; new builds arrive through the update check */
  const key = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key).then(hit => hit || fetch(e.request))));
});
