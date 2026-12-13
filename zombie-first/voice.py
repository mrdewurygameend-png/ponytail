"""voice/<id>.wav (edge-tts, Thai) -> voices/<id>.wav (48k, deadpan grit) + voices/dur.json + voices/lips.json + voices/gaps.json"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(HERE + '/voices', exist_ok=True)
def peq(x, f, g, q=1.0):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips, gaps = {}, {}, {}
for l in json.load(open(HERE + '/lines.json')):
    y, sr = sf.read(f"{HERE}/voice/{l['id']}.wav")
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sat = np.tanh(y * 2.4) / np.tanh(2.4); y = .75 * y + .25 * sat      # light saturation
    y = peq(y, 180, 2.5, .8); y = peq(y, 2800, -1.0, 1.0)               # gravel bump
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(f"{HERE}/voices/{l['id']}.wav", y.astype(np.float32), SR); dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24; n = len(y) // hop
    rms = np.array([np.sqrt((y[i*hop:(i+2)*hop] ** 2).mean()) for i in range(n)]); p = np.percentile(rms, 95) + 1e-9
    o = np.clip((rms / p - .1) / .8, 0, 1)
    F = np.abs(np.fft.rfft(np.stack([y[i*hop:i*hop+2048] for i in range(n)]) * np.hanning(2048), axis=1)); fr = np.fft.rfftfreq(2048, 1 / SR)
    cen = (F * fr).sum(1) / (F.sum(1) + 1e-9)
    lips[l['id']] = {'o': [round(float(v), 2) for v in o], 'b': [round(float(v), 2) for v in np.clip((cen - 1200) / 2600, 0, 1)]}
    g, s = [], None                                                     # pauses >= 0.14 s inside the line
    for i, v in enumerate(o):
        if v < .08 and s is None: s = i
        if v >= .08 and s is not None:
            if (i - s) / 24 >= .14: g.append([round(s / 24, 2), round(i / 24, 2)])
            s = None
    gaps[l['id']] = g
json.dump(dur, open(HERE + '/voices/dur.json', 'w')); json.dump(lips, open(HERE + '/voices/lips.json', 'w')); json.dump(gaps, open(HERE + '/voices/gaps.json', 'w'))
print(dur); print(gaps)
