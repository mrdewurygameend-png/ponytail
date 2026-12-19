#!/bin/sh
# One command: picture, sound, master. Run from anywhere.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
"$LIB/.venv/bin/python" -c "import json,re;s=open('$HERE/index.html').read();exec(re.search(r'const SUBS = (\[.*?\]);',s,re.S).group(0).replace('const SUBS = ','S=').replace('\\\\n',' '));json.dump([{'t0':a,'t1':b,'text':c.replace(chr(10),' ')} for a,b,c in S],open('$HERE/out/cues.json','w'),ensure_ascii=False)"
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_th.srt"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/iceberg-tow.mp4" 24 0
ffmpeg -y -loglevel error -ss 25.5 -i "$HERE/iceberg-tow.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
