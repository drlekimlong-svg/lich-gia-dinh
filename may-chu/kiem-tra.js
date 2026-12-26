// Chạy: node may-chu/kiem-tra.js
const assert = require('node:assert');
const taoMayChu = require('./gia-lap.js');

const m = taoMayChu('nhàmình2026');
const goi = (them) => m.goi({ ma: 'nhàmình2026', nguoi: 'Bố', ...them });
const g = { id: 'aaaaaaaa-1', ten: 'Cụ A', vaiVe: 'Ông nội', ngay: 12, thang: 3, namMat: '2001', noi: '', ghiChu: '', an: false };

// Mã
assert.equal(taoMayChu().goi({ ma: '' }).loi, 'CHUA_DAT_MA');
for (const ma of [undefined, '', 'sai', null, {}]) assert.deepEqual(goi({ ma, hang: g }), { loi: 'SAI_MA' });
assert.deepEqual(goi({ ma: ' NHÀ Mình 2026 '.normalize('NFD') }), { ds: [], sai: [], sinh: [], saiSinh: [], cuoi: [], saiCuoi: [] });

// Thêm, gửi lại không bị trùng
const co = (r) => { assert.equal(r.loi, undefined); return r.ds; };
assert.equal(co(goi({ hang: g })).length, 1);
let ds = co(goi({ hang: g }));
assert.equal(ds.length, 1);
assert.equal(ds[0].nguoiSua, 'Bố');

// Sửa; máy khác còn giữ bản cũ thì bị chặn, tải lại rồi thì sửa được
const cu = ds[0];
ds = co(goi({ hang: { ...cu, noi: 'Nhà bác cả' }, cu }));
assert.equal(ds[0].noi, 'Nhà bác cả');
const chan = goi({ nguoi: 'Mẹ', hang: { ...cu, ngay: 13 }, cu });
assert.equal(chan.loi, 'CO_NGUOI_SUA');
assert.equal(chan.ds[0].ngay, 12);
assert.equal(co(goi({ hang: { ...cu, ngay: 13 }, cu: chan.ds[0] }))[0].ngay, 13);

// Ẩn, khôi phục
ds = co(goi({ hang: { ...g, ngay: 13, an: true }, cu: { ...g, ngay: 13 } }));
assert.equal(ds[0].an, true);
assert.equal(co(goi({ hang: { ...ds[0], an: false }, cu: ds[0] }))[0].an, false);
assert.deepEqual(m.trang['Nhật ký'].o.slice(1).map((x) => x[2]), ['Thêm', 'Sửa', 'Sửa', 'Ẩn', 'Khôi phục']);

// Dữ liệu sai bị từ chối
for (const xau of [{ ten: ' ' }, { ngay: 31 }, { ngay: 0 }, { ngay: '1.5' }, { thang: 13 }, { namMat: '99' }, { id: '' }]) {
  assert.equal(goi({ hang: { ...g, id: 'bbbbbbbb-2', ...xau } }).loi, 'SAI_DU_LIEU', JSON.stringify(xau));
}
assert.equal(m.goi('không phải json').loi, 'MAY_CHU');

// Công thức không lọt vào bảng tính; trang tính tự thêm dòng khi đầy
ds = co(goi({ hang: { ...g, id: 'cccccccc-3', ten: '=IMPORTXML("x")' } }));
assert.equal(ds[1].ten, 'IMPORTXML("x")');
for (let i = 0; i < 60; i++) co(goi({ hang: { ...g, id: `dddddddd-${i}` } }));

// Sửa tay trong bảng tính: dòng thiếu mã được cấp mã và giữ nguyên mã đó, dòng sai được báo số dòng
const t = m.trang['Ngày giỗ'];
const n = t.getLastRow();
t.o[n] = ['Bà B', '', '5', '7', '', '', '', '', '', '', ''];
t.o[n + 1] = ['Ông C', '', '5', '17', '', '', '', '', '', '', ''];
const r1 = goi(), r2 = goi();
assert.equal(r1.ds.at(-1).ten, 'Bà B');
assert.equal(r1.ds.at(-1).id, r2.ds.at(-1).id);
assert.deepEqual(r2.sai, [n + 2]);

// Sinh nhật nằm trang riêng, không lẫn sang ngày giỗ
const soGio = goi().ds.length;
const s = { id: 'eeeeeeee-1', ten: 'Cháu D', lich: 'dương', ngay: 29, thang: 2, namSinh: '2016', ghiChu: '', an: false };
const sinh = (them) => goi({ loai: 'sinh', ...them });
let r = sinh({ hang: s });
assert.deepEqual([r.loi, r.sinh.length, r.ds.length, r.sinh[0].namSinh], [undefined, 1, soGio, '2016']);
assert.equal(sinh({ hang: s }).sinh.length, 1);
assert.equal(sinh({ hang: { ...s, lich: 'âm' }, cu: { ...s, ngay: 1 } }).loi, 'CO_NGUOI_SUA');
r = sinh({ hang: { ...s, lich: 'âm', an: true }, cu: r.sinh[0] });
assert.deepEqual([r.loi, r.sinh[0].lich, r.sinh[0].an], [undefined, 'âm', true]);
assert.equal(m.trang['Nhật ký'].o.at(-1)[2], 'Ẩn sinh nhật');
for (const xau of [{ ngay: 31, thang: 4 }, { ngay: 30 }, { ngay: 31, thang: 1, lich: 'âm' }, { lich: 'khác' }, { namSinh: '1899' }, { namSinh: '2999' }, { thang: 0 }]) {
  assert.equal(sinh({ hang: { ...s, id: 'ffffffff-2', ...xau } }).loi, 'SAI_DU_LIEU', JSON.stringify(xau));
}
for (const loai of ['khac', 'constructor']) assert.equal(goi({ loai, hang: s }).loi, 'SAI_DU_LIEU');
const ts = m.trang['Sinh nhật'];
ts.max = 9;
ts.o[2] = ['Bác E', ' Âm '.normalize('NFD'), '30', '1', '', '', '', '', '', ''];
ts.o[3] = ['Cô F', '', '31', '1', '', '', '', '', '', ''];
ts.o[4] = ['Chú G', '', '31', '4', '', '', '', '', '', ''];
r = goi();
assert.deepEqual([r.sinh.slice(1).map((x) => x.lich), r.saiSinh], [['âm', 'dương'], [5]]);

// Ngày cưới: trang riêng, năm nằm ở cột riêng, không lẫn sang sinh nhật
const truoc = goi();
const c = { id: 'gggggggg-1', ten: 'Bố và Mẹ', lich: 'dương', ngay: 30, thang: 12, namCuoi: '1979', ghiChu: '', an: false };
const cuoi = (them) => goi({ loai: 'cuoi', ...them });
r = cuoi({ hang: c });
assert.deepEqual([r.loi, r.cuoi.length, r.cuoi[0].namCuoi, r.ds, r.sinh], [undefined, 1, '1979', truoc.ds, truoc.sinh]);
assert.equal(cuoi({ hang: { ...c, ngay: 1 }, cu: { ...c, namCuoi: '1980' } }).loi, 'CO_NGUOI_SUA');
r = cuoi({ hang: { ...c, an: true }, cu: r.cuoi[0] });
assert.deepEqual([r.loi, r.cuoi[0].an, m.trang['Nhật ký'].o.at(-1)[2]], [undefined, true, 'Ẩn ngày cưới']);
for (const xau of [{ ngay: 31, thang: 6 }, { namCuoi: '2999' }, { ten: '' }]) assert.equal(cuoi({ hang: { ...c, id: 'hhhhhhhh-2', ...xau } }).loi, 'SAI_DU_LIEU', JSON.stringify(xau));
const tc = m.trang['Ngày cưới'];
tc.max = 9;
tc.o[2] = ['Ông bà nội', 'âm', '16', '2', '1950', '', '', '', '', ''];
tc.o[3] = ['Cô H', '', '16', '2', '50', '', '', '', '', ''];
r = goi();
assert.deepEqual([r.cuoi[1].ten, r.cuoi[1].lich, r.saiCuoi], ['Ông bà nội', 'âm', [4]]);

// Chép nguyên một dòng trong bảng tính rồi sửa tên: dòng chép có mã riêng, sửa người này không đè người kia
t.max = 99;
const cuoiGio = t.getLastRow();
t.o[cuoiGio] = [...t.o[cuoiGio - 2]];
t.o[cuoiGio][0] = 'Bà B2';
ds = goi().ds;
const [baB, baB2] = ds.slice(-2);
assert.deepEqual([baB.ten, baB2.ten, baB.id === baB2.id, goi().ds.at(-1).id === baB2.id], ['Bà B', 'Bà B2', false, true]);
ds = co(goi({ hang: { ...baB2, ngay: 6 }, cu: baB2 }));
assert.deepEqual(ds.slice(-2).map((x) => [x.ten, x.ngay]), [['Bà B', 5], ['Bà B2', 6]]);

// Trang bị xóa sạch cả dòng tiêu đề: mục thêm vào không được rơi vào chỗ của tiêu đề rồi biến mất
tc.o.length = 0;
r = cuoi({ hang: c });
assert.deepEqual([r.cuoi.length, tc.o[0][0]], [1, 'Tên hai vợ chồng']);

// Ghi chú dài gõ trong bảng tính không bị cắt khi sửa mục ấy
tc.o[1][5] = 'x'.repeat(3000);
r = goi();
assert.equal(cuoi({ hang: { ...r.cuoi[0], ngay: 29 }, cu: r.cuoi[0] }).cuoi[0].ghiChu.length, 3000);

// Nhật ký lập từ bản đầu: tên người đang sống không được nằm dưới cột "Tên người mất"
const nk = m.trang['Nhật ký'];
nk.o[0][3] = 'Tên người mất';
sinh({ hang: { ...s, id: 'iiiiiiii-1' } });
assert.deepEqual([nk.o[0][3], nk.o.at(-1)[2]], ['Tên', 'Thêm sinh nhật']);
console.log('Máy chủ: đạt.');
