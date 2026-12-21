#!/bin/sh
set -eu
out=${1:-robot-motion-preview.png}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
for spec in idle:3700 watching:0 worried:1000 urgent:1000 won:350 failed:260; do
 mood=${spec%:*}; age=${spec#*:}
 node tools/robot-preview.cjs --mood="$mood" --age="$age" > "$temp/$mood.svg"
 inkscape "$temp/$mood.svg" -w 620 -o "$temp/$mood.png" 2>/dev/null
done
montage -background '#102f35' -fill '#f2e3bd' -font DejaVu-Sans -pointsize 20 \
 -label 'Idle blink' "$temp/idle.png" -label 'Watching a block' "$temp/watching.png" \
 -label 'Concerned' "$temp/worried.png" -label 'Urgent' "$temp/urgent.png" \
 -label 'Victory bounce' "$temp/won.png" -label 'Retreat in progress' "$temp/failed.png" \
 -geometry 620x329+8+8 -tile 2x3 "$out"
