// Zombie Rules Ep1 — Sci-Fi Sitcom Toon, 40 s. Picture = f(t); engine: toon.js / chars.js (library demo engine, copied)
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, quad, noodle, dot, text, screenRect, reset } from './toon.js';
import { eye, mouth } from './chars.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
await document.fonts.load('900 60px Kanit'); await document.fonts.load('800 50px Kanit');

// ───────── timeline ─────────
const DUR = 40, SC = { hook: 0, r1: 4.6, r2: 11.8, r3: 18.8, r4: 25.8, r5: 31.8 };
const VO = { v0: .15, v1: 5.1, v2: 12.3, v3: 19.3, v4: 26.3, v5: 33.0 };
const q = t => Math.floor(t * 12 + 1e-6) / 12;               // characters on twos
const SUBS = [   // [id, text, share-of-line from, to]
  ['v0', 'ซอมบี้บุกโลกทั้งที อย่าเพิ่งสติแตก!', 0, .42], ['v0', 'นี่คือกฎ 5 ข้อที่จะทำให้คุณรอด... แบบมีสไตล์!', .42, 1],
  ['v1', 'ข้อ 1: อย่าพึ่งพาอาวุธไฮเทคเกินไป', 0, .42], ['v1', 'เพราะตอนซอมบี้ล้อม... มักเป็นจังหวะที่แบตหมดพอดี!', .42, 1],
  ['v2', 'ข้อ 2: ห้ามหยุดถ่ายคอนเทนต์เด็ดขาด', 0, .5], ['v2', 'ซอมบี้มันไม่สนยอดไลก์ของนายหรอก!', .5, 1],
  ['v3', 'ข้อ 3: ถ้าเพื่อนบอกว่า "แค่ยุงกัด ไม่ได้โดนซอมบี้กัด"...', 0, .56], ['v3', 'ให้รีบวิ่งหนีเพื่อนคนนั้นก่อนเลย!', .56, 1],
  ['v4', 'ข้อ 4: ตุนเสบียงไว้ให้ดี เพราะตอนโลกแตก\nไรเดอร์ไม่มาส่งข้าวให้นะ!', 0, 1],
  ['v5', 'และข้อ 5: หาที่สูงๆ นั่งชิลๆ', 0, .3], ['v5', 'แล้วรอดูพวกมันเดินชนกำแพง!', .3, .6], ['v5', 'ถ้าอยากดู Ep2 ต่อ กดไลก์ กดติดตามไว้เลย!', .6, 1],
].map(([id, tx, a, b]) => ({ tx, t0: VO[id] + a * DURS[id] - (a ? .05 : 0), t1: VO[id] + b * DURS[id] + (b < 1 ? .25 : .6) }));

// ───────── palette & helpers ─────────
const C = { skin: '#f2c9a0', skinS: '#d9a57c', zskin: '#9dbb6e', zskinS: '#7c9a52', hair: '#3a2a24', hoodie: '#26222e', hoodieS: '#16131c', lilac: '#6d5a9c', jeans: '#3d4a78', jeansS: '#2c3658', shoe: '#ece6da', glow: 'rgba(110,255,225,.20)', lens: 'rgba(214,243,255,.28)', frame: '#f2c94c' };
const PORT = H > W;   // 9:16: same world, tighter framing, UI moved
const pf = z => !PORT ? 1 : z <= .7 ? .85 : z <= 1.3 ? lerp(.85, .74, (z - .7) / .6) : z >= 2.4 ? 1.1 : lerp(.74, 1.1, (z - 1.3) / 1.1);   // portrait zoom factor: wide shots fit the width, close-ups fill it
const talk = (t) => { const tq = q(t); for (const id in VO) if (tq >= VO[id] && tq < VO[id] + DURS[id]) { const lp = LIPS[id], k = Math.floor((tq - VO[id]) * 24); return { o: lp.o[k] ?? 0, w: .8 + .45 * (lp.b[k] ?? .5), on: true }; } return { o: 0, w: 1, on: false }; };
function cam(cx, cy, z, { shake = 0, t = 0, rot = 0 } = {}) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z * pf(z)); if (rot) rotate(rot); translate(-cx, -cy);
}
const BIG = [-3500, 6500];
const band = (cols, y0, y1) => { const n = cols.length; cols.forEach((c, i) => fillOnly(rect(BIG[0], lerp(y0, y1, i / n), BIG[1] - BIG[0], (y1 - y0) / n + 2), c, { boil: 0 })); };

// ───────── characters ─────────
function person(o) {
  const P = { x: 0, y: 0, s: 1, face: 1, skin: C.skin, skinS: C.skinS, shirt: C.hoodie, shirtS: C.hoodieS, pants: C.jeans, pantsS: C.jeansS, shoe: C.shoe, hair: 'mid', glasses: false, lid: .35, look: [0, 0], brow: 0, mouth: { o: 0, w: 1, sm: -.2 }, aL: [-100, -128], aR: [100, -128], bendL: -16, bendR: 16, walk: null, sit: false, front: false, amp: 28, lean: 0, sq: 1, tilt: 0, zombie: false, sweat: 0, bob: 0, armCol: null, jit: 0, ...o };
  push(); translate(P.x, P.y); scale(P.s * P.face, P.s * P.sq); translate(0, -135); rotate(P.lean); translate(0, 135); if (P.sit) translate(0, 70);
  if (P.zombie) { shape(ell(0, -215, 150, 250, 40), { fill: C.glow, stroke: false, boil: 0 }); shape(ell(0, -215, 195, 300, 40), { fill: 'rgba(110,255,225,.10)', stroke: false, boil: 0 }); }
  const ph = P.walk; const foot = (sx) => P.sit ? [sx * 34 + 125, -92] : ph == null ? [sx * 34, 0] : [sx * 34 + Math.sin(ph + (sx > 0 ? 0 : Math.PI)) * P.amp, -Math.max(0, Math.cos(ph + (sx > 0 ? 0 : Math.PI))) * 22];
  for (const sx of [-1, 1]) { const f = foot(sx); shape(noodle([sx * 28, -140], [f[0], f[1] - 14], sx * 4, 42, 36), { fill: P.pants, lw: 7 }); shape(ell(f[0] + sx * 4, f[1] - 9, 36, 18, 24), { fill: P.shoe, lw: 7 }); }
  // hood + torso
  shape(ell(0, -292, 74, 30, 24), { fill: P.shirtS, lw: 7 });
  shape(spline([[-80, -285], [-90, -215], [-74, -128], [74, -128], [90, -215], [80, -285], [40, -302], [-40, -302]]), { fill: P.shirt, lw: 7, shade: () => fillOnly(rect(28, -310, 80, 200), P.shirtS, { boil: .3 }) });
  if (!P.zombie) { stroke(rr(-46, -186, 92, 44, 16).concat([[-46, -186]]), 5); stroke([[-18, -296], [-22, -236]], 4, { line: '#cfc8e0' }); stroke([[18, -296], [22, -236]], 4, { line: '#cfc8e0' }); }
  else { shape(spline([[-30, -230], [10, -250], [40, -215], [10, -180], [-26, -190]]), { fill: P.skin, lw: 5, shade: () => fillOnly(rect(0, -260, 60, 100), P.skinS, { boil: .3 }) }); }
  const ac = P.armCol || P.shirt;
  const arms = () => { for (const [sx, h, bd] of [[-1, P.aL, P.bendL], [1, P.aR, P.bendR]]) { const s0 = [sx * 70, -262]; shape(noodle(s0, h, bd, 38, 30), { fill: ac, lw: 7 }); shape(ell(h[0], h[1], 25, 23, 24), { fill: P.skin, lw: 7 }); } };
  if (!P.front) arms();
  // head
  push(); translate(0, -290); rotate(P.tilt); translate(0, 290 + P.bob);
  shape(ell(-80, -340, 14, 22, 12), { fill: P.skin, lw: 6 }); shape(ell(80, -340, 14, 22, 12), { fill: P.skin, lw: 6 });
  shape(ell(0, -345, 80, 88, 48), { fill: P.skin, lw: 7, shade: () => fillOnly(spline([[40, -440], [96, -380], [90, -300], [40, -262], [64, -330]]), P.skinS, { boil: .3 }) });
  if (P.hair === 'mid') {   // middle-parted curtains
    for (const sx of [-1, 1]) shape(spline([[sx * 3, -428], [sx * 52, -426], [sx * 90, -388], [sx * 96, -322], [sx * 74, -312], [sx * 58, -352], [sx * 24, -392]]), { fill: C.hair, lw: 7, });
  } else if (P.hair === 'beanie') {
    shape(spline([[-86, -360], [-80, -418], [0, -452], [80, -418], [86, -360], [0, -378]]), { fill: '#ff8f2e', lw: 7 }); shape(rr(-88, -382, 176, 28, 12), { fill: '#e06f12', lw: 7 }); dot(0, -454, 14, '#ffd9a8');
  } else if (P.hair === 'zombie') { for (const x of [-40, 0, 38]) shape([[x - 12, -428], [x + 2, -462 - hash(x) * 14], [x + 14, -428]], { fill: '#4a4a36', lw: 5 }); }
  const ex = [-34, 34], ey = -345;
  ex.forEach((x, i) => eye(x, ey, 24, 27, { lid: P.lid, look: P.zombie ? [i ? -.7 : .7, .2] : P.look, pupil: P.zombie ? 4 : 4.8, skin: P.skin, lw: 6, jitter: P.jit }));
  if (P.glasses) { for (const x of ex) shape(ell(x, ey, 38, 40, 36), { fill: C.lens, lw: 6, line: C.frame, boil: .6 }); stroke([[-4, ey - 6], [4, ey - 6]], 6, { line: C.frame }); stroke([[-72, ey - 4], [-80, ey - 8]], 5, { line: C.frame }); stroke([[72, ey - 4], [80, ey - 8]], 5, { line: C.frame }); }
  for (const sx of [-1, 1]) stroke([[sx * 62, -398 + P.brow * -6 * 0 - (P.zombie ? 4 : 0)], [sx * 12, -396 - P.brow * 14]], 9, { line: P.hair === 'zombie' ? '#4a4a36' : '#2b1e1a' });
  mouth(0, -300, 46, { o: P.mouth.o, w: P.mouth.w, sm: P.mouth.sm, lw: 6 });
  if (P.sweat) shape(spline([[-74, -382 + P.sweat * 8], [-64, -362], [-74, -352], [-84, -362]]), { fill: '#bfe9ff', lw: 5 });
  pop(); if (P.front) arms(); pop();
}
// world position of a point in a person's local space (face mirror + scale)
const hw = (p, [lx, ly]) => [p.x + lx * (p.s ?? 1) * (p.face ?? 1), p.y + ly * (p.s ?? 1)];

// ───────── props ─────────
function gun(x, y, a, { bat = 1, flash = 0, s = 1 } = {}) {
  push(); translate(x, y); rotate(a); scale(s);
  shape(rr(-10, 0, 40, 70, 10), { fill: '#5b6472', lw: 7 });                                            // grip
  shape(rr(-50, -40, 190, 62, 24), { fill: '#98a3b3', lw: 7, shade: () => fillOnly(rect(-60, 0, 210, 30), '#707b8c', { boil: .3 }) });
  shape(rr(120, -30, 80, 42, 14), { fill: '#b9c3d2', lw: 7 }); shape(ell(204, -9, 10, 14, 12), { fill: '#2c2433', lw: 6 });
  shape(rr(-30, -28, 70, 36, 8), { fill: '#241b2e', lw: 5 });                                                 // battery display
  for (let i = 0; i < 3; i++) fillOnly(rect(-22 + i * 21, -20, 16, 20), i < Math.round(bat * 3) ? '#7cf29a' : (flash ? '#ff3b3b' : '#4a2b36'), { boil: 0 });
  shape(rr(46, -34, 10, 8, 3), { fill: '#ff5b5b', lw: 3, alpha: flash ? 1 : .35 });
  pop();
}
function phone(x, y, a, s = 1, content) {
  push(); translate(x, y); rotate(a); scale(s);
  shape(rr(-62, -104, 124, 208, 16), { fill: '#2b2433', lw: 7 }); shape(rr(-52, -92, 104, 184, 8), { fill: '#e8f1ff', lw: 4, shade: content });
  pop();
}
const chilli = (x, y, a, s = 1) => { push(); translate(x, y); rotate(a); scale(s); shape(spline([[-60, 0], [-10, -18], [40, -2], [74, 22], [30, 14], [-14, 14]]), { fill: '#ee3a2c', lw: 6, shade: () => fillOnly(rect(-70, 4, 160, 30), '#b82418', { boil: .3 }) }); shape(spline([[-60, 0], [-80, -12], [-72, 10]]), { fill: '#3f9a46', lw: 5 }); pop(); };
function bottle(x, y) { shape(rr(x - 28, y - 120, 56, 120, 12), { fill: 'rgba(190,230,255,.7)', lw: 6 }); shape(rr(x - 14, y - 146, 28, 30, 6), { fill: '#6aa3d8', lw: 6 }); fillOnly(rect(x - 22, y - 70, 44, 6), '#fff', { boil: 0 }); }

// ───────── worlds ─────────
function zombiesAt(list, t, base = 0) { list.forEach(([x, y, s, ph], i) => person({ x, y, s, face: i % 2 ? -1 : 1, zombie: true, hair: 'zombie', skin: C.zskin, skinS: C.zskinS, shirt: '#6a6f7a', shirtS: '#51555f', pants: '#3a3a44', pantsS: '#2c2c34', shoe: '#2a2630', lid: .1, mouth: { o: .55, w: 1, sm: -.6 }, aL: [-80, -270], aR: [80, -270], armCol: C.zskin, walk: q(t) * 7 + ph, amp: 18, lean: .1, tilt: Math.sin(q(t) * 5 + ph) * .1 })); }
function room(t) {
  band(['#2f8f8c'], -2500, 760); fillOnly(rect(BIG[0], 620, BIG[1] - BIG[0], 160), '#26746f', { boil: 0 });
  fillOnly(rect(BIG[0], 780, BIG[1] - BIG[0], 1500), '#59408f', { boil: 0 }); stroke([[BIG[0], 780], [BIG[1], 780]], 6);
  for (let i = -4; i < 14; i++) stroke([[i * 260, 780], [i * 260 + (i * 260 - 960) * .5, 1200]], 3, { line: '#4a3279' });
  shape(ell(960, 70, 120, 26, 24), { fill: '#ffd36a', lw: 7 }); shape(ell(960, 130, 200, 40, 24), { fill: 'rgba(255,211,106,.16)', stroke: false, boil: 0 });
  shape(ell(420, 360, 120, 120, 40), { fill: '#1f6460', lw: 8 }); shape(ell(420, 360, 84, 84, 36), { fill: '#2f8f8c', lw: 6 }); stroke([[336, 360], [504, 360]], 6);   // hatch
  shape(rr(-160, 610, 560, 230, 60), { fill: '#7b5fc0', lw: 7, shade: () => fillOnly(rect(-200, 760, 700, 100), '#5f46a0', { boil: .3 }) });                   // sofa
  shape(rr(884, 166, 680, 478, 22), { fill: '#32104a', lw: 9, shade: () => {
    band(['#32104a', '#4b1560', '#661a72', '#8a2380'], 166, 640);
    for (let k = 0; k < 9; k++) { const h = 110 + hash(k * 3.1) * 190, x = 884 + k * 80; fillOnly(rect(x, 640 - h, 74, h), '#1d0a30', { boil: 0 }); for (let r = 0; r < 4; r++) fillOnly(rect(x + 10 + (r % 2) * 30, 640 - h + 20 + r * 40, 14, 14), hash(k * 7 + r) > .5 ? '#ffd36a' : '#1d0a30', { boil: 0 }); }
    zombiesAt([[960, 640, .32, 0], [1090, 640, .3, 1.2], [1210, 640, .34, 2.1], [1330, 640, .3, .7], [1450, 640, .33, 1.7], [1020, 640, .24, 2.8]].map(([x, y, s, p]) => [x + Math.sin(q(t) * .6 + p) * 20, y, s, p]), t);
  } });
  stroke([[1224, 166], [1224, 644]], 9); stroke([[884, 405], [1564, 405]], 9); fillOnly(rect(868, 640, 712, 26), '#26746f');
}
function street(t, cx) {
  band(['#ffb44d', '#ff9a3d', '#f57c33', '#d9602f', '#b84a35'], -1500, 760);
  shape(ell(cx - 240, 480, 170, 170, 48), { fill: '#ffe39a', lw: 0, stroke: false, boil: 0 });
  for (const [f, col, hmin, hmax, w] of [[.35, '#a8483a', 220, 420, 260], [.65, '#6d3340', 300, 560, 300]]) {
    const x0 = cx * (1 - f), k0 = Math.floor((cx - 1500 - x0) / w);
    for (let k = k0; k < k0 + 14; k++) { const h = hmin + hash(k * 2.3 + f) * (hmax - hmin), x = x0 + k * w; shape(rect(x, 760 - h, w - 20, h + 40), { fill: col, lw: 6, boil: .5 }); for (let r = 0; r < Math.floor(h / 90); r++) for (let c = 0; c < 3; c++) fillOnly(rect(x + 26 + c * 80, 760 - h + 30 + r * 90, 36, 44), hash(k * 11 + r * 3 + c) > .6 ? '#ffd36a' : 'rgba(30,10,30,.45)', { boil: 0 }); }
  }
  fillOnly(rect(BIG[0], 760, BIG[1] - BIG[0], 1200), '#3b3345', { boil: 0 }); fillOnly(rect(BIG[0], 760, BIG[1] - BIG[0], 70), '#5a4a5c', { boil: 0 }); stroke([[BIG[0], 760], [BIG[1], 760]], 7);
  for (let k = Math.floor(cx / 360) - 6; k < Math.floor(cx / 360) + 8; k++) fillOnly(rect(k * 360, 990, 200, 22), '#e8d9a8', { boil: 0 });
}
function corridor(t) {
  band(['#8fe0c5'], -2500, 780); fillOnly(rect(BIG[0], 640, BIG[1] - BIG[0], 150), '#ff8a73', { boil: 0 }); stroke([[BIG[0], 640], [BIG[1], 640]], 6);
  fillOnly(rect(BIG[0], 790, BIG[1] - BIG[0], 3000), '#3d5a5a', { boil: 0 }); stroke([[BIG[0], 790], [BIG[1], 790]], 7);
  for (let k = -1; k < 5; k++) { shape(rr(160 + k * 640, 230, 280, 560, 14), { fill: '#6cc3a8', lw: 7 }); shape(rr(210 + k * 640, 290, 180, 150, 10), { fill: '#d9fff2', lw: 6 }); }
  shape(rr(-120, 40, 3000, 36, 12), { fill: '#fff6c0', lw: 6 });
  shape(rr(2180, 210, 330, 590, 14), { fill: '#2d7f66', lw: 8 }); shape(rr(2230, 120, 230, 66, 10), { fill: '#1e5e4a', lw: 6 }); text('ทางออก', 2345, 154, { font: '800 44px Kanit', fill: '#9bffbd' });
}
function kitchen(t, open) {
  band(['#d9c7a3'], -2500, 780); fillOnly(rect(BIG[0], 560, BIG[1] - BIG[0], 140), '#c3ad82', { boil: 0 });
  for (let k = -3; k < 12; k++) stroke([[k * 120, 560], [k * 120, 700]], 3, { line: '#a8946b' });
  fillOnly(rect(BIG[0], 780, BIG[1] - BIG[0], 800), '#b59a72', { boil: 0 }); stroke([[BIG[0], 780], [BIG[1], 780]], 7);
  shape(rr(120, 80, 640, 300, 12), { fill: '#8a6a45', lw: 7 }); stroke([[440, 80], [440, 380]], 6);
  shape(rr(-100, 700, 940, 90, 8), { fill: '#6e5236', lw: 7 });
  const f = ss(open);
  shape(rr(1100, 120, 380, 820, 20), { fill: '#f7f7f2', lw: 8 });
  shape(rect(1120, 140, 340, 780), { fill: '#d6edf5', lw: 6, shade: () => { for (const y of [330, 520, 710]) fillOnly(rect(1120, y, 340, 12), '#c9c2ae', { boil: 0 }); } });
  bottle(1250, 520); shape(ell(1380, 706, 50, 12, 20), { fill: '#fff', lw: 5 }); chilli(1380, 690, -.2, .8);
  shape([[1100, 120], [lerp(1100, 960, f), lerp(120, 170, f)], [lerp(1100, 960, f), lerp(940, 890, f)], [1100, 940]], { fill: '#e6e6dc', lw: 8 });
  if (f < .98) shape(rect(1100, 120, 380, 820), { fill: '#f7f7f2', lw: 8, alpha: 1 - f });
}
function roof(t) {
  band(['#0f1240', '#171a55', '#22206a', '#2f2279', '#4a2282'], -2600, 1500);
  for (let k = 0; k < 60; k++) fillOnly(rect(-600 + hash(k) * 3400, -300 + hash(k + 9) * 900, 5, 5), '#fff5c9', { boil: 0 });
  shape(ell(420, 150, 130, 130, 48), { fill: '#fff0b5', lw: 7, shade: () => { fillOnly(ell(470, 180, 130, 130, 40), '#e9d68e', { boil: .3 }); } });
  for (let k = 0; k < 18; k++) { const h = 200 + hash(k * 2.7) * 420, x = -800 + k * 190; fillOnly(rect(x, 1500 - h, 180, h), '#1a1448', { boil: 0 }); }
  shape(rect(900, 760, 2000, 2800), { fill: '#7a6a86', lw: 8, shade: () => fillOnly(rect(900, 760, 2000, 60), '#5c4d68', { boil: .3 }) });   // building: roof edge + wall face at x=900
  shape(rect(900, 740, 2000, 28), { fill: '#a595b3', lw: 7 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) fillOnly(rect(960 + c * 160, 880 + r * 150, 90, 100), hash(r * 3 + c) > .5 ? '#ffd36a' : '#3a3050', { boil: 0 });
  fillOnly(rect(BIG[0], 1500, BIG[1] - BIG[0], 3000), '#2a2236', { boil: 0 }); stroke([[BIG[0], 1500], [900, 1500]], 7);
}
// zombies bumping the wall (wave k → thud times)
const BUMPS = [34.5, 35.1, 35.5, 36.2, 36.6, 37.1, 37.6, 38.3, 38.8];
function wallZombies(t) {
  [[860, 0], [640, 1], [420, 2], [200, 3], [-20, 4]].forEach(([x, i]) => {
    let off = 0; for (const b of BUMPS) { const u = t - (b + i * .13); if (u > 0 && u < .4) off = Math.max(off, Math.exp(-u * 9) * Math.sin(u * 22)); }
    person({ x: x - off * 18, y: 1500, s: .8, face: 1, zombie: true, hair: 'zombie', skin: C.zskin, skinS: C.zskinS, shirt: '#6a6f7a', shirtS: '#51555f', pants: '#3a3a44', shoe: '#2a2630', lid: .1, mouth: { o: .5, w: 1, sm: -.6 }, aL: [-80, -270], aR: [80, -270], armCol: C.zskin, walk: off > .05 ? null : q(t) * 7 + i, amp: 18, lean: .12 + off * .15, tilt: off * .3 });
  });
}

// ───────── hero poses ─────────
const heroBase = (t, o = {}) => { const m = talk(t), tq = q(t); return { glasses: true, mouth: { o: m.o, w: m.w, sm: -.15 }, sq: 1 + .01 * Math.sin(tq * 2.3), tilt: m.on ? (m.o - .3) * .06 : 0, lid: .42, ...o }; };

// ───────── screen overlays ─────────
const ptxt = (s, x, y, size, o = {}) => text(s, x, y, { font: `900 ${size}px Kanit`, fill: '#fff', outlineW: size * .22, ...o });
function stamp(n, t, t0) {
  const u = t - t0; if (u < 0 || u > 1.0) return;
  const k = Math.floor(u * 12), sc = k < 1 ? .5 : k < 2 ? 1.25 : 1, rot = -.07 + (hash(k) - .5) * .02, a = u > .8 ? 1 - (u - .8) / .2 : 1;
  g.save(); g.globalAlpha = a; g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, PORT ? 300 : 190); g.rotate(rot); g.scale(sc, sc);
  g.fillStyle = '#ffe14d'; g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); g.roundRect(-250, -90, 500, 180, 40); g.fill(); g.stroke();
  g.font = '900 120px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = INK; g.strokeText('กฎข้อ ' + n, 0, 6); g.fillStyle = '#ff3d5a'; g.fillText('กฎข้อ ' + n, 0, 6); g.restore();
}
function tag(n, t) { if (t < 5.6) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ffe14d'; g.strokeStyle = INK; g.lineWidth = 7; const ty = PORT ? 150 : 54; g.beginPath(); g.roundRect(60, ty, 200, 72, 22); g.fill(); g.stroke(); g.font = '900 48px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff3d5a'; g.lineWidth = 0; g.fillText('กฎข้อ ' + n, 160, ty + 38); g.restore(); }
function subtitle(t) {
  const sub = SUBS.find(s => t >= s.t0 && t < s.t1); if (!sub) return;
  const k = Math.floor((t - sub.t0) * 12), pop = k < 2 ? [.9, 1.05][k] : 1;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 56px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let lines = sub.tx.split('\n'); if (lines.length === 1 && g.measureText(lines[0]).width > W - 200) { const w = lines[0].split(' '), h = Math.ceil(w.length / 2); lines = [w.slice(0, h).join(' '), w.slice(h).join(' ')]; }
  const y0 = (PORT ? 1560 : 980) - (lines.length - 1) * 33; g.translate(PORT ? W / 2 : W / 2 + 40, 0); g.translate(0, y0); g.scale(pop, pop); g.translate(0, -y0);
  lines.forEach((l, i) => { g.lineWidth = 14; g.strokeStyle = '#000'; g.strokeText(l, 0, y0 + i * 66); g.fillStyle = '#fff'; g.fillText(l, 0, y0 + i * 66); });
  const wmax = Math.max(...lines.map(l => g.measureText(l).width));   // speaker pill
  if (PORT) g.translate(-wmax / 2 + 52, y0 - lines.length * 33 - 50); else g.translate(-wmax / 2 - 70, y0); g.fillStyle = '#6d5a9c'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-52, -28, 104, 56, 20); g.fill(); g.stroke();
  g.font = '800 34px Kanit'; g.fillStyle = '#fff'; g.fillText('ทีง', 0, 2); g.restore();
}
function flashWash(t, t0, d = .25) { const u = (t - t0) / d; if (u > 0 && u < 1) screenRect('#fff', (1 - u) * .9); }
function cta(t) {
  const cx0 = PORT ? W - 250 : 1560, cy0 = PORT ? 330 : 150, items = [[37.3, 0, cx0, cy0, 'กดไลก์', '#ff3d5a'], [37.75, 1, cx0, cy0 + 150, 'กดติดตาม', '#2f8bff']];
  items.forEach(([t0, i, x, y, label, col]) => {
    const u = t - t0; if (u < 0) return; const s = back(u / .35, 2.2), tapped = (i === 0 && t > 38.4) || (i === 1 && t > 39.0), sq = tapped ? 1 - .15 * Math.exp(-(t - (i ? 39.0 : 38.4)) * 10) * Math.cos((t - (i ? 39.0 : 38.4)) * 30) : 1;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(x, y); g.scale(s * sq, s * sq);
    g.fillStyle = tapped && i === 1 ? '#27c46b' : col; g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.roundRect(-190, -60, 380, 120, 60); g.fill(); g.stroke();
    g.font = '900 54px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = INK; const lb = i === 1 && tapped ? 'ติดตามแล้ว' : label; g.strokeText(lb, 50, 4); g.fillStyle = '#fff'; g.fillText(lb, 50, 4);
    if (i === 0) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-160, -10, 38, 44, 8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-118, 34); g.lineTo(-118, -8); g.lineTo(-100, -40); g.lineTo(-88, -34); g.lineTo(-96, -6); g.lineTo(-62, -6); g.lineTo(-70, 34); g.closePath(); g.fill(); g.stroke(); }
    else { g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(-130, 0, 26, 0, TAU); g.fill(); g.stroke(); }
    g.restore();
    if (i === 0 && t > 38.4) for (let k = 0; k < 6; k++) { const v = (t - 38.4) / .6; if (v < 1) { const a = k / 6 * TAU; dot2(x - 130 + Math.cos(a) * 140 * v, y + Math.sin(a) * 140 * v - 40 * v, 16 * (1 - v), '#ff3d5a'); } }
  });
  const ct = t - 37.3; if (ct > 1.0 && ct < 3) { const tgt = t < 39.0 ? [cx0, cy0 + 50] : [cx0, cy0 + 200], v = ss((t - 37.9) / .5); const px = lerp(W, tgt[0] + 130, v), py = lerp(cy0 + 600, tgt[1] + (t > 38.4 ? 0 : 0), v); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(px, py); g.rotate(-.5); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-18, -30, 36, 70, 16); g.fill(); g.stroke(); g.restore(); }
}
const dot2 = (x, y, r, c) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };

// ───────── shots ─────────
function render(t) {
  frame(t); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const tq = q(t);
  if (t < SC.r1) {                                                                       // HOOK: wide → crash zoom → close-up
    const z = t < 1.2 ? lerp(1, 1.04, t / 1.2) : lerp(1.04, 3.0, eo(seg(t, 1.2, 1.55))) + .1 * seg(t, 1.6, 4.6);
    const cx = lerp(960, 700, eo(seg(t, 1.2, 1.55))), cy = lerp(540, 640, eo(seg(t, 1.2, 1.55)));
    cam(cx, cy, z, { shake: t > 1.9 && t < 2.5 ? 7 : 0, t }); room(t);
    person({ ...heroBase(t, { x: 700, y: 960, lid: .5, brow: 0, look: [.7, 0] }) });
  } else if (t < SC.r2) {                                                                // RULE 1
    const u = t - SC.r1, bat = 1, flash = t > 7.0 && Math.floor(t * 6) % 2 === 0;
    const tgtH = [150 + 60 * ss(seg(t, 5.3, 6.1)), -255 + 50 * (1 - ss(seg(t, 5.3, 6.1)))];
    const lowered = ss(seg(t, 9.9, 10.6));
    const hero = { ...heroBase(t, { x: 640, y: 960, face: 1, aR: [lerp(tgtH[0], 100, lowered), lerp(tgtH[1] + 20, -150, lowered)], aL: [-100, -128], lid: t > 7.3 ? .62 : .35, look: [.7, 0], sweat: t > 8.4 ? 1 : 0, brow: t < 7.3 ? -.4 : .3 }) };
    const gp = hw(hero, [hero.aR[0] + 30, hero.aR[1] - 18]);
    const ang = lerp(-.1, -.08, 1) + (t > 7.0 ? Math.sin(tq * 30) * .02 : 0);
    let c = [960, 700, 1.15];
    if (t >= 7.0 && t < 8.5) c = [gp[0] + 40, gp[1], 4.4];
    else if (t >= 8.5 && t < 10.0) c = [hero.x, 620, 3.0];
    else if (t >= 10.0) c = [850, 650, lerp(1.4, 1.6, seg(t, 10, 11.8))];
    cam(c[0], c[1], c[2], { shake: t > 9.6 && t < 9.9 ? 6 : 0, t }); room(t);
    const zx = [1600, 1900].map((x, i) => x - ss(seg(t, 5.2 + i * .3, 11.0)) * (i ? 800 : 720));
    zombiesAt(zx.map((x, i) => [x, 960, 1, i * 2]), t);
    person(hero); gun(gp[0], gp[1], ang, { bat: t > 7.0 ? 0 : 1, flash: t > 7.0 && Math.floor(t * 6) % 2 === 0 });
    if (t > 7.0 && t < 8.4) { reset(); } 
  } else if (t < SC.r3) {                                                                // RULE 2
    const run = seg(t, 11.9, 13.7), hx = lerp(300, 2250, ei(run) * .5 + run * .5 * 0 + eo(run) * .5), stop = t >= 13.7;
    const hX = stop ? 2250 : hx;
    const sel = ss(seg(t, 14.1, 14.7));
    const hero = heroBase(t, { x: hX, y: 960, face: 1, walk: stop ? null : tq * 13, amp: 40, lean: stop ? 0 : .18, sq: stop ? 1 + .22 * Math.exp(-(t - 13.7) * 9) * Math.cos((t - 13.7) * 30) * -1 : 1, lid: .4, aL: [-100 + (-60 * sel), -128 - 160 * sel], aR: stop ? [100 + 20 * sel, -128 - 250 * sel * (t > 15.2 ? 1 : 0)] : [60, -150 + Math.sin(tq * 13) * 30], look: [0, 0], mouth: { ...talk(t), sm: t > 14.8 && t < 16.3 ? 1 : -.15, o: t > 14.8 && t < 16.3 ? .1 : talk(t).o } });
    let cx = hX + 250, cy = 640, z = 1.0;
    if (stop) { const p = ss(seg(t, 13.9, 15.8)); cx = lerp(hX + 250, hX + 80, p); cy = lerp(640, 600, p); z = lerp(1, 1.9, p); }
    if (t > 16.3) { cx = hX + 40; cy = 610; z = 2.6; }
    cam(cx, cy, z, { shake: t > 16.0 && t < 16.2 ? 8 : 0, t }); street(t, cx);
    const tr = stop ? Math.min(t - 13.7, 2.4) * 160 : 0;
    zombiesAt([[hX - 560 + tr, 960, 1, 0], [hX - 760 + tr * .9, 960, 1, 1.4], [hX - 380 + tr * 1.1 - (t > 15.4 ? 0 : 0), 940, 1.0, 2.3]].map(([x, y, s, p]) => [Math.min(x, hX - 150 - (t > 15.6 ? 40 : 0)), y, s, p]), t);
    if (stop && t > 15.4) zombiesAt([[hX - 190, 930, .95, .5]], t);   // photobomber
    person(hero);
    if (stop && t > 14.4) phone(hw(hero, [hero.aL[0] - 30, hero.aL[1] - 40])[0], hw(hero, [hero.aL[0], hero.aL[1] - 40])[1], .15, 1, () => { fillOnly(rect(-60, -100, 120, 200), '#3a3a5a', { boil: 0 }); });
    flashWash(t, 16.0);
  } else if (t < SC.r4) {                                                                // RULE 3
    const sick = ss(seg(t, 21, 25));
    const scratch = Math.sin(tq * 26) * 30;
    const friend = { x: 1250, y: 960, face: -1, hair: 'beanie', glasses: false, skin: lerpCol('#f2c9a0', '#a9c46f', sick), skinS: '#d9a57c', shirt: '#f06a4d', shirtS: '#c24b32', pants: '#3a5a7a', lid: .5, look: [-.6 + Math.sin(tq * 3) * .5, 0], mouth: { o: 0, w: 1, sm: t > 21.4 && t < 23 ? .9 : -.5 }, brow: .8, sweat: 1, aL: [95, -175], aR: [70 + scratch, -185 + Math.abs(scratch) * .15], armCol: '#f06a4d', jit: t > 21 ? (hash(tq * 9) - .5) * 4 : 0 };
    const away = ss(seg(t, 23.4, 24.2)), runX = lerp(1750, 2380, ss(seg(t, 24.4, 25.5)));
    const hero = heroBase(t, { x: t < 24.4 ? lerp(600, 380, away) : runX, y: 960, face: t < 24.4 ? 1 : 1, walk: t > 23.4 ? tq * (t > 24.4 ? 16 : 7) : null, amp: t > 24.4 ? 40 : 18, lean: t > 24.4 ? .2 : 0, lid: .42, look: [.7, 0], mouth: { ...talk(t), sm: -.3 }, brow: t > 22.4 ? .6 : 0, sweat: t > 22.4 ? 1 : 0, aL: [-100, -128], aR: [100, -128] });
    if (t >= 24.4) hero.x = lerp(380, 2380, ss(seg(t, 24.4, 25.4)));
    let c = [900, 640, 1.15];
    if (t >= 22.3 && t < 23.4) c = [friend.x - 120, 760, 3.2];
    else if (t >= 24.0) { const p = eio(seg(t, 24.0, 24.5)); c = [lerp(900, 2000, p), 640, 1.15]; }
    cam(c[0], c[1], c[2], { t, shake: t > 25.3 && t < 25.6 ? 9 : 0 }); corridor(t);
    person(friend); person(hero);
    if (t > 21.4 && t < 23.1) bubble(1060, 400, 'แค่ยุงกัด', t - 21.4);
    if (t >= 22.3 && t < 23.4) { const k = seg(t, 22.4, 23.3); push(); translate(friend.x - 120, 760); for (let i = 0; i < 3; i++) stroke(quad([-90 + i * 30, -60 + i * 20], [-30 + i * 20, -30 + i * 10 + Math.sin(tq * 10 + i) * 8], [-40 + i * 80 * k, 10 + i * 24], 10), 8, { line: '#2e8a3a' }); pop(); dot(friend.x - 150, 720, 9, '#a52121'); dot(friend.x - 130, 740, 9, '#a52121'); }
    if (t > 24.5 && t < 24.9) { reset(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 14; i++) g.fillRect(0, 60 + i * 74 + hash(i + Math.floor(t * 24)) * 20, W, 10); }
  } else if (t < SC.r5) {                                                                // RULE 4 + the silence
    const open = seg(t, 26.4, 27.1);
    const hero = heroBase(t, { x: 640, y: 960, face: 1, lid: t < 29.4 ? .4 : .55, look: t > 29.4 ? [0, .1] : [.7, 0], mouth: { ...talk(t), sm: -.3 }, front: t > 30.4, aR: t > 30.4 ? [52, -302] : [100, -128], bendR: 40, sweat: t > 31.1 ? 1 : 0, brow: t > 31.0 ? .7 : 0 });
    let c = [1000, 620, 1.1];
    if (t >= 27.6 && t < 28.5) c = [1300, 560, 3.3];
    else if (t >= 28.5 && t < 29.4) c = [700, 520, 3.4];
    else if (t >= 29.4) c = [lerp(640, 630, seg(t, 29.4, 31.8)), 640, lerp(2.0, 3.0, seg(t, 29.4, 31.8))];
    cam(c[0], c[1], c[2], { t }); kitchen(t, open); person(hero);
    if (t >= 30.4) { const m = hw(hero, hero.aR); chilli(m[0] + 18 * hero.face, m[1] - 6, -.5 * hero.face, .6); }
    if (t >= 28.5 && t < 29.4) { const p = hw(hero, [-60, -190]); phone(700, 450, 0, 1.25, () => { fillOnly(rect(-60, -100, 120, 200), '#fff', { boil: 0 }); const sp = tq * 6; stroke(arc(0, -30, 20, 20, sp, sp + 4.2, 14), 6, { line: '#2f8bff' }); text('ไม่มีไรเดอร์', 0, 20, { font: '800 15px Kanit', fill: INK }); text('ในพื้นที่', 0, 40, { font: '800 15px Kanit', fill: '#d33' }); }); }
  } else {                                                                               // RULE 5 — pull-out
    const p = eio(seg(t, 34.2, 36.6)), z = lerp(2.6, .62, p), cx = lerp(1190, PORT ? 1120 : 1300, p), cy = lerp(480, PORT ? 960 : 940, p);
    cam(cx, cy, z, { t }); roof(t); wallZombies(t);
    const m = talk(t), chew = Math.sin(tq * 14) * .2 + .25;
    // lawn chair + hero
    push(); translate(1170, 745); shape(spline([[-130, -20], [-100, -200], [-40, -230], [60, -60], [150, -40], [150, 10], [-130, 10]]), { fill: '#3aa5a0', lw: 7, shade: () => fillOnly(rect(-140, -60, 300, 40), '#2b7e7a', { boil: .3 }) }); stroke([[-120, 10], [-150, 60]], 8); stroke([[140, 10], [170, 60]], 8); pop();
    const hero = heroBase(t, { x: 1170, y: 760, face: 1, sit: true, front: true, lid: .55, look: [.5, .3], mouth: { o: m.on ? m.o : chew * (Math.floor(tq * 6) % 2), w: 1, sm: .5 }, aR: [58 + Math.sin(tq * 7) * 8, -300], aL: [-100, -128], bendR: 40, lean: -.05, tilt: .06 });
    person(hero); { const sb = hw(hero, [92, -250]); shape(spline([[sb[0] - 8, sb[1] - 30], [sb[0] + 40, sb[1] - 40], [sb[0] + 48, sb[1] + 30], [sb[0] - 4, sb[1] + 38]]), { fill: '#ffb020', lw: 6 }); }   // snack bag
    reset(); cta(t);
  }
  const rn = t < SC.r1 ? 0 : t < SC.r2 ? 1 : t < SC.r3 ? 2 : t < SC.r4 ? 3 : t < SC.r5 ? 4 : 5;
  if (rn) { stamp(rn, t, [0, SC.r1, SC.r2, SC.r3, SC.r4, SC.r5][rn]); tag(rn, t); }
  if (rn === 5) cta(t);
  if (t > 7.0 && t < 8.4 && t < SC.r2 && Math.floor(t * 6) % 2 === 0) screenRect('#ff2d2d', .12);
  subtitle(t);
  if (t > 39.6) screenRect('#000', seg(t, 39.6, 40));
}
function lerpCol(a, b, k) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); }
function bubble(x, y, s, u) { const sc = back(u / .25, 2); push(); translate(x, y); scale(sc); shape(spline([[-120, -50], [0, -64], [120, -50], [134, 0], [120, 50], [20, 58], [-30, 100], [-34, 56], [-120, 50], [-136, 0]]), { fill: '#fff', lw: 7 }); text(s, 0, 0, { font: '800 52px Kanit', fill: INK }); pop(); }

// ───────── events for the mixer ─────────
const EV = [
  { t: 0.0, type: 'room' }, { t: 1.2, type: 'zoom' }, { t: 1.52, type: 'thump' }, { t: 1.0, type: 'groan' }, { t: 3.2, type: 'groan' },
  { t: SC.r1, type: 'stamp' }, { t: 6.0, type: 'raise' }, { t: 6.5, type: 'charge' }, { t: 7.0, type: 'trig' }, { t: 7.25, type: 'pfft' }, { t: 7.3, type: 'alarm' }, { t: 7.7, type: 'alarm' }, { t: 8.1, type: 'alarm' }, { t: 9.9, type: 'groan' }, { t: 10.6, type: 'gulp' },
  { t: SC.r2, type: 'stamp' }, { t: 12.0, type: 'steps', d: 1.7 }, { t: 13.7, type: 'skid' }, { t: 14.4, type: 'blip' }, { t: 15.5, type: 'groan' }, { t: 16.0, type: 'shutter' }, { t: 17.2, type: 'ew' },
  { t: SC.r3, type: 'stamp' }, { t: 20.2, type: 'scratch' }, { t: 20.7, type: 'scratch' }, { t: 21.4, type: 'bubble' }, { t: 22.3, type: 'sting' }, { t: 23.4, type: 'whoosh' }, { t: 24.0, type: 'whip' }, { t: 24.5, type: 'steps', d: 1.0 }, { t: 25.35, type: 'slam' },
  { t: SC.r4, type: 'stamp' }, { t: 26.5, type: 'fridge' }, { t: 28.5, type: 'tic' }, { t: 28.9, type: 'tic' }, { t: 30.9, type: 'crunch' }, { t: 31.3, type: 'gulp' },
  { t: SC.r5, type: 'stamp' }, { t: 33.5, type: 'chair' }, { t: 34.0, type: 'crunch' }, { t: 34.6, type: 'crunch' }, ...BUMPS.map(t => ({ t: t + .05, type: 'thud' })), { t: 37.3, type: 'pop' }, { t: 37.75, type: 'pop' }, { t: 38.4, type: 'tap' }, { t: 39.0, type: 'tap' }, { t: 39.05, type: 'ding' },
];
const TEXTS = t => { const s = SUBS.find(s => t >= s.t0 && t < s.t1); return s ? [] : []; };

// ───────── cover (open with ?poster=1, 9:16) ─────────
function drawPoster() {
  frame(1.0); g.setTransform(1, 0, 0, 1, 0, 0); reset();
  band(['#0f1240', '#171a55', '#22206a', '#3a2279', '#5a2a86'], 0, H);
  for (let k = 0; k < 40; k++) fillOnly(rect(hash(k) * W, hash(k + 9) * 900, 6, 6), '#fff5c9', { boil: 0 });
  shape(ell(950, 90, 60, 60, 40), { fill: '#fff0b5', lw: 7 });
  for (let k = 0; k < 9; k++) { const h = 260 + hash(k * 2.7) * 360; fillOnly(rect(k * 125 - 20, 1700 - h, 120, h), '#1a1448', { boil: 0 }); }
  shape([[470, 0], [610, 0], [W + 160, 1760], [-160, 1760]], { fill: 'rgba(110,255,225,.16)', stroke: false, boil: 0 });   // spotlight
  fillOnly(rect(0, 1700, W, 300), '#1b1530', { boil: 0 }); stroke([[0, 1700], [W, 1700]], 7);
  zombiesAt([[70, 1720, .9, 0], [250, 1740, .8, 1.5], [830, 1740, .8, 2.2], [1010, 1720, .9, .8]].map(([x, y, s, p]) => [x, y, s, p]), 1.0);
  person({ x: 540, y: 1730, s: 1.7, face: 1, glasses: true, lid: .4, look: [0, 0], brow: .2, mouth: { o: .3, w: 1.2, sm: 1 }, aL: [-100, -128], aR: [150, -430], bendR: -30, tilt: .05 });
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const T = (str, y, size, fill, sh, rot) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `900 ${size}px Kanit`; g.lineWidth = size * .2; g.strokeStyle = INK; if (sh) { g.fillStyle = sh; g.strokeText(str, 6, 10); g.fillText(str, 6, 10); } g.strokeText(str, 0, 0); g.fillStyle = fill; g.fillText(str, 0, 0); g.restore(); };
  T('ซอมบี้', 470, 250, '#ffe14d', '#ff3d5a', -.03);
  T('บุกโลก', 690, 200, '#ffe14d', '#ff3d5a', -.03);
  T('กฎ 5 ข้อเมื่อ', 220, 110, '#fff', '#ff3d5a', -.03);
  g.fillStyle = '#ff8f2e'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(70, 1480, 230, 84, 28); g.fill(); g.stroke(); g.font = '900 56px Kanit'; g.fillStyle = '#fff'; g.fillText('EP.1', 185, 1526);
  g.font = '800 58px Kanit'; g.lineWidth = 14; g.strokeStyle = '#000'; const cap = 'รอดแบบมีสไตล์ ใน 40 วินาที!'; g.strokeText(cap, W / 2, 1830); g.fillStyle = '#fff'; g.fillText(cap, W / 2, 1830);
  g.restore();
}
if (new URLSearchParams(location.search).has('poster')) window.render = () => drawPoster(); else
window.render = render; window.DUR = DUR; window.EV = EV; window.TEXTS = TEXTS; window.SUBS = SUBS; window.VO = VO; window.READY = true;
