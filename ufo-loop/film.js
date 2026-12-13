// Scenes, camera, wipes, subtitles. 30 s loop: the last frame equals the first.
const NAMEC = { hero: '#3b5a8c', aunt: '#8a3fb0', teen: '#e0a82a', uncle: '#8b6b4a' };

// ---------- backgrounds (world coordinates; one palette per world)
function homeUfo(t) { const p = 2 * Math.PI * t / 6; return { x: 190 + 26 * Math.sin(p + 1), y: 520 + 9 * Math.sin(p) }; }   // 6 s period divides 30 s: the loop closes
function bgHome(t) {
  flat(R(-900, -900, 2000, 2900), '#3b4a62');
  flat(R(-900, 1380, 2000, 2900), '#2e3b50');
  flat(R(-900, -900, 2000, 175), '#2a364a');
  poly(rr(-900, 125, 2000, 215, 30), { fill: '#566882', sh: '#43536a' });
  poly(rr(300, 108, 352, 232, 10), { fill: '#6b7e98' }); poly(rr(720, 108, 772, 232, 10), { fill: '#6b7e98' });
  poly(rr(985, 215, 1050, 1420, 26), { fill: '#566882', sh: '#43536a' });
  poly(cr([[420, 215], [440, 330], [520, 360], [600, 215]], false, 8), { closed: false, thick: 6, fill: '#222a38', lw: 5 });
  poly(cr([[860, 215], [900, 400], [960, 330], [985, 260]], false, 8), { closed: false, thick: 6, fill: '#222a38', lw: 5 });
  [[110, 760, '#e8d27a'], [330, 330, '#e58fb0'], [1000, 560, '#8fd6a8'], [880, 900, '#e8d27a']].forEach(([x, y, c], i) => { poly(rr(x - 40, y - 40, x + 40, y + 40, 6), { fill: c, sh: 'rgba(0,0,0,.12)' }); poly([[x - 22, y - 8], [x + 22, y - 8]], { closed: false, lw: 4 }); poly([[x - 22, y + 12], [x + 8, y + 12]], { closed: false, lw: 4 }); });
  // monitor + speaker
  poly(rr(-60, 1090, 300, 1440, 22), { fill: '#44546d', sh: '#34425a' }); poly(rr(-20, 1130, 262, 1350, 10), { fill: '#cfe0ea', sh: '#a9c1d1' });
  for (let i = 0; i < 4; i++) poly([[8, 1170 + i * 44], [130 + (i % 2) * 70, 1170 + i * 44]], { closed: false, thick: 4, fill: '#7d9bb3', lw: 3 });
  // shelf + robot
  poly(R(700, 700, 1130, 734), { fill: '#8a5a3a', sh: '#6b4229' });
  poly(rr(1010, 560, 1056, 700, 6), { fill: '#b6523a', sh: '#8c3c29' }); poly(rr(960, 585, 1005, 700, 6), { fill: '#d9a23a', sh: '#a87a24' });
  push(); xf(840, 640, 0, 1); poly(rr(-34, -10, 34, 60, 12), { fill: '#a9b3c4', sh: '#8590a6' }); poly(rr(-42, -78, 42, -8, 16), { fill: '#c3ccda', sh: '#97a2b6' });
  poly(ell(-17, -44, 8, 10, 12), { fill: '#ffd23f', lw: 3 }); poly(ell(17, -44, 8, 10, 12), { fill: '#ffd23f', lw: 3 }); poly([[0, -78], [2, -104]], { closed: false, lw: 4 }); poly(ell(2, -108, 7, 7, 10), { fill: '#e8607a', lw: 3 }); pop();
  // porthole with the UFO outside
  poly(ell(190, 540, 175, 215), { fill: '#6f8299', sh: '#586a82' });
  poly(ell(190, 540, 142, 182), { fill: '#0f1830' });
  clipTo(ell(190, 540, 140, 180));
  for (let i = 0; i < 14; i++) flat(ell(60 + rnd(i, 1) * 260, 380 + rnd(i, 2) * 320, 3, 3, 6), '#f4f1d8');
  const u = homeUfo(t); ufo(u.x, u.y, .3, t, { beam: { w: 130, len: 330 }, flash: o_flash(t) });
  unclip();
  poly(ell(190, 540, 142, 182), { fill: null, lw: 9 });
}
const o_flash = t => (t > 25.5 && t < 26.0);

function bgMarket(t) {
  flat(R(-900, -900, 2000, 480), '#f2993a'); flat(R(-900, 480, 2000, 760), '#f6b552'); flat(R(-900, 760, 2000, 1000), '#f9cd6c');
  poly([[-900, 1010], [-900, 900], [80, 900], [80, 820], [230, 820], [230, 930], [420, 930], [420, 760], [610, 760], [610, 880], [800, 880], [800, 700], [1000, 700], [1000, 860], [2000, 860], [2000, 1010]], { fill: '#5a2a73', sh: '#44205a' });
  flat(R(-900, 1010, 2000, 2900), '#7b3f26');
  // awning with scallops
  for (let i = -2; i < 7; i++) { const x = i * 220 - 20; poly([[x, -300], [x + 220, -300], [x + 220, 150], [x + 110, 215], [x, 150]], { fill: i % 2 ? '#f3e6c8' : '#7a2e8e', sh: i % 2 ? '#d8c59e' : '#5a2070' }); }
  // string lights
  poly(cr([[-60, 270], [270, 340], [540, 295], [810, 340], [1140, 270]], false, 14), { closed: false, thick: 3, fill: '#2a2030', lw: 3 });
  [[270, 340], [540, 295], [810, 340]].forEach(([x, y], i) => poly(ell(x, y + 24, 15, 20, 12), { fill: Math.floor(t * 4 + i) % 2 ? '#fff1a8' : '#ffd23f', lw: 4 }));
}
function fgMarket(t) {                                                                                 // the cart in front of Auntie
  poly(R(-100, 1290, 1180, 2000), { fill: '#8a4b2a', sh: '#6b3820', shd: [0, -30] });
  for (let i = 0; i < 5; i++) poly([[-100, 1400 + i * 120], [1180, 1400 + i * 120]], { closed: false, thick: 4, fill: '#6b3820', lw: 4 });
  poly(rr(-100, 1255, 1180, 1305, 14), { fill: '#a85f35', sh: '#85461f' });
  push(); xf(210, 1255, 0, 1);                                                                           // mortar + pestle
  poly(cr([[-110, 0], [-90, -110], [-60, -140], [60, -140], [90, -110], [110, 0]]), { fill: '#b87a4a', sh: '#8f5a33' }); poly(ell(0, -140, 66, 18, 30), { fill: '#7b5a3a' });
  poly([[40, -150], [150, -300]], { closed: false, thick: 26, fill: '#d9a066' }); pop();
  push(); xf(880, 1255, 0, 1); poly(cr([[-90, 0], [-100, -90], [-60, -130], [60, -130], [100, -90], [90, 0]]), { fill: '#d6b56a', sh: '#aa8a44' });
  for (let i = -2; i <= 2; i++) poly([[i * 30, -125], [i * 30 + 10, -5]], { closed: false, thick: 3, fill: '#aa8a44', lw: 3 }); pop();
}

function bgStream(t) {
  flat(R(-900, -900, 2000, 1400), '#b6286f'); flat(R(-900, 1400, 2000, 2900), '#3b1a5a');
  for (let i = 0; i < 6; i++) flat(R(-900, -200 + i * 260, 2000, -90 + i * 260), '#a82064');                  // wall stripes
  poly(rr(110, 300, 470, 520, 30), { fill: '#2a1344', sh: '#1d0d32' });
  textS('LIVE', 290, 392, '700 96px Mitr', '#ff5a7a', null); textS('ไลฟ์สด', 290, 478, '700 56px Mitr', '#ffd23f', null);
  poly(R(-100, 1330, 1180, 1370), { fill: '#52287a' });
  // ring light on a stand, behind the head
  poly([[900, 1130], [900, 1700]], { closed: false, thick: 20, fill: '#d6d0e8', lw: 6 });
  poly(ell(900, 960, 170, 170), { fill: null, ink: INK, lw: 62 }); poly(ell(900, 960, 170, 170), { fill: null, ink: '#fff3c4', lw: 44 });
}
function fgStream(t) {
  poly(R(-100, 1550, 1180, 2100), { fill: '#52287a', sh: '#3b1a5a', shd: [0, -30] });
  poly(rr(120, 1430, 360, 1560, 20), { fill: '#2a1344' }); poly(rr(150, 1450, 330, 1530, 10), { fill: '#ff8fb8' });
}

function bgShop(t) {
  flat(R(-900, -900, 2000, 1050), '#d8c7a5'); flat(R(-900, 1050, 2000, 2900), '#b49a72');
  poly(R(-900, 1042, 2000, 1060), { fill: '#8b6b4a', sh: null });
  // fluorescent tube
  poly(rr(160, 70, 920, 120, 22), { fill: '#f4efe0', sh: '#d6cdb4' }); poly(R(-900, 20, 2000, 40), { fill: '#c0ae88', stroke: false });
  // clock
  poly(ell(180, 440, 90, 90, 48), { fill: '#efe6d2', sh: '#d1c3a4' });
  const ck = Math.floor(t) * 6 * Math.PI / 180; poly([[180, 440], [180 + 62 * Math.sin(ck), 440 - 62 * Math.cos(ck)]], { closed: false, thick: 4, fill: INK, lw: 3 }); poly([[180, 440], [180, 392]], { closed: false, thick: 6, fill: INK, lw: 3 });
  // menu board
  poly(rr(300, 330, 560, 560, 10), { fill: '#8b6b4a', sh: '#6e5238' }); textS('ก๋วยเตี๋ยว', 430, 410, '700 56px Mitr', '#efe6d2', null); textS('40.-', 430, 500, '700 76px Mitr', '#efe6d2', null);
  // window with blinds showing the UFO (it is HUGE and he is not looking)
  poly(rr(660, 250, 1040, 940, 18), { fill: '#9fb4c6', sh: '#7f97ab' });
  clipTo(rr(676, 266, 1024, 924, 8));
  flat(R(660, 250, 1040, 940), '#bcd0de');
  const bob = Math.sin(t * 1.4) * 14; ufo(850, 520 + bob, 1.05, t, { beam: { w: 420, len: 1100 }, flash: t > 20.9 && t < 21.4, look: [-1, 0] });
  for (let i = 0; i < 9; i++) poly(R(660, 266 + i * 78, 1040, 276 + i * 78 + 18), { fill: '#d8c7a5', sh: '#b9a885', lw: 5 });
  unclip();
  poly(rr(660, 250, 1040, 940, 18), { fill: null, lw: 9 });
}
function fgShop(t, slurp) {
  poly(R(-100, 1430, 1180, 2100), { fill: '#8b6b4a', sh: '#6e5238', shd: [0, -30] });
  poly(rr(-100, 1395, 1180, 1445, 12), { fill: '#a07c58', sh: '#826040' });
  push(); xf(430, 1402, 0, 1);                                                                          // noodle bowl
  poly(cr([[-190, -40], [-150, 40], [-60, 80], [60, 80], [150, 40], [190, -40]]), { fill: '#efe6d2', sh: '#d1c3a4' }); poly(ell(0, -42, 190, 38, 40), { fill: '#d9b866', sh: '#b99944' });
  for (let i = 0; i < 5; i++) poly(arc(-90 + i * 45, -44, 22, 10, 0, Math.PI, 8), { closed: false, lw: 4 });
  for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; poly([[90 + i * 50, -70 - u * 60], [100 + i * 50 + Math.sin(u * 9) * 8, -90 - u * 90]], { closed: false, thick: 6, fill: '#f6f1e6', lw: 3, alpha: 1 - u }); }
  pop();
  poly(rr(740, 1300, 880, 1402, 14), { fill: '#b6523a', sh: '#8c3c29' });                                 // condiment caddy
}

// ---------- subtitles, tags, wipes
function subEnd(L) {
  const natural = L.t0 + Math.max(L.dur + .35, .9 + L.text.length / 17, 1.8);
  const clipTo = { n2: 4.2, a2: 10.55, b2: 16.5, c1: 19.8, h2: 26.6 }[L.id];                                  // clip before a wipe / a silent beat
  const nx = VOICE.find(x => x.t0 > L.t0), e = Math.min(natural, clipTo || 29.95);
  return nx ? Math.min(e, nx.t0 - .05) : e;                                                                // never hide the next line
}
function subtitle(t) {
  const L = VOICE.find(L => t >= L.t0 - .02 && t < subEnd(L)); if (!L) return;
  const font = '700 58px Mitr', lines = wrap(L.text, font, 940), y0 = 1560 - (lines.length - 1) * 33;
  const pw = 150 + L.name.length * 14, py = y0 - 8;
  push(); M = [1, 0, 0, 1, 0, 0];
  poly(rr(540 - pw / 2, py - 112, 540 + pw / 2, py - 58, 26), { fill: NAMEC[L.who] });
  textS(L.name, 540, py - 85, '700 34px Mitr', '#fff', null);
  pop();
  lines.forEach((ln, i) => textS(ln, 540, y0 + i * 70, font, '#fff', INK, 14));
}
function tag(t, text, col, t0, typed = true) {
  const n = typed ? Math.floor(clamp((t - t0) * 30, 0, text.length)) : text.length;
  g.font = '500 38px VT, Mitr'; const str = text.slice(0, n) + (typed && (Math.floor(t * 3) % 2) ? '_' : '');
  textS(str, 60, 170, '500 38px VT, Mitr', col, INK, 8, 'left');
}
function wipe(t, tm, half) {
  const d = Math.abs(t - tm); if (d >= half) return;
  const u = 1 - d / half, r = eo(u) * 1500, rot = (t - tm) * 7;
  push(); M = [1, 0, 0, 1, 540, 960];
  poly(ell(0, 0, r, r, 90).map((p, i) => { const k = 1 + .05 * Math.sin(i * 1.7 + BF); return [p[0] * k, p[1] * k]; }), { fill: GL, alpha: .96, lw: 9 });
  for (let a = 0; a < 3; a++) { const pts = []; for (let i = 0; i <= 24; i++) { const rr_ = r * i / 24, an = rot + a * 2.094 + i * .14; pts.push([Math.cos(an) * rr_, Math.sin(an) * rr_]); } poly(pts, { closed: false, thick: Math.max(4, r * .05), fill: GLD, lw: 6 }); }
  poly(ell(0, 0, r * .16, r * .16, 30), { fill: '#e9fff8', lw: 6 });
  pop();
}

// ---------- scenes
const H1 = t => ({ z: K(t, [[0, 1], [4.2, 1.06]], eio), cx: 540, cy: 960 });
function heroBase(t) {
  const m = mouthOf('hero', t, 1);
  return { x: 560, y: 1240, s: 1.75, lid: .3, look: [0, 0], brow: { a: -.05, l: 10, r: 14 }, mouth: { open: m.open, wide: m.wide, curl: .35, skew: .6 }, blink: blinkAt(t, .4), hy: m.open * 5, tilt: .03 };
}
function sceneHome(t, second) {
  const T = second ? t : t, z = second ? K(t, [[23.55, 1.12], [30, 1]], eio) : K(t, [[0, 1], [4.2, 1.06]], eio);
  camera(z, 540, 960); bgHome(t);
  const S = heroBase(t);
  if (!second) {
    const up = seg(t, 2.3, 2.7) * (1 - seg(t, 3.9, 4.2));
    S.hands = { L: [-270, 300], R: KV(t, [[2.2, [270, 300]], [2.7, [190, -40]], [3.9, [190, -40]], [4.2, [270, 300]]]), Ro: { point: up > .5 } };
    S.brow = { a: -.05, l: 10 + 14 * seg(t, 2.0, 2.2) * (1 - seg(t, 3.9, 4.2)), r: 14 };
  } else {
    S.brow = { a: K(t, [[23.55, .1], [28, .1], [29, -.05]]), l: K(t, [[23.55, 4], [25.4, 4], [25.6, 14], [26.8, 14], [27.0, 6], [28, 6], [29, 10]]), r: K(t, [[23.55, 8], [29, 14]]) };   // eases back to the opening pose: the loop closes
    S.look = KV(t, [[24.0, [0, 0]], [25.3, [0, 0]], [25.5, [-.9, -.1]], [26.5, [-.9, -.1]], [26.8, [0, 0]]]);
    S.lid = K(t, [[24, .3], [25.4, .3], [25.6, .55], [27, .3], [28.5, .3]]);
    S.tilt = .03 + .05 * seg(t, 27.5, 28.4) * (1 - seg(t, 29.2, 29.9));
    S.mouth.curl = .35 - .45 * seg(t, 24.1, 24.3) * (1 - seg(t, 26.3, 26.8));
    S.hands = { L: [-270, 300], R: [270, 300] };
  }
  person('hero', S, t);
}

function sceneA(t) {
  const lt = t - TL.A[0], insert = t >= 7.3 && t < 8.0, uf = KV(t, [[4.5, [540, -260]], [5.35, [540, 330]], [5.55, [540, 340]]], eo);
  const aunt = mouthOf('aunt', t, 1);
  if (insert) camera(2.3, 540, 340); else if (t >= 8.0) camera(K(t, [[8.0, 1.25], [10.5, 1.4]], eio), 540, 900); else camera(K(t, [[4.45, 1], [7.3, 1.05]], eio), 540, 980);
  bgMarket(t);
  const hover = Math.sin(t * 3) * 8, coin = t >= 9.55 && t < 10.55;
  ufo(uf[0], uf[1] + hover, .95, t, { beam: { w: 600, len: 1120 }, look: [insert ? Math.sin(t * 12) : 0, 0], flash: insert });
  const S = {
    x: 540, y: 1170, s: 1.6, lid: .52, look: [0, .05], brow: { a: .12, l: 0, r: 4 }, mouth: { open: aunt.open, wide: aunt.wide, curl: -.1 },
    blink: blinkAt(t, .9), hy: aunt.open * 5,
    hands: { L: KV(t, [[8.0, [-250, 240]], [8.6, [-170, 25]], [10.9, [-170, 25]]]), R: [260, 250] },
  };
  S.look = KV(t, [[4.45, [0, 0]], [5.3, [0, -.8]], [5.6, [0, -.8]], [6.4, [0, .05]], [9.5, [0, .05]], [9.9, [0, -.3]], [10.2, [-.6, .7]]]);
  S.brow = { a: .12, l: 4 + 12 * seg(t, 10.0, 10.2) + (t < 5.6 ? 12 * seg(t, 5.0, 5.4) : 0), r: 4 };
  person('aunt', S, t);
  push(); xf(540, 1050, 0, 1);
  fgMarket(t); pop();
  if (coin) {                                                                                                   // the coin drops from the UFO into her palm
    const u = seg(t, 9.55, 10.15), px = lerp(540, 268, eo(u)), py = lerp(420, 1210, ei(u)) - (t > 10.15 ? 6 * Math.abs(Math.sin((t - 10.15) * 14)) * (1 - seg(t, 10.15, 10.5)) : 0);
    poly(ell(px, py, 30, 30, 20), { fill: '#e8c030', sh: '#b8901c' });
  }
  const ty = t - 4.45; if (ty < 1.2) tag(t, 'WORLD 01 // ตลาดนัด', '#5a2a73', 4.55);
}

function sceneB(t) {
  const teen = mouthOf('teen', t, 1.1), lt = t - TL.B[0];
  const shake = t >= 14.6 && t < 15.6 ? [(rnd(Math.floor(t * 24), 3) - .5) * 14, (rnd(Math.floor(t * 24), 4) - .5) * 14] : [0, 0];
  let z = 1, cx = 540, cy = 980;
  if (t >= 14.6 && t < 15.6) { z = 1.7; cy = 820; cx = 660; } else if (t >= 15.6) { z = K(t, [[15.6, 1.1], [16.8, .92]], eio); cy = 900; } else if (t >= 13.4) { z = K(t, [[13.4, 1], [14.5, 1.15]], eio); cy = 960; }
  camera(z, cx + shake[0], cy + shake[1]); bgStream(t);
  const uf = KV(t, [[11.9, [800, -250]], [12.7, [800, 300]], [12.9, [800, 310]], [15.9, [800, 310]], [16.5, [800, 260]]], eo);
  ufo(uf[0], uf[1] + Math.sin(t * 3.2) * 9, .78, t, { beam: t > 12.9 ? { w: 420, len: 1000 } : { w: 240, len: 700 }, look: [-.6, .3] });
  const panic = seg(t, 14.0, 14.6), j = 4 + 8 * panic;
  const phoneUp = seg(t, 13.9, 15.2);
  const S = {
    x: 470, y: 1190, s: 1.65, lid: K(t, [[11, .1], [14.0, .1], [14.6, -.1]]), look: [.25, 0], brow: { a: -.3 * (1 - panic), l: 6 + 22 * panic, r: 0 }, mouth: { open: teen.open, wide: teen.wide, curl: .6 * (1 - panic) - .3 * panic },
    blink: blinkAt(t, .2), hy: teen.open * 6, tilt: -.05 - .05 * panic, jx: panic > 0 && t < 15.7 ? (rnd(Math.floor(t * 12), 5) - .5) * j : 0, jy: panic > 0 && t < 15.7 ? (rnd(Math.floor(t * 12), 6) - .5) * j : 0,
    hands: { L: [-290, 260], R: KV(t, [[11.8, [235, -40]], [13.9, [235, -40]], [14.6, [255, -170]], [15.0, [255, -170]], [15.5, [240, 120]]]), Ro: { thumb: true } },
  };
  S.look = KV(t, [[10.9, [.2, 0]], [12.3, [.2, 0]], [12.9, [.6, -.8]], [14.0, [.6, -.8]], [14.6, [.4, -.9]]]);
  person('teen', S, t);
  fgStream(t);
  // the phone (follows her hand; lifted by the beam)
  const hp = KV(t, [[11.8, [235, -40]], [13.9, [235, -40]], [14.6, [255, -170]], [15.0, [255, -170]]]);
  const hx = S.x + S.jx + hp[0] * S.s, hy = S.y + S.jy + (hp[1] - 80) * S.s, fl = ei(seg(t, 15.0, 16.3));
  push(); xf(lerp(hx, 800, fl), lerp(hy, 380, fl), -.1 + phoneUp * .25 + fl * 6.5, lerp(1.1, .25, fl));
  poly(rr(-62, -120, 62, 120, 16), { fill: '#241a34', sh: '#14102a' }); poly(rr(-50, -104, 50, 100, 8), { fill: '#6f4aa8' });
  poly(ell(0, 0, 18, 18, 14), { fill: '#e8244a', lw: 4 }); pop();
  // chat overlay (screen space)
  push(); M = [1, 0, 0, 1, 0, 0];
  const chat = [[12.0, 'ฟ้า: มาแล้วๆ'], [12.6, 'บอย: จริงเหรอ'], [13.4, 'UFO: กดติดตามแล้ว']];
  chat.forEach(([t0, s], i) => { if (t > t0 && t < 16.5) { const u = back(seg(t, t0, t0 + .25), .5); push(); xf(670, 520 + i * 72, 0, u, u); poly(rr(0, -28, 340, 28, 26), { fill: i === 2 ? '#fff3c4' : '#ffffff', lw: 5 }); const [tx, ty] = toS(22, 0); textS(s, tx, ty, '500 28px Mitr', INK, null, 0, 'left'); pop(); } });
  poly(rr(40, 250, 270, 310, 28), { fill: '#e8244a', lw: 5 }); textS('LIVE  ผู้ชม ' + (t > 13.4 ? 4 : 3), 155, 280, '500 28px Mitr', '#fff', null); pop();
  if (t - TL.B[0] < 1.3) tag(t, 'WORLD 02 // ห้องไลฟ์', '#ffd23f', TL.B[0] + .1);
}

function sceneC(t) {
  const m = mouthOf('uncle', t, .9), c = TL.C[0];
  const z = K(t, [[c, 1], [23.5, 1.22]], eio);
  camera(z, K(t, [[c, 560], [23.5, 580]], eio), 980); bgShop(t);
  const slurp = (t > 17.4 && t < 17.9) || (t > 21.3 && t < 21.7) || (t > 22.9 && t < 23.3);
  const S = {
    x: 400, y: 1330, s: 1.6, lid: .55, look: [.05, .3], brow: { a: .1, l: 2, r: 2 }, mouth: { open: m.open, wide: m.wide, curl: -.15 },
    blink: blinkAt(t, 1.3), hy: 26 + m.open * 5, hands: { L: [-290, 330], R: KV(t, [[c, [270, 280]], [17.2, [270, 280]], [17.5, [190, 40]], [17.9, [190, 40]], [18.1, [270, 280]], [21.2, [270, 280]], [21.4, [190, 40]], [21.7, [190, 40]], [21.9, [270, 280]], [22.8, [270, 280]], [23.0, [190, 40]], [23.3, [190, 40]]]) },
  };
  if (slurp) S.mouth = { open: .15, wide: .1, curl: -.1 };
  S.look = KV(t, [[c, [0, .35]], [18.1, [0, .35]], [20.8, [-.1, .35]], [21.0, [.05, .35]]]);
  person('uncle', S, t);
  if (slurp) { const hx = 400 + 190 * 1.6, wob = Math.sin(t * 30) * 4; poly(cr([[430 + 60, 1402], [hx - 40, 1290 + wob], [hx + 10, 1230], [hx - 10, 1150], [400 + 40, 1160]], false, 8), { closed: false, thick: 9, fill: '#e8c860', lw: 4 }); }
  fgShop(t, slurp);
  if (t - c < 1.3) tag(t, 'WORLD 03 // ร้านก๋วยเตี๋ยว', '#8b6b4a', c + .1);
}

function render(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); SH = 0; BF = Math.floor(t * 12) % 3; stack.length = 0;
  const w = TL.wipe;
  if (t < w[0]) sceneHome(t, false); else if (t < w[1]) sceneA(t); else if (t < w[2]) sceneB(t); else if (t < TL.home2) sceneC(t); else sceneHome(t, true);
  push(); M = [1, 0, 0, 1, 0, 0];
  if (t < w[0] || t >= TL.home2) tag(t, 'Q: ถ้าเจอ UFO คุณจะทำยังไง?', '#9fd0ff', 0, false);
  pop();
  w.forEach(tm => wipe(t, tm, TL.half));
  subtitle(t);
}
window.render = render;
