"""Mix: synthesized score (theremin lead, bass, square arp, drum machine, per-rule cues) + foley from events.json + Thai voice + room tone -> mix.wav
Run after: node core/render/events.mjs <proj>; voice.py.  Silence 29.45-31.8 is a hard cut of the music (ambience stays)."""
import sys, os, json, zlib, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB + '/core/audio')
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, whoosh, thump, step, ding, pop, creak, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(HERE + '/events.json')); DUR = E['dur']; N = int(DUR * SR); EV = E['ev']
rng = np.random.default_rng(3)
mus, sfxb, vob, amb = (np.zeros((N, 2)) for _ in range(4))
BEAT = 60 / 132
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
def fade(x, a=.005, r=.02):
    x = x.copy(); n = len(x); A, R = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - R:] *= np.linspace(1, 0, R); return x
def sweep(f0, f1, d, c=1.0): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)

# ───── instruments ─────
def theremin(m, d, v=.5, glide_from=None):
    tt = t_(d); f = np.full(len(tt), mf(m))
    if glide_from is not None: f = mf(m) * (mf(glide_from) / mf(m)) ** np.exp(-tt / .07)
    vib = 1 + .008 * np.sin(2 * np.pi * 5.5 * tt) * np.clip((tt - .15) / .2, 0, 1); ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + .12 * np.sin(2 * ph) + .05 * np.sin(3 * ph); return fade(x * v, .04, .08)
def bass(m, d, v=.6):
    tt = t_(d); ph = 2 * np.pi * mf(m) * tt; x = np.sin(ph) + .4 * np.sin(2 * ph) + .2 * np.sin(3 * ph); return fade(x * v * np.exp(-tt / (d * 1.2 + .1)), .005, .05)
def sq(m, d, v=.2):
    tt = t_(d); x = np.sign(np.sin(2 * np.pi * mf(m) * tt)); x = lp(x, 3500); return fade(x * v * np.exp(-tt / .15), .002, .02)
def pluck(m, d=.5, v=.4):
    n = int(SR / mf(m)); buf = rng.uniform(-1, 1, n); out = np.zeros(int(d * SR)); idx = 0
    for i in range(len(out)): out[i] = buf[idx]; buf[idx] = .5 * (buf[idx] + buf[(idx + 1) % n]) * .996; idx = (idx + 1) % n
    return fade(out * v, .001, .05)
def strings(m, d, v=.14):
    tt = t_(d); x = sum(np.sin(2 * np.pi * mf(m) * (1 + dt) * tt + p) for dt, p in [(0, 0), (.004, 1.3), (-.004, 2.1)]) * (1 + .4 * np.sin(2 * np.pi * 7 * tt)) / 3
    x += np.sign(np.sin(2 * np.pi * mf(m) * tt)) * .12; return fade(lp(x, 4200) * v, .12, .15)
def toypiano(m, d=.8, v=.3):
    tt = t_(d); f = mf(m); x = sum(a * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt / tau) for k, a, tau in [(1, 1, .5), (3.97, .35, .12), (6.9, .15, .06)]); return fade(x * v, .001, .08)
def rhodes(m, d=1.2, v=.18):
    tt = t_(d); f = mf(m); x = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 3 * tt) * np.exp(-tt / .15)) * np.exp(-tt / .9); return fade(x * v, .004, .1)
def kick(): d = .25; return sweep(140, 45, d, .4) * env_exp(d, .09) * .9
def snare(): d = .2; return (bp(noise(d), 1500, 7000) * .6 + np.sin(2 * np.pi * 190 * t_(d)) * .4) * env_exp(d, .05) * .6
def hat(o=False): d = .18 if o else .05; return hp(noise(d), 7000) * env_exp(d, .05 if o else .012) * .25
def shaker(): d = .06; return bp(noise(d), 4000, 9000) * env_exp(d, .02) * .2
def put(x, t, g=1.0, pan=0.0, buf=None): add(mus if buf is None else buf, x, t, g, pan)

# ───── score ─────
Am = [57, 60, 64, 67]; SC = dict(hook=0, r1=4.6, r2=11.8, r3=18.8, r4=25.8, sil=29.45, r5=31.8)
def drums(t0, t1, pat='4', g=1.0):
    k = 0; t = t0
    while t < t1 - .01:
        b = k % 4
        if pat == '4':
            if b in (0, 2): put(kick(), t, g)
            if b in (1, 3): put(snare(), t, g * .8)
            put(hat(), t, g * .6); put(hat(), t + BEAT / 2, g * .4)
        elif pat == 'oom':
            if b in (0, 2): put(kick(), t, g)
            if b in (1, 3): put(snare(), t, g * .6)
            put(hat(), t + BEAT / 2, g * .5)
        elif pat == 'heart':
            if b in (0, 1): put(kick(), t, g * .9)
        elif pat == 'bossa':
            put(shaker(), t, g); put(shaker(), t + BEAT / 2, g * .7)
            if b in (0, 2): put(kick(), t, g * .35)
        k += 1; t += BEAT
# hook: minor theme (lead over bass + arp)
lead = [(0, 69, 1.5), (1.5, 72, .5), (2, 76, 1.5), (3.5, 75, .5), (4, 76, 1), (5, 79, 1), (6, 76, 2), (8, 74, 1), (9, 72, 1)]
for b, m, d in lead: put(theremin(m, d * BEAT, .4, glide_from=m - 2), SC['hook'] + b * BEAT, .8, .1)
for k in range(10): put(bass([45, 45, 41, 43][k // 2 % 4 if k < 8 else 3], BEAT * .9), k * BEAT, .8)
for k in range(40): put(sq(Am[k % 4] + 12, BEAT / 4), k * BEAT / 4, .5, -.2)
drums(0, SC['r1'], '4', .8)
put(thump(1, 55), 1.52, .9)
# rule 1: surf-ish arp tremolo picking, drops out at the sad "pfft"
t = SC['r1']
for k in range(int((7.25 - t) / (BEAT / 4))): put(pluck([64, 65, 64, 63][k % 4] + (12 if k % 8 > 3 else 0), .18, .3), t + k * BEAT / 4, .6, .2)
for k in range(int((7.25 - t) / BEAT)): put(bass([40, 40, 43, 41][k % 4], BEAT * .9), t + k * BEAT, .8)
drums(t, 7.25, '4', .7)
put(theremin(52, 1.0, .35, glide_from=64), 7.3, .8)                                   # sad slide down
for k in range(int((SC['r2'] - 8.6) / BEAT)): put(bass([40, 40, 43, 41][k % 4], BEAT * .9), 8.6 + k * BEAT, .7)
drums(8.6, SC['r2'], '4', .6)
for k in range(int((SC['r2'] - 8.6) / (BEAT / 2))): put(pluck([64, 67, 71, 67][k % 4], .15, .22), 8.6 + k * BEAT / 2, .5, .2)
# rule 2: tuba oom-pah, then it speeds up
t = SC['r2']
for k in range(int((SC['r3'] - t) / BEAT)):
    root = [45, 50, 52, 45][k // 2 % 4]; tk = t + k * BEAT
    if k % 2 == 0: put(bass(root - 12 + 12, BEAT * .8, .8), tk, 1)
    else:
        for m in (root + 12, root + 15, root + 19): put(sq(m, .2, .3), tk, .5, .15)
drums(t, SC['r3'], 'oom', .8)
for k in range(8): put(theremin([69, 71, 72, 71][k % 4] + 12 * (k > 3), BEAT, .25), t + 4 * BEAT + k * BEAT, .5, -.1)
# rule 3: tremolo strings + heartbeat
t = SC['r3']
for i, (m, d) in enumerate([(57, 3), (58, 3), (57, 3), (56, 3)]):
    tk = t + i * 3 * BEAT
    if tk >= SC['r4']: break
    for mm in (m, m + 7, m + 12 + (i % 2)): put(strings(mm, min(d * BEAT * 1.05, SC['r4'] - tk), .5 + .1 * i), tk, 1, (mm % 3 - 1) * .3)
drums(t, SC['r4'], 'heart', .9)
for k in range(int((SC['r4'] - 24.0) / (BEAT / 2))): put(sq(57 + (k % 3) * 3, BEAT / 4, .35), 24.0 + k * BEAT / 2, .5)   # panic arp from the whip pan
# rule 4: elevator bossa, plucked nylon (cut at the silence)
t = SC['r4']
for k in range(int((SC['sil'] - t) / BEAT)):
    tk = t + k * BEAT; ch = [[57, 60, 64, 67], [62, 65, 69, 72]][k // 4 % 2]
    put(bass(ch[0] - 12 + (7 if k % 2 else 0), BEAT * .8, .6), tk, 1)
    if k % 2 == 0 or k % 4 == 3:
        for m in ch[1:]: put(pluck(m, .35, .22), tk + (BEAT / 2 if k % 4 == 3 else 0), .7, -.2)
drums(t, SC['sil'], 'bossa', .9)
# the silence (29.45 → 31.8): mus is cut below; only ambience + tiny foley play
cut = (int(SC['sil'] * SR), int((SC['r5'] - .02) * SR)); mus[cut[0]:cut[1]] = 0
# rule 5: hit, then toy-piano lullaby + rhodes
t = SC['r5']
for m in (57, 64, 69, 72): put(rhodes(m, 1.6, .5), t, 1)
put(hp(noise(1.2), 5000) * env_exp(1.2, .35) * .4, t, 1); put(thump(1, 50), t, 1)
mel = [72, 71, 72, 76, 74, 72, 71, 69]
for k in range(int((DUR - t - .6) / BEAT)):
    tk = t + .2 + k * BEAT
    if tk < SC['r5'] + 1.1: continue
    put(toypiano(mel[k % 8] + (0 if k % 16 < 8 else -2), .7), tk, .8, .1)
    if k % 4 == 0: [put(rhodes(m, 1.8, .3), tk, .8) for m in ([57, 64, 69] if k % 8 == 0 else [55, 62, 67])]
    if k % 2 == 0: put(bass([45, 43][k // 4 % 2] , BEAT * 1.5, .5), tk, .8)
for m in (69, 72, 76, 81): put(toypiano(m, 1.0, .5), 39.3, 1)                                  # button-tap button button sting
mus *= 1.0

# ───── foley ─────
def groan(d=.9): tt = t_(d); f = 95 + 30 * np.sin(2 * np.pi * 3 * tt) - 25 * tt / d; x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .6 + noise(d) * .15; return fade(lp(bp(x, 150, 900), 900) * np.sin(np.pi * tt / d) ** .7, .05, .15)
def charge(d=.5): tt = t_(d); return fade(sweep(300, 2400, d, .8) * (tt / d) * .6, .01, .02)
def pfft(d=.7): tt = t_(d); return fade(bp(noise(d), 300, 2500) * env_exp(d, .2) + sweep(500, 90, d, .5) * env_exp(d, .25) * .5, .005, .1)
def beep(f=1750, d=.09): tt = t_(d); return fade(np.sign(np.sin(2 * np.pi * f * tt)) * .35, .002, .01)
def shutter(): a = click(.9); b = click(1.3); x = np.zeros(int(.22 * SR)); x[:len(a)] += a; x[int(.07 * SR):int(.07 * SR) + len(b)] += b; return norm(x)
def scratch(): d = .35; tt = t_(d); return norm(bp(noise(d), 2500, 9000) * (np.sin(2 * np.pi * 14 * tt) > 0) * np.sin(np.pi * tt / d))
def crunch(): d = .22; x = np.zeros(int(d * SR)); [x.__setitem__(slice(int(k * .05 * SR), int(k * .05 * SR) + 1200), x[int(k * .05 * SR):int(k * .05 * SR) + 1200] + bp(noise(1200 / SR), 800, 6000)[:len(x[int(k * .05 * SR):int(k * .05 * SR) + 1200])] * env_exp(1200 / SR, .01)[:len(x[int(k * .05 * SR):int(k * .05 * SR) + 1200])]) for k in range(4)]; return norm(x)
def gulp(): d = .22; return norm(lp(sweep(420, 110, d, .6) * env_exp(d, .07), 1200))
def skid(): d = .35; return norm(bp(noise(d), 1800, 5000) * env_exp(d, .15) * (1 + .3 * np.sin(2 * np.pi * 70 * t_(d))))
def sting(): d = .6; tt = t_(d); return fade(sum(np.sin(2 * np.pi * f * tt * (1 + .01 * np.sin(2 * np.pi * 9 * tt))) for f in (466, 494, 740)) * .3 * env_exp(d, .25), .004, .1)
def blip(): d = .1; return fade(sweep(700, 1900, d) * .5, .002, .02)
def ew(): d = .5; tt = t_(d); return fade(np.sin(2 * np.pi * np.cumsum(260 - 90 * tt / d + 12 * np.sin(2 * np.pi * 9 * tt)) / SR) * .5, .02, .1)
def ov(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def fridge_old(): d = .6; return norm(fade(lp(noise(d), 900) * np.sin(np.pi * t_(d) / d) ** 2 + thump(1, 80)[:int(d * SR)].mean() * 0, .02, .2) + np.pad(thump(.8, 70), (0, max(0, int(d * SR) - len(thump(.8, 70)))))[:int(d * SR)] * .5)
def tap(): return click(1.2) * .8
def fridge(): d = .6; return ov(fade(lp(noise(d), 900) * np.sin(np.pi * t_(d) / d) ** 2, .02, .2) * .6, thump(.8, 70) * .5)
def slam(): return ov(thump(1, 60), hp(noise(.2), 800) * env_exp(.2, .04) * .5)
def thud_(): return thump(.9, 55) * .9
SFX = dict(zoom=lambda: whoosh(.3), thump=lambda: thump(1, 60), groan=groan, stamp=lambda: ov(thump(.6, 90), click(.8) * .6), raise_=None, charge=charge, trig=lambda: click(1.3), pfft=pfft,
           alarm=beep, gulp=gulp, skid=skid, blip=blip, shutter=shutter, ew=ew, scratch=scratch, bubble=lambda: pop(.9), sting=sting, whoosh=lambda: whoosh(.4), whip=lambda: whoosh(.5) * 1.4,
           slam=slam, fridge=fridge, tic=lambda: click(1.6) * .5, crunch=crunch, chair=lambda: creak(.8), thud=thud_, pop=lambda: pop(1), tap=tap, ding=lambda: ding(.9), raise_arm=None)
for e in EV:
    ty = e['type']
    if ty in ('room',): continue
    if ty == 'steps':
        for k in range(int(e['d'] / .22)): add(sfxb, step(.7), e['t'] + k * .22, .5 + .1 * (k % 2), -.2 + .4 * (k % 2))
        continue
    if ty == 'raise': add(sfxb, norm(lp(noise(.3), 1500) * np.sin(np.pi * t_(.3) / .3)) * .6, e['t'], .5); continue
    if ty == 'whoosh' and False: continue
    f = SFX.get(ty)
    if f is None: continue
    g = {'groan': .5, 'stamp': .8, 'alarm': .5, 'shutter': .7, 'sting': .6, 'crunch': .6, 'thud': .9, 'ding': .6, 'tap': .5, 'tic': .6}.get(ty, .8)
    add(sfxb, f(), e['t'], g, ((zlib.crc32((ty + str(e['t'])).encode()) % 100) / 100 - .5) * .4)
# ───── ambience: room tone (fridge/fluorescent hum) + wind on the roof ─────
tt = t_(DUR); hum = (np.sin(2 * np.pi * 100 * tt) + .4 * np.sin(2 * np.pi * 200 * tt)) * .008 + lp(brown(DUR), 300) * .03
add(amb, hum, 0, 1.0)
wind = lp(brown(DUR), 700) * .05; wind *= np.clip((tt - 31.8) / .5, 0, 1); add(amb, wind, 0, 1.0)
# ───── voice ─────
for l in json.load(open(HERE + '/lines.json')):
    y, sr = sf.read(f"{HERE}/voices/{l['id']}.wav"); y = compress(y / np.abs(y).max(), .28, 3.2); y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    VO = json.load(open(HERE + '/vo.json'))[l['id']]; add(vob, y, VO, 1.0, .05)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, gdb in [(.011, .25), (.019, .18), (.031, .12), (.047, .08)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)
act = (np.abs(vob).max(1) > .01).astype(float); duck = 1 - .5 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
duck[cut[0]:cut[1]] = 0
mix = mus * .2 * duck[:, None] + sfxb * .6 + vob * 1.0 + amb * 1.0
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(HERE + '/mix.wav', mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('peak %.2f rms %.1f | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), db(mix), db(vob), db(mus * .2 * duck[:, None]), db(sfxb * .6), db(amb)))
