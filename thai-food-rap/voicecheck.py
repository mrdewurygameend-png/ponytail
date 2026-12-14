"""Thai speech-to-text check of every voice line (core/tts/asr_check.py has no Thai mode): Whisper small, 0.6 s padding,
character similarity after dropping spaces and punctuation. Exit 1 if a line falls under the threshold."""
import json, os, sys, difflib, re, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__)); TH = float(os.environ.get('TH', .8))
clean = lambda s: re.sub(r'[\s!?.,…ๆ]', '', s)
m = WhisperModel(os.environ.get('WHISPER_MODEL', 'small'), compute_type='int8'); bad = 0
for l in json.load(open(os.path.join(HERE, 'lines.json'))):
    y, sr = sf.read(os.path.join(HERE, 'vox', l['id'] + '.wav')); pad = np.zeros(int(.6 * sr))
    segs, _ = m.transcribe(np.concatenate([pad, y, pad]).astype(np.float32) if sr == 16000 else __import__('soxr').resample(np.concatenate([pad, y, pad]), sr, 16000).astype(np.float32), language='th', beam_size=5)
    heard = ''.join(s.text for s in segs); r = difflib.SequenceMatcher(None, clean(l.get('asr', l['text'])), clean(heard)).ratio()
    ok = r >= TH; bad += not ok
    print(('OK ' if ok else 'LOW'), l['id'], f'{r:.2f}', '|', heard.strip())
sys.exit(1 if bad else 0)
