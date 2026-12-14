"""Original synthesized score → music/score.wav. Cues and the silences come from story.json.
swing (2000, F major brushed swing + vibes + theremin) → sneaky (2026, D minor plucks, drops out before the line) →
panic (2040, double-time oom-pah tuba + xylophone, accelerating) → trem (2060, rising tremolo, hard cut at the empty pack) → stab (the scream).
Usage: python music/score.py"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import fftconvolve
import inst
from inst import *
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
S = json.load(open(os.path.join(ROOT, 'story.json'), encoding='utf-8'))
CUE = {c['name']: c for c in S['music']}
DUR = S['dur']; N = inst.N = int(DUR * SR); BEAT = 60 / S['bpm']
BUS = {k: Bus(k) for k in ['drums', 'bass', 'lead', 'harm', 'fx']}
D, B, L, H, F = BUS['drums'], BUS['bass'], BUS['lead'], BUS['harm'], BUS['fx']
def at(cue, beat): return CUE[cue]['t0'] + beat * BEAT
def sw(b): return b + (.16 if (b * 2) % 2 == 1 else 0)   # swing the off-beat 8ths

# —— swing (2000) ——
chords = [([M('F3'), M('A3'), M('D4')], M('F2')), ([M('D3'), M('F3'), M('C4')], M('D2')), ([M('G3'), M('Bb3'), M('F4')], M('G2')), ([M('F3'), M('A3'), M('E4')], M('F2'))]
walk = ['F2', 'A2', 'C3', 'D3', 'D2', 'F2', 'A2', 'C3', 'G2', 'Bb2', 'C3', 'E3', 'F2', 'A2', 'C3']
for b in range(15):
    D.add(ride(.32), at('swing', b), .5, .25); D.add(ride(.22), at('swing', sw(b + .5)), .5, .25)
    if b % 2: D.add(brush(.5), at('swing', b), .6, -.2)
    B.add(bass(0, BEAT * .9, M(walk[b]), cut=700), at('swing', b), .55)
for k, (ch, _) in enumerate(chords):
    for off in (0, 1.5, 2.5):
        if k * 4 + off < 15:
            for m in ch: H.add(vibes(.4, m + 12, .22), at('swing', sw(k * 4 + off)), .7, .2)
mel = [(0, 1, 'A4'), (1, 1, 'C5'), (2, .5, 'D5'), (2.5, .5, 'C5'), (3, 1, 'A4'), (4, 1.5, 'F5'), (5.5, .5, 'D5'), (6, 2, 'C5'),
       (8, 1, 'Bb4'), (9, 1, 'D5'), (10, 1, 'E5'), (11, 1, 'G5'), (12, 2.4, 'F5')]
t0, th = theremin([(at('swing', sw(b)), d * BEAT * .95, M(n)) for b, d, n in mel], glide=.06, vib=.3); L.add(th, t0, .5, .1)

# —— sneaky (2026) ——
c = CUE['sneaky']; drop0, drop1 = c['drop']
bl = ['D2', 'D2', 'A1', 'A1', 'Bb1', 'Bb1', 'A1', 'C#2']
for b in range(32):   # staccato 8ths
    t = at('sneaky', b * .5)
    if drop0 - .05 <= t < drop1: continue
    if b % 2 == 0: B.add(bass(0, BEAT * .3, M(bl[(b // 4) % 8]), cut=600), t, .6)
    if b % 4 == 2: D.add(rim(.5), t, .5, .3)
    D.add(hat(.18), t, .4, -.3)
    H.add(pluck(0, BEAT * .2, M(['D4', 'F4', 'A4', 'F4', 'E4', 'G4', 'Bb4', 'G4'][b % 8]), .25, cut=2400), t, .6, -.2)
sneak = [(0, 1, 'D4'), (1, .5, 'E4'), (1.5, .5, 'F4'), (2, 1, 'F#4'), (3, 1, 'G4'), (6.5, .5, 'A4'), (7, .5, 'Bb4'), (7.5, .5, 'A4'),
         (10, 1, 'F4'), (11, 1, 'E4'), (12, 1, 'Eb4'), (13, 2.5, 'D4')]
t0, th = theremin([(at('sneaky', b), d * BEAT * .9, M(n)) for b, d, n in sneak], glide=.12, vib=.45, rate=5.0); L.add(th, t0, .42, .1)

# —— panic (2040): oom-pah, accelerating ——
c = CUE['panic']
for b in range(16):
    t = at('panic', b)
    B.add(tuba(0, BEAT * .4, M(['D2', 'A1', 'G2', 'A1'][(b // 2) % 4]) if b % 2 == 0 else M('A2'), .9), t, .55)
    D.add(snare(.4 if b % 2 else .25), t + BEAT * .5, .45)
    if b % 2 == 0: D.add(kick(.8), t, .5)
    sub = 2 if b < 8 else 4   # accelerate: 8ths then 16ths
    for k in range(sub):
        m = M('D5') + [0, 3, 7, 10, 12, 10, 7, 3][(b * sub + k) % 8] + (b // 4) * 2
        H.add(xylo(m, .3), t + k * BEAT / sub, .5, .3 * (-1) ** k)
t0, th = theremin([(at('panic', 6.9), .08, M('C5')), (at('panic', 7), .9, M('C6'))], glide=.25, vib=.2); L.add(th, t0, .45, -.2)   # slide whistle into "เฮ้ย"
F.add(noise_riser(BEAT * 3, .5), at('panic', 13), .5)

# —— trem (2060) and the stab ——
c = CUE['trem']; d = c['t1'] - c['t0']
H.add(strings_trem(d, [M('D3'), M('F3'), M('A3'), M('C#4')], 1.0, rise=1.0), c['t0'], .55)
B.add(bass(0, d, M('D2'), cut=500), c['t0'], .4)
c = CUE['stab']; d = c['t1'] - c['t0']
H.add(brass(d, [M('C#4'), M('D4'), M('G#4'), M('A4')], 1.0), c['t0'], .9)
D.add(crash(.8, d), c['t0'], .6); D.add(kick(1.0), c['t0'], .8)

# —— reverb, then the hard silences (tails included) ——
def ir(d=1.6, decay=.38, lpf=5000, pre=.015):
    n = int(d * SR); tn = np.arange(n) / SR
    x = np.stack([lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay), lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay)], 1)
    x[:int(pre * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def conv(x, h): return np.stack([fftconvolve(x[:, k], h[:, k])[:N] for k in range(2)], 1)
dry = sum(b.b for b in BUS.values())
out = dry + conv(D.b * .08 + H.b * .22 + F.b * .2 + L.b * .3, ir()) * .9
for a, b in [(drop0, drop1), (CUE['trem']['t1'], CUE['stab']['t0']), (CUE['stab']['t1'], DUR)]:
    i, j = int(a * SR), int(b * SR); f = int(.008 * SR); out[i:j] = 0; out[i - f:i] *= np.linspace(1, 0, f)[:, None]
out = np.stack([hp(out[:, k], 30) for k in range(2)], 1)
out = out / np.abs(out).max() * .89
sf.write(os.path.join(HERE, 'score.wav'), out.astype(np.float32), SR)
X = np.abs(np.fft.rfft(out.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); tot = X.sum()
for a, b in [(20, 120), (120, 500), (500, 2000), (2000, 8000), (8000, 20000)]: print(f'{a:>5}-{b:<5} Hz  {10 * np.log10(X[(fr >= a) & (fr < b)].sum() / tot):6.1f} dB')
