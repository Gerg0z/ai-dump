#!/bin/bash
# Renders neuer-titanic.mp4. Needs node, playwright with chromium, python3 with numpy, ffmpeg and the Inter font.
set -e
cd "$(dirname "$0")"
npm i
python3 audio.py
rm -rf fr
pids=(); for i in 0 1 2 3; do node render.js 1080 fr $i 4 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -framerate 24 -i fr/%05d.jpg -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 56 neuer-titanic.mp4
