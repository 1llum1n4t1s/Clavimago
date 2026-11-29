Localizer.applyDocumentLang();

(function () {
  const { createQrMatrix, renderRgba, QrInputError, ERR_TOO_LONG } = globalThis.ClavimagoQr;

  const input = document.getElementById('text');
  const createBtn = document.getElementById('create');
  const clearBtn = document.getElementById('clear');
  const errorEl = document.getElementById('error');
  const canvas = document.getElementById('qr');

  // Fallbacks match the en messages; they only show when a key is missing.
  const FALLBACK_ERRORS = {
    errorEmpty: 'No text entered.',
    errorTooLong: 'The text is too long for a QR code. Please shorten it.',
  };

  function clearQr() {
    canvas.hidden = true;
    canvas.width = canvas.height = 0;
  }

  function showError(code) {
    errorEl.textContent = Localizer.t(code, undefined, FALLBACK_ERRORS[code]);
    errorEl.hidden = false;
  }

  function create() {
    errorEl.hidden = true;
    clearQr();
    try {
      const img = renderRgba(createQrMatrix(input.value), 320);
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d').putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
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
