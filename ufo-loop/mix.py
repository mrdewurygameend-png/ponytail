"""Score (theremin / tuba+accordion / toy-synth arp / muzak), foley and voices -> out/mix.wav.
Everything is synthesised with numpy: no samples, nothing to credit. The last 2.5 s of tail fold onto the start so the audio loops."""
import json, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
SR, DUR, PAD = 48000, 30.0, 2.5
N = int((DUR + PAD) * SR)
rng = np.random.default_rng(11)
TLJ = json.load(open(os.path.join(HERE, "timeline.json")))
TL, LINES = TLJ["TL"], {l["id"]: l for l in TLJ["lines"]}
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR


def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def noise(d): return rng.standard_normal(int(d * SR))
def ex(d, tau): return np.exp(-T(d) / tau)
def add(buf, x, t, g=1.0, pan=0.0):
    i = int(round(t * SR)); j = min(buf.shape[0], i + len(x))
    if i < 0 or i >= buf.shape[0]: return
    buf[i:j, 0] += x[:j - i] * g * np.cos((pan + 1) * np.pi / 4); buf[i:j, 1] += x[:j - i] * g * np.sin((pan + 1) * np.pi / 4)
def bus(): return np.zeros((N, 2))


# ---------------- instruments
def theremin(notes):                                   # sine + 2nd/3rd, legato glide ~70 ms, vibrato fades in ~150 ms after each onset
    f = np.zeros(N); a = np.zeros(N); vib = np.zeros(N); prev = None; pend = -9
    for t0, d, m, v in notes:
        i, j = int(t0 * SR), min(N, int((t0 + d + .12) * SR)); n = j - i; tt = np.arange(n) / SR
        tgt = mf(m); st = prev if (prev and t0 - pend < .15) else tgt
        f[i:j] = st + (tgt - st) * (3 * np.clip(tt / .07, 0, 1) ** 2 - 2 * np.clip(tt / .07, 0, 1) ** 3)
        env = np.clip(tt / .04, 0, 1) * np.where(tt < d, 1, np.exp(-(tt - d) / .06)); a[i:j] = env * v
        vib[i:j] = np.clip((tt - .15) / .15, 0, 1); prev, pend = tgt, t0 + d
    vt = np.arange(N) / SR; f = f * 2 ** (vib * .3 * np.sin(2 * np.pi * 5.5 * vt) / 12)
    ph = np.cumsum(2 * np.pi * f / SR)
    return (np.sin(ph) + .22 * np.sin(2 * ph) + .08 * np.sin(3 * ph)) * a


def spring(x, wet=.3):                                 # cheap spring reverb: decaying noise IR
    n = int(1.3 * SR); ir = noise(1.3) * np.exp(-np.arange(n) / (.32 * SR)) * (1 + .6 * np.sin(np.arange(n) / SR * 2 * np.pi * 23)); ir = lp(ir, 3500)
    ir /= np.abs(ir).sum() * .12
    return x + wet * np.stack([fftconvolve(x[:, k], ir)[:N] for k in (0, 1)], 1)


def bassn(m, d, v=1.0):
    tt = T(d + .05); f = mf(m); e = np.clip(tt / .008, 0, 1) * np.exp(-tt / (d * .7))
    return (np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .18 * np.sin(6 * np.pi * f * tt)) * e * v


def tuba(m, d):
    tt = T(d); f = mf(m); saw = 2 * ((tt * f) % 1) - 1
    return lp(saw, 700) * np.clip(tt / .02, 0, 1) * np.exp(-tt / (d * .5)) * .8 + np.sin(2 * np.pi * f * tt) * np.exp(-tt / (d * .5)) * .5


def accordion(ms, d):                                  # detuned saws, lowpassed
    tt = T(d); x = 0
    for m in ms:
        for dt in (-6, 6): x = x + (2 * ((tt * mf(m) * 2 ** (dt / 1200)) % 1) - 1)
    return lp(x, 2400) * np.clip(tt / .01, 0, 1) * np.exp(-tt / (d * .6)) * .09


def pluck(m, d=.18):                                   # 25 % pulse, fast decay (toy arp)
    tt = T(d); ph = (tt * mf(m)) % 1
    return (np.where(ph < .25, 1., -1.) * .5) * np.exp(-tt / .06) * np.clip(tt / .002, 0, 1)


def kick(): tt = T(.3); return np.sin(2 * np.pi * (45 * tt + 90 * (1 - np.exp(-tt * 30)) / 30 * 1.0)) * np.exp(-tt / .09) * 1.1
def snare(): tt = T(.2); return (hp(noise(.2), 1500) * .6 + np.sin(2 * np.pi * 190 * tt) * .5) * np.exp(-tt / .05)
def hat(): return hp(noise(.06), 7000) * ex(.06, .015) * .35
def block(): tt = T(.08); return np.sin(2 * np.pi * 1700 * tt) * np.exp(-tt / .015) * .6


def epiano(m, d=1.0):                                  # muzak bell: soft FM
    tt = T(d); f = mf(m); e = np.exp(-tt / .6)
    return np.sin(2 * np.pi * f * tt + 1.1 * e * np.sin(2 * np.pi * f * 14 * tt)) * e * np.clip(tt / .004, 0, 1) * .6


def strings_trem(ms, d, rise=True):                    # panic: tremolo saws, crescendo
    tt = T(d); x = 0
    for m in ms: x = x + (2 * ((tt * mf(m)) % 1) - 1) + (2 * ((tt * mf(m) * 1.004) % 1) - 1)
    return lp(x, 3200) * (.55 + .45 * np.sin(2 * np.pi * 9 * tt)) * (np.linspace(.2, 1, len(tt)) if rise else 1) * .07


# ---------------- foley
def hum(d, f=58, g=1.0):
    tt = T(d); return (np.sin(2 * np.pi * f * tt + 1.5 * np.sin(2 * np.pi * 3.2 * tt)) + .5 * np.sin(2 * np.pi * f * 2.01 * tt) + .25 * np.sin(2 * np.pi * f * 3.02 * tt)) * (.75 + .25 * np.sin(2 * np.pi * 7 * tt)) * g
def blip(f0=900, f1=1500, d=.07):
    tt = T(d); f = f0 + (f1 - f0) * tt / d; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** .5 * .8
def whoosh(d=.7, up=False):
    n = noise(d); out = np.zeros_like(n); tt = T(d)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480); fr = 500 + 3200 * (np.sin(np.pi * i / len(n)) if not up else i / len(n))
        out[i:hi] = bp(n[max(0, i - 2000):hi], fr * .7, fr * 1.3)[-(hi - i):]
    sw = np.sin(2 * np.pi * np.cumsum(300 + 1500 * (tt / d) ** 2) / SR) * .25                           # rising swirl under the noise
    return (out / np.abs(out).max() * .8 + sw) * np.sin(np.pi * tt / d) ** 2
def swoop(d=.8, f0=90, f1=380):
    tt = T(d); f = f0 + (f1 - f0) * (tt / d) ** 2; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .7
def fwump(): tt = T(.45); return (np.sin(2 * np.pi * (60 + 90 * np.exp(-tt * 20)) * tt) + lp(noise(.45), 500) * .6) * np.exp(-tt / .12) * .9
def ting(): tt = T(.9); return (np.sin(2 * np.pi * 3520 * tt) + .5 * np.sin(2 * np.pi * 5300 * tt)) * np.exp(-tt / .22) * .5
def pop(): tt = T(.08); return np.sin(2 * np.pi * (500 + 900 * np.exp(-tt * 60)) * tt) * np.exp(-tt / .02)
def ding(): tt = T(.5); return (np.sin(2 * np.pi * 1318 * tt) + np.sin(2 * np.pi * 1976 * tt) * .6) * np.exp(-tt / .18) * .5
def boing(): tt = T(.5); return np.sin(2 * np.pi * np.cumsum(260 + 160 * np.sin(2 * np.pi * 7 * tt) * np.exp(-tt * 4)) / SR) * np.exp(-tt / .2)
def slurp(d=.5):
    tt = T(d); x = bp(noise(d), 600, 2600) * (.5 + .5 * np.sin(2 * np.pi * 14 * tt * (1 + tt))); return x * np.sin(np.pi * tt / d) ** .6 * .7
def tick(): tt = T(.03); return hp(noise(.03), 2000) * np.exp(-tt / .004) * .5
def whistle_down(d=.5):
    tt = T(d); return np.sin(2 * np.pi * np.cumsum(1800 * np.exp(-tt * 2.2)) / SR) * np.sin(np.pi * tt / d) ** .4 * .5
def boom(): tt = T(1.2); return (np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / .5) + lp(noise(1.2), 300) * ex(1.2, .25) * .6)


# ---------------- build
music, fx, vox = bus(), bus(), bus()
BEAT = .5

# HOME 1: theremin motif over a sub pulse (the previous loop's E5 is still ringing into it)
th = [(0.0, 1.0, 69, .55), (1.0, .5, 72, .55), (1.5, .5, 71, .55), (2.0, 1.0, 76, .55), (3.0, .5, 74, .55), (3.5, 1.0, 72, .55)]
th += [(23.55, 1.8, 69, .5), (25.5, .6, 72, .5), (26.1, .9, 71, .5), (27.5, .5, 69, .55), (28.0, .5, 72, .55), (28.5, 1.55, 76, .6)]   # HOME 2: the same motif, left hanging on the dominant
thr = theremin(th); music += spring(np.stack([thr, thr], 1) * .9, .35)
for k in range(9): add(music, bassn(45, .9), k * 1.0, .3)                                    # home 1 pulse
for k in range(13): add(music, bassn(45 if k % 2 == 0 else 40, .9), 23.55 + k * 1.0 if 23.55 + k < 29.9 else 99, .32)
for k in range(8): add(music, kick(), 27.5 + k * .5 if 27.5 + k * .5 < 29.5 else 99, .18 + .03 * k)    # heartbeat into the loop

# A: tuba / accordion oom-pah in D, from the cut on the beat
for b in range(12):
    t = 4.5 + b * BEAT
    if t >= 10.55: break
    if b % 2 == 0: add(music, tuba(50 if (b // 2) % 2 == 0 else 45, .4), t, .5, -.2)
    else: add(music, accordion([62, 66, 69] if (b // 2) % 2 == 0 else [61, 64, 69], .32), t, 1.0, .2)
    add(music, block(), t, .15, .4)

# B: toy arp + drum machine in E minor, first beat on the cut
chords = [[52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62], [47, 51, 54, 59]]
for s in range(int((14.5 - 11.0) / .125)):
    t = 11.0 + s * .125; ch = chords[int((t - 11.0) // 2) % 4]
    add(music, pluck(ch[[0, 1, 2, 3, 2, 1, 2, 3][s % 8]] + 12), t, .35, .3 * (-1) ** s)
for b in range(int((14.5 - 11.0) / BEAT)):
    t = 11.0 + b * BEAT
    if b % 2 == 0: add(music, kick(), t, .45)
    else: add(music, snare(), t, .3)
    add(music, hat(), t, .35); add(music, hat(), t + .25, .25)
    if b % 2 == 0: add(music, bassn([40, 36, 38, 35][int((t - 11.0) // 2) % 4] + 12, .4), t, .3)
add(music, strings_trem([59, 62, 63], 1.2), 14.4, 1.0)                                          # panic: tremolo strings, cut when the phone is gone
music[int(15.6 * SR):int(16.9 * SR)] = 0

# C: muzak, hard-cut on c1's last word, then silence until the cut home
for k, (t, m) in enumerate([(17.0, 72), (17.5, 76), (18.0, 79), (18.5, 83), (19.0, 69), (19.5, 72)]):
    add(music, epiano(m, .8), t, .22, -.3 + .1 * k)
for t, ms in [(17.0, [48, 55]), (19.0, [45, 52])]: add(music, epiano(ms[0], 1.5), t, .2); add(music, epiano(ms[1], 1.5), t + .02, .15)
cut = LINES["c1"]["t0"] + LINES["c1"]["dur"] + .06
music[int(cut * SR):int(TL["home2"] * SR)] = 0                                                  # silence is the punchline: tails too
music[int((cut - .005) * SR):int(cut * SR)] *= np.linspace(1, 0, int(.005 * SR))[:, None]
add(music, boom(), TL["home2"], .55)                                                           # first sound after the silence
for m, g in [(45, .5), (52, .35), (57, .3), (60, .25)]: add(music, bassn(m, 1.6, 1), TL["home2"], g * .7)

# foley
for k in range(3): add(fx, whoosh(.7), TL["wipe"][k] - .35, .55)
add(fx, swoop(.85, 90, 420), 4.5, .5); add(fx, fwump(), 5.35, .6)
for tt_, f0 in [(7.35, 900), (7.55, 1100), (7.75, 1350)]: add(fx, blip(f0, f0 * 1.5), tt_, .5)
add(fx, whistle_down(.5), 9.55, .5); add(fx, ting(), 10.15, .7); add(fx, block(), 10.32, .6)
add(fx, ding(), 10.7, .5); add(fx, swoop(.9, 80, 360), 11.95, .45)
for t in (12.0, 12.6, 13.4): add(fx, pop(), t, .5)
add(fx, whoosh(1.1, True), 13.9, .5); add(fx, boing(), 14.6, .4); add(fx, swoop(1.0, 200, 700), 15.05, .5); add(fx, pop(), 16.3, .6)
for k in range(17, 24): add(fx, tick(), k + .02, .45)
for t0, d in [(17.45, .5), (21.3, .35), (22.9, .4)]: add(fx, slurp(d), t0, .55)
add(fx, blip(1000, 1500), 20.95, .12); add(fx, blip(1000, 1500), 21.17, .12)
add(fx, blip(1000, 1500), 25.5, .35); add(fx, blip(1200, 1900), 25.7, .3)
# beds: room tone, UFO hum (distant at home, closer in worlds), fluorescent buzz
add(fx, lp(noise(DUR + PAD), 400) * .035, 0, 1)
for t0, t1, g in [(0, 4.5, .028), (4.5, 10.9, .06), (10.9, 16.9, .06), (16.9, 23.55, .022), (23.55, DUR + PAD, .03)]: add(fx, hum(t1 - t0 + .001, 58, g * 1.0), t0)
tt = T(TL["C"][1] - TL["C"][0] + .3); add(fx, (np.sin(2 * np.pi * 120 * tt) + .5 * np.sin(2 * np.pi * 240 * tt) + .2 * hp(noise(len(tt) / SR), 3000)) * .018 * (.8 + .2 * np.sin(2 * np.pi * 0.7 * tt)), TL["C"][0] - .3)      # J-cuts: the next world's sound leads the wipe

# voices (resampled), light pan
pan = dict(hero=0, aunt=-.12, teen=.12, uncle=0)
gate = np.zeros(N)
for L in LINES.values():
    x, sr = sf.read(os.path.join(HERE, "voices", L["id"] + ".wav")); x = resample_poly(x, SR, sr)
    add(vox, x, L["t0"], 1.0, pan[L["who"]]); gate[int(L["t0"] * SR):int((L["t0"] + len(x) / SR) * SR)] = 1
duck = lp(gate, 5)                                                                                # ~60 ms attack / release
duck = np.clip(1 - .55 * np.clip(duck, 0, 1), .35, 1)[:, None]

# balance: voice ~10 dB over the music; 20-120 Hz kept in check by the generators (no pad below MIDI 40)
rms = lambda b: np.sqrt(np.mean(b[b != 0] ** 2)) if np.any(b) else 1
music *= .06 / rms(music[:int(23 * SR)]) * duck
fx *= .85
mix = music + fx * (.55 + .45 * duck) + vox
for k in (0, 1):                                                                                  # fold the tail onto the start: the audio loops
    mix[:int(PAD * SR), k] += mix[int(DUR * SR):, k]
mix = mix[:int(DUR * SR)]
mix = np.tanh(mix * .9) / np.tanh(.9)
mix *= .89 / np.abs(mix).max()
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix, SR, subtype="PCM_16")
print("mix.wav written", mix.shape, "peak", np.abs(mix).max().round(3))
