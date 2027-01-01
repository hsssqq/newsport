const version = 'newsport-dashboard-v3';
const scopeUrl = new URL(self.registration.scope);
const gifPrefix = new URL('g/', scopeUrl).pathname;
const isGifPackage = request => {
  const url = new URL(request.url);
  return url.origin === scopeUrl.origin && url.pathname.startsWith(gifPrefix) && /^\d+\.json$/.test(url.pathname.slice(gifPrefix.length));
};
const files = ['./','index.html','diary.js','dashboard.js','training.jpg','moves.webp','exercises.json','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','icon-maskable-512.png'];
const urls = new Set(files.map(file => new URL(file,self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (isGifPackage(request)) {
    event.respondWith(caches.open(version).then(async cache => {
      const cached = await cache.match(request.url);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request.url, response.clone());
      return response;
    }).catch(() => Response.error()));
    return;
  }
  if (!urls.has(request.url)) return;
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
