// icons/icon.svg -> icons/icon-{16,48,128}.png (same method as the other extensions).
// icons/icon.svg embeds the transparent artwork icons/source/icon-1024.png.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sizes = [16, 48, 128];
const iconsDir = path.join(__dirname, '../icons');
const svgPath = path.join(iconsDir, 'icon.svg');

async function main() {
  if (!fs.existsSync(svgPath)) {
    console.error('icons/icon.svg が見つかりません');
    process.exit(1);
  }
  await Promise.all(sizes.map(async (size) => {
    await sharp(svgPath).resize(size, size).png().toFile(path.join(iconsDir, `icon-${size}.png`));
    console.log(`icon-${size}.png を生成しました`);
  }));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
