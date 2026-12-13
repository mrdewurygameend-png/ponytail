// chars.js: original cast for the film. eye/mouth/hand are the style's generic face parts; Tao, Ping (gadget), Bot and Puy (alien) are new.
// Local coordinates: Tao's origin is the middle of his hips, y up is negative; face is front view.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, S, tx, zoom } from './toon.js';

export const PAL = {
  skin: '#f1c9a6', skinS: '#d9a47f', soot: '#6e5a55', sootS: '#4f403d', hair: '#2d2433', hairS: '#1d1722', hairBurn: '#4a4650',
  hood: '#2f4468', hoodS: '#22324e', hoodD: '#1a2740', lace: '#33c9b8', frame: '#3b3945', brow: '#2d2433',
  skinV: '#f1c9a6', skinVs: '#d9a47f', white: '#ffffff', mouthIn: '#4a1a2a', tongue: '#e8637a',
  glow: '#52f0e0', glowIn: '#e9fffc', dev: '#8fa9bd', devS: '#6d8799',
  bot: '#c9d3dc', botS: '#9eacb9', botEye: '#ffd25a',
  alien: '#8fe3b4', alienS: '#62c08c', alienEye: '#ffffff',
};
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = PAL.skinV, closed = false, lw = 6, jitter = 0, lower = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  const E = ell(cx, cy, rx, ry, 36);
  shape(E, {
    fill: PAL.white, lw, shade: () => {
      const px = cx + look[0] * rx * .55 + jitter, py = cy + look[1] * ry * .5;
      dot(px, py, pupil);
      if (lid > 0) {   // upper eyelid
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) { const yb = cy + ry - lower * 2 * ry; fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 }); stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8); }
    }
  });
}
// Mouth: o open 0..1, w width multiplier, sm mouth corners (+ smile, − frown), skew lopsided mouth
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) {
    stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw);
    stroke([[lc[0] - 4, lc[1] - 5 * Math.sign(sm || 1)], [lc[0] + 3, lc[1] + 3]], lw * .7);
    return;
  }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  const P = [...up, ...dn];
  shape(P, {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + (cy - Math.min(lc[1], rc[1])) * .2 + 6), PAL.white, { boil: .3 });
      if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 21, col = PAL.skinV, { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);   // thumb crease
  pop();
}

// —— Tao ——
// P: {x,y,s,sq,lean, lid, look, brow, mouth:{o,w,sm}, blink, headTilt, armR:{h,bend}, armL, finger, holdR(fn(hx,hy,ang)), soot, frizz, sweat}
export function tao(P) {
  const s = P.s ?? 1;
  push(); translate(P.x, P.y + (P.bob || 0)); scale(s, s * (P.sq ?? 1));
  push(); rotate(P.lean ?? 0);
  const shL = [-122, -205], shR = [122, -205];
  const armL = P.armL || { h: [-8, 215], bend: -16 }, armR = P.armR || { h: [8, 215], bend: 16 };
  // hood bunched behind the neck
  shape(spline([[-96, -236], [-70, -300], [0, -318], [70, -300], [96, -236], [0, -196]]), { fill: PAL.hoodD, lw: 7 });
  // body
  shape(spline([[-60, -246], [-132, -226], [-152, -120], [-148, 90], [0, 110], [148, 90], [152, -120], [132, -226], [60, -246], [0, -210]]), {
    fill: PAL.hood, lw: 7, shade: () => fillOnly(spline([[40, -260], [160, -240], [170, 120], [60, 120], [80, -100]]), PAL.hoodS, { boil: .4 })
  });
  shape(spline([[-86, -30], [0, -14], [86, -30], [96, 60], [-96, 60]]), { fill: PAL.hoodS, lw: 6 });   // kangaroo pocket
  stroke([[-20, -150], [-34, -40]], 3, { line: PAL.hoodD });
  // neck hole + drawstrings
  shape(spline([[-66, -246], [0, -214], [66, -246], [40, -258], [-40, -258]]), { fill: PAL.skinS, lw: 6 });
  for (const sx of [-1, 1]) {
    stroke(spline([[sx * 34, -222], [sx * 40, -170], [sx * 30, -118]], false), 7, { line: PAL.lace });
    dot(sx * 30, -110, 7, PAL.lace); stroke([[sx * 30, -118], [sx * 30, -104]], 3);
  }
  // chest pin gadget (a tiny cousin of Ping; no glow)
  push(); translate(-86, -112); rotate(-.08);
  stroke([[0, -26], [-2, -40]], 4); dot(-2, -42, 4, '#ffb347');
  shape(rr(-26, -26, 52, 46, 9), { fill: PAL.dev, lw: 5 }); shape(rr(-17, -18, 34, 22, 4), { fill: '#dff3ee', lw: 4 });
  stroke([[-12, -8], [-5, -14], [2, -3], [10, -10]], 3); dot(-14, 12, 3.5, '#ffb347'); dot(14, 12, 3.5, '#ff6b6b'); pop();

  const drawArm = (sh, arm, side, holder) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]], ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    shape(noodle(sh, hp, arm.bend ?? 0, 64, 50), { fill: PAL.hood, lw: 7, shade: () => fillOnly(ell(sh[0] + arm.h[0] * .55 + side * 26, sh[1] + arm.h[1] * .55, 16, 70, 12), PAL.hoodS, { boil: .3 }) });
    shape(ell(hp[0] - Math.cos(ang) * 6, hp[1] - Math.sin(ang) * 6, 30, 26, 18), { fill: PAL.hoodD, lw: 6 });   // cuff
    if (side > 0) { push(); translate(hp[0] - Math.cos(ang) * 20, hp[1] - Math.sin(ang) * 20); rotate(ang + Math.PI / 2); shape(rr(-27, -9, 54, 18, 6), { fill: '#7b8794', lw: 5 }); shape(rr(-9, -12, 18, 14, 4), { fill: '#dff3ee', lw: 4 }); pop(); }
    if (holder) holder(hp[0], hp[1], ang);
    else hand(hp[0], hp[1], ang + (arm.hang || 0), 26, PAL.skin, { fist: !!arm.fist });
  };
  drawArm(shL, armL, -1, P.holdL);
  // head
  push(); translate(0, -330); rotate(P.headTilt ?? 0);
  head_tao(P);
  pop();
  drawArm(shR, armR, 1, P.holdR);
  pop();
  pop();
}
function head_tao(P) {
  const skin = P.soot ? PAL.soot : PAL.skin, skinS = P.soot ? PAL.sootS : PAL.skinS;
  for (const sx of [-1, 1]) shape(ell(sx * 104, 10, 18, 28, 16), { fill: skin, lw: 6 });
  shape(spline([[-96, -70], [-70, -112], [0, -126], [70, -112], [96, -70], [100, 10], [88, 74], [50, 118], [0, 132], [-50, 118], [-88, 74], [-100, 10]]), {
    fill: skin, lw: 7, shade: () => { fillOnly(spline([[36, -130], [120, -130], [120, 140], [30, 140], [70, 40]]), skinS, { boil: .4 }); if (P.soot) for (let i = 0; i < 18; i++) dot(-80 + hash(i * 3.1) * 160, -60 + hash(i * 5.3) * 170, 3, PAL.sootS); }
  });
  // hair, back layer + messy top
  const fz = P.frizz || 0, hc = fz ? PAL.hairBurn : PAL.hair, k = 1 + fz * .55;
  const H = [[-106, 0], [-112, -66], [-92, -112], [-66, -140 * k], [-44, -112], [-18, -156 * k], [4, -120], [34, -158 * k], [54, -116], [86, -134 * k], [100, -92], [112, -40], [106, 4], [88, -48], [56, -78], [24, -60], [-6, -82], [-40, -64], [-72, -76], [-94, -40]];
  shape(spline(H, true, 5), { fill: hc, lw: 7, shade: () => fillOnly(spline([[20, -170], [130, -170], [130, 0], [60, -70]]), fz ? '#38353d' : PAL.hairS, { boil: .3 }) });
  if (fz) for (let i = 0; i < 6; i++) stroke([[-70 + i * 28, -120], [-80 + i * 32 + (hash(i * 4.1) - .5) * 30, -190 - hash(i * 2.2) * 30]], 6, { line: PAL.hairBurn });
  stroke(spline([[-4, -122], [4, -150], [26, -166]], false), 5, { line: hc });
  // eyes behind round glasses
  const lid = P.blink ? 1 : clamp(P.lid ?? .42, 0, 1), look = P.look || [0, 0];
  const tw = P.twitch ? (Math.floor(P.twitch * 12) % 2 ? .18 : 0) : 0;
  for (const ex of [-50, 50]) {
    eye(ex, -10, 31, 33, { lid: clamp(lid + tw, 0, 1), look, pupil: P.pupil ?? 5, skin, lw: 6, jitter: P.jit || 0 });
    stroke(arc(ex, 30, 26, 8, Math.PI * .15, Math.PI * .85, 10), 3.5);   // eye bag
  }
  // brows: b>0 raised-inner (worried), b<0 flat/angry, r raises both
  const b = P.brow ?? .25, r = P.browUp ?? 0;
  for (const sx of [-1, 1]) stroke(spline([[sx * 84, -66 - r * 14 + b * 2], [sx * 52, -84 - r * 20 - b * 6], [sx * 20, -72 - r * 14 - b * 16]], false), 9, { line: PAL.brow });
  // round glasses (thin frame, no fill)
  for (const ex of [-50, 50]) { const L = shape(ell(ex, -10, 46, 46, 40), { line: PAL.frame, lw: 6 }); stroke(arc(ex - 16, -28, 24, 24, Math.PI * 1.15, Math.PI * 1.45, 6), 4, { line: 'rgba(255,255,255,.8)' }); }
  stroke(arc(0, -14, 8, 6, Math.PI * 1.1, Math.PI * 1.9, 6), 6, { line: PAL.frame });
  stroke([[-96, -14], [-108, -8]], 5, { line: PAL.frame }); stroke([[96, -14], [108, -8]], 5, { line: PAL.frame });
  // nose, mouth
  stroke(spline([[-4, 22], [4, 40], [-10, 46]], false), 5);
  const m = P.mouth || {};
  mouth(0, 82, 60, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? .35, skew: m.skew ?? .5, lw: 6 });
  if (P.sweat) { const u = P.sweat % 1; shape(spline([[96, -30 + u * 40], [106, -12 + u * 40], [96, 0 + u * 40], [86, -12 + u * 40]]), { fill: '#bfe9ff', lw: 5 }); }
}

// —— Ping: the floating gadget (the only teal glow in the film) ——
export function ping(x, y, t, { glow = .35, s = 1 } = {}) {
  push(); translate(x, y + Math.sin(t * 2.6) * 10); rotate(Math.sin(t * 1.9) * .08); scale(s);
  for (let k = 0; k < 2; k++) shape(ell(0, 0, 78 + k * 26 + glow * 20, 88 + k * 26 + glow * 20, 30), { fill: `rgba(82,240,224,${.16 * (1 - k * .4) * (.5 + glow)})`, stroke: false });
  for (const sx of [-1, 1]) shape(rr(sx * 52 - 11, -22, 22, 44, 10), { fill: PAL.devS, lw: 5 });
  shape(rr(-44, -62, 88, 124, 20), { fill: PAL.dev, lw: 7, shade: () => fillOnly(rect(14, -70, 40, 140), PAL.devS, { boil: .3 }) });
  shape(rr(-32, -48, 64, 56, 10), { fill: PAL.glowIn, lw: 5 });
  stroke(spline([[-24, -20], [-14, -38], [-2, -4], [10, -36], [22, -20]], false), 4, { line: '#22425a' });
  dot(-16, 30, 7, '#ffb347'); dot(16, 30, 7, '#ff6b6b'); stroke([[0, -62], [0, -84]], 5); dot(0, -86, 6, PAL.glow);
  pop();
}

// —— Bot: the shelf robot (beeps only) ——
export function bot(x, y, s = 1, { look = [0, 0], blink = false, tilt = 0, shock = 0, t = 0 } = {}) {
  push(); translate(x, y); rotate(tilt); scale(s);
  shape(rr(-34, -60, 68, 60, 14), { fill: PAL.bot, lw: 6, shade: () => fillOnly(rect(10, -70, 40, 80), PAL.botS, { boil: .3 }) });
  dot(0, -30, 7, '#ffb347');
  for (const sx of [-1, 1]) shape(noodle([sx * 34, -48], [sx * 56, -26 + Math.sin(t * 9) * shock * 8], sx * 8, 14, 11), { fill: PAL.bot, lw: 5 });
  stroke([[0, -96], [Math.sin(t * 3) * 4, -122]], 5); dot(Math.sin(t * 3) * 4, -124, 7, '#ff6b6b');
  shape(spline([[-48, -70], [-50, -112], [0, -128], [50, -112], [48, -70], [0, -62]]), { fill: PAL.bot, lw: 6, shade: () => fillOnly(rect(14, -130, 50, 80), PAL.botS, { boil: .3 }) });
  for (const ex of [-22, 22]) {
    if (blink) stroke([[ex - 11, -92], [ex + 11, -92]], 5);
    else shape(ell(ex, -92, 14 + shock * 3, 14 + shock * 5, 18), { fill: PAL.botEye, lw: 5, shade: () => dot(ex + look[0] * 5, -92 + look[1] * 5, 4.5) });
  }
  pop();
}

// —— Puy: the alien (non-verbal): lumpy mint blob, three eyes, a tentacle with a tablet ——
export function puy(x, y, s = 1, { t = 0, blink = false, look = [0, 0], tablet = 1, sq = 1, o = 0 } = {}) {
  push(); translate(x, y); scale(s, s * sq);
  const w = Math.sin(t * 5) * 4;
  shape(spline([[-130, 0], [-150, -90], [-110, -190], [-40, -250 + w], [40, -250 - w], [110, -190], [150, -90], [130, 0], [60, 24], [-60, 24]], true, 6), {
    fill: PAL.alien, lw: 7, shade: () => { fillOnly(ell(70, -80, 90, 150, 20), PAL.alienS, { boil: .3 }); for (const [a, b, r] of [[-70, -170, 9], [60, -200, 7], [-100, -60, 8]]) dot(a, b, r, PAL.alienS); }
  });
  stroke([[-30, -250], [-40, -300 - w]], 6); dot(-40, -304 - w, 9, '#ffd25a'); stroke([[30, -250], [44, -296 + w]], 6); dot(44, -300 + w, 9, '#ffd25a');
  for (const [ex, ey, er] of [[-52, -150, 26], [0, -176, 30], [52, -150, 26]]) {
    if (blink) stroke([[ex - er * .7, ey], [ex + er * .7, ey]], 6);
    else shape(ell(ex, ey, er, er * 1.1, 20), { fill: PAL.white, lw: 6, shade: () => dot(ex + look[0] * er * .4, ey + look[1] * er * .4, 7) });
  }
  mouth(0, -92, 56, { o, sm: .4, lw: 6, teeth: false });
  if (tablet > 0) {
    const tp = [150, -60 - (1 - tablet) * 40];
    shape(noodle([120, -60], tp, 16, 26, 20), { fill: PAL.alien, lw: 6 });
    push(); translate(tp[0] + 20, tp[1] - 36); rotate(-.1 + Math.sin(t * 6) * .03);
    shape(rr(-78, -62, 156, 124, 12), { fill: '#3a3f4d', lw: 7 }); shape(rr(-68, -52, 136, 104, 6), { fill: '#d8f3c9', lw: 4 });
    text('WiFi?', 0, 0, { font: '400 62px VT323', fill: '#1d3a2a' });
    pop();
  }
  pop();
}
export const tabletText = 'WiFi?';
