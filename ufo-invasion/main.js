// ถ้า UFO บุกโลก: Sci-Fi Sitcom Toon, 30 s, 1080x1920
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, reset, tx, noodle, quad } from './toon.js';
import { tao, ping, bot, puy, hand, PAL } from './chars.js';
import * as Wd from './worlds.js';

init(document.getElementById('c'));
await Promise.all([document.fonts.load('800 50px Kanit'), document.fonts.load('700 50px Kanit'), document.fonts.load('40px VT323')]);
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const q = t => Math.floor(t * 12 + 1e-6) / 12;                 // characters are drawn on twos
const vdur = id => DURS[id] ?? LINE[id].say.length * .08;

// —— timeline (the single source of truth: events, subtitles and the score read it) ——
const VO = { l1: .4, l2: 3.5, l3: 6.2, l4: 8.6, l5: 11.1, l6: 13.6, l7: 19.8, l8: 24.7 };
const SUBS = [['l1', .4, 3.2], ['l2', 3.5, 5.3], ['l3', 6.2, 8.0], ['l4', 8.6, 10.4], ['l5', 11.1, 12.95], ['l6', 13.6, 15.4], ['l7', 19.8, 22.2]];
const WIPES = [3.0, 8.0, 13.0], WIPE = .5;
const BEATS = [15.0, 16.0, 17.0];
window.DUR = 30;

function talk(t) {
  for (const [id, t0] of Object.entries(VO)) if (t >= t0 && t < t0 + vdur(id)) {
    const k = Math.floor((t - t0) * 24), lp = LIPS[id], o = lp ? (lp.o[k] ?? 0) : .5 + .4 * Math.sin(t * 20), b = lp ? (lp.b[k] ?? .5) : .5;
    return { o, w: .85 + .4 * b - .2 * o, on: true };
  }
  return { o: 0, w: 1, on: false };
}
const blinkAt = t => { const k = Math.floor(t * 12); return (k + 9) % 34 < 2; };
function cam(cx, cy, z, shake = 0, t = 0, rot = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
}
const FLOOR = 1560, TX = 540;
// base pose for Tao on twos: breathing, speech mouth, blink, small nod while talking
function T(t, o = {}) {
  const tq = q(t), m = talk(tq);
  return { x: TX, y: FLOOR, lid: .42, brow: .25, blink: blinkAt(tq), mouth: { o: m.o, w: m.w, sm: .3, skew: .5 }, sq: 1 + .008 * Math.sin(tq * 2.3), headTilt: .03 + (m.on ? (m.o - .3) * .05 : 0), look: [0, 0], ...o };
}
const armsUp = u => ({ h: [lerp(8, 92, u), lerp(215, -120, u)], bend: lerp(16, 30, u) });   // right hand raised, index-finger pose
let GP = [880, 700];                                   // gadget's screen position: where the wipe portal opens
function gadget(t, wx, wy, glow = .3) { ping(wx, wy, t, { glow }); GP = tx(wx, wy); }

// —— props ——
function broom(hx, hy, ang, t, charge, fire) {            // the "broom blaster": a broom with a funnel; tao-local space
  push(); translate(hx, hy);
  shape(noodle([-30, 80], [110, -230], 0, 14, 12), { fill: '#a87a46', lw: 6 });
  shape(spline([[-70, 140], [-50, 60], [-6, 84], [30, 70], [26, 150], [-20, 170]]), { fill: '#d9b866', lw: 6 });
  hand(30, -40, -.4, 24, PAL.skin, { fist: true });
  push(); translate(112, -236); rotate(-.2);
  shape(spline([[-26, 10], [-44, -50], [44, -50], [26, 10]]), { fill: '#8a949f', lw: 6, shade: () => fillOnly(rect(6, -60, 50, 80), '#69737e', { boil: .3 }) });
  dot(0, -52, 14 + charge * 8, '#ffb347');
  if (charge > 0) for (let i = 0; i < 5; i++) { const a = hash(Math.floor(t * 12) * 3 + i) * TAU; stroke([[0, -52], [Math.cos(a) * (30 + charge * 24), -52 + Math.sin(a) * (30 + charge * 24)]], 5, { line: '#fff3a0' }); }
  if (fire > 0) { shape(spline([[0, -50], [-24, -200], [30, -330], [-18, -470], [20, -700], [60, -620], [20, -470], [70, -330], [24, -200]]), { fill: '#fff3a0', lw: 6 }); }
  pop(); pop();
}
function ex(x, y, s, a = 1) {          // red cross stamp on the saucer's belly
  push(); translate(x, y); scale(s); stroke([[-26, -26], [26, 26]], 14, { line: '#ff3b3b' }); stroke([[26, -26], [-26, 26]], 14, { line: '#ff3b3b' }); pop();
}
const smoke = (x, y, t, n = 5, s = 1) => { for (let i = 0; i < n; i++) { const u = (t * .7 + i / n) % 1; push(); translate(x + Math.sin(u * 8 + i) * 26 * s, y - u * 220 * s); const r = (18 + u * 34) * s; shape(ell(0, 0, r, r * .9, 20), { fill: `rgba(80,76,86,${.85 * (1 - u)})`, lw: 5, line: `rgba(27,20,34,${1 - u})` }); pop(); } };

// —— shots ——
function shotHome0(t) {             // 0–3: the hook, beam over the window, push-in
  const u = t / 3, tq = q(t);
  cam(540, lerp(1060, 1250, ss(u)), lerp(1.0, 1.45, ss(u)), 0, t);
  const bx = 160 + ((t * .55) % 1) * 300;
  Wd.home(t, 'night', { alarm: (Math.floor(t * 3) % 2), inWindow: () => {
    const sx = 270 + Math.sin(t * 1.4) * 60;
    fillOnly([[sx - 20, 790], [sx + 20, 790], [bx + 150, 1100], [bx - 150, 1100]], 'rgba(214,240,106,.5)', { boil: .3 });
    push(); translate(sx, 770); scale(.34); Wd.ufo(0, 0, 1, t, { dome: '#cfe9ff', body: '#9aa3b8', bodyS: '#6f788e', light: '#ffe08a', light2: '#ff6b6b' }); pop();
  } });
  bot(930, 820, 1.2, { look: [-.6, 0], blink: blinkAt(tq + .4), tilt: Math.sin(t * 2) * .03, t });
  const fin = ss(seg(t, 1.5, 1.85)) * (1 - ss(seg(t, 2.5, 2.9)));
  tao(T(t, { armR: armsUp(fin), lid: .5, brow: .4 - fin * .2, browUp: fin * .5, look: [-.5 * (1 - fin), 0] }));
  gadget(t, 840, 1240, .3);
}
function shotW1a(t) {                // 3.0–4.9: plan one, fight
  const u = t - 3.0, tq = q(t), charge = ss(seg(t, 3.9, 4.55)), fire = (t >= 4.6 && t < 4.9) ? 1 : 0;
  cam(560, 1190, lerp(1.15, 1.35, ss(seg(t, 3.0, 4.9))), fire * 6, t);
  Wd.world1(t);
  const wind = ss(seg(t, 3.8, 4.4)) * (1 - ss(seg(t, 4.5, 4.62)));      // anticipation then thrust
  const th = ss(seg(t, 4.4, 4.62));
  tao(T(t, { lid: .28, brow: -.7, browUp: -.1, sq: 1 - .05 * wind, lean: -.05 * wind + .08 * th,
    armR: { h: [lerp(40, 90, th), lerp(130, -90, ss(seg(t, 3.6, 4.0))) + 60 * wind], bend: 20, hang: 0 }, mouth: { ...talk(tq), sm: -.2 },
    holdR: (hx, hy, a) => broom(hx, hy, a, t, charge, fire) }));
  gadget(t, 880, 1260, .3);
}
function insertTip(t) {              // 4.9–5.5: extreme close-up of the funnel: fizz, then backfire flash
  reset(); const u = t - 4.9;
  screenRect('#ffb98a'); screenRect('#ff8a45', .0);
  push(); translate(W / 2, 1000); scale(3.4 + u * .6);
  shape(spline([[-60, 90], [-110, -60], [110, -60], [60, 90]]), { fill: '#8a949f', lw: 4, shade: () => fillOnly(rect(20, -70, 120, 180), '#69737e', { boil: .3 }) });
  dot(0, -60, 22 + u * 20, '#ffb347');
  for (let i = 0; i < 8; i++) { const a = hash(Math.floor(t * 12) * 3 + i) * TAU, L = 50 + u * 90 + hash(i) * 40; stroke([[0, -60], [Math.cos(a) * L, -60 + Math.sin(a) * L]], 3, { line: '#fff3a0' }); }
  pop();
  if (t > 5.25) screenRect('#ffffff', t < 5.33 ? 1 : .8 * (1 - seg(t, 5.33, 5.5)));
}
function shotW1c(t) {                // 5.5–8.0: reaction close-up, sooty, smoking
  const tq = q(t);
  cam(540, 1240, lerp(2.3, 2.45, seg(t, 5.5, 8)), t < 5.8 ? 10 * (1 - seg(t, 5.5, 5.8)) : 0, t);
  Wd.world1(t);
  const P = T(t, { soot: 1, frizz: 1, lid: .55, brow: .9, browUp: .1, sweat: t * .8, twitch: tq > 7.2 ? tq : 0, look: [Math.sin(tq * 1.3) * .2, .1], armR: { h: [8, 215], bend: 16 }, armL: { h: [-8, 215], bend: -16 } });
  tao(P); smoke(540, 960, t, 6, 1.2);
  if (t > 7.2 && t < 7.5) { /* cough puff */ push(); translate(540 + (t - 7.2) * 200, 1340); shape(ell(0, 0, 40, 30, 20), { fill: 'rgba(120,112,120,.8)', lw: 5 }); pop(); }
  gadget(t, 880, 1150, .3);
}
function blanket(t, lift) {          // gold-dotted purple blanket pulled up to the eyes; lift 0..1 sucks it upward
  push(); translate(TX, FLOOR); translate(0, -lift * 1700); rotate(lift * .5 * Math.sin(t * 2));
  const sag = Math.sin(t * 3) * 4;
  shape(spline([[-300, 160], [-290, -140], [-190, -276 + sag], [0, -312], [190, -276 - sag], [290, -140], [300, 160]]), {
    fill: '#6b3fd0', lw: 8, shade: () => { fillOnly(spline([[60, -320], [320, -200], [320, 200], [100, 200]]), '#4f2ba8', { boil: .3 }); for (let i = 0; i < 20; i++) dot(-250 + hash(i * 3.3) * 500, -200 + hash(i * 6.1) * 340, 9, '#ffd95a'); }
  });
  pop();
}
function shotW2a(t) {                // 8.0–11.0: plan two, hiding; beam lifts the blanket at 10.5
  const tq = q(t), lift = ss(seg(t, 10.0, 10.45)), up = t >= 10.0;
  cam(540, 1200, lerp(1.35, 1.2, seg(t, 8, 11)), t > 9.95 && t < 10.5 ? 8 : 0, t);
  Wd.world2(t, 1);
  const rev = t >= 10.2;
  const hug = ss(seg(t, 10.2, 10.45));
  tao(T(t, { lid: rev ? .6 : .55, brow: rev ? .9 : .8, look: [Math.sin(t * 2.4) * .6, -.2], sweat: rev ? t : 0, armL: { h: [lerp(-8, 70, hug), lerp(215, -10, hug)], bend: -30 }, armR: { h: [lerp(8, -70, hug), lerp(215, -10, hug)], bend: 30 } }));
  if (rev) bot(TX, FLOOR - 60, 1.6, { shock: 1, t, look: [0, .3], blink: blinkAt(tq) });
  blanket(t, up ? lift : 0);
  gadget(t, 900, 1210, .3);
}
function shotW2b(t) {                // 11.0–13.0: reaction close-up with the robot
  const tq = q(t);
  cam(540, 1330, 2.0, 0, t); Wd.world2(t, 1);
  tao(T(t, { lid: .6, brow: .95, sweat: t, look: [0, .2], armL: { h: [70, -10], bend: -30 }, armR: { h: [-70, -10], bend: 30 } }));
  bot(TX, FLOOR - 60, 1.6, { shock: 1, t, look: [0, .3], blink: blinkAt(tq + .3) });
  gadget(t, 880, 1180, .3);
}
const ITEMS = [(x, y) => { push(); translate(x, y); shape(spline([[-60, -40], [60, -40], [0, 70]]), { fill: '#ffd25a', lw: 6 }); for (const [a, b] of [[-18, -10], [14, -14], [0, 24]]) shape(ell(a, b, 11, 11, 12), { fill: '#e0463c', lw: 4 }); pop(); },
(x, y) => { push(); translate(x, y); rotate(-.08); shape(rr(-74, -38, 148, 76, 6), { fill: '#7fd98a', lw: 6 }); shape(ell(0, 0, 22, 22, 20), { fill: '#5bb867', lw: 4 }); text('฿', 0, 2, { font: '800 30px Kanit', fill: INK }); pop(); },
(x, y) => { push(); translate(x, y); stroke([[0, 70], [0, -90]], 8, { line: '#8a6a44' }); shape(spline([[0, -90], [110, -80], [100, -30], [0, -20]]), { fill: '#ffffff', lw: 6 }); pop(); }];
function shotW3(t) {                 // 13.0–18.0: plan three, three one-second attempts on the beat
  const tq = q(t), bi = BEATS.filter(b => t >= b).length - 1, lt = bi >= 0 ? t - BEATS[bi] : 0;
  const views = [[560, 1100, 1.05, 0], [520, 1260, 1.5, .0], [600, 1180, 1.2, .06]];
  const [cx, cy, z, rot] = bi < 0 ? [560, 1150, lerp(1.0, 1.1, seg(t, 13, 15)), 0] : views[bi];
  cam(cx, cy, z, bi >= 0 && lt > .3 && lt < .5 ? 9 : 0, t, rot);
  const shock = bi >= 0 && lt > .3 && lt < .8;
  Wd.world3(t, 730 + (shock ? (hash(Math.floor(t * 24)) - .5) * 14 : 0), 520, () => { if (bi >= 0 && lt > .3 && lt < .95) ex(0, 80, .9); }, 0);
  const raise = bi >= 0 ? ss(seg(lt, 0, .22)) : ss(seg(t, 14.8, 15.0)) * 0;
  const item = bi >= 0 ? bi : 0, show = bi >= 0 || t > 14.9;
  tao(T(t, { x: 380, lid: .38, brow: .6, browUp: .2, look: [.5, -.2], armR: { h: [lerp(8, 110, raise), lerp(215, -150, raise)], bend: 24 }, mouth: { ...talk(tq), sm: .5 },
    holdR: show ? ((hx, hy) => { hand(hx, hy, -1.1, 26, PAL.skin, { fist: true }); ITEMS[item](hx + 10, hy - 70); }) : null }));
  gadget(t, 170, 1190, .3);
}
function beigeScene(t, z, cy, o = {}) {
  const tq = q(t);
  cam(540, cy, z, 0, t);
  const up = ss(seg(t, 18.9, 19.25)), alienOn = t >= 18.9;
  Wd.home(t, 'beige', { inWindow: () => { if (alienOn) puy(200, 1150 - up * 320 + (t > 19.25 ? Math.sin(t * 3) * 6 : 0), .85, { t, blink: blinkAt(tq * 1.3), look: [.2, .2], tablet: ss(seg(t, 19.3, 19.7)), sq: 1 + (up < 1 ? .1 * Math.sin(up * 9) : 0), o: 0 }); } });
  bot(930, 820, 1.2, { look: [-.8, 0], blink: blinkAt(tq + .4), shock: t > 18.9 ? 1 : 0, t, tilt: t > 18.9 ? -.08 : 0 });
  return tq;
}
function shotHome1(t) {              // 18–22.2: suspiciously normal
  const tq = beigeScene(t, lerp(1.2, 1.3, seg(t, 18, 22.2)), 1250);
  const look = t < 18.85 ? [0, 0] : t < 19.65 ? [-.9, 0] : [0, 0];
  tao(T(t, { lid: .45, brow: .2, look, headTilt: t >= 18.85 && t < 19.65 ? -.1 : .03 + (talk(tq).on ? (talk(tq).o - .3) * .05 : 0) }));
  gadget(t, 840, 1240, .3);
}
function shotHome2(t) {              // 22.2–24.4: dead air, slow push-in
  const u = seg(t, 22.2, 24.4), tq = beigeScene(t, lerp(1.5, 2.0, ss(u)), lerp(1250, 1225, u));
  tao(T(t, { lid: .5, brow: .1, look: [0, 0], blink: t > 23.15 && t < 23.3 }));
  gadget(t, 840, 1240, .3);
}
function shotEnd(t) {                // 24.4–30: tight close-up, "แล้วคุณจะทำยังไง"
  const tq = q(t), fin = ss(seg(t, 24.8, 25.1));
  beigeScene(t, 2.4, 1235);
  tao(T(t, { armR: armsUp(fin), lid: .38, brow: .25, browUp: .4 * fin, look: [0, 0], mouth: { ...talk(tq), sm: .5 }, headTilt: .05 }));
  gadget(t, 840, 1250, .3);
}
const SHOTS = [
  { t0: 0, draw: shotHome0 }, { t0: 3.0, draw: shotW1a, wipe: 1 }, { t0: 4.9, draw: insertTip }, { t0: 5.5, draw: shotW1c },
  { t0: 8.0, draw: shotW2a, wipe: 1 }, { t0: 11.0, draw: shotW2b }, { t0: 13.0, draw: shotW3, wipe: 1 },
  { t0: 18.0, draw: shotHome1 }, { t0: 22.2, draw: shotHome2 }, { t0: 24.4, draw: shotEnd },
];

// —— wipe through Ping: a portal circle grows out of the gadget; the new world is inside ——
function wipe(t, i) {
  const u = (t - SHOTS[i].t0) / WIPE;
  SHOTS[i - 1].draw(t);
  const cx = GP[0], cy = GP[1], R = Math.hypot(W, H) * 1.05, r = Math.max(2, R * eio(u));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
  SHOTS[i].draw(t); g.restore();
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  shape(ell(cx, cy, r, r, 72), { fill: null, line: PAL.glow, lw: 26, stroke: true, boil: 1.5 });
  shape(ell(cx, cy, r + 14, r + 14, 72), { line: INK, lw: 7, stroke: true });
  for (let k = 0; k < 5; k++) stroke(arc(cx, cy, r * .86, r * .86, t * 7 + k * TAU / 5, t * 7 + k * TAU / 5 + .8, 12), 12, { line: PAL.glowIn });
}

// —— subtitles (own captions): rounded heavy sans, white with a black outline, speaker pill on the left ——
function subtitle(t) {
  const s = SUBS.find(([id, a, b]) => t >= a && t < b); if (!s) return;
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  const str = LINE[s[0]].text; g.font = '800 54px Kanit'; const w = g.measureText(str).width, pw = 108, gap = 18, x0 = (W - (pw + gap + w)) / 2, y = 1790;
  push(); translate(x0 + pw / 2, y); shape(rr(-pw / 2, -30, pw, 60, 30), { fill: '#3a5ea8', lw: 5 }); pop();
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 34px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.fillStyle = '#fff'; g.fillText('เต้', x0 + pw / 2, y + 2);
  g.font = '800 54px Kanit'; g.textAlign = 'left'; g.lineWidth = 11; g.strokeStyle = '#000'; g.strokeText(str, x0 + pw + gap, y + 4); g.fillStyle = '#fff'; g.fillText(str, x0 + pw + gap, y + 4);
}
const TITLE = LINE.l8.text + '?';
function title(t) {
  if (t < 24.7) return;
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  const u = q(t) - 24.7, k = u < .34 ? 1.28 - .28 * clamp(u / .34) : 1;
  g.save(); g.translate(W / 2, 360); g.scale(k, k); g.font = '800 104px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26; g.strokeStyle = '#000'; g.strokeText(TITLE, 0, 8); g.fillStyle = '#ffd25a'; g.fillText(TITLE, 0, 0); g.restore();
}

window.render = t => {
  frame(t);
  let i = SHOTS.length - 1; while (SHOTS[i].t0 > t) i--;
  if (SHOTS[i].wipe && t < SHOTS[i].t0 + WIPE) wipe(t, i); else SHOTS[i].draw(t);
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  subtitle(t); title(t);
};
window.TEXTS = t => (t >= 24.7 ? [{ id: 'title', text: TITLE, x0: 90, y0: 300, x1: 990, y1: 420 }] : []);

// sound and cue events for the mixer
const EV = [];
for (const [id, t0] of Object.entries(VO)) EV.push({ t: t0, type: 'vo', id });
WIPES.forEach(w => EV.push({ t: w, type: 'portalOpen' }));
EV.push({ t: 0, type: 'siren', d: 3 }, { t: 0, type: 'ufoDrone', d: 3.2 },
  { t: 4.0, type: 'charge', d: .6 }, { t: 4.62, type: 'zap' }, { t: 5.25, type: 'backfire' }, { t: 5.9, type: 'fizz', d: 1.6 }, { t: 7.2, type: 'cough' },
  { t: 8.5, type: 'beamHum', d: 2.2 }, { t: 9.95, type: 'beamLift' }, { t: 10.3, type: 'pop' }, { t: 11.0, type: 'botShiver' },
  { t: 13.2, type: 'mintAmb', d: 4.8 });
BEATS.forEach(b => EV.push({ t: b + .25, type: 'swish' }, { t: b + .3, type: 'reject' }));
EV.push({ t: 18.6, type: 'knock' }, { t: 19.0, type: 'knock' }, { t: 18.95, type: 'alienPop' }, { t: 19.4, type: 'blip' },
  { t: 18.0, type: 'roomTone', d: 6.4 }, { t: 23.7, type: 'alienBlip' }, { t: 24.7, type: 'hit' });
window.EV = EV;
window.VO = VO; window.SUBS = SUBS;
window.READY = true;
