// chars.js — ครูต้น (front view, from the user's Ep.1 design), the boss, a coworker, the UFO, props.
// Local coordinates: origin at the feet, y down. eye/mouth/hand adapted from the library's scifi-toon demo (MIT).
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const PAL = {
  skin: '#e3a877', skinS: '#c98a58', tank: '#f08a2c', tankS: '#cf6b17', shorts: '#2e3570', shortsS: '#222858',
  sandal: '#3fb8a6', sandalS: '#2c8f80', col: '#b8bfcb', colS: '#99a1b0', colRim: '#d0d5de', hair: '#4a2c1c', ball: '#ff5a4a',
  pkR: '#e8473f', pkW: '#f4f1ea', pkB: '#3d6fd1',
  bSkin: '#f1c9a5', bSkinS: '#d7a57f', shirt: '#c9b6e4', shirtS: '#a993cc', tie: '#8c1f3a', trou: '#6d6f7c', trouS: '#555763', shoe: '#2a2230',
  folder: '#e9c46a', folderS: '#cfa64a',
  cSkin: '#a8714a', cSkinS: '#87573a', cardi: '#ff8fb1', cardiS: '#e06d92', cHair: '#2a1f1f', skirt: '#4b5d8a',
  mouthIn: '#5a1a26', tongue: '#e8637a', white: '#ffffff',
  ufo: '#a9a3c9', ufoS: '#8a83ad', ufoD: '#4d4670', dome: '#cfe3f2', alien: '#ff8fd0',
};

// —— face parts (from the demo) ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 8, skin = PAL.skin, closed = false, lw = 7, jitter = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .25, rx * .75, ry * .5, Math.PI * 1.1, Math.PI * 1.9, 14), lw); return; }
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
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, lw = 6, teeth = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k], rc = [cx + hw, cy - sm * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  const P = [...quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), ...quad(rc, [cx, cy + h + sm * k * .6], lc, 14)];
  shape(P, {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 24, col = PAL.skin, { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// —— ครูต้น ——
// P: {x,y,s, lid, look, brow(-1 angry … 0 grumpy … 1 raised), mouth{o,w,sm}, happy, blink, armL, armR ({h:[dx,dy], bend, fist}), legL, legR, jit, sweat, tilt}
export function ton(P) {
  push(); translate(P.x + (P.jit || 0), P.y); scale(P.s ?? 1, (P.s ?? 1) * (P.sq ?? 1));
  // legs + sandals
  for (const [sx, lg] of [[-1, P.legL || [0, 0]], [1, P.legR || [0, 0]]]) {
    const hip = [sx * 48, -300], ank = [sx * 58 + lg[0], -40 + lg[1]];
    shape(noodle(hip, ank, sx * 6, 50, 40), { fill: PAL.skin, lw: 7, shade: () => fillOnly(rect(sx > 0 ? ank[0] - 2 : ank[0] - 60, -320, 62, 300), PAL.skinS, { boil: .3 }) });
    shape(spline([[ank[0] - 44, ank[1] + 34], [ank[0] - 40, ank[1] + 14], [ank[0] + 40, ank[1] + 14], [ank[0] + 46, ank[1] + 34], [ank[0], ank[1] + 42]]), { fill: PAL.sandal, lw: 7, shade: () => fillOnly(rect(ank[0] - 60, ank[1] + 30, 120, 20), PAL.sandalS, { boil: .3 }) });
    stroke([[ank[0] - 28, ank[1] + 18], [ank[0], ank[1] + 2], [ank[0] + 28, ank[1] + 18]], 7);
  }
  // shorts
  shape(spline([[-128, -420], [128, -420], [138, -300], [120, -230], [8, -236], [0, -290], [-8, -236], [-120, -230], [-138, -300]]), { fill: PAL.shorts, lw: 7, shade: () => fillOnly(rect(40, -440, 120, 230), PAL.shortsS, { boil: .3 }) });
  // torso skin (shoulders) + tank top
  shape(spline([[-100, -708], [100, -708], [138, -620], [146, -480], [-146, -480], [-138, -620]]), { fill: PAL.skin, lw: 7, shade: () => fillOnly(rect(90, -720, 80, 260), PAL.skinS, { boil: .3 }) });
  shape([[-74, -712], [-46, -712], [0, -640], [46, -712], [74, -712], ...spline([[96, -628], [150, -500], [146, -420], [0, -408], [-146, -420], [-150, -500], [-96, -628]], false, 6)], {
    fill: PAL.tank, lw: 7, shade: () => fillOnly(spline([[70, -720], [190, -560], [170, -380], [80, -380], [110, -520]]), PAL.tankS, { boil: .4 })
  });
  // pakama (checked cloth belt)
  shape(spline([[-144, -455], [0, -446], [144, -455], [146, -398], [0, -392], [-146, -398]]), {
    fill: PAL.pkR, lw: 7, shade: () => {
      for (let k = -10; k < 10; k++) { fillOnly(rect(k * 30, -470, 12, 90), PAL.pkW, { boil: .2 }); fillOnly(rect(k * 30 + 15, -470, 8, 90), PAL.pkB, { boil: .2 }); }
      for (let k = 0; k < 3; k++) fillOnly(rect(-160, -446 + k * 18, 320, 6), PAL.pkB, { boil: .2 });
    }
  });
  shape(spline([[-26, -446], [26, -446], [40, -360], [6, -350], [-30, -372]]), { fill: PAL.pkR, lw: 6, shade: () => { fillOnly(rect(-30, -460, 10, 120), PAL.pkW, { boil: .2 }); fillOnly(rect(4, -460, 8, 120), PAL.pkB, { boil: .2 }); } });
  // arms
  const drawArm = (sx, arm) => {
    const sh = [sx * 112, -672], hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? sx * 14, 50, 42), { fill: PAL.skin, lw: 7 });
    hand(hp[0], hp[1], Math.atan2(hp[1] - sh[1], hp[0] - sh[0]) + (arm.ra || 0), 28, PAL.skin, { fist: !!arm.fist });
  };
  drawArm(-1, P.armL || { h: [-30, 250] }); drawArm(1, P.armR || { h: [30, 250] });
  // head
  push(); translate(0, -860); rotate(P.tilt || 0); tonHead(P); pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-200, -900 + u * 50, 1.6); sweat(210, -860 + ((u + .5) % 1) * 50, 1.3); }
  pop();
}
function tonHead(P) {
  for (const sx of [-1, 1]) shape(ell(sx * 150, 10, 30, 44, 18), { fill: PAL.skin, lw: 7, shade: () => fillOnly(ell(sx * 146, 12, 12, 22, 12), PAL.skinS, { boil: .3 }) });
  shape(spline([[0, -170], [110, -150], [158, -60], [156, 60], [110, 150], [0, 178], [-110, 150], [-156, 60], [-158, -60], [-110, -150]]), {
    fill: PAL.skin, lw: 8, shade: () => fillOnly(spline([[70, -190], [200, -60], [190, 120], [80, 200], [130, 60], [130, -60]]), PAL.skinS, { boil: .4 })
  });
  // brows (thick, angled down toward the centre = grumpy)
  const b = P.brow ?? 0, by = -78 - b * 16, inner = 18 - b * 26;
  for (const sx of [-1, 1]) shape(spline([[sx * 128, by - 6], [sx * 70, by - 22 - b * 4], [sx * 20, by + inner - 14], [sx * 18, by + inner + 8], [sx * 72, by + 2], [sx * 130, by + 14]]), { fill: PAL.hair, lw: 6 });
  // eyes (big, touching)
  const lid = P.blink ? 1 : clamp(P.lid ?? .45, 0, 1), look = P.look || [0, 0];
  for (const sx of [-1, 1]) eye(sx * 58, -10, 60, 64, { lid, look, closed: !!P.happy, pupil: 9, jitter: P.pj || 0 });
  // cheek lines
  for (const sx of [-1, 1]) stroke(arc(sx * 96, 66, 26, 20, sx > 0 ? -.2 : Math.PI * .7, sx > 0 ? Math.PI * .3 : Math.PI * 1.2, 8), 5);
  // nose
  shape(ell(0, 66, 44, 36, 28), { fill: PAL.skin, lw: 7, shade: () => fillOnly(ell(22, 74, 22, 22, 14), PAL.skinS, { boil: .3 }) });
  // mouth under the moustache
  const m = P.mouth || {};
  mouth(0, 140, 70, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.2, lw: 6 });
  // moustache
  shape(spline([[-140, 130], [-96, 92], [-34, 92], [0, 106], [34, 92], [96, 92], [140, 130], [86, 118], [30, 120], [0, 126], [-30, 120], [-86, 118]]), { fill: PAL.hair, lw: 6 });
  colander(P);
}
function colander(P) {
  // antenna: wiggly wire with a red ball
  const wob = Math.sin((P.t || 0) * 7) * 6;
  stroke(spline([[0, -268], [-14, -300], [10, -330], [-4 + wob, -362], [8 + wob, -392]], false), 7);
  shape(ell(8 + wob, -408, 22, 22, 20), { fill: PAL.ball, lw: 6, shade: () => fillOnly(ell(16 + wob, -402, 12, 12, 10), '#d93c30', { boil: .2 }) });
  // handles
  for (const sx of [-1, 1]) shape(spline([[sx * 176, -118], [sx * 214, -126], [sx * 226, -98], [sx * 214, -76], [sx * 180, -84]]), { fill: PAL.colRim, lw: 6 });
  // dome
  shape([...arc(0, -100, 184, 172, Math.PI, TAU, 32)], {
    fill: PAL.col, lw: 8, shade: () => {
      fillOnly(spline([[60, -290], [200, -180], [210, -90], [110, -90], [120, -200]]), PAL.colS, { boil: .3 });
      for (let r = 0; r < 3; r++) for (let k = -4 + (r === 0 ? 1 : 0); k <= 4 - (r === 0 ? 1 : 0); k++) dot(k * 34 + (r % 2) * 17, -230 + r * 42, 6.5);
    }
  });
  shape(rr(-196, -118, 392, 34, 16), { fill: PAL.colRim, lw: 7 });
}

// —— the boss ——
// P: {x,y,s, mouth{o}, brow, look, legL, legR, armR, folder:{x,y,a} (world-free: hand-held when folderHeld), dazed}
export function boss(P) {
  push(); translate(P.x, P.y); scale(P.s ?? 1);
  for (const [sx, lg] of [[-1, P.legL || [0, 0]], [1, P.legR || [0, 0]]]) {
    const hip = [sx * 40, -560], ank = [sx * 46 + lg[0], -40 + lg[1]];
    shape(noodle(hip, ank, 0, 62, 54), { fill: PAL.trou, lw: 7, shade: () => fillOnly(rect(sx > 0 ? ank[0] - 4 : ank[0] - 70, -600, 74, 580), PAL.trouS, { boil: .3 }) });
    shape(spline([[ank[0] - 46, ank[1] + 38], [ank[0] - 40, ank[1] + 6], [ank[0] + 44, ank[1] + 6], [ank[0] + 56, ank[1] + 38]]), { fill: PAL.shoe, lw: 7 });
    stroke([[ank[0] - 24, ank[1] + 16], [ank[0] + 4, ank[1] + 12]], 4, { line: '#6a6080' });
  }
  // shirt body
  shape(spline([[-92, -1000], [92, -1000], [126, -860], [118, -620], [100, -540], [-100, -540], [-118, -620], [-126, -860]]), {
    fill: PAL.shirt, lw: 7, shade: () => { fillOnly(spline([[60, -1010], [150, -860], [140, -520], [70, -520], [90, -760]]), PAL.shirtS, { boil: .4 }); }
  });
  shape(rr(-118, -586, 236, 40, 10), { fill: PAL.shoe, lw: 6 });          // belt
  shape(rr(-20, -584, 40, 36, 6), { fill: '#e8c24a', lw: 5 });
  // tie
  shape([[-20, -990], [20, -990], [30, -720], [0, -680], [-30, -720]], { fill: PAL.tie, lw: 6, shade: () => { for (let k = 0; k < 6; k++) fillOnly([[-40, -950 + k * 46], [40, -980 + k * 46], [40, -966 + k * 46], [-40, -936 + k * 46]], '#b33a55', { boil: .2 }); } });
  for (const sx of [-1, 1]) shape([[0, -1000], [sx * 66, -1020], [sx * 50, -960]], { fill: PAL.white, lw: 6 });
  // back arm (left, holds nothing)
  const arm = (sx, a) => { const sh = [sx * 104, -960], hp = [sh[0] + a.h[0], sh[1] + a.h[1]]; shape(noodle(sh, hp, a.bend ?? sx * 10, 52, 44), { fill: PAL.shirt, lw: 7 }); hand(hp[0], hp[1], Math.atan2(hp[1] - sh[1], hp[0] - sh[0]), 24, PAL.bSkin, { fist: !!a.fist }); return hp; };
  arm(-1, P.armL || { h: [-30, 380] });
  // head
  push(); translate(0, -1130); rotate(P.tilt || 0);
  shape(noodle([0, 60], [0, 150], 0, 70, 80), { fill: PAL.bSkin, lw: 7 });
  for (const sx of [-1, 1]) shape(ell(sx * 100, 0, 22, 34, 16), { fill: PAL.bSkin, lw: 6 });
  shape(spline([[0, -150], [80, -128], [104, -40], [96, 70], [64, 150], [0, 176], [-64, 150], [-96, 70], [-104, -40], [-80, -128]]), {
    fill: PAL.bSkin, lw: 8, shade: () => fillOnly(spline([[50, -160], [140, -40], [120, 140], [40, 200], [80, 40]]), PAL.bSkinS, { boil: .4 })
  });
  // comb-over: three strands
  for (let k = 0; k < 3; k++) stroke(spline([[-86, -96 + k * 10], [-30, -150 + k * 12], [40, -150 + k * 14], [92, -110 + k * 12]], false), 7, { line: PAL.hair });
  // brows
  const b = P.brow ?? -1, by = -50;
  for (const sx of [-1, 1]) stroke([[sx * 84, by - 10 + b * 6], [sx * 18, by + 10 - b * 12]], 14, { line: PAL.hair });
  // glasses + eyes
  const look = P.look || [0, 0];
  for (const sx of [-1, 1]) {
    if (P.dazed) { const c = [sx * 48, 2]; stroke(spline([[c[0] - 18, c[1]], [c[0], c[1] - 16], [c[0] + 18, c[1]], [c[0], c[1] + 14], [c[0] - 6, c[1]]], false, 6), 5); }
    else eye(sx * 48, 2, 34, 30, { lid: P.lid ?? .2, look, pupil: 6, skin: PAL.bSkin, lw: 6 });
    shape(rr(sx * 48 - 46, -32, 92, 68, 14), { fill: 'rgba(230,244,255,.25)', lw: 8, line: PAL.shoe });
  }
  stroke([[-2, -4], [2, -4]], 9, { line: PAL.shoe });
  shape(spline([[0, 20], [22, 62], [6, 76], [-12, 70]]), { fill: PAL.bSkin, lw: 6 });
  const m = P.mouth || {};
  mouth(0, 112, 64, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.6, lw: 6 });
  pop();
  if (P.stars) for (let k = 0; k < 3; k++) { const a = P.stars * 5 + k * TAU / 3; star(Math.cos(a) * 130, -1330 + Math.sin(a) * 30, 22); }
  // front arm (right) with the folder
  const hp = arm(1, P.armR || { h: [40, 380] });
  if (P.folderHeld) folder(hp[0] - 10, hp[1] - 60, P.folderA || 0);
  pop();
}
export function star(x, y, r) { shape([[x, y - r], [x + r * .3, y - r * .3], [x + r, y], [x + r * .3, y + r * .3], [x, y + r], [x - r * .3, y + r * .3], [x - r, y], [x - r * .3, y - r * .3]], { fill: '#ffe066', lw: 5 }); }
export function folder(x, y, a = 0, s = 1) {
  push(); translate(x, y); rotate(a); scale(s);
  shape([[-130, -90], [-40, -90], [-24, -110], [40, -110], [54, -90], [130, -90], [130, 90], [-130, 90]], { fill: PAL.folder, lw: 7, shade: () => fillOnly(rect(60, -120, 90, 220), PAL.folderS, { boil: .3 }) });
  push(); rotate(-.12); shape(rr(-86, -36, 172, 76, 10), { fill: '#fff6e0', lw: 6, line: '#d63a3a' }); text('PDF', 0, 4, { font: '800 64px "Kanit"', fill: '#d63a3a' }); pop();
  pop();
}

// —— coworker (finale only) ——
export function coworker(P) {
  push(); translate(P.x, P.y); scale(P.s ?? 1);
  for (const sx of [-1, 1]) { shape(noodle([sx * 34, -380], [sx * 40, -40], 0, 40, 34), { fill: P.skin || PAL.cSkin, lw: 7 }); shape(ell(sx * 46, -24, 40, 22, 16), { fill: PAL.shoe, lw: 6 }); }
  shape(spline([[-110, -560], [110, -560], [124, -360], [-124, -360]]), { fill: PAL.skirt, lw: 7 });
  shape(spline([[-80, -880], [80, -880], [120, -760], [116, -520], [-116, -520], [-120, -760]]), { fill: PAL.cardi, lw: 7, shade: () => fillOnly(rect(50, -900, 100, 400), PAL.cardiS, { boil: .3 }) });
  stroke([[0, -870], [0, -530]], 5);
  const w = P.wave || 0;
  shape(noodle([-100, -840], [-150, -600], -10, 42, 36), { fill: PAL.cardi, lw: 7 }); hand(-150, -600, 1.8, 22, PAL.cSkin);
  const hp = [130 + Math.sin(w) * 40, -1080];
  shape(noodle([100, -840], hp, -20, 42, 36), { fill: PAL.cardi, lw: 7 }); hand(hp[0], hp[1], -1.4 + Math.sin(w) * .3, 24, PAL.cSkin);
  push(); translate(0, -1000);
  shape(ell(0, -150, 60, 52, 24), { fill: PAL.cHair, lw: 7 });
  shape(ell(0, 0, 116, 126, 40), { fill: PAL.cSkin, lw: 8, shade: () => fillOnly(ell(60, 20, 70, 120, 24), PAL.cSkinS, { boil: .3 }) });
  shape([...arc(0, -10, 120, 128, Math.PI * 1.05, Math.PI * 1.95, 24), [70, -60], [-70, -60]], { fill: PAL.cHair, lw: 7 });
  for (const sx of [-1, 1]) eye(sx * 42, 6, 38, 42, { lid: 0, look: P.look || [0, -.6], pupil: 7, skin: PAL.cSkin });
  mouth(0, 78, 46, { o: P.o ?? .45, sm: .4, lw: 6 });
  pop();
  pop();
}

// —— the UFO (the only thing that glows is its beam, drawn elsewhere) ——
export function ufo(x, y, s, t) {
  push(); translate(x, y + Math.sin(t * 1.6) * 10); scale(s);
  shape(ell(0, 40, 300, 70, 48), { fill: PAL.ufoD, lw: 8 });                                   // underside
  shape(ell(0, 70, 90, 26, 24), { fill: '#2f2a48', lw: 7 });                                     // emitter
  shape(arc(0, -10, 150, 150, Math.PI * 1.04, Math.PI * 1.96, 26).concat([[150, -10], [-150, -10]]), { fill: PAL.dome, lw: 8, shade: () => {
    // little pink alien peeking, three eyes
    shape(ell(30, 30, 64, 90, 28), { fill: PAL.alien, lw: 6 });
    for (const [ex, ey] of [[0, -20], [36, -34], [70, -18]]) { shape(ell(ex, ey, 14, 16, 14), { fill: '#fff', lw: 5 }); dot(ex + 3, ey + 2, 4.5); }
    fillOnly(arc(40, -60, 90, 70, Math.PI * 1.2, Math.PI * 1.5, 10).concat([[10, -80]]), 'rgba(255,255,255,.6)', { boil: 0 });
  } });
  shape(spline([[-330, 10], [-200, -40], [200, -40], [330, 10], [200, 52], [-200, 52]]), { fill: PAL.ufo, lw: 8, shade: () => fillOnly(spline([[100, -60], [360, 10], [220, 70], [160, 0]]), PAL.ufoS, { boil: .3 }) });
  const on = Math.floor(t * 6);
  for (let k = 0; k < 7; k++) { const a = -3 + k; shape(ell(a * 80, 14, 18, 12, 14), { fill: (k + on) % 3 === 0 ? '#ffe066' : (k + on) % 3 === 1 ? '#ff6fa3' : '#fff4d0', lw: 5 }); }
  pop();
}
