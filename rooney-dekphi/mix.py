"""Mix: synthesized foley (from events.json) + voice (voices/) + score (music/score.wav, ducked under the voice) + ambience → out/mix.wav
Some foley recipes adapted from the Sci-Fi Sitcom Toon library demo. Usage: LIB=<library> python mix.py"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, clack, whoosh, pop, thump, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def brown_(d): w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))
def sweep(f0, f1, d, curve=1.0): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** curve); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.005, r=.02): n = len(x); x = x.copy(); A, R = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - R:] *= np.linspace(1, 0, R); return x
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480): f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

# —— foley ——
def squeak(): d = .12; tt = t_(d); return norm(np.sin(2 * np.pi * (1900 + 600 * np.sin(2 * np.pi * 25 * tt)) * tt) * np.sin(np.pi * tt / d))
def blip(): d = .05; return norm(np.sin(2 * np.pi * 1700 * t_(d)) * np.sin(np.pi * t_(d) / d))
def clink(): d = .4; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / (.12 / k)) for k, f in enumerate([2100, 3350, 5200], 1)))
def rclick(): x = click(.8); b = np.sin(2 * np.pi * 1320 * t_(.07)) * env_exp(.07, .03) * .5; y = np.zeros(int(.1 * SR)); y[:len(x)] += x; y[int(.02 * SR):int(.02 * SR) + len(b)] += b; return norm(y)
def portal_open():
    d = 1.5; tt = t_(d)
    boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt / .12)) / SR) * env_exp(d, .45)
    down = bpsweep(nz(d), 6000, 300, .4) * env_exp(d, .5)
    swirl = np.sin(2 * np.pi * np.cumsum(260 + 500 * (tt / d) + 120 * np.sin(2 * np.pi * 7 * tt)) / SR) * np.sin(np.pi * np.minimum(tt / d, 1)) * .35
    return norm(boom + down * .7 + swirl)
def portal_hum(d):
    tt = t_(d); lfo = np.sin(2 * np.pi * .9 * tt)
    x = np.sin(2 * np.pi * 55 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * .6 + np.sin(2 * np.pi * 110.7 * tt) * .25 + bp(nz(d), 300, 900) * (.5 + .3 * lfo) * .5
    return fade(norm(x), .1, .05)
def portal_close(): d = .4; x = bpsweep(nz(d), 300, 3000, .4)[::-1] * np.linspace(0, 1, int(d * SR)) ** 2; return norm(np.concatenate([x, thump(1, 55)]))
def portal_whoosh(): d = .4; x = bpsweep(nz(d), 400, 4000, .3) * np.sin(np.pi * t_(d) / d) ** 2; return norm(x + np.sin(2 * np.pi * np.cumsum(np.linspace(200, 900, len(x))) / SR) * np.sin(np.pi * t_(d) / d) * .3)
def kick_ball(): return norm(thump(1, 90)[:int(.25 * SR)] + np.pad(click(1.3), (0, int(.25 * SR) - len(click(1.3)))) * .5)
def net(): d = .6; return norm(bp(nz(d), 1500, 7000) * env_exp(d, .18) + np.pad(thump(.8, 70), (0, max(0, int(d * SR) - len(thump(.8, 70)))))[:int(d * SR)] * .6)
def roar(d):
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(6): x += bp(nz(d), 300 + k * 140, 900 + k * 260) * (1 + .3 * np.sin(2 * np.pi * (.7 + k * .3) * tt + k))
    return fade(norm(x) * np.minimum(1, tt / .08) * np.exp(-np.maximum(tt - d * .4, 0) / (d * .5)), .01, .3)
def tick(): d = .03; return norm(np.sin(2 * np.pi * 2600 * t_(d)) * env_exp(d, .006))
def boing(): d = .6; tt = t_(d); f = 220 * (1 + .35 * np.sin(2 * np.pi * 16 * tt) * np.exp(-tt / .25)) * (1 + .6 * np.exp(-tt / .04)); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .2))
def chip(): return norm(np.concatenate([pop(1)[:int(.08 * SR)], np.zeros(int(.02 * SR))]) + np.pad(sweep(800, 2400, .06) * env_exp(.06, .02), (0, int(.04 * SR))))
def swish(): d = .25; return norm(bp(nz(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) ** 2)
def confetti(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 40)): c = hp(nz(.01), 4000) * env_exp(.01, .002); s = int(rng.random() * (len(x) - len(c))); x[s:s + len(c)] += c * rng.random()
    return norm(x) * np.exp(-t_(d) / d)
def fizz(d): tt = t_(d); x = hp(nz(d), 2500) * (rng.random(len(tt)) > .97) * 3 + bp(nz(d), 3000, 8000) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 12 * tt))); return fade(norm(x), .01, .05)
def slide(): d = 1.0; tt = t_(d); f = 1400 * (300 / 1400) ** ((tt / d) ** 1.4) * (1 + .01 * np.sin(2 * np.pi * 6 * tt)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .15 * bp(nz(d), 500, 3000); return fade(norm(x), .02, .15)
def drip(): d = .12; return norm(sweep(500, 1500, d, .7) * np.sin(np.pi * t_(d) / d))
def pat(): d = .12; return norm(lp(nz(d), 900) * env_exp(d, .025) + np.pad(thump(.5, 120)[:int(.08 * SR)], (0, int(.04 * SR))))
FX = {'squeak': (squeak, .25), 'blip': (blip, .3), 'clink': (clink, .25), 'click': (rclick, .45), 'portalOpen': (portal_open, .7), 'portalClose': (portal_close, .55),
      'portalWhoosh': (portal_whoosh, .45), 'kick': (kick_ball, .6), 'net': (net, .55), 'tick': (tick, .14), 'boing': (boing, .3), 'chip': (chip, .25),
      'swish': (swish, .35), 'slide': (slide, .4), 'drip': (drip, .3), 'pat': (pat, .5)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, gn = FX[ty]; add(sfxb, f() * v, t, gn, float(rng.uniform(-.2, .2)))
    elif ty == 'portalHum': add(sfxb, portal_hum(e['d']) * v, t, .16)
    elif ty == 'roar': add(sfxb, roar(e['d']) * v, t, .16)
    elif ty == 'confetti': add(sfxb, confetti(e['d']), t, .1)
    elif ty == 'fizz': add(sfxb, fizz(e['d']), t, .22)

# —— ambience: home = fridge hum + fluorescent buzz + clock tick; worlds = crowd walla ——
def amb_home(d):
    tt = t_(d); x = (np.sin(2 * np.pi * 120 * tt) + .5 * np.sin(2 * np.pi * 240 * tt) + .25 * np.sin(2 * np.pi * 360 * tt)) * .01 + lp(brown_(d), 300) * .025
    for k in range(int(d) + 1):
        s = int(k * SR); tk = hp(nz(.025), 2500) * env_exp(.025, .003) * (.07 if k % 2 else .055)
        if s + len(tk) < len(x): x[s:s + len(tk)] += tk
    return x
def amb_crowd(d):
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(6): am = np.clip(uniform_filter1d((rng.random(len(tt)) > .9995).astype(float), int(.25 * SR)) * 60, 0, 1); x += bp(nz(d), 300 + k * 90, 900 + k * 150) * am
    return norm(x) * .04 + lp(brown_(d), 500) * .02
for e in E['ev']:
    if e['type'] != 'amb': continue
    if e['w'] == 'home': x = amb_home(e['d']); add(amb, fade(x, .03, .03), e['t'], 1.0)   # clock ticks land on whole seconds (shots start at 0 and 21.5)
    elif e['w'] == 'crowd': add(amb, fade(amb_crowd(e['d']), .02, .02), e['t'], 1.0)

# —— voice: compress, RMS-balance, short early reflections ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0, .05)
er = np.zeros(int(.07 * SR)); er[0] = 1
for dly, gn in [(.011, .2), (.019, .14), (.031, .09), (.047, .06)]: er[int(dly * SR)] += gn
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —— score, ducked about −7 dB under the voice ——
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .55 * duck[:, None] + sfxb * .8 + vob + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
def rms_db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f rms %.1f dB | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), rms_db(mix), rms_db(vob), rms_db(mus * .55 * duck[:, None]), rms_db(sfxb * .8), rms_db(amb)))
