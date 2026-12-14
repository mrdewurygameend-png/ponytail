"""Subtitle cues from story.json + voices/dur.json → cues.json (read by the page) and subtitles_th.srt.
Hold = max(1.8 s, speech + 0.6 s, 0.9 s + chars / 17 + 0.6 s), clipped at the next line and at the era change.
Usage: python cues.py"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'story.json'), encoding='utf-8'))
D = json.load(open(os.path.join(HERE, 'voices', 'dur.json')))
eras = [e['t'] for e in S['eras']][1:] + [S['end']]
subs = [v for v in S['vo'] if v.get('sub')]
cues = []
for k, v in enumerate(subs):
    t0 = v['t']; hold = max(1.8, D[v['id']] + .6, .9 + len(v['sub']) / 17 + .6)
    limit = min([e for e in eras if e > t0] + [subs[k + 1]['t'] if k + 1 < len(subs) else S['end']])
    cues.append({'t0': t0, 't1': round(min(t0 + hold, limit - .05), 3), 'text': v['sub'], 'who': v['who']})
    assert cues[-1]['t1'] - t0 >= 1.8 - 1e-6, f"{v['id']}: no room to hold the subtitle 1.8 s"
json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
LIB = os.environ['LIB']
subprocess.run([sys.executable, os.path.join(LIB, 'core/render/srt.py'), os.path.join(HERE, 'cues.json'), os.path.join(HERE, 'subtitles_th.srt')], check=True)
