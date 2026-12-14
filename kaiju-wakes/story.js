// story.js — the timeline: picture, subtitles, foley and music cues all read these numbers
export const DUR = 31.0;
export const q = t => Math.floor(t * 12 + 1e-6) / 12;   // characters step on twos (12 fps)
export const BEAT = .5;                                   // 120 bpm

// narration: id → start time (text in voice/lines.json)
export const VO = { v01: .25, v02: 2.25, v03: 3.5, v04: 6.1, v05: 8.45, v06: 11.7, v07: 13.6, v08: 18.9, v09: 21.0, v10: 23.35, v11: 25.5, v12: 28.4 };

export const SHOTS = [
  [0, 1.85, 'glass'], [1.85, 6.0, 'sea'], [6.0, 11.5, 'tilt'], [11.5, 13.45, 'track'],
  [13.45, 16.5, 'behind'], [16.5, 20.5, 'dolly'], [20.5, DUR, 'home'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

export const T = {
  crash: 1.5, spines: [3.5, 4.0, 4.5], yawn: [5.0, 5.6, 6.0], stomps: [7.0, 9.6], flare: 10.2,
  whip: [13.3, 13.6], charge: [13.8, 16.0], shatter: 16.0, silence: 18.5, gulp: 19.9,
  clink: 20.6, pull: [20.5, 24.6], tail: [24.4, 27.6], tank: 26.0, lookWin: 24.7, lookBack: 27.3,
  point: 28.3, ripple: 30.0, bite: 30.35,
};
// music sections (score.py reads them through events.json); the first beat of each is its cut
export const CUES = [
  { name: 'drone', t0: 0, t1: 1.5 }, { name: 'rise', t0: 1.5, t1: 6.0 },
  { name: 'chase', t0: 6.0, t1: 18.5 }, { name: 'home', t0: 20.5, t1: DUR },
];
