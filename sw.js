// 離線快取：加入主畫面後可離線開啟（工具/手冊離線；AI 需網路）
const CACHE = 'nsr1-v2';
const LOCAL = [
  './', './index.html', './manifest.json', './icon.png',
  './styles.css', './data.js', './calculators.js',
  './chat.js', './handbook.js'
];
const EXTERNAL = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(LOCAL);                 // 本站資源：必須成功
    await Promise.allSettled(EXTERNAL.map(u => c.add(u))); // pdf.js：盡力快取
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;            // Gemini 是 POST，不攔
  const url = new URL(e.request.url);
  if (url.hostname.includes('generativelanguage')) return; // AI 一律走網路
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (url.origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
