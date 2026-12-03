#!/bin/sh
set -eu
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
target=${1:-"$dir/../../src/app/MiniDistReview.tsx"}
hash() { openssl dgst -sha256 -r "$1" | cut -d ' ' -f 1; }
test "$(hash "$target")" = f685460bd6f0cd600b2bb71511d237dfa861b200ed43c47ea623a6abe88ee3ed
test "$(hash "$dir/MiniDistReview.v8.txt")" = 9ee2548f55df7215b5b1a9df912252c1a85eeadcc9f66d0dd558238d36d7bd58
cp "$dir/MiniDistReview.v8.txt" "$target"
cmp "$dir/MiniDistReview.v8.txt" "$target" && echo 'V8 restored'
