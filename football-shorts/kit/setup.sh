#!/bin/bash
# One-time setup: three.js, python voice packages and the free Kokoro voice model.
set -e
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm i --silent
[ -d venv ] || { python3 -m venv venv; venv/bin/pip -q install kokoro-onnx soundfile; }
mkdir -p voice
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s voice/$f ] || { curl -fsSL -o voice/$f.tmp https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; mv voice/$f.tmp voice/$f; }
done
