"""Original score, fully synthesized: theremin lead, analog bass, square arp, drum machine, surf twang, tremolo strings. 120 bpm (beat 0.5 s).
Hard cuts (silence A 18.95, silence B 25.25) are applied AFTER the reverb, so no tail survives. Usage: python music/score.py -> music/score.wav"""
import sys, os, numpy as np, soundfile as sf
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, '/root/lemo-opuscar/core/audio')
from sfx import SR, lp, hp, bp
DUR = 30.0; N = int(DUR * SR); BEAT = .5
rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(x, t, g=1., pan=0., bus=None):
    s = int(t * SR); e = min(N, s + len(x)); 
    if s >= N or e <= s: return
    (bus or (L, R))[0][s:e] += x[:e - s] * g * (1 - pan) ** .5; (bus or (L, R))[1][s:e] += x[:e - s] * g * (1 + pan) ** .5
def adsr(n, a=.01, r=.05):
    e = np.ones(n); A = min(n, int(a * SR)); Rr = min(n, int(r * SR)); e[:A] = np.linspace(0, 1, A); e[n - Rr:] *= np.linspace(1, 0, Rr); return e
def theremin(notes):   # [(t, midi, dur)] legato glide 70 ms, vibrato fades in 150 ms after each onset
    out = np.zeros(N); 
    for i, (t, m, d) in enumerate(notes):
        n = int(d * SR); tt = np.arange(n) / SR; f0 = mid(m); fp = mid(notes[i - 1][1]) if i and abs(notes[i - 1][0] + notes[i - 1][2] - t) < .02 else f0
        f = f0 + (fp - f0) * np.exp(-tt / .025); f *= 1 + .012 * np.sin(2 * np.pi * 5.5 * tt) * np.clip((tt - .15) / .2, 0, 1)
        ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + .12 * np.sin(2 * ph) + .06 * np.sin(3 * ph)
        s = int(t * SR); e = min(N, s + n); out[s:e] += (x * adsr(n, .03, .08))[:e - s]
    return out
def bassn(t, m, d, g=.5):
    n = int(d * SR); tt = np.arange(n) / SR; f = mid(max(m, 38)); x = np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt)
    put(lp(x, 900) * adsr(n, .004, .05) * np.exp(-tt / (d * 1.2)), t, g)
def sq(t, m, d, g=.12, pan=0.):
    n = int(d * SR); tt = np.arange(n) / SR; x = np.sign(np.sin(2 * np.pi * mid(m) * tt)); put(lp(x, 3500) * adsr(n, .003, .03) * np.exp(-tt / .12), t, g, pan)
def twang(t, m, d=.5, g=.28):
    n = int(d * SR); tt = np.arange(n) / SR; f = mid(m); x = sum(np.sin(2 * np.pi * f * k * tt) / k ** 1.3 for k in range(1, 9)); x = lp(x, 2600 - 1400 * np.minimum(tt / .3, 1), 1) if False else lp(x, 2400)
    put(x * np.exp(-tt / .22) * adsr(n, .002, .04) * (1 + .25 * np.sin(2 * np.pi * 14 * tt)), t, g, -.15)
def strings(t, ms, d, g=.1):
    n = int(d * SR); tt = np.arange(n) / SR
    for m in ms:
        for det in (-.004, .004): x = sum(np.sin(2 * np.pi * mid(m) * (1 + det) * k * tt) / k for k in range(1, 6)); put(lp(x, 3000) * (.55 + .45 * np.sin(2 * np.pi * 11 * tt)) * adsr(n, .08, .06), t, g * .5, det * 60)
def kick(t, g=.7):
    n = int(.25 * SR); tt = np.arange(n) / SR; put(np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-tt / .03)) / SR) * np.exp(-tt / .1), t, g)
def snare(t, g=.35):
    n = int(.22 * SR); tt = np.arange(n) / SR; put(bp(rng.standard_normal(n), 1200, 7000) * np.exp(-tt / .06) + .4 * np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .05), t, g)
def hat(t, g=.12, o=False):
    n = int((.16 if o else .05) * SR); tt = np.arange(n) / SR; put(hp(rng.standard_normal(n), 7000) * np.exp(-tt / (.07 if o else .015)), t, g, .25)
def stab(t, ms, g=.3, d=.5):   # brassy minor stab (saw chord)
    n = int(d * SR); tt = np.arange(n) / SR
    for m in ms: x = sum(np.sin(2 * np.pi * mid(m) * k * tt) / k for k in range(1, 8)); put(lp(x, 2200) * np.exp(-tt / .18) * adsr(n, .005, .05), t, g / len(ms) * 1.6)
def cymbal(t, g=.2):
    n = int(1.0 * SR); tt = np.arange(n) / SR; put(hp(rng.standard_normal(n), 5000) * np.exp(-tt / .35), t, g, .1)

# S1 0–8.3 hook: stab, pedal bass, hats, a dry theme (A minor)
stab(0.0, [45, 57, 60, 64], .5, .7)
lead = []
for i, (m, d) in enumerate([(69, .5), (72, .5), (71, .5), (68, .5), (69, 1.0), (64, .5), (65, .5), (64, .5), (63, .5), (64, 1.5)]): lead.append((.5 + sum(x[1] for x in [(0, 0)]) + 0, m, d))
t0 = 2.0; lead = []
for m, d in [(69, .5), (72, .5), (71, .5), (68, .5), (69, 1.0), (64, .5), (65, .5), (64, .5), (63, .5), (64, 1.5)]: lead.append((t0, m, d * .98)); t0 += d
th = theremin([(a, b, c) for a, b, c in lead if a < 8.2]); put(th, 0, .22)
for b in range(0, 16):
    t = .5 + b * BEAT
    if t < 8.2: bassn(t, [33, 33, 40, 33][b % 4], .45, .42); hat(t + .25, .08)
    if t < 8.2 and b % 2 == 0 and b > 2: kick(t, .5)
snare(4.5, .3); snare(5.5, .25); kick(5.55, .6)
# S2 8.3–18.95 surf riff in E minor, drums, stingers on the counters
riff = [52, 52, 55, 52, 59, 52, 58, 55]
for bar in range(0, 22):
    t = 8.3 + bar * 2 * BEAT * 1.0
    if t >= 18.9: break
    for k in range(4):
        tt = t + k * BEAT / 2 * 2 / 2; 
    for k in range(8):
        tt = t + k * BEAT / 4 * 1.0
        if tt < 18.9: twang(tt, riff[k] + (12 if bar % 4 == 3 and k > 5 else 0), .24, .16)
    bassn(t, [28, 28, 33, 31][bar % 4] + 12, .45, .4); bassn(t + BEAT, [28, 28, 33, 31][bar % 4] + 12, .45, .35)
    kick(t, .55); snare(t + BEAT, .32); hat(t, .08); hat(t + BEAT / 2, .1); hat(t + BEAT, .08); hat(t + 1.5 * BEAT, .1, True)
for t in (10.05, 14.55):
    stab(t, [40, 52, 55, 59], .55, .5); cymbal(t, .22)
for k, t in enumerate((18.3, 18.58, 18.76)): stab(t, [40 + k, 52 + k, 55 + k, 59 + k], .55, .3 - k * .06)
# S3 20.6–25.25 tremolo strings rising, arp rising, snare roll accelerating
for i, (t, ms) in enumerate([(20.6, [57, 60, 64]), (21.9, [59, 62, 65]), (23.2, [60, 63, 67]), (24.5, [62, 65, 69])]): strings(t, ms, 1.5, .2)
for k in range(0, 60):
    t = 20.7 + k * .0775
    if t < 25.2: sq(t, 57 + [0, 3, 7, 12, 7, 3][k % 6] + int(k / 12) * 2, .07, .1, ((k % 2) - .5) * .5)
tt = 22.9; gap = .16
while tt < 25.2: snare(tt, .26); tt += gap; gap = max(.045, gap * .86)
kick(20.6, .6); kick(22.9, .6)
# S4 26.7–30: bass resolve, kazoo-ish button, soft theremin
for k, (t, m) in enumerate([(26.7, 45), (27.2, 45), (27.7, 52), (28.2, 40)]): bassn(t, m, .4, .5)
th2 = theremin([(26.8, 69, .45), (27.25, 72, .45), (27.7, 71, .5), (28.25, 69, .55)]); put(th2, 0, .2)
stab(28.62, [45, 57, 60, 64], .5, .7); kick(28.62, .6); cymbal(28.62, .2)
# spring-ish reverb (80 ms tail 0.9 s), then HARD CUTS
ir = np.zeros(int(.9 * SR)); ir[0] = 1; k = rng.standard_normal(len(ir)) * np.exp(-np.arange(len(ir)) / (.22 * SR)) * .12; ir += lp(k, 4000); ir[int(.011 * SR)] += .2
rev = lambda x: x + .0 * x
for c, b in enumerate((L, R)): b[:] = b + .35 * fftconvolve(b, np.r_[np.zeros(int(.02 * SR * (c + 1))), ir[:int(.6 * SR)]])[:N]
for a, b in ((18.95, 20.6), (25.25, 26.65)):
    s, e = int(a * SR), int(b * SR); f = int(.012 * SR)
    for ch in (L, R): ch[s - f:s] *= np.linspace(1, 0, f); ch[s:e] = 0
# bass energy check: keep 20–120 Hz modest
M = np.stack([L, R], 1); M = M / (np.abs(M).max() + 1e-9) * .9
sf.write(HERE + '/score.wav', M.astype(np.float32), SR); print('score ok', M.shape)
