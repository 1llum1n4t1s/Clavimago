// Clavimago - QR generation shared by the popup and the tests.
// Depends on the vendored qrcode-generator (src/vendor/qrcode.js), which must be loaded first in the browser.
(function (root) {
  const qrcode = root.qrcode || (typeof require === 'function' ? require('../vendor/qrcode.js') : undefined);

  // Use UTF-8 byte mode so Japanese text decodes correctly on phone cameras.
  qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

  // Error codes map to _locales message keys in the popup.
  const ERR_EMPTY = 'errorEmpty';
  const ERR_TOO_LONG = 'errorTooLong';

  // 誤り訂正 M・バイトモードの最大の型番（40）に入るバイト数。
  const MAX_BYTES = 2331;

  class QrInputError extends Error {
    constructor(code, excessChars = 0) {
      super(code);
      this.code = code;
      this.excessChars = excessChars;
    }
  }

  // 末尾から何文字減らせば QR に収まるか（収まるなら 0）。encodeInto は収まる文字までで止まる。
  function countExcessChars(text) {
    const { read } = new TextEncoder().encodeInto(text, new Uint8Array(MAX_BYTES));
    return Array.from(text.slice(read)).length;
  }

  function createQrMatrix(text) {
    if (text.length === 0) throw new QrInputError(ERR_EMPTY);
    // 先に調べる。容量を超えた文字を qrcode へ渡すと、全型番を試すため長い文字で固まる。
    const excess = countExcessChars(text);
    if (excess > 0) throw new QrInputError(ERR_TOO_LONG, excess);
    const qr = qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    return { size: qr.getModuleCount(), dark: (r, c) => qr.isDark(r, c) };
  }

  const api = { createQrMatrix, QrInputError, ERR_TOO_LONG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ClavimagoQr = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
