// Subtitles → subtitles_th.srt, from the same window.SUBS the page burns in (node srt.mjs, with LIB set)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const dir = path.dirname(fileURLToPath(import.meta.url));
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920 });
const subs = await page.evaluate(() => window.SUBS);
const ts = t => { const ms = Math.round(t * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(path.join(dir, 'subtitles_th.srt'), subs.map((s, i) => `${i + 1}\n${ts(s.t0)} --> ${ts(s.t1)}\n${s.text}\n`).join('\n'));
console.log('srt', subs.length); await browser.close(); closeServer();
