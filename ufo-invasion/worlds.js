// worlds.js: one background function per world. World space 1080x1920; the camera is set by the caller.
import { clamp, lerp, hash, seg, ss, TAU } from '/core/lib.js';
import { W, H, INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, quad, dot, text, bands, screenRect, tx } from './toon.js';
import { PAL, bot } from './chars.js';

const X0 = -500, X1 = 1580;   // draw wider than the frame: the camera can pull out and shake

// a flying saucer; colours per world
export function ufo(x, y, s, t, c, { tilt = 0, screen = null } = {}) {
  push(); translate(x, y + Math.sin(t * 2.1) * 10 * s); rotate(tilt + Math.sin(t * 1.3) * .03); scale(s);
  shape(spline([[-70, -30], [-60, -100], [0, -130], [60, -100], [70, -30]]), { fill: c.dome, lw: 7, shade: () => fillOnly(ell(-22, -86, 14, 28, 12), 'rgba(255,255,255,.6)', { boil: .2 }) });
  shape(spline([[-280, 6], [-200, -36], [0, -52], [200, -36], [280, 6], [200, 52], [0, 70], [-200, 52]]), { fill: c.body, lw: 8, shade: () => { fillOnly(rect(-300, 14, 600, 60), c.bodyS, { boil: .3 }); } });
  for (let i = -3; i <= 3; i++) dot(i * 70, 14 + Math.abs(i) * 3 * -.4, 11, (Math.floor(t * 3) + i) % 2 ? c.light : c.light2);
  if (screen) { shape(rr(-72, 30, 144, 100, 14), { fill: '#2a2230', lw: 6 }); screen(); }
  pop();
}
const sticky = (x, y, a, col, t, i) => { push(); translate(x, y); rotate(a + Math.sin(t * 1.7 + i) * .012); shape(rect(-36, -36, 72, 72), { fill: col, lw: 4 }); stroke([[-22, -14], [18, -14]], 3); stroke([[-22, 2], [8, 2]], 3); pop(); };

// HOME: mode 'night' (beam sweeping over the window) or 'beige' (suspiciously normal). inWindow(): extra drawing clipped to the glass
export function home(t, mode, { inWindow = null, alarm = 0 } = {}) {
  const N = mode === 'night';
  const c = N ? { ceil: '#364156', wall: '#55647b', wall2: '#4a586e', desk: '#2b3547', pipe: '#2b3447', pipeHi: '#47556d', rim: '#8396ad', sky: '#19213f', sn: ['#e9d58f', '#d9a8e0', '#9fdc9f', '#f0a8b8'], scr: '#efe6c8', book: ['#8a5a3c', '#b8863f', '#5d6e8f'] }
    : { ceil: '#cdb892', wall: '#dcc9a6', wall2: '#cfba96', desk: '#a98e68', pipe: '#bba684', pipeHi: '#d9c6a3', rim: '#a99472', sky: '#cdd6df', sn: ['#e8dcc0', '#e8dcc0', '#e8dcc0', '#e8dcc0'], scr: '#efe6c8', book: ['#a98e68', '#b9a27c', '#9b8660'] };
  fillOnly(rect(X0, -400, X1 - X0, 880), c.ceil, { boil: 0 });
  fillOnly(rect(X0, 470, X1 - X0, 1100), c.wall, { boil: 0 });
  fillOnly(rect(X0, 1180, X1 - X0, 500), c.wall2, { boil: 0 });
  stroke([[X0, 470], [X1, 470]], 6);
  for (const [y, w] of [[250, 38], [350, 26]]) { shape(rect(X0, y, X1 - X0, w), { fill: c.pipe, lw: 6, shade: () => fillOnly(rect(X0, y, X1 - X0, w * .35), c.pipeHi, { boil: .3 }) }); for (let x = -300; x < 1500; x += 260) stroke([[x, y - 4], [x, y + w + 4]], 7); }
  stroke(spline([[-100, 110], [260, 190], [620, 150], [980, 230], [1300, 170]], false), 7, { line: N ? '#1d2230' : '#8f7b5a' });
  for (let i = 0; i < 6; i++) stroke([[600 + i * 62, 150 + i * 6], [600 + i * 62 + (i % 2 ? 14 : -14), 330]], 5, { line: N ? '#1d2230' : '#8f7b5a' });
  // porthole window
  const win = rr(40, 640, 440, 440, 130);
  shape(win, { fill: c.sky, lw: 9, line: INK, shade: () => {
    if (N) { for (let i = 0; i < 20; i++) dot(60 + hash(i * 2.3) * 420, 660 + hash(i * 4.1) * 260, 2 + hash(i) * 2, '#cfd8f0'); fillOnly(rect(0, 950, 600, 200), '#0d1226', { boil: 0 }); }
    if (inWindow) inWindow();
  } });
  shape(rr(22, 622, 476, 476, 150), { line: c.rim, lw: 22, stroke: true });
  shape(rr(40, 640, 440, 440, 130), { line: INK, lw: 7, stroke: true });
  // shelf (right) with books
  fillOnly(rect(700, 820, 420, 22), c.rim, { boil: 0 }); stroke([[700, 820], [1120, 820]], 7); stroke([[760, 842], [720, 930]], 7); stroke([[1060, 842], [1100, 930]], 7);
  c.book.forEach((col, i) => shape(rect(1000 + i * 30, 700 + i * 8, 26, 120 - i * 8), { fill: col, lw: 5 }));
  // sticky notes
  [[620, 700, -.1], [610, 800, .08], [330, 520, .05], [490, 560, -.07], [800, 640, .1], [1010, 960, -.06]].forEach(([x, y, a], i) => sticky(x, y, a, c.sn[i % 4], t, i));
  // desk + monitor (bottom left)
  shape(rect(X0, 1500, X1 - X0, 700), { fill: c.desk, lw: 7 });
  push(); translate(190, 1500);
  shape(rr(-170, -300, 340, 250, 16), { fill: '#2a2f3d', lw: 7 }); shape(rr(-150, -280, 300, 210, 8), { fill: c.scr, lw: 5 });
  for (let i = 0; i < 5; i++) stroke([[-130, -250 + i * 34], [-130 + 60 + hash(i * 3.7) * 160, -250 + i * 34]], 6, { line: '#8a8368' });
  shape(rect(-30, -50, 60, 50), { fill: '#2a2f3d', lw: 6 }); pop();
  if (alarm) screenRect(`rgba(255,70,70,${.1 * alarm})`);
}

const sky = (c, t) => { bands(c.sky, -400, 1500, X0, X1); };
function skyline(c, y, t) {
  const bs = [[-80, 200, 420], [100, 150, 560], [240, 220, 380], [440, 140, 640], [560, 240, 440], [780, 170, 520], [930, 230, 400], [1120, 180, 600]];
  bs.forEach(([x, w, h], i) => shape(rect(x, y - h, w, h + 400), { fill: c.bld, lw: 6, shade: () => { for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) if (hash(i * 9 + k * 3 + j) > .55) fillOnly(rect(x + 20 + j * 48, y - h + 30 + k * 70, 24, 32), c.win, { boil: .2 }); } }));
}
// W1: hot orange, the fight
export function world1(t) {
  const c = { sky: ['#ff6a3a', '#ff8a45', '#ffa957', '#ffc772'], bld: '#7a2f1e', win: '#ffe08a', gr: '#5a2418' };
  sky(c, t); skyline(c, 1480, t);
  shape(rect(X0, 1480, X1 - X0, 700), { fill: c.gr, lw: 7 });
  for (let i = 0; i < 5; i++) { const x = 100 + i * 230; stroke(spline([[x, 1480], [x + 20 * Math.sin(t * 3 + i), 1380], [x - 10, 1300]], false), 9, { line: '#ffe08a' }); }
  ufo(810, 560, 1.25, t, { dome: '#ffd9c0', body: '#3b2150', bodyS: '#2a173a', light: '#ffe08a', light2: '#ff4a7a' }, { tilt: .05 });
  for (let i = 0; i < 4; i++) { const u = (t * .5 + i * .25) % 1; stroke([[560 + i * 150, 760], [540 + i * 160 + Math.sin(u * 6) * 10, 760 + 700 * u]], 6, { line: 'rgba(255,224,138,.55)' }); }
}
// W2: ultraviolet and gold, the hiding
export function world2(t, beam = 1) {
  const c = { sky: ['#2a1558', '#3a1f78', '#4b2a98', '#5e38b4'] };
  sky(c, t);
  for (let i = 0; i < 26; i++) { const x = hash(i * 2.9) * 1080, y = hash(i * 5.3) * 1100; push(); translate(x, y); rotate(t * .4 + i); fillOnly([[0, -9], [3, -3], [9, 0], [3, 3], [0, 9], [-3, 3], [-9, 0], [-3, -3]], '#ffd95a', { boil: 0 }); pop(); }
  shape(rect(X0, 1480, X1 - X0, 700), { fill: '#1c0f3a', lw: 7 });
  ufo(250, 330, 1, t, { dome: '#e8dcff', body: '#7a55c8', bodyS: '#5a3da0', light: '#ffd95a', light2: '#ffffff' }, { tilt: -.04 });
  if (beam) { const sw = Math.sin(t * 1.6) * 420 * (1 - beam * 0), bx = 540 + sw; fillOnly([[220, 420], [280, 420], [bx + 200, 1500], [bx - 200, 1500]], `rgba(255,217,90,${.28 * beam})`, { boil: .3 }); }
}
// W3: mint and coral, the negotiation
export function world3(t, x = 800, y = 560, screen = null, tilt = 0) {
  const c = { sky: ['#7ee0c3', '#98ead0', '#b4f1dd', '#cdf7ea'] };
  sky(c, t);
  for (const [cx, cy, s] of [[200, 360, 1], [760, 220, .8], [940, 1000, 1.1]]) { push(); translate(cx + Math.sin(t * .4 + cx) * 20, cy); scale(s); shape(spline([[-110, 0], [-80, -50], [-20, -60], [30, -30], [90, -34], [120, 10]]), { fill: '#f2fff9', lw: 6 }); pop(); }
  shape(rect(X0, 1480, X1 - X0, 700), { fill: '#4fb89a', lw: 7 });
  for (let i = 0; i < 6; i++) { const fx = 80 + i * 190; stroke([[fx, 1480], [fx + 4, 1430]], 5); dot(fx + 4, 1420, 12, '#ff7f7f'); }
  ufo(x, y, 1.4, t, { dome: '#fff3e0', body: '#ff7f7f', bodyS: '#e45f6a', light: '#fff3e0', light2: '#7ee0c3' }, { screen, tilt });
}
