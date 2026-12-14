#!/bin/sh
# Rebuild the film: sh build.sh   (needs the Lemo-Opuscar library at $LIB and ffmpeg 7+ first on PATH)
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
# 1. voices: Thai lines with edge-tts (online; cached in voice/*/.cache), English narrator with Kokoro (offline)
SSL_CERT_FILE=${SSL_CERT_FILE:-} "$PY" "$HERE/voice/tts_th.py" "$LIB/core/tts/tts_zh.py" "$HERE/voice/lines_th.json" "$HERE/voice/th"
SSL_CERT_FILE=${SSL_CERT_FILE:-} "$PY" "$HERE/voice/tts_th.py" "$LIB/core/tts/tts_zh.py" "$HERE/voice/lines_th_fx.json" "$HERE/voice/thfx"
(cd "$LIB" && "$PY" core/tts/tts.py "$HERE/voice/lines_en.json" "$HERE/voice/en")
"$PY" "$HERE/voice.py"                                   # 2. processing + lip-sync envelopes → voices/
"$PY" "$HERE/cues.py"                                    # 3. subtitle cues → cues.json, subtitles_th.srt
"$PY" "$HERE/music/score.py"                             # 4. synthesized score → music/score.wav
"$PY" "$HERE/mix.py"                                     # 5. foley + voices + ducked score → mix.wav
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"   # 6. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/cookie-shrink.mp4" 24 0              # 7. mux, −14 LUFS
node core/render/still.mjs "$HERE" 26.8 --size 1080x1920 --out "$HERE/out" && cp "$HERE/out/t_26.8.jpg" "$HERE/poster.jpg"
