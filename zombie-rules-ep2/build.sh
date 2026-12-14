#!/bin/sh
# Rebuild the film: sh build.sh   (needs ffmpeg 7+ on PATH; Thai voice needs a network for edge-tts)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}; export LIB; PY=$LIB/.venv/bin/python
cd "$LIB"
[ -f "$HERE/voice/l1.wav" ] || $PY "$HERE/tts_proxy.py" "$HERE/lines.json" "$HERE/voice"   # 1. Thai voice (edge-tts)
$PY "$HERE/voice.py"                                                                        # 2. EQ + lip-sync envelopes
node core/render/events.mjs "$HERE"                                                         # 3. timeline -> events.json
$PY "$HERE/mix.py"                                                                          # 4. score + foley + voice -> mix.wav
node -e "import('$HERE/story.js').then(m=>console.log(JSON.stringify(m.subCues(JSON.parse(require('fs').readFileSync('$HERE/voices/dur.json')),JSON.parse(require('fs').readFileSync('$HERE/voices/lips.json'))))))" > "$HERE/out/cues.json"
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_th.srt"                       # 5. subtitles
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"   # 6. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/zombie-rules-ep2.mp4" 24 0          # 7. mux, -14 LUFS
