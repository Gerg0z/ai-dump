const C = "erettsegi-v1";
const FILES = ["./", "index.html", "answer.js", "bank.json", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "img/fiz22_1.png", "img/fiz22_10.png", "img/fiz22_14.png", "img/fiz22_4.png", "img/fiz22_5.png", "img/fiz22_7.png", "img/fiz22_8.png", "img/fiz23_1.png", "img/fiz23_10.png", "img/fiz23_7.png", "img/fiz24_11.png", "img/fiz24_4.png", "img/fiz25_14.png", "img/fiz25_4.png", "img/fiz25_6.png", "img/fiz26_1.png", "img/fiz26_13.png", "img/fiz26_9.png", "img/mat22_4.png", "img/mat22_9.png", "img/mat24_4.png", "img/mat25_9.png", "img/mat26_5.png", "img/mat26_6.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("erettsegi-") && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;   // the PDF links go straight to the network
  const net = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; });
  const saved = () => caches.match(e.request, {ignoreSearch: true});
  const slow = new Promise(ok => setTimeout(() => saved().then(r => r && ok(r)), 3000));   // weak signal: after 3 s the saved copy opens, the fresh one is kept for next time
  e.respondWith(Promise.race([net.catch(() => saved().then(r => r || Response.error())), slow]));
});
