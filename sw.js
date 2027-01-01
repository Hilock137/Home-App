// Offline-Cache: die App startet auch ohne Internet.
// Bei jeder neuen Version die Nummer erhöhen, dann holen sich die Handys das Update.
// Die neue Version wartet, bis man in der App auf "Jetzt aktualisieren" tippt.
const CACHE = "zuhause-v130";
const FILES = ["./", "index.html", "styles.css", "app.js", "tippen.js", "store.js", "lernen.js", "kategorien.js", "vertraege.js", "recipes-data.js", "config.js", "weihnachten.js", "silvester.js", "geschenk/paket.webp", "geschenk/alpaka.webp",
  "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener("message", e => { if (e.data === "update-jetzt") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Netzwerk zuerst (damit Updates sofort ankommen), sonst Cache
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
