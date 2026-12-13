"""Mix: foley (from events.json) + voice (voices/) + score (music/score.wav, ducked under the voice) + room tones -> mix.wav. Needs $LIB; run after events.mjs, voice.py, music/score.py."""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ['LIB']
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, whoosh, pop, ding, thump, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(f'{HERE}/events.json')); N = int(E['dur'] * SR)
rng = np.random.default_rng(5); nz = lambda d: rng.standard_normal(int(round(d * SR)))
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
def sweep(f0, f1, d, c=1.0): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.005, r=.02): n = len(x); x = x.copy(); A, R = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - R:] *= np.linspace(1, 0, R); return x
def brown(d): w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480):
        f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out
def portal_open():
    d = 1.0; tt = t_(d)
    boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt / .12)) / SR) * env_exp(d, .3)
    down = bpsweep(nz(d), 6000, 300, .4) * env_exp(d, .35)
    swirl = np.sin(2 * np.pi * np.cumsum(260 + 700 * (tt / d) + 120 * np.sin(2 * np.pi * 7 * tt)) / SR) * np.sin(np.pi * np.minimum(tt / d, 1)) * .35
    return norm(boom + down * .7 + swirl)
def siren(d): tt = t_(d); f = 620 + 280 * (2 * np.abs(((tt * .8) % 1) - .5)); return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + np.sin(4 * np.pi * np.cumsum(f) / SR) * .15, .05, .2)
def ufo_drone(d): tt = t_(d); return fade(norm(np.sin(2 * np.pi * np.cumsum(70 + 6 * np.sin(2 * np.pi * 1.3 * tt)) / SR) + .5 * np.sin(2 * np.pi * 142 * tt) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt))), .2, .3)
def charge(d): tt = t_(d); return fade(norm(np.sin(2 * np.pi * np.cumsum(200 + 1800 * (tt / d) ** 2) / SR) + bp(nz(d), 2000, 7000) * .4 * (tt / d)), .02, .03)
def zap(): d = .35; tt = t_(d); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(2400 * np.exp(-tt / .06) + 300) / SR)) * .5 * env_exp(d, .08) + bp(nz(d), 3000, 12000) * env_exp(d, .04))
def backfire(): d = 1.0; tt = t_(d); boom = np.sin(2 * np.pi * np.cumsum(45 + 90 * np.exp(-tt / .05)) / SR) * env_exp(d, .25); crack = bp(nz(d), 800, 8000) * env_exp(d, .07); return norm(boom + crack * .8)
def fizz(d): tt = t_(d); x = hp(nz(d), 3000) * (rng.random(len(tt)) > .993) * 3; return fade(lp(x, 9000) * np.exp(-tt / (d * .5)), .01, .3)
def cough():
    out = np.zeros(int(.5 * SR))
    for s, dd in [(0, .12), (.2, .1)]: b = bp(nz(dd), 300, 1800) * env_exp(dd, .04); out[int(s * SR):int(s * SR) + len(b)] += b
    return norm(out)
def beam_hum(d): tt = t_(d); return fade(norm(np.sin(2 * np.pi * np.cumsum(90 + 12 * np.sin(2 * np.pi * .5 * tt)) / SR) + .4 * np.sin(2 * np.pi * 180 * tt) + bp(nz(d), 300, 900) * .3), .3, .5)
def beam_lift(): d = .6; tt = t_(d); return norm(bpsweep(nz(d), 300, 5000, .3) * np.sin(np.pi * tt / d) + np.sin(2 * np.pi * np.cumsum(180 + 900 * (tt / d) ** 2) / SR) * .3)
def shiver(): d = .9; tt = t_(d); return fade(norm(np.sin(2 * np.pi * np.cumsum(1500 + 150 * np.sign(np.sin(2 * np.pi * 14 * tt))) / SR)) * .5, .02, .1)
def reject(): d = .4; tt = t_(d); f = np.where(tt < .17, 190, 140); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 22 * tt) > -.4) * env_exp(d, .5) * .6 + lp(nz(d), 800) * .1)
def knock(): d = .25; tt = t_(d); return norm(np.sin(2 * np.pi * 170 * tt) * env_exp(d, .035) + lp(nz(d), 1500) * env_exp(d, .01) * .5)
def alien_pop(): return norm(np.concatenate([pop(1)[:int(.1 * SR)], sweep(250, 900, .18, .7) * np.sin(np.pi * t_(.18) / .18)]))
def blip(f0=1300, f1=2100, d=.12): return norm(sweep(f0, f1, d) * np.sin(np.pi * t_(d) / d))
def alien_blip(): return norm(np.concatenate([blip(900, 1500, .1), np.zeros(int(.04 * SR)), blip(1500, 2300, .16)]))
FX = {'portalOpen': (portal_open, .55), 'zap': (zap, .5), 'backfire': (backfire, .8), 'cough': (cough, .4), 'beamLift': (beam_lift, .5), 'pop': (lambda: pop(1), .5),
      'botShiver': (shiver, .12), 'swish': (lambda: whoosh(.25), .35), 'reject': (reject, .5), 'knock': (knock, .6), 'alienPop': (alien_pop, .5), 'blip': (blip, .3), 'alienBlip': (alien_blip, .35), 'hit': (lambda: thump(1, 55), .7)}
DUR_FX = {'siren': (siren, .1), 'ufoDrone': (ufo_drone, .12), 'charge': (charge, .25), 'fizz': (fizz, .3), 'beamHum': (beam_hum, .14)}
for e in E['ev']:
    ty, t = e['type'], e['t']
    if ty in FX: f, g_ = FX[ty]; add(sfxb, f(), t, g_, float(rng.uniform(-.15, .15)))
    elif ty in DUR_FX: f, g_ = DUR_FX[ty]; add(sfxb, f(e['d']), t, g_)
# room tone for the beige world (18-30): fluorescent hum, a fridge, a clock tick every second; this is all that remains in the silences
def room(d):
    tt = t_(d); x = (np.sin(2 * np.pi * 120 * tt) + .5 * np.sin(2 * np.pi * 240 * tt) + .25 * np.sin(2 * np.pi * 360 * tt)) * .012 + lp(brown(d), 250) * .03
    for k in range(int(d)): s = int(k * SR); tk = hp(nz(.025), 2500) * env_exp(.025, .003) * (.07 if k % 2 else .05); x[s:s + len(tk)] += tk[:len(x) - s]
    return x
add(amb, fade(room(12), .02, .05), 18.0, 1.0)
add(amb, fade(lp(brown(30), 500) * .02, .5, .5), 0, 1.0)
# voice: compress, balance by RMS, short early reflections
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, _ = sf.read(f'{HERE}/voices/{e["id"]}.wav'); y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vob, y, e['t'], 1.0, 0.0)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, gdb in [(.011, .25), (.019, .18), (.031, .12), (.047, .08), (.067, .05)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)
mus, _ = sf.read(f'{HERE}/music/score.wav'); mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .42 * duck[:, None] + sfxb * .8 + vob * 1.0 + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(f'{HERE}/mix.wav', mix.astype(np.float32), SR)
r = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f rms %.1f | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), r(mix), r(vob), r(mus * .42 * duck[:, None]), r(sfxb * .8), r(amb)))
