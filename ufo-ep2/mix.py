"""Mix: synthesized foley (events.json) + narration (voice/proc) + score (out/score.wav, ducked) + room tone → out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, click, whoosh, creak, thump, step, pop, compress, limit, add
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(3)
sfx, vo, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
def nz(d): return rng.standard_normal(len(t_(d)))
def sweep(f0, f1, d): tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.01, r=.05): x = x.copy(); A, R = int(a * SR), int(r * SR); x[:A] *= np.linspace(0, 1, A); x[-R:] *= np.linspace(1, 0, R); return x

# —— foley, all synthesized ——
def blip(): d = .12; return norm(sweep(700, 2200, d) * env_exp(d, .04))
def flood():   # sub boom + down-swept noise + rising swirl: the beam switching on
    d = 1.4; tt = t_(d); boom = np.sin(2 * np.pi * np.cumsum(40 + 70 * np.exp(-tt / .1)) / SR) * env_exp(d, .4)
    swirl = sweep(250, 900, d) * np.sin(np.pi * tt / d) * .35
    return norm(boom + lp(nz(d), 2500) * env_exp(d, .3) * .5 + swirl)
def whip(): d = .35; return norm(bp(nz(d), 800, 6000) * np.sin(np.pi * t_(d) / d) ** 3)
def boing(): d = .6; tt = t_(d); f = 200 * (1 + .35 * np.sin(2 * np.pi * 15 * tt) * np.exp(-tt / .2)); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .2))
def beep(): d = .18; return norm(np.sin(2 * np.pi * 1760 * t_(d)) * (t_(d) < .08) + np.sin(2 * np.pi * 1320 * t_(d)) * (t_(d) > .1))
def suck(): d = .4; return norm(sweep(2400, 300, d) * np.linspace(.3, 1, len(t_(d))) + bp(nz(d), 400, 3000) * .3)
def spit(): d = .25; return norm(sweep(300, 1400, d) * env_exp(d, .08))
def tweet():
    out = np.zeros(len(t_(.9)))
    for k in range(4): b = sweep(2500, 3600, .08) * np.sin(np.pi * t_(.08) / .08); s = int((k * .2) * SR); out[s:s + len(b)] += b
    return norm(out)
def tick(): d = .05; return norm(hp(nz(d), 3000) * env_exp(d, .006))
def key(): return click(1.3 + rng.random() * .3, .9)
def sumpad(a, b): n = max(len(a), len(b)); return np.pad(a, (0, n - len(a))) + np.pad(b, (0, n - len(b)))
def crack(): d = .6; return norm(sumpad(lp(nz(d), 4000) * env_exp(d, .08), thump(1, 55) * .8))
def fwump(): d = .35; return norm(sumpad(thump(1, 60), lp(nz(d), 600) * env_exp(d, .06)))
def beam_hum(d):
    tt = t_(d); lfo = np.sin(2 * np.pi * .8 * tt)
    x = np.sin(2 * np.pi * 70 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * .5 + np.sin(2 * np.pi * 140.6 * tt) * .2 + bp(nz(d), 300, 900) * (.5 + .3 * lfo) * .4
    return fade(norm(x), .3, .4)
def office_tone(d):   # fluorescent hum + far keyboard clicks
    tt = t_(d); x = (np.sin(2 * np.pi * 100 * tt) + .4 * np.sin(2 * np.pi * 200 * tt)) * .02 + lp(nz(d), 300) * .012
    for k in range(int(d * 2)): c = click(1.8, .15); s = int(rng.random() * (d - .1) * SR); x[s:s + len(c)] += c[:len(x) - s]
    return fade(x, .05, .05)
def night(d): return fade(lp(nz(d), 700) * .03 + bp(nz(d), 3000, 5000) * .004, .05, .3)

F = {'blip': blip, 'flood': flood, 'whip': whip, 'pop': lambda: pop(1), 'step': lambda: step(1), 'creak': lambda: creak(1), 'boing': boing, 'beep': beep,
     'suck': suck, 'spit': spit, 'thud': lambda: thump(1, 70), 'tweet': tweet, 'tick': tick, 'key': key, 'crack': crack,
     'whoosh': lambda: whoosh(.35), 'whooshBig': lambda: whoosh(.6), 'fwump': fwump}
GAIN = {'step': .5, 'key': .35, 'tweet': .3, 'beep': .25, 'tick': .5, 'flood': .9, 'crack': .9}
for e in E['ev']:
    t, ty, v = e['t'], e['type'], e.get('v', 1)
    if ty in F: add(sfx, F[ty](), t, GAIN.get(ty, .6) * v, (rng.random() - .5) * .4)
    elif ty == 'beamHum': add(amb, beam_hum(e['d']), t, .25)
    elif ty == 'amb': add(amb, office_tone(e['d']) if e['w'] == 'office' else night(e['d']), t, 1.0)
# —— narration: compress, RMS-match, a touch of room ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, _ = sf.read(os.path.join(HERE, 'voice/proc', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .3, 3.0); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vo, y, e['t'], 1.0)
er = np.zeros(int(.08 * SR)); er[0] = 1
for dl, gn in [(.011, .2), (.023, .12), (.041, .07)]: er[int(dl * SR)] += gn
vo = np.stack([fftconvolve(vo[:, c], er)[:N] for c in range(2)], 1)
# —— score, ducked ~7 dB under the voice ——
mus, _ = sf.read(os.path.join(HERE, 'out/score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vo).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .45 * duck[:, None] + sfx * .8 + vo + amb * .3
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'out/mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.2f | voice %.1f dB  music %.1f  sfx %.1f  amb %.1f' % (np.abs(mix).max(), db(vo), db(mus * .45 * duck[:, None]), db(sfx * .8), db(amb)))
