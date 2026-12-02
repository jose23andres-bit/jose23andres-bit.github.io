/* Service worker: guarda la "carcasa" de la app para abrirla sin conexión.
 * Los datos NO se guardan aquí: en modo nube se leen siempre de Supabase; en modo local viven en el navegador. */
const VERSION = 'pepper-crm-v3-2026-11-30';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'css/styles.css', 'js/intro.js', 'js/core.js', 'js/util.js', 'js/store.js', 'js/logic.js', 'js/ui.js', 'js/spain-map.js', 'js/views-clinics.js', 'js/views-agenda.js', 'js/views-map.js', 'js/views-ops.js', 'js/views-prospect.js', 'js/views-config.js', 'js/contact.js', 'js/app.js', 'vendor/supabase.js', 'vendor/chart.umd.js', 'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js', 'vendor/xlsx.full.min.js', 'vendor/fonts/inter-latin-400-normal.woff2', 'vendor/fonts/inter-latin-500-normal.woff2', 'vendor/fonts/inter-latin-600-normal.woff2', 'icons/logo-red.svg', 'icons/logo-white.svg', 'icons/icon-192.png', 'icons/favicon-32.png', 'icons/favicon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase y externos: siempre red
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs.find((x) => 'focus' in x); if (c) { c.navigate('./#/tareas'); return c.focus(); } return self.clients.openWindow('./#/tareas'); }));
});
