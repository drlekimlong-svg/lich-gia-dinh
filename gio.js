// Màn hình Ngày giỗ. Dùng chung các hàm trong app.js.
const LOI = {
  SAI_MA: 'Mã gia đình không đúng.',
  CHUA_DAT_MA: 'Bảng tính chưa đặt mã gia đình.',
  SAI_DU_LIEU: 'Có ô chưa đúng, xem lại giúp.',
  CO_NGUOI_SUA: 'Có người vừa sửa ngày giỗ này. Bấm Lưu lần nữa nếu muốn thay bằng nội dung đang nhập.',
  MAY_CHU: 'Máy chủ đang trục trặc. Thử lại sau ít phút.',
};
const nho = { // có tiền tố vì các app khác cùng địa chỉ github.io dùng chung bộ nhớ này
  doc: (k) => localStorage.getItem(`lichgd.${k}`) || '',
  ghi: (k, v) => localStorage.setItem(`lichgd.${k}`, v),
  xoa: (k) => localStorage.removeItem(`lichgd.${k}`),
};
let dongSai = [];
let soGui = 0, daNhan = 0;

function datDs(ds) {
  dsGio = ds;
  veGio();
  veThang();
  veToLich();
}

async function goi(them = {}) {
  const so = ++soGui;
  let r;
  try {
    // Không đặt content-type: Apps Script không trả lời được yêu cầu dò trước (preflight) của trình duyệt.
    const tra = await fetch(MAY_CHU, {
      method: 'POST', body: JSON.stringify({ ma: nho.doc('ma'), nguoi: nho.doc('ten'), ...them }), signal: AbortSignal.timeout(30000),
    });
    r = await tra.json();
  } catch {
    throw new Error('Chưa kết nối được. Kiểm tra mạng rồi thử lại.');
  }
  // Trả lời đến muộn của lần tải trước không được đè lên bản mới hơn.
  if (r.ds && so > daNhan) {
    daNhan = so;
    dongSai = r.sai;
    nho.ghi('ds', JSON.stringify(r.ds));
    datDs(r.ds);
  }
  if (r.loi) throw Object.assign(new Error(LOI[r.loi] || LOI.MAY_CHU), { ma: r.loi });
}

// Mã gia đình đã đổi: xóa dữ liệu lưu trên máy này và hỏi mã mới.
function hetQuyen() {
  nho.xoa('ma');
  nho.xoa('ds');
  datDs([]);
  moDangNhap('Mã gia đình đã đổi. Nhập mã mới giúp.');
}

const baoTin = (chu) => { $('tinGio').textContent = chu; };

async function taiGio() {
  if (!MAY_CHU || !nho.doc('ma')) return;
  baoTin(dsGio.length ? '' : 'Đang tải…');
  try {
    await goi();
    baoTin(dongSai.length ? `Trong bảng tính có dòng ghi sai nên chưa hiện: dòng ${dongSai.join(', ')}.` : '');
  } catch (e) {
    if (e.ma === 'SAI_MA') { baoTin(''); hetQuyen(); }
    else baoTin(dsGio.length ? `${e.message} Đang hiện danh sách tải lần trước.` : e.message);
  }
}

const khoangCach = (n) => (n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : `Còn ${n} ngày`);
const vietNgay = (jd) => { const d = ngayTuJd(jd); return `${THU[jd % 7]} ${d.ngay}/${d.thang}/${d.nam}`; };

function veGio() {
  const vao = Boolean(nho.doc('ma'));
  $('chuaNoi').hidden = Boolean(MAY_CHU);
  $('vaoGio').hidden = vao || !MAY_CHU;
  $('themGio').hidden = $('mayNay').hidden = !vao;
  $('tenMay').textContent = nho.doc('ten');

  const hien = dsGio.filter((g) => !g.an).map((g) => ({ g, ...NgayGio.lanToi(g, homNay) })).sort((a, b) => a.jd - b.jd);
  $('trongGio').hidden = !vao || dsGio.length > 0;
  $('danhSachGio').innerHTML = hien.map(({ g, jd, nam }) => {
    const lan = g.namMat ? nam - g.namMat : 0;
    const phu = [g.vaiVe, lan === 1 ? 'Giỗ đầu' : lan > 1 ? `Giỗ lần thứ ${lan}` : ''].filter(Boolean).join(', ');
    return `<li>
      <div class="dong"><strong>${esc(g.ten)}</strong><span${jd - homNay <= 7 ? ' class="gan"' : ''}>${khoangCach(jd - homNay)}</span></div>
      ${phu ? `<p>${esc(phu)}</p>` : ''}
      <p><b>Ngày ${g.ngay} tháng ${g.thang} âm</b>, ${vietNgay(jd)}</p>
      ${g.noi ? `<p>Làm giỗ tại: ${esc(g.noi)}</p>` : ''}
      ${g.ghiChu ? `<p class="ghi-chu">${esc(g.ghiChu)}</p>` : ''}
      <button data-id="${esc(g.id)}" aria-label="Sửa giỗ ${esc(g.ten)}">Sửa</button></li>`;
  }).join('');

  const an = dsGio.filter((g) => g.an);
  $('khoAn').hidden = !an.length;
  $('soAn').textContent = an.length;
  $('danhSachAn').innerHTML = an.map((g) => `<li><span>${esc(g.ten)} (${g.ngay}/${g.thang} âm)</span>`
    + `<button data-id="${esc(g.id)}" aria-label="Khôi phục giỗ ${esc(g.ten)}">Khôi phục</button></li>`).join('');
}

// ---- Nhập mã gia đình
function moDangNhap(loi = '') {
  $('oMa').value = '';
  $('oTen').value = nho.doc('ten');
  $('loiVao').textContent = loi;
  if (!$('hopVao').open) $('hopVao').showModal();
}
$('mauVao').onsubmit = async (e) => {
  e.preventDefault();
  const ma = $('oMa').value, nguoi = $('oTen').value.trim();
  $('nutVao').disabled = true;
  $('loiVao').textContent = 'Đang kiểm tra…';
  try {
    await goi({ ma, nguoi });
    nho.ghi('ma', ma);
    nho.ghi('ten', nguoi);
    veGio();
    baoTin('');
    $('hopVao').close();
  } catch (loi) {
    $('loiVao').textContent = loi.message;
  }
  $('nutVao').disabled = false;
};
$('vaoGio').onclick = $('doiMa').onclick = () => moDangNhap();

// ---- Biểu mẫu thêm, sửa
const mau = $('mauGio');
let cuGio = null, idGio = '', banDau = '', dangLuu = false;
const noiDung = () => JSON.stringify([...new FormData(mau)]);
const nhoAm = () => mau.cachNho.value === 'am';

// Ngày âm từ các ô đang nhập; null nếu chưa chọn đủ hoặc ngày dương không có thật (31/4).
const chuaDu = () => !mau.ngay.value || !mau.thang.value || (!nhoAm() && !mau.nam.value);
function docNgayMat() {
  if (chuaDu()) return null;
  const ngay = +mau.ngay.value, thang = +mau.thang.value, nam = +mau.nam.value;
  if (nhoAm()) return { ngay, thang };
  const jd = jdTuNgay(ngay, thang, nam);
  return ngayTuJd(jd).ngay === ngay && jd <= homNay ? sangAm(jd) : null;
}

function veXemTruoc() {
  $('oNam').hidden = nhoAm();
  mau.nam.required = !nhoAm();
  const a = docNgayMat();
  const cau = [];
  if (chuaDu()) cau.push('Chọn đủ ngày để xem lần giỗ tới.');
  else if (!a) cau.push('Ngày dương này không đúng, xem lại giúp.');
  else {
    if (!nhoAm()) cau.push(`Âm lịch là ngày ${a.ngay} ${tenThangAm(a)}, năm ${AmLich.canChiNam(a.nam)}.`);
    if (a.nhuan) cau.push(`Cúng vào tháng ${a.thang} thường.`);
    if (!nhoAm() && +mau.nam.value < 1968) cau.push('Trước 1968 lịch in có thể lệch, nên hỏi lại ngày âm nhà mình đang cúng.');
    const { jd } = NgayGio.lanToi(a, homNay);
    cau.push(`Lần giỗ tới: ${vietNgay(jd)}.`);
  }
  $('xemTruoc').textContent = cau.join(' ');
}

// Để trống khi thêm mới, tránh lưu nhầm ngày điền sẵn. Đổi cách nhớ thì chọn lại từ đầu.
function dienNgay() {
  const g = (nhoAm() && cuGio) || { ngay: '', thang: '' };
  const trong = [['', 'Chọn']];
  dienO(mau.ngay, trong.concat(day(1, nhoAm() ? 30 : 31)), g.ngay);
  dienO(mau.thang, trong.concat(day(1, 12)), g.thang);
  dienO(mau.nam, trong.concat(day(NAM_DAU, ngayTuJd(homNay).nam).reverse()), '');
}

function moMau(g) {
  cuGio = g;
  idGio = g ? g.id : crypto.randomUUID();
  mau.reset();
  dienNgay();
  if (g) for (const o of ['ten', 'vaiVe', 'namMat', 'noi', 'ghiChu']) mau[o].value = g[o];
  $('tieuDeMau').textContent = g ? 'Sửa ngày giỗ' : 'Thêm ngày giỗ';
  $('ghiThem').open = Boolean(g && (g.vaiVe || g.namMat || g.noi || g.ghiChu));
  $('nutAn').hidden = !g;
  $('loiLuu').textContent = '';
  veXemTruoc();
  banDau = noiDung();
  $('hopGio').showModal();
  $('hopGio').scrollTop = 0;
}

async function luuGio(hang, tin) {
  dangLuu = true;
  $('nutLuu').disabled = $('nutAn').disabled = true;
  $('loiLuu').textContent = 'Đang lưu…';
  try {
    await goi({ hang, cu: cuGio });
    $('hopGio').close();
    baoTin(tin);
  } catch (e) {
    // Giữ nguyên nội dung đang nhập để bấm Lưu lại.
    $('loiLuu').textContent = e.message;
    if (e.ma === 'CO_NGUOI_SUA') cuGio = dsGio.find((g) => g.id === hang.id) || null;
    if (e.ma === 'SAI_MA') hetQuyen();
  }
  dangLuu = false;
  $('nutLuu').disabled = $('nutAn').disabled = false;
}

mau.onchange = (e) => {
  if (e.target.name === 'cachNho') dienNgay();
  veXemTruoc();
  // Biết ngày dương thì biết luôn năm mất âm lịch.
  const a = docNgayMat();
  if (!nhoAm() && a && ['ngay', 'thang', 'nam'].includes(e.target.name)) mau.namMat.value = a.nam;
};
// Ô sai nằm trong phần đang gập thì mở ra, nếu không trình duyệt im lặng không cho lưu.
mau.addEventListener('invalid', () => { $('ghiThem').open = true; }, true);
mau.onsubmit = (e) => {
  e.preventDefault();
  const a = docNgayMat();
  if (!a) { $('loiLuu').textContent = 'Ngày dương này không đúng, xem lại giúp.'; return; }
  const hang = { id: idGio, ngay: a.ngay, thang: a.thang, an: false };
  for (const o of ['ten', 'vaiVe', 'namMat', 'noi', 'ghiChu']) hang[o] = mau[o].value.trim();
  luuGio(hang, `Đã lưu giỗ ${hang.ten}.`);
};
$('nutAn').onclick = () => luuGio({ ...cuGio, an: true }, `Đã ẩn giỗ ${cuGio.ten}. Muốn lấy lại thì mở mục Đã ẩn ở cuối trang.`);

const dongMau = () => !dangLuu && (noiDung() === banDau || confirm('Bỏ nội dung đang nhập?'));
$('dongGio').onclick = () => { if (dongMau()) $('hopGio').close(); };
$('hopGio').oncancel = (e) => { if (!dongMau()) e.preventDefault(); };
$('dongVao').onclick = () => $('hopVao').close();

$('themGio').onclick = () => moMau(null);
$('danhSachGio').onclick = (e) => { const n = e.target.closest('button'); if (n) moMau(dsGio.find((g) => g.id === n.dataset.id)); };
$('danhSachAn').onclick = async (e) => {
  const n = e.target.closest('button');
  if (!n) return;
  const g = dsGio.find((x) => x.id === n.dataset.id);
  n.disabled = true;
  baoTin('Đang khôi phục…');
  try {
    await goi({ hang: { ...g, an: false }, cu: g });
    baoTin(`Đã khôi phục giỗ ${g.ten}.`);
  } catch (loi) {
    n.disabled = false;
    baoTin(loi.message);
    if (loi.ma === 'SAI_MA') hetQuyen();
  }
};

document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('hopGio').open) { veGio(); taiGio(); } });

datDs(JSON.parse(nho.doc('ds') || '[]'));
taiGio();
