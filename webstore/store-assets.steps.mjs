// store-assets.steps.mjs — ストア画像の撮影前操作（vitrina が読む）。
//
// Clavimago の popup は chrome.i18n.getMessage（ブラウザーの UI 言語）で文言を決めるため、vitrina の
// storage 経由の言語切替は効かない（storage 権限も Service Worker も無い）。そこで撮影時だけ、
// ページ読み込み前に chrome.i18n.getMessage を撮影ロケールの _locales の文言へ差し替えて再読込し、
// 実際の popup.js の localize()・popup.html・popup.css をそのまま動かす。
// その後、実際の操作（文字の入力 → 「作成」ボタン）を行って QR を描かせる。入力文字は架空のダミー。

// 実在の秘密・個人情報ではない架空の入力文字（ロケール別の挨拶文。2 行）
const GREETING = {
  en: "Hello!\nSee you at 7 pm at the east exit.",
  ja: "こんにちは！\n夕方7時に東口で会いましょう。",
  zh_CN: "你好！\n晚上七点东门见。",
  zh_TW: "你好！\n晚上七點東口見。",
  ko: "안녕하세요!\n저녁 7시에 동쪽 출구에서 만나요.",
  es: "¡Hola!\nNos vemos a las 7 en la salida este.",
  fr: "Bonjour !\nRendez-vous à 19 h à la sortie est.",
  de: "Hallo!\nWir treffen uns um 19 Uhr am Osteingang.",
  pt_BR: "Olá!\nNos vemos às 19h na saída leste.",
};
const SAMPLE_URL = "https://example.com/hello";

/** ロケールの文言で popup を読み直す。ボタン文言が一致しなければ例外（英語や別言語のまま撮らない）。 */
async function loadInLocale({ page, locale, session }) {
  const dict = session.messages[locale];
  const flat = Object.fromEntries(Object.entries(dict).map(([key, entry]) => [key, entry.message]));
  await page.evaluateOnNewDocument((messages) => {
    chrome.i18n.getMessage = (key) => messages[key] ?? "";
  }, flat);
  await page.reload({ waitUntil: "load" });
  const tag = locale.replace("_", "-");
  const state = await page.evaluate(async (lang) => {
    // 字形はロケールの lang で選ばせる（popup.html は lang="ja" 固定のため、撮影では実利用の言語に合わせる）
    document.documentElement.lang = lang;
    await document.fonts.ready;
    return { create: document.querySelector("#create [data-i18n='createButton']").textContent, clear: document.getElementById("clear").textContent, placeholder: document.getElementById("text").placeholder };
  }, tag);
  if (state.create !== flat.createButton || state.clear !== flat.clearButton || state.placeholder !== flat.inputPlaceholder) {
    throw new Error(`popup の文言が ${locale} になっていません: ${JSON.stringify(state)}`);
  }
}

/** 入力 → 「作成」ボタンで QR を出し、撮影の高さを内容に合わせる（実際の popup と同じく 600px で打ち切る）。 */
async function typeAndCreate({ page, cap }, text) {
  await page.evaluate((value) => {
    const area = document.getElementById("text");
    area.value = value;
    area.dispatchEvent(new Event("input", { bubbles: true }));
  }, text);
  await page.click("#create");
  await page.waitForSelector("#qr:not([hidden])", { timeout: 10000 });
  // QR のフェード（160ms）が終わってから撮る
  await new Promise((resolve) => setTimeout(resolve, 300));
  const height = await page.evaluate(() => Math.ceil(Math.max(document.body.scrollHeight, document.body.getBoundingClientRect().height)));
  const viewport = page.viewport();
  await page.setViewport({ ...viewport, height: Math.min(height, cap.maxHeight ?? 600) });
}

export default {
  "popup-url": async (ctx) => {
    await loadInLocale(ctx);
    await typeAndCreate(ctx, SAMPLE_URL);
  },
  "popup-text": async (ctx) => {
    await loadInLocale(ctx);
    await typeAndCreate(ctx, GREETING[ctx.locale]);
  },
};
