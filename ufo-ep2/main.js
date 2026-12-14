// วิธีเอาตัวรอดจาก UFO — Ep.2 กฎข้อ 6–8 (Sci-Fi Sitcom Toon, 1080×1920)
import { clamp, lerp, seg, ss, eio, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, reset, bands } from './toon.js';
import { ton, boss, coworker, ufo, folder, PAL, hand, star } from './chars.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('voice/lines.json'), DURS = (await J('voice/dur.json')) || {}, LIPS = (await J('voice/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? 2;
const q = t => Math.floor(t * 12 + 1e-6) / 12;     // characters on twos

export const DUR = 36.0;
// voice-over start times (one narrator: ครูต้น)
const VO = { l1a: .35, l1b: 3.55, l2a: 7.75, l2b: 11.55, l3a: 16.0, l3b: 20.5, l3c: 22.35, l4a: 25.7, l4b: 28.0, l4c: 30.0 };
// subtitle text with manual line breaks (Thai has no spaces to wrap on)
const SUBTXT = {
  l1a: 'ยังไม่ทันเลิกงาน UFO|ก็มาจอดเทียบหน้าต่างออฟฟิศแล้ว!', l1b: 'จำกฎข้อที่ 6 ถึง 8 ไว้ให้ดี|ไม่งั้นได้ไปทำงานบนยานต่างดาวแน่!',
  l2a: 'กฎข้อที่ 6: ห้ามเชื่อหัวหน้าถ้าเขาบอกว่า|"ส่งงานให้เสร็จก่อนค่อยหนี"', l2b: 'เพราะมนุษย์ต่างดาว|มันไม่รับไฟล์ PDF!',
  l3a: 'กฎข้อที่ 7: ถ้าแสงสีเขียว|ส่องมาโดนหน้าจอคอม|ให้รีบกด Save งานก่อนหนี!', l3b: 'โดนเอเลี่ยนจับตัวไปยังพอทน...', l3c: 'แต่ถ้าไฟล์งานยังไม่เซฟนี่|ชีวิตพังของจริง!',
  l4a: 'และกฎข้อที่ 8: ถ้าหนีไม่พ้นจริงๆ...', l4b: 'ให้ยิ้มแล้วโบกมือลาออฟฟิศซะ!', l4c: 'อย่างน้อยบนยาน UFO|ก็ไม่ต้องตอกบัตรเข้างาน!',
};
const SILENT = [13.9, 24.8, 32.8];   // subtitles clear before these beats
const SUBS = Object.entries(VO).map(([id, t0]) => {
  let t1 = t0 + Math.max(1.8, vdur(id) + .6);
  const nxt = Object.values(VO).filter(v => v > t0).sort((a, b) => a - b)[0]; if (nxt != null) t1 = Math.min(t1, nxt - .05);
  const c = SILENT.find(c => c > t0); if (c != null) t1 = Math.min(t1, c - .02);
  return { id, t0, t1, text: SUBTXT[id] };
});

// —— story beats ——
const T = { zoom: [.12, .45], flood: .9, mugUp: 1.4, whip: [2.6, 3.4], title: [4.0, 7.4], r6: 7.4, chair: 9.5, printer: 11.0, fRaise: 12.0, fYank: 12.65, fDrop: 13.15, fHit: 13.45,
  react: 13.9, gulp: 34.0, shut: 34.9, r7: 15.6, rip: 19.85, ins: [20.25, 20.95], keys: [20.35, 20.55, 20.75], panic: 22.35, silence: 24.8, lift: 24.9, r8: 25.6, smile: 28.0, cta: 32.8 };
const SHOTS = [[0, 2.6, 'desk'], [2.6, 3.4, 'whip'], [3.4, 7.4, 'window'], [7.4, 13.9, 'boss'], [13.9, 15.6, 'react'], [15.6, T.ins[0], 'arc'], [T.ins[0], T.ins[1], 'insert'], [T.ins[1], 24.8, 'arc'], [24.8, 36, 'rise']];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

// —— lip sync (12 fps) ——
function talk(t) {
  const tq = q(t);
  for (const [id, t0] of Object.entries(VO)) if (tq >= t0 && tq < t0 + vdur(id)) {
    const k = Math.floor((tq - t0) * 24), lp = LIPS[id];
    const o = lp ? (lp.o[k] ?? 0) : .4, b = lp ? (lp.b[k] ?? .5) : .5;
    return { o, w: .8 + .45 * b - .2 * o, on: true };
  }
  return { o: 0, w: 1, on: false };
}

// —— camera: world → screen ——
function cam(cx, cy, z, rot = 0, shake = 0, t = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
}

// —— world layout ——
const FLOOR = 1700, DESK = { x0: 230, x1: 930, top: 1200 }, WIN = { x0: 1000, x1: 1560, y0: 250, y1: 1150 }, TONX = 560;
const SKY = ['#231a52', '#2b2160', '#33287a', '#3d2f8c'];
const BEAM = '#8ff0cf';
const ufoPos = t => t < T.rip ? [1280, 640, .62] : [880, lerp(-1700, -1150, eo(seg(t, T.rip, T.rip + .5))), 1.25];
const beamOn = t => t >= T.flood;

function sky(x0, y0, x1, y1) {
  bands(SKY, y0, y1, x0, x1);
  for (let i = 0; i < 90; i++) { const x = lerp(x0, x1, hash(i * 3.7)), y = lerp(y0, y1, hash(i * 9.1)); dot(x, y, 2.5 + hash(i) * 2.5, '#ffffff'); }
}
function ceilingPiece(i, t) {
  const w = 440, x = -500 + i * w, up = t < T.rip ? 0 : Math.pow(Math.max(0, t - T.rip - hash(i) * .12), 1.6) * 2600;
  push(); translate(x + w / 2 + (hash(i + 4) - .5) * up * .5, -up); rotate((hash(i + 9) - .5) * up * .0016);
  shape(rect(-w / 2, -400, w, 400), { fill: '#e4dbc0', lw: 6, shade: () => { fillOnly(rect(-w / 2, -60, w, 60), '#cfc5a8', { boil: .2 }); } });
  shape(rr(-110, -40, 220, 30, 8), { fill: '#fbf8ea', lw: 5 });
  pop();
}
function room(t, { layerShift = [0, 0, 0] } = {}) {
  const [bgx] = layerShift;
  push(); translate(bgx, 0);
  sky(-900, -2600, 2700, 0);
  // back wall with the window
  shape(rect(-900, 0, 3600, FLOOR), { fill: '#d9cba7', lw: 0, line: null, boil: 0 });
  fillOnly(rect(-900, FLOOR - 260, 3600, 260), '#c7b68f', { boil: 0 });
  stroke([[-900, FLOOR - 260], [2700, FLOOR - 260]], 6);
  // window: outside = night sky, city, the UFO (until the roof goes)
  const Wp = rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
  shape(Wp, { fill: SKY[1], lw: 10, line: INK, shade: () => {
    sky(WIN.x0, WIN.y0, WIN.x1, WIN.y1);
    for (let k = 0; k < 7; k++) fillOnly(rect(WIN.x0 + k * 85, WIN.y1 - 120 - hash(k * 5) * 180, 70, 400), '#1a1440', { boil: .2 });
    if (t < T.rip) { const [ux, uy, us] = ufoPos(t); ufo(ux, uy, us, t); }
  } });
  for (const x of [(WIN.x0 + WIN.x1) / 2]) stroke([[x, WIN.y0], [x, WIN.y1]], 12, { line: '#6b6f7a' });
  stroke([[WIN.x0, 700], [WIN.x1, 700]], 12, { line: '#6b6f7a' });
  shape(rr(WIN.x0 - 30, WIN.y1, WIN.x1 - WIN.x0 + 60, 36, 6), { fill: '#bfb9ad', lw: 7 });
  // wall clock: 5:59 pm
  shape(ell(260, 420, 92, 92, 40), { fill: '#ffffff', lw: 9, shade: () => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dot(260 + Math.cos(a) * 72, 420 + Math.sin(a) * 72, 4); } } });
  stroke([[260, 420], [260 + Math.cos(-Math.PI / 2 + 5.98 / 12 * TAU) * 46, 420 + Math.sin(-Math.PI / 2 + 5.98 / 12 * TAU) * 46]], 10);
  stroke([[260, 420], [260 + Math.cos(-Math.PI / 2 + 59 / 60 * TAU) * 70, 420 + Math.sin(-Math.PI / 2 + 59 / 60 * TAU) * 70]], 7);
  // filing cabinet + water cooler (back)
  shape(rect(1700, 900, 260, 800), { fill: '#9aa0a6', lw: 8, shade: () => fillOnly(rect(1880, 880, 100, 840), '#80868d', { boil: .3 }) });
  for (let k = 0; k < 3; k++) { stroke([[1700, 1160 + k * 260], [1960, 1160 + k * 260]], 6); shape(rr(1790, 1010 + k * 260, 80, 22, 8), { fill: '#d0d4d8', lw: 5 }); }
  // floor
  fillOnly(rect(-900, FLOOR, 3600, 1600), '#8f8b7c', { boil: 0 });
  stroke([[-900, FLOOR], [2700, FLOOR]], 8);
  for (let k = 0; k < 8; k++) stroke([[-900, FLOOR + 90 + k * k * 34], [2700, FLOOR + 90 + k * k * 34]], 4, { line: '#7c786a' });
  // ceiling (until it rips)
  for (let i = 0; i < 8; i++) ceilingPiece(i, t);
  pop();
}

// —— floating props (world positions, shared by every shot) ——
const mugPos = t => { const u = eo(seg(t, T.mugUp, T.mugUp + 2.6)); return [lerp(840, 760, u) + Math.sin(t * 2) * 12, lerp(1170, 90, u) + Math.sin(t * 2.7) * 8, Math.sin(t * 1.3) * .5 + u * .6]; };
const chairPos = t => { const u = ss(seg(t, T.chair, T.chair + 3.0)); const r = t > T.rip ? Math.pow(t - T.rip, 1.7) * 2600 : 0; return [lerp(860, 900, u), lerp(1560, 150, u) - r, Math.sin(t * 1.1) * .25 + u * .4 + r * .002]; };
const printerPos = t => { const u = ss(seg(t, T.printer, T.printer + 2.6)); const r = t > T.rip ? Math.pow(t - T.rip, 1.7) * 2400 : 0; return [lerp(1500, 1440, u), lerp(1600, 160, u) - r, -u * .3 + Math.sin(t * .9) * .15]; };
function mug(x, y, a) {
  push(); translate(x, y); rotate(a);
  shape(spline([[38, -28], [70, -24], [72, 14], [38, 20]], false).concat([[38, 10], [58, 8], [58, -14], [38, -14]]), { fill: '#f4efe2', lw: 7 });
  shape(rr(-42, -50, 84, 96, 12), { fill: '#f4efe2', lw: 7, shade: () => fillOnly(rect(16, -52, 40, 100), '#d9d1c1', { boil: .3 }) });
  text('เบื่อ', 0, 4, { font: '800 30px "Kanit"', fill: '#c0603a' });
  shape(ell(0, -50, 42, 10, 20), { fill: '#6b3e26', lw: 6 });
  pop();
}
function chair(x, y, a) {
  push(); translate(x, y); rotate(a);
  shape(rr(-90, -260, 180, 170, 30), { fill: '#4b4f63', lw: 7, shade: () => fillOnly(rect(40, -270, 70, 200), '#3a3d4f', { boil: .3 }) });
  shape(rr(-110, -80, 220, 50, 20), { fill: '#4b4f63', lw: 7 });
  stroke([[0, -30], [0, 70]], 14); for (const sx of [-1, 1]) { stroke([[0, 70], [sx * 90, 110]], 10); shape(ell(sx * 90, 118, 16, 16, 12), { fill: INK, lw: 4 }); }
  pop();
}
function printer(x, y, a) {
  push(); translate(x, y); rotate(a);
  shape(rr(-150, -110, 300, 180, 16), { fill: '#d6d0c0', lw: 8, shade: () => fillOnly(rect(80, -120, 90, 200), '#bdb6a4', { boil: .3 }) });
  shape(rect(-110, -150, 220, 46), { fill: '#ffffff', lw: 6 });
  shape(rr(-100, 20, 200, 26, 6), { fill: '#3a3a44', lw: 5 });
  dot(110, -70, 9, '#ff5a4a');
  // a sheet trailing out
  shape([[-80, 46], [80, 46], [90, 140 + Math.sin(x * .01) * 10], [-70, 150]], { fill: '#ffffff', lw: 5 });
  pop();
}
function deskTop(t) { shape([[DESK.x0 - 20, DESK.top], [DESK.x1 + 20, DESK.top], [DESK.x1 + 30, DESK.top + 50], [DESK.x0 - 30, DESK.top + 50]], { fill: '#b77d52', lw: 8 }); }
function desk(t) {
  shape(rect(DESK.x0, DESK.top + 50, DESK.x1 - DESK.x0, 700), { fill: '#a06b43', lw: 8, shade: () => { fillOnly(rect(DESK.x1 - 140, DESK.top, 160, 760), '#7d5133', { boil: .3 }); } });
  stroke([[DESK.x0 + 40, DESK.top + 180], [DESK.x1 - 40, DESK.top + 180]], 6);
  shape(rr(DESK.x0 + 260, DESK.top + 110, 180, 34, 10), { fill: '#c99a66', lw: 5 });
  stroke([[DESK.x0 - 30, DESK.top + 50], [DESK.x1 + 30, DESK.top + 50]], 8);
}
function monitor(t, sx = 0) {
  push(); translate(330 + sx, DESK.top);
  shape([[-30, -10], [30, -10], [44, 6], [-44, 6]], { fill: '#bdb6a4', lw: 6 });
  stroke([[0, -10], [0, -70]], 18);
  const lit = beamOn(t) ? 1 : 0;
  shape([[-110, -300], [120, -280], [120, -70], [-110, -60]], { fill: '#d7d2c4', lw: 8 });
  shape([[-92, -282], [102, -264], [102, -90], [-92, -80]], { fill: lit ? '#bff5e1' : '#2f4a6e', lw: 6, shade: () => {
    const c = lit ? '#2b8f74' : '#9fc3e8';
    for (let k = 0; k < 6; k++) stroke([[-80, -250 + k * 26], [90, -236 + k * 26]], 3, { line: c, boil: .2 });
    for (let k = 0; k < 4; k++) stroke([[-40 + k * 40, -260], [-40 + k * 40, -100]], 3, { line: c, boil: .2 });
    if (t > T.ins[1] && t < T.silence) { shape(rr(-70, -210, 150, 70, 10), { fill: '#ffffff', lw: 5 }); text(Math.floor(t * 6) % 2 ? 'SAVE...' : 'SAVE..', 6, -174, { font: '800 30px "Kanit"', fill: '#2b8f74' }); }
  } });
  pop();
}
function keyboard(t) { shape([[TONX - 110, DESK.top - 4], [TONX + 110, DESK.top - 4], [TONX + 124, DESK.top + 22], [TONX - 124, DESK.top + 22]], { fill: '#e2ddd0', lw: 6, shade: () => { for (let k = 0; k < 9; k++) stroke([[TONX - 100 + k * 25, DESK.top + 2], [TONX - 104 + k * 26, DESK.top + 18]], 3, { line: '#b5ae9c' }); } }); }
function plant(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .32; shape(spline([[0, -100], [Math.cos(a) * 140 - 20, -100 + Math.sin(a) * 200], [Math.cos(a) * 200, -100 + Math.sin(a) * 260], [Math.cos(a) * 140 + 20, -100 + Math.sin(a) * 200]]), { fill: k % 2 ? '#4f8f4a' : '#3f7a3c', lw: 6 }); }
  shape([[-90, -110], [90, -110], [70, 60], [-70, 60]], { fill: '#c0603a', lw: 8, shade: () => fillOnly(rect(30, -120, 70, 200), '#9e4b2c', { boil: .3 }) });
  pop();
}
function beam(t, x0, y0, xb, yb, wTop, wBot) {
  if (!beamOn(t)) return;
  const a = ss(seg(t, T.flood, T.flood + .25));
  const P = [[x0 - wTop / 2, y0], [x0 + wTop / 2, y0], [xb + wBot / 2, yb], [xb - wBot / 2, yb]];
  fillOnly(P, BEAM, { alpha: .26 * a, boil: .6 });
  fillOnly([[x0 - wTop / 5, y0], [x0 + wTop / 5, y0], [xb + wBot / 5, yb], [xb - wBot / 5, yb]], '#e4fff5', { alpha: .18 * a, boil: .6 });
  for (let k = 0; k < 3; k++) {   // rings travelling down the beam
    const u = ((t * .45 + k / 3) % 1), cx = lerp(x0, xb, u), cy = lerp(y0, yb, u), w = lerp(wTop, wBot, u) * .55;
    stroke(ell(cx, cy, w, w * .16, 30), 6, { line: BEAM, alpha: .7 * a * Math.sin(u * Math.PI), closed: true });
  }
}
const wash = t => { if (beamOn(t)) screenRect(BEAM, .1 * ss(seg(t, T.flood, T.flood + .2)) * (1 - seg(t, T.shut - .3, T.shut))); };

// —— ครูต้น's default pose (seated at the desk) ——
function TON(t, o = {}) {
  const m = talk(t), tq = q(t);
  return { x: TONX, y: 1750, s: 1, t: tq, lid: .48, brow: 0, look: [0, 0], mouth: { o: m.o, w: m.w, sm: -.2 }, sq: 1 + .008 * Math.sin(tq * 2.3), tilt: m.on ? (m.o - .3) * .05 : 0,
    armL: { h: [40, 140], bend: -30 }, armR: { h: [-40, 140], bend: 30 }, ...o };
}
const typing = (t, fast) => { const k = Math.floor(t * (fast ? 12 : 4)); return { armL: { h: [40, k % 2 ? 118 : 140], bend: -30 }, armR: { h: [-40, k % 2 ? 140 : 118], bend: 30 } }; };

// —— shots ——
const SH = {
  desk(t) {
    const zIn = eio(seg(t, T.zoom[0], T.zoom[1]));
    cam(lerp(640, TONX, zIn), lerp(1050, 880, zIn), lerp(.62, 1.3, zIn), 0, t > T.flood && t < T.flood + .35 ? 10 : 0, t);
    room(t); beam(t, 1250, 760, 640, 1500, 160, 900);
    deskTop(t); monitor(t); keyboard(t);
    const look = t < 1.8 ? [0, 0] : t < 2.3 ? [.9, -.4] : [1, 0];
    ton({ ...TON(t, typing(t, false)), look, lid: t < T.flood ? .55 : .35, brow: t < T.flood ? 0 : .4 });
    desk(t);
    const [mx, my, ma] = mugPos(t); mug(mx, my, ma);
    reset(); wash(t);
  },
  whip(t) {
    const u = eio(seg(t, T.whip[0], T.whip[1]));
    cam(lerp(TONX, 1280, u), lerp(880, 520, u), lerp(1.3, .75, u), 0, 0, t);
    room(t); beam(t, 1250, 760, 640, 1500, 160, 900);
    deskTop(t); monitor(t); keyboard(t); ton({ ...TON(t, typing(t, false)), look: [1, 0], lid: .3, brow: .4 });
    const [mx, my, ma] = mugPos(t); mug(mx, my, ma);
    reset(); wash(t);
    // flat speed streaks
    const s = Math.sin(u * Math.PI);
    for (let k = 0; k < 14; k++) { const y = hash(k * 3.3 + Math.floor(t * 24)) * H; fillOnly(rect(0, y, W, 10 + hash(k) * 40), k % 2 ? '#ffffff' : '#2b2160', { alpha: .35 * s, boil: 0 }); }
  },
  window(t) {
    const u = ss(seg(t, 3.4, 7.4));
    cam(1280, lerp(500, 540, u), lerp(.75, .86, u), 0, 0, t);
    room(t); beam(t, 1280, 700, 700, 1700, 160, 900);
    const [mx, my, ma] = mugPos(t); mug(mx, my, ma);
    reset(); wash(t);
  },
  boss(t) {
    const u = ss(seg(t, 7.4, 9.4));                        // low-angle tilt up: shoes → face
    cam(lerp(1180, 1130, u), lerp(1880, 1300, u), lerp(1.25, .9, u), lerp(.03, 0, u), t > T.fHit && t < T.fHit + .3 ? 14 : 0, t);
    room(t); beam(t, 1280, 760, 1100, 1800, 160, 900);
    const [cx, cy, ca] = chairPos(t); chair(cx, cy, ca);
    const [px, py, pa] = printerPos(t); printer(px, py, pa);
    const [mx, my, ma] = mugPos(t); mug(mx, my, ma);
    const tq = q(t), walking = t < 11.6, wk = seg(t, 7.4, 11.6);
    const legs = walking ? [[Math.sin(tq * 9) * 26, -Math.max(0, Math.cos(tq * 9)) * 26], [-Math.sin(tq * 9) * 26, -Math.max(0, -Math.cos(tq * 9)) * 26]] : [[0, 0], [0, 0]];
    const yap = t > 9.1 && t < 11.2 ? (Math.floor(t * 12) % 3) / 2 : 0;        // he mouths the quoted order
    const raise = ss(seg(t, T.fRaise, T.fRaise + .3)), held = t < T.fYank;
    const P = { x: lerp(1260, 1120, wk), y: 2050, s: lerp(.92, 1.05, wk), legL: legs[0], legR: legs[1], mouth: { o: yap * .7 }, brow: -1,
      armR: { h: [lerp(40, 70, raise), lerp(380, -60, raise)], bend: lerp(10, -40, raise) }, folderHeld: held, folderA: lerp(0, -.1, raise),
      look: t > T.fYank && t < T.fHit ? [0, -1] : [0, 0], dazed: t > T.fHit, stars: t > T.fHit ? t : 0, tilt: t > T.fHit ? Math.sin(t * 6) * .08 : 0 };
    boss(P);
    if (!held) {   // folder sucked up, then spat back onto his head
      const b = [P.x + 60 * P.s, P.y - 1260 * P.s];
      let fx = b[0], fy;
      if (t < T.fDrop) fy = b[1] - eo(seg(t, T.fYank, T.fDrop)) * 520;
      else fy = b[1] - 520 + Math.pow(seg(t, T.fDrop, T.fHit), 2) * (520 - 220 * P.s);
      if (t > T.fHit) fy = P.y - 1320 * P.s;
      folder(fx - (t > T.fHit ? 50 : 0), fy, t < T.fHit ? Math.sin(t * 20) * .3 : -.08, .9);
    }
    reset(); wash(t);
  },
  react(t) {
    const u = ss(seg(t, T.react, 15.6));
    cam(TONX, lerp(870, 850, u), lerp(1.75, 1.95, u), 0, 0, t);
    room(t); beam(t, 1250, 760, 640, 1500, 160, 900);
    deskTop(t); monitor(t); keyboard(t);
    const blink = t > 14.6 && t < 14.72, slide = seg(t, 14.9, 15.1);
    ton({ ...TON(t), lid: .58, brow: .1, look: [lerp(.6, 0, slide), lerp(-.2, .1, slide)], blink, mouth: { o: 0, sm: -.5 }, pj: t > 14.2 && t < 14.5 ? (Math.floor(t * 24) % 2) * 3 : 0 });
    desk(t);
    reset(); wash(t);
  },
  arc(t) {
    const u = seg(t, 15.6, 24.8), ph = Math.sin((u - .5) * Math.PI);           // arc pan: layers slide against each other
    const panic = t > T.panic;
    cam(TONX + ph * 60, 860, .8, ph * .025, t > T.rip && t < T.rip + .4 ? 16 : panic ? 4 : 0, t);
    room(t, { layerShift: [ph * 160, 0, 0] });
    if (t >= T.rip) { const [ux, uy, us] = ufoPos(t); ufo(ux + ph * 80, uy, us, t); beam(t, ux + ph * 80, uy + 100, TONX, 1500, 200, 760); }
    else beam(t, 1250 + ph * 160, 760, 620, 1500, 160, 900);
    const [cx, cy, ca] = chairPos(t); chair(cx + ph * 90, cy, ca);
    const [mx, my, ma] = mugPos(t); mug(mx + ph * 90, my - (t > T.rip ? Math.pow(t - T.rip, 1.7) * 2600 : 0), ma);
    deskTop(t); monitor(t); keyboard(t);
    const P = TON(t, typing(t, true));
    ton({ ...P, lid: panic ? .05 : .22, brow: panic ? 1 : -1, look: [-.7, .5], sweat: panic ? t * 1.5 : null, jit: panic ? (hash(Math.floor(t * 12)) - .5) * 10 : 0,
      mouth: { ...P.mouth, sm: panic ? -.8 : -.3, o: P.mouth.o * (panic ? 1.6 : 1) } });
    desk(t);
    plant(1050 - ph * 260, 2050, 1.5);     // foreground layer
    reset(); wash(t);
  },
  insert(t) {
    cam(0, 0, 1); screenRect('#d9cba7');
    reset(); translate(W / 2, H / 2 + 80); rotate(-.08);
    shape(rr(-520, -240, 1040, 520, 40), { fill: '#e2ddd0', lw: 10 });
    const press = T.keys.some(k => t >= k && t < k + .1);
    for (const [lbl, x, w] of [['Ctrl', -260, 340], ['S', 180, 240]]) {
      const dy = press ? 26 : 0;
      shape(rr(x - w / 2, -150 + dy, w, 230, 30), { fill: '#f7f4ea', lw: 10, shade: () => fillOnly(rect(x - w / 2, 40 + dy, w, 60), '#cfc8b4', { boil: .3 }) });
      text(lbl, x, -40 + dy, { font: '800 110px "Kanit"', fill: INK });
    }
    // two fingers jabbing
    for (const [x, sx] of [[-260, -1], [180, 1]]) { const dy = press ? 40 : -60; shape(rr(x - 60, -720 + dy, 120, 560, 60), { fill: PAL.skin, lw: 10, shade: () => fillOnly(rect(x + 20, -760 + dy, 60, 620), PAL.skinS, { boil: .3 }) }); shape(rr(x - 40, -230 + dy, 80, 60, 26), { fill: '#f6d9c0', lw: 7 }); }
    reset(); screenRect(BEAM, .14);
  },
  rise(t) {
    const z = lerp(1.0, .42, eio(seg(t, 24.8, 34.5)));
    const cx = lerp(TONX, 820, ss(seg(t, 24.8, 34.5))), cy = lerp(900, 360, ss(seg(t, 24.8, 34.5)));
    cam(cx, cy, z, 0, 0, t);
    room(t);
    const [ux, uy, us] = ufoPos(t);
    if (t < T.shut) beam(t, ux, uy + 100, TONX + 100, 1800, 220, 900 * (1 - ei(seg(t, T.shut - .3, T.shut))));
    ufo(ux, uy, us, t);
    const [chx, chy, cha] = chairPos(t); if (chy > -3000) chair(chx, chy, cha);
    deskTop(t); monitor(t); keyboard(t);
    // ครูต้น lifts out of his chair, then waves goodbye smiling
    const up = ss(seg(t, T.lift, 34.0)), gone = ei(seg(t, T.gulp, T.gulp + .35));
    const y = lerp(lerp(1750, -360, up), uy + 60, gone), s = lerp(1, .5, up) * (1 - gone);
    const happy = t > T.smile, wave = Math.sin(q(t) * 10);
    const P = TON(t);
    if (s > .02) ton({ ...P, x: lerp(lerp(TONX, 760, up), ux, gone), y, s, sq: 1 + gone * .8, lid: 0, brow: happy ? .8 : 1, look: [0, -.4], happy,
      mouth: happy ? { o: Math.max(.35, P.mouth.o), w: 1.3, sm: 1 } : { o: Math.max(.25, P.mouth.o), sm: -.2 },
      armR: happy ? { h: [80 + wave * 40, -330], bend: -40 } : { h: [90, 160], bend: 30 }, armL: { h: [-90, 170], bend: -30 },
      legL: [Math.sin(t * 3) * 20, -10], legR: [-Math.sin(t * 3) * 20, 0] });
    desk(t);
    // colleagues below: boss dazed with the folder, a coworker waving
    boss({ x: 120, y: 2150, s: .9, brow: .6, look: [.4, -1], mouth: { o: .5 }, dazed: false, lid: 0, folderHeld: true, armR: { h: [40, 360] }, tilt: -.1 });
    coworker({ x: 1350, y: 2130, s: .9, wave: t * 9, look: [-.4, -1], o: .55 });
    reset(); wash(t);
  },
};

// —— screen-space type ——
const ruleTags = [[T.r6, 13.9, 'กฎข้อที่ 6'], [T.r7, 24.8, 'กฎข้อที่ 7'], [T.r8, 32.8, 'กฎข้อที่ 8']];
function popIn(t, a, b) { const s = back(seg(q(t), a, a + .25), 2.4), out = 1 - seg(t, b - .15, b); return s * out; }
function ruleTag(t) {
  for (const [a, b, s] of ruleTags) {
    if (t < a || t >= b) continue;
    reset(); translate(W / 2, 250); scale(popIn(t, a, b)); rotate(-.04);
    text(s, 10, 12, { font: '900 150px "Kanit"', fill: '#ff6fa3', outlineW: 26, outlineCol: INK });
    text(s, 0, 0, { font: '900 150px "Kanit"', fill: '#ffe066', outlineW: 26, outlineCol: INK });
  }
}
function titleCard(t) {
  const [a, b] = T.title; if (t < a || t >= b) return;
  reset(); translate(W / 2, 300); scale(popIn(t, a, b)); rotate(-.03);
  text('วิธีเอาตัวรอดจาก', 0, -130, { font: '900 96px "Kanit"', fill: '#fff4d6', outlineW: 20, outlineCol: INK });
  text('UFO', 12, 60, { font: '900 250px "Kanit"', fill: '#ff6fa3', outlineW: 30, outlineCol: INK });
  text('UFO', 0, 48, { font: '900 250px "Kanit"', fill: '#ffe066', outlineW: 30, outlineCol: INK });
  push(); translate(0, 250); shape(rr(-250, -46, 500, 92, 40), { fill: '#f08a2c', lw: 7 }); text('EP.2 · กฎข้อ 6–8', 0, 4, { font: '800 56px "Mitr"', fill: '#fff' }); pop();
}
function subs(t) {
  const s = SUBS.find(s => t >= s.t0 && t < s.t1); if (!s) return;
  const lines = s.text.split('|'), y0 = 1500 - (lines.length - 1) * 40;
  reset();
  const pp = back(seg(t, s.t0, s.t0 + .12), 2);
  push(); translate(150, y0 - 110); scale(pp); shape(rr(-80, -36, 160, 72, 24), { fill: '#f08a2c', lw: 6 }); text('ครูต้น', 0, 2, { font: '700 40px "Mitr"', fill: '#fff' }); pop();
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '700 58px "Mitr"';
  const fs = Math.min(58, 58 * 980 / Math.max(...lines.map(l => g.measureText(l).width)));
  lines.forEach((l, k) => text(l, W / 2, y0 + k * 84, { font: `700 ${fs.toFixed(1)}px "Mitr"`, fill: '#fff', outlineW: 14, outlineCol: INK }));
}
function cta(t) {
  if (t < T.cta) return;
  reset();
  const b1 = popIn(t, T.cta, 99), b2 = popIn(t, T.cta + .45, 99);
  push(); translate(W / 2, 1450); scale(b1); shape(rr(-260, -70, 520, 140, 60), { fill: '#ffe066', lw: 9 }); text('กดไลก์', 0, 4, { font: '900 84px "Kanit"', fill: INK }); pop();
  push(); translate(W / 2, 1640); scale(b2); shape(rr(-300, -70, 600, 140, 60), { fill: '#ff5a4a', lw: 9 }); text('กดติดตาม', 0, 4, { font: '900 84px "Kanit"', fill: '#fff' }); pop();
}

// —— thumbnail cover (?cover=1): same characters and palette, Ep.1 layout ——
function drawCover(t) {
  cam(540, 960, 1);
  bands(SKY, -200, 2200, -200, 1300);
  for (let i = 0; i < 70; i++) dot(hash(i * 3.7) * 1080, hash(i * 9.1) * 1920, 2.5 + hash(i) * 3, '#ffffff');
  fillOnly(rect(-200, 1640, 1500, 400), '#1a1440', { boil: 0 });                       // ground
  for (let k = 0; k < 9; k++) fillOnly(rect(-40 + k * 130, 1500 - hash(k * 5) * 260, 110, 300), '#1f1850', { boil: .2 });   // city
  beam(t, 540, 140, 540, 1760, 260, 1000);
  ufo(540, 60, .95, t);
  mug(230, 760, -.5); folder(860, 820, .35, .8); chair(170, 1330, .6);
  ton({ ...TON(t), x: 540, y: 1660, s: .95, lid: 0, brow: 1, look: [0, -.2], mouth: { o: .85, w: 1.1, sm: -.4 }, sweat: .3,
    armL: { h: [-150, -230], bend: 40 }, armR: { h: [150, -230], bend: -40 }, legL: [-30, -20], legR: [30, 0], tilt: -.05 });
  reset(); screenRect(BEAM, .08);
  reset(); translate(540, 260); rotate(-.03);
  text('วิธีเอาตัวรอดจาก', 0, -40, { font: '900 92px "Kanit"', fill: '#fff4d6', outlineW: 20, outlineCol: INK });
  text('UFO', 12, 132, { font: '900 220px "Kanit"', fill: '#ff6fa3', outlineW: 28, outlineCol: INK });
  text('UFO', 0, 120, { font: '900 220px "Kanit"', fill: '#ffe066', outlineW: 28, outlineCol: INK });
  reset(); translate(540, 1790); rotate(-.03);
  shape(rr(-440, -60, 190, 120, 40), { fill: '#f08a2c', lw: 8 }); text('EP.2', -345, 4, { font: '900 66px "Kanit"', fill: '#fff' });
  text('กฎข้อ 6–8', 112, 12, { font: '900 150px "Kanit"', fill: '#ff6fa3', outlineW: 24, outlineCol: INK });
  text('กฎข้อ 6–8', 100, 0, { font: '900 150px "Kanit"', fill: '#ffe066', outlineW: 24, outlineCol: INK });
}
const COVER = new URLSearchParams(location.search).has('cover');
function render(t) {
  frame(t);
  if (COVER) { screenRect('#000'); drawCover(t); return; }
  screenRect('#000');
  SH[shotAt(t)[2]](t);
  titleCard(t); ruleTag(t); subs(t); cta(t);
}

// —— events for the mixer / score ——
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const c of SUBS) add('sub', c.t0, { t1: +c.t1.toFixed(3), text: c.text.replace('|', '\n') });
  add('cue', 0, { name: 'A' }); add('cue', T.r6, { name: 'B' }); add('cue', T.react, { name: 'stop' }); add('cue', T.r7, { name: 'C' }); add('cue', T.silence, { name: 'stop' }); add('cue', T.smile, { name: 'D' });
  add('amb', 0, { w: 'office', d: T.rip }); add('amb', T.rip, { w: 'night', d: DUR - T.rip });
  add('beamHum', T.flood, { d: DUR - T.flood });
  add('whoosh', T.zoom[0], { v: .9 }); add('flood', T.flood); add('blip', T.mugUp); add('whip', T.whip[0] + .1); add('stinger', T.title[0]);
  add('pop', T.r6); add('pop', T.r7); add('pop', T.r8); add('pop', T.cta); add('pop', T.cta + .45);
  for (let k = 0; k < 8; k++) add('step', 7.5 + k * .52, { v: .8 });
  add('creak', T.chair); add('boing', T.chair + .3, { v: .6 }); add('creak', T.printer, { v: .8 }); add('beep', T.printer + .4);
  add('suck', T.fYank); add('spit', T.fDrop); add('thud', T.fHit); add('tweet', T.fHit + .1);
  add('tick', 14.4); add('tick', 15.0);
  for (let k = 0; k < 40; k++) { const tk = 15.7 + k / 12 * 1.6; if (tk < T.rip - .1 || (tk > T.ins[1] && tk < T.silence)) add('key', tk, { v: .5 + hash(k) * .3 }); }
  add('crack', T.rip - .05); add('whooshBig', T.rip + .05);
  T.keys.forEach(k => add('key', k, { v: 1.3 }));
  add('pop', T.smile, { v: .7 }); add('suck', T.gulp); add('fwump', T.shut);
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
window.TEXTS = t => { const s = SUBS.find(s => t >= s.t0 && t < s.t1); return s ? [{ id: s.id, text: s.text.replace('|', ' '), x0: 60, y0: 1440, x1: 1020, y1: 1620 }] : []; };
for (const f of ['700 58px "Mitr"', '900 96px "Kanit"', '800 30px "Kanit"']) await document.fonts.load(f, 'กขUFO');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '10.5'));
window.READY = true;
