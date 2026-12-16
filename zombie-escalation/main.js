// Zombie Escalation — Scene 1 (0:00–0:02). Vertical 1080×1920, characters on twos, camera on ones.
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, g, init, frame, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, dot, bands, text } from './toon.js';
import { eye, mouth, hand, sweat } from './parts.js';

const DUR = 14.0, SPEED = 1150;           // world px/s the hero runs (and the camera tracks)
const C = {
  sky: ['#3b1f4a', '#5a2a5e', '#8e3b6e', '#c25a6a', '#f0955a'], sun: '#ffd08a',
  roofs: '#4a2a52', win: '#ffd86b', fence: '#7d5670', walk: '#8a6a7a', road: '#5a4058', roadS: '#4a3448', lane: '#d9b8a0',
  dust: '#b48aa0', dustS: '#9a7088', giant: '#2c1838',
  suit: '#ff8a1f', suitS: '#d9680c', skin: '#f6c99b', skinS: '#dca274', glass: '#cfeff2', box: '#c08a4f', boxS: '#9c6a35', tape: '#f3e27a', shoe: '#2b6f77',
  shadow: '#3e2a40', star: '#ffe66b', bat: '#d9a066', batD: '#b97a44', metal: '#c9d1db', crate: '#b9824c', crateS: '#946234',
};
const ZC = [ // zombie skins + rags
  { s: '#9bb07a', ss: '#7a9160', r: '#5d4a78', rs: '#47385e' },
  { s: '#8aa58c', ss: '#6b8670', r: '#7a4a5e', rs: '#5e3848' },
  { s: '#a7b46e', ss: '#869356', r: '#4f5a7a', rs: '#3c4560' },
];

const tw = t => Math.floor(t * 12 + 1e-6) / 12;            // character time on twos
const jit = (t, k, a) => (hash(Math.floor(t * 12) * 7.1 + k) * 2 - 1) * a;  // 12 fps nervous jitter
const bump = (t, c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
const GLANCE = [1.2, 1.4];                                  // hero looks back

// ——— background (screen-space layers with parallax) ———
function sky(scroll) {
  bands(C.sky, 0, 1180);
  push(); translate(-scroll * .03, 0);
  shape(ell(800, 1120, 150, 150, 48), { fill: C.sun, lw: 6, boil: .6 });
  pop();
  // flat cloud strips drifting slower than the street
  for (let i = 0; i < 4; i++) {
    const x = ((hash(i) * 1400 - scroll * .08) % 1600 + 1600) % 1600 - 400, y = 380 + i * 170, w = 260 + hash(i + 3) * 220;
    shape(rr(x, y, w, 46, 23), { fill: i % 2 ? '#a24a78' : '#6e3266', lw: 5, boil: .7 });
  }
}
function roofs(scroll) {
  const par = .2, x0 = -scroll * par, period = 260;
  const k0 = Math.floor(-x0 / period) - 1;
  for (let k = k0; k < k0 + 7; k++) {
    const x = x0 + k * period, hgt = 150 + hash(k) * 110, w = 200 + hash(k + 9) * 50, y = 1200;
    shape([[x, y], [x, y - hgt], [x + w / 2, y - hgt - 90], [x + w, y - hgt], [x + w, y]], { fill: C.roofs, lw: 5, boil: .6 });
    if (hash(k + 3) > .4) fillOnly(rect(x + w * .3, y - hgt + 40, 34, 40), C.win, { boil: .3 });
    if (hash(k + 5) > .55) fillOnly(rect(x + w * .62, y - hgt + 40, 34, 40), C.win, { boil: .3 });
  }
}
function fence(scroll) {
  const par = .7, x0 = -scroll * par, period = 70, k0 = Math.floor(-x0 / period) - 1;
  shape(rect(-400, 1300, W + 800, 120), { fill: C.walk, lw: 5, boil: .5 });
  for (let k = k0 - 6; k < k0 + 26; k++) {
    const x = x0 + k * period;
    if (hash(k * 3.3) < .12) continue;                      // a broken plank
    const lean = (hash(k) - .5) * .12;
    shape([[x, 1300], [x + 8 + lean * 200, 1170], [x + 22 + lean * 200, 1150], [x + 36 + lean * 200, 1170], [x + 44, 1300]], { fill: C.fence, lw: 5, boil: .6 });
  }
  stroke([[-400, 1215], [W + 400, 1215]], 5);
}
function road(scroll) {
  shape(rect(-400, 1410, W + 800, 1300), { fill: C.road, lw: 6, boil: .4 });
  fillOnly(rect(-400, 1410, W + 800, 34), C.roadS, { boil: .3 });
  const x0 = -scroll, period = 300, k0 = Math.floor(-x0 / period) - 1;
  for (let k = k0 - 2; k < k0 + 7; k++) shape(rr(x0 + k * period, 1770, 170, 26, 8), { fill: C.lane, lw: 5, boil: .5 });
  for (let k = k0 * 3; k < k0 * 3 + 16; k++) dot(x0 + k * 100 + hash(k) * 80, 1480 + hash(k + 2) * 400, 3 + hash(k + 4) * 3, C.roadS);
}

// ——— the Giant: only a limping silhouette in the dust (rewatch bait) ———
function giant(t, gx = 360 + t * 14, gy = 1235, gs = .82) {
  // limp: a slow sway with a sudden dip-and-lift on the bad leg (0.70 s and 1.55 s)
  const lift = bump(t, .78, .25) + bump(t, 1.63, .25), dip = bump(t, .70, .08) + bump(t, 1.55, .08);
  push(); translate(gx, gy + dip * 12 - lift * 15); rotate(-.06 + Math.sin(t * 3.6) * .05); scale(gs);
  const body = spline([[-110, 0], [-140, -170], [-120, -330], [-40, -420], [70, -400], [130, -300], [120, -150], [90, 0]]);
  shape(body, { fill: C.giant, line: C.giant, lw: 5, alpha: .42 });
  shape(ell(-5, -455, 52, 48, 28), { fill: C.giant, line: C.giant, lw: 5, alpha: .42 });         // small head
  shape(noodle([105, -320], [165, -40], -30, 55, 38), { fill: C.giant, line: C.giant, lw: 5, alpha: .42 });  // dragging arm
  pop();
}
function dustCloud(t, scroll, front) {
  const n = front ? 7 : 6;
  for (let i = 0; i < n; i++) {
    const k = i + (front ? 20 : 0), ph = t * (front ? .9 : .5) + hash(k) * 3;
    const x = -120 + i * (front ? 85 : 110) + Math.sin(ph) * 14, y = (front ? 1330 : 1160) + hash(k + 1) * 90 - (front ? 0 : i * 6);
    const r = (front ? 95 : 130) + hash(k + 2) * 60 + Math.sin(ph * 1.3) * 8;
    shape(ell(x, y, r, r * .78, 30), { fill: front ? C.dust : C.dustS, lw: 6, alpha: front ? .95 : .9, boil: 1.2,
      shade: () => fillOnly(ell(x - r * .25, y + r * .35, r * .9, r * .5, 24), front ? C.dustS : '#7e5a72', { boil: .5 }) });
  }
}

// ——— zombie ———
function zombie(x, y, s, t, pal, ph, reach) {
  const tc = tw(t), cyc = tc * 7 + ph, sw = Math.sin(cyc * TAU / 2);  // run cycle on twos
  push(); translate(x, y); scale(s);
  fillOnly(ell(0, 0, 120, 22, 24), C.shadow, { boil: .3, alpha: .7 });
  // legs
  const legs = k => noodle([k * 10, -190], [k * 10 + sw * k * 70, -Math.max(0, sw * k) * 40], 16 * k, 42, 34);
  shape(legs(-1), { fill: pal.rs, lw: 7 });
  shape(legs(1), { fill: pal.r, lw: 7 });
  // body, hunched forward
  push(); translate(0, -190); rotate(.38 + Math.sin(cyc * TAU) * .03);
  const back = noodle([-10, -10], [reach * 40 + 120, -190], 0, 40, 30);
  shape(back, { fill: pal.ss, lw: 7 });                                   // far arm
  const torso = spline([[-60, 0], [-70, -110], [-40, -200], [30, -210], [65, -120], [55, 0]]);
  shape(torso, { fill: pal.r, lw: 7, shade: () => {
    fillOnly(rect(-90, -220, 40, 240), pal.rs, { boil: .4 });
    fillOnly([[-70, -10], [-40, 26], [-15, -8], [10, 30], [35, -6], [60, 22], [70, -20], [-70, -20]], pal.r, { boil: .6 });
  } });
  stroke([[-62, -5], [-40, 26], [-15, -8], [10, 30], [35, -6], [58, 22]], 6);   // torn hem
  // head
  push(); translate(10, -225); rotate(-.25 + Math.sin(cyc * TAU / 2 + 1) * .08);
  const head = spline([[-50, 10], [-62, -40], [-30, -88], [20, -92], [58, -55], [62, 0], [30, 40], [-20, 42]]);
  shape(head, { fill: pal.s, lw: 7, shade: () => fillOnly(ell(-40, 10, 40, 60, 20), pal.ss, { boil: .4 }) });
  eye(8, -38, 24, 26, { lid: .35, skin: pal.s, look: [.6, .1], pupil: 4 });
  eye(42, -34, 14, 15, { lid: .15, skin: pal.s, look: [.6, .2], pupil: 3.5 });
  mouth(25, 8, 44, { o: .55 + Math.sin(cyc * 3) * .15, sm: -.3, skew: .4, teeth: true, tongue: false });
  stroke([[-20, -88], [-30, -120], [-14, -112]], 5, { boil: 1.4 });     // stray hairs
  stroke([[0, -92], [6, -126]], 5, { boil: 1.4 });
  pop();
  // near arm reaching for the hero
  const a = [-5, -170], hnd = [140 + reach * 50, -215 + Math.sin(cyc * TAU / 2) * 22];
  shape(noodle(a, hnd, -12, 40, 30), { fill: pal.s, lw: 7 });
  hand(hnd[0] + 8, hnd[1], -.1, 22, pal.s);
  pop(); pop();
}

// ——— hero: helmet-headed courier. P = pose (all numeric, blended between keys; legs 'smear' is the run's comic smear) ———
const RUN = { legs: 'smear', lean: .42, sx: 1, sy: 1, hip: 210, f1: [0, 0], f2: [0, 0], armFwd: 0, sparkle: 0, look: null, mo: null, panic: 1, head: -.35 };
function sparkEye(cx, cy, rx, ry, t, k, pop_) {
  shape(ell(cx, cy, rx, ry, 36), { fill: '#ffffff', lw: 6, shade: () => {
    const r = ry * (.55 + .12 * Math.sin(Math.floor(t * 12) * 2.3 + k)) * pop_;
    const st = n => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2 + n, q = i % 2 ? r * .32 : r; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return p; };
    shape(st(Math.floor(t * 12) % 2 * .25), { fill: C.star, lw: 4 });
    dot(cx + rx * .4, cy - ry * .45, 5, '#ffffff');
  } });
}
function hero(x, y, s, t, P = RUN) {
  const tc = tw(t), panic = P.panic * (1 + (t > GLANCE[0] && t < GLANCE[1] ? .6 : 0));
  const jx = jit(t, 1, 4 * panic), jy = jit(t, 2, 3 * panic), bob = P.legs === 'smear' ? Math.abs(Math.sin(tc * 30)) * 10 : 0;
  const skin = P.skin || C.skin, skinS = P.skinS || C.skinS;
  push(); translate(x + jx, y + jy); scale(s); if (P.flip < 0) scale(-1, 1);
  fillOnly(ell(-10, 0, 150, 24, 24), C.shadow, { boil: .3, alpha: .75 });
  scale(P.sx, P.sy);
  if (P.legs === 'smear') {   // smear wheel: legs spun into a blur, spokes and two shoes jump angle every drawing
    push(); translate(0, -118 - bob * .3);
    const a0 = Math.floor(t * 12) * 2.25;
    shape(ell(0, 0, 112, 104, 40), { fill: C.suit, line: null, alpha: .55 });
    for (let i = 0; i < 5; i++) stroke(arc(0, 0, 40 + i * 18, 37 + i * 17, a0 + i * 1.7, a0 + i * 1.7 + 2.0, 18), i % 2 ? 5 : 7, { boil: 1.3 });
    for (const k of [0, Math.PI]) {
      push(); translate(Math.cos(a0 + k) * 95, Math.sin(a0 + k) * 88); rotate(a0 + k + Math.PI / 2);
      shape(spline([[-34, -14], [26, -20], [44, 0], [24, 16], [-34, 14]]), { fill: C.shoe, lw: 6 });
      pop();
    }
    pop();
  } else {                     // real legs: hip → feet, shoes flat on the foot target
    for (const [f, col, k] of [[P.f2, C.suitS, -1], [P.f1, C.suit, 1]]) {
      const hp_ = [k * 14, -P.hip];
      shape(noodle(hp_, f, 26 * k, 56, 44), { fill: col, lw: 7 });
      shape(spline([[f[0] - 30, f[1] - 26], [f[0] + 30, f[1] - 30], [f[0] + 52, f[1] - 4], [f[0] + 30, f[1] + 6], [f[0] - 30, f[1] + 4]]), { fill: C.shoe, lw: 6 });
    }
  }
  push(); translate(0, -P.hip - bob); rotate(P.lean);
  push(); translate(-120, -120); rotate(-.08);   // delivery box strapped on the back
  shape(rr(-60, -80, 115, 150, 8), { fill: C.box, lw: 7, shade: () => fillOnly(rect(-62, 20, 120, 60), C.boxS, { boil: .3 }) });
  fillOnly(rect(-12, -82, 24, 154), C.tape, { boil: .3 }); stroke([[-12, -80], [-12, 70]], 4); stroke([[12, -80], [12, 70]], 4);
  pop();
  const fl = Math.sin(tc * 26) * (1 - P.armFwd), A = P.armFwd;
  const fh = P.fh || [lerp(-150 + fl * 40, 175, A), lerp(-250 - fl * 70, -215, A)];
  shape(noodle([-10, -170], fh, lerp(30, -10, A), 40, 32), { fill: C.suitS, lw: 7 }); hand(fh[0], fh[1], P.fh ? (P.bat ?? 0) : lerp(3.6 + fl * .4, -.1, A), 22, skinS);
  const torso = spline([[-85, 20], [-95, -60], [-70, -170], [-20, -225], [45, -215], [80, -140], [92, -40], [70, 25]]);
  shape(torso, { fill: C.suit, lw: 7, shade: () => {
    fillOnly(spline([[-100, 30], [-110, -80], [-80, -200], [-40, -230], [-55, -120], [-50, 30]]), C.suitS, { boil: .4 });
    fillOnly(rect(-100, -10, 200, 34), C.suitS, { boil: .3 });
  } });
  stroke([[25, -205], [35, -20]], 5);
  shape(rr(-10, -50, 46, 30, 6), { fill: '#e8e0d0', lw: 5 });
  const nh = P.nh || [lerp(-120 - fl * 50, 200, A), lerp(-150 + fl * 60, -160, A)];
  shape(noodle([10, -175], nh, lerp(-26, 10, A), 44, 34), { fill: C.suit, lw: 7 }); if (P.bat != null) bat(nh[0], nh[1], P.bat, P.batBlur || 0);
  hand(nh[0], nh[1], P.nh ? (P.bat ?? 0) : lerp(3.2 - fl * .5, .1, A), 24, skin);
  push(); translate(10, -250); rotate(P.head);
  shape(rr(-70, -20, 140, 36, 14), { fill: '#9aa4ad', lw: 7 });
  const look = P.look || (t > GLANCE[0] && t < GLANCE[1] ? [-1, -.1] : [.55, -.05]);
  push(); translate(0, -95);
  shape(ell(0, 0, 88, 84, 40), { fill: skin, lw: 7, shade: () => fillOnly(ell(-55, 20, 50, 80, 24), skinS, { boil: .4 }) });
  const big = panic > 1 ? 1.12 : 1;
  if (P.sparkle > 0) { sparkEye(18, -18, 36, 44, t, 0, P.sparkle); sparkEye(64, -14, 30, 40, t, 1, P.sparkle); }
  else {
    eye(18, -18, 34 * big, 42 * big, { look, pupil: P.pupil || (panic > 1 ? 3 : 4), jitter: jit(t, 3, 2.5 * panic), lower: .05, lid: P.lid || 0, skin });
    eye(64, -14, 28 * big, 38 * big, { look, pupil: P.pupil || (panic > 1 ? 3 : 4), jitter: jit(t, 4, 2.5 * panic), lower: .05, lid: P.lid || 0, skin });
  }
  const br = P.sparkle > 0 ? 18 : 0;                                       // brows lift into delight
  stroke([[-6, -62 - br], [32, -80 - br * .5]], 9);
  stroke([[50, -80 - br * .5], [88, -60 - br]], 9);
  const mo = P.mo || { o: .85 + Math.abs(Math.sin(tc * 19)) * .25 + (panic > 1 ? .2 : 0), w: 1.1, sm: -.4 };
  mouth(44, 42, 74, { teeth: true, tongue: true, ...mo });
  if (P.panic > 0) for (const [sx, sy, a] of [[-70, -70, -.6], [110, -60, .5], [118, 10, .1]]) stroke([[sx, sy], [sx + Math.cos(a) * 22, sy + Math.sin(a) * 22]], 5, { boil: 1.5 });
  helmet(t);
  pop(); pop(); pop();
  pop();
}
// baseball bat held at the hand; a = direction in torso space (0 = forward); blur fans ghost copies behind a swing
function bat(hx, hy, a, blur) {
  push(); translate(hx, hy); rotate(a);
  for (let i = 3; i >= 1; i--) if (blur > 0) { push(); rotate(-blur * i * .28); shape(spline([[-30, -11], [120, -13], [300, -24], [330, 0], [300, 24], [120, 13], [-30, 11]]), { fill: C.bat, line: null, alpha: .18 * (4 - i) }); pop(); }
  shape(spline([[-30, -11], [120, -13], [300, -24], [330, 0], [300, 24], [120, 13], [-30, 11]]), { fill: C.bat, lw: 7,
    shade: () => fillOnly(rect(-40, 4, 400, 30), C.batD, { boil: .3 }) });
  stroke([[-6, -12], [-6, 12]], 5); stroke([[10, -12], [10, 12]], 5);
  pop();
}
function helmet(t) {   // bubble helmet over the head: pale glass, highlight arc, antenna with a bulb
  shape(ell(8, -10, 128, 122, 56), { fill: C.glass, line: null, alpha: .28 });
  stroke(ell(8, -10, 128, 122, 56).concat([ell(8, -10, 128, 122, 56)[0]]), 7);
  stroke(arc(8, -10, 104, 98, -2.6, -1.7, 14), 9, { line: '#ffffff' });
  stroke([[-30, -128], [-52, -185]], 6, { boil: 1.4 });
  shape(ell(-54, -192, 13, 13, 16), { fill: Math.floor(t * 6) % 2 ? '#ff4a3a' : '#8a2a2a', lw: 5 });
}

// hero running straight at the camera; turn 0 = facing us, 1 = head turned to screen-right
function heroFront(x, y, s, t, turn, sparkle) {
  const tc = tw(t), bob = Math.abs(Math.sin(tc * 30)) * 14, fl = Math.sin(tc * 26), jx = jit(t, 5, sparkle ? 1 : 4);
  push(); translate(x + jx, y); scale(s);
  fillOnly(ell(0, 0, 140, 26, 24), C.shadow, { boil: .3, alpha: .75 });
  push(); translate(0, -120 - bob * .3);                                  // smear seen head-on: a tall blur
  const a0 = Math.floor(t * 12) * 2.25;
  shape(ell(0, 0, 70, 110, 32), { fill: C.suit, line: null, alpha: .55 });
  for (let i = 0; i < 4; i++) stroke(arc(0, 0, 25 + i * 14, 50 + i * 20, a0 + i * 1.9, a0 + i * 1.9 + 2.2, 16), i % 2 ? 5 : 7, { boil: 1.3 });
  for (const k of [-1, 1]) shape(ell(k * 34, Math.sin(a0 + (k > 0 ? 0 : Math.PI)) * 80, 30, 22, 18), { fill: C.shoe, lw: 6 });
  pop();
  push(); translate(0, -215 - bob); rotate(-.04 * fl);
  shape(rr(-95, -250, 190, 120, 10), { fill: C.box, lw: 7 });              // box peeking over the shoulders
  for (const k of [-1, 1]) {                                               // arms flailing out to the sides
    const h_ = [k * (150 + fl * k * 30), -230 - fl * k * 60];
    shape(noodle([k * 70, -170], h_, k * 20, 42, 32), { fill: k > 0 ? C.suit : C.suitS, lw: 7 }); hand(h_[0], h_[1], k > 0 ? -.6 : 3.7, 22, C.skin);
  }
  shape(spline([[-90, 20], [-108, -90], [-92, -190], [0, -228], [92, -190], [108, -90], [90, 20]]), { fill: C.suit, lw: 7,
    shade: () => fillOnly(spline([[-110, 30], [-115, -80], [-80, -190], [-50, -200], [-60, -80], [-55, 30]]), C.suitS, { boil: .4 }) });
  stroke([[0, -205], [0, -10]], 5);
  push(); translate(0, -240); shape(rr(-70, -20, 140, 36, 14), { fill: '#9aa4ad', lw: 7 });
  push(); translate(turn * 14, -95); rotate(turn * .1);
  shape(ell(0, 0, 88, 84, 40), { fill: C.skin, lw: 7 });
  const ox = turn * 26, look = [lerp(0, 1, turn), -.05];
  if (sparkle > 0) { sparkEye(-30 + ox, -16, 36, 44, t, 0, sparkle); sparkEye(32 + ox, -16, 36, 44, t, 1, sparkle); }
  else { eye(-30 + ox, -16, 34, 42, { look, pupil: 3.5, jitter: jit(t, 6, 3) }); eye(32 + ox, -16, 34, 42, { look, pupil: 3.5, jitter: jit(t, 7, 3) }); }
  const br = sparkle > 0 ? 18 : 0;
  stroke([[-62 + ox, -64 - br], [-14 + ox, -84 - br * .5]], 9); stroke([[14 + ox, -84 - br * .5], [62 + ox, -64 - br]], 9);
  mouth(ox, 44, 70, sparkle > 0 ? { o: .55, w: 1.25, sm: .9 } : { o: .8 + Math.abs(Math.sin(tc * 19)) * .2, w: 1, sm: -.4 });
  shape(ell(0, -10, 128, 122, 56), { fill: C.glass, line: null, alpha: .28 });
  stroke(ell(0, -10, 128, 122, 56).concat([ell(0, -10, 128, 122, 56)[0]]), 7);
  stroke(arc(0, -10, 104, 98, -2.6, -1.7, 14), 9, { line: '#ffffff' });
  stroke([[40, -128], [62, -185]], 6, { boil: 1.4 });
  shape(ell(64, -192, 13, 13, 16), { fill: Math.floor(t * 6) % 2 ? '#ff4a3a' : '#8a2a2a', lw: 5 });
  pop(); pop(); pop(); pop();
}
// a zombie lurching at the camera
function zombieFront(x, y, s, t, pal, ph) {
  const cyc = tw(t) * 7 + ph, sw = Math.sin(cyc * TAU / 2);
  push(); translate(x, y); scale(s);
  fillOnly(ell(0, 0, 90, 18, 20), C.shadow, { boil: .3, alpha: .7 });
  for (const k of [-1, 1]) shape(noodle([k * 25, -170], [k * 40, -Math.max(0, sw * k) * 30], k * 10, 40, 32), { fill: k > 0 ? pal.r : pal.rs, lw: 7 });
  push(); translate(0, -170 + Math.abs(sw) * 6); rotate(sw * .06);
  shape(spline([[-65, 0], [-70, -110], [-40, -190], [40, -190], [70, -110], [65, 0]]), { fill: pal.r, lw: 7,
    shade: () => fillOnly(rect(-90, -200, 45, 220), pal.rs, { boil: .4 }) });
  for (const k of [-1, 1]) {
    const h_ = [k * 75, -150 + k * sw * 20];
    shape(noodle([k * 55, -160], h_, 0, 38, 30), { fill: pal.s, lw: 7 }); shape(ell(h_[0], h_[1], 30, 34, 18), { fill: pal.s, lw: 6 });
  }
  push(); translate(0, -235); rotate(-.15 + sw * .1);
  shape(spline([[-58, 20], [-66, -40], [-30, -88], [25, -90], [62, -45], [58, 15], [0, 45]]), { fill: pal.s, lw: 7 });
  eye(-24, -30, 22, 24, { lid: .35, skin: pal.s, look: [0, .1], pupil: 4 }); eye(22, -26, 14, 15, { lid: .15, skin: pal.s, pupil: 3.5 });
  mouth(0, 14, 44, { o: .6, sm: -.3, skew: .3, tongue: false });
  pop(); pop(); pop();
}
// wooden crate full of baseball bats; shine 0..1 pops glints on the bats
function crate(x, y, s, t, shine) {
  push(); translate(x, y); scale(s);
  fillOnly(ell(0, 0, 230, 30, 24), C.shadow, { boil: .3, alpha: .75 });
  const bats = [[-120, -.32, C.bat], [-60, -.15, C.metal], [0, .02, C.bat], [55, .18, C.batD], [115, .34, C.metal], [-25, -.05, C.batD]];
  for (const [bx, a, col] of bats) {                                         // bats behind the front planks
    push(); translate(bx * .8, -220); rotate(a);
    shape(spline([[-12, 120], [-14, 0], [-24, -150], [-22, -250], [0, -275], [22, -250], [24, -150], [14, 0], [12, 120]]), { fill: col, lw: 7,
      shade: () => fillOnly(rect(4, -300, 40, 440), col === C.metal ? '#8e98a6' : '#a86d3a', { boil: .3, alpha: .8 }) });
    stroke([[-16, -40], [16, -40]], 5); stroke([[-15, -20], [15, -20]], 5);   // grip tape
    pop();
  }
  shape(rr(-210, -260, 420, 260, 10), { fill: C.crate, lw: 8, shade: () => {
    for (let i = 0; i < 3; i++) fillOnly(rect(-212, -260 + i * 88, 424, 10), C.crateS, { boil: .3 });
    fillOnly(rect(120, -262, 92, 264), C.crateS, { boil: .3, alpha: .6 });
  } });
  for (let i = 1; i < 3; i++) stroke([[-205, -260 + i * 87], [205, -260 + i * 87]], 6);
  stroke([[-200, -250], [200, -10]], 9); stroke([[-200, -10], [200, -250]], 9);   // cross brace
  shape(rr(-110, -175, 220, 90, 8), { fill: C.crate, lw: 6 });
  text('BATS', 0, -128, { font: '900 74px Impact, "Arial Black", sans-serif', fill: '#3a2316' });
  if (shine > 0) for (let i = 0; i < 5; i++) {                                 // glints pop one by one on the 12 fps grid
    const k = Math.floor(t * 12) + i * 3, on = (k % 5 === i % 5);
    if (!on) continue;
    const gx = -150 + hash(i + 1) * 300, gy = -430 - hash(i + 4) * 180, r = (40 + hash(k) * 30) * shine;
    const p = []; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, q = j % 2 ? r * .22 : r; p.push([gx + Math.cos(a) * q, gy + Math.sin(a) * q]); }
    shape(p, { fill: C.star, lw: 5 });
  }
  pop();
}

// sweat drops flung off the helmet, each one launched on a drawing and falling back-left
function sweatDrops(hx, hy, s, t) {
  for (let i = 0; i < 14; i++) {
    const born = i * .15 - .3, age = tw(t) - born;
    if (age < 0 || age > .55) continue;
    const vx = -620 - hash(i) * 240, vy = -420 - hash(i + 5) * 220;
    const x = hx + (60 + vx * age) * s, y = hy + (-560 + vy * age + 1500 * age * age) * s;
    sweat(x, y, 2.1 * s);
  }
}
// foreground speed lines
function speed(t) {
  for (let i = 0; i < 6; i++) {
    const y = 600 + hash(i) * 1200, len = 140 + hash(i + 2) * 200, x = ((hash(i + 7) * 1400 - tw(t) * 2600) % 1500 + 1500) % 1500 - 200;
    stroke([[x, y], [x + len, y]], 5, { line: '#f7e1d0', boil: .6, alpha: .7 });
  }
}

// ——— Scene 2 timing (seconds) ———
const S2 = 2.0, PING = 2.8, CUT_B = 3.2, CUT_C = 4.0, STOP = 4.7, LUNGE = 5.2;

function scene1(t) {
  const scroll = SPEED * t, z = lerp(1.2, 1.28, ss(t / S2));
  push(); translate(W / 2, 1560); scale(z); translate(-W / 2 - 40, -1560 + 60);
  sky(scroll); roofs(scroll);
  giant(t); dustCloud(t, scroll, false);
  fence(scroll); road(scroll);
  dustCloud(t, scroll, true);
  const gain = ss(t / S2);
  zombie(150, 1500, .78, t, ZC[1], .3, .2);
  zombie(-40, 1540, .85, t, ZC[2], .7, .4);
  zombie(300 + gain * 40, 1600, .92, t, ZC[0], 0, .6 + gain * .4);
  const hx = lerp(560, 640, ss(t / S2)), hy = 1640;
  sweatDrops(hx, hy, 1.05, t);
  hero(hx, hy, 1.05, t);
  zombie(10 + gain * 70, 1720, 1.02, t, ZC[2], 1.4, .9 + gain * .5);
  pop();
  speed(t);
}

// Shot 2A: head-on, the camera dollies back ahead of the hero; he turns, sees, eyes go sparkly
const VP = [540, 1180];
function frontBg(t) {
  bands(C.sky, 0, 1180);
  shape(ell(540, 1150, 150, 150, 48), { fill: C.sun, lw: 6, boil: .6 });
  for (let k = -4; k <= 4; k++) if (k) {                                    // houses lined up toward the horizon
    const x = 540 + k * 150 + Math.sign(k) * 40, hgt = 90 + hash(k + 20) * 60, w = 120;
    shape([[x - w / 2, 1190], [x - w / 2, 1190 - hgt], [x, 1190 - hgt - 50], [x + w / 2, 1190 - hgt], [x + w / 2, 1190]], { fill: C.roofs, lw: 5, boil: .6 });
    if (hash(k + 30) > .4) fillOnly(rect(x - 14, 1190 - hgt + 25, 26, 28), C.win, { boil: .3 });
  }
  shape([[-60, 1180], [1140, 1180], [1140, 1960], [-60, 1960]], { fill: C.walk, lw: 5, boil: .4 });
  shape([[470, 1180], [610, 1180], [1500, 1960], [-420, 1960]], { fill: C.road, lw: 6, boil: .4 });
  const u2y = u => VP[1] + 780 * u * u;
  for (let i = 0; i < 7; i++) {                                             // lane dashes rush toward us
    const u = ((i / 7 + t * .9) % 1), u1 = Math.min(1.15, u + .06), y0 = u2y(u), y1 = u2y(u1);
    shape([[540 - 3 - 14 * u, y0], [540 + 3 + 14 * u, y0], [540 + 3 + 14 * u1, y1], [540 - 3 - 14 * u1, y1]], { fill: C.lane, lw: 4, boil: .4 });
  }
  for (const k of [-1, 1]) for (let i = 0; i < 8; i++) {                     // fence posts streaming past both sides
    const u = ((i / 8 + t * .9) % 1), y = u2y(u), x = 540 + k * (90 + 1100 * u * u), hgt = 30 + 260 * u * u, w = 8 + 40 * u * u;
    shape(rect(x - w / 2, y - hgt, w, hgt), { fill: C.fence, lw: 3 + 3 * u, boil: .5 });
  }
}
function shotA(t) {
  const lt = t - S2, turn = ss(seg(t, 2.42, 2.62)), sparkle = t >= PING ? back(seg(t, PING, PING + .17), 2.2) : 0;
  const z = 1 + .14 * eo(seg(t, PING, PING + .2));                          // rush-in on the sparkle
  push(); translate(540, 1080); scale(z); translate(-540, -1080);
  frontBg(t);
  giant(t, 540, 1200, .38);
  for (let i = 0; i < 5; i++) {                                             // dust kicked up by the horde
    const x = 300 + i * 120 + Math.sin(t * 2 + i) * 10, r = 80 + hash(i + 40) * 40;
    shape(ell(x, 1300 - hash(i + 41) * 30, r, r * .7, 26), { fill: C.dust, lw: 5, boil: 1.2 });
  }
  zombieFront(330, 1380, .45, t, ZC[1], .3); zombieFront(760, 1385, .45, t, ZC[0], 1.1);
  zombieFront(560, 1400, .5, t, ZC[2], .6);
  heroFront(540, 1760, 1.22, t, turn, sparkle);
  if (sparkle > 0) for (let i = 0; i < 6; i++) {                             // "ping" burst lines around the helmet
    const a = i / 6 * TAU + .3, r0 = 200 * sparkle, r1 = r0 + 70 * clamp(1 - (t - PING) / .4);
    if (t - PING < .4) stroke([[560 + Math.cos(a) * r0, 1060 + Math.sin(a) * r0], [560 + Math.cos(a) * r1, 1060 + Math.sin(a) * r1]], 9, { line: C.star });
  }
  pop();
  void lt;
}
// Shot 2B: insert on the crate; the camera keeps pushing in (he's still running at it)
function shotB(t) {
  const u = seg(t, CUT_B, CUT_C), sc = SPEED * 3.2 + 260 * u;
  const z = lerp(1.0, 1.18, eio(u));
  push(); translate(540, 1500); scale(z); translate(-540, -1500);
  sky(sc); roofs(sc); fence(sc); road(sc);
  for (let i = 0; i < 7; i++) {                                             // flat "heavenly" rays (not a glow)
    const a = -Math.PI / 2 + (i - 3) * .3 + Math.sin(t * 2) * .03;
    shape([[540, 1300], [540 + Math.cos(a - .07) * 1400, 1300 + Math.sin(a - .07) * 1400], [540 + Math.cos(a + .07) * 1400, 1300 + Math.sin(a + .07) * 1400]], { fill: '#fff1c4', line: null, alpha: .22, boil: .3 });
  }
  crate(540, 1640, 1.5, t, 1);
  pop();
}
// Shot 2C: side again; brake with squash & stretch and a dust storm, then the lunge
const POSE = {
  brake: { legs: 'legs', lean: -.5, sx: 1, sy: 1, hip: 160, f1: [150, -6], f2: [85, -4], armFwd: 0, sparkle: 1, head: .25, panic: .5, mo: { o: .3, w: 1.25, sm: -.5, skew: .2 } },
  stand: { legs: 'legs', lean: .05, sx: 1, sy: 1, hip: 205, f1: [40, 0], f2: [-30, 0], armFwd: 0, sparkle: 1, head: -.1, panic: 0, mo: { o: .5, w: 1.1, sm: .8 } },
  crouch: { legs: 'legs', lean: .35, sx: 1.12, sy: .82, hip: 140, f1: [75, 0], f2: [-65, 0], armFwd: .2, sparkle: 1, head: -.3, panic: 0, mo: { o: .2, w: 1.2, sm: .9 } },
  lunge: { legs: "legs", lean: 1.05, sx: 1.22, sy: .86, hip: 200, f1: [-210, -90], f2: [-170, -30], armFwd: 1, sparkle: 1, head: -1.0, panic: 0, mo: { o: .8, w: 1.2, sm: .9 } },
};
function blend(A, B, u) {
  const o = { ...B };
  for (const k in A) {
    if (typeof A[k] === 'number') o[k] = lerp(A[k], B[k], u);
    else if (Array.isArray(A[k])) o[k] = A[k].map((v, i) => lerp(v, B[k][i], u));
    else if (A[k] && typeof A[k] === 'object') o[k] = blend(A[k], B[k], u);
  }
  return o;
}
function poseC(t) {
  let P;
  if (t < STOP) P = { ...POSE.brake };
  else if (t < 4.85) P = blend(POSE.brake, POSE.stand, eio(seg(t, STOP, 4.85)));
  else if (t < 5.1) P = blend(POSE.stand, POSE.crouch, eo(seg(t, 4.85, 5.1)));
  else if (t < LUNGE) P = { ...POSE.crouch };
  else P = blend(POSE.crouch, POSE.lunge, eo(seg(t, LUNGE, LUNGE + .14)));
  if (t < STOP) { const d = t - CUT_C, q = .2 * Math.cos(TAU * d / .3) * Math.exp(-d / .25); P.sx *= 1 + q; P.sy *= 1 - q; }   // impact squash, decaying
  if (t >= LUNGE) { const d = seg(t, LUNGE + .14, LUNGE + .45); P.sx = lerp(P.sx, 1, d); P.sy = lerp(P.sy, 1, d); }
  return P;
}
const camC = t => SPEED * .7 / 3 * eo(seg(t, CUT_C, STOP)) + 220 * eio(seg(t, LUNGE, DUR));   // decelerates with him (run speed at the cut), then follows the lunge
function heroXC(t) {
  if (t < LUNGE) return lerp(540, 600, eo(seg(t, CUT_C, STOP)));
  return lerp(600, 720, eo(seg(t, LUNGE, 5.85)));
}
function shotC(t) {
  const pos = camC(t), sc = SPEED * 4 + pos;
  push(); translate(W / 2, 1560); scale(1.2); translate(-W / 2 - 40, -1500);
  sky(sc); roofs(sc); giant(t, 300 - pos * .3, 1235, .82); dustCloud(t, sc, false); fence(sc); road(sc);
  const hx = heroXC(t) - 220 * eio(seg(t, LUNGE, DUR)), hy = 1640 - Math.sin(Math.PI * seg(t, LUNGE, 5.85)) * 150, s = 1.05;
  // skid marks: from where the heels dug in to where they are now
  const foot = tt => heroXC(tt) + 150 * s + camC(tt), x0 = foot(CUT_C) - pos, x1 = foot(Math.min(t, STOP)) - pos;
  for (const dy of [-4, 10]) stroke([[x0, 1640 + dy], [Math.max(x0 + 1, x1), 1640 + dy]], 8, { line: '#2e1e30' });
  crate(1138 - pos, 1650, .9, t, t > LUNGE ? 1 : .5);
  // the horde arrives from the left, gaining
  const zx = -420 + 620 * eo(seg(t, 4.3, 6.0));
  zombie(zx - 140, 1560, .85, t, ZC[1], .3, .5); zombie(zx, 1610, .95, t, ZC[0], 0, .8);
  hero(hx, hy, s, t, poseC(t));
  // brake dust: a puff on every drawing while the heels dig in, each grows and drifts back
  for (let i = 0; i < 9; i++) {
    const born = CUT_C + i / 12, age = tw(t) - born;
    if (age < 0 || age > .65) continue;
    const r = 40 + 100 * eo(age / .65) * (.7 + hash(i) * .5), wx = foot(born) - pos - age * (120 + hash(i + 3) * 200) - hash(i + 5) * 60;
    const wy = 1630 - age * (60 + hash(i + 7) * 160) - hash(i + 9) * 40;
    shape(ell(wx - r * .3, wy - r * .3, r, r * .75, 26), { fill: C.dust, lw: 6, alpha: 1 - ei(age / .65), boil: 1.2,
      shade: () => fillOnly(ell(wx - r * .5, wy, r * .8, r * .4, 20), C.dustS, { boil: .5 }) });
  }
  if (t < 4.4) speed(t);
  pop();
}

// ——— Scene 3: rule of three, #1 the bat (6.0–14.0 s) ———
const S3 = 6.0, TURN3 = 6.45, HIT1 = 7.45, SPIN0 = 8.0, SPIN1 = 8.5, HIT2 = 8.6, SMUG = 9.2, ZOOM0 = 10.0, ZOOM1 = 11.2, CLOSE = 11.8, RETREAT = 12.6;
const HOLD = 2 / 24;                                                        // hit-stop on each impact
const ht = t => t - Math.min(Math.max(t - HIT1, 0), HOLD) - Math.min(Math.max(t - HIT2, 0), HOLD);
const BASE = { legs: 'legs', lean: .05, sx: 1, sy: 1, hip: 200, f1: [60, 0], f2: [-70, 0], nh: [60, -180], fh: [40, -190], bat: -1.2, head: -.1, panic: 0, sparkle: 0,
  mo: { o: .1, w: 1, sm: .5, skew: .2 }, pupil: 4, lid: 0, look: [.6, 0], armFwd: 0 };
const K3 = (o) => ({ ...BASE, ...o, mo: { ...BASE.mo, ...(o.mo || {}) } });
const CONTACT = K3({ lean: .35, hip: 190, sx: 1.1, sy: .95, f1: [100, 0], f2: [-80, 0], nh: [170, -190], fh: [150, -185], bat: .15, head: -.3, mo: { o: .5, w: 1.1, sm: .3, skew: 0 } });
const SHOULDER = K3({ lean: -.05, nh: [50, -215], fh: [30, -210], bat: -2.3, head: .05, mo: { o: 0, w: .9, sm: .7, skew: .6 }, lid: .45, look: [.4, 0] });
const KEYS3 = [
  [6.00, K3({ lean: .5, hip: 150, f1: [70, 0], f2: [-60, 0], nh: [170, -40], fh: [150, -50], bat: -1.57, head: -.4, mo: { o: .6, w: 1.2, sm: .9, skew: 0 } })],
  [6.40, K3({ lean: .1, nh: [70, -260], fh: [50, -250], bat: -1.57, head: -.2, mo: { o: .6, w: 1.2, sm: .9, skew: 0 } })],
  [6.50, K3({})], [6.85, K3({})],
  [7.25, K3({ lean: -.2, hip: 185, sx: 1.05, sy: .92, f1: [95, 0], f2: [-95, 0], nh: [-60, -300], fh: [-40, -290], bat: -2.5, head: -.05, mo: { o: .1, w: .8, sm: -.2, skew: 0 } })],
  [7.42, CONTACT],
  [7.75, K3({ lean: .2, nh: [80, -280], fh: [60, -270], bat: -2.9, mo: { o: .3, w: 1, sm: .6, skew: 0 } })],
  [SPIN0, K3({ lean: .25, nh: [150, -200], fh: [130, -195], bat: 0, mo: { o: .5, w: 1.1, sm: .6, skew: 0 } })],
  [SPIN1, K3({ lean: .25, nh: [150, -200], fh: [130, -195], bat: 0, mo: { o: .5, w: 1.1, sm: .6, skew: 0 } })],
  [8.57, CONTACT],
  [8.9, K3({ lean: .2, nh: [80, -280], fh: [60, -270], bat: -2.9, mo: { o: .3, w: 1, sm: .6, skew: 0 } })],
  [SMUG, SHOULDER], [11.9, SHOULDER],
  [12.3, K3({ ...SHOULDER, mo: { o: .06, w: .7, sm: -.15, skew: .6 }, lid: 0, pupil: 2.5, panic: .5, look: [-.8, 0] })],
  [RETREAT, K3({ lean: -.35, nh: [130, -250], fh: [110, -240], bat: -1.0, mo: { o: .9, w: 1, sm: -.4, skew: 0 }, pupil: 3, panic: 1, look: [.3, 0] })],
  [DUR, K3({ lean: -.35, nh: [130, -250], fh: [110, -240], bat: -1.0, mo: { o: .9, w: 1, sm: -.4, skew: 0 }, pupil: 3, panic: 1, look: [.3, 0] })],
];
const hexLerp = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), u)).toString(16).padStart(2, '0')).join('');
function pose3(t) {
  const tc = ht(t);
  let i = 0; while (i < KEYS3.length - 2 && KEYS3[i + 1][0] <= tc) i++;
  const [ta, A] = KEYS3[i], [tb, B] = KEYS3[i + 1];
  const u = seg(tc, ta, tb), P = blend(A, B, tb - ta < .2 ? eo(u) : eio(u));   // fast keys snap out, slow ones ease
  P.sparkle = tc < TURN3 ? 1 : 0;
  P.legs = tc >= RETREAT ? 'smear' : 'legs';
  P.flip = tc < TURN3 ? 1 : tc < SPIN0 ? -1 : tc < SPIN1 ? (Math.floor((tc - SPIN0) * 12) % 2 ? 1 : -1) : tc < RETREAT ? 1 : -1;
  P.batBlur = (tc > 7.25 && tc < 7.5) || (tc > SPIN0 && tc < 8.62) ? 1 : 0;
  const pale = eio(seg(tc, 12.0, 12.3));
  P.skin = hexLerp(C.skin, '#e3ead6', pale); P.skinS = hexLerp(C.skinS, '#b9c7b0', pale);
  return P;
}
const heroX3 = t => t < RETREAT ? 540 : lerp(540, 1010, Math.pow(seg(t, RETREAT, DUR), 1.3));
function cam3(t) {   // [zoom, centre x, centre y]
  if (t < ZOOM0) return [1.5, 540, 1330];
  if (t < CLOSE) { const u = eio(seg(t, ZOOM0, ZOOM1)); return [lerp(1.5, .7, u), 540, lerp(1330, 1350, u)]; }
  if (t < RETREAT) return [lerp(3.1, 3.3, seg(t, CLOSE, RETREAT)), 600, 1075];          // reaction close-up
  return [.7, lerp(560, 640, seg(t, RETREAT, DUR)), 1350];
}
const HORDE = [[-200, 1560, .85, -1], [-80, 1620, .9, -1], [-150, 1740, 1.0, -1], [20, 1800, 1.05, -1], [-30, 1470, .78, -1], [-350, 1480, .8, -1], [-300, 1500, .82, -1]];
function zombieAt(x, y, s, t, pal, ph, reach, mirror, rot = 0, sq = 1) {
  push(); translate(x, y - 200 * s); rotate(rot); if (mirror) scale(-1, 1); scale(sq, 1 / sq); translate(-x, -(y - 200 * s));
  zombie(x, y, s, t, pal, ph, reach); pop();
}
function powBurst(x, y, age) {
  if (age < 0 || age > .25) return;
  const r = 130 * eo(age / .1), p = [];
  for (let j = 0; j < 16; j++) { const a = j / 16 * TAU + .2, q = j % 2 ? r * .5 : r * (1 + hash(j) * .3); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  shape(p, { fill: '#fff3b0', lw: 8 });
  shape(ell(x, y, r * .35, r * .35, 20), { fill: C.star, lw: 6 });
}
function scene3(t) {
  const [z, cx, cy] = cam3(t), sh = (Math.max(0, 1 - Math.abs(t - HIT1 - .04) / .2) + Math.max(0, 1 - Math.abs(t - HIT2 - .04) / .2)) * 14;
  push(); translate(540 + jit(t, 9, sh), 960 + jit(t, 10, sh)); scale(z); translate(-cx, -cy);
  const sb = SPEED * 4 + camC(S3);
  fillOnly(rect(-800, -1200, 2700, 1210), C.sky[0], { boil: 0 });
  sky(sb); roofs(sb); fence(sb); road(sb);
  crate(930, 1570, .75, t, 0);
  const tc = ht(t), draw = [];
  // zombie 1 from the left, zombie 2 from the right; each launched off screen by its hit
  const u1 = t - HIT1 - HOLD;
  if (u1 < 0) draw.push([1630, () => zombieAt(lerp(-250, 120, eo(seg(tc, 6.3, 7.42))), 1630, .95, t, ZC[0], 0, .8, false)]);
  else if (u1 < .8) draw.push([1630, () => zombieAt(120 - 2300 * u1, 1630 - 1500 * u1 + 1800 * u1 * u1, .95, t, ZC[0], 0, .8, false, -9 * u1, 1.25)]);
  const u2 = t - HIT2 - HOLD;
  if (u2 < 0) draw.push([1630, () => zombieAt(lerp(1350, 960, eo(seg(tc, 7.6, 8.57))), 1630, .98, t, ZC[1], .5, .8, true)]);
  else if (u2 < .8) draw.push([1630, () => zombieAt(960 + 2300 * u2, 1630 - 1500 * u2 + 1800 * u2 * u2, .98, t, ZC[1], .5, .8, true, 9 * u2, 1.25)]);
  const hin = eio(seg(t, 9.8, ZOOM1)) * 250 + Math.max(0, t - ZOOM1) * 45;
  HORDE.forEach(([x, y, s, side], i) => draw.push([y, () => zombieAt(x + (side < 0 ? hin - 250 : 250 - hin), y, s, t, ZC[i % 3], i * .37, .7, side > 0)]));
  const P = pose3(t), hx = heroX3(t);
  draw.push([1640, () => hero(hx, 1640, 1.05, t, P)]);
  draw.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
  powBurst(150, 1260, t - HIT1); powBurst(930, 1260, t - HIT2);
  if (t > SMUG && t < SMUG + .35) {                                         // a smug glint on the bat
    const r = 50 * Math.sin(Math.PI * seg(t, SMUG, SMUG + .35)), gx = 430, gy = 900, q = [];
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, rr_ = j % 2 ? r * .22 : r; q.push([gx + Math.cos(a) * rr_, gy + Math.sin(a) * rr_]); }
    shape(q, { fill: C.star, lw: 5 });
  }
  if (t > 12.15 && t < RETREAT) { const u = seg(t, 12.15, RETREAT); sweat(hx + 115, 1000 + 90 * ei(u), 3.2); }   // one fat drop slides down the glass
  pop();
}

window.DUR = DUR;
window.TEXTS = () => [];
const cv = document.getElementById('c');
cv.width = innerWidth; cv.height = innerHeight;
init(cv);
window.render = t => {
  frame(t);
  if (t < S2) scene1(t);
  else if (t < CUT_B) shotA(t);
  else if (t < CUT_C) shotB(t);
  else if (t < S3) shotC(t);
  else scene3(t);
};
// sound / cue events for the mixer (seconds)
const EV = [{ t: 0, type: 'cue', name: 'chase' }, { t: 0, type: 'scream', d: 1.95 }, { t: GLANCE[0], type: 'glance' },
  { t: S2, type: 'cut' }, { t: S2 - .02, type: 'scream2' }, { t: PING, type: 'ping' }, { t: PING, type: 'musicOff' },
  { t: CUT_B, type: 'cut' }, { t: CUT_B, type: 'choir', d: CUT_C - CUT_B }, { t: CUT_C, type: 'cut' },
  { t: CUT_C, type: 'screech', d: STOP - CUT_C }, { t: CUT_C, type: 'dust' }, { t: STOP, type: 'stop' },
  { t: 4.88, type: 'crouch' }, { t: LUNGE, type: 'lunge' }, { t: LUNGE, type: 'musicOn' }];
for (let k = 0; k < 40; k++) EV.push({ t: k * .1, type: 'step', v: (k < 32 ? .8 : .55) + hash(k) * .2 });
for (const [tt, n] of [[.12, 0], [.85, 1], [1.42, 2], [2.3, 1], [4.9, 0], [5.55, 2]]) EV.push({ t: tt, type: 'groan', n });
for (let k = 0; k < 24; k++) if (k * .25 + .05 < 3.2 || k * .25 + .05 > 4.6) EV.push({ t: k * .25 + .05, type: 'shuffle' });
for (const tt of [.70, 1.55, 2.6]) EV.push({ t: tt, type: 'giant' });
for (let i = 2; i < 14; i++) EV.push({ t: tw(i * .15 - .3 + 1 / 12), type: 'plip' });
for (const tt of [3.29, 3.45, 3.62, 3.79]) EV.push({ t: tt, type: 'glint' });
EV.push({ t: 6.15, type: 'clack' }, { t: 6.95, type: 'creak' }, { t: 7.3, type: 'swish' }, { t: HIT1, type: 'pok' }, { t: HIT1 + .03, type: 'yelp', n: 0 },
  { t: HIT1 + HOLD, type: 'fly' }, { t: SPIN0, type: 'spin' }, { t: 8.45, type: 'swish' }, { t: HIT2, type: 'pok' }, { t: HIT2 + .03, type: 'yelp', n: 1 },
  { t: HIT2 + HOLD, type: 'fly' }, { t: SMUG, type: 'sting' }, { t: ZOOM0, type: 'musicOff' }, { t: 9.8, type: 'horde', d: DUR - 9.8 },
  { t: CLOSE, type: 'cut' }, { t: 12.35, type: 'gulp' }, { t: 12.5, type: 'eep' }, { t: RETREAT, type: 'cut' }, { t: RETREAT, type: 'musicOn' });
for (let k = 0; k < 17; k++) EV.push({ t: RETREAT + k * .08, type: 'step', v: .7 + hash(k + 50) * .2 });
for (const [tt, n] of [[6.5, 1], [7.0, 2], [7.9, 0]]) EV.push({ t: tt, type: 'groan', n });
window.EV = EV.filter(e => e.t >= 0 && e.t < DUR).sort((a, b) => a.t - b.t);
window.READY = true;
