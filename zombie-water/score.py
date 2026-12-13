"""Original synthesized score → out/score.wav (48k stereo, film length). Cue times come from events.json.
Theremin lead (glide + late vibrato + spring reverb), analog bass, square arpeggio, retro drum machine, tremolo strings for panic.
D minor, 120 BPM: every cut in a cue lands on the half-second grid that starts at the cue."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']
CUE = {e['name']: e for e in E['ev'] if e['type'] == 'cue'}
SR = 48000; N = int(DUR * SR); B = .5
rng = np.random.default_rng(3)
def tt(d): return np.arange(int(round(d * SR))) / SR
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, f): return sosfilt(butter(2, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def env(n, a=.005, r=.08):
    e = np.ones(n); A, R = min(n, int(a * SR)), min(n, int(r * SR)); e[:A] = np.linspace(0, 1, A); e[n - R:] *= np.linspace(1, 0, R); return e
saw = lambda ph: 2 * (ph % 1) - 1
sq = lambda ph, w=.5: np.where(ph % 1 < w, 1., -1.)
class Bus:
    def __init__(s): s.b = np.zeros((N, 2))
    def add(s, x, at, g=1., pan=0.):
        st = int(round(at * SR)); l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
        e = min(N, st + len(x))
        if e > st: s.b[st:e, 0] += x[:e - st] * g * l; s.b[st:e, 1] += x[:e - st] * g * r
    def cut(s, a, b): s.b[int(a * SR):int(b * SR)] = 0
drums, bass, lead, harm = Bus(), Bus(), Bus(), Bus()

def kick(): d = .3; t = tt(d); return np.sin(2 * np.pi * np.cumsum(50 + 110 * np.exp(-t / .03)) / SR) * np.exp(-t / .09)
def snare(): d = .2; t = tt(d); return bp(rng.standard_normal(len(t)), 900, 7000) * np.exp(-t / .05) * .7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / .03) * .5
def hat(o=False): d = .12 if o else .04; t = tt(d); return bp(rng.standard_normal(len(t)), 7000, 12000) * np.exp(-t / (.04 if o else .012)) * .4   # band-passed noise, no square-wave fizz
def bassnote(d, m, v=1.):
    t = tt(d + .04); ph = np.cumsum(np.full(len(t), mf(m))) / SR
    x = .6 * saw(ph) + .5 * np.sin(2 * np.pi * ph) + .25 * np.sin(4 * np.pi * ph)   # 2nd/3rd harmonics so it speaks on phones
    return lp(x, 900 * (.4 + .6 * np.exp(-t / .1))[0] + 300) * env(len(t), .004, .04) * v
def arp(d, m, v=1.): t = tt(d); ph = np.cumsum(np.full(len(t), mf(m))) / SR; return lp(sq(ph, .3), 3200) * np.exp(-t / .09) * v
def theremin(notes, vib=.3, v=1.):
    t0 = notes[0][0]; t1 = max(a + d for a, d, _ in notes) + .3; n = int((t1 - t0) * SR)
    target = np.full(n, float(notes[0][2])); amp = np.zeros(n); vibe = np.zeros(n)
    for a, d, m in notes:
        i, j = int((a - t0) * SR), int((a + d - t0) * SR); target[i:] = m
        amp[i:j] = np.maximum(amp[i:j], env(j - i, .04, .1)); w = np.clip((np.arange(j - i) / SR - .15) / .25, 0, 1); vibe[i:j] = np.maximum(vibe[i:j], w)
    k = 1 - np.exp(-1 / (.07 * SR)); mid = lfilter([k], [1, -(1 - k)], target, zi=[target[0] * (1 - k)])[0]
    ph = np.cumsum(mf(mid + vib * vibe * np.sin(2 * np.pi * 5.6 * np.arange(n) / SR))) / SR
    return t0, lp((np.sin(2 * np.pi * ph) + .14 * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)) * lp(amp, 40), 5000) * v
def trem_strings(d, ms, v=1.):
    t = tt(d); x = sum(saw(np.cumsum(np.full(len(t), mf(m + dt))) / SR + rng.random()) for m in ms for dt in (-.07, .06))
    return lp(x, 2600) * (.55 + .45 * np.sin(2 * np.pi * 12 * t)) * np.minimum(1, t / .3) * v
def drone(d, m, v=1.):
    t = tt(d); ph = np.cumsum(np.full(len(t), mf(m))) / SR; return lp(saw(ph) + saw(ph * 1.005), 500) * np.minimum(1, t / .8) * v

D, F, A, C, Bb, G, E_ = 50, 53, 57, 48, 46, 55, 52
# —— hook: low drone + a theremin rising out of the siren ——
h = CUE['hook']; bass.add(drone(h['t1'] - h['t0'], D - 12 + 12, .25), h['t0'])
t0, x = theremin([(0.3, 1.2, 62), (1.5, 1.3, 69)], vib=.5, v=.45); lead.add(x, t0, pan=.1)
# —— theme: 120 BPM, 20 beats; hard cut at its end ——
def groove(c, beats, busy=False):
    s = c['t0']; prog = [D, D, Bb, Bb, G, G, A, A]
    for b in range(beats):
        tb = s + b * B
        if b % 2 == 0 or busy: drums.add(kick(), tb, .9)
        if b % 2 == 1: drums.add(snare(), tb, .6)
        for k in range(4 if busy else 2): drums.add(hat(k == 2 and not busy), tb + k * B / (4 if busy else 2), .5, .3)
        root = prog[(b // 2) % 8]
        for k in range(2): bass.add(bassnote(B / 2 - .02, root - 12 + (12 if k == 1 and busy else 0), .7), tb + k * B / 2)
        for k in range(4): arp_n = [0, 3, 7, 12][(b * 4 + k) % 4] + (3 if root in (Bb, G) else 0) * 0; harm.add(arp(B / 4, root + 12 + arp_n + (1 if root == A and arp_n == 3 else 0), .22), tb + k * B / 4, pan=(-.4 if k % 2 else .4))
th = CUE['theme']; groove(th, 20)
s = th['t0']   # main motif: D5 up to A5, then a chromatic sigh down
mel = [(0, 1, 74), (1, .5, 77), (1.5, .5, 76), (2, 1, 74), (3, 1, 69), (4, 1, 70), (5, .5, 69), (5.5, .5, 68), (6, 2, 69),
       (8, 1, 74), (9, .5, 77), (9.5, .5, 79), (10, 1, 81), (11, 1, 80), (12, 1, 79), (13, 1, 77), (14, 1, 76), (15, 1, 73), (16, 1.5, 74), (18, 1.5, 69)]
t0, x = theremin([(s + a * B, d * B, m) for a, d, m in mel], v=.5); lead.add(x, t0, pan=.1)
# —— machine-gun: busier groove, a stinger on every cut, panic strings from the scream ——
mc = CUE['machine']; groove({'t0': mc['t0']}, 9, busy=True)
for c in [15.1, 16.1, 17.1, 17.6, 18.1, 18.6, 18.85, 19.1]:
    t0, x = theremin([(c, .2, 81), (c + .2, .15, 74)], vib=0, v=.35); lead.add(x, t0, pan=.15)
harm.add(trem_strings(mc['t1'] - 19.6, [62, 65, 69], .14) * np.linspace(.5, 1.4, int((mc['t1'] - 19.6) * SR)), 19.6)
bass.add(drone(mc['t1'] - 19.6, 38 + 12, .35), 19.6)
for b in range(4): drums.add(kick(), 19.6 + b * B, .8); drums.add(snare(), 19.6 + b * B + .25, .35)
# —— outro: the theme, slow and tender, over a soft pad; a button on the last blink ——
o = CUE['outro']
t0, x = theremin([(o['t0'] + .2, 1.0, 69), (o['t0'] + 1.2, .5, 74), (o['t0'] + 1.7, .5, 77), (o['t0'] + 2.2, 1.2, 76)], v=.35); lead.add(x, t0, pan=.1)
harm.add(trem_strings(3.3, [62, 65, 69], .05), o['t0'])
STING = 29.85
drums.add(kick(), STING, 1.); drums.add(snare(), STING, .5)
t0, x = theremin([(STING, .12, 74), (STING + .12, .5, 86)], vib=.8, v=.5); lead.add(x, t0, pan=.1)
for m in (38, 50): bass.add(bassnote(.5, m, .8), STING)

# spring reverb on the lead, room on the rest
def verb(x, d=1.6, dec=.45, pre=.02):
    t = tt(d); ir = rng.standard_normal(len(t)) * np.exp(-t / dec); ir[:int(pre * SR)] = 0; ir = lp(ir, 5000)
    ir += np.sin(2 * np.pi * 9 * t) * np.exp(-t / .2) * .02; ir /= np.abs(ir).sum() ** .5 * 6
    return np.stack([fftconvolve(x[:, c], ir)[:N] for c in range(2)], 1)
mix = drums.b * .8 + bass.b * .9 + harm.b * .8 + lead.b + verb(lead.b, 1.4, .35) * .6 + verb(harm.b, 1.0, .25) * .3
# silences are the punchline: hard-cut music *and* reverb tails
for a, b in [(CUE['theme']['t1'], CUE['machine']['t0']), (CUE['machine']['t1'], CUE['outro']['t0'])]:
    i, j = int(a * SR), int(b * SR); f = int(.006 * SR); mix[i - f:i] *= np.linspace(1, 0, f)[:, None]; mix[i:j] = 0
mix = mix / np.abs(mix).max() * .9
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/score.wav'), mix.astype(np.float32), SR)
print('score', round(DUR, 2), 's')
