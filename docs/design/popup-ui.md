# ポップアップ UI の設計

[DESIGN.md](../../DESIGN.md) の `src/popup/` の詳細。

## 文言と言語

- HTML の初期文言は en と同文の英語で、`Localizer` が `data-i18n` / `data-i18n-attr` を置換し `lang` を設定する。
- 「作成」ボタンはラベルを `<span data-i18n>` で包み、右に Ctrl+Enter のキー表示（`<kbd>`、`keyCtrl` / `keyEnter`、`aria-hidden`）を置く。`ui-localizer` が `data-i18n` 要素の textContent を置換するため、ボタン自体には `data-i18n` を付けない。
- フォントはシステムフォントのみで、`popup.css` の `--sans` を `:root:lang(zh-CN / zh-TW / ko)` で切り替える。

## レイアウト

- 先頭にワードマーク、注意書きは線のアイコン付きの静かな行。
- QR は surface のカード（QR + 上下左右 24px、四隅にファインダーのかぎ。ライトの背景は surface-2）に出す。QR がないとき（初期・消去後・エラー時）は同じカードを高さ 160px の空のまま出し、中央に `qrPlaceholder` を表示する（切り替えは `popup.js`）。

## QR の描画

- 文字の長さによらず CSS で 248px 四方（`image-rendering: pixelated`）に表示する。
- canvas は `devicePixelRatio` 倍の 248px ちょうど（CSS で拡縮しない）で、白地の中央に、全モジュールが同じ整数ピクセルになる倍率（余白込みのモジュール数で割って切り捨て）で `popup.js` が描く。読み取りの安定のためで、長い文字ほど QR 本体は小さくなり白い余白が広がる。
- ダークでも白地に黒のまま。

## 配色と動き

- 配色は `popup.css` の `:root` のカスタムプロパティで、`prefers-color-scheme: dark` で切り替える。強い色は QR と「作成」ボタンだけ。
- 動きは QR 表示時の短いフェードのみ（`prefers-reduced-motion` では無効）。
