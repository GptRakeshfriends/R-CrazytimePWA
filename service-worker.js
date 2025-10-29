const CACHE_NAME = 'r-ct-cache-v1';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/app.js',
  '/manifest.json'
];
// install
self.addEventListener('install', (evt) => {
  evt.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});
// activate
self.addEventListener('activate', (evt) => {
  evt.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map(k=>{ if(k!==CACHE_NAME) return caches.delete(k); })))
  );
  self.clients.claim();
});
// fetch
self.addEventListener('fetch', (evt) => {
  if (evt.request.method !== 'GET') return;
  evt.respondWith(
    caches.match(evt.request).then((resp) => {
      return resp || fetch(evt.request).then(rsp => {
        return caches.open(CACHE_NAME).then(cache => {
          try{ cache.put(evt.request, rsp.clone()); }catch(e){}
          return rsp;
        });
      });
    }).catch(()=>caches.match('/index.html'))
  );
});
