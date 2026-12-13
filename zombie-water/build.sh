#!/bin/sh
# One command rebuilds the film: sh build.sh
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; SZ="--size 1080x1920"
cd "$LIB"
# 1. Thai voices (edge-tts, online; tools/ccrca.py points it at this machine's CA bundle). Cached in out/raw/.cache
"$PY" "$HERE/tools/ccrca.py" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/out/raw"
"$PY" "$HERE/voice.py"                                   # 2. per-character processing + lip-sync envelopes
node core/render/events.mjs "$HERE" $SZ                  # 3. timeline → events.json
"$PY" "$HERE/score.py"                                   # 4. synthesized score
"$PY" "$HERE/mix.py"                                     # 5. foley + voices + ducked score → out/mix.wav
node "$HERE/srt.mjs"                                     # 6. subtitles_th.srt
node core/render/video.mjs "$HERE" --fps 24 --workers 4 $SZ --out "$HERE/out/video.mp4"   # 7. picture
if ffmpeg -version | head -1 | grep -qE 'version n?[7-9]'; then sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/zombie-water.mp4" 24 0
else sh "$HERE/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/zombie-water.mp4"; fi   # 8. −14 LUFS master + mux
node core/render/still.mjs "$HERE" 4.6 $SZ --out "$HERE/out" && cp "$HERE/out/t_4.6.jpg" "$HERE/poster.jpg"
