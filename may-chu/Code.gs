/** @OnlyCurrentDoc */
// Máy chủ của Lịch gia đình, gắn vào Google Sheet của gia đình. Cách cài: CAI_DAT.md.

// Mỗi sổ một trang tính. Ba cột cuối luôn là người sửa, sửa lúc, mã dòng. nam: cột ghi năm sinh, năm cưới.
const SO = {
  gio: {
    trang: 'Ngày giỗ', viec: '',
    cot: ['ten', 'vaiVe', 'ngay', 'thang', 'namMat', 'noi', 'ghiChu', 'an', 'nguoiSua', 'suaLuc', 'id'],
    tieuDe: ['Tên người mất', 'Vai vế, chi', 'Ngày âm', 'Tháng âm', 'Năm mất (âm lịch)', 'Nơi làm giỗ', 'Ghi chú',
      'Đã ẩn (x)', 'Người sửa', 'Sửa lúc', 'Mã dòng (đừng sửa)'],
  },
  sinh: {
    trang: 'Sinh nhật', viec: ' sinh nhật', nam: 'namSinh',
    cot: ['ten', 'lich', 'ngay', 'thang', 'namSinh', 'ghiChu', 'an', 'nguoiSua', 'suaLuc', 'id'],
    tieuDe: ['Họ tên', 'Theo lịch (dương hoặc âm)', 'Ngày', 'Tháng', 'Năm sinh', 'Ghi chú',
      'Đã ẩn (x)', 'Người sửa', 'Sửa lúc', 'Mã dòng (đừng sửa)'],
  },
  cuoi: {
    trang: 'Ngày cưới', viec: ' ngày cưới', nam: 'namCuoi',
    cot: ['ten', 'lich', 'ngay', 'thang', 'namCuoi', 'ghiChu', 'an', 'nguoiSua', 'suaLuc', 'id'],
    tieuDe: ['Tên hai vợ chồng', 'Theo lịch (dương hoặc âm)', 'Ngày', 'Tháng', 'Năm cưới', 'Ghi chú',
      'Đã ẩn (x)', 'Người sửa', 'Sửa lúc', 'Mã dòng (đừng sửa)'],
  },
};
const TIEU_DE_NHAT_KY = ['Lúc', 'Người sửa', 'Việc', 'Tên', 'Nội dung trước khi sửa'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Lịch gia đình').addItem('Đặt mã gia đình', 'datMa').addToUi();
}

function datMa() {
  for (const so of Object.values(SO)) trang_(so.trang, so.tieuDe);
  trang_('Nhật ký', TIEU_DE_NHAT_KY);
  const ui = SpreadsheetApp.getUi();
  const tra = ui.prompt('Đặt mã gia đình', 'Ít nhất 8 ký tự, ai có mã đều xem và sửa được ngày giỗ, sinh nhật, ngày cưới:', ui.ButtonSet.OK_CANCEL);
  if (tra.getSelectedButton() !== ui.Button.OK) return;
  const ma = chuanMa_(tra.getResponseText());
  if (ma.length < 8) return ui.alert('Mã ngắn quá, chưa lưu. Mã cần ít nhất 8 ký tự.');
  PropertiesService.getScriptProperties().setProperty('MA_GIA_DINH', ma);
  ui.alert('Đã lưu mã. Máy nào đang dùng mã cũ sẽ phải nhập lại.');
}

function doGet() {
  return ContentService.createTextOutput('Máy chủ Lịch gia đình đang chạy, có sinh nhật và ngày cưới.');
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
    const gio = doc_(SO.gio), sinh = doc_(SO.sinh), cuoi = doc_(SO.cuoi);
    return { loi, ds: gio.ds, sai: gio.sai, sinh: sinh.ds, saiSinh: sinh.sai, cuoi: cuoi.ds, saiCuoi: cuoi.sai };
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
  const trang = tep.getSheetByName(ten) || tep.insertSheet(ten);
  if (!trang.getLastRow()) { // vừa tạo, hoặc bị xóa sạch cả dòng tiêu đề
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
function doc_(so) {
  const trang = trang_(so.trang, so.tieuDe);
  const ds = [], sai = [];
  const soDong = trang.getLastRow() - 1;
  if (soDong < 1) return { ds, sai };
  trang.getRange(2, 1, soDong, so.cot.length).getDisplayValues().forEach((o, i) => {
    if (o.every((x) => !x.trim())) return;
    const hang = {};
    so.cot.forEach((cot, j) => { hang[cot] = o[j]; });
    hang.an = Boolean(hang.an.trim());
    if (!hang.id || ds.some((x) => x.id === hang.id)) { // dòng gõ thẳng vào bảng tính, hoặc chép từ dòng khác nên trùng mã
      hang.id = Utilities.getUuid();
      trang.getRange(i + 2, so.cot.length).setValue(hang.id);
    }
    const sach = lamSach_(so, hang);
    if (!sach) return sai.push(i + 2);
    ds.push(Object.assign(sach, { nguoiSua: hang.nguoiSua, suaLuc: hang.suaLuc, dong: i + 2 }));
  });
  return { ds, sai };
}

// Trả về null nếu dữ liệu sai.
function lamSach_(so, hang) {
  // Bỏ dấu "=" ở đầu vì Google Sheet sẽ hiểu là công thức.
  const chu = (x, dai) => String(x == null ? '' : x).trim().replace(/^[=\s]+/, '').slice(0, dai);
  const soNguyen = (x) => (/^\d{1,4}$/.test(String(x).trim()) ? Number(x) : NaN);
  const sach = {
    id: String(hang.id), ten: chu(hang.ten, 100), ngay: soNguyen(hang.ngay), thang: soNguyen(hang.thang),
    ghiChu: chu(hang.ghiChu, 5000), an: Boolean(hang.an),
  };
  let soNgay = 30, dungRieng;
  if (so.nam) {
    const nam = chu(hang[so.nam], 9);
    sach[so.nam] = nam;
    sach.lich = chu(hang.lich, 9).normalize('NFC').toLowerCase() || 'dương';
    if (sach.lich === 'dương') soNgay = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][sach.thang - 1];
    dungRieng = ['dương', 'âm'].includes(sach.lich)
      && (!nam || (soNguyen(nam) >= 1900 && soNguyen(nam) <= new Date().getFullYear()));
  } else {
    Object.assign(sach, { vaiVe: chu(hang.vaiVe, 100), namMat: chu(hang.namMat, 9), noi: chu(hang.noi, 200) });
    dungRieng = /^(\d{4})?$/.test(sach.namMat);
  }
  const dung = /^[\w-]{8,64}$/.test(sach.id) && sach.ten && sach.thang >= 1 && sach.thang <= 12
    && sach.ngay >= 1 && sach.ngay <= soNgay && dungRieng;
  return dung ? sach : null;
}

function luu_(yeuCau) {
  // App bản cũ không gửi loại sổ, khi đó là ngày giỗ.
  const loai = yeuCau.loai || 'gio';
  const so = Object.keys(SO).includes(loai) ? SO[loai] : null;
  const moi = so && lamSach_(so, yeuCau.hang);
  if (!moi) return 'SAI_DU_LIEU';
  const { ds } = doc_(so);
  const cu = ds.find((x) => x.id === moi.id);
  const giong = (a, b) => Boolean(a && b) && so.cot.slice(0, -3).every((c) => String(a[c]) === String(b[c]));
  if (giong(cu, moi)) return undefined; // gửi lại sau khi rớt mạng
  if (cu && !giong(cu, yeuCau.cu)) return 'CO_NGUOI_SUA';

  const luc = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
  const nguoi = String(yeuCau.nguoi || '').trim().replace(/^[=\s]+/, '').slice(0, 40);
  const viec = !cu ? 'Thêm' : cu.an === moi.an ? 'Sửa' : moi.an ? 'Ẩn' : 'Khôi phục';
  const nhatKy = trang_('Nhật ký', TIEU_DE_NHAT_KY);
  const oTen = nhatKy.getRange(1, 4);
  if (oTen.getDisplayValue() === 'Tên người mất') oTen.setValue('Tên'); // bảng lập từ bản đầu, khi chỉ có ngày giỗ
  ghiDong_(nhatKy, nhatKy.getLastRow() + 1, [luc, nguoi, viec + so.viec, moi.ten, cu ? JSON.stringify(cu) : '']);
  const trang = trang_(so.trang, so.tieuDe);
  const hang = Object.assign({}, moi, { an: moi.an ? 'x' : '', nguoiSua: nguoi, suaLuc: luc });
  ghiDong_(trang, cu ? cu.dong : trang.getLastRow() + 1, so.cot.map((c) => String(hang[c])));
  return undefined;
}
