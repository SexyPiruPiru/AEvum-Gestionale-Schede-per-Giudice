const CACHE_NAME = 'aevum-gestore-v8-0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './css/style.css',
  './js/data.js',
  './js/storage.js',
  './js/ai-prompts.js',
  './js/pg-sheet.js',
  './js/creature-sheet.js',
  './js/app.js',
  './js/png-sheet.js',
  './js/pg-pdf-layout.js'
];

// Icone degli artifici: se un file manca non deve far fallire l'installazione
// del service worker, quindi vengono messe in cache una per una ("best effort").
const OPTIONAL_ASSETS = [
  'tempo di creazione.svg', 'manifestazione.svg', 'esaurimento.svg',
  'catalizzatore.svg', 'reagenti alchemici.svg', 'contenitore.svg',
  'reagente speciale.svg', 'artefatto.svg', 'artifici celati.svg'
].map((name) => encodeURI('./icons/assets/' + name));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS).then(() => Promise.allSettled(OPTIONAL_ASSETS.map((url) => cache.add(url))))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && event.request.url.startsWith(self.location.origin)) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
