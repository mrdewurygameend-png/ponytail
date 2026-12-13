"""Per-character voice processing + lip-sync envelopes: out/raw/<id>.wav (tts_zh.py) → voices/<id>.wav (48k) + voices/dur.json + voices/lips.json
TUSA (deadpan robot): light saturation + 180 Hz bump + a faint 30 Hz ring-mod buzz; NON (panicky human): presence boost."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter, stft
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'lines.json'))); os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)
def peq(x, f, gain_db, q=1.0):   # RBJ peaking EQ
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in L:
    y, sr = sf.read(os.path.join(HERE, 'out/raw', l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = y / (np.abs(y).max() + 1e-9) * .9
    if l['who'] == 'TUSA':
        y = .7 * y + .3 * np.tanh(y * 2.6) / np.tanh(2.6)
        y = y * (1 - .12 + .12 * np.sin(2 * np.pi * 30 * np.arange(len(y)) / SR))
        y = peq(peq(y, 180, 3, .8), 2800, -1.5)
    else: y = peq(y, 3200, 2.5, .9)
    y = (y / (np.abs(y).max() + 1e-9) * .9).astype(np.float32)
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y, SR); dur[l['id']] = round(len(y) / SR, 3)
    # lips at 24 Hz: RMS (open, normalised to the line's 95th percentile) + spectral centroid (wide vs round)
    f, _, Z = stft(y, SR, nperseg=2400, noverlap=2400 - SR // 24, boundary='even'); S = np.abs(Z)
    rms = np.sqrt((S ** 2).mean(0)); p = np.percentile(rms, 95) + 1e-9; cen = (S * f[:, None]).sum(0) / (S.sum(0) + 1e-9)
    lips[l['id']] = {'o': [round(float(v), 2) for v in np.clip((rms / p - .1) / .8, 0, 1)], 'b': [round(float(v), 2) for v in np.clip((cen - 1200) / 2600, 0, 1)]}
    print(l['id'], dur[l['id']])
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))
