// story.js — the timeline: picture, subtitles, foley and music cues all read these numbers (exported to events.json)
export const DUR = 30;
export const q = t => Math.floor(t * 12 + 1e-6) / 12;   // characters on twos
export const BEAT = .5;                                   // 120 bpm

// voice lines: id → start (text in voice/lines.json)
export const VO = { hook: .15, r1: 4.7, r2: 10.8, r3: 17.35, p1: 19.25, p2: 21.25, p3: 27.35 };

// [start, end, shot, world]
export const SHOTS = [
  [0, 4.5, 'hook', 'night'],
  [4.5, 8.5, 'chase', 'soi'], [8.5, 10.5, 'sweat', 'soi'],
  [10.5, 12.6, 'look', 'stare'], [12.6, 14.2, 'eyes', 'stare'], [14.2, 17.0, 'suck', 'stare'],
  [17.0, 19.0, 'r3', 'night'],
  [19.0, 27.0, 'living', 'room'], [27.0, 29.4, 'relief', 'room'],
  [29.4, DUR, 'loop', 'night'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

// key moments
export const T = {
  wag: 3.9,                                  // finger wag on "ทันที"
  motoPass: 5.6, ufoPass: 6.2, skid: 7.8, chaseBeam: 7.95,
  gulp: 9.6, lookUp: 9.9,
  alienBlink: 11.4, alienLean: 12.0,
  whipUp: 13.15, whipDown: 13.85, narrow: 13.35,
  suckBeam: 14.3, lift: 14.9, gone: 16.35, wheel: 16.45,
  roll: 17.0, rush: 18.35, silence: 18.8,
  glowOn: 21.0, descend: [21.25, 22.2], lookRack: 22.3, lookMan: 23.0, confused: 23.7, hm: 24.2,
  pause: [24.6, 25.8], twitch: 25.05, sockFall: 25.35, shrug: 25.8, zipUp: 26.15, glowOff: 26.7,
  unfreeze: 27.05, thumb: 27.45, but: 28.55, glowBack: 28.95, loopCut: 29.4,
};

// music cues: the first beat of each cue lands on its cut
export const CUES = [
  { name: 'warn', t0: 0, t1: 4.5 }, { name: 'chase', t0: 4.5, t1: 10.5 }, { name: 'stare', t0: 10.5, t1: 17.0 },
  { name: 'roll', t0: 17.0, t1: 18.8 }, { name: 'bossa', t0: 19.0, t1: 24.6 }, { name: 'kazoo', t0: 27.4, t1: 28.5 },
  { name: 'swell', t0: 28.95, t1: DUR },
];

// rule cards (top of frame): [t0, t1, big, tag]
export const CARDS = [
  [4.5, 8.4, 'กฎข้อ 1', 'RULE_01 // NO RUNNING'],
  [10.5, 14.15, 'กฎข้อ 2', 'RULE_02 // NO EYE CONTACT'],
  [17.0, 18.95, 'กฎข้อ 3', 'RULE_03 // ???'],
];
