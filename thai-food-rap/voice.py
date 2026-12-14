"""voice/<id>.wav (edge-tts, made by core/tts/tts_zh.py) → vox/<id>.wav (48k, compressed, presence) + vox/lips.json
lips: per 1/24 s, o = mouth openness (RMS), b = brightness (spectral centroid) for wide vs round mouths."""
import json, os, sys, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import compress
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'lines.json')))
os.makedirs(os.path.join(HERE, 'vox'), exist_ok=True)

def peq(x, f, gain_db, q=1.0):   # RBJ peaking EQ
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

dur, lips = {}, {}
for l in L:
    y, sr = sf.read(os.path.join(HERE, 'voice', l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR)
    y = peq(y, 3000, 2.5, .9)                      # presence so the rap cuts through the beat
    y = y / (np.abs(y).max() + 1e-9) * .9
    y = compress(y, thr=.2, ratio=4)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(os.path.join(HERE, 'vox', l['id'] + '.wav'), y.astype(np.float32), SR)
    dur[l['id']] = round(len(y) / SR, 3)
    hop, win = SR // 24, int(.05 * SR); o, b = [], []
    for i in range(0, len(y), hop):
        w = y[max(0, i - win // 2): i + win // 2]
        if len(w) < 64: o.append(0); b.append(.5); continue
        o.append(float(np.sqrt((w ** 2).mean())))
        S = np.abs(np.fft.rfft(w * np.hanning(len(w)))); f = np.fft.rfftfreq(len(w), 1 / SR)
        b.append(float((S * f).sum() / (S.sum() + 1e-9)))
    p = np.percentile(o, 95) + 1e-9
    lips[l['id']] = {'o': [round(float(np.clip((v / p - .1) / .8, 0, 1)), 2) for v in o],
                     'b': [round(float(np.clip((c - 1200) / 2600, 0, 1)), 2) for c in b]}
json.dump(dur, open(os.path.join(HERE, 'vox/dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'vox/lips.json'), 'w'))
print('voice:', sum(dur.values()).__round__(2), 's in', len(dur), 'lines')
