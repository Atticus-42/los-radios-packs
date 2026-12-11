
const scope = self.registration.scope;
const prefix = 'los-shell:' + scope + ':';
const cacheName = prefix + "3c5e1587614e5b316420dde5";
const urls = ["apple-touch-icon.png","assets/b612-latin-400-normal-CC98FVm_.woff2","assets/b612-latin-400-normal-JbZ7xwUX.woff","assets/b612-latin-700-normal-B_Snq1wd.woff","assets/b612-latin-700-normal-BinQrnoB.woff2","assets/b612-mono-latin-400-normal-BDgzQEaT.woff2","assets/b612-mono-latin-400-normal-BMQz8jIs.woff","assets/b612-mono-latin-700-normal-BhNP4QrW.woff","assets/b612-mono-latin-700-normal-wbdMaN5I.woff2","assets/fraunces-latin-600-normal-BFCDtZfi.woff2","assets/fraunces-latin-600-normal-DL5QCzvS.woff","assets/fraunces-latin-ext-600-normal-B0Dy4lqi.woff","assets/fraunces-latin-ext-600-normal-BtzmzP0X.woff2","assets/fraunces-vietnamese-600-normal-BjlAJixd.woff2","assets/fraunces-vietnamese-600-normal-DlAl5EAR.woff","assets/imagery-tint.worker-CycSQhpE.js","assets/index-02OpN0Bk.js","assets/index-B6MpQMNV.js","assets/index-CL04Hzxw.js","assets/index-CNTt3Ewm.css","assets/map-tiles.worker-ioVlMFqE.js","assets/propagation.worker-cqWvUilK.js","assets/provinces-CUUCqDY_.js","assets/web-Cc6shtG8.js","assets/web-D-85DjpN.js","assets/web-nGYU91xY.js","assets/web-y_3Wq-Cw.js","crest-neon-v1.png","favicon-32.png","favicon.ico","glyphs/Noto Sans Medium/0-255.pbf","glyphs/Noto Sans Medium/256-511.pbf","glyphs/Noto Sans Medium/8192-8447.pbf","glyphs/Noto Sans Medium/8448-8703.pbf","glyphs/Noto Sans Regular/0-255.pbf","glyphs/Noto Sans Regular/256-511.pbf","glyphs/Noto Sans Regular/8192-8447.pbf","hf/antennas.bin","hf/coeffs.bin","icon-192.png","icon-512.png","icon-maskable-512.png","index.html","manifest.webmanifest"].map(file => new URL(file, scope).href);
const assets = new Set(urls);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName);
      await cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;
  const key = request.mode === 'navigate' ? new URL('index.html', scope).href : url.href;
  if (!assets.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(request);
  })());
});
