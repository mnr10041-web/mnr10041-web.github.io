/* 관리사무소 업무 공간 — 서비스 워커 (업무용 전용)
 * 오프라인 캐시 + 새 버전 자동 반영
 * 배포할 때 아래 VERSION 값만 올리면 모든 기기가 새 파일을 받아갑니다.
 */
const VERSION = 'v-20270101-office-only';
const CACHE = 'office-' + VERSION;

/* 업무용 파일만 프리캐시합니다. 목록의 모든 파일이 저장소에 실제로 있어야 합니다. */
const PRECACHE = [
  './',
  './index.html',
  './work.html',
  './payroll.html',
  './accounting.html',
  './law.html',
  './404.html',
  './work.webmanifest',
  './icons/work-192.png',
  './icons/work-512.png',
  './icons/work-maskable-512.png',
  './icons/work-apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(req, {ignoreSearch: true});
          if (hit) return hit;
          return (await caches.match('./index.html')) || (await caches.match('./work.html'));
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req, {ignoreSearch: true}).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
