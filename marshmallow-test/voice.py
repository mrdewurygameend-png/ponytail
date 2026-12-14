"""out/raw/<id>.wav -> voices/<id>.wav (48k, per-role EQ) + voices/dur.json + voices/lips.json (mouth openness o, brightness b at 24 Hz)."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'lines.json'))); os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)
def peq(x, f, db, q=1.0):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in L:
    y, sr = sf.read(os.path.join(HERE, 'out/raw', l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR // 1000, sr // 1000)
    y = y / (np.abs(y).max() + 1e-9) * .9
    if l['who'] == 'N':   # deadpan narrator: light saturation + low bump
        sat = np.tanh(y * 2.4) / np.tanh(2.4); y = .72 * y + .28 * sat; y = peq(y, 180, 3.0, .8); y = peq(y, 3000, -1.5)
    else:                 # nervous kid: presence boost
        y = peq(y, 3200, 2.5, .9)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y.astype(np.float32), SR); dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24; win = int(.05 * SR); n = len(y) // hop + 1; o, b = [], []
    X = np.zeros(n); C = np.zeros(n); fr = np.fft.rfftfreq(4096, 1 / SR)
    for i in range(n):
        seg = y[max(0, i * hop - win // 2): i * hop + win // 2]
        if len(seg) < 8: continue
        X[i] = np.sqrt((seg ** 2).mean()); S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 4096)); C[i] = (S * fr).sum() / (S.sum() + 1e-9)
    p = np.percentile(X, 95) + 1e-9
    lips[l['id']] = {'o': [round(float(v), 2) for v in np.clip((X / p - .1) / .8, 0, 1)], 'b': [round(float(v), 2) for v in np.clip((C - 1200) / 2600, 0, 1)]}
    print(l['id'], dur[l['id']])
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w')); json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))
