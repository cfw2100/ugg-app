// 어그 재고알림 앱: 화면 파일 보관(인터넷 먼저, 끊기면 보관본) + 휴대폰·PC 알림 표시. 재고·계정 자료는 보관하지 않음.
const CACHE = "ugg-app-v1";
const SHELL = ["./", "index.html", "config.js", "manifest.webmanifest", "icons/icon-192.png", "icons/badge-96.png",
  "img/slide1.jpg", "img/slide2.jpg", "img/slide3.jpg"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // 서버(재고) 요청은 그대로 인터넷으로
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request)));
});

// 서버가 보낸 알림 → 휴대폰·PC 알림 (소리·진동은 기기 설정을 따름)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "🐑 어그 재고알림", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "🐑 어그 재고알림", {
    body: d.body || "", icon: "icons/icon-192.png", badge: "icons/badge-96.png", tag: d.tag || undefined,
    renotify: true, requireInteraction: String(d.title || "").includes("긴급"), vibrate: [200, 100, 200, 100, 300],
    data: { url: d.url || "./#inbox" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./#inbox", self.registration.scope).href;
  const hash = new URL(url).hash.slice(1);
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) {
      if (c.url.startsWith(self.registration.scope)) { c.postMessage(hash || "inbox"); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
