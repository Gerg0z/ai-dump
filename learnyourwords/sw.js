const C = "urgeneralquiz-v5";
const FILES = ["./", "index.html", "bank.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("urgeneralquiz") && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;   // Google sign-in traffic goes straight to the network
  const net = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; });
  const saved = () => caches.match(e.request, {ignoreSearch: true});
  const slow = new Promise(ok => setTimeout(() => saved().then(r => r && ok(r)), 3000));   // weak signal: after 3 s the saved copy opens, the fresh one is kept for next time
  e.respondWith(Promise.race([net.catch(() => saved().then(r => r || Response.error())), slow]));
});
