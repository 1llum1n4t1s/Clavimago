const { expect, test } = require('bun:test');
const jsQR = require('jsqr');
const { createQrMatrix, QrInputError, renderRgba } = require('./qr.js');

function roundTrip(text) {
  const img = renderRgba(createQrMatrix(text), 320);
  return jsQR(img.data, img.width, img.height)?.data;
}

test('Japanese text round-trips', () => {
  const text = 'こんにちは、世界！パスワードではありません';
  expect(roundTrip(text)).toBe(text);
});

test('long URL round-trips', () => {
  const text = 'https://example.com/share#' + 'AbCdEfGh_-0123456789'.repeat(6);
  expect(roundTrip(text)).toBe(text);
});

test('empty input and over-capacity input raise QrInputError', () => {
  expect(() => createQrMatrix('')).toThrow(QrInputError);
  expect(() => createQrMatrix('a'.repeat(5000))).toThrow(QrInputError);
});
