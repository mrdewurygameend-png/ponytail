// Characters (bust rigs, neck at local origin), the UFO and lip-sync.
const lineAt = (t, who) => VOICE.find(L => (!who || L.who === who) && t >= L.t0 && t < L.t0 + L.dur);
function mouthOf(who, t, ex = 1) {                                // RMS -> open, zero-crossing -> wide, sampled at 12 fps
  const L = lineAt(t, who); if (!L) return { open: 0, wide: .5 };
  const k = Math.floor((Math.floor(t * 12) / 12 - L.t0) * 24), e = L.env[clamp(k, 0, L.env.length - 1)];
  return { open: clamp(e[0] * .85 * ex, 0, 1.15), wide: e[1] };
}
const blinkAt = (t, off = 0) => ((Math.floor(t * 12) / 12 + off) % 3.3) < .13;

function eye(cx, cy, r, S) {
  const rx = r, ry = r * 1.1;
  poly(ell(cx, cy, rx, ry, 48), { fill: EYE });
  const pr = Math.max(5, r * .14) + (S.pupil || 0);
  poly(ell(cx + S.look[0] * r * .5, cy + S.look[1] * r * .5, pr, pr * 1.1, 14), { fill: INK, lw: 3 });
  const lid = S.blink ? 1 : S.lid;
  if (lid > .02) {
    const tt = clamp(-1 + 2 * lid, -1, 1), a1 = Math.PI - Math.asin(tt), a2 = 2 * Math.PI + Math.asin(tt);
    poly(arc(cx, cy, rx + 2, ry + 2, a1, a2, 28), { fill: S.skin, lw: 6 });
  }
}
function brow(x, y, side, S, len = 62) {                          // ang>0 angry (inner end lower), lift raises
  const lift = S.brow.l + (side > 0 ? S.brow.r || 0 : 0) , a = S.brow.a;
  const inx = x - side * len / 2, outx = x + side * len / 2;
  poly([[inx, y - lift + a * 22], [x, y - lift - 8], [outx, y - lift - a * 22 + 4]], { closed: false, thick: 3, fill: INK, lw: 6 });
}
function mouth(cx, cy, w, m, S) {
  const k = m.curl * w * .22, hw = w * (.78 + .3 * m.wide), sk = (m.skew || 0) * w * .12;
  const n = 12, s = i => -1 + 2 * i / n;
  if (m.open < .08) {
    poly(Array.from({ length: n + 1 }, (_, i) => [cx + s(i) * hw / 2, cy + (1 - s(i) ** 2) * k + s(i) * sk]), { closed: false, lw: 6 });
    return;
  }
  const top = Array.from({ length: n + 1 }, (_, i) => [cx + s(i) * hw / 2, cy + (1 - s(i) ** 2) * k * .5 + s(i) * sk]);
  const bot = Array.from({ length: n + 1 }, (_, i) => [cx + s(n - i) * hw / 2, cy + (1 - s(n - i) ** 2) * (k + m.open * w * .7) + s(n - i) * sk]);
  poly(top.concat(bot), { fill: '#4a1426', lw: 6 });
  if (m.open > .3) poly(R(cx - hw * .3, cy + 3, cx + hw * .3, cy + 3 + m.open * w * .15), { fill: '#fff', lw: 3 });
  poly(ell(cx, cy + (k + m.open * w * .7) * .8, hw * .22, Math.max(3, m.open * w * .13), 16), { fill: '#e8607a', lw: 3 });
}
function hand(x, y, S, o = {}) {
  poly(ell(x, y, 36, 40, 24), { fill: S.skin, sh: S.skinSh });
  if (o.point) poly([[x + 4, y - 14], [x + 22, y - 110]], { closed: false, thick: 24, fill: S.skin });
  if (o.thumb) poly(ell(x - 30, y + 4, 16, 24, 14), { fill: S.skin });
}
function limb(a, b, w, col, side = 1, sag = 70) {
  const mid = [(a[0] + b[0]) / 2 + side * 38, (a[1] + b[1]) / 2 + sag];
  poly(cr([a, mid, b], false, 8), { closed: false, thick: w, fill: col });
}

// ---- cast (spec: skin, sh, hw/hh head size, eyes, outfit, hair)
const SPEC = {
  hero:  { skin: '#f0c8a0', skinSh: '#d9a77c', hw: 150, hh: 166, ex: 64, ey: -222, er: 46, cloth: '#2c3f5e', clothSh: '#1f2e47', hair: '#2b2230' },
  aunt:  { skin: '#e2a96f', skinSh: '#c68a55', hw: 170, hh: 160, ex: 64, ey: -218, er: 44, cloth: '#6a2a8c', clothSh: '#4b1d66', hair: '#2d2430' },
  teen:  { skin: '#f4cba6', skinSh: '#dba37c', hw: 140, hh: 158, ex: 62, ey: -214, er: 48, cloth: '#ffd23f', clothSh: '#e0a82a', hair: '#1d1a38' },
  uncle: { skin: '#d8a070', skinSh: '#bb8350', hw: 165, hh: 158, ex: 66, ey: -218, er: 44, cloth: '#efe6d2', clothSh: '#d1c3a4', hair: '#8d8d93' },
};
const hairCap = (rx, ry, cy, fringe, bumps = []) => {
  const o = [];
  for (let i = 0; i <= 30; i++) { const a = Math.PI + i / 30 * Math.PI, b = bumps.reduce((s, [ang, amt, wd]) => s + amt * Math.max(0, 1 - Math.abs(a - ang) / wd), 0); o.push([Math.cos(a) * (rx + b), cy + Math.sin(a) * (ry + b)]); }
  return o.concat(fringe);
};

function person(id, S, t) {
  const c = SPEC[id]; S = Object.assign({ x: 540, y: 1200, s: 1.7, tilt: 0, look: [0, 0], lid: .2, blink: false, brow: { a: 0, l: 0 }, mouth: { open: 0, wide: .5, curl: .2 }, hands: {}, jx: 0, jy: 0, skin: c.skin, skinSh: c.skinSh }, S);
  push(); xf(S.x + S.jx, S.y + S.jy, 0, S.s * (1 - .008 * Math.sin(t * 2.3)), S.s * (1 + .012 * Math.sin(t * 2.3)));
  const ow = id === 'uncle' ? 1.15 : 1;
  // --- body
  if (id === 'hero') poly(ell(0, 10, 215, 95), { fill: c.clothSh });                                    // hood bunched at the neck
  poly(cr([[-250 * ow, 430], [-285 * ow, 170], [-215, 40], [-90, 6], [90, 6], [215, 40], [285 * ow, 170], [250 * ow, 430]]), { fill: c.cloth, sh: c.clothSh, shd: [-30, -10] });
  if (id === 'hero') {
    poly(ell(0, 18, 200, 70), { fill: c.clothSh });
    poly([[-70, 60], [-78, 230]], { closed: false, thick: 12, fill: '#2e8f88', lw: 5 }); poly([[70, 60], [82, 215]], { closed: false, thick: 12, fill: '#2e8f88', lw: 5 });
    poly(rr(-190, 200, -110, 262, 14), { fill: '#aab3c2', sh: '#808a9c' }); poly(ell(-165, 228, 8, 9, 12), { fill: '#ffd23f', lw: 3 }); poly(ell(-135, 228, 8, 9, 12), { fill: '#ffd23f', lw: 3 });
  }
  if (id === 'aunt') {
    poly(rr(-150, 70, 150, 440, 60), { fill: '#f3e6c8', sh: '#d8c59e' });                                 // apron
    poly(rr(-85, 250, 85, 350, 22), { fill: '#ead9b4', sh: '#cdb98f' });                                  // apron pocket
    for (const [x, y] of [[-230, 120], [-200, 260], [220, 140], [235, 290], [-250, 350], [250, 400]]) poly(ell(x, y, 17, 17, 12), { fill: '#f3e6c8', stroke: false });
  }
  if (id === 'teen') { poly(arc(0, 20, 205, 110, 0, Math.PI, 20), { closed: false, thick: 26, fill: '#ffffff' }); poly(rr(-60, 150, 60, 260, 12), { fill: '#ffb3d1', sh: '#e08aae' }); }
  if (id === 'uncle') {
    poly(ell(0, 330, 270, 210), { fill: c.cloth, sh: c.clothSh, shd: [-30, -30] });
    poly([[-150, 14], [-120, 120]], { closed: false, thick: 10, fill: c.clothSh, lw: 5 });
    poly(cr([[-210, 30], [-60, 40], [110, 70], [250, 160], [230, 250], [60, 140], [-170, 130]]), { fill: '#9a6b4a', sh: '#7b5236' });   // towel
  }
  // --- arms behind head
  const HL = S.hands.L || [-270, 300], HR = S.hands.R || [270, 300];
  const sleeve = id === 'uncle' ? S.skin : c.cloth;
  limb([-215, 70], HL, id === 'uncle' ? 64 : 76, sleeve, -1); limb([215, 70], HR, id === 'uncle' ? 64 : 76, sleeve, 1);
  poly(R(-42, -70, 42, 26), { fill: S.skin, sh: S.skinSh });                                           // neck
  // --- head
  push(); xf(S.hx || 0, S.hy || 0, S.tilt);
  const ears = [[-c.hw + 6, -205], [c.hw - 6, -205]];
  ears.forEach(([x, y]) => poly(ell(x, y, 30, 42, 20), { fill: S.skin, sh: S.skinSh }));
  if (id === 'aunt') { poly(ell(-c.hw + 4, -165, 13, 13, 12), { fill: '#ffd23f', lw: 4 }); poly(ell(c.hw - 4, -165, 13, 13, 12), { fill: '#ffd23f', lw: 4 }); }
  if (id === 'hero') poly(cr([[-158, -215], [-175, -330], [-100, -410], [0, -440], [100, -410], [175, -330], [158, -215], [100, -300], [0, -330], [-100, -300]]), { fill: c.hair, sh: '#17111c' });   // hair mass (behind the face)
  if (id === 'aunt') { poly(ell(0, -398, 64, 52, 40), { fill: c.hair, sh: '#17111c' }); poly([[-40, -440], [70, -470]], { closed: false, thick: 6, fill: '#ffd23f', lw: 4 }); }
  if (id === 'teen') poly(cr([[-170, -80], [-190, -280], [-110, -390], [0, -400], [110, -390], [190, -280], [170, -80], [125, -100], [95, -250], [-95, -250], [-125, -100]]), { fill: c.hair, sh: '#0e0c20' });
  poly(ell(0, -215, c.hw, c.hh, 80), { fill: S.skin, sh: S.skinSh, shd: [-22, -26] });
  if (id === 'uncle') { poly(arc(0, -215, c.hw + 2, c.hh + 2, Math.PI * .78, Math.PI * 1.12, 8).concat([[-c.hw - 12, -140]]), { fill: c.hair, lw: 6 }); poly(arc(0, -215, c.hw + 2, c.hh + 2, -Math.PI * .12, Math.PI * .22, 8).concat([[c.hw + 12, -140]]), { fill: c.hair, lw: 6 }); }
  // face
  const ey = c.ey, er = c.er;
  eye(-c.ex, ey, er, S); eye(c.ex, ey, er, S);
  if (id === 'hero') { for (const sd of [-1, 1]) poly(ell(sd * c.ex, ey, er + 15, er + 17, 48), { fill: null, ink: '#3d3e4c', lw: 8 }); poly([[-c.ex + er + 14, ey - 4], [c.ex - er - 14, ey - 4]], { closed: false, ink: '#3d3e4c', lw: 8 }); }
  for (const sd of [-1, 1]) poly(arc(sd * c.ex, ey + er * 1.12, er * .8, 12, .15, Math.PI - .15, 8), { closed: false, lw: 4 });              // eye bags
  poly([[-8, ey + 44], [18, ey + 82], [-10, ey + 92]], { closed: false, lw: 6 });                                                              // nose
  brow(-c.ex, ey - er - 30, -1, S); brow(c.ex, ey - er - 30, 1, S);
  mouth(0, ey + 135, id === 'uncle' ? 100 : 92, S.mouth, S);
  if (id === 'aunt') { poly(ell(-105, ey + 70, 30, 18, 16), { fill: '#e8806a', alpha: .55, stroke: false }); poly(ell(105, ey + 70, 30, 18, 16), { fill: '#e8806a', alpha: .55, stroke: false }); }
  if (id === 'uncle') {                                                                                                                      // moustache
    poly(cr([[-95, ey + 108], [-40, ey + 96], [0, ey + 106], [40, ey + 96], [95, ey + 108], [60, ey + 135], [0, ey + 118], [-60, ey + 135]]), { fill: '#4b4651', sh: '#2f2b34' });
  }
  // hair in front
  if (id === 'hero') poly(hairCap(c.hw + 8, c.hh + 10, -215, [[150, -250], [120, -306], [78, -268], [32, -318], [-14, -276], [-66, -316], [-110, -272], [-150, -280]], [[4.9, 26, .5], [4.2, 20, .4], [5.6, 18, .4]]), { fill: c.hair, sh: '#17111c', shd: [-10, -16] });
  if (id === 'teen') { poly([[-140, -330], [140, -330], [152, -268], [100, -250], [50, -280], [0, -252], [-50, -280], [-100, -250], [-152, -268]], { fill: c.hair, sh: '#0e0c20', shd: [-10, -12] }); poly(ell(-c.hw - 6, -195, 36, 52, 20), { fill: '#ffffff' }); poly(ell(c.hw + 6, -195, 36, 52, 20), { fill: '#ffffff' }); }
  if (id === 'aunt') poly(hairCap(c.hw + 4, c.hh + 6, -215, [[160, -250], [110, -300], [0, -318], [-110, -300], [-160, -250]]), { fill: c.hair, sh: '#17111c', shd: [-10, -14] });
  pop();
  // hands in front
  hand(HL[0], HL[1], S, S.hands.Lo || {}); hand(HR[0], HR[1], S, S.hands.Ro || {});
  pop();
}

// ---- UFO: the only thing that glows
function ufo(x, y, s, t, o = {}) {
  push(); xf(x, y, o.rot || 0, s);
  const bl = Math.floor(t * 12) % 2;
  if (o.beam) {                                                                                          // flat translucent beam + rings
    const b = o.beam, top = 45;
    poly([[-70, top], [70, top], [b.w / 2, b.len], [-b.w / 2, b.len]], { fill: GL, alpha: .3, stroke: false });
    poly([[-38, top], [38, top], [b.w / 4, b.len], [-b.w / 4, b.len]], { fill: GL, alpha: .25, stroke: false });
    for (let i = 0; i < 3; i++) { const u = ((t * 1.6 + i / 3) % 1); poly(ell(0, lerp(top + 40, b.len, u), lerp(80, b.w / 2, u), 16 + u * 14, 40), { fill: null, ink: GL, lw: 6, stroke: true, alpha: 1 - u * .6 }); }
  }
  poly(ell(0, 26, 172, 50), { fill: '#9a97c4', sh: '#6f6c9c', shd: [-20, -22] });
  poly(arc(0, 4, 110, 100, Math.PI, 2 * Math.PI, 28), { fill: '#d9f3f6', sh: '#a7d6de', alpha: .96, shd: [-16, -20] });
  if (o.alien !== false) {                                                                               // pilot
    const lk = o.look || [0, 0];
    poly(ell(0, -34, 38, 44, 32), { fill: '#7bcf5a', sh: '#55a83c' });
    poly(ell(-15 + lk[0] * 5, -38, 12, 18, 16), { fill: INK, lw: 3 }); poly(ell(15 + lk[0] * 5, -38, 12, 18, 16), { fill: INK, lw: 3 });
    poly(ell(-12 + lk[0] * 7, -42, 4, 5, 8), { fill: '#fff', stroke: false }); poly(ell(18 + lk[0] * 7, -42, 4, 5, 8), { fill: '#fff', stroke: false });
    poly([[0, -78], [6, -104]], { closed: false, thick: 4, fill: '#7bcf5a', lw: 4 }); poly(ell(6, -108, 9, 9, 10), { fill: '#ffd23f', lw: 4 });
  }
  poly(rr(-205, 8, 205, 44, 17), { fill: '#c9c6ec', sh: '#9c99cc', shd: [-14, -14] });
  for (let i = 0; i < 7; i++) { const lx = -168 + i * 56, on = (i + bl + (o.flash ? Math.floor(t * 12) : 0)) % 2 === 0 || o.flash; poly(ell(lx, 27, 11, 9, 12), { fill: on ? GL : '#6f6c9c', lw: 4 }); }
  pop();
}
