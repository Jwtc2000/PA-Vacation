"""Recolors the pet dog's coat: the original's is a grey husky (the university's mascot), ours is a rust and cream trail dog with brown eyes.
usage: python tools/pa/dog_coat.py   Reads public/assets/models/husk.webp, writes public/assets/models/pa/dog.webp"""
import numpy as np
from PIL import Image
im = np.asarray(Image.open('public/assets/models/husk.webp').convert('RGB'), np.float32) / 255; S = im.shape[0]; yy, xx = np.mgrid[:S, :S] / S * 800
lum = im @ [.3, .59, .11]; sat = im.max(-1) - im.min(-1); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
at = [0, .10, .22, .45, .72, .93, 1]; to = [C(h) for h in ('#000000', '#14100d', '#7c3d18', '#b5662c', '#d99a58', '#f3e6d0', '#f8f0e2')]
coat = np.stack([np.interp(lum, at, [c[k] for c in to]) for k in range(3)], -1)
eye = (xx < 220) & (yy < 121); keep = ((xx > 302) & (xx < 724) & (yy < 96)) | ((xx > 549) & (xx < 600) & (yy > 700) & (yy < 790)); ears = ((xx > 295) & (xx < 371) & (yy > 90) & (yy < 201)) | ((xx < 86) & (yy > 330) & (yy < 446))
blue = (st(.02, .12, im[..., 2] - im[..., 0]) * eye)[..., None]; brown = lum[..., None] * np.array([.95, .55, .25]) * 1.05
out = np.where(keep[..., None], im, np.where(ears[..., None], im * .5 + coat * .5, coat)); out = np.where(eye[..., None], im * (1 - blue) + brown * blue, out)
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save('public/assets/models/pa/dog.webp', quality=88, method=6)
