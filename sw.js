/* 대한스포츠문화교육협회 서비스워커 — 홈 화면 앱(PWA)용 오프라인 대비
   전략: 모든 요청은 network-first (항상 최신 페이지를 먼저 받고, 실패할 때만 캐시 → offline.html) */
const CACHE_PREFIX = 'daehan-sports-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1';

const scopeUrl = (path) => new URL(path, self.registration.scope).href;

const OFFLINE_URL = scopeUrl('offline.html');
const PRECACHE_URLS = [
  OFFLINE_URL,
  scopeUrl('manifest.json'),
  scopeUrl('assets/logo.svg'),
  scopeUrl('assets/icons/icon-192.png'),
  scopeUrl('assets/icons/icon-512.png')
];

/* 설치: 오프라인 안내 화면과 아이콘을 미리 캐시에 넣고 바로 활성화 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

/* 활성화: 이전 버전 캐시 정리 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/* 요청: 같은 출처 GET만 처리 (외부 영상·지도·폼 전송은 그대로 통과) */
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return; // 동영상 부분 요청(206) 제외

  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic' && !response.redirected) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const offline = await cache.match(OFFLINE_URL);
      if (offline) return offline;
    }

    return new Response('현재 오프라인 상태입니다. 연결이 복구되면 다시 시도해 주세요.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}
