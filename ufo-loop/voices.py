"""Thai voice-over: edge-tts (through the session proxy) -> per-character processing -> lip-sync envelopes.
Writes voices/<id>.wav and data.js (window.VOICE) which the page and mix.py both read."""
import asyncio, json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
V = os.path.join(HERE, "voices")
SR = 44100
NIWAT, PREM = "th-TH-NiwatNeural", "th-TH-PremwadeeNeural"

# who: speaker key -> (pill name, voice, rate, pitch Hz offset)
WHO = {
    "hero":  ("ตั้ม",    NIWAT, "-6%",  "-8Hz"),
    "aunt":  ("ป้าหมวย", PREM,  "-4%",  "-8Hz"),
    "teen":  ("มายด์",   PREM,  "+28%", "+30Hz"),
    "uncle": ("ลุงสม",   NIWAT, "-22%", "-30Hz"),
}
# id, who, start (s), subtitle, spoken text
LINES = [
    ("n1", "hero",  0.15,  "…แล้วคุณจะทำยังไง?",                 "แล้วคุณจะทำยังไง"),
    ("n2", "hero",  2.35,  "ผมเลยไปถามมาสามคน",                  "ผมเลยไปถามมาสามคน"),
    ("a1", "aunt",  5.35,  "จอดตรงนี้ไม่ได้นะ รถเข็นป้าขายอยู่", "จอดตรงนี้ไม่ได้นะ รถเข็นป้าขายอยู่"),
    ("a2", "aunt",  8.05,  "ชั่วโมงละหกสิบ จ่ายสดนะ",           "ชั่วโมงละหกสิบบาท จ่ายสดนะ"),
    ("b1", "teen",  11.75, "ทุกคน! UFO มาแล้ว! กดติดตามด้วยนะ!", "ทุกคน ยูเอฟโอมาแล้ว กดติดตามด้วยนะ"),
    ("b2", "teen",  14.65, "เฮ้ย! มือถือหนู!",                   "เฮ้ย มือถือหนู"),
    ("c1", "uncle", 18.2,  "อ๋อ… ลูกเขยผมเอง",                   "อ๋อ ลูกเขยผมเอง"),
    ("c2", "uncle", 22.0,  "…มาช้าอีกแล้ว",                      "มาช้าอีกแล้ว"),
    ("h2", "hero",  24.2,  "ส่วนผมเหรอ? ยังคิดไม่ออกเลย",       "ส่วนผมเหรอ ยังคิดไม่ออกเลย"),
    ("h3", "hero",  27.55, "ว่าแต่… ถ้าคุณเจอ UFO…",             "ว่าแต่ ถ้าคุณเจอ ยูเอฟโอ"),
]


# one timeline for picture, mix and checks (section = [start, end]); wipes are swirl wipes centred on the cut
TL = dict(dur=30, half=0.35, wipe=[4.45, 10.9, 16.9], A=[4.45, 10.9], B=[10.9, 16.9], C=[16.9, 23.55], home2=23.55)


async def tts(i, who, text):
    mp3 = os.path.join(V, i + ".mp3")
    if os.path.exists(mp3) and os.path.getsize(mp3) > 0:
        return mp3
    _, voice, rate, pitch = WHO[who]
    for k in range(4):
        try:
            await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=os.environ["HTTPS_PROXY"]).save(mp3)
            return mp3
        except Exception as e:
            print("retry", i, e, file=sys.stderr)
            await asyncio.sleep(2)
    raise SystemExit("tts failed: " + i)


def load(mp3):
    wav = mp3[:-4] + "_raw.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ar", str(SR), "-ac", "1", wav], check=True)
    x, _ = sf.read(wav)
    return x.astype(np.float64)


def trim(x):
    a = np.abs(x)
    idx = np.where(a > 10 ** (-45 / 20) * max(a.max(), 1e-9))[0]
    return x[max(idx[0] - int(.02 * SR), 0): idx[-1] + int(.03 * SR)]


def eq(x, who):
    # presence for the nervous ones, a little low bump for the deadpan ones (STYLE.md section 7)
    if who in ("hero", "uncle"):
        x = x + 0.25 * sosfilt(butter(2, [140, 230], "bp", fs=SR, output="sos"), x)
    else:
        x = x + 0.30 * sosfilt(butter(2, [2500, 4500], "bp", fs=SR, output="sos"), x)
    x = np.tanh(1.6 * x / (np.abs(x).max() + 1e-9)) / np.tanh(1.6)      # soft compression
    x *= 0.2 / (np.sqrt(np.mean(x ** 2)) + 1e-9)                          # RMS match
    ir = np.zeros(int(.06 * SR)); ir[0] = 1
    for d, g in ((.011, .25), (.023, .16), (.041, .09)):                  # early reflections: sits in a room
        ir[int(d * SR)] = g
    return fftconvolve(x, ir)[: len(x) + int(.05 * SR)]


def envelope(x):
    n = int(len(x) / SR * 24) + 1
    hop = SR / 24
    rms, zc = np.zeros(n), np.zeros(n)
    for k in range(n):
        s = x[int(k * hop): int((k + 1) * hop)]
        if len(s) > 8:
            rms[k] = np.sqrt(np.mean(s ** 2)); zc[k] = np.mean(np.abs(np.diff(np.sign(s)))) / 2
    rms /= (np.percentile(rms, 95) + 1e-9)
    return [[round(float(min(r, 1.25)), 2), round(float(min(z * 2.2, 1)), 2)] for r, z in zip(rms, zc)]


async def main():
    os.makedirs(V, exist_ok=True)
    for i, w, _, _, say in LINES:
        await tts(i, w, say)
    out = []
    for i, w, t0, sub, say in LINES:
        x = eq(trim(load(os.path.join(V, i + ".mp3"))), w)
        sf.write(os.path.join(V, i + ".wav"), x, SR)
        out.append(dict(id=i, who=w, name=WHO[w][0], t0=t0, dur=round(len(x) / SR, 3), text=sub, env=envelope(x)))
        print(f"{i:3} {w:5} {t0:6.2f} -> {t0 + len(x) / SR:6.2f}  ({len(x) / SR:.2f}s)  {sub}")
    open(os.path.join(HERE, "data.js"), "w").write("window.VOICE=" + json.dumps(out, ensure_ascii=False) + ";window.TL=" + json.dumps(TL) + ";")
    json.dump(dict(TL=TL, lines=[{k: v for k, v in o.items() if k != "env"} for o in out]), open(os.path.join(HERE, "timeline.json"), "w"), ensure_ascii=False, indent=1)


asyncio.run(main())
