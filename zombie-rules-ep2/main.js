// กฎเอาตัวรอดจากซอมบี้ Ep2 — Sci-Fi Sitcom Toon, 1080x1920
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, rr, rect, spline, dot, text, reset } from './toon.js';
import { person } from './art.js';
import { cover } from './cover.js';
import { DUR, VO, SEC, secAt, TAGS, subCues, EV, MUTE } from './story.js';

init(document.getElementById('c'));
const J = async f => (await fetch(f)).json();
const D = await J('voices/dur.json'), LIPS = await J('voices/lips.json');
await Promise.all(['700 50px Mitr', '40px VT323'].map(f => document.fonts.load(f)));
const SUBS = subCues(D, LIPS);
const tq = t => Math.floor(t * 12 + 1e-6) / 12;                       // characters live on twos
const blinkAt = t => { const k = Math.floor(t * 12); return hash(Math.floor(k / 30) * 3.7) > .3 && k % 30 === 0; };
const walkLegs = (t, amp = 22) => [[Math.sin(t * 12) * amp, -Math.max(0, Math.cos(t * 12)) * 14], [-Math.sin(t * 12) * amp, -Math.max(0, -Math.cos(t * 12)) * 14]];
const cam = (cx, cy, z, rot = 0, shake = 0, t = 0) => {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
};
const sky = (cols, y0, y1) => cols.forEach((c, i) => fillOnly(rect(-1800, lerp(y0, y1, i / cols.length), 5400, (y1 - y0) / cols.length + 2), c, { boil: 0 }));
const flat = (x, y, w, h, col) => fillOnly(rect(x, y, w, h), col, { boil: 0 });

// the narrator is the hero: his mouth follows the voice envelope
function talk(t) {
  const q = tq(t);
  for (const [id, t0] of Object.entries(VO)) if (q >= t0 && q < t0 + D[id]) { const k = Math.floor((q - t0) * 24), o = LIPS[id].o[k] ?? 0, b = LIPS[id].b[k] ?? .5; return { o, w: .8 + .45 * b - .2 * o }; }
  return { o: 0, w: 1 };
}
const hero = (t, o = {}) => { const m = talk(t); return { kind: 'hero', mouth: { o: m.o, w: m.w, sm: -.3 }, lid: .42, sq: 1 + .01 * Math.sin(tq(t) * 2.3), blink: blinkAt(t), ...o }; };
const zomb = (t, o = {}) => ({ kind: 'zombie', mouth: { o: .12 + .1 * Math.sin(tq(t) * 3), w: 1, sm: -.6 }, lid: .3, jit: hash(Math.floor(t * 12)) * 3, sq: 1 + .015 * Math.sin(tq(t) * 2.9), ...o });
const T = s => ({ font: s, fill: '#fff', outlineW: 0 });

// ———————————————————— A: shelter, alarm ————————————————————
function A(t) {
  const flash = t > .6 && t < 3.0 && Math.floor(t * 5) % 2 === 0;
  let c, ghost = 0;
  if (t < 1.3) c = [450, 1250, 1.2 + .03 * t, 0];
  else if (t < 1.7) { const u = eo(seg(t, 1.3, 1.7)); c = [lerp(450, 540, u), lerp(1250, 250, u), lerp(1.24, 3.4, u), 0]; }
  else if (t < 2.4) c = [540, 250, 3.4, 0, 7];
  else if (t < 2.95) { const u = eio(seg(t, 2.4, 2.95)); c = [lerp(540, 1300, u), lerp(240, 810, u), lerp(3.4, 1.25, u), 0]; ghost = 1; }
  else if (t < 4.8) c = [1300, 810, 1.25 + .03 * (t - 2.95), 0];
  else c = [340, 1010, 2.7, 0];
  const pass = (cc, alpha) => {
    g.globalAlpha = alpha; frame(t); cam(cc[0], cc[1], cc[2], cc[3], cc[4] || 0, t);
    flat(-1800, -900, 5400, 4800, '#10283a'); flat(-800, 100, 2800, 1380, '#245a73'); flat(-800, 1060, 2800, 420, '#1b4560'); flat(-800, 1480, 2800, 700, '#0f2536');
    for (let x = -700; x < 2000; x += 360) stroke([[x, 100], [x, 1480]], 5, { line: '#1b4d66' });
    stroke([[-800, 1060], [2000, 1060]], 7, { line: '#16394f' });
    shape(ell(40, 640, 130, 130, 30), { fill: '#16394f', lw: 9 });
    shape(ell(40, 640, 106, 106, 30), { fill: '#ff8f6b', lw: 7, shade: () => { flat(-100, 650, 300, 70, '#ffb07a'); flat(-100, 720, 300, 70, '#ffd7a0'); } });   // porthole at dusk
    // alarm beacon
    shape(rr(430, 140, 220, 170, 18), { fill: '#2f6f86', lw: 8 });
    shape(rr(480, 262, 120, 40, 8), { fill: '#16394f', lw: 7 });
    if (flash) for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + .2; fillOnly([[540, 215], [540 + Math.cos(a - .1) * 260, 215 + Math.sin(a - .1) * 260], [540 + Math.cos(a + .1) * 260, 215 + Math.sin(a + .1) * 260]], 'rgba(255,90,90,.35)', { boil: .3 }); }
    shape(ell(540, 222, 62, 56, 26), { fill: flash ? '#ff3b3b' : '#7a2a2a', lw: 8 });
    // monitor with the zombie queue
    shape(rr(1000, 500, 620, 580, 26), { fill: '#0d1a24', lw: 9 }); shape(rr(1030, 532, 560, 516, 12), { fill: '#12384a', lw: 6 });
    flat(1032, 800, 556, 246, '#1d5266');
    text('CAM 03 // LINE FORMING', 1050, 566, { font: '34px VT323', fill: '#9fe3ff', align: 'left' });
    stroke([[1075, 700], [1500, 985]], 7, { line: '#ff6b6b' });
    [[1110, 745, .14], [1185, 800, .18], [1270, 860, .23], [1365, 930, .3], [1480, 1005, .39]].forEach(([x, y, s], i, a) =>
      person(zomb(t, { x, y, s, flip: -1, tie: i === a.length - 1, armR: { h: [18, 120] }, armL: { h: [-18, 120] }, mouth: { o: 0, w: 1, sm: -.2 }, lid: .5 })));
    // hero lounging on a beanbag
    const up = ss(seg(t, 2.95, 3.15)), j = Math.max(0, Math.sin(seg(t, 2.95, 3.4) * Math.PI)) * 50;
    const tab = (x, y) => { push(); rotate(.2 * up); shape(rr(-40, -78, 92, 66, 7), { fill: '#cfd8e3', lw: 6 }); fillOnly(rect(-32, -70, 76, 50), '#3a8ad6', { boil: .2 }); shape([[-6, -62], [-6, -30], [22, -46]], { fill: '#fff', lw: 4 }); pop(); };
    const look = t < 2.95 ? [0, -.4 * (t > .6)] : [Math.sign(1) * (Math.floor(t * 1.7) % 2 ? 1 : .35), 0];
    person(hero(t, { x: 340, y: 1560 - j, sit: true, flip: 1, tilt: t < 2.95 ? .1 : -.05, lid: t < .6 ? .5 : t < 2.95 ? .15 : 0,
      look, brow: t < 2.95 ? [0, 0] : [-.5, -.5], browY: t < 2.95 ? 0 : -16, sweat: t > 3.3,
      armR: { h: t < 2.95 ? [40, 140] : [60, -30], bend: 18 }, armL: { h: [-30, 150], bend: -16 }, holdR: tab }));
    shape(spline([[60, 1540], [100, 1430], [250, 1372], [440, 1372], [580, 1430], [620, 1540], [450, 1590], [220, 1590]], true, 6), { fill: '#e8833a', lw: 8, shade: () => flat(400, 1350, 300, 300, '#c4651f') });
    g.globalAlpha = 1;
  };
  if (ghost) { pass(c, 1); const u2 = eio(seg(t - .03, 2.4, 2.95)), u3 = eio(seg(t - .06, 2.4, 2.95)); pass([lerp(540, 1300, u2), lerp(240, 810, u2), lerp(3.4, 1.25, u2), 0], .45); pass([lerp(540, 1300, u3), lerp(240, 810, u3), lerp(3.4, 1.25, u3), 0], .3); }
  else pass(c, 1);
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (flash) { g.fillStyle = 'rgba(255,30,30,.14)'; g.fillRect(0, 0, W, H); }
  if (ghost) for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, hash(k * 3.1 + Math.floor(t * 24)) * H, W, 4 + hash(k) * 10); }
}

// ———————————————————— B: the retina door ————————————————————
function B(t) {
  let c; if (t < 12.6) { const k = eio(seg(t, 6.2, 12.6)); c = [lerp(380, 800, k), 1180, lerp(1.05, 1.3, k), lerp(-.07, .05, k)]; } else c = [400, 1060, 2.6, 0];
  frame(t); cam(...c);
  flat(-1800, -900, 5400, 4800, '#241a3d'); flat(-900, 100, 3400, 1420, '#4a3478'); flat(-900, 1180, 3400, 340, '#35265a');
  flat(-900, 330, 3400, 40, '#f2b84b'); for (let x = -800; x < 2200; x += 520) flat(x, 100, 60, 1420, '#5a4390');
  const open = ss(seg(t, 9.5, 10.5));
  shape(rect(660, 640, 400, 880), { fill: '#ffe08a', lw: 9, shade: () => { flat(660, 640, 400, 300, '#fff3c4'); } });
  if (open > 0) fillOnly([[660, 1520], [1060, 1520], [1300, 1700], [420, 1700]], `rgba(255,224,138,${.4 * open})`, { boil: 0 });
  [[-1, 668], [1, 862]].forEach(([s, x0]) => { const dx = s * open * 190; shape(rect(x0 + dx, 650, 190, 860), { fill: '#7a6aa8', lw: 8, shade: () => { for (let y = 700; y < 1500; y += 90) stroke([[x0 + dx, y], [x0 + dx + 190, y + 40]], 5, { line: '#5e4f8c' }); } }); });
  flat(660, 1520, 400, 6, INK);
  // scanner + keypad
  const st = t < 8.7 ? 0 : t < 9.3 ? 1 : 2;
  shape(rr(490, 990, 160, 300, 16), { fill: '#c9c2e0', lw: 8 }); shape(rr(505, 1005, 130, 62, 6), { fill: '#101820', lw: 5 });
  text(['DENIED', 'SCAN...', 'WELCOME'][st], 570, 1038, { font: '36px VT323', fill: ['#ff4a4a', '#9fe3ff', '#7dffb0'][st] });
  shape(ell(570, 1128, 34, 34, 22), { fill: '#101820', lw: 7 }); dot(560, 1120, 8, '#fff');
  const press = [6.9, 7.5].findIndex(p => t > p && t < p + .18);
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) shape(rr(512 + q * 40, 1180 + r * 34, 30, 24, 5), { fill: press >= 0 && r === 1 && q === press ? '#ffd24a' : '#e9e5f5', lw: 4 });
  if (st === 1) { for (let k = 0; k < 3; k++) shape(ell(570, 1128, 44 + ((t * 40 + k * 14) % 42), 44 + ((t * 40 + k * 14) % 42), 22), { fill: null, lw: 4, line: 'rgba(159,227,255,.8)' }); }
  // hero
  const react = ss(seg(t, 9.2, 9.5));
  person(hero(t, { x: 380, y: 1560, flip: 1, look: t < 9.2 ? [1, .3] : [.9, -.2], brow: t < 9.2 ? [.7, .7] : [-.3, -.3], lid: t < 9.2 ? .35 : .5, tilt: .06 * react,
    armR: t < 9.6 ? { h: [128 - (press >= 0 ? 14 : 0), 20], bend: 12 } : { h: [22, 150], bend: 14 }, armL: { h: [-25, 150], bend: -14 } }));
  // zombie 7: shuffles in, leans into the scanner, then politely walks through the door
  const zx = t < 7.4 ? 1500 : t < 8.5 ? lerp(1500, 770, ss(seg(t, 7.4, 8.5))) : t < 10.7 ? 770 : lerp(770, 860, ss(seg(t, 10.7, 11.6)));
  const walking = (t > 7.4 && t < 8.5) || (t > 10.7 && t < 11.6);
  const lean = ss(seg(t, 8.3, 8.9)) * (1 - ss(seg(t, 9.6, 10.2))) * .5;
  person(zomb(t, { x: zx, y: 1560, flip: t > 10.5 ? 1 : -1, tie: true, lean, legs: walking ? walkLegs(t, 20) : [[0, 0], [0, 0]], look: [-1, .3],
    armR: { h: walking || t > 11.6 ? [40 * (t > 11.8 ? 1 : 0), t > 11.8 ? -130 + Math.sin(t * 18) * 25 : 130] : [30, 110], bend: 14 }, armL: { h: [-30, 130], bend: -14 },
    mouth: { o: st === 2 ? .1 : .3, w: 1, sm: st === 2 ? .8 : -.6 }, lid: st === 1 ? 0 : .3 }));
  if (st === 1) fillOnly([[575, 1128], [545, 1088], [545, 1148]], 'rgba(159,227,255,.45)', { boil: .3 });
}

// ———————————————————— C: vending machine ————————————————————
const CANS = ['#ff6b6b', '#ffd24a', '#6bc5ff', '#9be37a'];
function C(t) {
  let c;
  if (t < 17.9) { const k = eio(seg(t, 14.6, 17.9)); c = [540, lerp(1800, 1060, k), 1.25, lerp(.05, 0, k)]; } else if (t < 21.6) c = [540, 1060, 1.25 + .01 * (t - 17.9), 0]; else { const k = eio(seg(t, 21.6, 22.2)); c = [lerp(540, 640, k), lerp(1060, 1100, k), lerp(1.29, 1.9, k), 0]; }
  frame(t); cam(...c);
  flat(-1800, -900, 5400, 4800, '#5a3a22'); flat(-900, 100, 3400, 1460, '#e0a82e'); flat(-900, 1100, 3400, 460, '#b8832a'); flat(-900, 1560, 3400, 600, '#5a3a22');
  for (let x = -900; x < 2000; x += 200) stroke([[x, 1560], [x - 80, 2000]], 5, { line: '#46301b' });
  const hit = [19.4, 19.95].some(p => t > p && t < p + .16), rat = [15.4, 16.1].some(p => t > p && t < p + .3);
  const shk = (hit || rat) ? (hash(Math.floor(t * 24)) - .5) * (hit ? 14 : 8) : 0;
  push(); translate(shk, 0);
  shape(rr(190, 380, 700, 1180, 28), { fill: '#2a9d9a', lw: 9, shade: () => flat(760, 380, 140, 1180, '#1f7c7a') });
  shape(rr(220, 410, 640, 110, 16), { fill: '#f2e6c8', lw: 7 }); text('SODA-TRON', 540, 466, { font: '84px VT323', fill: '#c43f27' });
  shape(rr(230, 550, 460, 640, 12), { fill: '#173a47', lw: 7 });
  for (let r = 0; r < 3; r++) { flat(236, 690 + r * 190, 448, 10, '#6c7482'); for (let q = 0; q < 6; q++) shape(rr(246 + q * 72, 626 + r * 190, 46, 66, 8), { fill: CANS[(q + r) % 4], lw: 5 }); }
  shape(rr(716, 550, 140, 780, 12), { fill: '#2a9d9a', lw: 6 }); shape(rr(732, 570, 108, 58, 6), { fill: '#101820', lw: 5 });
  text(Math.floor(t * 2) % 2 && t < 20.3 ? 'ERR' : t < 20.3 ? '' : 'OK', 786, 600, { font: '48px VT323', fill: t < 20.3 ? '#ff4a4a' : '#7dffb0' });
  for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) shape(rr(736 + q * 54, 660 + r * 60, 44, 44, 8), { fill: '#e9e5f5', lw: 5 });
  shape(rr(764, 1110, 44, 80, 8), { fill: '#101820', lw: 6 });
  const cy = t < 20.3 ? 1112 : lerp(1112, 1300, ei(seg(t, 20.3, 20.7)));
  if (t < 20.8) shape(ell(786, cy, 25, 25, 18), { fill: '#e6e6f2', lw: 6 }), stroke([[776, cy], [796, cy]], 4);
  shape(rr(230, 1340, 460, 150, 14), { fill: '#10282a', lw: 8 });
  const cyc = t < 20.55 ? 1140 : Math.min(1415, 1140 + (t - 20.55) * (t - 20.55) * 2600);
  if (t > 20.5 && t < 21.3) shape(rr(430, cyc, 50, 74, 9), { fill: CANS[0], lw: 6 });
  pop();
  // zombie 7 stuck at the slot, then hero knocks
  const calm = ss(seg(t, 20.6, 21.3));
  person(zomb(t, { x: 640, y: 1600, flip: 1, tie: true, look: [1, .5], lean: -.04, brow: [1.2 * (1 - calm), 1.2 * (1 - calm)] , browY: 10 * (1 - calm),
    armR: { h: [62 + 8 * Math.sin(t * 24) * (1 - calm), -72], bend: 10 }, armL: calm > .5 ? { h: [30, -60], bend: -10 } : { h: [-60, 100 - 130 * (t > 17.5 && t < 20.5 ? Math.abs(Math.sin(t * 9)) : 0)], bend: -10 }, holdL: calm > .5 ? () => shape(rr(-22, -78, 44, 70, 8), { fill: CANS[0], lw: 6 }) : undefined,
    mouth: { o: calm ? .15 : .55, w: 1.2, sm: calm ? 1 : -1 }, blink: calm > .5 && Math.floor(t * 4) % 2, lid: calm ? .6 : 0, sweat: false }));
  if (t > 16.9 && t < 20.6) for (let k = 0; k < 3; k++) { const u = (t * 1.6 + k / 3) % 1; shape(ell(660 + k * 40 - 20, 1000 - u * 150, 20 + u * 16, 20 + u * 16, 16), { fill: 'rgba(255,255,255,.85)', lw: 5 }); }
  const hx = t < 16.4 ? -250 : t < 18.2 ? lerp(-250, 300, ss(seg(t, 16.4, 18.2))) : 300, wk = t > 16.4 && t < 18.2;
  const kn = (t > 19.1 && t < 20.2) ? 1 : 0;
  person(hero(t, { x: hx, y: 1600, flip: 1, legs: wk ? walkLegs(t, 22) : [[0, 0], [0, 0]], look: [1, 0], brow: [.4, .4], lid: .4,
    armR: { h: [kn ? 95 + 26 * Math.sin(seg(t, 19.3, 20.1) * TAU * 2 + 1.6) : 40, kn ? 50 : 140], bend: 12, fist: !!kn }, armL: { h: [-24, 150], bend: -14 } }));
  if (t > 21.1 && t < 21.7) fillOnly([[720, 1020], [740, 1000], [720, 980]], 'rgba(255,255,255,.7)', { boil: .5 });
}

// ———————————————————— D: the lab ————————————————————
function bottle(glow, t) {
  push(); translate(0, -10);
  if (glow) { const p = Math.floor(t * 12) % 2; fillOnly(ell(0, -70, 82 + p * 8, 104 + p * 8, 24), 'rgba(125,255,155,.22)', { boil: .4 }); fillOnly(ell(0, -70, 58, 80, 24), 'rgba(125,255,155,.3)', { boil: .4 }); }
  shape(rr(-34, -120, 68, 120, 18), { fill: '#78e69a', lw: 7, shade: () => flat(8, -130, 40, 140, '#4cc276') });
  shape(rr(-14, -158, 28, 44, 6), { fill: '#d6f3ff', lw: 6 }); shape(rr(-18, -176, 36, 22, 5), { fill: '#a0703e', lw: 6 });
  shape(rr(-44, -96, 88, 60, 6), { fill: '#fff7d6', lw: 5 });
  text('สูตรลับ', 0, -80, { font: '700 16px Mitr', fill: INK }); text('เพิ่มพลัง', 0, -55, { font: '700 16px Mitr', fill: '#c43f27' });
  pop();
}
function Dd(t) {
  let c;
  if (t < 24.2) c = [500, 1200, 1.35 + .02 * (t - 22.2), 0];
  else if (t < 26.6) { const u = Math.min(1, (t - 24.2) / .2); c = [670, 1210, lerp(1.4, 2.7, back(u, 1.3)) + .05 * (t - 24.4), 0]; }
  else if (t < 27.9) c = [270, 1080, 2.6, 0];
  else c = [500, 1200, 1.4, 0];
  frame(t); cam(...c);
  flat(-1800, -900, 5400, 4800, '#4a5a4a'); flat(-900, 100, 3400, 1500, '#9bb89a'); flat(-900, 1000, 3400, 600, '#6f8f6e'); flat(-900, 1560, 3400, 600, '#3d4a3d');
  for (let r = 0; r < 2; r++) { flat(60, 420 + r * 220, 520, 14, '#4a5a4a'); for (let q = 0; q < 5; q++) { shape(rr(80 + q * 100, 340 + r * 220, 62, 80, 14), { fill: ['#e8833a', '#6bc5ff', '#ffd24a', '#ff8fb0', '#e8833a'][q], lw: 6 }); } }
  flat(780, 360, 220, 300, '#d6f3ff'); stroke([[780, 510], [1000, 510]], 5);
  const glug = t > 28.3, gl = ss(seg(t, 29.4, 29.6)) * (t < 30.6 ? 1 : 0);
  // mate behind the bench
  const drink = ss(seg(t, 28.2, 28.6)), bot = (x, y) => { push(); rotate(-1.15 * drink); bottle(true, t); pop(); };
  person({ kind: 'mate', x: 720, y: 1610, s: .85, flip: -1, look: [-1, 0], lid: .05, brow: [-.3, -.3], browY: -8, glow: gl > .5, tilt: -.1 * drink,
    mouth: { o: drink > .5 ? 0 : .3, w: 1.4, sm: 1.2 }, blink: false, sq: 1 + .01 * Math.sin(tq(t) * 3),
    armR: { h: [lerp(60, -62, drink), lerp(-40, -50, drink)], bend: 12 }, armL: { h: [60, -70], bend: -14, fist: true }, holdR: bot });
  flat(-100, 1400, 1300, 170, '#e8833a'); stroke([[-100, 1400], [1200, 1400]], 8); flat(-100, 1440, 1300, 130, '#c4651f');
  for (let k = 0; k < 3; k++) shape(rr(60 + k * 90, 1350, 56, 50, 8), { fill: ['#ffd24a', '#6bc5ff', '#ff8fb0'][k], lw: 6 });
  const wob = Math.sin(t * 5) * .03;
  person(hero(t, { x: 270, y: 1625, flip: 1, look: [1, 0], lid: .55, brow: [.7, -.3], tilt: wob, sweat: t > 26.4 && t < 29,
    armR: { h: [-50, 70], bend: 18 }, armL: { h: [50, 70], bend: -18 } }));
  if (gl) for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + t * 6, r = 130 + hash(k + Math.floor(t * 12)) * 40; stroke([[620 + Math.cos(a) * r, 1200 + Math.sin(a) * r], [620 + Math.cos(a) * (r + 30), 1200 + Math.sin(a) * (r + 30)]], 7, { line: '#9bffb5' }); }
  if (t > 29.4 && t < 30.6) { reset(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(125,255,155,${.1 + .08 * (Math.floor(t * 12) % 2)})`; g.fillRect(0, 0, W, H); }
}

// ———————————————————— E: rooftop dance ————————————————————
const BEAT = .5;
function Ee(t) {
  const u = eio(seg(t, 30.8, 35.0)); const c = [lerp(720, 540, u), lerp(950, 960, u), lerp(3.9, 1.0, u), 0];
  const b = (t - 30.6) / BEAT, drop = ss(seg(t, 34.6, 35.0));
  frame(t); cam(...c);
  sky(['#ff8f6b', '#ffa57a', '#ffbd8a', '#ffd7a0', '#ffe7b8'], -900, 1000); flat(-900, 1000, 3400, 1200, '#6a4a5a');
  shape(ell(540, 800, 150, 150, 30), { fill: '#fff3c4', lw: 0, line: null });
  for (let x = -300, k = 0; x < 1400; x += 110, k++) flat(x, 740 + (k % 4) * 40, 100, 300, '#7a4a6a');
  flat(-900, 1030, 3400, 380, '#b46a4d'); for (let y = 1090; y < 1400; y += 60) { stroke([[-900, y], [2000, y]], 4, { line: '#8e4e37' }); }
  // zombies below
  const dz = (x, y, s, i, tie) => {
    const ph = b + i * .25, hop = Math.abs(Math.sin(ph * Math.PI)) * 30 * s * drop, sw = Math.sin(ph * Math.PI) * drop;
    person(zomb(t, { x, y: y - hop, s, flip: i % 2 ? 1 : -1, tie, lean: .08 * sw, tilt: .12 * sw, legs: [[10 * sw, 0], [-10 * sw, 0]],
      armR: { h: [60, -100 * drop + 100 * (1 - drop)], bend: 20 }, armL: { h: [-60, -80 * Math.cos(ph * Math.PI) * drop - 100 * (1 - drop) * 0 + 100 * (1 - drop)], bend: -20 },
      mouth: { o: .3, w: 1.3, sm: .9 * drop - .3 }, lid: .15 }));
  };
  [[120, 1540, .62], [330, 1540, .62], [750, 1540, .62], [960, 1540, .62]].forEach(([x, y, s], i) => dz(x, y, s, i));
  const pul = Math.max(0, 1 - ((b % 1) + 1) % 1 * 2.2) * drop;
  shape(rr(440, 1440, 200, 120, 14), { fill: '#2b2b3c', lw: 7 }); [490, 590].forEach(x => shape(ell(x, 1500, 36 + pul * 6, 36 + pul * 6, 20), { fill: '#d6d6e8', lw: 6 }));
  if (drop) for (let k = 0; k < 2; k++) shape(ell(540, 1500, 130 + ((t * 2 + k / 2) % 1) * 380, 90 + ((t * 2 + k / 2) % 1) * 280, 30), { fill: null, lw: 6, line: `rgba(255,255,255,${.55 * (1 - ((t * 2 + k / 2) % 1))})` });
  [[200, 1760, .85, 1], [880, 1760, .85, 3]].forEach(([x, y, s, i]) => dz(x, y, s, i));
  // number 7 catches the popcorn
  const toss = seg(t, 38.6, 39.4), up = ss(seg(t, 38.8, 39.2));
  dz(540, 1760, .85, 2, true);
  // hero on the wall
  const sw = Math.sin(t * 4) * 18;
  [-1, 1].forEach(i => { shape(spline([[720 + i * 32, 1000], [720 + i * 34 + sw * i * .3, 1130], [720 + i * 38 + sw, 1250]], false, 6), { fill: null, lw: 58, line: INK }); shape(spline([[720 + i * 32, 1000], [720 + i * 34 + sw * i * .3, 1130], [720 + i * 38 + sw, 1250]], false, 6), { fill: null, lw: 44, line: '#2a3350' }); shape(ell(720 + i * 38 + sw + 10, 1262, 40, 18, 22), { fill: '#f4f1ea', lw: 7 }); });
  const chew = Math.abs(Math.sin(t * 8)) * (t > 31.5 ? 1 : 0);
  person(hero(t, { x: 720, y: 1205, sit: true, flip: 1, look: [-.3, .8], lid: .45, tilt: .06, brow: [0, 0], mouth: { o: chew * .25, w: 1, sm: .5 },
    armR: { h: [-25, 97], bend: 14 }, armL: { h: [25, 97], bend: -14 } }));
  shape([[655, 1000], [785, 1000], [770, 860], [670, 860]], { fill: '#fff', lw: 7, shade: () => [680, 710, 740].forEach(x => flat(x, 850, 14, 160, '#e8392b')) });
  [[680, 850, 28], [715, 838, 32], [752, 852, 28], [698, 820, 24], [735, 818, 26]].forEach(([x, y, r]) => shape(ell(x, y, r, r * .9, 14), { fill: '#fff3c4', lw: 5 }));
  flat(-900, 1000, 3400, 70, '#d8cdb8'); stroke([[-900, 1000], [2000, 1000]], 8); flat(-900, 1070, 3400, 30, '#a89d88');
  if (toss > 0 && toss < 1) for (let k = 0; k < 3; k++) { const v = clamp(toss - k * .06), px = lerp(720, 540, v), py = lerp(930, 1380, v) - Math.sin(v * Math.PI) * 360; if (v > 0 && v < 1) shape(ell(px, py, 14, 12, 12), { fill: '#fff3c4', lw: 5 }); }
}

// ———————————————————— overlays ————————————————————
function pill(x, y, w, label, col, born, t, press) {
  const u = t - born; if (u < 0) return; const k = back(clamp(u / .35), 1.6) * (1 - .1 * press);
  reset(); translate(x, y); scale(k);
  shape(rr(-w / 2, -58, w, 116, 58), { fill: col, lw: 8 });
  text(label, 26, 4, { font: '700 54px Mitr', fill: '#fff', outlineW: 0 });
  shape(spline([[-w / 2 + 62, 14], [-w / 2 + 30, -10], [-w / 2 + 38, -32], [-w / 2 + 62, -22], [-w / 2 + 86, -32], [-w / 2 + 94, -10]], true, 5), { fill: '#fff', lw: 5 });
  reset();
}
function overlay(t) {
  frame(t); reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  const sec = secAt(t), s0 = SEC.find(s => s[0] === sec)[1];
  const tag = TAGS.findLast(([a]) => t >= a);
  if (tag && t - tag[0] < 3.2) { const n = Math.min(tag[1].length, Math.floor((t - tag[0]) * 40)); g.font = '60px VT323'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = tag[2]; const s = tag[1].slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ''); g.strokeText(s, 56, 120); g.fillText(s, 56, 120); }
  if (t > 35.8) { pill(540, 420, 520, 'กดไลก์', '#ff4f87', 35.8, t, t > 37.5 && t < 37.7); }
  if (t > 36.3) { pill(540, 570, 600, 'กดติดตาม', '#2ec4b6', 36.3, t, t > 37.9 && t < 38.1); }
  if (t > 37.5 && t < 38.4) for (let k = 0; k < 6; k++) { const u = (t - 37.5) / .9, a = -Math.PI / 2 + (k - 2.5) * .4; shape(spline([[0, 8], [-10, -6], [-4, -16], [0, -10], [4, -16], [10, -6]], true, 4).map(([x, y]) => [x + 540 + Math.cos(a) * u * 260 - 0, y + 420 + Math.sin(a) * u * 260]), { fill: '#ff4f87', lw: 5 }); }
  // subtitles: Mitr, white with a heavy dark outline, wrapped to the safe width
  const cue = SUBS.find(c => t >= c.t0 && t < c.t1);
  if (cue) {
    g.font = '700 50px Mitr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const seg_ = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(cue.text)].map(x => x.segment), lines = [''];
    for (const w of seg_) { if (g.measureText(lines.at(-1) + w).width > 990 && lines.at(-1)) lines.push(''); lines[lines.length - 1] += w; }
    lines.forEach((l, i) => { const y = 1590 - (lines.length - 1 - i) * 78 + (lines.length - 1) * 0; g.lineWidth = 15; g.strokeStyle = INK; g.strokeText(l.trim(), 540, y); g.fillStyle = '#fff'; g.fillText(l.trim(), 540, y); });
  }
}

function render(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  ({ A, B, C, D: Dd, E: Ee })[secAt(Math.min(t, DUR - 1e-3))](t);
  overlay(t);
}
window.render = new URLSearchParams(location.search).has('cover') ? cover : render; window.DUR = DUR; window.EV = EV; window.SUBS = SUBS; window.MUTE = MUTE; window.READY = true;
