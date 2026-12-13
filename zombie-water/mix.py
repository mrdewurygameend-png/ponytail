"""Mix: synthesized foley (events.json) + voices (voices/) + score (out/score.wav, ducked under dialogue) + ambience → out/mix.wav
Run after: core/render/events.mjs, voice.py, score.py. Library path from $LIB (default ~/lemo-opuscar)."""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')), 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, clack, whoosh, pop, thump, compress, limit, add
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
nz = lambda d: rng.standard_normal(len(t_(d)))
def sweep(f0, f1, d, c=1.): t = t_(d); f = f0 * (f1 / f0) ** ((t / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.005, r=.02):
    x = x.copy(); A, R = min(len(x), int(a * SR)), min(len(x), int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[len(x) - R:] *= np.linspace(1, 0, R); return x
def brown(d): w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))

# —— foley ——
def siren(d):   # far two-tone wail through the window
    t = t_(d); f = 850 + 380 * np.sin(2 * np.pi * .9 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return fade(norm(lp(bp(x, 400, 3000), 2200)), .3, .6)
def wind(d): return fade(norm(lp(brown(d), 600)), .3, .3)
def gasp(): d = .32; t = t_(d); return norm(bp(nz(d), 900, 4000) * np.sin(np.pi * t / d) ** .5 * (t / d))
def hum(d): t = t_(d); return fade(norm(np.sin(2 * np.pi * 110 * t) * .5 + np.sin(2 * np.pi * 220.6 * t) * .25 + bp(nz(d), 200, 600) * .3), .2, .3)
def slam(): d = .8; t = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(45 + 90 * np.exp(-t / .05)) / SR) * env_exp(d, .25) + bp(nz(d), 1000, 6000) * env_exp(d, .04) * .5)
def holo(): d = .45; return norm(sweep(400, 2400, d, .7) * np.sin(np.pi * t_(d) / d) * (1 + .5 * np.sin(2 * np.pi * 40 * t_(d))))
def stamp(): x = thump(1, 60); c = clack(.8); x[:len(c)] += c * .8; return norm(x)
def kazoo(short=0):   # "wah-wah": buzzy saw through two vowel formants, falling
    d = .35 if short else .8; t = t_(d); f = 330 * (1 - .25 * (t / d)) * (1 + .02 * np.sin(2 * np.pi * 6 * t))
    s = 2 * ((np.cumsum(f) / SR) % 1) - 1; vow = (np.sin(2 * np.pi * (2 if not short else 4) / d * t) > 0)
    x = bp(s, 500, 1100) * (1 - .6 * vow) + bp(s, 1100, 2600) * (.4 + .6 * vow)
    return fade(norm(np.tanh(x * 3)), .01, .08)
def swish(): d = .2; return norm(bp(nz(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) ** 2)
def shing(): d = 1.0; t = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, a, tau in [(3150, 1, .5), (4720, .6, .3), (6370, .4, .2), (2210, .3, .4)]) + hp(nz(d), 5000) * env_exp(d, .03))
def deflate(): d = .7; return fade(norm(sweep(900, 200, d, .8)), .01, .1)   # slide whistle down
def horns(): d = .5; t = t_(d); x = sum(np.where((t * f) % 1 < .5, 1., -1.) for f in (392, 494)); return fade(norm(lp(x, 2500)), .01, .05)
def jam(d): return fade(norm(lp(brown(d), 250)) * .7 + norm(bp(nz(d), 300, 1200)) * .15, .1, .3)
def groan(): d = 1.0; t = t_(d); f = 110 * (1 + .08 * np.sin(2 * np.pi * 5 * t)) * (1 - .15 * t); s = 2 * ((np.cumsum(f) / SR) % 1) - 1; return fade(norm(bp(s, 300, 900) + bp(s, 900, 1600) * .5), .1, .25)
def lick(): d = .35; return norm(bp(nz(d), 900, 3000) * np.sin(np.pi * t_(d) / d) * (1 + np.sin(2 * np.pi * 18 * t_(d))))
def room(d): t = t_(d); return fade(np.sin(2 * np.pi * 120 * t) * .15 + np.sin(2 * np.pi * 240 * t) * .08 + norm(lp(brown(d), 300)) * .3, .05, .05)
def blip(): d = .06; return norm(np.sin(2 * np.pi * 1700 * t_(d)) * np.sin(np.pi * t_(d) / d))
def bolt(): x = np.zeros(int(.15 * SR)); a = clack(1.3); b = click(1.0); x[:len(a)] += a; x[int(.04 * SR):int(.04 * SR) + len(b)] += b; return norm(x)
def thud(): return norm(thump(1, 70))
def squeak(): d = .25; t = t_(d); return norm(np.sin(2 * np.pi * (1800 + 600 * np.sin(2 * np.pi * 14 * t)) * t) * np.sin(np.pi * t / d))
def pour(d): t = t_(d); return fade(norm(bp(nz(d), 600, 4000) * (.7 + .3 * np.sin(2 * np.pi * 7 * t)) + bp(nz(d), 200, 700) * .4), .05, .1)
def bloop(): d = .09; return norm(sweep(280, 950, d, .8) * np.sin(np.pi * t_(d) / d))
def squish(): d = .2; return norm(bp(nz(d), 500, 2500) * env_exp(d, .06))
def plip(): d = .12; x = np.zeros(int(d * SR)); s = sweep(900, 2600, .05) * env_exp(.05, .02); x[:len(s)] += s; return norm(x)

sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
ONE = {'gasp': (gasp, .5), 'pop': (lambda: pop(1), .35), 'whoosh': (lambda: whoosh(.4), .5), 'slam': (slam, .6), 'holo': (holo, .35), 'stamp': (stamp, .8),
       'swish': (swish, .35), 'shing': (shing, .45), 'deflate': (deflate, .35), 'horns': (horns, .3), 'groan': (groan, .4), 'lick': (lick, .45), 'blip': (blip, .3),
       'bolt': (bolt, .6), 'thud': (thud, .5), 'squeak': (squeak, .25), 'bloop': (bloop, .4), 'squish': (squish, .4), 'plip': (plip, .45)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.)
    if ty in ONE: f, gd = ONE[ty]; add(sfxb, f() * v, t, gd, float(rng.uniform(-.25, .25)))
    elif ty == 'kazoo': add(sfxb, kazoo(e.get('short', 0)), t, .45)
    elif ty == 'hum': add(sfxb, hum(e['d']) * v, t, .1)
    elif ty == 'pour': add(sfxb, pour(e['d']), t, .35)
    elif ty == 'siren': add(amb, siren(e['d']), t, .22, -.3)
    elif ty == 'wind': add(amb, wind(e['d']), t, .12)
    elif ty == 'jamBed': add(amb, jam(e['d']), t, .3)
    elif ty == 'room': add(amb, room(e['d']), t, .1)

# —— dialogue: compress, balance by RMS, a touch of room ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, _ = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0 if e['who'] == 'TUSA' else .95, .1 if e['who'] == 'TUSA' else -.1)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, gd in [(.011, .22), (.019, .16), (.031, .1), (.047, .07)]: er[int(dly * SR)] += gd
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —— score, ducked ~7 dB under dialogue ——
mus, _ = sf.read(os.path.join(HERE, 'out/score.wav')); mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .4 * duck[:, None] + sfxb * .8 + vob + amb
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'out/mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.2f rms %.1f | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), db(mix), db(vob), db(mus * .4 * duck[:, None]), db(sfxb * .8), db(amb)))
