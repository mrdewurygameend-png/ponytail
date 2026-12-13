// chars.js — the cast: Non (panicky human in a cooking-pot helmet and a duck swim ring) and Tusa (a deadpan hovering water-dispenser robot)
// plus props. Local coordinates: origin at the feet (Tusa: under the hover jet), y down, face=1 faces right.
// eye() / mouth() / hand() are adapted from the Lemo-Opuscar scifi-toon demo.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const PAL = {
  skin: '#d9a079', skinS: '#b97f5a', hair: '#2b2230', pj: '#4f7fd9', pjS: '#3a5fb0', star: '#ffe680',
  ring: '#ffcf3a', ringS: '#e0a722', beak: '#ff8a2a', pot: '#b9c3cf', potS: '#8a95a3', slip: '#ff9ecb', slipS: '#e0719f',
  bot: '#eef2f4', botS: '#c5d0d8', trim: '#2ba59a', trimS: '#1e7d74', screen: '#d9f2ec', jug: '#cfeefc', water: '#5ab8ec', waterS: '#3d93c6',
  arm: '#9aa6b2', glow: '#56f0ff',
  mouthIn: '#4a1a2a', tongue: '#e8637a', white: '#ffffff',
  zskin: '#97ad7f', zskinS: '#768c60', zshirt: '#8b6fa6', zshirtS: '#6c5389', bib: '#ffffff', bibC: '#e04848',
};
export const GLOW = PAL.glow;   // belongs to Tusa's jet and projector only

// —— face parts ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = PAL.skin, closed = false, lw = 6, jitter = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  shape([...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 21, col = PAL.skin, { fist = false, lw = 6, point = false } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist || point ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  if (point) shape(noodle([r * .5, -r * .3], [r * 2.1, -r * .35], 0, r * .55, r * .5), { fill: col, lw });
  shape(pts, { fill: col, lw });
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// —— Non ——
// P: {x,y,s,face,lean,bob,sq,t, look,lid,brow(+1 worried, −1 stern),pupil,blink,nerv, mouth:{o,w,sm}, armL/armR:{h:[dx,dy],bend,fist,point}, hold:'sword', swordA, noArms, sweat}
export function non(P) {
  const f = P.face ?? 1, ner = P.nerv ?? 0;
  const jit = ner ? (hash(Math.floor((P.t || 0) * 12) * 3.3) - .5) * 8 * ner : 0;
  push(); translate(P.x + jit, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  for (const sx of [-1, 1]) {
    const hip = [sx * 28, -150], ank = [sx * 32, -24];
    shape(noodle(hip, ank, sx * -4, 42, 36), { fill: PAL.pj, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 10 : -80, -160, 70, 150), PAL.pjS, { boil: .3 }) });
    shape(spline([[ank[0] - 30, ank[1] + 26], [ank[0] - 26, ank[1]], [ank[0] + 12, ank[1] - 4], [ank[0] + 44, ank[1] + 12], [ank[0] + 40, ank[1] + 28]]), { fill: PAL.slip, lw: 7, shade: () => fillOnly(rect(ank[0] - 40, ank[1] + 18, 100, 20), PAL.slipS, { boil: .3 }) });
  }
  push(); rotate(P.lean ?? 0);
  const shB = [-62, -312], shF = [58, -310];
  const armB = P.armL || { h: [-16, 150], bend: -14 }, armF = P.armR || { h: [18, 150], bend: 14 };
  const drawArm = (sh, arm, front) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]], ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    if (front && P.hold === 'sword') sword(hp[0], hp[1], P.swordA ?? -1.2, P.swordL ?? 1);
    shape(noodle(sh, hp, arm.bend ?? 0, 40, 32), { fill: PAL.pj, lw: 7 });
    hand(hp[0] + Math.cos(ang) * 10, hp[1] + Math.sin(ang) * 10, ang, 20, PAL.skin, { fist: arm.fist || (front && P.hold === 'sword'), point: arm.point });
  };
  if (!P.noArms) drawArm(shB, armB, false);
  // pyjama top with stars
  shape(spline([[0, -340], [62, -322], [84, -240], [72, -150], [0, -138], [-72, -150], [-84, -240], [-62, -322]]), {
    fill: PAL.pj, lw: 7, shade: () => {
      fillOnly(spline([[30, -350], [96, -320], [100, -150], [50, -130], [66, -240]]), PAL.pjS, { boil: .4 });
      for (const [sx, sy] of [[-40, -290], [10, -250], [-30, -200], [40, -300]]) fillOnly(spline([[sx, sy - 11], [sx + 4, sy - 3], [sx + 12, sy], [sx + 4, sy + 4], [sx, sy + 12], [sx - 4, sy + 4], [sx - 12, sy], [sx - 4, sy - 3]]), PAL.star, { boil: .3 });
    }
  });
  stroke([[-20, -336], [0, -300], [20, -336]], 5);
  // duck swim ring round the waist
  shape(ell(0, -168, 124, 44, 40), { fill: PAL.ring, lw: 7, shade: () => { fillOnly(ell(30, -150, 120, 30, 30), PAL.ringS, { boil: .3 }); fillOnly(ell(-60, -184, 26, 8, 12), '#fff3b8', { boil: .2 }); } });
  shape(ell(92, -214, 32, 30, 24), { fill: PAL.ring, lw: 6 });                         // duck head
  shape(spline([[118, -222], [152, -214], [120, -202]]), { fill: PAL.beak, lw: 5 });
  dot(100, -222, 5);
  // neck + head
  shape(noodle([4, -334], [10, -372], 0, 34, 34), { fill: PAL.skin, lw: 6 });
  push(); translate(12, -450); rotate(P.headTilt ?? 0);
  headNon(P, ner);
  pop();
  if (!P.noArms) drawArm(shF, armF, true);
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-96, -560 + u * 40, 1.2); sweat(118, -540 + ((u + .5) % 1) * 40, 1); }
  pop();
}
function headNon(P, ner) {
  shape(ell(-84, 10, 16, 24, 16), { fill: PAL.skin, lw: 6 });
  shape(spline([[-10, -96], [60, -88], [92, -30], [92, 40], [64, 92], [0, 104], [-56, 88], [-88, 30], [-88, -40], [-60, -86]]), {
    fill: PAL.skin, lw: 7, shade: () => fillOnly(spline([[60, -60], [110, -20], [110, 120], [20, 120], [70, 40]]), PAL.skinS, { boil: .3 })
  });
  // hair poking out under the pot
  for (const [hx, d] of [[-92, -1], [-70, -1], [82, 1]]) shape(spline([[hx - 10, -62], [hx + d * 22, -42], [hx + 8, -70]]), { fill: PAL.hair, lw: 5 });
  // cooking-pot helmet
  shape(rr(-138, -70, 18, 14, 6), { fill: PAL.potS, lw: 5 }); shape(rr(118, -72, 22, 14, 6), { fill: PAL.potS, lw: 5 });   // handles
  shape(spline([[-104, -56], [-98, -138], [0, -150], [98, -138], [106, -58], [0, -48]]), { fill: PAL.pot, lw: 7, shade: () => { fillOnly(rect(40, -160, 80, 120), PAL.potS, { boil: .3 }); fillOnly(rect(-70, -132, 18, 60), '#e8eef4', { boil: .3 }); } });
  shape(rr(-112, -70, 224, 22, 10), { fill: PAL.potS, lw: 6 });
  // eyes
  const look = P.look || [0, 0], shake = ner ? (hash(Math.floor((P.t || 0) * 24) * 1.7) - .5) * 4 * ner : 0, lid = P.blink ? 1 : (P.lid ?? .05);
  eye(-12, -4, 36 * (P.eyeS ?? 1), 40 * (P.eyeS ?? 1), { lid, look, pupil: P.pupil ?? 4.5, jitter: shake, closed: P.closed });
  eye(46, -6, 29 * (P.eyeS ?? 1), 34 * (P.eyeS ?? 1), { lid, look, pupil: (P.pupil ?? 4.5) * .9, jitter: shake, closed: P.closed });
  const br = P.brow ?? 1;   // +1 worried (inner ends up), −1 stern (inner ends down)
  stroke([[-50, -50 + br * 4], [0, -54 - br * 10]], 8, { line: PAL.hair }); stroke([[24, -56 - br * 10], [74, -50 + br * 4]], 8, { line: PAL.hair });
  shape(spline([[50, 18], [70, 34], [60, 46], [44, 40]]), { fill: PAL.skin, lw: 5 });
  const m = P.mouth || {};
  mouth(26, 66, 58, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.4, skew: m.skew || 0, lw: 6 });
}
// sleeve + hand drawn in world space (for the hug, where the arms go in front of Tusa)
export function nonArm(sh, hp, bend = 0, s = 1, o = {}) {
  shape(noodle(sh, hp, bend, 40 * s, 32 * s), { fill: PAL.pj, lw: 7 });
  const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
  hand(hp[0], hp[1], ang, 20 * s, PAL.skin, o);
}

// —— Tusa ——
// P: {x,y,s,t, lid,look,blink,mouth:{o,w}, armL/armR:{h,bend}, level(water 0..1), slosh, beam}
export function tusa(P) {
  const t = P.t || 0;
  push(); translate(P.x, P.y + Math.sin(t * 2.4) * 8 + (P.bob || 0)); scale(P.s ?? 1, (P.s ?? 1) * (P.sq ?? 1));
  // hover jet: flat translucent rings (the only glow in the film)
  const fl = .8 + .2 * hash(Math.floor(t * 12) * 2.1);
  shape(ell(0, 18, 96 * fl, 26 * fl, 30), { fill: GLOW, stroke: false, alpha: .25 });
  shape(ell(0, 8, 64 * fl, 17 * fl, 26), { fill: GLOW, stroke: false, alpha: .5 });
  shape(rr(-56, -24, 112, 26, 10), { fill: PAL.arm, lw: 6 });
  const drawArm = (sx, arm) => {
    const sh = [sx * 112, -150], hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 22, 18), { fill: PAL.arm, lw: 6 });
    shape(ell(hp[0], hp[1], 16, 16, 16), { fill: PAL.botS, lw: 5 });
  };
  drawArm(-1, P.armL || { h: [-34, 70], bend: 10 });
  // water jug (upside down, the joke of the finale)
  const lv = clamp(P.level ?? .78), sl = (P.slosh || 0) * Math.sin(t * 9);
  const jug = spline([[-34, -262], [-34, -300], [-88, -330], [-92, -460], [-60, -520], [60, -520], [92, -460], [88, -330], [34, -300], [34, -262]]);
  shape(jug, {
    fill: PAL.jug, lw: 7, shade: () => {
      const wy = lerp(-262, -520, lv);
      fillOnly([[-120, wy + sl * 14], [120, wy - sl * 14], [120, -250], [-120, -250]], PAL.water, { boil: .4 });
      fillOnly([[40, -540], [120, -540], [120, -250], [40, -250]], 'rgba(30,80,120,.18)', { boil: .3 });
      fillOnly(rr(-66, -490, 16, 130, 8), 'rgba(255,255,255,.75)', { boil: .2 });
      for (let k = 0; k < 3; k++) { const u = (t * .7 + k * .33) % 1; fillOnly(ell(-10 + k * 22, lerp(-300, wy + 20, u), 7, 7, 10), 'rgba(255,255,255,.6)', { boil: 0 }); }
    }
  });
  stroke([[-90, -400], [90, -400]], 4, { line: 'rgba(27,20,34,.5)' });
  // body
  shape(rr(-118, -272, 236, 252, 44), { fill: PAL.bot, lw: 7, shade: () => { fillOnly(rect(56, -290, 90, 290), PAL.botS, { boil: .3 }); fillOnly(rect(-140, -62, 280, 60), PAL.trim, { boil: .3 }); } });
  // face screen
  shape(rr(-92, -248, 184, 120, 30), {
    fill: PAL.screen, lw: 6, shade: () => {
      const look = P.look || [0, 0], lid = P.blink ? 1 : (P.lid ?? .5);
      eye(-38, -196, 32, 34, { lid, look, pupil: 5, skin: PAL.botS, lw: 5 });
      eye(38, -196, 32, 34, { lid, look, pupil: 5, skin: PAL.botS, lw: 5 });
    }
  });
  const m = P.mouth || {};
  mouth(0, -146, 46, { o: (m.o || 0) * .8, w: m.w ?? 1, sm: m.sm ?? 0, lw: 5, teeth: false });
  // taps + drip tray
  for (const [sx, c] of [[-44, '#4f8fe8'], [44, '#e8473f']]) { shape(rr(sx - 16, -118, 32, 26, 6), { fill: c, lw: 5 }); shape(rr(sx - 6, -94, 12, 16, 4), { fill: PAL.arm, lw: 4 }); }
  shape(rr(-80, -60, 160, 14, 5), { fill: PAL.trimS, lw: 5 });
  drawArm(1, P.armR || { h: [34, 70], bend: -10 });
  pop();
}

// —— props ——
export function sword(x, y, a, L = 1) {
  push(); translate(x, y); rotate(a);
  shape(rr(-70, -10, 80, 20, 6), { fill: '#2b2230', lw: 5, shade: () => { for (let k = 0; k < 4; k++) fillOnly([[-62 + k * 18, -10], [-52 + k * 18, 0], [-62 + k * 18, 10], [-72 + k * 18, 0]], '#e8473f', { boil: .2 }); } });
  shape(ell(14, 0, 10, 26, 14), { fill: '#e0b23a', lw: 5 });
  const bl = 330 * L; shape([[24, -9], [24 + bl, -9], [44 + bl, 6], [24, 9]], { fill: '#e6edf4', lw: 6, shade: () => fillOnly(rect(24, 0, bl + 40, 12), '#b9c6d4', { boil: .2 }) });
  pop();
}
export function car(x, y, s = 1, col = '#e94b3c', o = {}) {
  push(); translate(x, y); scale(s);
  shape(spline([[-150, -40], [-140, -86], [-70, -96], [-40, -150], [60, -150], [96, -96], [150, -84], [156, -40], [0, -30]]), { fill: col, lw: 7, shade: () => fillOnly(rect(-200, -66, 400, 40), 'rgba(0,0,0,.18)', { boil: .3 }) });
  shape([[-28, -140], [8, -140], [8, -98], [-56, -98]], { fill: '#bfe3f2', lw: 5 }); shape([[22, -140], [52, -140], [80, -98], [22, -98]], { fill: '#bfe3f2', lw: 5 });
  if (o.luggage) { shape(rr(-40, -186, 90, 36, 8), { fill: '#c58a4a', lw: 6 }); stroke([[-40, -168], [50, -168]], 4); }
  if (o.sword) { push(); translate(30, -110); rotate(-.5); sword(0, 0, 0, .6); pop(); }
  for (const wx of [-90, 92]) { shape(ell(wx, -30, 34, 34, 22), { fill: '#2b2230', lw: 6 }); shape(ell(wx, -30, 13, 13, 12), { fill: '#b9c3cf', lw: 4 }); }
  shape(ell(150, -70, 10, 8, 10), { fill: '#fff3a8', lw: 4 });
  pop();
}
// zombie: hunched, bib tucked in, fork and knife up. P: {x,y,s,t,face,o,reach,lick}
export function zombie(P) {
  const t = P.t || 0, sway = Math.sin(t * 3 + (P.ph || 0)) * .06;
  push(); translate(P.x, P.y); scale((P.s ?? 1) * (P.face ?? 1), P.s ?? 1); rotate(sway);
  for (const sx of [-1, 1]) shape(noodle([sx * 24, -140], [sx * 30 + 8, -10], sx * 8, 34, 28), { fill: '#5a5470', lw: 6 });
  const arm = (sx, up) => {
    const sh = [sx * 50 + 10, -300], hp = [sh[0] + 110, sh[1] + 20 - up * 60 + sx * 16];
    shape(noodle(sh, hp, -sx * 14, 28, 22), { fill: PAL.zskin, lw: 6 });
    hand(hp[0], hp[1], -.2, 17, PAL.zskin, { fist: true });
    if (sx < 0) { stroke([[hp[0] + 6, hp[1] + 10], [hp[0] + 6, hp[1] - 80]], 6, { line: '#b9c3cf' }); for (const dx of [-8, 0, 8]) stroke([[hp[0] + 6 + dx, hp[1] - 80], [hp[0] + 6 + dx, hp[1] - 104]], 4, { line: '#b9c3cf' }); }
    else shape([[hp[0] + 2, hp[1] - 4], [hp[0] + 10, hp[1] - 100], [hp[0] + 22, hp[1] - 4]], { fill: '#d4dce6', lw: 5 });
  };
  arm(-1, P.reach ?? .5);
  shape(spline([[0, -350], [64, -320], [70, -200], [60, -130], [-60, -130], [-70, -220], [-60, -320]]), { fill: PAL.zshirt, lw: 7, shade: () => fillOnly(rect(20, -360, 80, 240), PAL.zshirtS, { boil: .3 }) });
  // bib with red check
  shape([[-36, -330], [44, -330], [56, -190], [-48, -190]], { fill: PAL.bib, lw: 6, shade: () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) fillOnly(rect(-50 + i * 28, -332 + j * 36, 28, 36), PAL.bibC, { boil: .2 }); } });
  push(); translate(26, -410); rotate(.2);
  shape(spline([[-60, -60], [40, -80], [80, -10], [70, 60], [10, 80], [-60, 50], [-74, -10]]), { fill: PAL.zskin, lw: 7, shade: () => fillOnly(ell(50, 30, 40, 50, 20), PAL.zskinS, { boil: .3 }) });
  stroke([[-40, -66], [-30, -88], [-14, -70]], 5); stroke([[10, -76], [24, -96], [30, -74]], 5);   // three hairs
  eye(-12, -8, 26, 22, { lid: .45, look: [.6, .2], pupil: 4, skin: PAL.zskin }); eye(40, -14, 18, 16, { lid: .3, look: [.6, .3], pupil: 3.5, skin: PAL.zskin });
  mouth(20, 40, 56, { o: P.o ?? .5, sm: -.3, lw: 6 });
  if (P.lick) shape(spline([[30, 44 + 10 * P.lick], [52, 50 + 22 * P.lick], [40, 66 + 26 * P.lick], [20, 54 + 12 * P.lick]]), { fill: PAL.tongue, lw: 5 });
  shape(spline([[0, 60], [6, 92 + Math.sin(t * 5) * 6], [-6, 92 + Math.sin(t * 5) * 6]]), { fill: '#d6f0ff', lw: 4 });   // drool
  pop();
  arm(1, P.reach ?? .5);
  pop();
}
// big red X stamp (scale pops in), in world space
export function redX(x, y, r, pop_ = 1, rot = -.12) {
  if (pop_ <= 0) return;
  push(); translate(x, y); rotate(rot); scale(pop_);
  for (const s of [1, -1]) shape(noodle([-r * s, -r], [r * s, r], 0, r * .3, r * .26), { fill: '#e8202a', lw: 9 });
  pop();
}
// a running tap and the vessel under it. kind: tub | bucket | pot | boot | helmet | mug ; fill 0..1
export function vessel(kind, x, y, fill, t) {
  push(); translate(x, y);
  const wcol = PAL.water;
  const body = {
    tub: [rr(-300, -230, 600, 230, 60), '#f4f1ea', 220],
    bucket: [[[-150, -260], [150, -260], [120, 0], [-120, 0]], '#ef8a2f', 230],
    pot: [rr(-190, -210, 380, 210, 30), '#b9c3cf', 190],
    boot: [spline([[-90, -330], [70, -330], [70, -110], [210, -80], [210, 0], [-90, 0]]), '#e0b23a', 300],
    mug: [rr(-130, -260, 260, 260, 26), '#ff9ecb', 240],
    fishbowl: [ell(0, -170, 190, 170, 50), '#e4f6ff', 300],
  }[kind];
  const [pts, col, hgt] = body;
  if (kind === 'mug') shape(spline([[110, -210], [220, -200], [220, -70], [110, -60]], false).concat([[110, -100], [180, -110], [180, -160], [110, -170]]), { fill: col, lw: 7 });
  if (kind === 'pot') for (const sx of [-1, 1]) shape(rr(sx * 214 - 26, -190, 52, 22, 8), { fill: '#8a95a3', lw: 6 });
  shape(pts, {
    fill: col, lw: 7, shade: () => {
      fillOnly(rect(60, -400, 300, 420), 'rgba(0,0,0,.14)', { boil: .3 });
      const wy = -hgt * clamp(fill) + Math.sin(t * 14) * 5;
      if (fill > 0) fillOnly([[-400, wy], [400, wy - 6], [400, 10], [-400, 10]], wcol, { boil: .4 });
      if (fill > .1) for (let k = 0; k < 4; k++) fillOnly(ell(-140 + k * 90, wy + 4, 40, 7, 12), PAL.waterS, { boil: .3 });
    }
  });
  pop();
}
export function tap(x, y, flow, t) {
  push(); translate(x, y);
  shape(rr(-200, -40, 230, 52, 14), { fill: '#b9c3cf', lw: 7 });
  shape(spline([[10, -40], [80, -40], [110, 10], [110, 60], [70, 60], [70, 20], [10, 12]]), { fill: '#b9c3cf', lw: 7, shade: () => fillOnly(rect(80, -60, 60, 140), '#8a95a3', { boil: .3 }) });
  shape(rr(-110, -96, 50, 58, 10), { fill: '#8a95a3', lw: 6 }); shape(rr(-150, -116, 130, 28, 12), { fill: '#e8473f', lw: 6 });
  if (flow > 0) {
    const L = 900 * flow, wb = Math.sin(t * 30) * 4;
    shape([[74, 58], [106, 58], [104 + wb, 58 + L], [76 - wb, 58 + L]], { fill: PAL.water, lw: 6 });
    stroke([[86, 80], [86, 40 + L]], 4, { line: 'rgba(255,255,255,.7)' });
  }
  pop();
}
