"""How wide the trees of Port Angeles really are. The map's tool guessed a crown from the height alone and made most trees about half as wide as street photos show them. The 2017 lidar knows how high
the leaves or twigs reach in every 2 m square: each square goes to the tree that is nearest for its height, and the squares of a tree give the width of its crown. Buildings are left out.
Run from the repo root after tree_kinds.py and before clear_bridges.py and far_woods.py. Reads data/cache/pa-brush.npz, which read_brush.py makes. Safe to repeat. Trees that fill_woods.py planted keep
the 1 in the second decimal of their width by which it knows them."""
import glob, json
import cv2, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
d = np.load('data/cache/pa-brush.npz'); TOP = np.nan_to_num(d['top']); X0, Z0 = d['at']; H, W = TOP.shape
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}
B = np.zeros((H * 4, W * 4), np.uint8)      # half-metre squares under a building
for c in F.values():
    for b in c.get('b', []): cv2.fillPoly(B, [np.round((np.array(b['p']).reshape(-1, 2) - [X0, Z0]) * 2).astype(np.int32)], 1)
TOP = np.where(cv2.resize(cv2.dilate(B, np.ones((3, 3), np.uint8)).astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) > .3, 0, TOP); room = ndi.distance_transform_edt(B == 0) / 2
T = np.array([c['t'][q:q + 5] for c in F.values() for q in range(0, len(c.get('t', [])), 5)], float); K = cKDTree(T[:, :2]); h = T[:, 2]
i, j = np.nonzero(TOP > 2.5); P = np.column_stack([X0 + j * 2 + 1, Z0 + i * 2 + 1]); D, A = K.query(P, k=6, distance_upper_bound=16); A = np.where(A < len(T), A, 0)
b = np.where(np.isfinite(D), D / np.maximum(h[A], 3) ** .6, 9e9).argmin(1); n = np.arange(len(P)); own, dist = A[n, b], D[n, b]; top = TOP[i, j]
ok = np.isfinite(dist) & (top > .3 * h[own]) & (top < 1.25 * h[own] + 2) & (dist < .55 * h[own] + 1.5); R = np.sqrt(np.bincount(own[ok], minlength=len(T)) * 4 / np.pi) - .6
low, high = np.where(T[:, 3] == 1, .17, .24) * h, np.where(T[:, 3] == 1, .30, .52) * h; typical = np.where(T[:, 3] == 1, .22, .34) * h   # firs taper: the squares measure their widest part
R = np.where(R < .1 * h, typical, R); R = np.clip(R, low, high); R = np.minimum(R, np.maximum(room[np.clip(((T[:, 1] - Z0) * 2).astype(int), 0, H * 4 - 1), np.clip(((T[:, 0] - X0) * 2).astype(int), 0, W * 4 - 1)] + 1, .16 * h)).clip(.8, 10.5)
e = done = 0
for f, c in F.items():
    t = c.get('t', []); was = list(t)
    for q in range(0, len(t), 5):
        if t[q + 3] != 2: t[q + 4] = round(round(float(R[e]), 1) + (.01 if round(t[q + 4] * 100) % 10 == 1 else 0), 2)
        e += 1
    if t != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); done += 1
for k, name in ((0, 'broadleaf'), (1, 'evergreen')): m = T[:, 3] == k; print(name, m.sum(), 'width for height was', np.median(T[m, 4] / h[m]).round(2), 'now', np.median(R[m] / h[m]).round(2))
print('chunks written', done)
