"""Fills the gaps in Port Angeles' woods. The map has about one tree for every 200 square metres of forest, the tall ones; from the street you see sky
between them where the photos show a wall of alders and firs. The 2017 lidar says where the leaves are (over 4.5 m) and how high, so a thinner tree goes
wherever that canopy has no trunk near. Only within 45 m of a street, path or building: nobody sees the rest from inside.
Where a trunk stands inside the canopy is made up. It is a broadleaf or a conifer as most of its neighbours are.
Run from the repo root after make_drives.py, make_signs.py and make_boxes.py. It takes its own trees out first: their crown radius ends in a 1 in the
second decimal. Reads data/cache/pa-brush.npz, which read_brush.py makes."""
import collections, glob, json, math, os
from random import Random
import cv2, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

NEAR, GAP, STEP, CH = 45, 6.2, 2, 128
d = np.load('data/cache/pa-brush.npz'); N = d['n'].astype(np.float32); TOP = d['top']; X0, Z0 = (int(v) for v in d['at']); H, W = N.shape[:2]
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; n = collections.Counter(); old = []
mine = lambda r: round(r * 100) % 10 == 1
for c in F.values():
    t = c.get('t', []); k = [t[i:i + 5] for i in range(0, len(t), 5)]; own = [q for q in k if mine(q[4])]; n['taken out first'] += len(own); k = [q for q in k if not mine(q[4])]; old += k
    if own: c['t'] = [v for q in k for v in q]
old = np.array(old, float); box = lambda a, k=3: ndi.uniform_filter(a.astype(np.float32), k); at = lambda p: np.round(np.array(p, float).reshape(-1, 2) - [X0, Z0]).astype(np.int32)
stop, seen = np.zeros((H * STEP, W * STEP), np.uint8), np.ones((H * STEP, W * STEP), np.uint8); wall = stop.copy()
for c in F.values():
    for b in c.get('b', []): cv2.fillPoly(wall, [at(b['p'])], 1); cv2.fillPoly(seen, [at(b['p'])], 0)
    for a in c.get('a', []):
        if a['k'] not in 'GCUS' or a.get('dw'): cv2.fillPoly(stop, [at(a['p'])], 1)
    for r in c.get('r', []): cv2.polylines(stop, [at(r['p'])], False, 1, int(r['w'] + 4)); cv2.polylines(seen, [at(r['p'])], False, 0, 1)
    for p in c.get('p', []): cv2.circle(stop, tuple(int(v) for v in at(p[1:3])[0]), 2, 1, -1)
cv2.circle(wall, tuple(int(v) for v in at([-198.6, 263.6])[0]), 26, 1, -1)      # the courthouse is a model of its own, not one of the map's buildings
stop = cv2.dilate(stop, np.ones((3, 3), np.uint8)) | cv2.dilate(wall, np.ones((7, 7), np.uint8)); far = cv2.distanceTransform(seen, cv2.DIST_L2, 3)
high = box(N[:, :, 5]); all_ = box(N.sum(2) + d['ground']); roof = box(N[:, :, 5], 7) / np.maximum(box(N.sum(2) + d['ground'], 7), .5) > .985      # nothing gets through a roof the map lacks
can = ~roof & (high / np.maximum(all_, .5) > .25) & (high > 1) & (cv2.resize(wall.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) == 0)
wood = can & (box(can, 9) > .5); top = ndi.percentile_filter(TOP, 60, 3); K = cKDTree(old[:, :2]); R = Random(1914); grid = collections.defaultdict(list); new = []
I, J = np.nonzero(wood & (d['g'] > 1.2)); order = list(range(len(I))); R.shuffle(order)
gap = K.query(np.column_stack([J * 2. + 1 + X0, I * 2. + 1 + Z0]), distance_upper_bound=GAP * .75)[0] >= GAP * .75
for q in order:
    if not gap[q]: continue
    i, j = I[q], J[q]; x, z = X0 + (j + R.random()) * STEP, Z0 + (i + R.random()) * STEP; u, v = min(int(x - X0), W * STEP - 1), min(int(z - Z0), H * STEP - 1)
    if far[v, u] > NEAR or stop[v, u]: continue
    a, b = int(x // GAP), int(z // GAP)
    if any(math.hypot(x - s, z - t) < GAP for e in (a - 1, a, a + 1) for g in (b - 1, b, b + 1) for s, t in grid[e, g]): continue
    h = float(top[i, j]) * R.uniform(.86, 1)
    if h < 5: continue
    s, m = K.query((x, z), 5); kind = 1 if sum(old[e][3] == 1 for e in m) >= 3 else 0; grid[a, b].append((x, z)); r = math.floor(h * R.uniform(1.1, 1.7)) / 10
    new.append((round(x, 1), round(z, 1), round(min(h, 38), 1), kind, round(max(r, .8) + .01, 2)))
for q in new:
    f = f'public/data-pa/c/{math.floor(q[0] / CH)}_{math.floor(q[1] / CH)}.json'
    if f in F: F[f].setdefault('t', []).extend(q); n['trees added'] += 1; n['conifers' if q[3] else 'broadleaf trees'] += 1
for f, c in F.items():
    s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
    if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
print(dict(n), 'heights', np.percentile([q[2] for q in new], [5, 50, 95]))
