// 3 กฎเหล็กเอาตัวรอดเมื่อเจอ UFO (ภาค 2) — Sci-Fi Sitcom Toon, 1080×1920, 30 s loop
import { clamp, lerp, seg, ss, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, bands, reset } from './toon.js';
import { instructor, alien, saucer, beam, eye, mug, briefcase, PAL, GLOW } from './chars.js';
import { DUR, q, VO, SHOTS, shotAt, T, CUES, CARDS } from './story.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('voice/lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? LINE[id].text.length * .07;
function talk(t, ids) {
  const tq = q(t);
  for (const id of ids) {
    const t0 = VO[id];
    if (tq >= t0 && tq < t0 + vdur(id)) { const k = Math.floor((tq - t0) * 24), lp = LIPS[id]; const o = lp ? (lp.o[k] ?? 0) : .4, b = lp ? (lp.b[k] ?? .5) : .5; return { o, w: .8 + .4 * b - .2 * o, on: true }; }
  }
  return { o: 0, w: 1, on: false };
}
function cam(cx, cy, z, rot = 0, shake = 0, t = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
}
const star4 = (x, y, r, col) => shape([[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28], [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], { fill: col, lw: 4 });
const legsWalk = (tq, on, amp = 34) => on ? [[Math.sin(tq * 11) * amp, -Math.max(0, Math.cos(tq * 11)) * 24], [-Math.sin(tq * 11) * amp, -Math.max(0, -Math.cos(tq * 11)) * 24]] : [[0, 0], [0, 0]];
const landSq = (t, tl) => { const u = t - tl; if (u < 0 || u > .5) return 1; return 1 - .22 * Math.exp(-u * 9) * Math.cos(u * 30); };

// ———————————— worlds ————————————
function morning(t) {
  bands(['#9fcdef', '#b8d9f1', '#d3e4ef', '#ffd9b0', '#ffc49a'], -1200, 1450);
  shape(arc(860, 1450, 150, 150, Math.PI, TAU, 30), { fill: '#ffe066', lw: 7 });
  for (let k = 0; k < 3; k++) { const x = (k * 420 + t * 14) % 1400 - 200; shape(spline([[x, 260 + k * 150], [x + 70, 220 + k * 150], [x + 150, 240 + k * 150], [x + 200, 280 + k * 150], [x, 290 + k * 150]]), { fill: '#ffffff', lw: 5 }); }
  // townhouse front: pink wall, door frame, a potted plant
  shape(rect(-300, 820, 420, 700), { fill: '#f3b7a8', lw: 7, shade: () => fillOnly(rect(40, 800, 120, 760), '#dd9c8c', { boil: .3 }) });
  shape(rect(-200, 1000, 230, 480), { fill: '#a0603c', lw: 7, shade: () => fillOnly(ell(-10, 1260, 12, 12, 10), '#ffd76a', { boil: .2 }) });
  shape(rect(920, 900, 400, 620), { fill: '#f3b7a8', lw: 7 });
  shape(rr(900, 1340, 120, 140, 12), { fill: '#d9744a', lw: 6 }); for (const a of [-.5, 0, .5]) shape(ell(960 + a * 60, 1290, 30, 60, 14), { fill: '#5fae6a', lw: 5 });
  fillOnly(rect(-1000, 1480, 3200, 1800), '#c9b9a6', { boil: 0 });
  stroke([[-1000, 1482], [2200, 1482]], 6);
}
function bedroom(t, o = {}) {
  fillOnly(rect(-400, -400, 2000, 1900), '#7f9cc0', { boil: 0 });
  for (let i = 0; i < 9; i++) fillOnly(rect(-400 + i * 200, -400, 14, 1900), '#7493b8', { boil: .2 });
  fillOnly(rect(-400, 1450, 2000, 900), '#c79a3a', { boil: 0 }); stroke([[-400, 1450], [1600, 1450]], 6);
  // window: morning sky, the alien rises behind the glass
  shape(rr(600, 280, 400, 480, 10), { fill: '#ffd9b0', lw: 8, shade: () => { fillOnly(rect(580, 260, 440, 200), '#b8d9f1', { boil: .2 }); if (o.alien) alien(o.alien); } });
  stroke([[800, 280], [800, 760]], 7); stroke([[600, 520], [1000, 520]], 7);
  shape(rect(580, 760, 440, 30), { fill: '#e8d6a8', lw: 6 });
  // nightstand + ringing alarm clock
  shape(rr(-60, 1180, 200, 280, 10), { fill: '#a8752e', lw: 7 });
  const sh = o.ring ? (hash(Math.floor(t * 24)) - .5) * 14 : 0;
  push(); translate(40 + sh, 1120); shape(ell(0, 0, 56, 56, 24), { fill: '#e9506a', lw: 7, shade: () => {} }); shape(ell(0, 0, 40, 40, 20), { fill: '#fff3d6', lw: 5 }); stroke([[0, 0], [0, -28]], 5); stroke([[0, 0], [22, 8]], 5);
  for (const sx of [-1, 1]) shape(ell(sx * 36, -52, 18, 14, 12), { fill: '#ffd76a', lw: 5 }); pop();
  if (o.ring) for (let k = 0; k < 3; k++) stroke(arc(40, 1120, 80 + k * 22, 80 + k * 22, -1.2 + k * .1, -.5, 8), 5);
}
function bedFront(t) {   // blanket + footboard drawn over ครูต้น
  shape(spline([[180, 1380], [420, 1330], [760, 1350], [1060, 1380], [1080, 1500], [160, 1500]]), { fill: '#e8b33a', lw: 7, shade: () => { for (let k = 0; k < 6; k++) fillOnly(ell(260 + k * 140, 1430, 30, 18, 12), '#cf9a22', { boil: .3 }); } });
  shape(rr(140, 1460, 960, 90, 14), { fill: '#8a5a2a', lw: 7 });
}
function cockpit(t) {
  fillOnly(rect(-600, -600, 2400, 3200), '#2d1f4f', { boil: 0 });
  for (let k = 0; k < 6; k++) shape(rr(-100 + k * 230, 200 + (k % 2) * 90, 180, 120, 16), { fill: '#3e2c68', lw: 6, shade: () => { for (let j = 0; j < 3; j++) dot(-60 + k * 230 + j * 40, 260 + (k % 2) * 90, 9, (Math.floor(t * 6) + j + k) % 3 ? '#ffb020' : '#ff6a4a'); } });
  shape(arc(540, 1900, 900, 900, Math.PI, TAU, 40), { fill: '#3e2c68', lw: 8 });
}
function street(t, cx) {
  bands(['#5fb0f0', '#78bdf3', '#93cbf5', '#b0d8f6'], -1000, 1150);
  push(); translate(cx * .4, 0);
  for (let i = -4; i < 14; i++) { const x = i * 260, h = 380 + hash(i * 1.7) * 420; shape(rect(x, 1150 - h, 220, h + 40), { fill: i % 2 ? '#f07a6a' : '#9aa3b2', lw: 6, shade: () => { for (let r = 0; r < Math.floor(h / 110); r++) for (let c = 0; c < 3; c++) fillOnly(rect(x + 24 + c * 66, 1180 - h + r * 110, 40, 60), '#ffe9c4', { boil: .2 }); } }); }
  pop();
  // the traffic jam (it never moves)
  fillOnly(rect(-3000, 1150, 9000, 260), '#5d6470', { boil: 0 });
  const CAR = ['#ffd76a', '#e9506a', '#3f7fd6', '#ffffff', '#5fae6a', '#ff8c1a'];
  for (let i = -10; i < 30; i++) { const x = i * 240 + (i % 3) * 20, c = CAR[(i + 20) % CAR.length];
    shape(rr(x, 1230, 210, 100, 24), { fill: c, lw: 6 }); shape(rr(x + 40, 1180, 120, 70, 20), { fill: c, lw: 6, shade: () => fillOnly(rect(x + 52, 1190, 96, 40), '#bfe9ff', { boil: .2 }) });
    for (const wx of [40, 170]) shape(ell(x + wx, 1335, 24, 24, 14), { fill: '#2a2a33', lw: 5 }); }
  fillOnly(rect(-3000, 1410, 9000, 1200), '#cfcfd6', { boil: 0 }); stroke([[-3000, 1410], [6000, 1410]], 6);
  for (let i = -20; i < 40; i++) stroke([[i * 180, 1410], [i * 180 - 60, 1700]], 4, { line: '#b4b4bf' });
}
function office(t, o = {}) {
  fillOnly(rect(-400, -400, 2000, 1900), '#f2e6a6', { boil: 0 });
  // big window: the jam, tiny, far below
  shape(rr(-80, 260, 520, 600, 10), { fill: '#93cbf5', lw: 8, shade: () => {
    for (let i = 0; i < 7; i++) fillOnly(rect(-80 + i * 80, 560 + hash(i) * 120, 60, 400), '#9aa3b2', { boil: .2 });
    fillOnly(rect(-100, 780, 560, 40), '#5d6470', { boil: .2 });
    for (let i = 0; i < 12; i++) fillOnly(rect(-70 + i * 44, 786, 30, 16), ['#ffd76a', '#e9506a', '#3f7fd6', '#fff'][i % 4], { boil: .2 });
    if (o.glow) fillOnly(rect(-100, 240, 560, 640), GLOW, { alpha: .55 * o.glow, boil: .2 }); } });
  stroke([[180, 260], [180, 860]], 7);
  // wall clock at 8:59
  shape(ell(800, 380, 80, 80, 30), { fill: '#fff3d6', lw: 7 });
  const m = 59 / 60 * TAU - Math.PI / 2, hA = (8 + 59 / 60) / 12 * TAU - Math.PI / 2;
  stroke([[800, 380], [800 + Math.cos(m) * 62, 380 + Math.sin(m) * 62]], 5); stroke([[800, 380], [800 + Math.cos(hA) * 40, 380 + Math.sin(hA) * 40]], 8);
  shape(rr(860, 600, 260, 860, 14), { fill: '#5d6b82', lw: 7, shade: () => { for (let k = 0; k < 3; k++) fillOnly(rect(880, 660 + k * 260, 220, 8), '#4a566b', { boil: .2 }); } });   // cabinet
  fillOnly(rect(-400, 1500, 2000, 900), '#8f99aa', { boil: 0 }); stroke([[-400, 1500], [1600, 1500]], 6);
  // chair back (behind him)
  shape(rr(250, 980, 300, 420, 40), { fill: '#3a3f5c', lw: 7 });
}
function desk(t, o = {}) {   // desk front drawn over his legs
  shape(rect(80, 1300, 880, 60), { fill: '#b98c5a', lw: 7 });
  shape(rect(120, 1360, 800, 200), { fill: '#a07850', lw: 7, shade: () => fillOnly(rect(700, 1360, 300, 220), '#80603f', { boil: .3 }) });
  if (o.caseOn) briefcase(760, 1250 + (1 - o.caseOn) * -300, 1.1);
}

// ———————————— poses ————————————
function hookPose(t, u) {
  const m = talk(t, ['hook']), tq = q(t);
  const P = {
    x: 540, y: 1780, s: 1.5, t, lid: .42, look: [0, .05], brow: -1, headTilt: m.on ? (m.o - .3) * .06 : 0,
    mouth: { o: m.o, w: m.w, sm: -.3 }, sq: 1 + .008 * Math.sin(tq * 2.3),
    armR: { h: [90, -170], bend: 30, hand: 'point' }, armL: { h: [-40, 60], bend: -40, hand: 'fist', hold: 'mug' },
  };
  if (u > 2.3 && u < 3.9) { P.look = [-.6, .1]; P.lid = .5; }   // glance at the coffee on "ผิดจังหวะ"
  if (u < 0) {
    const k = ss(seg(u, -.32, -.02)), dip = Math.sin(seg(u, -.32, -.18) * Math.PI) * 14;
    P.look = [0, lerp(-1, .05, k)]; P.lid = lerp(0, .42, k); P.brow = lerp(1, -1, k); P.mouth = { o: lerp(.5, 0, k), sm: -.3 };
    P.armR = { h: [lerp(40, 90, k), lerp(150, -170, k)], bend: 30, hand: k > .5 ? 'point' : 'open' }; P.bob = dip;
  }
  return P;
}

// ———————————— shots ————————————
const SH = {};
function hookShot(t, u) {
  cam(540, 1010, 1 + .06 * ss(clamp(u / 4.5, 0, 1)));
  morning(t);
  const bo = u < 0 ? back(seg(u, -.58, -.3), 1.2) : 1;
  saucer(540, -30, 1.7, { t });
  beam(540, 30, 1760, 520, bo, t);
  instructor(hookPose(t, u));
}
SH.hook = t => hookShot(t, t);
SH.loop = t => { hookShot(t, t - DUR); const f = 1 - seg(t, T.loopCut, T.loopCut + .25); if (f > 0) screenRect(GLOW, .35 * f); };

SH.bed = (t) => {
  const tq = q(t), up = eo(seg(tq, T.sitUp, T.sitUp + .5)), eek = seg(t, T.eek, T.eek + .3), rise = ss(seg(t, T.alienUp, T.alienUp + .6));
  cam(560, 1020, 1.18 + .05 * seg(t, 4.5, 8.2));
  const al = rise > 0 ? { x: 860, y: lerp(1000, 760, rise) + eek * 140, s: 1.05, t, look: [-.8, .4], lid: eek > 0 ? 0 : .1, stalk: [eek * .5, 0, -eek * .5], mouth: eek > 0 ? .6 : 0, sm: -.5, arms: eek } : null;
  bedroom(t, { ring: t < T.sitUp + .4, alien: al });
  // pillow
  shape(rr(200, 1060, 300, 140, 50), { fill: '#fff3d6', lw: 7 });
  instructor({ x: 420, y: lerp(1640, 1560, up), s: 1.0, t, lean: lerp(-.35, .05, up), headTilt: lerp(-.3, .12, up) + Math.sin(tq * 2) * .03,
    lid: .78, lid2: .45, look: [.3, .3], pupil: 3.5, brow: .3, mouth: { o: .35, w: .9, sm: -.4 }, drool: .4 + .2 * Math.sin(t * 2),
    armL: { h: [-60, 120], bend: -20 }, armR: { h: [30, lerp(150, -40, ss(seg(tq, 5.6, 6.0)) * (1 - ss(seg(tq, 6.6, 7.0))))], bend: 30, hand: 'fist' } });
  bedFront(t);
  if (eek > 0 && eek < 1) { reset(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; stroke([[860 + Math.cos(a) * 170 * 1.05, 600 + Math.sin(a) * 170], [860 + Math.cos(a) * 230, 600 + Math.sin(a) * 230]], 7); } }
};
function scanner(x, y, s, t) {
  push(); translate(x, y); scale(s);
  shape(rr(-60, -40, 120, 230, 20), { fill: '#9aa3b2', lw: 7, shade: () => fillOnly(rect(20, -50, 60, 260), '#7e8796', { boil: .3 }) });
  shape(rr(-44, -24, 88, 70, 8), { fill: '#2a1a08', lw: 5, shade: () => { const y0 = -24 + (t * 90 % 70); fillOnly(rect(-50, y0, 100, 6), '#ffb020', { boil: .2 }); } });
  shape(ell(0, 110, 16, 16, 14), { fill: '#e9506a', lw: 5 });
  pop();
}
SH.cockpit = (t) => {
  const tq = q(t), wide = 1 - ss(seg(t, 9.4, 9.8));
  cam(540, 1000, 1);
  cockpit(t);
  // scanner rays sweeping out toward the camera
  const sw = seg(t, T.scanSweep, T.scanSweep + 1.2);
  if (sw > 0 && sw < 1) { reset(); for (let k = 0; k < 3; k++) { const y = lerp(300, 1500, (sw + k * .12) % 1); stroke([[0, y], [1080, y + 40]], 6, { line: '#ffb020', alpha: .6, boil: .5 }); } }
  alien({ x: 540, y: 1560, s: 2.6, t, look: [0, .3], lid: lerp(.45, 0, wide), arms: .6, mouth: wide > .5 ? .5 : .15, sm: -.4, stalk: [-.15 * wide, 0, .15 * wide] });
  scanner(830, 1050, 1.3, t);
};
SH.scan = (t) => {
  const broken = t >= T.readBroken, blink = broken && Math.floor(t * 5) % 2;
  cam(540, 1000, 1);
  cockpit(t);
  shape(rr(140, 260, 800, 960, 40), { fill: '#9aa3b2', lw: 8, shade: () => fillOnly(rect(760, 240, 220, 1000), '#7e8796', { boil: .3 }) });
  shape(rr(200, 330, 680, 760, 20), { fill: '#2a1a08', lw: 6, shade: () => {
    for (let k = 0; k < 18; k++) fillOnly(rect(200, 340 + k * 42, 680, 3), '#3a2610', { boil: 0 });
    // amber portrait of ครูต้น's just-woke-up face
    instructor({ x: 540, y: 1180, s: .9, t, lid: .78, lid2: .45, look: [.3, .3], pupil: 3.5, brow: .3, mouth: { o: .35, sm: -.4 }, drool: .5 });
    fillOnly(rect(200, 330, 680, 760), '#ffb020', { alpha: .28, boil: 0 });
    if (broken) { stroke([[300, 560], [780, 1000]], 26, { line: '#ff4a3a', alpha: blink ? 1 : .5 }); stroke([[780, 560], [300, 1000]], 26, { line: '#ff4a3a', alpha: blink ? 1 : .5 }); }
  } });
  reset();
  text(broken ? 'BROKEN' : 'HUMAN?', 540, 400, { font: '400 110px VT323', fill: broken ? '#ff4a3a' : '#ffb020' });
  if (broken) text('ZOMBIE 97%', 540, 1040, { font: '400 64px VT323', fill: '#ffb020' });
  // over-the-shoulder: the alien's lilac shoulder and an eye-stalk in the corner
  shape(ell(1020, 1500, 300, 260, 30), { fill: PAL.blob, lw: 8, shade: () => fillOnly(ell(1100, 1560, 200, 200, 20), PAL.blobS, { boil: .3 }) });
  shape(spline([[960, 1300], [920, 1180], [900, 1100], [940, 1100], [980, 1200], [1010, 1300]]), { fill: PAL.blob, lw: 7 });
  window._scan = broken ? [{ id: 'broken', text: 'BROKEN', x0: 360, y0: 350, x1: 720, y1: 450 }, { id: 'z97', text: 'ZOMBIE 97%', x0: 380, y0: 1010, x1: 700, y1: 1070, pass: true }] : [{ id: 'human', text: 'HUMAN?', x0: 360, y0: 350, x1: 720, y1: 450, pass: true }];
};
SH.street = (t) => {
  const tq = q(t), u = t - 12.8, walk = t < T.stop;
  const x = 300 + 240 * Math.min(u, T.stop - 12.8) + (walk ? 0 : 30 * eo(seg(t, T.stop, T.stop + .25)));
  cam(x + 120, 1100, 1);
  street(t, x - 300);
  const ufoX = x + 330 + Math.sin(t * 2) * 30, ufoY = 640 + Math.sin(t * 3.1) * 20;
  const wave = Math.sin(t * 16);
  saucer(ufoX, ufoY, .85, { t, tilt: Math.sin(t * 4) * .06, alienIn: { t, look: [-.7, .6], arms: 1 + wave * .3, mouth: .5, sm: .8 } });
  for (let k = 0; k < 4; k++) star4(ufoX - 140 + k * 90, ufoY - 120 - (k % 2) * 30, 14 + (Math.floor(t * 12 + k) % 3) * 4, '#ffe066');
  const glance = t > T.glance && t < T.glance + .7, jam = t > T.lookJam && t < T.lookUfo, up = t >= T.lookUfo, idea = ss(seg(tq, T.idea, T.idea + .25));
  const L = legsWalk(tq, walk);
  instructor({ x, y: 1660, s: .9, t, legL: L[0], legR: L[1], bob: walk ? -Math.abs(Math.sin(tq * 11)) * 10 : 0,
    lid: glance ? .62 : lerp(.45, .1, idea), look: glance ? [.8, -.7] : jam ? [-.9, .1] : up ? [.8, -.8] : [.3, 0], brow: lerp(-.6, .7, idea), mouth: { o: 0, sm: lerp(-.3, .9, idea) },
    armR: idea > .1 ? { h: [40, -170], bend: 30, hand: 'point' } : { h: [40, 130], bend: 14, hand: 'fist', hold: 'case' },
    armL: t < 15.3 ? { h: [-40, 150], bend: -14 } : { h: [-20, 20], bend: -50, hand: 'fist' } });   // L: a glance at the watch
};
SH.handoff = (t) => {
  const tq = q(t), give = ss(seg(tq, T.give, T.give + .3)), grab = t >= T.grab, pt = ss(seg(tq, T.point, T.point + .25)), sal = ss(seg(tq, T.salute, T.salute + .2));
  const on = back(seg(t, T.beamOn, T.beamOn + .3), 1.2), lift = ei(seg(t, T.lift, 23.0));
  cam(560, lerp(1100, 900, lift), 1.3);
  street(t, 0);
  saucer(600, 300, 1.1, { t });
  beam(600, 360, 1300, 380, on, t);
  alien({ x: 760, y: 1660 - lift * 900, s: 1.1, t, look: grab ? [-.6, .2] : [-.8, .4], arms: sal > 0 ? .2 : .3, shrug: 0, mouth: .3, sm: .8, hold: grab ? 'case' : null });
  if (sal > 0) stroke([[880, 1600 - lift * 900], [900, 1460 - lift * 900]], 10);
  const m = talk(t, ['p1']);
  instructor({ x: 400, y: 1660 - lift * 900, s: 1.0, t, lid: .4, look: pt > .5 ? [.9, 0] : [.6, .1], brow: -.4, mouth: { o: m.o, w: m.w, sm: .3 }, sq: 1 + lift * .15,
    armR: grab ? (pt > 0 ? { h: [lerp(60, 220, pt), lerp(60, -60, pt)], bend: 10, hand: 'point' } : { h: [60, 120], bend: 14 }) : { h: [lerp(40, 190, give), lerp(130, 40, give)], bend: 10, hand: 'fist', hold: 'case' },
    armL: { h: [-30, 150], bend: -14 } });
  // swirl wipe built from beam rings
  const sw = seg(t, T.swirl[0], T.swirl[1]);
  if (sw > 0) swirl(t, sw);
};
function swirl(t, sw) {
  const c = Math.sin(sw * Math.PI);
  reset(); screenRect('#1e1649', clamp(c * 1.6, 0, 1));
  for (let k = 0; k < 10; k++) { const r = (k * 120 + t * 900) % 1300; shape(ell(540, 960, r, r * .8, 40), { fill: null, line: GLOW, lw: 16, alpha: c, boil: .6 }); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t * 8; stroke(spline([[540, 960], [540 + Math.cos(a) * 300, 960 + Math.sin(a) * 300], [540 + Math.cos(a + .8) * 700, 960 + Math.sin(a + .8) * 700]], false), 14, { line: '#ffffff', alpha: c * .7 }); }
}
SH.office = (t) => {
  const tq = q(t), land = t >= T.land, dropY = land ? 0 : -1400 * (1 - seg(t, 23.0, T.land));
  const sip = Math.sin(seg(tq, T.sip, T.sip + 1.0) * Math.PI), m = talk(t, ['p2']), but = ss(seg(tq, T.but, T.but + .3)), glow = seg(t, T.glowBack, T.glowBack + .3);
  const push_ = ss(seg(t, 26.4, 29.4));
  cam(480, 1080, 1.2 + .25 * push_);
  office(t, { glow });
  // alien rides the beam down, puts the briefcase on the desk, zips off
  const aIn = ss(seg(t, 23.4, 23.9)), aOut = ei(seg(t, 25.6, 26.0)), caseOn = seg(t, T.caseDown - .2, T.caseDown);
  if (t > 23.2 && t < 25.6) beam(760, -300, 1600, 160, 1, t);
  if (t > 23.3 && t < 26.0) alien({ x: 760, y: lerp(-300, 1300, aIn) - aOut * 1600, s: .9, t, look: [-.7, .3], arms: t > T.caseDown + .2 ? 1 + Math.sin(t * 16) * .3 : .3, mouth: .3, sm: .8, hold: t < T.caseDown ? 'case' : null });
  instructor({ x: 400, y: 1560 + dropY, s: 1.0, t, sq: landSq(t, T.land), lid: lerp(.5, 0, but), look: [lerp(.2, 0, but), lerp(0, -1, but)], pupil: lerp(5, 3.4, but),
    brow: lerp(.4, 1, but), mouth: { o: sip > .3 ? 0 : m.o, w: m.w, sm: lerp(.8, -.6, but) }, sweat: but > .5 ? (t - T.but) * 1.5 : null,
    armL: { h: [lerp(-50, -10, sip), lerp(40, -60, sip)], bend: -40, hand: 'fist', hold: 'mug' }, armR: { h: [60, 60], bend: 20 } });
  desk(t, { caseOn: t >= T.caseDown - .2 ? caseOn : 0 });
  if (glow > 0) { reset(); screenRect(GLOW, .22 * glow); }
};

// ———————————— type ————————————
function card(t) {
  const c = CARDS.find(c => t >= c[0] && t < c[1]); if (!c) return null;
  const [a, b, big, tag] = c, u = seg(q(t), a, a + .25), s = u < 1 ? back(u, 2.2) : 1, out = 1 - seg(t, b - .15, b);
  reset(); translate(540, 250); scale(s * out, s); rotate(-.04);
  text(big, 10, 12, { font: '700 130px Mitr', fill: '#ff5f7e', outlineW: 22, outlineCol: INK });
  text(big, 0, 0, { font: '700 130px Mitr', fill: '#fff3d6', outlineW: 22, outlineCol: INK });
  reset();
  const n = Math.floor(clamp((t - a - .2) / .03, 0, tag.length));
  shape(rr(540 - 290, 370, 580, 62, 10), { fill: '#1b1422', lw: 5, line: '#fff3d6', alpha: out });
  text(tag.slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ' '), 540, 402, { font: '400 46px VT323', fill: '#ffe066' });
  return [{ id: 'card' + big, text: big, x0: 300, y0: 170, x1: 780, y1: 330 }, { id: 'tag' + tag, text: tag, x0: 250, y0: 370, x1: 830, y1: 432, pass: true }];
}
function title(t) {
  const loop = t >= T.loopCut, a = loop ? T.loopCut + .15 : -1, b = loop ? DUR + 1 : 4.4;
  if (t < a || t >= b) return null;
  const u = loop ? seg(q(t), a, a + .25) : 1, s = u < 1 ? back(u, 2.2) : 1, out = 1 - seg(t, b - .15, b);
  reset(); translate(540, 330); scale(s * out, s); rotate(-.05);
  text('เอาตัวรอดจาก', 6, -84, { font: '700 76px Mitr', fill: '#ff5f7e', outlineW: 16, outlineCol: INK });
  text('เอาตัวรอดจาก', 0, -90, { font: '700 76px Mitr', fill: '#fff3d6', outlineW: 16, outlineCol: INK });
  text('UFO', 12, 64, { font: '700 200px Mitr', fill: '#ff5f7e', outlineW: 26, outlineCol: INK });
  text('UFO', 0, 52, { font: '700 200px Mitr', fill: '#ffe066', outlineW: 26, outlineCol: INK });
  push(); translate(300, 80); rotate(.18); shape(rr(-90, -40, 180, 80, 20), { fill: '#e9506a', lw: 7 }); text('ภาค 2', 0, 2, { font: '700 52px Mitr', fill: '#fff' }); pop();
  return [{ id: 'title', text: 'เอาตัวรอดจาก UFO ภาค 2', x0: 160, y0: 180, x1: 920, y1: 480, pass: loop }];
}
const CUTS = [4.5, 8.2, 12.8, 18.8, 23.0, T.loopCut];
const ids = Object.keys(VO);
const SUBS = ids.map((id, i) => {
  const t0 = VO[id], d = vdur(id), L = LINE[id];
  let t1 = t0 + Math.max(d + .6, 1.8);
  const nx = ids[i + 1] ? VO[ids[i + 1]] - .05 : DUR, cut = CUTS.find(c => c > t0 + d - .1);
  t1 = Math.min(t1, nx, cut ? cut - .02 : DUR);
  return { id, t0, t1: +t1.toFixed(3), text: L.text };
});
const SUBF = '700 56px Mitr';
function wrap(str, maxW = 920) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = SUBF;
  const out = []; let cur = '';
  const words = str.split(' ').flatMap(w => {   // shortcut: a phrase wider than the line is cut by characters; write spaces at phrase breaks instead
    const parts = []; let p = '';
    for (const ch of w) { if (g.measureText(p + ch).width > maxW && p) { parts.push(p); p = ''; } p += ch; }
    return [...parts, p];
  });
  for (const w of words) { const tryS = cur ? cur + ' ' + w : w; if (g.measureText(tryS).width > maxW && cur) { out.push(cur); cur = w; } else cur = tryS; }
  if (cur) out.push(cur); return out;
}
function subs(t) {
  const s = SUBS.find(s => t >= s.t0 && t < s.t1); if (!s) return;
  const lines = wrap(s.text), lh = 76, y1 = H - 330, y0 = y1 - (lines.length - 1) * lh;
  const pop_ = back(seg(t, s.t0, s.t0 + .12), 2);
  reset(); push(); translate(150, y0 - 78); scale(pop_);
  shape(rr(-80, -26, 160, 52, 16), { fill: PAL.tank, lw: 5 });
  text('ครูต้น', 0, 2, { font: '700 32px Mitr', fill: '#fff' });
  pop();
  lines.forEach((l, k) => text(l, 540, y0 + k * lh, { font: SUBF, fill: '#fff', outlineW: 12 }));
}

function render(t) {
  frame(t);
  screenRect('#000');
  window._scan = [];
  SH[shotAt(t)[2]](t);
  window._texts = [...(card(t) || []), ...(title(t) || []), ...window._scan];
  subs(t);
}
window.TEXTS = t => { render(t); return window._texts; };

// ———————————— sound events ————————————
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const c of CUES) add('cue', c.t0, c);
  for (const [a, b, , w] of SHOTS) add('amb', a, { w, d: +(b - a).toFixed(3) });
  for (const c of CARDS) add('pop', c[0] + .02, { v: .7 });
  add('hum', 0, { d: 4.5 }); add('click', .05, { v: .6 }); add('clink', T.clink);
  add('alarm', 4.5, { d: T.sitUp + .4 - 4.5 }); add('groan', T.sitUp); add('slide', T.alienUp, { d: .6 }); add('eek', T.eek); add('pop', T.eek + .05, { v: .5 });
  add('scanSweep', T.scanSweep, { d: 1.2 }); for (let k = 0; k < 6; k++) add('blip', 9.0 + k * .2, { v: .5 }); add('beep', 10.25); add('buzz', T.buzz);
  add('honk', 12.95); add('honk', 15.9, { v: .7 }); add('honk', 17.5, { v: .8 });
  for (let k = 0; k < 13; k++) add('step', 12.85 + k * (T.stop - 12.95) / 13, { v: .55 });
  add('hum', 12.8, { d: 6, v: .35 }); add('tic', T.glance + .05, { v: .6 }); add('skid', T.stop, { v: .5 }); add('ding', T.idea, { v: .7 });
  add('cloth', T.give); add('squish', T.grab, { v: .6 }); add('swish', T.point, { v: .7 }); add('blip', T.salute, { v: .7 });
  add('fwump', T.beamOn); add('suck', T.lift, { d: T.swirl[0] - T.lift + .2 }); add('whooshBig', T.swirl[0]); add('whooshBig', 22.95, { v: .7 });
  add('thud', T.land); add('squeak', T.land + .05, { d: .25 }); add('glorp', 23.85, { v: .6 }); add('thud', T.caseDown, { v: .7 }); add('slurp', T.sip + .2); add('zip', 25.6, { v: .8 });
  add('aircon', 23.0, { d: 6.4 });
  add('fwump', T.glowBack, { v: .8 }); add('hum', T.glowBack, { d: DUR - T.glowBack, v: .8 });
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
for (const f of ['700 56px Mitr', '600 40px Mitr', '400 46px VT323']) await document.fonts.load(f, 'กฎข้อ UFO');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '0'));
window.READY = true;
