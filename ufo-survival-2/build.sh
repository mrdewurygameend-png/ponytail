#!/bin/sh
# Rebuild the film: sh build.sh   (needs the Lemo-Opuscar library with its core, voice and music tiers, and ffmpeg 7+)
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
"$PY" "$LIB/core/tts/tts_zh.py" "$HERE/voice/lines.json" "$HERE/voice" --voice th-TH-NiwatNeural --rate +12%   # 1. Thai voice (edge-tts, online; cached)
"$PY" "$HERE/voice.py"                                                    # 2. voice processing + lip-sync envelopes → voices/
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920                     # 3. timeline → events.json
"$PY" "$HERE/score.py"                                                    # 4. score → music/score.wav
"$PY" "$HERE/mix.py"                                                      # 5. foley + voice + ducked score + ambience → out/mix.wav
node "$HERE/srt.mjs"                                                      # 6. subtitles → subtitles_th.srt
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"   # 7. picture
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/ufo-survival-2.mp4" 24 0          # 8. mux, −14 LUFS, no grain (vector style)
