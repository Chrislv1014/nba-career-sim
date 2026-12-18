// NBA生涯模拟 本地缓存：首次打开后秒开，后台核对新版自动换缓存
const CACHE = 'nba-career-sim-v1';
const KEY = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => fetch(KEY, { cache: 'no-cache' }).then((r) => { if (r.ok) return c.put(KEY, r); }))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nba-career-sim-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch(() => {})
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (!isPage || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(KEY);
      const network = fetch(KEY, { cache: 'no-cache' })
        .then((r) => {
          if (r.ok && (r.headers.get('content-type') || '').includes('text/html')) {
            cache.put(KEY, r.clone());
          }
          return r;
        })
        .catch(() => null);
      if (cached) {
        e.waitUntil(network.catch(() => {}));
        return cached;
      }
      const fresh = await network;
      return fresh || new Response('离线且无缓存，请联网后重试', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    })
  );
});
