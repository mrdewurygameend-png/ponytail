// เด็กผี คุณรู้จัก Rooney มากขนาดไหน — Sci-Fi Sitcom Toon, 30 s. One file: timeline, cast, worlds, camera, screen layer, events.
import { clamp, lerp, seg, ss, eo, ei, back, hash, vnoise, TAU } from '/core/lib.js';
import { W, H, INK, g, init, push, pop, translate, rotate, scale, reset, frame, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, screenRect, bands, S } from './toon.js';

init(document.getElementById('c'));
const J = async p => { try { const r = await fetch(p); return r.ok ? r.json() : null; } catch { return null; } };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const q = t => Math.floor(t * 12 + 1e-6) / 12;          // drawings on twos

// ———————————————— timeline (single source of truth; 120 bpm, beat = 0.5 s) ————————————————
const DUR = 30.0;
const VO = { v1: .4, v2a: 6.3, v2b: 10.3, v2c: 13.1, v2d: 16.3, v3a: 23.0, v3b: 26.4 };
const SHOTS = [   // [t0, t1, name, ambience]
  [0, 4.5, 'hook', 'home'], [4.5, 5.0, 'dial', 'home'], [5.0, 6.0, 'open', 'portal'],
  [6.0, 9.0, 'w1', 'crowd'], [9.0, 10.0, 'react1', 'portal'], [10.0, 13.0, 'w2', 'crowd'],
  [13.0, 14.0, 'w3', 'crowd'], [14.0, 14.75, 'w4', 'crowd'], [14.75, 15.5, 'w5', 'crowd'], [15.5, 16.0, 'react2', 'portal'],
  [16.0, 20.0, 'w6', 'crowd'], [20.0, 21.5, 'cheer', 'portal'], [21.5, 30.0, 'home', 'home'],
];
const WIPES = [[6.0, .24], [10.0, .2], [13.0, .14], [14.0, .12], [14.75, .12], [16.0, .18]];
const T = { blink: [2.0, 12.2], peek: 3.4, click: 4.75, open: 5.0, rush: 5.55, kick: 6.5, net: 7.0, count: [7.0, 8.5],
  pops: [10.5, 11.0, 11.5, 12.0, 12.5], lifts: { w3: 13.2, w4: 14.15, w5: 14.9 }, bigLift: 17.0,
  sputter: 20.75, close: 21.35, cut: 21.5, fade: [21.7, 22.9], drift: [23.3, 24.6], shake: 28.0, whistle: 28.7, pat: [29.2, 29.5] };
const CHIPS = [   // trophy cabinet: [t appears, label, cup kind]
  [8.5, '253 ประตู', 'ball'], [12.5, 'พรีเมียร์ลีก ×5', 'tall'], [13.4, 'FA Cup', 'two'],
  [14.35, 'ลีกคัพ', 'small'], [15.1, 'ยูโรปาลีก', 'urn'], [18.0, 'แชมเปียนส์ลีก ×1', 'ears'],
];
const TAGS = [   // world readout: [t0, t1, id, desc, bg, fg]
  [6.0, 9.0, 'CH.01', 'TOP SCORER', '#2c1660', '#f2b630'],
  [10.0, 13.0, 'CH.02', 'LEAGUE TITLES', '#ff7a6b', '#14302a'],
  [13.0, 14.0, 'CH.03', 'FA CUP', '#1f5a3a', '#ffb066'],
  [14.0, 14.75, 'CH.04', 'LEAGUE CUP', '#b8e23a', '#5a0d33'],
  [14.75, 15.5, 'CH.05', 'EUROPA LEAGUE', '#ffb48a', '#1c2550'],
  [16.0, 20.0, 'CH.06', 'CHAMPIONS LEAGUE', '#c8ccd8', '#0e0f1c'],
];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
const vdur = id => DURS[id] || 2;
// mouth openness from the voice envelope, sampled at the 12 fps drawing time
function lip(t) {
  for (const [id, t0] of Object.entries(VO)) {
    const k = Math.floor((q(t) - t0) * 24), L = LIPS[id];
    if (L && k >= 0 && k < L.length) return L[k];
  }
  return 0;
}

// ———————————————— palette ————————————————
const C = {
  skin: '#f0c39a', skinS: '#d49f74', stub: '#b98f73', hair: '#4a3426', red: '#d8262e', redS: '#a51b23', white: '#f6f2ea',
  mouthIn: '#4a1a2a', tongue: '#e8637a', blob: '#b99be0', blobS: '#9579c4', mug: '#f3ead8', mugS: '#d8cbb0', coffee: '#6b3e26',
  wall: '#d9c9a8', wallS: '#c9b791', brown: '#8a6e52', brownS: '#6f5640', khaki: '#b5a27e', floor: '#a58c68',
  silver: '#c8ccd8', silverS: '#9aa0b4', gold: '#f2b630', goldS: '#c98f1a',
  cyan: '#2fd6f0', cyanL: '#a8f4ff', cyanD: '#0b98bf',
};

// ———————————————— face parts ————————————————
function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], closed = false, skin = C.skin, wet = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .2, rx * .8, ry * .4, Math.PI * .1, Math.PI * .9, 14), 6); return; }
  shape(ell(cx, cy, rx, ry, 36), { fill: '#ffffff', lw: 6, shade: () => {
    dot(cx + look[0] * rx * .55, cy + look[1] * ry * .5, 5);
    if (wet > 0) fillOnly(ell(cx, cy + ry * .75, rx * 1.1, ry * .35 * wet, 20), 'rgba(150,220,255,.85)', { boil: .5 });
    if (lid > 0) {
      const yl = cy - ry + lid * 2 * ry;
      fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
      stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], 6);
    }
  } });
}
function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, lw = 6 } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k], rc = [cx + hw, cy - sm * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.3], rc, 12), lw); return; }
  const h = o * mw * .62;
  shape([...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)], { fill: C.mouthIn, lw, shade: () => {
    if (o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .3 + 8), '#ffffff', { boil: .3 });
    fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), C.tongue, { boil: .3 });
  } });
}
function fist(x, y, r = 22, col = C.skin) {
  shape(spline([[x - r * .7, y - r * .8], [x + r * .7, y - r * .9], [x + r * 1.05, y], [x + r * .7, y + r * .85], [x - r * .6, y + r * .85], [x - r, y]]), { fill: col, lw: 6 });
  stroke([[x - r * .2, y - r * .3], [x + r * .5, y - r * .5]], 4);
}

// ———————————————— props ————————————————
function mug(x, y, a = 0, { slosh = 0, steam = 0, t = 0 } = {}) {
  push(); translate(x, y); rotate(a);
  shape(spline([[-48, -50], [-82, -42], [-84, 0], [-48, 14]], false).concat([[-48, 2], [-68, -4], [-66, -34], [-48, -36]]), { fill: C.mug, lw: 6 });
  shape(rr(-50, -72, 100, 108, 14), { fill: C.mug, lw: 7, shade: () => fillOnly(rect(20, -80, 40, 130), C.mugS, { boil: .3 }) });
  text('10', 0, -12, { font: '700 52px Mitr', fill: C.red, outlineW: 0 });
  shape(ell(0, -72, 50, 11, 24), { fill: C.coffee, lw: 5 });
  if (slosh > 0) shape(spline([[-30, -76], [-10, -76 - 30 * slosh], [10, -82 - 44 * slosh], [26, -76]]), { fill: C.coffee, lw: 5 });
  for (let k = 0; k < 2 && steam > 0; k++) { const ph = (t * 1.2 + k * .5) % 1, y0 = -90 - ph * 50, x0 = -16 + k * 32; stroke(spline([[x0, y0], [x0 + 9, y0 - 16], [x0 - 6, y0 - 32], [x0 + 7, y0 - 48]], false), 5, { line: `rgba(255,255,255,${.7 * steam * (1 - ph)})` }); }
  pop();
}
// generic invented cups (no replicas). origin: bottom centre
function cup(kind, x, y, s = 1, { col = C.silver, colS = C.silverS, a = 0 } = {}) {
  push(); translate(x, y); rotate(a); scale(s);
  const sh = (P, o = {}) => shape(P, { fill: col, lw: 7, shade: () => fillOnly(rect(12, -900, 400, 1000), colS, { boil: .3 }), ...o });
  if (kind === 'ball') {
    shape(ell(0, -60, 60, 60, 32), { fill: '#fff', lw: 7, shade: () => { for (const [dx, dy] of [[0, -60], [-38, -88], [36, -30], [-30, -20], [40, -96]]) fillOnly(ell(dx, dy, 16, 16, 6, .3), INK, { boil: .3 }); } });
    pop(); return;
  }
  sh(rr(-62, -40, 124, 40, 6));                                       // plinth
  const tall = { tall: 300, two: 240, small: 200, urn: 280, ears: 330 }[kind];
  sh(spline([[-16, -40], [16, -40], [12, -tall * .35], [-12, -tall * .35]]));   // stem
  if (kind === 'ears') {   // huge loop handles
    for (const sx of [-1, 1]) shape(spline([[sx * 60, -tall * .9], [sx * 170, -tall * 1.02], [sx * 190, -tall * .72], [sx * 120, -tall * .45], [sx * 70, -tall * .5], [sx * 120, -tall * .6], [sx * 130, -tall * .85], [sx * 70, -tall * .8]]), { fill: col, lw: 7 });
  } else if (kind === 'two' || kind === 'tall') {
    for (const sx of [-1, 1]) shape(spline([[sx * 66, -tall * .88], [sx * 120, -tall * .86], [sx * 112, -tall * .58], [sx * 64, -tall * .52], [sx * 70, -tall * .6], [sx * 96, -tall * .64], [sx * 98, -tall * .8], [sx * 66, -tall * .78]]), { fill: col, lw: 6 });
  } else if (kind === 'small') {
    for (const sx of [-1, 1]) shape(spline([[sx * 50, -tall * .9], [sx * 90, -tall * .8], [sx * 56, -tall * .6], [sx * 66, -tall * .76]]), { fill: col, lw: 6 });
  }
  const bw = { tall: 70, two: 92, small: 64, urn: 100, ears: 92 }[kind];
  if (kind === 'urn') sh(spline([[-bw * .5, -tall * .35], [-bw, -tall * .6], [-bw * .8, -tall * .95], [bw * .8, -tall * .95], [bw, -tall * .6], [bw * .5, -tall * .35]]));
  else sh(spline([[-bw * .35, -tall * .35], [-bw, -tall * .7], [-bw * .95, -tall], [bw * .95, -tall], [bw, -tall * .7], [bw * .35, -tall * .35]]));
  shape(ell(0, -tall * (kind === 'urn' ? .95 : 1), bw * .95, 14, 24), { fill: colS, lw: 6 });
  if (kind === 'tall') { sh(spline([[-30, -tall - 4], [0, -tall - 60], [30, -tall - 4]])); dot(0, -tall - 66, 12, col); }
  if (kind === 'small') sh(spline([[-40, -tall - 2], [0, -tall - 30], [40, -tall - 2]]));
  fillOnly(ell(-bw * .45, -tall * .72, 9, 30, 12), 'rgba(255,255,255,.7)', { boil: .3 });
  pop();
}

// ———————————————— cast ————————————————
// The fan. origin = middle of the seat (hips), y up is negative. Front view.
function fan(t, P = {}) {
  const tq = q(t), o = P.o ?? 0, cheer = P.cheer ?? 0, jit = P.jit ? [(hash(Math.floor(t * 12)) - .5) * P.jit, (hash(Math.floor(t * 12) + 7) - .5) * P.jit] : [0, 0];
  push(); translate((P.x ?? 0) + jit[0], (P.y ?? 0) + jit[1]); scale(P.s ?? 1, (P.s ?? 1) * (1 + .01 * Math.sin(tq * 2.4)));
  // legs (sitting: thighs toward the camera, shins down)
  for (const sx of [-1, 1]) { shape(rr(sx * 70 - 50, -40, 100, 120, 40), { fill: '#3a4a6a', lw: 7 }); shape(rr(sx * 70 - 42, 60, 84, 150, 30), { fill: '#3a4a6a', lw: 7 }); shape(rr(sx * 70 - 56, 190, 112, 46, 20), { fill: '#2a2230', lw: 7 }); }
  // torso
  shape(spline([[-100, -250], [100, -250], [128, -120], [120, 10], [-120, 10], [-128, -120]]), { fill: C.red, lw: 7, shade: () => {
    fillOnly(spline([[40, -260], [140, -260], [140, 20], [70, 20], [80, -120]]), C.redS, { boil: .4 });
    fillOnly([[-34, -252], [34, -252], [0, -196]], C.white, { boil: .4 });
  } });
  stroke([[-34, -252], [0, -196], [34, -252]], 6);
  // arms: [shoulder, elbow-bend, hand] — R holds the mug, L rests or pats
  const sR = [-100, -232], sL = [100, -232];
  const hR = P.hR ?? [lerp(-30, -170, cheer), lerp(-150, -560, cheer)];
  const hL = P.hL ?? [lerp(120, 170, cheer), lerp(-20, -560, cheer)];
  const arm = (sh, hd, bend) => {
    const mx = (sh[0] + hd[0]) / 2, my = (sh[1] + hd[1]) / 2, dx = hd[0] - sh[0], dy = hd[1] - sh[1], L = Math.hypot(dx, dy) || 1;
    const el = [mx - dy / L * bend, my + dx / L * bend];
    shape(noodle(el, hd, 0, 38, 34), { fill: C.skin, lw: 7 });
    shape(noodle(sh, el, 0, 60, 46), { fill: C.red, lw: 7 });
  };
  arm(sR, hR, cheer > .3 ? 30 : -70);
  arm(sL, hL, cheer > .3 ? -30 : 60);
  if (P.mug !== false) { mug(hR[0] + 46, hR[1] + 8, (P.mugA ?? 0) + cheer * .3, { slosh: P.slosh || 0, steam: P.steam ?? 1, t }); }
  fist(hR[0], hR[1]); fist(hL[0], hL[1]);
  // head
  push(); rotate(P.tilt ?? 0); translate(0, 0);
  for (const sx of [-1, 1]) shape(ell(sx * 92, -405, 18, 28, 16), { fill: C.skin, lw: 6 });
  shape(ell(0, -405, 94, 102, 48), { fill: C.skin, lw: 7, shade: () => {
    fillOnly(ell(70, -400, 50, 110, 24), C.skinS, { boil: .3 });
    for (let i = 0; i < 26; i++) { const x = -62 + hash(i) * 124, y = -340 + hash(i + 40) * 36; if (Math.abs(x) > 40 || y > -322) dot(x, y, 2.2, C.stub); }
    fillOnly(spline([[-96, -440], [-80, -470], [-60, -430], [-80, -400]]), C.hair, { boil: .5 });
    fillOnly(spline([[96, -440], [80, -470], [60, -430], [80, -400]]), C.hair, { boil: .5 });
  } });
  for (let k = 0; k < 3; k++) stroke(spline([[-70, -470 - k * 10], [-20, -500 - k * 6], [30, -500 - k * 4], [72, -478 + k * 4]], false), 5, { line: C.hair });
  // brows: ri inner raise (−1 frown … 1 worried), bh height
  const ri = P.ri ?? -.5, bh = P.bh ?? 0;
  for (const sx of [-1, 1]) { const yo = -470 - bh * 16; shape(noodle([sx * 66, yo + ri * 4], [sx * 14, yo - ri * 14], 0, 12, 9), { fill: C.hair, lw: 5 }); }
  const look = P.look ?? [0, 0], blink = P.blink;
  for (const sx of [-1, 1]) eye(sx * 33, -425, 34, 38, { lid: P.lid ?? .42, look, closed: blink, wet: P.wet || 0 });
  for (const sx of [-1, 1]) stroke(arc(sx * 34, -386, 22, 8, Math.PI * .15, Math.PI * .85, 10), 4);   // eye bags
  shape(ell(0, -376, 22, 17, 20), { fill: C.skin, lw: 6, shade: () => fillOnly(ell(8, -372, 12, 12, 12), C.skinS, { boil: .3 }) });
  mouth(0, -340, 70, { o, sm: P.sm ?? 0, w: P.mw ?? 1 });
  if (P.tear > 0) for (const sx of [-1, 1]) { const ty = -388 + ((tq * 1.8 + (sx > 0 ? .5 : 0)) % 1) * 80 * P.tear; shape(spline([[sx * 52, ty - 14], [sx * 60, ty + 6], [sx * 52, ty + 14], [sx * 44, ty + 6]]), { fill: '#bfe9ff', lw: 4 }); }
  pop();
  // the scarf: absurdly many turns
  const cols = [C.red, C.white, '#2a2230', C.red, C.white];
  for (let k = 0; k < 5; k++) shape(rr(-74 + k * 2, -262 - k * 19, 148 - k * 4, 26, 12), { fill: cols[k], lw: 6 });
  shape(spline([[30, -250], [70, -250], [78, -160], [40, -150]]), { fill: C.red, lw: 6, shade: () => fillOnly(rect(30, -200, 60, 16), C.white, { boil: .3 }) });
  pop();
}
// The blob: lilac, one antenna, never speaks. origin bottom centre
function blob(t, P = {}) {
  const tq = q(t), sq = P.sq ?? 1;
  push(); translate(P.x ?? 0, P.y ?? 0); scale((P.s ?? 1) / Math.sqrt(sq), (P.s ?? 1) * sq);
  const wob = Math.sin(tq * 5) * 3;
  if (P.pat > 0) shape(noodle([-50, -50], [-50 - 90 * P.pat, -40 - 20 * Math.sin(P.pat * Math.PI)], -10, 22, 18), { fill: C.blob, lw: 6 });
  shape(spline([[-66, 0], [-70, -70], [-30 + wob, -122], [30 + wob, -122], [70, -70], [66, 0]]), { fill: C.blob, lw: 7, shade: () => fillOnly(ell(52, -50, 34, 80, 16), C.blobS, { boil: .3 }) });
  stroke(spline([[wob, -120], [8 + wob, -150], [-2 + wob + Math.sin(tq * 7) * 6, -176]], false), 5);
  shape(ell(-2 + wob + Math.sin(tq * 7) * 6, -184, 11, 11, 12), { fill: '#ff8fc0', lw: 5 });
  for (const sx of [-1, 1]) eye(sx * 22 + wob, -78, 18, 22, { look: P.look ?? [0, 0], closed: P.blink, lid: P.lid ?? 0, skin: C.blob });
  mouth(wob, -36, 26, { o: P.o ?? 0, sm: P.sm ?? .5, lw: 5 });
  pop();
}
// Player No. 10, always from behind. origin = feet. lift 0 (hands at sides) → 1 (over head). holding: cup kind
function player(t, P = {}) {
  const lift = P.lift ?? 0, kick = P.kick ?? 0;
  push(); translate(P.x ?? 0, P.y ?? 0); scale(P.s ?? 1);
  for (const sx of [-1, 1]) {
    const k = sx > 0 ? kick : 0, ank = [sx * 46 + k * 60, -30 - Math.abs(k) * 50];
    shape(noodle([sx * 40, -210], ank, sx * 4, 44, 36), { fill: C.skin, lw: 7 });
    shape(noodle([sx * 40 + k * 30 * .7, -110 - Math.abs(k) * 30], ank, 0, 40, 36), { fill: '#1b1b22', lw: 6 });
    shape(spline([[ank[0] - 30, ank[1] + 26], [ank[0] - 24, ank[1] - 2], [ank[0] + 26, ank[1] - 2], [ank[0] + 30, ank[1] + 26]]), { fill: '#1b1b22', lw: 6 });
  }
  shape(rr(-92, -300, 184, 110, 20), { fill: C.white, lw: 7, shade: () => fillOnly(rect(30, -310, 80, 130), '#d7d2c7', { boil: .3 }) });
  const sh = [[-96, -480], [96, -480]];
  const hand = sx => [sx * lerp(118, 52, lift), lerp(-300, -735, ei(lift) * .4 + lift * .6)];
  const armD = sx => { const h = hand(sx), s = sh[sx > 0 ? 1 : 0]; const el = [lerp(s[0], h[0], .5) + sx * 40, lerp(s[1], h[1], .5)];
    shape(noodle(el, h, 0, 36, 32), { fill: C.skin, lw: 7 }); shape(noodle(s, el, 0, 56, 42), { fill: C.red, lw: 7 }); };
  armD(-1); armD(1);
  shape(spline([[-104, -500], [104, -500], [94, -300], [-94, -300]]), { fill: C.red, lw: 7, shade: () => fillOnly(spline([[40, -520], [120, -520], [110, -290], [50, -290]]), C.redS, { boil: .4 }) });
  text('10', 0, -395, { font: '700 120px Mitr', fill: C.white, outlineW: 10 });
  for (const sx of [-1, 1]) shape(ell(sx * 58, -572, 13, 22, 14), { fill: C.skin, lw: 6 });
  shape(rr(-34, -520, 68, 34, 10), { fill: C.skin, lw: 6 });
  shape(ell(0, -580, 62, 66, 32), { fill: '#6b4a32', lw: 7, shade: () => fillOnly(ell(30, -560, 40, 70, 20), '#55392a', { boil: .3 }) });
  if (P.hold) { const h = hand(-1); cup(P.hold, 0, h[1] + 30, P.cs ?? .9, P.cupCol || {}); }
  for (const sx of [-1, 1]) { const h = hand(sx); fist(h[0], h[1], 24); }
  pop();
}
// ———————————————— the portal (cyan: the only thing in the film that glows) ————————————————
function portal(cx, cy, r, t, { open = 1, sx = .9, spin = 1 } = {}) {
  if (open <= .001) return;
  const R = r * open;
  push(); translate(cx, cy); scale(sx, 1);
  fillOnly(ell(0, 0, R * 1.55, R * 1.45, 48), 'rgba(60,220,255,.14)', { boil: .6 });
  fillOnly(ell(0, 0, R * 1.28, R * 1.22, 48), 'rgba(60,220,255,.18)', { boil: .6 });
  const rim = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = 1 + .18 * (vnoise(i * 1.7 + t * 3) - .5) + .05 * Math.sin(a * 5 + t * 6); rim.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
  shape(spline(rim), { fill: C.cyan, lw: 8, shade: () => {
    fillOnly(ell(0, 0, R * .9, R * .9, 40), '#6fe8ff', { boil: .3 });
    for (let k = 0; k < 5; k++) {
      const p1 = [], p2 = [];
      for (let j = 0; j <= 22; j++) { const u = j / 22, rr_ = R * (1 - u) * .95, a = k / 5 * TAU + u * 3.6 + t * 2.6 * spin; p1.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); const a2 = a + .55 * (1 - u * .7); p2.push([Math.cos(a2) * rr_, Math.sin(a2) * rr_]); }
      fillOnly([...p1, ...p2.reverse()], k % 2 ? C.cyanL : C.cyanD, { boil: .4 });
    }
    fillOnly(ell(0, 0, R * .3, R * .3, 24), '#dffbff', { boil: .5 });
    fillOnly(ell(0, 0, R * .14, R * .14, 16), '#ffffff', { boil: .5 });
  } });
  for (let i = 0; i < 12; i++) { const a = hash(i) * TAU + t * (1.5 + hash(i + 4) * 2), d = R * (1.05 + .25 * ((t * .8 + hash(i + 9)) % 1)); dot(Math.cos(a) * d, Math.sin(a) * d, 5 + hash(i + 2) * 4, i % 3 ? C.cyanL : '#ffffff'); }
  pop();
}

// ———————————————— camera: the one world → screen function ————————————————
function cam(cx, cy, z, shake = 0, t = 0) {
  reset();
  const sx = shake ? (hash(Math.floor(t * 24)) - .5) * shake : 0, sy = shake ? (hash(Math.floor(t * 24) + 3) - .5) * shake : 0;
  translate(960 + sx, 540 + sy); scale(z); translate(-cx, -cy);
}

// ———————————————— home set (beige: suspiciously normal) ————————————————
const TV = [720, -30];
function home(t, { portalOpen = 0, noSignal = false, glow = 0 } = {}) {
  fillOnly(rect(-3000, -2000, 6000, 2300), C.wall, { boil: 0 });
  for (let x = -2400; x < 3000; x += 180) fillOnly(rect(x, -2000, 70, 2300), C.wallS, { boil: 0 });
  fillOnly(rect(-3000, 300, 6000, 1400), C.floor, { boil: 0 });
  stroke([[-3000, 300], [3000, 300]], 6);
  shape(rr(-760, -700, 900, 34, 16), { fill: '#f7f4ea', lw: 6 });                                // fluorescent tube
  // framed red shirt, wall
  shape(rr(-640, -500, 260, 300, 10), { fill: C.brown, lw: 7 }); shape(rr(-616, -476, 212, 252, 6), { fill: C.khaki, lw: 5 });
  shape(spline([[-560, -440], [-460, -440], [-430, -400], [-450, -380], [-468, -392], [-466, -270], [-554, -270], [-552, -392], [-570, -380], [-590, -400]]), { fill: C.red, lw: 6 });
  text('10', -510, -350, { font: '700 54px Mitr', fill: C.white });
  // clock
  shape(ell(420, -520, 62, 62, 32), { fill: '#f7f4ea', lw: 7 });
  const sec = Math.floor(t); stroke([[420, -520], [420 + Math.sin(sec / 60 * TAU) * 46, -520 - Math.cos(sec / 60 * TAU) * 46]], 3);
  stroke([[420, -520], [420 + 30, -520 + 6]], 6); stroke([[420, -520], [420 - 4, -520 - 38]], 5);
  // couch
  shape(rr(-360, -120, 720, 300, 50), { fill: C.brown, lw: 7, shade: () => fillOnly(rect(150, -140, 260, 340), C.brownS, { boil: .3 }) });
  shape(rr(-300, 120, 600, 110, 30), { fill: C.khaki, lw: 7 });
  for (const sx of [-1, 1]) shape(rr(sx * 360 - 60, 0, 120, 250, 40), { fill: C.brown, lw: 7 });
  // the memory TV on chicken legs
  const [tx_, ty_] = TV;
  for (const sx of [-1, 1]) { stroke([[tx_ + sx * 70, ty_ + 140], [tx_ + sx * 90, ty_ + 230], [tx_ + sx * 70, 300]], 9, { line: '#e8a23a' }); stroke([[tx_ + sx * 70, 300], [tx_ + sx * 70 + 40, 304]], 7, { line: '#e8a23a' }); stroke([[tx_ + sx * 70, 300], [tx_ + sx * 70 - 30, 306]], 7, { line: '#e8a23a' }); }
  stroke([[tx_ - 20, ty_ - 160], [tx_ - 90, ty_ - 300]], 6); stroke([[tx_ + 20, ty_ - 160], [tx_ + 110, ty_ - 280]], 6);
  dot(tx_ - 90, ty_ - 300, 12, INK); dot(tx_ + 110, ty_ - 280, 12, INK);
  shape(rr(tx_ - 210, ty_ - 165, 420, 310, 30), { fill: '#7a6a8a', lw: 8, shade: () => fillOnly(rect(tx_ + 120, ty_ - 200, 120, 400), '#5f5170', { boil: .3 }) });
  shape(rr(tx_ - 180, ty_ - 135, 290, 250, 26), { fill: noSignal ? '#3a3a44' : '#2a2a34', lw: 6, shade: () => {
    if (noSignal) for (let i = 0; i < 14; i++) fillOnly(rect(tx_ - 200, ty_ - 135 + ((i * 19 + Math.floor(t * 12) * 7) % 250), 330, 4), 'rgba(255,255,255,.25)', { boil: .2 });
  } });
  if (noSignal) text('NO SIGNAL', tx_ - 35, ty_ - 10, { font: '400 46px VT323', fill: '#f2ede0' });
  shape(ell(tx_ + 160, ty_ - 60, 26, 26, 20), { fill: '#d8c8a8', lw: 6 }); shape(ell(tx_ + 160, ty_ + 30, 20, 20, 16), { fill: '#d8c8a8', lw: 6 });
  if (glow > 0) screenRect('rgba(60,220,255,1)', .08 * glow);
  if (portalOpen > 0) portal(tx_ - 35, ty_ - 10, 150, t, { open: portalOpen, sx: .9 });
}

// ———————————————— worlds ————————————————
const WP = {
  w1: { sky: ['#2c1660', '#3b1f7a', '#4a2a8c'], crowd: '#22104c', ground: C.gold, groundS: C.goldS },
  w2: { sky: ['#c9f2dd', '#b3ead0', '#9fe0c0'], crowd: '#6fb894', ground: '#ff7a6b', groundS: '#e25a4c' },
  w3: { sky: ['#ffb066', '#ff9c40', '#ff8a1f'], crowd: '#c35f0a', ground: '#1f5a3a', groundS: '#15422a' },
  w4: { sky: ['#f06aa9', '#e84d99', '#e0338a'], crowd: '#9e1d5f', ground: '#b8e23a', groundS: '#97c020' },
  w5: { sky: ['#2c3768', '#232e5c', '#1c2550'], crowd: '#121834', ground: '#ffb48a', groundS: '#e8956a' },
  w6: { sky: ['#0e0f1c', '#151729', '#1c1f36'], crowd: '#070810', ground: C.silver, groundS: C.silverS },
};
function worldBg(id, t) {
  const p = WP[id];
  bands(p.sky, -1400, 0);
  if (id === 'w6' || id === 'w1') for (let i = 0; i < 40; i++) { const x = -1400 + hash(i) * 2800, y = -1300 + hash(i + 50) * 1100, r = 3 + hash(i + 9) * 4 + (Math.sin(t * 4 + i) > .7 ? 3 : 0); dot(x, y, r, id === 'w1' ? C.gold : '#ffffff'); }
  const bump = []; for (let i = 0; i <= 64; i++) { const x = -1600 + i * 50; bump.push([x, -30 - 40 * Math.abs(Math.sin(i * 1.7)) - (Math.floor(q(t) * 6 + i) % 3) * 4]); }
  fillOnly([[-1600, 40], ...bump, [1600, 40]], p.crowd, { boil: .6 });
  shape(rect(-1700, 0, 3400, 900), { fill: p.ground, lw: 7, shade: () => { for (let k = 0; k < 6; k++) fillOnly(rect(-1700, 60 + k * 120, 3400, 30), p.groundS, { boil: .2 }); } });
}
function confetti(t, t0, cols) {
  if (t < t0) return;
  for (let i = 0; i < 70; i++) {
    const u = t - t0, x = -1100 + hash(i) * 2200 + Math.sin(u * 2 + i) * 40, y = -1200 + ((u * (260 + hash(i + 3) * 200) + hash(i + 8) * 900) % 1500);
    push(); translate(x, y); rotate(u * 4 + i); fillOnly(rect(-10, -5, 20, 10), cols[i % cols.length], { boil: 0 }); pop();
  }
}

// ———————————————— shots ————————————————
const fanFace = (t, base) => ({ o: lip(t) * 1.1, blink: T.blink.some(b => t >= b && t < b + .12), ...base });
const SH = {
  hook(t) {
    const z = lerp(1.85, 1.98, ss(seg(t, 0, 4.5)));
    cam(0, -275, z); home(t);
    const peek = ss(seg(q(t), T.peek, T.peek + .5));
    blob(t, { x: 330, y: lerp(420, -20, peek), s: .9, look: [-.8, -.2], lid: .3 });
    fan(t, fanFace(t, { lid: .45, look: [0, 0], ri: -.6, sm: -.1, steam: 1 }));
  },
  dial(t) {
    reset(); screenRect('#7a6a8a');
    cam(0, 0, 1);
    for (let i = 0; i < 9; i++) fillOnly(rect(-960, -540 + i * 120, 1920, 60), '#715f82', { boil: 0 });
    const a = lerp(.9, -.55, back(seg(q(t), T.click - .08, T.click + .08), 2));
    shape(ell(40, 0, 330, 330, 60), { fill: '#d8c8a8', lw: 9 });
    const labels = ['NOW', '2013', '2008', '2004'];
    labels.forEach((s, i) => { const b = -Math.PI / 2 + (i - 1.5) * .55; text(s, 40 + Math.cos(b) * 400, Math.sin(b) * 400 - 20, { font: '400 64px VT323', fill: '#f2ede0', outlineW: 8 }); });
    push(); translate(40, 0); rotate(a);
    shape(ell(0, 0, 250, 250, 48), { fill: '#efe2c4', lw: 8 });
    shape(rr(-34, -240, 68, 300, 30), { fill: '#b89a6a', lw: 8 });
    pop();
    const hx = lerp(700, 330, eo(seg(t, 4.5, 4.68)));
    push(); translate(hx, -60); rotate(a * .4);
    shape(noodle([0, 0], [600, 160], 0, 150, 170), { fill: C.skin, lw: 9 });
    shape(spline([[-60, -110], [40, -130], [80, -40], [20, 20], [-70, 0]]), { fill: C.skin, lw: 9 });
    stroke([[-30, -60], [30, -80]], 6);
    pop();
  },
  open(t) {
    const po = t < T.open ? 0 : back(seg(t, T.open, T.open + .3), .3);
    const r = ei(seg(t, T.rush, 6.0));
    cam(lerp(180, TV[0] - 35, r), lerp(-40, TV[1] - 10, r), lerp(.95, 7, r));
    home(t, { portalOpen: po, glow: po });
    blob(t, { x: 250, y: 150, s: .9, look: [1, -.3], sq: 1 + .15 * Math.sin(seg(t, 5.0, 5.4) * Math.PI) });
    fan(t, { lid: .1, look: [1, -.2], ri: .3, bh: 1, o: .5, sm: .6, steam: 1 });
  },
  w1(t) {
    const ballU = seg(t, T.kick, T.net), pan = ss(seg(t, T.kick, T.net + .3));
    cam(lerp(0, 160, pan), -120, 1);
    worldBg('w1', t);
    // goal + net (bulges at the hit)
    const bul = t > T.net ? Math.exp(-(t - T.net) * 5) * Math.sin((t - T.net) * 30) * 30 + 30 * (t > T.net) : 0;
    const net = spline([[420, -40], [820, -40], [840 + bul, 140], [820, 320], [420, 320]], true);
    fillOnly(net, 'rgba(255,255,255,.18)', { boil: .5 });
    for (let x = 440; x < 820; x += 40) stroke([[x, -40], [x + bul * .6, 320]], 3, { line: 'rgba(255,255,255,.7)' });
    for (let y = -20; y < 320; y += 40) stroke([[420, y], [820 + bul * .6, y]], 3, { line: 'rgba(255,255,255,.7)' });
    stroke([[420, 330], [420, -50], [820, -50], [820, 330]], 16, { line: INK }); stroke([[420, 330], [420, -50], [820, -50], [820, 330]], 9, { line: '#fff6dc' });
    const kick = t < T.kick ? -.4 * ss(seg(t, T.kick - .4, T.kick)) : Math.max(0, 1 - (t - T.kick) * 2);
    player(t, { x: -420, y: 330, kick });
    const bx = t < T.kick ? -330 : lerp(-330, 640, ballU), by = t < T.kick ? 320 : lerp(320, 140, ballU) - Math.sin(ballU * Math.PI) * 180;
    if (t < T.net + .6) cup('ball', bx + (t > T.net ? bul * .3 : 0), by + 60, .55);
    if (t >= T.kick && t < T.net) for (let k = 1; k < 4; k++) stroke([[bx - k * 40, by - 10], [bx - k * 40 - 30, by - 10]], 6, { line: '#fff6dc' });
  },
  react1(t) {
    cam(0, -330, 2.5); home(t, { glow: 1 });
    fan(t, { lid: 0, look: [.2, -.3], ri: .3, bh: 1, sm: 1, o: .35, mw: 1.3, steam: 0 });
    screenRect('rgba(60,220,255,1)', .1);
  },
  w2(t) {
    cam(lerp(0, 60, ss(seg(t, 10, 13))), -120, lerp(1, 1.06, ss(seg(t, 10, 13))));
    worldBg('w2', t);
    shape(rr(-40, 250, 900, 80, 10), { fill: '#fff7e8', lw: 7 });
    T.pops.forEach((tp, i) => { if (t < tp) return; const s = back(seg(q(t), tp, tp + .25), 2.6); cup('tall', 30 + i * 180, 250, .55 * s, { col: C.gold, colS: C.goldS }); });
    player(t, { x: -470, y: 330, lift: .95 + .05 * Math.sin(q(t) * 8) });
  },
  w3: t => liftWorld('w3', t, 'two'), w4: t => liftWorld('w4', t, 'small'), w5: t => liftWorld('w5', t, 'urn'),
  react2(t) {
    cam(0, -330, 2.6, 14, t); home(t, { glow: 1 });
    fan(t, { lid: 0, look: [0, -.4], ri: .9, bh: 1, sm: .6, o: .8, wet: 1, tear: 1, steam: 0 });
    screenRect('rgba(60,220,255,1)', .1);
  },
  w6(t) {
    const cr = eo(seg(t, 16.0, 17.6));
    cam(0, lerp(120, -320, cr), lerp(1.2, 1.0, cr));
    worldBg('w6', t);
    for (const sx of [-1, 1]) fillOnly([[sx * 180, -1500], [sx * 520, -1500], [sx * 40, 400], [sx * -60, 400]], 'rgba(255,255,255,.1)', { boil: .3 });
    const lift = ss(seg(t, T.bigLift - .5, T.bigLift)) - .08 * Math.sin(seg(t, T.bigLift - .8, T.bigLift - .5) * Math.PI);
    player(t, { x: 0, y: 330, s: 1.1, lift: clamp(lift, 0, 1), hold: 'ears', cs: .85 });
    confetti(t, T.bigLift, ['#ffffff', C.silver, '#e8ecff']);
  },
  cheer(t) {
    let po = 1;
    if (t > T.sputter) po = .8 + .2 * Math.sin(Math.floor(t * 12) * 2.1) - .4 * (hash(Math.floor(t * 12)) > .6);
    if (t > T.close) po = 1 - back(seg(t, T.close, T.close + .12), 1.2);
    cam(180, -40, .95, t > T.sputter ? 6 : 0, t);
    home(t, { portalOpen: Math.max(0, po), glow: Math.max(0, po) });
    const c = t < T.close ? .85 + .15 * Math.sin(q(t) * 9) : lerp(.9, .2, seg(t, T.close, T.cut));
    blob(t, { x: 250, y: 150 - Math.abs(Math.sin(q(t) * 7)) * 50, s: .9, sq: .9 + .2 * Math.abs(Math.cos(q(t) * 7)), look: [1, -.3], o: .4 });
    fan(t, { lid: 0, look: [1, -.3], ri: .3, bh: 1, sm: 1, o: .7, cheer: c, slosh: .6, steam: 0 });
    if (t > T.sputter && t < T.close) for (let i = 0; i < 6; i++) { const a = hash(Math.floor(t * 12) + i) * TAU; stroke([[TV[0] - 35 + Math.cos(a) * 160, TV[1] + Math.sin(a) * 160], [TV[0] - 35 + Math.cos(a) * 220, TV[1] + Math.sin(a) * 220]], 5, { line: '#ffffff' }); }
  },
  home(t) {
    const z = lerp(1.25, 1.42, ss(seg(t, 22.0, 30))), sh = t > T.shake && t < T.shake + .35 ? 10 : 0;
    cam(150, -150, z, sh, t); home(t, { noSignal: true });
    const tq = q(t), fade = seg(tq, ...T.fade), drift = ss(seg(tq, ...T.drift));
    const pat = T.pat.reduce((m, p) => Math.max(m, Math.sin(clamp((t - p) / .25) * Math.PI)), 0);
    blob(t, { x: 270, y: 150, s: .9, look: [-1, lerp(-.2, .2, drift)], lid: .35, sm: -.3, pat, o: 0 });
    const droop = ss(seg(t, T.whistle, T.whistle + .6));
    fan(t, { lid: lerp(.05, .3, fade), look: [lerp(0, .75, drift), lerp(0, -.3, drift)], ri: lerp(.3, .9, fade), bh: lerp(1, .2, fade),
      sm: lerp(1, -.4, fade), o: lip(t) * .8, mw: lerp(1.3, .9, fade), mugA: droop * .5, steam: 0, wet: drift * .6 });
  },
};
function liftWorld(id, t, kind) {
  const t0 = shotAt(t)[0], tl = T.lifts[id];
  cam(0, -150, 1);
  worldBg(id, t);
  const lift = ss(seg(t, tl, tl + .25)) - .1 * Math.sin(seg(t, tl - .12, tl) * Math.PI);
  player(t, { x: -220, y: 330, lift: clamp(lift, 0, 1), hold: kind, cs: .8 });
  confetti(t, tl + .1, ['#ffffff', WP[id].ground, WP[id].sky[0]]);
}

// ———————————————— screen layer ————————————————
function wipe(t) {
  for (const [tc, hw] of WIPES) {
    const d = Math.abs(t - tc); if (d > hw) continue;
    const u = 1 - d / hw; reset(); portal(960, 540, 1350 * Math.pow(u, .6), t, { open: 1, sx: 1, spin: 2.2 });
    if (d < .03) screenRect('#dffbff', .7);
  }
}
function tagBox(t) {
  for (const [a, b, id, desc, bg, fg] of TAGS) {
    if (t < a || t >= b) continue;
    const n = Math.floor((t - a) * (b - a < 1.5 ? 110 : 40)), s1 = ('MEMORY-TV ▸ ' + id).slice(0, n), s2 = desc.slice(0, Math.max(0, n - 17));
    reset(); push(); translate(60, 56); scale(back(seg(t, a, a + .18), 2.2));
    shape(rr(0, 0, 560, 118, 12), { fill: bg, lw: 7 });
    text(s1, 24, 38, { font: '400 50px VT323', fill: fg, align: 'left' });
    text(s2, 26, 86, { font: '400 40px VT323', fill: fg, align: 'left' });
    pop();
  }
}
const cabinetOn = t => t >= CHIPS[0][0] && t < 20.7 && !['hook', 'dial', 'open'].includes(shotAt(t)[2]);
function cabinet(t) {
  if (!cabinetOn(t)) return;
  CHIPS.forEach(([tc, label, kind], i) => {
    if (t < tc) return;
    reset(); push(); translate(1700 + 500 * ei(seg(t, 20.3, 20.7)), 170 + i * 96); scale(back(seg(q(t), tc, tc + .25), 2.4));
    shape(rr(-190, -38, 380, 76, 22), { fill: '#fff7e8', lw: 6 });
    cup(kind, -150, 28, kind === 'ball' ? .5 : .19, { col: C.gold, colS: C.goldS });
    text(label, 20, 0, { font: '700 34px Mitr', fill: INK });
    pop();
  });
}
// big pop-up numbers in each world
const POPS = [
  [7.0, 9.0, t => `${Math.round(253 * ss(seg(t, ...T.count)))} ประตู`, '253 ประตู', [980, 270]],
  [10.5, 13.0, t => `พรีเมียร์ลีก ×${T.pops.filter(p => t >= p).length}`, 'พรีเมียร์ลีก ×5', [980, 270]],
  [13.25, 14.0, () => 'FA Cup', 'FA Cup', [1180, 470]], [14.2, 14.75, () => 'ลีกคัพ', 'ลีกคัพ', [1180, 470]], [14.95, 15.5, () => 'ยูโรปาลีก', 'ยูโรปาลีก', [1180, 470]],
  [17.3, 20.0, () => 'แชมเปียนส์ลีก ×1', 'แชมเปียนส์ลีก ×1', [450, 560]],
];
function pops(t) {
  for (const [a, b, f, full, [px, py]] of POPS) {
    if (t < a || t >= b) continue;
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = '700 110px Mitr'; const fit = Math.min(1, 700 / g.measureText(full).width);
    reset(); push(); translate(px, py); rotate(-.04); scale(back(seg(q(t), a, a + .2), 2.6) * fit);
    text(f(t), 8, 8, { font: '700 110px Mitr', fill: INK });
    text(f(t), 0, 0, { font: '700 110px Mitr', fill: '#fff3d6', outlineW: 18 });
    pop();
  }
}
// subtitles: Mitr, white with a thick outline, red speaker pill
const WHO = 'แฟนผีรุ่นเก๋า';
const SUBS = Object.entries(VO).map(([id, t0]) => {
  let t1 = t0 + Math.max(1.8, vdur(id) + .6);
  if (t0 < T.cut && t1 > T.cut) t1 = T.cut - .02;   // clip before the silence
  return { id, t0: +t0.toFixed(3), t1: +t1.toFixed(3), text: LINE[id].text };
});
function subs(t) {
  const s = SUBS.find(s => t >= s.t0 && t < s.t1); if (!s) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '600 52px Mitr'; const tw = g.measureText(s.text).width;
  g.font = '700 28px Mitr'; const nw = g.measureText(WHO).width + 36;
  const total = nw + 22 + tw, x0 = (W - total) / 2, y0 = H - 92;
  reset(); push(); translate(x0 + nw / 2, y0 - 4); scale(back(seg(t, s.t0, s.t0 + .12), 2)); translate(-nw / 2, 0);
  shape(rr(0, -24, nw, 48, 16), { fill: C.red, lw: 5 });
  text(WHO, nw / 2, 1, { font: '700 28px Mitr', fill: '#fff' });
  pop();
  text(s.text, x0 + nw + 22, y0, { font: '600 52px Mitr', fill: '#fff', align: 'left', outlineW: 11 });
}

function render(t) {
  frame(t);
  screenRect('#000');
  SH[shotAt(t)[2]](t);
  wipe(t); tagBox(t); cabinet(t); pops(t); subs(t);
}

// readcheck: every on-screen text with its box (machine-gun worlds are repeated in the cabinet, so their quick pops/tags are pass)
window.TEXTS = t => {
  const out = [], name = shotAt(t)[2];
  for (const [a, b, id, desc] of TAGS) if (t >= a && t < b) out.push({ id: 'tag' + id, text: id + ' ' + desc, x0: 60, y0: 56, x1: 620, y1: 174, pass: b - a < 2 });
  if (cabinetOn(t)) CHIPS.forEach(([tc, label], i) => { if (t >= tc) out.push({ id: 'chip' + i, text: label, x0: 1510, y0: 132 + i * 96, x1: 1890, y1: 208 + i * 96 }); });
  for (const [a, b, , full, [px, py]] of POPS) if (t >= a && t < b) out.push({ id: 'pop' + a, text: full, x0: px - 360, y0: py - 70, x1: px + 360, y1: py + 70, pass: b - a < 2 });
  if (name === 'home') out.push({ id: 'nosig', text: 'NO SIGNAL', x0: 1500, y0: 0, x1: 1920, y1: 400 });
  if (name === 'dial') out.push({ id: 'dial', text: 'NOW 2013 2008 2004', x0: 0, y0: 0, x1: 1920, y1: 1080, pass: true });
  return out;
};

// ———————————————— sound events (mix.py / score.py read these) ————————————————
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const x of SUBS) add('sub', x.t0, { t1: x.t1, text: x.text });
  let cur = null;
  for (const [a, b, , w] of SHOTS) { if (cur && cur.w === w && Math.abs(cur.b - a) < .01) cur.b = b; else { if (cur) add('amb', cur.a, { w: cur.w, d: +(cur.b - cur.a).toFixed(3) }); cur = { a, b, w }; } }
  add('amb', cur.a, { w: cur.w, d: +(cur.b - cur.a).toFixed(3) });
  add('clink', .15, { v: .6 }); T.blink.slice(0, 1).forEach(b => add('blip', b, { v: .5 })); add('squeak', T.peek + .25, { v: .7 });
  add('click', T.click); add('portalOpen', T.open); add('portalHum', T.open + .1, { d: 6.0 - T.open });
  for (const [tc] of WIPES) add('portalWhoosh', tc - .16);
  add('kick', T.kick); add('net', T.net); add('roar', T.net, { d: 2.0 });
  for (let k = 0; k < 24; k++) add('tick', T.count[0] + k * (T.count[1] - T.count[0]) / 24, { v: .5 + .5 * k / 24 });
  T.pops.forEach(p => add('boing', p, { v: .7 }));
  CHIPS.forEach(([tc]) => add('chip', tc, { v: .6 }));
  Object.values(T.lifts).forEach(tl => { add('swish', tl); add('roar', tl + .1, { d: .6, v: .6 }); });
  add('swish', T.bigLift - .2); add('roar', T.bigLift, { d: 3.0, v: 1.2 }); add('confetti', T.bigLift, { d: 3.0 });
  add('portalHum', 20.0, { d: T.close - 20.0, v: .8 }); add('fizz', T.sputter, { d: T.close - T.sputter }); add('portalClose', T.close);
  add('slide', T.whistle); add('drip', T.whistle + .45, { v: .6 }); T.pat.forEach(p => add('pat', p + .12)); add('squeak', T.pat[1] + .3, { v: .5 });
  // music cues: score.py builds one section per cue, first beat on the cut
  const cue = (name, t0, t1) => add('cue', t0, { name, t1 });
  cue('home', 0, 4.5); cue('riser', 4.5, 6.0); cue('w1', 6.0, 10.0); cue('w2', 10.0, 13.0); cue('mg', 13.0, 15.5); cue('fill', 15.5, 16.0); cue('w6', 16.0, T.cut); cue('coda', 23.0, DUR);
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
for (const f of ['600 52px Mitr', '700 52px Mitr', '400 40px VT323']) await document.fonts.load(f, 'กขค AB 10');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '1.5'));
window.READY = true;
