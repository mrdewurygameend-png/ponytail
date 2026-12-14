#!/bin/sh
# One command: voice processing → timeline → picture → mix → master. TTS (voice/) is made once by tts_zh.py, see CREDITS.
set -e
LIB=${LIB:-/root/lemo-opuscar}
FFMPEG_DIR=${FFMPEG_DIR:-/root/ffmpeg7}   # mux.sh needs ffmpeg 7+
export LIB PATH="$FFMPEG_DIR:$PATH"
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
"$PY" "$HERE/voice.py"
python3 "$HERE/timeline.py"
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/thai-food-rap.mp4" 24 0
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_th.srt"
ffmpeg -y -loglevel error -ss 20.6 -i "$HERE/thai-food-rap.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
