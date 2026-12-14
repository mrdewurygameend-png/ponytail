// Thai dishes as flat toon drawings, centred at (x, y), ~320 px wide at s = 1. kind picks the shape, c / a colour it.
import { hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot } from './toon.js';

const CER = '#f4efe6', CERS = '#d8cfbf', RIM = '#3f7fd0', LEAF = '#5aa84a', LEAFS = '#3d8a34', RICE = '#fbf8f0', CLAY = '#9a5a36', CLAYS = '#7a4226';
const bits = (n, cx, cy, rx, ry, col, r = 10, seed = 1) => { for (let i = 0; i < n; i++) { const a = hash(seed + i * 3.3) * TAU, d = Math.sqrt(hash(seed + i * 7.1)); shape(ell(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r, r * .75, 10), { fill: col, lw: 4 }); } };
function steam(cx, cy, t) {
  for (let k = 0; k < 3; k++) { const ph = (t * 1.3 + k * .33) % 1, y0 = cy - 20 - ph * 70, x0 = cx - 50 + k * 50; stroke(spline([[x0, y0], [x0 + 12, y0 - 20], [x0 - 8, y0 - 40], [x0 + 8, y0 - 60]], false), 5, { line: `rgba(255,255,255,${.8 * (1 - ph)})` }); }
}
function bowl(c, a, t, seed, hot = true, noodles = false) {
  shape([...arc(0, 0, 150, 120, 0, Math.PI, 20), [-150, 0]], { fill: CER, lw: 7, shade: () => { fillOnly(rect(60, -10, 120, 140), CERS, { boil: .3 }); fillOnly(rect(-160, 18, 320, 14), RIM, { boil: .3 }); } });
  shape(rr(-50, 108, 100, 24, 8), { fill: CER, lw: 6 });
  shape(ell(0, 0, 150, 40, 40), { fill: CER, lw: 7 });
  shape(ell(0, 4, 132, 30, 40), { fill: c, lw: 5, shade: () => { if (noodles) for (let i = 0; i < 6; i++) stroke(spline([[-110 + i * 38, -10], [-96 + i * 38, 14], [-80 + i * 38, -6], [-66 + i * 38, 18]], false), 7, { line: a }); else bits(6, 0, 4, 100, 20, a, 13, seed); } });
  if (hot) steam(0, -20, t);
}
function plate(fn) { shape(ell(0, 40, 170, 50, 40), { fill: CER, lw: 7, shade: () => fillOnly(ell(0, 52, 130, 30, 30), CERS, { boil: .3 }) }); fn(); }
const heap = (c, w = 120, h = 70, y = 30) => shape(spline([[-w, y], [-w * .7, y - h * .7], [-w * .2, y - h], [w * .4, y - h * .9], [w, y - h * .2], [w * .8, y + 8], [-w * .8, y + 8]]), { fill: c, lw: 6 });

export function dish(kind, c, a, x, y, s = 1, t = 0, seed = 1) {
  push(); translate(x, y); scale(s);
  switch (kind) {
    case 'bowl': bowl(c, a, t, seed); break;
    case 'noodle': bowl(c, a, t, seed, true, true); break;
    case 'plate': plate(() => { heap(c); bits(5, 0, 0, 90, 24, a, 12, seed); }); break;
    case 'rice': plate(() => { shape(ell(-40, 10, 90, 50, 30), { fill: RICE, lw: 6 }); heap(c, 80, 50, 34); bits(4, 30, 10, 80, 20, LEAF, 12, seed); shape(spline([[-10, -40], [60, -50], [90, -20], [50, 0], [0, -6]]), { fill: '#ffffff', lw: 5 }); shape(ell(44, -28, 18, 14, 16), { fill: a, lw: 4 }); }); break;
    case 'khaoyam': plate(() => { shape(ell(-20, 6, 110, 56, 30), { fill: c, lw: 6 }); bits(8, -20, 0, 90, 36, a, 11, seed); bits(4, -20, 0, 80, 30, '#e8553a', 8, seed + 9); }); break;
    case 'dip':
      plate(() => {
        for (let i = 0; i < 5; i++) { push(); rotate(-1.2 + i * .6); shape(rr(70, -12, 90, 24, 10), { fill: i % 2 ? LEAF : a, lw: 5 }); pop(); }
        shape([...arc(0, 0, 70, 56, 0, Math.PI, 14), [-70, 0]], { fill: CLAY, lw: 6 }); shape(ell(0, 0, 70, 20, 24), { fill: c, lw: 6 }); bits(3, 0, 0, 40, 8, a, 7, seed);
      }); break;
    case 'crisp': plate(() => { for (let i = 0; i < 6; i++) { const px = -90 + (i % 3) * 80, py = -10 + Math.floor(i / 3) * 40; shape(spline([[px - 34, py], [px - 20, py - 30], [px + 26, py - 26], [px + 34, py + 6], [px, py + 18]]), { fill: c, lw: 5, shade: () => bits(3, px, py - 8, 18, 8, a, 5, seed + i) }); } }); break;
    case 'sausage': plate(() => { for (let i = 0; i < 3; i++) shape(noodle([-110 + i * 20, -20 + i * 22], [100 + i * 10, -30 + i * 24], -24, 40, 40), { fill: c, lw: 6, shade: () => fillOnly(rect(-140, -10 + i * 24, 280, 10), a, { boil: .3 }) }); }); break;
    case 'grill': plate(() => { for (let i = 0; i < 5; i++) shape(spline([[-120 + i * 46, 10], [-100 + i * 46, -40], [-72 + i * 46, -36], [-88 + i * 46, 16]]), { fill: c, lw: 5, shade: () => fillOnly(rect(-130 + i * 46, -46, 16, 70), a, { boil: .3 }) }); bits(4, 0, 20, 110, 10, LEAF, 10, seed); }); break;
    case 'mortar':
      shape(spline([[-150, -10], [150, -10], [110, 110], [-110, 110]]), { fill: CLAY, lw: 7, shade: () => fillOnly(rect(60, -20, 100, 140), CLAYS, { boil: .3 }) });
      shape(ell(0, -10, 150, 36, 40), { fill: CLAY, lw: 7 });
      shape(ell(0, -14, 128, 26, 40), { fill: c, lw: 5, shade: () => { for (let i = 0; i < 9; i++) stroke([[-110 + i * 26, -26], [-90 + i * 26, 0]], 4, { line: '#f6e7b0' }); } });
      shape(spline([[30, -50], [90, -70], [110, -40], [70, -20]]), { fill: a, lw: 5 });   // crab claw
      push(); translate(-60, -30); rotate(-.6); shape(rr(-18, -150, 36, 160, 16), { fill: '#c89a5a', lw: 6 }); pop(); break;
    case 'fish': plate(() => { shape(spline([[-130, 10], [-60, -40], [60, -36], [110, 0], [150, -40], [150, 40], [110, 10], [60, 40], [-60, 40]]), { fill: c, lw: 6, shade: () => { for (let i = 0; i < 4; i++) stroke(arc(-40 + i * 34, 0, 16, 30, -1, 1, 8), 4, { line: a }); } }); dot(-96, -4, 7); }); break;
    case 'patty': plate(() => { for (let i = 0; i < 3; i++) shape(ell(-80 + i * 80, 4 - (i % 2) * 20, 56, 36, 24), { fill: c, lw: 6, shade: () => bits(4, -80 + i * 80, -4, 36, 16, a, 6, seed + i) }); }); break;
    case 'skewer': plate(() => { for (let i = 0; i < 3; i++) { const yy = -30 + i * 26; stroke([[-160, yy + 10], [150, yy - 10]], 5, { line: '#c89a5a' }); for (let k = 0; k < 4; k++) shape(rr(-110 + k * 56, yy - 18 - k * 1.5, 48, 34, 10), { fill: c, lw: 5, shade: () => fillOnly(rect(-110 + k * 56, yy + 4, 48, 10), a, { boil: .3 }) }); } }); break;
    case 'crab': plate(() => { for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) stroke([[sx * 80, 0], [sx * 140, -20 + k * 24], [sx * 160, k * 24]], 6, { line: a }); shape(spline([[-110, 10], [-90, -50], [0, -70], [90, -50], [110, 10], [0, 30]]), { fill: c, lw: 7, shade: () => bits(5, 0, -20, 60, 20, a, 9, seed) }); }); break;
    case 'mango': plate(() => { shape(ell(-50, 4, 80, 46, 30), { fill: RICE, lw: 6 }); shape(spline([[10, 20], [40, -40], [140, -40], [130, 10], [60, 30]]), { fill: c, lw: 6, shade: () => { for (let i = 0; i < 4; i++) stroke([[40 + i * 24, -36], [50 + i * 24, 20]], 4, { line: '#f0a020' }); } }); stroke(quad([-110, -10], [-50, -40], [10, -6], 10), 7, { line: '#f6f0e0' }); }); break;
    case 'dessert': bowl(c, a, t, seed, false); bits(7, 0, 0, 100, 18, a, 14, seed + 5); break;
    case 'wrap': plate(() => { for (let i = 0; i < 2; i++) { const px = -60 + i * 120; shape(spline([[px - 56, 10], [px - 40, -46], [px + 40, -50], [px + 56, 6], [px, 24]]), { fill: c, lw: 6, shade: () => { fillOnly(rect(px - 60, -50, 40, 80), LEAFS, { boil: .3 }); for (let k = 0; k < 3; k++) stroke([[px - 50 + k * 30, -40], [px - 40 + k * 30, 14]], 4, { line: LEAFS }); } }); stroke([[px - 50, -14], [px + 50, -18]], 5, { line: a }); } }); break;
    case 'krok':
      shape(ell(0, 10, 170, 70, 40), { fill: '#3a3550', lw: 7 });
      for (let i = 0; i < 7; i++) { const px = -110 + (i % 4) * 74 + (i >= 4 ? 37 : 0), py = i >= 4 ? 34 : -6; shape(ell(px, py, 30, 16, 16), { fill: c, lw: 5, shade: () => bits(2, px, py, 12, 4, a, 5, seed + i) }); } break;
  }
  pop();
}
