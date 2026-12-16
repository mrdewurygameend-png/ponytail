// Zombie Escalation — Scene 1 (0:00–0:02). Vertical 1080×1920, characters on twos, camera on ones.
import { clamp, lerp, seg, ss, hash, TAU } from '/core/lib.js';
import { W, H, INK, g, init, frame, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, dot, bands } from './toon.js';
import { eye, mouth, hand, sweat } from './parts.js';

const DUR = 2.0, SPEED = 1150;           // world px/s the hero runs (and the camera tracks)
const C = {
  sky: ['#3b1f4a', '#5a2a5e', '#8e3b6e', '#c25a6a', '#f0955a'], sun: '#ffd08a',
  roofs: '#4a2a52', win: '#ffd86b', fence: '#7d5670', walk: '#8a6a7a', road: '#5a4058', roadS: '#4a3448', lane: '#d9b8a0',
  dust: '#b48aa0', dustS: '#9a7088', giant: '#2c1838',
  suit: '#ff8a1f', suitS: '#d9680c', skin: '#f6c99b', skinS: '#dca274', glass: '#cfeff2', box: '#c08a4f', boxS: '#9c6a35', tape: '#f3e27a', shoe: '#2b6f77',
  shadow: '#3e2a40',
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
  shape(rect(-50, 1300, W + 100, 120), { fill: C.walk, lw: 5, boil: .5 });
  for (let k = k0; k < k0 + 18; k++) {
    const x = x0 + k * period;
    if (hash(k * 3.3) < .12) continue;                      // a broken plank
    const lean = (hash(k) - .5) * .12;
    shape([[x, 1300], [x + 8 + lean * 200, 1170], [x + 22 + lean * 200, 1150], [x + 36 + lean * 200, 1170], [x + 44, 1300]], { fill: C.fence, lw: 5, boil: .6 });
  }
  stroke([[-50, 1215], [W + 50, 1215]], 5);
}
function road(scroll) {
  shape(rect(-50, 1410, W + 100, 560), { fill: C.road, lw: 6, boil: .4 });
  fillOnly(rect(-50, 1410, W + 100, 34), C.roadS, { boil: .3 });
  const x0 = -scroll, period = 300, k0 = Math.floor(-x0 / period) - 1;
  for (let k = k0; k < k0 + 6; k++) shape(rr(x0 + k * period, 1770, 170, 26, 8), { fill: C.lane, lw: 5, boil: .5 });
  for (let k = k0 * 3; k < k0 * 3 + 16; k++) dot(x0 + k * 100 + hash(k) * 80, 1480 + hash(k + 2) * 400, 3 + hash(k + 4) * 3, C.roadS);
}

// ——— the Giant: only a limping silhouette in the dust (rewatch bait) ———
function giant(t) {
  // limp: a slow sway with a sudden dip-and-lift on the bad leg (0.70 s and 1.55 s)
  const lift = bump(t, .78, .25) + bump(t, 1.63, .25), dip = bump(t, .70, .08) + bump(t, 1.55, .08);
  push(); translate(360 + t * 14, 1235 + dip * 12 - lift * 15); rotate(-.06 + Math.sin(t * 3.6) * .05); scale(.82);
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

// ——— hero: helmet-headed courier, smear-wheel legs ———
function hero(x, y, s, t) {
  const tc = tw(t), panic = 1 + (t > GLANCE[0] && t < GLANCE[1] ? .6 : 0);
  const jx = jit(t, 1, 4 * panic), jy = jit(t, 2, 3 * panic), bob = Math.abs(Math.sin(tc * 30)) * 10;
  push(); translate(x + jx, y + jy); scale(s);
  fillOnly(ell(-10, 0, 150, 24, 24), C.shadow, { boil: .3, alpha: .75 });
  // smear wheel: legs spun into a blur, spokes and two shoes jump angle every drawing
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
  // body leaning hard forward (pivot at the hips)
  push(); translate(0, -210 - bob); rotate(.42);
  // delivery box strapped on the back
  push(); translate(-120, -120); rotate(-.08);
  shape(rr(-60, -80, 115, 150, 8), { fill: C.box, lw: 7, shade: () => fillOnly(rect(-62, 20, 120, 60), C.boxS, { boil: .3 }) });
  fillOnly(rect(-12, -82, 24, 154), C.tape, { boil: .3 }); stroke([[-12, -80], [-12, 70]], 4); stroke([[12, -80], [12, 70]], 4);
  pop();
  // far arm flailing back
  const fl = Math.sin(tc * 26);
  const fa = [-10, -170], fh = [-150 + fl * 40, -250 - fl * 70];
  shape(noodle(fa, fh, 30, 40, 32), { fill: C.suitS, lw: 7 }); hand(fh[0], fh[1], 3.6 + fl * .4, 22, C.skinS);
  // pear torso
  const torso = spline([[-85, 20], [-95, -60], [-70, -170], [-20, -225], [45, -215], [80, -140], [92, -40], [70, 25]]);
  shape(torso, { fill: C.suit, lw: 7, shade: () => {
    fillOnly(spline([[-100, 30], [-110, -80], [-80, -200], [-40, -230], [-55, -120], [-50, 30]]), C.suitS, { boil: .4 });
    fillOnly(rect(-100, -10, 200, 34), C.suitS, { boil: .3 });            // belt shadow
  } });
  stroke([[25, -205], [35, -20]], 5);                                     // zipper
  shape(rr(-10, -50, 46, 30, 6), { fill: '#e8e0d0', lw: 5 });              // name badge
  // near arm flailing back (opposite phase)
  const na = [10, -175], nh = [-120 - fl * 50, -150 + fl * 60];
  shape(noodle(na, nh, -26, 44, 34), { fill: C.suit, lw: 7 }); hand(nh[0], nh[1], 3.2 - fl * .5, 24, C.skin);
  // helmet collar + head
  push(); translate(10, -250); rotate(-.35);                                 // head stays more upright than the body
  shape(rr(-70, -20, 140, 36, 14), { fill: '#9aa4ad', lw: 7 });
  const look = t > GLANCE[0] && t < GLANCE[1] ? [-1, -.1] : [.55, -.05];
  push(); translate(0, -95);
  shape(ell(0, 0, 88, 84, 40), { fill: C.skin, lw: 7, shade: () => fillOnly(ell(-55, 20, 50, 80, 24), C.skinS, { boil: .4 }) });
  const big = panic > 1 ? 1.12 : 1;
  eye(18, -18, 34 * big, 42 * big, { look, pupil: panic > 1 ? 3 : 4, jitter: jit(t, 3, 2.5 * panic), lower: .05 });
  eye(64, -14, 28 * big, 38 * big, { look, pupil: panic > 1 ? 3 : 4, jitter: jit(t, 4, 2.5 * panic), lower: .05 });
  stroke([[-6, -62], [32, -80]], 9);                                       // brows: inner ends up = terror
  stroke([[50, -80], [88, -60]], 9);
  const scream = .85 + Math.abs(Math.sin(tc * 19)) * .25 + (panic > 1 ? .2 : 0);
  mouth(44, 42, 74, { o: scream, w: 1.1, sm: -.4, teeth: true, tongue: true });
  for (const [sx, sy, a] of [[-70, -70, -.6], [110, -60, .5], [118, 10, .1]]) stroke([[sx, sy], [sx + Math.cos(a) * 22, sy + Math.sin(a) * 22]], 5, { boil: 1.5 });  // panic ticks
  // bubble helmet over the head: pale glass, highlight arc, antenna with a bulb
  shape(ell(8, -10, 128, 122, 56), { fill: C.glass, line: null, alpha: .28 });
  stroke(ell(8, -10, 128, 122, 56).concat([ell(8, -10, 128, 122, 56)[0]]), 7);
  stroke(arc(8, -10, 104, 98, -2.6, -1.7, 14), 9, { line: '#ffffff' });
  stroke([[-30, -128], [-52, -185]], 6, { boil: 1.4 });
  shape(ell(-54, -192, 13, 13, 16), { fill: Math.floor(t * 6) % 2 ? '#ff4a3a' : '#8a2a2a', lw: 5 });
  pop(); pop(); pop();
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

window.DUR = DUR;
window.TEXTS = () => [];
const cv = document.getElementById('c');
cv.width = innerWidth; cv.height = innerHeight;
init(cv);
window.render = t => {
  frame(t);
  const scroll = SPEED * t, z = lerp(1.2, 1.28, ss(t / DUR));
  push(); translate(W / 2, 1560); scale(z); translate(-W / 2 - 40, -1560 + 60);
  sky(scroll); roofs(scroll);
  giant(t); dustCloud(t, scroll, false);
  fence(scroll); road(scroll);
  dustCloud(t, scroll, true);
  // the horde: back row first; nearest one gains on the hero
  const gain = ss(t / DUR);
  zombie(150, 1500, .78, t, ZC[1], .3, .2);
  zombie(-40, 1540, .85, t, ZC[2], .7, .4);
  zombie(300 + gain * 40, 1600, .92, t, ZC[0], 0, .6 + gain * .4);
  const hx = lerp(560, 640, ss(t / DUR)), hy = 1640;
  sweatDrops(hx, hy, 1.05, t);
  hero(hx, hy, 1.05, t);
  zombie(10 + gain * 70, 1720, 1.02, t, ZC[2], 1.4, .9 + gain * .5);   // front-left, cut by the frame edge
  pop();
  speed(t);
};
// sound / cue events for the mixer (seconds)
const EV = [{ t: 0, type: 'cue', name: 'chase' }, { t: 0, type: 'scream', d: 1.95 }, { t: GLANCE[0], type: 'glance' }];
for (let k = 0; k < 20; k++) EV.push({ t: k * .1, type: 'step', v: .8 + hash(k) * .2 });
for (const [tt, n] of [[.12, 0], [.85, 1], [1.42, 2]]) EV.push({ t: tt, type: 'groan', n });
for (let k = 0; k < 8; k++) EV.push({ t: k * .25 + .05, type: 'shuffle' });
for (const tt of [.70, 1.55]) EV.push({ t: tt, type: 'giant' });
for (let i = 2; i < 14; i++) EV.push({ t: tw(i * .15 - .3 + 1 / 12), type: 'plip' });
window.EV = EV.filter(e => e.t >= 0 && e.t < DUR).sort((a, b) => a.t - b.t);
window.READY = true;
