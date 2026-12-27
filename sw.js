const V = 'absen-v10-1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && (r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith(fetch(r).then((x) => { const c = x.clone(); caches.open(V).then((ch) => ch.put('./index.html', c)); return x; }).catch(() => caches.match('./index.html').then((m) => m || caches.match('./'))));
    return;
  }
  if (u.origin === location.origin) { e.respondWith(caches.match(r, { ignoreSearch: true }).then((m) => m || fetch(r).then((x) => { const c = x.clone(); caches.open(V).then((ch) => ch.put(r, c)); return x; }))); return; }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.host)) {
    e.respondWith(caches.open(V).then((c) => c.match(r).then((m) => { const f = fetch(r).then((x) => { c.put(r, x.clone()); return x; }).catch(() => m); return m || f; })));
  }
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { if (l.length) return l[0].focus(); return self.clients.openWindow('./'); }));
});
