#!/bin/sh
# Rebuild the film: sh build.sh   (needs ffmpeg 7+ on PATH, or FFMPEG_DIR=<folder with ffmpeg and ffprobe>; Thai voice needs a network connection)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}; export LIB
[ -n "$FFMPEG_DIR" ] && PATH=$FFMPEG_DIR:$PATH
PY=$LIB/.venv/bin/python
$PY "$HERE/tts_th.py" "$HERE/lines.json" "$HERE/voice/raw"       # Thai voice (edge-tts, Microsoft), trusts the session's proxy CA
$PY "$HERE/voice.py"                                             # per-line processing + lip-sync envelopes
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
$PY "$HERE/music/score.py"
$PY "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/ufo-invasion.mp4" 24 0
