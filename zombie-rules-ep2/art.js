// people: one rig, three kinds (hero: centre-parted hair + round glasses + black hoodie; mate; zombie)
import { push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, spline, rr, rect, noodle, dot } from './toon.js';
import { eye, mouth, hand, sweat } from './face.js';

const K = {
  hero: { skin: '#f2c9a0', skinS: '#d9a57c', top: '#3a3852', topS: '#27263d', pants: '#2a3350', pantsS: '#1d2540', shoe: '#f4f1ea', sleeve: '#3a3852' },
  mate: { skin: '#b57a52', skinS: '#8f5c3a', top: '#ffd23f', topS: '#e0aa1a', pants: '#4a7f6e', pantsS: '#365f52', shoe: '#e8392b', sleeve: '#ffd23f' },
  zombie: { skin: '#a5c28f', skinS: '#7f9f6c', top: '#7a8fb8', topS: '#5b6f96', pants: '#6a5a4a', pantsS: '#4a3d30', shoe: '#3a3340', sleeve: '#a5c28f' },
};
const TORSO = {
  hero: [[-72, -398], [0, -408], [72, -398], [94, -330], [88, -200], [0, -186], [-88, -200], [-94, -330]],
  mate: [[-62, -398], [0, -406], [62, -398], [112, -290], [118, -200], [0, -186], [-118, -200], [-112, -290]],
  zombie: [[-66, -398], [0, -404], [66, -398], [86, -330], [78, -204], [20, -190], [-10, -200], [-40, -188], [-78, -204], [-86, -330]],
};
const mir = pts => pts.map(([x, y]) => [-x, y]);

// P: x,y feet · s scale · flip ±1 · kind · sq squash · tilt head · lean body · legs [[dx,dy],[dx,dy]] · armR/armL {h:[dx,dy] from shoulder, bend}
//    mouth {o,w,sm} · lid · look [x,y] · blink · brow [left,right] tilt · sweat · sit · tie · glow · holdR/holdL fn(x,y)
export function person(P) {
  const k = K[P.kind], z = P.kind === 'zombie', hero = P.kind === 'hero', mate = P.kind === 'mate';
  const legs = P.legs || [[0, 0], [0, 0]], m = P.mouth || { o: 0, w: 1, sm: 0 };
  push(); translate(P.x, P.y); scale((P.s ?? 1) * (P.flip ?? 1), (P.s ?? 1) * (P.sq ?? 1)); rotate(P.lean || 0);
  if (!P.sit) [-1, 1].forEach((i, n) => {
    const hip = [i * 32, -205], ft = [i * 40 + legs[n][0], -12 + legs[n][1]];
    shape(noodle(hip, ft, 0, 48, 42), { fill: k.pants, lw: 7 });
    shape(ell(ft[0] + 10, ft[1] + 2, 40, 18, 22), { fill: k.shoe, lw: 7 });
  });
  shape(spline(TORSO[P.kind], true, 6), { fill: k.top, lw: 7, shade: () => fillOnly(rect(20, -420, 120, 260), k.topS, { boil: .3 }) });
  if (hero) {   // kangaroo pocket + drawstrings
    shape(rr(-58, -282, 116, 60, 16), { fill: k.topS, lw: 6 });
    stroke([[-14, -392], [-20, -300]], 6, { line: '#fff' }); stroke([[14, -392], [20, -306]], 6, { line: '#fff' });
    dot(-20, -296, 7, '#fff'); dot(20, -302, 7, '#fff');
  }
  if (P.tie) { shape(spline([[-10, -396], [10, -396], [17, -310], [0, -278], [-17, -310]], true, 4), { fill: '#ff5fa2', lw: 6 }); shape(ell(0, -394, 13, 10, 12), { fill: '#e03c86', lw: 5 }); shape(rr(30, -350, 34, 22, 4), { fill: '#fff', lw: 4 }); }
  // arms
  const arm = (a, sx, hold) => {
    const s = [sx * 80, -372], h = [s[0] + a.h[0], s[1] + a.h[1]];
    shape(noodle(s, h, a.bend || 0, 38, 32), { fill: k.sleeve, lw: 7 });
    hand(h[0], h[1], Math.atan2(a.h[1], a.h[0]) - Math.PI / 2, 22, k.skin, { fist: a.fist });
    if (hold) { push(); translate(h[0], h[1]); hold(h[0], h[1]); pop(); }
  };
  const aR = P.armR || { h: [22, 150], bend: 14 }, aL = P.armL || { h: [-22, 150], bend: -14 };
  arm(aL, -1, P.holdL); arm(aR, 1, P.holdR);
  // head (pivots at the neck)
  push(); translate(0, -392); rotate(P.tilt || 0); translate(0, 392);
  if (hero) shape(ell(0, -396, 108, 50, 24), { fill: k.top, lw: 7 });        // hood behind the neck
  for (const sx of [-1, 1]) shape(ell(sx * 98, -466, 18, 28, 14), { fill: k.skin, lw: 6 });
  shape(ell(0, -470, 100, 110, 36), { fill: k.skin, lw: 7, shade: () => fillOnly(ell(70, -450, 50, 120, 20), k.skinS, { boil: .3 }) });
  const ly = hero ? -468 : -470, lid = P.lid ?? .15, look = P.look || [0, 0], jit = P.jit || 0;
  const eyes = z ? [[-40, ly, 30, 38], [40, ly + 4, 22, 28]] : [[-40, ly, hero ? 29 : 27, hero ? 34 : 31], [40, ly, hero ? 29 : 27, hero ? 34 : 31]];
  eyes.forEach(([x, y, rx, ry]) => {
    if (P.glow) { shape(ell(x, y, rx + 22, ry + 22, 24), { fill: 'rgba(125,255,155,.45)', lw: 0, line: null }); }
    eye(x, y, rx, ry, { lid, look: z ? [look[0], look[1] + .3] : look, pupil: z ? 6 : 4.5, skin: k.skin, closed: P.blink, jitter: jit, lw: 6 });
    if (P.glow) fillOnly(ell(x, y, rx * .9, ry * .9, 20), 'rgba(160,255,185,.85)', { boil: .2 });
  });
  const b = P.brow || [0, 0], by = P.browY || 0;
  eyes.forEach(([x, y, rx, ry], n) => { const a = b[n] * 14, d = n ? 1 : -1; stroke([[x - rx * .95, y - ry - 14 + by + a * d], [x + rx * .95, y - ry - 14 + by - a * d]], 9, { line: hero ? '#17141f' : undefined }); });
  stroke([[2, -445], [12, -428], [-2, -424]], 5);
  mouth(0, -392, hero ? 66 : 74, { o: m.o, w: m.w, sm: m.sm, lw: 6, teeth: true });
  if (z) { stroke([[-30, -414], [-24, -398]], 4); stroke([[44, -420], [38, -402]], 4); }       // stitches
  if (hero) {   // centre-parted hair
    const L = [[-3, -574], [-56, -572], [-102, -536], [-111, -468], [-94, -442], [-84, -494], [-52, -526], [-4, -532]];
    shape(spline(L, true, 5), { fill: '#2b2233', lw: 7 }); shape(spline(mir(L), true, 5), { fill: '#2b2233', lw: 7 });
    stroke([[-70, -552], [-40, -556]], 6, { line: '#5a4a72' }); stroke([[70, -552], [40, -556]], 6, { line: '#5a4a72' });
    for (const sx of [-1, 1]) shape(ell(sx * 42, ly, 41, 43, 28), { fill: 'rgba(210,240,255,.28)', lw: 8, line: '#5a3a2a' });   // round glasses
    stroke([[-2, ly - 4], [2, ly - 4]], 7, { line: '#5a3a2a' }); stroke([[-83, ly - 6], [-102, ly - 12]], 6, { line: '#5a3a2a' }); stroke([[83, ly - 6], [102, ly - 12]], 6, { line: '#5a3a2a' });
  } else if (mate) {   // beanie with an antenna
    shape(spline([[-104, -500], [-82, -560], [0, -588], [82, -560], [104, -500], [60, -522], [0, -528], [-60, -522]], true, 5), { fill: '#2a9d8f', lw: 7 });
    shape(rr(-106, -528, 212, 34, 14), { fill: '#1f7a6f', lw: 7 });
    stroke([[0, -588], [12, -660]], 6); dot(13, -664, 11, '#e8392b'); shape(ell(13, -664, 12, 12, 12), { fill: '#e8392b', lw: 5 });
  } else for (const [x, a] of [[-30, -.4], [0, 0], [32, .4]]) stroke([[x, -574], [x + a * 40, -622]], 8, { line: '#4a3d30' });   // zombie tuft
  if (P.sweat) sweat(98, -540, 1.1);
  pop();
  pop();
}
