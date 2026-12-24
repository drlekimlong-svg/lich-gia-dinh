// Tính ngày giỗ. Hai lệ đang dùng: tháng nhuận thì cúng ở tháng thường; ngày 30 mà tháng thiếu thì cúng ngày 29.
const NgayGio = (() => {
  const { sangAm, sangDuong } = typeof require === 'undefined' ? AmLich : require('./am-lich.js');

  const trongNam = (g, nam) => sangDuong(g.ngay, g.thang, nam) ?? sangDuong(29, g.thang, nam);

  // Lần giỗ gần nhất kể từ hôm nay (tính cả hôm nay).
  function lanToi(g, homNay) {
    let nam = sangAm(homNay).nam;
    if (trongNam(g, nam) < homNay) nam++;
    return { jd: trongNam(g, nam), nam };
  }

  const laNgayGio = (g, jd, a) => g.thang === a.thang && !a.nhuan
    && (g.ngay === a.ngay || (g.ngay === 30 && a.ngay === 29 && sangAm(jd + 1).ngay === 1));

  return { trongNam, lanToi, laNgayGio };
})();

if (typeof module !== 'undefined') module.exports = NgayGio;
