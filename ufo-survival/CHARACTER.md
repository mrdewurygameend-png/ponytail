# ครูต้น: คำสั่งสร้างตัวละคร (ใช้ซ้ำในคลิปอื่น)

ตัวละครนี้วาดด้วยโค้ดอยู่แล้ว ฟังก์ชัน `instructor(P)` ใน `chars.js` (ใช้ `toon.js` เป็นเส้น boil) จึงมี 2 วิธีใช้ซ้ำ

## 1. สั่งทำคลิปใหม่ด้วยตัวเดิม (แนะนำ: ได้ตัวเดิมเป๊ะ)

พิมพ์ในแชต Claude Code ที่โฟลเดอร์ ponytail:

```
/lemo-opuscar:lemo-opuscar ทำคลิป <ความยาว> วิ สไตล์ Sci-Fi Sitcom Toon เรื่อง <หัวข้อ>
ใช้ตัวละคร "ครูต้น" เดิมจาก ufo-survival/chars.js (ฟังก์ชัน instructor) ห้ามออกแบบใหม่
copy chars.js, toon.js, fonts/, voice.py, score.py, mix.py, build.sh จาก ufo-survival/ มาเป็นฐาน
เสียงพากย์ th-TH-NiwatNeural (+12%) แนวตั้ง 9:16 ซับไทยฝังในภาพ
สคริปต์: <วางสคริปต์ที่นี่>
```

ปรับท่าทางผ่าน `P` ได้เลย: `armR:{h:[x,y],hand:'point'|'thumb'|'fist'|'open'|'flat'}`, `brow` (-1 โหด … +1 กังวล), `lid`, `look`, `mouth:{o,w,sm}`, `puff`, `sweat`, `nerv`, `towels`

## 2. Prompt สำหรับ image generator (ทำภาพนิ่ง/ภาพอ้างอิง)

```
2D adult-animation sci-fi sitcom cartoon character, full body, front view, flat colors with
hard-edged shadow shapes, no gradients, thick uniform near-black outlines (slightly wobbly, hand-drawn
"boiling" line). Thai man "Kru Ton": short pear-shaped body, big round head, huge white eyes touching
each other with tiny black pupils and heavy deadpan eyelids with eye bags, stern slanted eyebrows,
big bushy dark-brown handlebar moustache, small mouth, big ears.
Costume: a silver kitchen colander worn as a helmet (one bent antenna with a red ball on top),
orange tank top (#f2872b), navy shorts (#2e3a6b), Thai checkered pha-khao-ma cloth tied around the waist
(blue #3f7fd6 / pink-red #e9506a / cream), teal flip-flops (#3fb6a8). Skin tone tan (#e2a877).
Pose: serious face, right index finger raised. Plain flat background.
Style: adult-swim-era sci-fi sitcom cartoon grammar, NOT any existing show's character.
Negative: gradients, anime sparkle eyes, 3D render, text, logos, existing cartoon characters.
```

## Paletteสำคัญ

| ส่วน | สี |
|---|---|
| ผิว / เงา | `#e2a877` / `#c2845a` |
| เสื้อกล้าม | `#f2872b` (เงา `#c9661a`) |
| กางเกง | `#2e3a6b` |
| ผ้าขาวม้า | `#3f7fd6` `#e9506a` `#f4efe2` |
| กระชอน | `#c4ccd6` (เงา `#959fad`) |
| รองเท้าแตะ | `#3fb6a8` |
| หนวด/คิ้ว | `#3a2418` |
| เส้นขอบ | `#1b1422` |

สีมิ้นต์ `#8cffc9` เป็นของลำแสงยานเท่านั้น ห้ามใช้กับตัวละครอื่น
