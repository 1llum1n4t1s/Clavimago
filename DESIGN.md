# Clavimago 設計

## 目的と範囲

入力した文字を QR コードにして表示する Manifest V3 の Chrome / Firefox 拡張機能。ポップアップだけで完結し、バックグラウンド・コンテンツスクリプト・権限（permissions）・外部通信・保存処理は持たない。表示言語はブラウザーの UI 言語に従い、英語（既定）・日本語・簡体字中国語・繁体字中国語・韓国語・スペイン語・フランス語・ドイツ語・ポルトガル語（ブラジル）の 9 言語を持つ。

## 主要コンポーネント

| コンポーネント | 責務と境界 |
| --- | --- |
| `manifest.json` | `action.default_popup` と `__MSG_*__` の名前・説明を定義する。`default_locale` は `en`。アイコン（16・48・128）は `icons/icon-*.png` を `icons` と `action.default_icon` に設定する（PNG は `icons/icon.svg` から `bun run generate-icons` で生成）。 |
| `_locales/<locale>/messages.json` | 拡張の名前・説明、ポップアップの文言、エラー文言、共通キー（`kagayoiSupportContact` / `kagayoiSupportRate`）。9 言語でキー集合と順序を揃える。 |
| `src/shared/ui-localizer.js` | Kagayoi.Support が正本の共通ローカライザの逐語コピー（編集しない）。`<html lang>` の設定と `data-i18n` の置換を担う。 |
| `src/popup/` | 入力欄・「作成」（Ctrl+Enter）「消去」「元に戻す」「大きく表示」ボタン・QR 表示・状態と注意の表示・エラー表示。`Localizer` が文言を置換する。前後の空白・改行を除いた文字を QR にし、入力欄は書き換えない（空白だけなら `errorEmpty`。`qr.js` は渡された文字をそのまま扱う）。QR は白地に黒の整数倍描画で 248px 四方（大きく表示では 448px 四方）に出し、入力が QR の文字と違う間は隠す。配色はライト／ダークをカスタムプロパティで切り替え、インラインスクリプトは使わない。詳細は [docs/design/popup-ui.md](docs/design/popup-ui.md)。 |
| `webstore/` | ストア掲載文（`store-listing*.txt`）と、vitrina によるストア画像の生成設定（`store-assets.json`・`store-assets.steps.mjs`）。配布物には含めない。 |
| `manifest.firefox.json`・`scripts/Build-Firefox.mjs`・`scripts/Publish-Amo.*` | Firefox 版（gecko id・Firefox 142+・`data_collection_permissions: none`）。`Build-Firefox.mjs` が `firefox-build/` を作り、`publish.yml` の `publish-firefox` job が AMO へ提出する。ソースは Chrome と共有。 |
| `scripts/Publish-Cws.ps1` ほか | Chrome ウェブストアへの公開処理（`CwsPublisher.cs`・`Test-PublishCws.ps1`）。`publish.yml`（タグでアップロード）と `cws-submit.yml`（手動で申請）が使う。 |
| `src/shared/qr.js` | QR 行列の生成（UTF-8 バイトモード、誤り訂正 M、型番自動）。空入力・容量超過は `QrInputError`（コードで `errorEmpty` / `errorTooLong`。超過時は減らす文字数 `excessChars` を持つ）。ブラウザでは `globalThis.ClavimagoQr`、テストでは `module.exports`。 |
| `src/vendor/qrcode.js` | qrcode-generator 2.0.4（MIT）の同梱コピー。編集しない。 |
| `src/shared/qr.test.js` | jsQR で QR を読み戻し、日本語と長い URL が一致することと、容量の境目・減らす文字数を検証する。 |

## 不変条件

- 入力文字を保存・送信しない。
- リモートのコードを読み込まない。
- permissions・host_permissions・外部通信を持たない。ストアの申告とプライバシーポリシーがこの前提に立つため、変えるときは両方と掲載情報を同時に更新する。
- フォントはシステムフォントのみ。外部フォントを読み込まない。

## 採用済み設計判断

### 問い合わせ部品（@kagayoi/support-extension）を入れない

他の拡張のポップアップが持つ問い合わせ・評価フッターは `https://support.kagayoi.com/*` へのホスト権限と通信を要する。Clavimago は「権限なし・外部通信なし」を価値として申告しているため入れない。共通検査（V8）が求める `kagayoiSupportContact` / `kagayoiSupportRate` の文言だけ、正本と同文で `_locales` に置く（画面では使わない）。

### 共通ローカライザで UI 言語を解決する

`chrome.i18n` はブラウザ言語に固定されるが、全拡張で共通のローカライザを使えば `<html lang>` と文言の置換を拡張ごとの実装なしに揃えられる。代わりに `ui-localizer.js` は正本からの逐語コピーに限り、この拡張だけの改変はできない。小さなポップアップのため言語切替 UI は置かない（`l10n.config.json` の `languageSwitcher: false`）。

### 配布は タグ → publish.yml → cws-submit.yml

`publish.yml` が検証済み ZIP を下書きアップロードし、掲載画像を Dashboard で整えた後に `cws-submit.yml` を手動実行して申請する。アップロードと申請を分けるのは、ロケール別の掲載画像欄がアップロード後でないと Dashboard に出ないため。

### 生成物と製品ランタイムの分離

sharp（アイコン）と puppeteer・vitrina（ストア画像）、jsQR（テスト）は開発依存に限定する。配布物の権限・通信・依存を増やさない。
