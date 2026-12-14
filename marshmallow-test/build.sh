#!/bin/sh
# One command: sh build.sh   (LIB = the Lemo-Opuscar library, default ~/lemo-opuscar). Needs ffmpeg 7+ and an online connection for the Thai voice.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; mkdir -p "$HERE/out"
cd "$LIB"
[ -f "$HERE/out/raw/dur.json" ] || $PY core/tts/tts_zh.py "$HERE/lines.json" "$HERE/out/raw"   # Thai voice (edge-tts, online)
$PY "$HERE/voice.py"                                                                           # processing + lip-sync envelopes
node -e "import('$HERE/story.js').then(m=>console.log(JSON.stringify(m)))" > "$HERE/story.json" 2>/dev/null   # one timeline for picture, sound, subtitles
$PY "$HERE/mix.py"                                                                              # score + foley + voice -> out/mix.wav
$PY - <<PYEOF
import json; S=json.load(open("$HERE/story.json"))
json.dump([{"t0":s[3],"t1":s[4],"text":s[2]} for s in S["SUBS"]], open("$HERE/out/cues.json","w"), ensure_ascii=False)
PYEOF
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_th.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/marshmallow-test.mp4" 24 0
