// Original cast: Chef Nova (space chef, toque squashed inside a glass dome) and Glub (four-armed sous-chef, chili antennae)
// Local coordinates: origin at the feet, y down. face = 1 faces screen-right, -1 mirrors.
import { lerp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, tx } from './toon.js';

export const PAL = {
  skin: '#c98e5e', skinS: '#a86f45', hair: '#2a1a24', suit: '#7a4fd0', suitS: '#5a35a8', gold: '#ffc23a', boot: '#3a3550', bootS: '#26223a',
  toque: '#fbf7ee', toqueS: '#ddd5c4', dome: 'rgba(225,240,255,.22)', ladle: '#b8c0cc', ladleS: '#8a93a3', mic: '#3a3550',
  glub: '#a58be8', glubS: '#7f63c9', belly: '#d9cbff', apron: '#f2ead8', apronS: '#d6caa8', chili: '#e8392b', chiliS: '#b8241a', stem: '#4caf50',
  mouthIn: '#4a1a2a', tongue: '#e8637a', white: '#ffffff', sweat: '#bfe9ff',
};

// —— face parts ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = PAL.skin, lw = 6, jitter = 0, closed = false } = {}) {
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
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, lw = 6 } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k], rc = [cx + hw, cy - sm * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  shape([...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 20, col = PAL.skin, { fist = false, thumb = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  if (thumb) shape(spline([[-r * .2, -r * .6], [-r * .35, -r * 1.9], [r * .25, -r * 2.0], [r * .35, -r * .6]]), { fill: col, lw });
  shape(pts, { fill: col, lw });
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: PAL.sweat, lw: 5 });

function ladle(x, y, a) {
  push(); translate(x, y); rotate(a);
  shape(noodle([0, 0], [0, -150], 0, 12, 10), { fill: PAL.ladle, lw: 6 });
  shape(spline([[-42, -150], [42, -150], [36, -186], [0, -200], [-36, -186]]), { fill: PAL.ladle, lw: 6, shade: () => fillOnly(rect(8, -210, 50, 70), PAL.ladleS, { boil: .3 }) });
  pop();
}
// floating mic drone
export function micDrone(x, y, t) {
  push(); translate(x, y);
  const k = Math.floor(t * 12) % 2;
  stroke([[-34, -40], [34, -40]], 6); stroke([[0, -40], [0, -22]], 5);
  stroke(k ? [[-50, -46], [-18, -46]] : [[-44, -50], [-24, -42]], 5); stroke(k ? [[18, -46], [50, -46]] : [[24, -42], [44, -50]], 5);
  shape(rr(-14, -24, 28, 44, 12), { fill: PAL.mic, lw: 6 });
  shape(ell(0, -30, 22, 20, 22), { fill: '#d0d4dc', lw: 6, shade: () => { for (let i = -2; i <= 2; i++) stroke([[i * 7, -48], [i * 7, -12]], 2, { boil: 0 }); } });
  pop();
}

// —— Chef Nova ——
// P: {x,y,s,face,sq,bob, mouth:{o,w,sm}, lid, look, brow(-1 worried..+1 fierce), armN:[hx,hy], armF:[hx,hy], ladleA, thumb, blink, lean}
export function nova(P) {
  const f = P.face ?? 1, t = P.t || 0;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1)); rotate(P.lean || 0);
  // far arm (behind the body)
  const shF = [-30, -520], hF = P.armF || [-60, -380];
  shape(noodle(shF, hF, -20, 40, 30), { fill: PAL.suitS, lw: 7 });
  hand(hF[0], hF[1], -1.2, 20);
  // legs + boots
  for (const sx of [-1, 1]) {
    const hip = [sx * 34, -300], ank = [sx * 40, -40];
    shape(noodle(hip, ank, sx * -5, 56, 46), { fill: PAL.suit, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 10 : -80, -320, 70, 300), PAL.suitS, { boil: .3 }) });
    shape(spline([[ank[0] - 34, 0], [ank[0] - 32, -48], [ank[0] + 18, -52], [ank[0] + 56, -20], [ank[0] + 52, 0]]), { fill: PAL.boot, lw: 7, shade: () => fillOnly(rect(ank[0] - 40, -14, 110, 20), PAL.bootS, { boil: .3 }) });
  }
  // torso: chef jumpsuit, double-breasted gold buttons
  shape(spline([[-92, -560], [92, -560], [104, -420], [86, -290], [-86, -290], [-104, -420]]), {
    fill: PAL.suit, lw: 7, shade: () => { fillOnly(rect(30, -580, 100, 320), PAL.suitS, { boil: .3 }); }
  });
  for (const yy of [-510, -455, -400]) for (const xx of [-28, 28]) shape(ell(xx, yy, 9, 9, 10), { fill: PAL.gold, lw: 4 });
  shape(spline([[-60, -566], [60, -566], [34, -530], [0, -545], [-34, -530]]), { fill: PAL.gold, lw: 6 });   // collar
  stroke([[-86, -300], [86, -300]], 6);
  // head
  const hy = -680;
  shape(ell(0, hy + 40, 26, 30, 16), { fill: PAL.skin, lw: 6 });   // neck
  shape(spline([[-80, hy - 60], [0, hy - 96], [86, hy - 50], [96, hy + 40], [40, hy + 92], [-30, hy + 92], [-84, hy + 40]]), { fill: PAL.hair, lw: 7 });   // hair bob behind
  shape(spline([[-60, hy - 40], [10, hy - 70], [76, hy - 30], [80, hy + 30], [40, hy + 74], [-24, hy + 70], [-66, hy + 20]]), {
    fill: PAL.skin, lw: 7, shade: () => fillOnly(ell(-70, hy + 20, 40, 70, 20), PAL.skinS, { boil: .3 })
  });
  shape(spline([[-70, hy - 30], [-10, hy - 76], [70, hy - 56], [84, hy - 10], [40, hy - 34], [0, hy - 20], [-40, hy - 26]]), { fill: PAL.hair, lw: 7 });   // fringe
  const br = P.brow ?? 0, lk = P.look || [.3, 0];
  stroke([[2, hy - 30 - br * 6], [34, hy - 34 + br * 8]], 7); stroke([[46, hy - 33 + br * 8], [78, hy - 28 - br * 6]], 7);
  eye(20, hy - 4, 19, 23, { lid: P.lid ?? .12, look: lk, closed: P.blink });
  eye(60, hy - 4, 17, 22, { lid: P.lid ?? .12, look: lk, closed: P.blink });
  stroke(quad([46, hy + 10], [58, hy + 24], [44, hy + 28], 8), 5);   // nose
  const m = P.mouth || {};
  mouth(46, hy + 48, 40, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? .6 });
  // glass dome with the toque squashed inside (the costume joke)
  shape(spline([[-36, hy - 96], [-50, hy - 150], [-20, hy - 176], [10, hy - 160], [40, hy - 180], [66, hy - 150], [50, hy - 96]]), { fill: PAL.toque, lw: 6, shade: () => fillOnly(rect(20, hy - 200, 60, 110), PAL.toqueS, { boil: .3 }) });
  shape(ell(8, hy - 40, 138, 150, 60), { fill: PAL.dome, lw: 6 });
  stroke(arc(8, hy - 40, 112, 124, Math.PI * 1.15, Math.PI * 1.4, 10), 6, { line: 'rgba(255,255,255,.8)' });
  shape(rr(-110, hy + 92, 236, 30, 12), { fill: '#d0d4dc', lw: 6 });   // dome collar
  // near arm (in front)
  const shN = [56, -530], hN = P.armN || [110, -400];
  shape(noodle(shN, hN, 24, 42, 32), { fill: PAL.suit, lw: 7, shade: () => fillOnly(rect(hN[0] - 60, hN[1] - 20, 140, 60), PAL.suitS, { boil: .3 }) });
  if (P.ladleA != null) ladle(hN[0], hN[1] + 8, P.ladleA);
  hand(hN[0], hN[1], P.thumb ? 0 : -.3, 22, PAL.skin, { fist: P.ladleA != null || P.thumb, thumb: P.thumb });
  if (P.sweat) sweat(-60, hy - 10, 1);
  pop();
}

// —— Glub ——
// P: {x,y,s,face,sq,bob, mouth, look, panic(0..1), hands:[[x,y]×4] local, blink, slump}
export function glub(P) {
  const f = P.face ?? -1, t = P.t || 0, pn = P.panic || 0;
  const jit = pn > 0 ? (hash(Math.floor(t * 12) * 3.1) - .5) * 8 * pn : 0;
  push(); translate(P.x + jit, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  const H = P.hands;
  const shs = [[60, -400], [-60, -410], [70, -300], [-70, -310]];
  // back arms first
  for (const i of [1, 3]) { shape(noodle(shs[i], H[i], -18, 30, 22), { fill: PAL.glubS, lw: 7 }); hand(H[i][0], H[i][1], -1.4, 18, PAL.glubS); }
  // stubby legs
  for (const sx of [-1, 1]) shape(spline([[sx * 60 - 30, -90], [sx * 60 + 30, -90], [sx * 66 + 34, 0], [sx * 56 - 40, 0]]), { fill: PAL.glub, lw: 7, shade: () => fillOnly(rect(sx * 60, -100, 50, 110), PAL.glubS, { boil: .3 }) });
  // pear body
  shape(spline([[0, -560], [90, -520], [130, -330], [150, -150], [100, -70], [-100, -70], [-150, -150], [-130, -330], [-90, -520]]), {
    fill: PAL.glub, lw: 7, shade: () => { fillOnly(ell(-120, -260, 80, 220, 24), PAL.glubS, { boil: .3 }); fillOnly(ell(20, -200, 90, 110, 24), PAL.belly, { boil: .3 }); }
  });
  // apron
  shape(spline([[-70, -330], [70, -330], [96, -150], [60, -86], [-60, -86], [-96, -150]]), { fill: PAL.apron, lw: 6, shade: () => fillOnly(rect(-110, -340, 50, 270), PAL.apronS, { boil: .3 }) });
  stroke([[-70, -330], [-110, -360]], 5); stroke([[70, -330], [110, -360]], 5);
  // chili antennae
  for (const [sx, ph] of [[-1, 0], [1, 1.7]]) {
    const sw = Math.sin(t * 6 + ph) * (8 + pn * 14), top = [sx * 46 + sw, -680];
    stroke(spline([[sx * 26, -540], [sx * 40 + sw * .5, -610], top], false), 6);
    push(); translate(top[0], top[1]); rotate(sx * .5 + sw * .01);
    shape(spline([[-12, 0], [12, 0], [14, -26], [4, -66], [-8, -30]]), { fill: PAL.chili, lw: 5, shade: () => fillOnly(rect(4, -70, 20, 80), PAL.chiliS, { boil: .3 }) });
    shape(spline([[-10, 2], [10, 2], [6, 14], [-6, 14]]), { fill: PAL.stem, lw: 4 });
    pop();
  }
  // face: two huge eyes touching, tiny pupils
  const ey = -470, lk = P.look || [.4, .1];
  const pj = pn > 0 ? (hash(Math.floor(t * 12) * 7.7) - .5) * 4 * pn : 0;
  eye(-6, ey, 40, 46, { lid: P.lid ?? .05, look: lk, pupil: 5, skin: PAL.glub, jitter: pj, closed: P.blink });
  eye(70, ey - 4, 36, 42, { lid: P.lid ?? .05, look: lk, pupil: 5, skin: PAL.glub, jitter: pj, closed: P.blink });
  const br = P.brow ?? 0;
  stroke([[-40, ey - 56 + br * 8], [20, ey - 62 - br * 6]], 7); stroke([[44, ey - 62 - br * 6], [100, ey - 52 + br * 8]], 7);
  const m = P.mouth || {};
  mouth(40, ey + 82, 56, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? (-.4 * pn + .5 * (1 - pn)) });
  if (pn > .15) { sweat(-74, ey - 30 + (t * 60 % 40), .9 + pn * .4); if (pn > .5) sweat(116, ey + 10 + (t * 70 % 50), 1); }
  // front arms
  for (const i of [0, 2]) { shape(noodle(shs[i], H[i], 18, 32, 24), { fill: PAL.glub, lw: 7 }); hand(H[i][0], H[i][1], -.8, 20, PAL.glub); }
  pop();
}
// local point → world point for a character placed at P
export const toWorld = (P, p) => [P.x + p[0] * (P.s ?? 1) * (P.face ?? 1), P.y + (P.bob || 0) + p[1] * (P.s ?? 1) * (P.sq ?? 1)];
