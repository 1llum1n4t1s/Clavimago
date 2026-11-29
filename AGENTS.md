# AGENTS.md

このファイルは、このリポジトリで作業するエージェント向けの規約を示します。

## プロジェクト概要

Clavimago — 入力した文字を QR コードにして表示する Chrome 拡張機能（Manifest V3）。利用者向けの説明は [README.md](README.md)、設計は [DESIGN.md](DESIGN.md) を参照する。

## ビルドコマンド

```bash
bun run deps                # lock固定の依存復元（jsqr, sharp, puppeteer。bun install 直接実行は使わない）
bun --bun run test          # QR の読み戻しテスト（jsQR）
bun --bun run generate-icons # icons/icon.svg → icons/icon-{16,48,128}.png（icon.svg は icons/source/icon-1024.png の透過原画を埋め込んだ SVG）
bun --bun run generate-screenshots # webstore/store-assets.json → webstore/images/<locale>/screenshot-NN.png + tile-*.png（vitrina。9 言語。失敗時 exit 1）
bun webstore/vitrina/vitrina.mjs verify # 生成した画像の枚数・サイズ・ui-defects を検査する
```

ビルド工程はない。Chrome で `chrome://extensions` → 「パッケージ化されていない拡張機能を読み込む」でリポジトリのルートを選んで確認する。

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

- ストア画像は Chrome（puppeteer。ブラウザ本体はダウンロードしない。キャッシュ `D:\Claude\Caches\puppeteer`）で撮る。Chrome を起動するスクリプトを足すときは `webstore/vitrina/` の起動処理（プロファイルのシード済み）を使い、userDataDir 未指定の起動を作らない。

## パッケージング

```powershell
pwsh -NoProfile -File zip.ps1   # Windows
./zip.sh                        # macOS/Linux
```
`manifest.json`, `_locales/`, `src/`（`*.test.js` を除く）と `icons/`（`icon.svg` と `icons/source/` は除く）を `clavimago.zip` に含める。`webstore/`, `docs/`, `scripts/`, `node_modules` は含まない。両スクリプトは依存関係の固定インストールとアイコン生成を行い、失敗時は終了する。

## 設計の正本

コンポーネントの責務、不変条件、採用済み設計判断は [DESIGN.md](DESIGN.md) を参照する。責務や境界を変更したときは、同じ変更で `DESIGN.md` も更新する。

## リリースフロー

`/vava` スキルで自動化済み。流れは:
1. `package.json` / `manifest.json` の `version` を `x.y.z` に +0.0.1
2. CHANGELOG・README 更新 → `main` にコミット & push
3. `main` を push してから、同じ commit に軽量タグ `vx.y.z` を付けてそのタグだけを push する（`git push origin vx.y.z`）→ `publish.yml` が検証済み ZIP を Chrome Web Store へ下書きアップロードする。審査への申請は、Dashboard で掲載画像を整えた後の `gh workflow run cws-submit.yml -f version=x.y.z --ref vx.y.z`
4. 初回申請は Dashboard の掲載情報（`webstore/store-listing.txt`・`store-listing.description.<locale>.txt`）と画像（`webstore/images/`）を手で整えてから行う

### CWS 公開のHTTP境界

`publish.yml` はビルド済みZIPを `scripts/Publish-Cws.ps1`（PowerShell 7。`CwsPublisher.cs` を読み込む）へ渡す。OAuth secrets・publisher/item ID は GitHub secrets から受け取り、ZIP をストリーム送信して upload 成功を確認する。CI は `-Stage Upload` でアップロードだけを行い、申請は `cws-submit.yml` が `-Stage Publish` で行う（同版が申請済み・公開済みなら再送せず成功終了、別版の審査中・状態不明は停止）。両 workflow は同じ concurrency group で直列化するため、提出中は Dashboard の操作を並行しない。`scripts/Test-PublishCws.ps1` が公開処理の固定テストで、外部へは通信しない。

## 多言語（UI文言）

- 表示文言は `_locales/<locale>/messages.json` に置き、9言語（`en` `ja` `zh_CN` `zh_TW` `ko` `es` `fr` `de` `pt_BR`）すべてへ同じキーを同じ順で追加する。`default_locale` は `en`。HTML の `data-i18n` 要素の初期文言と、コードの `Localizer.t` の fallback は en と同文の英語にする（日本語を書かない）。
- `src/shared/ui-localizer.js` は Kagayoi.Support が正本の逐語コピーで、この拡張では編集しない。配置・対象は `l10n.config.json`（言語切替 UI なし）が定める。更新が必要なら正本側で直して配り直す。
- `kagayoiSupportContact` / `kagayoiSupportRate` は共通検査（V8）が必須とするキーで、`common-messages.json` と同文を全言語に入れてある。この拡張は問い合わせ部品（`@kagayoi/support-extension`）を持たないため、画面には使っていない。
- 検査は上の必須検証の `verify-l10n.mjs`（V1〜V11）。
- ストア掲載文・画像の言語は `webstore/store-assets.json` の `locales` と同じ9言語に揃える。

## 制約事項

- permissions・host_permissions は追加しない。入力文字を保存・送信しない。外部通信をしない。問い合わせ部品（`support.kagayoi.com` への通信とホスト権限が要る）は、この申告（ストア・プライバシーポリシー）と矛盾するため入れない。
- プライバシーポリシーは `docs/privacy-policy.md`、公開 URL は `https://privacy.kagayoi.com/clavimago`。権限・通信・保存の挙動を変えたら両方と掲載情報を更新する。
- 拡張ページではインラインスクリプトと eval を使わない。
- 画面の操作はボタン型にし、文字だけのリンクにしない。
- フォントは system font fallback のみ使用する（`popup.css` の `--sans` はロケール別: ja は Yu Gothic UI / Hiragino Sans、zh-CN・zh-TW・ko はその言語向けのシステムフォント）。外部フォントを読み込まない。
- `src/vendor/qrcode.js` は編集しない。

## Bun依存の脆弱性検出

依存の固定復元は `bun run deps` を使う。lock欠落・破損を拒否し、`[run] bun=true` 経由で依存のpostinstallまでBunで実行する。`bunfig.toml` の `minimumReleaseAge`（1日）を下げない。依存更新は Dependabot PR で受け、Dependency validation の成功後に `.github/workflows/dependabot-auto-merge.yml` が自動マージする。
