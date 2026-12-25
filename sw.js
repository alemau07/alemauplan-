/* Service worker: l'app funziona offline. Mostra subito la copia salvata e intanto
   scarica quella nuova, che compare alla riapertura successiva. */
const CACHE = "panoramica-v12";
const FILES = ["./", "index.html", "turni-pubblici.json", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if(new URL(e.request.url).pathname.endsWith("/turni-pubblici.json")){
    e.respondWith(caches.open(CACHE).then(async cache=>{
      try{const response=await fetch(e.request,{cache:"no-store"});if(response.ok){await cache.put(e.request,response.clone());return response;}}catch{}
      return (await cache.match(e.request))||new Response('{"version":1,"shifts":[]}',{headers:{"Content-Type":"application/json"}});
    }));return;
  }
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    })
  );
});
