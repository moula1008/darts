// オフライン対応：アプリ本体は「ネット優先・失敗したら保存分」で配信します
const V = "darts-v1",
    FONTS = V + "-fonts";
const SHELL = [
    "./",
    "index.html",
    "store.js",
    "stats.js",
    "analysis.js",
    "checkout.js",
    "cricket.js",
    "darts.js",
    "pwa.js",
    "manifest.json",
    "icon-192.png",
    "icon-512.png",
    "apple-touch-icon.png",
];
self.addEventListener("install", (e) => {
    e.waitUntil(
        caches
            .open(V)
            .then((c) => c.addAll(SHELL))
            .then(() => self.skipWaiting())
    );
});
self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches
            .keys()
            .then((ks) =>
                Promise.all(
                    ks
                        .filter((k) => k !== V && k !== FONTS)
                        .map((k) => caches.delete(k))
                )
            )
            .then(() => self.clients.claim())
    );
});
self.addEventListener("fetch", (e) => {
    const r = e.request;
    if (r.method !== "GET") return;
    const u = new URL(r.url);
    if (u.origin === location.origin) {
        e.respondWith(
            fetch(r)
                .then((res) => {
                    if (res.ok) {
                        const cp = res.clone();
                        caches.open(V).then((c) => c.put(r, cp));
                    }
                    return res;
                })
                .catch(() =>
                    caches
                        .match(r, { ignoreSearch: true })
                        .then((m) => m || caches.match("index.html"))
                )
        );
    } else if (
        /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)
    ) {
        e.respondWith(
            caches.open(FONTS).then((c) =>
                c.match(r).then(
                    (m) =>
                        m ||
                        fetch(r)
                            .then((res) => {
                                if (res.ok) c.put(r, res.clone());
                                return res;
                            })
                            .catch(() => m)
                )
            )
        );
    }
});
