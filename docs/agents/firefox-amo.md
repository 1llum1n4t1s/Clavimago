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

AMO の掲載情報の更新は公開依頼時のみ、Edictora の `amo` で行う（手順は vava Skill の Firefox AMO 節）。対象と正本は `%APPDATA%\Edictora\config.json` の `amoAddons` にある `clavimago` の設定で、公開前に `edictora_amo_diff`（`edictora amo diff --item 'clavimago'`）で差分を確認する。`push` は下書きがなく即公開されうる。

掲載文の正本は `webstore/store-listing.firefox.{ja,en}.txt`。`■` 見出しと末尾の `=== END ===` は抽出範囲の目印なので形を変えない。スクリーンショットはこの設定の対象外で、AMO Developer Hub から手動でアップロードする。
