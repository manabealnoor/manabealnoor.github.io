/* مملكة الذكر — service worker (PWA) */
const CACHE = 'molk-dhikr-v1';

/* الهيكل الأساسي اللي يتخزن وقت التثبيت عشان التطبيق يفتح أوفلاين */
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon/icon-192.png',
  'icon/icon-512.png',
  'icon/apple-touch-icon.png',
  'fonts/Amiri-Regular.ttf',
  'fonts/Amiri-Bold.ttf',
  'fonts/ArefRuqaa-Regular.ttf',
  'fonts/ArefRuqaa-Bold.ttf',
  'fonts/ReadexPro.ttf',
  'fonts/AmiriQuran-Regular.ttf',
  'fonts/UthmanicHafs1Ver18.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // addAll يفشل لو ملف واحد مش موجود، فنخزن كل واحد لوحده بأمان
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // سيب الطلبات الخارجية زي ماهي

  // التنقّل بين الصفحات: الشبكة أولاً ثم نسخة مخزّنة من index.html لو مفيش نت
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        return await fetch(req);
      } catch (_) {
        const c = await caches.open(CACHE);
        return (await c.match('index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  // باقي الملفات: من الكاش أولاً، وإلا من الشبكة مع تخزين نسخة
  e.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone()).catch(() => {});
      }
      return res;
    } catch (_) {
      return cached || Response.error();
    }
  })());
});
