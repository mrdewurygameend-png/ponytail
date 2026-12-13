"""subtitles_th.srt from timeline.json, with the same hold rule as film.js subEnd() (the captions are burned in)."""
import json, os
H = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(os.path.join(H, "timeline.json")))["lines"]
CLIP = dict(n2=4.2, a2=10.55, b2=16.5, c1=19.8, h2=26.6)
ts = lambda t: "%02d:%02d:%02d,%03d" % (t // 3600, t % 3600 // 60, t % 60, round(t % 1 * 1000))
out = []
for i, l in enumerate(L, 1):
    e = min(l["t0"] + max(l["dur"] + .35, .9 + len(l["text"]) / 17, 1.8), CLIP.get(l["id"], 29.95))
    if i < len(L): e = min(e, L[i]["t0"] - .05)
    out.append(f"{i}\n{ts(l['t0'])} --> {ts(e)}\n{l['text']}\n")
open(os.path.join(H, "subtitles_th.srt"), "w", encoding="utf-8").write("\n".join(out))
