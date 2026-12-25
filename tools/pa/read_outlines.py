"""Finds where the buildings of Port Angeles really stand: slides each outline over the roofs in the 2017 lidar until it covers them best (tools/regions/pa-outlines.json, for make_outlines.py).
A building the lidar shows badly, under trees or newer than 2017, goes as far as its neighbours do, since whole strips of the aerial photos lie off by the same amount.
Run from the repository root after lidar_grid.py; needs 4 GB of memory and a minute and a half, nearly all of it to tell roofs from trees the first time.   python tools/pa/read_outlines.py"""
import collections, glob, json, math, multiprocessing as mp, os, warnings
import cv2, numpy as np
from scipy import ndimage as ndi
from scipy.signal import fftconvolve
from shapely import affinity
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree
from lidar_grid import C, OUT, frame

X0, Z0, W, H = frame(); ROOF, FAR = 'data/cache/pa-roof.npy', 5.
# buildings with rooms, models or signs built to their walls in code: stores/plans.ts, trade/rooms.ts, wharf.ts, temple.ts, courthouse.ts, dealer.ts, motel canopies beside the street (pa-motels.json), places.ts, life/gather.ts, walls with a mural, and the inn photo_walls.py cuts in two
STAY = {357, 322, 302, 74, 22, 107, 1310, 1001, 1369, 498, 246, 72, 402, 1318, 332, 423, 327, 433, 101, 224, 49, 1275, 98, 942, 1051, 1152, 2048, 111, 228, 90228, 11490, 91490, 91491, 437, 90437, 418, 266, 71, 90071}
pairs = lambda p: list(zip(p[::2], p[1::2]))


def poly(b): return Polygon(pairs(b['p']), [pairs(h) for h in b.get('h', [])]).buffer(0)


def fill(m, P, x, z, s=1):
    for q in getattr(P, 'geoms', [P]):
        if q.geom_type == 'Polygon' and not q.is_empty: cv2.fillPoly(m, [np.round((np.array(r.coords) - [x, z]) / C * s - .5).astype(np.int32) for r in (q.exterior, *q.interiors)], 1)


def band(i0):
    """Which squares of 300 m of the map are roof: single echoes over two metres up that lie in a plane with those around them. Leaves are rough, roofs are not."""
    warnings.simplefilter('ignore'); a, b = max(0, i0 - 60), min(H, i0 + 660); o, g = (np.load(f'data/cache/grid/{k}.npy', mmap_mode='r')[a:b] for k in ('one', 'ground')); o = np.array(o); w = W // 3 * 3
    m = np.nanmin(np.nanmin(g[:len(g) // 3 * 3, :w].reshape(len(g) // 3, 3, -1, 3), 3), 1); m = m[tuple(ndi.distance_transform_edt(np.isnan(m), return_distances=False, return_indices=True))]; G = ndi.zoom(ndi.median_filter(m, 5), 3, order=0); G = np.pad(G, ((0, len(o) - len(G)), (0, W - G.shape[1])), mode='edge')
    h = o - G; v = np.isfinite(h) & (h > 1.9) & (h < 35); y = np.where(v, h, 0).astype(float); k = v.astype(float); r, u = np.arange(-2, 3.), np.ones(5); s = lambda q, i, j: ndi.correlate1d(ndi.correlate1d(q, i, 0, mode='constant'), j, 1, mode='constant')
    n = s(k, u, u); d = np.maximum(n, 1); sx, sy, sz = s(k, u, r), s(k, r, u), s(y, u, u); xx, yy, xy = s(k, u, r * r) - sx * sx / d, s(k, r * r, u) - sy * sy / d, s(k, r, r) - sx * sy / d; bx, by, bb = s(y, u, r) - sx * sz / d, s(y, r, u) - sy * sz / d, s(y * y, u, u) - sz * sz / d
    e = xx * yy - xy * xy + 1e-6; p, q = (bx * yy - by * xy) / e, (by * xx - bx * xy) / e; flat = (n >= 9) & (np.sqrt(np.maximum(bb - p * bx - q * by, 0) / d) < .13) & (np.hypot(p, q) / C < 1.6); mid = (sz - p * sx - q * sy) / d; ok = np.zeros_like(v)
    for i in range(-2, 3):
        for j in range(-2, 3): f = lambda t: np.roll(t, (i, j), (0, 1)); ok |= f(flat) & (np.abs(h - f(mid) - f(q) * i - f(p) * j) < .22)
    return i0, (ok & v)[i0 - a:i0 - a + min(600, H - i0)]


def roofs():
    if not os.path.exists(ROOF):
        os.makedirs('data/cache/grid', exist_ok=True); z = np.load(OUT)
        for k in ('one', 'ground'): np.save(f'data/cache/grid/{k}.npy', z[k])
        R = np.zeros((H, W), bool)
        with mp.Pool(4) as p:
            for i, r in p.imap_unordered(band, range(0, H, 600)): R[i:i + len(r)] = r
        np.save(ROOF, R)
    return np.load(ROOF, mmap_mode='r')


def slide(n):
    """How far outline n has to go east and south, and how well it covers the roof (both over either) before and after."""
    P = PP[n]; x0, z0, x1, z1 = P.buffer(FAR + 3).bounds; j0, i0, j1, i1 = int((x0 - X0) / C), int((z0 - Z0) / C), int((x1 - X0) / C) + 1, int((z1 - Z0) / C) + 1
    if i0 < 0 or j0 < 0 or i1 > H or j1 > W: return None
    r = ndi.binary_closing(np.pad(np.array(R[i0:i1, j0:j1]), 2), np.ones((3, 3)))[2:-2, 2:-2]; ox, oz = X0 + j0 * C, Z0 + i0 * C; o = np.zeros(r.shape, np.uint8)
    for t in T.query(P.buffer(FAR)):
        if t != n: fill(o, PP[t], ox, oz)
    r = np.kron(r & (o == 0), np.ones((2, 2))) > 0; m = np.zeros(r.shape, np.uint8); fill(m, P, ox, oz, 2); m = m > 0; A = m.sum(); k = int(FAR * 4) - 2
    if A < 20: return None
    c = fftconvolve(np.pad(r.astype(float), k), (m - .5 * (ndi.binary_dilation(m, iterations=6) & ~ndi.binary_dilation(m)))[::-1, ::-1], mode='valid'); y, x = np.mgrid[-k:k + 1, -k:k + 1] / 4; b = np.unravel_index((c - A * .004 * np.hypot(x, y)).argmax(), c.shape)
    def share(i, j): q = np.roll(m, (i, j), (0, 1)); s = r & ndi.binary_dilation(q, iterations=6); return float((q & s).sum() / max(1, (q | s).sum()))
    return float(x[b]), float(y[b]), share(0, 0), share(b[0] - k, b[1] - k)


def main():
    global R, PP, T
    R = roofs(); J = 'tools/regions/pa-outlines.json'; old = json.load(open(J, encoding='utf8')) if os.path.exists(J) else {'moved': {}}; B = {}
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        for b in json.load(open(f, encoding='utf8')).get('b', []): B.setdefault(b['i'], b)
    assert not any(abs(B[int(i)]['p'][0] - m[0] - m[2]) + abs(B[int(i)]['p'][1] - m[1] - m[3]) < .05 for i, m in old['moved'].items() if int(i) in B), 'the buildings have moved already: take main\'s chunks from before'
    ids = list(B); PP = [poly(B[i]) for i in ids]; T = STRtree(PP)
    with mp.Pool(4) as p: S = p.map(slide, range(len(ids)), chunksize=40)
    mid = [p.centroid for p in PP]; sure = [k for k, s in enumerate(S) if s and ids[k] < 1e6 and s[3] > .78 and PP[k].area > 60 and math.hypot(*s[:2]) < 3]; Q = STRtree([mid[k] for k in sure]); D = []
    def around(k):
        near = [sure[j] for j in Q.query(mid[k].buffer(90)) if sure[j] != k]; near = sorted(near, key=lambda j: mid[j].distance(mid[k]))[:9]; return np.median([S[j][:2] for j in near], 0) if len(near) > 3 else np.zeros(2)
    for k, s in enumerate(S):
        a = around(k) if ids[k] < 1e6 else np.zeros(2); d = a; fine = s and s[3] > .7 and PP[k].area > 25
        if fine and (np.hypot(*(np.array(s[:2]) - a)) < 1.1 or (s[3] > s[2] + .04 or math.hypot(*s[:2]) < .6) and s[3] > .78 and PP[k].area > 50): d = np.array(s[:2])
        elif ids[k] >= 1e6: d = np.zeros(2)
        D.append(np.zeros(2) if ids[k] in STAY else d)
    # houses that touch go together, and nothing goes where it would run into its neighbour more than it did
    up = list(range(len(ids)))
    def top(k):
        while up[k] != k: k = up[k]
        return k
    for a, b in T.query([p.buffer(.25) for p in PP], predicate='intersects').T:
        if a < b: up[top(b)] = top(a)
    G = collections.defaultdict(list)
    for k in range(len(ids)): G[top(k)].append(k)
    for g in G.values():
        w = np.array([PP[k].area * (.2 + (S[k][3] if S[k] else 0)) for k in g]); d = np.zeros(2) if any(ids[k] in STAY for k in g) else sum(D[k] * v for k, v in zip(g, w)) / w.sum()
        for k in g: D[k] = d
    root = [top(k) for k in range(len(ids))]
    for turn in range(6):
        N = [affinity.translate(p, *d) for p, d in zip(PP, D)]; t = STRtree(N); bad = set()
        for a, b in t.query(N, predicate='intersects').T:
            if a < b and root[a] != root[b] and N[a].intersection(N[b]).area > .05: bad |= {root[a], root[b]}
        if not bad: break
        for r in bad:
            e = np.zeros(2) if turn > 2 else around(max(G[r], key=lambda k: PP[k].area)) if turn < 1 else D[G[r][0]] * .5
            for k in G[r]: D[k] = np.zeros(2) if ids[k] in STAY else e
    moved = {ids[k]: [B[ids[k]]['p'][0], B[ids[k]]['p'][1], round(float(d[0]), 2), round(float(d[1]), 2)] for k, d in enumerate(D) if np.hypot(*d) >= .35}
    ok = [k for k, s in enumerate(S) if s and s[3] > .7 and PP[k].area > 40]; err = lambda k, d: math.hypot(S[k][0] - d[0], S[k][1] - d[1]); a, b = [err(k, (0, 0)) for k in ok], [err(k, D[k] if ids[k] in moved else (0, 0)) for k in ok]
    print(len(moved), 'of', len(ids), 'to move | of', len(ok), 'well seen, off by more than a metre', sum(v > 1 for v in a), 'before,', sum(v > 1 for v in b), 'after | half are within', np.median(a).round(2), 'before,', np.median(b).round(2), 'after | last round of bumps', len(bad))
    old.update(about='Port Angeles outlines measured against the 2017 lidar. moved, by building id: first corner before (x, z), then how far east and south the building goes, in metres.', moved=moved)
    # one building a line, so that a change shows
    open(J, 'w', encoding='utf8').write('{\n' + ',\n'.join(json.dumps(k) + ':' + ('{\n' + ',\n'.join(f'"{i}":' + json.dumps(v, separators=(',', ':')) for i, v in x.items()) + '}' if isinstance(x, dict) else json.dumps(x, separators=(',', ':'))) for k, x in old.items()) + '}\n')


if __name__ == '__main__': main()
