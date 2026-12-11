// Firefox 配布用ソースディレクトリ firefox-build/ を作る。
// 使い方: bun scripts/Build-Firefox.mjs [出力ディレクトリ]   （既定: リポジトリ直下の firefox-build）
// 事前に `bun scripts/generate-icons.js` で icons/icon-*.png を生成しておく。
// 含めるのは Chrome 版 ZIP と同じ構成（テストと icons/icon.svg・icons/source/ を除く）。
import { cpSync, existsSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] ?? path.join(root, 'firefox-build'));
if (out === root || root.startsWith(out + path.sep)) throw new Error(`出力先が不正です: ${out}`);

for (const icon of ['icon-16.png', 'icon-48.png', 'icon-128.png']) {
  if (!existsSync(path.join(root, 'icons', icon))) {
    throw new Error(`icons/${icon} がありません。先に bun scripts/generate-icons.js を実行してください。`);
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(path.join(root, 'manifest.firefox.json'), path.join(out, 'manifest.json'));

const junk = /(?:\.DS_Store|\.swp|~)$/;
const filter = (source) => {
  const rel = path.relative(root, source).replaceAll('\\', '/');
  if (junk.test(rel) || /\.test\.(?:js|mjs)$/.test(rel)) return false;
  if (rel === 'icons/icon.svg' || rel === 'icons/source' || rel.startsWith('icons/source/')) return false;
  return true;
};
for (const dir of ['_locales', 'icons', 'src']) {
  cpSync(path.join(root, dir), path.join(out, dir), { recursive: true, filter });
}
console.log(`firefox-build を作成しました: ${out}`);
