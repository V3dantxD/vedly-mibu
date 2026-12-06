/**
 * mibu service worker.
 *
 * Scope note: this worker caches STATIC ASSETS ONLY.
 *
 * The previous version ran network-first over every GET and wrote the response
 * into the cache, which meant fully-rendered dashboard HTML — names, amounts,
 * group balances — was persisted to disk. On a shared device that survived
 * sign-out and was served back to the next person whenever the network hiccuped.
 * Bumping CACHE_NAME purges those old entries on activate.
 */
const CACHE_NAME = 'mibu-static-v2';

/** Same-origin, non-sensitive, safe to serve to anyone. */
const PRECACHE_ASSETS = ['/manifest.json', '/logo.jpg'];

/** True for requests that contain no user data and are safe to store. */
function isCacheableAsset(url, request) {
  if (url.origin !== self.location.origin) return false;

  // Hashed build output — immutable, so cache-first is always correct.
  if (url.pathname.startsWith('/_next/static/')) return true;

  if (url.pathname.startsWith('/icons/')) return true;
  if (PRECACHE_ASSETS.includes(url.pathname)) return true;

  // Images and fonts served from /public.
  return request.destination === 'image' || request.destination === 'font';
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // A single missing file would reject addAll and abort the install.
      .then((cache) => Promise.allSettled(PRECACHE_ASSETS.map((asset) => cache.add(asset))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  // Navigations, API calls and Server Action responses always go to the
  // network, untouched and unstored.
  if (request.mode === 'navigate') return;

  const url = new URL(request.url);
  if (!isCacheableAsset(url, request)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        // Only store complete, successful, same-origin responses.
        if (response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});

/** Sign-out sends this so nothing from the session is left on disk. */
self.addEventListener('message', (event) => {
  if (event.data?.type === 'CLEAR_CACHE') {
    event.waitUntil(caches.keys().then((names) => Promise.all(names.map((n) => caches.delete(n)))));
  }
});
