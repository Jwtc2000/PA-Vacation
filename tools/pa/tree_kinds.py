"""Makes the evergreens of Port Angeles evergreens. The map's tool (tools/process.py) calls a tree a conifer by its height alone, so most firs and cedars in town
stood bare in winter. tools/regions/pa-trees.json says what winter street photos show for about 2,000 trees (tools/pa/read_trees.py). For the rest a small
model learns from those how evergreens look to the 2017 lidar: fewer pulses reach the ground, more stop high up. Tested on parts of town it had not seen, it
is right for five trees of six.
Run from the repo root after fill_woods.py. Reads data/cache/pa-brush.npz, which read_brush.py makes. Needs scikit-learn."""
import collections, glob, json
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
n = collections.Counter(); e = 0
for f, c in F.items():
    t = c.get('t', []); was = list(t)
    for q in range(0, len(t), 5):
        if t[q + 3] != 2: t[q + 3] = int(green[e])      # 2 is a cherry, by name
        n['evergreens' if t[q + 3] == 1 else 'bare in winter'] += 1; n['changed'] += t[q + 3] != was[q + 3]; e += 1
    if t != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks written'] += 1
print(dict(n), 'read from photos', len(at))
