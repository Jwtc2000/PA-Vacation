"""Joins filmed parts into one shot. Every part films the same camera path, but the clouds and far houses differ a little from run to run, so parts are melted into each other.
join.py OUT BASE [PART:FIRST:LAST ...]   PART's pictures replace BASE's from FIRST to LAST, fading over 36 pictures inside each end (no fade at the end of the film)."""
import os, shutil, sys
from PIL import Image
out, base, *parts = sys.argv[1:]; FADE = 36
os.makedirs(out, exist_ok=True); names = sorted(f for f in os.listdir(base) if f.endswith('.jpg')); last = int(names[-1][:5])
for f in os.listdir(out): os.remove(os.path.join(out, f))
use = {int(f[:5]): [(base, 1.)] for f in names}
for p in parts:
    d, a, b = p.rsplit(':', 2); a, b = int(a), int(b)
    for n in range(a, b + 1):
        k = min(1., (n - a + 1) / (FADE + 1)); k = k if b >= last else min(k, (b - n + 1) / (FADE + 1)); use[n].append((d, k * k * (3 - 2 * k)))
for n, l in use.items():
    f = f'{n:05d}.jpg'; l = l[max(i for i, (_, k) in enumerate(l) if k >= 1):]
    if len(l) == 1: shutil.copy(os.path.join(l[0][0], f), os.path.join(out, f)); continue
    im = Image.open(os.path.join(l[0][0], f)).convert('RGB')
    for d, k in l[1:]: im = Image.blend(im, Image.open(os.path.join(d, f)).convert('RGB'), k)
    im.save(os.path.join(out, f), quality=95, subsampling=2)
print(len(use), 'pictures')
