"""Thai speech check: transcribe every voices/<id>.wav with faster-whisper and compare with the spoken text (character similarity).
core/tts/asr_check.py has no Thai mode, so this is the same idea for 'th'. Exit 1 when a line falls under the threshold."""
import json, os, re, sys, difflib, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__)); TH = float(os.environ.get('ASR_TH', .8))
m = WhisperModel(os.environ.get('WHISPER_MODEL', 'small'), device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[\s.,!?:…"“”\-]', '', s.lower())
bad = 0
for l in json.load(open(os.path.join(HERE, 'voice/lines.json'), encoding='utf-8')):
    y, sr = sf.read(os.path.join(HERE, 'voices', l['id'] + '.wav'))
    y = np.pad(y, int(.6 * sr)).astype(np.float32)                     # whisper mishears short clips without padding
    import soxr; y = soxr.resample(y, sr, 16000)
    heard = ''.join(s.text for s in m.transcribe(y, language='th', beam_size=5)[0])
    want = l.get('asr', l.get('say', l['text']))
    r = difflib.SequenceMatcher(None, norm(want), norm(heard)).ratio()
    ok = r >= TH; bad += not ok
    print(('✓' if ok else '✗'), l['id'], f'{r:.2f}', '|', heard.strip())
sys.exit(1 if bad else 0)
