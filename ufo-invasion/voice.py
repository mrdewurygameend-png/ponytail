"""voice/raw/<id>.wav -> voices/<id>.wav (48 k, deadpan: light saturation + 180 Hz bump) + voices/dur.json + voices/lips.json (mouth openness o, brightness b per 1/24 s). Run from anywhere, with $LIB/.venv/bin/python."""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
os.makedirs(f'{HERE}/voices', exist_ok=True)
def peq(x, f, gdb, q=1.0):
    A = 10 ** (gdb / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)
dur, lips = {}, {}
for l in json.load(open(f'{HERE}/lines.json')):
    y, sr = sf.read(f'{HERE}/voice/raw/{l["id"]}.wav')
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR); y = y / (np.abs(y).max() + 1e-9) * .9
    y = .75 * y + .25 * np.tanh(y * 2.4) / np.tanh(2.4); y = peq(y, 180, 2.5, .8); y = peq(y, 2800, -1.0)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(f'{HERE}/voices/{l["id"]}.wav', y.astype(np.float32), SR); dur[l['id']] = round(len(y) / SR, 3)
    hop, win = SR // 24, int(.05 * SR); o, b = [], []
    fr = np.fft.rfftfreq(4096, 1 / SR)
    for i in range(0, len(y), hop):
        seg = y[max(0, i - win // 2): i + win // 2]; seg = np.pad(seg, (0, max(0, win - len(seg)))) * np.hanning(win)
        S = np.abs(np.fft.rfft(seg, 4096)); o.append(np.sqrt((seg ** 2).mean())); b.append((S * fr).sum() / (S.sum() + 1e-9))
    p = np.percentile(o, 95) + 1e-9
    lips[l['id']] = {'o': [round(float(np.clip((v / p - .1) / .8, 0, 1)), 2) for v in o], 'b': [round(float(np.clip((v - 1200) / 2600, 0, 1)), 2) for v in b]}
json.dump(dur, open(f'{HERE}/voices/dur.json', 'w')); json.dump(lips, open(f'{HERE}/voices/lips.json', 'w')); print(dur)
