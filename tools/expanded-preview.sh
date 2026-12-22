#!/bin/sh
set -eu
out=${1:-expanded-boards.png}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
for spec in 6x6:1.4 7x8:1.65 9x9:2.15; do
 id=${spec%:*}; scale=${spec#*:}
 node tools/gate-preview.cjs --fixture="fixture-$id" --scale="$scale" > "$temp/$id.svg"
 inkscape "$temp/$id.svg" -w 480 -o "$temp/$id.png" 2>/dev/null
done
montage -background '#0a262c' -fill '#f2e3bd' -font DejaVu-Sans -pointsize 19 \
 -label '6 × 6 · 10 blocks · 18 verified moves' "$temp/6x6.png" \
 -label '7 × 8 · 16 blocks · 29 verified moves' "$temp/7x8.png" \
 -label '9 × 9 · 23 blocks · 44 verified moves' "$temp/9x9.png" \
 -tile 3x1 -geometry 480x545+10+10 "$out"
