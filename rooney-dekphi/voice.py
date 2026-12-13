"""voice/<id>.wav (edge-tts, 24 kHz) → voices/<id>.wav (48 kHz, deadpan narrator processing) + voices/dur.json + voices/lips.json (mouth openness per 1/24 s)"""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)
def peq(x, f, gain_db, q=1.0):   # RBJ peaking EQ
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A])
    return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8')):
    y, sr = sf.read(os.path.join(HERE, 'voice', l['id'] + '.wav'))
    y = soxr.resample(y, sr, SR); y = y / (np.abs(y).max() + 1e-9) * .9
    y = .72 * y + .28 * np.tanh(y * 2.6) / np.tanh(2.6)      # light saturation = gravel
    y = peq(y, 180, 2.5, .8); y = peq(y, 3000, 1.0, 1.0)
    y = (y / (np.abs(y).max() + 1e-9) * .9).astype(np.float32)
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y, SR); dur[l['id']] = round(len(y) / SR, 3)
    hop, win = SR // 24, int(.05 * SR)
    rms = np.array([np.sqrt((y[max(0, i - win // 2):i + win // 2] ** 2).mean() + 1e-12) for i in range(0, len(y), hop)])
    p = np.percentile(rms, 95) + 1e-9
    lips[l['id']] = [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms]
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))
print(dur)
