const CACHE_NAME = 'iraq-workers-v15';
const APP_SHELL = ['./', './index.html', './app.js', './manifest.json', './icon-192.png', './icon-512.png'];
const VENDOR_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.allSettled(
        [...APP_SHELL, ...VENDOR_ASSETS].map(url =>
          fetch(url).then(res => (res && res.ok ? cache.put(url, res) : null)).catch(() => null)
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = req.url;
  if (url.includes('.supabase.co')) return;

  const isMapTile =
    url.includes('arcgisonline.com') ||
    url.includes('basemaps.cartocdn.com') ||
    url.includes('google.com/vt/') ||
    url.includes('tile.openstreetmap.org');

  const isVendorCdn =
    url.includes('cdn.tailwindcss.com') ||
    url.includes('cdnjs.cloudflare.com') ||
    url.includes('cdn.jsdelivr.net') ||
    url.includes('fonts.googleapis.com') ||
    url.includes('fonts.gstatic.com');

  if (isMapTile || isVendorCdn) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(req).then(cached => {
          if (cached) return cached;
          return fetch(req)
            .then(res => {
              if (res && res.ok) cache.put(req, res.clone());
              return res;
            })
            .catch(() => Response.error());
        })
      )
    );
    return;
  }

  if (url.startsWith(self.location.origin)) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
