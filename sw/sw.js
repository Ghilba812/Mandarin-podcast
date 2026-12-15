/* Service worker Teh Sore. Dibuat ulang tiap build (vite.config.ts → plugin tehsore-sw).
 * - Navigasi: jaringan dulu, cadangan offline = shell terakhir.
 * - /assets/ (nama ber-hash): cache dulu. Font disimpan di cache terpisah agar tidak diunduh ulang tiap versi.
 * - Tidak pernah menyimpan media (audio/video, permintaan Range) atau apa pun dari domain lain (YouTube).
 */
const VERSION = '__VERSION__';
const CACHE = 'tehsore-' + VERSION;
const FONTS = 'tehsore-fonts';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tehsore-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

const isMedia = (res) => /^(audio|video)\//.test(res.headers.get('content-type') || '');

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/', { ignoreSearch: true })),
    );
    return;
  }

  const font = /\.woff2?$/.test(url.pathname);
  if (url.pathname.startsWith('/assets/') || url.pathname === '/icon.svg' || url.pathname === '/manifest.webmanifest' || /^\/icon-\d+\.png$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && !isMedia(res)) {
              const copy = res.clone();
              caches.open(font ? FONTS : CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
