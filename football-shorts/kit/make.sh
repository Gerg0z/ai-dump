#!/bin/bash
# make.sh <episode> audio|preview|video   (video writes ../upload/<episode>.mp4)
set -e
cd "$(dirname "$0")"; ep=$1; b=../episodes/$ep/build
case $2 in
audio) venv/bin/python audio.py $ep;;
preview) node render.js $ep preview;;
video) rm -rf $b/fr; pids=(); for i in 0 1 2 3; do node render.js $ep $i 4 & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
  mkdir -p ../upload
  ffmpeg -nostdin -v error -y -framerate 24 -i $b/fr/%05d.jpg -i $b/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,asetpts=N/SR/TB -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart -shortest ../upload/$ep.mp4
  ffprobe -v error -show_entries format=duration,size:stream=width,height -of compact ../upload/$ep.mp4;;
*) echo "usage: make.sh <episode> audio|preview|video"; exit 1;;
esac
