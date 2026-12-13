#!/bin/sh
# One command: voices (needs the edge-tts host; skipped if voices/ is already filled) -> picture -> mix -> master.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
export SSL_CERT_FILE=${SSL_CERT_FILE:-/root/.ccr/ca-bundle.crt}
"$PY" "$HERE/voices.py"                                  # Thai TTS (cached in voices/*.mp3), lip-sync data, data.js + timeline.json
"$PY" "$HERE/subs.py"
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --workers 3 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"                                     # score + foley + voices -> out/mix.wav
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/ufo-loop.mp4" 24 0
