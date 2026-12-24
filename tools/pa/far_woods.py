"""Trees past the view distance, as public/data-pa/farwoods.bin, which src/regions/pa/farwoods.ts draws as flat shapes. Inside the map they are the map's own trees, 9 m and up. Around it,
out to 3 km, short rows of trees stand wherever the aerial photograph is dark green: that there is forest is real, the single trees are not. Run from the repo root after anything that
changes the trees (last of fill_woods.py, tree_kinds.py and clear_bridges.py). 6 bytes each: x and z in quarter metres, height in thirds of a metre, kind (0 fir, 1 broadleaf, 2 row of firs, 3 mixed row)."""
import glob, json, math
from random import Random
import cv2, numpy as np
from scipy import ndimage as ndi
D = 'public/data-pa/'; R = Random(5); W = json.load(open(D + 'world.json')); have = {tuple(c) for c in W['chunks']}; out = []; box = [1e9, 1e9, -1e9, -1e9]
for f in sorted(glob.glob(D + 'c/*.json')):
    t = json.load(open(f)).get('t') or []
    for i in range(0, len(t), 5):
        x, z, h, k = t[i:i + 4]; box = [min(box[0], x), min(box[1], z), max(box[2], x), max(box[3], z)]
        if h >= 9: out.append((x, z, min(h, 38 + max(0, h - 38) * .25), 0 if k == 1 else 1))
near = len(out); S = 25600; im = cv2.imread(D + 'photo_b.jpg')[:, :, ::-1]; n = im.shape[0]; lin = (cv2.GaussianBlur(im, (0, 0), 1.2) / 255.) ** 2.2; l = lin @ np.array([.3, .5, .2])
wood = ndi.binary_opening(((lin[:, :, 1] - lin[:, :, 0]) / np.maximum(lin[:, :, 1], .004) > .26) & (lin[:, :, 1] > lin[:, :, 2] * .82) & (l < .11), iterations=1)
o = W['outer']; H = np.fromfile(D + 'outer.bin', '<u2')[:o['w'] * o['h']].reshape(o['h'], o['w']) * o['hs'] + o['hmin']
def away(x, z): return math.hypot(max(box[0] - x, 0, x - box[2]), max(box[1] - z, 0, z - box[3]))
for step, a0, a1 in ((38, 0, 1200), (62, 1200, 3000)):
    for zi in np.arange(box[1] - a1, box[3] + a1, step):
        for xi in np.arange(box[0] - a1, box[2] + a1, step):
            x, z = xi + (R.random() - .5) * step * .8, zi + (R.random() - .5) * step * .8; a = away(x, z)
            if not a0 <= a < a1 and (a0 or a >= a1): continue
            if (math.floor(x / 128), math.floor(z / 128)) in have or not (-8100 < x < 8100 and -8100 < z < 8100): continue
            c, r = int((x / S + .5) * n), int((z / S + .5) * n); i, j = int((z - o['z0']) / o['cell']), int((x - o['x0']) / o['cell'])
            if not (0 <= i < o['h'] and 0 <= j < o['w']) or H[i, j] < 2.5 or not wood[r, c]: continue
            out.append((x, z, 19 + R.random() * 15, 2 if R.random() < .7 else 3))
A = np.zeros(len(out), dtype=[('p', '<i2', 2), ('h', 'u1'), ('k', 'u1')]); O = np.array(out); A['p'] = np.round(O[:, :2] * 4); A['h'] = np.round(O[:, 2] * 3).clip(1, 255); A['k'] = O[:, 3]
A.tofile(D + 'farwoods.bin'); print('trees of the map', near, 'rows around it', len(out) - near, 'bytes', A.nbytes)
