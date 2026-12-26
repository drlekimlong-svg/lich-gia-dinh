// Tính ngày giỗ, sinh nhật, ngày cưới. Hai lệ đang dùng: tháng nhuận thì làm ở tháng thường; ngày 30 mà tháng thiếu thì làm ngày 29.
// Sinh nhật, ngày cưới theo dương lịch có lich = 'dương'; ngày 29/2 thì năm thường làm ngày 28/2.
const NgayGio = (() => {
  const { jdTuNgay, ngayTuJd, sangAm, sangDuong } = typeof require === 'undefined' ? AmLich : require('./am-lich.js');

  function trongNam(g, nam) {
    if (g.lich !== 'dương') return sangDuong(g.ngay, g.thang, nam) ?? sangDuong(29, g.thang, nam);
    const jd = jdTuNgay(g.ngay, g.thang, nam);
    return ngayTuJd(jd).thang === g.thang ? jd : jd - 1;
  }

  // Lần giỗ, sinh nhật hay kỷ niệm gần nhất kể từ hôm nay (tính cả hôm nay).
  function lanToi(g, homNay) {
    let { nam } = g.lich === 'dương' ? ngayTuJd(homNay) : sangAm(homNay);
    if (trongNam(g, nam) < homNay) nam++;
    return { jd: trongNam(g, nam), nam };
  }

  const laNgayGio = (g, jd, a) => (g.lich === 'dương'
    ? trongNam(g, ngayTuJd(jd).nam) === jd
    : g.thang === a.thang && !a.nhuan && (g.ngay === a.ngay || (g.ngay === 30 && a.ngay === 29 && sangAm(jd + 1).ngay === 1)));

  return { trongNam, lanToi, laNgayGio };
})();

if (typeof module !== 'undefined') module.exports = NgayGio;
