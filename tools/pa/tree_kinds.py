"""Makes the evergreens of Port Angeles evergreens. The map's tool (tools/process.py) calls a tree a conifer by its height alone, so most firs and cedars in town
stood bare in winter. tools/regions/pa-trees.json says what winter street photos show for about 2,000 trees (tools/pa/read_trees.py). For the rest a small
model learns from those how evergreens look to the 2017 lidar: fewer pulses reach the ground, more stop high up. Tested on parts of town it had not seen, it
is right for five trees of six.
Those photos were only of trees over 6 m. The smaller ones of yards and streets have photos of their own, tools/regions/pa-small-trees.json (read_small_trees.py): two of three
are bare in winter and most of the green ones are round, not little firs (kind 3). Where no photo shows one, the lidar says a little and the rest is drawn by lot in those shares.
With --small only those change. Run from the repo root after fill_woods.py. Reads data/cache/pa-brush.npz, which read_brush.py makes. Needs scikit-learn."""
import collections, glob, json, sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from sklearn.ensemble import RandomForestClassifier

d = np.load('data/cache/pa-brush.npz'); N = d['n'].astype(float); G = d['ground'].astype(float); TOP = np.nan_to_num(d['top']); X0, Z0 = d['at']; H, W = TOP.shape; ALL = N.sum(2) + G


def look(T):
    """What the lidar saw round each tree: x, z, height, kind, crown radius."""
    i = np.clip(((T[:, 1] - Z0) / 2).astype(int), 0, H - 1); j = np.clip(((T[:, 0] - X0) / 2).astype(int), 0, W - 1); h = np.maximum(T[:, 2], 1); f = [T[:, 2]]
    for k in (1, 3, 5):
        at = lambda a: ndi.uniform_filter(a, k)[i, j]; n = np.maximum(at(ALL), .3); f += [at(G) / n, at(N[..., 5]) / n, at(N[..., :5].sum(2)) / n, at(ALL), at(TOP) / h]
    for s in (1, 2, 3): f.append(np.mean([TOP[np.clip(i + a * s, 0, H - 1), np.clip(j + b * s, 0, W - 1)] for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))], 0) / h)
    return np.column_stack(f)


F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}
T = np.array([c['t'][q:q + 5] for c in F.values() for q in range(0, len(c.get('t', [])), 5)], float); K = cKDTree(T[:, :2])
S = np.array(json.load(open('tools/regions/pa-trees.json', encoding='utf8'))['trees'], float); far, at = K.query(S[:, :2]); ok = far < .5; S, at = S[ok], at[ok]
m = RandomForestClassifier(400, min_samples_leaf=5, random_state=1914, n_jobs=-1).fit(look(T[at]), S[:, 2]); green = m.predict_proba(look(T))[:, 1] > .5; green[at] = S[:, 2] == 1
kind = green.astype(int); made = np.round(T[:, 4] * 100) % 10 == 1; small = np.flatnonzero((T[:, 2] <= 6) & ~made)      # a radius ending in 1: fill_woods.py's, in the woods
Q = np.array(json.load(open('tools/regions/pa-small-trees.json', encoding='utf8'))['trees'], float); far, j = cKDTree(T[small][:, :2]).query(Q[:, :2]); ok = far < .5; Q, j = Q[ok], small[j[ok]]
m = RandomForestClassifier(400, min_samples_leaf=12, random_state=1914, n_jobs=-1).fit(look(T[j]), Q[:, 2]); P = np.cumsum(m.predict_proba(look(T[small])), 1)
lot = np.abs(np.sin(T[small, 0] * 12.9898 + T[small, 1] * 78.233) * 43758.5453) % 1      # the same tree draws the same lot every time
kind[small] = m.classes_[np.minimum((lot[:, None] > P).sum(1), len(m.classes_) - 1)]; kind[j] = Q[:, 2]
if '--small' in sys.argv: was = T[:, 3].astype(int); was[small] = kind[small]; kind = was
n = collections.Counter(); e = 0
for f, c in F.items():
    t = c.get('t', []); was = list(t)
    for q in range(0, len(t), 5):
        if t[q + 3] != 2: t[q + 3] = int(kind[e])      # 2 is a cherry, by name
        n[('bare in winter', 'conifers', 'cherries', 'garden evergreens')[t[q + 3]]] += 1; n['changed'] += t[q + 3] != was[q + 3]; e += 1
    if t != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks written'] += 1
print(dict(n), 'read from photos', len(at) + len(j))
