"""Mix: synthesized foley (story.json sfx) + voices (voices/) + score (ducked under dialogue) + room tone → mix.wav
Usage: LIB=<library> python mix.py"""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, whoosh, pop, thump, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'story.json'), encoding='utf-8'))
DUR, END = S['dur'], S['end']; N = int(DUR * SR)
rng = np.random.default_rng(7)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def sweep(f0, f1, d, curve=1.0): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** curve); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def beep(f, d, v=1.): tt = t_(d); return np.sign(np.sin(2 * np.pi * f * tt)) * .5 * np.minimum(1, (d - tt) / .01) * np.minimum(1, tt / .003) * v
def seq(parts):   # [(offset, sound)] → one buffer
    n = max(int(o * SR) + len(x) for o, x in parts); out = np.zeros(n)
    for o, x in parts: out[int(o * SR):int(o * SR) + len(x)] += x
    return out

def crinkle(d=.6):
    x = bp(nz(d), 2500, 9000) * (rng.random(int(round(d * SR))) > .985) * 3
    return norm(lp(x, 10000) + bp(nz(d), 1500, 5000) * np.sin(np.pi * t_(d) / d) * .25)
def crunch(v=1., n=6, d=.22):
    out = np.zeros(int(d * SR))
    for k in range(n):
        s = int(rng.random() * (d - .05) * SR); b = bp(nz(.04), 800, 6000) * env_exp(.04, .006); out[s:s + len(b)] += b * (1 - s / len(out))
    return norm(out + lp(thump(.6, 90)[:len(out)], 800) * .4) * v
TYPES = {
    'tag': lambda: seq([(k / 12, np.sin(2 * np.pi * 3200 * t_(.035)) * env_exp(.035, .008)) for k in range(4)]),
    'crinkle': crinkle,
    'pull': lambda: norm(bp(nz(.25), 900, 4000) * np.sin(np.pi * t_(.25) / .25) ** 2) * .6,
    'crunch_big': lambda: seq([(0, crunch(1, 10, .28)), (.3, crunch(.5, 4, .15)), (.55, crunch(.45, 4, .15)), (.8, crunch(.35, 3, .15))]),
    'chew': lambda: np.zeros(10),
    'crunch_small': lambda: seq([(0, crunch(.55, 4, .15)), (.35, crunch(.3, 3, .12))]),
    'beep_happy': lambda: seq([(0, beep(880, .08)), (.11, beep(1320, .14))]),
    'wipe': lambda: norm(whoosh(.45) + sweep(300, 1600, .45, .7) * np.sin(np.pi * t_(.45) / .45) * .35),
    'sweat': lambda: norm(sweep(2400, 700, .12) * env_exp(.12, .05)) * .6,
    'whoosh': lambda: whoosh(.35) * .8,
    'beep_confused': lambda: seq([(0, beep(700, .12)), (.15, np.sign(sweep(500, 900, .3, 2)) * .5 * np.linspace(1, 0, int(.3 * SR)))]),
    'boing': lambda: norm(np.sin(2 * np.pi * np.cumsum(180 * (1 + .35 * np.sin(2 * np.pi * 16 * t_(.6)) * np.exp(-t_(.6) / .25))) / SR) * env_exp(.6, .2)) * .7,
    'rip': lambda: norm(bp(nz(.38), 1200, 7000) * (.4 + .6 * (rng.random(int(round(.38 * SR))) > .6)) * np.minimum(1, t_(.38) / .01) * env_exp(.38, .16)),
    'puff': lambda: norm(lp(nz(.7), 900) * np.sin(np.pi * t_(.7) / .7) ** 2) * .8,
    'beep_shock': lambda: seq([(0, beep(1600, .06)), (.08, beep(1600, .06)), (.16, np.sign(sweep(1800, 400, .35)) * .5 * np.linspace(1, 0, int(.35 * SR)))]),
    'beep_scream': lambda: np.sign(np.sin(2 * np.pi * np.cumsum(1500 + 500 * np.sin(2 * np.pi * 18 * t_(.7))) / SR)) * .4 * np.linspace(1, 0, int(round(.7 * SR))),
}
GAIN = {'tag': .25, 'crinkle': .5, 'pull': .5, 'crunch_big': .9, 'crunch_small': .7, 'beep_happy': .3, 'wipe': .55, 'sweat': .35, 'whoosh': .5,
        'beep_confused': .28, 'boing': .5, 'rip': .85, 'puff': .6, 'beep_shock': .3, 'beep_scream': .25, 'chew': 0}
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
for e in S['sfx']:
    add(sfxb, lp(TYPES[e['s']](), 14000), e['t'], GAIN[e['s']], .25 if e['s'].startswith('beep') else 0)

# room tone: fridge hum + air; the empty-pack moment gets a hollow wind
tt = t_(DUR)
room = (np.sin(2 * np.pi * 120 * tt) * .25 + np.sin(2 * np.pi * 240 * tt) * .08) * .012 + lp(nz(DUR), 600) * .012
amb[:, 0] += room; amb[:, 1] += room
wd = 28.85 - 25.3; wind = lp(np.cumsum(nz(wd)) / 300, 500); wind = wind - uniform_filter1d(wind, 4800)
add(amb, norm(wind) * np.sin(np.pi * t_(wd) / wd) * .06, 25.3, 1.0)

# voices: compress, balance by RMS, a touch of room
D = json.load(open(os.path.join(HERE, 'voices', 'dur.json')))
for v in S['vo']:
    y, sr = sf.read(os.path.join(HERE, 'voices', v['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, v['t'], {'nar': 1.05, 'boy': 1.0}[v['who']] * (1.2 if v['id'] == 's1' else 1), {'nar': 0, 'boy': -.08}[v['who']])
er = np.zeros(int(.07 * SR)); er[0] = 1
for dly, gdb in [(.011, .2), (.019, .14), (.031, .09), (.047, .05)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, k], er)[:N] for k in range(2)], 1)

mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .42 * duck[:, None] + sfxb * .8 + vob + amb
mix[int(END * SR):] = 0   # hard cut to black, sound included
for k in range(2): mix[:, k] = limit(mix[:, k], .95)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR)
def db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f rms %.1f | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), db(mix), db(vob), db(mus * .42 * duck[:, None]), db(sfxb * .8), db(amb)))
