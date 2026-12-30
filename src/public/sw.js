// Keeps the directory usable without signal. Marketplace pages and sign-in are
// never stored: they are live, and phones are shared.
const PAGES = 'pages-v1';
const FILES = 'files-v1';

const storable = path => path === '/' || path === '/offline' || path.startsWith('/business/') && !path.endsWith('/opengraph-image');

async function keep(name, request, response, limit) {
  const cache = await caches.open(name);
  await cache.put(request, response);
  const keys = await cache.keys();
  // Oldest first; the home and offline pages always stay.
  const old = keys.filter(x => !['/', '/offline'].includes(new URL(x.url).pathname));
  await Promise.all(old.slice(0, Math.max(0, old.length - limit)).map(x => cache.delete(x)));
}

// Stores a page with its scripts and styles. Fonts are kept once they are used.
async function store(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  const html = await response.clone().text();
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\\s?)]+\.(?:js|css)/g) ?? [])];
  const cache = await caches.open(FILES);
  await Promise.all(files.map(async file => { if (!await cache.match(file)) await cache.add(file); }));
  await keep(PAGES, path, response, 40);
}

self.addEventListener('install', event => {
  event.waitUntil(Promise.all([store('/'), store('/offline')]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(x => ![PAGES, FILES].includes(x)).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

async function page(event, path) {
  const saved = () => storable(path) ? caches.match(path) : undefined;
  const network = fetch(event.request).then(response => {
    if (response.ok && !response.redirected && storable(path)) event.waitUntil(keep(PAGES, path, response.clone(), 40).catch(() => {}));
    return response;
  });
  try {
    const copy = await saved();
    if (!copy) return await network;
    // On a very slow connection, show the saved copy instead of a blank page.
    const slow = new Promise(done => setTimeout(done, 4000, copy));
    event.waitUntil(network.catch(() => {}));
    return await Promise.race([network.catch(() => copy), slow]);
  } catch {
    return await caches.match('/offline') ?? Response.error();
  }
}

async function file(event) {
  const saved = await caches.match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(keep(FILES, event.request, response.clone(), 120).catch(() => {}));
  return response;
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') event.respondWith(page(event, url.pathname));
  // These files never change: a new version has a new name.
  else if (url.pathname.startsWith('/_next/static/')) event.respondWith(file(event));
});
