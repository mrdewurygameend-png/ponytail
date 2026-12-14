// story.js: the single timeline (seconds). Picture, subtitles, music and foley all read these numbers.
export const DUR = 50;
export const CUTS = [5.0, 12.0, 22.0, 34.0, 45.4];                  // trial boundaries (S1..S6)
export const LT = { n1: 2.0, n2: 5.4, b1: 9.6, n3: 12.3, b2: 19.3, n4: 22.3, b3: 31.1, n5: 34.3, b4: 40.0, b5: 45.6 };   // voice starts
export const BITE = [8.3, 19.0, 30.3, 41.0];                         // each trial's bite
export const SCREAM = [41.15, 42.55];
export const SIL = [44.6, 45.4];                                    // dead air
export const HOLO = 1.95;                                           // hologram pops
export const TING = 48.5;
export const SUBS = [   // [id, who, text, start, end]  who: N narrator, B kid
  ['n1', 'N', '1 วินาที vs 1 นาที... มาร์ชเมลโลว์ เทสต์!', 2.0, 4.95],
  ['n2', 'N', '1 วินาที!', 5.4, 7.2],
  ['b1', 'B', 'ฮึ... แค่นี้เนี่ยนะ?', 9.6, 11.4],
  ['n3', 'N', '10 วินาที!', 12.3, 14.1],
  ['b2', 'B', '(ร้อน!) อ๊ากก... ร้อนๆๆ!', 19.3, 21.3],
  ['n4', 'N', '30 วินาที!', 22.3, 24.1],
  ['b3', 'B', 'หืมมม... อันนี้แหละ โคตรเพอร์เฟกต์!', 31.1, 33.4],
  ['n5', 'N', '1 นาที!', 34.3, 36.1],
  ['b4', 'B', 'เห้ยๆๆ ไฟลุก!!', 40.0, 41.1],
  ['b4x', 'B', '(ง่ำ) อ๊าาากก!!', 41.2, 42.9],
  ['b5', 'B', '30 วิ... ดีที่สุดแล้ว เชื่อผมเถอะ', 45.6, 48.7],
];
