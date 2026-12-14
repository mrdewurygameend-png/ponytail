"""Check the Thai lines (the library's asr_check has no Thai): python asr_th.py lines.json wav_dir"""
import sys, json, re, difflib
from faster_whisper import WhisperModel
m = WhisperModel('small', compute_type='int8')
norm = lambda s: re.sub(r'[\s.,!?…ๆ"]', '', s)
bad = 0
for L in json.load(open(sys.argv[1])):
    if not L['id'].startswith('th'): continue
    heard = ''.join(s.text for s in m.transcribe(f"{sys.argv[2]}/{L['id']}.wav", language='th')[0])
    # Whisper writes numbers as digits and English loanwords in Latin: accept the best of text, say and asr
    r = max(difflib.SequenceMatcher(None, norm(L[k]), norm(heard)).ratio() for k in ('text', 'say', 'asr') if k in L)
    ok = r >= 0.8; bad += not ok
    print('OK  ' if ok else 'DIFF', f"{r:.2f}", L['id'], '|', L.get('say', L['text']), '→', heard)
print('mismatches:', bad); sys.exit(bad > 0)
