# Synthesised sound design for the 46 s film (no voice: dialogue is subtitled). Writes a 48 kHz stereo wav.
import sys, wave
import numpy as np

SR, DUR = 48000, 46.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))


def band(x, lo, hi):
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(f, len(x))


def env(n, a, d):  # attack then exponential decay, in seconds
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1) * np.exp(-t / d)


def put(t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR); x = x[: max(0, N - i)]
    mix[i:i + len(x), 0] += x * g * (1 - pan) ** 0.5
    mix[i:i + len(x), 1] += x * g * (1 + pan) ** 0.5


def tone(f, dur, d):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * f * t) * env(len(t), 0.002, d)


def noise(dur):
    return rng.standard_normal(int(dur * SR))


t_all = np.arange(N) / SR

# --- beds: room drone + fridge hum + neon buzz, gated by what the picture shows ---
drone = 0.5 * np.sin(2 * np.pi * 55 * t_all) + 0.25 * np.sin(2 * np.pi * 82.5 * t_all + 0.3 * np.sin(0.4 * t_all))
hum = band(noise(DUR), 50, 400) * 0.6 + 0.3 * np.sin(2 * np.pi * 60 * t_all) + 0.15 * np.sin(2 * np.pi * 120 * t_all)
saw = 2 * ((t_all * 120) % 1) - 1
buzz = band(saw, 100, 3000)
lights_on = ((t_all < 25.5) | (t_all >= 45.8)).astype(float)
quiet = np.where((t_all > 27) & (t_all < 29.5), 0.04, 1.0)  # the 2.5 s dead-silence beat
quiet = np.where((t_all > 34) & (t_all < 35), 0.3, quiet)
dr = np.convolve(quiet * np.where(t_all > 33, 1.8, 1.0), np.ones(2400) / 2400, 'same')
for ch in (0, 1):
    mix[:, ch] += 0.05 * drone * dr + 0.03 * hum * lights_on * quiet + 0.012 * buzz * lights_on
# neon "jeed" zaps on the flicker moments
for t0 in [3.3, 5.0, 5.2, 7.55, 8.1, 12.2, 14.4, 17.5, 19.2, 20.1, 22.4, 23.9, 24.6]:
    z = band(noise(0.18), 2500, 9000) * env(int(0.18 * SR), 0.001, 0.06) + 0.6 * np.sign(np.sin(2 * np.pi * 2900 * np.arange(int(0.18 * SR)) / SR)) * env(int(0.18 * SR), 0.001, 0.05)
    put(t0, z, 0.12, -0.3)

# --- scene 1 ---
slap = band(noise(0.5), 40, 900) * env(int(0.5 * SR), 0.001, 0.06) + 1.2 * tone(70, 0.5, 0.12) + 0.4 * band(noise(0.5), 2000, 7000) * env(int(0.5 * SR), 0.001, 0.02)
glass = sum(tone(f, 1.2, 0.35) * a for f, a in [(1830, 0.4), (2710, 0.3), (4120, 0.2)])
put(0.0, slap, 0.9); put(0.0, glass, 0.18, -0.4)
scr = band(noise(0.8), 1800, 6000) * np.linspace(1, 0.3, int(0.8 * SR)) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * np.arange(int(0.8 * SR)) / SR))
put(0.25, scr, 0.18, -0.5)
for kt in [1.3, 2.45]:
    k = band(noise(0.3), 300, 3000) * env(int(0.3 * SR), 0.0005, 0.015) + tone(920, 0.3, 0.05) * 0.6 + tone(1650, 0.3, 0.03) * 0.3
    put(kt, k, 0.55, -0.5)

# --- scene 2 ---
wh = band(noise(0.9), 300, 4000) * np.sin(np.linspace(0, np.pi, int(0.9 * SR))) ** 2
put(9.9, wh, 0.25, 0.4)
for bt in [11.0, 11.7, 12.3, 13.0, 13.6]:
    put(bt, tone(2200, 0.12, 0.05), 0.12, 0.5)
for i in range(30):  # ice creaks spreading
    ct = 11.3 + i * 0.12 + rng.random() * 0.1
    put(ct, band(noise(0.06), 1500, 9000) * env(int(0.06 * SR), 0.0005, 0.01), 0.15 + 0.2 * i / 30, 0.5)
crack = band(noise(0.7), 600, 10000) * env(int(0.7 * SR), 0.0005, 0.09) + 0.8 * tone(140, 0.7, 0.1)
put(15.05, crack, 0.8, 0.4)
put(15.15, band(noise(1.2), 500, 5000) * np.sin(np.linspace(0, np.pi, int(1.2 * SR))) ** 2, 0.12)  # cold breath
st = band(noise(5.0), 1000, 8000) * (0.5 + 0.5 * (rng.random(int(5 * SR) // 800).repeat(800)[: int(5 * SR)] > 0.4))
put(16.0, st, 0.09, -0.2)
for i in range(22):
    put(16.0 + i * 0.23, tone(1300 if i % 2 else 1000, 0.1, 0.04), 0.1, -0.2)
crawl = band(noise(6.0), 40, 300) * np.linspace(0.2, 1, int(6 * SR))
put(15.2, crawl, 0.35, 0.6)
for i in range(14):
    put(15.5 + i * 0.4 + rng.random() * 0.1, band(noise(0.05), 2000, 7000) * env(int(0.05 * SR), 0.0005, 0.008), 0.25, 0.6)

# --- scene 3 ---
off = tone(48, 1.2, 0.25) * 1.4 + band(noise(1.2), 30, 600) * env(int(1.2 * SR), 0.001, 0.08)
sweep = np.sin(2 * np.pi * np.cumsum(np.linspace(240, 30, int(0.8 * SR))) / SR) * np.linspace(0.6, 0, int(0.8 * SR))
put(25.5, off, 0.9); put(25.5, sweep, 0.12)
bell = sum(tone(f, 2.0, d) * a for f, d, a in [(2637, 0.5, 0.5), (3951, 0.35, 0.3), (5274, 0.2, 0.15)])
put(25.8, bell, 0.35, -0.5); put(25.95, bell, 0.2, -0.5)
creak = np.sin(2 * np.pi * np.cumsum(180 + 60 * np.sin(np.linspace(0, 9, int(1.2 * SR)))) / SR) * band(noise(1.2), 100, 2000) * 3
put(25.9, creak * np.sin(np.linspace(0, np.pi, int(1.2 * SR))), 0.05, -0.6)
put(25.9, band(noise(1.1), 30, 200) * np.sin(np.linspace(0, np.pi, int(1.1 * SR))), 0.4, -0.5)  # mist rumble
for i in range(7):  # wet footsteps
    ft = 29.7 + i * 0.45
    sq = band(noise(0.25), 150, 2500) * env(int(0.25 * SR), 0.004, 0.05) + band(noise(0.25), 3000, 8000) * env(int(0.25 * SR), 0.02, 0.03) * 0.5
    put(ft, sq, 0.45 + 0.06 * i, -0.6 + 0.15 * i)

# --- scene 4 ---
n = int(1.0 * SR); tt = np.arange(n) / SR
scream = np.clip(3 * (2 * ((np.cumsum(np.linspace(900, 1500, n) + 120 * np.sin(2 * np.pi * 9 * tt)) / SR) % 1) - 1), -1, 1)
scream = band(scream, 300, 7000) * np.minimum(1, tt / 0.02) * np.exp(-np.maximum(0, tt - 0.6) / 0.1)
put(33.0, scream, 0.3, 0.3)
put(33.0, sum(tone(f, 1.5, 0.6) for f in [233, 247, 349, 370]) * 0.4, 0.4)
put(34.0, tone(6200, 1.0, 2) * np.sin(np.linspace(0, np.pi, n)), 0.03)  # tinnitus beat
put(34.95, band(noise(0.5), 200, 6000) * np.sin(np.linspace(0, np.pi, int(0.5 * SR))) ** 2, 0.5, 0.6)  # whip
boom = tone(38, 3.0, 1.0) * 1.5 + band(noise(3.0), 20, 200) * env(int(3 * SR), 0.002, 0.5)
cluster = sum(np.sin(2 * np.pi * f * np.arange(int(3 * SR)) / SR) for f in [110, 116.5, 155.6, 164.8, 233]) * env(int(3 * SR), 0.01, 1.2) * 0.25
put(35.35, boom, 0.8); put(35.35, cluster, 0.35)
for bt in [35.9, 37.2, 39.4, 42.5]:  # its cold breath by the ear
    put(bt, band(noise(1.6), 300, 3000) * np.sin(np.linspace(0, np.pi, int(1.6 * SR))) ** 3, 0.28, 0.7)
for i in range(13):  # heartbeat under the last line
    hb = 38.0 + i * 0.6
    put(hb, tone(55, 0.3, 0.07), 0.5); put(hb + 0.18, tone(50, 0.3, 0.06), 0.35)

# crossfade the tail into the head so the loop has no gap
peak = np.abs(mix).max(); mix /= peak / 0.89
xf = int(0.05 * SR); mix[-xf:] *= np.linspace(1, 0.6, xf)[:, None]
pcm = (mix * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
assert abs(len(pcm) / SR - DUR) < 1e-3
print('audio ok', len(pcm) / SR, 's peak', peak)
