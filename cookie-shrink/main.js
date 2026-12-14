// Cookie Shrink — Sci-Fi Sitcom Toon, 1080×1920. One room, one sliding camera, four eras; the cream vanishes.
import { clamp, lerp, seg, ss, eio, eo, back, hash, track, TAU } from '/core/lib.js';
import * as T from './toon.js';
const { shape, fillOnly, stroke, ell, rr, rect, spline, noodle, arc, dot, push, pop, translate, rotate, scale, text, INK } = T;

const W = 1080, H = 1920;
const cv = document.getElementById('c'); T.init(cv);
const [STORY, LIPS, DUR, CUES] = await Promise.all(['story.json', 'voices/lips.json', 'voices/dur.json', 'cues.json'].map(f => fetch(f).then(r => r.json())));
await Promise.all(['700 58px Mitr', '400 150px "Titan One"', '400 40px VT323'].map(f => document.fonts.load(f, 'ไส้กขฟ0123456789KOOKIE')));
const ERA_T = STORY.eras.map(e => e.t), YEARS = STORY.eras.map(e => e.year);
const END = STORY.end;

// —— palettes: one per era; line colour and eye white never change ——
const PAL = [
  { wall: '#2f5d6b', plank: '#27505d', sky: '#1c2b5a', hud: '#ffa53a', bulb: '#ffd75e', wood: '#c98a54', wood2: '#a9693a', beam: '#7a4e34' },
  { wall: '#3d4c87', plank: '#34427a', sky: '#2b1f5c', hud: '#a6e05a', bulb: '#ffd75e', wood: '#c98a54', wood2: '#a9693a', beam: '#6d4a3a' },
  { wall: '#552d70', plank: '#4a2763', sky: '#120d2a', hud: '#ff5fb0', bulb: '#ff8fd0', wood: '#b9805a', wood2: '#94603c', beam: '#5e3a40' },
  { wall: '#a39a89', plank: '#958c7b', sky: '#c9c4b6', hud: '#dfe3e3', bulb: '#d3cdc1', wood: '#b2a28d', wood2: '#988a77', beam: '#8a7f70' },
];
const SKIN = '#f4c9a0', SKIN2 = '#e0a97e', HAIR = '#3b2a22', HAIR2 = '#2a1d17', HOOD = '#4b5aa0', HOOD2 = '#3b4887', TEAL = '#2fc2b0';
const CYAN = '#3fe3ea';   // the robot's glow: the only glowing colour in the film
const CK = '#2a1f26', CK2 = '#1a1218', CREAM = '#fff7e6', CREAM2 = '#efe0c4';
const CREAM_H = [44, 17, 5, 0];

// —— 12 fps acting time, 24 fps camera ——
const step12 = t => Math.floor(t * 12 + 1e-6) / 12;
const eraAt = t => ERA_T.filter(x => t >= x).length - 1;

// —— camera: world → screen through one function ——
const camK = track([
  [0, [640, 990, 1.1]], [7.3, [810, 985, 1.1]],
  [7.6, [812, 984, 1.12]], [15.3, [880, 930, 1.45]],
  [15.6, [880, 935, 1.45]], [17.2, [790, 1075, 1.72]], [23.3, [800, 1090, 1.78]],
  [23.6, [860, 1030, 1.6]], [25.2, [820, 1010, 1.42]], [30, [800, 905, 1.3]],
]);
function cam(t) {
  const [cx, cy, z] = camK(t); let sx = 0, sy = 0;
  const shk = t >= 28.85 && t < END ? 16 * (1 - seg(t, 28.85, END) * .5) : 0;
  if (shk) { const f = Math.floor(t * 24); sx = (hash(f) * 2 - 1) * shk; sy = (hash(f + 77) * 2 - 1) * shk; }
  return { cx, cy, z, sx, sy };
}
function applyCam(c) { T.reset(); translate(W / 2 + c.sx, H / 2 + c.sy); scale(c.z); translate(-c.cx, -c.cy); }
const toScreen = (c, x, y) => [(x - c.cx) * c.z + W / 2 + c.sx, (y - c.cy) * c.z + H / 2 + c.sy];

// —— acting tracks (world coords) ——
const handA = track([   // the boy's right hand (screen left): cookies, pack
  [0, [470, 1290]], [1.1, [470, 1290]], [1.5, [500, 1262]], [2.2, [600, 1010]], [4.6, [612, 1000]], [4.95, [728, 905]], [5.25, [728, 910]], [5.7, [615, 1035]], [7.3, [600, 1055]],
  [7.9, [520, 1262]], [8.85, [520, 1258]], [9.4, [650, 990]], [12.6, [652, 985]], [12.95, [728, 905]], [13.2, [728, 910]], [13.7, [640, 1030]], [15.3, [640, 1040]],
  [15.9, [700, 1172]], [23.2, [700, 1172]],
  [23.9, [682, 1190]], [24.6, [682, 1184]], [24.85, [660, 1160]], [28.4, [662, 1160]], [28.75, [585, 860]], [30, [585, 860]],
]);
const handB = track([
  [0, [1010, 1282]], [23.6, [1010, 1282]], [23.95, [878, 1190]], [24.6, [878, 1184]], [24.85, [900, 1160]], [28.4, [898, 1160]], [28.75, [1015, 860]], [30, [1015, 860]],
]);
// head: tilt, bobY, lookX, lookY, pupil, browRaise, browKnit, smile, mouthOpen, mouthWide
const headK = track([
  [0, [0, 0, -.3, .5, 9, .2, 0, .5, 0, 1]], [1.6, [0, 0, -.35, .5, 9, .2, 0, .5, 0, 1]],
  [2.2, [.05, 0, -.5, .1, 9, .6, 0, .9, 0, 1.1]], [4.5, [.05, 0, -.5, .1, 9, .6, 0, .9, .05, 1.1]],
  [4.85, [0, -6, 0, 0, 9, .7, 0, .9, .95, 1.15]], [5.0, [0, 0, 0, 0, 9, .5, 0, .9, 0, 1]],
  [6.9, [0, 0, 0, 0, 9, .5, 0, .9, 0, 1]], [7.3, [0, 0, -.2, .3, 9, .3, 0, .7, 0, 1]],
  [7.9, [0, 0, -.4, .5, 9, .2, 0, .4, 0, 1]], [9.3, [0, 0, -.5, .1, 9, .1, 0, .2, 0, 1]],
  [9.8, [.1, 0, -.5, .1, 8, -.3, .9, -.2, 0, .9]], [12.6, [.1, 0, -.5, .1, 8, -.3, .9, -.2, 0, .9]],
  [12.9, [.05, 0, 0, 0, 8, -.2, .6, -.1, .45, .9]], [13.15, [0, 0, 0, 0, 8, -.1, -.5, -.35, 0, .85]], [15.2, [0, 0, 0, 0, 8, -.1, -.5, -.35, 0, .85]],
  [15.8, [0, 15, -.2, .8, 7, .5, 0, -.2, .1, .9]], [17.5, [-.08, 20, -.25, .9, 6, .9, 0, -.3, .2, .9]],
  [21.4, [-.08, 20, -.25, .9, 6, .9, 0, -.3, .2, .9]], [21.6, [-.08, 18, 0, 0, 5, 1, 0, -.5, .3, 1]], [23.2, [-.08, 18, 0, 0, 5, 1, 0, -.5, .3, 1]],
  [23.6, [0, 0, -.2, .6, 9, .3, 0, .1, 0, 1]], [24.5, [0, 0, -.2, .6, 7, -.4, .6, 0, .15, 1.1]],
  [24.9, [0, 6, -.15, .8, 8, .4, 0, .1, 0, 1]], [25.8, [0, 10, -.1, .95, 6, .6, 0, -.1, .05, 1]],
  [26.25, [0, 0, 0, 0, 4, 1, 0, -.6, .4, 1.1]], [28.6, [0, 0, 0, 0, 4, 1, 0, -.6, .4, 1.1]],
  [28.85, [0, -12, 0, -.2, 4, 1.25, 0, -.8, 1, 1.4]], [30, [0, -12, 0, -.2, 4, 1.25, 0, -.8, 1, 1.4]],
]);
// robot: x, y, head tilt, arm up
const robotK = track([
  [0, [1190, 720, 0, 0]], [5.55, [1190, 720, 0, 0]], [5.85, [1190, 700, .12, 1]], [7.0, [1190, 700, .12, 1]], [7.4, [1185, 720, 0, 0]],
  [15.6, [1180, 720, 0, 0]], [17.4, [935, 1000, .35, 0]], [23.2, [935, 1000, .35, 0]],
  [23.7, [1160, 760, 0, 0]], [24.9, [1160, 760, 0, 0]], [25.45, [965, 955, .25, 0]], [30, [965, 955, .25, 0]],
]);
const robotEyes = t => t >= 25.75 ? 'shock' : t >= 17.6 && t < 23.4 ? 'confused' : (t >= 5.8 && t < 7.3) ? 'happy' : 'open';

// boy mouth openness from the voice envelopes
function lip(t) {
  let o = 0;
  for (const v of STORY.vo) {
    if (v.who !== 'boy') continue;
    const k = Math.floor((t - v.t) * 24); const a = LIPS[v.id];
    if (k >= 0 && k < a.length) o = Math.max(o, a[k] * (v.id === 's1' ? 1.8 : 1));
  }
  return o;
}

// —— props ——
function cookie(x, y, rot, cream, bite, sc = 1) {
  push(); translate(x, y); rotate(rot); scale(sc);
  const w = 170, wh = 30, hc = cream;
  const draw = () => {
    shape(rr(-w / 2, hc / 2, w, wh, 13), { fill: CK, shade: () => fillOnly(rect(-w / 2, hc / 2 + wh * .62, w, wh), CK2, { boil: 0 }) });
    if (hc >= 10) {
      const pts = spline([[-w / 2 + 6, -hc / 2], [0, -hc / 2 - 2], [w / 2 - 6, -hc / 2], [w / 2 + 9, 0], [w / 2 - 6, hc / 2], [0, hc / 2 + 2], [-w / 2 + 6, hc / 2], [-w / 2 - 9, 0]], true, 6);
      shape(pts, { fill: CREAM, shade: () => fillOnly(rect(-w, hc * .2, w * 2, hc), CREAM2, { boil: 0 }) });
    } else if (hc > 0) fillOnly(rect(-w / 2 + 6, -hc / 2 - 1, w - 12, hc + 2), CREAM, { boil: 0 });
    shape(rr(-w / 2, -hc / 2 - wh, w, wh, 13), { fill: CK, shade: () => fillOnly(rect(-w / 2, -hc / 2 - wh * .38, w, wh), CK2, { boil: 0 }) });
    for (let k = 0; k < 7; k++) { const px = -w / 2 + 20 + k * 22; dot(px, -hc / 2 - wh * .55, 3.2, '#4a3a42'); dot(px + 8, hc / 2 + wh * .45, 3.2, '#4a3a42'); }
  };
  if (!bite) { draw(); pop(); return; }
  // bite: a hole clipped out of the cookie, its edge inked
  const bx = w / 2 - 12, by = -hc / 2 - wh + 8, br = 46;
  const [sx, sy] = T.tx(bx, by), sr = br * T.zoom(), g = T.g;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const hole = new Path2D(); hole.rect(-9999, -9999, 30000, 30000); hole.moveTo(sx + sr, sy); hole.arc(sx, sy, sr, 0, TAU, true);
  g.clip(hole); draw(); g.restore();
  const body = rr(-w / 2, -hc / 2 - wh, w, hc + 2 * wh, 13).map(p => T.tx(p[0], p[1]));
  const bp = new Path2D(); bp.moveTo(...body[0]); body.forEach(p => bp.lineTo(...p)); bp.closePath();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clip(bp);
  stroke(arc(bx, by, br, br, 0, TAU, 40), 6); g.restore();
  pop();
}

function pack(x, y, rot, o = {}) {
  push(); translate(x, y); rotate(rot); scale(o.sc ?? 1);
  const w = 200, h = 250;
  const crimp = (y0) => { const p = []; for (let k = 0; k <= 10; k++) p.push([-w / 2 + k * w / 10, y0 + (k % 2 ? -8 : 0)]); return p; };
  // bottom crimp
  shape([...crimp(h / 2 + 18).map(([a, b]) => [a, b + 4]), [w / 2, h / 2 - 2], [-w / 2, h / 2 - 2]], { fill: '#6f86d6' });
  if (!o.torn) shape([...crimp(-h / 2 - 22), [w / 2, -h / 2 + 2], [-w / 2, -h / 2 + 2]], { fill: '#6f86d6' });
  const top = o.torn ? Array.from({ length: 13 }, (_, k) => [w / 2 - k * w / 12, -h / 2 + (k % 2 ? 10 : -4)]) : [[w / 2, -h / 2], [-w / 2, -h / 2]];
  shape([[-w / 2, h / 2], [w / 2, h / 2], ...top], { fill: '#2b3f86', shade: () => fillOnly(rect(w / 2 - 46, -h, 60, h * 2), '#22336f', { boil: 0 }) });
  if (o.torn) shape(ell(0, -h / 2 + 2, w / 2 - 14, 16), { fill: '#0d1330', lw: 5 });
  fillOnly(rect(-w / 2 + 6, -30, w - 12, 18), '#ffd23f', { boil: 0 });
  text('KOOKIE', 0, -66, { font: '400 46px "Titan One"', fill: '#ffd23f', outlineW: 9 });
  text('-9-', 0, 50, { font: '400 40px "Titan One"', fill: '#fff7e6', outlineW: 8 });
  shape(ell(0, 100, 34, 10), { fill: CREAM, lw: 4 }); shape(rr(-36, 76, 72, 18, 8), { fill: CK, lw: 4 });
  pop();
}

function hand(x, y, flip = 1, mode = 'rest') {
  push(); translate(x, y); scale(flip, 1);
  shape(ell(0, 0, 44, 40), { fill: SKIN, shade: () => fillOnly(ell(14, 16, 40, 34), SKIN2, { boil: 0 }) });
  if (mode === 'rest') { stroke([[-6, -14], [8, 2]], 4); stroke([[-14, 0], [0, 16]], 4); }
  if (mode === 'up') { stroke([[-20, -18], [-20, 6]], 4); stroke([[0, -24], [0, 4]], 4); stroke([[20, -18], [20, 6]], 4); }
  pop();
}
const thumb = (x, y, rot = 0) => { push(); translate(x, y); rotate(rot); shape(ell(0, 0, 18, 26), { fill: SKIN, lw: 6 }); pop(); };

// —— the boy ——
function boy(t, e) {
  const [tilt, bobY, lx, ly, pupil, brR, brK, smile, mOpen0, wide] = headK(t);
  let jx = 0, jy = 0;
  const panic = t >= 21.6 && t < 23.3 ? 4 : t >= 26.25 && t < END ? 6 : 0;
  if (panic) { const f = Math.floor(t * 12); jx = (hash(f * 3.1) * 2 - 1) * panic; jy = (hash(f * 5.7) * 2 - 1) * panic; }
  const breathe = Math.sin(t * TAU * .35) * 3;
  // torso
  push(); translate(jx * .5, breathe * .5);
  shape(spline([[505, 1340], [520, 1150], [600, 1030], [800, 995], [1000, 1030], [1080, 1150], [1095, 1340]], true, 8),
    { fill: HOOD, shade: () => fillOnly(spline([[860, 1000], [1000, 1030], [1080, 1150], [1095, 1340], [900, 1340]], true, 6), HOOD2, { boil: 0 }) });
  shape(rr(758, 930, 84, 90, 20), { fill: SKIN, shade: () => fillOnly(rect(740, 930, 120, 40), SKIN2, { boil: 0 }) });
  shape(spline([[700, 1012], [800, 1040], [900, 1012], [880, 1000], [800, 1018], [720, 1000]], true, 6), { fill: HOOD2 });
  stroke([[770, 1030], [760, 1120]], 6, { line: TEAL }); stroke([[830, 1030], [842, 1120]], 6, { line: TEAL });
  shape(ell(760, 1128, 11, 11), { fill: TEAL, lw: 5 }); shape(ell(842, 1128, 11, 11), { fill: TEAL, lw: 5 });
  shape(rr(930, 1120, 70, 54, 12), { fill: TEAL, lw: 6 }); stroke([[946, 1138], [984, 1138]], 5); stroke([[946, 1156], [972, 1156]], 5);
  pop();
  // head
  push(); translate(800 + jx, 760 + bobY + breathe + jy); rotate(tilt);
  shape(ell(-212, 40, 34, 46), { fill: SKIN }); shape(ell(212, 40, 34, 46), { fill: SKIN });
  shape(ell(0, 20, 210, 228), { fill: SKIN, shade: () => fillOnly(ell(70, 70, 200, 220), SKIN2, { boil: 0 }) });
  shape(spline([[-222, 30], [-232, -100], [-180, -190], [-140, -330], [-70, -228], [-10, -350], [50, -238], [130, -345], [160, -222], [222, -150], [230, 10],
    [190, -60], [100, -110], [0, -100], [-100, -104], [-180, -60]], true, 4),
    { fill: HAIR, shade: () => fillOnly(spline([[60, -238], [130, -345], [160, -222], [222, -150], [230, 10], [190, -60], [100, -110]], true, 4), HAIR2, { boil: 0 }) });
  shape(ell(-145, 95, 42, 22), { fill: '#f2a08c', alpha: .55, stroke: false }); shape(ell(145, 95, 42, 22), { fill: '#f2a08c', alpha: .55, stroke: false });
  // glasses + eyes
  const bliss = t >= 5.2 && t < 6.9;
  for (const s of [-1, 1]) {
    const ex = s * 86, ey = -4;
    shape(ell(ex, ey, 92, 92), { fill: '#d9ebf7' });
    shape(ell(ex, ey, 74, 74), { fill: '#ffffff' });
    if (bliss) stroke(arc(ex, ey + 14, 30, 24, Math.PI * 1.1, Math.PI * 1.9, 14), 8);
    else {
      const tr = panic ? (hash(Math.floor(t * 12) * 9.3 + s) - .5) * 4 : 0;
      dot(ex + lx * 26 + tr, ey + ly * 26 + tr, pupil);
    }
  }
  stroke([[-10, -8], [10, -8]], 7); stroke([[-178, -10], [-214, 10]], 7); stroke([[178, -10], [214, 10]], 7);
  // brows: raise lifts them; knit > 0 = inner ends down (suspicious), < 0 = inner ends up (worried)
  for (const s of [-1, 1]) {
    const y0 = -122 - brR * 22, inner = [s * 34, y0 + brK * 22], outer = [s * 140, y0 - brK * 6 - 4];
    shape(noodle(outer, inner, s * 6, 26, 24), { fill: HAIR, lw: 5 });
  }
  stroke(arc(0, 48, 14, 12, -.3, Math.PI * .7, 10), 5);
  // mouth
  const chew = (t >= 5.05 && t < 6.6) || (t >= 13.2 && t < 13.9) ? .22 * Math.max(0, Math.sin(t * TAU * 3)) : 0;
  const o = clamp(mOpen0 + lip(t) * .9 + chew, 0, 1.6), mw = 62 * wide, my = 120, cu = smile * 22;
  if (o < .08) stroke(spline([[-mw, my - cu * .4], [0, my + cu], [mw, my - cu * .4]], false, 8), 7);
  else {
    const dn = 18 + o * 62;
    const up = cu < 0 ? cu * 1.4 : cu * .25;   // frowning open mouth arches up: an O of shock, not a grin
    const pts = spline([[-mw * (cu < 0 ? .8 : 1), my - cu * .4], [0, my + up], [mw * (cu < 0 ? .8 : 1), my - cu * .4], [mw * .55, my + dn * .7 + cu * .3], [0, my + dn + cu * .3], [-mw * .55, my + dn * .7 + cu * .3]], true, 8);
    shape(pts, { fill: '#5a1e2a', shade: () => { fillOnly(ell(0, my + dn + 6, mw * .6, dn * .45), '#ef7b8b', { boil: 0 }); if (o > .3) fillOnly(rect(-mw, my - 40, mw * 2, 52 + cu * .2), '#ffffff', { boil: 0 }); } });
  }
  // sweat drop of the "meh"
  if (t >= 13.7 && t < 15.4) { const d = seg(t, 13.7, 15.4); shape(spline([[190, -70 + d * 60], [206, -30 + d * 60], [190, -18 + d * 60], [174, -30 + d * 60]], true, 6), { fill: '#9fe4ff', lw: 5 }); }
  pop();
}

function arms(t, e) {
  const a = handA(t), b = handB(t);
  for (const [sh, hd, bend] of [[[600, 1085], a, -40], [[1000, 1085], b, 40]]) {
    shape(noodle(sh, hd, bend, 100, 78), { fill: HOOD, shade: () => fillOnly(noodle([sh[0] + 20, sh[1] + 20], [hd[0] + 10, hd[1] + 10], bend, 70, 50), HOOD2, { boil: 0 }) });
  }
  // what the right hand (screen left) holds
  const ck = e < 3 && ((t >= 1.85 && t < 7.4) || (t >= 8.9 && t < 15.4) || t >= 15.5);
  const bitten = (t >= 5.0 && t < 7.5) || (t >= 13.05 && t < 15.5);
  const scream = t >= 28.5;
  if (ck) { const s = t >= 15.5 ? 1.15 : 1; hand(a[0], a[1], -1, 'rest'); cookie(a[0] + 14, a[1] - 74 * s, t >= 15.5 ? -.06 : -.18, CREAM_H[e], bitten, s); thumb(a[0] + 40, a[1] - 44, .5); }
  else hand(a[0], a[1], -1, scream ? 'up' : 'rest');
  hand(b[0], b[1], 1, scream ? 'up' : 'rest');
  // the boy's watch
  push(); translate(b[0] - 40, b[1] + 22); rotate(.5); shape(rr(-26, -16, 52, 32, 10), { fill: TEAL, lw: 6 }); pop();
}

// —— the robot ——
function robot(t) {
  const [x, y0, tl, armUp] = robotK(t), y = y0 + Math.sin(t * TAU * .6) * 8, mode = robotEyes(t);
  let jx = 0; if (mode === 'shock') jx = (hash(Math.floor(t * 12) * 2.3) * 2 - 1) * 4;
  push(); translate(x + jx, y); scale(.85);
  shape(ell(0, 300, 62, 14), { fill: CYAN, alpha: .35, stroke: false }); shape(ell(0, 300, 40, 9), { fill: CYAN, alpha: .6, stroke: false });
  shape(spline([[-70, 90], [-82, 180], [-56, 262], [0, 284], [56, 262], [82, 180], [70, 90], [0, 80]], true, 6),
    { fill: '#f1f4f7', shade: () => fillOnly(spline([[20, 90], [82, 180], [56, 262], [0, 290], [30, 200]], true, 6), '#c9d3db', { boil: 0 }) });
  shape(rr(-76, 168, 152, 28, 14), { fill: '#40d5d8', lw: 6 }); shape(ell(0, 232, 12, 12), { fill: '#ef5350', lw: 5 });
  shape(noodle([-68, 130], [-128, 200], -10, 18, 14), { fill: '#f1f4f7', lw: 5 });
  const hb = [lerp(128, 150, armUp), lerp(200, 20, armUp)];
  shape(noodle([68, 130], hb, 10, 18, 14), { fill: '#f1f4f7', lw: 5 });
  shape(ell(-128, 204, 16, 16), { fill: '#f1f4f7', lw: 5 });
  shape(ell(hb[0], hb[1], 17, 17), { fill: '#f1f4f7', lw: 5 });
  if (armUp > .5) shape(rr(hb[0] - 7, hb[1] - 46, 14, 34, 7), { fill: '#f1f4f7', lw: 5 });
  push(); rotate(tl);
  stroke([[0, -76], [0, -104]], 6); shape(ell(0, -112, 30, 30), { fill: CYAN, alpha: .25, stroke: false }); shape(ell(0, -112, 14, 14), { fill: CYAN, lw: 5 });
  shape(rr(-102, -76, 204, 154, 62), { fill: '#f1f4f7', shade: () => fillOnly(rect(40, -90, 90, 180), '#d6dde4', { boil: 0 }) });
  shape(rr(-80, -52, 160, 100, 42), { fill: '#1d2733', lw: 6 });
  const eye = (s, k) => {
    const ex = s * 36;
    if (k === 'happy') stroke(arc(ex, 6, 18, 16, Math.PI * 1.1, Math.PI * 1.9, 12), 8, { line: CYAN });
    else if (k === 'open') shape(rr(ex - 9, -16, 18, 34, 9), { fill: CYAN, line: null });
    else if (k === 'small') shape(ell(ex, 0, 7, 7), { fill: CYAN, line: null });
    else if (k === 'big') { stroke(arc(ex, 0, 22, 22, 0, TAU, 24), 7, { line: CYAN }); }
  };
  if (mode === 'confused') { eye(-1, 'small'); eye(1, 'big'); }
  else if (mode === 'shock') { eye(-1, 'big'); eye(1, 'big'); }
  else if (mode === 'happy') { eye(-1, 'happy'); eye(1, 'happy'); }
  else { const blink = (t % 3.1) < .12; if (blink) { stroke([[-46, 0], [-26, 0]], 7, { line: CYAN }); stroke([[26, 0], [46, 0]], 7, { line: CYAN }); } else { eye(-1, 'open'); eye(1, 'open'); } }
  pop();
  if (t >= 18.0 && t < 20.6) { const p = back(seg(t, 18.0, 18.3), 1.2); push(); translate(60, -150); scale(p); text('?', 0, 0, { font: '400 90px "Titan One"', fill: CYAN, outlineW: 12 }); pop(); }
  if (t >= 25.8 && t < 27.6) { const p = back(seg(t, 25.8, 26.05), 1.2); push(); translate(70, -150); scale(p); text('!', 0, 0, { font: '400 100px "Titan One"', fill: CYAN, outlineW: 12 }); pop(); }
  pop();
}

// —— the set ——
function room(t, e) {
  const P = PAL[e];
  fillOnly(rect(-600, -400, 3000, 1800), P.wall, { boil: 0 });
  for (let x = -560; x < 2400; x += 140) stroke([[x, -400], [x, 1300]], 4, { line: P.plank });
  shape(ell(870, 840, 330, 380), { fill: P.plank, alpha: .7, stroke: false });   // the boy's hard shadow on the wall
  // window
  shape(rr(250, 410, 250, 440, 10), { fill: P.sky, lw: 9 });
  if (e < 3) shape(ell(345, 520, 40, 40), { fill: '#fff2b0', lw: 6 }); else shape(ell(420, 520, 60, 26), { fill: '#e8e4da', lw: 5 });
  shape([[250, 850], [250, 720], [330, 650], [400, 730], [460, 680], [500, 720], [500, 850]], { fill: e === 3 ? '#a9a395' : '#141d3d', lw: 6 });
  stroke([[375, 410], [375, 850]], 8); stroke([[250, 630], [500, 630]], 8);
  // posts and beams
  shape(rect(140, -400, 74, 1720), { fill: P.beam, shade: () => fillOnly(rect(184, -400, 40, 1720), '#00000033', { boil: 0 }) });
  shape(rect(1440, -400, 74, 1720), { fill: P.beam, shade: () => fillOnly(rect(1484, -400, 40, 1720), '#00000033', { boil: 0 }) });
  shape(rect(-600, 30, 3000, 64), { fill: P.beam });
  // shelf
  for (const sy of [600, 870]) shape(rect(1060, sy, 520, 26), { fill: P.wood, lw: 6 });
  const jars = [[1110, 600, 70, 110, '#8fd1a4'], [1200, 600, 60, 80, '#e6b35a'], [1280, 600, 80, 140, '#c8d0e0'], [1380, 600, 34, 120, '#e05555'], [1418, 600, 34, 100, '#4a90d9'], [1456, 600, 34, 128, '#f2c94c']];
  for (const [x, y, w, h, c] of jars) shape(rr(x, y - h, w, h, 10), { fill: c, lw: 6 });
  if (e === 2) { shape(rr(1110, 700, 170, 120, 14), { fill: '#251733', lw: 6 }); stroke([[1130, 740], [1250, 740]], 5, { line: '#ff5fb0' }); stroke([[1130, 770], [1210, 770]], 5, { line: '#ff5fb0' }); }
  // string lights
  const cat = []; for (let k = 0; k <= 24; k++) { const x = -300 + k * 90; cat.push([x, 255 + Math.sin(k / 24 * Math.PI * 6) * 26]); }
  stroke(cat, 5);
  for (let k = 1; k < 24; k += 2) { const [x, y] = cat[k]; shape(rr(x - 10, y + 4, 20, 16, 4), { fill: '#3a3a3a', lw: 5 }); shape(ell(x, y + 44, 18, 26), { fill: P.bulb, lw: 6 }); }
}

function table(t, e) {
  const P = PAL[e];
  shape(rect(-600, 1262, 3000, 74), { fill: P.wood, shade: () => fillOnly(rect(-600, 1312, 3000, 30), P.wood2, { boil: 0 }) });
  shape(rect(-600, 1336, 3000, 900), { fill: P.wood2 });
  for (const y of [1480, 1640, 1800, 1960]) stroke([[-600, y], [2400, y + 6]], 5, { line: '#00000040' });
  // the pack lying on the table until 2060
  if (e < 3) {
    const wig = t < 2 ? Math.sin(seg(t, 1.15, 1.75) * Math.PI * 6) * .05 * (t > 1.15) : 0;
    pack(400, 1300, -Math.PI / 2 + wig, { sc: .62 });
  }
}

function heldPack(t) {
  const a = handA(t), b = handB(t);
  let x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 - 30, r = 0;
  const DROP = 28.4;   // the boy lets the pack go before the scream, so his face is clear
  if (t >= DROP) { const d = t - DROP, a0 = handA(DROP), b0 = handB(DROP); x = (a0[0] + b0[0]) / 2 - d * 200; y = (a0[1] + b0[1]) / 2 - 30 + 2600 * d * d; r = -d * 3; }
  pack(x, y, r, { torn: t >= 24.8 });
  if (t >= 24.8 && t < 25.6) {   // the torn strip flies off
    const d = t - 24.8; push(); translate(x - 40 - d * 500, y - 160 - d * 700 + d * d * 900); rotate(-d * 9);
    shape([[-100, 0], [100, 0], [100, -22], [-100, -22]], { fill: '#6f86d6' }); pop();
  }
  if (t >= 25.3 && t < 26.3) {   // a puff of nothing
    const d = seg(t, 25.3, 26.3);
    for (let k = 0; k < 3; k++) shape(ell(x - 40 + k * 40, y - 150 - d * 120 - k * 10, 26 + d * 22, 20 + d * 16), { fill: '#f4f1ea', alpha: 1 - d, lw: 5 });
  }
}

function scene(t, e) {
  T.S.sid = 0;
  room(t, e); boy(t, e);
  const dropped = e === 3 && t >= 28.4;   // a dropped pack falls behind the table edge, clear of the subtitles
  if (dropped) heldPack(t);
  table(t, e);
  if (e === 3) { arms(t, e); if (!dropped) heldPack(t); hand(handA(t)[0], handA(t)[1], -1, t >= 28.5 ? 'up' : 'rest'); hand(handB(t)[0], handB(t)[1], 1, t >= 28.5 ? 'up' : 'rest'); }
  else arms(t, e);
  robot(t);
}

// —— HUD: the year tag (full when the year changes, then shrinks to a top tag) ——
const hudK = t => ss(seg(t - ERA_T[eraAt(t)], 2.2, 2.6));
function hud(t, e) {
  const P = PAL[e], since = t - ERA_T[e], k = hudK(t);
  T.reset(); translate(540, lerp(205, 92, k)); scale(lerp(1, .52, k)); translate(-540, -205);
  shape(rr(70, 90, 940, 230, 44), { fill: '#132f38', lw: 9 });
  shape(rr(92, 112, 896, 186, 32), { fill: '#132f38', line: P.hud, lw: 6 });
  const n = clamp(Math.floor(since * 12) + 1, 0, 4), yr = YEARS[e].slice(0, n);   // typed in on 12 fps steps
  const pp = back(clamp(Math.floor(since * 12) / 12 / .25), 1.3);
  push(); translate(540, 200); scale(.6 + .4 * pp);
  text(yr, 0, 0, { font: '400 132px "Titan One"', fill: P.hud, outlineW: 14 });
  pop();
  const prog = (+YEARS[e] - 2000) / 60;
  shape(rr(150, 262, 780, 22, 11), { fill: '#0c1f25', lw: 5 });
  if (prog > 0) shape(rr(150, 262, Math.max(22, 780 * prog), 22, 11), { fill: P.hud, lw: 5 });
}

// —— subtitles ——
const WHO = { nar: ['ผู้บรรยาย', '#ffb02e', INK], boy: ['หนุ่มแว่น', '#4b6bd6', '#ffffff'] };
function wrap(str, font, maxW) {
  const g = T.g; g.font = font; if (g.measureText(str).width <= maxW) return [str];
  const words = str.split(' '); let best = [str];
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
    if (g.measureText(a).width <= maxW && g.measureText(b).width <= maxW) { best = [a, b]; if (g.measureText(a).width >= g.measureText(b).width) break; }
  }
  return best;
}
function subs(t) {
  const c = CUES.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  T.reset(); const font = '700 60px Mitr', lines = wrap(c.text, font, 960);
  const y0 = H - 110 - (lines.length - 1) * 74;
  const [label, col, tc] = WHO[c.who];
  push(); translate(60, y0 - 92);
  T.g.font = '700 34px Mitr'; const lw_ = T.g.measureText(label).width + 44;
  shape(rr(0, 0, lw_, 54, 27), { fill: col, lw: 6 });
  text(label, lw_ / 2, 28, { font: '700 34px Mitr', fill: tc });
  pop();
  lines.forEach((l, k) => text(l, W / 2, y0 + k * 74, { font, fill: '#ffffff', outlineW: 13 }));
}

// —— frame ——
function render(t) {
  T.frame(t);
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (t >= END) return;
  const ta = step12(t), c = cam(t), e = eraAt(t);
  // era wipe: a cyan ring blooms from the robot's antenna; the new era is inside it
  const wipeE = ERA_T.findIndex((x, k) => k > 0 && t >= x - .25 && t < x + .2);
  applyCam(c); scene(ta, wipeE > 0 ? wipeE - 1 : e);
  if (wipeE > 0) {
    const p = eio(seg(t, ERA_T[wipeE] - .25, ERA_T[wipeE] + .2));
    const [rx, ry0] = robotK(ta), [ax, ay] = toScreen(c, rx, ry0 - 112 * .85), R = 40 + p * 2400;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.arc(ax, ay, R, 0, TAU); g.clip();
    applyCam(c); scene(ta, wipeE); g.restore();
    T.reset();
    stroke(arc(ax, ay, R, R, 0, TAU, 90), 22, { line: CYAN });
    shape(arc(ax, ay, R + 26, R + 26, 0, TAU, 90), { line: CYAN, lw: 8, alpha: .4, fill: null });
  }
  hud(t, e);
  subs(t);
}

window.DUR = STORY.dur;
window.render = render;
window.EV = STORY.sfx;
window.TEXTS = t => {
  if (t >= END) return [];
  const e = eraAt(t), since = t - ERA_T[e];
  const k = hudK(t), sc = lerp(1, .52, k), cy = lerp(205, 92, k), box = { x0: 540 - 300 * sc, y0: cy - 75 * sc, x1: 540 + 300 * sc, y1: cy + 75 * sc };
  return since * 12 + 1 >= 4 && since >= .25 ? [{ id: 'year' + e, text: YEARS[e], ...box, pass: k > 0 && k < 1 }] : [];
};
window.READY = true;
