// chars.js — the film's own cast and props: ครูต้น (the instructor), the alien, the saucer + beam, a motorbike taxi, a clothes rack
// Origin at the feet, y down. Built on toon.js: constant screen-space line, boil, flat fills with hard shadow shapes.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const GLOW = '#8cffc9';   // the tractor beam: the only thing that glows, nothing else uses it
export const PAL = {
  skin: '#e2a877', skinS: '#c2845a', tank: '#f2872b', tankS: '#c9661a', shorts: '#2e3a6b', shortsS: '#222b52',
  wrapA: '#3f7fd6', wrapB: '#e9506a', wrapC: '#f4efe2', stache: '#3a2418', brow: '#3a2418',
  col: '#c4ccd6', colS: '#959fad', sandal: '#3fb6a8', white: '#ffffff', mouthIn: '#4a1a2a', tongue: '#e8637a',
  blob: '#b99cff', blobS: '#9077e0', blobL: '#dccfff', hull: '#e9e1cc', hullS: '#bdb39a', dome: '#cfe6ff', domeS: '#a8c6ea',
};

// —— face parts ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 5, skin = PAL.skin, lw = 6, jitter = 0, closed = false } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .1, rx * .8, ry * .4, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl], [cx + rx * 1.2, yl]], lw);
      }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, lw = 6 } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k], rc = [cx + hw, cy - sm * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  shape([...quad(lc, [cx, cy - h * .2], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (o > .22) fillOnly(rect(cx - hw * 1.2, cy - h * .9, hw * 2.4, h * .35 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// hand: 'open' | 'fist' | 'point' (index finger up) | 'thumb' (thumb up) | 'flat' (stiff open palm, fingers out)
export function hand(x, y, ang, kind = 'open', r = 22, col = PAL.skin) {
  push(); translate(x, y);
  if (kind === 'point' || kind === 'thumb') {
    shape(spline([[-r * .9, -r * .5], [r * .8, -r * .6], [r * 1.0, r * .5], [-r * .7, r * .8]]), { fill: col, lw: 6 });
    const fx = kind === 'point' ? -r * .35 : r * .55;
    shape(rr(fx - r * .32, -r * 2.1, r * .64, r * 1.8, r * .32), { fill: col, lw: 6 });
    for (let k = 0; k < 3; k++) stroke([[-r * .6, -r * .2 + k * r * .3], [r * .5, -r * .25 + k * r * .3]], 3.5);
  } else {
    rotate(ang);
    const pts = kind === 'fist' ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
      : kind === 'flat' ? spline([[-r * .5, -r * .7], [r * 1.6, -r * .6], [r * 1.75, -r * .1], [r * 1.6, r * .45], [-r * .5, r * .7], [-r * .8, 0]])
        : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
    shape(pts, { fill: col, lw: 6 });
  }
  pop();
}

// —— ครูต้น ——
// P: {x,y,s,sq,lean,bob,t, armR:{h,bend,hand}, armL, lid,look,brow,mouth:{o,w,sm}, blink, nerv, sweat, puff, towels, sock, sockFall, legL, legR, headTilt, pupil, wide}
export function instructor(P) {
  const ner = P.nerv ?? 0, jit = ner ? (hash(Math.floor((P.t || 0) * 12) * 3.3) - .5) * 8 * ner : 0;
  push(); translate(P.x + jit, P.y + (P.bob || 0)); scale(P.s ?? 1, (P.s ?? 1) * (P.sq ?? 1));
  // legs + flip-flops
  const legL = P.legL || [0, 0], legR = P.legR || [0, 0];
  for (const [sx, lg] of [[-1, legL], [1, legR]]) {
    const hip = [sx * 46, -150], ank = [sx * 52 + lg[0], -18 + lg[1]];
    shape(noodle(hip, ank, sx * -4, 38, 32), { fill: PAL.skin, lw: 7 });
    shape(spline([[ank[0] - 34, ank[1] + 18], [ank[0] - 30, ank[1] + 4], [ank[0] + 30, ank[1] + 2], [ank[0] + 36, ank[1] + 18]]), { fill: PAL.sandal, lw: 6 });
    stroke([[ank[0] - 12, ank[1] + 4], [ank[0], ank[1] - 8], [ank[0] + 12, ank[1] + 4]], 4);
  }
  push(); rotate(P.lean ?? 0);
  // shorts
  shape(spline([[-118, -200], [-128, -110], [-30, -100], [0, -130], [30, -100], [128, -110], [118, -200]]), { fill: PAL.shorts, lw: 7, shade: () => fillOnly(rect(40, -230, 120, 140), PAL.shortsS, { boil: .3 }) });
  // pear body in an orange tank top
  const body = spline([[-44, -392], [-92, -366], [-108, -300], [-128, -230], [-122, -178], [0, -160], [122, -178], [128, -230], [108, -300], [92, -366], [44, -392]]);
  shape(body, {
    fill: PAL.tank, lw: 7, shade: () => {
      fillOnly(spline([[60, -400], [120, -340], [140, -200], [90, -150], [70, -260]]), PAL.tankS, { boil: .4 });
      fillOnly(spline([[-44, -400], [0, -350], [44, -400]]), PAL.skin, { boil: .3 });                          // neckline
      for (const sx of [-1, 1]) fillOnly(ell(sx * 108, -330, 30, 52, 16), PAL.skin, { boil: .3 });               // armholes
    }
  });
  stroke(spline([[-44, -392], [0, -348], [44, -392]], false), 6);
  // pha khao ma: checked cloth at the waist, knot at the front
  shape(spline([[-130, -232], [0, -222], [130, -232], [134, -180], [0, -168], [-134, -180]]), {
    fill: PAL.wrapA, lw: 6, shade: () => {
      for (let k = -6; k <= 6; k++) fillOnly(rect(k * 22 - 5, -250, 10, 100), PAL.wrapC, { boil: .2 });
      for (let k = 0; k < 3; k++) fillOnly(rect(-160, -226 + k * 18, 320, 7), PAL.wrapB, { boil: .2 });
    }
  });
  shape(spline([[84, -214], [112, -222], [120, -196], [96, -186]]), { fill: PAL.wrapA, lw: 5 });   // knot on the hip
  // neck + head
  shape(rr(-30, -420, 60, 40, 12), { fill: PAL.skin, lw: 6 });
  push(); translate(0, -500); rotate(P.headTilt ?? 0); head(P, ner); pop();
  // arms in front
  for (const [side, arm] of [[-1, P.armL || { h: [-40, 150], bend: -14 }], [1, P.armR || { h: [40, 150], bend: 14 }]]) {
    const sh = [side * 104, -338], hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 40, 32), { fill: PAL.skin, lw: 7 });
    const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    if (arm.hold === 'mug') mug(hp[0] + side * 6, hp[1] - 34);
    if (arm.hold === 'case') briefcase(hp[0], hp[1] + 70, 1);
    hand(hp[0], hp[1], ang, arm.hand || 'open', 24);
    if (P.towels) towelOn(hp, sh, side);
    if (side === 1 && P.sock != null && P.sock < 1) sockOn(hp, P.sock);
  }
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-140, -640 + u * 60, 1.4); sweat(150, -610 + ((u + .5) % 1) * 60, 1.1); }
  pop();
}
function head(P, ner) {
  for (const sx of [-1, 1]) shape(ell(sx * 108, 6, 20, 28, 16), { fill: PAL.skin, lw: 6, shade: () => fillOnly(ell(sx * 104, 8, 8, 14, 12), PAL.skinS, { boil: .3 }) });
  const puff = P.puff || 0;
  shape(spline([[0, -108], [76, -92], [108, -30], [104 + puff * 22, 50], [70 + puff * 18, 100], [0, 116], [-70 - puff * 18, 100], [-104 - puff * 22, 50], [-108, -30], [-76, -92]]), {
    fill: PAL.skin, lw: 7, shade: () => fillOnly(spline([[60, -100], [120, -20], [110, 90], [40, 120], [86, 20]]), PAL.skinS, { boil: .4 })
  });
  // eyes (touching), heavy lids, eye bags
  const look = P.look || [0, 0], lid = P.blink ? 1 : clamp(P.lid ?? .42, 0, 1), pu = P.pupil ?? 5.5;
  const shake = ner ? (hash(Math.floor((P.t || 0) * 24) * 1.7) - .5) * 4 * ner : 0;
  const wide = P.wide ?? 1;
  for (const ex of [-38, 38]) {
    eye(ex, -18, 38 * wide, 42 * wide, { lid: ex > 0 && P.lid2 != null ? P.lid2 : lid, look, pupil: pu, jitter: shake, lw: 6 });
    stroke(arc(ex, 30, 26, 9, Math.PI * .15, Math.PI * .85, 10), 4);
  }
  // brows: b < 0 = stern (inner ends down), b > 0 = worried (inner ends up)
  const b = P.brow ?? -.6;
  for (const sx of [-1, 1]) shape(noodle([sx * 14, -66 - b * 12], [sx * 82, -78 + b * 8], -sx * 4, 16, 12), { fill: PAL.brow, lw: 5 });
  // nose
  shape(ell(0, 32, 24, 20, 20), { fill: PAL.skin, lw: 6, shade: () => fillOnly(ell(10, 40, 12, 9, 12), PAL.skinS, { boil: .3 }) });
  // mouth, then the moustache over its top edge
  const m = P.mouth || {};
  mouth(0, 84, 64, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.2, lw: 6 });
  if (P.drool) shape(spline([[-22, 96], [-12, 96], [-14, 96 + P.drool * 60], [-18, 104 + P.drool * 66], [-22, 96 + P.drool * 60]]), { fill: '#bfe9ff', lw: 4 });
  const mw = 1 + (m.o || 0) * .15;
  shape(spline([[0, 52], [36 * mw, 48], [80 * mw, 62], [96 * mw, 82], [70 * mw, 76], [36 * mw, 74], [0, 70], [-36 * mw, 74], [-70 * mw, 76], [-96 * mw, 82], [-80 * mw, 62], [-36 * mw, 48]]), { fill: PAL.stache, lw: 5 });
  // colander helmet + bent antenna
  stroke(spline([[18, -168], [26, -214], [8, -238], [30, -262]], false), 6);
  shape(ell(30, -266, 12, 12, 14), { fill: '#ff5a4a', lw: 5 });
  shape([...arc(0, -96, 124, 100, Math.PI * 1.0, Math.PI * 2.0, 32)], {
    fill: PAL.col, lw: 7, shade: () => {
      fillOnly(ell(60, -150, 70, 60, 24), PAL.colS, { boil: .3 });
      for (let r = 0; r < 3; r++) for (let k = -4; k <= 4; k++) { const x = k * 24 + (r % 2) * 12, y = -120 - r * 28; if (Math.abs(x) < 100 - r * 22) dot(x, y, 4.5); }
    }
  });
  shape(rr(-132, -104, 264, 26, 12), { fill: PAL.col, lw: 6, shade: () => fillOnly(rect(40, -110, 110, 40), PAL.colS, { boil: .3 }) });
  for (const sx of [-1, 1]) stroke(spline([[sx * 128, -98], [sx * 150, -112], [sx * 152, -86], [sx * 130, -84]], false), 6);
}
// laundry draped over a straight arm (the disguise)
const TOWEL = ['#ff9fb6', '#7cc6ff'];
function towelOn(hp, sh, side) {
  const mx = lerp(sh[0], hp[0], .55), my = lerp(sh[1], hp[1], .55) - 8;
  shape(spline([[mx - 54, my - 6], [mx + 54, my - 6], [mx + 58, my + 130], [mx + 20, my + 140], [mx - 20, my + 132], [mx - 58, my + 138]]), {
    fill: TOWEL[side > 0 ? 1 : 0], lw: 6, shade: () => { fillOnly(rect(mx - 70, my + 100, 140, 12), PAL.white, { boil: .2 }); fillOnly(rect(mx + 20, my - 10, 50, 160), 'rgba(0,0,0,.12)', { boil: .2 }); }
  });
}
function sockOn(hp, fall) {
  push(); translate(hp[0] + 10, hp[1] + 10 + fall * fall * 900); rotate(fall * 3);
  shape(spline([[-14, -20], [14, -20], [16, 40], [40, 52], [36, 70], [-2, 64], [-16, 40]]), { fill: '#fff4c8', lw: 5, shade: () => fillOnly(rect(-30, -10, 80, 10), '#e9506a', { boil: .2 }) });
  pop();
}

// —— the alien: lilac blob, three eye-stalks, stubby arms; non-verbal ——
// P: {x,y,s,rot,look:[x,y] or per-eye array, lid, stalk:[a0,a1,a2] bend, arms (0..1 raise), shrug, mouth o, t, drip}
export function alien(P) {
  push(); translate(P.x, P.y); rotate(P.rot || 0); scale(P.s ?? 1);
  const t = P.t || 0, wob = Math.sin(t * 8) * 3;
  // stubby arms
  const ar = P.arms ?? 0, sh = P.shrug ?? 0;
  for (const sx of [-1, 1]) shape(noodle([sx * 70, -70], [sx * (110 + sh * 20), -70 - ar * 60 - sh * 50], sx * 10, 26, 20), { fill: PAL.blob, lw: 6 });
  if (P.hold === 'case') briefcase(110 + sh * 20, -70 - ar * 60 - sh * 50 + 70, .9);
  // body
  shape(spline([[-90, 0], [-96, -70], [-60, -140], [0 + wob, -158], [60, -140], [96, -70], [90, 0], [0, 10]]), {
    fill: PAL.blob, lw: 7, shade: () => {
      fillOnly(spline([[40, -160], [110, -80], [100, 20], [50, 10], [70, -80]]), PAL.blobS, { boil: .4 });
      for (const [sx, sy, r] of [[-50, -60, 12], [-20, -110, 8], [30, -30, 10]]) fillOnly(ell(sx, sy, r, r * .8, 12), PAL.blobL, { boil: .3 });
    }
  });
  // drip (gross but cute)
  const d = ((P.drip ?? t) * .7) % 1;
  shape(spline([[-40, 2], [-26, 2], [-28, 14 + d * 26], [-33, 22 + d * 30], [-38, 14 + d * 26]]), { fill: PAL.blob, lw: 5 });
  // small mouth
  mouth(0, -48, 34, { o: P.mouth || 0, sm: P.sm ?? .3, lw: 5 });
  // three eye stalks
  const st = P.stalk || [0, 0, 0], lk = P.look || [0, 0];
  [[-38, -140, -.35], [0, -156, 0], [38, -140, .35]].forEach(([bx, by, a0], i) => {
    const a = a0 + st[i], L = 70 + (i === 1 ? 14 : 0), tip = [bx + Math.sin(a) * L, by - Math.cos(a) * L];
    shape(noodle([bx, by], tip, (i - 1) * 6, 16, 12), { fill: PAL.blob, lw: 6 });
    const look = Array.isArray(lk[0]) ? lk[i] : lk;
    eye(tip[0], tip[1] - 6, 22, 22, { lid: P.lid ?? .1, look, pupil: 5, skin: PAL.blobS, lw: 5, closed: P.blink });
  });
  pop();
}

// —— saucer + beam ——
// beam: 0..1 (opens with a gentle overshoot), len: beam length down, wide: half-width at the bottom
export function beam(x, y, len, wide, a, t) {
  if (a <= 0) return;
  const top = 70;
  shape([[x - top, y], [x + top, y], [x + wide, y + len], [x - wide, y + len]], { fill: GLOW, alpha: .30 * a, line: null, stroke: false, boil: .6 });
  shape([[x - top * .5, y], [x + top * .5, y], [x + wide * .55, y + len], [x - wide * .55, y + len]], { fill: GLOW, alpha: .22 * a, stroke: false, boil: .6 });
  for (let k = 0; k < 3; k++) {   // flat rings travelling up the beam
    const u = ((t * .7 + k / 3) % 1), yy = y + len * (1 - u), w = lerp(top, wide, 1 - u);
    shape(ell(x, yy, w * .9, 16 + 20 * (1 - u), 30), { fill: null, line: GLOW, lw: 5, alpha: .7 * a * Math.sin(u * Math.PI), boil: .5 });
  }
}
export function saucer(x, y, s, { t = 0, tilt = 0, lights = 1, alienIn = null, wheel = null } = {}) {
  push(); translate(x, y); rotate(tilt); scale(s);
  // dome (alien inside, drawn first and clipped by the glass)
  shape(arc(0, -10, 110, 100, Math.PI, TAU, 28), {
    fill: PAL.dome, lw: 7, shade: () => {
      if (alienIn) alien({ ...alienIn, x: 0, y: 60, s: .55 });
      if (wheel) wheelInDome(wheel);
      fillOnly(spline([[-80, -60], [-50, -90], [-40, -70], [-70, -40]]), 'rgba(255,255,255,.6)', { boil: .2 });
    }
  });
  // hull
  shape(spline([[-250, 0], [-170, -36], [0, -46], [170, -36], [250, 0], [170, 40], [0, 52], [-170, 40]]), {
    fill: PAL.hull, lw: 8, shade: () => { fillOnly(rect(-300, 10, 600, 60), PAL.hullS, { boil: .3 }); for (let k = -3; k <= 3; k++) fillOnly(ell(k * 62, -12, 18, 10, 14), '#6c6a80', { boil: .2 }); }
  });
  stroke(spline([[-246, 2], [-120, 18], [0, 22], [120, 18], [246, 2]], false), 5);
  // underside lights: part of the device, so they glow mint
  for (let k = -2; k <= 2; k++) { const on = lights * (.5 + .5 * Math.sin(t * 10 + k)); shape(ell(k * 70, 34, 14, 8, 12), { fill: on > .5 ? GLOW : '#4d8a76', lw: 4 }); }
  pop();
}
function wheelInDome(W) {   // the tiny lab-rat wheel with ครูต้น in it
  const a = W.t * 9;
  shape(ell(0, -52, 46, 46, 30), { fill: '#f7e9a8', lw: 5 });
  for (let k = 0; k < 6; k++) stroke([[0, -52], [Math.cos(a + k) * 44, -52 + Math.sin(a + k) * 44]], 3);
  instructor({ x: 0, y: -14, s: .11, t: W.t, nerv: 1, lean: .2, mouth: { o: .7 }, brow: 1, lid: 0, legL: [Math.sin(W.t * 24) * 40, 0], legR: [-Math.sin(W.t * 24) * 40, 0], armL: { h: [-60, -60] }, armR: { h: [60, -60] } });
}

// —— motorbike taxi (side view, facing right) ——
export function motoTaxi(x, y, s, t) {
  push(); translate(x, y); scale(s);
  const bump = Math.floor(t * 12) % 2 ? -3 : 0;
  for (const wx of [-90, 100]) { shape(ell(wx, -40, 42, 42, 24), { fill: '#2a2a33', lw: 7, shade: () => fillOnly(ell(wx, -40, 18, 18, 14), '#c9c9d6', { boil: .2 }) }); }
  translate(0, bump);
  shape(spline([[-130, -70], [-40, -96], [60, -90], [130, -120], [150, -80], [70, -60], [-120, -56]]), { fill: '#e0383e', lw: 7, shade: () => fillOnly(rect(-140, -72, 300, 20), '#a8222a', { boil: .3 }) });
  stroke([[110, -110], [96, -170], [130, -176]], 6);
  // rider: orange vest, helmet
  shape(noodle([-20, -100], [40, -40], 10, 34, 28), { fill: '#3a3f5c', lw: 6 });
  shape(spline([[-60, -110], [-50, -220], [10, -236], [30, -150], [10, -100]]), { fill: '#ff8c1a', lw: 7, shade: () => text('07', -18, -170, { font: '700 40px Mitr', fill: INK }) });
  shape(noodle([0, -200], [110, -170], -10, 26, 22), { fill: '#ff8c1a', lw: 6 });
  shape(ell(-14, -268, 46, 44, 24), { fill: '#e2a877', lw: 7 });
  shape([...arc(-14, -276, 52, 46, Math.PI, TAU, 20)], { fill: '#2d6df0', lw: 7 });
  eye(10, -262, 12, 14, { lid: .3, look: [1, 0], pupil: 4, lw: 5 });
  pop();
}

// —— A-frame clothes drying rack with laundry ——
export function clothesRack(x, y, s, t) {
  push(); translate(x, y); scale(s);
  const wood = '#b89466';
  stroke([[-150, 0], [-110, -520]], 14, { line: INK }); stroke([[-150, 0], [-110, -520]], 6, { line: wood });
  stroke([[150, 0], [110, -520]], 14, { line: INK }); stroke([[150, 0], [110, -520]], 6, { line: wood });
  for (const yb of [-520, -330]) { stroke([[-180, yb], [180, yb]], 14); stroke([[-180, yb], [180, yb]], 6, { line: wood }); }
  shape(spline([[-170, -520], [-60, -520], [-56, -360], [-110, -350], [-172, -364]]), { fill: TOWEL[0], lw: 6, shade: () => fillOnly(rect(-200, -400, 200, 12), PAL.white, { boil: .2 }) });
  shape(spline([[10, -520], [150, -520], [148, -390], [80, -380], [12, -392]]), { fill: TOWEL[1], lw: 6, shade: () => fillOnly(rect(0, -420, 200, 12), PAL.white, { boil: .2 }) });
  shape(spline([[-80, -330], [-30, -330], [-28, -250], [-80, -256]]), { fill: '#fff4c8', lw: 5 });
  shape(spline([[40, -330], [90, -330], [92, -240], [42, -244]]), { fill: '#fff4c8', lw: 5 });
  pop();
}

// —— episode 2 props ——
export function mug(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  shape(spline([[26, -26], [50, -22], [52, 8], [26, 12]], false).concat([[26, 4], [40, 2], [40, -14], [26, -14]]), { fill: '#fff3d6', lw: 6 });
  shape(rr(-28, -40, 56, 70, 8), { fill: '#fff3d6', lw: 6, shade: () => { fillOnly(rect(8, -44, 26, 80), '#e2d2b0', { boil: .3 }); fillOnly(rect(-30, -16, 70, 14), '#e9506a', { boil: .2 }); } });
  shape(ell(0, -40, 28, 7, 18), { fill: '#5b3420', lw: 5 });
  pop();
}
export function briefcase(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  shape(rr(-22, -60, 44, 22, 8), { fill: null, lw: 7 });
  shape(rr(-70, -44, 140, 96, 10), { fill: '#8a4b2a', lw: 7, shade: () => { fillOnly(rect(20, -50, 60, 110), '#6b3a20', { boil: .3 }); fillOnly(rect(-80, -6, 160, 8), '#6b3a20', { boil: .2 }); } });
  shape(rr(-10, -10, 20, 14, 3), { fill: '#ffd76a', lw: 4 });
  pop();
}
