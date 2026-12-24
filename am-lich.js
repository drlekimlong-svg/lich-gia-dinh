// Tính âm lịch Việt Nam theo thuật toán của Hồ Ngọc Đức (https://www.xemamlich.uhm.vn/calrules.html).
// Mọi ngày đều là số ngày Julius (jd, số nguyên) để không dính múi giờ của máy.
// shortcut: dùng UTC+7 cho mọi năm; trước 1968 lịch lưu hành có thể lệch 1 ngày hoặc 1 tháng, thêm bảng riêng nếu gia đình cần.
const AmLich = (() => {
  const { floor, sin, PI } = Math;
  const RAD = PI / 180;
  const THANG_TB = 29.530588853;
  const SOC_GOC = 2415021.076998695;

  function jdTuNgay(d, m, y) {
    const a = floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return d + floor((153 * mm + 2) / 5) + 365 * yy + floor(yy / 4) - floor(yy / 100) + floor(yy / 400) - 32045;
  }

  function ngayTuJd(jd) {
    const a = jd + 32044;
    const b = floor((4 * a + 3) / 146097);
    const c = a - floor((b * 146097) / 4);
    const d = floor((4 * c + 3) / 1461);
    const e = c - floor((1461 * d) / 4);
    const m = floor((5 * e + 2) / 153);
    return {
      ngay: e - floor((153 * m + 2) / 5) + 1,
      thang: m + 3 - 12 * floor(m / 10),
      nam: b * 100 + d - 4800 + floor(m / 10),
    };
  }

  // Thời điểm sóc (trăng mới) thứ k kể từ 1/1/1900, giờ UTC.
  function thoiDiemSoc(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
    const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * RAD;
    const N = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * RAD;
    const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * RAD;
    const trungBinh = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
      + 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * RAD);
    const hieuChinh = (0.1734 - 0.000393 * T) * sin(M) + 0.0021 * sin(2 * M)
      - 0.4068 * sin(N) + 0.0161 * sin(2 * N) - 0.0004 * sin(3 * N)
      + 0.0104 * sin(2 * F) - 0.0051 * sin(M + N) - 0.0074 * sin(M - N)
      + 0.0004 * sin(2 * F + M) - 0.0004 * sin(2 * F - M) - 0.0006 * sin(2 * F + N)
      + 0.001 * sin(2 * F - N) + 0.0005 * sin(2 * N + M);
    const deltaT = -0.000278 + 0.000265 * T + 0.000262 * T2;
    return trungBinh + hieuChinh - deltaT;
  }

  const ngaySoc = (k, gio) => floor(thoiDiemSoc(k) + 0.5 + gio / 24);

  // Kinh độ mặt trời (độ, 0–360) lúc 0 giờ địa phương của ngày jd.
  function kinhDoMatTroi(jd, gio = 7) {
    const T = (jd - 0.5 - gio / 24 - 2451545) / 36525;
    const M = (357.5291 + 35999.0503 * T - 0.0001559 * T * T) * RAD;
    const L = 280.46645 + 36000.76983 * T + 0.0003032 * T * T
      + (1.9146 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.00029 * sin(3 * M)
      - 0.00569 - 0.00478 * sin((125.04 - 1934.136 * T) * RAD);
    return L - 360 * floor(L / 360);
  }

  const trungKhi = (jd, gio) => floor(kinhDoMatTroi(jd, gio) / 30);

  // Ngày đầu tháng 11 âm (tháng chứa Đông chí) của năm dương y.
  function dauThang11(y, gio) {
    const k = floor((jdTuNgay(31, 12, y) - 2415021) / THANG_TB);
    const dau = ngaySoc(k, gio);
    return trungKhi(dau, gio) >= 9 ? ngaySoc(k - 1, gio) : dau;
  }

  // Tháng nhuận là tháng đầu tiên không có trung khí, đếm từ tháng 11.
  function viTriNhuan(a11, gio) {
    const k = floor((a11 - SOC_GOC) / THANG_TB + 0.5);
    let i = 1, truoc, nay = trungKhi(ngaySoc(k + 1, gio), gio);
    do {
      truoc = nay;
      i++;
      nay = trungKhi(ngaySoc(k + i, gio), gio);
    } while (nay !== truoc && i < 14);
    return i - 1;
  }

  function sangAm(jd, gio = 7) {
    const y = ngayTuJd(jd).nam;
    // Sóc thật lệch sóc trung bình tới hơn nửa ngày, nên lùi dần từ k dư thay vì chỉ thử hai giá trị.
    let k = floor((jd - SOC_GOC) / THANG_TB) + 2;
    while (ngaySoc(k, gio) > jd) k--;
    const dauThang = ngaySoc(k, gio);
    let a11 = dauThang11(y, gio), b11 = a11, nam;
    if (a11 >= dauThang) {
      nam = y;
      a11 = dauThang11(y - 1, gio);
    } else {
      nam = y + 1;
      b11 = dauThang11(y + 1, gio);
    }
    const cach = floor((dauThang - a11) / 29);
    let thang = cach + 11, nhuan = false;
    if (b11 - a11 > 365) {
      const viTri = viTriNhuan(a11, gio);
      if (cach >= viTri) thang--;
      nhuan = cach === viTri;
    }
    if (thang > 12) thang -= 12;
    if (thang >= 11 && cach < 4) nam--;
    return { ngay: jd - dauThang + 1, thang, nam, nhuan };
  }

  // Trả về jd, hoặc null nếu ngày âm đó không có (ngày 30 tháng thiếu, tháng không nhuận).
  function sangDuong(ngay, thang, nam, nhuan = false, gio = 7) {
    const a11 = dauThang11(thang < 11 ? nam - 1 : nam, gio);
    const b11 = dauThang11(thang < 11 ? nam : nam + 1, gio);
    const k = floor(0.5 + (a11 - SOC_GOC) / THANG_TB);
    let cach = (thang + 1) % 12;
    if (b11 - a11 > 365 && (nhuan || cach >= viTriNhuan(a11, gio))) cach++;
    const jd = ngaySoc(k + cach, gio) + ngay - 1;
    const lai = sangAm(jd, gio);
    return lai.ngay === ngay && lai.thang === thang && lai.nam === nam && lai.nhuan === nhuan ? jd : null;
  }

  const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const canChiNam = (nam) => `${CAN[(nam + 6) % 10]} ${CHI[(nam + 8) % 12]}`;
  const canChiThang = (thang, nam) => `${CAN[(nam * 12 + thang + 3) % 10]} ${CHI[(thang + 1) % 12]}`;
  const canChiNgay = (jd) => `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`;

  // Bắt đầu từ Xuân phân (kinh độ 0°), mỗi tiết 15°.
  const TIET_KHI = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng', 'Hạ chí', 'Tiểu thử',
    'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ', 'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết',
    'Đại tuyết', 'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'];
  function tietKhi(jd) {
    const cuoiNgay = floor(kinhDoMatTroi(jd + 1) / 15);
    return { ten: TIET_KHI[cuoiNgay], batDau: cuoiNgay !== floor(kinhDoMatTroi(jd) / 15) };
  }

  const GIO_HOANG_DAO = ['110100101100', '001101001011', '110011010010', '101100110100', '001011001101', '010010110011'];
  function gioHoangDao(jd) {
    const mau = GIO_HOANG_DAO[((jd + 1) % 12) % 6];
    return CHI.map((ten, i) => ({ ten, tu: (i * 2 + 23) % 24, den: i * 2 + 1 })).filter((_, i) => mau[i] === '1');
  }

  return { jdTuNgay, ngayTuJd, thoiDiemSoc, sangAm, sangDuong, canChiNam, canChiThang, canChiNgay, tietKhi, gioHoangDao };
})();

if (typeof module !== 'undefined') module.exports = AmLich;
