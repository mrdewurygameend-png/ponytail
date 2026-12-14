// ไข่ดาว 1 นาที: a Brick Toy gag film. render(t) is deterministic; characters and effects step at 12 fps, camera on ones.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clamp, seg, eio, eo, ss, lerp, hash } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, mesh, roundGeo, brickGeo, plastic } from './bricks.js';

const W = innerWidth, H = innerHeight;
const DUR = 30;
const step12 = t => Math.floor(t * 12) / 12;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, .3, 2000);
scene.add(camera);

// —— set: real walnut table in hard noon sun, green baseplate, brick dining table ——
const PH = '/core/assets/polyhaven/';
const hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr;
scene.backgroundBlurriness = .6; scene.backgroundIntensity = .55; scene.environmentIntensity = .5;
const tl = new THREE.TextureLoader(), tex = (f, srgb) => { const t = tl.load(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const wood = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg') }));
wood.rotation.x = -Math.PI / 2; wood.position.y = -.31; wood.receiveShadow = true; scene.add(wood);
const sun = new THREE.DirectionalLight('#fff3df', 4.2); sun.position.set(-30, 60, 35); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 160 }); scene.add(sun);
scene.add(new THREE.HemisphereLight('#dfeaff', '#8a6a48', .5));
const base = new THREE.Mesh(brickGeo(32, 24, .3), new THREE.MeshPhysicalMaterial({ color: '#4f9e3a', roughness: .55, clearcoat: .12 }));
base.position.y = -.3; base.receiveShadow = base.castShadow = true; scene.add(base);
const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };

// table: 4 legs of 3 bricks + tan top plate; top at Y0
const Y0 = 3 * BRICK + PLATE;
for (const [x, z] of [[-5.5, -3.5], [5.5, -3.5], [-5.5, 3.5], [5.5, 3.5]]) for (let i = 0; i < 3; i++) add(brick(1, 1, COL.tan), x, i * BRICK, z);
add(plate(12, 8, COL.tan), 0, 3 * BRICK, 0);

// burner + pan
const PAN = new THREE.Vector3(0, Y0 + BRICK, -1);
add(brick(4, 4, COL.dgray), 0, Y0, -1);
const panMat = plastic(COL.black);
const pan = new THREE.Group(); pan.position.copy(PAN); scene.add(pan);
const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.3, .9, 48, 1, true), panMat); wall.material = wall.material.clone(); wall.material.side = THREE.DoubleSide; wall.position.y = .45;
const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .12, 48), panMat); floor.position.y = .06;
const handle = brick(4, 1, COL.black, { h: PLATE }); handle.position.set(4.3, .5, 0);
const oilMat = new THREE.MeshPhysicalMaterial({ color: '#e7b030', roughness: .05, clearcoat: 1, metalness: .1 });
const oil = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, .08, 48), oilMat); oil.position.y = .2;
pan.add(wall, floor, handle, oil); pan.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
const OIL_Y = PAN.y + .24;
// flames: translucent orange/yellow round plates around the burner ring
const flames = [...Array(14)].map((_, i) => { const m = mesh(roundGeo(.5, PLATE), i % 2 ? '#ff8a1a' : '#ffd23a'); m.material = new THREE.MeshStandardMaterial({ color: m.material.color, emissive: m.material.color, emissiveIntensity: .7 }); m.userData.a = i / 14 * Math.PI * 2; scene.add(m); return m; });

// egg: white made of round plates, yolk round brick; colours cook over time
const eggW = new THREE.MeshPhysicalMaterial({ color: '#fbfbf6', roughness: .3, clearcoat: .8 });
const eggY = new THREE.MeshPhysicalMaterial({ color: '#ffb414', roughness: .25, clearcoat: .9 });
const egg = new THREE.Group(); scene.add(egg);
for (const [x, z, r] of [[0, 0, 1.0], [.7, .3, .7], [-.6, .4, .7], [.1, -.7, .7], [-.3, -.4, .6]]) { const m = new THREE.Mesh(roundGeo(r, .2), eggW); m.position.set(x, 0, z); egg.add(m); }
const yolk = new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), eggY); yolk.position.y = .18; egg.add(yolk);
egg.traverse(o => { if (o.isMesh) o.castShadow = true; });
const cW = [new THREE.Color('#fbfbf6'), new THREE.Color('#e9c27a'), new THREE.Color('#6b3d1c'), new THREE.Color('#1a1210')];
const cY = [new THREE.Color('#ffb414'), new THREE.Color('#d98a10'), new THREE.Color('#5a2e10'), new THREE.Color('#151010')];
const cook = (arr, k) => { const i = Math.min(2, Math.floor(k * 3)), f = k * 3 - i; return arr[i].clone().lerp(arr[i + 1], clamp(f)); };

// plate of red chillies + spicy fried chicken
add(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.6, .25, 40), plastic(COL.white)), 4, Y0 + .12, 1.5);
for (let i = 0; i < 4; i++) { const c = mesh(roundGeo(.7, BRICK * .7), '#8a4a1c'); add(c, 4 + Math.cos(i * 1.7) * .8, Y0 + .25, 1.5 + Math.sin(i * 1.7) * .8); const s = mesh(roundGeo(.6, .12), '#d4280c'); add(s, c.position.x, c.position.y + BRICK * .7, c.position.z); }
for (let i = 0; i < 5; i++) { const ch = brick(2, 1, COL.red, { h: PLATE, tile: true }); add(ch, 3.4 + i * .35, Y0 + .3 + BRICK * .7, 2.6 - i * .2, i * .9).scale.set(.6, 1, .35); }

// —— the office guy: legs, white shirt, blue apron, red tie, yellow head, black hair, glasses ——
const guy = new THREE.Group(); guy.position.set(0, 0, -5.6); scene.add(guy);
const HIP = 2 * BRICK + PLATE, SH = HIP + 2 * BRICK + PLATE;
for (const x of [-.75, .75]) { for (let i = 0; i < 2; i++) { const b = brick(1, 2, '#3b4250'); b.position.set(x, PLATE + i * BRICK, 0); guy.add(b); } const f = plate(1, 2, COL.black); f.position.set(x, 0, .3); guy.add(f); }
const body = new THREE.Group(); guy.add(body);
const hipP = plate(3, 2, '#3b4250'); hipP.position.y = HIP - PLATE; body.add(hipP);
for (let i = 0; i < 2; i++) { const b = brick(3, 2, COL.white); b.position.y = HIP + i * BRICK; body.add(b); }
const apronM = plastic(COL.azure);
const apron = new THREE.Mesh(new THREE.BoxGeometry(2.7, 4.2, .2), apronM); apron.position.set(0, HIP + .1, 1.08); body.add(apron);
const pocket = new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, .1), plastic('#2a8fa0')); pocket.position.set(0, HIP - .4, 1.22); body.add(pocket);
const tie = new THREE.Mesh(new THREE.BoxGeometry(.4, .8, .1), plastic(COL.red)); tie.position.set(0, SH - .5, 1.1); body.add(tie);
const collar = plate(3, 2, COL.white); collar.position.y = SH - PLATE; body.add(collar);
const mkArm = x => { const g = new THREE.Group(); g.position.set(x, SH - .3, 0); body.add(g); for (let i = 0; i < 3; i++) { const b = mesh(roundGeo(.5, BRICK * .85), COL.white); b.position.y = -3.3 + i * BRICK * .85; g.add(b); } const h = mesh(roundGeo(.45, .5), COL.yellow); h.position.y = -3.8; g.add(h); return g; };
const armL = mkArm(-1.95), armR = mkArm(1.95);
// spatula in the right hand
const spat = new THREE.Group(); spat.position.set(0, -3.6, .2); armR.add(spat);
const sh = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 2.6, 10), plastic(COL.black)); sh.rotation.x = Math.PI / 2; sh.position.z = 1.2; spat.add(sh);
const sb = plate(2, 1, COL.lgray, { tile: true }); sb.position.set(0, -.2, 2.7); sb.rotation.y = Math.PI / 2; spat.add(sb);
// head
const head = new THREE.Group(); head.position.y = SH; body.add(head);
head.add(mesh(brickGeo(3, 3, 3.1), COL.yellow));
const hair = plate(3, 3, COL.black); hair.position.y = 3.1; head.add(hair);
const fringe = brick(3, 1, COL.black, { h: PLATE * 2 }); fringe.position.set(0, 2.7, 1.1); fringe.rotation.z = -.12; head.add(fringe);
const faceCv = {}, faceMat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false });
const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.6), faceMat); face.position.set(0, 1.35, 1.52); head.add(face);
const glassM = new THREE.MeshPhysicalMaterial({ color: '#111', roughness: .2, clearcoat: 1 });
const lens = new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: .18, roughness: .02, clearcoat: 1 });
const EYE = [[-.62, 1.55], [.62, 1.55]];
const glints = [];
for (const [x, y] of EYE) {
  const r = new THREE.Mesh(new THREE.TorusGeometry(.52, .09, 10, 32), glassM); r.position.set(x, y, 1.62); head.add(r);
  const l = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), lens); l.position.set(x, y, 1.6); head.add(l);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(.34, .1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, toneMapped: false })); g.position.set(x - .1, y + .2, 1.64); g.rotation.z = .6; head.add(g); glints.push(g);
}
const bridge = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .08), glassM); bridge.position.set(0, 1.6, 1.62); head.add(bridge);
for (const s of [-1, 1]) { const tm = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1.6), glassM); tm.position.set(s * 1.14, 1.62, .8); head.add(tm); }
const oilDot = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), new THREE.MeshBasicMaterial({ color: '#f0b42a', toneMapped: false })); oilDot.position.set(.75, 1.45, 1.66); head.add(oilDot);
const sweat = [[1.55, 2.3], [-1.55, 2.0], [1.6, 1.2]].map(([x, y]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', roughness: 0, clearcoat: 1 })); s.scale.set(1, 1.5, .7); s.position.set(x, y, 1); head.add(s); return s; });
// pot lid (hidden on the table until he grabs it)
const lid = new THREE.Group(); scene.add(lid);
const lidD = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, .2, 40), plastic(COL.lgray)); lid.add(lidD);
const knob = mesh(roundGeo(.5, .5), COL.black); knob.position.y = .1; lid.add(knob);
guy.traverse(o => { if (o.isMesh && o !== face) o.castShadow = o.receiveShadow = true; });

// face textures: expression × look, drawn once and cached
function faceTex(expr, look = 0, talk = 0) {
  const k = `${expr}${look}${talk}`; if (faceCv[k]) return faceCv[k];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.lineCap = 'round'; x.strokeStyle = '#1b1b1b'; x.fillStyle = '#1b1b1b';
  const ex = [128 - 57, 128 + 57], ey = 112;
  for (const [i, cx] of ex.entries()) {
    if (expr === 'twitch' && i === 1) { x.lineWidth = 7; x.beginPath(); x.moveTo(cx - 20, ey - 6); x.lineTo(cx + 18, ey + 2); x.stroke(); continue; }
    const r = expr === 'panic' ? 24 : 19;
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, ey, r, 0, 7); x.fill();
    x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(cx + look * 8, ey + (expr === 'panic' ? 0 : 3), expr === 'panic' ? 6 : 9, 0, 7); x.fill();
    if (expr === 'smug' || expr === 'deadpan' || expr === 'twitch') { x.fillStyle = '#f2cd37'; x.fillRect(cx - 26, ey - 28, 52, 26); x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 21, ey - 2); x.lineTo(cx + 21, ey - 2); x.stroke(); }
    // brows
    x.lineWidth = 8; x.beginPath();
    const up = expr === 'panic' ? -22 : (expr === 'smug' && i === 1) || expr === 'smug2' && i === 0 ? -16 : 0;
    x.moveTo(cx - 20, ey - 36 + up + (expr === 'panic' ? (i ? -6 : 6) * 0 : 0)); x.lineTo(cx + 20, ey - 36 + up - (expr === 'panic' ? 4 : 0)); x.stroke();
  }
  x.lineWidth = 7; x.beginPath();
  if (expr === 'smug') { x.moveTo(98, 196); x.quadraticCurveTo(140, 206, 168, 184); }
  else if (expr === 'panic') { x.ellipse(128, 196, 10, 16, 0, 0, 7); }
  else if (expr === 'twitch') { x.moveTo(100, 196); x.lineTo(115, 190); x.lineTo(130, 198); x.lineTo(145, 190); x.lineTo(160, 196); }
  else { x.moveTo(104, 194); x.lineTo(156, 194); }
  x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (faceCv[k] = t);
}

// smoke: grey round bricks rising off the pan, stepped at 12 fps
const SMOKE = 110, smokeMats = [plastic('#e6e6e2'), plastic(COL.lgray), plastic(COL.dgray)];
const smoke = [...Array(SMOKE)].map((_, i) => { const m = new THREE.Mesh(roundGeo(i % 3 ? .5 : 1, BRICK), smokeMats[i % 3]); m.castShadow = true; scene.add(m); return m; });
// oil droplets for splashes and spits
const drops = [...Array(16)].map(() => { const m = new THREE.Mesh(roundGeo(.5, PLATE), oilMat); m.scale.setScalar(.35); scene.add(m); return m; });
const bubbles = [...Array(24)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#fff3c0', roughness: .05, clearcoat: 1 })); scene.add(m); return m; });

// loop wipe: a red brick swept across the lens
const wipe = brick(4, 2, COL.red); camera.add(wipe); wipe.rotation.set(Math.PI / 2 - .25, 0, .15);

// —— timing ——
const SPIT = [11.0, 12.3, 13.4, 14.6, 15.6];
const FACE_P = () => new THREE.Vector3(0, SH + 1.5, -5.6 + 1.6);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = {
  a0: V(1.6, 15.5, 6.5), a1: V(.6, 11.2, 2.2), aL: V(0, OIL_Y, -1),
  b0: V(0, 9.2, 13.5), bL: V(0, 6.9, -3.6),
  c1: V(4, 6, 44), cL: V(0, 10, -3),
};

function cam(t) {
  let pos, look, fov = 32;
  if (t < 6.2) { const k = ss(seg(t, 0, 6.2)); pos = P.a0.clone().lerp(P.a1, k); look = P.aL; }
  else if (t < 8.6) { const k = eo(seg(t, 6.2, 6.95)); pos = P.a1.clone().lerp(P.b0, k); look = P.aL.clone().lerp(P.bL, k); pos.x += Math.sin(t * .7) * .1; }
  else if (t < 16.6) {   // orbit left around the pan→face midpoint, from the side of the pan to the front
    const k = eio(seg(t, 8.6, 16.4)), C = V(0, 6.6, -3), az = lerp(-1.45, .18, k), r = lerp(13.6, 9.5, k);
    pos = V(C.x + Math.sin(az) * r, lerp(6.6, 8.6, k), C.z + Math.cos(az) * r); look = C.clone().lerp(FACE_P(), k * .7);
    if (t < 8.9) { const w = eo(seg(t, 8.6, 8.9)); pos = P.b0.clone().lerp(pos, w); look = P.bL.clone().lerp(look, w); }
  } else if (t < 19.2) {   // punch zoom on the face
    const C = V(0, 6.6, -3), az = .18, r = 9.5; pos = V(Math.sin(az) * r, 8.6, C.z + Math.cos(az) * r);
    look = C.clone().lerp(FACE_P(), .7).lerp(FACE_P(), eo(seg(t, 16.6, 16.85)));
    fov = lerp(32, 13, eo(seg(t, 16.6, 16.85)));
  } else {   // smooth zoom out + crane down to a low wide: the scale reveal
    // zoom out to a medium for the panic + lid gag, then crane down and back to the low wide
    const C = V(0, 6.6, -3), s = V(Math.sin(.18) * 9.5, 8.6, C.z + Math.cos(.18) * 9.5), k1 = eio(seg(t, 19.4, 22.2)), k2 = eio(seg(t, 25.8, 28.2));
    const mid = V(-1.5, 9.5, 14), midL = V(0, 6.8, -4);
    pos = s.lerp(mid, k1).lerp(P.c1, k2); look = FACE_P().lerp(midL, k1).lerp(P.cL, k2); fov = lerp(lerp(13, 32, k1), 30, k2);
  }
  // impact shake on each spit hit
  for (const s of SPIT) { const a = t - s - .25; if (a > 0 && a < .3) { const e = (1 - a / .3) * .12; pos.x += Math.sin(a * 90) * e; pos.y += Math.cos(a * 70) * e; } }
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
}

function act(t) {
  const ts = step12(t);
  // body: smug lean back in A, stiff in B, recoil in C
  let lean = 0, nod = 0, look = 0, tilt = 0;
  let expr = 'deadpan';
  if (ts < 6.9) expr = 'smug';
  else if (ts < 8.6) { expr = Math.floor(ts * 4) % 2 ? 'smug' : 'smug2'; lean = -.08; tilt = .1; }
  else if (ts < 16.8) expr = 'deadpan';
  else if (ts < 19.2) expr = [17.0, 17.5, 18.0].some(s => ts >= s && ts < s + .25) ? 'twitch' : 'deadpan';
  else if (ts < 22.4) expr = 'deadpan';
  else { expr = 'panic'; look = ts > 25.6 && ts < 27.6 ? (Math.floor((ts - 25.6) * 2) % 2 ? 1 : -1) : 0; }
  for (const s of SPIT) { const a = ts - s - .25; if (a >= 0 && a < .25) { nod = -.12; tilt = (s * 7 % 2 ? 1 : -1) * .1; } }
  if (ts >= 19.2 && ts < 22.4) lean = -.03 - .03 * Math.floor(ts * 3 % 2);   // coughing shakes
  if (ts >= 22.4) lean = -.18 * eo(seg(ts, 22.4, 22.7));
  if (ts < 16.6 && ts >= 8.6) lean = .12 * ss(seg(ts, 8.6, 10));   // leans in over the pan, poker face
  if (ts >= 16.6 && ts < 19.2) lean = .12;
  body.rotation.x = lean; head.rotation.set(nod, 0, tilt);
  faceMat.map = faceTex(expr === 'smug2' ? 'smug2' : expr, look); faceMat.needsUpdate = true;
  // right arm: spatula; thumbs-up flourish at 7.2
  const up = ss(seg(ts, 6.9, 7.3)) * (1 - ss(seg(ts, 8.3, 8.6)));
  armR.rotation.set(-.85 - up * 1.4, 0, .25 + up * .2);
  // left arm: reaches for the lid at 23.2, holds it in front of the face
  const grab = eo(seg(ts, 23.2, 23.6)), wind = seg(ts, 22.8, 23.2) * (1 - grab);
  armL.rotation.set(lerp(-.15, -2.05, grab) + wind * .4, 0, lerp(-.1, .55, grab));
  const rest = V(-4.6, Y0 + .1, 1.5), held = V(-.15, SH - .75, -5.6 + 2.7);
  const hp = rest.clone().lerp(held, grab); hp.y += Math.sin(grab * Math.PI) * 2;
  if (grab >= 1) hp.y += Math.sin(ts * 9) * .04;
  lid.position.copy(hp); lid.rotation.set(lerp(0, Math.PI / 2 - .12, grab), 0, 0);
  // sweat, oil on the glasses, glint
  sweat.forEach((s, i) => { s.visible = ts > 11.6 + i * 1.6; s.position.y = [2.3, 2.0, 1.2][i] - (s.visible ? ((ts * 1.3 + i * .4) % 1) * .3 : 0); });
  oilDot.visible = ts > SPIT[4] + .25;
  const gl = seg(t, 7.0, 7.15) * (1 - seg(t, 7.3, 7.5));
  glints.forEach(g => { g.material.opacity = gl; g.visible = gl > 0; });
}

function fx(t) {
  const ts = step12(t);
  const heat = seg(t, 0, 19) * .6 + seg(t, 19, 26) * .4;
  // flames flicker; tall in the last section
  flames.forEach((f, i) => { const a = f.userData.a, j = hash(i * 13 + Math.floor(ts * 12)); f.position.set(Math.cos(a) * 2.45, Y0 + BRICK - .35 + j * .1, -1 + Math.sin(a) * 2.45); f.scale.set(.8, 1 + heat * 1.1 * j, .8); });
  // egg drop at 1.0, lands at 1.25
  const d = seg(ts, .9, 1.25), land = 1 - (1 - d) * (1 - d);
  egg.visible = t > .85; egg.position.set(.2, lerp(OIL_Y + 9, OIL_Y, land), -1.1); egg.rotation.y = .4;
  const sq = Math.max(0, 1 - (ts - 1.25) * 4) * (d >= 1 ? 1 : 0); egg.scale.set(1 + sq * .25, 1 - sq * .4, 1 + sq * .25);
  const kc = clamp(seg(t, 2, 24) ** 1.6 * .98 + seg(t, 24, 27) * .02);
  eggW.color.copy(cook(cW, kc)); eggY.color.copy(cook(cY, kc));
  // oil darkens
  oilMat.color.set('#e7b030').lerp(new THREE.Color('#5a3410'), seg(t, 14, 26));
  // bubbles
  const nb = Math.floor(4 + heat * 20);
  bubbles.forEach((b, i) => { b.visible = i < nb && t > .4; const k = Math.floor(ts * 6 + i * 3); const a = hash(i * 7 + k) * 6.28, r = 2.1 * Math.sqrt(hash(i * 3 + k * 5)); b.position.set(Math.cos(a) * r, OIL_Y + .03, -1 + Math.sin(a) * r); b.scale.setScalar(.5 + hash(k + i) * .9); });
  // drops: splash at 1.25, spits in B, then random spatter
  drops.forEach((m, i) => {
    let s, a, tgt, dur = .3;
    if (i < 6) { s = 1.25; a = i / 6 * 6.28; tgt = V(Math.cos(a) * 3.2, OIL_Y + 2.2, -1 + Math.sin(a) * 3.2); dur = .4; }
    else if (i < 11) { s = SPIT[i - 6]; tgt = V((i % 2 ? .5 : -.4), SH + 1.4, -5.6 + 1.7); dur = .25; }
    else { s = 19.5 + (i - 11) * 1.1; a = i * 2.3; tgt = V(Math.cos(a) * 6, OIL_Y + 3, -1 + Math.sin(a) * 6); dur = .45; }
    const k = (ts - s) / dur; m.visible = k > 0 && k < 1;
    if (m.visible) { const p0 = V(.2, OIL_Y, -1.1); m.position.copy(p0.lerp(tgt, k)); m.position.y += Math.sin(k * Math.PI) * 1.6; }
  });
  // smoke: birth times get denser; spreads sideways and up, more and darker over time
  smoke.forEach((m, i) => {
    const b = 9 + Math.pow(i / SMOKE, .6) * 14 + hash(i) * .4, age = ts - b;
    m.visible = age > 0; if (!m.visible) return;
    const side = hash(i * 3.1) < .5 ? -1 : 1, spread = 1.5 + hash(i * 5.7) * 5;
    const rise = Math.min(age, 8) * (1.4 + hash(i * 1.3)) + Math.max(0, age - 8) * .25;
    m.position.set(side * (1.2 + Math.min(spread, age * 1.4)) + Math.sin(age * 1.3 + i) * .4, OIL_Y + .4 + rise, -1 + (hash(i * 9.1) - .3) * 5);
    m.rotation.y = i; m.scale.setScalar(Math.min(t < 19.2 ? .8 : 2.2, .3 + age * .35) * (.8 + hash(i * 2.2) * .5));
    m.material = smokeMats[i % 3 === 2 && t > 20 ? 2 : i % 2];
  });
  // loop wipe: covers the lens at 30 and at 0
  const inK = eo(seg(t, 29.3, 30)), outK = ei2(seg(t, 0, .45));
  const wx = t > 15 ? lerp(9, 0, inK) : lerp(0, -9, outK);
  wipe.position.set(wx, 0, -2.2); wipe.visible = Math.abs(wx) < 8.9;
}
const ei2 = k => k * k;

// —— stamp tiles: 10 วิ / 30 วิ / 1 นาที ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const STAMPS = [[.4, 8.6, '10 วิ'], [8.6, 19.2, '30 วิ'], [19.2, 29.3, '1 นาที']];
const SC = H / 1080;
function stampBox(text) { g.font = `700 ${84 * SC}px Thai`; const w = g.measureText(text).width + 90 * SC; return [60 * SC, 60 * SC, w, 130 * SC]; }
function drawStamp(t) {
  g.clearRect(0, 0, W, H);
  for (const [a, b, text] of STAMPS) {
    if (t < a || t >= b) continue;
    const k = step12(t) - a, pop = k < .17 ? 1.35 : k < .25 ? .92 : 1, out = b - t < .2 ? (b - t) / .2 : 1;
    const [x, y, w, h] = stampBox(text);
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(pop * out, pop * out); g.rotate(-.04);
    g.fillStyle = 'rgba(0,0,0,.35)'; rr(-w / 2 + 8 * SC, -h / 2 + 10 * SC, w, h, 22 * SC); g.fill();
    g.fillStyle = '#f2cd37'; rr(-w / 2, -h / 2, w, h, 22 * SC); g.fill();
    g.fillStyle = '#e0b522'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(-w / 2 + (i + .5) * w / 3, -h / 2 - 6 * SC, 26 * SC, 9 * SC, 0, 0, 7); g.fill(); }
    g.fillStyle = '#1b2a34'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 6 * SC);
    g.restore();
  }
}
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// —— events for the mixer ——
const EV = [
  { t: .02, type: 'wipeout' }, { t: .4, type: 'stamp' }, { t: 1.25, type: 'plop' }, { t: 6.2, type: 'slideup' }, { t: 7.05, type: 'ting' },
  { t: 7.2, type: 'boing', v: .6 }, { t: 7.6, type: 'boing', v: .6 }, { t: 8.6, type: 'stamp' }, { t: 8.6, type: 'whoosh' },
  ...SPIT.flatMap(s => [{ t: s, type: 'pew' }, { t: s + .25, type: 'hit' }]),
  { t: 16.6, type: 'scratch' }, ...[17.0, 17.5, 18.0].map(t => ({ t, type: 'twitch' })),
  { t: 19.2, type: 'stamp' }, { t: 19.3, type: 'whoosh' }, { t: 22.4, type: 'slidedown' }, { t: 23.6, type: 'clang' },
  ...[24.2, 24.5, 24.8, 25.1, 25.4].map(t => ({ t, type: 'beep' })), { t: 26.2, type: 'trombone' }, { t: 28.2, type: 'crickets' },
  { t: 29.3, type: 'wipein' }, { t: 29.95, type: 'click' },
];
window.EV = EV; window.DUR = DUR;
window.TEXTS = t => STAMPS.filter(([a, b]) => t >= a + .25 && t < b - .2).map(([a, , text]) => { const [x, y, w, h] = stampBox(text); return { id: 'stamp' + a, text, x0: x, y0: y, x1: x + w, y1: y + h }; });
window.render = t => { t = clamp(t, 0, DUR - 1e-4); cam(t); act(t); fx(t); renderer.render(scene, camera); drawStamp(t); };
await document.fonts.load(`700 80px Thai`);
faceTex('smug'); faceTex('smug2'); faceTex('deadpan'); faceTex('twitch'); faceTex('panic', -1); faceTex('panic', 0); faceTex('panic', 1);
window.render(0);
window.READY = true;
