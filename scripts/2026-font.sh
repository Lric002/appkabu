#!/bin/sh
# 2026/index.html の文言を変えたら実行する。見出し書体（Dela Gothic One、SIL OFL 1.1）を、使う字だけに切り出す。
# 使い方: sh scripts/2026-font.sh DelaGothicOne-Regular.ttf （要 pip install fonttools brotli）
# 書体の入手先: https://github.com/google/fonts/tree/main/ofl/delagothicone
set -e
cd "$(dirname "$0")/.."
pyftsubset "$1" --text-file=2026/index.html --flavor=woff2 --layout-features='kern,palt' --output-file=2026/dela.woff2
ls -l 2026/dela.woff2
