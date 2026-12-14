// ไคจูตื่น (Kaiju Wakes) — Sci-Fi Sitcom Toon, 1080×1920
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, vnoise, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, S, noodle, quad, reset, getM, setM, tx, bands } from './toon.js';
import { DUR, q, VO, SHOTS, shotAt, T, CUES } from './story.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('voice/lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? LINE[id].text.length * .07;

// —— palette ——
const C = {
  wall: '#efdfc0', wallS: '#dcc8a2', wood: '#a8794e', woodS: '#8a5f3a', woodD: '#6e4a2c', floor: '#7d6a55', cream: '#fff6e4',
  sky: ['#c6d2d8', '#b3c3cc', '#a1b4c0', '#8fa6b4'], sea: '#3e5a72', seaS: '#2f4a60', seaL: '#5a7890', foam: '#eef4f5',
  bld: '#8f8aa0', bldS: '#77718a', bld2: '#a39eb2', win: '#b9c9d6', winS: '#97aabb', road: '#5d5a66', roadL: '#e9e2cf', fog: 'rgba(238,242,244,.55)',
  kai: '#24434f', kaiS: '#18323c', belly: '#5d7f73', barn: '#cfc6a8', weed: '#5b6b3a', mouthIn: '#3a1626', tongue: '#c2506a', tooth: '#f4efe0',
  glowO: '#ff8a1f', glowP: '#b45cff', glowOL: '#ffd29a', glowPL: '#e6c4ff', crysDark: '#4c4058',
  skinB: '#e3ad82', skinBs: '#c48e64', shirt: '#cfe0ef', shirtS: '#a9c2d8', tie: '#d1344b', hair: '#2a2030',
  skinN: '#c98d5e', skinNs: '#a9714a', onesie: '#9a92ad', onesieS: '#7d7593', spike: '#efe6d2',
  tuk: '#a3243a', tukS: '#7c1a2c', tukTrim: '#f0c040', tire: '#2b2733',
  rice: '#fbf7ee', riceS: '#e6dfd0', kaprao: '#7a4a2c', basil: '#3f7a3a', chili: '#d8332e', egg: '#fffaf0', yolk: '#f6b93b', crisp: '#c98a3e', plate: '#f4f1ea', plateS: '#d8d2c6',
  white: '#ffffff', sweat: '#bfe9ff', water: 'rgba(178,214,232,.55)', glass: 'rgba(230,244,250,.35)',
};
const NAT = '#8a7fb0';

// —— camera: a BASE matrix (identity, or the phone screen) times the shot camera ——
let BASE = [1, 0, 0, 1, 0, 0];
function shake(t, amp, f = 7, seed = 0) {
  if (!amp) return [0, 0, 0];
  const n = (k) => (vnoise(t * f + seed + k * 31.7) - .5) * 2 + (vnoise(t * f * 2.3 + seed + k * 77.1) - .5) * .6;
  return [n(0) * amp, n(1) * amp, n(2) * amp * .0015];
}
function cam(cx, cy, z, { rot = 0, sh = 0, t = 0, sx = 1, sy = 1 } = {}) {
  reset(); setM(BASE); translate(W / 2, H / 2);
  const [dx, dy, dr] = shake(t, sh);
  translate(dx, dy); scale(z * sx, z * sy); rotate(rot + dr); translate(-cx, -cy);
}

// —— lip sync from the narrator's lines (12 fps) ——
function talk(t) {
  const tq = q(t);
  for (const [id, t0] of Object.entries(VO)) {
    if (tq >= t0 && tq < t0 + vdur(id)) {
      const k = Math.floor((tq - t0) * 24), lp = LIPS[id];
      const o = lp ? (lp.o[k] ?? 0) : .4, b = lp ? (lp.b[k] ?? .5) : .5;
      return { o, w: .8 + .45 * b - .2 * o, talking: true };
    }
  }
  return { o: 0, w: 1, talking: false };
}

// ———————————————— face parts ————————————————
function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 5, skin, closed = false, lw = 6, jitter = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .1, rx * .85, ry * .5, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: C.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
    }
  });
}
function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, lw = 6, teeth = true, inC = C.mouthIn } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k], rc = [cx + hw, cy - sm * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  shape([...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)], {
    fill: inC, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .3 + 6), C.white, { boil: .3 });
      fillOnly(ell(cx + hw * .1, cy + h * .95, hw * .6, h * .45, 20), C.tongue, { boil: .3 });
    }
  });
}
const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: C.sweat, lw: 5 });
function hand(x, y, ang, r, col) {
  push(); translate(x, y); rotate(ang);
  shape(spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]]), { fill: col, lw: 6 });
  pop();
}

// ———————————————— the kaiju ————————————————
// origin = waterline centre, y up is negative. P: {lit:[5], flare, o (mouth), closed, lid, look, charge, drip}
const SPINES = [[-300, -540, -.55, 250], [-160, -640, -.25, 330], [0, -680, 0, 420], [160, -640, .25, 330], [300, -540, .55, 250]];
function crystal(x, y, a, h, i, lit, flare = 0) {
  const col = i % 2 ? C.glowP : C.glowO, lite = i % 2 ? C.glowPL : C.glowOL;
  push(); translate(x, y); rotate(a);
  if (lit > 0) {   // flat glow rings, not gradients
    const r = h * (.62 + flare * .5);
    fillOnly(ell(0, -h * .55, r, r * 1.08, 40), col, { alpha: .16 * lit, boil: .5 });
    fillOnly(ell(0, -h * .55, r * .72, r * .8, 36), col, { alpha: .2 * lit, boil: .5 });
  }
  const P = [[-h * .2, 20], [-h * .24, -h * .55], [-h * .08, -h], [h * .1, -h * .92], [h * .24, -h * .5], [h * .2, 20]];
  shape(P, { fill: lit > .5 ? col : C.crysDark, lw: 7, shade: () => {
    fillOnly([[0, 30], [-h * .02, -h * .96], [h * .1, -h * .92], [h * .24, -h * .5], [h * .2, 30]], lit > .5 ? lite : '#5d5070', { boil: .4 });
  } });
  stroke([[-h * .02, 10], [-h * .05, -h * .9]], 4);
  pop();
}
function kaiju(x, y, s, P = {}) {
  const lit = P.lit || [0, 0, 0, 0, 0], o = P.o || 0;
  push(); translate(x, y); scale(s);
  SPINES.forEach(([sx, sy, a, h], i) => crystal(sx, sy, a, h, i, lit[i], P.flare || 0));
  // arms resting on the water
  for (const sx of [-1, 1]) {
    shape(noodle([sx * 380, -260], [sx * 520, 10], sx * 40, 150, 120), { fill: C.kai, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 440 : -700, -300, 260, 400), C.kaiS, { boil: .3 }) });
    for (let k = 0; k < 3; k++) shape([[sx * (470 + k * 34), 0], [sx * (490 + k * 34), 40], [sx * (505 + k * 34), 0]], { fill: C.tooth, lw: 5 });
  }
  const body = spline([[-470, 60], [-450, -250], [-370, -520], [-210, -650], [0, -690], [210, -650], [370, -520], [450, -250], [470, 60]]);
  shape(body, { fill: C.kai, lw: 8, shade: () => {
    fillOnly(spline([[180, -700], [420, -560], [520, -200], [520, 100], [330, 100], [360, -300]]), C.kaiS, { boil: .4 });
    fillOnly(ell(0, -60, 330, 230, 40), C.belly, { boil: .4 });
    for (let k = 0; k < 4; k++) stroke(arc(0, -60 + k * 50, 300 - k * 25, 40, Math.PI * 1.15, Math.PI * 1.85, 16), 4, { line: '#4a6a5f' });
    for (let i = 0; i < 22; i++) {   // barnacles
      const a = hash(i * 3.7), b = hash(i * 9.1), bx = -380 + a * 760, by = -620 + b * 360;
      if (Math.abs(bx) < 260 && by > -540 && by < -380) continue;   // keep the eyes clear
      const r = 13 + 8 * hash(i); shape([[bx - r, by + r * .6], [bx - r * .45, by - r * .5], [bx + r * .45, by - r * .5], [bx + r, by + r * .6]], { fill: C.barn, lw: 4 }); stroke([[bx - r * .3, by - r * .45], [bx + r * .3, by - r * .45]], 4);
    }
  } });
  // brow ridges
  for (const sx of [-1, 1]) shape(spline([[sx * 60, -530], [sx * 150, -575], [sx * 240, -545], [sx * 230, -520], [sx * 150, -540], [sx * 70, -505]]), { fill: C.kaiS, lw: 6 });
  // sleepy eyes with bags
  for (const sx of [-1, 1]) {
    const ex = sx * 150;
    eye(ex, -470, 52, 46, { lid: P.lid ?? .55, look: P.look || [0, .2], pupil: 6, skin: C.kai, closed: P.closed, lw: 7, jitter: P.jitter || 0 });
    stroke(arc(ex, -418, 44, 10, Math.PI * .15, Math.PI * .85, 10), 4); stroke(arc(ex, -404, 30, 7, Math.PI * .25, Math.PI * .75, 8), 3.5);
  }
  // nostrils
  for (const sx of [-1, 1]) shape(ell(sx * 34, -380, 12, 7, 10), { fill: C.kaiS, lw: 4 });
  // mouth: a wide yawn (the "roar")
  const mw = 520, hw = mw / 2, mh = 40 + o * 300, my = -300;
  if (o < .05) { stroke(quad([-hw, my], [0, my + 40], [hw, my], 20), 7); }
  else shape([...quad([-hw, my], [0, my - mh * .25], [hw, my], 16), ...quad([hw, my], [0, my + mh], [-hw, my], 18)], { fill: C.mouthIn, lw: 8, shade: () => {
    for (let k = 0; k < 9; k++) { const x0 = -hw + 40 + k * (mw - 80) / 8; fillOnly([[x0 - 16, my - 30], [x0 + 16, my - 30], [x0, my + 26]], C.tooth, { boil: .3 }); }
    fillOnly(ell(0, my + mh * .85, hw * .55, mh * .35, 24), C.tongue, { boil: .3 });
  } });
  // underbite tusks
  for (const sx of [-1, 1]) shape([[sx * 150, my + 20 + o * 40], [sx * 170, my - 50 + o * 40], [sx * 195, my + 20 + o * 40]], { fill: C.tooth, lw: 6 });
  // seaweed draped over the head
  for (const [wx, L] of [[-250, 160], [-120, 110], [90, 140], [260, 190]]) {
    const top = -650 + Math.abs(wx) * .25;
    shape(noodle([wx, top - 20], [wx + 12, top + L], 14, 28, 12), { fill: C.weed, lw: 5 });
  }
  if (P.charge > 0) plasma(0, my + 60, P.charge, P.t || 0);
  pop();
}
function plasma(x, y, c, t) {
  const r = 40 + c * 230, pul = 1 + .06 * Math.sin(t * 30);
  for (let k = 0; k < 10; k++) {   // sparks pulled in
    const a = k / 10 * TAU + t * 2, d = r * (1.6 + ((t * 2.2 + hash(k)) % 1) * 1.2) * (1 - ((t * 2.2 + hash(k)) % 1) * .5);
    stroke([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + 50), y + Math.sin(a) * (d + 50)]], 6, { line: k % 2 ? C.glowP : C.glowO });
  }
  fillOnly(ell(x, y, r * 1.7 * pul, r * 1.7 * pul, 40), C.glowO, { alpha: .14, boil: .6 });
  fillOnly(ell(x, y, r * 1.3 * pul, r * 1.3 * pul, 40), C.glowP, { alpha: .18, boil: .6 });
  shape(ell(x, y, r * pul, r * pul, 40), { fill: C.glowO, lw: 7, shade: () => fillOnly(ell(x - r * .1, y - r * .1, r * .6, r * .6, 30), C.glowOL, { boil: .5 }) });
}
function tail(x, y, s, a, lit = 1) {
  push(); translate(x, y); scale(s); rotate(a);
  const pts = [[-900, 0], [-500, -60], [0, -40], [500, 30], [900, 0]];
  const sp = spline(pts, false, 6);
  for (let i = 2; i < sp.length - 4; i += 5) { const [px, py] = sp[i]; crystal(px, py - 70 + i * .6, -.2, 160 - i * 1.6, i, lit); }
  const upper = sp.map(([px, py], i) => [px, py - lerp(140, 20, i / (sp.length - 1))]), lower = sp.map(([px, py], i) => [px, py + lerp(140, 20, i / (sp.length - 1))]).reverse();
  shape([...upper, ...lower], { fill: C.kai, lw: 8, shade: () => fillOnly(lower, C.kaiS, { alpha: .9, boil: .3 }) });
  for (let i = 0; i < 8; i++) { const [px, py] = sp[3 + i * 3]; shape(ell(px, py - 30, 14, 10, 10), { fill: C.barn, lw: 4 }); }
  pop();
}

// ———————————————— the cast ————————————————
// Boss: the panicking roommate (front view head). P: {x,y,s,o,sm,look,pupil,jit,sweat,tieA,lid,blink}
function bossHead(P) {
  const jit = P.jit ? (hash(Math.floor((P.t || 0) * 12) * 3.3) - .5) * 8 * P.jit : 0;
  push(); translate(P.x + jit, P.y); scale(P.s ?? 1);
  for (const sx of [-1, 1]) shape(ell(sx * 118, 10, 22, 32, 16), { fill: C.skinB, lw: 6 });
  shape(spline([[0, -190], [92, -170], [124, -60], [116, 80], [70, 170], [0, 196], [-70, 170], [-116, 80], [-124, -60], [-92, -170]]), { fill: C.skinB, lw: 7, shade: () => fillOnly(spline([[60, -200], [150, -60], [150, 200], [40, 210], [96, 40]]), C.skinBs, { boil: .3 }) });
  // hair: flat top + one wild tuft
  shape(spline([[-110, -110], [-96, -186], [0, -214], [96, -186], [112, -110], [60, -150], [0, -160], [-60, -150]]), { fill: C.hair, lw: 6 });
  stroke(spline([[10, -205], [30, -270], [70, -300], [90, -270]], false), 9, { line: C.hair }); stroke(spline([[10, -205], [30, -270], [70, -300], [90, -270]], false), 3);
  // worried brows (inner ends up)
  const br = P.brow ?? 1;
  stroke([[-96, -64 + br * 4], [-30, -86 - br * 14]], 9); stroke([[96, -64 + br * 4], [30, -86 - br * 14]], 9);
  const shk = P.jit ? (hash(Math.floor((P.t || 0) * 24) * 1.7) - .5) * 4 * P.jit : 0;
  for (const ex of [-52, 52]) eye(ex, -22, 46 * (P.eyeS ?? 1), 52 * (P.eyeS ?? 1), { lid: P.blink ? 1 : (P.lid ?? 0), look: P.look || [0, 0], pupil: P.pupil ?? 4, skin: C.skinB, jitter: shk });
  shape(spline([[0, 20], [14, 60], [0, 74], [-12, 66]]), { fill: C.skinBs, lw: 5 });
  mouth(0, 112, 110, { o: P.o || 0, w: P.mw ?? 1, sm: P.sm ?? -.7, teeth: true });
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-130, -120 + u * 60, 1.3); sweat(140, -80 + ((u + .5) % 1) * 60, 1.1); }
  pop();
}
function bossBody(P) {
  push(); translate(P.x, P.y); scale(P.s ?? 1);
  shape(spline([[-210, 400], [-200, 120], [-120, 20], [120, 20], [200, 120], [210, 400]]), { fill: C.shirt, lw: 7, shade: () => fillOnly(spline([[80, 0], [260, 100], [260, 420], [120, 420], [150, 150]]), C.shirtS, { boil: .3 }) });
  shape([[-60, 10], [0, 70], [-40, 100], [-100, 30]], { fill: C.shirt, lw: 6 }); shape([[60, 10], [0, 70], [40, 100], [100, 30]], { fill: C.shirt, lw: 6 });
  push(); translate(0, 70); rotate(P.tieA || 0);
  shape([[-16, 0], [16, 0], [30, 190], [0, 230], [-30, 190]], { fill: C.tie, lw: 6 }); shape(ell(0, 4, 20, 16, 12), { fill: C.tie, lw: 5 });
  pop();
  pop();
}
// Nat: the deadpan narrator in a kaiju onesie. P: {x,y,s,o,w,look,lid,brow,closed,chew, hand:{x,y}, cheek}
function nat(P) {
  push(); translate(P.x, P.y); scale(P.s ?? 1, (P.s ?? 1) * (P.sq ?? 1));
  // body (onesie)
  shape(spline([[-250, 520], [-240, 240], [-160, 120], [160, 120], [240, 240], [250, 520]]), { fill: C.onesie, lw: 7, shade: () => fillOnly(spline([[100, 100], [300, 220], [300, 560], [160, 560], [180, 260]]), C.onesieS, { boil: .3 }) });
  stroke([[0, 150], [0, 520]], 5);
  // hood behind the head with felt spikes
  for (const [sx, sy, a, h] of [[-120, -150, -.6, 70], [-60, -205, -.25, 90], [10, -222, 0, 100], [80, -205, .3, 90], [135, -150, .6, 70]]) {
    push(); translate(sx, sy); rotate(a); shape([[-24, 10], [0, -h], [24, 10]], { fill: C.spike, lw: 6 }); pop();
  }
  shape(ell(0, -10, 205, 200, 50), { fill: C.onesie, lw: 7, shade: () => fillOnly(ell(90, 10, 140, 220, 30), C.onesieS, { boil: .3 }) });
  // felt eyes on the hood
  for (const sx of [-1, 1]) { shape(ell(sx * 70, -168, 22, 18, 14), { fill: C.white, lw: 5 }); dot(sx * 70, -166, 6); }
  // face
  const fy = 30;
  shape(spline([[0, fy - 150], [110, fy - 120], [140, fy - 10], [118, fy + 110], [0, fy + 160 + (P.cheek || 0) * 6], [-118, fy + 110], [-140, fy - 10], [-110, fy - 120]]), { fill: C.skinN, lw: 7, shade: () => {
    fillOnly(spline([[70, fy - 160], [170, fy - 20], [150, fy + 180], [40, fy + 200], [110, fy + 20]]), C.skinNs, { boil: .3 });
    if (P.cheek) for (const sx of [-1, 1]) fillOnly(ell(sx * 92, fy + 70, 34 * P.cheek, 26 * P.cheek, 14), '#d9845c', { boil: .3 });
  } });
  // flat brows (one can lift)
  const b = P.brow || 0;
  stroke([[-100, fy - 72], [-36, fy - 74]], 9); stroke([[36, fy - 74 - b * 22], [100, fy - 72 - b * 30]], 9);
  for (const ex of [-62, 62]) {
    eye(ex, fy - 22, 40, 42, { lid: P.lid ?? .52, look: P.look || [0, 0], pupil: 5, skin: C.skinN, closed: P.closed });
    stroke(arc(ex, fy + 18, 34, 9, Math.PI * .15, Math.PI * .85, 10), 4);
  }
  stroke(quad([-8, fy + 20], [10, fy + 52], [-6, fy + 58], 8), 5);
  mouth(0, fy + 98, 84, { o: P.o || 0, w: P.w ?? 1, sm: P.sm ?? -.2, teeth: false });
  if (P.chew) { const k = Math.sin(P.chew) * .5 + .5; stroke(arc(-40, fy + 110 + k * 6, 16, 10, 0, Math.PI, 8), 4); }
  pop();
}
function spoon(x, y, a, s = 1, food = false) {
  push(); translate(x, y); rotate(a); scale(s);
  shape(rr(-8, -10, 16, 150, 8), { fill: '#d7dbe0', lw: 5 });
  shape(ell(0, -48, 34, 50, 22), { fill: '#d7dbe0', lw: 6, shade: () => fillOnly(ell(-10, -58, 12, 22, 10), '#ffffff', { boil: .2 }) });
  if (food) { shape(ell(0, -52, 28, 22, 16), { fill: C.rice, lw: 4 }); shape(ell(6, -62, 14, 9, 10), { fill: C.kaprao, lw: 4 }); }
  pop();
}

// ———————————————— props & sets ————————————————
function waterGlass(x, y, t, s = 1, rumble = 0) {
  push(); translate(x, y); scale(s);
  const rr_ = rumble ? (hash(Math.floor(t * 24)) - .5) * 4 * rumble : 0;
  translate(rr_, 0);
  const w0 = 120, w1 = 96, h = 360;
  fillOnly([[-w0, -h], [w0, -h], [w1, 0], [-w1, 0]], C.glass, { boil: .3 });
  fillOnly([[-w0 * .94, -h * .7], [w0 * .94, -h * .7], [w1, -4], [-w1, -4]], C.water, { boil: .3 });
  // water surface + ripple rings
  const sy = -h * .7;
  shape(ell(0, sy, w0 * .94, 26, 40), { fill: 'rgba(200,228,240,.9)', lw: 5, shade: () => {
    for (let k = 0; k < 3; k++) { const u = ((t * (1.2 + rumble) + k / 3) % 1); if (rumble > .05) stroke(ell(0, sy, w0 * .9 * u, 24 * u, 30), 3.5, { line: 'rgba(29,20,36,.55)' }); }
  } });
  stroke([[-w0, -h], [-w1, 0]], 7); stroke([[w0, -h], [w1, 0]], 7); stroke(ell(0, -h, w0, 20, 36), 6); stroke(quad([-w1, 0], [0, 16], [w1, 0], 12), 7);
  stroke([[-w0 * .62, -h * .9], [-w1 * .62, -h * .15]], 9, { line: 'rgba(255,255,255,.8)' });
  pop();
}
function skyView(x0, y0, w, h, t, { kaijuP = null, tailP = null, tankFly = 0 } = {}) {
  // the view out of Nat's window (world space rect)
  bands(C.sky, y0, y0 + h * .75, x0, x0 + w);
  if (kaijuP) kaiju(x0 + w * .62, y0 + h * .5, .2, kaijuP);
  if (tailP) tail(tailP.x, y0 + h * .4, .46, tailP.a, 1);
  fillOnly(rect(x0, y0 + h * .5, w, h * .5), C.sea, { boil: 0 }); stroke([[x0, y0 + h * .5], [x0 + w, y0 + h * .5]], 4);
  const B = [[0, .68, .2], [.16, .58, .14], [.3, .72, .18], [.5, .52, .15], [.64, .66, .2], [.82, .6, .18]];
  B.forEach(([u, hh, ww], i) => {
    const bx = x0 + u * w, by = y0 + h * hh, bw = w * ww;
    shape(rect(bx, by, bw, h), { fill: i % 2 ? C.bld : C.bld2, lw: 5, shade: () => { for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) fillOnly(rect(bx + 10 + c * bw / 3.2, by + 20 + r * 44, bw / 5, 22), C.win, { boil: .2 }); } });
    if (i === 3 && !kaijuP) {   // rooftop water tank (it flies off when the tail hits)
      const fly = tankFly, tx_ = bx + bw * .5 - fly * 260, ty = by - 30 - Math.sin(fly * Math.PI) * 180 + fly * 40;
      push(); translate(tx_, ty); rotate(-fly * 5);
      shape(rr(-26, -30, 52, 46, 8), { fill: '#d9d4c4', lw: 5 }); pop();
      if (fly < .05) { stroke([[bx + bw * .5 - 20, by], [bx + bw * .5 - 20, by - 14]], 5); stroke([[bx + bw * .5 + 20, by], [bx + bw * .5 + 20, by - 14]], 5); }
    }
  });
}
// a building as a quad with a window grid (Q: bottom-left, bottom-right, top-right, top-left)
const qp = (Q, u, v) => { const b = [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], tp = [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)]; return [lerp(b[0], tp[0], v), lerp(b[1], tp[1], v)]; };
function tower(Q, cols, rows, fill, shadeSide = 1, broken = -1, t = 0) {
  shape(Q, { fill, lw: 7, shade: () => {
    const sideQ = shadeSide > 0 ? [qp(Q, .8, 0), Q[1], Q[2], qp(Q, .8, 1)] : [Q[0], qp(Q, .2, 0), qp(Q, .2, 1), Q[3]];
    fillOnly(sideQ, C.bldS, { boil: .3 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u0 = (c + .2) / cols, u1 = (c + .8) / cols, v0 = (r + .25) / rows, v1 = (r + .75) / rows;
      const cell = [qp(Q, u0, v0), qp(Q, u1, v0), qp(Q, u1, v1), qp(Q, u0, v1)];
      const gone = broken >= 0 && hash(r * 13.1 + c * 7.7) < broken;
      fillOnly(cell, gone ? '#2d2838' : ((r + c) % 3 ? C.win : C.winS), { boil: .2 });
      if (!gone && (r * 7 + c) % 5 === 0) fillOnly([cell[0], qp(Q, lerp(u0, u1, .4), v0), qp(Q, u0, lerp(v0, v1, .5))], 'rgba(255,255,255,.7)', { boil: 0 });
    }
  } });
}
function speedLines(t, dir = 'h', a = 1) {
  reset(); setM(BASE); g.globalAlpha = .7 * a;
  for (let i = 0; i < 18; i++) {
    const y = hash(i * 3.3) * H, x = ((hash(i * 5.1) * 2 - (t * 3.4 + hash(i)) % 2) * W * 1.2), L = 160 + hash(i * 1.7) * 360;
    if (dir === 'h') stroke([[x, y], [x + L, y]], 5, { line: 'rgba(255,255,255,.85)', boil: 0 });
  }
  g.globalAlpha = 1;
}
function radialLines(cx, cy, a, t) {
  reset(); setM(BASE);
  for (let i = 0; i < 36; i++) {
    const ang = i / 36 * TAU + hash(i) * .1, r0 = 260 + hash(i * 3 + Math.floor(t * 24)) * 260, r1 = r0 + 400 + hash(i * 7) * 500;
    stroke([[cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0], [cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1]], 6, { line: `rgba(29,20,36,${.55 * a})`, boil: 0 });
  }
}

// ———————————————— shots ————————————————
const SH = {};
// 1. ECU: the glass on the table ripples; handheld shake; crash zoom through the window
function room(t, { glassRumble = 0, kaijuP = null, tailP = null, tankFly = 0, natP = null, food = true, phone = null } = {}) {
  fillOnly(rect(-2000, -2000, 5080, 3300), C.wall, { boil: 0 });
  fillOnly(rect(-2000, 1230, 5080, 60), C.wallS, { boil: 0 });
  // clock
  shape(ell(200, 300, 74, 74, 30), { fill: C.cream, lw: 7 });
  const tk = Math.floor(t);   // ticks once a second
  stroke([[200, 300], [200 + Math.sin(tk / 60 * TAU) * 52, 300 - Math.cos(tk / 60 * TAU) * 52]], 5); stroke([[200, 300], [236, 288]], 7);
  // window
  const wx = 560, wy = 140, ww = 460, wh = 620;
  shape(rect(wx - 22, wy - 22, ww + 44, wh + 44), { fill: '#e6d3ad', lw: 7 });
  g.save(); const Pw = shape(rect(wx, wy, ww, wh), { fill: C.sky[0], lw: 7 }); g.clip(Pw);
  skyView(wx, wy, ww, wh, t, { kaijuP, tailP, tankFly });
  g.restore(); shape(rect(wx, wy, ww, wh), { lw: 7, stroke: true });
  stroke([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 9, { line: '#e6d3ad' }); stroke([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 3);
  stroke([[wx, wy + wh * .45], [wx + ww, wy + wh * .45]], 9, { line: '#e6d3ad' });
  // curtain
  shape(spline([[wx - 70, wy - 50], [wx + 40, wy - 50], [wx + 20, wy + 300], [wx + 50, wy + wh + 40], [wx - 80, wy + wh + 40]]), { fill: '#c9a66b', lw: 7, shade: () => { for (let k = 0; k < 3; k++) stroke([[wx - 50 + k * 30, wy - 40], [wx - 50 + k * 34, wy + wh + 30]], 4, { line: '#a8864f' }); } });
  if (natP) nat(natP);
  // table
  shape(rect(-2000, 1050, 5080, 300), { fill: C.wood, lw: 7, shade: () => { for (let k = 0; k < 5; k++) stroke(spline([[-200, 1090 + k * 52], [400, 1080 + k * 52 + 8], [1300, 1094 + k * 52]], false), 3, { line: C.woodS }); } });
  shape(rect(-2000, 1350, 5080, 90), { fill: C.woodS, lw: 7 });
  fillOnly(rect(-2000, 1440, 5080, 1000), C.floor, { boil: 0 });
  if (food) plate(470, 1190, t);
  waterGlass(800, 1250, t, .72, glassRumble);
  if (phone) phone();
}
function plate(x, y, t) {
  push(); translate(x, y);
  shape(ell(0, 30, 250, 74, 50), { fill: C.plateS, lw: 7 }); shape(ell(0, 18, 230, 62, 50), { fill: C.plate, lw: 6 });
  shape(spline([[-170, 30], [-160, -40], [-80, -80], [10, -70], [40, 10], [-60, 50]]), { fill: C.rice, lw: 6, shade: () => { for (let i = 0; i < 14; i++) stroke([[-150 + hash(i) * 170, -50 + hash(i + 3) * 80], [-140 + hash(i) * 170, -48 + hash(i + 3) * 80]], 3, { line: C.riceS }); } });
  shape(spline([[20, 30], [30, -40], [120, -60], [190, -10], [170, 40], [80, 54]]), { fill: C.kaprao, lw: 6, shade: () => {
    for (let i = 0; i < 18; i++) dot(40 + hash(i * 2.2) * 140, -40 + hash(i * 4.4) * 80, 5, '#5c331d');
  } });
  for (const [bx, by, a] of [[70, -30, .4], [140, -20, -.5], [110, 20, .2], [170, 10, 1.2]]) { push(); translate(bx, by); rotate(a); shape(spline([[-22, 0], [0, -12], [22, 0], [0, 12]]), { fill: C.basil, lw: 4 }); pop(); }
  for (const [cx, cy] of [[95, -5], [150, -38]]) shape(ell(cx, cy, 9, 6, 10), { fill: C.chili, lw: 3 });
  // fried egg with crispy edge on top of the rice
  shape(spline([[-170, -70], [-120, -120], [-40, -126], [10, -90], [-10, -50], [-90, -40], [-160, -40]]), { fill: C.egg, lw: 6, shade: () => { for (let i = 0; i < 9; i++) fillOnly(ell(-160 + i * 20, -52 - (i % 2) * 6, 14, 8, 8), C.crisp, { boil: .3 }); } });
  shape(ell(-80, -88, 34, 24, 20), { fill: C.yolk, lw: 5, shade: () => fillOnly(ell(-90, -96, 10, 7, 8), '#fff2c4', { boil: .2 }) });
  // steam
  for (let k = 0; k < 2; k++) { const ph = t * 1.1 + k * .5, y0 = -150 - (ph % 1) * 70, x0 = -60 + k * 140; stroke(spline([[x0, y0], [x0 + 12, y0 - 26], [x0 - 8, y0 - 50], [x0 + 10, y0 - 76]], false), 5, { line: `rgba(255,255,255,${.8 * (1 - (ph % 1))})` }); }
  pop();
}
SH.glass = (t) => {
  const crash = ei(seg(t, T.crash, 1.85));
  const mv = eo(seg(t, T.crash, 1.75)), z = lerp(1.9, 14, crash);
  cam(lerp(800, 790, mv), lerp(1080, 450, mv), z, { sh: 10 + crash * 20, t });
  room(t, { glassRumble: 1, kaijuP: { lit: [0, 0, 0, 0, 0] }, food: false });
  if (crash > 0) radialLines(W / 2, H / 2, crash, t);
};
// 2. the sea: the kaiju rises, the crystals light up, it yawns
function seaWorld(t, rise, P) {
  bands(C.sky, -800, 1000, -2000, 3000);
  // a far headland
  shape(spline([[-900, 1010], [-420, 900], [-160, 960], [40, 1010]]), { fill: '#7f93a0', lw: 6 });
  kaiju(540, 1040 + (1 - rise) * 760, .95, P);
  // sea
  shape(rect(-2000, 1020, 5000, 1400), { fill: C.sea, lw: 7, shade: () => {
    for (let k = 0; k < 9; k++) { const y = 1060 + k * k * 12, off = (t * 40 * (1 + k * .3)) % 160; for (let i = -10; i < 14; i++) stroke(arc(i * 160 + off, y, 50, 10, Math.PI * 1.1, Math.PI * 1.9, 8), 4, { line: k % 2 ? C.seaL : C.seaS }); }
  } });
  // foam around the body + waterfalls while rising
  const fw = 520;
  shape(spline([[540 - fw, 1030], [540 - fw * .6, 1000], [540, 1012], [540 + fw * .6, 998], [540 + fw, 1030], [540 + fw * .6, 1066], [540, 1056], [540 - fw * .6, 1068]]), { fill: C.foam, lw: 6 });
  const fall = 1 - seg(t, 3.0, 4.2);
  if (fall > 0 && rise > .1) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x0 = 540 + sx * (260 + k * 70), top = 1040 - rise * 600 + k * 60;
    shape(spline([[x0 - 8, top], [x0 + 8, top], [x0 + 26 + Math.sin(t * 9 + k) * 6, 900], [x0 + 38, 1020], [x0 - 38, 1020], [x0 - 22, 900]]), { fill: C.foam, lw: 5, alpha: fall });
  }
  // splash drops
  for (let i = 0; i < 14; i++) {
    const u = (t * .9 + hash(i)) % 1, x = 540 + (hash(i * 3) - .5) * 1100, y = 1000 - Math.sin(u * Math.PI) * (160 + hash(i * 7) * 220);
    if (rise > .2 && rise < 1.2) shape(ell(x, y, 10, 14, 10), { fill: C.foam, lw: 4 });
  }
  // shore rooftops in the foreground, for scale
  for (let i = 0; i < 7; i++) { const bx = -40 + i * 170, bh = 120 + hash(i * 2.1) * 160; shape(rect(bx, 1920 - bh - 180, 150, bh + 400), { fill: i % 2 ? C.bldS : C.bld, lw: 6, shade: () => { for (let r = 0; r < 3; r++) fillOnly(rect(bx + 20, 1920 - bh - 150 + r * 50, 40, 24), C.win, { boil: .2 }); } }); }
}
SH.sea = (t) => {
  const z = lerp(1.7, 1, eo(seg(t, 1.85, 2.5))) - .04 * Math.sin(seg(t, 2.3, 2.7) * Math.PI);
  const yawnSh = Math.sin(seg(t, T.yawn[1] - .1, T.yawn[2]) * Math.PI) * 26;
  cam(540, 960, z, { sh: 7 + yawnSh, t });
  const rise = eo(seg(t, 1.85, 3.4));
  const lit = [4.5, 4.0, 3.5, 4.0, 4.5].map(a => ss(seg(t, a, a + .12)));
  const o = ss(seg(q(t), T.yawn[0], T.yawn[1])) * (1 - ss(seg(q(t), T.yawn[2] - .25, T.yawn[2] + .2)));
  seaWorld(t, rise, { lit, o, closed: o > .3, lid: .6, flare: o * .4 });
};
// 3. low angle on the street, tilt up the tower to the glowing fin in the fog
SH.tilt = (t) => {
  const u = eio(seg(t, 6.0, 10.4));
  const stomp = T.stomps.reduce((a, s) => a + Math.max(0, 1 - (t - s) / .5) * (t >= s ? 1 : 0), 0);
  cam(540, lerp(-660, -3650, u), 1, { sh: 5 + stomp * 34, t });
  bands(['#9db0bd', '#a9bbc6', '#b5c5cf', '#c1cfd7', '#cbd7de'], -5400, 0, -1000, 2100);
  const flare = Math.max(0, 1 - Math.abs(t - T.flare) / .5);
  kaiju(540, -2696, 1.6, { lit: [1, 1, 1, 1, 1], flare, closed: true, lid: .6 });
  for (let k = 0; k < 4; k++) { const y = -3880 + k * 200, dx = (t * 60 * (k % 2 ? 1 : -1)) % 400; fillOnly(spline([[-600 + dx, y], [400 + dx, y - 50], [1600 + dx, y + 20], [1600 + dx, y + 160], [-600 + dx, y + 140]]), C.fog, { boil: .6 }); }
  tower([[-200, 0], [440, 0], [380, -3500], [40, -3500]], 4, 26, C.bld, 1);
  tower([[600, 0], [1290, 0], [1000, -3000], [700, -3000]], 4, 22, C.bld2, -1);
  // street
  shape(rect(-1000, 0, 3000, 600), { fill: C.road, lw: 7, shade: () => { for (let i = 0; i < 6; i++) fillOnly(rect(-200 + i * 260, 120, 140, 18), C.roadL, { boil: .2 }); } });
  // shop sign + lamp + hydrant at street level
  shape(rr(-80, -520, 420, 120, 14), { fill: '#e7d7a8', lw: 7 }); text('ร้านข้าวแกง', 130, -462, { font: '800 64px Kanit', fill: '#7a3a2a' });
  stroke([[580, 0], [580, -520]], 12); stroke([[580, -520], [660, -540]], 10); shape(ell(670, -530, 30, 16, 14), { fill: C.cream, lw: 6 });
  push(); translate(470, 0); shape(rr(-30, -110, 60, 110, 16), { fill: '#c33d3d', lw: 6 }); shape(ell(0, -110, 34, 16, 14), { fill: '#c33d3d', lw: 6 }); pop();
  // pebbles jump on each stomp
  for (let i = 0; i < 8; i++) for (const s of T.stomps) { const k = t - s; if (k < 0 || k > .6) continue; const x = -100 + hash(i * 4.4) * 1200, y = -Math.sin(k / .6 * Math.PI) * (40 + hash(i) * 90); shape(ell(x, y - 8, 10, 8, 8), { fill: '#8a8494', lw: 4 }); }
};
// 4. tracking the tuk-tuk, then a whip pan back to the kaiju charging plasma
function tuktuk(x, y, t, P) {
  const bump = Math.abs(Math.sin(q(t) * 9)) * -8;
  push(); translate(x, y + bump);
  for (const wx of [-230, 230]) { push(); translate(wx, 70); rotate(t * 18); shape(ell(0, 0, 70, 70, 26), { fill: C.tire, lw: 7 }); stroke([[-40, 0], [40, 0]], 6, { line: '#8a8494' }); stroke([[0, -40], [0, 40]], 6, { line: '#8a8494' }); pop(); }
  // roof and posts
  stroke([[-300, -40], [-280, -440]], 10); stroke([[180, -40], [140, -440]], 10);
  shape(spline([[-340, -430], [-200, -500], [200, -490], [300, -430], [300, -400], [-340, -400]]), { fill: '#2a2a3a', lw: 7 });
  shape(rr(-330, -410, 640, 30, 8), { fill: C.tukTrim, lw: 6 });
  bossBody({ x: 10, y: -270, s: .55, tieA: -1.2 + Math.sin(t * 18) * .25 });
  bossHead({ x: 10, y: -340, s: .55, ...P });
  // body
  shape(spline([[-360, 60], [-340, -80], [-120, -120], [250, -110], [370, -10], [380, 70]]), { fill: C.tuk, lw: 8, shade: () => { fillOnly(rect(-400, 10, 800, 80), C.tukS, { boil: .3 }); fillOnly(rect(-400, -70, 800, 16), C.tukTrim, { boil: .3 }); } });
  shape(ell(360, -30, 30, 26, 14), { fill: '#fff4c4', lw: 6 });
  // exhaust puffs
  for (let k = 0; k < 4; k++) { const u = (t * 3 + k / 4) % 1; shape(ell(-400 - u * 300, 40 - u * 60, 20 + u * 50, 18 + u * 40, 14), { fill: '#d9d6df', lw: 5, alpha: 1 - u }); }
  pop();
}
SH.track = (t) => {
  const whip = seg(t, T.whip[0], 13.45);
  cam(540 + ei(whip) * 900, 980, 1.05, { sh: 8, t });
  const off = t * 2600;
  bands(C.sky, -400, 900, -1000, 4000);
  for (let i = -2; i < 10; i++) { const bx = ((i * 340 - off * .3) % 3400 + 3400) % 3400 - 900, bh = 500 + hash(i * 3.3 + 7) * 500; shape(rect(bx, 1000 - bh, 300, bh + 50), { fill: C.bld2, lw: 6, shade: () => { for (let r = 0; r < 8; r++) fillOnly(rect(bx + 30, 1040 - bh + r * 60, 240, 22), C.win, { boil: .2 }); } }); }
  for (let i = -2; i < 10; i++) { const bx = ((i * 520 - off * .8) % 5200 + 5200) % 5200 - 1400, bh = 800 + hash(i * 5.5) * 400; shape(rect(bx, 1180 - bh, 460, bh + 50), { fill: C.bld, lw: 7, shade: () => { fillOnly(rect(bx + 360, 1180 - bh, 100, bh), C.bldS, { boil: .3 }); for (let r = 0; r < 10; r++) for (let c = 0; c < 3; c++) fillOnly(rect(bx + 30 + c * 110, 1220 - bh + r * 80, 70, 40), C.win, { boil: .2 }); } }); }
  shape(rect(-1000, 1180, 4000, 900), { fill: C.road, lw: 7, shade: () => { for (let i = 0; i < 12; i++) fillOnly(rect(((i * 400 - off * 1.4) % 4800 + 4800) % 4800 - 1200, 1500, 200, 20), C.roadL, { boil: .2 }); } });
  const tq = q(t);
  tuktuk(560, 1300, t, { t, o: .75 + Math.sin(tq * 20) * .2, mw: 1.1, sm: -1, jit: 1, pupil: 3, look: [.3, 0], sweat: t * 2, eyeS: 1.15 });
  for (let i = 0; i < 4; i++) { const lx = ((i * 900 - off * 1.8) % 3600 + 3600) % 3600 - 600; shape(rect(lx - 14, 600, 28, 1500), { fill: '#6d6878', lw: 7 }); }
  speedLines(t);
};
function streetBack(t, { orb = 0, broken = -1, z = 1, sx = 1, sy = 1, sh = 0, roarO = 0, cx = 540, cy = 960 } = {}) {
  cam(cx, cy, z, { sh, t, sx, sy });
  bands(C.sky, -600, 1100, -2000, 3000);
  kaiju(540, 1180, 1.05, { lit: [1, 1, 1, 1, 1], o: Math.max(.55 * Math.min(1, orb * 3), roarO), charge: orb, t, lid: .3, look: [0, .4], jitter: 0 });
  // receding street: two walls of towers converging to the vanishing point
  const vy = 1150;
  tower([[-700, 2300], [200, 2300], [380, 1100], [-100, 600]], 3, 14, C.bld, 1, broken, t);
  tower([[880, 2300], [1800, 2300], [1180, 600], [700, 1100]], 3, 14, C.bld2, -1, broken, t);
  shape([[200, 2300], [880, 2300], [700, vy], [380, vy]], { fill: C.road, lw: 7, shade: () => { for (let k = 0; k < 6; k++) { const v = k / 6, y = lerp(2300, vy, v * v * .9); fillOnly(rect(540 - lerp(14, 4, v), y - lerp(80, 10, v), lerp(28, 8, v), lerp(80, 10, v)), C.roadL, { boil: .2 }); } } });
}
function shards(t, t0) {
  const k = t - t0; if (k < 0 || k > 1.4) return;
  for (let i = 0; i < 46; i++) {
    const sx = hash(i * 2.3) < .5 ? -1 : 1, x0 = 540 + sx * (260 + hash(i * 4.1) * 380), y0 = 700 + hash(i * 6.7) * 1100;
    const vx = sx * (300 + hash(i) * 700), vy = -500 + hash(i * 9.9) * 400, x = x0 + vx * k, y = y0 + vy * k + 900 * k * k, s = 18 + hash(i * 3.1) * 26;
    push(); translate(x, y); rotate(k * (4 + hash(i) * 6) * sx);
    shape([[-s, -s * .6], [s, -s * .2], [-s * .2, s]], { fill: 'rgba(214,236,246,.85)', lw: 4 });
    pop();
  }
}
SH.behind = (t) => {
  const orb = ss(seg(t, T.charge[0], T.charge[1]));
  const z = lerp(1, 1.12, ss(seg(t, 13.45, 16.5)));
  const hit = Math.max(0, 1 - Math.abs(t - T.shatter) / .45);
  streetBack(t, { orb, broken: t >= T.shatter ? .75 : -1, z, sh: 6 + orb * 14 + hit * 30, roarO: t >= T.shatter ? .95 : 0 });
  shards(t, T.shatter);
};
// 5. dolly zoom on Boss: face holds, the street stretches behind him
SH.dolly = (t) => {
  const tq = q(t), k = eio(seg(t, 16.5, 19.6));
  const silent = t >= T.silence;
  streetBack(t, { orb: 1, broken: .75, z: 1 + k * .95, sx: 1 + k * .45, sy: 1 - k * .1, sh: silent ? 0 : 5, roarO: 0, cx: lerp(540, 330, ss(seg(t, 16.5, 17.5))), cy: lerp(960, 1080, ss(seg(t, 16.5, 17.5))) });
  cam(540, 960, 1);
  bossBody({ x: 540, y: 1180, s: 1.6, tieA: -.15 });
  const gulp = seg(tq, T.gulp - .08, T.gulp + .3);
  const pupil = lerp(4.5, 2.2, seg(t, 16.5, 18.4));
  bossHead({ x: 540, y: 900, s: 1.75, t, jit: silent ? .25 : .9, pupil, look: silent ? [0, 0] : [.15, -.2], sweat: silent ? 0 : t * 1.5, o: silent ? 0 : .18 + Math.sin(tq * 9) * .1, mw: gulp > 0 && gulp < 1 ? .5 : .8, sm: -.9, eyeS: 1.12, blink: tq >= 19.2 && tq < 19.3 });
};
// 6. pull out of the phone: Nat eats kaprao while the tail sweeps past the window
function natPose(t) {
  const tq = q(t), m = talk(t);
  const look = tq >= T.lookWin && tq < T.lookBack ? [.8, -.1] : [0, 0];
  const pt = ss(seg(tq, T.point - .1, T.point + .25)), dip = Math.sin(seg(tq, T.point - .25, T.point - .05) * Math.PI);
  const bite = seg(tq, T.bite - .3, T.bite + .1), chewing = tq > T.bite + .1;
  return {
    natP: { x: 470, y: 700, s: 1, o: chewing ? .12 + .1 * Math.sin(tq * 14) : m.o * .9, w: m.w, lid: .55 - pt * .1, look, brow: pt, sq: 1 + .008 * Math.sin(tq * 2.1) - dip * .01, cheek: chewing ? 1 : 0, chew: chewing ? tq * 14 : 0 },
    spoonP: bite > 0 ? [lerp(660, 520, ss(bite)), lerp(1110, 840, ss(bite)), lerp(-.4, -1.3, ss(bite)), bite < 1] : pt > 0 ? [lerp(660, 600, pt) + dip * 10, lerp(1110, 1020, pt) + dip * 20, lerp(-.4, .2, pt), true] : [660, 1110 - (tq >= T.clink - .05 && tq < T.clink + .1 ? 30 : 0), -.4, tq > T.clink + .1],
  };
}
SH.home = (t) => {
  const u = eio(seg(t, T.pull[0], T.pull[1]));
  // phone screen in world space: centre (230, 1150), 150×267 (9:16)
  const PH = { x: 230, y: 1150, w: 150, h: 267 };
  const z0 = W / PH.w, z = Math.exp(lerp(Math.log(z0), Math.log(1.15), u));
  const cx = lerp(PH.x, 540, u), cy = lerp(PH.y, 900, u);
  const ripple = Math.max(0, 1 - Math.abs(t - (T.ripple + .4)) / .6), tailRumble = Math.sin(seg(t, T.tail[0], T.tail[1]) * Math.PI) * .6;
  cam(cx, cy, z, { sh: 2 + ripple * 6, t });
  const camM = getM();
  const tailU = seg(t, T.tail[0], T.tail[1]);
  const { natP, spoonP } = natPose(t);
  const phone = () => {
    setM(camM);
    shape(rr(PH.x - PH.w / 2 - 14, PH.y - PH.h / 2 - 22, PH.w + 28, PH.h + 44, 20), { fill: '#2b2733', lw: 7 });
    stroke([[PH.x - 40, PH.y + PH.h / 2 + 22], [PH.x - 70, PH.y + PH.h / 2 + 90]], 9);   // stand
    // the call, drawn into the phone screen
    const a = tx(PH.x - PH.w / 2, PH.y - PH.h / 2), b = tx(PH.x + PH.w / 2, PH.y + PH.h / 2);
    const s = (b[0] - a[0]) / W;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.clip();
    BASE = [s, 0, 0, s, a[0], a[1]]; S.lwScale = clamp(s * 1.4, .35, 1);
    SH.dolly(Math.min(t, 20.4) + (t > 20.4 ? (t - 20.4) % .5 : 0));
    reset(); BASE = [1, 0, 0, 1, 0, 0]; S.lwScale = 1;
    g.restore();
    setM(camM);
    // call UI over the screen: a red hang-up dot
    if (u > .3) { shape(ell(PH.x, PH.y + PH.h / 2 - 30, 18, 18, 14), { fill: '#e0403a', lw: 4, alpha: seg(u, .3, .5) }); }
    setM(camM);
    spoon(...spoonP.slice(0, 3), 1, spoonP[3]);
    hand(spoonP[0] + 10, spoonP[1] + 70, -1.2 + spoonP[2], 30, C.skinN);
  };
  room(t, {
    glassRumble: Math.max(ripple, tailRumble * .5), natP,
    tailP: tailU > 0 && tailU < 1 ? { x: lerp(1300, -300, ss(tailU)), a: -.15 + Math.sin(tailU * Math.PI) * .12 } : null,
    tankFly: seg(t, T.tank, T.tank + .9), phone,
  });
};

// ———————————————— subtitles ————————————————
const FONT = '800 58px Kanit';
const SUBS = Object.entries(VO).map(([id, t0], i, arr) => {
  const L = LINE[id], d = vdur(id), next = arr[i + 1]?.[1] ?? DUR;
  let t1 = Math.max(t0 + d + .6, t0 + 1.8);
  t1 = Math.min(t1, next - .05);
  if (t0 < T.silence && t1 > T.silence) t1 = Math.max(t0 + d + .2, Math.min(t1, T.silence));
  if (id === 'v08') t1 = Math.min(t1, 20.45);
  return { id, t0, t1, text: (L.sub || L.text).split('|') };
});
function subs(t) {
  const s = SUBS.find(s => t >= s.t0 && t < s.t1); if (!s) return;
  reset(); setM(BASE);
  const pop_ = back(seg(t, s.t0, s.t0 + .12), 2), y0 = 1430 - (s.text.length - 1) * 74;
  push(); translate(540, y0 - 74); scale(pop_);
  shape(rr(-62, -26, 124, 52, 16), { fill: NAT, lw: 5 }); text('นัท', 0, 2, { font: '800 32px Kanit', fill: '#fff' });
  pop();
  s.text.forEach((l, k) => text(l, 540, y0 + k * 74, { font: FONT, fill: '#fff', outlineW: 12 }));
}
window.TEXTS = t => { const s = SUBS.find(s => t >= s.t0 && t < s.t1); return s ? [{ id: s.id, text: s.text.join(''), x0: 60, y0: 1300, x1: 1020, y1: 1500 }] : []; };

function render(t) {
  frame(t);
  BASE = [1, 0, 0, 1, 0, 0]; S.lwScale = 1;
  screenRect('#000');
  const [a, , name] = shotAt(t);
  SH[name](t);
  // whip pan: horizontal smear across the cut
  const wp = Math.sin(seg(t, T.whip[0], T.whip[1]) * Math.PI);
  if (wp > 0) { reset(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 40; i++) { const y = hash(i * 7.7) * H; g.globalAlpha = .5 * wp; g.fillStyle = i % 3 ? '#cfd8de' : '#6a6578'; g.fillRect(0, y, W, 8 + hash(i) * 30); } g.globalAlpha = 1; }
  subs(t);
}

// —— sound events for mix.py / score.py ——
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const c of CUES) add('cue', c.t0, c);
  for (const s of SUBS) add('sub', s.t0, { t1: s.t1, text: s.text.join('\n') });
  add('amb', 0, { w: 'room', d: 1.85 }); add('amb', 1.85, { w: 'sea', d: 4.15 }); add('amb', 6.0, { w: 'city', d: 10.5 }); add('amb', 16.5, { w: 'wind', d: 4.0 }); add('amb', 20.5, { w: 'room', d: DUR - 20.5 });
  add('quake', 0, { d: 1.8 }); [0.3, 0.8, 1.3].forEach(x => add('glassRattle', x));
  add('waves', 1.6, { d: 4.4 });   // J-cut: the sea arrives a beat before the crash zoom lands
  add('crash', T.crash); add('splash', 1.95); add('waterfall', 2.0, { d: 2.4 });
  T.spines.forEach(x => add('spine', x));
  add('yawn', T.yawn[0], { d: T.yawn[2] - T.yawn[0] + .4 });
  T.stomps.forEach(x => add('stomp', x)); add('flare', T.flare);
  add('tuktuk', 11.5, { d: 1.95 }); add('whip', T.whip[0]);
  add('charge', T.charge[0], { d: T.charge[1] - T.charge[0] }); add('roar', T.shatter, { d: 1.6 }); add('shatter', T.shatter);
  add('heart', 17.0); add('heart', 17.8); add('gulp', T.gulp);
  add('clink', T.clink); add('tailWhoosh', T.tail[0] + .6, { d: 2.0 }); add('tank', T.tank + .1); add('rumble', T.tail[0] + .8, { d: 1.8 });
  add('clink', T.point + .15, { v: .5 }); add('quake', T.ripple, { d: 1.0, v: .6 }); add('glassRattle', T.ripple + .2); add('chomp', T.bite + .05);
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
await document.fonts.load(FONT); await document.fonts.load('800 32px Kanit');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '4.8'));
window.READY = true;
