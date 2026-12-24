/** @OnlyCurrentDoc */
// Máy chủ của Lịch gia đình, gắn vào Google Sheet của gia đình. Cách cài: CAI_DAT.md.

const COT = ['ten', 'vaiVe', 'ngay', 'thang', 'namMat', 'noi', 'ghiChu', 'an', 'nguoiSua', 'suaLuc', 'id'];
const TIEU_DE = ['Tên người mất', 'Vai vế, chi', 'Ngày âm', 'Tháng âm', 'Năm mất (âm lịch)', 'Nơi làm giỗ', 'Ghi chú',
  'Đã ẩn (x)', 'Người sửa', 'Sửa lúc', 'Mã dòng (đừng sửa)'];
const TIEU_DE_NHAT_KY = ['Lúc', 'Người sửa', 'Việc', 'Tên người mất', 'Nội dung trước khi sửa'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Lịch gia đình').addItem('Đặt mã gia đình', 'datMa').addToUi();
}

function datMa() {
  trang_('Ngày giỗ', TIEU_DE);
  trang_('Nhật ký', TIEU_DE_NHAT_KY);
  const ui = SpreadsheetApp.getUi();
  const tra = ui.prompt('Đặt mã gia đình', 'Ít nhất 8 ký tự, ai có mã đều xem và sửa được ngày giỗ:', ui.ButtonSet.OK_CANCEL);
  if (tra.getSelectedButton() !== ui.Button.OK) return;
  const ma = chuanMa_(tra.getResponseText());
  if (ma.length < 8) return ui.alert('Mã ngắn quá, chưa lưu. Mã cần ít nhất 8 ký tự.');
  PropertiesService.getScriptProperties().setProperty('MA_GIA_DINH', ma);
  ui.alert('Đã lưu mã. Máy nào đang dùng mã cũ sẽ phải nhập lại.');
}

function doGet() {
  return ContentService.createTextOutput('Máy chủ Lịch gia đình đang chạy.');
}

function doPost(e) {
  let kq;
  try {
    kq = xuLy_(JSON.parse(e.postData.contents));
  } catch (loi) {
    console.error(loi);
    kq = { loi: 'MAY_CHU' };
  }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}

function xuLy_(yeuCau) {
  const ma = PropertiesService.getScriptProperties().getProperty('MA_GIA_DINH');
  if (!ma) return { loi: 'CHUA_DAT_MA' };
  if (chuanMa_(yeuCau.ma) !== ma) {
    Utilities.sleep(1000); // làm chậm việc dò mã
    return { loi: 'SAI_MA' };
  }
  const khoa = LockService.getScriptLock();
  khoa.waitLock(20000);
  try {
    const loi = yeuCau.hang ? luu_(yeuCau) : undefined;
    return Object.assign({ loi }, doc_());
  } finally {
    SpreadsheetApp.flush();
    khoa.releaseLock();
  }
}

// Bỏ qua chữ hoa và khoảng trắng để gõ mã cho dễ.
function chuanMa_(ma) {
  return String(ma || '').normalize('NFC').toLowerCase().replace(/\s/g, '');
}

function trang_(ten, tieuDe) {
  const tep = SpreadsheetApp.getActiveSpreadsheet();
  let trang = tep.getSheetByName(ten);
  if (!trang) {
    trang = tep.insertSheet(ten);
    // Để dạng chữ, nếu không Google tự đổi "12/3" thành ngày tháng.
    trang.getRange(1, 1, trang.getMaxRows(), tieuDe.length).setNumberFormat('@');
    trang.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe]).setFontWeight('bold');
    trang.setFrozenRows(1);
  }
  return trang;
}

function ghiDong_(trang, dong, giaTri) {
  if (dong > trang.getMaxRows()) trang.insertRowsAfter(trang.getMaxRows(), 50);
  trang.getRange(dong, 1, 1, giaTri.length).setNumberFormat('@').setValues([giaTri]);
}

// Trả về mọi dòng hợp lệ, và số thứ tự các dòng sai (do sửa tay trong bảng tính).
function doc_() {
  const trang = trang_('Ngày giỗ', TIEU_DE);
  const ds = [], sai = [];
  const soDong = trang.getLastRow() - 1;
  if (soDong < 1) return { ds, sai };
  trang.getRange(2, 1, soDong, COT.length).getDisplayValues().forEach((o, i) => {
    if (o.every((x) => !x.trim())) return;
    const hang = {};
    COT.forEach((cot, j) => { hang[cot] = o[j]; });
    hang.an = Boolean(hang.an.trim());
    if (!hang.id) { // dòng gõ thẳng vào bảng tính
      hang.id = Utilities.getUuid();
      trang.getRange(i + 2, COT.length).setValue(hang.id);
    }
    const sach = lamSach_(hang);
    if (!sach) return sai.push(i + 2);
    ds.push(Object.assign(sach, { nguoiSua: hang.nguoiSua, suaLuc: hang.suaLuc, dong: i + 2 }));
  });
  return { ds, sai };
}

// Trả về null nếu dữ liệu sai.
function lamSach_(hang) {
  // Bỏ dấu "=" ở đầu vì Google Sheet sẽ hiểu là công thức.
  const chu = (x, dai) => String(x == null ? '' : x).trim().replace(/^[=\s]+/, '').slice(0, dai);
  const so = (x) => (/^\d{1,4}$/.test(String(x).trim()) ? Number(x) : NaN);
  const sach = {
    id: String(hang.id), ten: chu(hang.ten, 100), vaiVe: chu(hang.vaiVe, 100), ngay: so(hang.ngay), thang: so(hang.thang),
    namMat: chu(hang.namMat, 9), noi: chu(hang.noi, 200), ghiChu: chu(hang.ghiChu, 500), an: Boolean(hang.an),
  };
  const dung = /^[\w-]{8,64}$/.test(sach.id) && sach.ten && sach.ngay >= 1 && sach.ngay <= 30
    && sach.thang >= 1 && sach.thang <= 12 && /^(\d{4})?$/.test(sach.namMat);
  return dung ? sach : null;
}

function luu_(yeuCau) {
  const moi = lamSach_(yeuCau.hang);
  if (!moi) return 'SAI_DU_LIEU';
  const { ds } = doc_();
  const cu = ds.find((x) => x.id === moi.id);
  const giong = (a, b) => Boolean(a && b) && COT.slice(0, 8).every((c) => String(a[c]) === String(b[c]));
  if (giong(cu, moi)) return undefined; // gửi lại sau khi rớt mạng
  if (cu && !giong(cu, yeuCau.cu)) return 'CO_NGUOI_SUA';

  const luc = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
  const nguoi = String(yeuCau.nguoi || '').trim().replace(/^[=\s]+/, '').slice(0, 40);
  const viec = !cu ? 'Thêm' : cu.an === moi.an ? 'Sửa' : moi.an ? 'Ẩn' : 'Khôi phục';
  const nhatKy = trang_('Nhật ký', TIEU_DE_NHAT_KY);
  ghiDong_(nhatKy, nhatKy.getLastRow() + 1, [luc, nguoi, viec, moi.ten, cu ? JSON.stringify(cu) : '']);
  const trang = trang_('Ngày giỗ', TIEU_DE);
  const hang = Object.assign({}, moi, { an: moi.an ? 'x' : '', nguoiSua: nguoi, suaLuc: luc });
  ghiDong_(trang, cu ? cu.dong : trang.getLastRow() + 1, COT.map((c) => String(hang[c])));
  return undefined;
}
