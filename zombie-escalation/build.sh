#!/bin/sh
# One-command build of Zombie Escalation (Scene 1). Needs ffmpeg 7+ first on PATH.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
[ -f "$HERE/voices/scream_a_up9.wav" ] || {
  .venv/bin/python core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
  for st in 9 12; do r=$(python3 -c "print(2**($st/12))")
    ffmpeg -v error -y -i "$HERE/voices/scream_c.wav" -af "asetrate=24000*$r,aresample=48000,atempo=1/$r" "$HERE/voices/scream_up$st.wav"; done
  r=$(python3 -c "print(2**(9/12))")
  ffmpeg -v error -y -i "$HERE/voices/scream_a.wav" -af "asetrate=24000*$r,aresample=48000,atempo=1/$r" "$HERE/voices/scream_a_up9.wav"; }
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/zombie-escalation.mp4" 24 0
ffmpeg -v error -y -ss 0.75 -i "$HERE/zombie-escalation.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
