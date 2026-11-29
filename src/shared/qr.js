// Clavimago - QR generation shared by the popup and the tests.
// Depends on the vendored qrcode-generator (src/vendor/qrcode.js), which must be loaded first in the browser.
(function (root) {
  const qrcode = root.qrcode || (typeof require === 'function' ? require('../vendor/qrcode.js') : undefined);

  // Use UTF-8 byte mode so Japanese text decodes correctly on phone cameras.
  qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

  // Error codes map to _locales message keys in the popup.
  const ERR_EMPTY = 'errorEmpty';
  const ERR_TOO_LONG = 'errorTooLong';

  class QrInputError extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  }

  function createQrMatrix(text) {
    if (text.length === 0) throw new QrInputError(ERR_EMPTY);
    try {
      const qr = qrcode(0, 'M');
      qr.addData(text, 'Byte');
      qr.make();
      return { size: qr.getModuleCount(), dark: (r, c) => qr.isDark(r, c) };
    } catch {
      throw new QrInputError(ERR_TOO_LONG);
    }
  }

  // Render to RGBA pixels with a 4-module quiet zone and integer scaling.
  function renderRgba(m, targetPx, quiet = 4) {
    const total = m.size + quiet * 2;
    const scale = Math.max(1, Math.floor(targetPx / total));
    const width = total * scale;
    const data = new Uint8ClampedArray(width * width * 4).fill(255);
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (!m.dark(r, c)) continue;
        for (let y = 0; y < scale; y++) {
          for (let x = 0; x < scale; x++) {
            const i = (((r + quiet) * scale + y) * width + (c + quiet) * scale + x) * 4;
            data[i] = data[i + 1] = data[i + 2] = 0;
          }
        }
      }
    }
    return { width, height: width, data };
  }

  const api = { createQrMatrix, renderRgba, QrInputError, ERR_EMPTY, ERR_TOO_LONG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ClavimagoQr = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
