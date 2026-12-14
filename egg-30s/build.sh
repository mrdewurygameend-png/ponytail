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
# shortcut: plain gain + limiter (≈ -14.8 LUFS) because mux.sh needs ffmpeg 7+; with ffmpeg 7 use: sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/egg-1min.mp4" 24 1
ffmpeg -y -loglevel error -i "$HERE/out/video.mp4" -i "$HERE/out/mix.wav" -af "aresample=192000,volume=2.0,alimiter=limit=0.8:attack=1:release=40:level=false,aresample=48000" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/egg-1min.mp4"
ffmpeg -y -loglevel error -ss 7.3 -i "$HERE/egg-1min.mp4" -frames:v 1 "$HERE/poster.jpg"
