// Màn hình Lịch (tờ lịch ngày, lưới tháng) và Đổi ngày.
// Nằm trên cùng: lỡ máy lưu phải bộ lẫn cũ mới mà phần dưới lỗi thì vẫn tải được bộ khác, lần mở sau lại chạy.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // Thẻ trình duyệt để lâu ở đường dẫn có đuôi, mở lại thì trang là bản cũ trình duyệt nhớ, mã là bản mới. Xem dòng đầu index.html.
  if (navigator.serviceWorker.controller && location.href.split('#')[0] !== new URL('./', location).href) location.replace('./');
  navigator.serviceWorker.register('sw.js').catch(console.warn);
  // Trang lấy đủ tệp của nó rồi mới cho tải bản mới, kẻo nửa cũ nửa mới.
  addEventListener('load', () => navigator.serviceWorker.controller?.postMessage('tải'));
}

const NAM_DAU = 1900, NAM_CUOI = 2100;
const THU = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const $ = (id) => document.getElementById(id);
const { jdTuNgay, ngayTuJd, sangAm, sangDuong } = AmLich;
const JD_DAU = jdTuNgay(1, 1, NAM_DAU), JD_CUOI = jdTuNgay(31, 12, NAM_CUOI);

const hinh = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const XUONG = hinh('M6 9l6 6 6-6');

const jdHomNay = () => {
  const n = new Date();
  return jdTuNgay(n.getDate(), n.getMonth() + 1, n.getFullYear());
};
const tenThangAm = (a) => `tháng ${a.thang}${a.nhuan ? ' nhuận' : ''}`;
const hoa = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const khoang = (n) => (n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n === -1 ? 'Hôm qua' : n > 0 ? `Còn ${n.toLocaleString('vi')} ngày` : `${(-n).toLocaleString('vi')} ngày trước`);

// Tên người do gia đình tự gõ, phải thoát ký tự trước khi đưa vào trang.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);

let dsNha = []; // mọi ngày trong sổ gia đình, loai là gio, sinh hoặc cuoi; gio.js điền vào
let homNay = jdHomNay();
let chon = homNay;

function ngayLe(jd, d, a) {
  const ds = [];
  const them = (le, nam, am) => { if (le && nam >= le[1]) ds.push({ loai: 'le', ten: le[0], nghi: nam >= le[2], am }); };
  them(LE_DUONG[`${d.ngay}/${d.thang}`], d.nam, false);
  if (!a.nhuan) them(LE_AM[`${a.ngay}/${a.thang}`], a.nam, true);
  if (a.thang === 12 && a.ngay >= 29 && sangAm(jd + 1).thang === 1) ds.push({ loai: 'le', ten: 'Giao thừa', nghi: true, am: true });
  for (const g of dsNha) {
    if (g.an || !NgayGio.laNgayGio(g, jd, a)) continue;
    const lan = lanThu(g, (g.lich === 'dương' ? d : a).nam);
    if (lan >= 0) ds.push({ loai: g.loai, ten: tenDip(g), phu: g.loai === 'gio' ? g.noi : lan ? `tròn ${lan} ${SO[g.loai].dem}` : '', lan });
  }
  return ds;
}
// Đã mấy năm kể từ năm mất, năm sinh hay năm cưới; 0 là không rõ. Năm mất ghi nhầm sang tương lai cũng coi như không rõ, kẻo lịch thôi nhắc giỗ.
function lanThu(g, nam) {
  const goc = +(g.namMat || g.namSinh || g.namCuoi);
  return goc && goc <= (g.lich === 'dương' ? ngayTuJd(homNay) : sangAm(homNay)).nam ? nam - goc : 0;
}
const laNgayNghi = (le) => le.some((l) => l.nghi);
const laNgayDo = (jd, le) => jd % 7 === 6 || laNgayNghi(le);
// Mực in tờ lịch: ngày nghỉ lễ đỏ, ngày giỗ đen kể cả khi rơi vào chủ nhật, chủ nhật đỏ, còn lại xanh.
const mucIn = (jd, le) => (laNgayNghi(le) ? 'do' : le.some((l) => l.loai === 'gio') ? 'gio' : jd % 7 === 6 ? 'do' : '');
const moTaNgay = (jd, d, a, le) => [`${THU[jd % 7]} ${d.ngay} tháng ${d.thang}`, `âm lịch ngày ${a.ngay} ${tenThangAm(a)}`, ...le.map((l) => l.ten)].join(', ');

// ---- Tờ lịch của một ngày
let moChiTiet = matchMedia('(min-width: 640px) and (min-height: 700px)').matches;

const dauTo = (jd, d) => `<header><b>${THU[jd % 7]}</b><span>Tháng ${d.thang}, ${d.nam}</span></header>`;
const daiAm = (a) => `<b class="so">${a.ngay}</b><span><b>${hoa(tenThangAm(a))} âm\u00a0lịch</b><br>năm ${AmLich.canChiNam(a.nam)}</span>`;

function veTo(o, jd) {
  const d = ngayTuJd(jd), a = sangAm(jd), le = ngayLe(jd, d, a), tiet = AmLich.tietKhi(jd);
  o.className = `to ${mucIn(jd, le)}`;
  o.innerHTML = `${dauTo(jd, d)}
    <p class="so">${d.ngay}</p>
    <div class="dip">${le.map((l) => `<p><i class="dau ${l.loai}"></i><b>${esc(l.ten)}</b>${l.nghi ? ', <span>nghỉ lễ</span>' : ''}${l.phu ? `${l.loai === 'gio' ? '<br>' : ', '}<span>${esc(l.phu)}</span>` : ''}</p>`).join('')
      || `<p>Ngày ${AmLich.canChiNgay(jd)}, <span>tiết ${tiet.ten}</span></p>`}</div>
    <details${moChiTiet ? ' open' : ''}>
      <summary class="dai">${daiAm(a)}${XUONG}</summary>
      <dl>
        <div><dt>Ngày</dt><dd>${AmLich.canChiNgay(jd)}</dd></div>
        <div><dt>Tháng</dt><dd>${AmLich.canChiThang(a.thang, a.nam)}${a.nhuan ? ' (nhuận)' : ''}</dd></div>
        <div><dt>Tiết khí</dt><dd>${tiet.ten}${tiet.batDau ? ', từ hôm nay' : ''}</dd></div>
      </dl>
      <h2>Giờ hoàng đạo</h2>
      <ul>${AmLich.gioHoangDao(jd).map((g) => `<li><b>${g.ten}</b> ${g.tu}–${g.den} giờ</li>`).join('')}</ul>
    </details>`;
}

// ---- Lưới tháng. Tháng đánh số liền nhau: i = năm * 12 + tháng - 1.
const soThang = (jd) => { const { thang, nam } = ngayTuJd(jd); return nam * 12 + thang - 1; };
const dauThang = (i) => jdTuNgay(1, (i % 12) + 1, Math.floor(i / 12));
const coThang = (i) => i >= NAM_DAU * 12 && i < (NAM_CUOI + 1) * 12;
// Sang tháng khác thì chọn hôm nay nếu có trong tháng, không thì ngày 1, để tờ lịch luôn khớp với tháng đang xem.
const ngayTrongThang = (i) => (soThang(homNay) === i ? homNay : dauThang(i));

function veLuoi(o, jdChon) {
  const i = soThang(jdChon), dau = dauThang(i), cuoi = dauThang(i + 1) - 1;
  let html = '';
  for (let jd = dau - (dau % 7); jd <= cuoi + 6 - (cuoi % 7); jd++) {
    const d = ngayTuJd(jd), a = sangAm(jd), le = ngayLe(jd, d, a);
    const lop = [
      (jd < dau || jd > cuoi) && 'ngoai', jd === homNay && 'nay', laNgayDo(jd, le) && 'do', laNgayNghi(le) && 'nghi', (a.ngay === 1 || a.ngay === 15) && 'ram',
      ...['le', 'gio', 'sinh', 'cuoi'].filter((x) => le.some((l) => l.loai === x)),
    ].filter(Boolean).join(' ');
    html += `<button data-jd="${jd}" class="${lop}" aria-label="${esc(moTaNgay(jd, d, a, le))}" aria-pressed="${jd === jdChon}" tabindex="${jd === jdChon ? 0 : -1}"${jd < JD_DAU || jd > JD_CUOI ? ' disabled' : ''}>`
      + `<b>${d.ngay}</b><i>${a.ngay === 1 ? `1/${a.thang}${a.nhuan ? 'n' : ''}` : a.ngay}</i></button>`;
  }
  o.innerHTML = html;
}

function veLich() {
  const i = soThang(chon), d = ngayTuJd(chon), a = sangAm(chon), le = ngayLe(chon, d, a);
  const dangTrongLuoi = $('luoi').contains(document.activeElement);
  veTo($('toLich'), chon);
  veLuoi($('luoi'), chon);
  if (dangTrongLuoi) $('luoi').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  // Cuốn lịch mỏng dần tới cuối năm, như bloc thật.
  $('bloc').style.setProperty('--day', `${2 + Math.ceil((jdTuNgay(31, 12, d.nam) - chon) / 30)}px`);
  $('ngayTruoc').disabled = chon === JD_DAU;
  $('ngaySau').disabled = chon === JD_CUOI;
  $('truoc').disabled = !coThang(i - 1);
  $('sau').disabled = !coThang(i + 1);

  const am1 = sangAm(dauThang(i)), am2 = sangAm(dauThang(i + 1) - 1), motThang = am1.thang === am2.thang && am1.nhuan === am2.nhuan;
  $('tenThang').textContent = `Tháng ${d.thang}, ${d.nam}`;
  $('thangAm').textContent = (am1.nam !== am2.nam ? `Tháng ${am1.thang === 12 ? 'Chạp' : am1.thang} đến tháng Giêng `
    : `${hoa(tenThangAm(am1))}${motThang ? '' : ` đến ${am1.nhuan || am2.nhuan ? tenThangAm(am2) : am2.thang}`} âm, `) + AmLich.canChiNam(am2.nam);

  // Chỉ giải thích những dấu đang có trong tháng.
  for (const o of $('chuThich').children) o.hidden = !$('luoi').querySelector(`.${o.firstChild.classList.item(o.firstChild.classList.length - 1)}`);
  $('docTo').textContent = moTaNgay(chon, d, a, le);
  $('tomTat').innerHTML = `<b>${THU[chon % 7]} ${d.ngay}/${d.thang}</b><br>${a.nhuan ? `${a.ngay}/${a.thang} nhuận` : `${a.ngay} ${tenThangAm(a)}`} âm`;
  // Nhiều dịp quá thì gói lại, kẻo dải này che mất lưới.
  $('tomViec').innerHTML = le.slice(0, le.length > 2 ? 1 : 2).map((l) => `<span><i class="dau ${l.loai}"></i>${esc(l.ten)}</span>`).join('')
    + (le.length > 2 ? `<span>và ${le.length - 1} dịp nữa</span>` : '');
  veNep();
}

// ---- Thanh nẹp: nói mình đang ở đâu, và nói thay tờ lịch khi tờ lịch đã cuộn khuất.
let khuat = false;
function veNep() {
  const man = document.body.dataset.man, lich = man === 'lich';
  $('tieuDe').textContent = lich ? khoang(chon - homNay) : 'Sổ gia đình';
  $('homNay').hidden = !lich || chon === homNay;
  $('moDoi').hidden = !lich;
  $('tieuDe').hidden = lich && khuat;
  $('tomTat').hidden = !lich || !khuat;
  $('tomViec').hidden = $('tomTat').hidden || !$('tomViec').textContent;
}

function xemNgay(jd) {
  chon = Math.min(Math.max(jd, JD_DAU), JD_CUOI);
  keoNgay.yen();
  keoThang.yen();
  $('bloc').style.removeProperty('--giu');
  veLich();
}
function xemThang(thang, nam) { xemNgay(ngayTrongThang(nam * 12 + thang - 1)); }
function doiThang(buoc) {
  const i = soThang(chon) + buoc;
  if (!coThang(i)) return;
  xemNgay(ngayTrongThang(i));
  $('tomViec').textContent = ''; // đang lật tháng thì thôi dải tên dịp, kẻo nó che mất mũi tên đang bấm
  veNep();
}

// ---- Chuyển động. Đổi ngày xong hẳn rồi mới cho tờ cũ bay đi, nên bấm nhanh mấy cũng không phải chờ.
// keo, con, v: vùng vừa được thả tay, quãng còn lại và vận tốc của nó.
function lat(doi, keo, con, v) {
  const cu = chon;
  doi();
  if (chon === cu) return;
  const h = Math.sign(chon - cu);
  veTo($('toPhu'), cu);
  keoNgay.chay(h, ...(keo === keoNgay ? [con, v] : []));
  if (soThang(cu) === soThang(chon)) return;
  veLuoi($('luoiPhu'), cu);
  keoThang.chay(h, ...(keo === keoThang ? [con, v] : []));
}
// Bấm hay vuốt ở phần tháng thì chỗ đang chạm (moc) phải đứng yên dưới ngón tay, dù tờ lịch bên trên dài ra hay ngắn lại.
function latThang(moc, ...viec) {
  const cao = () => moc.getBoundingClientRect().top, cu = cao();
  lat(...viec);
  scrollBy(0, cao() - cu);
  const hut = cu - cao(); // trang đã ở đỉnh, không cuộn lên thêm được, thì để tờ lịch dài như cũ
  if (hut > 0) $('bloc').style.setProperty('--giu', `${$('bloc').offsetHeight + hut}px`);
}

// Tờ trên rách từ góc phải: xoay quanh góc trái còn dính nẹp rồi rơi. Bù phần xoay để tờ giấy vẫn nằm đúng dưới ngón tay.
const keoNgay = taoKeo($('bloc'), {
  dai: () => $('bloc').offsetWidth * 1.15,
  co: (h) => chon + h >= JD_DAU && chon + h <= JD_CUOI,
  chuanBi: (h) => veTo($('toPhu'), chon + h),
  ve(s, dai, y) {
    const lich = $('toLich'), phu = $('toPhu'), [tren, duoi] = s > 0 ? [phu, lich] : [lich, phu];
    const di = s > 0 ? dai - s : -s, q = Math.min(di / dai, 1);
    const goc = itDong.matches ? 0 : 0.15 * q * (2 - q);
    phu.hidden = !s;
    duoi.classList.remove('bay');
    duoi.style = `--bong:${0.14 * (1 - q)}`;
    tren.classList.toggle('bay', s !== 0);
    tren.style = s ? `transform:translate(${y * Math.sin(goc) - di}px, ${goc * 300 * q}px) rotate(${goc}rad);opacity:${3 - 3 * q}` : '';
  },
  sang: (h, con, v) => lat(() => xemNgay(chon + h), keoNgay, con, v),
});
const keoThang = taoKeo($('khungLuoi'), {
  dai: () => $('khungLuoi').offsetWidth + 16,
  co: (h) => coThang(soThang(chon) + h),
  chuanBi: (h) => veLuoi($('luoiPhu'), ngayTrongThang(soThang(chon) + h)),
  ve(s, dai) {
    $('luoiPhu').hidden = !s;
    $('luoi').style.transform = s ? `translateX(${s}px)` : '';
    $('luoiPhu').style.transform = `translateX(${s - Math.sign(s) * dai}px)`;
  },
  sang: (h, con, v) => latThang($('khungLuoi'), () => doiThang(h), keoThang, con, v),
});

$('ngayTruoc').onclick = () => lat(() => xemNgay(chon - 1));
$('ngaySau').onclick = () => lat(() => xemNgay(chon + 1));
$('truoc').onclick = () => latThang($('truoc'), () => doiThang(-1));
$('sau').onclick = () => latThang($('sau'), () => doiThang(1));
$('homNay').onclick = () => { lat(() => xemNgay(homNay)); vuaDoi(); };
$('luoi').onclick = (e) => {
  const o = e.target.closest('button'), thang = soThang(chon);
  if (!o) return;
  latThang($('khungLuoi'), () => xemNgay(+o.dataset.jd));
  if (soThang(chon) !== thang) vuaDoi();
  // Dải tên dịp vừa hiện dưới nẹp có thể che đúng ô vừa bấm.
  if (!$('tomViec').hidden) $('luoi').querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', behavior: kieuCuon() });
};
$('luoi').onkeydown = (e) => {
  const buoc = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], thang = { PageUp: -1, PageDown: 1 }[e.key];
  if (buoc) xemNgay(chon + buoc);
  else if (thang) doiThang(thang);
  else return;
  e.preventDefault();
};
// Sự kiện toggle không nổi bọt nên bắt ở pha đi xuống. Đã mở chi tiết thì sang ngày khác vẫn mở.
$('toLich').addEventListener('toggle', (e) => {
  const vuaMo = e.target.open && !moChiTiet;
  moChiTiet = e.target.open;
  if (vuaMo) e.target.scrollIntoView({ block: 'nearest', behavior: kieuCuon() });
  if (!moChiTiet) $('bloc').style.removeProperty('--giu'); // vừa gập lại thì tờ lịch phải ngắn theo
}, true);

const kieuCuon = () => (itDong.matches ? 'auto' : 'smooth');
const lenDau = () => scrollTo({ top: 0, behavior: kieuCuon() });
$('tomTat').onclick = lenDau;
new IntersectionObserver(([e]) => {
  khuat = !e.isIntersecting && !$('lich').hidden && e.boundingClientRect.top < innerHeight / 2;
  veNep();
}, { rootMargin: `-${document.querySelector('.nep').offsetHeight}px 0px 0px` }).observe($('ngaySau'));

function moThe(the) {
  if (loc) { loc = ''; veGio(); } // đang xem riêng một loại mà quay lại sau thì phải thấy đủ, kẻo tưởng mất ngày giỗ
  document.body.dataset.man = the;
  for (const id of ['lich', 'gio']) $(id).hidden = id !== the;
  for (const nut of document.querySelectorAll('nav button')) {
    if (nut.dataset.the === the) nut.setAttribute('aria-current', 'page');
    else nut.removeAttribute('aria-current');
  }
  khuat = false;
  veNep();
  $('tinNhanh').textContent = ''; // tin của thẻ cũ, ở lại chỉ che nút của thẻ này
  scrollTo(0, 0);
  if (the === 'gio') taiGio(); // người khác vừa thêm thì thấy ngay
}
for (const nut of document.querySelectorAll('nav button')) nut.onclick = () => moThe(nut.dataset.the);

// ---- Chọn tháng
const namDung = (chu, den = NAM_CUOI) => /^\d{4}$/.test(chu) && +chu >= NAM_DAU && +chu <= den;
const day = (tu, den) => Array.from({ length: den - tu + 1 }, (_, i) => [tu + i, tu + i]);

function veChonThang(xong) {
  const chu = $('oNamXem').value, dung = namDung(chu);
  $('tenNam').textContent = dung ? AmLich.canChiNam(+chu) : '';
  $('loiThang').textContent = dung || (!xong && chu.length < 4) ? '' : `Lịch có từ năm ${NAM_DAU} đến ${NAM_CUOI}.`;
  $('namTruoc').disabled = !dung || +chu === NAM_DAU;
  $('namSau').disabled = !dung || +chu === NAM_CUOI;
  $('cacThang').innerHTML = day(1, 12).map(([t]) => {
    const i = chu * 12 + t - 1;
    return `<button type="button" data-thang="${t}" aria-pressed="${dung && i === soThang(chon)}"${i === soThang(homNay) ? ' class="nay"' : ''}${dung ? '' : ' disabled'}>Tháng ${t}</button>`;
  }).join('');
}
function doiNamXem(buoc) {
  $('oNamXem').value = +$('oNamXem').value + buoc;
  veChonThang();
}
function toiThang(thang) {
  $('hopThang').close();
  lat(() => xemThang(thang, +$('oNamXem').value));
}
$('chonThang').onclick = () => {
  $('oNamXem').value = ngayTuJd(chon).nam;
  veChonThang();
  moHop($('hopThang'));
};
$('oNamXem').oninput = () => veChonThang();
$('namTruoc').onclick = () => doiNamXem(-1);
$('namSau').onclick = () => doiNamXem(1);
$('cacThang').onclick = (e) => { const n = e.target.closest('button'); if (n) toiThang(+n.dataset.thang); };
$('mauThang').onsubmit = (e) => { e.preventDefault(); if (namDung($('oNamXem').value)) toiThang(ngayTuJd(chon).thang); else veChonThang(true); };
taoBang($('hopThang'));
// Ô năm đã đủ bốn chữ số thì gõ thêm không vào, nên chạm vào là bôi đen sẵn để gõ đè.
document.addEventListener('click', (e) => { if (e.target.maxLength === 4) e.target.setSelectionRange(0, 4); });

// ---- Đổi ngày
let jdDoi = homNay;
let ngayMuon = 1; // ngày người dùng đã chọn: lướt qua tháng thiếu rồi sang tháng đủ thì phải trở lại đúng ngày ấy
const doiTuAm = () => $('mauDoi').chieu.value === 'am';
function dienO(o, muc, giaTri) {
  o.innerHTML = muc.map(([v, ten]) => `<option value="${v}">${ten}</option>`).join('');
  o.value = giaTri;
  if (o.selectedIndex < 0) o.selectedIndex = o.options.length - 1;
}
// Âm lịch dừng ở 2099 vì cuối năm âm 2100 đã sang 2101 dương lịch.
const namCuoiDoi = () => (doiTuAm() ? NAM_CUOI - 1 : NAM_CUOI);

function datNgayDoi(jd) {
  const n = doiTuAm() ? sangAm(jd) : ngayTuJd(jd);
  $('dNam').value = Math.min(Math.max(n.nam, NAM_DAU), namCuoiDoi());
  ngayMuon = n.ngay;
  capNhatDoi(n.nhuan ? `${n.thang}n` : String(n.thang));
}

function capNhatDoi(thangCu = $('dThang').value) {
  const nam = +$('dNam').value, tuAm = doiTuAm(), dung = namDung($('dNam').value, namCuoiDoi());
  $('loiDoi').textContent = dung ? '' : `Nhập năm từ ${NAM_DAU} đến ${namCuoiDoi()}.`;
  $('xemLich').disabled = !dung;
  $('ketQua').classList.toggle('trong', !dung); // đừng để kết quả của năm cũ nằm đó
  if (!dung) return;
  const cacThang = [];
  for (let t = 1; t <= 12; t++) {
    cacThang.push([t, t]);
    if (tuAm && sangDuong(1, t, nam, true) !== null) cacThang.push([`${t}n`, `${t} nhuận`]);
  }
  // Đổi sang năm không nhuận thì về tháng thường cùng số.
  dienO($('dThang'), cacThang, cacThang.some(([v]) => String(v) === thangCu) ? thangCu : parseInt(thangCu, 10));
  const thang = parseInt($('dThang').value, 10), nhuan = $('dThang').value.endsWith('n'); // tháng nhuận mang giá trị "6n"
  const soNgay = tuAm ? (sangDuong(30, thang, nam, nhuan) === null ? 29 : 30) : dauThang(nam * 12 + thang) - jdTuNgay(1, thang, nam);
  dienO($('dNgay'), day(1, soNgay), ngayMuon);
  if (ngayMuon > soNgay) $('loiDoi').textContent = `Tháng này chỉ có ${soNgay} ngày.`;

  const ngay = +$('dNgay').value;
  jdDoi = tuAm ? sangDuong(ngay, thang, nam, nhuan) : jdTuNgay(ngay, thang, nam);
  const d = ngayTuJd(jdDoi), a = sangAm(jdDoi);
  $('ketQua').className = tuAm ? 'to' : 'to am';
  $('ketQua').innerHTML = `<header><b>${tuAm ? 'Dương lịch' : 'Âm lịch'}</b><span>${THU[jdDoi % 7]}</span></header>
    <p class="so">${tuAm ? d.ngay : a.ngay}</p>
    <p class="cau"><b>Ngày ${tuAm ? `${d.ngay} tháng ${d.thang}, ${d.nam}` : `${a.ngay} ${tenThangAm(a)}, ${a.nam}`}</b><br>năm ${AmLich.canChiNam(a.nam)}</p>`;
}
$('mauDoi').oninput = $('mauDoi').onchange = (e) => {
  // Đổi chiều thì giữ nguyên ngày đang xem, chỉ viết lại theo lịch kia.
  if (e.target.name === 'chieu') return datNgayDoi(jdDoi);
  if (e.target === $('dNgay')) ngayMuon = +$('dNgay').value;
  capNhatDoi();
  if (e.type === 'input' && $('dNam').value.length < 4) $('loiDoi').textContent = ''; // đang gõ dở năm thì khoan báo lỗi
  // Bàn phím đang bật có thể che mất kết quả. Chỉ cuộn lúc đang gõ: chạm sang nút khác cũng bắn change, cuộn lúc ấy là bấm hụt.
  if (e.type === 'input' && !$('xemLich').disabled) $('ketQua').scrollIntoView({ block: 'nearest' });
};
$('mauDoi').onsubmit = (e) => e.preventDefault();
$('moDoi').onclick = () => { datNgayDoi(chon); moHop($('hopDoi')); };
$('xemLich').onclick = () => { $('hopDoi').close(); lat(() => xemNgay(jdDoi)); lenDau(); };
taoBang($('hopDoi'));

// Sang ngày mới thì luôn về tờ của hôm nay, kẻo sáng ra mở app lại nhìn nhầm tờ đang xem dở hôm trước.
function sangNgay() {
  const moi = jdHomNay();
  if (document.hidden || moi === homNay) return;
  homNay = moi;
  nho.ghi('ngay', homNay);
  lat(() => xemNgay(homNay));
  veSapToi();
  loc = '';
  veGio();
}
document.addEventListener('visibilitychange', sangNgay);
setInterval(sangNgay, 60000); // máy để mở suốt đêm

// Tải lại trang thì app về tờ hôm nay, nên đừng để trình duyệt cuộn tới chỗ đang xem dở của thẻ khác.
history.scrollRestoration = 'manual';
xemNgay(homNay);
datNgayDoi(homNay);
