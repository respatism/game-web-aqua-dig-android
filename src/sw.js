// 'reload' melewati cache HTTP: tanpa itu GitHub Pages (max-age 10 menit) bisa menyimpan berkas lama sebagai versi baru.
// Cache lebih dulu supaya game bisa dibuka tanpa internet. Versi diisi oleh build.mjs.
const CACHE = 'palung-__VERSION__', FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// Bila menggantikan versi lama, muat ulang halaman yang terbuka supaya versi baru langsung tampil (progres disimpan saat pagehide).
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(n => n.startsWith('palung-') && n !== CACHE);
    await Promise.all(old.map(n => caches.delete(n))); await self.clients.claim();
    if (old.length) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => { });
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
