# AGENTS.md

このリポジトリで作業するエージェント向けの規約。

## 概要

Clavimago — 入力した文字を QR コードにして表示する Chrome / Firefox 拡張機能（Manifest V3）。説明は [README.md](README.md)、設計の正本は [DESIGN.md](DESIGN.md)。責務や境界を変えたら同じ変更で `DESIGN.md` も更新する。

## コマンド

```bash
bun run deps                       # lock固定の依存復元（bun install 直接実行は使わない）
bun --bun run test                 # QR の読み戻しテスト（jsQR）
bun --bun run generate-icons       # icons/icon.svg → icons/icon-{16,48,128}.png
bun --bun run generate-screenshots # webstore/store-assets.json → webstore/images/（9 言語）
bun webstore/vitrina/vitrina.mjs verify # 画像の枚数・サイズ・ui-defects を検査
```

ビルド工程はない。`chrome://extensions` でリポジトリのルートを読み込んで確認する。

## 必須検証

コード、依存、生成設定、文言を変更した後は、次をすべて実行する。

```bash
bun run deps
bun --bun run test
bun D:\Dev\Kagayoi.Support\clients\chrome-extension\l10n\verify-l10n.mjs --repo D:\Dev\Clavimago
bun --bun run generate-screenshots
bun webstore/vitrina/vitrina.mjs verify
pwsh -NoProfile -File scripts/Test-PublishCws.ps1 -WorkDirectory <一時置き場の絶対パス>
git diff --check
```

ストア画像は Chrome（puppeteer。ブラウザ本体はダウンロードしない。puppeteer 既定の Chrome for Testing（キャッシュ `D:\Claude\Caches\puppeteer`）が無ければインストール済みの Chrome を自動で使う。`PUPPETEER_EXECUTABLE_PATH` を指定すればそれが優先）で撮る。Chrome を起動するスクリプトは `webstore/vitrina/` の起動処理を使い、userDataDir 未指定の起動を作らない。

Firefox 版: `bun --bun run build:firefox`（`firefox-build/` を生成）→ `bun --bun run web-ext lint --source-dir=firefox-build`。`manifest.json`・`manifest.firefox.json`・`package.json` の version は一致させる。

## パッケージング

`pwsh -NoProfile -File zip.ps1`（Windows）/ `./zip.sh` で `clavimago.zip` を作る。含めるのは `manifest.json`, `_locales/`, `src/`（`*.test.js` 除く）, `icons/`（`icon.svg`・`icons/source/` 除く）。

## リリース・多言語

- リリースや CWS 公開の処理を触る前に [docs/agents/release-process.md](docs/agents/release-process.md) を読む（`/vava` で自動化済み）。
- Firefox manifest・AMO 登録・掲載情報を扱う前に [docs/agents/firefox-amo.md](docs/agents/firefox-amo.md) を読む。
- UI文言を変える前に [docs/agents/localization.md](docs/agents/localization.md) を読む（9言語へ同じキーを同じ順で追加）。

## 制約事項

- permissions・host_permissions は追加しない。入力文字を保存・送信しない。外部通信をしない（問い合わせ部品も入れない）。
- 権限・通信・保存の挙動を変えたら `docs/privacy-policy.md`（公開 URL `https://privacy.kagayoi.com/clavimago`）と掲載情報を更新する。
- インラインスクリプトと eval を使わない。画面の操作はボタン型にする。
- フォントは system font fallback のみ（`popup.css` の `--sans` はロケール別）。外部フォントを読み込まない。
- `src/vendor/qrcode.js` は編集しない。
- 依存は `bun run deps` で復元する。`bunfig.toml` の `minimumReleaseAge`（1日）を下げない。依存更新は Dependabot PR で受け、検証成功後に自動マージされる。
