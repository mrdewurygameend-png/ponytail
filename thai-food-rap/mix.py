"""Score + foley + voice → out/mix.wav (48k stereo). Everything is placed from timeline.json and events.json.
Score: 150 BPM synth rap beat (drum machine, analog bass, square arp, theremin stabs on world jumps), hard-cut at the stop."""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from scipy.ndimage import uniform_filter1d
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, ding, pop, click, compress, limit, add
HERE = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(HERE, 'timeline.json'))); E = json.load(open(os.path.join(HERE, 'events.json')))['ev']
DUR, BEAT, STOP, ST, VD = T['dur'], T['beat'], T['stop'], T['start'], T['vdur']
N = int(DUR * SR); rng = np.random.default_rng(5)
S1, F1 = ST['s1'], ST['f1']; BREATH = ST['c3'] + VD['c3'] + .1
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
bus = {k: np.zeros((N, 2)) for k in ['drums', 'bass', 'synth', 'fx', 'amb', 'vox']}

# —— drum machine ——
def kick(): d = .4; tt = t_(d); f = 52 + 120 * np.exp(-tt / .03); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .12) + hp(noise(d), 3000) * env_exp(d, .002) * .3)
def snare(): d = .25; tt = t_(d); return norm(bp(noise(d), 1200, 7000) * env_exp(d, .05) + np.sin(2 * np.pi * 190 * tt) * env_exp(d, .04) * .7)
def hat(o=False): d = .2 if o else .05; return norm(bp(noise(d), 7000, 14000) * env_exp(d, .06 if o else .012) + bp(noise(d), 9000, 12000) * .2) * .9   # band-passed noise, no square-wave fizz
def clap(): d = .2; x = np.zeros(int(d * SR)); [x.__setitem__(slice(int(k * .011 * SR), int(k * .011 * SR) + 2400), x[int(k * .011 * SR):int(k * .011 * SR) + 2400] + bp(noise(.05), 900, 3500)[:2400] * np.exp(-np.arange(2400) / 300)) for k in range(3)]; return norm(x + bp(noise(d), 900, 3500) * env_exp(d, .05) * .6)
K, SN, HH, OH, CL = kick(), snare(), hat(), hat(True), clap()
nb = int(STOP / BEAT)
for b in range(nb):
    t = b * BEAT; bar_b = b % 4; sec2 = t >= S1; storm = t >= F1; breath = BREATH <= t < S1
    if bar_b in (0, 2) or (bar_b == 1 and b % 8 == 5): add(bus['drums'], K, t, 1.0)
    if bar_b == 2 and not breath: add(bus['drums'], K, t + BEAT * .75, .6)       # boom-bap push
    if bar_b in (1, 3) and not breath: add(bus['drums'], SN, t, .8); add(bus['drums'], CL, t, .35 if sec2 else .2, .2)
    if breath: continue
    sub = 4 if storm else (4 if sec2 and b % 2 else 2)                              # 8ths → 16ths as it speeds up
    for k in range(sub): add(bus['drums'], HH, t + k * BEAT / sub, (.32 if k % 2 == 0 else .2) * (1.1 if storm else 1), .3 * (-1) ** k)
    if bar_b == 3 and b % 8 == 7: add(bus['drums'], OH, t + BEAT / 2, .3, .3)

# —— bass + arp: A minor loop, one chord per bar ——
PROG = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]                    # Am F G Em
def bassnote(m, d):
    n = int((d + .04) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    x = .65 * (2 * (ph % 1) - 1) + .7 * np.sin(2 * np.pi * ph) + .25 * np.sin(4 * np.pi * ph)   # 2nd harmonic so it speaks on phones
    e = np.minimum(1, np.arange(n) / (.004 * SR)) * np.exp(-np.arange(n) / SR / max(d, .1) * 1.2); e[-int(.03 * SR):] *= np.linspace(1, 0, int(.03 * SR))
    return lp(x * e, 700)
def sqnote(m, d, w=.25):
    n = int(d * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    return lp(np.where(ph % 1 < w, 1., -1.) * np.exp(-np.arange(n) / SR / .09), 3500)
for b in range(nb):
    t = b * BEAT; ch = PROG[(b // 4) % 4]; breath = BREATH <= t < S1
    if t < ST['n1'] - BEAT * 4 and t < 1.6: continue                               # the hook bar: drums + voice only
    root = ch[0] - 24
    if b % 4 in (0, 2): add(bus['bass'], bassnote(root, BEAT * 1.6), t, .55)
    if b % 4 == 2: add(bus['bass'], bassnote(root + 12, BEAT * .4), t + BEAT * .75, .35)
    if breath: continue
    if t >= ST['n1']:
        for k in range(4): add(bus['synth'], sqnote(ch[k % 3] + 12 + (12 if k == 3 else 0), BEAT / 4 * .9), t + k * BEAT / 4, .11, .35 * (-1) ** k)

# —— theremin-ish stab on every world jump (sine + a little 2nd/3rd, glide up, vibrato fades in) ——
def theremin(m0, m1, d):
    n = int(d * SR); tt = np.arange(n) / SR; m = m0 + (m1 - m0) * (1 - np.exp(-tt / .07))
    m = m + .3 * np.clip((tt - .15) / .2, 0, 1) * np.sin(2 * np.pi * 5.8 * tt); ph = np.cumsum(mf(m)) / SR
    x = np.sin(2 * np.pi * ph) + .14 * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)
    return x * np.minimum(1, tt / .03) * np.clip((d - tt) / .15, 0, 1)
jumps = [w['t'] for w in T['worlds'] if w['name'] not in ('galley', 'beige')]
for i, tb in enumerate(jumps): add(bus['synth'], theremin(69 + i % 3, 76 + (i % 4), BEAT * 2), tb, .22, -.2)

# —— the stop: music hard-cut, tails included ——
a = int(STOP * SR)
for k in ['drums', 'bass', 'synth']: f = int(.006 * SR); bus[k][a - f:a] *= np.linspace(1, 0, f)[:, None]; bus[k][a:] = 0
# button sting after the silence: a rising square-wave ta-da
LIKE = next(e['t'] for e in E if e['type'] == 'pop')
for k, m in enumerate([72, 76, 79, 84]): add(bus['synth'], sqnote(m, .22 if k < 3 else .6, .5), LIKE + k * .08, .16)

# —— foley from the page's events ——
def blip(): d = .07; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(1400 + 1800 * tt / d) / SR) * np.sin(np.pi * tt / d))
def clink(p=1): d = .25; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * p * tt) * env_exp(d, tau) for f, a, tau in [(2400, 1, .08), (3900, .5, .05), (5600, .3, .03)]) + hp(noise(d), 4000) * env_exp(d, .003))
def gulp(): d = .25; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(420 - 300 * tt / d) / SR) * env_exp(d, .07))
def plip(): d = .12; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(900 + 1500 * tt / d) / SR) * env_exp(d, .03))
def squeak(): d = .22; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(1800 + 900 * np.sin(np.pi * tt / d)) / SR) * np.sin(np.pi * tt / d)) * .8
def riser(d): tt = t_(d); return norm(bp(noise(d), 800, 6000) * (tt / d) ** 2 + np.sin(2 * np.pi * np.cumsum(200 + 1800 * (tt / d) ** 2) / SR) * (tt / d) * .4)
def slam(): return norm(kick() * 1.2 + np.pad(lp(noise(.5), 3000) * env_exp(.5, .12), (0, 0))[:len(kick())] * .5)
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'blip': add(bus['fx'], blip(), t, .12, rng.uniform(-.3, .3))
    elif ty == 'catch': add(bus['fx'], pop(), t, .18, .5)
    elif ty == 'clink': add(bus['fx'], clink(rng.uniform(.9, 1.15)), t, .14, .5)
    elif ty == 'swirl': add(bus['fx'], whoosh(.6), t, .35); add(bus['fx'], thump(.8, 55), t + .45, .3)
    elif ty == 'slam': add(bus['fx'], slam(), t, .45)
    elif ty == 'twirl': add(bus['fx'], whoosh(.4), t, .25, -.5)
    elif ty == 'gulp': add(bus['fx'], gulp(), t, .5, .4)
    elif ty == 'plip': add(bus['fx'], plip(), t, .35, .5)
    elif ty == 'storm': add(bus['fx'], riser(STOP - t), t, .16); add(bus['fx'], whoosh(1.2), t, .3)
    elif ty == 'squeak': add(bus['fx'], squeak(), t, .3, -.4)
    elif ty == 'pop': add(bus['fx'], pop(), t, .4)
    elif ty == 'bell': add(bus['fx'], ding(), t, .3, .5)
# ambience: ship hum through the rap, a thin room tone in the beige world
hum = lp(noise(DUR), 200) * .5 + np.sin(2 * np.pi * 60 * t_(DUR)) * .3 + np.sin(2 * np.pi * 120 * t_(DUR)) * .15
g = np.where(np.arange(N) < a, .05, .02)[:len(hum)]
add(bus['amb'], hum * g, 0, 1)

# —— voice ——
for id_, t0 in ST.items():
    v, _ = sf.read(os.path.join(HERE, 'vox', id_ + '.wav')); add(bus['vox'], v, t0, 1.0)

# balance: voice ~10 dB over the music bed, music ducked ~7 dB under voice
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
music = bus['drums'] + bus['bass'] * 2.2 + bus['synth']
vm = np.abs(bus['vox']).max(1); act = vm > 1e-4
duck = 1 - .55 * np.clip(uniform_filter1d(uniform_filter1d(vm, int(.08 * SR)), int(.12 * SR)) * 8, 0, 1)
music *= duck[:, None]
mseg = music[:a]; vseg = bus['vox'][act]
music *= (rms(vseg) / 10 ** (10 / 20)) / (rms(mseg[np.abs(mseg).max(1) > 1e-4]) + 1e-9)
mix = music + bus['vox'] + bus['fx'] * 1.0 + bus['amb']
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/mix.wav'), mix.astype(np.float32), SR)
# low-end check: 20–120 Hz should sit around −3 dB relative to the rest
lo = sosfilt(butter(4, 120, 'low', fs=SR, output='sos'), mix[:, 0]); hi = mix[:, 0] - lo
print('mix written', round(DUR, 2), 's · low/rest', round(20 * np.log10(rms(lo) / rms(hi)), 1), 'dB')
lo = sosfilt(butter(4, 120, 'low', fs=SR, output='sos'), music[:a, 0]); print('music only: low/rest', round(20 * np.log10(rms(lo) / rms(music[:a, 0] - lo)), 1), 'dB · voice over music', round(20 * np.log10(rms(vseg) / rms(music[:a][np.abs(music[:a]).max(1) > 1e-4])), 1), 'dB')
