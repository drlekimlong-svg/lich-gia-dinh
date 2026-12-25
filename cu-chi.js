// Cử chỉ: kéo ngang một tờ (tờ lịch ngày, lưới tháng) và kéo bảng xuống để đóng.
const itDong = matchMedia('(prefers-reduced-motion: reduce)');
const manRong = matchMedia('(min-width: 640px)');
const dangPhong = () => visualViewport.scale > 1.01; // đang chụm hai ngón phóng to trang

// Safari chỉ tô trạng thái đang bấm (:active) khi trang có nghe chạm.
document.addEventListener('touchstart', () => {}, { passive: true });

// Bấm đúp: cú đầu mở bảng, đóng bảng hay sang tháng khác, cú sau rơi trúng thứ vừa hiện ra dưới ngón tay. Bỏ cú sau.
// Phím và mã tự gọi thì detail bằng 0, không bị bỏ. Mũi tên ngày, tháng không gọi vuaDoi() nên bấm liền tay vẫn ăn.
let lucDoi = -500;
const vuaDoi = () => { lucDoi = performance.now(); };
const laCuSau = (e) => e.detail && e.timeStamp - lucDoi < 500;
// Danh sách chọn xổ ra, ô nhập bật bàn phím ngay lúc nhấn xuống, chưa tới click.
document.addEventListener('mousedown', (e) => { if (laCuSau(e)) e.preventDefault(); }, true);
document.addEventListener('click', (e) => {
  if (laCuSau(e)) {
    e.stopPropagation();
    e.preventDefault();
  } else if (e.target.closest('summary')) vuaDoi();
}, true);

// Vận tốc (px mỗi giây) của 100 ms cuối; ngón tay đã dừng trước khi nhấc thì bằng 0. Máy chậm báo thưa nên lấy ít nhất hai điểm.
function vanToc(vet, luc) {
  const cuoi = vet[vet.length - 1], dau = vet.find(([t], i) => cuoi[0] - t < 100 || i === vet.length - 2);
  return dau !== cuoi && luc - cuoi[0] < 100 ? ((cuoi[1] - dau[1]) / (cuoi[0] - dau[0] || 1)) * 1000 : 0;
}

// Riêng touch-action chưa đủ: đo trên Edge 159, cú chạm trong khoảng một giây sau khi kéo bị nuốt mất nếu ta không tự nhận cử chỉ.
function nhanKeo(vung, dangKeo) {
  vung.addEventListener('touchmove', (e) => { if (dangKeo() && e.cancelable) e.preventDefault(); }, { passive: false });
}

// Một vùng kéo ngang được. s là quãng lệch (px): âm là đang sang tờ sau, dương là tờ trước đang ở lại một phần.
//   dai()        quãng cần đi để sang hẳn tờ kế
//   co(h)        có tờ kế về phía h (1 là sau, -1 là trước) không
//   chuanBi(h)   vẽ sẵn tờ kế phía h
//   ve(s, dai, y)  đặt các tờ theo quãng lệch s; y là chỗ ngón tay đặt xuống, tính từ mép trên của vùng
//   sang(h, con, v)  thả tay đủ đà: đổi hẳn sang tờ kế, còn con px phải đi, đang có vận tốc v
function taoKeo(vung, { dai, co, chuanBi, ve, sang }) {
  const CUNG = 22; // độ cứng lò xo, đủ để về đích trong khoảng 400 ms
  let s = 0, phia = 0, quang = 1, y = 120, khung = 0, giu = null, vuaKeo = false;

  function dat(moi) {
    s = moi;
    const p = Math.sign(s);
    if (p && p !== phia) chuanBi(-p);
    phia = p;
    ve(s, quang, y);
  }
  function yen() {
    cancelAnimationFrame(khung);
    khung = 0;
    giu = null;
    if (phia) dat(0);
  }
  // Lò xo tắt dần tới hạn đưa s về 0, nối tiếp vận tốc v. Tính theo thời gian nên máy chậm vẫn đúng nhịp,
  // nhưng mỗi khung không quá 50 ms để lúc máy khựng (vừa mở app, vừa tải xong) tờ giấy không nhảy cóc.
  function tha(v) {
    if (itDong.matches) return yen();
    const a = s;
    let b = v + CUNG * a, t = 0, truoc = performance.now();
    if (a * b < 0) b = 0; // vẩy quá mạnh cũng không vọt sang tờ bên kia
    const buoc = (luc) => {
      t += Math.min(Math.max(0, luc - truoc), 50) / 1000;
      truoc = luc;
      const x = (a + b * t) * Math.exp(-CUNG * t);
      if (Math.abs(x) < 1) return yen();
      dat(x);
      khung = requestAnimationFrame(buoc);
    };
    khung = requestAnimationFrame(buoc);
  }
  // Trạng thái đã đổi xong và tờ phụ đã vẽ sẵn, chỉ còn chạy nốt quãng con về phía h.
  function chay(h, con, v = 0) {
    quang = dai();
    phia = h;
    s = h * (con ?? quang);
    if (itDong.matches) {
      yen();
      vung.animate([{ opacity: 0.4 }, { opacity: 1 }], 150);
      return;
    }
    dat(s);
    tha(v);
  }

  vung.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button || dangPhong()) return;
    // Tờ đang bay thì chạm vào là bắt lại được.
    cancelAnimationFrame(khung);
    khung = 0;
    if (!phia) quang = dai();
    giu = { id: e.pointerId, x: e.clientX, y: e.clientY, s, khoa: false, vet: [[e.timeStamp, e.clientX]] };
  });
  vung.addEventListener('pointermove', (e) => {
    if (!giu || e.pointerId !== giu.id) return;
    if (!e.buttons) return void tha0(); // chuột đã nhả ở ngoài vùng
    const dx = e.clientX - giu.x, dy = e.clientY - giu.y;
    giu.vet.push([e.timeStamp, e.clientX]);
    if (!giu.khoa) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) < 1.2 * Math.abs(dy)) return void tha0(); // cuộn dọc, để trình duyệt lo
      giu.khoa = vuaKeo = true;
      giu.x = e.clientX;
      if (!phia) y = e.clientY - vung.getBoundingClientRect().top;
      vung.setPointerCapture(e.pointerId);
      return;
    }
    let moi = giu.s + dx;
    // Hết lịch (1900, 2100) thì ghì lại dần chứ không khựng.
    if (moi && !co(-Math.sign(moi))) moi = (moi * quang * 0.3) / (quang + Math.abs(moi));
    dat(moi);
  });
  function tha0() {
    giu = null;
    if (phia) tha(0);
  }
  const het = (e) => {
    // Trình duyệt chỉ bắn click ngay sau lần nhả này; hết lượt thì cho bấm bình thường.
    setTimeout(() => { vuaKeo = false; });
    if (!giu || e.pointerId !== giu.id) return;
    const { khoa, vet } = giu, v = vanToc(vet, e.timeStamp);
    if (!khoa || e.type !== 'pointerup') return tha0();
    giu = null;
    const toi = s + v * 0.18, h = -Math.sign(s); // toi: nơi tờ giấy sẽ tới nếu trôi tiếp theo đà
    if (h && co(h) && -h * toi > quang * 0.28) sang(h, quang - Math.abs(s), v);
    else if (phia) tha(v);
  };
  nhanKeo(vung, () => giu?.khoa);
  vung.addEventListener('pointerup', het);
  vung.addEventListener('pointercancel', het);
  vung.addEventListener('click', (e) => { if (vuaKeo) { e.stopPropagation(); e.preventDefault(); } }, true);

  return { chay, yen };
}

// Bảng trượt từ dưới lên ở màn hình hẹp, hộp ở giữa trên màn hình rộng.
// xinDong() trả về false nếu người dùng muốn ở lại (đang gõ dở).
function taoBang(hop, xinDong = () => true) {
  const dong = () => { if (xinDong()) hop.close(); };
  let tuNen = false, keo = null;
  hop.addEventListener('pointerdown', (e) => { tuNen = e.target === hop; });
  hop.addEventListener('click', (e) => { if (tuNen && e.target === hop) dong(); });
  hop.querySelector('.dong').onclick = dong;
  hop.addEventListener('close', vuaDoi);
  // Bắt phím Esc ở đây vì lần Esc thứ hai liền nhau trình duyệt đóng luôn, không hỏi.
  hop.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); dong(); } };
  // Nút Quay lại của Android bấm hai lần liền thì trình duyệt cứ đóng, không cho ngăn; chưa được phép đóng thì mở lại.
  hop.oncancel = (e) => {
    if (e.target !== hop) return;
    e.preventDefault();
    dong();
    if (hop.open && !e.cancelable) setTimeout(() => { if (!hop.open) moHop(hop); });
  };

  const dau = hop.querySelector('.dau-hop');
  dau.onpointerdown = (e) => {
    if (manRong.matches || !e.isPrimary || e.button || e.target.closest('button')) return;
    const y = new DOMMatrixReadOnly(getComputedStyle(hop).transform).m42; // đang trượt dở cũng bắt được
    keo = { id: e.pointerId, goc: e.clientY - y, y, vet: [[e.timeStamp, e.clientY]] };
    dau.setPointerCapture(e.pointerId);
    hop.style.transition = 'none';
    hop.style.transform = `translateY(${y}px)`;
  };
  dau.onpointermove = (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    const y = e.clientY - keo.goc;
    keo.y = y < 0 ? y / 6 : y;
    keo.vet.push([e.timeStamp, e.clientY]);
    hop.style.transform = `translateY(${keo.y}px)`;
  };
  nhanKeo(dau, () => keo);
  dau.onpointerup = dau.onpointercancel = (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    const toi = keo.y + vanToc(keo.vet, e.timeStamp) * 0.18;
    keo = null;
    hop.style.transition = ''; // bật lại trước khi đóng, để bảng trượt nốt từ chỗ ngón tay vừa buông
    if (e.type === 'pointerup' && toi > hop.offsetHeight * 0.35) dong();
    hop.style.transform = '';
  };
}
function moHop(hop, tieuDiem) {
  if (!hop.open) hop.showModal();
  vuaDoi();
  (tieuDiem || hop.querySelector('h2')).focus();
}

// Bàn phím ảo của iPhone đè lên trang chứ không đẩy trang; bảng phải tự nhích lên để còn thấy nút Lưu.
visualViewport.onresize = visualViewport.onscroll = () => {
  const che = dangPhong() ? 0 : Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty('--phim', `${Math.round(che)}px`);
  document.documentElement.classList.toggle('phong-to', dangPhong());
};
