#!/bin/sh
# Rebuild the film: sh build.sh   (needs the library: LIB=/root/lemo-opuscar, voice tier installed, network for edge-tts)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" "$HERE/tts_proxy.py" "$HERE/lines.json" "$HERE/voice"      # Thai neural voice (edge-tts); tts_proxy.py only adds the sandbox CA
"$PY" "$HERE/voice.py"                                          # grit + lip-sync envelopes
node core/render/events.mjs "$HERE"                              # sound events -> events.json
"$PY" "$HERE/music/score.py"                                    # synthesized score
"$PY" "$HERE/mix.py"                                            # foley + voice + ducked score + room tone
node "$HERE/srt.mjs"                                            # subtitles_th.srt (captions are burned into the picture)
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/zombie-first.mp4" 24 0
