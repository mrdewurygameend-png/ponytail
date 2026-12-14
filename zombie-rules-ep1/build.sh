#!/bin/sh
# One-command build: sh build.sh   (needs ffmpeg 7+ on PATH; LIB = the lemo-opuscar library)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
cd "$LIB"
PY=.venv/bin/python
$PY core/tts/tts_zh.py "$HERE/lines.json" "$HERE/voice"        # Thai voice (edge-tts, online)
$PY "$HERE/voice.py"                                           # EQ + lip-sync envelopes
node core/render/events.mjs "$HERE"                            # foley/cue events
$PY "$HERE/mix.py"                                             # score + foley + voice -> mix.wav
SIZE=${1:-1080x1920}   # 9:16 by default; pass 1920x1080 for 16:9
node core/render/events.mjs "$HERE" --size $SIZE
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size $SIZE --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/zombie-rules-ep1-9x16.mp4" 24 0
