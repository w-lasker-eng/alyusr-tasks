// بوابة اليسر — الواجهة تُحفظ للفتح السريع، والإشعارات الحقيقية تُعرض هنا
const C = 'alyusr-v2';
const API = 'https://script.google.com/macros/s/AKfycbwuVMsqRc-cvDj2VICFI6u0gONvybbayPpE-lIeH9cPYDaxCcgpHT_jSjTlxu_6SUpSpg/exec';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'badge-72.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== 'alyusr-meta').map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

async function meta(key) { const c = await caches.open('alyusr-meta'); const r = await c.match(key); return r ? r.text() : ''; }
async function setMeta(key, v) { const c = await caches.open('alyusr-meta'); await c.put(key, new Response(String(v))); }

self.addEventListener('push', e => { e.waitUntil(onPush()); });
async function onPush() {
  const token = await meta('token');
  const since = Number(await meta('since')) || (Date.now() - 10 * 60000);
  let items = [];
  if (token) {
    try {
      const r = await fetch(API, { method: 'POST', body: JSON.stringify({ fn: 'getFeed', args: [token, since] }), credentials: 'omit' });
      const j = await r.json();
      if (j.ok) { items = j.result.items || []; await setMeta('since', j.result.now); }
    } catch (err) {}
  }
  const base = { icon: 'icon-192.png', badge: 'badge-72.png', dir: 'rtl', lang: 'ar', vibrate: [120, 60, 120] };
  if (!items.length) return self.registration.showNotification('بوابة اليسر', Object.assign({ body: 'لديك تحديث جديد — افتح البوابة', tag: 'alyusr', data: { tab: 'new' } }, base));
  for (const it of items.slice(-3)) {
    await self.registration.showNotification(it.title, Object.assign({ body: it.body || '', tag: it.id, data: { tab: it.tab || 'new' }, renotify: true }, base));
  }
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./?tab=' + encodeURIComponent((e.notification.data && e.notification.data.tab) || 'new'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const w of list) { if (w.url.indexOf(self.registration.scope) === 0 && 'focus' in w) { w.navigate(url); return w.focus(); } }
    return self.clients.openWindow(url);
  }));
});
