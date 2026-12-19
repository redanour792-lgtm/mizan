const CACHE = 'mizan-al-adala-v1';
const ASSETS = [
    './',
    './index.html',
    './main.js',
    './main.css',
    './manifest.webmanifest',
    './cairo-arabic.woff2',
    './cairo-latin.woff2',
    './icon-192.png',
    './icon-512.png',
    './icon-maskable-512.png',
    './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE)
            .then(function (cache) { return cache.addAll(ASSETS); })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                return Promise.all(keys.map(function (key) {
                    return key === CACHE ? null : caches.delete(key);
                }));
            })
            .then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (event) {
    const request = event.request;
    if (request.method !== 'GET') return;

    let url;
    try { url = new URL(request.url); } catch (error) { return; }
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith((async function () {
            try {
                const response = await fetch(request);
                const cache = await caches.open(CACHE);
                cache.put('./index.html', response.clone());
                return response;
            } catch (error) {
                const cache = await caches.open(CACHE);
                const cached = (await cache.match('./index.html')) || (await cache.match('./'));
                return cached || new Response('التطبيق غير متاح بدون اتصال. افتحه مرة واحدة وأنت متصل بالإنترنت أولاً.', {
                    status: 503,
                    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                });
            }
        })());
        return;
    }

    event.respondWith((async function () {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
            const response = await fetch(request);
            if (response && response.ok) cache.put(request, response.clone());
            return response;
        } catch (error) {
            return new Response('', { status: 504 });
        }
    })());
});
