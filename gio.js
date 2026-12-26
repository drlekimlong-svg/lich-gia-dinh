// Sổ gia đình (giỗ, sinh nhật, ngày cưới chung một danh sách), mục Sắp tới, mã gia đình, cài đặt. Dùng chung các hàm trong app.js.
// Mỗi loại một trang trong bảng tính. nam: cột ghi năm sinh, năm cưới. dem: chữ đi sau số năm.
const SO = {
  gio: { ten: 'giỗ', trang: 'Ngày giỗ', toi: 'Lần giỗ tới', viDu: 'Ví dụ: Cụ ông Nguyễn Văn A' },
  sinh: { ten: 'sinh nhật', trang: 'Sinh nhật', toi: 'Sinh nhật tới', viDu: 'Ví dụ: Cháu Nguyễn Văn B', nam: 'namSinh', chuNam: 'năm sinh', dem: 'tuổi' },
  cuoi: { ten: 'ngày cưới', trang: 'Ngày cưới', toi: 'Kỷ niệm tới', viDu: 'Ví dụ: Bố và Mẹ', nam: 'namCuoi', chuNam: 'năm cưới', dem: 'năm' },
};
const LOAI = Object.keys(SO);
// Mã dòng chỉ không trùng trong từng trang, nên tìm một mục phải theo cả loại.
const khoa = (loai, id) => `${loai}/${id}`;
const timNha = (k) => dsNha.find((g) => khoa(g.loai, g.id) === k);
const tenDip = (g) => `${hoa(SO[g.loai].ten)} ${g.ten}`;
let so = ''; // loại ngày trong biểu mẫu đang mở; trống là chưa chọn
let loc = ''; // danh sách chỉ hiện một loại; trống là hiện cả
const LOI = {
  SAI_MA: 'Mã gia đình không đúng.',
  CHUA_DAT_MA: 'Bảng tính chưa đặt mã gia đình.',
  SAI_DU_LIEU: 'Có ô chưa đúng, xem lại giúp.',
  CO_NGUOI_SUA: 'Có người vừa sửa mục này. Bấm Lưu lần nữa nếu muốn thay bằng nội dung đang nhập.',
  MAY_CHU: 'Máy chủ đang trục trặc. Thử lại sau ít phút.',
};
// Có tiền tố vì các app khác cùng địa chỉ github.io dùng chung bộ nhớ này. Bộ nhớ đầy hoặc bị chặn thì nhớ tạm tới khi đóng app.
const thu = (viec, hong) => { try { return viec(); } catch (e) { console.warn(e); return hong; } };
const nhoTam = {};
const nho = {
  doc: (k) => nhoTam[k] ?? (thu(() => localStorage.getItem(`lichgd.${k}`), '') || ''),
  ghi: (k, v) => { nhoTam[k] = String(v); thu(() => localStorage.setItem(`lichgd.${k}`, v)); },
  xoa: (k) => { delete nhoTam[k]; thu(() => localStorage.removeItem(`lichgd.${k}`)); },
};
let coTrang = {}; // loại nào máy chủ đã có trang; bản cũ chưa có sinh nhật, ngày cưới
let loiTai = '';
let soGui = 0, daNhan = 0;
const KHO = ['ds', 'sinh', 'cuoi']; // tên ba danh sách trong bộ nhớ máy

// cac: ba danh sách theo thứ tự trong SO, null là chưa tải được hoặc máy chủ chưa có trang ấy.
function datDs(cac) {
  coTrang = Object.fromEntries(LOAI.map((k, i) => [k, Boolean(cac[i])]));
  // Máy chủ chưa có trang ngày cưới chỉ giữ 500 chữ, phần sau bị cắt mà không báo. Rỗng là vừa hết quyền: giữ nguyên, kẻo ghi chú đang gõ dài thành sai và Lưu không hỏi mã nữa.
  if (cac.length) mau.ghiChu.maxLength = coTrang.cuoi ? 5000 : 500;
  dsNha = LOAI.flatMap((loai, i) => (cac[i] || []).map((g) => ({ ...g, loai })));
  veGio();
  veLich();
  veSapToi();
}

const chuaCoTrang = (loai) => `Bảng tính chưa có phần ${SO[loai].ten}. Nhờ người cài lịch này cập nhật máy chủ một lần. Ngày giỗ vẫn thêm được như cũ.`;

async function goi(them = {}) {
  // Máy chủ bản cũ ghi mọi thứ gửi lên thành ngày giỗ, nên chưa thấy nó trả về trang của loại này thì hỏi trước.
  if (them.hang && them.loai !== 'gio' && !(daNhan && coTrang[them.loai])) {
    await goi();
    if (!coTrang[them.loai]) throw new Error(chuaCoTrang(them.loai));
  }
  const lan = ++soGui;
  let r;
  try {
    // Không đặt content-type: Apps Script không trả lời được yêu cầu dò trước (preflight) của trình duyệt.
    const tra = await fetch(MAY_CHU, {
      method: 'POST', body: JSON.stringify({ ma: nho.doc('ma'), nguoi: nho.doc('ten'), ...them }), signal: AbortSignal.timeout?.(30000), // iOS 15 chưa có hàm này
    });
    r = await tra.json();
  } catch {
    throw new Error('Chưa kết nối được. Kiểm tra mạng rồi thử lại.');
  }
  // Trả lời đến muộn của lần tải trước không được đè lên bản mới hơn.
  if (r.ds && lan > daNhan) {
    daNhan = lan;
    loiTai = '';
    const cac = [r.ds, r.sinh || null, r.cuoi || null];
    cac.forEach((ds, i) => nho.ghi(KHO[i], JSON.stringify(ds)));
    datDs(cac);
    baoTin([r.sai, r.saiSinh, r.saiCuoi].map((sai, i) => (sai?.length ? `Trang "${SO[LOAI[i]].trang}" trong bảng tính có dòng ghi sai nên chưa hiện: dòng ${sai.join(', ')}.` : '')).join(' ').trim());
  }
  if (r.loi) throw Object.assign(new Error(LOI[r.loi] || LOI.MAY_CHU), { ma: r.loi });
  if (them.hang && loc && loc !== them.loai) { loc = ''; veGio(); } // mục vừa lưu hay khôi phục phải thấy được
  if (them.hang && lan < daNhan) taiGio(); // lần ghi này bị một lần tải gửi sau về trước, nên danh sách chưa có nội dung vừa ghi
}

// Mã gia đình đã đổi: xóa dữ liệu lưu trên máy này và hỏi mã mới.
function hetQuyen() {
  nho.xoa('ma');
  KHO.forEach(nho.xoa);
  baoTin('');
  datDs([]);
  moDangNhap('Mã gia đình đã đổi. Nhập mã mới giúp.');
}

// Dòng tin nằm yên trên đầu sổ: chuyện còn kéo dài như mất mạng, bảng tính có dòng sai.
function baoTin(chu, thuLai = false) {
  $('tinGio').textContent = chu;
  $('thuLai').hidden = !thuLai;
}
// Tin báo xong việc, tự tắt. Có nút Hoàn tác hay câu dài thì để lâu hơn cho kịp đọc và bấm.
let henTat = 0;
function baoNhanh(chu, hoanTac) {
  clearTimeout(henTat);
  $('tinNhanh').innerHTML = `<div><p>${esc(chu)}</p>${hoanTac ? '<button>Hoàn tác</button>' : ''}</div>`;
  const tin = $('tinNhanh').firstChild;
  if (hoanTac) tin.querySelector('button').onclick = () => { hoanTac(); vuaDoi(); };
  henTat = setTimeout(() => { tin.animate({ opacity: 0 }, 200).onfinish = () => tin.remove(); }, hoanTac || chu.length > 60 ? 10000 : 5000);
}

async function taiGio() {
  if (!MAY_CHU || !nho.doc('ma')) return;
  $('thuLai').disabled = true;
  const lan = soGui + 1;
  if (loiTai && !nho.doc('ds')) {
    loiTai = '';
    veGio();
    veSapToi();
  }
  try {
    await goi();
  } catch (e) {
    const veMuon = lan < daNhan; // lỗi của lần tải cũ, trong khi đã có bản mới hơn
    if (veMuon) console.warn(e);
    else if (e.ma === 'SAI_MA') hetQuyen();
    else {
      loiTai = e.message;
      baoTin(dsNha.length ? `${e.message} Đang hiện danh sách tải lần trước.` : e.message, true);
      veGio();
      veSapToi();
    }
  }
  $('thuLai').disabled = false;
}
$('thuLai').onclick = taiGio;

// ---- Hàng một dịp, dùng ở Sắp tới và trong sổ
// Miếng lịch nhỏ: ngày âm in trắng trên mực, ngày dương in mực trên giấy; sinh nhật tròn ghi tuổi, ngày cưới giấy hồng ghi số năm.
const HINH = {};
for (const k of LOAI) HINH[k] = $('chonLoai').querySelector(`.${k}`).innerHTML;
const mieng = (loai, so1, chu) => `<span class="mieng ${loai}">${so1 ? `<b>${so1}</b>${chu}` : HINH[loai]}</span>`;
const miengAm = (loai, a) => mieng(`${loai} am`, `${a.ngay}/${a.thang}`, 'âm lịch');
const miengNha = (loai, a, lan) => (loai === 'gio' ? miengAm('gio', a) : mieng(loai, lan, SO[loai].dem));
const dem = (n) => `<span class="dem">${n < 2 ? khoang(n) : `Còn <b>${n}</b> ngày`}</span>`;
const vietNgay = (jd) => { const d = ngayTuJd(jd); return `${THU[jd % 7]} ${d.ngay}/${d.thang}/${d.nam}`; };
const khi = (jd) => `<span><span>${vietNgay(jd).slice(0, -5)}</span>${dem(jd - homNay)}</span>`;

// ---- Sắp tới
function timSapToi() {
  const ds = [];
  const thieu = new Set(['nha', 1, 15]); // còn phải tìm: người nhà gần nhất, mùng một, rằm
  for (let jd = homNay + 1; (ds.length < 7 || thieu.size) && jd < homNay + 385; jd++) {
    const d = ngayTuJd(jd), a = sangAm(jd), le = ngayLe(jd, d, a).filter((l) => l.loai !== 'le' || l.nghi || l.am);
    if (le.some((l) => l.loai !== 'le')) thieu.delete('nha');
    // Rằm tháng Giêng, mùng 1 Tết đã có tên riêng trong ngày lễ thì thôi.
    if (thieu.delete(a.ngay) && !le.some((l) => l.am)) {
      le.push({ loai: 'ram', am: true, ten: `${a.ngay === 1 ? 'Mùng 1' : 'Rằm'} ${a.thang === 12 ? 'tháng Chạp' : a.thang === 1 ? 'tháng Giêng' : tenThangAm(a)}` });
    }
    ds.push(...le.map((l) => ({ ...l, jd, d, a })));
  }
  return ds;
}
const dongDip = (v) => `<button class="viec" data-jd="${v.jd}">${SO[v.loai] ? miengNha(v.loai, v.a, v.lan) : v.am ? miengAm(v.loai, v.a) : mieng('le', `${v.d.ngay}/${v.d.thang}`, 'dương')}`
  + `<b>${esc(v.ten)}</b>${khi(v.jd)}</button>`;

function veSapToi() {
  const ds = timSapToi(), gan = ds.find((v) => v.loai !== 'le' && v.loai !== 'ram') || ds.find((v) => v.loai === 'le');
  // Chưa có dữ liệu thì chỗ của dịp gần nhất nói vì sao, và bấm vào là làm tiếp được.
  const nhac = (the, ten, chu) => `<${the} class="viec">${mieng('trong', '?', '')}<b>${ten}</b><span>${chu}</span></${the}>`;
  const thieu = !MAY_CHU || nho.doc('ds') ? ''
    : !nho.doc('ma') ? nhac('button', 'Nhập mã gia đình', 'để thấy giỗ, sinh nhật, ngày cưới')
      : loiTai ? nhac('button', 'Chưa mở được sổ gia đình', 'Bấm để thử lại') : nhac('div', 'Đang mở sổ gia đình…', '');
  $('ganNhat').innerHTML = thieu || dongDip(gan);
  // Mục đánh dấu "gan" đã nằm ở ô trên, chỉ hiện lại ở màn hình rộng, nơi không có ô ấy.
  $('sapToi').innerHTML = (thieu && `<li class="gan">${thieu}</li>`)
    + ds.map((v) => `<li${v === gan && !thieu ? ' class="gan"' : ''}>${dongDip(v)}</li>`).join('');
}
$('ganNhat').onclick = $('sapToi').onclick = (e) => {
  const n = e.target.closest('button');
  if (!n) return;
  if (!n.dataset.jd) return nho.doc('ma') ? taiGio() : moDangNhap();
  lat(() => xemNgay(+n.dataset.jd));
  lenDau();
  vuaDoi();
};

// ---- Sổ gia đình
const BUT = hinh('M4 20l1.2-5L16 4.2l3.8 3.8L9 18.8zM13.5 6.7l3.8 3.8');
const nutSua = (g, chu = '') => `<button data-id="${esc(khoa(g.loai, g.id))}" aria-label="Sửa ${SO[g.loai].ten} ${esc(g.ten)}">${BUT}${chu}</button>`;

function toDau({ g, jd, lan }) {
  const d = ngayTuJd(jd), a = sangAm(jd);
  const phu = g.loai === 'gio' ? vaiLan(g, lan) : lan ? `${jd === homNay ? 'Tròn' : 'Sắp tròn'} ${lan} ${SO[g.loai].dem}` : '';
  return `<li class="to ${g.loai}">
    ${dauTo(jd, d)}
    <div class="hang"><p class="so">${d.ngay}</p>${dem(jd - homNay)}</div>
    <strong>${esc(tenDip(g))}</strong>
    ${phu ? `<p>${esc(phu)}</p>` : ''}
    ${lyDoLech(g, jd) ? `<p>${lyDoLech(g, jd)}</p>` : ''}
    ${g.noi ? `<p>Làm giỗ tại ${esc(g.noi)}</p>` : ''}
    ${g.ghiChu ? `<p class="ghi">${esc(g.ghiChu)}</p>` : ''}
    <p class="an-mat">Ngày ${g.ngay} tháng ${g.thang} ${esc(g.lich || 'âm')}, ${vietNgay(jd)}</p>
    <div class="dai">${daiAm(a)}${nutSua(g, 'Sửa')}</div></li>`;
}
// Ngày 30 gặp tháng thiếu, 29/2 gặp năm thường: nói rõ vì sao hàng này ghi ngày khác với ngày đã nhập.
function lyDoLech(g, jd) {
  if (g.lich === 'dương') return g.ngay !== ngayTuJd(jd).ngay ? 'Đúng ra là ngày 29/2, năm này không có nên tính ngày 28/2.' : '';
  return g.ngay !== sangAm(jd).ngay ? 'Đúng ra là ngày 30, tháng này thiếu nên tính ngày 29.' : '';
}
const vaiLan = (g, lan) => hoa([g.vaiVe, lan === 1 ? 'giỗ đầu' : lan > 1 ? `giỗ\u00a0lần\u00a0thứ\u00a0${lan}` : ''].filter(Boolean).join(', '));
function dongSo({ g, jd, lan }) {
  const a = sangAm(jd);
  const phu = g.loai === 'gio' ? [lyDoLech(g, jd), vaiLan(g, lan), g.noi] : [`Âm lịch ngày ${a.ngay} ${tenThangAm(a).replace(' ', '\u00a0')}`, lyDoLech(g, jd)];
  return `<li class="viec">${miengNha(g.loai, a, lan)}
    <strong>${esc(tenDip(g))}</strong>${khi(jd)}
    ${phu.filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}${g.ghiChu ? `<p class="ghi">${esc(g.ghiChu)}</p>` : ''}
    ${nutSua(g)}</li>`;
}

let daVe = '';
function veGio() {
  const vao = Boolean(nho.doc('ma'));
  $('mayNay').hidden = !vao || !MAY_CHU;
  $('themGio').hidden = !vao;
  $('tenMay').textContent = nho.doc('ten');

  const con = dsNha.filter((g) => !g.an), so1 = LOAI.map((k) => [k, con.filter((g) => g.loai === k).length]).filter(([, n]) => n);
  if (so1.length < 2 || !so1.some(([k]) => k === loc)) loc = '';
  const hien = con.map((g) => { const { jd, nam } = NgayGio.lanToi(g, homNay); return { g, jd, lan: lanThu(g, nam) }; }).sort((a, b) => a.jd - b.jd);
  // Tờ mẫu in sẵn chỉ hiện khi sổ không có gì để xem, và nói đúng vì sao; đang tải thì không được bảo là chưa có.
  const vi = !MAY_CHU ? 'chuaNoi' : !vao ? 'chuaVao' : hien.length ? '' : dsNha.length ? 'anHet' : nho.doc('ds') ? 'trongGio' : 'chuaTai';
  $('toTrong').hidden = !vi;
  for (const o of document.querySelectorAll('#toTrong [data-vi]')) o.hidden = o.id !== vi;
  $('chuaTai').textContent = loiTai ? 'Chưa mở được sổ gia đình' : 'Đang mở sổ gia đình…';

  const [dau, ...sau] = hien, thang = new Map();
  // Hàng nút vừa để đếm xem đã ghi đủ chưa, vừa để xem riêng một loại: khi ấy danh sách bên dưới có đủ mọi mục của loại đó.
  // Tờ đầu luôn là dịp gần nhất, đổi cả tờ ấy theo nút thì hàng nút nhảy khỏi ngón tay.
  for (const h of loc ? hien.filter((h) => h.g.loai === loc) : sau) { const i = soThang(h.jd); thang.set(i, [...(thang.get(i) || []), h]); }
  const nutLoc = so1.length < 2 ? '' : `<div class="loc" role="group" aria-label="Xem riêng">${so1.map(([k, n]) => `<button data-loc="${k}" aria-pressed="${k === loc}"><i class="dau ${k}"></i>${hoa(SO[k].ten)}\u00a0<b>${n}</b></button>`).join('')}${loc ? '<button>Xem tất cả</button>' : ''}</div>`;
  const trang = dau ? `<ul>${toDau(dau)}</ul><div class="nhom${loc ? ' rieng' : ''}">${nutLoc}${[...thang].map(([i, ds]) => `<section>
    <h2>Tháng ${(i % 12) + 1}, ${Math.floor(i / 12)}</h2><ul class="ds">${ds.map(dongSo).join('')}</ul></section>`).join('')}</div>` : '';
  if (trang !== daVe) $('danhSachGio').innerHTML = daVe = trang; // tải về mà không có gì mới thì để yên, vẽ lại đúng lúc đang bấm là bấm hụt

  if (so && $('hopGio').open && $('phanMau').hidden) doiLoai(so); // vừa tải xong thì hiện các ô nhập
  const an = dsNha.filter((g) => g.an);
  $('khoAn').hidden = !an.length;
  $('soAn').textContent = an.length;
  $('danhSachAn').innerHTML = an.map((g) => `<li><span><b>${esc(tenDip(g))}</b><br>${g.ngay}/${g.thang} ${esc(g.lich || 'âm')}</span>`
    + `<button class="vien" data-id="${esc(khoa(g.loai, g.id))}" aria-label="Khôi phục ${SO[g.loai].ten} ${esc(g.ten)}">Khôi phục</button></li>`).join('');
}

// Nút đang chờ máy chủ: khóa lại và nói đang làm gì. Trả về hàm đưa nút về như cũ.
function ban(nut, chu) {
  const cu = nut.innerHTML;
  nut.textContent = chu;
  nut.disabled = true;
  nut.setAttribute('aria-busy', 'true');
  return () => {
    nut.innerHTML = cu;
    nut.disabled = false;
    nut.removeAttribute('aria-busy');
  };
}

// ---- Nhập mã gia đình
function moDangNhap(loi = '') {
  $('loiVao').textContent = loi;
  if ($('hopVao').open) return;
  $('oMa').value = '';
  $('oMa').placeholder = nho.doc('ma') ? 'Để trống nếu giữ mã cũ' : '';
  $('oTen').value = nho.doc('ten');
  moHop($('hopVao'), $('oMa'));
}
$('mauVao').onsubmit = async (e) => {
  e.preventDefault();
  const ma = $('oMa').value || nho.doc('ma'), nguoi = $('oTen').value.trim();
  const thieu = !ma ? 'Chưa nhập mã gia đình.' : nguoi ? '' : 'Chưa ghi tên người dùng máy này.';
  $('loiVao').textContent = thieu;
  if (thieu) return $(ma ? 'oTen' : 'oMa').focus();
  const xong = ban($('nutVao'), 'Đang kiểm tra…');
  try {
    await goi({ ma, nguoi });
    nho.ghi('ma', ma);
    nho.ghi('ten', nguoi);
    datDs(KHO.map((k) => thu(() => JSON.parse(nho.doc(k) || 'null'), null)));
    boSai(); // biểu mẫu đang mở bên dưới còn ghi mã không đúng
    $('hopVao').close();
  } catch (loi) {
    $('loiVao').textContent = loi.message;
  }
  xong();
};
$('vaoGio').onclick = () => moDangNhap();
taoBang($('hopVao'), () => !$('oMa').value || confirm('Bỏ mã đang nhập?'));

// ---- Biểu mẫu thêm, sửa
const mau = $('mauGio');
let cuGio = null, idGio = '', banDau = '', dangLuu = false;
const noiDung = () => JSON.stringify([...new FormData(mau)].filter(([k, v]) => v && k !== 'loai' && (cuGio || k !== 'cachNho')));
const nhoAm = () => mau.cachNho.value === 'am';

// Ngày giỗ chỉ nhớ ngày dương thì phải có năm mới đổi sang âm được. Sinh nhật, ngày cưới thì năm để trống được.
const canNam = () => so === 'gio' && !nhoAm();
const chuaDu = () => !mau.ngay.value || !mau.thang.value || !mau.nam.validity.valid;

// Sinh nhật, ngày cưới từ các ô đang nhập; null nếu ngày không có thật (31/4) hoặc ở tương lai.
function docNgaySinh() {
  if (chuaDu()) return null;
  const ngay = +mau.ngay.value, thang = +mau.thang.value, nam = +mau.nam.value;
  const sinh = { ngay, thang, lich: nhoAm() ? 'âm' : 'dương', [SO[so].nam]: mau.nam.value };
  if (nhoAm()) {
    if (!nam) return sinh;
    const jd = sangDuong(ngay, thang, nam) ?? sangDuong(ngay, thang, nam, true);
    return jd !== null && jd <= homNay ? sinh : null;
  }
  const jd = jdTuNgay(ngay, thang, nam || 2000); // không rõ năm thì cho cả 29/2
  return ngayTuJd(jd).ngay === ngay && jd <= homNay ? sinh : null;
}

// Ngày âm từ các ô đang nhập; null nếu chưa chọn đủ hoặc ngày dương không có thật (31/4).
function docNgayMat() {
  if (chuaDu()) return null;
  const ngay = +mau.ngay.value, thang = +mau.thang.value, nam = +mau.nam.value;
  if (nhoAm()) return { ngay, thang };
  const jd = jdTuNgay(ngay, thang, nam);
  return ngayTuJd(jd).ngay === ngay && jd <= homNay ? sangAm(jd) : null;
}

const docNgay = () => (so === 'gio' ? docNgayMat() : docNgaySinh());
const ngaySai = () => `Ngày ${nhoAm() ? 'âm' : 'dương'} này không đúng hoặc chưa tới, xem lại giúp.`;

function veXemTruoc() {
  $('oNam').hidden = so === 'gio' && nhoAm();
  mau.nam.required = canNam();
  mau.nam.setCustomValidity(!mau.nam.value || namDung(mau.nam.value, ngayTuJd(homNay).nam) ? '' : 'sai');
  const a = docNgay();
  const cau = [];
  let o = mieng('trong', '?', '');
  if (chuaDu()) cau.push(`Chọn đủ ngày để xem ${SO[so].toi.toLowerCase()}.`);
  else if (!a) cau.push(ngaySai());
  else {
    const { jd, nam } = NgayGio.lanToi(a, homNay), { toi, chuNam, dem: donVi } = SO[so];
    if (so === 'gio') {
      if (!nhoAm()) cau.push(`Âm lịch là ngày ${a.ngay} ${tenThangAm(a)}, năm ${AmLich.canChiNam(a.nam)}.`);
      if (a.nhuan) cau.push(`Cúng vào tháng ${a.thang} thường.`);
      if (!nhoAm() && +mau.nam.value < 1968) cau.push('Trước 1968 lịch in có thể lệch, nên hỏi lại ngày âm nhà mình đang cúng.');
      cau.push(`${toi}: <b>${vietNgay(jd)}</b>.`, lyDoLech(a, jd));
      o = miengAm('gio', a);
    } else {
      const lan = lanThu(a, nam);
      cau.push(`${toi}: <b>${vietNgay(jd)}</b>${lan ? `, tròn ${lan} ${donVi}` : ''}.`, nhoAm() ? lyDoLech(a, jd) : '');
      if (!mau.nam.value) cau.push(`Chưa rõ ${chuNam} thì để trống.`);
      else if (nhoAm()) cau.push(`Năm âm lịch ${mau.nam.value} là năm ${AmLich.canChiNam(+mau.nam.value)}.`); // sinh trước Tết mà ghi năm trên giấy tờ thì thiếu một tuổi, nhìn con giáp là biết
      if (!nhoAm() && a.ngay === 29 && a.thang === 2) cau.push('Năm không có ngày 29/2 thì tính ngày 28/2.');
      o = mieng(so, lan, donVi);
    }
  }
  $('xemTruoc').innerHTML = `${o}<span>${cau.join(' ')}</span>`;
}

// Để trống khi thêm mới, tránh lưu nhầm ngày điền sẵn. Đổi cách nhớ thì chọn lại từ đầu.
function dienNgay() {
  const g = (cuGio && nhoAm() === (cuGio.lich !== 'dương') && cuGio) || { ngay: '', thang: '' };
  const trong = [['', 'Chọn']];
  dienO(mau.ngay, trong.concat(day(1, nhoAm() ? 30 : 31)), g.ngay);
  dienO(mau.thang, trong.concat(day(1, 12)), g.thang);
  mau.nam.value = g[SO[so].nam] || '';
}

// Thêm mới thì chọn loại trước, chọn rồi mới hiện các ô. Đổi loại giữa chừng thì tên và ghi chú vẫn còn, ngày phải chọn lại.
function doiLoai(moi) {
  so = moi;
  // Máy chủ bản cũ mà cứ gửi thì nó ghi nhầm sinh nhật thành ngày giỗ, nên chưa thấy trang ấy là chưa cho nhập.
  const co = so === 'gio' || coTrang[so] || !nho.doc('ma'); // mã vừa bị đổi thì cứ cho nhập, bấm Lưu sẽ hỏi mã mới
  $('tieuDeMau').textContent = so ? `${cuGio ? 'Sửa' : 'Thêm'} ${SO[so].trang.toLowerCase()}` : 'Thêm ngày nào?';
  $('phanMau').hidden = $('chanMau').hidden = !so || !co;
  $('chuaSo').textContent = !so || co ? '' : daNhan ? chuaCoTrang(so) : loiTai || 'Đang mở sổ gia đình…';
  if (!so || !co) return;
  if (so !== 'gio') mau.namMat.value = ''; // ô này đang ẩn, ghi dở thì không lưu được mà không biết vì sao
  for (const o of mau.querySelectorAll('[data-so]')) o.hidden = o.dataset.so !== so;
  mau.ten.placeholder = SO[so].viDu;
  mau.cachNho.value = so === 'gio' || cuGio?.lich === 'âm' ? 'am' : 'duong';
  dienNgay();
  veXemTruoc();
}

function moMau(g) {
  cuGio = g;
  idGio = g ? g.id : crypto.randomUUID();
  mau.reset();
  boSai();
  $('chonLoai').hidden = Boolean(g);
  $('nutAn').hidden = !g;
  doiLoai(g ? g.loai : '');
  if (g) for (const o of ['ten', 'vaiVe', 'namMat', 'noi', 'ghiChu']) mau[o].value = g[o] || '';
  $('ghiThem').open = Boolean(g && (g.vaiVe || g.namMat || g.noi || g.ghiChu));
  banDau = noiDung();
  moHop($('hopGio'));
  mau.querySelector('.than').scrollTop = 0;
}

function boSai() {
  $('loiLuu').textContent = '';
  mau.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
}
function baoSai(o, chu) {
  boSai();
  $('loiLuu').textContent = chu;
  if ($('ghiThem').contains(o)) $('ghiThem').open = true; // ô sai nằm trong phần đang gập thì phải mở ra mới thấy
  o.setAttribute('aria-invalid', 'true');
  o.focus();
  if (o.value.length === o.maxLength) o.select(); // ô năm đã đủ 4 số thì gõ thêm không vào, phải thay được luôn
}

async function luuGio(hang, nut, tin, hoanTac) {
  dangLuu = true;
  boSai();
  const xong = ban(nut, 'Đang lưu…');
  $('nutLuu').disabled = $('nutAn').disabled = mau.querySelector('.than').inert = true; // sửa thêm lúc này sẽ mất
  try {
    await goi({ loai: so, hang, cu: cuGio });
    $('hopGio').close();
    baoNhanh(tin, hoanTac);
    // Đưa mắt tới đúng mục vừa lưu, vì danh sách xếp theo ngày nên nó có thể nằm tận cuối.
    const nutMoi = $('danhSachGio').querySelector(`[data-id="${CSS.escape(khoa(so, hang.id))}"]`);
    if (!nutMoi) return;
    nutMoi.focus({ preventScroll: true });
    const li = nutMoi.closest('li');
    li.classList.add('vua-luu');
    li.onanimationend = () => li.classList.remove('vua-luu'); // để lại thì lần nào mở sổ hàng ấy cũng nháy
    li.scrollIntoView({ block: 'center', behavior: kieuCuon() });
  } catch (e) {
    // Giữ nguyên nội dung đang nhập để bấm Lưu lại.
    $('loiLuu').textContent = e.message;
    $('chonLoai').hidden = true; // lần gửi vừa rồi có thể đã ghi xong, đổi loại nữa sẽ thành hai mục
    if (e.ma === 'CO_NGUOI_SUA') {
      cuGio = timNha(khoa(so, hang.id)) || null;
      $('nutAn').hidden = !cuGio;
      if (hang.an && cuGio) {
        moMau(cuGio);
        $('loiLuu').textContent = 'Có người vừa sửa mục này, bản mới ở trên đây. Bấm Ẩn lần nữa nếu vẫn muốn ẩn.';
      }
    }
    if (e.ma === 'SAI_MA') hetQuyen();
  } finally {
    dangLuu = false;
    xong();
    $('nutLuu').disabled = $('nutAn').disabled = mau.querySelector('.than').inert = false;
  }
}

mau.oninput = mau.onchange = (e) => {
  const ten = e.target.name;
  boSai();
  if (ten === 'loai') {
    if (e.type !== 'change') return;
    if (!so) vuaDoi(); // ba hàng lớn vừa nhường chỗ cho các ô nhập
    return doiLoai(e.target.value);
  }
  if (ten === 'cachNho' && e.type === 'change') dienNgay();
  veXemTruoc();
  if (!['ngay', 'thang', 'nam'].includes(ten)) return;
  if (e.type === 'input' && docNgay()) $('xemTruoc').scrollIntoView({ block: 'nearest' }); // bàn phím đang bật có thể che mất lần giỗ tới
  if (so !== 'gio' || nhoAm()) return;
  // Biết ngày dương thì biết luôn năm mất âm lịch.
  const a = docNgayMat();
  if (a) mau.namMat.value = a.nam;
};
mau.onsubmit = (e) => {
  e.preventDefault();
  if ($('phanMau').hidden) return; // nút Lưu đang ẩn nhưng phím Enter vẫn gửi
  mau.ten.value = mau.ten.value.trim();
  const sai = [...mau.elements].find((o) => o.willValidate && !o.validity.valid);
  if (sai) return baoSai(sai, sai.dataset.loi);
  const a = docNgay();
  if (!a) return baoSai(nhoAm() ? mau.nam : mau.ngay, ngaySai()); // ngày âm bỏ trống năm thì luôn nhận, nên đã sai là tại năm
  if (NgayGio.trongNam(a, +mau.namMat.value) > homNay) return baoSai(mau.namMat, `Ngày ${a.ngay}/${a.thang} âm năm ${mau.namMat.value} còn chưa tới. Mất trước Tết thì năm âm lịch lùi một năm.`);
  const hang = so === 'gio' ? { id: idGio, ngay: a.ngay, thang: a.thang, an: false } : { id: idGio, ...a, an: false };
  for (const o of so === 'gio' ? ['ten', 'vaiVe', 'namMat', 'noi', 'ghiChu'] : ['ten', 'ghiChu']) hang[o] = mau[o].value.trim();
  luuGio(hang, $('nutLuu'), `Đã lưu ${SO[so].ten} ${hang.ten}`);
};
$('nutAn').onclick = () => {
  if (noiDung() !== banDau && !confirm('Bỏ nội dung đang nhập?')) return;
  const k = khoa(so, cuGio.id);
  luuGio({ ...cuGio, an: true }, $('nutAn'), `Đã ẩn ${SO[so].ten} ${cuGio.ten}`, () => khoiPhuc(k));
};
$('themGio').onclick = $('themDau').onclick = () => moMau(null);
$('danhSachGio').onclick = (e) => {
  const n = e.target.closest('button');
  if (!n) return;
  if (n.dataset.id) return moMau(timNha(n.dataset.id));
  const loai = n.dataset.loc || loc; // nút Xem tất cả không ghi loại
  loc = loc === loai ? '' : loai;
  vuaDoi();
  veGio();
  $('danhSachGio').querySelector(`[data-loc="${loai}"]`).focus({ preventScroll: true });
};
taoBang($('hopGio'), () => !dangLuu && (noiDung() === banDau || confirm('Bỏ nội dung đang nhập?')));

async function khoiPhuc(k) {
  const g = timNha(k);
  if (!g) return;
  baoNhanh('Đang khôi phục…');
  try {
    await goi({ loai: g.loai, hang: { ...g, an: false }, cu: g });
    baoNhanh(`Đã khôi phục ${SO[g.loai].ten} ${g.ten}`);
  } catch (e) {
    const bao = () => baoNhanh(`Chưa khôi phục được ${SO[g.loai].ten} ${g.ten}. ${e.ma === 'CO_NGUOI_SUA' ? 'Có người vừa sửa mục này, xem lại danh sách giúp.' : e.message}`);
    const hop = document.querySelector('dialog[open]'); // bảng đang mở che mất tin này, đợi đóng rồi hãy báo
    if (hop) hop.addEventListener('close', bao, { once: true });
    else bao();
    if (e.ma === 'SAI_MA') hetQuyen();
  }
}
$('danhSachAn').onclick = (e) => { const n = e.target.closest('button'); if (n) khoiPhuc(n.dataset.id); };

// ---- Cài đặt
$('moCai').onclick = () => {
  $('coChu').querySelector(`[value="${nho.doc('co')}"]`).checked = true;
  moHop($('hopCai'));
};
$('coChu').onchange = (e) => {
  document.documentElement.dataset.co = e.target.value;
  nho.ghi('co', e.target.value);
  $('bloc').style.removeProperty('--giu'); // chiều cao đang giữ là của cỡ chữ cũ
};
$('doiMa').onclick = () => {
  $('hopCai').close();
  moDangNhap();
};
taoBang($('hopCai'));

document.addEventListener('visibilitychange', () => { if (!document.hidden && (!$('hopGio').open || $('phanMau').hidden)) { veGio(); taiGio(); } });

datDs(KHO.map((k) => thu(() => JSON.parse(nho.doc(k) || 'null'), null)));
taiGio();

// Lần mở đầu tiên trong ngày: tờ hôm qua còn đó và được xé đi.
if (nho.doc('ngay') && +nho.doc('ngay') < homNay) {
  xemNgay(homNay - 1);
  lat(() => xemNgay(homNay));
}
nho.ghi('ngay', homNay);
