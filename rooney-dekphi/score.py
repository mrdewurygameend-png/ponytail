"""Original score, all synthesized (numpy) → music/score.wav. Cue times come from events.json, so each cue's first beat is its cut.
Instruments (theremin, bass, pluck, vibes, Karplus–Strong, brass, drum machine, reverbs) adapted from the Sci-Fi Sitcom Toon library demo.
Usage: python score.py"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']
CUE = {e['name']: {**e, 't0': e['t']} for e in E['ev'] if e['type'] == 'cue'}
SR = 48000; N = int(DUR * SR); BEAT = .5
rng = np.random.default_rng(11)
def tt(d): return np.arange(int(round(d * SR))) / SR
def mf(m): return 440 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def M(s):   # 'D5' → 74
    n, o = (s[:2], s[2:]) if len(s) > 2 and s[1] in '#b' else (s[:1], s[1:]); return 12 * (int(o) + 1) + NOTE[n]
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def adsr(n, a=.005, d=.1, s=.6, r=.1, hold=None):
    e = np.zeros(n); A, D, R = int(a * SR), int(d * SR), int(r * SR); H = n - R if hold is None else int(hold * SR)
    H = max(H, 1); i = np.arange(n)
    e = np.where(i < A, i / max(A, 1), np.where(i < A + D, 1 - (1 - s) * (i - A) / max(D, 1), s))
    rel = np.clip(1 - (i - H) / max(R, 1), 0, 1); e = np.where(i >= H, e[min(H, n - 1)] * rel, e)
    return e
def saw(ph): return 2 * (ph % 1) - 1
def sq(ph, w=.5): return np.where(ph % 1 < w, 1., -1.)
def tri(ph): return 2 * np.abs(2 * (ph % 1) - 1) - 1

class Bus:
    def __init__(s, name): s.name = name; s.b = np.zeros((N, 2))
    def add(s, x, at, g=1., pan=0.):
        st = int(round(at * SR))
        if x.ndim == 1: l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414; x = np.stack([x * l, x * r], 1)
        if st < 0: x = x[-st:]; st = 0
        e = min(N, st + len(x));
        if e > st: s.b[st:e] += x[:e - st] * g
    def cut(s, t0, t1, fade=.008):   # silence a range (hard cut)
        a, b = int(t0 * SR), int(t1 * SR); f = int(fade * SR)
        s.b[a:b] = 0
        if a - f > 0: s.b[a - f:a] *= np.linspace(1, 0, f)[:, None]
BUS = {k: Bus(k) for k in ['drums', 'bass', 'lead', 'harm', 'fx']}

# ———————————————— instruments ————————————————
def theremin(notes, glide=.07, vib=.32, rate=5.7, bright=.14, v=1.):
    """notes: [(t, dur, midi)] played legato; returns (start, signal)"""
    t0 = notes[0][0]; t1 = max(t + d for t, d, _ in notes) + .25; n = int((t1 - t0) * SR)
    target = np.full(n, float(notes[0][2])); amp = np.zeros(n)
    for t, d, m in notes:
        a, b = int((t - t0) * SR), int((t + d - t0) * SR); target[a:] = m
        env = adsr(b - a + int(.12 * SR), .035, .08, .85, .12, hold=d); amp[a:a + len(env)] = np.maximum(amp[a:a + len(env)], env[:n - a])
    k = 1 - np.exp(-1 / (glide * SR))
    from scipy.signal import lfilter
    mid = lfilter([k], [1, -(1 - k)], target, zi=[target[0] * (1 - k)])[0]
    # vibrato fades in 150 ms after each note starts
    vib_env = np.zeros(n)
    for t, d, m in notes:
        a = int((t - t0) * SR); L = int((d + .12) * SR); w = np.clip((np.arange(L) / SR - .15) / .25, 0, 1); vib_env[a:a + L] = np.maximum(vib_env[a:a + L], w[:n - a])
    ph_v = np.arange(n) / SR * rate * 2 * np.pi
    f = mf(mid + vib * vib_env * np.sin(ph_v)); ph = np.cumsum(f) / SR
    x = np.sin(2 * np.pi * ph) + bright * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)
    return t0, lp(x * amp, 5000) * v
def bass(t, d, m, v=1., cut=900):
    n = int((d + .06) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    x = .7 * saw(ph) + .6 * np.sin(2 * np.pi * ph * .5 * 2) ; e = adsr(n, .004, .15, .55, .05, hold=d)
    fe = cut * (.35 + .65 * np.exp(-np.arange(n) / SR / .12))
    y = np.zeros(n); seg = 256
    for i in range(0, n, seg): y[i:i + seg] = lp(x[max(0, i - 2048):i + seg], fe[i])[-len(x[i:i + seg]):]
    return y * e * v
def pluck(t, d, m, v=1., w=.3, cut=3200):
    n = int((d + .15) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    return lp(sq(ph, w) * adsr(n, .002, .09, .25, .1, hold=d), cut) * v
def pad(d, ms, v=1., cut=1600, att=.3):
    n = int((d + .6) * SR); x = np.zeros(n)
    for m in ms:
        for dt in (-.08, 0, .09):
            ph = np.cumsum(np.full(n, mf(m + dt))) / SR + rng.random(); x += saw(ph)
    return lp(x / len(ms) / 3, cut, 2) * adsr(n, att, .3, .8, .5, hold=d) * v
def rhodes(d, m, v=1.):
    n = int((d + .8) * SR); tn = np.arange(n) / SR; f = mf(m)
    x = np.sin(2 * np.pi * f * tn) * np.exp(-tn / 1.6) + .35 * np.sin(2 * np.pi * f * 2 * tn) * np.exp(-tn / .35) + .12 * np.sin(2 * np.pi * f * 7.1 * tn) * np.exp(-tn / .04)
    return x * (1 + .15 * np.sin(2 * np.pi * 4.5 * tn)) * adsr(n, .003, .2, 1, .3, hold=d) * v
def vibes(d, m, v=1.):
    n = int(1.6 * SR); tn = np.arange(n) / SR; f = mf(m)
    x = np.sin(2 * np.pi * f * tn) * np.exp(-tn / .9) + .3 * np.sin(2 * np.pi * f * 4 * tn) * np.exp(-tn / .2) + .1 * np.sin(2 * np.pi * f * 10 * tn) * np.exp(-tn / .05)
    return x * (1 + .35 * np.sin(2 * np.pi * 5.5 * tn)) * v
def xylo(m, v=1.):
    n = int(.5 * SR); tn = np.arange(n) / SR; f = mf(m)
    return (np.sin(2 * np.pi * f * tn) * np.exp(-tn / .18) + .4 * np.sin(2 * np.pi * f * 3.93 * tn) * np.exp(-tn / .05) + .2 * hp(rng.standard_normal(n), 3000) * np.exp(-tn / .004)) * v
def ks(m, d=1.2, v=1., bright=.5):   # Karplus-Strong nylon string
    n = int(d * SR); f = mf(m); L = int(SR / f); buf = lp(rng.standard_normal(L), 2000 + 4000 * bright); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % L]; buf[i % L] = .5 * (buf[i % L] + buf[(i + 1) % L]) * .996
    return out * v
def tuba(t, d, m, v=1.):
    n = int((d + .08) * SR); tn = np.arange(n) / SR; f = mf(m) * (1 - .06 * np.exp(-tn / .03))
    ph = np.cumsum(f) / SR; x = saw(ph) + .5 * np.sin(2 * np.pi * ph)
    return lp(x, 700) * adsr(n, .02, .1, .7, .06, hold=d) * v
def wobble_lead(notes, v=1.):   # jelly wobble lead: wide, fast vibrato
    return theremin(notes, glide=.04, vib=.7, rate=7.5, bright=.35, v=v)
def brass(d, ms, v=1.):
    n = int((d + .2) * SR); x = np.zeros(n)
    for m in ms:
        for dt in (-.1, .1): ph = np.cumsum(np.full(n, mf(m + dt))) / SR + rng.random(); x += saw(ph)
    e = adsr(n, .01, .15, .5, .15, hold=d); fe = 400 + 3200 * np.exp(-np.arange(n) / SR / .15)
    y = np.zeros(n)
    for i in range(0, n, 256): y[i:i + 256] = lp(x[max(0, i - 2048):i + 256], fe[i])[-len(x[i:i + 256]):]
    return y * e * v / len(ms)
def strings_trem(d, ms, v=1., rise=0):
    n = int(d * SR); x = np.zeros(n); tn = np.arange(n) / SR
    for m in ms:
        for dt in (-.12, 0, .12): ph = np.cumsum(mf(m + dt + rise * tn / d)) / SR + rng.random(); x += saw(ph)
    return lp(x, 2600) * (.55 + .45 * np.sin(2 * np.pi * 13 * tn)) * adsr(n, .08, .1, 1, .02, hold=d - .02) * v / len(ms)
# Drums
def kick(v=1.):
    n = int(.4 * SR); tn = np.arange(n) / SR; f = 45 + 95 * np.exp(-tn / .04)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tn / .18) + .3 * hp(rng.standard_normal(n), 2000) * np.exp(-tn / .003)) * v
def snare(v=1.):
    n = int(.3 * SR); tn = np.arange(n) / SR
    return (bp(rng.standard_normal(n), 1200, 7000) * np.exp(-tn / .07) * .8 + np.sin(2 * np.pi * 190 * tn) * np.exp(-tn / .04) * .6) * v
def hat(v=1., open_=False):
    n = int((.25 if open_ else .06) * SR); tn = np.arange(n) / SR
    return lp(hp(rng.standard_normal(n), 6500), 12000) * np.exp(-tn / (.08 if open_ else .012)) * v
def clap(v=1.):
    n = int(.25 * SR); tn = np.arange(n) / SR; e = sum(np.exp(-np.maximum(tn - k * .011, 0) / .006) * (tn >= k * .011) for k in range(3)) + .5 * np.exp(-tn / .08)
    return bp(rng.standard_normal(n), 900, 5000) * e * v
def crash(v=1., d=2.2):
    n = int(d * SR); tn = np.arange(n) / SR
    x = lp(hp(rng.standard_normal(n), 3500), 11000) * np.exp(-tn / .7) + .25 * sum(np.sin(2 * np.pi * f * tn) for f in (2523, 3811, 5123, 6579)) / 4 * np.exp(-tn / .4)
    return hp(x, 2500) * v
def tom(m=45, v=1.):
    n = int(.5 * SR); tn = np.arange(n) / SR; f = mf(m) * (1 + .5 * np.exp(-tn / .05))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tn / .2) * v
def brush(v=1., d=.18):
    n = int(d * SR); tn = np.arange(n) / SR
    return bp(rng.standard_normal(n), 2500, 9000) * np.sin(np.pi * tn / d) ** 1.5 * v
def ride(v=1.):
    n = int(.9 * SR); tn = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 3000, 9000) * np.exp(-tn / .3) * .8 + .12 * sum(np.sin(2 * np.pi * f * tn + 3 * np.sin(2 * np.pi * f * 1.41 * tn)) for f in (3150, 4870)) / 2 * np.exp(-tn / .25) + lp(hp(rng.standard_normal(n), 5000), 10000) * np.exp(-tn / .02) * .6
    return hp(x, 2500) * v
def rim(v=1.):
    n = int(.08 * SR); tn = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1700 * tn) * np.exp(-tn / .012) + bp(rng.standard_normal(n), 2000, 6000) * np.exp(-tn / .004)) * v
def shaker(v=1.):
    n = int(.09 * SR); tn = np.arange(n) / SR
    return lp(hp(rng.standard_normal(n), 4500), 10000) * np.sin(np.pi * tn / .09) ** 2 * v
def noise_riser(d, v=1.):
    n = int(d * SR); x = rng.standard_normal(n); y = np.zeros(n)
    for i in range(0, n, 512):
        f = 300 * (8000 / 300) ** (i / n); y[i:i + 512] = bp(x[max(0, i - 4096):i + 512], f * .7, min(f * 1.4, 20000))[-len(x[i:i + 512]):]
    return y * (np.arange(n) / n) ** 2 * v
def rev_swell(d, ms, v=1.):
    x = pad(d, ms, 1, 3000, .02)[:int(d * SR)]; e = (np.arange(len(x)) / len(x)) ** 3; return x * e * v

def ir(d=2.0, decay=.45, lpf=5000, pre=.015):
    n = int(d * SR); tn = np.arange(n) / SR
    x = np.stack([lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay), lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay)], 1)
    x[:int(pre * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def spring_ir(d=1.2):   # spring reverb: a "boing" with a bit of dispersion
    n = int(d * SR); tn = np.arange(n) / SR; ch = np.sin(2 * np.pi * (1800 * tn - 700 * tn ** 2)) * np.exp(-tn / .05) * .3
    x = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-tn / .35)[:, None]; x[:, 0] += ch; x[:, 1] += np.roll(ch, 300)
    x = np.stack([bp(x[:, 0], 300, 4500), bp(x[:, 1], 300, 4500)], 1); x[:int(.02 * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def conv(x, h): return np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in range(2)], 1)

D, L, Hm, F, B = BUS['drums'], BUS['lead'], BUS['harm'], BUS['fx'], BUS['bass']
def at(cue, beat): return CUE[cue]['t0'] + beat * BEAT
def mel(notes, base, oct_=0):   # [(beat, beats, 'D5')] → theremin notes
    return [(base + b * BEAT, d * BEAT - .02, M(n) + oct_) for b, d, n in notes]
def drumbar(tb, g=1., hats=True, four=False):
    for k in range(4):
        if k in (0, 2) or four: D.add(kick(1), tb + k * BEAT, .85 * g)
        if k in (1, 3): D.add(snare(1), tb + k * BEAT, .42 * g); D.add(clap(1), tb + k * BEAT, .2 * g)
    if hats:
        for k in range(8): D.add(hat(1), tb + k * BEAT / 2, (.2 if k % 2 else .12) * g, pan=.3)

# —— home: deadpan theremin motif in D minor over soft bass (0–4.5) ——
c = CUE['home']
HOME = [(0, 2, 'D4'), (2, 1, 'A3'), (3, 1, 'Bb3'), (4, 2, 'A3'), (6, 1, 'E4'), (7, 1.5, 'F4')]
t0, x = theremin(mel(HOME, c['t0'] + .5)); L.add(x, t0, .38, pan=-.1)
for k, m in enumerate(['D2', 'D2', 'Bb1', 'A1']): B.add(bass(0, .9, M(m) + 12, 1, 500), c['t0'] + .5 + k * 2 * BEAT, .45)
for k in range(8): D.add(rim(1), c['t0'] + .5 + k * BEAT, .12)

# —— riser: dial click → portal (4.5–6.0) ——
c = CUE['riser']; d = c['t1'] - c['t0']
t0, th = theremin([(c['t0'], .05, M('D3')), (c['t0'] + .05, d - .1, M('A5'))], glide=.4, vib=.45, rate=6.2)
L.add(th * np.linspace(.25, .9, len(th)), t0, .45)
F.add(noise_riser(d, .5), c['t0'], .6)

# —— W1: surf riff (Karplus–Strong, tremolo-picked) + drum machine (6.0–10.0) ——
c = CUE['w1']
D.add(crash(1), c['t0'], .5)
SURF = ['D3', 'D3', 'F3', 'D3', 'G3', 'D3', 'A3', 'G3', 'F3', 'F3', 'E3', 'D3', 'C#3', 'D3', 'E3', 'A2']
for bar in range(2):
    tb = c['t0'] + bar * 2
    drumbar(tb, 1.)
    for k, n in enumerate(SURF): Hm.add(ks(M(n) + 12, .3, 1, .8), tb + k * BEAT / 2 + (.01 if k % 2 else 0), .5, pan=-.25)
    for k in range(8): B.add(bass(0, .22, M(['D2', 'D2', 'F2', 'D2', 'G2', 'D2', 'A1', 'C#2'][k]), 1, 900), tb + k * BEAT / 2, .5)
t0, x = theremin(mel([(0, 1, 'A4'), (1, 1, 'D5'), (2, 2, 'F5'), (4, 1, 'E5'), (5, 1, 'D5'), (6, 2, 'A4')], c['t0'])); L.add(x, t0, .35)
Hm.add(brass(.8, [M('D4'), M('F4'), M('A4')], 1), at('w1', 2), .35)   # stab on the net hit (t = 7.0)
# react1 (9.0–10.0): theremin "aah" swell over a held chord
Hm.add(pad(1.0, [M('D4'), M('F4'), M('A4'), M('C5')], 1, 2400, .05), 9.0, .5)
t0, x = theremin([(9.0, .9, M('A5'))], vib=.5); L.add(x, t0, .3)

# —— W2: brushed swing + vibes (10.0–13.0), one vibes "ding" per cup ——
c = CUE['w2']
SW = [('Gm', [M('G3'), M('Bb3'), M('D4')], M('G2')), ('C7', [M('E3'), M('G3'), M('Bb3')], M('C2')), ('F', [M('F3'), M('A3'), M('C4')], M('F2'))]
for k in range(12):   # walking bass in quarters, ride + brush, Rhodes chord every 2 beats
    tb = c['t0'] + k * BEAT; nm, ch, root = SW[(k // 2) % 3]
    B.add(bass(0, .4, root + [0, 7][k % 2], 1, 700), tb, .45)
    D.add(ride(1), tb, .18); D.add(ride(.7), tb + BEAT * .66, .1)
    if k % 2: D.add(brush(1), tb, .25)
    if k % 2 == 0: Hm.add(rhodes(.9, ch[0] + 12, .6), tb, .18); Hm.add(rhodes(.9, ch[1] + 12, .6), tb, .14); Hm.add(rhodes(.9, ch[2] + 12, .6), tb, .14)
for i, tp in enumerate([e['t'] for e in E['ev'] if e['type'] == 'boing']):
    Hm.add(vibes(.6, M(['D5', 'F5', 'A5', 'C6', 'D6'][i]), 1), tp, .4, pan=.2)

# —— machine-gun (13.0–15.5): the same 4-note stinger, shorter each time ——
c = CUE['mg']
for k, (tc, ln) in enumerate([(13.0, 1.0), (14.0, .75), (14.75, .75)]):
    sp = ln / 4
    for j, n in enumerate(['D5', 'F5', 'A5', 'D6']):
        Hm.add(pluck(0, sp * .9, M(n) - 12 + k * 2, 1, .3, 3500), tc + j * sp, .3, pan=.3 * (1 if j % 2 else -1))
    Hm.add(brass(ln * .5, [M('D4') + k * 2, M('F4') + k * 2, M('A4') + k * 2], 1), tc, .4)
    D.add(kick(1.1), tc, .9); D.add(crash(.7, 1.0), tc, .3)
    for j in range(int(ln / (BEAT / 2))): D.add(hat(1), tc + j * BEAT / 2, .15, pan=.3)
    B.add(bass(0, ln * .9, M('D2') + k * 2, 1, 900), tc, .55)
# fill + react2 (15.5–16.0)
for j in range(4): D.add(tom([52, 48, 45, 41][j], 1), 15.5 + j * BEAT / 4, .55)
D.add(snare(1), 15.875, .4)

# —— W6: the fanfare (16.0–21.5): square arp + theremin + brass + choir "aah" ——
c = CUE['w6']
D.add(crash(1.2, 2.5), c['t0'], .6); D.add(kick(1.3), c['t0'], .9)
FAN = [('D', [M('D4'), M('F#4'), M('A4')], M('D2')), ('G', [M('G3'), M('B3'), M('D4')], M('G1')), ('Bb', [M('Bb3'), M('D4'), M('F4')], M('Bb1')), ('A', [M('A3'), M('C#4'), M('E4')], M('A1'))]
nb = int((c['t1'] - c['t0']) / 2) + 1
for bar in range(nb):
    nm, ch, root = FAN[bar % 4]; tb = c['t0'] + bar * 2
    Hm.add(pad(2.0, [m + 12 for m in ch] + [ch[0]], .9, 2800, .05), tb, .45)          # choir-ish "aah"
    Hm.add(brass(.45, ch, 1), tb, .4); Hm.add(brass(.45, ch, 1), tb + 1.5 * BEAT, .3)
    for k in range(8): B.add(bass(0, .22, root + [12, 12, 19, 24, 12, 12, 19, 22][k], 1, 1100), tb + k * BEAT / 2, .5)
    for k in range(16): Hm.add(pluck(0, .09, (ch + [ch[0] + 12])[k % 4] + 12, 1, .25, 3200), tb + k * BEAT / 4, .12, pan=.35 * (1 if k % 2 else -1))
    drumbar(tb, 1.05)
t0, x = theremin(mel([(0, 2, 'D5'), (2, 1, 'F#5'), (3, 1, 'A5'), (4, 3, 'D6'), (8, 1, 'B5'), (9, 1, 'A5'), (10, 2, 'G5'), (12, 1, 'F5'), (13, 1, 'G5'), (14, 2, 'A5'), (16, 3, 'A5')], c['t0'])); L.add(x, t0, .38)
D.add(crash(1.2, 2.2), at('w6', 2), .45)   # the lift (t = 17.0)

# —— coda (23.0–30): one lonely low theremin note per line, then the slide-whistle drop is foley ——
c = CUE['coda']
t0, x = theremin([(23.0, 2.6, M('D4'))], vib=.25, rate=4.5); L.add(x * np.linspace(1, .4, len(x)), t0, .2)
t0, x = theremin([(26.4, 1.0, M('C#4')), (27.4, 1.2, M('C4'))], glide=.25, vib=.2, rate=4.0); L.add(x, t0, .2)
B.add(bass(0, 1.6, M('D2'), 1, 300), 28.75, .35)

# —— reverb, hard cuts, output ——
room, spr = ir(), spring_ir()
send = {'drums': .08, 'bass': .0, 'lead': .28, 'harm': .22, 'fx': .2}
dry = sum(b.b for b in BUS.values())
wet = conv(sum(BUS[k].b * send[k] for k in ['drums', 'harm', 'fx']), room) * .9 + conv(BUS['lead'].b * send['lead'], spr) * 1.1
out = dry + wet
cut = CUE['w6']['t1']; a, b = int(cut * SR), int(CUE['coda']['t0'] * SR); f = int(.01 * SR)
out[a:b] = 0; out[a - f:a] *= np.linspace(1, 0, f)[:, None]          # silence is the punchline: reverb tails cut too
out = np.stack([hp(out[:, c], 35) for c in range(2)], 1)
pk = np.abs(out).max(); out = out / pk * .89
sf.write(os.path.join(HERE, 'music', 'score.wav'), out.astype(np.float32), SR)
X = np.abs(np.fft.rfft(out.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); tot = X.sum()
for lo, hi in [(20, 120), (120, 500), (500, 2000), (2000, 8000), (8000, 20000)]: print(f'{lo:>5}-{hi:<5} Hz  {10 * np.log10(X[(fr >= lo) & (fr < hi)].sum() / tot):6.1f} dB')
print('score.wav', DUR)
