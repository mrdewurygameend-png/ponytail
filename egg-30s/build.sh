#!/bin/sh
# one command: picture → events → mix → mux. LIB = the Lemo-Opuscar library.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1280x720
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1280x720 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/egg-1min.mp4" 24 1
ffmpeg -y -loglevel error -ss 7.2 -i "$HERE/egg-1min.mp4" -frames:v 1 "$HERE/poster.jpg"
