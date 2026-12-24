// Mở ngay bằng bản đã lưu (kể cả khi mất mạng), đồng thời tải bản mới cho lần mở sau.
const KHO = 'lich-gia-dinh';
const TEP = ['./', 'style.css', 'am-lich.js', 'ngay-le.js', 'cau-hinh.js', 'ngay-gio.js', 'app.js', 'gio.js', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(KHO).then((kho) => kho.addAll(TEP))));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const moi = caches.open(KHO).then(async (kho) => {
    const tra = await fetch(e.request.url, { cache: 'no-cache' });
    if (tra.ok) await kho.put(e.request, tra.clone());
    return tra;
  });
  e.waitUntil(moi.catch(() => {}));
  e.respondWith(caches.match(e.request).then((cu) => cu || moi));
});
