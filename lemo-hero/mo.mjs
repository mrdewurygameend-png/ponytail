// Mo: a 2.5D character drawn in code. Pure function of (pose, t): same input, same joints.

export const PALETTE = { body: '#E4572E', scarf: '#2E86AB', skin: '#F6D6BD', ink: '#1B1B1B' };

// Joint limits in degrees. Every pose is clamped to these.
export const LIMITS = {
  head: [-20, 20], lean: [-15, 15],
  shoulderL: [-170, 60], elbowL: [-10, 140],
  shoulderR: [-170, 60], elbowR: [-10, 140],
};

export const EXPRESSIONS = {
  neutral: { brow: 0, mouth: 0 },
  happy: { brow: 0, mouth: 1 },
  worried: { brow: 1, mouth: -1 },
  angry: { brow: -1, mouth: -1 },
};

const ZERO = { head: 0, lean: 0, shoulderL: 0, elbowL: 0, shoulderR: 0, elbowR: 0 };

// Each pose: keyframes at time t (seconds). Values not listed stay at ZERO.
export const POSES = {
  idle: [
    { t: 0, j: { lean: 0, head: 0 } },
    { t: 1, j: { lean: 2, head: -2 } },
    { t: 2, j: { lean: 0, head: 0 } },
  ],
  wave: [
    { t: 0, j: {} },
    { t: 0.6, j: { shoulderR: -150, elbowR: 30 } },
    { t: 1.0, j: { shoulderR: -150, elbowR: -10 } },
    { t: 1.4, j: { shoulderR: -150, elbowR: 30 } },
    { t: 1.8, j: {} },
  ],
  point: [
    { t: 0, j: {} },
    { t: 0.5, j: { shoulderL: 50, elbowL: 0, head: 8 } },
    { t: 1.5, j: { shoulderL: 50, elbowL: 0, head: 8 } },
  ],
};

export const DURATION = Object.fromEntries(
  Object.entries(POSES).map(([name, kf]) => [name, kf[kf.length - 1].t]),
);

const smooth = (u) => u * u * (3 - 2 * u); // ease in-out

export function poseAt(name, t) {
  const kf = POSES[name];
  if (!kf) throw new Error(`unknown pose: ${name}`);
  const time = Math.min(Math.max(t, 0), kf[kf.length - 1].t);
  let a = kf[0], b = kf[kf.length - 1];
  for (let i = 0; i < kf.length - 1; i++) {
    if (time >= kf[i].t && time <= kf[i + 1].t) { a = kf[i]; b = kf[i + 1]; break; }
  }
  const span = b.t - a.t;
  const u = span === 0 ? 1 : smooth((time - a.t) / span);
  const out = { ...ZERO };
  for (const k of Object.keys(ZERO)) {
    const from = a.j[k] ?? 0, to = b.j[k] ?? 0;
    const v = from + (to - from) * u;
    out[k] = Math.min(Math.max(v, LIMITS[k][0]), LIMITS[k][1]);
  }
  return out;
}

export function expression(name) {
  const e = EXPRESSIONS[name];
  if (!e) throw new Error(`unknown expression: ${name}`);
  return e;
}
