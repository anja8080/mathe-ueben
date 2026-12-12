// Einfacher Offline-Speicher: erst Netz, bei Ausfall die zuletzt geladene Version.
// Gilt für beide Apps: Kinder-App (./) und Eltern-App (./eltern/).
const CACHE = 'mathe-ueben-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  const isEltern = new URL(req.url).pathname.startsWith(scope.pathname + 'eltern/');
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req)
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match(isEltern ? './eltern/index.html' : './index.html') : undefined))
          .then((hit) => hit || caches.match(isEltern ? './eltern/' : './')),
      ),
  );
});
