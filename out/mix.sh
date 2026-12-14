set -e
ids=(m0 r1 r2 r3 r4 r5 r6 m1 r7 m2 r8); at=(0.25 3.8 7.3 13.1 19.1 25.7 31.0 33.9 36.0 45.0 47.2)
in=""; fc=""; mixin=""
for i in "${!ids[@]}"; do
  id=${ids[$i]}; ms=$(python3 -c "print(int(${at[$i]}*1000))")
  in="$in -i raw_$id.mp3"
  fx="volume=1.6"; [[ $id == r* ]] && fx="aecho=0.8:0.6:14|28:0.35|0.2,volume=1.5"
  fc="$fc[$i:a]$fx,adelay=${ms}|${ms}[v$i];"; mixin="$mixin[v$i]"
done
n=${#ids[@]}
ffmpeg -y -v error $in \
 -f lavfi -i "anoisesrc=c=pink:d=50:a=0.5" \
 -f lavfi -i "sine=f=55:d=50" \
 -f lavfi -i "sine=f=48:d=50" \
 -filter_complex "$fc\
[$n:a]lowpass=f=600,tremolo=f=0.18:d=0.7,volume=0.18[sea];\
[$((n+1)):a]volume='0.10*between(t,35.9,45)':eval=frame,afade=t=in:st=35.9:d=2[drone];\
[$((n+2)):a]volume='0.6*between(t,43.1,45)*exp(-(t-43.1)*2.5)':eval=frame[boom];\
${mixin}[sea][drone][boom]amix=inputs=$((n+3)):normalize=0:duration=longest,atrim=0:50,alimiter=limit=0.95[out]" \
 -map "[out]" -ac 2 -ar 48000 mix.wav
