// يحفظ ملفات التطبيق ليفتح بسرعة. طلبات Supabase لا تُحفظ أبداً.
const CACHE = "ht-v6";
const SHELL = ["./", "index.html", "styles.css", "app.js", "i18n.js", "config.js", "manifest.json",
  "icon-192.png", "icon-512.png", "icon-180.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // الشبكة أولاً، والنسخة المحفوظة عند انقطاع الإنترنت
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request))
  );
});

// ⏰ إشعار المنبّه
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "☀️ صباح الخير", {
    body: d.body || "حان وقت الاستيقاظ",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: d.tag || "ht-wake",
    renotify: true,
    requireInteraction: true,
    vibrate: [400, 150, 400, 150, 800],
    lang: "ar", dir: "rtl",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) return c.focus();
    return clients.openWindow("./");
  }));
});
