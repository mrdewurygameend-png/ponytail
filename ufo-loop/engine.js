// Vector toon engine: screen-space boiling outlines at constant weight, flat fills, hard-edged shadow shapes.
const W = innerWidth, H = innerHeight;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const g = cv.getContext('2d');
const INK = '#1d1428', EYE = '#ffffff', LW = 7;
const GL = '#9ffbe3', GLD = '#3fbfa5';            // glow colour: belongs to the UFO only
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = t => t * t * (3 - 2 * t), eo = t => 1 - (1 - t) ** 3, ei = t => t * t, eio = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
const back = (t, s = .3) => { t -= 1; return t * t * ((s + 1) * t + s) + 1; };     // gentle overshoot
function hash(n) { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; }
const rnd = (a, b = 0) => hash((a * 374761393 + b * 668265263) | 0);
function K(t, kf, ease = ss) {                                                     // keyframes [[t,v],…], eased between
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 0; i < kf.length - 1; i++) { const [a, va] = kf[i], [b, vb] = kf[i + 1]; if (t < b) return lerp(va, vb, ease(seg(t, a, b))); }
  return kf[kf.length - 1][1];
}
const KV = (t, kf, ease) => kf[0][1].map((_, i) => K(t, kf.map(k => [k[0], k[1][i]]), ease));

let M = [1, 0, 0, 1, 0, 0]; const stack = []; let SH = 0, BF = 0;
const push = () => stack.push(M.slice()), pop = () => { M = stack.pop(); };
function mulM(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
function xf(x, y, rot = 0, sx = 1, sy = sx) { const c = Math.cos(rot), s = Math.sin(rot); M = mulM(M, [c * sx, s * sx, -s * sy, c * sy, x, y]); }
function camera(z, cx, cy, rot = 0) { M = [1, 0, 0, 1, W / 2, H / 2]; xf(0, 0, -rot, z, z); M = mulM(M, [1, 0, 0, 1, -cx, -cy]); }
const toS = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];

// ---- shapes (local coordinates)
const ell = (cx, cy, rx, ry, n = 72) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function rr(x0, y0, x1, y1, r, n = 7) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); const o = [];
  [[x1 - r, y0 + r, -1.5708], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1.5708], [x0 + r, y0 + r, 3.1416]].forEach(([cx, cy, a0]) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * 1.5708; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } });
  return o;
}
function cr(c, closed = true, sg = 10) {                                              // Catmull-Rom through control points
  const n = c.length, o = [], P = i => closed ? c[(i + n) % n] : c[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < sg; k++) {
      const t = k / sg, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      o.push([f(0), f(1)]);
    }
  }
  if (!closed) o.push(c[n - 1]);
  return o;
}
function arc(cx, cy, rx, ry, a0, a1, n = 24) { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }); }

// ---- boil: resample in screen space (~9 px) and displace along the normal; periodic so closed shapes close
function boil(P, closed, id, ampMax = 1.7) {
  const pts = closed ? P.concat([P[0]]) : P, n = pts.length, cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[n - 1]; if (L < 2) return P;
  const m = Math.max(closed ? 8 : 2, Math.round(L / 9)), out = [];
  const a1 = hash(id * 7 + BF * 131) * 6.283, a2 = hash(id * 13 + BF * 71 + 5) * 6.283;
  const k1 = Math.max(1, Math.round(L / 130)), k2 = Math.max(2, Math.round(L / 53)), amp = Math.min(ampMax, L / 70);
  let j = 1;
  for (let i = 0; i < (closed ? m : m + 1); i++) {
    const s = L * i / m; while (j < n - 1 && cum[j] < s) j++;
    const u = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
    const x = pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, y = pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u;
    let tx = pts[j][0] - pts[j - 1][0], ty = pts[j][1] - pts[j - 1][1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const ph = s / L * 6.283, d = amp * (.62 * Math.sin(ph * k1 + a1) + .38 * Math.sin(ph * k2 + a2));
    out.push([x - ty * d, y + tx * d]);
  }
  return out;
}
function trace(Q, closed) { g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) g.lineTo(Q[i][0], Q[i][1]); if (closed) g.closePath(); }
// o: fill, sh (hard shadow colour), shd [dx,dy], lw, stroke:false, closed:false, thick (stroked limb width), alpha, ink
function poly(pts, o = {}) {
  const P = pts.map(p => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]), closed = o.closed !== false;
  const Q = boil(P, closed, ++SH, o.amp); g.lineJoin = 'round'; g.lineCap = 'round';
  if (o.thick) {
    const lw = o.lw || LW; trace(Q, false); g.lineWidth = o.thick + 2 * lw; g.strokeStyle = o.ink || INK; g.stroke();
    g.lineWidth = o.thick; g.strokeStyle = o.fill; g.stroke(); return;
  }
  trace(Q, closed);
  if (o.fill) { g.globalAlpha = o.alpha ?? 1; g.fillStyle = o.fill; g.fill(); g.globalAlpha = 1; }
  if (o.sh && o.fill) {
    const [dx, dy] = o.shd || [-16, -20], sx = M[0] * dx + M[2] * dy, sy = M[1] * dx + M[3] * dy;
    g.save(); trace(Q, closed); g.clip(); g.beginPath(); g.rect(-W, -H, 3 * W, 3 * H);
    g.moveTo(Q[0][0] + sx, Q[0][1] + sy); for (let i = 1; i < Q.length; i++) g.lineTo(Q[i][0] + sx, Q[i][1] + sy); g.closePath();
    g.fillStyle = o.sh; g.fill('evenodd'); g.restore();
  }
  if (o.stroke !== false) { g.lineWidth = o.lw || LW; g.strokeStyle = o.ink || INK; trace(Q, closed); g.stroke(); }
}
function clipTo(pts) { const P = pts.map(p => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]); g.save(); trace(P, true); g.clip(); }
const unclip = () => g.restore();
const flat = (pts, fill, alpha = 1) => poly(pts, { fill, alpha, stroke: false });
const pass = x => x;

// screen-space text helpers
function textS(str, x, y, font, fill, ink, lw = 12, align = 'center') {
  g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (ink) { g.lineWidth = lw; g.strokeStyle = ink; g.strokeText(str, x, y); }
  g.fillStyle = fill; g.fillText(str, x, y);
}
function wrap(str, font, maxw) {
  g.font = font; const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxw && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines;
}
