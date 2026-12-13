// วิธีเอาตัวรอดจาก UFO — Sci-Fi Sitcom Toon, 1080×1920, 30 s loop
import { clamp, lerp, seg, ss, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, bands, reset } from './toon.js';
import { instructor, alien, saucer, beam, motoTaxi, clothesRack, eye, PAL, GLOW } from './chars.js';
import { DUR, q, VO, SHOTS, shotAt, T, CUES, CARDS } from './story.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('voice/lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? LINE[id].text.length * .07;

// lip sync for on-screen lines (stepped at 12 fps)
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
const legsRun = (tq, amp = 60) => [[Math.sin(tq * 16) * amp, -Math.max(0, Math.cos(tq * 16)) * 40], [-Math.sin(tq * 16) * amp, -Math.max(0, -Math.cos(tq * 16)) * 40]];
const blinkAt = (t, list, d = .1) => list.some(b => t >= b && t < b + d);
const star4 = (x, y, r, col) => shape([[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28], [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], { fill: col, lw: 4 });

// ———————————— worlds (one palette each) ————————————
function night(t, par = 0) {
  bands(['#17113a', '#1e1649', '#271d5a', '#30246b'], -1200, 1500);
  for (let i = 0; i < 40; i++) { const x = hash(i * 3.7) * 1400 - 160, y = hash(i * 9.1) * 1300 - 300; if (hash(i + Math.floor(t * 12) * .01) > .08) dot(x + par * .2, y, 2.2 + hash(i) * 2, '#f3e9ff'); }
  // Bangkok rooftops: shophouses, water tanks, antennas, a tangle of power lines
  const sil = '#100b2b';
  push(); translate(par * .5, 0);
  fillOnly(spline([[-400, 1500], [-400, 1360], [-120, 1360], [-120, 1300], [140, 1300], [140, 1380], [380, 1380], [380, 1270], [620, 1270], [620, 1350], [900, 1350], [900, 1290], [1500, 1290], [1500, 1500]], false), sil, { boil: .4 });
  for (const [x, y] of [[0, 1300], [250, 1380], [760, 1350]]) { shape(rr(x, y - 70, 70, 70, 10), { fill: sil, lw: 5, line: '#2c2266' }); stroke([[x + 120, y], [x + 120, y - 120], [x + 90, y - 100], [x + 150, y - 100]], 5, { line: '#2c2266' }); }
  pop();
  for (let k = 0; k < 4; k++) stroke(spline([[-300, 1180 + k * 26], [300, 1230 + k * 30], [800, 1190 + k * 20], [1400, 1240 + k * 24]], false), 4, { line: '#2c2266' });
  fillOnly(rect(-1000, 1480, 3200, 1800), '#0d0924', { boil: 0 });
  stroke([[-1000, 1482], [2200, 1482]], 6, { line: '#2c2266' });
}
function soi(t, cx) {
  bands(['#ff7d3b', '#ff9450', '#ffab67', '#ffc27f'], -800, 1080);
  // far blocks (parallax .5)
  push(); translate(cx * .5, 0);
  for (let i = -3; i < 14; i++) { const x = i * 300, h = 260 + hash(i * 2.3) * 220; fillOnly(rect(x, 1080 - h, 280, h + 40), '#3c8f92', { boil: .3 }); for (let r = 0; r < 3; r++) fillOnly(rect(x + 30 + r * 80, 1100 - h + 50, 40, 50), '#2b6d72', { boil: .2 }); }
  pop();
  // near shophouses (parallax 1) with signs
  const SIG = ['ข้าวมันไก่', 'ร้านซ่อม', 'วินซอย 7', 'ก๋วยเตี๋ยว', 'เซเว่น?'];
  for (let i = -2; i < 16; i++) {
    const x = i * 440, h = 560;
    shape(rect(x, 1380 - h, 420, h), { fill: '#1f6f78', lw: 6, shade: () => { fillOnly(rect(x + 300, 1380 - h, 140, h), '#17565e', { boil: .3 }); for (let r = 0; r < 3; r++) fillOnly(rect(x + 40 + r * 120, 1380 - h + 60, 70, 90), '#ffcf7a', { boil: .2 }); fillOnly(rect(x + 20, 1240, 380, 140), '#0f3d44', { boil: .2 }); } });
    shape(rr(x + 60, 1150, 300, 70, 12), { fill: '#ffe066', lw: 6 });
    text(SIG[(i + 20) % SIG.length], x + 210, 1186, { font: '700 40px Mitr', fill: INK });
    // power pole + sagging cable bundle
    stroke([[x + 430, 1440], [x + 430, 820]], 12); stroke([[x + 400, 860], [x + 460, 860]], 8);
    for (let k = 0; k < 3; k++) stroke(spline([[x + 430, 860 + k * 14], [x + 650, 960 + k * 20], [x + 870, 860 + k * 14]], false), 4);
  }
  fillOnly(rect(-2000, 1380, 12000, 90), '#5d9aa0', { boil: 0 });
  stroke([[-2000, 1380], [10000, 1380]], 6); stroke([[-2000, 1470], [10000, 1470]], 6);
  fillOnly(rect(-2000, 1470, 12000, 1200), '#2a4b55', { boil: 0 });
  for (let i = -4; i < 40; i++) fillOnly(rect(i * 260, 1690, 130, 16), '#ffd76a', { boil: .3 });
}
function stareWorld(t) {
  bands(['#8c1d6b', '#a4237c', '#bd2c8c', '#d4399b', '#e65aa8'], -1600, 1650);
  for (let i = 0; i < 18; i++) star4(hash(i * 4.1) * 1200 - 60, hash(i * 7.3) * 1500 - 600, 10 + hash(i * 2.2) * 14 + (Math.floor(t * 12 + i) % 4 === 0 ? 4 : 0), '#ffe27a');
  shape(spline([[-600, 1700], [200, 1630], [900, 1660], [1700, 1620], [1700, 2600], [-600, 2600]]), { fill: '#6e1a55', lw: 7 });
  for (let i = 0; i < 9; i++) { const x = i * 140 - 40; stroke([[x, 1680], [x + 10, 1640]], 5); stroke([[x + 14, 1680], [x + 30, 1648]], 5); }
}
function room(t, o = {}) {
  fillOnly(rect(-600, -400, 2400, 1820), '#d8c6a2', { boil: 0 });
  for (let i = 0; i < 9; i++) fillOnly(rect(-600 + i * 260, -400, 12, 1820), '#cfbb94', { boil: .2 });   // dull stripes
  fillOnly(rect(-600, 1400, 2400, 900), '#8a6b4c', { boil: 0 });
  for (let i = 0; i < 8; i++) stroke([[-600, 1480 + i * 90], [1800, 1480 + i * 90]], 4, { line: '#765a3e' });
  shape(rect(-600, 1380, 2400, 30), { fill: '#a88560', lw: 6 });
  // window (night outside)
  shape(rr(660, 260, 340, 420, 10), { fill: '#1e1649', lw: 8, shade: () => { dot(760, 360, 3, '#f3e9ff'); dot(900, 330, 2.5, '#f3e9ff'); dot(840, 470, 2, '#f3e9ff'); if (o.glow) fillOnly(rect(640, 240, 380, 460), GLOW, { alpha: .55 * o.glow, boil: .2 }); } });
  stroke([[830, 260], [830, 680]], 7); stroke([[660, 470], [1000, 470]], 7);
  // wall clock (second hand steps once a second)
  shape(ell(170, 330, 70, 70, 30), { fill: '#f1e6cf', lw: 7 });
  const sa = Math.floor(t) / 60 * TAU - Math.PI / 2; stroke([[170, 330], [170 + Math.cos(sa) * 56, 330 + Math.sin(sa) * 56]], 4); stroke([[170, 330], [170, 286]], 6); stroke([[170, 330], [204, 330]], 6);
  // sofa + framed picture of a duck + fridge
  shape(rr(-300, 1130, 480, 300, 40), { fill: '#9c7653', lw: 7, shade: () => fillOnly(rect(-300, 1290, 500, 40), '#80603f', { boil: .3 }) });
  shape(rr(430, 470, 150, 120, 6), { fill: '#e9dcc0', lw: 6, shade: () => fillOnly(ell(505, 540, 40, 26, 14), '#c8b48e', { boil: .3 }) });
  shape(rr(1040, 640, 260, 780, 20), { fill: '#e6dcc4', lw: 7, shade: () => fillOnly(rect(1040, 900, 300, 10), '#c9bd9f', { boil: .2 }) });
  // a mint wash on the floor while the beam is on
  if (o.glow) shape([[700, 680], [1000, 680], [900, 1600], [380, 1600]], { fill: GLOW, alpha: .18 * o.glow, stroke: false, boil: .5 });
}

// ———————————— poses ————————————
const IX = 540;
function hookPose(t, u) {   // u = hook-local time; u in [-0.6, 0) is the loop lead-in
  const m = talk(t, ['hook']), tq = q(t);
  const wag = u > T.wag && u < T.wag + .5 ? Math.sin((u - T.wag) * 30) * 18 : 0;
  const P = {
    x: IX, y: 1780, s: 1.5, t, lid: .42, look: [0, .05], brow: -1, headTilt: m.on ? (m.o - .3) * .06 : 0,
    mouth: { o: m.o, w: m.w, sm: -.3 }, sq: 1 + .008 * Math.sin(tq * 2.3),
    armR: { h: [90 + wag, -170], bend: 30, hand: 'point' }, armL: { h: [-10, 150], bend: -16, hand: 'fist' },
  };
  if (u < 0) {   // beam slams back: startled look up, then snap into the stern pose
    const k = ss(seg(u, -.32, -.02));
    const dip = Math.sin(seg(u, -.32, -.18) * Math.PI) * 14;
    P.look = [0, lerp(-1, .05, k)]; P.lid = lerp(0, .42, k); P.brow = lerp(1, -1, k); P.mouth = { o: lerp(.5, 0, k), sm: -.3 };
    P.armR = { h: [lerp(40, 90, k), lerp(150, -170, k)], bend: 30, hand: k > .5 ? 'point' : 'open' }; P.bob = dip;
  }
  return P;
}

// ———————————— shots ————————————
const SH = {};
function hookShot(t, u) {
  cam(540, 1010, 1 + .06 * ss(clamp(u / 4.5, 0, 1)));
  night(t);
  const bo = u < 0 ? back(seg(u, -.58, -.3), 1.2) : 1;
  saucer(540, -30, 1.7, { t });
  beam(540, 30, 1760, 520, bo, t);
  instructor(hookPose(t, u));
}
SH.hook = t => hookShot(t, t);
SH.loop = t => { hookShot(t, t - DUR); const f = 1 - seg(t, T.loopCut, T.loopCut + .25); if (f > 0) screenRect(GLOW, .35 * f); };

SH.chase = (t) => {
  const u = t - 4.5, tq = q(t);
  const stop = T.skid - 4.5, rx = u < stop ? 200 + 450 * u : 200 + 450 * stop + 120 * eo(seg(u, stop, stop + .3));
  const cx = rx + 160;
  cam(cx, 1250, 1);
  soi(t, cx - 540);
  const ufoX = u < 1.6 ? rx - 1400 : Math.min(rx - 1400 + 2600 * (u - 1.6), 200 + 450 * stop + 160);
  const ufoY = 760 + Math.sin(t * 3) * 14 + (u > 2.4 ? 60 * ss(seg(u, 2.4, 3.2)) : 0);
  const mx = -500 + 1050 * u;
  if (u > T.chaseBeam - 4.5) beam(ufoX, ufoY + 50, 1600 - ufoY - 40, 200, back(seg(u, T.chaseBeam - 4.5, T.chaseBeam - 4.2), 1.2), t);
  motoTaxi(mx, 1640, .9, t);
  const running = u < stop;
  const L = running ? legsRun(tq) : [[-50, -10], [60, 0]];
  instructor({
    x: rx, y: 1620, s: .62, t, nerv: running ? .7 : .4, lean: running ? .22 : -.18, brow: 1, lid: 0, look: running ? [-.8, -.2] : [0, -.9], pupil: 4,
    mouth: { o: running ? .75 : .45, sm: -.6 }, legL: L[0], legR: L[1], sweat: running ? u * 2 : null,
    armR: running ? { h: [60 * Math.sin(tq * 16), 110], bend: 40, hand: 'fist' } : { h: [80, -200], bend: 20 },
    armL: running ? { h: [-60 * Math.sin(tq * 16), 110], bend: -40, hand: 'fist' } : { h: [-80, -200], bend: -20 },
  });
  saucer(ufoX, ufoY, .8, { t, tilt: u > 1.6 && u < 2.4 ? -.18 : 0, alienIn: { t, look: [-.5, .6] } });
  // speed lines behind the runner
  if (running) for (let k = 0; k < 4; k++) stroke([[rx - 260 - k * 40, 1300 + k * 70], [rx - 420 - k * 60, 1300 + k * 70]], 5, { line: '#ffffff', alpha: .7 });
};
SH.sweat = (t) => {
  const tq = q(t), up = ss(seg(tq, T.lookUp, T.lookUp + .4)), gulp = seg(tq, T.gulp - .1, T.gulp + .3);
  cam(540, 1080, 2.15, 0, 3, t);
  soi(t, 0);
  instructor({ x: 540, y: 1600, s: 1, t, nerv: .9, brow: 1, lid: lerp(0, .1, up), look: [lerp(.15, 0, up), lerp(.1, -1, up)], pupil: 3.6, sweat: (t - 8.5) * 1.3,
    mouth: { o: 0, w: gulp > 0 && gulp < 1 ? .5 : .9, sm: -.8 }, sq: 1 - Math.sin(gulp * Math.PI) * .04 });
  reset(); screenRect(GLOW, .16);
  shape([[260, 0], [820, 0], [1100, 1920], [-20, 1920]], { fill: GLOW, alpha: .12, stroke: false, boil: .5 });
};
function backHead(x, y, s) {   // ครูต้น from behind: neck, shoulders, colander
  push(); translate(x, y); scale(s);
  shape(spline([[-260, 300], [-240, 120], [-120, 60], [120, 60], [240, 120], [260, 300]]), { fill: PAL.tank, lw: 7, shade: () => fillOnly(rect(60, 40, 300, 300), PAL.tankS, { boil: .3 }) });
  shape(rr(-50, -10, 100, 90, 20), { fill: PAL.skin, lw: 6 });
  for (const sx of [-1, 1]) shape(ell(sx * 106, -96, 20, 28, 16), { fill: PAL.skin, lw: 6 });
  shape(ell(0, -100, 108, 112, 40), { fill: PAL.skin, lw: 7, shade: () => fillOnly(ell(60, -80, 60, 100, 20), PAL.skinS, { boil: .3 }) });
  shape(arc(0, -196, 124, 100, Math.PI, TAU, 32), { fill: PAL.col, lw: 7, shade: () => { for (let r = 0; r < 3; r++) for (let k = -4; k <= 4; k++) dot(k * 24 + (r % 2) * 12, -220 - r * 28, 4.5); } });
  shape(rr(-132, -204, 264, 26, 12), { fill: PAL.col, lw: 6 });
  stroke(spline([[-18, -268], [-26, -314], [-8, -338], [-30, -362]], false), 6);
  shape(ell(-30, -366, 12, 12, 14), { fill: '#ff5a4a', lw: 5 });
  pop();
}
SH.look = (t) => {
  const lean = ss(seg(t, T.alienLean, T.alienLean + .4));
  cam(540, lerp(980, 940, seg(t, 10.5, 12.6)), lerp(1, 1.06, seg(t, 10.5, 12.6)), -.04);
  stareWorld(t);
  saucer(560, 560, 1.75, { t, alienIn: { t, look: [0, .8], lid: lerp(.1, 0, lean), blink: blinkAt(t, [T.alienBlink], .12), stalk: [lean * .3, 0, -lean * .3], mouth: 0 } });
  beam(560, 640, 1100, 360, .5, t);
  backHead(300, 1720, 1.9);
};
SH.eyes = (t) => {
  // one tall world: the alien's three eyes on top (y ≈ -1000), ครูต้น's eyes below (y ≈ 1000); whip pans between them
  const up = ss(seg(t, T.whipUp, T.whipUp + .15)), dn = ss(seg(t, T.whipDown, T.whipDown + .15));
  const cy = lerp(1000, -1000, up - dn);
  cam(540, cy, 1);
  // alien ECU
  fillOnly(rect(-200, -2000, 1500, 2100), PAL.blob, { boil: 0 });
  for (const [x, y] of [[-20, -900], [540, -1120], [1100, -900]]) shape(ell(x, y + 160, 80, 220, 20), { fill: PAL.blobS, lw: 7 });
  const nar = ss(seg(t, T.narrow, T.narrow + .25));
  for (const [x, y] of [[180, -900], [540, -1060], [900, -900]]) eye(x, y, 170, 170, { lid: lerp(.05, .55, nar), look: [0, .5], pupil: 22, skin: PAL.blobS, lw: 8 });
  for (const [x, y, a] of [[180, -900, .3], [540, -1060, 0], [900, -900, -.3]]) { push(); translate(x, y - 200); rotate(a * nar); shape(rr(-110, -20, 220, 40, 18), { fill: '#6e4fc4', lw: 6 }); pop(); }
  // his eyes ECU
  fillOnly(rect(-200, 0, 1500, 2100), PAL.skin, { boil: 0 });
  shape(rr(-200, 380, 1500, 160, 40), { fill: PAL.col, lw: 8, shade: () => { for (let k = 0; k < 10; k++) dot(k * 130, 430, 10); } });
  const meet = ss(seg(t, 12.7, 13.0)), shrink = seg(t, 14.0, 14.1);
  for (const x of [300, 780]) { eye(x, 1000, 220, 240, { lid: lerp(.4, .15, meet), look: [0, -meet], pupil: lerp(26, 9, shrink), lw: 9 }); }
  for (const sx of [-1, 1]) shape(rr(540 + sx * 240 - 150, 660 - meet * 40, 300, 46, 20), { fill: PAL.brow, lw: 6 });
  // whip smear
  const sp = Math.max(Math.sin(seg(t, T.whipUp, T.whipUp + .15) * Math.PI), Math.sin(seg(t, T.whipDown, T.whipDown + .15) * Math.PI));
  if (sp > .05) { reset(); for (let k = 0; k < 14; k++) { const x = hash(k * 3.3) * W; stroke([[x, 0], [x, H]], 6 + hash(k) * 10, { line: k % 2 ? '#ffffff' : INK, alpha: .5 * sp, boil: 0 }); } }
};
SH.suck = (t) => {
  const tq = q(t), u = ei(seg(t, T.lift, T.gone)), on = back(seg(t, T.suckBeam, T.suckBeam + .3), 1.2);
  const wob = t > T.gone ? Math.sin((t - T.gone) * 20) * .12 * Math.exp(-(t - T.gone) * 4) : 0;
  const ins = ss(seg(t, T.wheel, T.wheel + .25));   // push into the dome: the lab-rat wheel
  cam(540, lerp(lerp(1060, 800, ss(seg(t, T.lift, T.gone))), 340, ins), lerp(lerp(1, 1.1, seg(t, 14.2, 17)), 2.6, ins));
  stareWorld(t);
  beam(540, 440, 1220, 330, on, t);
  if (t < T.gone) {
    const fl = t > T.suckBeam + .2 ? Math.sin(tq * 20) : 0, hov = ss(seg(t, T.suckBeam + .2, T.lift)) * 40;
    instructor({ x: 540, y: lerp(1660 - hov, 470, u), s: .8 * (1 - u * .85), sq: 1 + u * .7, t, nerv: .6, brow: 1, lid: 0, look: [0, -.6], pupil: 3.5, mouth: { o: .7 + .2 * fl, sm: -.6 },
      armR: { h: [120 + fl * 30, -160], bend: 30 }, armL: { h: [-120 - fl * 30, -160], bend: -30 }, legL: [-30 + fl * 30, -20], legR: [30 - fl * 30, -40] });
  }
  saucer(540, 380, 1.3, { t, tilt: wob, alienIn: t > T.gone ? null : { t, look: [0, .9], lid: .5 }, wheel: t > T.wheel ? { t } : null });
};
SH.r3 = (t) => {
  const tq = q(t), m = talk(t, ['r3']), rush = ss(seg(t, T.rush, T.rush + .3));
  cam(540, lerp(1040, 1000, rush), lerp(1.3, 1.9, rush) + .04 * seg(t, 17, T.rush));
  night(t);
  saucer(540, -30, 1.7, { t, lights: .3 });
  const side = Math.floor(tq * 2) % 2 ? .7 : -.7;
  instructor({ x: IX, y: 1780, s: 1.5, t, lid: .55, look: [t < T.rush ? side : 0, .1], brow: -1, lean: .05, headTilt: .05,
    mouth: { o: m.o, w: m.w, sm: -.2 }, armR: { h: [70, -150], bend: 30, hand: 'point' }, armL: { h: [-10, 150], bend: -16, hand: 'fist' } });
};
function livingPose(t, o = {}) {
  const tw = t > T.twitch && t < T.twitch + .4 ? (Math.floor((t - T.twitch) * 12) % 2 ? .25 : 0) : 0;
  return { x: 300, y: 1500, s: 1, t, lid: .05 + tw, look: [0, 0], pupil: 3.2, brow: .2, mouth: { o: 0, w: 1.1, sm: .5 }, wide: 1.06,
    armR: { h: [190, 0], bend: 0, hand: 'flat' }, armL: { h: [-190, 0], bend: 0, hand: 'flat' }, towels: true,
    sock: t > T.sockFall ? seg(t, T.sockFall, T.sockFall + .45) : 0, ...o };
}
SH.living = (t) => {
  const glow = seg(t, T.glowOn, T.glowOn + .15) * (1 - seg(t, T.glowOff, T.glowOff + .2));
  const push_ = ss(seg(t, T.pause[0], T.pause[1]));
  cam(540, 1000 - push_ * 20, 1 + .07 * push_);
  room(t, { glow });
  clothesRack(820, 1500, 1.02, t);
  // the alien comes down upside down on a beam through the ceiling, looks rack ↔ man, gets confused, shrugs, leaves
  const d = ss(seg(t, ...T.descend)), upz = ei(seg(t, T.zipUp, T.zipUp + .45));
  if (glow > 0) beam(610, -200, 1600, 120, glow, t);
  if (t > T.descend[0] && t < T.zipUp + .5) {
    let look = [0, 0], stalk = [0, 0, 0];
    if (t > T.lookRack) look = [.9, .2];
    if (t > T.lookMan) look = [-.9, .2];
    if (t > T.confused && t < T.pause[0]) { const k = Math.floor(q(t) * 6) % 2; look = [[-.9, .2], [.9, .2], [-.9, .2]].map((v, i) => (i + k) % 2 ? v : [-v[0], v[1]]); stalk = [.4, -.3, .5]; }
    if (t >= T.pause[0]) { look = [0, -.6]; stalk = [.1, 0, -.1]; }                    // (upside down) staring at the floor where the sock lands
    if (t >= T.sockFall + .3) look = [0, -1];
    alien({ x: 610, y: lerp(-600, 700, d) - upz * 1600, s: 1.15, rot: Math.PI, t, look, stalk, lid: t > T.pause[0] ? .35 : .05,
      shrug: ss(seg(t, T.shrug, T.shrug + .25)) * (1 - seg(t, T.zipUp, T.zipUp + .2)), mouth: t > T.hm && t < T.hm + .3 ? .4 : 0, sm: t > T.confused ? -.4 : .3 });
  }
  const holdBreath = seg(t, T.lookMan, T.lookMan + .2) * (1 - seg(t, T.shrug, T.shrug + .3));
  instructor(livingPose(t, { puff: holdBreath * .8, look: t > T.lookMan && t < T.zipUp ? [.5, -.3] : [0, 0] }));
};
SH.relief = (t) => {
  const tq = q(t), m = talk(t, ['p3']), un = eo(seg(tq, T.unfreeze, T.unfreeze + .3)), th = back(seg(tq, T.thumb, T.thumb + .25), 1.6);
  const but = ss(seg(tq, T.but, T.but + .3)), glow = seg(t, T.glowBack, T.glowBack + .3);
  cam(310, 1060, 1.75);
  room(t, { glow });
  clothesRack(820, 1500, 1.02, t);
  instructor({
    x: 300, y: 1500, s: 1, t, lid: lerp(.3, 0, but), look: [0, lerp(0, -1, but)], pupil: lerp(5, 3.4, but), brow: lerp(.45, 1, but), mouth: { o: m.o, w: m.w, sm: lerp(.8, -.6, but) },
    sq: 1 - .05 * Math.sin(seg(tq, T.unfreeze, T.unfreeze + .4) * Math.PI), sweat: but > .5 ? (t - T.but) * 1.5 : null,
    armR: { h: [lerp(190, 60, un), lerp(0, lerp(120, -150, th), un)], bend: 20, hand: th > .2 ? 'thumb' : 'open' }, armL: { h: [lerp(-190, -30, un), lerp(0, 150, un)], bend: -14 },
  });
  // the towels slide off his arms when he unfreezes
  if (un < 1) for (const [x0, c] of [[200, '#ff9fb6'], [440, '#7cc6ff']]) { const f = seg(t, T.unfreeze, T.unfreeze + .5); shape(rr(x0 - 50 + (x0 < 300 ? -1 : 1) * f * 30, 1150 + f * f * 280, 100, 130, 10), { fill: c, lw: 6, alpha: 1 - f * .2 }); }
  if (glow > 0) { reset(); screenRect(GLOW, .22 * glow); }
};

// ———————————— type: rule cards, title, subtitles ————————————
function card(t) {
  const c = CARDS.find(c => t >= c[0] && t < c[1]); if (!c) return null;
  const [a, b, big, tag] = c, u = seg(q(t), a, a + .25), s = u < 1 ? back(u, 2.2) : 1, out = 1 - seg(t, b - .15, b);
  reset(); translate(540, 250); scale(s * out, s); rotate(-.04);
  text(big, 10, 12, { font: '700 130px Mitr', fill: '#ff5f7e', outlineW: 22, outlineCol: INK });
  text(big, 0, 0, { font: '700 130px Mitr', fill: '#fff3d6', outlineW: 22, outlineCol: INK });
  reset();
  const n = Math.floor(clamp((t - a - .2) / .03, 0, tag.length));
  shape(rr(540 - 260, 370, 520, 62, 10), { fill: '#1b1422', lw: 5, line: '#fff3d6', alpha: out });
  text(tag.slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ' '), 540, 402, { font: '400 46px VT323', fill: '#ffe066' });
  return [{ id: 'card' + big, text: big, x0: 300, y0: 170, x1: 780, y1: 330 }, { id: 'tag' + tag, text: tag, x0: 280, y0: 370, x1: 800, y1: 432, pass: true }];
}
function title(t) {
  const loop = t >= T.loopCut, a = loop ? T.loopCut + .15 : -1, b = loop ? DUR + 1 : 4.4;
  if (t < a || t >= b) return null;
  const u = loop ? seg(q(t), a, a + .25) : 1, s = u < 1 ? back(u, 2.2) : 1, out = 1 - seg(t, b - .15, b);
  reset(); translate(540, 330); scale(s * out, s); rotate(-.05);
  text('วิธีเอาตัวรอดจาก', 6, -84, { font: '700 76px Mitr', fill: '#ff5f7e', outlineW: 16, outlineCol: INK });
  text('วิธีเอาตัวรอดจาก', 0, -90, { font: '700 76px Mitr', fill: '#fff3d6', outlineW: 16, outlineCol: INK });
  text('UFO', 12, 64, { font: '700 200px Mitr', fill: '#ff5f7e', outlineW: 26, outlineCol: INK });
  text('UFO', 0, 52, { font: '700 200px Mitr', fill: '#ffe066', outlineW: 26, outlineCol: INK });
  return [{ id: 'title', text: 'วิธีเอาตัวรอดจาก UFO', x0: 160, y0: 180, x1: 920, y1: 480, pass: loop }];
}
const CUTS = [4.5, 10.5, 17.0, 19.0, T.pause[0], 27.0, T.loopCut];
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
  SH[shotAt(t)[2]](t);
  window._texts = [...(card(t) || []), ...(title(t) || [])];
  subs(t);
}
window.TEXTS = t => { render(t); return window._texts; };

// ———————————— sound events (for mix.py / score.py) ————————————
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const c of CUES) add('cue', c.t0, c);
  for (const [a, b, , w] of SHOTS) add('amb', a, { w, d: +(b - a).toFixed(3) });
  add('hum', 0, { d: 4.5 }); add('click', .05, { v: .6 }); add('swish', T.wag, { v: .7 });
  for (const c of CARDS) add('pop', c[0] + .02, { v: .7 });
  // chase
  for (let k = 0; k < 13; k++) add('step', 4.5 + k * (T.skid - 4.6) / 13, { v: .6 });
  add('moto', 4.5, { d: 3.8 }); add('zip', T.ufoPass); add('skid', T.skid); add('fwump', T.chaseBeam); add('hum', T.chaseBeam + .1, { d: 10.5 - T.chaseBeam - .1, v: .7 });
  add('gulp', T.gulp);
  // stare
  add('hum', 10.5, { d: 6.5, v: .55 }); add('wetblink', T.alienBlink); add('squish', T.alienLean, { v: .5 });
  add('whip', T.whipUp - .02); add('whip', T.whipDown - .02); add('blip', 12.95); add('blip', T.narrow + .1, { v: .8 }); add('tick', 14.02, { v: .7 });
  add('fwump', T.suckBeam); add('suck', T.lift, { d: T.gone - T.lift }); add('slide', T.lift + .1, { d: T.gone - T.lift }); add('pop', T.gone); add('squeak', T.wheel, { d: 17 - T.wheel });
  // rule 3 + living room
  add('whooshBig', T.rush); add('freeze', 19.0);
  add('fridge', 19.0, { d: 8.0 }); for (let k = 20; k <= 28; k++) add('tick', k, { v: .5 });
  add('fwump', T.glowOn); add('hum', T.glowOn + .1, { d: T.glowOff - T.glowOn, v: .5 }); add('glorp', T.descend[1] - .1);
  add('blip', T.lookRack, { v: .7 }); add('blip', T.lookMan, { v: .7 }); add('squish', T.confused, { v: .5 }); add('hm', T.hm);
  add('tic', T.twitch, { v: .6 }); add('plop', T.sockFall + .45); add('shrug', T.shrug); add('zip', T.zipUp, { v: .9 });
  add('exhale', T.unfreeze); add('cloth', T.unfreeze + .1); add('pop', T.thumb + .05, { v: .6 }); add('ding', T.thumb + .1, { v: .5 });
  add('fwump', T.glowBack, { v: .8 }); add('hum', T.glowBack, { d: DUR - T.glowBack, v: .8 });
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
for (const f of ['700 56px Mitr', '600 40px Mitr', '400 46px VT323']) await document.fonts.load(f, 'กฎข้อ UFO');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '0'));
window.READY = true;
