// Chạy: node kiem-tra.js
const assert = require('node:assert');
const A = require('./am-lich.js');
const ngay = (jd) => { const n = A.ngayTuJd(jd); return `${n.ngay}/${n.thang}/${n.nam}`; };

// Mùng 1 Tết Việt Nam. 1985, 2007, 2030 khác lịch Trung Quốc.
const TET = { 1975: '11/2', 1985: '21/1', 1986: '9/2', 2000: '5/2', 2007: '17/2', 2020: '25/1', 2023: '22/1',
  2024: '10/2', 2025: '29/1', 2026: '17/2', 2027: '6/2', 2030: '2/2' };
for (const [nam, tet] of Object.entries(TET)) assert.equal(ngay(A.sangDuong(1, 1, +nam)), `${tet}/${nam}`);

// Tháng nhuận
// 1987: Việt Nam nhuận tháng 7, Trung Quốc nhuận tháng 6.
for (const [nam, thang] of [[1987, 7], [2017, 6], [2020, 4], [2023, 2], [2025, 6], [2028, 5]]) {
  for (let t = 1; t <= 12; t++) assert.equal(A.sangDuong(1, t, nam, true) !== null, t === thang, `nhuận ${t}/${nam}`);
}

// Can chi, tiết khí, giờ hoàng đạo
assert.equal(A.canChiNgay(A.jdTuNgay(1, 1, 2000)), 'Mậu Ngọ');
assert.equal(A.canChiNam(2026), 'Bính Ngọ');
assert.equal(A.canChiThang(1, 2026), 'Canh Dần');
assert.deepEqual(A.tietKhi(A.jdTuNgay(22, 12, 2026)), { ten: 'Đông chí', batDau: true });
assert.deepEqual(A.tietKhi(A.jdTuNgay(23, 12, 2026)), { ten: 'Đông chí', batDau: false });
for (let i = 0; i < 12; i++) assert.equal(A.gioHoangDao(2451545 + i).length, 6);

// Từng ngày 1900–2100: các ngày âm nối tiếp nhau, đổi xuôi rồi ngược về đúng ngày cũ,
// và khi tính theo giờ Bắc Kinh thì khớp lịch Trung Quốc có sẵn trong Node. Node cũng tính gần đúng
// (ví dụ ghi Tết 2027 là 7/2 thay vì 6/2) nên cho phép lệch dưới 1% số ngày.
const trungQuoc = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
const lech = [];
let truoc = null, dem = 0;
for (let jd = A.jdTuNgay(1, 1, 1900); jd <= A.jdTuNgay(31, 12, 2100); jd++, dem++) {
  const a = A.sangAm(jd);
  assert.ok(a.ngay === 1 ? !truoc || truoc.ngay >= 29 : a.ngay <= 30 && (!truoc || a.ngay === truoc.ngay + 1), `đứt quãng ${ngay(jd)}`);
  assert.equal(A.sangDuong(a.ngay, a.thang, a.nam, a.nhuan), jd, `đổi ngược ${ngay(jd)}`);
  truoc = a;

  const b = A.sangAm(jd, 8);
  const p = Object.fromEntries(trungQuoc.formatToParts(new Date((jd - 2440587.5) * 864e5)).map((x) => [x.type, x.value]));
  if (`${b.ngay}/${b.thang}${b.nhuan ? 'bis' : ''}/${b.nam}` !== `${p.day}/${p.month}/${p.relatedYear}`) lech.push(ngay(jd));
}
assert.ok(lech.length < dem / 100, `lệch lịch Trung Quốc ${lech.length} ngày, gồm ${lech.slice(0, 5)}`);
console.log(`Đạt. Đã đổi xuôi ngược ${dem} ngày; lệch lịch Trung Quốc của Node ${lech.length} ngày.`);
