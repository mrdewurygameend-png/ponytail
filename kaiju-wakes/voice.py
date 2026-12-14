"""Narrator voice: voice/out/<id>.wav (edge-tts, 24 kHz) → voices/<id>.wav (48 kHz, deadpan EQ) + voices/dur.json + voices/lips.json
lips: per 1/24 s, o = mouth openness (RMS) and b = brightness (spectral centroid), for lip sync.  Usage: python voice.py"""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'voice/lines.json')))
os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)

def peq(x, f, gain_db, q=1.0):   # peaking EQ (RBJ biquad)
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

dur, lips = {}, {}
for l in L:
    y, sr = sf.read(os.path.join(HERE, 'voice/out', l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sat = np.tanh(y * 2.2) / np.tanh(2.2); y = .75 * y + .25 * sat   # a little grit for the deadpan narrator
    y = peq(y, 180, 2.0, .8); y = peq(y, 3000, 1.5, 1.0)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y.astype(np.float32), SR)
    dur[l['id']] = round(len(y) / SR, 3)
    hop, win = SR // 24, 2048; o, b = [], []
    frames = [y[i:i + win] for i in range(0, len(y), hop)]
    rms = np.array([np.sqrt((f ** 2).mean()) if len(f) else 0 for f in frames]); p = np.percentile(rms, 95) + 1e-9
    fr = np.fft.rfftfreq(win, 1 / SR)
    for f, r in zip(frames, rms):
        S = np.abs(np.fft.rfft(np.pad(f, (0, win - len(f))) * np.hanning(win)))
        c = (S * fr).sum() / (S.sum() + 1e-9)
        o.append(round(float(np.clip((r / p - .1) / .8, 0, 1)), 2)); b.append(round(float(np.clip((c - 1200) / 2600, 0, 1)), 2))
    lips[l['id']] = {'o': o, 'b': b}
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))
print('voices:', dur)
