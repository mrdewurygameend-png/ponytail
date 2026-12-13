// subtitles_th.srt from the CUES in main.js (the captions are also burned into the picture)
import fs from 'node:fs';
const src = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const m = src.match(/const CUES = (\[[\s\S]*?\n\]);/); const CUES = eval(m[1]);
const f = s => { const ms = Math.round(s * 1000), p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
fs.writeFileSync(new URL('./subtitles_th.srt', import.meta.url), CUES.map(([a, b, s], i) => `${i + 1}\n${f(a)} --> ${f(b)}\n${s}\n`).join('\n'));
console.log('srt', CUES.length);
