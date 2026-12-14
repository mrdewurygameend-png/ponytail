// cover.html-style thumbnail: ?cover=1 renders it instead of the film (still.mjs <dir> 0 --q cover=1)
import { hash, TAU } from '/core/lib.js';
import { W, H, INK, g, frame, reset, shape, fillOnly, stroke, ell, rr, rect, dot } from './toon.js';
import { person } from './art.js';

const title = (s, y, size, fill, maxW = 940) => {
  g.font = `700 ${size}px Mitr`; while (g.measureText(s).width > maxW) g.font = `700 ${size -= 6}px Mitr`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * .2; g.strokeStyle = INK; g.strokeText(s, 546, y + size * .05); g.strokeText(s, 540, y);
  g.fillStyle = fill; g.fillText(s, 540, y);
};
export function cover() {
  frame(0); reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  ['#10104a', '#16165a', '#1c1c6a', '#26267a', '#2a2a80'].forEach((c, i) => fillOnly(rect(0, i * 400, W, 402), c, { boil: 0 }));
  for (let i = 0; i < 70; i++) dot(hash(i) * W, hash(i + 99) * 1000, 2 + hash(i + 7) * 2, '#fff');
  shape(ell(880, 120, 88, 88, 36), { fill: '#fff0b8', lw: 8 });
  fillOnly([[480, 0], [600, 0], [1000, 1720], [80, 1720]], 'rgba(159,196,255,.22)', { boil: 0 });
  [[0, 1180, 100, 520], [230, 1130, 120, 570], [360, 1200, 110, 500], [700, 1210, 110, 490], [820, 1160, 120, 540], [960, 1230, 130, 470]].forEach(([x, y, w, h]) => fillOnly(rect(x, y, w, h), '#2a2a6a', { boil: 0 }));
  fillOnly(rect(0, 1690, W, 240), '#1a1a3a', { boil: 0 });
  const zs = [[120, 1700, .82, -1], [300, 1730, .8, -1], [780, 1730, .8, 1], [955, 1700, .82, 1]];
  zs.forEach(([x]) => fillOnly(ell(x, 1560, 150, 190, 30), 'rgba(80,220,210,.3)', { boil: 0 }));
  zs.forEach(([x, y, s, f], i) => person({ kind: 'zombie', x, y, s, flip: f, lid: .1, look: [f, .2], mouth: { o: 0, w: 1, sm: -.3 }, jit: 0,
    armR: { h: [40, 40], bend: 20, fist: true }, armL: { h: [-40, 40], bend: -20, fist: true }, tie: i === 1 }));
  person({ kind: 'hero', x: 540, y: 1745, s: 1.3, lid: .45, look: [0, 0], mouth: { o: 0, w: 1.2, sm: 1 }, tilt: -.03, brow: [.3, -.3],
    armR: { h: [70, -200], bend: -20, fist: true }, armL: { h: [-26, 150], bend: -14 } });
  title('กฎ 4 ข้อเมื่อ', 245, 140, '#fff'); title('ซอมบี้', 485, 300, '#ffe14d', 760); title('เริ่มมีสมอง', 705, 210, '#ffe14d');
  shape(rr(70, 1480, 230, 84, 26), { fill: '#ff8a2a', lw: 8 }); g.font = '700 64px Mitr'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('EP.2', 185, 1524);
  g.font = '700 70px Mitr'; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText('รอดแบบมีสไตล์ ใน 40 วินาที!', 540, 1830); g.fillStyle = '#fff'; g.fillText('รอดแบบมีสไตล์ ใน 40 วินาที!', 540, 1830);
}
