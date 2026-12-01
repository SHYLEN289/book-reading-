const C = "rr-v8";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const CDN = [
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs",
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(C).then(async c => {
      await c.addAll(CORE);
      await Promise.all(CDN.map(u => c.add(u).catch(() => {})));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.pathname.includes("/api/") || u.hostname.endsWith(".hf.space")) return;

  if (u.origin !== location.origin) {
    if (CDN.includes(e.request.url)) {
      e.respondWith(
        caches.match(e.request).then(cached => cached || fetch(e.request).then(r => {
          if (r.ok) { const cl = r.clone(); caches.open(C).then(c => c.put(e.request, cl)); }
          return r;
        }))
      );
    }
    return;
  }

  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const cl = r.clone(); caches.open(C).then(c => c.put(e.request, cl)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
