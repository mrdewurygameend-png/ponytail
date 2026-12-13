// สิ่งแรกที่ต้องทำหลังซอมบี้ระบาด — Sci-Fi Sitcom Toon, 1080×1920, 24 fps
import { clamp, lerp, seg, ss, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, rr, rect, spline, dot, text, screenRect, reset, bands } from './toon.js';
import { non, tusa, nonArm, sword, car, zombie, redX, vessel, tap, PAL, GLOW } from './chars.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? LINE[id].text.length * .07;

// —— timeline: the single source of truth (exported to events.json for the score and the mix) ——
export const DUR = 30.4;
const VO = { l01: .15, l02: 3.2, l03: 5.5, l04: 10.0, l05: 13.1, l06: 15.15, l07: 16.15, l08: 17.15, l09: 19.7, l10: 21.9, l11: 23.9, l12: 26.6 };
const SHOTS = [[0, 2.9, 'window'], [2.9, 5.4, 'enter'], [5.4, 8.4, 'myth'], [8.4, 9.9, 'sword'], [9.9, 12.9, 'jam'], [12.9, 15.1, 'tusaCU'],
  [15.1, 16.1, 'lock'], [16.1, 17.1, 'curtain'], [17.1, 19.6, 'fill'], [19.6, 21.6, 'scream'], [21.6, 26.4, 'hug'], [26.4, DUR, 'ask']];
const T = { turn: 1.35, stamp1: 7.9, draw: 8.6, stamp2: 9.4, bolts: [15.25, 15.45, 15.65], pull: 16.2, fills: [17.1, 17.6, 18.1, 18.6, 18.85, 19.1], blink: 29.7, sting: 29.85 };
const VESSELS = ['tub', 'bucket', 'pot', 'boot', 'mug', 'fishbowl'];
const CUES = [{ name: 'hook', t0: 0, t1: 2.9 }, { name: 'theme', t0: 2.9, t1: 12.9 }, { name: 'machine', t0: 15.1, t1: 21.6 }, { name: 'outro', t0: 26.4, t1: DUR }];
const q = t => Math.floor(t * 12 + 1e-6) / 12;   // characters on twos
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

function talk(who, t) {
  const tq = q(t);
  for (const [id, t0] of Object.entries(VO)) {
    if (LINE[id].who !== who || tq < t0 || tq >= t0 + vdur(id)) continue;
    const k = Math.floor((tq - t0) * 24), lp = LIPS[id];
    const o = lp ? (lp.o[k] ?? 0) : .5, b = lp ? (lp.b[k] ?? .5) : .5;
    return { o, w: .8 + .45 * b - .2 * o };
  }
  return { o: 0, w: 1 };
}
function cam(cx, cy, z, shake = 0, t = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); translate(-cx, -cy);
}
const popIn = (t, t0, d = .25) => t < t0 ? 0 : back(seg(q(t), t0, t0 + d), 1.4);   // 12 fps steps, gentle overshoot
const shakeAt = (t, t0, amp, d = .35) => t >= t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0;
const sirenOn = t => Math.floor(t * 4) % 2 === 0;

// —— sets ——
function wall(col = '#e8a990', shade = '#d18b74', floorY = 1640) {
  fillOnly(rect(-2000, -2000, 5000, 6000), col, { boil: 0 });
  fillOnly(rect(-2000, floorY, 5000, 3000), '#6e4a63', { boil: 0 });
  stroke([[-2000, floorY], [5000, floorY]], 7);
  for (let i = -6; i < 14; i++) stroke([[i * 160, -2000], [i * 160, floorY]], 3, { line: shade });   // wallpaper stripes
}
function outside(t, x0, y0, w, h) {   // night sky + burning city, clipped to the window
  bands(['#2a1f4a', '#3a2a5e', '#4b3570', '#5e3f7a'], y0, y0 + h * .7, x0, x0 + w);
  fillOnly(rect(x0, y0 + h * .7, w, h * .3), '#5e3f7a', { boil: 0 });
  const sk = []; for (let i = 0; i <= 10; i++) { const bx = x0 + i * w / 10; sk.push([bx, y0 + h * (.55 + .2 * hash(i * 4.1))], [bx + w / 10, y0 + h * (.55 + .2 * hash(i * 4.1))]); }
  shape([...sk, [x0 + w, y0 + h], [x0, y0 + h]], { fill: '#1f1838', lw: 5 });
  for (let k = 0; k < 7; k++) {   // smoke puffs rising (on ones)
    const u = (t * .22 + k / 7) % 1, px = x0 + w * (.2 + .6 * hash(k * 9.3)) + Math.sin(u * 5 + k) * 30, py = y0 + h * (.7 - u * .75), r = 40 + u * 90;
    shape(ell(px, py, r, r * .8, 22), { fill: k % 2 ? '#ff8a3d' : '#ffb36b', lw: 6, alpha: .9 - u * .5 });
  }
  if (sirenOn(t)) fillOnly(rect(x0, y0, w, h), 'rgba(255,45,61,.28)', { boil: 0 });
}
function windowSet(t, x, y, w, h, curtain = 0) {
  push();
  const P = rr(x, y, w, h, 20);
  shape(P, { fill: '#2a1f4a', lw: 9, shade: () => outside(t, x, y, w, h) });
  shape(rr(x - 26, y - 26, w + 52, 26, 8), { fill: '#f4ead8', lw: 7 }); shape(rr(x - 26, y + h, w + 52, 30, 8), { fill: '#f4ead8', lw: 7 });
  stroke([[x + w / 2, y], [x + w / 2, y + h]], 12, { line: '#f4ead8' }); stroke([[x + w / 2, y], [x + w / 2, y + h]], 4);
  for (const side of [-1, 1]) {   // curtains: open at the sides, slide shut when curtain → 1
    const cw = lerp(90, w / 2 + 40, curtain), cx = side < 0 ? x - 60 : x + w + 60 - cw;
    shape(rr(cx, y - 60, cw, h + 120, 16), { fill: '#7b4fa8', lw: 7, shade: () => { for (let k = 1; k < 5; k++) fillOnly(rect(cx + k * cw / 5 - 8, y - 80, 16, h + 160), '#5e3a86', { boil: .3 }); } });
  }
  stroke([[x - 120, y - 70], [x + w + 120, y - 70]], 10, { line: '#5a3a52' });
  pop();
}

// —— title (pops on the downbeat when the theme starts) ——
function title(t) {
  if (t < 2.9 || t > 7.2) return;
  const p = t > 6.95 ? 1 - seg(q(t), 6.95, 7.2) : popIn(t, 2.9, .3);
  reset(); push(); translate(W / 2, 250); rotate(-.05); scale(p);
  for (const [str, y, sz] of [['สิ่งแรกที่ต้องทำ', -62, 96], ['หลังซอมบี้ระบาด!', 62, 104]]) {
    text(str, 10, y + 10, { font: `800 ${sz}px Kanit`, fill: '#e2367a', outlineW: 22 });
    text(str, 0, y, { font: `800 ${sz}px Kanit`, fill: '#fff4d6', outlineW: 22 });
  }
  pop();
}
// —— terminal tag on Tusa's readout (decor, typed in) ——
const TAGS = [[0, 5.4, 'Z-ALERT 23:47'], [5.4, 9.9, 'MYTH CHECK'], [9.9, 12.9, 'TRAFFIC 0 KM/H'], [12.9, 15.1, 'STEP 1'], [15.1, 16.1, '1/3 LOCK'], [16.1, 17.1, '2/3 DARK'], [17.1, 19.6, '3/3 H2O'], [19.6, 21.6, 'PRESSURE LOW'], [21.6, DUR, 'H2O = 3 DAYS']];
function tag(t) {
  const tg = TAGS.find(a => t >= a[0] && t < a[1]); if (!tg) return;
  let s = tg[2]; if (tg[2] === '3/3 H2O') s += ' ' + Math.min(100, Math.round(seg(t, 17.1, 19.5) * 100)) + '%';
  const n = Math.floor((t - tg[0]) * 30); reset();
  g.font = '64px VT323'; const tw = g.measureText(s).width;
  shape(rr(40, 64, tw + 56, 72, 12), { fill: 'rgba(27,20,34,.82)', lw: 5 });
  text(s.slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ''), 68, 102, { font: '64px VT323', fill: GLOW, align: 'left' });
}

// —— subtitles (Kanit ExtraBold, white with a thick outline, speaker pill) ——
const WHO = { NON: ['นนท์', PAL.pj], TUSA: ['ตู้ซ่า', PAL.trim] };
const CLIPS = [12.9, 19.6, 21.6, 26.4];   // clean screen at the silences, the scream and the last turn
const SUBS = Object.entries(VO).map(([id, t0]) => {
  const L = LINE[id], d = vdur(id), str = L.sub || L.text;
  let t1 = t0 + Math.max(d + .6, 1.8);
  const c = CLIPS.find(x => x > t0 + .1); if (c && t1 > c) t1 = Math.max(c - .02, t0 + d);
  return { id, t0, t1, who: L.who, text: str };
});
const SEG = new Intl.Segmenter('th', { granularity: 'word' });
function wrapSub(str, font, maxW = 880) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = font;
  const words = [...SEG.segment(str)].map(s => s.segment), out = []; let cur = '';
  for (const w of words) { if (cur && g.measureText((cur + w).trim()).width > maxW) { out.push(cur.trim()); cur = w; } else cur += w; }
  out.push(cur.trim()); return out.filter(Boolean);
}
function subs(t) {
  const act = SUBS.filter(s => t >= s.t0 && t < s.t1).slice(-2), F = '800 56px Kanit', LH = 74;
  let y = 1640;
  for (let i = act.length - 1; i >= 0; i--) {
    const s = act[i], lines = wrapSub(s.text, F), y0 = y - (lines.length - 1) * LH;
    reset(); g.globalAlpha = i === act.length - 1 ? 1 : .7;
    const [name, col] = WHO[s.who]; g.font = '800 34px Kanit'; const nw = g.measureText(name).width + 40;
    push(); translate(W / 2, y0 - 70); scale(back(seg(t, s.t0, s.t0 + .12), 2));
    shape(rr(-nw / 2, -26, nw, 52, 16), { fill: col, lw: 5 }); text(name, 0, 2, { font: '800 34px Kanit', fill: '#fff' });
    pop();
    lines.forEach((l, k) => text(l, W / 2, y0 + k * LH, { font: F, fill: '#fff', outlineW: 13 }));
    g.globalAlpha = 1; y = y0 - 170;
  }
}

// —— shots ——
const SH = {};
SH.window = t => {   // hook: panic at the window, push in, shake on "ซอมบี้"
  const tq = q(t), z = lerp(1, 1.2, eo(seg(t, 0, 2.9))), sh = shakeAt(t, T.turn, 22, .5);
  cam(540, lerp(960, 900, seg(t, 0, 2.9)), z, sh, t);
  wall(); windowSet(t, 90, 330, 560, 760);
  if (sirenOn(t)) screenRectWorld('rgba(255,45,61,.10)');
  const turned = tq >= T.turn, m = talk('NON', t);
  non({ x: 700, y: 1760, s: 1.75, t: tq, face: turned ? 1 : -1, look: turned ? [0, -.1] : [.9, -.2], brow: 1, pupil: turned ? 3.4 : 4.5, eyeS: turned ? 1.12 : 1, nerv: turned ? 1 : .4,
    mouth: { o: Math.max(m.o, turned ? .25 : 0), w: m.w, sm: -.6 }, armL: { h: [10, -120], bend: -30 }, armR: { h: [8, -128], bend: 30 }, sweat: tq * 1.3, headTilt: turned ? 0 : .05 });
};
SH.enter = t => {   // Tusa floats in; the deadpan meets the panic
  const tq = q(t);
  cam(540, 1020, 1, 0, t);
  wall(); windowSet(t, -300, 330, 560, 760);
  const m = talk('NON', t), mt = talk('TUSA', t), x = lerp(1400, 770, back(seg(t, 2.9, 3.45), 1.2));
  non({ x: 300, y: 1760, s: 1.3, t: tq, face: 1, look: [.8, -.2], brow: 1, pupil: 4, nerv: .5, mouth: { o: m.o, w: m.w, sm: -.5 }, armL: { h: [10, -120], bend: -30 }, armR: { h: [40, 30], bend: 20 }, sweat: tq });
  tusa({ x, y: 1330, s: 1.15, t, lid: .5, look: [-.6, 0], mouth: mt, armL: { h: [-60, 40], bend: 10 }, armR: { h: [40, -40], bend: -20 } });
};
function holoCard(t, x, y, w, h, draw) {   // Tusa's projection: a dark panel with a flat translucent glow rim
  shape(rr(x - 22, y - 22, w + 44, h + 44, 36), { fill: GLOW, stroke: false, alpha: .25 });
  shape(rr(x, y, w, h, 26), { fill: '#16405a', lw: 7, shade: draw });
  for (let k = 0; k < 6; k++) fillOnly(rect(x, y + ((t * 120 + k * h / 6) % h), w, 6), 'rgba(86,240,255,.12)', { boil: 0 });
}
SH.myth = t => {   // myth #1: drive to the mall → red X
  const tq = q(t), sh = shakeAt(t, T.stamp1, 26);
  cam(540, 980, lerp(1, 1.08, seg(t, 5.4, 8.4)), sh, t);
  wall('#5b3d5e', '#4c3150');
  shape([[300, 1900], [780, 1900], [1000, 1340], [80, 1340]], { fill: GLOW, stroke: false, alpha: .12 });   // projector beam
  holoCard(t, 90, 520, 900, 820, () => {
    bands(['#1d5470', '#235f7c', '#2a6b88'], 520, 1100, 90, 990);
    fillOnly(rect(90, 1100, 900, 240), '#3b3550', { boil: 0 });
    stroke([[90, 1210], [990, 1210]], 6, { line: '#f4ead8', boil: 1 });
    shape(rect(620, 720, 330, 380), { fill: '#d7f7ff', lw: 7, shade: () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) fillOnly(rect(650 + i * 100, 800 + j * 90, 60, 50), '#7fc8de', { boil: .3 }); } });
    shape(rr(640, 650, 290, 90, 16), { fill: '#ffe46b', lw: 7 });
    text('ห้าง', 785, 698, { font: '800 64px Kanit', fill: INK });
    car(lerp(140, 470, ss(seg(tq, 5.4, 7.8))), 1180, 1, '#ffe46b', { luggage: true });
    text('ความเชื่อผิด #1', 540, 600, { font: '800 60px Kanit', fill: '#fff', outlineW: 12 });
  });
  redX(540, 1000, 300, popIn(t, T.stamp1, .25));
};
SH.sword = t => {   // reaction CU: the samurai fantasy, stamped
  const tq = q(t), sh = shakeAt(t, T.stamp2, 26), drawn = tq >= T.draw, stamped = tq >= T.stamp2;
  const ant = seg(tq, 8.4, T.draw);
  cam(560, 1060, 1.25, sh, t);
  wall();
  non({ x: 520, y: 1900, s: 1.65, t: tq, face: 1, look: stamped ? [.2, -.6] : [.5, -.3], brow: stamped ? 1 : -1, pupil: stamped ? 3 : 4.5, lid: stamped ? 0 : .2,
    mouth: { o: stamped ? .35 : 0, sm: stamped ? -.8 : .8, w: 1.1 }, hold: 'sword', swordA: drawn ? -1.15 : lerp(.6, 1.2, ant), swordL: drawn ? 1 : .3,
    armR: drawn ? { h: [70, -210], bend: -30 } : { h: [30 - 40 * ant, 120], bend: 10 }, armL: { h: [-20, 140], bend: -14 }, nerv: stamped ? .6 : 0, sweat: stamped ? tq * 1.5 : null });
  if (drawn && !stamped) for (let k = 0; k < 3; k++) stroke([[900 + k * 30, 640 - k * 40], [960 + k * 30, 600 - k * 40]], 6);   // gleam ticks
  redX(760, 760, 240, popIn(t, T.stamp2, .25), .1);
};
SH.jam = t => {   // "buffet on wheels": the jam, panned sideways
  const tq = q(t), px = lerp(420, 760, ss(seg(t, 9.9, 12.9)));
  cam(px, 1000, 1, 0, t);
  bands(['#ff9b3d', '#ffb85c', '#ffd27f', '#ffe3a6'], -200, 980, -600, 2400);
  const sk = []; for (let i = 0; i < 22; i++) { const bx = -600 + i * 140, hh = 980 - 160 - 260 * hash(i * 2.7); sk.push([bx, hh], [bx + 140, hh]); }
  shape([...sk, [2480, 1000], [-600, 1000]], { fill: '#6b5a8e', lw: 6 });
  for (let k = 0; k < 4; k++) { const u = (t * .15 + k / 4) % 1; shape(ell(-200 + k * 600, 700 - u * 400, 90 + u * 80, 70 + u * 60, 20), { fill: '#7d6a7a', lw: 6, alpha: .8 - u * .5 }); }
  fillOnly(rect(-600, 980, 3000, 1000), '#5b5470', { boil: 0 }); stroke([[-600, 980], [2400, 980]], 7);
  for (const [ly, s, off] of [[1120, .75, 0], [1330, .9, 120], [1580, 1.05, 40]]) {
    for (let i = -2; i < 9; i++) { const cx = off + i * 360 * s, col = ['#3fa7c9', '#9b7fd4', '#2bb673', '#f4f1ea', '#ef8a2f'][(i + 9 + Math.round(off)) % 5]; car(cx, ly, s, ly === 1330 && i === 2 ? '#e94b3c' : col, ly === 1330 && i === 2 ? { luggage: true, sword: true } : {}); }
    stroke([[-600, ly + 40], [2400, ly + 40]], 5, { line: '#f4ead8' });
  }
  for (const [zx, zy, s, ph] of [[1250, 1240, .8, 0], [1500, 1450, .9, 2], [-60, 1250, .75, 4]]) zombie({ x: zx - lerp(0, 160, seg(t, 9.9, 12.9)), y: zy, s, t: tq, face: -1, ph, reach: .6 + .3 * Math.sin(tq * 3 + ph) });
  // the diner, front and right, napkin on, licking his lips on "บุฟเฟต์"
  const din = eo(seg(t, 11.2, 11.7));
  zombie({ x: lerp(1500, 1050, din), y: 1900, s: 1.5, t: tq, face: -1, o: .3, lick: seg(tq, 11.9, 12.2) - seg(tq, 12.5, 12.8), reach: .9 });
};
SH.tusaCU = t => {   // the pause before the answer: nothing moves but the boil (and a slow push)
  cam(540, 1090, lerp(1, 1.1, ss(seg(t, 12.9, 15.1))), 0, t);
  wall();
  const mt = talk('TUSA', t);
  tusa({ x: 540, y: 1560, s: 1.95, t: q(t), lid: .55, look: q(t) >= 14.7 ? [0, 0] : [-.5, .1], mouth: mt, armL: { h: [-40, 70] }, armR: { h: [40, 70] } });
};
SH.lock = t => {   // 1/3: three bolts, on the beat
  const tq = q(t), z = 1 + .05 * T.bolts.filter(b => tq >= b).length;
  cam(540, 960, z, shakeAt(t, T.bolts.findLast(b => tq >= b) ?? 99, 10, .15), t);
  wall();
  shape(rr(250, 260, 580, 1400, 18), { fill: '#a8643c', lw: 9, shade: () => { fillOnly(rect(700, 240, 160, 1440), '#8a4f2e', { boil: .3 }); for (const [yy, hh] of [[340, 420], [860, 640]]) stroke(rr(320, yy, 440, hh, 14), 6); } });
  shape(ell(760, 1040, 30, 30, 20), { fill: '#e0b23a', lw: 6 });
  T.bolts.forEach((b, i) => {
    const y = 560 + i * 240, u = eo(seg(tq, b - .08, b));
    shape(rr(560, y - 30, 200, 60, 12), { fill: '#b9c3cf', lw: 6 });
    shape(rr(lerp(600, 720, u), y - 16, 160, 32, 10), { fill: '#8a95a3', lw: 6 });
    if (tq >= b && tq < b + .2) for (const a of [-.6, 0, .6]) stroke([[880 + Math.cos(a) * 30, y + Math.sin(a) * 30], [880 + Math.cos(a) * 70, y + Math.sin(a) * 70]], 6);
  });
  const nb = T.bolts.findIndex(b => tq < b), hy = 560 + (nb < 0 ? 2 : nb) * 240;
  nonArm([1250, hy + 300], [lerp(860, 800, Math.sin(tq * 20) * .5 + .5), hy + 20], 30, 1.6, { fist: true });
};
SH.curtain = t => {   // 2/3: curtains slam shut on the burning city
  const tq = q(t), c = eo(seg(t, T.pull - .05, T.pull + .2));
  cam(540, 900, 1.12, shakeAt(t, T.pull + .2, 12, .2), t);
  wall(); windowSet(t, 220, 380, 640, 900, c);
  nonArm([1300, 1500], [lerp(980, 640, c), 600], 40, 1.6, { fist: true });
};
SH.fill = t => {   // 3/3: same framing, the vessel changes on every beat, faster each time
  const tq = q(t), i = T.fills.findLast(f => tq >= f) === undefined ? 0 : T.fills.findIndex(f => f === T.fills.findLast(ff => tq >= ff));
  const f0 = T.fills[i], f1 = T.fills[i + 1] ?? 19.6;
  cam(540, 980, 1 + .03 * i, shakeAt(t, f0, 8, .12), t);
  fillOnly(rect(-500, -500, 2100, 3000), '#cfe3e0', { boil: 0 });
  for (let x = -2; x < 10; x++) for (let y = -2; y < 16; y++) stroke(rect(x * 150, y * 150, 150, 150), 3, { line: '#b2cbc7', closed: true });
  fillOnly(rect(-500, 1400, 2100, 1000), '#6e4a63', { boil: 0 }); stroke([[-500, 1400], [1600, 1400]], 7);
  tap(470, 300, (1400 - 360) / 900, t);
  vessel(VESSELS[i], 556, 1400, lerp(.1, .95, eo(seg(t, f0, f1))), t);
  for (let k = 0; k < 6; k++) { const u = (t * 3 + k / 6) % 1; dot(556 + Math.cos(k * 2.1) * u * 160, 1400 - 200 * clamp(seg(t, f0, f1)) - u * 90 + u * u * 120, 9 - u * 5, PAL.water); }
};
SH.scream = t => {   // tight CU, shaking: the line that should have been Tusa's
  const tq = q(t), m = talk('NON', t);
  cam(570, 1150, 2.05, 14 + 10 * m.o, t);
  wall();
  if (sirenOn(t)) screenRectWorld('rgba(255,45,61,.12)');
  non({ x: 540, y: 1900, s: 1.7, t: tq, face: 1, look: [0, -.2], brow: 1, pupil: 3, eyeS: 1.15, nerv: 1.4, mouth: { o: clamp(m.o * 1.7, .3, 1.3), w: m.w * 1.1, sm: -.6 }, armL: { h: [-10, -100], bend: -40 }, armR: { h: [10, -110], bend: 40 }, sweat: tq * 2 });
};
function hugScene(t, ask) {
  const tq = q(t), m = talk('NON', t);
  wall('#e9b69c', '#d69a82');
  shape(rr(860, 1250, 260, 400, 16), { fill: '#7b4fa8', lw: 7 });   // shut curtains peeking in at the edge
  const tx = 610, ty = 1700, s = 1.15;
  tusa({ x: tx, y: ty, s, t: tq, lid: .5, look: tq >= T.blink - .6 ? [-.2, 0] : [-.8, .3], blink: tq >= T.blink && tq < T.blink + .17, slosh: .6, level: .82, armL: { h: [-30, 80] }, armR: { h: [30, 80] } });
  // Non in front, cheek pressed to the jug, one arm wrapped round it; when asking, the other points at the viewer
  non({ x: 330, y: 1800, s: 1.55, t: tq, face: 1, noArms: true, look: ask ? [0, 0] : [.3, -.1], brow: -1, lid: ask ? .15 : .38, pupil: 4.5, mouth: { o: m.o, w: m.w, sm: ask ? .1 : -.15 }, headTilt: ask ? 0 : .14 });
  nonArm([420, 1325], [tx + 96, 1215], -50, 1.5);
  if (ask) nonArm([240, 1330], [lerp(400, 450, eo(seg(t, 26.5, 26.8))), lerp(1300, 1230, eo(seg(t, 26.5, 26.8)))], -30, 1.6, { point: true });
  else nonArm([240, 1330], [tx + 40, 1330], -40, 1.5);
  if (!ask) for (let k = 0; k < 3; k++) { const u = (t * .9 + k / 3) % 1; shape(ell(tx + 30 + k * 30, ty - 20 + u * 120, 8, 11, 10), { fill: PAL.water, lw: 4, alpha: 1 - u }); }
}
SH.hug = t => { cam(470, 1200, lerp(1.4, 1.5, ss(seg(t, 21.6, 26.4))), 0, t); hugScene(t, false); };
SH.ask = t => { cam(lerp(470, 410, eo(seg(t, 26.4, 26.6))), lerp(1200, 1150, eo(seg(t, 26.4, 26.6))), lerp(1.5, 1.8, eo(seg(t, 26.4, 26.6))), shakeAt(t, 26.4, 10, .2), t); hugScene(t, true); };
function screenRectWorld(col) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(0, 0, W, H); }

function render(t) {
  frame(t);
  screenRect('#000');
  SH[shotAt(t)[2]](t);
  title(t); tag(t); subs(t);
}

// texts the viewer must read (subtitles are checked from the .srt)
window.TEXTS = t => {
  const out = [];
  if (t >= 3.15 && t < 6.95) out.push({ id: 'title', text: 'สิ่งแรกที่ต้องทำ หลังซอมบี้ระบาด!', x0: 140, y0: 120, x1: 940, y1: 380 });
  if (t >= 5.4 && t < 8.4) out.push({ id: 'myth', text: 'ความเชื่อผิด #1', x0: 300, y0: 560, x1: 780, y1: 640 });
  const tg = TAGS.find(a => t >= a[0] && t < a[1]); if (tg) out.push({ id: 'tag' + tg[0], text: tg[2], x0: 40, y0: 64, x1: 600, y1: 136, pass: true });
  return out;
};
// —— sound events for mix.py / score.py ——
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id, who: LINE[id].who });
  for (const c of CUES) add('cue', c.t0, c);
  add('siren', 0, { d: 5.4 }); add('wind', 0, { d: 5.4 });
  add('gasp', T.turn - .05); add('pop', T.turn, { v: .5 });
  add('whoosh', 2.9); add('slam', 2.9, { v: .6 }); add('hum', 3.0, { d: 2.4 });
  add('holo', 5.4); add('hum', 5.4, { d: 3.0, v: .5 });
  add('stamp', T.stamp1); add('kazoo', T.stamp1 + .05);
  add('swish', T.draw - .1); add('shing', T.draw); add('stamp', T.stamp2); add('kazoo', T.stamp2 + .05, { short: 1 }); add('deflate', T.stamp2 + .2);
  add('horns', 9.6); add('horns', 10.9, { v: .7 }); add('jamBed', 9.9, { d: 3.0 }); add('groan', 10.6); add('groan', 11.3, { v: .8 }); add('lick', 11.95);
  add('room', 12.9, { d: 2.2 }); add('blip', 14.7);
  T.bolts.forEach(b => add('bolt', b)); add('swish', T.pull - .05); add('thud', T.pull + .2, { v: .6 });
  add('squeak', 17.1); add('pour', 17.1, { d: 2.5 }); T.fills.slice(1).forEach(f => add('bloop', f));
  add('room', 21.6, { d: 4.8 }); add('squish', 21.65); add('hum', 21.6, { d: 8.8, v: .6 });
  for (const d of [22.6, 23.7, 24.9, 25.9]) add('plip', d);
  for (const sb of SUBS) add('sub', sb.t0, { t1: +sb.t1.toFixed(3), text: sb.text });   // for subtitles_th.srt
  add('whoosh', 26.38, { v: .6 }); add('blip', T.blink); add('sting', T.sting);
  return ev.sort((a, b) => a.t - b.t);
}
window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
for (const f of ['800 56px Kanit', '64px VT323']) await document.fonts.load(f);
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '1'));
window.READY = true;
