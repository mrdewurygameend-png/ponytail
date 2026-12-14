// The galley set, repainted per world: wall bands, a porthole with the region's view, floor. Line and eye white never change.
import { hash, lerp, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, dot, bands } from './toon.js';

export const HOLO = '#5ff2ff', HOLO2 = '#1aa6c0';   // the projector's colour: nothing else uses it
export const WP = {
  galley:  { wall: ['#2b3a67', '#33457a', '#3d4f8a'], floor: '#1f2a4a', line: '#2e3c66', rim: '#8b93b8', tag: '#9fb0ff', view: ['#0d1030', '#161a46'] },
  north:   { wall: ['#1f5f6b', '#2a6f78', '#357f84'], floor: '#163d47', line: '#20505a', rim: '#d8c06a', tag: '#bff0d0', view: ['#9fd8e0', '#cdeef0'] },
  isan:    { wall: ['#e8622a', '#ee7432', '#f2873c'], floor: '#8a3a1a', line: '#a24a24', rim: '#5a2a14', tag: '#ffe08a', view: ['#ffb04a', '#ffd27a'] },
  central: { wall: ['#e8b830', '#efc444', '#f2cf5a'], floor: '#1f8a5a', line: '#2a9c68', rim: '#a8202a', tag: '#ffe8a0', view: ['#f6e7c0', '#fff3d8'] },
  south:   { wall: ['#0f3a7a', '#174a90', '#1f5aa8'], floor: '#c8961a', line: '#d8a628', rim: '#f5c32a', tag: '#ffd84a', view: ['#2aa0d8', '#7fd0f0'] },
  east:    { wall: ['#ff7a6a', '#ff8c7a', '#ff9e8c'], floor: '#3aa88a', line: '#4ab898', rim: '#1f6a5a', tag: '#d8fff0', view: ['#7fe0c0', '#c8f6e4'] },
  west:    { wall: ['#4a5a2a', '#566834', '#62763e'], floor: '#8a3e1a', line: '#9a4e24', rim: '#d8a040', tag: '#ffd8a0', view: ['#a8c890', '#d8ecc0'] },
  storm:   { wall: ['#2a1060', '#3a1a7a', '#4a2a98'], floor: '#1a0a40', line: '#2a1a5a', rim: '#ffc23a', tag: '#ffd84a', view: ['#120630', '#3a1a7a'] },
  beige:   { wall: ['#f1e3c6', '#ecdcbc', '#e6d4b2'], floor: '#b89a72', line: '#a88a62', rim: '#8a7458', tag: '#6a5a44', view: ['#dfe8ec', '#eef3f5'] },
};
const PX = 540, PY = 470, PR = 240;
function view(name, t) {
  const P = WP[name], v = P.view;
  bands([v[0], v[1]], PY - PR, PY + PR, PX - PR, PX + PR);
  const S = (x, y, r) => dot(x, y, r, '#fff');
  if (name === 'galley' || name === 'storm') {
    for (let i = 0; i < 26; i++) S(PX - PR + hash(i * 3.1) * PR * 2, PY - PR + hash(i * 5.7) * PR * 2, 2 + hash(i) * 3);
    if (name === 'galley') shape(ell(PX + 80, PY + 40, 90, 90, 40), { fill: '#e8a33a', lw: 6, shade: () => fillOnly(rect(PX + 60, PY - 60, 120, 200), '#c8781e', { boil: .3 }) });
    else for (let k = 0; k < 3; k++) stroke(arc(PX, PY, 60 + k * 60, 40 + k * 40, t * 2 + k, t * 2 + k + 2.4, 24), 10, { line: ['#ff4f9a', '#ffd84a', '#7fe0c0'][k] });
  } else if (name === 'north') {
    shape([[PX - PR, PY + 60], [PX - 120, PY - 120], [PX - 20, PY + 10], [PX + 80, PY - 150], [PX + PR, PY + 40], [PX + PR, PY + PR], [PX - PR, PY + PR]], { fill: '#3f8a7a', lw: 6 });
    shape([[PX - PR, PY + 130], [PX - 60, PY + 20], [PX + 60, PY + 110], [PX + 160, PY + 30], [PX + PR, PY + 100], [PX + PR, PY + PR], [PX - PR, PY + PR]], { fill: '#2a6a5a', lw: 6 });
    for (let k = 0; k < 2; k++) fillOnly(rr(PX - PR + ((t * 30 + k * 200) % 520) - 100, PY - 40 + k * 90, 220, 26, 13), 'rgba(255,255,255,.7)', { boil: .4 });
  } else if (name === 'isan') {
    shape(ell(PX + 40, PY - 40, 90, 90, 40), { fill: '#fff3c0', lw: 6 });
    shape(rect(PX - PR, PY + 60, PR * 2, PR), { fill: '#6aa84a', lw: 6, shade: () => { for (let i = 0; i < 10; i++) stroke([[PX - PR + i * 50, PY + 70], [PX - PR + i * 50 - 30, PY + PR]], 4, { line: '#4a8a34' }); } });
  } else if (name === 'central') {
    const tier = (y, w, h) => shape([[PX - w, y], [PX, y - h], [PX + w, y]], { fill: '#a8202a', lw: 6 });
    shape(rect(PX - 120, PY - 10, 240, 160), { fill: '#fff8e8', lw: 6 }); tier(PY - 10, 180, 90); tier(PY - 70, 130, 80); tier(PY - 130, 80, 70);
    stroke([[PX, PY - 200], [PX, PY - 250]], 7); shape(rect(PX - PR, PY + 150, PR * 2, 100), { fill: '#3a8ac8', lw: 6 });
  } else if (name === 'south') {
    shape(rect(PX - PR, PY + 40, PR * 2, PR), { fill: '#1f6ab8', lw: 6, shade: () => { for (let i = 0; i < 4; i++) stroke(spline([[PX - PR, PY + 70 + i * 40], [PX - 100, PY + 56 + i * 40 + Math.sin(t * 3 + i) * 8], [PX + 60, PY + 76 + i * 40], [PX + PR, PY + 60 + i * 40]], false), 5, { line: '#7fd0f0' }); } });
    stroke(spline([[PX - 90, PY + 60], [PX - 110, PY - 40], [PX - 80, PY - 130]], false), 14, { line: '#8a5a2a' });
    for (let k = 0; k < 5; k++) { push(); translate(PX - 80, PY - 130); rotate(-2.6 + k * .55 + Math.sin(t * 2) * .05); shape(spline([[0, 0], [60, -20], [120, 10], [60, 6]]), { fill: '#3a9a4a', lw: 5 }); pop(); }
  } else if (name === 'east') {
    for (const [x, w, h] of [[-120, 110, 90], [90, 140, 130]]) shape(spline([[PX + x - w, PY + 80], [PX + x - w * .4, PY + 80 - h], [PX + x + w * .3, PY + 80 - h * .9], [PX + x + w, PY + 80]]), { fill: '#3a9a6a', lw: 6 });
    shape(rect(PX - PR, PY + 80, PR * 2, PR), { fill: '#3ab8c8', lw: 6 });
  } else if (name === 'west') {
    shape(rect(PX + 20, PY - PR, 90, PR * 2), { fill: '#bfe9ff', lw: 6, shade: () => { for (let i = 0; i < 4; i++) stroke([[PX + 36 + i * 20, PY - PR + ((t * 300 + i * 70) % 400)], [PX + 36 + i * 20, PY - PR + ((t * 300 + i * 70) % 400) + 60]], 5, { line: '#fff' }); } });
    for (let i = 0; i < 6; i++) { const x = PX - PR + 20 + i * 90; if (Math.abs(x - PX - 65) < 70) continue; shape([[x - 50, PY + 140], [x, PY - 60 - (i % 2) * 40], [x + 50, PY + 140]], { fill: i % 2 ? '#2a6a2a' : '#3a7a34', lw: 6 }); }
  } else if (name === 'beige') {
    shape(spline([[PX - 90, PY], [PX - 60, PY - 40], [PX, PY - 50], [PX + 60, PY - 30], [PX + 80, PY + 10], [PX - 70, PY + 14]]), { fill: '#ffffff', lw: 6 });
  }
}
export function set(name, t) {
  const P = WP[name];
  bands(P.wall, -600, 1400, -800, 1880);
  for (const x of [80, 1000]) { shape(rr(x - 60, 120, 120, 1100, 20), { fill: P.wall[0], lw: 6 }); for (let k = 0; k < 6; k++) dot(x, 180 + k * 190, 7, P.line); }
  shape(ell(PX, PY, PR, PR, 80), { fill: P.view[0], lw: 7, shade: () => view(name, t) });
  shape([...ell(PX, PY, PR + 34, PR + 34, 80)], { fill: null, lw: 7, stroke: true, closed: true });
  stroke(ell(PX, PY, PR + 17, PR + 17, 80).concat([[PX + PR + 17, PY]]), 30, { line: P.rim, boil: .2 });
  shape(rect(-800, 1380, 2680, 1400), { fill: P.floor, lw: 7, shade: () => { for (let i = -10; i < 22; i++) stroke([[540 + i * 120, 1380], [540 + i * 240, 2400]], 4, { line: P.line }); for (let k = 1; k < 6; k++) stroke([[-800, 1380 + k * k * 22], [1880, 1380 + k * k * 22]], 4, { line: P.line }); } });
}
// The hologram projector (pedestal + puck). on: 0..1 beam strength
export function projector(x, y, t, on = 1) {
  shape(spline([[x - 70, y], [x + 70, y], [x + 50, y - 120], [x - 50, y - 120]]), { fill: '#8b93b8', lw: 7, shade: () => fillOnly(rect(x + 14, y - 130, 60, 140), '#6a7296', { boil: .3 }) });
  shape(ell(x, y - 124, 96, 26, 40), { fill: '#3a3550', lw: 7 });
  shape(ell(x, y - 132, 70, 16, 30), { fill: on > .05 ? HOLO : '#6a7296', lw: 5 });
}
export function beam(x, y0, y1, w, a = 1) {
  if (a <= 0) return;
  fillOnly([[x - 60, y0], [x + 60, y0], [x + w, y1], [x - w, y1]], `rgba(95,242,255,${.22 * a})`, { boil: .3 });
  fillOnly([[x - 30, y0], [x + 30, y0], [x + w * .6, y1], [x - w * .6, y1]], `rgba(95,242,255,${.18 * a})`, { boil: .3 });
}
// the hologram frame around a dish: flat translucent rings + scan lines
export function holoFrame(x, y, r, t, a = 1) {
  fillOnly(ell(x, y, r * 1.25, r * .95, 50), `rgba(95,242,255,${.16 * a})`, { boil: .4 });
  fillOnly(ell(x, y, r * 1.05, r * .8, 50), `rgba(95,242,255,${.16 * a})`, { boil: .4 });
  stroke(ell(x, y + r * .72, r * .9, r * .16, 40).concat([[x + r * .9, y + r * .72]]), 6, { line: HOLO });
}
export function scan(x, y, r, t) {
  for (let i = 0; i < 7; i++) { const yy = y - r + ((i * r * 2 / 7 + t * 160) % (r * 2)); fillOnly(rect(x - r * 1.1, yy, r * 2.2, 6), 'rgba(95,242,255,.35)', { boil: 0 }); }
}
// swirl wipe through the projector, screen-space; u 0..1, full cover at .5
export function swirl(g, W, H, u, t) {
  if (u <= 0 || u >= 1) return;
  const c = Math.sin(Math.PI * u), R = c * Math.hypot(W, H) * .62;
  g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(W / 2, H / 2);
  g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = HOLO; g.fill();
  g.rotate(u * 9); g.fillStyle = HOLO2;
  for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.beginPath(); for (let i = 0; i <= 30; i++) { const s = i / 30, a = s * 3.2, r = s * R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } for (let i = 30; i >= 0; i--) { const s = i / 30, a = s * 3.2 + .35, r = s * R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  g.beginPath(); g.arc(0, 0, R * .16, 0, TAU); g.fillStyle = '#e8feff'; g.fill();
  g.beginPath(); g.arc(0, 0, R, 0, TAU); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.restore();
}
