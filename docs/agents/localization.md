# 多言語（UI文言）

- 表示文言は `_locales/<locale>/messages.json` に置き、9言語（`en` `ja` `zh_CN` `zh_TW` `ko` `es` `fr` `de` `pt_BR`）すべてへ同じキーを同じ順で追加する。`default_locale` は `en`。HTML の `data-i18n` 要素の初期文言と、コードの `Localizer.t` の fallback は en と同文の英語にする（日本語を書かない）。
- `src/shared/ui-localizer.js` は Kagayoi.Support が正本の逐語コピーで、この拡張では編集しない。配置・対象は `l10n.config.json`（言語切替 UI なし）が定める。更新が必要なら正本側で直して配り直す。
- `kagayoiSupportContact` / `kagayoiSupportRate` は共通検査（V8）が必須とするキーで、`common-messages.json` と同文を全言語に入れてある。この拡張は問い合わせ部品（`@kagayoi/support-extension`）を持たないため、画面には使っていない。
- 検査は必須検証の `verify-l10n.mjs`（V1〜V11）。
- ストア掲載文・画像の言語は `webstore/store-assets.json` の `locales` と同じ9言語に揃える。
