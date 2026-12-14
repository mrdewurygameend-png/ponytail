// world.js: set, props, robot, flames, smoke. Everything is drawn through toon.js (boiling outlines, flat fills).
import { clamp, lerp, hash, TAU, ss, seg } from '/core/lib.js';
import * as T from './toon.js';
import { PAL, eye, star, sweat } from './face.js';
const { INK, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, push, pop, translate, rotate, scale } = T;
export const FONT = '"Mitr", sans-serif';
export const lit = (pts, base, shadow, dx = -14, dy = -12, o = {}) =>
  shape(pts, { ...o, fill: shadow, shade: () => fillOnly(pts.map(p => [p[0] + dx, p[1] + dy]), base, { boil: 0 }) });
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixc = (a, b, u) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join(''); };
export const MOODS = [
  { until: 5.0, wall: '#1f4f5c', plank: '#183f4a', beam: '#7a5238', beamS: '#573a27', sky: ['#0e1a33', '#142548', '#1b3160', '#243d74'], table: '#b98150', tableL: '#cc9663', apron: '#8f5d38', tint: null, bulb: '#ffd86b' },
  { until: 12.0, wall: '#9aa1ad', plank: '#838a97', beam: '#b3a794', beamS: '#8f8472', sky: ['#aab2c0', '#b8bfcb', '#c6ccd6', '#d3d8e0'], table: '#bba98f', tableL: '#cdbea5', apron: '#9a896f', tint: 'rgba(110,125,150,.16)', bulb: '#f3ecd0' },
  { until: 22.0, wall: '#b24a22', plank: '#933818', beam: '#4d2a17', beamS: '#351c0e', sky: ['#5a1a10', '#7a2514', '#9a3416', '#c04a1a'], table: '#c47a3c', tableL: '#d9904f', apron: '#8c5224', tint: 'rgba(255,120,30,.10)', bulb: '#ffe27a' },
  { until: 34.0, wall: '#5b4a96', plank: '#4a3b80', beam: '#d6a04a', beamS: '#a8741f', sky: ['#2a2060', '#3a2c7e', '#4f3a9a', '#6a4fb0'], table: '#d6a25a', tableL: '#e8ba73', apron: '#a87a3c', tint: 'rgba(255,205,90,.07)', bulb: '#fff0a0' },
  { until: 45.4, wall: '#2c0e14', plank: '#1f080d', beam: '#4a2a22', beamS: '#2f1a15', sky: ['#180608', '#2a0c10', '#43121a', '#5c1822'], table: '#8a4a30', tableL: '#a05c3a', apron: '#5e2f1e', tint: 'rgba(255,40,20,.12)', bulb: '#ff9a4a' },
  { until: 99, wall: '#23616e', plank: '#1b4c58', beam: '#7a5238', beamS: '#573a27', sky: ['#0e1a33', '#142548', '#1b3160', '#243d74'], table: '#b98150', tableL: '#cc9663', apron: '#8f5d38', tint: null, bulb: '#ffd86b' },
];
export const moodAt = t => MOODS.find(m => t < m.until);

// ---------- background (drawn in a parallax layer) ----------
export function background(t, M) {
  const L = -700, R = 1800;
  fillOnly(rect(L, -700, R - L, 2100), M.wall, { boil: 0 });
  for (let x = L + 40; x < R; x += 130) stroke([[x, -700], [x + 3, 1400]], 4, { line: M.plank, boil: .4 });
  // window with night sky
  push(); translate(60, 440);
  T.bands(M.sky, 0, 400, 0, 290);
  fillOnly(ell(215, 80, 34, 34, 24), t < 12 && t > 5 ? '#f4f4f0' : '#fff2b8', { boil: .3 });
  fillOnly(spline([[0, 400], [0, 300], [70, 270], [150, 330], [230, 280], [290, 320], [290, 400]], true, 8), M.plank === '#183f4a' ? '#0c2230' : mixc(M.sky[0], '#000000', .35), { boil: .3 });
  for (let x = 0; x < 290; x += 36) stroke([[x + 14, 330], [x + 14, 400]], 8, { line: mixc(M.sky[0], '#000000', .5), boil: .3 });
  shape(rr(0, 0, 290, 400, 10), { lw: 9, fill: null }); stroke([[145, 0], [145, 400]], 8); stroke([[0, 200], [290, 200]], 8);
  pop();
  // posts and beams
  for (const x of [200, 975]) { shape(rect(x - 38, -700, 76, 2030), { fill: M.beam, lw: 7, shade: () => fillOnly(rect(x + 8, -700, 40, 2030), M.beamS, { boil: 0 }) }); }
  lit(rect(-760, 120, 2600, 70), M.beam, M.beamS, 0, -18, { lw: 7 });
  for (const [x, s] of [[200, 1], [975, -1]]) shape([[x, 190], [x + s * 190, 190], [x, 380]], { fill: M.beam, lw: 7 });
  // string lights
  const wire = []; for (let i = 0; i <= 24; i++) { const u = i / 24; wire.push([lerp(-80, 1180, u), 250 + Math.sin(u * Math.PI) * 120 + (u < .5 ? 0 : 0)]); }
  stroke(wire, 5);
  for (let i = 1; i < 11; i++) {
    const u = i / 11, x = lerp(-80, 1180, u), y = 250 + Math.sin(u * Math.PI) * 120 + 26, tw = .5 + .5 * Math.sin(t * TAU * .6 + i * 1.7);
    shape(ell(x, y, 38 + tw * 6, 46 + tw * 6, 16), { fill: M.bulb, alpha: .22, stroke: false, boil: 0 });
    shape(ell(x, y, 17, 24, 14), { fill: M.bulb, lw: 5 });
  }
  // shelf, jars, books (right)
  lit(rect(690, 600, 470, 34), '#c79a63', '#8f6a3f', 0, -8, { lw: 6 });
  for (const [x, w, h, c] of [[720, 64, 100, '#8bd0a4'], [800, 58, 80, '#e6b86a'], [872, 70, 118, '#c9cfe0']]) {
    lit(rr(x, 600 - h, w, h, 14), c, mixc(c, '#000000', .22), -10, -8, { lw: 6 }); shape(rect(x + 6, 600 - h - 14, w - 12, 16), { fill: '#4a3b30', lw: 5 });
  }
  for (const [x, w, h, c] of [[960, 34, 120, '#d9534f'], [996, 30, 104, '#4f9ed9'], [1028, 38, 128, '#e6c34a']]) lit(rect(x, 600 - h, w, h), c, mixc(c, '#000000', .25), -8, 0, { lw: 6 });
  lit(rect(740, 836, 400, 30), '#c79a63', '#8f6a3f', 0, -8, { lw: 6 });
  lit(rr(800, 770, 150, 66, 10), '#d9c9a4', '#b09f78', -8, -6, { lw: 6 }); lit(rr(980, 740, 80, 96, 10), '#9fc3d4', '#7599ab', -8, -6, { lw: 6 });
  // backpack on a hook (left)
  stroke([[60, 330], [60, 470]], 8); shape(rr(-30, 470, 190, 250, 44), { fill: '#6d7f4a', lw: 7, shade: () => { fillOnly(rect(80, 470, 100, 260), '#566638', { boil: 0 }); } });
  shape(rr(-8, 560, 146, 110, 26), { fill: '#7f9358', lw: 6 }); shape(rr(34, 640, 62, 20, 8), { fill: '#e0b050', lw: 5 });
  stroke([[40, 480], [10, 400], [60, 330]], 14, { line: '#3d4a28' });
  // hanging pan and spatula (right wall)
  stroke([[720, 960], [1140, 960]], 8); stroke([[800, 962], [800, 1010]], 6);
  shape(ell(800, 1100, 74, 74, 28), { fill: '#6c7480', lw: 6 }); shape(ell(800, 1100, 52, 52, 24), { fill: '#4f5560', lw: 5 }); shape(rr(865, 1090, 110, 22, 10), { fill: '#3a2b25', lw: 6 });
  stroke([[1010, 962], [1010, 1020]], 6); shape(rr(985, 1020, 50, 90, 12), { fill: '#d9d4c5', lw: 6 }); stroke([[1010, 1110], [1010, 1190]], 12, { line: '#3a2b25' });
  if (M.tint) { /* mood tint applied in screen space by caller */ }
}

// ---------- flame ----------
export function tongue(x, y, w, h, t, sd, cols) {
  const fl = Math.sin(t * TAU * 3.2 + sd * 6) * .16, sw = w * .25 * Math.sin(t * TAU * 2.3 + sd * 4);
  const pts = (k) => [[x - w * k / 2, y], [x - w * k * .5, y - h * k * .35], [x - w * k * .18 + sw, y - h * k * .8], [x + sw * 1.3, y - h * k * (1 + fl)], [x + w * k * .2 + sw, y - h * k * .7], [x + w * k * .5, y - h * k * .3], [x + w * k / 2, y]];
  shape(spline(pts(1), true, 6), { fill: cols[0], lw: 5 });
  fillOnly(spline(pts(.62), true, 6), cols[1], { boil: .6 }); fillOnly(spline(pts(.32), true, 6), cols[2], { boil: .6 });
}
const FIRE = ['#ff7a1a', '#ffc43a', '#fff3b0'];
export function stoveFlame(t, size) {
  shape(ell(265, 1290, 84, 15, 20), { fill: '#6a7bff', lw: 5 });
  for (let k = -2; k <= 2; k++) tongue(265 + k * 34, 1290, 34 + 6 * size, (46 + 52 * size) * (1 - Math.abs(k) * .13), t, k + 3, FIRE);
}
export function fireOn(x, y, t, s) {   // flames engulfing the marshmallow
  if (s <= 0) return;
  for (let k = -2; k <= 2; k++) tongue(x + k * 30 * s, y + 24, 52 * s, (110 + 60 * (1 - Math.abs(k) * .25)) * s, t, k + 8, FIRE);
  tongue(x, y + 30, 90 * s, 230 * s, t, 21, FIRE);
}

// ---------- smoke / steam / foam (deterministic puffs) ----------
export function puffs(t, { x, y, t0, t1, n, rise = 260, spread = 40, r0 = 22, r1 = 70, life = 1.4, col = '#cfd3da', lw = 5, sx = 0, seed = 1, al = 1 }) {
  for (let i = 0; i < n; i++) {
    const b = t0 + (t1 - t0) * i / n + hash(i * 3.1 + seed) * .12, a = (t - b) / life; if (a < 0 || a > 1) continue;
    const px = x + sx * a * life + (hash(i + seed * 7) - .5) * spread * 2 + Math.sin(a * 6 + i) * spread * .5, py = y - rise * a, r = lerp(r0, r1, Math.sqrt(a));
    shape(ell(px, py, r, r * .92, 18), { fill: col, lw, alpha: clamp(1.6 * (1 - a), 0, 1) * al });
  }
}
export function foam(t, { x, y, tx_, ty_, t0, t1 }) {
  for (let i = 0; i < 46; i++) {
    const b = t0 + (t1 - t0) * (i / 46) , a = (t - b) / .55; if (a < 0 || a > 1) continue;
    const j = hash(i * 2.3), px = lerp(x, tx_, a) + (hash(i + 9) - .5) * 80 * a, py = lerp(y, ty_, a) + (j - .5) * 120 * a + 60 * a * a, r = 14 + 40 * a * (.6 + j);
    shape(ell(px, py, r, r * .85, 14), { fill: '#f7fbff', lw: 4, alpha: 1 - a * a * .5 });
  }
}

// ---------- marshmallow ----------
const STOPS = ['#fffdf6', '#fbeccf', '#f0c978', '#d99a3d', '#8c5424', '#2a1d1a'];
export const mmCol = c => { const u = clamp(c) * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(u)); return mixc(STOPS[i], STOPS[i + 1], u - i); };
export function mm(x, y, ang, c, { s = 1, roll = 0, bite = 0 } = {}) {
  const base = mmCol(c), sh = mixc(base, '#2a1d1a', .22 + c * .1);
  push(); translate(x, y); rotate(ang); scale(s);
  const body = rr(-46, -40, 92, 80, 28);
  shape(body, { fill: sh, lw: 7, shade: () => { fillOnly(body.map(p => [p[0] - 14, p[1] - 10]), base, { boil: 0 }); if (c > .12 && c < .95) fillOnly(rr(-30 + roll * 40, -34, 34, 68, 16), mixc(base, '#a05a1e', .35), { boil: .4 }); } });
  if (bite) { shape(ell(46, 0, 26 * bite, 34 * bite, 12), { fill: '#fffdf6', lw: 6, stroke: true }); }
  pop();
}

// ---------- robot ----------
export function robot(t, x, y, k = 1, P = {}) {
  const { mood = 'happy', wave = 0, tool = null, soot = 0, aim = [-1, 0], blow = 0, hold = null } = P;
  const bob = Math.sin(t * TAU * 1.1) * 12;
  push(); translate(x, y + bob); scale(k);
  // hover ring + jet
  shape(ell(0, 150, 54, 12, 16), { fill: PAL.cyan, lw: 5 }); tongue(0, 150, 36, 40 + 8 * Math.sin(t * TAU * 6), t, 5, ['#37e0e6', '#9ff6f9', '#ffffff']);
  // arms
  const armL = [-70, -10], armR = [70, -10];
  let hL = [-118, 40 + Math.sin(t * 5) * 4], hR = [118, 40];
  if (wave) hR = [130, -100 + Math.sin(t * TAU * 1.6) * 32];
  if (tool === 'fan') { hL = [-110, 10]; hR = [-125, 30]; }
  if (tool === 'ext') { hL = [-96, 36]; hR = [-50, 60]; }
  if (tool === 'clap') { hL = [-10 + Math.sin(t * TAU * 3) * 18, 20]; hR = [10 - Math.sin(t * TAU * 3) * 18, 20]; }
  if (hold) { hL = hold[0]; hR = hold[1]; }
  shape(noodle(armL, hL, 12, 26, 20), { fill: '#e9f1f4', lw: 6 }); shape(noodle(armR, hR, -12, 26, 20), { fill: '#e9f1f4', lw: 6 });
  // body capsule
  const body = spline([[-70, -40], [-76, 40], [-52, 130], [0, 150], [52, 130], [76, 40], [70, -40], [0, -64]], true, 8);
  lit(body, '#eef5f8', '#c0d1da', -16, -10, { lw: 7 });
  shape(rr(-66, 36, 132, 26, 10), { fill: PAL.cyan, lw: 6 }); dot(0, 100, 11, '#ff6a5c');
  // head
  stroke([[0, -150], [Math.sin(t * 7) * 6, -196]], 6); shape(ell(Math.sin(t * 7) * 6, -206, 13, 13, 12), { fill: PAL.cyan, lw: 5 });
  const head = spline([[-92, -110], [-84, -170], [0, -190], [84, -170], [92, -110], [78, -60], [0, -48], [-78, -60]], true, 8);
  lit(head, '#eef5f8', '#c0d1da', -16, -12, { lw: 7 });
  shape(rr(-70, -150, 140, 78, 34), { fill: '#16202b', lw: 6 });
  const eyes = (lx, rx_, ey) => {
    if (mood === 'happy') { stroke(arc(lx, ey + 8, 15, 13, Math.PI * 1.1, Math.PI * 1.9, 10), 8, { line: PAL.cyan }); stroke(arc(rx_, ey + 8, 15, 13, Math.PI * 1.1, Math.PI * 1.9, 10), 8, { line: PAL.cyan }); }
    else if (mood === 'bored') { stroke([[lx - 14, ey], [lx + 14, ey]], 8, { line: PAL.cyan }); stroke([[rx_ - 14, ey], [rx_ + 14, ey]], 8, { line: PAL.cyan }); }
    else if (mood === 'star') { star(lx, ey, 20, '#ffd23a', 4, 3); star(rx_, ey, 20, '#ffd23a', 4, 3); }
    else { for (const ex of [lx, rx_]) { shape(ell(ex, ey, mood === 'panic' ? 21 : 15, mood === 'panic' ? 26 : 20, 14), { fill: PAL.cyan, lw: 4 }); dot(ex + Math.sin(t * 40) * 2, ey, 3.5, '#16202b'); } }
  };
  eyes(-32, 32, -112);
  if (mood === 'panic') sweat(84, -150, .9);
  if (mood === 'bored') { text('...', 90, -168, { font: '700 50px ' + FONT, fill: INK, outlineW: 0 }); }
  if (soot > 0) { shape(spline([[-80, -150], [-30, -170], [50, -165], [88, -130], [70, -85], [0, -70], [-70, -90]], true, 6), { fill: '#1d1a1f', alpha: .62 * soot, stroke: false, boil: 1 }); shape(spline([[-60, 30], [20, 10], [60, 70], [30, 130], [-50, 110]], true, 6), { fill: '#1d1a1f', alpha: .5 * soot, stroke: false }); }
  // tools
  if (tool === 'fan') {
    push(); translate(hL[0] - 4, hL[1] - 6);
    shape(rr(-8, -4, 16, 70, 6), { fill: '#d9534f', lw: 6 });
    for (let b = 0; b < 4; b++) { push(); translate(0, -26); rotate(t * TAU * 6 + b * TAU / 4); shape(spline([[0, 0], [-16, -44], [16, -44]], true, 6), { fill: '#fff3b0', lw: 5 }); pop(); }
    shape(ell(0, -26, 10, 10, 10), { fill: '#d9534f', lw: 5 });
    pop();
  }
  if (tool === 'ext') {
    shape(rr(-100, -14, 56, 132, 20), { fill: '#e0483a', lw: 7, shade: () => fillOnly(rect(-70, -14, 30, 140), '#b33025', { boil: 0 }) });
    shape(rr(-90, -34, 36, 26, 8), { fill: '#2b2b30', lw: 6 }); stroke([[-72, -30], [-150, -60], [-190, -30]], 10, { line: INK }); shape(rr(-208, -48, 34, 22, 6), { fill: '#2b2b30', lw: 5 });
  }
  if (tool === 'ext') { /* nozzle at (-190,-40) local */ }
  pop();
}
export const robotNozzle = (t, x, y, k) => [x - 190 * k, y + Math.sin(t * TAU * 1.1) * 12 * 1 - 40 * k];
