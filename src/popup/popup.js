Localizer.applyDocumentLang();

(function () {
  const { createQrMatrix, QrInputError, ERR_TOO_LONG } = globalThis.ClavimagoQr;

  const input = document.getElementById('text');
  const createBtn = document.getElementById('create');
  const clearBtn = document.getElementById('clear');
  const errorEl = document.getElementById('error');
  const errorText = document.getElementById('error-text');
  const canvas = document.getElementById('qr');
  const placeholder = document.getElementById('qr-placeholder');
  // QR の表示寸法（popup の高さ上限 600px に fr・pt_BR でも収まる大きさ）。
  const QR_CSS_PX = 248; // popup.css の canvas の寸法と同じ

  // Fallbacks match the en messages; they only show when a key is missing.
  const FALLBACK_ERRORS = {
    errorEmpty: 'No text entered.',
    errorTooLong: 'The text is too long for a QR code. Please shorten it.',
  };

  function clearQr() {
    canvas.hidden = true;
    canvas.width = canvas.height = 0;
    placeholder.hidden = false;
  }

  function showError(code) {
    errorText.textContent = Localizer.t(code, undefined, FALLBACK_ERRORS[code]);
    errorEl.hidden = false;
  }

  // 長い文字でも QR の大きさを変えないため、CSS は常に QR_CSS_PX 四方。canvas は画面の実ピクセル数（CSS px × DPR）ちょうどで、
  // モジュール 1 つを整数ピクセル（全モジュール同じ大きさ。読み取りの安定のため）にして白地の中央へ描く。
  // 長い文字ほど QR 本体は小さくなり、白い余白がその分広がる。CSS で拡縮しないので境界はぼやけない。
  function drawQr(matrix) {
    const quiet = 4;
    const total = matrix.size + quiet * 2;
    const px = Math.ceil(QR_CSS_PX * (window.devicePixelRatio || 1));
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#000';
    const scale = Math.max(1, Math.floor(px / total));
    const origin = Math.max(0, Math.floor((px - total * scale) / 2)) + quiet * scale;
    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (matrix.dark(r, c)) ctx.fillRect(origin + c * scale, origin + r * scale, scale, scale);
      }
    }
  }

  function create() {
    errorEl.hidden = true;
    clearQr();
    try {
      input.value = input.value.trim();
      const matrix = createQrMatrix(input.value);
      drawQr(matrix);
      placeholder.hidden = true;
      canvas.hidden = false;
    } catch (e) {
      showError(e instanceof QrInputError ? e.code : ERR_TOO_LONG);
    }
  }

  function clearAll() {
    input.value = '';
    errorEl.hidden = true;
    clearQr();
    input.focus();
  }

  createBtn.addEventListener('click', create);
  clearBtn.addEventListener('click', clearAll);
  input.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      create();
    }
  });

  document.addEventListener('DOMContentLoaded', async () => {
    await Localizer.ready;
    await Localizer.ensureFresh();
    Localizer.localizeDocument();
  });
})();
