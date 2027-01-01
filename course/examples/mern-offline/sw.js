const version = "planner-public-v1";
const page = new URL("index.html", self.registration.scope).href;
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.add(page)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k =>
      k.startsWith("planner-public-") && k !== version
    ).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.url !== page) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const hit = await cache.match(page);
    return hit || fetch(request);
  })());
});
