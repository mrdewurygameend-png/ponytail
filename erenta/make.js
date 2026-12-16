// Builds every pose x expression of Erenta from erenta.svg into variants/.
// Usage: node make.js
const fs = require('fs');
const path = require('path');

const SKIN = 'fill="#ffe0c4"';
const eye = (x, y) =>
  `<ellipse cx="${x}" cy="${y}" rx="21" ry="29" fill="#1a1420" stroke="none"/>` +
  `<circle cx="${x + 8}" cy="${y - 12}" r="8" fill="#fff" stroke="none"/><circle cx="${x - 7}" cy="${y + 13}" r="3.5" fill="#fff" stroke="none"/>`;
const brows = (l, r) => `<path d="${l}" stroke-width="10"/><path d="${r}" stroke-width="10"/>`;
const drop = (x, y) => `<path d="M${x},${y} Q${x - 13},${y + 25} ${x},${y + 36} Q${x + 13},${y + 25} ${x},${y}Z" fill="#8fe3ff" stroke-width="4"/>`;

const EXPR = {
  normal: [eye(474, 660), eye(606, 660),
    brows('M428,582 Q466,566 504,578', 'M576,578 Q614,566 652,582'),
    '<path d="M495,768 Q545,800 595,766"/>'],
  happy: ['<path d="M452,670 Q474,638 496,670"/><path d="M584,670 Q606,638 628,670"/>',
    brows('M428,572 Q466,552 504,566', 'M576,566 Q614,552 652,572'),
    '<path d="M488,760 Q545,835 602,760Z" fill="#5a1f2a"/>',
    '<path d="M500,764 L590,764 L584,775 L506,775Z" fill="#fff" stroke="none"/>',
    '<path d="M518,800 Q545,782 572,800 Q545,815 518,800Z" fill="#ff7d8f" stroke="none"/>'],
  surprised: ['<circle cx="474" cy="660" r="25" fill="#fff"/><circle cx="474" cy="662" r="9" fill="#1a1420" stroke="none"/>',
    '<circle cx="606" cy="660" r="25" fill="#fff"/><circle cx="606" cy="662" r="9" fill="#1a1420" stroke="none"/>',
    brows('M430,566 Q466,544 502,558', 'M578,558 Q614,544 650,566'),
    '<ellipse cx="545" cy="788" rx="18" ry="25" fill="#5a1f2a"/>',
    '<path d="M760,425 L800,395 M778,465 L828,455 M738,388 L752,348"/>'],
  angry: [eye(474, 668), eye(606, 668),
    `<path d="M440,628 L506,650 L506,620 L440,620Z" ${SKIN} stroke="none"/><path d="M574,650 L640,628 L640,620 L574,620Z" ${SKIN} stroke="none"/>`,
    brows('M432,598 L508,640', 'M572,640 L648,598'),
    '<path d="M508,772 Q545,762 582,772 L582,795 Q545,788 508,795Z" fill="#fff"/><path d="M508,784 L582,784" stroke-width="4"/>',
    '<path d="M680,450 Q692,462 680,474 M712,450 Q700,462 712,474 M684,446 Q696,458 708,446 M684,478 Q696,466 708,478" stroke="#ff4d5e" stroke-width="7"/>'],
  sad: [eye(474, 664), eye(606, 664),
    brows('M430,592 Q470,588 504,568', 'M576,568 Q610,588 650,592'),
    '<path d="M505,792 Q545,764 585,792"/>',
    drop(452, 728)],
  bored: ['<path d="M453,660 A21,24 0 0,0 495,660Z" fill="#1a1420"/><path d="M446,660 L502,660"/>',
    '<path d="M585,660 A21,24 0 0,0 627,660Z" fill="#1a1420"/><path d="M578,660 L634,660"/>',
    brows('M430,592 L504,590', 'M576,590 L650,592'),
    '<path d="M515,782 L580,776"/>',
    drop(700, 585)],
};

const STAND = { armL: 'M335,915 C250,975 215,1200 235,1425 L322,1425 C322,1250 342,1100 372,1000Z', handL: [278, 1452],
  armR: 'M745,915 C830,975 865,1200 845,1425 L758,1425 C758,1250 738,1100 708,1000Z', handR: [802, 1452] };
const UP_R = { armR: 'M740,902 C800,890 860,810 885,735 L955,760 C930,870 860,985 735,1000 C700,985 690,925 740,902Z', handR: [918, 712], top: ['armR'] };
const UP_L = { armL: 'M340,902 C280,890 220,810 195,735 L125,760 C150,870 220,985 345,1000 C380,985 390,925 340,902Z', handL: [162, 712], top: ['armL'] };
const POSE = {
  stand: { ...STAND, fx: '' },
  wave: { ...STAND, ...UP_R, fx: '<path d="M968,640 Q993,680 973,725 M998,615 Q1030,680 1003,750"/>' },
  point: { ...STAND, armL: 'M335,915 C270,925 200,935 135,940 L140,1020 C215,1020 290,1015 372,1005Z', handL: [115, 980],
    fx: '<path d="M82,963 L32,960 Q18,976 32,992 L82,994Z" fill="#f6c49e" stroke="none"/><path d="M82,963 L32,960 Q18,976 32,992 L82,994"/>' },
  cheer: { ...STAND, ...UP_L, ...UP_R, top: ['armL', 'armR'], fx: '<path d="M118,640 L102,608 M162,628 L162,594 M206,640 L222,608 M874,640 L858,608 M918,628 L918,594 M962,640 L978,608"/>' },
};

// Composes one pose + expression into the base SVG. Self-contained: it is also embedded in Erenta.html.
function build(base, p, e) {
  const ARM_FILL = { armL: 'url(#hoodie)', armR: '#17181e' };
  const swap = (svg, tag, body) => {
    const re = new RegExp(`<!--${tag}-->[\\s\\S]*?<!--/${tag}-->`);
    if (!re.test(svg)) throw new Error(`marker ${tag} missing in erenta.svg`);
    return svg.replace(re, () => `<!--${tag}-->\n${body}\n<!--/${tag}-->`);
  };
  const pose = `  <path id="armL" d="${p.armL}"/>\n  <path id="armR" d="${p.armR}"/>\n` +
    `  <circle id="handL" cx="${p.handL[0]}" cy="${p.handL[1]}" r="44"/>\n  <circle id="handR" cx="${p.handR[0]}" cy="${p.handR[1]}" r="44"/>`;
  const armTop = (p.top || []).map((id) =>
    `<use href="#${id}" fill="${ARM_FILL[id]}"/><use href="#${id}" fill="none" stroke="#1b1b1f" stroke-width="5.5" stroke-linejoin="round" filter="url(#pencil)"/>`).join('\n');
  return swap(swap(swap(swap(base, 'pose', pose), 'expr', e.join('\n')), 'fx', p.fx), 'armtop', armTop);
}

const base = fs.readFileSync(path.join(__dirname, 'erenta.svg'), 'utf8');
const out = path.join(__dirname, 'variants');
fs.mkdirSync(out, { recursive: true });
for (const [pn, p] of Object.entries(POSE))
  for (const [en, e] of Object.entries(EXPR))
    fs.writeFileSync(path.join(out, `erenta_${pn}_${en}.svg`), build(base, p, e));

// self-check: the stand+normal build must reproduce the source file's parts
const check = fs.readFileSync(path.join(out, 'erenta_stand_normal.svg'), 'utf8');
for (const id of ['armL', 'armR']) if (!check.includes(STAND[id]) || !base.includes(STAND[id])) throw new Error(`${id} drifted from erenta.svg`);

// Erenta.html: the whole character in one file (same data + same build function as variants/)
const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const html = fs.readFileSync(path.join(__dirname, 'Erenta.template.html'), 'utf8')
  .replace('/*DATA*/', () => `const BASE = ${js(base)};\nconst POSE = ${js(POSE)};\nconst EXPR = ${js(EXPR)};\n${build.toString()}`);
fs.writeFileSync(path.join(__dirname, 'Erenta.html'), html);
console.log(`wrote ${Object.keys(POSE).length * Object.keys(EXPR).length} files to ${out} + Erenta.html`);
