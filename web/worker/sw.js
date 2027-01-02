const version = "cadence-__VERSION__",
  files = __ASSETS__;
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll(files)).then(() => self.skipWaiting())),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith("cadence-") && n !== version)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const u = new URL(event.request.url);
  if (event.request.method !== "GET" || u.origin !== location.origin) return;
  const k = u.pathname === "/" ? "/index.html" : u.pathname;
  if (files.includes(k))
    event.respondWith(
      caches
        .open(version)
        .then(async (c) => (await c.match(k)) || fetch(event.request)),
    );
});
