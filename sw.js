// Serves the app from the phone, then quietly fetches any newer version for the next time it opens.
// Other apps on the same username.github.io share cache storage, so only touch our own cache.
const CACHE = 'workout-tracker-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const HOME = new URL('./', self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('workout-tracker-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(HOME)) return;
  const key = r.mode === 'navigate' ? HOME : r.url;
  const fresh = fetch(key, {cache: 'no-cache'}).then(async res => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
