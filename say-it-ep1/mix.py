"""SAY IT! EP.1 score + voice + foley → out/mix.wav (mux.sh normalises to −14 LUFS).
150 BPM, A minor anime-opening rock, all synthesised with numpy. Grid and voice placement come from beats.json;
panel foley comes from events.json (window.EV, exported by core/render/events.mjs) once the picture exists.
Instrument voices adapted from the library's manga-panels demo mix.py."""
import os, sys, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ.get('LIB', '/root/lemo-opuscar'), 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add, compress, limit

BJ = json.load(open(os.path.join(HERE, 'beats.json')))
EVP = os.path.join(HERE, 'events.json')
EV = json.load(open(EVP))['ev'] if os.path.exists(EVP) else []
BPM = BJ['bpm']; B = 60 / BPM; OFF = BJ['offset']; DUR = BJ['dur']
N = int((DUR + .5) * SR)
mus, drm, fx, vox = (np.zeros((N, 2)) for _ in range(4))
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
rng = np.random.default_rng(11)
A = add
Bt = lambda b: OFF + b * B                 # beat b from bar 0
bar = lambda n: Bt(4 * n)
C = {k: bar(v) for k, v in BJ['cuts'].items()}

# ── drums ──
def kick(v=1.):
    d = .35; tt = t_(d); f = 50 + 150 * np.exp(-tt / .025)
    return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .1) + hp(noise(d), 2500) * env_exp(d, .004) * .6) * 2.2) * v
def snare(v=1.):
    d = .26; tt = t_(d)
    body = np.sin(2 * np.pi * np.cumsum(200 + 60 * np.exp(-tt / .01)) / SR) * env_exp(d, .045)
    return norm(np.tanh((body * .7 + bp(noise(d), 1500, 9500) * env_exp(d, .06)) * 1.7)) * v
def hat(v=1., d=.045): return norm(hp(noise(d), 8500) * env_exp(d, d / 4)) * v
def ohat(v=1.): return norm(hp(noise(.24), 7000) * env_exp(.24, .07)) * v
def crash(v=1., d=2.2): return norm(hp(noise(d), 3800) * env_exp(d, .6) + bp(noise(d), 5000, 11000) * env_exp(d, .22) * .5) * v
def tom(f=110, v=1.):
    d = .3; tt = t_(d)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-tt / .03))) / SR) * env_exp(d, .1) * 1.5) * v
def clap(v=1.):
    d = .2; out = np.zeros(int(d * SR))
    for k, dt in enumerate((0, .011, .022)):
        s = int(dt * SR); c = bp(noise(.18), 900, 6000) * env_exp(.18, .03 if k == 2 else .006); out[s:s + len(c)] += c[:len(out) - s]
    return norm(out) * v

# ── pitched ──
def saw(f, d, det=0.): ph = (t_(d) * f * (1 + det)) % 1; return 2 * ph - 1
def power(root, d, v=1., mute=False):
    tt = t_(d)
    x = sum(saw(mtof(n), d, dt) for n in (root, root + 7, root + 12) for dt in (-.004, .005))
    x = lp(np.tanh(x * 3.4), 1300 if mute else 4000, 2)
    e = np.minimum(1, tt / .002) * np.exp(-tt / .06) if mute else np.minimum(1, tt / .004) * (np.exp(-tt / .45) * .55 + .45)
    return x * e * np.minimum(1, (d - tt) / .02) * v
def bass(n, d, v=1.):
    tt = t_(d); f = mtof(n)
    x = lp(np.tanh((saw(f, d) * .6 + np.sign(np.sin(2 * np.pi * f * tt)) * .4) * 1.6), 1000)
    return x * np.minimum(1, tt / .003) * np.exp(-tt / (d * .9 + .05)) * np.minimum(1, (d - tt) / .015) * v
def lead(n, d, v=1.):
    tt = t_(d); f = mtof(n) * (1 + .007 * np.sin(2 * np.pi * 5.5 * tt) * np.minimum(1, tt / .15))
    ph = np.cumsum(f) / SR
    x = lp(np.sign(np.sin(2 * np.pi * ph)) * .45 + (2 * (ph % 1) - 1) * .45 + (2 * ((ph * 1.005) % 1) - 1) * .3, 3800)
    return x * np.minimum(1, tt / .008) * (np.exp(-tt / .5) * .35 + .65) * np.minimum(1, (d - tt) / .03) * v

# ── foley ──
def impact(v=1.):
    d = 1.2; tt = t_(d)
    x = np.sin(2 * np.pi * np.cumsum(32 + 120 * np.exp(-tt / .05)) / SR) * env_exp(d, .35) + lp(noise(d), 2200) * env_exp(d, .06)
    return np.tanh(x * 1.6) * v
def riser(d, v=1.):
    tt = t_(d); n = noise(d); out = np.zeros_like(n); hop = 480
    for i in range(0, len(n), hop):
        hi = min(len(n), i + hop); f = 500 + 7000 * (i / len(n)) ** 2
        out[i:hi] = bp(n[max(0, i - 2000):hi], f * .7, min(f * 1.4, 20000))[-(hi - i):]
    return norm(out) * (tt / d) ** 2 * v
def tick(v=1.): d = .03; return bp(noise(d), 3000, 9000) * env_exp(d, .004) * v * 3
def brush(v=1., d=.22):
    tt = t_(d); return norm(bp(noise(d), 1800, 9000) * np.sin(np.pi * tt / d) ** 1.5 + hp(noise(d), 6000) * env_exp(d, .03) * .4) * v
def whoosh(v=1., d=.4):
    tt = t_(d); return norm(bp(noise(d), 500, 6000) * np.sin(np.pi * tt / d) ** 2) * v
def shine(v=1.):
    d = .9; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / (.35 / k)) for k, f in enumerate((2960, 4430, 6210, 7900), 1))) * v
def page(v=1.):
    d = .32; tt = t_(d); flut = .55 + .45 * np.sin(2 * np.pi * (28 + 30 * tt) * tt) ** 2
    return norm(bp(noise(d), 900, 7000) * flut * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7) * v
def pop(v=1.): return norm(np.sin(2 * np.pi * np.cumsum(np.linspace(500, 1400, int(.05 * SR))) / SR) * env_exp(.05, .015)) * v

# ═══ score: A minor, Am F C G verse / F G Em Am chorus ═══
Am, F, Cc, G, Em, Dm = 45, 41, 48, 43, 40, 50
def groove(b0, bars, prog, mute=True, hats=.38, open_hat=False, four=False):
    for i in range(bars):
        s = b0 + 4 * i; n = prog[i % len(prog)]
        for k in range(8):
            A(mus, power(n, B / 2 * .9, mute=mute and k % 4 != 0), Bt(s + k / 2), .44 if k % 4 else .5)
            A(mus, bass(n - 12, B / 2 * .9), Bt(s + k / 2), .5)
            if not open_hat: A(drm, hat(.45 if k % 2 else .28), Bt(s + k / 2), hats)
        if four:
            for b in range(4): A(drm, kick(), Bt(s + b), 1.)
            if open_hat:
                for b in range(4): A(drm, ohat(.5), Bt(s + b + .5), .3)
        else:
            for b in (0, 1.5, 2.5): A(drm, kick(), Bt(s + b), .9)
        for b in (1, 3): A(drm, snare(), Bt(s + b), .75); A(drm, clap(), Bt(s + b), .25)

# hook (bars 0–2): one slam on the ドンッ, light pulse under the question, half a bar of stop before "?"
A(drm, crash(1.), C['hook'], .7); A(drm, kick(1.1), C['hook'], 1.); A(fx, impact(), C['hook'], .6)
A(mus, power(Am, B * 3.5), C['hook'], .5); A(mus, bass(Am - 12, B * 3.5), C['hook'], .5)
for b in range(4, 10):
    A(drm, kick(.7), Bt(b), .55 if b % 2 == 0 else .0); A(drm, hat(.4), Bt(b + .5), .25)
    A(mus, power([F, F, Cc, Cc, G, G][b - 4], B * .45, mute=True), Bt(b), .3)
for k in range(4): A(drm, tom(180 - 30 * k), Bt(10 + k / 2), .55)          # fill into the stop
# verse (bars 3–8)
A(drm, crash(.9), C['noway'], .7)
groove(12, 6, [Am, F, Cc, G])
A(drm, crash(.7), C['slay'], .5); A(drm, crash(.7), C['anyway'], .5)
# recap / pre (bars 9–10): 16th hats, snare roll into bar 11
for i in range(2):
    s = 36 + 4 * i; n = [F, G][i]
    A(mus, power(n, B * 4 * .97), Bt(s), .42);
    for k in range(8): A(mus, bass(n - 12, B / 2 * .9), Bt(s + k / 2), .5)
    for k in range(16): A(drm, hat(.5 if k % 4 == 0 else .3), Bt(s + k / 4), .35)
    for b in range(4): A(drm, kick(), Bt(s + b), .9)
    if i == 0:
        for b in (1, 3): A(drm, snare(), Bt(s + b), .75)
for k in range(8): A(drm, snare(.3 + .08 * k), Bt(42 + k / 4), .7)
# room + homework (bars 11–12): drums thin out, clock ticks, riser into the freeze
A(mus, power(Dm, B * 4), C['room'], .26); A(mus, bass(Dm - 24, B * 4), C['room'], .3)
A(mus, power(Em, B * 4), C['homework'], .3); A(mus, bass(Em - 12, B * 4), C['homework'], .32)
for b in range(8): A(drm, kick(.8), Bt(44 + b), .5 if b % 2 == 0 else .3)
for b in range(int((C['ma'] - C['room']) / B) - 2): A(fx, tick(), C['room'] - B + b * B, .28 if b % 2 else .4, .3)   # J-cut: clock one beat early
A(fx, riser(B * 4), C['homework'], .3); A(fx, whoosh(1., .5), C['homework'] - .1, .5)
# freeze (bars 13–14): hats only, thinning, then nothing
for k in range(8): A(drm, hat(.5), Bt(52 + k / 2), .3)
for k in range(4): A(drm, hat(.45), Bt(56 + k), .25)
# 間 (bar 15): real silence — handled by BJ['silence']
# reveal (bars 16–17): first sound after the silence = the biggest hit
A(drm, crash(1.2, 3.), C['reveal'], .9); A(drm, kick(1.2), C['reveal'], 1.); A(fx, impact(1.2), C['reveal'], .8)
A(fx, shine(), C['reveal'] + .25, .35)
groove(64, 2, [Am, Am], mute=False, four=True)
# chorus (bars 18–21): four-on-the-floor, open hats, lead hook
A(drm, crash(1.), C['merge'], .7); A(fx, page(1.), C['merge'] - .15, .5)
groove(72, 4, [F, G, Em, Am], mute=False, open_hat=True, four=True)
MEL = [[(0, 76, .5), (.5, 76, .5), (1, 77, .5), (1.5, 76, .5), (2, 74, 1), (3, 72, 1)],
       [(0, 74, .5), (.5, 74, .5), (1, 76, .5), (1.5, 74, .5), (2, 72, 1), (3, 71, 1)],
       [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 79, 1), (3, 76, 1)],
       [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 2)]]
for i, ph in enumerate(MEL):
    for b, n, d in ph: A(mus, lead(n, B * d * .92), Bt(72 + 4 * i + b), .2, .1)
# CTA (bars 22–24): half time, one last hit at the end mark
for i in range(2):
    s = 88 + 4 * i; n = [F, G][i]
    A(mus, power(n, B * 4 * .97), Bt(s), .4); A(mus, bass(n - 12, B * 2), Bt(s), .5); A(mus, bass(n - 12, B * 2), Bt(s + 2), .45)
    A(drm, kick(), Bt(s), 1.); A(drm, snare(), Bt(s + 2), .8); A(drm, hat(.4), Bt(s + 1), .3); A(drm, hat(.4), Bt(s + 3), .3)
for k in range(4): A(drm, snare(.5 + .12 * k), Bt(96 + k / 2), .8)
A(drm, crash(1.1, 2.), C['end'], .85); A(drm, kick(1.2), C['end'], 1.)
A(mus, power(Am, DUR - C['end']), C['end'], .55); A(mus, bass(Am - 12, DUR - C['end']), C['end'], .55)

# ═══ foley from the picture's events (panel ink-ins, sfx slams…) ═══
FX = {'brush': brush, 'impact': impact, 'whoosh': whoosh, 'shine': shine, 'page': page, 'tick': tick, 'pop': pop}
for e in EV:
    f = FX.get(e['type'])
    if f is None: print('unknown event', e['type']); continue
    A(fx, f(1.), e['t'], e.get('g', 1) * .45, e.get('pan', 0))

# ═══ voice: compress, place, then duck the music under it ═══
end = 0.
for v in sorted(BJ['voice'], key=lambda v: v['t']):
    x, sr = sf.read(os.path.join(HERE, 'voice', 'wav', v['id'] + '.wav'))
    x = soxr.resample(x, sr, SR)
    assert v['t'] >= end - .02, f"{v['id']} at {v['t']} overlaps the previous line (ends {end:.2f})"
    end = v['t'] + len(x) / SR
    A(vox, norm(compress(norm(x, .9), .3, 4.)), v['t'], .9)
env = np.abs(vox[:, 0]); k = int(.12 * SR)
env = np.convolve(env, np.ones(k) / k, 'same'); env = np.minimum(1, env / (env.max() * .25))
duck = 1 - .62 * env

mix = (mus * .65 + drm * .62) * duck[:, None] + fx * .9 + vox * 1.8
mix = np.stack([compress(mix[:, c], .35, 3.) for c in range(2)], 1)
s0, s1 = BJ['silence']; i0, i1 = int(s0 * SR), int(s1 * SR)
g = np.ones(N); g[i0 - 480:i0] = np.linspace(1, 0, 480); g[i0:i1] = 0; mix *= g[:, None]
f0, f1 = BJ['fade_out']; a, b = int(f0 * SR), int(f1 * SR); fd = np.ones(N); fd[a:b] = np.linspace(1, 0, b - a) ** 1.4; fd[b:] = 0
mix = np.stack([limit(mix[:, c] * fd, .92) for c in range(2)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:int(DUR * SR)].astype(np.float32), SR)
# voice-to-music balance while speaking (target ≈ +10 dB)
sp = env > .5
r = lambda x: 20 * np.log10(np.sqrt(np.mean(x[sp] ** 2)) + 1e-9)
print(f"mix ok {DUR}s · voice {r(vox[:, 0] * 1.8):.1f} dB vs music {r(((mus * .65 + drm * .62) * duck[:, None])[:, 0]):.1f} dB while speaking")
