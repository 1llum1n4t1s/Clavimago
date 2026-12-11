# リリースと CWS 公開

## リリースフロー

`/vava` スキルで自動化済み。流れは:

1. `package.json` / `manifest.json` の `version` を `x.y.z` に +0.0.1
2. CHANGELOG・README 更新 → `main` にコミット & push
3. `main` を push してから、同じ commit に軽量タグ `vx.y.z` を付けてそのタグだけを push する（`git push origin vx.y.z`）→ `publish.yml` が検証済み ZIP を Chrome Web Store へ下書きアップロードする。審査への申請は、Dashboard で掲載画像を整えた後の `gh workflow run cws-submit.yml -f version=x.y.z --ref vx.y.z`
4. 初回申請は Dashboard の掲載情報（`webstore/store-listing.txt`・`store-listing.description.<locale>.txt`）と画像（`webstore/images/`）を手で整えてから行う

## Firefox AMO

同じタグで `publish.yml` の `publish-firefox` job が `firefox-build` を作り、`web-ext lint` と XPI 検証のあと `scripts/Publish-Amo.ps1` で AMO へ新 version を提出する（secrets `AMO_JWT_ISSUER` / `AMO_JWT_SECRET`）。`manifest.firefox.json` の version も上げる（3 ファイルは一致必須）。初回登録は [firefox-amo.md](firefox-amo.md)。

## CWS 公開のHTTP境界

`publish.yml` はビルド済みZIPを `scripts/Publish-Cws.ps1`（PowerShell 7。`CwsPublisher.cs` を読み込む）へ渡す。OAuth secrets・publisher/item ID は GitHub secrets から受け取り、ZIP をストリーム送信して upload 成功を確認する。CI は `-Stage Upload` でアップロードだけを行い、申請は `cws-submit.yml` が `-Stage Publish` で行う（同版が申請済み・公開済みなら再送せず成功終了、別版の審査中・状態不明は停止）。両 workflow は同じ concurrency group で直列化するため、提出中は Dashboard の操作を並行しない。`scripts/Test-PublishCws.ps1` が公開処理の固定テストで、外部へは通信しない。
