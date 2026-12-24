// TPV THE FLAMES · modo sin internet (offline)
// Guarda la app completa en el aparato: vender, cobrar, imprimir y totales
// funcionan sin cobertura tras abrirla una vez con internet.
const C = "tpv-flames-v10";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(C)
      .then((c) => Promise.allSettled(ARCHIVOS.map((a) => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Con cobertura floja la red puede tardar muchisimo en fallar; a los 2,5 s
// servimos la copia guardada para que la app abra igual en el campo.
function fetchConTiempo(req, ms) {
  return Promise.race([
    fetch(req),
    new Promise((_, rechaza) => setTimeout(() => rechaza(new Error("sin respuesta")), ms)),
  ]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetchConTiempo(req, 2500)
        .then((r) => {
          const copia = r.clone();
          caches.open(C).then((c) => c.put("./index.html", copia));
          return r;
        })
        .catch(async () => {
          const c = await caches.open(C);
          return (await c.match("./index.html")) || (await c.match("./")) ||
            new Response("TPV THE FLAMES: abre la app una vez con internet para guardarla en este aparato.",
              { headers: { "Content-Type": "text/plain; charset=utf-8" } });
        })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((guardado) => {
      const red = fetch(req)
        .then((r) => {
          if (r && r.ok) {
            const copia = r.clone();
            caches.open(C).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
