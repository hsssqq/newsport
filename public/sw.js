const version = 'wwsport-dashboard-v2';
const files = ['./','index.html','diary.js','dashboard.js','training.jpg','moves.webp','exercises.json','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','icon-maskable-512.png'];
const urls = new Set(files.map(file => new URL(file,self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !urls.has(request.url)) return;
  event.respondWith(caches.open(version).then(async cache => {
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      return (await cache.match(request)) || Response.error();
    }
  }));
});
