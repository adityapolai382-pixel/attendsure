/*
 * Upasthiti service worker. Deliberately small: its one job is to make check-in work with no
 * signal. If a phone opens a /c/… check-in link while offline, it gets a tiny cached page
 * that signs the claim on the device and queues it (see offline-checkin.js).
 */
const CACHE = 'upasthiti-offline-v1';
const OFFLINE_FILES = ['/offline-checkin.html', '/offline-checkin.js', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(OFFLINE_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (OFFLINE_FILES.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(req)));
    return;
  }
  if (req.mode === 'navigate' && url.pathname.startsWith('/c/')) {
    event.respondWith(
      fetch(req).catch(() => caches.match('/offline-checkin.html').then((hit) => hit || Response.error())),
    );
  }
});
