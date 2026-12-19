
const prefix = 'iron-force-public-';
const name = prefix + '0d0297f839454984';
const resources = new Set(["/","/assets/barlow-condensed-latin-600-normal-BFJEwTuo.woff","/assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2","/assets/barlow-condensed-latin-700-italic-B90Hg2GM.woff","/assets/barlow-condensed-latin-700-italic-DjyOzRJ7.woff2","/assets/barlow-condensed-latin-700-normal-Dmwat-ge.woff","/assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2","/assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2","/assets/barlow-condensed-latin-ext-600-normal-Clv9cIcR.woff","/assets/barlow-condensed-latin-ext-700-italic-BL4pfkGS.woff","/assets/barlow-condensed-latin-ext-700-italic-CbhzQEkf.woff2","/assets/barlow-condensed-latin-ext-700-normal-BIHFfxf0.woff","/assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2","/assets/index-7jzhDusm.css","/assets/index-pylL1wjB.js","/assets/manrope-cyrillic-400-normal-BMzJvInZ.woff2","/assets/manrope-cyrillic-400-normal-Dvx59UGC.woff","/assets/manrope-cyrillic-600-normal-DvRl3Mj-.woff2","/assets/manrope-cyrillic-600-normal-It4mZcQk.woff","/assets/manrope-cyrillic-700-normal-7JNVKxyl.woff","/assets/manrope-cyrillic-700-normal-Dw_fZAg2.woff2","/assets/manrope-cyrillic-800-normal-AvdZ5mAV.woff2","/assets/manrope-cyrillic-800-normal-BuEMjQU-.woff","/assets/manrope-latin-400-normal-8tf8FM3T.woff","/assets/manrope-latin-400-normal-PaqtzbVb.woff2","/assets/manrope-latin-600-normal-4f0koTD-.woff2","/assets/manrope-latin-600-normal-BqgrALkZ.woff","/assets/manrope-latin-700-normal-BZp_XxE4.woff2","/assets/manrope-latin-700-normal-DGRFkw-m.woff","/assets/manrope-latin-800-normal-BfWYOv1c.woff2","/assets/manrope-latin-800-normal-uHUdIJgA.woff","/assets/manrope-latin-ext-400-normal-C-X6QNXX.woff","/assets/manrope-latin-ext-400-normal-CMDvPJRp.woff2","/assets/manrope-latin-ext-600-normal-_gBojHdJ.woff2","/assets/manrope-latin-ext-600-normal-u5Pl7hTU.woff","/assets/manrope-latin-ext-700-normal-DYOwVNan.woff2","/assets/manrope-latin-ext-700-normal-eVCcYqtJ.woff","/assets/manrope-latin-ext-800-normal-BQAQsuQc.woff","/assets/manrope-latin-ext-800-normal-DdFx7KEb.woff2","/ecosystem/ai.webp","/ecosystem/android.webp","/ecosystem/arena.webp","/ecosystem/athlete.webp","/ecosystem/coach.webp","/ecosystem/eco.webp","/ecosystem/room.webp","/ecosystem/social.webp","/ecosystem/will.webp","/ecosystem/zero.webp","/hero.webp","/icon-192.png","/icon-512.png","/manifest.webmanifest","/mark.svg","/robots.txt","/sitemap.xml","/assets/hero.js","/assets/footer.js","/assets/google-sign-in.js","/assets/information-page.js","/assets/coach-report.js","/assets/locale.js","/assets/habit-name.js","/assets/junior.js","/assets/zero-equipment.js","/assets/zero-catalog.js","/assets/module-pages.js","/assets/iron-ai.js","/assets/athlete-cabinet.js","/assets/will-cabinet.js","/assets/social-cabinet.js","/assets/arena-cabinet.js","/assets/eco-cabinet.js","/assets/coach-cabinet.js","/assets/room-cabinet.js","/assets/qr.js","/assets/junior-cabinet.js","/assets/junior-catalog.js","/assets/admin-cabinet.js"]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    await Promise.allSettled([...resources].map(resource => cache.add(resource)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (/anatomy/i.test(url.pathname)) { event.respondWith(Promise.resolve(new Response(null, {status:410}))); return; }
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const path = url.pathname;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(name);
      try {
        const fresh = await fetch(request, {cache: 'no-cache'});
        if (fresh && fresh.ok) await cache.put('/', fresh.clone());
        return fresh;
      } catch {
        return (await cache.match('/')) ?? Response.error();
      }
    })());
    return;
  }
  const isEntryAsset = path === '/' || /\.(?:js|css|html?)$/.test(path);
  if (isEntryAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(name);
      try {
        const fresh = await fetch(request, {cache: 'no-cache'});
        if (fresh && fresh.ok) await cache.put(request, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(request)) ?? (await cache.match(path)) ?? Response.error();
      }
    })());
    return;
  }
  if (resources.has(path)) {
    event.respondWith((async () => {
      const cache = await caches.open(name);
      const cached = await cache.match(path);
      if (cached) return cached;
      const fresh = await fetch(request);
      if (fresh && fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    })());
  }
});
