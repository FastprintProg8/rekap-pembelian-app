// Versi ServiceWorker dinaikkan otomatis setiap ada rilis baru
const CACHE_VERSION = 'rekap-pembelian-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  // Langsung aktifkan SW baru tanpa menunggu tab lama ditutup
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  // Hapus semua cache versi lama seketika dan ambil kendali client (HP/Browser)
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 1. Data dari server (API) selalu langsung ke network
  if (url.pathname.includes('/api/')) return;

  // 2. Navigasi Halaman Utama (HTML): Selalu Network-First
  // Ambil HTML terbaru dari server agar script JS & CSS versi baru langsung termuat tanpa cache lama
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }

  // 3. File Asset Vite (index-XXXX.js / index-XXXX.css sudah memiliki hash unik):
  // Cache-First aman karena tiap build hash filenya selalu berganti
  const isSameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.host);
  if (!isSameOrigin && !isFont) return;

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
