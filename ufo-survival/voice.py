"""voice/<id>.wav (edge-tts, 24k) → voices/<id>.wav (48k, deadpan gravel) + voices/dur.json + voices/lips.json (o, b per 1/24 s)"""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter, stft
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)
def peq(x, f, gain_db, q=1.0):   # RBJ peaking EQ
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
dur, lips = {}, {}
for l in json.load(open(os.path.join(HERE, 'voice/lines.json'), encoding='utf-8')):
    y, sr = sf.read(os.path.join(HERE, 'voice', l['id'] + '.wav'))
    y = soxr.resample(y, sr, SR); y = y / (np.abs(y).max() + 1e-9) * .9
    sat = np.tanh(y * 2.4) / np.tanh(2.4); y = .75 * y + .25 * sat          # light saturation = gravel
    y = peq(y, 180, 2.5, .8); y = peq(y, 3000, 1.5, 1.0)                    # low bump + presence
    y = (y / (np.abs(y).max() + 1e-9) * .9).astype(np.float32)
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y, SR); dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24
    f, _, Z = stft(y, SR, nperseg=2400, noverlap=2400 - hop, boundary='even', padded=True); S = np.abs(Z)
    rms = np.sqrt((S ** 2).mean(0)); p = np.percentile(rms, 95) + 1e-9
    cen = (S * f[:, None]).sum(0) / (S.sum(0) + 1e-9)
    lips[l['id']] = {'o': [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms],
                     'b': [round(float(np.clip((c - 1200) / 2600, 0, 1)), 2) for c in cen]}
    print(l['id'], dur[l['id']])
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w'))
json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))
