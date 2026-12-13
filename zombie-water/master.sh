#!/bin/sh
# Master + mux with ffmpeg 6 (the library's mux.sh wants ffmpeg 7): two-pass loudnorm to −14 LUFS / −1.5 dBTP into a WAV,
# then pad/trim the audio to the picture's length, so ffmpeg 6's short loudnorm output can't cut the film.
# shortcut: plain two-pass loudnorm without mux.sh's oversampled limiter; switch back to mux.sh once ffmpeg 7+ is installed.
set -e
V=$1; A=$2; OUT=$3; TMP=$(dirname "$OUT")/out/master.wav
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
M=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -v error -i "$A" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000,apad,atrim=0:$DUR" -ar 48000 "$TMP"
ffmpeg -y -v error -i "$V" -i "$TMP" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tr -s ' '
echo "video $DUR s · audio $(ffprobe -v error -select_streams a -show_entries stream=duration -of csv=p=0 "$OUT") s → $OUT"
