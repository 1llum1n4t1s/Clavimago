const { expect, test } = require('bun:test');
const jsQR = require('jsqr');
const { createQrMatrix, QrInputError, ERR_TOO_LONG } = require('./qr.js');

// 余白 4 モジュール付きの RGBA 画像にして jsQR で読み戻す。
function roundTrip(text) {
  const { size, dark } = createQrMatrix(text);
  const quiet = 4;
  const scale = 3;
  const width = (size + quiet * 2) * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < size * scale; y++) {
    for (let x = 0; x < size * scale; x++) {
      if (!dark(Math.floor(y / scale), Math.floor(x / scale))) continue;
      data.fill(0, ((y + quiet * scale) * width + x + quiet * scale) * 4, ((y + quiet * scale) * width + x + quiet * scale) * 4 + 3);
    }
  }
  return jsQR(data, width, width)?.data;
}

function errorOf(text) {
  try {
    createQrMatrix(text);
  } catch (error) {
    return error;
  }
  return undefined;
}

test.each([
  ['Japanese text', 'こんにちは、世界！パスワードではありません'],
  ['long URL', 'https://example.com/share#' + 'AbCdEfGh_-0123456789'.repeat(6)],
])('%s round-trips', (_name, text) => {
  expect(roundTrip(text)).toBe(text);
});

test.each([
  ['ASCII', 'a', 2331],
  ['Japanese', 'あ', 777],
  ['emoji (surrogate pairs)', '😀', 582],
])('%s over capacity reports how many characters to remove', (_name, char, max) => {
  expect(errorOf(char.repeat(max))).toBeUndefined();
  const error = errorOf(char.repeat(max + 3));
  expect(error).toBeInstanceOf(QrInputError);
  expect(error).toMatchObject({ code: ERR_TOO_LONG, excessChars: 3 });
});

test('huge input is rejected without freezing', () => {
  const start = performance.now();
  expect(errorOf('a'.repeat(1_000_000))?.excessChars).toBe(997_669);
  expect(performance.now() - start).toBeLessThan(1000);
});

test('empty input raises QrInputError', () => {
  expect(errorOf('')).toBeInstanceOf(QrInputError);
});
