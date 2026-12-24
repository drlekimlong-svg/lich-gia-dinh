const NAM_DAU = 1900, NAM_CUOI = 2100;
const THU = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const $ = (id) => document.getElementById(id);
const { jdTuNgay, ngayTuJd, sangAm, sangDuong } = AmLich;

const jdHomNay = () => {
  const n = new Date();
  return jdTuNgay(n.getDate(), n.getMonth() + 1, n.getFullYear());
};
const tenThangAm = (a) => `tháng ${a.thang}${a.nhuan ? ' nhuận' : ''}`;

// Tên người do gia đình tự gõ, phải thoát ký tự trước khi đưa vào trang.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);

let dsGio = []; // gio.js điền vào
let homNay = jdHomNay();
let chon = homNay;

function ngayLe(jd, d, a) {
  const ds = [];
  const them = (le, nam) => { if (le && nam >= le[1]) ds.push({ ten: le[0], nghi: nam >= le[2] }); };
  them(LE_DUONG[`${d.ngay}/${d.thang}`], d.nam);
  if (!a.nhuan) them(LE_AM[`${a.ngay}/${a.thang}`], a.nam);
  if (a.thang === 12 && a.ngay >= 29 && sangAm(jd + 1).thang === 1) ds.push({ ten: 'Giao thừa', nghi: true });
  for (const g of dsGio) if (!g.an && NgayGio.laNgayGio(g, jd, a)) ds.push({ ten: `Giỗ ${g.ten}`, gio: true, phu: g.noi });
  return ds;
}

function veThang() {
  const { thang, nam } = ngayTuJd(chon);
  const dau = jdTuNgay(1, thang, nam);
  const cuoi = (thang === 12 ? jdTuNgay(1, 1, nam + 1) : jdTuNgay(1, thang + 1, nam)) - 1;
  $('chonThang').value = thang;
  $('chonNam').value = nam;
  $('truoc').disabled = thang === 1 && nam === NAM_DAU;
  $('sau').disabled = thang === 12 && nam === NAM_CUOI;
  $('homNay').hidden = homNay >= dau && homNay <= cuoi && chon === homNay;

  const am1 = sangAm(dau), am2 = sangAm(cuoi);
  const viet = (a) => `${tenThangAm(a)} năm ${AmLich.canChiNam(a.nam)}`;
  $('thangAm').textContent = 'Âm lịch: ' + (am1.nam === am2.nam ? `${tenThangAm(am1)} đến ${viet(am2)}` : `${viet(am1)} đến ${viet(am2)}`);

  let html = '';
  const batDau = dau - (dau % 7), ketThuc = cuoi + 6 - (cuoi % 7);
  for (let jd = batDau; jd <= ketThuc; jd++) {
    const d = ngayTuJd(jd), a = sangAm(jd), le = ngayLe(jd, d, a);
    const lop = [
      d.thang !== thang && 'ngoai', jd === homNay && 'nay', jd % 7 === 6 && 'cn',
      le.some((l) => l.nghi) && 'nghi', le.some((l) => !l.gio) && 'le', le.some((l) => l.gio) && 'gio', (a.ngay === 1 || a.ngay === 15) && 'ram',
    ].filter(Boolean).join(' ');
    const doc = [`${THU[jd % 7]} ${d.ngay} tháng ${d.thang}`, `âm lịch ngày ${a.ngay} ${tenThangAm(a)}`, ...le.map((l) => l.ten)].join(', ');
    html += `<button data-jd="${jd}" class="${lop}" aria-label="${esc(doc)}" aria-pressed="${jd === chon}"${d.nam < NAM_DAU || d.nam > NAM_CUOI ? ' disabled' : ''}>`
      + `<b>${d.ngay}</b><i>${a.ngay === 1 ? `1/${a.thang}${a.nhuan ? 'n' : ''}` : a.ngay}</i></button>`;
  }
  $('luoi').innerHTML = html;
}

function veToLich() {
  const d = ngayTuJd(chon), a = sangAm(chon), le = ngayLe(chon, d, a), tiet = AmLich.tietKhi(chon);
  const cach = chon - homNay;
  const khoang = cach === 0 ? 'Hôm nay' : cach === 1 ? 'Ngày mai' : cach === -1 ? 'Hôm qua' : cach > 0 ? `Còn ${cach} ngày` : `${-cach} ngày trước`;
  $('toLich').className = chon % 7 === 6 || le.some((l) => l.nghi) ? 'do' : '';
  $('toLich').innerHTML = `
    <div class="dau-to"><span>${THU[chon % 7]}</span><span>${khoang}</span></div>
    <div class="hai-lich">
      <div class="duong"><small>Dương lịch</small><strong>${d.ngay}</strong><span>Tháng ${d.thang}<br>năm ${d.nam}</span></div>
      <div class="am"><small>Âm lịch</small><strong>${a.ngay}</strong><span>${tenThangAm(a).replace('t', 'T')}<br>năm ${AmLich.canChiNam(a.nam)}</span></div>
    </div>
    ${le.length ? `<ul class="su-kien">${le.map((l) => `<li${l.gio ? ' class="gio"' : ''}>${esc(l.ten)}${l.nghi ? ' <em>nghỉ lễ</em>' : ''}${l.phu ? ` <em>${esc(l.phu)}</em>` : ''}</li>`).join('')}</ul>` : ''}
    <dl>
      <div><dt>Ngày</dt><dd>${AmLich.canChiNgay(chon)}</dd></div>
      <div><dt>Tháng</dt><dd>${AmLich.canChiThang(a.thang, a.nam)}${a.nhuan ? ' (nhuận)' : ''}</dd></div>
      <div><dt>Tiết khí</dt><dd>${tiet.ten}${tiet.batDau ? ' (bắt đầu hôm nay)' : ''}</dd></div>
    </dl>
    <h2>Giờ hoàng đạo</h2>
    <ul class="hoang-dao">${AmLich.gioHoangDao(chon).map((g) => `<li><b>${g.ten}</b> ${g.tu}–${g.den} giờ</li>`).join('')}</ul>`;
}

function xemNgay(jd) {
  chon = Math.min(Math.max(jd, jdTuNgay(1, 1, NAM_DAU)), jdTuNgay(31, 12, NAM_CUOI));
  const dangTrongLuoi = $('luoi').contains(document.activeElement);
  veThang();
  veToLich();
  if (dangTrongLuoi) $('luoi').querySelector('[aria-pressed="true"]').focus();
}

// Sang tháng khác thì chọn hôm nay nếu có trong tháng, không thì ngày 1, để tờ lịch luôn khớp với tháng đang xem.
function xemThang(thang, nam) {
  const n = ngayTuJd(homNay);
  xemNgay(n.thang === thang && n.nam === nam ? homNay : jdTuNgay(1, thang, nam));
}
function doiThang(buoc) {
  const { thang, nam } = ngayTuJd(chon);
  const i = nam * 12 + thang - 1 + buoc;
  if (i >= NAM_DAU * 12 && i < (NAM_CUOI + 1) * 12) xemThang((i % 12) + 1, Math.floor(i / 12));
}

function moThe(the) {
  for (const id of ['lich', 'gio', 'doi']) $(id).hidden = id !== the;
  for (const nut of document.querySelectorAll('nav button')) {
    if (nut.dataset.the === the) nut.setAttribute('aria-current', 'page');
    else nut.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
}

// Đổi ngày
const doiTuAm = () => $('mauDoi').chieu.value === 'am';
const day = (tu, den) => Array.from({ length: den - tu + 1 }, (_, i) => [tu + i, tu + i]);
function dienO(o, muc, giaTri) {
  o.innerHTML = muc.map(([v, ten]) => `<option value="${v}">${ten}</option>`).join('');
  o.value = giaTri;
  if (o.selectedIndex < 0) o.selectedIndex = o.options.length - 1;
}
// Tháng nhuận mang giá trị "6n".
const docThang = () => ({ thang: parseInt($('dThang').value, 10), nhuan: $('dThang').value.endsWith('n') });

function datNgayDoi(jd) {
  const n = doiTuAm() ? sangAm(jd) : ngayTuJd(jd);
  // Âm lịch dừng ở 2099 vì cuối năm âm 2100 đã sang 2101 dương lịch.
  dienO($('dNam'), day(NAM_DAU, doiTuAm() ? NAM_CUOI - 1 : NAM_CUOI), Math.max(n.nam, NAM_DAU));
  capNhatDoi(n.nhuan ? `${n.thang}n` : String(n.thang), n.ngay);
}

function capNhatDoi(thangCu = $('dThang').value, ngayCu = $('dNgay').value) {
  const nam = +$('dNam').value, tuAm = doiTuAm();
  const cacThang = [];
  for (let t = 1; t <= 12; t++) {
    cacThang.push([t, t]);
    if (tuAm && sangDuong(1, t, nam, true) !== null) cacThang.push([`${t}n`, `${t} nhuận`]);
  }
  // Đổi sang năm không nhuận thì về tháng thường cùng số.
  dienO($('dThang'), cacThang, cacThang.some(([v]) => String(v) === thangCu) ? thangCu : parseInt(thangCu, 10));
  const { thang, nhuan } = docThang();
  const soNgay = tuAm
    ? (sangDuong(30, thang, nam, nhuan) === null ? 29 : 30)
    : (thang === 12 ? 31 : jdTuNgay(1, thang + 1, nam) - jdTuNgay(1, thang, nam));
  dienO($('dNgay'), day(1, soNgay), ngayCu);

  const jd = jdDangDoi(), d = ngayTuJd(jd), a = sangAm(jd);
  const duong = `${d.ngay} tháng ${d.thang}, ${d.nam}`, am = `${a.ngay} ${tenThangAm(a)}, ${AmLich.canChiNam(a.nam)}`;
  $('ketQua').innerHTML = `<small>${tuAm ? 'Dương lịch là' : 'Âm lịch là'}</small><strong>${tuAm ? duong : am}</strong>`
    + `<span>${THU[jd % 7]}${tuAm ? `, năm ${AmLich.canChiNam(a.nam)}` : `, năm âm lịch ${a.nam}`}</span>`;
}
function jdDangDoi() {
  const ngay = +$('dNgay').value, nam = +$('dNam').value, { thang, nhuan } = docThang();
  return doiTuAm() ? sangDuong(ngay, thang, nam, nhuan) : jdTuNgay(ngay, thang, nam);
}

// Gắn sự kiện
dienO($('chonThang'), day(1, 12).map(([v]) => [v, `Tháng ${v}`]), 1);
dienO($('chonNam'), day(NAM_DAU, NAM_CUOI), 2000);
$('chonThang').onchange = $('chonNam').onchange = () => xemThang(+$('chonThang').value, +$('chonNam').value);
$('truoc').onclick = () => doiThang(-1);
$('sau').onclick = () => doiThang(1);
$('homNay').onclick = () => xemNgay(homNay);
$('luoi').onclick = (e) => { const o = e.target.closest('button'); if (o) xemNgay(+o.dataset.jd); };

let cham = null;
$('luoi').addEventListener('touchstart', (e) => { cham = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
$('luoi').addEventListener('touchend', (e) => {
  if (!cham) return;
  const ngang = e.changedTouches[0].clientX - cham.clientX, doc = e.changedTouches[0].clientY - cham.clientY;
  if (Math.abs(ngang) > 50 && Math.abs(ngang) > 2 * Math.abs(doc)) doiThang(ngang < 0 ? 1 : -1);
});

for (const nut of document.querySelectorAll('nav button')) nut.onclick = () => moThe(nut.dataset.the);
let jdDoi = homNay;
$('mauDoi').onchange = (e) => {
  // Đổi chiều thì giữ nguyên ngày đang xem, chỉ viết lại theo lịch kia.
  if (e.target.name === 'chieu') datNgayDoi(jdDoi); else capNhatDoi();
  jdDoi = jdDangDoi();
};
$('xemLich').onclick = () => { xemNgay(jdDoi); moThe('lich'); };

// App để mở qua đêm thì "hôm nay" phải tự sang ngày mới.
document.addEventListener('visibilitychange', () => {
  const moi = jdHomNay();
  if (document.hidden || moi === homNay) return;
  const dangXemHomNay = chon === homNay;
  homNay = moi;
  xemNgay(dangXemHomNay ? homNay : chon);
});

xemNgay(homNay);
datNgayDoi(homNay);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(console.warn);
