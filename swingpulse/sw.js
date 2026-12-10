// SwingPulse service worker: shows a banner for each push (pushes carry no payload; the text is fetched).
const CONFIG_URL = './sp-config.json';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sp-shell-') && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

/* ---------- speed: the app shell comes from the phone, not the network ----------
   app/* files have a content hash in their name, so a cached copy is always right (cache-first).
   The page itself is served from cache at once and refreshed in the background (stale-while-revalidate);
   the app's own update check then offers the new version. Fonts are cached the same way.
   Server calls (Apps Script, Supabase) are never cached here. */
const SHELL = 'sp-shell-v1';
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const font = /^https:\/\/fonts\.(googleapis|gstatic)\.com$/.test(url.origin);
  if (!sameOrigin && !font) return;
  if (sameOrigin && url.search && !/\/app\//.test(url.pathname)) return;          // update checks (?_=…) go to the network
  if (sameOrigin && !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  if (sameOrigin && /\/app\/.+\.(js|css)$/.test(url.pathname)) {
    event.respondWith(caches.open(SHELL).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  const isPage = req.mode === 'navigate';
  if (!isPage && !font && !/\.(png|webp|webmanifest|html)$/.test(url.pathname)) return;
  event.respondWith(caches.open(SHELL).then(async c => {
    const root = new URL('./', self.registration.scope);
    const key = isPage && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html') ? root.href : req;
    const hit = await c.match(key);
    // revalidate with the server (ETag), not with the browser's 10-minute HTTP cache, so a new version is picked up at once
    const fresh = sameOrigin ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : req;
    const net = fetch(fresh).then(r => { if (r.ok && (r.type === 'basic' || r.type === 'cors')) c.put(key, r.clone()); return r; });
    if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});

async function latest() {
  try {
    const cache = await caches.open('sp-config');
    const res = await cache.match(CONFIG_URL);
    const cfg = res ? await res.json() : null;
    if (!cfg || !cfg.api || !(cfg.t || cfg.pk)) return [];
    // personal server: access code; Google account: a device key that can only read the newest alerts
    const body = cfg.pk ? { pk: cfg.pk, fn: 'latestAlerts', args: [] } : { t: cfg.t, fn: 'latestAlerts', args: [] };
    const r = await fetch(cfg.api, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
    const j = await r.json();
    return j.ok ? j.result : [];
  } catch (e) { return []; }
}

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    const list = await latest();
    const a = list[0];
    const title = a ? `SwingPulse · ${a.ticker}` : 'SwingPulse';
    const lines = a ? a.text.split('\n') : ['יש התראה חדשה בתיק'];
    const body = (a && lines[0].startsWith(a.ticker) ? lines.slice(1) : lines).join('\n') + (list.length > 1 ? `\n+${list.length - 1} התראות נוספות` : '');
    await self.registration.showNotification(title, {
      body, dir: 'rtl', lang: 'he', icon: './icon-192.png', badge: './badge-96.png',
      tag: a ? `sp-${a.ticker}-${a.at}` : 'sp', renotify: true, data: { url: './' }
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { c.postMessage({ type: 'open-alerts' }); return c.focus(); } }
    return self.clients.openWindow('./?tab=alerts');
  })());
});
