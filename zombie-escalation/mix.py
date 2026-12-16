"""Scene 1 mix: synthesized chase cue + procedural foley (from events.json) + pitched-up scream → out/mix.wav
Run after core/render/events.mjs. Uses $LIB/core/audio/sfx.py."""
import os, sys, json, numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, step, thump, compress, limit, add

E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(3)
nz = lambda d: rng.standard_normal(len(t_(d)))
mus, fol, vox, amb = (np.zeros((N, 2)) for _ in range(4))
mf = lambda m: 440 * 2 ** ((m - 69) / 12)

# ——— score: 150 bpm action cue, first beat on frame 0 ———
B = 60 / 150
def bass(m, d):
    tt = t_(d); ph = np.cumsum(np.full(len(tt), mf(m))) / SR
    x = (2 * (ph % 1) - 1) + .5 * np.sin(2 * np.pi * 2 * ph) + .3 * np.sin(2 * np.pi * 3 * ph)   # harmonics so it speaks on phones
    return lp(x, 900) * np.minimum(1, tt / .004) * env_exp(d, d * .9)
def arp(m, d):
    tt = t_(d); return np.sign(np.sin(2 * np.pi * mf(m) * tt)) * env_exp(d, .05) * .5
def kick(): d = .25; tt = t_(d); return np.sin(2 * np.pi * np.cumsum(50 + 110 * np.exp(-tt / .03)) / SR) * env_exp(d, .09)
def snare(): d = .2; return norm(bp(nz(d), 1200, 6000) * env_exp(d, .05) + np.sin(2 * np.pi * 190 * t_(d)) * env_exp(d, .03) * .6)
def hat(v=1): d = .05; return bp(nz(d), 7000, 12000) * env_exp(d, .01) * v + np.sin(2 * np.pi * 8100 * t_(d) + 3 * np.sin(2 * np.pi * 5300 * t_(d))) * env_exp(d, .008) * .15 * v
def crash(): d = 1.6; return norm(bp(nz(d), 3000, 11000) * env_exp(d, .45))
def theremin(notes):          # [(t, midi)] legato with ~70 ms portamento and vibrato fading in after each onset
    tt = np.arange(N) / SR; f = np.full(N, mf(notes[0][1])); on = np.zeros(N)
    for (a, m), (b, _) in zip(notes, notes[1:] + [(DUR, 0)]):
        i0, i1 = int(a * SR), int(b * SR); prev = f[i0 - 1] if i0 else mf(m)
        g = np.minimum(1, (tt[i0:i1] - a) / .07); f[i0:i1] = prev * (mf(m) / prev) ** g; on[i0:i1] = tt[i0:i1] - a
    f *= 1 + .012 * np.sin(2 * np.pi * 6 * tt) * np.minimum(1, np.maximum(0, on - .15) / .2)
    ph = np.cumsum(f) / SR
    return (np.sin(2 * np.pi * ph) + .15 * np.sin(4 * np.pi * ph) + .07 * np.sin(6 * np.pi * ph)) * np.minimum(1, tt / .02)
def spring_verb(x, mix=.22):
    ir = nz(.9) * env_exp(.9, .18); ir[:int(.02 * SR)] = 0
    return x + np.convolve(x, ir)[:len(x)] * mix * .02

line = [40, 40, 43, 40, 45, 40, 46, 47, 40, 40, 43, 40, 46, 45, 44, 43, 40, 40, 43, 47] * 7   # E minor, chromatic turn
for k, m in enumerate(line):
    if k * B / 2 < DUR: add(mus, bass(m, B / 2), k * B / 2, .55)
for k in range(int(DUR / (B / 4)) + 1):
    add(mus, arp([64, 67, 71, 76][k % 4] + (1 if k >= 16 else 0), B / 4), k * B / 4, .09, .35)
    add(mus, hat(.8 if k % 2 else .45), k * B / 4, .25, -.25)
for k in range(int(DUR / B) + 1):
    add(mus, kick(), k * B, .8)
    if k % 2: add(mus, snare(), k * B, .45, .1)
add(mus, kick() * 1.2, 0, .9); add(mus, crash(), 0, .35, .2)
add(mus, bass(28, .5) * 1.3, 0, .6)                                                   # downbeat stab
lead = spring_verb(theremin([(0, 76), (.4, 77), (.6, 76), (.8, 78), (1.2, 79), (1.4, 82), (1.6, 83), (5.2, 76), (5.4, 79), (5.6, 83), (5.8, 88), (6.0, 79), (6.4, 76), (6.8, 74), (7.4, 83), (8.0, 81), (8.6, 86), (9.2, 88), (12.6, 83), (12.8, 82), (13.0, 81), (13.2, 80), (13.4, 79), (13.6, 78), (13.8, 77)]))
add(mus, lead * np.minimum(1, np.arange(N) / SR / .05), 0, .16, -.15)

# silence is the punchline: hard cut (tails included) on the sparkle, back in on the lunge with a hit
EVT = {e['type']: e for e in E['ev']}
OFFS = [e['t'] for e in E['ev'] if e['type'] == 'musicOff']; ONS = [e['t'] for e in E['ev'] if e['type'] == 'musicOn']
tt_ = np.arange(N) / SR; gate = np.ones(N)
for off, on in zip(OFFS, ONS): gate[(tt_ >= off) & (tt_ < on)] = 0
mus *= gate[:, None]
for on in ONS: add(mus, kick() * 1.2, on, .9); add(mus, crash(), on, .4, .2); add(mus, bass(28, .5) * 1.3, on, .6)
def trem_strings(d):   # panic tremolo strings for the retreat
    tt = t_(d); x = sum(2 * ((np.cumsum(np.full(len(tt), mf(m) * (1 + .003 * np.sin(2 * np.pi * 5.5 * tt + m)))) / SR) % 1) - 1 for m in [64, 67, 70, 76])
    return norm(lp(x, 3000)) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 14 * tt))) * np.minimum(1, tt / .05)
if len(ONS) > 1: add(mus, trem_strings(DUR - ONS[-1]), ONS[-1], .25, .2)
def choir(d):   # E-major "aah" for the crate reveal: stacked sines through a vowel formant, slow swell
    tt = t_(d); x = sum(np.sin(2 * np.pi * mf(m) * tt * (1 + .004 * np.sin(2 * np.pi * 5 * tt))) for m in [64, 68, 71, 76])
    x = bp(x, 500, 1400) + .4 * x
    return norm(x) * np.sin(np.pi * np.minimum(tt / d, 1)) ** .7

# ——— foley ———
def shuffle(): d = .16; return norm(lp(nz(d), 900) * np.sin(np.pi * t_(d) / d) ** 2)
def groan(n):
    d = .7; tt = t_(d); f0 = [95, 80, 110][n] * (1 + .08 * np.sin(2 * np.pi * 4 * tt)) * (1 - .15 * tt / d)
    ph = np.cumsum(f0) / SR; x = 2 * (ph % 1) - 1
    x = bp(x, 400, 700) + .6 * bp(x, 900, 1300) + .2 * lp(nz(d), 600)
    return norm(x * np.sin(np.pi * tt / d) ** .6)
def plip():
    d = .1; tt = t_(d); f = 900 * (2600 / 900) ** np.minimum(1, tt / .05)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .02))
def ping():      # bright bell + shimmer for the sparkle in the eyes
    d = .9; tt = t_(d); x = sum(np.sin(2 * np.pi * f * tt) * env_exp(d, .35 / k) / k for k, f in enumerate([2637, 5274, 7040, 3951], 1))
    return norm(x + bp(nz(d), 6000, 12000) * env_exp(d, .05) * .3)
def tink(): d = .25; tt = t_(d); return norm(np.sin(2 * np.pi * 4186 * tt) * env_exp(d, .06) + np.sin(2 * np.pi * 6272 * tt) * env_exp(d, .03) * .5)
def screech(d):  # rubber squeal: wobbling ~2.3 kHz tone with harmonics over scraping noise
    tt = t_(d); f = 2300 + 250 * np.sin(2 * np.pi * 23 * tt) + 120 * np.sin(2 * np.pi * 7 * tt) - 500 * tt / d
    ph = np.cumsum(f) / SR; x = np.sin(2 * np.pi * ph) + .45 * np.sin(4 * np.pi * ph) + .2 * np.sin(6 * np.pi * ph)
    x = x + bp(nz(d), 1500, 6000) * .6
    return norm(np.tanh(1.5 * x) * np.minimum(1, tt / .01) * np.minimum(1, (d - tt) / .12))
def dustpuff(): d = .8; return norm(lp(nz(d), 700) * env_exp(d, .25))
def whoosh_(d=.4): tt = t_(d); return norm(bp(nz(d), 500, 3500) * np.sin(np.pi * tt / d) ** 2)
def creak(): d = .25; tt = t_(d); return norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(90 + 60 * tt / d) / SR)), 300, 2000) * np.sin(np.pi * tt / d))
def pok():       # wooden bat on a zombie head: crack + body thud
    d = .3; tt = t_(d); crack = bp(nz(d), 1500, 5000) * env_exp(d, .012) + np.sin(2 * np.pi * 900 * tt) * env_exp(d, .02) * .6
    return norm(crack + thump(1, 85)[:len(tt)] * .9)
def yelp(n):    # zombie squeak as it flies off
    d = .35; tt = t_(d); f = [380, 300][n] * (1 + 1.2 * tt / d); ph = np.cumsum(f) / SR; x = 2 * (ph % 1) - 1
    return norm((bp(x, 600, 1000) + .5 * bp(x, 1200, 2000)) * np.sin(np.pi * tt / d))
def sting():    # smug "ta-da": two kazoo-ish notes, major
    out = np.zeros(int(.9 * SR))
    for at, m, d in [(0, 72, .14), (.16, 79, .6)]:
        tt = t_(d); ph = np.cumsum(mf(m) * (1 + .01 * np.sin(2 * np.pi * 6 * tt))) / SR; x = bp(np.sign(np.sin(2 * np.pi * ph)), 400, 2500) * np.minimum(1, tt / .01) * np.minimum(1, (d - tt) / .05)
        out[int(at * SR):int(at * SR) + len(x)] += x
    return norm(out)
def horde(d):   # growl chorus: many layered groans, the crowd grows louder to the end
    out = np.zeros(int(d * SR)); r = np.random.default_rng(9)
    for k in range(int(d * 9)):
        at = r.random() * (d - .6); g = groan(k % 3) * (.5 + .5 * r.random())
        st = int(at * SR); out[st:st + len(g)] += g[:len(out) - st]
    tt = t_(d)[:len(out)]; return norm(lp(out, 2500)) * (.4 + .6 * (tt / d) ** 1.3)
def gulp(): d = .22; tt = t_(d); return norm(lp(np.sin(2 * np.pi * np.cumsum(420 * (110 / 420) ** (tt / d)) / SR) * env_exp(d, .07), 1200))
def rattle(): d = .03; return norm(bp(nz(d), 4000, 9000) * env_exp(d, .004))
for e in E['ev']:
    t = e['t']
    if e['type'] == 'step':
        add(fol, step(e['v']), t, .32, .1); add(fol, thump(.4, 120)[:int(.08 * SR)], t, .18)
        if round(t * 10) % 2: add(fol, rattle(), t + .01, .08, .15)
    elif e['type'] == 'shuffle': add(fol, shuffle(), t, .2, -.5)
    elif e['type'] == 'groan': add(fol, groan(e['n']), t, .2, -.45 - .15 * e['n'])
    elif e['type'] == 'giant': add(fol, thump(1, 42), t, .32, -.3)                     # barely there: sub only
    elif e['type'] == 'plip': add(fol, plip(), t, .07, -.2)
    elif e['type'] == 'ping': add(fol, ping(), t, .55, .1)
    elif e['type'] == 'glint': add(fol, tink(), t, .14, (t * 7 % 2) - 1)
    elif e['type'] == 'choir': add(fol, choir(e['d']), t, .22)
    elif e['type'] == 'screech': add(fol, screech(e['d']), t, .24, .15)
    elif e['type'] == 'dust': add(fol, dustpuff(), t, .35, -.1)
    elif e['type'] == 'stop': add(fol, thump(.7, 90), t, .3)
    elif e['type'] == 'crouch': add(fol, creak(), t, .15, .1)
    elif e['type'] == 'lunge': add(fol, whoosh_(.45), t, .5, .3)
    elif e['type'] == 'cut': add(fol, whoosh_(.12), t - .06, .12)
    elif e['type'] == 'clack': add(fol, thump(.6, 300)[:int(.1 * SR)], t, .3)
    elif e['type'] == 'creak': add(fol, creak(), t, .2, -.1)
    elif e['type'] == 'swish': add(fol, whoosh_(.18), t, .45, -.2)
    elif e['type'] == 'spin': add(fol, whoosh_(.5), t, .45, .2)
    elif e['type'] == 'pok': add(fol, pok(), t, .75)
    elif e['type'] == 'yelp': add(fol, yelp(e['n']), t, .3, [-.6, .6][e['n']])
    elif e['type'] == 'fly': add(fol, whoosh_(.5), t, .25, [-.7, .7][int(t > 8)])
    elif e['type'] == 'sting': add(fol, sting(), t, .3)
    elif e['type'] == 'horde': add(fol, horde(e['d']), t, 1.5, -.15)
    elif e['type'] == 'gulp': add(fol, gulp(), t, .5)
amb_bed = lp(np.cumsum(nz(DUR + .01))[:N], 400); amb_bed = norm(hp(amb_bed, 40)) * .05
add(amb, amb_bed, 0, 1)

# ——— scream: Kokoro take pitched +9 st, jumping to +12 st at the glance back; saturated, bounced by the run ———
def load(n):
    x, sr = sf.read(os.path.join(HERE, 'voices', n + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    return soxr.resample(x, sr, SR) if sr != SR else x
a, b = load('scream_up9'), load('scream_up12')
L = min(len(a), len(b), N); a, b = a[:L], b[:L]
glance = next(e['t'] for e in E['ev'] if e['type'] == 'glance')
w = np.clip((np.arange(L) / SR - glance) / .05, 0, 1)
s = a * (1 - w) + b * w * 1.1
s = s * (1 - .25 * (np.sin(2 * np.pi * 10 * np.arange(L) / SR) * .5 + .5))           # 10 steps/s bounce in the voice
s = np.tanh(norm(hp(s, 150)) * 2.2); s = compress(s * .8)
s = s * np.minimum(1, np.arange(L) / SR / .01)
scream_t = next(e['t'] for e in E['ev'] if e['type'] == 'scream')
add(vox, s, scream_t + .02, 1.1, .05)
# second scream across the head-on shot, cut dead by the ping
c = load('scream_a_up9'); t2 = EVT['scream2']['t']; c = c[:int((EVT['ping']['t'] - t2) * SR)]
c = c * (1 - .25 * (np.sin(2 * np.pi * 10 * np.arange(len(c)) / SR) * .5 + .5))
c = compress(np.tanh(norm(hp(c, 150)) * 2.2) * .8); c[-int(.008 * SR):] *= np.linspace(1, 0, int(.008 * SR))
add(vox, c, t2, 1.0, 0)
eep = load('scream_up12')[:int(.3 * SR)]; eep = compress(np.tanh(norm(hp(eep, 200)) * 2) * .8); eep[-int(.03 * SR):] *= np.linspace(1, 0, int(.03 * SR))
add(vox, eep, EVT['eep']['t'], .9)

# duck music ~4 dB under the scream
env = np.zeros(N); env[int(scream_t * SR):int(scream_t * SR) + L] = 1; env[int(t2 * SR):int(t2 * SR) + len(c)] = 1
mus *= (1 - .37 * lp(env, 8))[:, None]
mix = mus * .45 + fol * 1.3 + vox + amb
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
for n, x in [('music', mus), ('foley', fol), ('voice', vox)]:
    print(f"{n:6s} rms {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):6.1f} dB")
