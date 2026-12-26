# Clavimago

入力した文字を QR コードにして表示する Chrome / Firefox 拡張機能（Manifest V3）です。PC で入力した文字を、スマートフォンのカメラで読み取って受け渡せます。

## 機能

- 複数行の文字を入力して「作成」を押す（Ctrl+Enter でも可）と、読み取りやすい大きさ・余白付きの QR コードを表示します。入力の前後の空白・改行は QR に含めません。
- 作成した後に文字を変えると、古い QR コードを読み取らないように隠します。
- 「大きく表示」で QR コードを拡大できます。文字が長く QR コードが細かいときは、画面で案内します。
- 「消去」で入力と QR コードを消します。次に入力するまでは「元に戻す」で戻せます。
- 入力が空（空白や改行だけを含む）のときや、文字が長すぎて QR にできないときはエラーを表示します。長すぎるときは、減らす文字数の目安も示します。
- 日本語を含む文字は UTF-8 で QR にします。
- 入力した文字は保存せず、外部への通信も行いません。権限（permissions）は不要です。
- 表示は日本語・英語・簡体字中国語・繁体字中国語・韓国語・スペイン語・フランス語・ドイツ語・ポルトガル語（ブラジル）の9言語で、ブラウザーの表示言語に合わせます（既定は英語）。

## 使い方

1. ツールバーの拡張機能アイコンから Clavimago を開きます。
2. QR にしたい文字を入力し、「作成」を押します。
3. 表示された QR コードを、スマートフォンのカメラで読み取ります。

注意: iPhone の標準カメラは、URL 以外の文字の QR コードをタップすると Web 検索に送ります。文字をそのまま受け取りたいときは、QR 読み取りアプリを使ってください。

## ビルドと Chrome への読み込み

ビルドは不要です。リポジトリのルートがそのまま拡張機能のフォルダーです。

```bash
bun run deps   # 開発用の依存（テスト用 jsQR・アイコン生成用 sharp・ストア画像用 puppeteer）を lock 固定で復元
bun --bun run test
```

1. Chrome で `chrome://extensions` を開きます。
2. 右上の「デベロッパー モード」を有効にします。
3. 「パッケージ化されていない拡張機能を読み込む」を押し、このリポジトリのフォルダー（`manifest.json` がある場所）を選びます。

配布用 ZIP は `pwsh -NoProfile -File zip.ps1`（Windows）または `./zip.sh` で作れます。

### Firefox（142 以降）

`bun --bun run build:firefox` で `firefox-build/`（`manifest.firefox.json` を `manifest.json` として配置）を作り、`bun --bun run web-ext lint --source-dir=firefox-build` で検査します。Firefox の `about:debugging` →「このFirefox」→「一時的なアドオンを読み込む」で `firefox-build/manifest.json` を選ぶと試せます。機能・画面は Chrome 版と同じで、Firefox 固有の差はありません（詳細は [docs/agents/firefox-amo.md](docs/agents/firefox-amo.md)）。

## 権限とプライバシー

権限（permissions・host_permissions）は使いません。入力した文字は QR コードの表示のためにポップアップ内で処理するだけで、保存も送信もしません。外部フォントやリモートのコードも読み込みません。詳しくは[プライバシーポリシー](https://privacy.kagayoi.com/clavimago)（原文は [docs/privacy-policy.md](docs/privacy-policy.md)）を参照してください。

## 配布

Chrome ウェブストアへの配布は、`main` へ push したあと同じ commit に軽量タグ `vx.y.z` を付けて push すると、GitHub Actions の `publish.yml` が検証済み ZIP を下書きとしてアップロードします。審査への申請は、Dashboard で掲載画像を整えた後に `cws-submit.yml` を手動で実行して行います。ストア掲載用の画像は `bun --bun run generate-screenshots` で `webstore/images/` へ生成します（9 言語×3 枚とタイル 2 枚）。同じタグで `publish-firefox` job が Firefox 用 XPI を検証して AMO へ新 version として提出します。

## 構成

- QR の生成は [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT）を `src/vendor/qrcode.js` に同梱しています（リモートのコードは読み込みません）。
- 作成ロジックは `src/shared/qr.js`、画面は `src/popup/` にあります。設計は [DESIGN.md](DESIGN.md)、作業規約は [AGENTS.md](AGENTS.md) を参照してください。

## ライセンス

MIT
