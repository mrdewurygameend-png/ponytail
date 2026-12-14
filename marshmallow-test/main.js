// main.js: Marshmallow Test (1s vs 1m). render(t) draws the whole frame; everything else (sound, subtitles) reads story.js.
import { clamp, lerp, hash, TAU, ss, eio, eo, back, seg } from '/core/lib.js';
import * as T from './toon.js';
import { PAL, eye, mouth, hand, star, sweat } from './face.js';
import { FONT, lit, mixc, MOODS, moodAt, background, tongue, stoveFlame, fireOn, puffs, foam, mm, mmCol, robot } from './world.js';
import { DUR, CUTS, LT, BITE, SCREAM, SIL, HOLO, TING, SUBS } from './story.js';
const { W, H, INK, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, push, pop, translate, rotate, scale } = T;
const cv = document.getElementById('c'); const g = T.init(cv);
let LIPS = {}, VD = {};

// ---------- keyframe helpers (smoothstep between keys; equal times = hard cut) ----------
function kf(t, a) {
  if (t <= a[0][0]) return a[0][1];
  for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) return lerp(a[i][1], a[i + 1][1], ss((t - a[i][0]) / (a[i + 1][0] - a[i][0])));
  return a[a.length - 1][1];
}
function kfv(t, a) {
  if (t <= a[0][0]) return a[0][1].slice();
  for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) { const u = ss((t - a[i][0]) / (a[i + 1][0] - a[i][0])); return a[i][1].map((v, d) => lerp(v, a[i + 1][1][d], u)); }
  return a[a.length - 1][1].slice();
}
const sceneOf = t => CUTS.findIndex(c => t < c) < 0 ? 5 : CUTS.findIndex(c => t < c);   // 0..5

// ---------- camera [x, y, zoom] ----------
const CAM = [
  [0, [700, 1600, 1.75]], [2.1, [560, 1010, 1.0]], [4.9, [560, 985, 1.14]],
  [5.0, [560, 1000, 1.0]], [5.85, [300, 1170, 2.1]], [6.9, [300, 1170, 2.1]], [7.55, [470, 1080, 1.35]],
  [7.6, [585, 830, 2.5]], [11.95, [585, 848, 2.68]],
  [12.0, [560, 1000, 1.0]], [13.2, [560, 1000, 1.0]], [13.6, [290, 1250, 2.0]], [18.3, [560, 900, 1.6]], [18.9, [580, 840, 2.2]], [21.95, [584, 846, 2.35]],
  [22.0, [540, 980, 1.1]], [23.6, [380, 930, 1.2]], [29.0, [770, 930, 1.35]], [29.7, [610, 880, 1.7]], [30.4, [600, 850, 2.1]], [33.95, [600, 838, 2.45]],
  [34.0, [540, 1020, 1.5]], [39.5, [560, 985, 1.0]], [39.95, [585, 830, 2.4]], [40.95, [585, 840, 2.5]], [41.6, [570, 990, 1.05]], [44.55, [560, 985, 1.08]],
  [44.6, [560, 985, 1.08]], [45.4, [565, 975, 1.2]],
  [45.4, [560, 1110, 1.15]], [48.0, [560, 1010, 1.05]], [50, [560, 1005, 1.08]],
];
function camera(t) {
  const [x, y, z] = kfv(t, CAM);
  let amp = 0, rot = 0;
  if (t > 19.0 && t < 21.5) amp = 12 * (1 - seg(t, 19.0, 21.5) * .6);
  if (t > 34 && t < 44.5) { const k = seg(t, 35, 40.5); amp = 3 + 14 * k * k; rot = .018 * Math.sin(t * TAU * 1.6) * (.3 + k); }
  if (t > 40.0 && t < 44) amp = Math.max(amp, 22);
  const n = Math.floor(t * 24);
  return { x, y, z, rot, sx: (hash(n * 1.7) - .5) * amp, sy: (hash(n * 3.3 + 5) - .5) * amp };
}
function applyCam(c, p) {
  T.reset();
  translate(W / 2 + c.sx * p, H / 2 + c.sy * p); rotate(c.rot);
  const z = 1 + (c.z - 1) * p; scale(z); translate(-(540 + (c.x - 540) * p), -(960 + (c.y - 960) * p));
}

// ---------- who speaks, and the mouth ----------
const BOY = ['b1', 'b2', 'b3', 'b4', 'b5'];
function lip(t) {
  for (const id of BOY) {
    const s = LT[id], d = VD[id] || 1; if (t >= s && t < s + d) { const L = LIPS[id], i = Math.floor((t - s) * 12) * 2; return { o: L.o[Math.min(i, L.o.length - 1)], b: L.b[Math.min(i, L.b.length - 1)] }; }
  }
  return null;
}

// ---------- the boy's performance ----------
const HC = [600, 770];
function boyState(t) {
  const sc = sceneOf(t), L = t - CUTS[Math.max(0, sc - 1)];
  const s = { tilt: 0, dx: 0, dy: 0, brow: [0, 0], bang: [0, 0], lid: [0, 0], wink: 0, look: [0, 0], o: 0, w: 1, sm: .6, skew: 0, chew: 0, blush: 0, puff: 0, bulge: 0, sweat: 0, spark: 0, soot: 0, halo: 0, ghost: 0, yaw: 0, red: 0, shake: 0 };
  const chew = (t0, t1, f = 2.4, a = .16) => { if (t > t0 && t < t1) { s.chew = 1; s.o = a * (.5 + .5 * Math.sin((t - t0) * TAU * f)); } };
  if (sc === 0) {                                   // smug host: wink, grin
    s.sm = 1.1; s.w = 1.05; s.brow = [.2, .45]; s.tilt = .04 * Math.sin(t * 2);
    s.wink = Math.max(s.wink, clamp(1 - Math.abs(t - 2.25) / .22) * 1);
    s.look = [-.3, .1]; if (t > 3.9) s.look = [-.7, .5];
    s.blush = .35;
  } else if (sc === 1) {                            // 1 s: nothing happens
    s.lid = [.45, .45]; s.brow = [-.1, -.1]; s.sm = -.25; s.w = .95; s.look = [-.6, .35];
    if (t > 5.4 && t < 7.6) { s.brow = [.2, .2]; s.look = [-.7, .55]; s.lid = [.25, .25]; }
    if (t > 7.1 && t < 7.6) s.look = [0, .45];
    if (t >= 7.6) { s.look = [.1, .5]; s.lid = [.5, .5]; s.sm = -.5; s.tilt = -.03; }
    chew(8.45, 9.6, 2.1, .2); if (s.chew) { s.sm = -.55; s.dx = 5 * Math.sin((t - 8.45) * TAU * 1.05); }
    if (t > 8.2 && t < 8.45) { s.bulge = .0; s.brow = [.3, .3]; }
    const l = lip(t); if (l) { s.o = l.o * .8; s.w = lerp(.8, 1.15, l.b); s.brow = [.45, -.1]; s.look = [.2, 0]; s.lid = [.35, .35]; }
    if (t > 10.9 && t < 11.9) { s.o = .18 * Math.sin(seg(t, 10.9, 11.4) * Math.PI); s.dy = 12 * seg(t, 10.9, 11.4); s.lid = [.7, .7]; s.sm = -.8; s.tilt = -.05; s.brow = [-.35, -.35]; }
  } else if (sc === 2) {                            // 10 s: eager, then burnt
    s.sm = 1.0; s.brow = [.3, .3]; s.look = [-.7, .5];
    if (t < 13.3) { s.sm = 1.2; s.look = [.2, 0]; s.brow = [.5, .5]; }
    if (t > 13.5 && t < 18.8) { s.look = [-.85, .65]; s.sm = .5; s.brow = [.35, .35]; s.dy = 4 * Math.sin(t * 3); }
    if (t > 16.5 && t < 18.8) { s.sweat = 1; s.bulge = .1; }
    if (t >= BITE[1] - .15 && t < 20.9) {
      const k = seg(t, BITE[1], BITE[1] + .12); s.bulge = k; s.brow = [.9, .9]; s.bang = [.6, -.6]; s.red = k; s.blush = 0; s.o = .3 + .35 * Math.abs(Math.sin(t * TAU * 5)); s.sweat = 1; s.sm = -.4;
      s.shake = 5 * k; s.dy = -8 * k;
    }
    const l = lip(t); if (l) { s.o = Math.max(s.o, l.o * 1.1); s.w = lerp(.85, 1.2, l.b); }
    if (t > 20.9) { s.bulge = .25; s.red = .5; s.o = .1; s.sm = -.2; s.sweat = 1; s.brow = [.4, .4]; }
  } else if (sc === 3) {                            // 30 s: bliss
    s.sm = .6; s.lid = [.2, .2]; s.brow = [.05, .05]; s.look = [-.7, .55];
    if (t < 23.7) { s.lid = [.3, .3]; s.brow = [-.2, -.2]; s.bang = [.4, .4]; s.sm = .2; s.look = [.3, 0]; }
    if (t > 28 && t < 30) { s.look = [-.5, .25]; s.brow = [.3, .3]; s.sm = .8; }
    if (t >= BITE[2]) {
      const k = seg(t, BITE[2], BITE[2] + .5); s.chew = 1; s.o = .14 * (.5 + .5 * Math.sin((t - BITE[2]) * TAU * 1.6)); s.spark = seg(t, 30.5, 30.8); s.look = [0, 0]; s.sm = 1.2 + .4 * k; s.blush = .75 * k; s.puff = .6 * k; s.lid = [0, 0]; s.brow = [.55, .55];
      s.tilt = .08 * Math.sin((t - BITE[2]) * 1.8); s.dy = -10 * k; s.halo = seg(t, 30.8, 31.4); s.ghost = seg(t, 31.2, 33.9);
    }
    const l = lip(t); if (l) { s.o = Math.max(s.o, l.o * .9); s.w = lerp(.85, 1.15, l.b); }
    s.yaw = clamp((camera(t).x - 570) / 260, -1, 1) * (t < 30 ? 1 : 0);
  } else if (sc === 4) {                            // 1 min: flame, panic
    s.look = [-.8, .6]; s.sm = .2; s.brow = [.2, .2]; s.lid = [.25, .25];
    if (t > 36.5) { s.brow = [.6, .6]; s.bang = [.4, -.4]; s.sweat = 1; s.sm = -.3; s.lid = [0, 0]; s.look = [-.4, .3]; }
    if (t > 38.2 && t < 39.8) { s.puff = 1; s.o = .1; s.sm = 0; s.look = [-.2, .1]; s.dy = -6; s.red = .35; }
    if (t >= 39.8) { s.bulge = .8; s.brow = [1, 1]; s.bang = [.7, -.7]; s.sweat = 1; s.sm = -.5; s.lid = [0, 0]; s.shake = 6; }
    const l = lip(t); if (l) { s.o = Math.max(s.o, l.o * 1.2); s.w = lerp(.85, 1.2, l.b); }
    if (t >= BITE[3]) { s.bulge = 1; s.o = 1; s.w = 1.15; s.red = 1; s.shake = 12; s.dy = -14; s.sm = -.6; }
    if (t > 42.7) { s.bulge = .5; s.o = .35; s.red = .6; s.shake = 4; s.dy = 0; s.sm = -.2; }
    if (t > 43.8) { s.bulge = 0; s.o = 0; s.lid = [.6, .6]; s.sm = -.6; s.shake = 0; s.red = 0; s.look = [0, .2]; s.brow = [-.1, -.1]; s.bang = [0, 0]; }
    s.soot = seg(t, 41.4, 43.0) * .9;
  } else {                                          // outro: soot, dry smile
    s.soot = 1; s.lid = [.35, .35]; s.sm = .5; s.w = 1.05; s.brow = [.1, .3]; s.look = [.1, 0]; s.tilt = .03;
    if (t > 48.4) s.look = [.2, 0]; s.sweat = t > 46.5 && t < 47.5 ? 1 : 0;
    const l = lip(t); if (l) { s.o = l.o * .9; s.w = lerp(.9, 1.15, l.b); s.brow = [.45, .1]; s.look = [.2, 0]; s.lid = [.3, .3]; s.sm = .3; }
    if (t > 48.5) { s.sm = 1.1; s.o = 0; s.lid = [.2, .2]; s.look = [.15, -.05]; }
  }
  // blink
  const bl = (t * 1.0) % 3.1; if (bl < .12 && !s.bulge && !s.wink) { s.lid = s.lid.map(v => Math.max(v, 1 - Math.abs(bl - .06) / .06 * .9)); }
  return s;
}

// where the skewer's hand and the marshmallow tip are: [hx, hy, tx, ty]
const REST = [415, 1010, 300, 730], MOUTH = [505, 1040, 574, 896], FLAME = [470, 1112, 262, 1192];
const ARM_A = [
  [0, REST], [4.6, REST], [5.0, REST], [5.5, [470, 1130, 150, 1228]], [5.85, [330, 1140, 140, 1232]], [6.25, [540, 1140, 360, 1232]], [7.0, [480, 1050, 330, 960]],
  [7.55, MOUTH], [8.3, MOUTH], [8.8, [440, 1060, 350, 1010]], [10.6, [440, 1060, 350, 1010]], [11.95, [440, 1060, 350, 1010]],
  [12.0, REST], [13.0, REST], [13.55, FLAME], [18.5, FLAME], [18.95, MOUTH], [19.0, MOUTH], [19.7, [440, 1060, 350, 1010]], [21.0, [440, 1060, 350, 1000]], [21.95, [440, 1060, 350, 1000]],
  [22.0, REST], [23.5, REST], [23.9, FLAME], [29.2, FLAME], [29.95, MOUTH], [30.3, MOUTH], [31.1, [450, 1060, 380, 1020]], [33.0, [450, 1060, 380, 1020]], [33.95, [440, 1050, 360, 990]],
  [34.0, REST], [35.0, REST], [35.35, FLAME], [38.9, FLAME], [39.4, [480, 1020, 400, 900]], [40.1, [470, 1030, 350, 945]], [40.95, [505, 1035, 570, 892]], [41.9, [430, 1010, 330, 840]], [43.5, [430, 1000, 340, 900]], [44.6, [430, 1000, 340, 900]],
  [45.4, [400, 1220, 300, 1000]], [50, [400, 1220, 300, 1000]],
];
const MM_C = t => {   // doneness of the marshmallow in hand
  if (t < 12) return t < 6.3 ? 0 : .03;
  if (t < 22) return t < 13.55 ? 0 : lerp(0, .44, ss(seg(t, 13.55, 18.6)));
  if (t < 34) return t < 23.9 ? 0 : lerp(0, .72, ss(seg(t, 23.9, 29.4)));
  return t < 35.4 ? 0 : lerp(0, 1, seg(t, 35.4, 39.4));
};
const RESULT = [.03, .44, .72, 1];

// ---------- drawing the boy ----------
function drawBoy(t, s, bob) {
  const [cx, cy] = HC; const sh = s.shake ? [(hash(Math.floor(t * 24) * 2.1) - .5) * s.shake, (hash(Math.floor(t * 24) * 4.7) - .5) * s.shake] : [0, 0];
  push(); translate(0, bob);
  // hood + torso
  const tor = spline([[cx - 140, cy + 190], [cx - 260, cy + 235], [cx - 310, cy + 330], [cx - 300, cy + 640], [cx + 300, cy + 640], [cx + 310, cy + 330], [cx + 260, cy + 235], [cx + 140, cy + 190]], true, 8);
  shape(ell(cx, cy + 215, 200, 70, 24), { fill: '#2b3664', lw: 7 });
  lit(tor, '#4a5a9a', '#34417a', -26, -10, { lw: 7 });
  stroke([[cx - 45, cy + 215], [cx - 58, cy + 330]], 10, { line: '#37c2b4' }); stroke([[cx + 45, cy + 215], [cx + 56, cy + 320]], 10, { line: '#37c2b4' });
  dot(cx - 58, cy + 336, 9, '#37c2b4'); dot(cx + 56, cy + 326, 9, '#37c2b4');
  shape(rr(cx + 120, cy + 300, 64, 64, 12), { fill: '#37c2b4', lw: 6 }); stroke([[cx + 134, cy + 322], [cx + 166, cy + 322]], 5); stroke([[cx + 134, cy + 342], [cx + 156, cy + 342]], 5);
  pop();
  // head
  push(); translate(cx + sh[0] + s.dx, cy + bob + sh[1] + s.dy); translate(0, 190); rotate(s.tilt); translate(0, -190);
  const ys = s.yaw * 26;
  shape(rect(-60, 150, 120, 90), { fill: PAL.skinS, lw: 6 });
  for (const sx of [-1, 1]) shape(ell(sx * 176, 20, 30, 38, 16), { fill: PAL.skin, lw: 6 });
  const face = spline([[0, -190], [110, -165], [170, -90], [178, 10], [150, 105], [80, 172], [0, 192], [-80, 172], [-150, 105], [-178, 10], [-170, -90], [-110, -165]], true, 8);
  const skin = s.red ? mixc(PAL.skin, '#ff6a4a', s.red * .75) : PAL.skin, skinS = s.red ? mixc(PAL.skinS, '#e0452e', s.red * .6) : PAL.skinS;
  lit(face, skin, skinS, -22, -14, { lw: 7 });
  // cheeks
  if (s.blush > 0 || s.puff > 0) for (const sx of [-1, 1]) shape(ell(sx * (112 + 16 * s.puff) + ys, 76, 38 + 26 * s.puff, 24 + 16 * s.puff, 18), { fill: '#ff8f82', alpha: clamp(s.blush + s.puff * .6) * .75, stroke: false });
  if (s.soot > 0) shape(spline([[-150, -70], [-60, -96], [60, -96], [150, -70], [162, 40], [122, 124], [50, 164], [-50, 164], [-124, 124], [-162, 40]], true, 6), { fill: '#1d1a1f', alpha: .62 * s.soot, stroke: false, boil: 1 });
  // hair (behind the glasses)
  const fan = (t > 19.7 && t < 21.9) ? 1 : 0, wv = i => fan * 22 * Math.sin(t * 28 + i) + 4 * Math.sin(t * 3 + i * 1.7);
  const hairPts = [[-174, -10], [-196, -96], [-168, -196], [-96, -250], [-70, -300], [-30, -240], [10, -290], [40, -236], [96, -296], [128, -236], [176, -190], [200, -96], [176, -10], [152, -64], [118, -104], [78, -66], [36, -118], [-8, -72], [-52, -122], [-98, -70], [-142, -104], [-152, -52]].map((p, i) => [p[0] + (p[1] < -230 ? wv(i) : 0) + (p[1] < -100 ? ys * .6 : 0), p[1]]);
  lit(hairPts, PAL.hair, PAL.hairS, -18, -14, { lw: 7 });
  // eyebrows
  const winkY = s.wink > .5 ? 16 : 0;
  // angry/worried: bang > 0 raises the inner end
  for (const [sx, k, a] of [[-1, s.brow[0], s.bang[0]], [1, s.brow[1], s.bang[1]]]) {
    const y = -112 - k * 34 + (sx === 1 ? winkY : 0), x = sx * 74 + ys;
    shape(noodle([x - sx * 52, y - a * 18], [x + sx * 52, y + a * 14], 9, 24, 18), { fill: PAL.hair, lw: 6 });
  }
  // eyes inside round glasses
  const ex = [-80 + ys, 80 + ys], ey = -12;
  for (let i = 0; i < 2; i++) {
    const big = 1 + s.bulge * .15;
    shape(ell(ex[i], ey, 68 * big, 70 * big, 28), { fill: '#e8f6ff', lw: 8, alpha: 1 });
    eye(ex[i], ey, 50 * big, 56 * big, { lid: s.lid[i], look: [s.look[0], s.look[1]], pupil: 6.5 - s.bulge * 2.5, skin: skin, closed: i === 1 && s.wink > .5, lw: 6, jitter: s.shake ? (hash(Math.floor(t * 24) + i) - .5) * 4 : 0, spark: s.spark > .5 ? 1 : 0 });
    shape(ell(ex[i], ey, 68 * big, 70 * big, 28), { lw: 9, stroke: true });
  }
  stroke([[ex[0] + 68, ey - 6], [ex[1] - 68, ey - 6]], 9);
  stroke([[ex[0] - 66, ey - 8], [-176, -6]], 7); stroke([[ex[1] + 66, ey - 8], [176, -6]], 7);
  // nose + mouth
  stroke(quad([ys + -8, 44], [ys + 6, 58], [ys + 14, 44], 8), 6);
  const mo = clamp(s.o + (s.puff ? 0 : 0));
  if (s.puff > .9 && s.o < .2) { shape(ell(ys, 112, 22, 14, 14), { fill: PAL.mouthIn, lw: 6 }); }
  else mouth(ys, 112, 78, { o: mo, w: s.w, sm: s.sm, skew: s.skew, lw: 6 });
  if (s.sweat) { sweat(-134 + ys, -150 + 14 * Math.sin(t * 4), 1); sweat(150 + ys, -120 + 20 * ((t * 1.3) % 1), .8); }
  if (s.halo > 0) { shape(ell(0, -300 - 14 * Math.sin(t * 4), 120 * s.halo, 26 * s.halo, 24), { fill: null, lw: 12, stroke: true, line: '#ffd23a' }); }
  pop();
  // ghost leaving the body (flat translucent)
  if (s.ghost > 0) {
    const gy = cy - 330 - 220 * s.ghost, gx = cx + 40 * Math.sin(t * 3); const a = Math.sin(Math.PI * s.ghost) * .85;
    shape(spline([[gx - 70, gy + 80], [gx - 90, gy], [gx - 40, gy - 70], [gx + 40, gy - 70], [gx + 90, gy], [gx + 70, gy + 80], [gx + 30, gy + 60], [gx, gy + 100], [gx - 30, gy + 60]], true, 6), { fill: '#ffffff', alpha: a * .8, lw: 5 });
    dot(gx - 24, gy - 10, 7, INK); dot(gx + 24, gy - 10, 7, INK); stroke(arc(gx, gy + 12, 16, 14, .2, 2.9, 10), 5);
  }
}

// ---------- the table, stove, board and cards ----------
function drawTable(t, M, trialIdx) {
  push();
  const top = spline([[-560, 1300], [1640, 1300], [1760, 1780], [-720, 1780]], true, 2);
  lit(top, M.table, mixc(M.table, '#000000', .18), 0, -12, { lw: 7 });
  for (const y of [1385, 1480, 1580, 1688]) stroke([[-700 + (y - 1300) * .22, y], [1700 - (y - 1300) * .22, y]], 4, { line: mixc(M.table, '#000000', .35), boil: .6 });
  for (const [x, y0, y1] of [[120, 1300, 1385], [760, 1385, 1480], [330, 1480, 1580], [900, 1580, 1688], [-120, 1580, 1688]]) stroke([[x, y0], [x + 4, y1]], 4, { line: mixc(M.table, '#000000', .35), boil: .6 });
  shape(rect(-760, 1780, 2600, 800), { fill: M.apron, lw: 7 });
  // stove
  lit(rr(96, 1290, 334, 170, 24), '#9aa3ab', '#6d767f', -18, -14, { lw: 7 });
  shape(ell(265, 1292, 98, 22, 24), { fill: '#2b2f36', lw: 6 });
  for (const dx of [-60, 0, 60]) shape(rect(265 + dx - 8, 1264, 16, 26), { fill: '#454b55', lw: 5 });
  for (let i = 0; i < 5; i++) stroke([[130 + i * 20, 1400], [130 + i * 20, 1438]], 5);
  shape(ell(392, 1380, 28, 28, 18), { fill: '#e0483a', lw: 6 }); stroke([[392, 1380], [404, 1362]], 6);
  // board with the four skewers
  lit(rr(590, 1372, 440, 196, 20), '#d6a86b', '#a87c44', -10, -12, { lw: 7 });
  const WIN = [[5, 12], [12, 22], [22, 34], [34, 45.4]];
  for (let i = 0; i < 4; i++) {
    const taken = t >= WIN[i][0] && t < WIN[i][1], done = t >= WIN[i][1];
    const bx = 625 + i * 98, by = 1545, tx_ = bx + 52, ty_ = 1425, ang = Math.atan2(ty_ - by, tx_ - bx);
    stroke([[bx - 8, by + 14], [tx_, ty_]], 8, { line: '#a87c44' }); stroke([[bx - 8, by + 14], [tx_, ty_]], 4, { line: '#e8c48a', boil: 0 });
    if (taken) continue;
    const c = done ? RESULT[i] : 0;
    for (const u of [.66, .88]) mm(lerp(bx, tx_, u) , lerp(by, ty_, u), ang - Math.PI / 2 + Math.PI / 2, c, { s: .72, roll: u });
  }
  // sign cards
  for (let i = 0; i < 4; i++) {
    const act = i === trialIdx, x = 560 + i * 130, y = 1700 - (act ? 14 : 0);
    shape([[x - 62, y], [x + 62, y], [x + 54, y - 96], [x - 54, y - 96]], { fill: act ? '#ffe9a8' : '#f6efd9', lw: 6 });
    text(['1s', '10s', '30s', '1m'][i], x, y - 46, { font: '700 54px ' + FONT, fill: INK });
  }
  pop();
}

// ---------- arms, skewer, fire ----------
function drawArms(t, s, bob) {
  const sc = sceneOf(t), cx = HC[0], cy = HC[1] + bob;
  // skewer arm (A)
  const a = kfv(t, ARM_A); const jit = (t > 13.55 && t < 18.5) || (t > 35.35 && t < 39.5) ? [(hash(Math.floor(t * 24)) - .5) * 4, (hash(Math.floor(t * 24) + 3) - .5) * 4] : [0, 0];
  let [hx_, hy_, tx_, ty_] = a; hx_ += jit[0]; tx_ += jit[0]; hy_ += jit[1]; ty_ += jit[1];
  const shA = [cx - 250, cy + 300], shB = [cx + 250, cy + 300];
  const sleeve = '#4a5a9a', sleeveS = '#34417a';
  const arm = (p, q, bend) => { const pts = noodle(p, q, bend, 100, 78); lit(pts, sleeve, sleeveS, -14, -10, { lw: 7 }); };
  const hasMM = sc < 5;
  if (sc === 5) {
    // sign: "30s WIN!" held by the boy (left corner) and the robot (right corner)
    const bx = 560, by = 1195, tilt = -.04 + .02 * Math.sin(t * 2);
    arm(shA, [330, 1262], -30);
    push(); translate(bx, by); rotate(tilt);
    shape(rr(-250, -100, 500, 200, 22), { fill: '#fff3c4', lw: 8, shade: () => { fillOnly(rect(150, -110, 110, 220), '#ecd88c', { boil: 0 }); } });
    text('30s WIN!', 0, 0, { font: '700 100px ' + FONT, fill: INK });
    pop();
    hand(318, 1275, -.3, 38, PAL.skin); shape(rr(288, 1265, 60, 18, 8), { fill: '#fffdf6', lw: 5 });
    arm(shB, [790, 990], 30);
    shape(ell(805, 1012, 62, 50, 22), { fill: PAL.skin, lw: 6 });
    for (const yy of [996, 1014, 1032]) stroke([[772, yy], [846, yy + 2]], 4);
    push(); translate(778, 972); rotate(-.2); shape(rr(-27, -78, 54, 92, 26), { fill: PAL.skin, lw: 6 }); stroke([[-8, -62], [8, -62]], 4); pop();
    shape(rr(768, 1048, 76, 18, 8), { fill: '#37c2b4', lw: 5 });
    return;
  }
  // free arm (B): on the table, or up
  let hb = [800, 1275];
  if (sc === 2 && t >= 19) hb = kfv(t, [[19, [800, 1275]], [19.3, [690, 1005]], [21, [690, 1005]], [21.6, [800, 1275]]]);
  if (sc === 3 && t > 30.8) hb = kfv(t, [[30.8, [800, 1275]], [31.3, [735, 945]], [33.5, [735, 945]], [33.9, [735, 945]]]);
  if (sc === 4 && t > 39.5) hb = [820 + 26 * Math.sin(t * 20), 900 + 30 * Math.sin(t * 17)];
  arm(shB, hb, 40);
  shape(rr(hb[0] - 24, hb[1] - 62, 56, 40, 12), { fill: '#37c2b4', lw: 5 });   // watch
  hand(hb[0], hb[1], 0, 36, PAL.skin);
  // A arm + stick + marshmallow
  const dir = [tx_ - hx_, ty_ - hy_], L = Math.hypot(dir[0], dir[1]) || 1, u = [dir[0] / L, dir[1] / L];
  const back_ = [tx_ - u[0] * 340, ty_ - u[1] * 340];
  arm(shA, [hx_, hy_], -40);
  stroke([back_, [tx_, ty_]], 11, { line: '#8a5a2e' }); stroke([back_, [tx_, ty_]], 5, { line: '#d8b078', boil: 0 });
  const ang = Math.atan2(u[1], u[0]);
  const bitten = t >= BITE[Math.min(3, sc - 1 < 0 ? 0 : sc - 1)] && sc >= 1;
  const c = MM_C(t);
  if (hasMM) {
    const roll = sc === 3 ? Math.sin(t * 2.4) : 0;
    mm(tx_, ty_, ang, c, { s: bitten ? .6 : 1, roll, bite: bitten ? 1 : 0 });
    if (c > .15 && c < .8 && !bitten && sc !== 4) {   // gooey drips
      for (const dx of [-18, 16]) { const l = 16 + c * 70 + 10 * Math.sin(t * 3 + dx); shape(spline([[tx_ + dx - 9, ty_ + 36], [tx_ + dx + 9, ty_ + 36], [tx_ + dx + 5, ty_ + 36 + l], [tx_ + dx, ty_ + 44 + l], [tx_ + dx - 5, ty_ + 36 + l]], true, 5), { fill: mmCol(c), lw: 5 }); }
    }
    if (sc === 4) fireOn(tx_, ty_ - 20, t, clamp(seg(t, 36.3, 38.2)) * (t > 39.4 ? .62 : 1) * (t > 41.9 ? 0 : 1) * (bitten ? .6 : 1));
    if (bitten && BITE[sc - 1] + .0 < t && t < BITE[sc - 1] + 1.2 && sc >= 1 && sc <= 3) { /* gooey string to mouth */
      if (sc === 3 && t < 31.4) stroke([[574 + 10, 905], [tx_ - 20, ty_ + 14]], 6, { line: '#fff3d6' });
    }
  }
  hand(hx_, hy_, ang, 40, PAL.skin);
  if (sc >= 3) shape(rr(hx_ - 34, hy_ - 10, 68, 20, 8), { fill: '#fffdf6', lw: 5 });   // bandage from the 10 s round
  if (sc >= 3) stroke([[hx_ - 8, hy_ - 8], [hx_ - 8, hy_ + 10]], 3);
}

// ---------- hologram HUD, subtitles, wipe ----------
function drawHud(t) {
  if (t < HOLO || t > 44.0) return;
  T.reset(); const k0 = t < HOLO + .5 ? back((t - HOLO) / .5, 2.2) : 1, k = Math.floor(k0 * 12) / 12;
  const idx = clamp(sceneOf(t) - 1, 0, 3), x0 = 110, y0 = 110, w = 860, h = 210;
  push(); translate(540, y0 + h / 2); scale(Math.max(.01, k)); translate(-540, -(y0 + h / 2));
  shape(rr(x0, y0, w, h, 36), { fill: 'rgba(14,52,64,.88)', lw: 8, line: '#37e0e6' });
  shape(rr(x0 + 14, y0 + 14, w - 28, h - 28, 26), { fill: null, lw: 3, line: 'rgba(55,224,230,.6)', stroke: true, boil: .5 });
  if (t < CUTS[0]) {
    text('1s', 330, y0 + 92, { font: '700 130px ' + FONT, fill: '#ffb04a', outlineW: 0 });
    text('vs', 540, y0 + 96, { font: '700 80px ' + FONT, fill: '#bfeff2' });
    text('1m', 750, y0 + 92, { font: '700 130px ' + FONT, fill: '#37e0e6' });
  } else {
    const lab = ['1s', '10s', '30s', '1m'][idx], loc = t - CUTS[idx], n = [1.0, 10, 30, 60][idx];
    text(lab, 330, y0 + 92, { font: '700 130px ' + FONT, fill: ['#bfeff2', '#ff9a3c', '#ffd23a', '#ff5a4a'][idx] });
    text('รอบ ' + (idx + 1) + '/4', 700, y0 + 70, { font: '500 50px ' + FONT, fill: '#bfeff2' });
    const cnt = idx === 1 ? clamp(Math.floor(seg(t, 13.55, 18.55) * 10) + 1, 0, 10) : idx === 0 ? (t > 5.9 && t < 6.5 ? 1 : 0) : idx === 2 ? clamp(Math.floor(seg(t, 23.9, 29.4) * 30), 0, 30) : clamp(Math.floor(seg(t, 35.4, 39.8) * 60), 0, 60);
    text(cnt + ' s', 700, y0 + 128, { font: '700 48px ' + FONT, fill: '#ffffff' });
  }
  const prog = t < CUTS[0] ? 0 : clamp(([ [5, 12], [12, 22], [22, 34], [34, 44] ][idx].map((v, i) => i) , 0), 0, 1);
  const bars = [[5.9, 6.4], [13.55, 18.55], [23.9, 29.4], [35.4, 39.8]], b = t < CUTS[0] ? .5 : seg(t, ...bars[idx]);
  shape(rr(x0 + 40, y0 + h - 52, w - 80, 20, 10), { fill: '#0b2a33', lw: 5, line: '#37e0e6' });
  if (b > 0) shape(rr(x0 + 40, y0 + h - 52, Math.max(20, (w - 80) * b), 20, 10), { fill: ['#ff9a3c', '#ff9a3c', '#ffd23a', '#ff5a4a'][t < CUTS[0] ? 0 : idx], lw: 4, line: INK });
  pop();
}
function drawWipe(t) {
  for (const c of [12.0, 22.0, 34.0]) {
    const a = t - (c - .32); if (a < 0 || a > .64) continue;
    T.reset(); g.setTransform(1, 0, 0, 1, 0, 0);
    const cover = a < .32, r = lerp(0, 1800, ss((a % .32) / .32));
    g.fillStyle = '#16c8d4';
    if (cover) { g.beginPath(); g.arc(540, 230, r, 0, TAU); g.fill(); }
    else { const P = new Path2D(); P.rect(0, 0, W, H); P.moveTo(540 + r, 230); P.arc(540, 230, r, 0, TAU); g.fill(P, 'evenodd'); }
    // spiral arms + rim
    g.save(); g.translate(540, 230); g.strokeStyle = INK; g.lineWidth = 10; g.lineJoin = 'round'; g.beginPath(); g.arc(0, 0, Math.max(1, r), 0, TAU); g.stroke();
    g.strokeStyle = '#d6fbff'; g.lineWidth = 22;
    for (let i = 0; i < 3; i++) { g.beginPath(); for (let j = 0; j <= 30; j++) { const q = j / 30, ang = i * TAU / 3 + q * 3.2 + t * 9, rad = r * q; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); } g.stroke(); }
    g.restore();
  }
}
function drawSubs(t) {
  const live = SUBS.filter(s => t >= s[3] - .04 && t < s[4]);
  live.forEach((s, li) => {
    T.reset(); g.setTransform(1, 0, 0, 1, 0, 0);
    const who = s[1], col = who === 'N' ? '#ffb02e' : '#7fd4ff', name = who === 'N' ? 'ผู้บรรยาย' : 'เด็กหนุ่ม';
    const y = 1772 - (live.length - 1 - li) * 108, dim = li < live.length - 1 ? .7 : 1;
    g.save(); g.globalAlpha = dim;
    g.font = '700 54px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    let txt = s[2], lines = [txt];
    if (g.measureText(txt).width > 960) { const m = Math.ceil(txt.length / 2); let cut = txt.lastIndexOf(' ', m); if (cut < 0) cut = m; lines = [txt.slice(0, cut), txt.slice(cut).trim()]; }
    lines.forEach((ln, i) => { const yy = y + (i - (lines.length - 1) / 2) * 62; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(ln, 540, yy); g.fillStyle = '#fff'; g.fillText(ln, 540, yy); });
    g.restore();
    g.globalAlpha = dim;
    T.reset(); const py = y - (lines.length === 2 ? 98 : 62);
    shape(rr(40, py - 20, 190, 42, 21), { fill: col, lw: 5 }); g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = '700 30px ' + FONT; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 135, py + 1);
    g.globalAlpha = 1;
  });
}

// ---------- robot director ----------
function robotPose(t) {
  const sc = sceneOf(t);
  if (sc === 0) return { x: 905, y: 820, k: 1, P: { mood: 'happy', wave: t > .5 && t < 4.5 } };
  if (sc === 1) return { x: lerp(870, 800, ss(seg(t, 5, 8))), y: 930, k: .95, P: { mood: t < 7.6 ? 'wide' : 'bored' } };
  if (sc === 2) {
    if (t < 19.4) return { x: 905, y: 880, k: .95, P: { mood: t > 16 ? 'panic' : 'wide' } };
    const p = kfv(t, [[19.4, [905, 880]], [20.0, [800, 900]], [21.9, [800, 900]]]);
    return { x: p[0], y: p[1], k: .95, P: { mood: 'panic', tool: 'fan' } };
  }
  if (sc === 3) return { x: 905, y: 880, k: .95, P: { mood: t > 30.3 ? 'star' : 'happy', tool: t > 30.3 ? 'clap' : null } };
  if (sc === 4) {
    if (t < 41.4) return { x: 905, y: 850, k: .95, P: { mood: 'panic' } };
    return { x: 930, y: 890, k: 1, P: { mood: 'panic', tool: 'ext' } };
  }
  return { x: 935, y: 1075, k: .95, P: { mood: 'happy', soot: 1, hold: [[-150, 60], [-60, 100]] } };
}

// ---------- the frame ----------
function render(t) {
  T.frame(t, { amp: 1.7 });
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const M = moodAt(t), sc = sceneOf(t), cam = camera(t);
  const bob = Math.sin(t * TAU * .38) * 4 + (sc === 4 && t > 39.8 ? 0 : 0);
  applyCam(cam, .55); background(t, M);
  applyCam(cam, 1);
  const s = boyState(t);
  drawBoy(t, s, bob);
  const R = robotPose(t); robot(t, R.x, R.y, R.k, R.P);
  const trial = t < CUTS[0] ? -1 : t >= CUTS[4] ? -1 : sc - 1;
  drawTable(t, M, trial);
  // stove flame (in front of the stove, behind the skewer)
  const fl = sc === 0 ? .4 : sc === 1 ? (t > 5.7 && t < 6.5 ? 1.2 : .5) : sc === 2 ? .8 : sc === 3 ? .45 : sc === 4 ? 1 + 2.4 * seg(t, 35.5, 39.5) - (t > 41.6 ? 3 * seg(t, 41.6, 43.6) : 0) : .0;
  if (fl > 0.02) stoveFlame(t, fl);
  drawArms(t, s, bob);
  // effects
  if (sc === 2) {
    puffs(t, { x: 262, y: 1180, t0: 13.8, t1: 18.5, n: 14, rise: 220, spread: 20, r0: 14, r1: 40, life: 1.1, col: '#eceff3' });
    if (t > 19.0 && t < 21.0) puffs(t, { x: 600, y: 925, t0: 19.0, t1: 20.8, n: 14, rise: -170, spread: 95, r0: 18, r1: 50, life: 1.0, col: '#ffffff', sx: 0 });
  }
  if (sc === 1 && t > 10.9 && t < 12) puffs(t, { x: 600, y: 930, t0: 10.9, t1: 11.5, n: 4, rise: -110, spread: 30, r0: 18, r1: 50, life: 1.0, col: '#eceff3' });
  if (sc === 3) puffs(t, { x: 265, y: 1240, t0: 24, t1: 29.5, n: 12, rise: 240, spread: 18, r0: 18, r1: 56, life: 1.8, col: '#f3e6cf' });
  if (sc === 4) {
    puffs(t, { x: 262, y: 1180, t0: 36.5, t1: 44, n: 24, rise: 760, spread: 50, r0: 30, r1: 110, life: 2.6, col: '#4a4247', lw: 6, al: .85 });
    if (t > 41.0) puffs(t, { x: 600, y: 520, t0: 41.1, t1: 43.6, n: 10, rise: 420, spread: 150, r0: 40, r1: 110, life: 1.8, col: '#5a5056', al: .55 });
    if (t > 42.0 && t < 44.3) for (let i = 0; i < 9; i++) { const a = t > 43.6 ? 1 - seg(t, 43.6, 44.3) : seg(t, 42.0 + i * .08, 42.5 + i * .08); const px = 600 + (hash(i * 2.2) - .5) * 300, py = 760 + (hash(i * 5.1) - .5) * 280 + (t > 43.6 ? 60 * seg(t, 43.6, 44.3) : 0); shape(ell(px, py, 46 * a + 4, 38 * a + 4, 14), { fill: '#f7fbff', lw: 5 }); }
    if (t > 41.5) { const R2 = robotPose(t); foam(t, { x: R2.x - 190 * R2.k, y: R2.y - 40 * R2.k, tx_: 600, ty_: 900, t0: 41.7, t1: 44.3 }); }
  }
  if (sc === 5 || (sc === 4 && t > 44)) puffs(t, { x: 600, y: 470, t0: 44.5, t1: 49, n: 6, rise: 300, spread: 70, r0: 22, r1: 60, life: 2.2, col: '#6a6168', al: .5 });
  // flat mood tint over the scene (no gradients)
  if (M.tint) { T.reset(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = M.tint; g.fillRect(0, 0, W, H); }
  drawHud(t); drawWipe(t); drawSubs(t);
}

window.DUR = DUR; window.render = render;
window.TEXTS = t => {
  const o = [];
  if (t >= HOLO + .5 && t < CUTS[0]) o.push({ id: 'holo', text: '1s vs 1m', x0: 110, y0: 110, x1: 970, y1: 320 });
  if (t >= CUTS[4] + .2) o.push({ id: 'win', text: '30s WIN!', x0: 380, y0: 1085, x1: 800, y1: 1295 });
  return o;
};
window.EV = [];
(async () => {
  try { LIPS = await (await fetch('voices/lips.json')).json(); VD = await (await fetch('voices/dur.json')).json(); } catch (e) { console.error(e); }
  await Promise.all([document.fonts.load('700 50px Mitr'), document.fonts.load('500 50px Mitr')]);
  window.READY = true;
})();
