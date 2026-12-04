// Service Worker: يخزّن ملفات التطبيق الثابتة فقط. لا يخزّن طلبات Supabase ولا أي بيانات مستخدم.
// تحديثه لا يمسّ IndexedDB.
const CACHE = "legacy-shell-v1";
const BASE = new URL(self.registration.scope).pathname; // يدعم المسار الفرعي في GitHub Pages
const OFFLINE = BASE + "offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all([OFFLINE, BASE].map((u) => c.add(u).catch(() => undefined)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // لا نلمس Supabase ولا الخطوط الخارجية

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return r; })
        .catch(async () => (await caches.match(req)) || (await caches.match(BASE)) || (await caches.match(OFFLINE)) || new Response("Offline", { status: 503 }))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return r;
    }))
  );
});
