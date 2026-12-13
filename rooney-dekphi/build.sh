#!/bin/sh
# One command: voice → events → score → mix → subtitles → picture → mux at −14 LUFS.
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
# ffmpeg 7+ for mux.sh: the system has 6.1, so use the build from the imageio-ffmpeg wheel in .tools/ (see README of the library, TECHNIQUE.md §1)
[ -x "$HERE/.tools/ff/ffmpeg" ] && export PATH="$HERE/.tools/ff:$PATH"
# edge-tts (Thai narration, online). behind a TLS-inspecting proxy, point certifi at its CA bundle via EDGE_CA
if [ ! -s "$HERE/voice/dur.json" ]; then
  "$PY" -c "import certifi,os,runpy,sys
ca=os.environ.get('EDGE_CA')
if ca: certifi.where=lambda:ca
sys.argv=['tts_zh.py','$HERE/lines.json','$HERE/voice','--voice','th-TH-NiwatNeural']
runpy.run_path('$LIB/core/tts/tts_zh.py',run_name='__main__')"
fi
"$PY" "$HERE/voice.py"
cd "$LIB"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/score.py"
"$PY" "$HERE/mix.py"
"$PY" -c "import json;E=json.load(open('$HERE/events.json'));json.dump([{'t0':e['t'],'t1':e['t1'],'text':e['text']} for e in E['ev'] if e['type']=='sub'],open('$HERE/out/cues.json','w'),ensure_ascii=False)"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_th.srt"
node core/render/readcheck.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/rooney-dekphi.mp4" 24 0
ffmpeg -y -loglevel error -ss 18.6 -i "$HERE/rooney-dekphi.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
