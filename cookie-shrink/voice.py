"""Voice post: voice/th|en/<id>.wav (24k TTS) → voices/<id>.wav (48k, processed) + voices/dur.json + voices/lips.json (mouth openness per 1/24 s).
Usage: python voice.py"""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
OUT = os.path.join(HERE, 'voices'); os.makedirs(OUT, exist_ok=True)

def peq(x, f, gain_db, q=1.0):   # RBJ peaking EQ
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A])
    return lfilter(b / a[0], a / a[0], x)

dur, lips = {}, {}
for sub, ids in (('en', ['n1', 'n2', 'n3', 'n4']), ('th', ['b1', 'b2', 'b3', 'b4']), ('thfx', ['m1', 's1'])):
    for i in ids:
        y, sr = sf.read(os.path.join(HERE, 'voice', sub, i + '.wav'))
        if y.ndim > 1: y = y.mean(1)
        y = soxr.resample(y, sr, SR)
        y = y / (np.abs(y).max() + 1e-9) * .9
        if sub == 'en':   # game-show narrator: a bit of grit + low-mid weight
            y = .75 * y + .25 * np.tanh(y * 2.4) / np.tanh(2.4); y = peq(y, 200, 2.0, .8)
        else:             # the boy: presence
            y = peq(y, 3200, 2.0, .9)
        y = y / (np.abs(y).max() + 1e-9) * .9
        sf.write(os.path.join(OUT, i + '.wav'), y.astype(np.float32), SR)
        dur[i] = round(len(y) / SR, 3)
        hop, win = SR // 24, int(.05 * SR)   # mouth: 50 ms RMS per frame, normalized to the line's 95th percentile
        pad = np.pad(y, (win // 2, win))
        rms = np.array([np.sqrt((pad[k * hop:k * hop + win] ** 2).mean()) for k in range(len(y) // hop + 1)])
        p = np.percentile(rms, 95) + 1e-9
        lips[i] = [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms]
        print(i, dur[i])
json.dump(dur, open(os.path.join(OUT, 'dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(OUT, 'lips.json'), 'w'))
