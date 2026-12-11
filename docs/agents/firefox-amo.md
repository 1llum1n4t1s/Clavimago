# Firefox AMO 対応

`src/` は Chrome と共有し、`manifest.firefox.json` だけで両対応する（popup のみで background・権限なし。ランタイム分岐も不要）。別ソースツリーや strip マーカーは持たない。`bun --bun run build:firefox` が `firefox-build/` を作る（`scripts/Build-Firefox.mjs`。Chrome ZIP と同じ構成でテストと `icons/icon.svg`・`icons/source/` を除く）。

## manifest.firefox.json の不変条件

- `background` は持たない（popup だけの拡張）。足すなら `scripts` 配列のみ（Firefox MV3 は `service_worker` 非対応）。
- `browser_specific_settings.gecko.strict_min_version` は **`142.0`**。`data_collection_permissions` が Firefox 142+ 導入のため、両者を 142 で揃える。
- `data_collection_permissions.required` は `["none"]`。入力文字を保存・送信せず、外部通信も権限もないため。収集・通信を足したら更新する。
- gecko id は本拡張専用の UUID `{aa31e4ed-8e66-4c21-a851-89a1b172becd}`（他拡張と共有しない）。
- version は `manifest.json` と `package.json` に一致させる（CI がバージョンの相互整合とタグ名を照合）。

## 検証

```powershell
bun --bun run build:firefox
bun --bun run web-ext lint --source-dir=firefox-build
```

## 初回 AMO 登録

AMO slug: `clavimago`（2026-12-12 に API で初回登録済み、AMO ID 3162606）。

初回は https://addons.mozilla.org/developers/ の「Submit a New Add-on」から、検証済み Firefox XPI をアップロードして登録する。GUID は `{aa31e4ed-8e66-4c21-a851-89a1b172becd}` を維持し、categories は `other`、license は MIT とする。PowerShell publisher は登録済み GUID への新 version 提出専用で、未登録の 404 では停止する。初回完了後は CI の `publish-firefox` job が新 version の提出を担う（secrets `AMO_JWT_ISSUER` / `AMO_JWT_SECRET`）。人手レビューの承認・公開は CI 成功と区別する。

## 掲載情報の更新

`--dry-run` は資格情報・ネットワークなしで入力を検証する。このスクリプトはスクリーンショットを更新しないため、AMO Developer Hub から手動アップロードする（`webstore/images/<ロケール>/screenshot-NN.png`）。

リポジトリルートで実行する。AMO 更新は公開依頼時のみ実行し、事前に同じコマンドへ `--dry-run` を付けて入力を確認する。

```powershell
bun "$HOME/.agents/skills/vava/scripts/update-amo-listing.mjs" --slug 'clavimago' --listing 'ja=webstore/store-listing.firefox.ja.txt' --listing 'en-US=webstore/store-listing.firefox.en.txt' --privacy 'ja=docs/privacy-policy.md' --privacy 'en-US=docs/privacy-policy.en.md' --name 'ja=Clavimago' --name 'en-US=Clavimago' --homepage 'https://github.com/1llum1n4t1s/Clavimago' --support-url 'https://github.com/1llum1n4t1s/Clavimago/issues' --category 'other'
```
