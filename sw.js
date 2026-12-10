/* 재민이의 학습 공간 — 서비스 워커
 * 오프라인 캐시 + 새 버전 자동 반영
 * 배포할 때 아래 VERSION 값만 올리면 모든 기기가 새 파일을 받아갑니다.
 */
const VERSION = 'v-20261210-2045';
const CACHE_NAME = 'jms-space-' + VERSION;

const PRECACHE = [
  './',
  './index.html',
  './work.html',
  './study.html',
  './planner.html',
  './game.html',
  './payroll.html',
  './accounting.html',
  './law.html',
  './manifest.webmanifest',
  './work.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/work-192.png',
  './icons/work-512.png',
  './icons/work-apple-touch-icon.png',
  './assets/chars/liko_f.webp',
  './assets/chars/roy_f.webp',
  './assets/chars/dot_f.webp',
  './assets/chars/ringo_f.webp',
  './assets/chars/arle_f.webp',
  './assets/chars/amitie_f.webp',
  './assets/chars/tee_f.webp',
  './assets/chars/ess_f.webp',
  './assets/chars/mar_f.webp',
  './assets/chars/squares_f.webp',
  './assets/chars/ringo.webp',
  './assets/chars/arle.webp',
  './assets/chars/amitie.webp',
  './assets/chars/tee.webp',
  './assets/chars/ess.webp',
  './assets/chars/mar.webp',
  './assets/chars/squares.webp',
  './assets/chars/pokopia_boy.webp',
  './assets/chars/pokopia_girl.webp',
  './assets/chars/pokopia_ditto.webp',
  './assets/chars/pokopia_boy_f.webp',
  './assets/chars/pokopia_girl_f.webp',
  './assets/chars/pokopia_ditto_f.webp',
  './assets/chars/pokopia_boy_old.webp',
  './assets/chars/pokopia_girl_old.webp',
  './assets/chars/pokopia_boy_f_old.webp',
  './assets/chars/pokopia_girl_f_old.webp',
  './assets/chars3d/liko.glb',
  './assets/chars3d/roy.glb',
  './assets/chars3d/dot.glb',
  './assets/questions/index.json',
  './assets/questions/e1_kor/index.json',
  './assets/questions/e1_math/index.json',
  './assets/questions/e1_eng/index.json',
  './assets/questions/e1_soc/index.json',
  './assets/questions/e1_sci/index.json',
  './assets/questions/e2_kor/index.json',
  './assets/questions/e2_math/index.json',
  './assets/questions/e2_eng/index.json',
  './assets/questions/e2_soc/index.json',
  './assets/questions/e2_sci/index.json',
  './assets/questions/e3_kor/index.json',
  './assets/questions/e3_math/index.json',
  './assets/questions/e3_eng/index.json',
  './assets/questions/e3_soc/index.json',
  './assets/questions/e3_sci/index.json',
  './assets/questions/e4_kor/index.json',
  './assets/questions/e4_math/index.json',
  './assets/questions/e4_eng/index.json',
  './assets/questions/e4_soc/index.json',
  './assets/questions/e4_sci/index.json',
  './assets/questions/e5_kor/index.json',
  './assets/questions/e5_math/index.json',
  './assets/questions/e5_eng/index.json',
  './assets/questions/e5_soc/index.json',
  './assets/questions/e5_sci/index.json',
  './assets/questions/e6_kor/index.json',
  './assets/questions/e6_math/index.json',
  './assets/questions/e6_eng/index.json',
  './assets/questions/e6_soc/index.json',
  './assets/questions/e6_sci/index.json',
  './assets/questions/m1_kor/index.json',
  './assets/questions/m1_math/index.json',
  './assets/questions/m1_eng/index.json',
  './assets/questions/m1_soc/index.json',
  './assets/questions/m1_sci/index.json',
  './assets/questions/m2_kor/index.json',
  './assets/questions/m2_math/index.json',
  './assets/questions/m2_eng/index.json',
  './assets/questions/m2_soc/index.json',
  './assets/questions/m2_sci/index.json',
  './assets/questions/m3_kor/index.json',
  './assets/questions/m3_math/index.json',
  './assets/questions/m3_eng/index.json',
  './assets/questions/m3_soc/index.json',
  './assets/questions/m3_sci/index.json',
  './assets/questions/h1_kor/index.json',
  './assets/questions/h1_math/index.json',
  './assets/questions/h1_eng/index.json',
  './assets/questions/h1_soc/index.json',
  './assets/questions/h1_sci/index.json',
  './assets/questions/h2_kor/index.json',
  './assets/questions/h2_math/index.json',
  './assets/questions/h2_eng/index.json',
  './assets/questions/h2_soc/index.json',
  './assets/questions/h2_sci/index.json',
  './assets/questions/h3_kor/index.json',
  './assets/questions/h3_math/index.json',
  './assets/questions/h3_eng/index.json',
  './assets/questions/h3_soc/index.json',
  './assets/questions/h3_sci/index.json',
  './assets/cries/index.json',
  './assets/chars/rico_bust.webp',
  './assets/chars/roy_bust.webp',
  './assets/chars/dot_bust.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 한 파일이 실패해도 설치는 계속되도록 개별로 담습니다.
    const results = await Promise.all(PRECACHE.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
        return true;
      } catch (e) { return false; }
    }));
    // 새 워커를 바로 대기열에 올려 다음 접속 때 자동 반영되게 합니다.
    await self.skipWaiting();
    return results;
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k !== CACHE_NAME && k.indexOf('jms-space-') === 0) ? caches.delete(k) : null));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isHTML(url, request) {
  if (request.mode === 'navigate') return true;
  return url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isHTML(url, request)) {
    // 페이지: 인터넷이 되면 새 파일을 먼저 받아 보여주고(항상 최신), 안 되면 캐시로 엽니다.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const res = await fetch(request);
        if (res && res.ok) {
          cache.put(request, res.clone());
          return res;
        }
        throw new Error('bad response');
      } catch (e) {
        const hit = await cache.match(request, { ignoreSearch: true });
        if (hit) return hit;
        const home = await cache.match('./index.html');
        if (home) return home;
        return new Response('<h1>오프라인</h1><p>아직 저장된 화면이 없어요. 인터넷에 연결해 한 번 열어 주세요.</p>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 200 });
      }
    })());
    return;
  }

  // 36차 — 포켓몬 울음 파일(assets/cries/*.mp3)은 처음 한 번 전체 파일을 받아 캐시에 담는다.
  // (audio 요소는 Range(206)로 요청하는데, 206 조각을 캐시에 넣으면 다음 재생이 깨진다.)
  if (url.pathname.indexOf('/assets/cries/') >= 0) {
    /* 41차 — ?v=41 같은 버전 쿼리를 캐시 키에 포함한다.
       (예전에는 pathname 만 써서 쿼리를 붙여도 예전 mp3 가 계속 나갔다) */
    const key = url.origin + url.pathname + (url.search || '');
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(key);
      if (hit) return hit;
      try {
        const res = await fetch(key);
        if (res && res.ok && res.status === 200) cache.put(key, res.clone());
        return res;
      } catch (e) {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  // 그 밖의 파일: 캐시를 먼저 쓰고, 뒤에서 조용히 새 버전으로 갱신합니다.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(request, { ignoreSearch: false });
    const network = fetch(request).then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    }).catch(() => null);
    return hit || (await network) || new Response('', { status: 504 });
  })());
});
