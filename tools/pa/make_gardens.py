"""The shrubs and hedges in the yards of Port Angeles, as public/data-pa/garden.bin, which src/regions/pa/thicket.ts plants. Beside a street tools/regions/pa-yards.json
says which low things the lidar found are plants (read_yards.py, from photos). For the back yards a small model learns from those how plants look to the
lidar: laser pulses split among the leaves, nothing runs in a line. Tested on blocks it had not seen, three of four squares it calls plants are.
Run from the repo root after anything that moves streets, driveways or buildings, then read_brush.py. Needs scikit-learn and data/cache/pa-yards.npz (read_yards.py)."""
import collections, glob, json, sys
import cv2, numpy as np
from scipy import ndimage as ndi
from sklearn.ensemble import RandomForestClassifier
from make_trailers import SIZE as BIG
from read_yards import KINDS, OUT, Yards

SURE = .5


def pack(v, x0, z0):
    """Rows of squares: height and how many alike; a bare run takes a second byte for its length. The same as brush.bin."""
    out = bytearray(); q = v.ravel(); cut = np.flatnonzero(np.diff(q)) + 1; at = np.concatenate([[0], cut]); run = np.diff(np.concatenate([at, [q.size]]))
    for h, r in zip(q[at].tolist(), run.tolist()):
        m = 16 if h else 4096
        while r > 0: c = min(r, m); r -= c; c -= 1; out += bytes((h << 4 | c,)) if h else bytes((c >> 8, c & 255))
    return np.array([x0, z0, v.shape[1], v.shape[0]], '<i2').tobytes() + bytes(out)


def look(Y):
    """What the lidar saw in and round each low square."""
    d, o = Y.d, Y.occ; at = np.nonzero(o); F = []; f = lambda a: a.astype(np.float32); add = lambda a: F.append(f(a[at])); n = d['n']; cn, g = f(d['cn']), f(d['ground']); O = f(o)
    for k in (1, 3, 5, 9):
        b = (lambda a: ndi.uniform_filter(f(a), k)) if k > 1 else f; low = 1 / k / k; c = np.maximum(b(cn), low); m = b(d['sh']) / c; every = np.maximum(b(n.sum(2)), low)
        add(b(cn) / np.maximum(b(Y.all), .2)); add(b(cn)); add(b(O)); add(b(d['si']) / c); add(b(d['sr']) / c); add(m); add(np.sqrt(np.maximum(b(d['s2']) / c - m * m, 0))); add(b(n[..., 6])); add(b(g))
        for q in range(6): add(b(n[..., q]) / every)
    gy, gx = np.gradient(ndi.gaussian_filter(O, .8))
    for s in (1.5, 3): p, q, r = (ndi.gaussian_filter(a, s) for a in (gy * gy, gy * gx, gx * gx)); t = p + r; add(np.sqrt((p - r) ** 2 + 4 * q ** 2) / np.maximum(t, 1e-6)); add(t)      # how much it runs in a line
    lab, _ = ndi.label(o, np.ones((3, 3))); add(np.minimum(np.bincount(lab.ravel())[lab], 2000)); add(np.minimum(ndi.distance_transform_edt(~Y.no), 30)); return np.stack(F, 1)


def model(X, y): return RandomForestClassifier(150, min_samples_leaf=8, max_features=.3, class_weight='balanced_subsample', max_samples=.5, n_jobs=-1, random_state=1914).fit(X, y)


def main():
    Y = Yards(); at = np.stack(np.nonzero(Y.occ), 1); ix = np.full(Y.occ.shape, -1, np.int32); ix[tuple(at.T)] = np.arange(len(at)); X = look(Y); J = json.load(open(OUT, encoding='utf8')); K, L = [], []
    for k, n in enumerate(KINDS): q = np.array(J[n]).reshape(-1, 2); i = ix[q[:, 1] - Y.z0, q[:, 0] - Y.x0]; i = i[i >= 0]; K.append(i); L.append(np.full(len(i), k))
    K, L = np.concatenate(K), np.concatenate(L)
    if '--test' in sys.argv:
        fold = (at[K, 0] // 200 * 1000 + at[K, 1] // 200) * 7919 % 10007 % 5; P = np.zeros(len(K))
        for q in range(5): P[fold == q] = model(X[K[fold != q]], L[fold != q]).predict_proba(X[K[fold == q]])[:, 0]
        print(f'right of those called plants: {(L[P > SURE] == 0).mean():.2f}, plants found: {(P[L == 0] > SURE).mean():.2f}'); return
    p = model(X[K], L).predict_proba(X)[:, 0]; p[K] = L == 0; m = np.zeros(Y.occ.shape, np.float32); m[tuple(at.T)] = p
    crown = ndi.uniform_filter(Y.d['n'][..., 6].astype(np.float32), 3); under = (crown > .8 * ndi.uniform_filter(Y.d['cn'], 3)) | ((ndi.uniform_filter(Y.d['sh'], 3) > 2.4 * ndi.uniform_filter(Y.d['cn'], 3)) & (crown > .12 * ndi.uniform_filter(Y.d['cn'], 3)))      # the lowest boughs of a tree, not a tall hedge
    yes = (m > SURE) & ~under & ~Y.paved; yes = yes & (ndi.uniform_filter(yes.astype(np.float32), 3) > .3); yes |= ndi.binary_closing(yes, np.ones((3, 3))) & Y.occ & ~Y.paved
    things = np.zeros(Y.occ.shape, np.uint8); c1 = lambda x, z, r: cv2.circle(things, (int(x - Y.x0), int(z - Y.z0)), r, 1, -1)
    for f in glob.glob('public/data-pa/c/*.json'):
        c = json.load(open(f, encoding='utf8'))
        for q in c.get('p', []): c1(q[1], q[2], 1 if q[0] not in BIG else 4)
        for v in c.get('v', []): c1(v[0], v[1], 3)
        for w in c.get('w', []): cv2.polylines(things, [np.round(np.array(w['p']).reshape(-1, 2) - [Y.x0 + .5, Y.z0 + .5]).astype(np.int32)], False, 1, 3)
        for b in c.get('b', []):
            for e in b.get('en', []):
                for far, r in ((1.5, 1), (2, 2), (5, 2))[:3 if b['s'] == 'shed' else 1]: c1(e[0] + e[2] * far, e[1] + e[3] * far, r)      # room to drive out of a garage
    yes &= things == 0; lab, k = ndi.label(yes, np.ones((3, 3))); size = np.bincount(lab.ravel()); yes &= size[lab] >= 2
    top = ndi.gaussian_filter(np.where(yes, Y.h, 0), .7) / np.maximum(ndi.gaussian_filter(yes.astype(np.float32), .7), 1e-3) * 1.25; v = np.where(yes, np.clip(np.round(top * 4), 2, 14), 0).astype(np.uint8)
    b = pack(v, Y.x0, Y.z0); open('public/data-pa/garden.bin', 'wb').write(b); print('squares', int(yes.sum()), 'clumps', int((size[1:] >= 2).sum()), 'bytes', len(b), 'heights', np.percentile(v[v > 0], [5, 50, 95]) / 4, 'read from photos', len(K))


if __name__ == '__main__': main()
