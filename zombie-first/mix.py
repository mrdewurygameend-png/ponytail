"""Mix: procedural foley (events.json) + Thai voice (voices/) + score (ducked) + room tone -> mix.wav. Usage: python mix.py"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, '/root/lemo-opuscar/core/audio')
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, click, whoosh, pop, ding, thump, compress, limit, add
E = json.load(open(HERE + '/events.json')); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
nz = lambda d: rng.standard_normal(int(round(d * SR)))
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
def sweep(f0, f1, d, c=1.): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.005, r=.02):
    n = len(x); x = x.copy(); A, Rr = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - Rr:] *= np.linspace(1, 0, Rr); return x
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480):
        f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out
def bubble(f0=300, f1=900, d=.07): return sweep(f0, f1, d, .8) * np.sin(np.pi * t_(d) / d)
# ---- foley (all synthesized) ----
def moan(): d = .9; tt = t_(d); f = 95 + 22 * np.sin(np.pi * tt / d) - 10 * tt; x = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in range(1, 7)) * (1 + .3 * np.sin(2 * np.pi * 6 * tt)); return norm(lp(bp(x, 120, 1400), 1600) * np.sin(np.pi * np.minimum(tt / d, 1)) ** .7)
def squeak(): d = .09; tt = t_(d); return norm(np.sin(2 * np.pi * (2000 + 500 * np.sin(2 * np.pi * 30 * tt)) * tt) * np.sin(np.pi * tt / d))
def gasp(): d = .3; return norm(bpsweep(nz(d), 600, 2200, .5) * np.sin(np.pi * t_(d) / d) ** 2)
def thud(): return norm(thump(1, 70) + np.pad(lp(nz(.15), 1200) * env_exp(.15, .03), (0, int(.2 * SR))))
def portal_open():
    d = 1.5; tt = t_(d); boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt / .12)) / SR) * env_exp(d, .45)
    down = bpsweep(nz(d), 6000, 300, .4) * env_exp(d, .5); swirl = np.sin(2 * np.pi * np.cumsum(260 + 500 * (tt / d) + 120 * np.sin(2 * np.pi * 7 * tt)) / SR) * np.sin(np.pi * np.minimum(tt / d, 1)) * .35
    return norm(boom + down * .7 + swirl)
def portal_hum(d): tt = t_(d); lfo = np.sin(2 * np.pi * .9 * tt); x = np.sin(2 * np.pi * 110 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * .4 + np.sin(2 * np.pi * 221 * tt) * .2 + bp(nz(d), 300, 900) * (.5 + .3 * lfo) * .4; return fade(norm(x), .3, .4)
def portal_whoosh(): d = .4; x = bpsweep(nz(d), 400, 4000, .3) * np.sin(np.pi * t_(d) / d) ** 2; return norm(x + np.sin(2 * np.pi * np.cumsum(np.linspace(200, 900, len(x))) / SR) * np.sin(np.pi * t_(d) / d) * .3)
def swirl(): d = .6; return norm(bpsweep(nz(d), 300, 5000, .35) * np.sin(np.pi * t_(d) / d) ** 1.5 + .3 * sweep(200, 1400, d) * np.sin(np.pi * t_(d) / d))
def water(d): tt = t_(d); x = bp(nz(d), 800, 5000) * (.6 + .4 * lp(nz(d), 25) * 4); return fade(norm(x), .1, .15)
def clink(): d = .35; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(1800, 1), (2740, .6), (4300, .3)]) * env_exp(d, .07))
def tink(): d = .3; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(2400, 1), (3300, .7), (5100, .4)]) * env_exp(d, .05))
def splash(): d = .5; return norm(hp(nz(d), 700) * env_exp(d, .12) + lp(nz(d), 600) * env_exp(d, .2) * .6)
def slosh(): d = .8; tt = t_(d); return norm(lp(nz(d), 900) * (np.sin(2 * np.pi * 2.2 * tt) * .4 + .6) * np.sin(np.pi * tt / d))
def fish(): return norm(bubble(500, 1300, .06))
def blip(f): d = .06; return norm(np.sin(2 * np.pi * f * t_(d)) * np.sin(np.pi * t_(d) / d))
def sad(): d = .5; tt = t_(d); x = np.sin(2 * np.pi * np.cumsum(520 * (.5 ** (tt / d))) / SR); return norm(x * np.sin(np.pi * np.minimum(tt / d, 1)) ** .5)
def tap(): d = .035; return norm(hp(nz(d), 1500) * env_exp(d, .007) + np.sin(2 * np.pi * 900 * t_(d)) * env_exp(d, .01) * .6)
def swish(): d = .2; return norm(bp(nz(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) ** 2)
def tick(): d = .05; return norm(np.sin(2 * np.pi * 3200 * t_(d)) * env_exp(d, .008))
def whistle(): d = .5; tt = t_(d); f = 1400 + 500 * np.sin(2 * np.pi * 3 * tt); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .8 + bp(nz(d), 1200, 3000) * .15)
def kazoo():
    out = np.zeros(int(.9 * SR))
    for i, (m, a, d) in enumerate([(64, 0, .22), (64, .24, .22), (57, .5, .4)]):
        tt = t_(d); f = 440 * 2 ** ((m - 69) / 12); x = sum(np.sign(np.sin(2 * np.pi * f * k * tt)) / k for k in (1, 3, 5)) * (1 + .5 * np.sin(2 * np.pi * 120 * tt)); x = bp(x, 600, 3200) * np.sin(np.pi * np.minimum(tt / d, 1)) ** .5; out[int(a * SR):int(a * SR) + len(x)] += x
    return norm(out)
FX = {'moan': (moan, .5), 'squeak': (squeak, .12), 'gasp': (gasp, .25), 'thud': (thud, .5), 'portalOpen': (portal_open, .7), 'portalWhoosh': (portal_whoosh, .45), 'swirl': (swirl, .5),
      'clink': (clink, .35), 'tink': (tink, .35), 'splash': (splash, .4), 'slosh': (slosh, .4), 'fish': (fish, .4), 'sad': (sad, .3), 'tap': (tap, .3), 'swish': (swish, .35), 'tick': (tick, .2),
      'whistle': (whistle, .25), 'kazoo': (kazoo, .35), 'pop': (lambda: pop(1), .4), 'whoosh': (lambda: whoosh(.35), .35)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, gdb = FX[ty]; add(sfxb, f() * v, t, gdb, float(rng.uniform(-.2, .2)))
    elif ty == 'blip': add(sfxb, blip(e['f']) * v, t, .3)
    elif ty == 'portalHum': add(sfxb, portal_hum(e['d']) * v, t, .14)
    elif ty == 'waterRun': add(sfxb, water(e['d']) * v, t, .28)
# ---- room tone: fluorescent hum + brown rumble + distant siren (the bed that survives the two silences) ----
tt = t_(DUR); brown = np.cumsum(nz(DUR)); brown -= np.linspace(brown[0], brown[-1], len(brown)); brown = lp(brown / np.abs(brown).max(), 300)
hum = (np.sin(2 * np.pi * 120 * tt) + .5 * np.sin(2 * np.pi * 240 * tt) + .25 * np.sin(2 * np.pi * 360 * tt)) * .012
siren = np.sin(2 * np.pi * np.cumsum(620 + 180 * np.sin(2 * np.pi * .25 * tt)) / SR) * .004 * (np.sin(2 * np.pi * .07 * tt) > .6)
room = hum + brown * .03 + siren; amb[:, 0] = room; amb[:, 1] = room
# ---- dialogue ----
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, _ = sf.read(f"{HERE}/voices/{e['id']}.wav"); y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0, 0.0)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, g in [(.011, .25), (.019, .18), (.031, .12), (.047, .08), (.067, .05)]: er[int(dly * SR)] += g
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)
# ---- score ducked under dialogue ----
mus, _ = sf.read(HERE + '/music/score.wav'); mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .42 * duck[:, None] + sfxb * .8 + vob * 1.0 + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(HERE + '/mix.wav', mix.astype(np.float32), SR)
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('peak %.3f rms %.1f | voice %.1f music %.1f sfx %.1f room %.1f' % (np.abs(mix).max(), rms(mix), rms(vob), rms(mus * .42 * duck[:, None]), rms(sfxb * .8), rms(amb)))
for a, b in ((18.95, 20.6), (25.25, 26.65)): s = mix[int(a * SR):int(b * SR)]; print('silence', a, b, 'rms %.1f dB' % rms(s))
