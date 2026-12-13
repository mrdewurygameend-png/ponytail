"""Mix: procedural foley (events.json) + voice (voices/) + score (music/score.wav, ducked under the voice) + one ambience bed per world → out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, whoosh, pop, ding, thump, step, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
nz = lambda d: rng.standard_normal(len(t_(d)))
def sweep(f0, f1, d, c=1.): tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** ((tt / d) ** c)) / SR)
def fade(x, a=.005, r=.02): x = x.copy(); A, R = min(len(x), int(a * SR)), min(len(x), int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[len(x) - R:] *= np.linspace(1, 0, R); return x
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480): f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

# —— foley (all synthesized) ——
def hum(d):   # the tractor beam
    tt = t_(d); lfo = np.sin(2 * np.pi * .9 * tt)
    x = np.sin(2 * np.pi * 70 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * .6 + np.sin(2 * np.pi * 140.7 * tt) * .25 + bp(nz(d), 300, 900) * (.5 + .3 * lfo) * .4
    return fade(norm(x + np.sin(2 * np.pi * np.cumsum(520 + 60 * lfo) / SR) * .08), .15, .2)
def fwump(): d = .6; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(50 + 120 * np.exp(-tt / .06)) / SR) * env_exp(d, .2) + bpsweep(nz(d), 4000, 400) * env_exp(d, .15) * .6)
def zip_(): d = .45; tt = t_(d); return norm(sweep(300, 2400, d, .7) * np.sin(np.pi * tt / d) + bpsweep(nz(d), 800, 6000) * np.sin(np.pi * tt / d) * .6)
def moto(d):   # a 2-stroke putter that falls behind (doppler down + fade)
    tt = t_(d); f = 38 * (1.15 - .3 * np.clip((tt - 1.1) / 1.2, 0, 1)); ph = np.cumsum(f) / SR
    x = lp(np.sign(np.sin(2 * np.pi * ph)) * (1 + .5 * np.sin(2 * np.pi * ph * .5)), 1400) + bp(nz(d), 200, 1500) * .2
    return fade(norm(x) * np.interp(tt, [0, 1.0, 1.4, d], [.5, 1, .6, .05]), .1, .3)
def skid(): d = .5; tt = t_(d); return norm(bp(nz(d), 1500, 5000) * (1 + .7 * np.sin(2 * np.pi * 40 * tt)) * env_exp(d, .25) + sweep(1800, 900, d) * env_exp(d, .3) * .4)
def gulp(): d = .22; return norm(lp(sweep(420, 110, d, .6) * env_exp(d, .07), 1200))
def bubble(f0, f1, d): return sweep(f0, f1, d, .8) * np.sin(np.pi * t_(d) / d)
def wetblink(): d = .09; x = bp(nz(d), 700, 3000) * env_exp(d, .015); x[:int(.03 * SR)] += bubble(500, 1500, .03) * .6; return norm(x)
def squish(): d = .18; return norm(bpsweep(nz(d), 600, 2500, .5) * env_exp(d, .05))
def whip(): d = .16; return norm(bpsweep(nz(d), 1000, 7000, .4) * np.sin(np.pi * t_(d) / d) ** 2)
def blip(): d = .05; return norm(np.sin(2 * np.pi * 1700 * t_(d)) * np.sin(np.pi * t_(d) / d))
def tick(): d = .025; return norm(hp(nz(d), 2500) * env_exp(d, .003))
def suck(d): x = bpsweep(nz(d), 3000, 250, .4) * np.linspace(.3, 1, len(t_(d))); return fade(norm(x), .05, .02)
def slide(d): tt = t_(d); return fade(norm(sweep(400, 1600, d, .8) * (1 + .3 * np.sin(2 * np.pi * 6 * tt))), .05, .05)
def squeak(d):   # the tiny lab-rat wheel
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(int(d / .12)): s = int(k * .12 * SR); e = np.sin(2 * np.pi * (2100 + 300 * np.sin(2 * np.pi * 25 * t_(.06))) * t_(.06)) * np.sin(np.pi * t_(.06) / .06); x[s:s + len(e)] += e[:len(x) - s]
    return norm(x)
def freeze(): d = .25; return norm(np.sin(2 * np.pi * 2400 * t_(d)) * env_exp(d, .05) + hp(nz(d), 5000) * env_exp(d, .02) * .4)
def fridge(d): tt = t_(d); return fade(norm(np.sin(2 * np.pi * 60 * tt) + .5 * np.sin(2 * np.pi * 120 * tt) + .3 * np.sin(2 * np.pi * 180 * tt) + lp(nz(d), 200) * .2), .3, .3)
def glorp():
    d = .5; tt = t_(d); x = np.sin(2 * np.pi * np.cumsum(260 + 500 * np.sin(np.pi * tt / d)) / SR) * (1 + .6 * np.sin(2 * np.pi * 28 * tt)) * np.sin(np.pi * tt / d)
    return norm(lp(x, 1800))
def hm(): d = .35; tt = t_(d); return norm(lp(np.sin(2 * np.pi * np.cumsum(620 + 260 * tt / d) / SR) * (1 + .3 * np.sin(2 * np.pi * 30 * tt)), 2500) * np.sin(np.pi * tt / d))
def tic(): d = .04; return norm(np.sin(2 * np.pi * 3200 * t_(d)) * env_exp(d, .008))
def plop(): return norm(np.concatenate([bubble(300, 120, .06), lp(nz(.1), 900) * env_exp(.1, .02) * .5]))
def shrug(): return norm(np.concatenate([bubble(500, 300, .12), bubble(300, 700, .18)]))
def exhale(): d = .6; tt = t_(d); return norm(bp(nz(d), 300, 2500) * np.sin(np.pi * tt / d) ** 1.5)
def cloth(): d = .3; return norm(lp(nz(d), 1500) * np.sin(np.pi * t_(d) / d) ** 2)
def swish(): d = .2; return norm(bp(nz(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) ** 2)
def rclick(): return norm(click(.8))

def clink(): d = .3; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * env_exp(d, .08) for f in (2400, 3700, 5200)))
def alarm(d):
    tt = t_(d); x = np.sign(np.sin(2 * np.pi * 2800 * tt)) * (np.sin(2 * np.pi * 14 * tt) > 0) * (np.sin(2 * np.pi * 2 * tt) > -.3)
    return fade(norm(bp(x, 1500, 6000)), .01, .05)
def groan(): d = .9; tt = t_(d); return norm(lp(saw_(np.cumsum(150 - 40 * tt / d) / SR) * (1 + .3 * np.sin(2 * np.pi * 7 * tt)), 900) * np.sin(np.pi * tt / d))
def saw_(ph): return 2 * (ph % 1) - 1
def eek(): d = .3; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(1400 + 900 * np.sin(np.pi * tt / d)) / SR) * np.sin(np.pi * tt / d))
def scan_sweep(d): tt = t_(d); return fade(norm(np.sin(2 * np.pi * np.cumsum(600 + 500 * np.sin(2 * np.pi * 2 * tt)) / SR) * .6 + bp(nz(d), 2000, 6000) * .2), .02, .1)
def beep(): d = .18; return norm(np.sign(np.sin(2 * np.pi * 1200 * t_(d))) * env_exp(d, .2) * .5)
def buzz(): d = .6; tt = t_(d); return fade(norm(lp(np.sign(np.sin(2 * np.pi * 110 * tt)) + np.sign(np.sin(2 * np.pi * 116 * tt)), 2500)), .005, .05)
def honk(): d = .35; tt = t_(d); return fade(norm(lp(np.sign(np.sin(2 * np.pi * 410 * tt)) + np.sign(np.sin(2 * np.pi * 520 * tt)), 3000)), .01, .04)
def thud(): return norm(thump(1, 70) + np.pad(lp(nz(.15), 1200) * env_exp(.15, .03), (0, len(thump(1, 70)) - len(t_(.15)))))
def slurp(): d = .5; tt = t_(d); return fade(norm(bp(nz(d), 900, 3200) * (.3 + (np.sin(2 * np.pi * 9 * tt) > .6)) * np.sin(np.pi * tt / d) ** .5), .02, .05)
def aircon(d): return fade(norm(lp(nz(d), 500) + .3 * np.sin(2 * np.pi * 100 * t_(d))), .2, .2)
FX = {'click': (rclick, .3), 'swish': (swish, .25), 'pop': (lambda: pop(1), .35), 'step': (lambda: step(1), .35), 'zip': (zip_, .45), 'skid': (skid, .45),
      'fwump': (fwump, .6), 'gulp': (gulp, .5), 'wetblink': (wetblink, .6), 'squish': (squish, .35), 'whip': (whip, .45), 'blip': (blip, .3), 'tick': (tick, .25),
      'whooshBig': (lambda: whoosh(.45), .45), 'freeze': (freeze, .25), 'glorp': (glorp, .45), 'hm': (hm, .4), 'tic': (tic, .2), 'plop': (plop, .5),
      'shrug': (shrug, .35), 'exhale': (exhale, .35), 'cloth': (cloth, .2), 'ding': (lambda: ding(1), .25), 'clink': (clink, .25), 'groan': (groan, .35), 'eek': (eek, .4), 'beep': (beep, .3), 'buzz': (buzz, .45), 'honk': (honk, .35), 'thud': (thud, .5), 'slurp': (slurp, .35)}
LONG = {'hum': (hum, .16), 'moto': (moto, .4), 'suck': (suck, .4), 'slide': (slide, .18), 'squeak': (squeak, .12), 'fridge': (fridge, .05), 'alarm': (alarm, .3), 'scanSweep': (scan_sweep, .3), 'aircon': (aircon, .04)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, gn = FX[ty]; add(sfxb, f() * v, t, gn, float(rng.uniform(-.2, .2)))
    elif ty in LONG: f, gn = LONG[ty]; add(sfxb, f(e['d']) * v, t, gn)

# —— ambience: one bed per world ——
def crickets(d):
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(int(d * 3)):
        s = int(rng.random() * (d - .3) * SR); ch = np.sin(2 * np.pi * 4300 * t_(.18)) * (np.sin(2 * np.pi * 45 * t_(.18)) > 0) * np.sin(np.pi * t_(.18) / .18); x[s:s + len(ch)] += ch * .5
    return x * .03 + lp(nz(d), 300) * .01
def street(d): tt = t_(d); return lp(nz(d), 600) * .03 + bp(nz(d), 300, 1200) * .012 * (1 + np.sin(2 * np.pi * .3 * tt))
def wind(d): return lp(np.cumsum(nz(d)) / 300, 500) * .05
def birds(d):
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(int(d * 2)):
        s0 = int(rng.random() * (d - .3) * SR); c = np.sin(2 * np.pi * np.cumsum(3000 + 1500 * np.sin(2 * np.pi * 18 * t_(.12))) / SR) * np.sin(np.pi * t_(.12) / .12); x[s0:s0 + len(c)] += c * .4
    return x * .04 + lp(nz(d), 300) * .008
def roomtone(d): return lp(nz(d), 400) * .006
for e in E['ev']:
    if e['type'] != 'amb': continue
    f = {'morning': birds, 'bedroom': roomtone, 'cockpit': lambda d: lp(nz(d), 200) * .02, 'street': street, 'office': roomtone}[e['w']]
    x = f(e['d']); x = x - np.mean(x); add(amb, fade(x, .01, .01), e['t'], 1.0)

# —— voice: compress, balance by RMS, short early reflections ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0, .05)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dl, gn in [(.011, .25), (.019, .18), (.031, .12), (.047, .08), (.067, .05)]: er[int(dl * SR)] += gn
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —— score, ducked about −7 dB under the voice ——
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .5 * duck[:, None] + sfxb * .8 + vob + amb
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f | voice %.1f  music %.1f  sfx %.1f  amb %.1f dB' % (np.abs(mix).max(), db(vob), db(mus * .5 * duck[:, None]), db(sfxb * .8), db(amb)))
