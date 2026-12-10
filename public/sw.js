// Geeta Marg service worker: makes the site installable and shows a simple page when offline.
// It never caches chat, account or API responses.
const SHELL = "gm-shell-v1";
const OFFLINE_HTML =
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Geeta Marg</title><body style="font-family:system-ui;background:#FFFDF8;color:#3D2B1F;padding:40px;text-align:center">' +
  "<h2>You are offline</h2><p>Connect to the internet to talk with your guide.</p></body>";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.put("/offline", new Response(OFFLINE_HTML, { headers: { "content-type": "text/html" } }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.mode !== "navigate") return; // only page loads
  event.respondWith(fetch(req).catch(() => caches.match("/offline")));
});
