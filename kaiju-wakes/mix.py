"""Mix: synthesized foley + ambience (from events.json) + narration (voices/) + score (out/score.wav, ducked) → out/mix.wav
Usage: python mix.py  (run events.mjs, voice.py and score.py first)"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ.get('LIB', '/root/lemo-opuscar'), 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, click, clack, whoosh, thump, ding, rumble, roar, heartbeat, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def fade(x, a=.01, r=.05):
    x = x.copy(); A, R = min(len(x), int(a * SR)), min(len(x), int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[len(x) - R:] *= np.linspace(1, 0, R); return x
def sweep(f0, f1, d): tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (tt / d)) / SR)
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480):
        f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

# —— foley ——
def quake(d): tt = t_(d); return fade(norm(lp(brown(d), 120) * (1 + .5 * np.sin(2 * np.pi * 7 * tt)) + np.sin(2 * np.pi * 42 * tt) * .3), .2, .3)
def glass_rattle():
    out = np.zeros(int(.4 * SR))
    for k in range(5): c = clack(2.4 + rng.random() * .6, .5 + rng.random() * .5); s = int(k * .06 * SR + rng.random() * .02 * SR); out[s:s + len(c)] += c[:len(out) - s]
    return norm(hp(out, 1500))
def waves(d): tt = t_(d); return fade(norm(bp(nz(d), 200, 2500) * (.5 + .5 * np.sin(2 * np.pi * .4 * tt) ** 2)), .5, .4)
def crash_zoom(): d = .45; return norm(bpsweep(nz(d), 300, 6000) * np.linspace(.2, 1, int(d * SR)) ** 2)
def splash(): d = 1.4; return norm(lp(nz(d), 3500) * env_exp(d, .35) + np.pad(thump(1, 45), (0, int(d * SR) - len(thump(1, 45)))) * .8)
def waterfall(d): return fade(norm(bp(nz(d), 400, 5000)), .2, .6)
def spine(): d = .6; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(300 + 900 * (1 - np.exp(-tt / .08))) / SR) * env_exp(d, .2) * .6 + hp(nz(d), 4000) * env_exp(d, .05) * .4)
def yawn(d):   # the kaiju's yawn = the "roar": a low growl that rises and sighs out
    tt = t_(d); f = 55 + 35 * np.sin(np.pi * np.minimum(tt / (d * .7), 1)); ph = np.cumsum(f) / SR
    x = (2 * (ph % 1) - 1) * .7 + np.sin(4 * np.pi * ph) * .5
    x = lp(x * (1 + .4 * np.sin(2 * np.pi * 23 * tt)), 900) + lp(brown(d), 500) * .6 + bp(nz(d), 300, 1500) * np.clip((tt - d * .6) / (d * .4), 0, 1) * .5
    return fade(norm(x) * np.sin(np.pi * tt / d) ** .5, .1, .2)
def stomp(): return norm(np.pad(thump(1, 38), (0, int(.6 * SR))) + np.pad(lp(nz(.5), 600) * env_exp(.5, .12), (0, int(.95 * SR) - int(.5 * SR))) * .7)
def flare(): d = .8; return norm(sweep(400, 1400, d) * np.sin(np.pi * t_(d) / d) * .5 + hp(nz(d), 5000) * np.sin(np.pi * t_(d) / d) * .3)
def tuktuk(d): tt = t_(d); return fade(norm(lp(np.sign(np.sin(2 * np.pi * 38 * tt)) * (1 + .5 * np.sin(2 * np.pi * 9 * tt)), 1400) + bp(nz(d), 800, 3000) * .2), .02, .2)
def whip(): return whoosh(.3)
def charge(d): tt = t_(d); f = 120 * (12 ** (tt / d)); return fade(norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + .5 * np.sin(2 * np.pi * (6 + 20 * tt / d) * tt)) * (tt / d) ** 1.5 + bp(nz(d), 2000, 8000) * (tt / d) ** 2 * .3), .05, .02)
def shatter():
    out = np.zeros(int(1.6 * SR))
    for k in range(60): c = clack(2.5 + rng.random() * 1.5, .3 + rng.random() * .7); s = int((k / 60) ** 1.6 * 1.2 * SR); out[s:s + len(c)] += hp(c, 2000)[:len(out) - s]
    out[:int(.3 * SR)] += hp(nz(.3), 3000) * env_exp(.3, .06) * 1.5
    return norm(out)
def gulp(): d = .22; x = sweep(420, 110, d) * env_exp(d, .07); return norm(lp(x, 1200))
def clink(): x = ding(1)[:int(.6 * SR)] * env_exp(.6, .12); c = click(1.6); x[:len(c)] += c; return norm(x)
def tail_whoosh(d): return fade(norm(lp(whoosh(d), 2000)), .2, .4)
def tank(): return norm(np.concatenate([clack(.6), np.zeros(int(.5 * SR)), thump(.6, 90)]))
def chomp(): x = np.zeros(int(.4 * SR)); a, b = clack(1.3), clack(1.1); x[:len(a)] += a; x[int(.12 * SR):int(.12 * SR) + len(b)] += b; return norm(lp(x, 4000))

FX = {'glassRattle': (glass_rattle, .35), 'crash': (crash_zoom, .55), 'splash': (splash, .6), 'spine': (spine, .45), 'stomp': (stomp, .8), 'flare': (flare, .35),
      'whip': (whip, .55), 'shatter': (shatter, .6), 'heart': (lambda: heartbeat(1), .7), 'gulp': (gulp, .5), 'clink': (clink, .45), 'tank': (tank, .35), 'chomp': (chomp, .55)}
FXD = {'quake': (quake, .7), 'waves': (waves, .35), 'waterfall': (waterfall, .3), 'yawn': (yawn, .9), 'tuktuk': (tuktuk, .3), 'charge': (charge, .45),
       'roar': (lambda d: roar(d), .6), 'tailWhoosh': (tail_whoosh, .4), 'rumble': (lambda d: rumble(d), .45)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, gn = FX[ty]; add(sfxb, f() * v, t, gn, float(rng.uniform(-.2, .2)))
    elif ty in FXD: f, gn = FXD[ty]; add(sfxb, f(e['d']) * v, t, gn)

# —— ambience beds ——
def amb_room(d):
    tt = t_(d); x = (np.sin(2 * np.pi * 120 * tt) + .4 * np.sin(2 * np.pi * 240 * tt)) * .01 + lp(brown(d), 300) * .02   # fridge hum
    for k in range(int(d)): tk = hp(nz(.025), 2500) * env_exp(.025, .003) * .06; s = int((k + .5 - 0) * SR); x[s:s + len(tk)] += tk[:max(0, len(x) - s)]   # clock
    return x
def amb_wind(d): return lp(brown(d), 700) * .05
def amb_sea(d): return amb_wind(d) * .6 + bp(nz(d), 300, 2000) * .01
def amb_city(d): tt = t_(d); return amb_wind(d) * .8 + np.sin(2 * np.pi * np.cumsum(700 + 250 * np.sin(2 * np.pi * .6 * tt)) / SR) * .006   # far siren
AMB = {'room': amb_room, 'sea': amb_sea, 'city': amb_city, 'wind': amb_wind}
for e in E['ev']:
    if e['type'] == 'amb':
        d = e['d'] + (.6 if e['w'] == 'wind' else 0)   # L-cut: the wind runs over into the room
        add(amb, fade(AMB[e['w']](d), .05, .3 if e['w'] == 'wind' else .05), e['t'], 1.0)

# —— narration ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0, 0)
er = np.zeros(int(.07 * SR)); er[0] = 1
for dly, gdb in [(.011, .2), (.019, .14), (.031, .09), (.047, .06)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —— score, ducked ~7 dB under the voice ——
mus, _ = sf.read(os.path.join(HERE, 'out/score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .55 * duck[:, None] + sfxb * .75 + vob + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'out/mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f | voice %.1f  music %.1f  sfx %.1f  amb %.1f dB' % (np.abs(mix).max(), db(vob), db(mus * .55 * duck[:, None]), db(sfxb * .75), db(amb)))
