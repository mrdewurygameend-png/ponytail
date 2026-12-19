# Cut the white-background sheets into transparent PNGs by flood-filling from the border.
import sys, numpy as np
from PIL import Image
from scipy import ndimage
def cut(src, box, out, tol=38):
    im = np.asarray(Image.open(src).convert('RGB').crop(box)).astype(int)
    bg = (np.abs(im - im[2, 2]).max(-1) < tol)          # near background colour
    lab, _ = ndimage.label(bg)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    a = np.where(np.isin(lab, list(edge)), 0, 255).astype(np.uint8)
    a = ndimage.gaussian_filter(a.astype(float), .8).astype(np.uint8)   # soften the edge
    rgba = np.dstack([im.astype(np.uint8), a]); ys, xs = np.nonzero(a > 10)
    Image.fromarray(rgba).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)).save(out)
    assert a.min() == 0 and a.max() == 255, out
U, P = sys.argv[1], sys.argv[2]
for n, x0, x1 in [('erenta_shock', 0, 859), ('erenta_pull', 859, 1830), ('erenta_giveup', 1830, 2576)]:   # split between the three poses
    cut(f'{U}/c73ee3c2-image.jpg', (x0, 0, x1, 1449), f'{P}/img/{n}.png')
cut(f'{U}/455982c0-image.jpg', (0, 0, 1728, 2304), f'{P}/img/rig.png', tol=20)
