// Chạy: node may-chu/kiem-tra.js
const assert = require('node:assert');
const taoMayChu = require('./gia-lap.js');

const m = taoMayChu('nhàmình2026');
const goi = (them) => m.goi({ ma: 'nhàmình2026', nguoi: 'Bố', ...them });
const g = { id: 'aaaaaaaa-1', ten: 'Cụ A', vaiVe: 'Ông nội', ngay: 12, thang: 3, namMat: '2001', noi: '', ghiChu: '', an: false };

// Mã
assert.equal(taoMayChu().goi({ ma: '' }).loi, 'CHUA_DAT_MA');
for (const ma of [undefined, '', 'sai', null, {}]) assert.deepEqual(goi({ ma, hang: g }), { loi: 'SAI_MA' });
assert.deepEqual(goi({ ma: ' NHÀ Mình 2026 '.normalize('NFD') }), { ds: [], sai: [] });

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
console.log('Máy chủ: đạt.');
