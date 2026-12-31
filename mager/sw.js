// Tampilkan salinan tersimpan dulu, perbarui diam-diam di belakang. Tanpa internet pun tetap terbuka.
const CACHE = 'mager-gerak-1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async c => {
    const old = await c.match(key);
    const fresh = fetch(e.request).then(async r => { if (r.ok) await c.put(key, r.clone()); return r; });
    if (!old) return fresh;
    e.waitUntil(fresh.catch(() => { }));
    return old;
  }));
});
