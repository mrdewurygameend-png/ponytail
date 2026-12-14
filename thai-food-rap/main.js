// แรปสายฟ้าแลบ อาหารไทยทะลุจักรวาล — Sci-Fi Sitcom Toon, 1080×1920
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, rr, rect, spline, reset, text } from './toon.js';
import { nova, glub, micDrone, toWorld, PAL } from './chars.js';
import { dish } from './dishes.js';
import { set, projector, beam, holoFrame, scan, swirl, WP, HOLO } from './world.js';

init(document.getElementById('c'));
const J = async f => (await fetch(f)).json();
const T = await J('timeline.json'), LIPS = await J('vox/lips.json');
const { start: ST, vdur: VD, beat: BEAT, stop: STOP } = T;
const DUR = T.dur, DI = T.dishes, WL = T.worlds;
const q = t => Math.floor(t * 12 + 1e-6) / 12;                 // characters on twos
const lineEnd = id => ST[id] + VD[id];
const S1 = ST.s1, F1 = ST.f1, BREATH = lineEnd('c3') + .1, LIKE = 54.4;
const HX = 540, HY = 1010, HR = 170, PJY = 1560;               // hologram centre, projector floor point

// —— time lookups ——
const worldAt = t => { let w = WL[0]; for (const x of WL) if (x.t <= t) w = x; return w; };
const jumps = WL.filter(w => w.name !== 'galley' && w.name !== 'beige').map(w => w.t);
// each dish shows in the hologram until the next one, then flies to one of Glub's four hands
const shown = DI.map((d, i) => { const nx = DI[i + 1] ? DI[i + 1].t : d.t + 1.4; return { ...d, i, te: Math.min(nx, d.t + 1.4, d.line === 'f1' ? 1e9 : 1e9) }; });
const curDish = t => { for (let i = shown.length - 1; i >= 0; i--) if (shown[i].t <= t) return t < shown[i].te ? shown[i] : null; return null; };
function talk(t) {
  const tq = q(t);
  for (const id of Object.keys(ST)) if (tq >= ST[id] && tq < lineEnd(id)) { const k = Math.floor((tq - ST[id]) * 24), L = LIPS[id]; return { o: L.o[k] ?? 0, w: .8 + .45 * (L.b[k] ?? .5) - .2 * (L.o[k] ?? 0), on: true }; }
  return { o: 0, w: 1, on: false };
}
const beatPulse = t => t >= STOP ? 0 : Math.exp(-((t % BEAT) / .09));
const panicAt = t => t < ST.n1 ? 0 : t < BREATH ? lerp(.1, .4, seg(t, ST.n1, BREATH)) : t < F1 ? lerp(.45, .9, seg(t, BREATH, F1)) : t < STOP ? 1 : .25;

// —— camera ——
function camAt(t) {
  let c;
  if (t < 2.0) c = { x: 250, y: 960, z: 2.3 - .12 * seg(t, 0, 2), r: 0, sh: 6 * beatPulse(t) };
  else if (t < ST.n1) c = { x: 540, y: 1040, z: lerp(1.12, 1.0, eo(seg(t, 2, 5))), r: 0, sh: 0 };
  else if (t < BREATH) { const id = ['n1', 'n2', 'e1', 'e2', 'c1', 'c2', 'c3'].filter(k => ST[k] <= t).pop(); c = { x: 540, y: 1060, z: 1 + .06 * ss(seg(t, ST[id], lineEnd(id))), r: 0, sh: 0 }; }
  else if (t < S1) c = { x: 860, y: 1160, z: lerp(2.15, 2.35, seg(t, BREATH, S1)), r: 0, sh: 0 };
  else if (t < F1) {
    const ids = ['s1', 's2', 'o1', 'o2', 'w1', 'w2'], k = ids.filter(id => ST[id] <= t).length - 1, p = seg(t, S1, F1);
    const tgt = i => ({ x: i % 2 ? 690 : 390, r: (i % 2 ? 1 : -1) * (.02 + .05 * p) });
    const a = tgt(Math.max(0, k - 1)), b = tgt(k), u = k > 0 ? eio(seg(t, ST[ids[k]] - .05, ST[ids[k]] + .15)) : 1;
    c = { x: lerp(a.x, b.x, u), y: 1060, z: 1.22, r: lerp(a.r, b.r, u), sh: 3 * beatPulse(t) };
  } else if (t < STOP) { const p = seg(t, F1, STOP); c = { x: 540, y: 1010, z: lerp(1.02, .86, eio(p)), r: .14 * Math.sin((t - F1) * 1.4) * p, sh: lerp(5, 14, p) * beatPulse(t) }; }
  else c = { x: 540, y: 1080, z: lerp(1.0, 1.08, eio(seg(t, STOP, DUR))), r: 0, sh: 0 };
  for (const tb of jumps) if (t >= tb - .45 && t < tb) { const u = ei(seg(t, tb - .45, tb)); c.z *= 1 + 2.6 * u; c.x = lerp(c.x, HX, u); c.y = lerp(c.y, HY, u); }
  return c;
}
function applyCam(c, t) {
  reset(); translate(W / 2, H / 2);
  if (c.sh) { const f = Math.floor(t * 24); translate((hash(f) - .5) * c.sh * 2, (hash(f + 77) - .5) * c.sh * 2); }
  scale(c.z); if (c.r) rotate(c.r); translate(-c.x, -c.y);
}

// —— characters ——
const NX = 200, GX = 890, FLOOR = 1640;
function novaP(t) {
  const tq = q(t), m = talk(t), pb = beatPulse(tq), outro = t >= STOP;
  const P = { x: NX, y: FLOOR, s: 1, face: 1, t: tq, bob: outro ? 0 : 10 * pb, sq: 1 + .01 * Math.sin(tq * 2.4), mouth: { o: m.o, w: m.w, sm: .7 }, brow: t >= F1 && !outro ? 1 : .5, look: t < 2 ? [.1, 0] : [.7, -.3] };
  const half = Math.floor(tq / (BEAT * 2)) % 2;
  P.armN = [120, -430 - 40 * pb]; P.ladleA = -.3 + .3 * pb;
  if (t > .5 && t < 2.0) P.ladleA = Math.floor(tq * 12) * 1.05;          // ladle twirl on the hook
  P.armF = m.on ? (half ? [30, -580] : [-80, -380]) : [-70, -380];
  if (outro) {
    P.ladleA = null; P.sweat = t < LIKE; P.lean = t < LIKE ? .05 * Math.sin(tq * 5) : 0; P.brow = -.2; P.look = [.2, 0];
    P.armN = t >= LIKE ? [140, lerp(-420, -600, back(seg(tq, LIKE, LIKE + .25)))] : [110, -330]; P.thumb = t >= LIKE;
    P.mouth.sm = 1;
  }
  P.blink = Math.floor(tq * 12) % 41 === 20;
  return P;
}
const HANDS = [[150, -470], [-150, -480], [170, -300], [-160, -310]];
function glubP(t) {
  const tq = q(t), pb = beatPulse(tq), pn = panicAt(t), outro = t >= STOP;
  const P = { x: GX, y: FLOOR, s: 1, face: -1, t: tq, panic: pn, bob: outro ? 0 : 8 * pb, sq: 1 + .012 * Math.sin(tq * 3), look: [.6, -.35], brow: -pn };
  P.hands = HANDS.map(([x, y], i) => [x + Math.sin(tq * 7 + i) * 10 * pn, y - 18 * pb * (i % 2 ? 1 : -1)]);
  if (t >= BREATH && t < S1) { P.look = [-.2, .1]; P.mouth = { o: q(t) % .5 < .1 ? .35 : 0, sm: -.6 }; }   // gulp, looking at camera
  if (t >= S1 && t < F1) P.mouth = { o: .25 + .15 * Math.sin(tq * 9), sm: -.7 };
  if (t >= F1 && t < STOP) { P.mouth = { o: .7 + .2 * Math.sin(tq * 13), w: 1.2, sm: -.8 }; P.hands = HANDS.map(([x, y], i) => [x * .8, -640 - (i % 2) * 40 + Math.sin(tq * 14 + i) * 30]); }
  if (outro) { P.sq = .86; P.lid = .45; P.look = [.1, .2]; P.mouth = { o: 0, sm: .9 }; P.brow = .2; P.hands = [[140, -260], [-120, -200], [150, -230], [-130, -190]]; }
  P.blink = Math.floor(tq * 12) % 37 === 5;
  return P;
}

// —— title, tag, subtitles, CTA (screen space) ——
const FONT = s => `800 ${s}px Kanit`;
function sText(str, x, y, size, fill, ow = 12, align = 'center', rot = 0, sc = 1) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
  g.font = FONT(size); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.strokeText(str, 0, 0); }
  g.fillStyle = fill; g.fillText(str, 0, 0); g.restore();
}
const pop12 = (t, t0, d = .25) => t < t0 ? 0 : back(seg(q(t), t0, t0 + d), 2.2);
function pill(x, y, w, h, fill, line = INK, lw = 7) { shape(rr(x, y, w, h, h / 2), { fill, lw, line }); }
function wrap(str, max, size) {
  g.font = FONT(size); const words = str.split(' '), out = []; let cur = '';
  for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (g.measureText(nx).width > max && cur) { out.push(cur); cur = w; } else cur = nx; }
  if (cur) out.push(cur); return out;
}
const TITLE = [['แรปสายฟ้าแลบ!', .6, '#ffd84a', 96, 250, -.05], ['อาหารไทยทะลุจักรวาล', 1.2, '#ff7a5a', 74, 370, .03]];
const ctaOn = t => t >= LIKE;
function overlay(t) {
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  // title: pops on the beat, holds through the intro
  if (t < ST.n1 - .3) for (const [s, t0, col, size, y, r] of TITLE) { const k = pop12(t, t0); if (k > 0) sText(s, 540, y, size, col, 18, 'center', r, k); }
  // region tag
  const w = worldAt(t);
  if (w.tag && t < STOP) {
    const k = pop12(t, w.t + .2, .2); if (k > 0) {
      g.font = FONT(56); const s = '> ' + w.tag, tw = g.measureText(s).width, n = Math.ceil(s.length * clamp((t - w.t - .2) / .3));
      reset(); translate(60, 150); scale(k); pill(0, -50, tw + 70, 100, INK, WP[w.name].tag, 6);
      sText(s.slice(0, n) + (Math.floor(t * 4) % 2 ? '_' : ''), 95, 150, 56, WP[w.name].tag, 0, 'left', 0, k);
    }
  }
  // subtitles: bottom band, speaker pill
  const cue = T.cues.find(c => t >= c.t0 && t < c.t1);
  if (cue && !(t >= BREATH && t < S1)) {
    const lines = wrap(cue.text, 960, 52), y0 = 1850 - (lines.length - 1) * 68;
    reset(); pill(60, y0 - 112, 190, 54, PAL.suit, INK, 6);
    sText('เชฟโนวา', 155, y0 - 85, 32, '#ffffff', 0);
    lines.forEach((l, i) => sText(l, 540, y0 + i * 68, 52, '#ffffff', 12));
  }
  // CTA
  if (ctaOn(t)) {
    const k = pop12(t, LIKE, .3), wig = Math.sin(t * 22) * .25 * Math.exp(-(t - LIKE - .2) * 3);
    reset(); translate(540, 330); scale(k); rotate(-.03);
    shape(rr(-440, -110, 880, 220, 60), { fill: '#e8392b', lw: 9, shade: () => fillOnly(rect(-440, 40, 880, 80), '#b8241a', { boil: .3 }) });
    sText('กดไลก์ & กดติดตาม!', 540, 300, 76, '#ffffff', 12, 'center', -.03, k);
    sText('LIKE & SUBSCRIBE!', 540, 385, 44, '#ffd84a', 10, 'center', -.03, k);
    const kb = pop12(t, LIKE + .3, .3);
    if (kb > 0) { reset(); translate(1000, 200); scale(kb); rotate(wig);
      shape(spline([[-50, 30], [-40, -30], [0, -60], [40, -30], [50, 30]]), { fill: '#ffd84a', lw: 7 }); shape(rr(-62, 24, 124, 22, 10), { fill: '#ffd84a', lw: 7 }); shape(ell(0, 58, 14, 12, 12), { fill: '#ffd84a', lw: 6 }); }
  }
}

// —— the frame ——
window.DUR = DUR;
window.render = t => {
  frame(t);
  const c = camAt(t); applyCam(c, t);
  const wn = worldAt(t).name, tq = q(t);
  set(wn, t);
  const holoOn = t >= .3 && t < STOP;
  projector(HX, PJY, t, holoOn ? 1 : 0);
  const NP = novaP(t), GP = glubP(t);
  nova(NP);
  if (t < STOP) micDrone(NX + 150, FLOOR - 700 + Math.sin(t * 3) * 10, t);
  // Glub's head stack in set 2: every plate that lands after the first four piles up on his head
  const handPos = i => toWorld(GP, GP.hands[i]);
  glub(GP);
  // dishes that already landed: one per hand (the latest), the rest stack on his head during set 2
  if (t < F1 || t >= STOP) {
    const landed = shown.filter(d => d.line !== 'f1' && t >= d.te + .3);
    if (t < STOP) {
      for (let k = 0; k < 4; k++) { const d = [...landed].reverse().find(d => d.i % 4 === k); if (d) { const [x, y] = handPos(k); dish(d.kind, d.c, d.a, x, y - 30, .3, t, d.i); } }
      const stackN = Math.min(14, landed.filter(d => d.t >= S1).length);
      const [hx, hy] = toWorld(GP, [30, -560]);
      for (let s = 0; s < stackN; s++) { const d = landed.filter(d => d.t >= S1)[s], sw = Math.sin(t * 5 + s * .3) * s * 1.6 * panicAt(t); dish(d.kind, d.c, d.a, hx + sw, hy - 40 - s * 44, .28, t, d.i); }
    } else { const [x, y] = handPos(2); dish('mango', '#ffd24a', '#f6f0e0', x, y - 30, .34, t, 3); }
    // in flight from the hologram to a hand
    for (const d of shown) if (d.line !== 'f1' && t >= d.te && t < d.te + .3) { const u = ss(seg(t, d.te, d.te + .3)), [x, y] = handPos(d.i % 4); dish(d.kind, d.c, d.a, lerp(HX, x, u), lerp(HY, y - 30, u) - Math.sin(u * Math.PI) * 140, lerp(.95, .3, u), t, d.i); }
  }
  // hologram
  if (holoOn) {
    const cd = t >= BREATH && t < S1 ? null : curDish(t);
    beam(HX, PJY - 132, HY + 120, 200, 1);
    if (t >= F1) {   // the storm: every dish of the film orbits the projector
      const p = seg(t, F1, STOP);
      const orb = shown.filter(d => d.line !== 'f1');
      orb.forEach((d, i) => { const a = i / orb.length * TAU + (t - F1) * (1.2 + p * 2), rx = 430 + (i % 3) * 40, ry = 300 + (i % 4) * 50; const x = HX + Math.cos(a) * rx * eo(seg(t, F1, F1 + .6)), y = HY - 60 + Math.sin(a) * ry * eo(seg(t, F1, F1 + .6)); dish(d.kind, d.c, d.a, x, y, .26 + .06 * Math.sin(a), t, d.i); });
    }
    if (cd) {
      const k = pop12(t, cd.t, .2);
      holoFrame(HX, HY, HR * k, t);
      dish(cd.kind, cd.c, cd.a, HX, HY, .95 * k, t, cd.i);
      scan(HX, HY, HR, t);
      push(); text(cd.name, HX, 800, { font: FONT(84), fill: '#ffffff', outlineW: 16 }); pop();
    } else if (t < ST.n1) { holoFrame(HX, HY, HR * pop12(t, .3), t); stroke([[HX - 60, HY], [HX + 60, HY]], 7, { line: HOLO }); }
  }
  // world jump: swirl wipe through the projector
  for (const tb of jumps) swirl(g, W, H, seg(t, tb - .25, tb + .25), t);
  overlay(t);
};

// —— events for the mixer and the reading check ——
window.EV = [
  ...shown.map(d => ({ t: d.t, type: 'blip' })),
  ...shown.filter(d => d.line !== 'f1').map(d => ({ t: d.te + .3, type: d.t >= S1 ? 'clink' : 'catch' })),
  ...jumps.map(tb => ({ t: tb - .45, type: 'swirl' })),
  { t: .6, type: 'slam' }, { t: 1.2, type: 'slam' }, { t: .55, type: 'twirl' },
  { t: BREATH + .1, type: 'gulp' }, { t: BREATH + .9, type: 'plip' },
  { t: F1, type: 'storm' }, { t: STOP, type: 'stop' },
  { t: LIKE, type: 'squeak' }, { t: LIKE, type: 'pop' }, { t: LIKE + .3, type: 'bell' },
].sort((a, b) => a.t - b.t);
window.TEXTS = t => {
  const out = [];
  if (t < ST.n1 - .3) TITLE.forEach(([s, t0, , size, y], i) => { if (t >= t0 + .25) out.push({ id: 'title' + i, text: s, x0: 40, y0: y - size, x1: 1040, y1: y + size }); });
  const w = worldAt(t); if (w.tag && t < STOP && t >= w.t + .5) out.push({ id: 'tag' + w.name, text: w.tag, x0: 60, y0: 100, x1: 700, y1: 200 });
  const cd = curDish(t); if (cd && t >= cd.t + .2) out.push({ id: 'dish' + cd.i, text: cd.name, x0: 100, y0: 750, x1: 980, y1: 850, pass: true });   // flashes on the beat; the subtitle carries it
  if (t >= LIKE + .3) out.push({ id: 'cta', text: 'กดไลก์ & กดติดตาม! LIKE & SUBSCRIBE!', x0: 100, y0: 220, x1: 980, y1: 440 });
  return out;
};
await document.fonts.load(FONT(52), 'ภาษาไทย');
window.READY = true;
