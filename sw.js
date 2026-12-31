/* Offline support. The site always asks the network first, so a new version shows up at once;
   the saved copy is used only when there is no connection, or a very slow one. */
const CACHE = 'sqlfg-3';
const ENGINE = 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-wasm-inline.js';
/* these files never change under the same address, so the saved copy is always right */
const FIXED = ['cdn.jsdelivr.net', 'unpkg.com', 'fonts.gstatic.com', 'fonts.googleapis.com'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    c.add('/'),
    c.addAll(['/fonts/mona-sans-v4-latin.woff2', '/fonts/jetbrains-mono-v24-latin.woff2']).catch(() => {}),
    c.add(new Request(ENGINE, { mode: 'cors' })).catch(() => {})
  ])));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sqlfg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

async function fixed(req) {
  const c = await caches.open(CACHE), hit = await c.match(req.url);
  if (hit) return hit;
  try {
    const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
    if (r.ok) await c.put(req.url, r.clone());
    return r;
  } catch (x) { return fetch(req) }
}
async function fresh(e) {
  const c = await caches.open(CACHE), key = new URL(e.request.url).origin + new URL(e.request.url).pathname;
  const net = fetch(e.request).then(async r => { if (r.ok && r.type === 'basic') await c.put(key, r.clone()); return r });
  e.waitUntil(net.catch(() => {}));
  const saved = await c.match(key);
  if (!saved) return net.catch(async x => { if (e.request.mode === 'navigate') { const home = await c.match(self.location.origin + '/'); if (home) return home } throw x });
  return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 5000))]);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  /* fonts and the engine carry their version in their name, so they never change either */
  if (u.origin === self.location.origin) e.respondWith(/^\/(fonts|vendor)\//.test(u.pathname) ? fixed(e.request) : fresh(e));
  else if (FIXED.includes(u.hostname)) e.respondWith(fixed(e.request));
});
