// main.js — "สิ่งแรกที่ต้องทำหลังซอมบี้ระบาด": 30 s, one room, one timeline. render(t) is a pure function of t.
import { clamp, lerp, hash, TAU, seg, ss, eio, eo, ei, back } from '/core/lib.js';
import * as T from './toon.js';
import { W, H, INK, init, frame, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, quad, dot, text, screenRect, bands } from './toon.js';
import { survivor, zombie, phone, colander, C } from './cast.js';

const DUR = 30.0;
const L = { l1: .30, l2: 5.55, l3: 8.35, l4: 14.05, l5: 18.30, l6: 20.60, l7: 26.70 };
const D = { l1: 4.811, l2: 2.42, l3: 5.404, l4: 3.913, l5: .617, l6: 4.613, l7: 1.847 };
let LIPS = {};
const SH = [['A', 0, 5.4], ['B', 5.4, 8.3], ['C', 8.3, 13.95], ['E', 13.95, 17.25], ['F', 17.25, 20.5], ['G1', 20.5, 23.3], ['G2', 23.3, 25.3], ['H', 25.3, 26.6], ['I', 26.6, 30.01]];
const WIPE = [17.0, 17.6];        // swirl wipe E → F, on "ล่ม"
const PORTAL = '#ff5fa2', PORTAL2 = '#ffd0e6';
const WIN = { x0: 1260, y0: 160, x1: 1700, y1: 600 };

// ---------- small helpers ----------
const q12 = t => Math.floor(t * 12 + 1e-6) / 12;                         // characters on twos
const lip = (id, t) => { const a = LIPS[id]; if (!a) return 0; const i = Math.floor((t - L[id]) * 24); return i < 0 || i >= a.o.length ? 0 : a.o[i]; };
const speaking = t => { for (const id in L) if (t >= L[id] && t < L[id] + D[id]) return id; return null; };
const mo = (t, k = 1) => { const id = speaking(t); return id ? clamp(lip(id, t) * k, 0, 1) : 0; };
const hold = (t, a, b) => seg(t, a, b);
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const shake = (t, a, d, amp) => { const u = (t - a) / d; if (u < 0 || u > 1) return [0, 0]; const k = (1 - u) * amp, n = Math.floor(t * 24); return [(hash(n * 1.3) - .5) * 2 * k, (hash(n * 2.9 + 4) - .5) * 2 * k]; };

// ---------- room ----------
function wipeSky(t) {
  bands(['#3b2a6b', '#4a2f78', '#5d3482', '#7a3b86', '#a54a8c', '#d0618f'], WIN.y0, WIN.y1 - 70, WIN.x0 - 20, WIN.x1 + 20);
  fillOnly(rect(WIN.x0 - 20, WIN.y1 - 80, WIN.x1 - WIN.x0 + 40, 120), '#241a3d', { boil: 0 });
  for (let i = 0; i < 7; i++) { const bx = WIN.x0 + i * 70, bh = 90 + hash(i * 3.3) * 130; fillOnly(rect(bx, WIN.y1 - 80 - bh, 52, bh), '#2f2352', { boil: .6 }); }
  for (const [sx, sy, sr] of [[1330, 470, 70], [1560, 440, 90]]) { for (let k = 0; k < 4; k++) { const dy = -k * 52, wob = Math.sin(t * 2.2 + k + sx) * 8 * (k + 1) / 3; fillOnly(ell(sx + wob, sy + dy, sr * (.4 + k * .18), 30, 18), `rgba(95,74,125,${.7 - k * .12})`, { boil: .8 }); } fillOnly(ell(sx, sy + 44, 22, 14, 12), '#ff7a2f', { boil: .8 }); }
}
function portalAt(x, y, open, t, sx = 1) {                                // the one glowing thing in the film
  if (open <= .01) return;
  const r = open * 1;
  push(); translate(x, y); scale(.74 * r * sx, r);
  const sp = Math.floor(t * 24) * .2;
  fillOnly(ell(0, 0, 150, 150, 36), 'rgba(255,95,162,.16)', { boil: 0 });
  const rim = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, rr_ = 118 + Math.sin(a * 5 + sp * 1.3) * 7; rim.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); }
  shape(spline(rim), { fill: '#b83a82', lw: 8 });
  for (let k = 0; k < 5; k++) { const a0 = sp + k * TAU / 5; const arm = []; for (let j = 0; j <= 8; j++) { const u = j / 8, a = a0 + u * 2.1, rr_ = 104 * (1 - u * .85); arm.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); } const arm2 = arm.slice().reverse().map(([x_, y_]) => [x_ * .88 + 5, y_ * .88 + 5]); shape([...arm, ...arm2], { fill: k % 2 ? PORTAL : '#ff93c2', lw: 4, boil: .5 }); }
  fillOnly(ell(0, 0, 34, 34, 20), PORTAL2, { boil: .3 });
  for (let k = 0; k < 4; k++) { const a = sp * 1.7 + k * TAU / 4; dot(Math.cos(a) * 136, Math.sin(a) * 136, 6, PORTAL2); }
  pop();
}
function room(t, st) {
  bands(['#9cbba4', '#a2c0a9', '#a9c6af'], -20, 700, -40, 1960);
  fillOnly(rect(-40, 640, 2000, 220), '#8aa996', { boil: 0 }); stroke([[-40, 640], [1960, 640]], 5);
  fillOnly(rect(-40, 858, 2000, 240), '#c9a56b', { boil: 0 });
  for (let i = 0; i < 9; i++) stroke([[-40, 870 + i * 26], [1960, 870 + i * 26]], 3, { line: '#a98348' });
  stroke([[-40, 858], [1960, 858]], 6);
  // window
  push(); const wp = rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
  T.g.save(); const P = shape(wp, { fill: '#241a3d', stroke: false, boil: 0 }); T.g.clip(P); T.g.setTransform(1, 0, 0, 1, 0, 0);
  wipeSky(t);
  st.outside();
  fillOnly([[WIN.x0 + 20, WIN.y0], [WIN.x0 + 90, WIN.y0], [WIN.x0 + 20, WIN.y1]], 'rgba(255,255,255,.1)', { boil: 0 });
  T.g.restore(); pop();
  shape(wp, { fill: null, lw: 12, line: '#e8d9b5' }); stroke([[1480, WIN.y0], [1480, WIN.y1]], 9, { line: '#e8d9b5' }); stroke([[WIN.x0, 380], [WIN.x1, 380]], 9, { line: '#e8d9b5' });
  shape(rect(WIN.x0 - 26, WIN.y1, WIN.x1 - WIN.x0 + 52, 20), { fill: '#e8d9b5', lw: 7 });
  for (const [cx, w, d] of [[WIN.x0 - 40, 70, -1], [WIN.x1 + 40, 70, 1]]) shape(spline([[cx - w, WIN.y0 - 30], [cx + w, WIN.y0 - 30], [cx + w * .9 + d * 12, 560], [cx - w * .9 + d * 12, 560]]), { fill: '#d9a024', lw: 7, shade: () => { for (let k = -1; k < 2; k++) stroke([[cx + k * 38, WIN.y0], [cx + k * 38 + d * 8, 560]], 4, { line: '#b07f12' }); } });
  // clock
  push(); translate(760, 190);
  shape(ell(0, 0, 46, 46, 28), { fill: '#fff8e8', lw: 7 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke([[Math.sin(a) * 36, -Math.cos(a) * 36], [Math.sin(a) * 41, -Math.cos(a) * 41]], 4); }
  const sc = Math.floor(t), mh = t * .02; stroke([[0, 0], [Math.sin(mh) * 28, -Math.cos(mh) * 28]], 6); stroke([[0, 0], [Math.sin(sc / 60 * TAU) * 40, -Math.cos(sc / 60 * TAU) * 40]], 3, { line: '#d03a2a' });
  pop();
  // counter + sink
  shape(rect(160, 610, 400, 250), { fill: '#d98a3d', lw: 7, shade: () => { fillOnly(rect(160, 610, 40, 250), '#b86e24', { boil: .3 }); } });
  stroke([[360, 624], [360, 850]], 5); shape(rr(330, 700, 26, 10, 4), { fill: '#fff8e8', lw: 4 }); shape(rr(366, 700, 26, 10, 4), { fill: '#fff8e8', lw: 4 });
  shape(rr(150, 580, 420, 36, 10), { fill: '#e8d9b5', lw: 7 });
  // shelf with fishbowl slot is drawn by items
  // tub
  tub(960, 858, st.tubLevel, st.tubWave, t);
  portalAt(st.portalX, 330, st.portalOpen, t);
}
function tub(x, y, level, wave, t) {
  push(); translate(x, y);
  for (const sx of [-1, 1]) shape(spline([[sx * 150 - 18, -34], [sx * 150 + 18, -34], [sx * 150 + 22, -4], [sx * 150 - 22, -4]]), { fill: '#d9a024', lw: 6 });
  const body = spline([[-200, -170], [200, -170], [190, -90], [140, -34], [-140, -34], [-190, -90]]);
  const P = shape(body, { fill: '#f3f0e8', lw: 8, shade: () => { fillOnly(rect(-210, -170, 70, 150), '#d6d1c4', { boil: .3 }); } });
  const ly = -34 - level * 120, ww = Math.sin(t * 6) * 4 * wave;
  T.g.save(); T.g.clip(P);
  fillOnly([[-210, ly + ww], [-100, ly - ww], [0, ly + ww], [100, ly - ww], [210, ly + ww], [210, 0], [-210, 0]], '#6ec3e8', { boil: .3 });
  fillOnly([[-210, ly + ww + 6], [210, ly + ww + 6], [210, ly + ww + 20], [-210, ly + ww + 20]], '#4fa8d4', { boil: .2 });
  T.g.restore();
  shape(body, { lw: 8 });
  shape(rr(-210, -184, 420, 28, 12), { fill: '#f3f0e8', lw: 8 });
  if (level > .97) { for (const sx of [-1, 1]) shape(spline([[sx * 200, -170], [sx * 214, -150], [sx * 218, -60], [sx * 194, -60]]), { fill: '#6ec3e8', lw: 5 }); }
  pop();
}

// ---------- state (everything is a function of t) ----------
function water(t) {
  // portal opens 8.7, items slide under it, then the portal rides to the tub
  const popen = ss(seg(t, 8.65, 8.95)) * (1 - ss(seg(t, 13.9, 14.1)));
  const px = lerp(400, 960, eio(seg(t, 12.1, 12.7)));
  return { popen, px };
}
function items(t, st) {
  const px = st.portalX; const flow = st.popen > .9;
  // pot (counter, fills 8.95–9.85)
  const pot = (x, lev) => { push(); translate(x, 580); shape(rr(-44, -70, 88, 70, 8), { fill: '#b8bfc9', lw: 7 }); fillOnly(rect(-38, -66 + (1 - lev) * 54, 76, lev * 56 + 4), '#6ec3e8', { boil: .3 }); shape(ell(0, -70, 44, 10, 20), { fill: '#6ec3e8', lw: 6 }); stroke([[-44, -52], [-64, -52]], 6); pop(); };
  const bowl = (x, lev, panic) => { push(); translate(x, 580); shape(ell(0, -48, 52, 48, 30), { fill: 'rgba(200,235,255,.7)', lw: 7 }); fillOnly(ell(0, -40 + (1 - lev) * 24, 44, 38 * lev + 4, 24), '#6ec3e8', { boil: .3 }); const fx = Math.sin(t * 5) * 14 * (1 + panic), fy = -44 + Math.sin(t * 7) * 4; push(); translate(fx, fy); scale(Math.cos(t * 5) > 0 ? 1 : -1, 1); shape(spline([[-22, 0], [0, -14], [22, -2], [34, -16], [34, 14], [22, 4], [0, 14]]), { fill: '#ff8a3a', lw: 5 }); dot(-10, -3, 3.2); if (panic > .4) stroke([[-18, -12], [-4, -8]], 4); pop(); shape(rr(-30, -100, 60, 12, 5), { fill: '#e8d9b5', lw: 5 }); pop(); };
  const lev = (a, b) => ss(seg(t, a, b));
  // pot
  const potX = lerp(400, 250, ss(seg(t, 9.85, 10.05))); if (t > 8.9 && t < 14.0 + 100) pot(potX, lev(8.95, 9.85));
  // bowl
  if (t >= 10.05) { const bx = lerp(400, 520, ss(seg(t, 10.95, 11.15))); bowl(bx, lev(10.1, 10.9), pulse(t, 10.2, .9)); }
  return { potDone: t > 9.85 };
}

function stream(t, st, tubFall) {
  if (st.popen < .95) return;
  const px = st.portalX, wob = Math.sin(t * 30) * 3;
  let ty = 590;
  const onTub = t >= 12.45;
  if (onTub) ty = 858 - 34 - clamp((t - 12.7) / 1.0, 0, 1) * 120 - 20;
  const slot = t >= 8.95 && t < 12.1 ? true : onTub;
  if (!slot) return;
  shape([[px - 15 + wob, 440], [px + 15 + wob, 440], [px + 12, ty], [px - 12, ty]], { fill: '#6ec3e8', lw: 5, boil: .6 });
  for (let k = 0; k < 3; k++) { const u = ((t * 3 + k / 3) % 1); dot(px + (k - 1) * 14 + wob, 440 + u * (ty - 440), 5, '#ffffff'); }
}

// ---------- the acts ----------
function acts(t) {
  const tq = q12(t), s = { sq: 1 };
  // survivor defaults
  const S = { x: 600, y: 858, s: 1.0, face: 1, bob: Math.sin(tq * TAU * .4) * 2, brow: 0, lid: .42, look: [.3, 0], mouth: { o: mo(t), sm: -.3 }, armR: { h: [20, 150], bend: 14 }, armL: { h: [-10, 150], bend: -14 }, t: tq, headTilt: .04, legs: [0, 0] };
  const Z = { x: 1480, y: 592, s: .82, face: -1, night: true, arms: 'fwd', look: [-.4, .3], o: 0, t: tq, walk: 0, bob: 0 };
  // —— ZOMBIE: crosses the window 0.3–2.2 s, stops, waves politely, hangs around ——
  const zp = eo(seg(t, .3, 2.2));
  Z.x = lerp(1290, 1480, zp); Z.walk = t < 2.2 ? tq * 7 : 0; Z.bob = t < 2.2 ? -Math.abs(Math.sin(tq * 7)) * 5 : 0;
  Z.face = 1; Z.arms = t > 2.4 && t < 5.2 ? 'wave' : 'fwd'; Z.look = [.6, 0];
  Z.o = t > 2.2 && t < 5.3 ? .25 + .25 * Math.sin(tq * 9) : 0; Z.blink = ((tq * 12) | 0) % 31 === 7;
  // —— SURVIVOR per shot ——
  if (t < 5.4) {                       // A: palm up, deadpan, chop on "เด็ดขาด"
    const up = ss(seg(t, .45, .9)), chop = pulse(t, 4.15, .5);
    S.armR = { h: [lerp(20, 78, up), lerp(150, -64, up) + chop * 130], bend: lerp(14, -8, up), fist: false };
    S.lid = .55; S.brow = .5; S.look = [.7, 0]; S.lean = .02 + chop * .05;
    S.mouth.sm = -.4;
  } else if (t < 8.3) {                // B: close-up, interruption, panic on "แย่ง"
    S.armR = { h: [60, -70], bend: -8 }; S.lid = .25 + .2 * pulse(t, 6.7, .4); S.brow = 1.4 * ss(seg(t, 6.4, 6.9)); S.look = [.5 + .4 * Math.sin(tq * 3), 0]; S.sweat = tq * .6;
    S.mouth.sm = -.6;
  } else if (t < 13.95) {              // C: dutifully fills everything
    S.face = -1; S.x = 640; S.look = [.8, .2]; S.lid = .5; S.brow = .3;
    const hop = Math.abs(Math.sin(tq * 5)) * 3; S.bob += hop; S.armR = { h: [60, 80], bend: 10 }; S.armL = { h: [-40, 110], bend: -10 };
    const hlm = t >= 11.1 && t < 12.15;                 // colander off, held under the stream, leaks, goes back on
    S.noHelm = hlm;
    S.armR = hlm ? { h: [170, -60], bend: -30, fist: true } : S.armR;
    if (hlm) S.mouth.sm = -.1;
    if (t >= 11.9 && t < 12.4) { S.wet = true; S.lid = .7; S.mouth = { o: 0, sm: -.9 }; }
    if (t >= 13.4) { S.look = [.3, .9]; S.brow = 1.2; S.sweat = tq; }
  } else if (t < 17.25) {              // E: phone, over the shoulder
    S.x = 560; S.face = 1; S.look = [.2, .8]; S.lid = .38; S.brow = .2;
    S.armR = { h: [118, -168], bend: 24, fist: true }; S.armL = { h: [30, 150], bend: -12 };
    if (t > 16.2) { S.brow = 1.2; S.lid = .15; S.sweat = tq; }
  } else if (t < 20.5) {               // F: still two-shot
    S.x = 640; S.face = 1; S.look = [.8, 0]; S.lid = .5; S.armL = { h: [-8, 160], bend: -12 }; S.armR = { h: [20, 160], bend: 12 };
    if (t > 19.0) { S.mouth = { o: 0, sm: -.4 }; S.lid = .55; }
  } else if (t < 23.3) {               // G1: thumbs
    S.x = 700; S.look = [.1, .9]; S.lid = .12; S.brow = 1.5; S.armR = { h: [110, -168], bend: 24, fist: true }; S.armL = { h: [100, -120], bend: -20, fist: true }; S.sweat = tq * .9;
  } else if (t < 25.3) {               // G2: close-up, window behind her, the zombie peeks
    S.x = 1330; S.face = -1; S.s = 1.0; S.look = [.2, .9]; S.lid = .12; S.brow = 1.5; S.armR = { h: [110, -150], bend: 24, fist: true }; S.sweat = tq * .9;
    const glare = ss(seg(t, 24.2, 24.5)) * (1 - ss(seg(t, 24.9, 25.1)));
    S.look = [lerp(.2, -.9, glare), lerp(.9, 0, glare)]; S.brow = lerp(1.5, .4, glare); S.lid = lerp(.12, .55, glare);
  } else if (t < 26.6) {               // H: cold pause, nothing moves but the boil
    S.x = 640; S.look = [.8, 0]; S.lid = .55; S.mouth = { o: 0, sm: -.4 }; S.armL = { h: [-8, 160], bend: -12 }; S.armR = { h: [20, 160], bend: 12 };
  } else {                             // I: callback to the opening
    S.x = 600; S.face = 1; S.lid = .45;
    const turn = ss(seg(t, 27.2, 27.5));
    const up = ss(seg(t, 26.8, 27.2));
    S.armR = { h: [lerp(20, 78, up), lerp(150, -64, up)], bend: lerp(14, -8, up) }; S.brow = .4; S.look = [lerp(.7, -.1, turn), 0];
  }
  // —— ZOMBIE per shot ——
  if (t >= 5.3 && t < 8.3) { Z.arms = 'fwd'; Z.o = 0; }
  if (t >= 13.95 && t < 17.25) { Z.arms = 'fwd'; Z.o = 0; Z.look = [-.4, .3]; }
  if (t >= 17.25 && t < 20.5) { Z.arms = 'fwd'; Z.look = [-.4, .5]; Z.o = pulse(t, 18.6, .25) * .5; Z.x = 1480; }
  if (t >= 20.5 && t < 23.3) { Z.arms = 'phone'; Z.look = [-.7, .1]; }
  if (t >= 23.3 && t < 25.3) {
    Z.x = 1540; Z.s = 1.0; Z.y = 660; Z.face = -1; Z.night = true; Z.arms = 'fwd'; Z.tilt = -.12;
    const away = ss(seg(t, 24.35, 24.55));
    Z.look = [lerp(-.8, .8, away), lerp(.7, -.7, away)]; Z.o = away * (.2 + .2 * Math.abs(Math.sin(tq * 14)));   // whistles
  }
  if (t >= 25.3 && t < 26.6) { Z.arms = 'fwd'; Z.look = [-.4, 0]; Z.o = 0; }
  if (t >= 26.6) { Z.arms = t > 27.8 ? 'phone' : 'fwd'; Z.look = [-.4, 0]; Z.o = t > 27.8 ? 0 : .1; if (t > 28.7) Z.arms = 'palm'; Z.x = 1480; }
  Z.sweat = t >= 25.3 && t < 26.6 ? tq : undefined;
  return { S, Z };
}

// ---------- phone screens ----------
function screenE(t) {
  const u = t - 14.0;
  text('OFFLINE MAP  ✓', 0, -66, { font: '400 17px VT323', fill: '#4fe3c1' });
  fillOnly(rect(-44, -52, 88, 52), '#12303a', { boil: 0 }); stroke([[-40, -30], [-10, -14], [10, -40], [40, -20]], 3, { line: '#4fe3c1' });
  text('FIRST AID  ✓', 0, 16, { font: '400 17px VT323', fill: '#4fe3c1' });
  shape(rr(-12, 28, 24, 24, 3), { fill: '#e8392b', lw: 2, boil: 0 }); fillOnly(rect(-3, 32, 6, 16), '#fff', { boil: 0 }); fillOnly(rect(-8, 37, 16, 6), '#fff', { boil: 0 });
  const bars = t < 16.9 ? 4 : t < 17.05 ? 3 : t < 17.2 ? 2 : t < 17.35 ? 1 : 0;
  for (let k = 0; k < 4; k++) fillOnly(rect(20 + k * 8, -82 + (3 - k) * 4, 5, 6 + k * 4), k < bars ? '#4fe3c1' : '#2a3a44', { boil: 0 });
  if (bars === 0) text('✕', 40, -60, { font: '400 20px VT323', fill: '#ff5a5a' });
}
const HIST = ['วิธีทำลูกชิ้นให้นุ่ม', 'ดวงวันนี้ราศีเมษ', 'ตั๋วคอนเสิร์ตราคาถูก', 'แมวร้องตอนตีสาม', 'รีวิวหมูกระทะ'];
function screenG1(t) {
  text('ประวัติการค้นหา', 0, -80, { font: '800 11px Kanit', fill: '#e8f6ff' });
  for (let i = 0; i < HIST.length; i++) {
    const del = 20.9 + i * .45, u = seg(t, del, del + .2), y = -56 + i * 24;
    if (u >= 1) continue;
    push(); translate(lerp(0, 120, ei(u)), 0);
    shape(rr(-46, y - 10, 92, 20, 5), { fill: '#223a49', lw: 2, boil: 0 });
    text(HIST[i], 0, y, { font: '800 10px Kanit', fill: '#e8f6ff' });
    pop();
  }
  if (t > 23.0) { text('0 รายการ', 0, 0, { font: '800 14px Kanit', fill: '#4fe3c1' }); }
}

// ---------- cameras ----------
function camera(t) {
  let c;
  if (t < 5.4) c = { cx: lerp(990, 1000, t / 5.4), cy: 540, z: lerp(1.0, 1.16, t / 5.4) };
  else if (t < 8.3) { const u = (t - 5.4) / 2.9; c = { cx: 640, cy: 420, z: lerp(2.5, 2.7, u) }; }
  else if (t < 13.95) c = { cx: 960, cy: 540, z: 1.0 + .03 * Math.sin(seg(t, 8.3, 13.95) * Math.PI) };
  else if (t < 17.25) c = { cx: 680, cy: 440, z: lerp(2.0, 2.15, (t - 13.95) / 3.3) };
  else if (t < 20.5) c = { cx: lerp(960, 1010, (t - 17.25) / 3.25), cy: 520, z: lerp(1.3, 1.55, (t - 17.25) / 3.25) };
  else if (t < 23.3) c = { cx: 830, cy: 340, z: lerp(2.7, 3.0, (t - 20.5) / 2.8) };
  else if (t < 25.3) c = { cx: 1400, cy: 430, z: lerp(1.9, 2.05, (t - 23.3) / 2) };
  else if (t < 26.6) c = { cx: 1060, cy: 530, z: 1.6 + .04 * (t - 25.3) };
  else c = { cx: lerp(990, 1000, (t - 26.6) / 3.4), cy: 540, z: lerp(1.16, 1.0, ss(seg(t, 26.6, 30))) };
  const sk = [shake(t, 6.55, .5, 14), shake(t, 20.6, 2.4, 3), shake(t, 22.9, .5, 8)].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  c.cx = clamp(c.cx, 960 / c.z, 1920 - 960 / c.z) + sk[0] / c.z; c.cy = clamp(c.cy, 540 / c.z, 1080 - 540 / c.z) + sk[1] / c.z;
  return c;
}
function shotOf(t) { for (const s of SH) if (t >= s[1] && t < s[2]) return s[0]; return 'I'; }

// ---------- one shot ----------
function drawShot(t) {
  const { S, Z } = acts(t), st = water(t), c = camera(t), shot = shotOf(t);
  const W_ = { popen: st.popen, portalX: st.px };
  push(); translate(960, 540); scale(c.z); translate(-c.cx, -c.cy);
  const tq = q12(t);
  const stt = {
    portalX: st.px, portalOpen: st.popen,
    tubLevel: ss(seg(t, 12.75, 13.75)) * 1.0, tubWave: pulse(t, 13.6, .9) + (t > 13.7 ? 1 : 0),
    outside: () => { const Zo = { ...Z }; zombie(Zo); },
  };
  room(t, stt);
  stream(t, W_, 0);
  items(t, { portalX: st.px, popen: st.popen });
  // puddle after the overflow
  if (t > 13.75) fillOnly(ell(960, 872, 150 * ss(seg(t, 13.75, 13.95)), 20, 24), '#6ec3e8', { boil: .3 });
  // held colander during the "leak" gag: it sits under the stream, water pours out of the holes
  if (t >= 11.1 && t < 12.1) {
    push(); translate(400, 540); colander(0, 0, .78);
    for (let k = -3; k <= 3; k++) { const u = (t * 5 + k * .37) % 1; fillOnly(rect(k * 22 - 3, 4 + u * 40, 7, 26), '#6ec3e8', { boil: .3 }); }
    pop();
  }
  // G2: zombie in front of the window, behind her
  // survivor + prop
  survivor(S);
  if (S.wet && t < 12.4) for (let k = 0; k < 6; k++) { const u = (t * 4 + k * .31) % 1; dot(S.x - 40 + k * 16, 858 - 540 + u * 90, 6, '#6ec3e8'); }
  // phone in her hand
  const hw = () => [S.x + (S.face ?? 1) * (60 + S.armR.h[0]), 858 - 350 + S.armR.h[1]];
  if (shot === 'E') { const [hx, hy] = hw(); phone(hx + 10, hy - 20, -.12, 1.08, () => screenE(t)); }
  if (shot === 'G1') { const [hx, hy] = hw(); phone(hx + 10, hy - 20, -.1, 1.08, () => screenG1(t)); }
  if (shot === 'G2') { const [hx, hy] = hw(); phone(hx - 10, hy - 20, .1, 1.08, () => { text('0 รายการ', 0, 0, { font: '800 14px Kanit', fill: '#4fe3c1' }); }); }
  if (shot === 'I' && t > 27.8) { /* zombie's own phone */ phone(1480 + 30, 600 - 120, .2, .62, () => { text('ล้างแล้ว', 0, 0, { font: '800 22px Kanit', fill: '#4fe3c1' }); }); }
  pop();
}

// ---------- overlays: counters, tag, subtitles ----------
const CUES = [
  [.30, 2.80, 'ถ้าวันหนึ่งเกิดซอมบี้ระบาดขึ้นมาจริงๆ...'], [2.78, 5.80, 'สิ่งแรกที่ต้องทำ ไม่ใช่การวิ่งไปกวาดของในห้างเด็ดขาด!'],
  [5.55, 8.30, 'เพราะในห้างมีแต่คนสติแตกที่จะแย่งของกันเอง!'],
  [8.35, 10.05, 'สิ่งแรกที่คุณต้องทำคือ...'], [10.05, 12.55, 'หนึ่ง: รีบเปิดก๊อกน้ำ กรอกใส่ทุกอย่างในบ้านให้เต็ม'], [12.5, 14.0, 'ก่อนที่ระบบประปาจะหยุดทำงาน'],
  [14.05, 16.05, 'สอง: โหลดแผนที่ออฟไลน์'], [15.85, 18.25, 'และวิธีปฐมพยาบาลเก็บไว้ในเครื่อง ก่อนเน็ตจะล่ม'],
  [18.30, 18.95, 'และสาม...'],
  [20.60, 22.80, 'รีบเคลียร์ประวัติการค้นหาในมือถือให้เกลี้ยง!'], [22.85, 25.20, 'เพราะถ้าพลาดโดนกัดขึ้นมา จะได้ตายแบบมีศักดิ์ศรี...'],
  [26.70, 29.50, 'แล้วคุณล่ะ สิ่งแรกที่จะทำคืออะไร?'],
];
window.CUES = CUES;
function overlays(t) {
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0);
  // retro terminal tag
  const tag = 'SURVIVAL_LOG // DAY 01';
  const tl = Math.min(tag.length, Math.floor(t * 20));
  g.font = '400 34px VT323'; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (t < 5.4) { g.fillStyle = 'rgba(27,20,34,.8)'; g.fillRect(40, 38, 330, 40); g.fillStyle = '#4fe3c1'; g.fillText('> ' + tag.slice(0, tl) + (Math.floor(t * 3) % 2 ? '_' : ''), 52, 60); }
  // step counters (title face popped on 12 fps steps, on the music hit)
  for (const [n, t0, t1] of [[1, 10.05, 14.0], [2, 14.55, 18.0], [3, 18.30, 18.95]]) {
    if (t < t0 || t >= t1) continue;
    const u = (t - t0), pop_ = u < .25 ? back(Math.min(1, Math.floor(u * 12) / 3), 1.7) : 1;
    g.save(); g.translate(150, 190); g.scale(pop_, pop_); g.rotate(-.08);
    g.fillStyle = INK; g.beginPath(); g.arc(7, 8, 84, 0, TAU); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.font = '800 120px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(String(n), 0, 12); g.restore();
  }
  // subtitles: pill + outlined Kanit, bottom centre
  for (const [a, b, s] of CUES) {
    if (t < a || t >= b) continue;
    const y = 975; g.font = '800 54px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const w = g.measureText(s).width; const pill = 'ป้าเนี้ยบ'; g.font = '800 30px Kanit'; const pw = g.measureText(pill).width + 34;
    const total = w + pw + 20, x0 = 960 - total / 2;
    g.fillStyle = INK; g.beginPath(); g.roundRect(x0 + 3, y - 24 + 4, pw, 50, 25); g.fill();
    g.fillStyle = '#8e3b66'; g.beginPath(); g.roundRect(x0, y - 24, pw, 50, 25); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 30px Kanit'; g.textAlign = 'center'; g.fillText(pill, x0 + pw / 2, y + 3);
    g.font = '800 54px Kanit'; g.textAlign = 'left'; const sx = x0 + pw + 20;
    g.lineWidth = 11; g.strokeStyle = '#000'; g.strokeText(s, sx, y); g.fillStyle = '#fff'; g.fillText(s, sx, y);
  }
}

// ---------- the wipe (portal swirl) ----------
function wipeFrame(t) {
  const u = seg(t, WIPE[0], WIPE[1]);
  drawShot(Math.min(t, 17.249));
  const g = T.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const r = ei(u) * 1300, cx = 1100, cy = 480;
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
  drawShot(Math.max(t, 17.25));
  g.restore();
  // swirl rim: the portal is the only glow
  push(); translate(cx, cy); scale(r / 150 * 1.0, r / 150 * 1.0); portalRim(t); pop();
}
function portalRim(t) {
  const sp = Math.floor(t * 24) * .35;
  for (let k = 0; k < 6; k++) { const a0 = sp + k * TAU / 6, pts = []; for (let j = 0; j <= 10; j++) { const a = a0 + j / 10 * .9; pts.push([Math.cos(a) * 150, Math.sin(a) * 150]); } shape(pts, { closed: false, line: k % 2 ? PORTAL : '#ff93c2', lw: 20, boil: .3 }); }
}

// ---------- entry ----------
window.DUR = DUR;
window.TEXTS = t => {
  const out = [];
  if (t < 5.4) out.push({ id: 'tag', text: 'SURVIVAL_LOG // DAY 01', x0: 40, y0: 38, x1: 370, y1: 78, pass: true });
  for (const [n, t0, t1] of [[1, 10.05, 14.0], [2, 14.55, 18.0], [3, 18.30, 18.95]]) if (t >= t0 && t < t1) out.push({ id: 'n' + n, text: String(n), x0: 66, y0: 106, x1: 234, y1: 274, pass: true });
  return out;
};

// ---------- sound events (the mixer reads these from events.json) ----------
const EV = window.EV = [];
for (const id in L) EV.push({ t: L[id], type: 'vo', id });
EV.push({ t: 0, type: 'amb', d: DUR });
for (const t of [.9, 2.3, 5.0, 17.9, 24.5, 28.9]) EV.push({ t, type: 'moan' });
EV.push({ t: .6, type: 'squeak' }, { t: 4.2, type: 'whoosh' }, { t: 6.55, type: 'thud', v: .7 }, { t: 6.55, type: 'gasp' });
EV.push({ t: 8.65, type: 'portalOpen' }, { t: 8.95, type: 'portalHum', d: 5.0 }, { t: 8.95, type: 'waterRun', d: 3.2 }, { t: 12.7, type: 'waterRun', d: 1.2 }, { t: 12.1, type: 'portalWhoosh' });
EV.push({ t: 9.85, type: 'clink' }, { t: 10.95, type: 'clink' }, { t: 11.1, type: 'tink' }, { t: 12.0, type: 'tink' }, { t: 11.95, type: 'splash' }, { t: 13.75, type: 'splash', v: 1.3 }, { t: 13.8, type: 'slosh' });
EV.push({ t: 10.2, type: 'fish' }, { t: 10.6, type: 'fish' }, { t: 10.75, type: 'fish' });
for (const t of [10.05, 14.55, 18.30]) EV.push({ t, type: 'pop' });
for (const [i, t] of [16.9, 17.05, 17.2, 17.35].entries()) EV.push({ t, type: 'blip', v: 1 - i * .12, f: 1700 - i * 280 });
EV.push({ t: 17.4, type: 'sad' }, { t: 17.0, type: 'swirl' });
for (let k = 0; k < 14; k++) EV.push({ t: 20.7 + k * .115, type: 'tap', v: .8 + .2 * hash(k * 1.7) });
for (let i = 0; i < 5; i++) EV.push({ t: 20.9 + i * .45, type: 'swish' });
for (const t of [19, 20, 25.7, 26.2]) EV.push({ t, type: 'tick' });
EV.push({ t: 24.45, type: 'whistle' }, { t: 28.6, type: 'kazoo' });
EV.push({ t: 0, type: 'cue', name: 'hook' });
window.render = t => {
  frame(t); const g = T.g;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (t >= WIPE[0] && t < WIPE[1]) wipeFrame(t); else drawShot(t);
  overlays(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // fade in / out of the film itself: quick cut to black on the last frames is avoided; hold the callback
};
(async () => {
  init(document.getElementById('c'));
  try { LIPS = await (await fetch('/@film/voices/lips.json')).json(); } catch (e) { try { LIPS = await (await fetch('voices/lips.json')).json(); } catch (e2) { } }
  await document.fonts.load('800 54px Kanit'); await document.fonts.load('400 30px VT323'); await document.fonts.load('800 20px Kanit', 'ก');
  window.READY = true;
})();
