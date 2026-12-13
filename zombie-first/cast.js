// cast.js — original cast: the Survivor (colander helmet, plum dressing gown) and the Zombie (polite, mint, non-verbal)
// Local coordinates: origin at the feet, y down. face=1 looks right, -1 mirrors.
import { clamp, hash } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot } from './toon.js';

export const C = {
  skin: '#efbd96', skinS: '#d69d78', gown: '#8e3b66', gownS: '#66274a', belt: '#f3e2c0', glove: '#ffd23f', gloveS: '#e0ac1c',
  boot: '#3f9a5a', bootS: '#2c7343', col: '#c5ccd6', colS: '#9aa3b2', hair: '#5a3a2a',
  zs: '#a3dcb7', zsS: '#7fbf98', shirt: '#e58a3c', shirtS: '#bd6a22', pants: '#6a5a4f', pantsS: '#4f4239',
  white: '#ffffff', mouthIn: '#4a1a2a', tongue: '#e8637a',
};
const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = C.skin, closed = false, lw = 6, jitter = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: C.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  const P = [...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)];
  shape(P, { fill: C.mouthIn, lw, shade: () => {
    if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 8), C.white, { boil: .3 });
    if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), C.tongue, { boil: .3 });
  } });
}
export function hand(x, y, ang, r = 21, col = C.glove, { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}
export function colander(x, y, a = 1, lw = 7) {   // helmet dome, origin = centre of the rim
  push(); translate(x, y); scale(a, a);
  for (const sx of [-1, 1]) shape(spline([[sx * 100, -30], [sx * 138, -34], [sx * 142, -6], [sx * 102, -8]]), { fill: C.colS, lw: 6 });
  const dome = [...arc(0, 0, 106, 92, Math.PI, Math.PI * 2, 28)];
  shape(dome, { fill: C.col, lw, shade: () => { fillOnly(ell(52, -40, 70, 74, 24), C.colS, { boil: .3 }); for (let r = 0; r < 4; r++) for (let c = -3; c <= 3; c++) { const px = c * 26 + (r % 2) * 13, py = -22 - r * 20; if ((px * px) / (96 * 96) + (py * py) / (82 * 82) < .86) dot(px, py, 4.2); } } });
  shape(rr(-112, -6, 224, 24, 10), { fill: C.colS, lw });
  pop();
}

// P: x,y,s,face,bob,sq,lean,brow,lid,look,mouth{o,w,sm,skew},blink,sweat,noHelm,armR/armL {h:[dx,dy],bend,fist},hold,wet,t
export function survivor(P) {
  const f = P.face ?? 1;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  const lg = P.legs || [0, 0];
  for (const [sx, dy] of [[-1, lg[0]], [1, lg[1]]]) {
    shape(noodle([sx * 28, -150], [sx * 30, -52 + dy], 0, 28, 24), { fill: C.skin, lw: 6 });
    shape(spline([[sx * 30 - 30, -4 + dy], [sx * 30 - 28, -76 + dy], [sx * 30 + 24, -80 + dy], [sx * 30 + 44, -8 + dy], [sx * 30 + 30, 6 + dy]]), { fill: C.boot, lw: 7, shade: () => fillOnly(rect(sx * 30 - 50, -20 + dy, 110, 30), C.bootS, { boil: .3 }) });
  }
  push(); rotate(P.lean ?? 0);
  const shB = [-64, -352], shF = [60, -350];
  const arm = (sh, a) => {
    const hp = [sh[0] + a.h[0], sh[1] + a.h[1]];
    shape(noodle(sh, hp, a.bend ?? 0, 46, 36), { fill: C.gown, lw: 7 });
    hand(hp[0], hp[1], Math.atan2(a.h[1], a.h[0]), 22, C.glove, { fist: a.fist, lw: 6 });
  };
  arm(shB, P.armL || { h: [-10, 150], bend: -14 });
  shape(spline([[-28, -384], [-84, -362], [-104, -262], [-120, -138], [0, -126], [120, -138], [106, -262], [84, -362], [28, -384]]), {
    fill: C.gown, lw: 7, shade: () => { fillOnly(spline([[-140, -390], [-30, -370], [-56, -250], [-44, -110], [-140, -110]]), C.gownS, { boil: .4 }); }
  });
  stroke([[-16, -384], [8, -260], [30, -130]], 6); stroke(spline([[-30, -384], [-12, -330], [-6, -290], [8, -260]], false), 5);
  shape(spline([[-104, -262], [0, -252], [106, -266], [102, -238], [0, -226], [-108, -234]]), { fill: C.belt, lw: 6 });
  shape(ell(42, -246, 14, 12, 16), { fill: C.belt, lw: 5 });
  shape(ell(-62, -190, 20, 20, 16), { fill: '#fff8e8', lw: 5 }); shape(ell(-62, -190, 8, 8, 12), { fill: C.gown, lw: 4 });   // toilet-roll in the pocket
  shape(noodle([14, -378], [22, -412], 4, 32, 30), { fill: C.skin, lw: 6 });
  push(); translate(26, -500); rotate(P.headTilt ?? .06);
  // head
  for (const sx of [-1, 1]) if (sx < 0 || true) shape(ell(sx * 92, 8, 16, 24, 16), { fill: C.skin, lw: 6 });
  shape(spline([[-6, -104], [58, -96], [90, -50], [94, 14], [82, 74], [44, 104], [-6, 108], [-52, 94], [-84, 50], [-90, -20], [-62, -84]]), {
    fill: C.skin, lw: 7, shade: () => { fillOnly(spline([[-100, 0], [-40, 20], [-30, 70], [-60, 120], [-120, 120]]), C.skinS, { boil: .3 }); fillOnly(ell(70, 40, 20, 12, 12), 'rgba(240,120,110,.55)', { boil: 0 }); fillOnly(ell(-58, 40, 20, 12, 12), 'rgba(240,120,110,.4)', { boil: 0 }); }
  });
  if (P.noHelm) for (const [hx, hy, ha] of [[-30, -100, -.5], [0, -112, 0], [34, -102, .5]]) stroke(spline([[hx, hy + 6], [hx + ha * 10, hy - 22], [hx + ha * 22, hy - 30]], false), 6, { line: C.hair });
  const lid = P.blink ? 1 : clamp(P.lid ?? .4, 0, 1), look = P.look || [0, 0];
  eye(-30, -14, 30, 34, { lid, look, pupil: 4.5 }); eye(34, -14, 28, 33, { lid, look, pupil: 4.5 });
  const br = P.brow ?? 0;
  stroke([[-62, -52 - br * 9 + 4], [-4, -56 - br * 3]], 9); stroke([[8, -56 - br * 3], [66, -52 - br * 9 + 4]], 9);
  shape(spline([[6, -2], [16, 22], [36, 34], [30, 48], [6, 46], [-2, 30]]), { fill: C.skin, lw: 6 });
  const m = P.mouth || {}; mouth(4, 70, 58, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.3, skew: m.skew || 0, lw: 6 });
  if (!P.noHelm) colander(0, -64 + (P.helmDy || 0), 1);
  pop();
  arm(shF, P.armR || { h: [20, 150], bend: 14 });
  pop();
  if (P.sweat != null) sweat(150, -560 + (P.sweat % 1) * 20, 1.2);
  pop();
}

// Z: x,y,s,face,bob,night,walk(phase),arms('fwd'|'wave'|'phone'|'palm'),o,look,lidR,blink,t
export function zombie(Z) {
  const f = Z.face ?? 1, n = Z.night;
  const col = n ? { skin: '#6d8fa6', skinS: '#4f6e86', shirt: '#7a4b4b', shirtS: '#5d3838', pants: '#2f2a45' } : { skin: C.zs, skinS: C.zsS, shirt: C.shirt, shirtS: C.shirtS, pants: C.pants };
  push(); translate(Z.x, Z.y + (Z.bob || 0)); scale((Z.s ?? 1) * f, Z.s ?? 1);
  const ph = Z.walk ?? 0, lg = [Math.sin(ph) * 18, Math.sin(ph + Math.PI) * 18];
  for (const [sx, dx] of [[-1, lg[0]], [1, lg[1]]]) {
    shape(noodle([sx * 20, -100], [sx * 22 + dx, -16], 0, 30, 26), { fill: col.pants, lw: 7 });
    shape(ell(sx * 22 + dx + 10, -8, 30, 14, 16), { fill: col.skin, lw: 6 });
  }
  const arm = (sh, h, bend) => { const hp = [sh[0] + h[0], sh[1] + h[1]]; shape(noodle(sh, hp, bend, 28, 22), { fill: col.skin, lw: 6 }); hand(hp[0], hp[1], Math.atan2(h[1], h[0]), 17, col.skin, { lw: 5 }); return hp; };
  const a = Z.arms || 'fwd', tw = Math.sin((Z.t || 0) * 9) * 8;
  arm([-26, -196], a === 'phone' ? [48, 28] : [86, -2 + tw * .3], 10);
  shape(spline([[-34, -230], [-60, -190], [-56, -110], [0, -96], [56, -110], [60, -190], [34, -230]]), {
    fill: col.shirt, lw: 7, shade: () => { fillOnly(spline([[-70, -236], [-8, -230], [-20, -100], [-70, -100]]), col.shirtS, { boil: .4 }); fillOnly(spline([[10, -150], [44, -130], [36, -108], [8, -112]]), col.skin, { boil: .3 }); }
  });
  shape(rr(-12, -196, 34, 22, 3), { fill: C.white, lw: 4 }); stroke([[-6, -184], [14, -184]], 3);
  let ph2 = null;
  if (a === 'wave') ph2 = arm([30, -204], [34 + Math.sin((Z.t || 0) * 16) * 14, -92], 12);
  else if (a === 'palm') ph2 = arm([30, -204], [30, -88], 8);
  else if (a === 'phone') ph2 = arm([30, -204], [56, 14], -10);
  else ph2 = arm([30, -204], [86, 2 - tw * .3], -10);
  Z.handF = ph2;
  shape(noodle([0, -228], [4, -250], 0, 36, 34), { fill: col.skin, lw: 6 });
  push(); translate(8, -322); rotate(Z.tilt ?? .1);
  shape(spline([[-8, -78], [58, -72], [92, -30], [96, 20], [78, 66], [20, 82], [-40, 70], [-80, 30], [-86, -22], [-56, -66]]), {
    fill: col.skin, lw: 7, shade: () => { fillOnly(spline([[-100, 10], [-30, 20], [-20, 60], [-60, 100], [-110, 100]]), col.skinS, { boil: .3 }); }
  });
  for (const [hx, ha] of [[-30, -.5], [4, 0], [34, .4]]) stroke(spline([[hx, -76], [hx + ha * 10, -98], [hx + ha * 24, -104]], false), 5, { line: n ? '#2a3550' : '#4b5d4a' });
  const lk = Z.look || [.6, 0];
  eye(-22, -10, 30, 34, { lid: Z.blink ? 1 : 0, look: lk, pupil: 4.5, skin: col.skin });
  eye(42, -8, 22, 24, { lid: Z.blink ? 1 : clamp(Z.lidR ?? .5, 0, 1), look: lk, pupil: 3.6, skin: col.skin });
  stroke([[-50, -50], [-4, -58]], 7); stroke([[24, -40], [64, -42]], 6);
  for (let k = 0; k < 3; k++) stroke([[58 + k * 9 - 6, 28], [58 + k * 9 + 6, 42]], 3.5);     // stitches
  mouth(14, 48, 46, { o: Z.o || 0, sm: Z.sm ?? .3, lw: 6, teeth: false, tongue: false });
  if ((Z.o || 0) > .22) shape(rect(8, 30, 12, 12), { fill: C.white, lw: 3.5, boil: .2 });
  pop();
  if (Z.sweat != null) sweat(96, -400 + (Z.sweat % 1) * 16, 1);
  pop();
}

export function phone(x, y, a, s, drawScreen) {   // body + screen; drawScreen(coords in phone space, width 104 x 190) draws the UI
  push(); translate(x, y); rotate(a); scale(s);
  shape(rr(-62, -108, 124, 216, 18), { fill: '#2b2f3a', lw: 7 });
  shape(rr(-52, -92, 104, 184, 8), { fill: '#06121c', lw: 4 });
  push(); translate(0, 0); if (drawScreen) drawScreen(); pop();
  pop();
}
