"""Original synthesized score → music/score.wav (48k stereo, film length). Cue times come from events.json (story.js), so each cue's first beat is its cut.
Palette (STYLE.md §7): theremin lead + spring reverb, analog bass, square arp, drum machine; surf chase; tremolo strings; snare roll;
elevator bossa (Karplus-Strong nylon + Rhodes) for the bland living room; a kazoo sting; hard cuts to silence, reverb tails included.
Instrument functions adapted from the library's scifi-toon demo score (technique only)."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']
CUE = {e['name']: e for e in E['ev'] if e['type'] == 'cue'}
SR = 48000; N = int(DUR * SR); BEAT = .5
rng = np.random.default_rng(11)

def mf(m): return 440 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def M(s): n, o = (s[:2], s[2:]) if len(s) > 2 and s[1] in '#b' else (s[:1], s[1:]); return 12 * (int(o) + 1) + NOTE[n]
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def adsr(n, a=.005, d=.1, s=.6, r=.1, hold=None):
    A, D, R = int(a * SR), int(d * SR), int(r * SR); H = max(n - R if hold is None else int(hold * SR), 1); i = np.arange(n)
    e = np.where(i < A, i / max(A, 1), np.where(i < A + D, 1 - (1 - s) * (i - A) / max(D, 1), s))
    return np.where(i >= H, e[min(H, n - 1)] * np.clip(1 - (i - H) / max(R, 1), 0, 1), e)
def saw(ph): return 2 * (ph % 1) - 1
def sq(ph, w=.5): return np.where(ph % 1 < w, 1., -1.)

class Bus:
    def __init__(s): s.b = np.zeros((N, 2))
    def add(s, x, at, g=1., pan=0.):
        st = int(round(at * SR))
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
        if st < 0: x = x[-st:]; st = 0
        e = min(N, st + len(x))
        if e > st: s.b[st:e] += x[:e - st] * g
BUS = {k: Bus() for k in ['drums', 'bass', 'lead', 'harm', 'fx']}
D, B, L, Hm, F = (BUS[k] for k in ['drums', 'bass', 'lead', 'harm', 'fx'])

# —— instruments ——
def theremin(notes, glide=.07, vib=.32, rate=5.7, bright=.14):
    t0 = notes[0][0]; n = int((max(t + d for t, d, _ in notes) + .25 - t0) * SR)
    target = np.full(n, float(notes[0][2])); amp = np.zeros(n); venv = np.zeros(n)
    for t, d, m in notes:
        a = int((t - t0) * SR); target[a:] = m
        e = adsr(int((d + .12) * SR), .035, .08, .85, .12, hold=d); amp[a:a + len(e)] = np.maximum(amp[a:a + len(e)], e[:n - a])
        w = np.clip((np.arange(len(e)) / SR - .15) / .25, 0, 1); venv[a:a + len(w)] = np.maximum(venv[a:a + len(w)], w[:n - a])
    k = 1 - np.exp(-1 / (glide * SR)); mid = lfilter([k], [1, -(1 - k)], target, zi=[target[0] * (1 - k)])[0]
    ph = np.cumsum(mf(mid + vib * venv * np.sin(np.arange(n) / SR * rate * 2 * np.pi))) / SR
    return t0, lp((np.sin(2 * np.pi * ph) + bright * np.sin(4 * np.pi * ph) + .05 * np.sin(6 * np.pi * ph)) * amp, 5000)
def bass(d, m, v=1.):
    n = int((d + .06) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    x = .7 * saw(ph) + .6 * np.sin(2 * np.pi * ph)   # saw gives the 2nd/3rd harmonics small speakers need
    return lp(x, 900) * adsr(n, .004, .15, .55, .05, hold=d) * v
def pluck(d, m, v=1., w=.3, cut=3200):
    n = int((d + .15) * SR); ph = np.cumsum(np.full(n, mf(m))) / SR
    return lp(sq(ph, w) * adsr(n, .002, .09, .25, .1, hold=d), cut) * v
def strings_trem(d, ms, v=1., rise=0):
    n = int(d * SR); x = np.zeros(n); tn = np.arange(n) / SR
    for m in ms:
        for dt in (-.12, 0, .12): x += saw(np.cumsum(mf(m + dt + rise * tn / d)) / SR + rng.random())
    return lp(x, 2600) * (.55 + .45 * np.sin(2 * np.pi * 13 * tn)) * adsr(n, .08, .1, 1, .02, hold=d - .02) * v / len(ms)
def rhodes(d, m, v=1.):
    n = int((d + .8) * SR); tn = np.arange(n) / SR; f = mf(m)
    x = np.sin(2 * np.pi * f * tn) * np.exp(-tn / 1.6) + .35 * np.sin(4 * np.pi * f * tn) * np.exp(-tn / .35) + .12 * np.sin(2 * np.pi * f * 7.1 * tn) * np.exp(-tn / .04)
    return x * (1 + .15 * np.sin(2 * np.pi * 4.5 * tn)) * adsr(n, .003, .2, 1, .3, hold=d) * v
def ks(m, d=1.0, v=1.):   # Karplus-Strong nylon string
    n = int(d * SR); P = int(SR / mf(m)); buf = lp(rng.standard_normal(P), 4000); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % P]; buf[i % P] = .5 * (buf[i % P] + buf[(i + 1) % P]) * .996
    return out * v
def kazoo(notes):   # buzzy reed-ish voice: bright saw through a formant bump
    t0, x = theremin(notes, glide=.03, vib=.5, rate=6.5, bright=.0)
    ph = np.cumsum(np.ones(len(x))) / SR
    y = np.sign(x) * np.abs(x) ** .4; y = bp(y, 500, 3500) + .5 * bp(y, 900, 1400)
    return t0, y
def kick(v=1.): n = int(.4 * SR); tn = np.arange(n) / SR; return (np.sin(2 * np.pi * np.cumsum(45 + 95 * np.exp(-tn / .04)) / SR) * np.exp(-tn / .18)) * v
def snare(v=1.): n = int(.3 * SR); tn = np.arange(n) / SR; return (bp(rng.standard_normal(n), 1200, 7000) * np.exp(-tn / .07) * .8 + np.sin(2 * np.pi * 190 * tn) * np.exp(-tn / .04) * .6) * v
def hat(v=1.): n = int(.06 * SR); tn = np.arange(n) / SR; return bp(rng.standard_normal(n), 6500, 12000) * np.exp(-tn / .012) * v   # band-passed, no aliasing fizz
def rim(v=1.): n = int(.08 * SR); tn = np.arange(n) / SR; return (np.sin(2 * np.pi * 1700 * tn) * np.exp(-tn / .012) + bp(rng.standard_normal(n), 2000, 6000) * np.exp(-tn / .004)) * v
def shaker(v=1.): n = int(.09 * SR); tn = np.arange(n) / SR; return bp(rng.standard_normal(n), 4500, 10000) * np.sin(np.pi * tn / .09) ** 2 * v
def drone(d, m, v=1.):
    n = int(d * SR); tn = np.arange(n) / SR
    return lp(saw(np.cumsum(np.full(n, mf(m))) / SR) + saw(np.cumsum(np.full(n, mf(m + .1))) / SR), 500) * np.minimum(1, tn / .4) * np.minimum(1, (d - tn) / .1) * v
def at(c, beat): return CUE[c]['t0'] + beat * BEAT

# —— WARN 0–4.5: the part 1 theremin motif over a drone ——
c = CUE['warn']
Hm.add(drone(c['t1'] - c['t0'], M('D2'), .5), c['t0'], .35)
t0, th = theremin([(at('warn', 0), .9, M('A4')), (at('warn', 2), .4, M('Bb4')), (at('warn', 3), .9, M('A4')), (at('warn', 5), .5, M('F4')), (at('warn', 6), 1.2, M('D5')), (at('warn', 8.4), .4, M('C#5'))], glide=.09)
L.add(th, t0, .32)
for b in [0, 4]: D.add(kick(.8), at('warn', b), .6)
D.add(snare(1), at('warn', 7), .5); B.add(bass(.4, M('D2')), at('warn', 7), .5)
# —— SLEEPY 4.5–8.2: a detuned music box, slowing down ——
c = CUE['sleepy']
for k, m in enumerate([M('D6'), M('A5'), M('F5'), M('A5'), M('D6'), M('E6'), M('C#6'), M('A5'), M('F5'), M('D5'), M('E5'), M('A4')]):
    t = c['t0'] + k * .3 * (1 + k * .03)
    if t < c['t1'] - .1: Hm.add(rhodes(.25, m + .25 * np.sin(k), .6), t, .2, (-.2, .2)[k % 2])
B.add(bass(1.6, M('D2'), .6), c['t0'], .4); B.add(bass(1.6, M('A1') + 12, .6), c['t0'] + 1.8, .4)
D.add(rim(.8), 7.25, .5)   # the alien's eek
# —— SCAN 8.2–12.45: square arp beeps, the error lands on 11.45 ——
c = CUE['scan']; nb = int((c['t1'] - c['t0']) / (BEAT / 2))
for b in range(nb):
    t = c['t0'] + b * BEAT / 2
    Hm.add(pluck(.1, [M('D5'), M('F5'), M('A5'), M('C6')][b % 4] + (12 if b % 8 == 7 else 0), .7, w=.2), t, .12, (-.3, .3)[b % 2])
    if b % 2 == 0: B.add(bass(.2, M('D2')), t, .4)
    if b % 4 == 2: D.add(hat(.7), t, .2)
t0, th = theremin([(10.95, .6, M('D5')), (11.55, .4, M('C#5'))], glide=.05, vib=.6); L.add(th, t0, .25)
# —— CHASE 12.85–18.8: surf groove, then it drops to a rim-click on the stop (16.4) ——
c = CUE['chase']; nb = int((c['t1'] - c['t0']) / BEAT)
chords = [[M('D4'), M('F4'), M('A4')], [M('Bb3'), M('D4'), M('F4')], [M('C4'), M('E4'), M('G4')], [M('A3'), M('C#4'), M('E4')]]
roots = [M('D2'), M('Bb1') + 12, M('C2'), M('A1') + 12]
for b in range(nb):
    t = at('chase', b); ch, r = chords[(b // 2) % 4], roots[(b // 2) % 4]
    if t >= 16.4:
        D.add(rim(.7), t, .3); continue
    for k in range(4): Hm.add(pluck(.11, ch[k % 3] + 12 * (k // 3), .8), t + k * BEAT / 4, .16, (-.3, .3)[k % 2])
    B.add(bass(.22, r), t, .5); B.add(bass(.2, r + 12), t + .25, .35)
    D.add(kick(1), t, .55) if b % 2 == 0 else D.add(snare(1), t, .45)
    D.add(hat(.8), t + .25, .25)
t0, th = theremin([(17.9, .12, M('A5')), (18.05, .5, M('D6'))], glide=.03, vib=.4); L.add(th, t0, .25)   # the idea
# —— RISE 18.8–23.0: a cocky bass walk, then the theremin glides up into the swirl ——
c = CUE['rise']
for k, m in enumerate([M('D2'), M('F2'), M('G2'), M('G#2'), M('A2'), M('C3'), M('D3'), M('F3')]): B.add(bass(.4, m), c['t0'] + k * .5, .45); D.add(rim(.6), c['t0'] + k * .5 + .25, .25)
t0, th = theremin([(22.0, .05, M('D4')), (22.05, .95, M('D6'))], glide=.35, vib=.6, rate=7); L.add(th, t0, .3)
Hm.add(strings_trem(1.0, [M('D4'), M('F#4'), M('A4')], 1.0, rise=5), 22.0, .3)
# —— BOSSA 23.0–27.75: a smug elevator bossa in the office ——
c = CUE['bossa']; nb = int((c['t1'] - c['t0']) / BEAT)
prog = [([M('G3'), M('B3'), M('D4'), M('F#4')], M('G2')), ([M('E3'), M('G3'), M('B3'), M('D4')], M('E2')), ([M('A3'), M('C4'), M('E4'), M('G4')], M('A2')), ([M('D3'), M('F#3'), M('A3'), M('C4')], M('D2'))]
for b in range(nb):
    t = at('bossa', b); ch, r = prog[(b // 4) % 4]
    if b % 4 == 0: [Hm.add(rhodes(1.8, m, .5), t, .18) for m in ch]
    B.add(ks(r, .45, 1), t if b % 2 == 0 else t + .25, .35)
    for k, off in enumerate([0, .375] if b % 2 == 0 else [.25]): Hm.add(ks(ch[(b + k) % 4] + 12, .5, .6), t + off, .22, .2)
    D.add(shaker(.5), t, .12); D.add(shaker(.35), t + .25, .1); D.add(rim(.4), t + (.375 if b % 2 else .0), .14)
# —— SWELL 28.95: theremin + drone back into frame one ——
t0, th = theremin([(28.95, .05, M('D3')), (29.0, 1.0, M('A4'))], glide=.3, vib=.5)
L.add(th * np.linspace(.1, 1, len(th)), t0, .3); Hm.add(drone(1.05, M('D2'), .5), 28.95, .5)

# —— reverb (room + spring on the lead); hard cuts are true silence ——
def ir(d=2.0, decay=.45, lpf=5000, pre=.015):
    n = int(d * SR); tn = np.arange(n) / SR
    x = np.stack([lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay), lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay)], 1); x[:int(pre * SR)] = 0
    return x / np.sqrt((x ** 2).sum(0))
def spring_ir(d=1.2):
    n = int(d * SR); tn = np.arange(n) / SR; ch = np.sin(2 * np.pi * (1800 * tn - 700 * tn ** 2)) * np.exp(-tn / .05) * .3
    x = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-tn / .35)[:, None]; x[:, 0] += ch; x[:, 1] += np.roll(ch, 300)
    x = np.stack([bp(x[:, 0], 300, 4500), bp(x[:, 1], 300, 4500)], 1); x[:int(.02 * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
conv = lambda x, h: np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in range(2)], 1)
send = {'drums': .08, 'bass': 0, 'lead': .28, 'harm': .2, 'fx': .2}
out = sum(b.b for b in BUS.values()) + conv(sum(BUS[k].b * send[k] for k in ['drums', 'harm', 'fx']), ir()) * .9 + conv(L.b * send['lead'], spring_ir()) * 1.1
out = np.stack([hp(out[:, c], 35) for c in range(2)], 1)
pk = np.abs(out).max(); out = out / pk * .89
for c0, c1 in [(CUE['scan']['t1'], CUE['chase']['t0']), (CUE['bossa']['t1'], CUE['swell']['t0'])]:   # the beat before the jam, and the drop on "แต่จำไว้ว่า"
    a, b = int(c0 * SR), int(c1 * SR); f = int(.01 * SR); out[a:b] = 0; out[a - f:a] *= np.linspace(1, 0, f)[:, None]
os.makedirs(os.path.join(HERE, 'music'), exist_ok=True)
sf.write(os.path.join(HERE, 'music', 'score.wav'), out.astype(np.float32), SR)
X = np.abs(np.fft.rfft(out.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); tot = X.sum()
for a, b in [(20, 120), (120, 500), (500, 2000), (2000, 8000)]: print(f'{a:>5}-{b:<5} Hz  {10 * np.log10(X[(fr >= a) & (fr < b)].sum() / tot):6.1f} dB')
assert np.abs(out[int(12.5 * SR):int(12.8 * SR)]).max() == 0, 'the beat before the jam must be silent'
print('score.wav', DUR)
