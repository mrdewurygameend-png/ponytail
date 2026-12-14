# ภาพที่ต้องสร้าง: 15 ภาพ

ใช้แอปสร้างภาพที่มี (ChatGPT, Gemini, Midjourney ฯลฯ) **คัดลอก prompt ภาษาอังกฤษทั้งก้อน** แล้ว **บันทึกเป็น PNG ตามชื่อไฟล์** ใส่โฟลเดอร์ `images/`

ลำดับการทำ:
1. ทำภาพ 01–03 (ภาพอ้างอิง) ก่อน
2. ภาพ 04–15 ทุกภาพ ให้แนบ `01_ref_mai.png` (และ `02_ref_headphones.png` ถ้าหูฟังอยู่ในภาพ หรือ `03_ref_bank.png` ถ้าเป็นแบงก์) เป็นภาพอ้างอิงไปด้วย เพื่อให้หน้าตาตรงกันทุกภาพ
3. ตรวจ: **สีแดงต้องอยู่ที่หูฟังเท่านั้น**, **ห้ามมีตัวอักษรในภาพ**, พื้นหลังของภาพตัวละคร = **เขียวล้วน**
4. ขนาด: แนวตั้งถ้าทำได้ (เช่น 1024×1536) อย่างน้อยด้านยาว 1500 px

**Style suffix** (ต่อท้ายทุก prompt — อยู่ในทุกก้อนด้านล่างแล้ว):
> Style: black-and-white Japanese seinen/shonen manga page art, inked by hand with a G-pen nib: crisp confident lines that taper at both ends, thick outer contour and thin inner detail lines, solid spot blacks in hair and deep shadows, fine parallel hatching for form. Midtone shading is drawn as FLAT LIGHT-GREY areas (they will be replaced by screentone later) - no gradients, no airbrush, no painterly rendering, no colour except where explicitly stated. Absolutely no text, no letters, no sound effects, no speech bubbles, no panel borders, no signature, no watermark. Original character, not resembling any existing anime or manga character.

ตัวละคร (เขียนซ้ำในทุก prompt):
- **MAI (ไม้)**: ตามภาพ `images/00_hero_design.jpg` ของคุณ — a Thai young man, about 20, messy dark hair with a loose fringe falling over his forehead, thin round wire-rimmed glasses, gentle half-smile, plain hoodie with two drawstrings over a crew-neck T-shirt, a small square gadget pin on the left chest, a chunky smartwatch on his right wrist, over-ear headphones around his neck.
- **BANK**: Thai boy, 17, tall and lanky, spiky upswept hair, no glasses, very short buzz cut with a sweatband, school shirt untucked.
- **หูฟัง**: over-ear, chunky round cups, thick padded band, visible hinge above each cup — **cups painted FLAT PURE RED**.

---

### 01_ref_mai.png — ภาพอ้างอิงไม้ (**แนบ `images/00_hero_design.jpg` เป็นภาพอ้างอิง**)
```
Redraw the person in the reference image as a manga character, keeping his face, hair, glasses and hoodie exactly. Character reference, half-body: MAI, a Thai young man, about 20, messy dark hair with a loose fringe falling over his forehead, thin round wire-rimmed glasses, gentle half-smile, plain hoodie with two drawstrings over a crew-neck T-shirt, a small square gadget pin on the left chest, a chunky smartwatch on his right wrist, chunky over-ear headphones resting around his neck. Pose: confident, one hand on a headphone cup, slight smirk, facing three-quarters to the viewer. The headphones' two ear cups are FLAT PURE RED (#FF0000). Everything else is black ink on white paper. Background: flat solid pure green (#00FF00) chroma key, completely empty.
Style: black-and-white Japanese seinen/shonen manga page art, inked by hand with a G-pen nib: crisp confident lines that taper at both ends, thick outer contour and thin inner detail lines, solid spot blacks in hair and deep shadows, fine parallel hatching for form. Midtone shading is drawn as FLAT LIGHT-GREY areas (they will be replaced by screentone later) - no gradients, no airbrush, no painterly rendering, no colour except where explicitly stated. Absolutely no text, no letters, no sound effects, no speech bubbles, no panel borders, no signature, no watermark. Original character, not resembling any existing anime or manga character.
```

### 02_ref_headphones.png — ภาพอ้างอิงหูฟัง
```
Prop reference: a pair of over-ear headphones, three-quarter view, alone. Chunky round ear cups, thick padded headband, a visible metal hinge above each cup, a short coiled cable from the left cup. An original design, not any real brand or model. The two ear cups are FLAT PURE RED (#FF0000); band, pads, hinges and cable are black ink on white paper. No logo, no badge, no letters or numbers anywhere. Background: flat solid pure green (#00FF00) chroma key, completely empty.
Style: black-and-white Japanese seinen/shonen manga page art, inked by hand with a G-pen nib: crisp confident lines that taper at both ends, thick outer contour and thin inner detail lines, solid spot blacks in hair and deep shadows, fine parallel hatching for form. Midtone shading is drawn as FLAT LIGHT-GREY areas (they will be replaced by screentone later) - no gradients, no airbrush, no painterly rendering, no colour except where explicitly stated. Absolutely no text, no letters, no sound effects, no speech bubbles, no panel borders, no signature, no watermark. Original character, not resembling any existing anime or manga character.
```

### 03_ref_bank.png — ภาพอ้างอิงแบงก์
```
Character reference, full body: BANK, a Thai boy, 17, tall and lanky, very short buzz cut with a sweatband, no glasses, white school shirt untucked, dark trousers, sneakers. Pose: standing relaxed, hands in pockets, friendly grin. Black ink on white paper only, no colour. Background: flat solid pure green (#00FF00) chroma key, completely empty.
Style: black-and-white Japanese seinen/shonen manga page art, inked by hand with a G-pen nib: crisp confident lines that taper at both ends, thick outer contour and thin inner detail lines, solid spot blacks in hair and deep shadows, fine parallel hatching for form. Midtone shading is drawn as FLAT LIGHT-GREY areas (they will be replaced by screentone later) - no gradients, no airbrush, no painterly rendering, no colour except where explicitly stated. Absolutely no text, no letters, no sound effects, no speech bubbles, no panel borders, no signature, no watermark. Original character, not resembling any existing anime or manga character.
```

---
ภาพ 04–15: ขึ้นต้นด้วย **"Same character as the reference image (same face, same messy dark hair with loose fringe, same thin round wire-rimmed glasses, same hoodie with drawstrings and small gadget pin); the headphones exactly as in the prop reference, ear cups FLAT PURE RED (#FF0000)."** (สำหรับแบงก์ใช้ประโยคของแบงก์) แล้วต่อด้วยท่าทางด้านล่าง และปิดท้ายด้วย Style suffix ทุกครั้ง

| ไฟล์ | อ้างอิง | ท่าทาง/เฟรม (ใส่แทน {pose}) | พื้นหลัง |
|---|---|---|---|
| `04_mai_turn.png` | 01, 02 | MAI whipping his head round to look straight at the viewer, hair flying with motion, eyes wide and sharp, headphones around neck. Close-up, head and shoulders. | green `#00FF00` |
| `05_mai_eye.png` | 01 | Extreme close-up of MAI's right eye behind his round glasses and his fringe, iris with a bright highlight, determined look. | **fills the frame edge to edge** |
| `06_bank_outfit.png` | 03 | BANK showing off a flashy new oversized bomber jacket over his school shirt, striking a proud pose, chin up, one hand popping the collar. Full body. | green |
| `07_mai_shock.png` | 01, 02 | MAI in total shock: jaw dropped, eyes huge, hands on cheeks, glasses slipping, leaning back. Medium shot, waist up. | green |
| `08_mai_point.png` | 01, 02 | MAI pointing at the viewer with a finger gun and a wink, big approving grin. Medium shot. | green |
| `09_mai_wave.png` | 01, 02 | MAI waving one hand dismissively, eyes half closed, bored face, turning slightly away. Medium shot. | green |
| `10_bank_homework.png` | 03 | BANK lunging straight at the viewer holding an open homework notebook toward the camera, strong foreshortening (notebook huge in foreground), desperate pleading face, sweat flying. | green |
| `11_room_2am.png` | — | A dark teenage bedroom at night: a desk with a lamp, a wall clock showing two o'clock (hands only, no numbers), a bed by the window with a moon outside. No people. Wide shot, vertical composition. | **fills the frame edge to edge** |
| `12_mai_shades.png` | 01, 02 | MAI turning his back to the viewer, looking over his shoulder, pushing up his round glasses with one finger so the lenses flash pure white, headphones now ON his ears, cool smug smile. Medium shot, low angle. | green |
| `13_mai_rest.png` | 01, 02 | MAI lying on his bed in his dark bedroom, eyes closed, peaceful, headphones on his ears, arm behind head, moonlight through the window. Quiet wide shot. | **fills the frame edge to edge** |
| `14_mai_cta.png` | 01, 02 | MAI leaning toward the viewer and pointing straight at the camera with his index finger, big confident grin, headphones around neck. Medium close-up. | green |
| `15_hallway.png` | — | An empty school hallway with lockers and windows, vanishing point perspective, daylight. No people. Vertical composition. | **fills the frame edge to edge** |

ประโยคปิดท้ายภาพพื้นหลังเขียว: **"Background: flat solid pure green (#00FF00) chroma key, completely empty."**
ภาพแบบเต็มเฟรม: **"Fills the frame edge to edge."**

เสร็จแล้วอัปโหลดทั้ง 15 ไฟล์มาในแชต หรือวางไว้ใน `say-it-ep1/images/`
