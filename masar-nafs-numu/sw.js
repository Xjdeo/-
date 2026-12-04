/* عامل خدمة «مسار»: يحفظ الموقع في الجهاز عند أول زيارة ليعمل دون اتصال.
   الإصدار يتغير مع كل بناء، فيُحمَّل الإصدار الجديد في الخلفية ويظهر عند فتح الموقع التالي،
   دون إعادة تحميل مفاجئة أثناء المذاكرة أو المحاكاة. */
const CACHE = 'masar-b213e90244a9';
const ASSETS = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('masar-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    // الصفحة نفسها تُخدَم دائمًا من النسخة المحفوظة './' أيًّا كان عنوانها (/ أو /index.html)
    const hit = req.mode === 'navigate' ? await cache.match('./') : await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && !res.redirected) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return Response.error();
    }
  }));
});
