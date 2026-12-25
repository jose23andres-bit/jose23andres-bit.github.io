/* Service Worker para ROOMSEDITION */
const CACHE_NAME = 'roomsedition-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/habitaciones.html',
  '/eventos.html',
  '/cuenta.html',
  '/favoritos.html',
  '/ficha.html',
  '/publicar.html',
  '/publicar-espacio.html',
  '/partner-eventos.html',
  '/propietarios.html',
  '/colaboraciones.html',
  '/re-config.js',
  '/re-api.js',
  '/re-account.js',
  '/re-live.js',
  '/re-logo.js',
  '/re-growth.css',
  '/re-mobile.css',
  '/re-a11y.css',
  '/re-radio.js',
  '/favicon.svg',
  '/roomsedition-mark.svg',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@500&family=Cormorant+Garamond:wght@500&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap'
];

// Instalación del service worker
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
});

// Activación del service worker
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Interceptar peticiones
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(response => {
      return response || fetch(e.request);
    })
  );
});

// Mensajes desde la página
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
