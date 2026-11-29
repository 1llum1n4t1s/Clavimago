#!/bin/bash

# Clavimago 拡張機能パッケージ生成スクリプト

cd "$(dirname "$0")" || exit 1

rm -f ./clavimago.zip

dirs=(_locales/ src/)
if [ -f icons/icon.svg ]; then
  bun run deps --silent || exit $?
  bun scripts/generate-icons.js || exit $?
  dirs+=(icons/)
fi

if ! command -v zip &> /dev/null; then
  echo "zipをインストールしてください"
  exit 1
fi

zip -r ./clavimago.zip manifest.json "${dirs[@]}" \
  -x "*.DS_Store" "*.swp" "*~" "*.test.js" "icons/icon.svg" "icons/source/*" || exit 1
ls -lh ./clavimago.zip
