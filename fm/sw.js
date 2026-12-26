// Static asset cache isolated to this application and registration scope.
// Never cache navigation, API responses, or assets outside the site scope.
const CACHE_PREFIX = 'filmotiv-v';
const CACHE_NAME = CACHE_PREFIX + '213';
const SCOPE = new URL(self.registration.scope);
const STATIC_ASSETS = [
  'css/app.css?v=210',
  'css/cyber.css?v=206',
  'js/api-origin.js?v=192',
  'js/domain-migrate.js?v=193',
  'js/app.js?v=211',
  'js/cyber.js?v=205',
  'js/error-handler.js?v=187',
  'js/adhd-os.js?v=191',
  'i18n.js',
  'bridge.js',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-192.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  'favicon.ico',
  'offline.html',
  'fonts/oswald-cyrillic.woff2',
  'fonts/oswald-latin.woff2'
];


self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache =>
    Promise.all(STATIC_ASSETS.map(path => cache.add(new URL(path, SCOPE)).catch(() => {})))
  ));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  // GitHub Pages shares its origin with other projects. Never delete their caches.
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== SCOPE.origin ||
      !url.pathname.startsWith(SCOPE.pathname) ||
      request.mode === 'navigate' || request.destination === 'document') return;
  const relative = url.pathname.slice(SCOPE.pathname.length);
  if (!/^(?:css|js|fonts|img|vendor)\//.test(relative) &&
      !/^(?:i18n\.js|bridge\.js|manifest\.json|icon[\w-]*\.png|apple-touch-icon\.png|favicon\.ico)$/.test(relative)) return;

  // Versioned URLs are immutable within the cache generation. Unversioned
  // assets still revalidate, so existing links continue to receive updates.
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(request);
    if (cached) {
      if (!url.searchParams.has('v')) {
        event.waitUntil(fetch(request).then(response => {
          if (response.ok) return cache.put(request, response);
        }).catch(() => {}));
      }
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
      return response;
    } catch (_) {
      return new Response('', {status: 503, statusText: 'Offline'});
    }
  }));
});
