"""Original synthesized score → out/score.wav (48 kHz stereo, film length). Cue times come from events.json (story.js).
drone (low quake pedal) → rise (theremin climbs, three crystal hits) → chase (120 bpm D minor: drum machine, analog bass,
square arp, theremin theme, tremolo strings rising) → hard cut to silence at 18.5 → home (toy-piano lullaby in F, brushed shuffle).
Usage: python score.py"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']
CUE = {e['name']: e for e in E['ev'] if e['type'] == 'cue'}
SR = 48000; N = int(DUR * SR); BEAT = .5
rng = np.random.default_rng(11)

def tt(d): return np.arange(int(round(d * SR))) / SR
def mf(m): return 440 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
def M(s): n, o = (s[:2], s[2:]) if len(s) > 2 and s[1] in '#b' else (s[:1], s[1:]); return 12 * (int(o) + 1) + NOTE[n]
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def env(n, a=.005, r=.08, hold=None):
    i = np.arange(n) / SR; h = (n / SR - r) if hold is None else hold
    return np.clip(i / max(a, 1e-4), 0, 1) * np.clip(1 - (i - h) / r, 0, 1)
def saw(ph): return 2 * (ph % 1) - 1
def sq(ph, w=.5): return np.where(ph % 1 < w, 1., -1.)

class Bus:
    def __init__(s): s.b = np.zeros((N, 2))
    def add(s, x, at, g=1., pan=0.):
        st = int(round(at * SR))
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
        if st < 0: x = x[-st:]; st = 0
        e = min(N, st + len(x))
        if e > st: s.b[st:e] += x[:e - st] * g
B = {k: Bus() for k in ['drums', 'bass', 'lead', 'harm', 'fx']}

# —— instruments ——
def theremin(notes, glide=.07, vib=.32, rate=5.7, bright=.14):
    t0 = notes[0][0]; t1 = max(t + d for t, d, _ in notes) + .25; n = int((t1 - t0) * SR)
    target = np.full(n, float(notes[0][2])); amp = np.zeros(n); vib_env = np.zeros(n)
    for t, d, m in notes:
        a = int((t - t0) * SR); L = int((d + .12) * SR); target[a:] = m
        e = env(L, .035, .12, d); amp[a:a + L] = np.maximum(amp[a:a + L], e[:n - a])
        w = np.clip((np.arange(L) / SR - .15) / .25, 0, 1); vib_env[a:a + L] = np.maximum(vib_env[a:a + L], w[:n - a])   # vibrato fades in after the onset
    k = 1 - np.exp(-1 / (glide * SR)); mid = lfilter([k], [1, -(1 - k)], target, zi=[target[0] * (1 - k)])[0]   # portamento
    f = mf(mid + vib * vib_env * np.sin(np.arange(n) / SR * rate * 2 * np.pi)); ph = np.cumsum(f) / SR
    return t0, lp((np.sin(2 * np.pi * ph) + bright * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)) * amp, 5000)
def bass(d, m, v=1.):
    n = int((d + .05) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    x = .6 * saw(ph) + .5 * np.sin(2 * np.pi * ph * 2) + .3 * np.sin(2 * np.pi * ph * 3)   # 2nd/3rd harmonics so it speaks on small speakers
    return lp(x, 900) * env(n, .004, .05, d) * v
def sqpl(d, m, v=1., w=.3): n = int((d + .1) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR; return lp(sq(ph, w) * env(n, .002, .08, d) * np.exp(-np.arange(n) / SR / .18), 3000) * v
def strings_trem(d, ms, rise=0., v=1.):
    n = int(d * SR); x = np.zeros(n); i = np.arange(n) / SR
    for m in ms:
        for dt in (-.12, 0, .12): x += saw(np.cumsum(mf(m + dt + rise * i / d)) / SR + rng.random())
    return lp(x, 2600) * (.55 + .45 * np.sin(2 * np.pi * 13 * i)) * env(n, .08, .02) * v / len(ms)
def toy(m, v=1.):   # toy piano: bright, inharmonic tines, short
    n = int(1.2 * SR); i = np.arange(n) / SR; f = mf(m)
    return (np.sin(2 * np.pi * f * i) * np.exp(-i / .55) + .5 * np.sin(2 * np.pi * f * 2.76 * i) * np.exp(-i / .12) + .25 * np.sin(2 * np.pi * f * 5.4 * i) * np.exp(-i / .04)) * v
def kick(v=1.): n = int(.4 * SR); i = np.arange(n) / SR; return (np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-i / .04)) / SR) * np.exp(-i / .18)) * v
def snare(v=1.): n = int(.3 * SR); i = np.arange(n) / SR; return (bp(rng.standard_normal(n), 1200, 7000) * np.exp(-i / .07) * .8 + np.sin(2 * np.pi * 190 * i) * np.exp(-i / .04) * .6) * v
def hat(v=1.): n = int(.06 * SR); i = np.arange(n) / SR; return bp(rng.standard_normal(n), 6000, 11000) * np.exp(-i / .012) * v   # band-passed, no square-wave fizz
def brush(v=1., d=.2): n = int(d * SR); i = np.arange(n) / SR; return bp(rng.standard_normal(n), 2500, 9000) * np.sin(np.pi * i / d) ** 1.5 * v
def hit(v=1.):   # orchestral-ish synth stab for the crystals
    n = int(1.4 * SR); i = np.arange(n) / SR; x = sum(saw(np.cumsum(np.full(n, mf(m))) / SR + rng.random()) for m in (M('D3'), M('A3'), M('D4'), M('F4')))
    return (lp(x, 2500) * np.exp(-i / .35) * .25 + np.pad(kick(1.2), (0, n - int(.4 * SR)))) * v
def at(cue, b): return CUE[cue]['t0'] + b * BEAT

# ——— drone 0–1.5: low pedal under the quake ———
c = CUE['drone']; n = int((c['t1'] - c['t0'] + .3) * SR); i = np.arange(n) / SR
B['harm'].add(lp(saw(np.cumsum(np.full(n, mf(M('D2')))) / SR) + saw(np.cumsum(np.full(n, mf(M('D2') + .1))) / SR), 400) * env(n, .6, .3) * .25, 0)

# ——— rise 1.5–6.0: the theremin climbs out of the sea ———
c = CUE['rise']
t0, th = theremin([(c['t0'], 1.0, M('D3')), (c['t0'] + 1.0, .9, M('F3')), (c['t0'] + 1.9, 1.0, M('A3')), (c['t0'] + 2.9, 1.5, M('C#4'))], glide=.25, vib=.4)
B['lead'].add(th, t0, .5)
for k, t in enumerate([3.5, 4.0, 4.5]): B['fx'].add(hit(.7 + k * .15), t, 1, [-.3, .3, 0][k])
B['bass'].add(bass(4.0, M('D2'), .6), c['t0'])
B['harm'].add(strings_trem(c['t1'] - 4.6, [M('A3'), M('D4'), M('F4')], 0, .5), 4.6)

# ——— chase 6.0–18.5 at 120 bpm, D minor ———
c = CUE['chase']; bars = int((c['t1'] - c['t0']) / (4 * BEAT)) + 1
prog = [M('D2'), M('D2'), M('Bb1'), M('A1')]
for bar in range(bars):
    root = prog[bar % 4]
    for b8 in range(8):
        t = at('chase', bar * 4 + b8 * .5)
        if t >= c['t1']: break
        B['bass'].add(bass(.22, root + (12 if b8 % 4 == 3 else 0), .7), t)
        if b8 % 2 == 0: B['drums'].add(kick(1 if b8 % 4 == 0 else .7), t)
        if b8 in (2, 6): B['drums'].add(snare(.7), t)
        B['drums'].add(hat(.35 if b8 % 2 else .2), t, 1, .3)
    for s16 in range(16):   # square arp
        t = at('chase', bar * 4 + s16 * .25)
        if t >= c['t1']: break
        arp = [0, 3, 7, 12, 7, 3, 10, 7] if root == M('D2') else ([0, 4, 7, 12, 7, 4, 10, 7] if root == M('Bb1') else [0, 4, 7, 10, 13, 10, 7, 4])
        B['harm'].add(sqpl(.11, root + 24 + arp[s16 % 8], .18), t, 1, -.25)
# theremin theme (original): D–A–C–B♭–A–G–F–E, answered a step higher
mel = [(0, 1.5, 'D4'), (1.5, .5, 'A4'), (2, 1, 'C5'), (3, 1, 'Bb4'), (4, 1.5, 'A4'), (5.5, .5, 'G4'), (6, 1, 'F4'), (7, 1, 'E4'),
       (8, 1.5, 'F4'), (9.5, .5, 'C5'), (10, 1, 'Eb5'), (11, 1, 'D5'), (12, 2, 'C#5'), (14, 2, 'A4'),
       (16, 1, 'D5'), (17, 1, 'F5'), (18, 2, 'E5'), (20, 4, 'D5')]
t0, th = theremin([(at('chase', b), d * BEAT, M(m)) for b, d, m in mel])
B['lead'].add(th, t0, .42)
B['harm'].add(strings_trem(18.5 - 13.5, [M('D4'), M('F4'), M('A4')], 5, .55), 13.5)   # rising tremolo strings into the panic
for t in (13.45, 16.0): B['fx'].add(hit(1.0), t)

# hard cut at the silence: reverb is added later, so cut the wet bus too (below)
CUT = 18.5

# ——— home 20.5–31: toy-piano lullaby in F, brushed shuffle ———
c = CUE['home']
lull = [(0, 'C6'), (1, 'A5'), (2, 'F5'), (3, 'A5'), (4, 'C6'), (5, 'D6'), (6, 'C6'), (8, 'Bb5'), (9, 'G5'), (10, 'E5'), (11, 'G5'), (12, 'Bb5'), (13, 'C6'), (14, 'A5'),
        (16, 'C6'), (17, 'A5'), (18, 'F5'), (19, 'A5'), (20, 'D6'), (21, 'C6'), (22, 'A5'), (24, 'G5')]
for b, m in lull:
    t = at('home', .5 + b * .5)
    if t < 30.0: B['lead'].add(toy(M(m), .5), t, 1, .15)
chords = [(M('F3'), [M('A3'), M('C4')]), (M('C3'), [M('Bb3'), M('E4')]), (M('Bb2'), [M('D4'), M('F4')]), (M('C3'), [M('G3'), M('E4')])]
for k in range(5):
    t = at('home', .5 + k * 4)
    if t >= 30.0: break
    r, top = chords[k % 4]
    B['bass'].add(bass(1.6, r, .35), t)
    for j, m in enumerate(top): B['harm'].add(toy(m, .22), t + .5 + j * .04, 1, -.2)
for k in range(int((30.0 - c['t0']) / BEAT)):
    t = at('home', .5 + k); B['drums'].add(brush(.18, .28), t, 1, .2)
    B['drums'].add(brush(.1, .12), t + BEAT * .66, 1, .2)
# button: held F chord + one theremin note as the glass ripples again
for m in (M('F4'), M('A4'), M('C5')): B['harm'].add(toy(m, .3), 30.0)
t0, th = theremin([(30.0, .9, M('F5'))], vib=.5); B['lead'].add(th, t0, .3)

# —— reverb (room for drums/harm/fx, spring for the lead) ——
def ir(d, tau, lo=200, hi=6000):
    n = int(d * SR); i = np.arange(n) / SR; x = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-i / tau)[:, None]
    x = np.stack([bp(x[:, 0], lo, hi), bp(x[:, 1], lo, hi)], 1); x[:int(.012 * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def conv(x, h): return np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in range(2)], 1)
dry = sum(b.b for b in B.values())
wet = conv(B['drums'].b * .08 + B['harm'].b * .22 + B['fx'].b * .2, ir(1.4, .35)) * .9 + conv(B['lead'].b * .28, ir(1.2, .3, 300, 4500)) * 1.1
mix = dry + wet
a, b = int(CUT * SR), int(c['t0'] * SR); f = int(.01 * SR)   # silence is the punchline: tails cut too
mix[a - f:a] *= np.linspace(1, 0, f)[:, None]; mix[a:b] = 0
mix = mix / (np.abs(mix).max() + 1e-9) * .9
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/score.wav'), mix.astype(np.float32), SR)
print('score', mix.shape, 'peak', np.abs(mix).max())
