"""The single source of truth: 150 BPM grid, voice line starts, region worlds, dish hits, subtitles → timeline.json + cues.json
Dish hit times are spread across each line by character count (Thai TTS gives no reliable word stamps).
shortcut: dish times are proportional estimates, ±~0.2 s; use forced alignment if a dish lands visibly off its word."""
import json, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
BEAT = 60 / 150; BAR = 4 * BEAT
dur = json.load(open(os.path.join(HERE, 'vox/dur.json')))
text = {l['id']: l['text'] for l in json.load(open(os.path.join(HERE, 'lines.json')))}

# dish: (name, kind, main colour, accent)
D = {
 'n1': ('เริ่มที่เหนือ', [('ข้าวซอย', 'noodle', '#e8a33a', '#f6e7b0'), ('น้ำพริกหนุ่ม', 'dip', '#a9c46a', '#e9f0c8'), ('แคบหมู', 'crisp', '#f0c878', '#c98a3a')]),
 'n2': ('', [('แกงฮังเล', 'bowl', '#8a3a1e', '#d97a3a'), ('ไส้อั่ว', 'sausage', '#c8552e', '#8a2e14'), ('จอผักกาด', 'bowl', '#7aa84a', '#c8e08a'), ('ลาบหมูคั่ว', 'plate', '#8a5a3a', '#6aa84a'), ('แกงโฮะ', 'plate', '#b8742e', '#e8c07a'), ('แกงแค', 'bowl', '#6a9a3a', '#b8d878')]),
 'e1': ('พุ่งไปอีสาน', [('ส้มตำปูปลาร้า', 'mortar', '#e0b84a', '#e8553a'), ('ลาบเป็ด', 'plate', '#7a4a2a', '#6aa84a'), ('น้ำตก', 'grill', '#a0522d', '#6aa84a'), ('ก้อยเนื้อ', 'plate', '#c0392b', '#6aa84a')]),
 'e2': ('', [('ซุปหน่อไม้', 'plate', '#9a8a3a', '#d8c870'), ('ต้มแซ่บกระดูกอ่อน', 'bowl', '#d9662b', '#f0b070'), ('ไส้กรอกอีสาน', 'sausage', '#d6704a', '#a04a2a'), ('แกงอ่อม', 'bowl', '#5f8a3a', '#a8c870'), ('คอหมูย่าง', 'grill', '#b5562c', '#e88a5a')]),
 'c1': ('ต่อด้วยภาคกลาง', [('ผัดไทยกุ้งสด', 'noodle', '#e9a85a', '#ff8a6a'), ('ต้มยำกุ้งน้ำข้น', 'bowl', '#f07a2a', '#ff8a6a'), ('แกงเขียวหวาน', 'bowl', '#7cc24a', '#f2f0d0')]),
 'c2': ('', [('พะแนงหมู', 'bowl', '#c8452a', '#f0a070'), ('แกงส้มชะอมไข่', 'bowl', '#f08a3a', '#f6d860'), ('น้ำพริกกะปิปลาทู', 'fish', '#9aa8b8', '#e8a84a'), ('ทอดมันปลากราย', 'patty', '#c87a3a', '#e8a860')]),
 'c3': ('', [('ผัดกะเพราไข่ดาว', 'rice', '#8a5a2a', '#ffe070'), ('ต้มข่าไก่', 'bowl', '#f4e3c0', '#e8553a'), ('หมูสะเต๊ะ', 'skewer', '#e8b040', '#c87a2a'), ('แกงเผ็ดเป็ดย่าง', 'bowl', '#d8442a', '#8a3a1e')]),
 's1': ('ลงใต้เผ็ดสะใจ', [('คั่วกลิ้ง', 'plate', '#c8752a', '#e8a040'), ('แกงไตปลา', 'bowl', '#a8521e', '#6aa84a'), ('แกงเหลืองหน่อไม้', 'bowl', '#f5c32a', '#f6e7b0')]),
 's2': ('', [('ผัดสะตอกุ้งสด', 'plate', '#5a9a3a', '#ff8a6a'), ('ข้าวยำปักษ์ใต้', 'khaoyam', '#5a7ab8', '#a8d878'), ('ปลาทรายทอดขมิ้น', 'fish', '#f0b030', '#c87a2a'), ('แกงส้มใต้', 'bowl', '#f0a030', '#f6d860')]),
 'o1': ('วาร์ปไปตะวันออก', [('หมูชะมวง', 'bowl', '#7a3a1e', '#6aa84a'), ('ก๋วยเตี๋ยวกั้ง', 'noodle', '#e8c87a', '#ff8a6a'), ('น้ำพริกไข่ปู', 'dip', '#f08a3a', '#f6d860')]),
 'o2': ('', [('ปูจ๋า', 'crab', '#e86a3a', '#f6d860'), ('แกงส้มผักกระชับ', 'bowl', '#f0903a', '#a8c870'), ('ไก่ผัดกระวาน', 'plate', '#c89a5a', '#6aa84a'), ('ต้มส้มปลาทู', 'bowl', '#d8a85a', '#9aa8b8')]),
 'w1': ('ตัดเข้าตะวันตก', [('แกงป่าเนื้อสับ', 'bowl', '#c8452a', '#6aa84a'), ('ต้มยำปลาคัง', 'bowl', '#e8752a', '#f2f0d0'), ('ขนมจีนน้ำยา', 'noodle', '#f0a050', '#f6f0e0')]),
 'w2': ('', [('ยำวุ้นเส้น', 'noodle', '#f0c8a0', '#ff8a6a'), ('แกงส้มหน่อไม้ดอง', 'bowl', '#e8903a', '#e8d890'), ('ทอดมันกุ้ง', 'patty', '#d89040', '#ff8a6a'), ('ผัดฉ่าฉลาม', 'plate', '#a05a2a', '#6aa84a')]),
 'f1': ('', [('ข้าวเหนียวมะม่วง', 'mango', '#ffd24a', '#f6f0e0'), ('บัวลอยไข่หวาน', 'dessert', '#f6f0e0', '#ff9ec0'), ('ลอดช่องน้ำกะทิ', 'dessert', '#f6f0e0', '#6ad07a'), ('ข้าวเหนียวปิ้ง', 'wrap', '#7a9a3a', '#c8a050'), ('ขนมครก', 'krok', '#f6e0a0', '#6ad07a'), ('ข้าวต้มมัด', 'wrap', '#6a9a3a', '#e8d8a0')]),
}
REGION = {'n': 'north', 'e': 'isan', 'c': 'central', 's': 'south', 'o': 'east', 'w': 'west', 'f': 'storm'}
TAG = {'north': 'ภาคเหนือ', 'isan': 'ภาคอีสาน', 'central': 'ภาคกลาง', 'south': 'ภาคใต้', 'east': 'ภาคตะวันออก', 'west': 'ภาคตะวันตก', 'storm': 'ของหวาน!'}
ORDER = ['intro', 'n1', 'n2', 'e1', 'e2', 'c1', 'c2', 'c3', 's1', 's2', 'o1', 'o2', 'w1', 'w2', 'f1', 'f2', 'outro']
GAP = .12
q = lambda t, u=BEAT / 2: math.ceil(t / u - 1e-6) * u   # eighth notes inside a section
qb = lambda t: q(t, BEAT)                                # jumps land on a beat

start = {'intro': .15}
t = .2 + dur['intro']
for prev, id_ in zip(ORDER, ORDER[1:]):
    t = start[prev] + dur[prev] + GAP
    if id_ == 'n1': t = qb(t)                       # first world jump on a beat
    elif id_ == 's1': t = qb(t) + BAR               # one bar of breath before set 2
    elif id_ == 'f1': t = qb(t)
    elif id_ == 'outro': STOP = qb(t); t = STOP + 2 * BEAT   # beat cuts dead, 0.8 s of air
    else: t = q(t)
    start[id_] = round(t, 3)
DUR = round(max(60.0, start['outro'] + dur['outro'] + 1.0), 2)

# worlds: a new world starts with the first line of its region
worlds = [{'name': 'galley', 't': 0}]
for id_ in ORDER[1:-1]:
    w = REGION[id_[0]]
    if worlds[-1]['name'] != w: worlds.append({'name': w, 't': start[id_], 'tag': TAG[w]})
worlds.append({'name': 'beige', 't': STOP})

dishes = []
for id_, (lead, ds) in D.items():
    words = text[id_].replace('!', '').split()
    lens = [len(w) for w in words]; tot = sum(lens); t0 = start[id_]; d = dur[id_]
    acc, k = 0, 0
    names = [x[0] for x in ds]
    for w, n in zip(words, lens):
        if k < len(ds) and w == names[k]:
            dishes.append({'t': round(t0 + d * acc / tot, 3), 'name': w, 'kind': ds[k][1], 'c': ds[k][2], 'a': ds[k][3], 'line': id_, 'region': REGION[id_[0]]})
            k += 1
        acc += n
    assert k == len(ds), (id_, k, names)       # every dish found in its line's text

cues = [{'t0': start[i], 't1': round(start[i] + dur[i] + .35, 3), 'text': text[i]} for i in ORDER]
for a, b in zip(cues, cues[1:]): a['t1'] = round(min(a['t1'], b['t0'] - .02), 3)
cues[-1]['t1'] = DUR - .3

beats = [round(i * BEAT, 3) for i in range(int(STOP / BEAT))]
json.dump({'dur': DUR, 'bpm': 150, 'beat': BEAT, 'stop': STOP, 'start': start, 'vdur': dur, 'worlds': worlds, 'dishes': dishes, 'cues': cues},
          open(os.path.join(HERE, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
json.dump([{'t0': c['t0'], 't1': c['t1'], 'text': c['text']} for c in cues], open(os.path.join(HERE, 'cues.json'), 'w'), ensure_ascii=False, indent=1)
print('DUR', DUR, 'stop', STOP, 'dishes', len(dishes)); print({k: v for k, v in start.items()}); print([(w['name'], w['t']) for w in worlds])
