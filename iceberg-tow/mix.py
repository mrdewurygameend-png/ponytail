# Voice + ambience + foley on the page's EV events -> out/mix.wav
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import *  # noqa: F401,F403  (SR, filters, click, whoosh, creak, crash, thump, pop, ding, rumble, add, compress, limit…)

ev = json.load(open(f'{HERE}/events.json'))
DUR = ev['dur']; N = int(DUR * SR)
music = np.zeros((N, 2)); fx = np.zeros((N, 2))

def at(t): return int(t * SR)
def bed(buf, x, t0, gain, pan=0.0): add(buf, x[: max(0, N - at(t0))], t0, gain, pan)

# --- ambience: wind + sea, warm sections louder, underwater muffled
TAU = 2 * np.pi
sea = norm(lp(brown(DUR), 700)) * .5 + norm(bp(noise(DUR), 300, 2500)) * .15 * (1 + .6 * np.sin(t_(DUR) * TAU / 3.3))
amb_gain = np.interp(t_(DUR), [0, 12.8, 13.1, 17.2, 17.5, 30], [1, 1, .15, .15, .9, .9])
engine = norm(lp(np.sin(TAU * 52 * t_(DUR)) + .5 * np.sin(TAU * 104 * t_(DUR)) + .3 * noise(DUR), 220)) * np.interp(t_(DUR), [0, 5, 5.6, 10.1, 10.4, 12.8, 13, 23, 23.3, 26.4, 26.6, 28.3, 28.6, 30], [.6, .6, .1, .1, .5, .5, 0, 0, .4, .4, .1, .1, .5, .5])
fx[:, 0] += sea * amb_gain * .35; fx[:, 1] += np.roll(sea, 911) * amb_gain * .35
fx += (engine * .22)[:, None]

def siren(d):
    x = t_(d); f = 700 + 250 * np.sin(TAU * 2.2 * x)
    return np.sin(TAU * np.cumsum(f) / SR) * env_exp(d, d) * .6
def beep(): x = t_(.22); return np.sin(TAU * 1760 * x) * (x < .2) * .7
def splash(v=1.0): return norm(bp(noise(.7), 400, 5000)) * env_exp(.7, .18) * v
def sip(): return norm(bp(noise(.35), 600, 2200)) * env_exp(.35, .1) * (np.sin(TAU * 7 * t_(.35)) > 0) * .5
def machine(d):     # silly clanky reverse: tick-tock + falling wobble
    x = t_(d); s = np.sign(np.sin(TAU * (8 + 6 * x / d) * x)) * .25 + np.sin(TAU * (300 - 120 * x / d) * x + 3 * np.sin(TAU * 9 * x)) * .35
    return lp(s, 2500) * np.minimum(1, (d - x) * 3)
def anchor():       # chain rattle then splash
    out = np.zeros(int(.9 * SR))
    for i in range(12):
        c = clack(1.2 + .15 * (i % 4), .6); s = int(i * .045 * SR); out[s:s + len(c)] += c[: len(out) - s]
    sp = splash(1.0); out[-len(sp):] += sp
    return out
def bubble_bed(d):
    out = np.zeros(int(d * SR)); r = np.random.default_rng(3)
    for _ in range(int(d * 9)):
        s = int(r.uniform(0, d - .1) * SR); x = t_(.06); f = r.uniform(400, 1300)
        out[s:s + len(x)] += np.sin(TAU * f * (1 + 2 * x) * x) * env_exp(.06, .02) * .3
    return out

for e in ev['ev']:
    t, ty, d = e['t'], e['type'], e.get('d', .35)
    if ty == 'whoosh': add(fx, whoosh(d, 1), t, .5)
    elif ty == 'pop': add(fx, pop(1), t, .45)
    elif ty == 'sip': add(fx, sip(), t, .35, -.4)
    elif ty == 'step': add(fx, step(1), t, .4)
    elif ty == 'creak': add(fx, creak(1), t, .55, .2)
    elif ty == 'crash': add(fx, crash(1), t, .7); add(fx, rumble(1.2, 1), t, .6)
    elif ty == 'thump': add(fx, thump(1), t, .6)
    elif ty == 'click': add(fx, click(1.2, 1), t, .4)
    elif ty == 'siren': add(fx, siren(d), t, .22)
    elif ty == 'dive': add(fx, lp(whoosh(.5, 1), 1200), t, .8); add(fx, splash(1), t + .2, .5)
    elif ty == 'underwater': add(fx, lp(brown(d), 300) * .4 + bubble_bed(d), t, .6)
    elif ty == 'rise': add(fx, hp(whoosh(.5, 1), 800), t - .9, .4)
    elif ty == 'splash': add(fx, splash(1), t, .35, .3)
    elif ty == 'throw': add(fx, whoosh(.3, 1), t, .5, .4); add(fx, splash(.8), t + 1.0, .35, .6)
    elif ty == 'run':
        for k in range(5): add(fx, step(1), t + k * .19, .5)
    elif ty == 'beep': add(fx, beep(), t, .5)
    elif ty == 'anchor': add(fx, anchor(), t, .55, .3)
    elif ty == 'machine': add(fx, machine(d), t, .35, .2)

# --- voice: the user's own recording, as it is (compressed, then on top)
v, vsr = sf.read(f'{HERE}/audio/voice.wav', always_2d=False)
if v.ndim > 1: v = v.mean(1)
v = soxr.resample(v, vsr, SR)[:N]
v = compress(v / (np.abs(v).max() or 1), thr=.3, ratio=3)
voice = np.zeros(N); voice[:len(v)] = v
# duck ambience/foley ~6 dB while the voice speaks
envv = np.convolve(np.abs(voice), np.ones(int(.05 * SR)) / int(.05 * SR), 'same')
duck = np.interp(envv, [0, .05], [1, .5])
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
fx *= duck[:, None]
fx *= (rms(voice[voice != 0]) / 10 ** (10 / 20)) / rms(fx)     # voice ~10 dB over the rest
mix = fx + voice[:, None]
mix = limit(mix / np.abs(mix).max() * .9)
os.makedirs(f'{HERE}/out', exist_ok=True)
sf.write(f'{HERE}/out/mix.wav', mix, SR, subtype='PCM_24')
assert abs(len(mix) / SR - DUR) < .01 and np.isfinite(mix).all()
print('mix ok', round(len(mix) / SR, 2), 's')
