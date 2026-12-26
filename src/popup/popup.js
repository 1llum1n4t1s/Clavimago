Localizer.applyDocumentLang();

(function () {
  const { createQrMatrix, QrInputError } = globalThis.ClavimagoQr;

  const input = document.getElementById('text');
  const createBtn = document.getElementById('create');
  const clearBtn = document.getElementById('clear');
  const errorEl = document.getElementById('error');
  const errorText = document.getElementById('error-text');
  const canvas = document.getElementById('qr');
  const placeholder = document.getElementById('qr-placeholder');
  const card = document.getElementById('qr-card');
  const statusEl = document.getElementById('status');
  const note = document.getElementById('note');
  const undoBtn = document.getElementById('undo');
  const sizeBtn = document.getElementById('size');
  // QR の表示寸法（popup の高さ上限 600px に全言語で収まる大きさ）。popup.css の canvas の寸法と同じ。
  const QR_CSS_PX = 248;
  const QR_LARGE_CSS_PX = 448;
  // モジュールがこれより小さい（CSS px）と読み取りにくいので「大きく表示」を案内する。
  const MIN_MODULE_CSS_PX = 2;
  // iPhone の標準カメラが Web 検索へ送らずに専用の動作で開く形式。URL の後に別の文字が続くものは含めない。
  const ACTIONABLE = /^(?:(?:https?:\/\/|mailto:|tel:|sms:)\S+$|wifi:|begin:vcard)/i;

  // 描いてある QR（{ text, matrix, dense }）。入力がこの文字と違う間は QR を隠す。
  let drawn = null;
  // 直前の「消去」で消したもの（{ value, drawn }）。メモリ内だけに持ち、次の入力で捨てる。
  let cleared = null;

  // Fallbacks match the en messages; they only show when a key is missing.
  const FALLBACK_ERRORS = {
    errorEmpty: 'No text entered.',
    errorTooLong: 'The text is too long for a QR code. Characters to remove: about $COUNT$.',
  };
  const FALLBACK_STATUS = {
    scanHint: "Scan the QR code with your phone's camera.",
    staleHint: 'The text has changed. Create the QR code again.',
    denseHint: 'This QR code is dense and may be hard to scan. Press “Enlarge” or shorten the text.',
  };

  function isLarge() {
    return document.body.classList.contains('large');
  }

  function statusCode(text, fresh) {
    if (fresh) return drawn.dense && !isLarge() ? 'denseHint' : 'scanHint';
    return drawn && text ? 'staleHint' : '';
  }

  function render() {
    const text = input.value.trim();
    const fresh = drawn !== null && drawn.text === text;
    const code = statusCode(text, fresh);
    canvas.hidden = !fresh;
    placeholder.hidden = fresh;
    sizeBtn.hidden = !fresh;
    card.classList.toggle('keep', code === 'staleHint');
    const message = code && Localizer.t(code, undefined, FALLBACK_STATUS[code]);
    // 同じ文を入れ直すと、入力のたびに読み上げられることがある
    if (statusEl.textContent !== message) statusEl.textContent = message;
    note.hidden = code !== 'scanHint' || ACTIONABLE.test(text);
    clearBtn.hidden = cleared !== null;
    undoBtn.hidden = cleared === null;
  }

  function hideError() {
    errorEl.hidden = true;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }

  // 長い文字でも QR の大きさを変えないため、CSS は常に QR_CSS_PX（大きく表示では QR_LARGE_CSS_PX）四方。canvas は画面の実ピクセル数（CSS px × DPR）ちょうどで、
  // モジュール 1 つを整数ピクセル（全モジュール同じ大きさ。読み取りの安定のため）にして白地の中央へ描く。
  // 長い文字ほど QR 本体は小さくなり、白い余白がその分広がる。CSS で拡縮しないので境界はぼやけない。
  function drawQr(matrix) {
    const quiet = 4;
    const total = matrix.size + quiet * 2;
    const dpr = window.devicePixelRatio || 1;
    const shown = Math.ceil((isLarge() ? QR_LARGE_CSS_PX : QR_CSS_PX) * dpr);
    // ズームで縮小していて実ピクセルが足りないときは、端が欠けないよう全モジュールが入る大きさで描く（CSS で縮む）。
    const px = Math.max(shown, total);
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#000';
    const scale = Math.floor(px / total);
    const origin = Math.floor((px - total * scale) / 2) + quiet * scale;
    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (matrix.dark(r, c)) ctx.fillRect(origin + c * scale, origin + r * scale, scale, scale);
      }
    }
    return { dense: px > shown || scale / dpr < MIN_MODULE_CSS_PX };
  }

  function showError(error) {
    const excess = String(error.excessChars);
    errorText.textContent = Localizer.t(error.code, [excess], FALLBACK_ERRORS[error.code].replace('$COUNT$', excess));
    errorEl.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'error-text');
    input.focus();
  }

  // 前後の空白は QR にだけ含めない。入力欄を書き換えると、ブラウザの元に戻す（Ctrl+Z）が壊れる。
  function create() {
    hideError();
    const text = input.value.trim();
    try {
      const matrix = createQrMatrix(text);
      drawn = { text, matrix, ...drawQr(matrix) };
      cleared = null;
    } catch (e) {
      if (!(e instanceof QrInputError)) throw e;
      drawn = null;
      showError(e);
    }
    render();
  }

  function clearAll() {
    if (input.value !== '') cleared = { value: input.value, drawn };
    input.value = '';
    drawn = null;
    hideError();
    render();
    input.focus();
  }

  function undoClear() {
    input.value = cleared.value;
    drawn = cleared.drawn;
    cleared = null;
    hideError();
    render();
    input.focus();
  }

  function toggleSize() {
    document.body.classList.toggle('large');
    drawQr(drawn.matrix);
    render();
  }

  createBtn.addEventListener('click', create);
  // 同じ場所で「消去」と「元に戻す」、「大きく表示」と「元の大きさに戻す」が入れ替わるので、ダブルクリックの2回目を無視する
  clearBtn.addEventListener('click', (e) => {
    if (e.detail < 2) clearAll();
  });
  undoBtn.addEventListener('click', (e) => {
    if (e.detail < 2) undoClear();
  });
  sizeBtn.addEventListener('click', (e) => {
    if (e.detail < 2) toggleSize();
  });
  input.addEventListener('input', () => {
    cleared = null;
    hideError();
    render();
  });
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
