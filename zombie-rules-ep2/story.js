// timeline: the single source for picture, voice, subtitles and sound events
export const DUR = 40;
export const VO = { l1: .5, l2: 6.6, l3: 15.0, l4: 22.4, l5: 31.0 };
export const SEC = [['A', 0], ['B', 6.2], ['C', 14.6], ['D', 22.2], ['E', 30.6], ['end', 40]];
export const secAt = t => SEC.findLast(([, a]) => t >= a)[0];
export const TAGS = [[0, 'EP.2 // SURVIVAL RULES', '#ff6b6b'], [6.2, 'RULE 06 // DOORS', '#ffd24a'], [14.6, 'RULE 07 // SNACK BAR', '#3b2a1a'], [22.2, 'RULE 08 // LAB', '#2a5a3a'], [30.6, 'RULE 09 // ROOFTOP', '#fff3d6']];
// subtitle chunks per voice line (split at the voice's own pauses; times share the line by character count)
export const CHUNKS = {
  l1: ['นึกว่าซอมบี้ Ep1 จะโง่แล้วนะ...', 'Ep2 มันเริ่มมีสมองแล้วเว้ย!', 'จำกฎชุดใหม่นี้ไว้ให้รอด!'],
  l2: ['กฎข้อที่ 6: ห้ามตั้งรหัสผ่านหรือสแกนหน้าตรงประตูที่ซอมบี้เดินผ่าน...', 'เพราะระบบล้ำๆ บางทีมันไม่แยกแยะระหว่างคนกับผี!'],
  l3: ['กฎข้อที่ 7: ถ้าเห็นซอมบี้กำลังหัวเสียเพราะตู้กดน้ำกินเงิน...', 'อย่าเพิ่งยิง ให้เคาะช่วยมันก่อน', 'เดี๋ยวมันใจเย็นลง!'],
  l4: ['กฎข้อที่ 8: อย่าดื่มอะไรที่เรืองแสงเองได้ในห้องทดลอง...', 'โดยเฉพาะของที่เพื่อนบอกว่า', '\'ลองแล้ว เดี๋ยวรู้เอง\'!'],
  l5: ['และกฎข้อที่ 9: ถ้าเจอกลุ่มซอมบี้เปิดเพลงแดนซ์...', 'จงร่วมวงเต้นไปกับพวกมันซะ!', 'ถ้าอยากดู Ep3 ต่อ กดไลก์ กดติดตามไว้เลย!'],
};
export function subCues(D, L) {   // D = voice durations, L = mouth envelopes (24 Hz)
  const out = [];
  for (const [id, t0] of Object.entries(VO)) {
    const ch = CHUNKS[id], d = D[id], n = ch.reduce((a, c) => a + c.length, 0), o = L[id].o;
    const gaps = []; for (let i = 3, run = 0; i < o.length - 3; i++) { if (o[i] < .06) run++; else { if (run >= 3) gaps.push((i - run / 2) / 24); run = 0; } }
    let a = t0, acc = 0;
    ch.forEach((c, i) => {
      acc += c.length; const est = d * acc / n, snap = gaps.reduce((p, q) => Math.abs(q - est) < Math.abs(p - est) ? q : p, est);   // cut at the nearest real pause
      const b = i < ch.length - 1 ? t0 + (Math.abs(snap - est) < .7 ? snap : est) : t0 + d + .5;
      out.push({ t0: +a.toFixed(3), t1: +b.toFixed(3), text: c }); a = b;
    });
  }
  return out;
}
// sound events (picture and mix read the same list)
export const EV = [
  { t: .5, type: 'siren', d: 2.6 }, { t: 1.3, type: 'zoomIn' }, { t: 2.4, type: 'whip' }, { t: 3.05, type: 'blip' }, { t: 3.3, type: 'blip' },
  { t: 6.9, type: 'beepBad' }, { t: 7.5, type: 'beepBad' }, { t: 7.7, type: 'shuffle', d: 1.0 }, { t: 8.85, type: 'scan' }, { t: 9.3, type: 'beepOk' }, { t: 9.45, type: 'ding' }, { t: 9.5, type: 'slide' }, { t: 11.0, type: 'shuffle', d: 1.2 }, { t: 12.2, type: 'blip' },
  { t: 15.4, type: 'rattle' }, { t: 16.1, type: 'rattle' }, { t: 17.0, type: 'steam' }, { t: 17.8, type: 'steam' }, { t: 16.6, type: 'shuffle', d: .9 }, { t: 19.4, type: 'bonk' }, { t: 19.95, type: 'bonk' }, { t: 20.35, type: 'coin' }, { t: 20.7, type: 'can' }, { t: 21.3, type: 'psst' }, { t: 21.6, type: 'sigh' },
  { t: 22.3, type: 'hum', d: 5.5 }, { t: 24.2, type: 'punch' }, { t: 29.0, type: 'gulp' }, { t: 29.4, type: 'gulp' }, { t: 29.9, type: 'zap' },
  { t: 31.0, type: 'crunch' }, { t: 35.8, type: 'uipop' }, { t: 36.3, type: 'uipop' }, { t: 37.5, type: 'tap' }, { t: 38.6, type: 'toss' }, { t: 39.4, type: 'chomp' },
];
export const MUTE = [27.85, 29.5];   // the dead-air beat: music and room tone out
