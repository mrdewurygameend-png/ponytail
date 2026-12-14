"""Original synth score → out/score.wav: theremin lead, analogue bass, square arp, drum machine (STYLE.md §7).
Sections come from events.json cues: A intro/title, B rule 6 groove, (silence), C rule 7 panic, (silence), D rule 8 warm."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']
CUE = [(e['t'], e['name']) for e in E['ev'] if e['type'] == 'cue']
SR = 48000; N = int(DUR * SR); BPM = 112; B = 60 / BPM
rng = np.random.default_rng(7)
out = np.zeros((N, 2))

def tt(d): return np.arange(int(round(d * SR))) / SR
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, f): return sosfilt(butter(2, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def env(n, a=.005, r=.1):
    e = np.ones(n); A, R = min(n, int(a * SR)), min(n, int(r * SR)); e[:A] = np.linspace(0, 1, A); e[n - R:] *= np.linspace(1, 0, R); return e
def add(x, at, g=1., pan=0.):
    s = int(at * SR); e = min(N, s + len(x))
    if e <= s: return
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    out[s:e, 0] += x[:e - s] * g * l; out[s:e, 1] += x[:e - s] * g * r
def sq(ph, w=.5): return np.where(ph % 1 < w, 1., -1.)
def saw(ph): return 2 * (ph % 1) - 1

# —— instruments ——
def theremin(notes, v=1.):
    """notes: [(t, dur, midi)] legato with portamento and late vibrato"""
    t0 = notes[0][0]; t1 = max(t + d for t, d, _ in notes) + .3; n = int((t1 - t0) * SR)
    tgt = np.full(n, float(notes[0][2])); amp = np.zeros(n); vib = np.zeros(n)
    for t, d, m in notes:
        a, b = int((t - t0) * SR), int((t + d - t0) * SR); tgt[a:] = m; L = b - a + int(.15 * SR)
        amp[a:a + L] = np.maximum(amp[a:a + L], env(L, .04, .15)[:n - a])
        w = np.clip((np.arange(L) / SR - .15) / .25, 0, 1); vib[a:a + L] = np.maximum(vib[a:a + L], w[:n - a])
    k = 1 - np.exp(-1 / (.07 * SR)); mid = lfilter([k], [1, -(1 - k)], tgt, zi=[tgt[0] * (1 - k)])[0]
    f = mf(mid + .32 * vib * np.sin(2 * np.pi * 5.7 * np.arange(n) / SR)); ph = np.cumsum(f) / SR
    x = np.sin(2 * np.pi * ph) + .14 * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)
    add(lp(x * amp, 5000) * v, t0)
def bass(t, d, m, v=1.):
    n = int((d + .05) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    x = .6 * saw(ph) + .5 * np.sin(2 * np.pi * ph) + .25 * np.sin(4 * np.pi * ph)   # harmonics so it speaks on phones
    add(lp(x, 700) * env(n, .004, .06) * v, t)
def arp(t, d, m, v=1.):
    n = int((d + .08) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    add(lp(sq(ph, .3), 3000) * np.exp(-np.arange(n) / SR / .12) * v, t, pan=.25)
def pad(t, d, ms, v=1., trem=0):
    n = int(d * SR); x = np.zeros(n)
    for m in ms:
        for dt in (-.07, .07): x += saw(np.cumsum(np.full(n, mf(m + dt))) / SR + rng.random())
    if trem: x *= .6 + .4 * np.sin(2 * np.pi * trem * np.arange(n) / SR)
    add(lp(x, 1800) * env(n, .25, .4) * v / len(ms), t, pan=-.2)
def kick(t, v=1.):
    d = .35; x = tt(d); f = 50 + 110 * np.exp(-x / .03); add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / .12) * v, t)
def snare(t, v=1.):
    d = .2; x = tt(d); n = rng.standard_normal(len(x))
    add((bp(n, 1500, 7000) * np.exp(-x / .06) + np.sin(2 * np.pi * 190 * x) * np.exp(-x / .04) * .6) * v, t)
def hat(t, v=1.):
    d = .06; x = tt(d); add(hp(rng.standard_normal(len(x)), 7000) * np.exp(-x / .015) * v * .5, t, pan=-.3)
def crash(t, v=1.):
    d = 1.6; x = tt(d); add(bp(rng.standard_normal(len(x)), 3000, 12000) * np.exp(-x / .5) * v * .6, t)
def riser(t, d, v=1.):
    x = tt(d); n = rng.standard_normal(len(x)); y = np.zeros_like(n)
    for i in range(0, len(n), 2400): f = 300 + 5000 * (i / len(n)) ** 2; y[i:i + 2400] = bp(n[max(0, i - 4800):i + 2400], f, f * 1.6)[-len(y[i:i + 2400]):]
    add(y * (x / d) ** 2 * v, t)

cue = dict((n, t) for t, n in CUE)
A, Bt, C, D = cue['A'], cue['B'], cue['C'], cue['D']
STOPS = sorted(t for t, n in CUE if n == 'stop')

# —— A: hook and title (E minor) ——
pad(A, .95, [40, 47], .5); riser(A + .1, .8, .5)
HIT = .9
kick(HIT, 1.2); crash(HIT, .7); theremin([(HIT, .5, 64), (HIT + .5, .9, 71)], .8)
for k in range(int((Bt - HIT) / (B / 2))):
    t = HIT + k * B / 2; arp(t, B / 2, [52, 55, 59, 64, 59, 55, 52, 55][k % 8], .35)
    if k % 2 == 0: bass(t, B / 2 - .02, 40, .5)
ST = 4.0   # title stinger
snare(ST - .25, .4); snare(ST - .12, .6); kick(ST, 1.1); crash(ST, .5)
theremin([(ST, .25, 76), (ST + .27, .25, 74), (ST + .54, .25, 71), (ST + .81, 1.2, 67)], .9)

# —— B: rule 6 groove ——
bl = [40, 40, 43, 45, 47, 47, 46, 45]
for k in range(int((STOPS[0] - Bt) / B) + 1):
    t = Bt + k * B
    if k % 2 == 0: kick(t)
    else: snare(t, .7)
    hat(t); hat(t + B / 2, .7)
    bass(t, B * .9, bl[k % 8], .7)
    arp(t, B / 2, [64, 67, 71, 67][k % 4], .22); arp(t + B / 2, B / 2, [71, 74, 71, 67][k % 4], .18)
theremin([(Bt + B * 4, B * 2, 71), (Bt + B * 6, B, 70), (Bt + B * 7, B * 3, 67), (Bt + B * 12, B * 2, 64), (Bt + B * 14, B * 2, 66)], .55)

# —— C: rule 7 panic (same tempo, tremolo strings, 16th hats) ——
for k in range(int((STOPS[1] - C) / B) + 1):
    t = C + k * B
    kick(t, .9) if k % 2 == 0 else snare(t, .75)
    for j in range(4): hat(t + j * B / 4, .5 + .3 * (j == 0))
    bass(t, B / 2 - .02, [40, 41, 40, 43][k % 4], .7); bass(t + B / 2, B / 2 - .02, 52, .4)
for k in range(4): pad(C + k * B * 4, B * 4, [52 + k, 55 + k, 59 + k], .45, trem=12)
RIP = 19.85; kick(RIP, 1.4); crash(RIP, 1.0); theremin([(RIP, .35, 79), (RIP + .35, .8, 67)], .8)

# —— D: rule 8 warm (G major), ends on a held chord ——
for k in range(int((DUR - D) / B)):
    t = D + k * B
    if k % 4 == 0: kick(t, .6)
    if k % 2 == 1: hat(t, .4)
    bass(t, B * .9, [43, 43, 48, 50][(k // 4) % 4], .45)
for k, ch in enumerate([[55, 59, 62], [55, 60, 64], [57, 62, 66], [55, 59, 62]]): pad(D + k * B * 4, B * 4 + .3, ch, .35)
theremin([(D, B * 2, 71), (D + B * 2, B, 74), (D + B * 3, B * 3, 79), (D + B * 6, B, 78), (D + B * 7, B, 76), (D + B * 8, B * 2, 74), (D + B * 10, B * 2, 71), (D + B * 12, B * 4, 72), (D + B * 16, B * 4, 74)], .7)
CT = 32.8; kick(CT, .9); crash(CT, .5); pad(CT, DUR - CT, [43, 55, 59, 62, 67], .6)
theremin([(CT, .3, 79), (CT + .3, 2.6, 83)], .6)

# —— hard cuts into silence, reverb tails included (STYLE.md §7) ——
out *= 1
for s in STOPS:
    a = int(s * SR); nxt = min([t for t, n in CUE if t > s and n != 'stop'] + [DUR]); b = int(nxt * SR)
    f = int(.01 * SR); out[a - f:a] *= np.linspace(1, 0, f)[:, None]; out[a:b] = 0
# spring-ish reverb, then cut again so silences stay silent
ir = np.zeros(int(.9 * SR)); ir[0] = 1; tap = np.arange(len(ir)) / SR
ir += rng.standard_normal(len(ir)) * np.exp(-tap / .25) * .05
wet = np.stack([fftconvolve(out[:, c], ir)[:N] for c in range(2)], 1)
for s in STOPS:
    a = int(s * SR); nxt = min([t for t, n in CUE if t > s and n != 'stop'] + [DUR]); wet[a:int(nxt * SR)] = 0
fo = int(.7 * SR); wet[-fo:] *= np.linspace(1, 0, fo)[:, None]
wet = wet / (np.abs(wet).max() + 1e-9) * .8
sf.write(os.path.join(HERE, 'out/score.wav'), wet.astype(np.float32), SR)
print('score ok', DUR)
