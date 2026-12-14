// face.js: face parts for the film (eyes, mouth, hand, star, sweat). Original code in the house style of toon.js.
import { clamp, lerp, TAU } from '/core/lib.js';
import { INK, shape, fillOnly, stroke, ell, arc, spline, rect, quad, dot, push, pop, translate, rotate } from './toon.js';
export const PAL = { skin: '#f7cfa8', skinS: '#e3ab80', hair: '#3a2b25', hairS: '#271c18', white: '#ffffff', mouthIn: '#5a1f2c', tongue: '#e8637a', cyan: '#37e0e6' };
// big white eye + tiny pupil; lid 0..1 heavy upper lid; closed = happy arc
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 6, skin = PAL.skin, closed = false, lw = 6, jitter = 0, lower = 0, spark = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .25, rx * .85, ry * .55, Math.PI * 1.12, Math.PI * 1.88, 14), lw + 1); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      const px = cx + look[0] * rx * .5 + jitter, py = cy + look[1] * ry * .45;
      if (spark) { star(px, py, pupil * 3.2, '#ffd23a', 4); dot(px - pupil, py - pupil, pupil * .5, '#fff'); }
      else dot(px, py, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) { const yb = cy + ry - lower * 2 * ry; fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 }); stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8); }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  shape([...up, ...dn], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + (cy - Math.min(lc[1], rc[1])) * .2 + 6), PAL.white, { boil: .3 });
      if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 30, col = PAL.skin, { lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  shape(spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]]), { fill: col, lw });
  stroke([[r * .1, -r * .5], [r * .55, -r * .1]], lw * .6); stroke([[r * .1, r * .05], [r * .6, r * .4]], lw * .6);
  pop();
}
export function star(x, y, r, col = '#ffd23a', n = 4, lw = 4) {
  const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr_ = i % 2 ? r * .38 : r; p.push([x + Math.cos(a) * rr_, y + Math.sin(a) * rr_]); }
  shape(p, { fill: col, lw });
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 22 * s], [x + 13 * s, y + 6 * s], [x, y + 17 * s], [x - 13 * s, y + 6 * s]]), { fill: '#bfe9ff', lw: 5 });
