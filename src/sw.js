// Keeps the site on the phone. scripts/finish-build.mjs fills in the version and the files
const version = '__VERSION__';
const files = ['__FILES__'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(version).then((cache) => cache.addAll(files.map((file) => new Request(file, { cache: 'no-cache' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== version).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin) return;
  if (request.mode === 'navigate') {
    if (pathname === '/') event.respondWith(page(request));
  } else if (/^\/(assets|images)\/|^\/theme\.js$/.test(pathname)) event.respondWith(file(event));
});

// The newest page when the internet is quick. After 0.3 seconds the kept one
async function page(request) {
  const kept = await caches.match('/', { cacheName: version });
  const newest = fetch(request);
  if (!kept) return newest;
  const wait = new Promise((done) => setTimeout(done, 300, kept));
  return Promise.race([newest.then((answer) => (answer.ok ? answer : kept)).catch(() => kept), wait]);
}

// Kept files first. New ones, such as sign pictures, are kept when they are seen
async function file(event) {
  const kept = await caches.match(event.request, { cacheName: version });
  if (kept) return kept;
  const answer = await fetch(event.request);
  if (answer.ok) {
    const copy = answer.clone();
    event.waitUntil(
      caches
        .open(version)
        .then((cache) => cache.put(event.request, copy))
        .catch(() => {}),
    );
  }
  return answer;
}
