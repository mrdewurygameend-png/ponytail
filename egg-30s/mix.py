# Mix: gag SFX from events.json + sizzle bed + outdoor air + a small plucked score (no dialogue) → out/mix.wav
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import *
import pluck as PL
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
fx, bed, mus = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
rng = np.random.default_rng(5)


def glide(f0, f1, d, vib=0, shape='sine'):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d) * (1 + vib * np.sin(2 * np.pi * 7 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == 'sine' else 2 * ((ph / (2 * np.pi)) % 1) - 1


def fade(x, a=.005, b=.03):
    n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x


def boing(v=1.0):
    d = .55; tt = t_(d); f = 160 * (1 + .5 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt * 5)) * (1 + tt * .6)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .18)) * v


def scratch():
    d = .45; tt = t_(d); m = np.abs(np.sin(2 * np.pi * 4.5 * tt))
    x = np.zeros_like(tt)
    for i in range(0, len(tt), 480):
        f = 300 + 2200 * m[i]; x[i:i + 480] = bp(noise(.01)[:len(x[i:i + 480])], f * .6, f * 1.5)
    return norm(x * np.sin(np.pi * tt / d) + glide(700, 200, d, shape='saw') * .25 * m)


def clang():
    d = 1.4; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(523, 1, .5), (1347, .7, .35), (2213, .5, .25), (3120, .35, .15), (788, .5, .4)])
    return norm(x + hp(noise(d), 3000) * env_exp(d, .01) * .6)


def trombone():
    out = []
    for f, d in [(196, .42), (185, .42), (174.6, .42), (164.8, 1.3)]:
        tt = t_(d); vib = .015 * np.sin(2 * np.pi * 5.5 * tt) * (tt > .3)
        s = glide(f, f, d, shape='saw') if d < 1 else 2 * ((np.cumsum(f * (1 + vib)) / SR) % 1) - 1
        wah = np.minimum(1, tt / .06) * np.minimum(1, (d - tt) / .08)
        out.append((lp(s, 700) * (1 - np.minimum(tt / .25, 1)) + lp(s, 1500) * np.minimum(tt / .25, 1)) * wah)   # mute opening: dark → bright
    return norm(np.concatenate(out))


def crickets(d=2.0):
    tt = t_(d); x = np.zeros_like(tt)
    for k in range(6):
        s = int((.15 + k * .3) * SR); c = np.sin(2 * np.pi * 4600 * t_(.12)) * (np.sin(2 * np.pi * 30 * t_(.12)) > 0) * np.hanning(int(round(.12 * SR)))
        x[s:s + len(c)] += c[:len(x) - s]
    return x * .5


def beep(): return np.tanh(np.sin(2 * np.pi * 3150 * t_(.16)) * 3) * .5


def plop():
    d = .35; tt = t_(d)
    return norm(np.sin(2 * np.pi * np.cumsum(120 + 500 * tt / d) / SR) * env_exp(d, .07) + hp(noise(d), 2500) * env_exp(d, .05) * .6)


def splat(): d = .14; return norm(hp(noise(d), 1500) * env_exp(d, .025) + pop(.6)[:int(round(d * SR))] * .5)


G = dict(stamp=.5, plop=.8, slideup=.5, ting=.35, boing=.55, whoosh=.3, pew=.35, hit=.6, scratch=.75, twitch=.4, slidedown=.55, clang=.8, beep=.18,
         trombone=.4, crickets=.2, wipein=.4, wipeout=.3, click=.5)
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0); pan = float(rng.uniform(-.2, .2))
    x = {'stamp': lambda: pop() + np.pad(click(), (0, len(pop()) - len(click()))), 'plop': plop, 'slideup': lambda: fade(glide(380, 1700, .7, .04)),
         'ting': lambda: ding()[: int(.6 * SR)] * env_exp(.6, .15), 'boing': lambda: boing(v), 'whoosh': whoosh, 'pew': lambda: fade(glide(2200, 380, .16)) * env_exp(.16, .08),
         'hit': splat, 'scratch': scratch, 'twitch': lambda: fade(glide(900, 1800, .08)), 'slidedown': lambda: fade(glide(1600, 260, .85, .04)),
         'clang': clang, 'beep': beep, 'trombone': trombone, 'crickets': crickets, 'wipein': lambda: whoosh(.6), 'wipeout': lambda: whoosh(.4), 'click': click}.get(ty)
    if x: add(fx, x(), t, G[ty], 0 if ty in ('trombone', 'scratch', 'stamp') else pan)

# sizzle bed: crackling high noise growing with the heat; dies to a whisper in the crickets beat
tt = np.arange(N) / SR
heat = np.clip(tt / 19, 0, 1) * .6 + np.clip((tt - 19) / 7, 0, 1) * .4
on = np.clip((tt - 1.2) / .15, 0, 1) * np.where(tt > 28.2, .25, 1)
crack = hp(noise(DUR)[:N] * (rng.random(N) > .997) * 6, 2000)
siz = (bp(noise(DUR)[:N], 3000, 9000) * .25 + crack) * (.12 + .5 * heat) * on
bed[:, 0] += siz; bed[:, 1] += np.roll(siz, 400)
air = lp(brown(DUR)[:N], 500) * .05; bed[:, 0] += air; bed[:, 1] += np.roll(air, 900)
for b in [2.5, 4.1, 9.3]:   # a distant bird in the calm part
    c = fade(glide(3200, 4200, .09)) * .5; add(bed, np.concatenate([c, np.zeros(int(.05 * SR)), c]), b, .06, .6)

# score: 120 bpm, ukulele-ish nylon strums + music-box melody (A, B); scratch kills it at 16.6; low pizz pulse in C; out at 26.2
BEAT = .5
CH = [['C4', 'E4', 'G4', 'C5'], ['A3', 'E4', 'A4', 'C5'], ['F3', 'C4', 'F4', 'A4'], ['G3', 'D4', 'G4', 'B4']]
MEL = ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5']
t = .4
while t < 16.55:
    bar = int((t - .4) / (4 * BEAT)); ch = CH[bar % 4]; k = round((t - .4) / BEAT) % 4
    x = PL.strum('nylon_guitar', ch, .45, vel=.55 if k % 2 else .7, up=bool(k % 2))
    add(mus, x[:max(0, int((16.6 - t) * SR))], t, .35, -.25)
    if t >= 8.6 or k in (0, 2):   # melody joins fully in B (tension)
        m = PL.pluck('music_box', MEL[(round((t - .4) / BEAT)) % 8], .6, vel=.5)
        add(mus, m[:max(0, int((16.6 - t) * SR))], t + (.25 if t >= 8.6 else 0), .22, .3)
    t += BEAT
t = 19.2
while t < 26.0:   # creeping low pulse: pizz bass + heartbeat as the smoke builds
    n = ['C3', 'C3', 'C#3', 'C#3', 'D3', 'D#3', 'E3'][min(6, int((t - 19.2) / 1.0))]
    add(mus, PL.pluck('upright_bass_pizz', n, .5, vel=.75), t, .5, 0)
    t += .5 if t < 23 else .33
for k in range(4): add(mus, heartbeat(.7), 22.4 + k * .9, .35)

# duck the music under the big gags, then master
duck = np.ones(N)
for e in E['ev']:
    if e['type'] in ('scratch', 'clang', 'slidedown', 'slideup'):
        a, b = int(e['t'] * SR), int((e['t'] + .6) * SR); duck[a:b] = np.minimum(duck[a:b], .45)
mus *= lp(duck, 20)[:, None]
mixd = fx + bed + mus * 3.2
mixd = np.stack([limit(mixd[:, 0], .9), limit(mixd[:, 1], .9)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/mix.wav'), mixd.astype(np.float32), SR)
print('mix.wav', DUR, 's  peak', float(np.abs(mixd).max()))
