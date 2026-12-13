// subtitles_th.srt from the page's own subtitle timing (the 'sub' events in events.json), so the file and the burned-in captions agree
import { readFileSync, writeFileSync } from 'fs';
const ev = JSON.parse(readFileSync(new URL('./events.json', import.meta.url))).ev.filter(e => e.type === 'sub').map(e => ({ t0: e.t, t1: e.t1, text: e.text }));
const ts = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
writeFileSync(new URL('./subtitles_th.srt', import.meta.url), ev.map((s, i) => `${i + 1}\n${ts(s.t0)} --> ${ts(s.t1)}\n${s.text}\n`).join('\n'));
console.log('srt', ev.length, 'cues');
