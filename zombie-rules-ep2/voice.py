"""voice/<id>.wav (edge-tts) -> voices/<id>.wav (48k, presence EQ) + voices/dur.json + voices/lips.json (mouth openness per 1/24 s)"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly, stft
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(f'{HERE}/voices', exist_ok=True)
def peq(x, f, db, q=1.0):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in json.load(open(f'{HERE}/lines.json')):
    y, sr = sf.read(f"{HERE}/voice/{l['id']}.wav"); y = y.mean(1) if y.ndim > 1 else y
    y = resample_poly(y, SR // sr, 1) if SR % sr == 0 else resample_poly(y, SR, sr)
    y = peq(peq(y, 180, 2.0, .8), 3000, 2.0, 1.0); y = y / np.abs(y).max() * .9
    sf.write(f"{HERE}/voices/{l['id']}.wav", y.astype(np.float32), SR); dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24; f, _, S = stft(y, SR, nperseg=int(.05 * SR), noverlap=int(.05 * SR) - hop, nfft=4096); S = np.abs(S); rms = np.sqrt((S ** 2).mean(0)); p = np.percentile(rms, 95) + 1e-9
    cen = (S * f[:, None]).sum(0) / (S.sum(0) + 1e-9)
    lips[l['id']] = {'o': [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms], 'b': [round(float(np.clip((c - 1200) / 2600, 0, 1)), 2) for c in cen]}
json.dump(dur, open(f'{HERE}/voices/dur.json', 'w')); json.dump(lips, open(f'{HERE}/voices/lips.json', 'w')); print(dur)
