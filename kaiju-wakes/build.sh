#!/bin/sh
# Rebuild the film: sh build.sh   (needs the Lemo-Opuscar library at $LIB, a connection for edge-tts)
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$LIB"
EXTRA_CA=${EXTRA_CA:-} "$PY" "$HERE/tts.py" core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/out"   # 1. Thai narration (edge-tts)
"$PY" "$HERE/voice.py"                                                            # 2. voice EQ + lip-sync envelopes
node core/render/events.mjs "$HERE" --size 1080x1920                             # 3. timeline → events.json
"$PY" "$HERE/score.py"                                                            # 4. synthesized score
"$PY" "$HERE/mix.py"                                                              # 5. foley + voice + ducked score → out/mix.wav
"$PY" "$HERE/srt.py"                                                              # 6. subtitles_th.srt
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"   # 7. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/kaiju-wakes.mp4" 24 0          # 8. mux + −14 LUFS
