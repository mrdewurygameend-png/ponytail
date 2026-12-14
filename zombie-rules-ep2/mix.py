"""Score (synthesized from the cue map) + foley (from events.json) + voice (voices/) + room tone -> mix.wav
Run after events.mjs and voice.py:  LIB=<library> python mix.py"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, click, clack, whoosh, thump, ding, pop, step, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
E = json.load(open(f'{HERE}/events.json')); DUR = E['dur']; N = int(DUR * SR)
MUTE = (27.85, 29.5)                      # dead-air beat (story.js)
mus, sfx, amb, vo = (np.zeros((N, 2)) for _ in range(4))
rng = np.random.default_rng(3)
mf = lambda n: 440 * 2 ** ((n - 69) / 12)

# ---------- synth voices ----------
def saw(f, d): return 2 * ((np.cumsum(np.full(int(round(d * SR)), f)) / SR) % 1) - 1
def adsr(d, a=.01, rel=.1): tt = t_(d); return np.clip(np.minimum(tt / a, (d - tt) / rel), 0, 1)
def pluck(f, d=.3): return lp(saw(f, d) + .5 * saw(f * 1.005, d), 1400) * env_exp(d, d / 3) * adsr(d, .003, .02)
def bell(f, d=.8, idx=2.0):   # FM electric piano / marimba
    tt = t_(d); e = np.exp(-tt / (d / 3)); return np.sin(2 * np.pi * f * tt + idx * e * np.sin(2 * np.pi * f * tt)) * e * adsr(d, .002, .05)
def toypiano(f, d=.5): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + .5 * np.sin(4 * np.pi * f * tt * 1.01) + .25 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .12) * adsr(d, .002, .03)
def strings(f, d):
    x = sum(saw(f * c, d) for c in (.996, 1, 1.004)) / 3; tt = t_(d)
    return lp(x, 1800) * (.75 + .25 * np.sin(2 * np.pi * 8 * tt)) * adsr(d, .35, .25)
def brass(f, d): return lp(saw(f, d) + saw(f * 1.004, d), 1100) * adsr(d, .03, .15) * np.exp(-t_(d) / (d * .8))
def kick(v=1., muffled=False):
    d = .35; tt = t_(d); x = np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-tt / .04)) / SR) * np.exp(-tt / .12); return lp(x, 160) * v if muffled else x * v
def hat(): return hp(noise(.07), 7000) * env_exp(.07, .018)
def clap_(): d = .2; x = bp(noise(d), 900, 4500); return x * (env_exp(d, .05) + .6 * env_exp(d, .01) * (np.arange(len(x)) % 1500 < 400))
def theremin(notes, gl=.07):   # [(midi, dur)] legato, portamento, vibrato growing in after each onset
    f = np.concatenate([np.full(int(d * SR), mf(n)) for n, d in notes]); a = np.exp(-1 / (gl * SR))
    for i in range(1, len(f)): f[i] = a * f[i - 1] + (1 - a) * f[i]
    on = np.concatenate([np.minimum(1, np.arange(int(d * SR)) / (.15 * SR)) for _, d in notes]); tt = np.arange(len(f)) / SR
    f = f * (1 + .012 * on * np.sin(2 * np.pi * 5.5 * tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .15 * np.sin(2 * ph) + .06 * np.sin(3 * ph)) * adsr(len(f) / SR, .03, .08)
M = lambda x, at, g=1., pan=0.: add(mus, x, at, g, pan)

# ---------- score ----------
M(norm(saw(55, 6.2) + saw(82.7, 6.2)) * (.7 + .3 * np.sin(2 * np.pi * 6 * t_(6.2))) * adsr(6.2, .3, .3), 0, .18)       # A: alarm drone
for t0, sh in ((1.3, 1), (2.4, 1.19)):
    for n in (45, 51, 57): M(brass(mf(n) * sh, .7), t0, .22)
M(brass(mf(52), .22), 3.05, .3); M(brass(mf(46), .5), 3.3, .3)
M(norm(hp(noise(1.0), 500)) * np.linspace(0, 1, SR) ** 2, 5.2, .12)
bass = [45, 45, 48, 45, 52, 50, 48, 45]                                              # B: 100 bpm, pizzicato + marimba + wood block
for k in range(int((14.6 - 6.2) / .3)):
    at = 6.2 + k * .3; M(pluck(mf(bass[k % 8]) / 2, .28), at, .5)
    if k % 2: M(np.sin(2 * np.pi * 950 * t_(.05)) * env_exp(.05, .012), at, .25)
    if k % 4 == 0: M(bell(mf([69, 72, 67, 64][k // 4 % 4]), .5), at, .35)
M(norm(pluck(mf(45), .5) + pluck(mf(57), .5)), 14.45, .4)
chords = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62]]       # C: soft Rhodes arpeggios, toy-piano tune
for ci, ch in enumerate(chords * 2):
    at = 14.6 + ci * 1.0
    if at > 21.8: break
    for j, n in enumerate(ch): M(bell(mf(n), .9, 1.2), at + j * .22, .3)
for at, n in ((18.3, 76), (18.8, 74), (19.3, 72), (20.0, 67), (20.9, 72)): M(toypiano(mf(n), .5), at, .3)
for n in (48, 55, 60, 64, 67): M(bell(mf(n), .9, 1.2), 21.4, .3)
for k, ch in enumerate([(50, 53, 56), (51, 54, 57), (52, 55, 58), (53, 56, 59)]):          # D: tremolo strings climbing, then cut
    for n in ch: M(strings(mf(n), 1.55), 22.2 + k * 1.4, .22)
M(norm(saw(36.7, 5.65)) * adsr(5.65, 1, .1), 22.2, .12)
mus[int(MUTE[0] * SR):int(MUTE[1] * SR)] = 0                                         # silence: the score is cut, reverb-less
M(norm(saw(55, 1.1) + saw(55.5, 1.1)) * adsr(1.1, .6, .05), 29.5, .25); M(norm(bp(noise(1.1), 300, 5000)) * np.linspace(0, 1, int(1.1 * SR)) ** 2, 29.5, .15)
riff = [33, 33, 36, 33, 38, 36, 33, 31]                                              # E: 120 bpm, grid starts on the cut
lead = [(69, .5), (72, .5), (76, 1.0), (74, .5), (72, .5), (71, 1.0), (69, .5), (67, .5), (64, 1.0), (67, .5), (69, .5), (72, .5), (76, .5)]
for k in range(int((40 - 30.6) / .25)):
    at = 30.6 + k * .25; full = at >= 34.6
    M(lp(saw(mf(riff[k % 8]), .22), 900 if full else 350) * adsr(.22, .005, .05) + np.sin(2 * np.pi * mf(riff[k % 8]) * t_(.22)) * adsr(.22, .005, .05), at, .32)
    if k % 2 == 0: M(kick(1., not full), at, .6)
    if full and k % 2: M(hat(), at, .12)
    if full and k % 8 in (2, 6): M(clap_(), at, .35)
M(theremin(lead * 2), 34.6, .22)
M(norm(hp(noise(1.2), 3000)) * env_exp(1.2, .5), 39.0, .2)

# ---------- foley ----------
def sweep(f0, f1, d, c=1.): tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** ((tt / d) ** c)) / SR)
def S(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def noisy(d, lo, hi): return bp(noise(d), lo, hi)
def clatter(d, n):
    out = np.zeros(int(d * SR))
    for _ in range(n): c = clack(.8 + rng.random() * .6); s = int(rng.random() * (d - .05) * SR); out[s:s + len(c)] += c[:len(out) - s]
    return norm(out)
F = {
    'zoomIn': (lambda e: whoosh(.4), .5), 'whip': (lambda e: S(whoosh(.5), .4 * noisy(.5, 2000, 8000) * np.hanning(int(.5 * SR))), .55),
    'blip': (lambda e: np.sin(2 * np.pi * 1700 * t_(.05)) * np.hanning(int(.05 * SR)), .3),
    'beepBad': (lambda e: (np.sin(2 * np.pi * 220 * t_(.3)) + np.sin(2 * np.pi * 233 * t_(.3))) * adsr(.3, .01, .05), .3),
    'beepOk': (lambda e: np.concatenate([np.sin(2 * np.pi * 1000 * t_(.08)), np.sin(2 * np.pi * 1500 * t_(.12))]) * .8, .3),
    'siren': (lambda e: lp((np.sign(np.sin(2 * np.pi * np.cumsum(np.where((t_(e['d']) // .35) % 2 == 0, 700, 950)) / SR))), 2500) * adsr(e['d'], .05, .1), .2),
    'shuffle': (lambda e: np.concatenate([np.pad(step(.7), (0, int(.2 * SR)))[:int(.35 * SR)] for _ in range(max(1, int(e['d'] / .35)))]), .4),
    'scan': (lambda e: sweep(400, 2200, .5) * (.6 + .4 * np.sin(2 * np.pi * 30 * t_(.5))) * np.hanning(int(.5 * SR)), .3),
    'ding': (lambda e: ding(1), .35), 'slide': (lambda e: S(whoosh(.9), .5 * lp(noise(.9), 300) * np.hanning(int(.9 * SR))), .4),
    'rattle': (lambda e: clatter(.35, 7), .45), 'steam': (lambda e: hp(noise(.6), 2500) * np.hanning(int(.6 * SR)), .22),
    'bonk': (lambda e: S(thump(1, 130), .6 * np.sin(2 * np.pi * 260 * t_(.2)) * env_exp(.2, .05)), .55),
    'coin': (lambda e: (np.sin(2 * np.pi * 2400 * t_(.4)) + .6 * np.sin(2 * np.pi * 3600 * t_(.4))) * env_exp(.4, .12), .3),
    'can': (lambda e: S(thump(1, 90), clatter(.25, 3) * .5), .55), 'psst': (lambda e: hp(noise(.4), 3000) * np.hanning(int(.4 * SR)), .3),
    'sigh': (lambda e: lp(noise(.8), 900) * np.hanning(int(.8 * SR)) ** 2, .3),
    'hum': (lambda e: (np.sin(2 * np.pi * 60 * t_(e['d'])) + .5 * np.sin(2 * np.pi * 180 * t_(e['d']))) * (.6 + .4 * np.sin(2 * np.pi * 7 * t_(e['d']))) * adsr(e['d'], .5, .2), .06),
    'punch': (lambda e: S(thump(1, 60), whoosh(.2)), .6), 'gulp': (lambda e: lp(sweep(420, 110, .22, .6) * env_exp(.22, .09), 1200), .6),
    'zap': (lambda e: S(noisy(.5, 1000, 6000) * env_exp(.5, .15), saw(80, .5) * env_exp(.5, .2) * .4), .4),
    'crunch': (lambda e: lp(clatter(.8, 12), 5000), .3), 'uipop': (lambda e: pop(1), .4), 'tap': (lambda e: click(1), .5),
    'toss': (lambda e: whoosh(.35), .3), 'chomp': (lambda e: S(clatter(.3, 2), lp(noise(.2), 3000) * env_exp(.2, .04)), .5),
}
for e in E['ev']:
    if e['type'] in F: f, g = F[e['type']]; add(sfx, f(e).astype(np.float64), e['t'], g, float(rng.uniform(-.2, .2)))

# ---------- room tone (stays through the silence) ----------
tt = t_(DUR); brown = np.cumsum(noise(DUR)); brown -= np.linspace(brown[0], brown[-1], len(brown)); brown = lp(hp(brown, 20), 400); brown = brown / np.abs(brown).max()
hum_ = (np.sin(2 * np.pi * 120 * tt) + .4 * np.sin(2 * np.pi * 240 * tt)) * .012
wind = lp(noise(DUR), 700) * .05 * np.clip((tt - 30) / 2, 0, 1)
for c in (0, 1): amb[:, c] = brown * .03 + hum_ + wind

# ---------- voice ----------
D = json.load(open(f'{HERE}/voices/dur.json')); VO = {'l1': .5, 'l2': 6.6, 'l3': 15.0, 'l4': 22.4, 'l5': 31.0}
for id, t0 in VO.items():
    y, _ = sf.read(f'{HERE}/voices/{id}.wav'); y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    add(vo, y, t0, 1.0, 0)

# ---------- balance: duck the score under speech ----------
act = (np.abs(vo).max(1) > .01).astype(float)
duck = 1 - .5 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .5 * duck[:, None] + sfx * .8 + vo + amb
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(f'{HERE}/mix.wav', mix.astype(np.float32), SR)
rd = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.2f rms %.1f | voice %.1f music %.1f sfx %.1f' % (np.abs(mix).max(), rd(mix), rd(vo), rd(mus * .5 * duck[:, None]), rd(sfx * .8)))
