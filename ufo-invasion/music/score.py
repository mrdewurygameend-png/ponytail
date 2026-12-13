"""Original score, synthesized with numpy (theremin lead, analog bass, plucks, tremolo strings, toy bells, drum machine). 120 bpm: beat = 0.5 s, so every wipe and gag lands on the grid.
Sections: 0-3 drone | 3-8 surf riff (stops dead at the backfire) | 8-13 tremolo strings | 13-18 toy-piano machine gun | 18-24.4 NOTHING (hard cut, reverb tail cut too) | 24.4-30 one theremin chord.
Run: $LIB/.venv/bin/python music/score.py  ->  music/score.wav"""
import os, numpy as np, soundfile as sf
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; DUR = 30.0; N = int(DUR * SR); B = .5
rng = np.random.default_rng(11)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def put(buf, x, t, g=1.0, pan=0.0):
    i = int(t * SR); n = min(len(x), len(buf) - i)
    if i < 0 or n <= 0: return
    buf[i:i + n, 0] += x[:n] * g * (1 - max(0, pan)); buf[i:i + n, 1] += x[:n] * g * (1 + min(0, pan))
def adsr(n, a=.01, r=.1): e = np.ones(n); A, R = min(n, int(a * SR)), min(n, int(r * SR)); e[:A] = np.linspace(0, 1, A); e[n - R:] = np.minimum(e[n - R:], np.linspace(1, 0, R)); return e
def theremin(d, m0, m1=None, vib=.35, glide=.07):
    n = int(d * SR); tt = np.arange(n) / SR; m1 = m0 if m1 is None else m1
    m = m1 + (m0 - m1) * np.exp(-tt / glide) if m1 != m0 else np.full(n, float(m0))
    m = m + vib * np.sin(2 * np.pi * 5.6 * tt) * np.clip((tt - .15) / .2, 0, 1)
    ph = 2 * np.pi * np.cumsum(mid(m)) / SR
    return (np.sin(ph) + .18 * np.sin(2 * ph) + .06 * np.sin(3 * ph)) * adsr(n, .05, .18)
def pluck(m, d=.6, bright=.5):          # Karplus-Strong via a comb filter
    f = mid(m); L = int(SR / f); n = int(d * SR)
    x = np.zeros(n); x[:L] = rng.uniform(-1, 1, L) * np.hanning(L * 2)[L:] if False else rng.uniform(-1, 1, L)
    den = np.zeros(L + 2); den[0] = 1; den[L] = -.5 * .996; den[L + 1] = -.5 * .996
    y = lfilter([1.0], den, x); return lp(y, 600 + bright * 5000) * adsr(n, .002, .05)
def bass(m, d, g=1):
    n = int(d * SR); tt = np.arange(n) / SR; f = mid(m); ph = 2 * np.pi * f * tt
    saw = 2 * ((f * tt) % 1) - 1; return (lp(saw, 500) * .7 + np.sin(ph) * .7 + np.sin(2 * ph) * .2) * adsr(n, .006, .06) * g
def strings(ms, d):
    n = int(d * SR); tt = np.arange(n) / SR; y = np.zeros(n)
    for m in ms:
        for dt in (-.08, 0, .08): y += 2 * ((mid(m + dt) * tt) % 1) - 1
    y = lp(y, 2200) * (.55 + .45 * np.sin(2 * np.pi * 14 * tt)) * adsr(n, .25, .3); return y / 6
def bell(m, d=.5):                      # toy piano
    n = int(d * SR); tt = np.arange(n) / SR; f = mid(m)
    y = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .12) + .35 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / .05) + .2 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt / .02)
    return y * adsr(n, .001, .02)
def kazoo(m0, m1, d):
    n = int(d * SR); tt = np.arange(n) / SR; f = mid(m0 + (m1 - m0) * tt / d); ph = np.cumsum(f) / SR
    y = 2 * (ph % 1) - 1; y = bp(y, 500, 2600) * 1.6 * (1 + .25 * np.sin(2 * np.pi * 28 * tt)); return np.tanh(y) * adsr(n, .01, .05)
def kick(): n = int(.3 * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(45 + 90 * np.exp(-tt / .04)) / SR) * np.exp(-tt / .1)
def snare(): n = int(.22 * SR); tt = np.arange(n) / SR; return (bp(rng.standard_normal(n), 1200, 7000) * np.exp(-tt / .06) + .5 * np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .05))
def hat(): n = int(.06 * SR); return hp(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR / .015) * .5
def sec(buf, f, a, b):                   # call f(buf) only inside [a, b): helper keeps sections honest
    pass

mus = np.zeros((N, 2))
# —— 0–3: drone + sparse theremin ——
d0 = np.zeros((N, 2)); n = int(3.0 * SR); tt = np.arange(n) / SR
drone = lp(2 * ((55 * tt) % 1) - 1, 220) * .4 * (.6 + .4 * np.sin(2 * np.pi * .7 * tt)) + np.sin(2 * np.pi * 55 * tt) * .3
put(d0, drone * adsr(n, .3, .2), 0, .6)
put(d0, theremin(1.0, 69, 70), .4, .5); put(d0, theremin(1.1, 70, 69), 1.5, .5); put(d0, theremin(.45, 64, 64), 2.5, .45)
for b in range(6): put(d0, kick() * .5, b * B, .35)
mus += d0
# —— 3–8: surf riff; the music stops dead at the backfire (4.95) and the reaction gets one sad slide ——
RIFF = [(0, 64), (.5, 67), (1, 69), (1.5, 67), (2, 64), (2.5, 64), (3, 59), (3.5, 64)]
for bar in range(3):
    for (o, m) in RIFF:
        t = 3.0 + bar * 2.0 + o * B * 1.0
        if t < 4.95: put(mus, pluck(m + 12, .45, .8), t, .8, .15)
for i in range(int((4.95 - 3.0) / B)):
    t = 3.0 + i * B
    put(mus, bass(40, .4, .9), t, .5); put(mus, hat(), t + B / 2, .3)
    if i % 2 == 0: put(mus, kick(), t, .6)
    else: put(mus, snare(), t, .45)
put(mus, theremin(.9, 64, 52, vib=.2, glide=.5), 5.55, .5)
put(mus, strings([45, 52], 2.2), 5.9, .3)
# —— 8–13: tremolo strings, theremin wobble, stops on the beam hit ——
put(mus, strings([48, 51, 55], 2.0), 8.0, .5); put(mus, strings([46, 50, 53], 2.0), 10.0 - 0.0, .0)
put(mus, strings([46, 50, 53], 1.7), 9.9 - .0, .0)
for (t, m, d) in [(8.5, 79, .8), (9.3, 82, .6), (9.8, 79, .4)]: put(mus, theremin(d, m, vib=.5), t, .35)
put(mus, strings([46, 50, 53], 1.9), 10.0, .0)
put(mus, kazoo(55, 50, .35), 10.3, .5)                     # the brass "wah" when the blanket flies off
mus[int(10.7 * SR):int(11.1 * SR)] *= 0
put(mus, theremin(1.6, 50, 49, vib=.15), 11.4, .4)
# —— 13–18: toy-piano ostinato + three kazoo stingers shorter each time, snare roll into the cut ——
for i in range(10):
    t = 13.0 + i * B
    if t >= 14.9: break
    for k, m in enumerate([72, 76, 79, 76]): put(mus, bell(m, .3), t + k * B / 4, .35, .2)
    put(mus, pluck(36 + (7 if i % 2 else 0), .3, .3), t, .6)
for t, d, m in [(15.28, .42, 55), (16.28, .3, 55), (17.28, .18, 55)]: put(mus, kazoo(m, m - 3, d), t, .55)
for k in range(9): put(mus, snare(), 17.5 + (k ** 1.3) * .045 * 1.0, .12 + k * .05)
# reverb (spring-ish), then the HARD CUT of everything between 18.0 and 24.4: the tail goes too
ir = rng.standard_normal(int(.7 * SR)) * np.exp(-np.arange(int(.7 * SR)) / SR / .22); ir = lp(ir, 3500)
for c in range(2): mus[:, c] += fftconvolve(mus[:, c], ir)[:N] * .06
i0, i1 = int(18.0 * SR), int(24.4 * SR); f = int(.003 * SR); mus[i0 - f:i0] *= np.linspace(1, 0, f)[:, None]; mus[i0:i1] = 0
# —— 24.4–30: one theremin chord, a low drone, and it rings out ——
fin = np.zeros((N, 2))
put(fin, theremin(3.4, 69, vib=.45), 24.7, .55); put(fin, theremin(3.4, 70, vib=.45), 24.7, .3, -.3)
n = int(5.3 * SR); tt = np.arange(n) / SR; put(fin, (lp(2 * ((55 * tt) % 1) - 1, 200) * .4 + np.sin(2 * np.pi * 55 * tt) * .4) * adsr(n, .1, 2.0), 24.7, .55)
put(fin, kick(), 24.7, .7)
for c in range(2): fin[:, c] += fftconvolve(fin[:, c], ir)[:N] * .15
mus += fin
mus = mus / (np.abs(mus).max() + 1e-9) * .9
sf.write(os.path.join(HERE, 'score.wav'), mus.astype(np.float32), SR); print('score', round(np.abs(mus).max(), 2))
