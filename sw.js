// Offline-Cache: die App startet auch ohne Internet.
// Bei jeder neuen Version die Nummer erhöhen, dann holen sich die Handys das Update.
// Die neue Version wartet, bis man in der App auf "Jetzt aktualisieren" tippt.
const CACHE = "zuhause-v131";
// Schriften und Firebase ändern sich unter ihrer Adresse nie und bleiben über Updates hinweg liegen
const FREMD = "zuhause-fremd";
const istFremd = url => url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com" || url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/");
const FILES = ["./", "index.html", "styles.css", "app.js", "tippen.js", "store.js", "lernen.js", "kategorien.js", "vertraege.js", "recipes-data.js", "config.js", "weihnachten.js", "silvester.js", "training/index.html", "geschenk/paket.webp", "geschenk/alpaka.webp",
  "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  // am Browser-Cache vorbei, sonst landet Altes in der neuen Version
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("message", e => { if (e.data === "update-jetzt") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FREMD).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Cache zuerst: die App startet sofort, ohne aufs Netz zu warten.
// Neues kommt nur über eine neue Nummer oben. Ohne die bleibt auf den Handys der alte Stand!
async function holen(req, name, suche) {
  const c = await caches.open(name), da = await c.match(req, suche);
  if (da) return da;
  const res = await fetch(req);
  if (res.status === 200) c.put(req, res.clone()).catch(() => { });
  return res;
}
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || e.request.headers.has("range")) return;
  if (istFremd(url)) return e.respondWith(holen(e.request, FREMD));
  if (url.origin !== location.origin) return;
  e.respondWith(holen(e.request, CACHE, { ignoreSearch: true }).catch(async err => {
    const start = e.request.mode === "navigate" && await caches.match("index.html");
    if (start) return start;
    throw err;
  }));
});
