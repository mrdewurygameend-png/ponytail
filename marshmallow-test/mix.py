"""Score (synthesized) + foley (synthesized) + Thai voices -> out/mix.wav. Every time comes from story.json (made from story.js)."""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, ding, thump, compress, limit, add
from scipy.ndimage import uniform_filter1d
S = json.load(open(os.path.join(HERE, 'story.json'))); DUR = S['DUR']; N = int(DUR * SR)
LT, BITE, SCREAM, SIL, CUTS = S['LT'], S['BITE'], S['SCREAM'], S['SIL'], S['CUTS']
rng = np.random.default_rng(11)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def fade(x, a=.004, r=.02):
    x = x.copy(); n = len(x); A, R = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - R:] *= np.linspace(1, 0, R); return x
def sweep(f0, f1, d, curve=1.0):
    tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** curve); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mc(m): return 440 * 2 ** ((m - 69) / 12)
def peq(x, f, db, q=1.0):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x)

# ============ FOLEY ============
def tick(hi=True): d = .05; return norm(np.sin(2 * np.pi * (3300 if hi else 2400) * t_(d)) * env_exp(d, .007)) * .8
def beep(f=1500, d=.09): tt = t_(d); return norm(np.sin(2 * np.pi * f * tt + 2 * np.sin(2 * np.pi * 40 * tt)) * np.sin(np.pi * np.minimum(tt / d, 1)))
def chime():   # sci-fi hologram: rising arpeggio of sine pairs + shimmer
    d = 1.6; x = np.zeros(int(d * SR))
    for i, f in enumerate([880, 1318, 1760, 2637]):
        s = (np.sin(2 * np.pi * f * t_(d)) + .4 * np.sin(2 * np.pi * f * 2.01 * t_(d))) * env_exp(d, .45); k = int(i * .07 * SR); x[k:] += s[:len(x) - k] * .5
    return norm(x)
def flame_whoosh(d=.5): x = bp(nz(d), 250, 3500) * (np.sin(np.pi * np.minimum(t_(d) / d, 1)) ** 1.5); return norm(x)
def crunch_dry(): d = .28; x = hp(nz(d), 900) * env_exp(d, .035); x[:int(.004 * SR)] *= 2; return norm(x * .9 + lp(nz(d), 300) * env_exp(d, .05) * .4)
def crunch_soft(): d = .4; return norm(bp(nz(d), 400, 3000) * env_exp(d, .09) * (1 + .6 * np.sin(2 * np.pi * 22 * t_(d))))
def chew(v=1): d = .22; return norm(lp(nz(d), 1400) * np.sin(np.pi * t_(d) / d) ** 2) * v
def squish(): d = .18; return norm(sweep(380, 110, d, .6) * env_exp(d, .05) + bp(nz(d), 500, 2500) * env_exp(d, .03) * .5)
def sigh(): d = .9; tt = t_(d); return norm(bp(nz(d), 500, 2600) * np.sin(np.pi * tt / d) ** 2 * np.linspace(1, .4, len(tt))) * .6
def sizzle(d): return norm(hp(nz(d), 3500) * (rng.random(int(round(d * SR))) > .6) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 9 * t_(d)))) ) * .5
def hiss(d, lo=2500, hi=9000): return norm(bp(nz(d), lo, hi) * np.minimum(1, np.minimum(t_(d) / .06, (d - t_(d)) / .25)))
def roar(d): w = lp(nz(d), 700) * (.6 + .4 * lp(nz(d), 8) * 12); return norm(w * np.minimum(1, t_(d) / (d * .6)))
def stinger(v=1): d = .5; tt = t_(d); x = sum(np.sin(2 * np.pi * f * tt + 3 * np.sin(2 * np.pi * 5 * tt)) for f in (220, 233.1, 311)) * env_exp(d, .14) + hp(nz(d), 3000) * env_exp(d, .03) * .5; return norm(x) * v
def scream(d):   # meme scream: a sliding vowel (saw + formants), vibrato, rising then breaking
    tt = t_(d); f0 = (520 + 380 * np.minimum(tt / .3, 1) - 160 * np.clip((tt - d * .7) / (d * .3), 0, 1)) * (1 + .03 * np.sin(2 * np.pi * 7.5 * tt))
    ph = np.cumsum(f0) / SR; saw = 2 * (ph % 1) - 1
    y = peq(peq(saw, 900, 14, 4), 1900, 10, 4); y = np.tanh(y * 2.2); return norm(y * np.sin(np.pi * np.minimum(tt / .04, 1) * .5) * np.minimum(1, (d - tt) / .12))
def extinguisher(d): return hiss(d, 1800, 7500)
def ting(): d = 1.8; tt = t_(d); x = (np.sin(2 * np.pi * 1568 * tt) + .5 * np.sin(2 * np.pi * 2093 * tt) + .3 * np.sin(2 * np.pi * 3136 * tt)) * env_exp(d, .6); return norm(x)
def knob(): d = .06; return norm(hp(nz(d), 1500) * env_exp(d, .006) + np.sin(2 * np.pi * 900 * t_(d)) * env_exp(d, .012) * .5)
def twinkle(): x = np.zeros(int(1.0 * SR)); [x.__setitem__(slice(int(i * .06 * SR), int(i * .06 * SR) + int(.3 * SR)), x[int(i * .06 * SR):int(i * .06 * SR) + int(.3 * SR)] + np.sin(2 * np.pi * f * t_(.3)) * env_exp(.3, .08) * .5) for i, f in enumerate([2093, 2637, 3136, 3951])]; return norm(x)
def fanwhir(d): tt = t_(d); return norm(bp(nz(d), 300, 1800) * (.6 + .4 * np.sin(2 * np.pi * 24 * tt)) * np.minimum(1, np.minimum(tt / .15, (d - tt) / .2))) * .6
def cloth(): d = .3; return norm(lp(nz(d), 1500) * np.sin(np.pi * t_(d) / d) ** 2) * .6
def wipe_snd(): d = .64; tt = t_(d); sw = sweep(300, 2400, d, 1.4) * .5 + bp(nz(d), 800, 7000) * np.sin(np.pi * tt / d) * .6; return norm(sw * np.sin(np.pi * tt / d) ** .7)
def zoom_whoosh(): return whoosh(.8, 1.0)
def pizz(m, d=.5): tt = t_(d); return np.sin(2 * np.pi * mc(m) * tt) * env_exp(d, .12) * (1 + .3 * np.sin(2 * np.pi * mc(m) * 2 * tt + 1))
def knock(): return thump(1.0)

SF = np.zeros((N, 2)); AMB = np.zeros((N, 2)); MU = np.zeros((N, 2)); VO = np.zeros((N, 2))
a = lambda x, t, g=1.0, p=0.0: add(SF, x, t, g, p)
# ---- S1
for k in range(9): a(tick(k % 2 == 0), .25 + k * .5, .22)
a(beep(1700), .9, .35, .4); a(beep(2200, .07), 1.0, .3, .4); a(beep(1900), 3.0, .3, .4)
a(chime(), S['HOLO'], .55)
a(sweep(300, 1800, .25) * fade(np.ones(int(.25 * SR)), .02, .05), S['HOLO'] - .22, .22)
# ---- S2: 1 s
a(zoom_whoosh(), 5.0, .4); a(flame_whoosh(.5), 5.95, .85); a(cloth(), 6.7, .5); a(cloth(), 7.2, .35)
a(crunch_dry(), BITE[0], .95)
for k, tt in enumerate([8.55, 8.98, 9.42]): a(chew(), tt, .55)
a(sigh(), 10.9, .5)
# ---- S3: 10 s
a(wipe_snd(), CUTS[1] - .32, .6)
for k in range(10): a(tick(k % 2 == 0), 13.55 + k * .5, .3)
a(sizzle(5.0), 13.6, .5); a(squish(), 17.4, .5)
a(squish(), BITE[1], .8); a(chew(), 19.45, .5)
a(hiss(1.7, 1500, 6000), 19.1, .35); a(fanwhir(2.0), 19.8, .8); a(cloth(), 18.7, .5)
# ---- S4: 30 s
a(wipe_snd(), CUTS[2] - .32, .6); a(knob(), 22.0, .7); a(knob(), 23.8, .5)
a(sizzle(4.0), 24.3, .25); a(crunch_soft(), BITE[2], .8); a(squish(), 30.6, .5); a(chew(), 31.0, .35); a(chew(), 31.5, .3)
a(twinkle(), 30.55, .55); a(ting(), 30.8, .3)
# ---- S5: 1 min
a(wipe_snd(), CUTS[3] - .32, .6)
for tt in [36.0, 37.2, 38.1, 38.7, 39.1, 39.4]: a(stinger(), tt, .55)
a(flame_whoosh(.7), 38.3, .9); a(flame_whoosh(.5), 39.8, 1.0)
a(crunch_dry(), BITE[3], .8); a(hiss(.8, 400, 4000), 41.0, .6)
a(scream(SCREAM[1] - SCREAM[0]), SCREAM[0], .8)
a(extinguisher(2.7), 41.7, .45)
# ---- S6
a(ting(), S['TING'], .6)
# ---- ambience: crickets/room tone and fridge hum, gas hiss, fire roar
def amb_bed(d, lo, hi, g): return bp(nz(d), lo, hi) * g
hum = np.sin(2 * np.pi * 50 * t_(DUR)) * .02 + np.sin(2 * np.pi * 100 * t_(DUR)) * .012
AMB[:, 0] += hum; AMB[:, 1] += hum
cr = np.zeros(N); tt = t_(DUR)
for f in (4300, 4700): cr += np.sin(2 * np.pi * f * tt) * ((np.sin(2 * np.pi * 8 * tt + f) > .85) * 1.0) * .006
AMB[:, 0] += cr; AMB[:, 1] += cr * .8
def bed(x0, x1, g, lo=600, hi=5000):
    d = x1 - x0; w = amb_bed(d, lo, hi, g) * np.minimum(1, np.minimum(t_(d) / .3, (d - t_(d)) / .5)); add(AMB, w, x0, 1.0)
bed(5.0, 44.6, .012, 800, 4500); bed(35.5, 44.4, .05, 80, 700); bed(13.5, 18.6, .02, 1000, 6000)
# silence before the first bite and the dead air: duck everything but room tone
def hole(a0, a1, buf, depth=0.0):
    i0, i1 = int(a0 * SR), int(a1 * SR); w = np.ones(N); w[i0:i1] = depth; ramp = int(.04 * SR); w[i0 - ramp:i0] = np.linspace(1, depth, ramp); w[i1:i1 + ramp] = np.linspace(depth, 1, ramp); buf *= w[:, None]

# ============ VOICES ============
dv = json.load(open(os.path.join(HERE, 'voices/dur.json')))
for k, t0 in LT.items():
    y, sr = sf.read(os.path.join(HERE, 'voices', k + '.wav'))
    pan = -.1 if k.startswith('n') else .1; y = compress(y, .22, 3.5); add(VO, y * .95, t0, 1.0, pan)
    # tiny early reflection so the voice sits in the room
    add(VO, lp(y, 4000) * .12, t0 + .028, 1.0, -pan)

# ============ MUSIC: Am, 96 bpm ============
BEAT = 60 / 96
def theremin(m_list, t0, vib=5.5, g=.28):   # [(midi, start_beat, beats)]
    for m, b0, bl in m_list:
        d = bl * BEAT + .15; tt = t_(d); f = mc(m)
        port = np.minimum(tt / .07, 1); f_ = f * (1 + .0 * port) * (1 + .006 * np.sin(2 * np.pi * vib * tt) * np.minimum(tt / .15, 1))
        ph = np.cumsum(f_) / SR; x = (np.sin(2 * np.pi * ph) + .22 * np.sin(4 * np.pi * ph) + .08 * np.sin(6 * np.pi * ph)) * np.minimum(tt / .03, 1) * np.minimum(1, (d - tt) / .12)
        add(MU, x * g, t0 + b0 * BEAT, 1.0, .0)
def bass(notes, t0, g=.34, d=.55):
    for m, b0 in notes:
        tt = t_(d); f = mc(m); x = (np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)) * env_exp(d, .2) * np.minimum(tt / .005, 1); add(MU, x * g, t0 + b0 * BEAT, 1.0, 0)
def arp(notes, t0, g=.1, step=.5):   # square-ish arpeggio
    for i, (m, b0) in enumerate(notes):
        d = .22; tt = t_(d); f = mc(m); x = np.sign(np.sin(2 * np.pi * f * tt)) * env_exp(d, .07); x = lp(x, 4500); add(MU, x * g, t0 + b0 * BEAT, 1.0, .3 if i % 2 else -.3)
def drum(kind, t0, g=.4):
    if kind == 'k': d = .25; x = sweep(150, 45, d, .5) * env_exp(d, .09); add(MU, x * g, t0, 1.0, 0)
    if kind == 's': d = .2; x = (bp(nz(d), 1500, 6500) * env_exp(d, .05) + np.sin(2 * np.pi * 190 * t_(d)) * env_exp(d, .04) * .5); add(MU, x * g * .8, t0, 1.0, 0)
    if kind == 'h': d = .06; x = hp(nz(d), 6500) * env_exp(d, .012); add(MU, x * g * .35, t0, 1.0, .2)
def tremolo_str(chord, t0, d, g=.14):   # saws with tremolo
    for m in chord:
        tt = t_(d); f = mc(m) * (1 + .004 * np.sin(2 * np.pi * 5 * tt)); ph = np.cumsum(f) / SR; x = (2 * (ph % 1) - 1) * .6 + (2 * ((ph * 1.004) % 1) - 1) * .4; x = lp(x, 3000) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 9 * tt))) * np.minimum(tt / .15, 1) * np.minimum(1, (d - tt) / .25); add(MU, x * g, t0, 1.0, 0)
def rhodes(m, t0, d=1.2, g=.16):
    tt = t_(d); f = mc(m); x = (np.sin(2 * np.pi * f * tt + 1.3 * np.sin(2 * np.pi * f * 14 * tt) * env_exp(d, .05)) + .3 * np.sin(2 * np.pi * f * 2 * tt)) * env_exp(d, .7) * np.minimum(tt / .004, 1); add(MU, x * g, t0, 1.0, 0)
def choir(chord, t0, d, g=.2):   # "aah": additive voices with formant bumps and vibrato
    for i, m in enumerate(chord):
        tt = t_(d); f = mc(m) * (1 + .007 * np.sin(2 * np.pi * 5.2 * tt + i)); ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h) / h for h in range(1, 14)); x = peq(peq(x, 800, 12, 2), 1200, 8, 2) * np.minimum(tt / .5, 1) * np.minimum(1, (d - tt) / .6); add(MU, x * g * .35, t0, 1.0, (i - 1) * .4)
def kazoo(m_list, t0, g=.22):
    for m, b0, bl in m_list:
        d = bl * BEAT + .08; tt = t_(d); f = mc(m); ph = np.cumsum(f * (1 + .01 * np.sin(2 * np.pi * 6 * tt))) / SR; x = np.sign(np.sin(2 * np.pi * ph)) * .6 + np.sin(2 * np.pi * ph) * .4; x = bp(x, 400, 2600) * np.minimum(tt / .02, 1) * np.minimum(1, (d - tt) / .05); add(MU, x * g, t0 + b0 * BEAT, 1.0, 0)
A, C, E, G, F, D, B = 57, 60, 64, 67, 65, 62, 59
# S1 (0-5): sneaky theremin theme over bass pizz
theremin([(A + 12, 0, 1.5), (C + 12 + 0, 1.5, .5), (B + 12, 2, 1), (A + 12, 3, 2), (E + 12, 5, 2)], 1.9, g=.22)
bass([(A - 24, 0), (A - 24, 1), (E - 24, 2), (A - 24, 3), (G - 24, 4), (E - 24, 5), (A - 24, 6)], 0.6)
for k in range(4): drum('h', 1.0 + k * .625)
# S2 (5-12): sparse bass; cut out at 7.8, silence through the first bite, then a sad trombone-like slide
bass([(A - 24, 0), (E - 24, 2), (A - 24, 4)], 5.2, g=.3)
x = sweep(310, 150, 1.2, .7) * np.minimum(t_(1.2) / .05, 1) * np.minimum(1, (1.2 - t_(1.2)) / .3); add(MU, lp(x + .4 * np.sin(2 * np.pi * np.cumsum(150 + 160 * np.linspace(1, 0, len(x)) ** 1.0) / SR), 1800) * .22, 10.75, 1.0, 0)
# S3 (12-22): tremolo strings + hi-hat 8ths, walking bass, hotter
tremolo_str([A, C + 12, E + 12], 12.0, 9.8, .1); tremolo_str([A - 12], 12.0, 9.8, .12)
bass([(A - 24, i * 1.0) for i in range(0, 14, 2)] + [(E - 24, 1), (G - 24, 3), (A - 24, 5), (B - 24 + 0, 7), (C - 12, 9), (E - 24, 11)], 12.2, g=.3, d=.4)
for k in range(30): drum('h', 12.4 + k * BEAT / 2, .5 + .4 * (k % 2))
for k in range(0, 14, 2): drum('k', 12.4 + k * BEAT)
for k in range(1, 14, 2): drum('s', 12.4 + k * BEAT, .25)
# S4 (22-34): warm rhodes + choir "hallelujah"
prog = [([A - 12, C, E, G], 22.2), ([F - 12, A - 12, C, E], 24.7), ([D - 12, F - 12, A - 12, C], 27.2), ([E - 12, G - 12, B - 12, D], 29.7)]
for ch, t0 in prog:
    for i, m in enumerate(ch): rhodes(m + (12 if i else 0), t0 + i * .08, 2.4)
bass([(A - 24, 0), (A - 24, 4), (F - 24, 4), (F - 24, 8), (D - 24, 8), (D - 24, 12), (E - 24, 12), (E - 24, 14)], 22.2 - 0.0, g=.0)
bass([(A - 24, 0), (E - 24, 2), (F - 24, 4), (C - 12, 6), (D - 24, 8), (A - 24, 10), (E - 24, 12), (B - 24, 14)], 22.2, g=.26)
choir([A, C + 12, E + 12], 30.35, 1.6, .5); choir([F, A + 12, C + 12], 31.95, 2.0, .5)
theremin([(E + 12, 0, 1), (A + 12, 1, 1), (G + 12, 2, 2), (E + 12, 5, 1)], 24.4, g=.12)
# S5 (34-44.6): tremolo strings, machine-gun stingers, then HARD CUT
tremolo_str([A - 12, C, 66], 34.2, 10.4, .12); tremolo_str([E, 68, B + 12], 36.0, 8.6, .09)
bass([(A - 24, i * .5) for i in range(0, 20)], 34.2, g=.26, d=.3)
for k in range(40): drum('h', 34.4 + k * BEAT / 4, .6)
for k in range(0, 18): drum('k', 34.4 + k * BEAT / 2, .6)
# S6 (45.4-50): victory kazoo-theremin, then final note
kazoo([(A + 12, 0, .5), (A + 12, .5, .5), (C + 12 + 0, 1, 1), (B + 12, 2.25, .5), (A + 12, 2.75, .5), (E + 12, 3.25, 2)], 45.65, g=.18)
bass([(A - 24, 0), (E - 24, 1.5), (A - 24, 3)], 45.65, g=.3)
# hard cuts: music holes
hole(7.75, 8.9, MU); hole(S['SIL'][0], S['SIL'][1] + .05, MU); hole(S['SIL'][0], S['SIL'][1] + .0, SF, .08)
# SFX tails across the dead air: keep only room tone
# duck music under voices (-7 dB), 
duck = np.ones(N)
for k, t0 in LT.items():
    d = dv[k]; i0, i1 = int((t0 - .1) * SR), int((t0 + d + .3) * SR); duck[i0:i1] = 10 ** (-7 / 20)
duck = uniform_filter1d(duck, int(.12 * SR)); MU *= duck[:, None]
MUg = .42; mix = VO * 1.0 + SF * .9 + AMB * 1.0 + MU * MUg
# gentle bus compression + limit
mix = compress(mix.T[0], .3, 2.5), compress(mix.T[1], .3, 2.5); mix = np.stack(mix, 1); mix = limit(mix.T, .9).T if mix.ndim == 2 else limit(mix, .9)
sf.write(os.path.join(HERE, 'out/mix.wav'), mix.astype(np.float32), SR)
# stems for checking
for nme, b in (('voice', VO), ('sfx', SF), ('music', MU), ('amb', AMB)): sf.write(os.path.join(HERE, f'out/stem_{nme}.wav'), b.astype(np.float32), SR)
print('mix ok', mix.shape, 'peak', float(np.abs(mix).max()))
