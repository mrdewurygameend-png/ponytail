"""Voice: voice/<id>.wav (edge-tts, 24 kHz) → voice/proc/<id>.wav (48 kHz, low gravelly narrator) + voice/lips.json (mouth open/brightness per 1/24 s)."""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'voice/lines.json'), encoding='utf-8'))
os.makedirs(os.path.join(HERE, 'voice/proc'), exist_ok=True)
def peq(x, f, gain_db, q=1.0):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
lips = {}
for l in L:
    y, sr = sf.read(os.path.join(HERE, 'voice', l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR); y = y / (np.abs(y).max() + 1e-9) * .9
    sat = np.tanh(y * 2.4) / np.tanh(2.4); y = .75 * y + .25 * sat          # light grit
    y = peq(y, 180, 2.5, .8); y = peq(y, 3000, 1.5, 1.0)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(os.path.join(HERE, 'voice/proc', l['id'] + '.wav'), y.astype(np.float32), SR)
    hop = SR // 24; o, b = [], []
    frames = [y[i:i + 2 * hop] for i in range(0, len(y), hop)]
    rms = np.array([np.sqrt((f ** 2).mean()) if len(f) else 0 for f in frames]); p = np.percentile(rms, 95) + 1e-9
    for f, r in zip(frames, rms):
        S = np.abs(np.fft.rfft(f, 2048)); fr = np.fft.rfftfreq(2048, 1 / SR); c = (S * fr).sum() / (S.sum() + 1e-9)
        o.append(round(float(np.clip((r / p - .1) / .8, 0, 1)), 2)); b.append(round(float(np.clip((c - 1200) / 2600, 0, 1)), 2))
    lips[l['id']] = {'o': o, 'b': b}
json.dump(lips, open(os.path.join(HERE, 'voice/lips.json'), 'w'))
print('voice ok', len(lips))
