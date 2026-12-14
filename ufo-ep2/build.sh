#!/bin/sh
# Rebuild the film: sh build.sh   (voice lines are cached; edge-tts needs the internet the first time)
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB PATH="$HOME/tools/bin:$PATH"     # ffmpeg 7+ (mux.sh needs it)
PY="$LIB/.venv/bin/python"
cd "$LIB"
$PY core/tts/tts_zh.py "$HERE/voice/lines.json" "$HERE/voice/" --voice th-TH-NiwatNeural --rate=+12% --pitch=-6Hz
$PY "$HERE/voice.py"
node core/render/events.mjs "$HERE"
$PY -c "import json,sys; e=json.load(open(sys.argv[1])); json.dump([{'t0':x['t'],'t1':x['t1'],'text':x['text']} for x in e['ev'] if x['type']=='sub'], open(sys.argv[2],'w'), ensure_ascii=False)" "$HERE/events.json" "$HERE/out/cues.json"
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_th.srt"
$PY "$HERE/score.py"
$PY "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/ufo-ep2.mp4" 24
ffmpeg -loglevel error -y -ss 29 -i "$HERE/ufo-ep2.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
node core/render/still.mjs "$HERE" 30 --q cover=1 --prefix cover_ --size 1080x1920 --out "$HERE/out" && cp "$HERE/out/cover_30.jpg" "$HERE/cover.jpg"
