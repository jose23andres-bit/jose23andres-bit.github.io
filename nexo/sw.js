/* ROOMSEDITION® — caché segura y limitada al directorio /nexo/ */
const CACHE = 'roomsedition-shell-v5';
const PREFIX = 'roomsedition-shell-';
const LEGACY = new Set(['roomsedition-v1']);
const SHELL = [
  './',
  './index.html',
  './experiencias.html',
  './re-growth.css',
  './re-mobile.css',
  './re-a11y.css',
  './re-config.js',
  './re-api.js',
  './re-live.js',
  './re-logo.js',
  './re-account.js',
  './re-radio.js',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png'
];
const PRIVATE = ['admin/', 'crm/', 'cuenta.html'];
const STATIC_ASSET = /\.(?:css|js|png|svg|webp|jpe?g|woff2?)$/i;

function relativePath(url) {
  const scope = new URL(self.registration.scope);
  return url.pathname.slice(scope.pathname.length);
}

function isPrivate(url) {
  const path = relativePath(url);
  return PRIVATE.some(prefix => path === prefix.replace(/\/$/, '') || path.startsWith(prefix));
}

function cacheable(response) {
  return response.ok && !/\b(?:no-store|private)\b/i.test(response.headers.get('Cache-Control') || '');
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => (key.startsWith(PREFIX) && key !== CACHE) || LEGACY.has(key)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (!isPrivate(url) && cacheable(response)) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (!isPrivate(url)) {
          const cached = await caches.match(request);
          if (cached) return cached;
          const barePage = await caches.match(new Request(url.origin + url.pathname));
          if (barePage) return barePage;
          if (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html') {
            const home = await caches.match('./index.html');
            if (home) return home;
          }
        }
        return new Response('Esta página necesita conexión a internet.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  if (!STATIC_ASSET.test(url.pathname) || isPrivate(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (cacheable(response) && response.type === 'basic') await cache.put(request, response.clone());
    return response;
  })());
});
