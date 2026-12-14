"""voice/<id>.wav (tts_zh.py) -> voices/<id>.wav (48k, deadpan EQ) + voices/dur.json + voices/lips.json (open o / brightness b per 1/24 s)"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter, stft
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(HERE + '/voices', exist_ok=True)
def peq(x, f, g, q=1.0):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in json.load(open(HERE + '/lines.json')):
    y, sr = sf.read(f"{HERE}/voice/{l['id']}.wav")
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = y / (np.abs(y).max() + 1e-9) * .9
    y = .75 * y + .25 * np.tanh(y * 2.4) / np.tanh(2.4)      # light saturation: gravel
    y = peq(peq(y, 180, 2.5, .8), 3000, -1.0); y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(f"{HERE}/voices/{l['id']}.wav", y.astype(np.float32), SR); dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24; f, _, Z = stft(y, SR, nperseg=2048, noverlap=2048 - hop, boundary='zeros'); S = np.abs(Z)
    rms = np.sqrt((S ** 2).mean(0)); p = np.percentile(rms, 95) + 1e-9; cen = (S * f[:, None]).sum(0) / (S.sum(0) + 1e-9)
    lips[l['id']] = {'o': [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms], 'b': [round(float(np.clip((c - 1200) / 2600, 0, 1)), 2) for c in cen]}
json.dump(dur, open(HERE + '/voices/dur.json', 'w')); json.dump(lips, open(HERE + '/voices/lips.json', 'w')); print(dur)
