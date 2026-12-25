// Mở ngay bằng bản đã lưu (kể cả khi mất mạng), đồng thời tải bản mới cho lần mở sau.
const KHO = 'lich-gia-dinh';
const TEP = ['./', 'style.css', 'am-lich.js', 'ngay-le.js', 'cau-hinh.js', 'ngay-gio.js', 'cu-chi.js', 'app.js', 'gio.js', 'be-vietnam-pro-medium.woff', 'be-vietnam-pro-bold.woff', 'manifest.webmanifest', 'icon-192.png'];

// addAll thay cả bộ một lượt, thiếu một tệp thì giữ nguyên bộ cũ. Thay lẻ từng tệp mà đứt mạng giữa chừng thì lần sau trang mới chạy với mã cũ.
const taiBo = () => caches.open(KHO).then((kho) => kho.addAll(TEP.map((t) => new Request(t, { cache: 'no-cache' }))));

self.addEventListener('install', (e) => e.waitUntil(taiBo()));
self.addEventListener('message', (e) => e.waitUntil(taiBo().catch(() => {}))); // app.js nhắn khi trang đã mở xong

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then((cu) => cu || fetch(e.request)));
});
