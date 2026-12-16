// Self-check for Mo: run with `node lemo-hero/check.mjs`. Exits non-zero on failure.
import assert from 'node:assert/strict';
import { POSES, LIMITS, DURATION, poseAt, expression, EXPRESSIONS } from './mo.mjs';

// Every keyframe stays inside its joint limits.
for (const [name, kf] of Object.entries(POSES)) {
  for (const f of kf) for (const [j, v] of Object.entries(f.j)) {
    assert.ok(j in LIMITS, `${name}: unknown joint ${j}`);
    assert.ok(v >= LIMITS[j][0] && v <= LIMITS[j][1], `${name}@${f.t}: ${j}=${v} out of range`);
  }
}

// Deterministic: same input gives the same output.
assert.deepEqual(poseAt('wave', 0.8), poseAt('wave', 0.8));

// At each keyframe the pose equals the keyframe values.
assert.equal(poseAt('wave', 0.6).shoulderR, -150);
assert.equal(poseAt('wave', 0).shoulderR, 0);

// Outside the duration the pose holds its end value, and output stays clamped.
assert.deepEqual(poseAt('idle', -5), poseAt('idle', 0));
assert.deepEqual(poseAt('idle', 99), poseAt('idle', DURATION.idle));
for (const name of Object.keys(POSES)) for (let t = 0; t <= DURATION[name]; t += 0.05) {
  const p = poseAt(name, t);
  for (const [j, v] of Object.entries(p)) {
    assert.ok(v >= LIMITS[j][0] && v <= LIMITS[j][1], `${name}@${t}: ${j}=${v}`);
  }
}

// Unknown names fail loudly instead of returning a default.
assert.throws(() => poseAt('jump', 0), /unknown pose/);
assert.throws(() => expression('smirk'), /unknown expression/);
for (const e of Object.keys(EXPRESSIONS)) assert.ok(expression(e));

console.log('mo.mjs: all checks passed');
