// story.js — timeline for part 2 (picture, subtitles, foley and music cues read these numbers)
export const DUR = 30;
export const q = t => Math.floor(t * 12 + 1e-6) / 12;
export const BEAT = .5;
export const VO = { hook: .15, r4: 4.75, r4b: 8.45, r5: 13.15, p1: 20.0, p2: 26.4 };
export const SHOTS = [
  [0, 4.5, 'hook', 'morning'],
  [4.5, 8.2, 'bed', 'bedroom'],
  [8.2, 10.2, 'cockpit', 'cockpit'], [10.2, 12.8, 'scan', 'cockpit'],
  [12.8, 18.8, 'street', 'street'], [18.8, 23.0, 'handoff', 'street'],
  [23.0, 29.4, 'office', 'office'],
  [29.4, DUR, 'loop', 'morning'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
export const T = {
  clink: 3.3, alarm: 4.55, sitUp: 4.9, alienUp: 6.3, eek: 7.25,
  scanSweep: 8.5, readHuman: 10.5, readBroken: 10.9, buzz: 10.95,
  glance: 14.6, stop: 16.4, lookJam: 16.6, lookUfo: 17.3, idea: 17.9,
  give: 19.4, grab: 19.9, point: 20.6, salute: 21.6, beamOn: 22.0, lift: 22.3, swirl: [22.6, 23.25],
  land: 23.3, caseDown: 24.4, sip: 25.3, but: 27.75, glowBack: 28.95, loopCut: 29.4,
};
export const CUES = [
  { name: 'warn', t0: 0, t1: 4.5 }, { name: 'sleepy', t0: 4.5, t1: 8.2 }, { name: 'scan', t0: 8.2, t1: 12.45 },
  { name: 'chase', t0: 12.85, t1: 18.8 }, { name: 'rise', t0: 18.8, t1: 23.0 }, { name: 'bossa', t0: 23.0, t1: 27.75 },
  { name: 'swell', t0: 28.95, t1: DUR },
];
export const CARDS = [
  [4.5, 8.15, 'กฎข้อ 4', 'RULE_04 // NO ZOMBIE FACE'],
  [12.8, 16.6, 'กฎข้อ 5', 'RULE_05 // RUSH HOUR'],
];
