// Google Sheet giả, đủ để chạy Code.gs trong Node khi kiểm tra.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

module.exports = function taoMayChu(ma) {
  const trang = {};
  const kho = ma ? { MA_GIA_DINH: ma } : {};
  const taoTrang = () => {
    const o = [];
    const t = {
      o, max: 3, getMaxRows: () => t.max, insertRowsAfter: (_, n) => { t.max += n; }, setFrozenRows() {}, getLastRow: () => o.reduce((cuoi, r, i) => (r && r.some((x) => x !== '') ? i + 1 : cuoi), 0),
      getRange(d, c, sd = 1, sc = 1) {
        if (d + sd - 1 > t.max) throw new Error('Ngoài phạm vi trang tính');
        const r = {
          setNumberFormat: () => r, setFontWeight: () => r, setValue: (v) => r.setValues([[v]]),
          setValues(v) {
            if (v.length !== sd || v.some((x) => x.length !== sc)) throw new Error('Sai kích thước');
            v.forEach((h, i) => h.forEach((x, j) => { (o[d - 1 + i] ??= [])[c - 1 + j] = String(x).startsWith('=') ? '#ERROR!' : x; }));
            return r;
          },
          getDisplayValue: () => r.getDisplayValues()[0][0],
          getDisplayValues: () => Array.from({ length: sd }, (_, i) => Array.from({ length: sc }, (_, j) => String(o[d - 1 + i]?.[c - 1 + j] ?? ''))),
        };
        return r;
      },
    };
    return t;
  };
  const moiTruong = vm.createContext({
    console,
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: (n) => trang[n] || null, insertSheet: (n) => (trang[n] = taoTrang()) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => kho[k] ?? null }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { sleep() {}, getUuid: () => crypto.randomUUID(), formatDate: (d) => d.toISOString().slice(0, 19).replace('T', ' ') },
    ContentService: { MimeType: {}, createTextOutput: (s) => ({ setMimeType: () => s }) },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8'), moiTruong);
  return { trang, kho, goi: (y) => JSON.parse(moiTruong.doPost({ postData: { contents: typeof y === 'string' ? y : JSON.stringify(y) } })) };
};
