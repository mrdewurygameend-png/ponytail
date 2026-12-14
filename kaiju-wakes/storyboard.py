"""Storyboard sheet: python storyboard.py → storyboard.jpg (stills rendered by still.mjs first)"""
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
F = lambda s: ImageFont.truetype(os.path.join(HERE, 'fonts/Kanit-ExtraBold.ttf'), s)
SH = [('0.6', '1 · ECU แก้วน้ำ · กล้องสั่น', '0–1.85 วิ', 'น้ำในแก้วสั่นเป็นวง → crash zoom ทะลุหน้าต่าง'),
      ('5.6', '2 · กว้าง ทะเล', '1.85–6 วิ', 'ไคจูโผล่ หนามสว่างทีละคู่ แล้ว "หาว" = คำราม'),
      ('7.0', '3 · มุมต่ำ tilt up (ต้น)', '6–11.5 วิ', 'จากพื้นถนน ป้ายร้านข้าวแกง ตึกสั่นตามก้าวเดิน'),
      ('10.2', '3 · tilt up (ปลาย)', '', 'ครีบคริสตัลเรืองวาบในหมอก'),
      ('12.5', '4 · tracking ตุ๊กตุ๊ก', '11.5–13.45 วิ', 'บอสขับหนีสุดชีวิต แล้ว whip pan'),
      ('15.4', '4 · หันหลัง: ชาร์จพลาสมา', '13.45–16.5 วิ', 'ลูกพลาสมาส้มโตขึ้น กระจกทั้งถนนแตกที่ 16 วิ'),
      ('19.0', '5 · dolly zoom หน้าบอส', '16.5–20.5 วิ', 'ฉากหลังยืดบิด เพลงตัดเงียบ: "และสาม..."'),
      ('22.0', '6 · ถอยออกจากจอมือถือ', '20.5–24.6 วิ', 'บอสกำลังวิดีโอคอลมา...'),
      ('26.0', '6 · นัทกินกะเพรา', '24.6–31 วิ', 'หางไคจูกวาดผ่านหน้าต่าง ถังน้ำบนตึกปลิว'),
      ('30.6', '6 · ปิดท้าย', '', 'แก้วน้ำสั่นอีกรอบ (ลูป) นัทตักกินคำโต')]
w, h, cap, cols = 360, 640, 150, 5
rows = (len(SH) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + cap) + 70), (24, 20, 30)); d = ImageDraw.Draw(S)
d.text((16, 14), 'ไคจูตื่น · สตอรี่บอร์ด · Sci-Fi Sitcom Toon · 9:16 · ~31 วิ', font=F(34), fill=(255, 246, 228))
for k, (t, a, b, c) in enumerate(SH):
    x, y = (k % cols) * w, 70 + (k // cols) * (h + cap)
    S.paste(Image.open(os.path.join(HERE, f'stills/t_{t}.jpg')).convert('RGB').resize((w - 8, h - 8)), (x + 4, y + 4))
    d.text((x + 10, y + h + 6), a, font=F(24), fill=(255, 210, 154)); d.text((x + 10, y + h + 40), b, font=F(20), fill=(200, 200, 210))
    line, yy = '', y + h + 70   # wrap the note at spaces to the cell width
    for wd in c.split(' '):
        if line and d.textlength(line + ' ' + wd, font=F(19)) > w - 20: d.text((x + 10, yy), line, font=F(19), fill=(240, 240, 240)); line, yy = wd, yy + 28
        else: line = (line + ' ' + wd).strip()
    d.text((x + 10, yy), line, font=F(19), fill=(240, 240, 240))
S.save(os.path.join(HERE, 'storyboard.jpg'), quality=88); print(S.size)
