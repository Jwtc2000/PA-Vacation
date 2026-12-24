"""Finds the retaining walls of Port Angeles in the 2017 lidar survey (USGS 1 m elevation model): places where level ground steps up at least 1.1 m within 2 m, beside streets, lots and yards.
The 2 m ground grid of the game turns such a wall into a grass bank. Writes tools/regions/pa-retaining.json, which tools/pa/make_retaining.py puts on the map.
Street photos (Mapillary, looked at by eye) confirmed some of them and two that are no walls; one wall the survey blurs is added by hand from a photo.
Run from the repository root after the buildings and streets are in place; needs data/cache/USGS_1m_*.tif (tools/fetch_gis.py), numpy, scipy, opencv and tifffile; 20 s.   python tools/pa/read_retaining.py"""
import glob, json, logging, math, re
import cv2, numpy as np, tifffile
from scipy import ndimage as ndi

logging.disable(50)
OUT = 'public/data-pa/'; M = json.load(open(OUT + 'world.json', encoding='utf8')); OX, OY = M['origin']; X0, Z0, W, H = M['x0'], M['z0'], M['w'] * 2, M['h'] * 2
FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); LEAST = 8          # metres: the shortest wall kept
NOT = [(-204, -229, 30), (181, 103, 40), (-198, 265, 60), (2009, 706, 26), (133, 2550, 20)]          # low planters and a brushy bank by the photos; the courthouse lawn has its own wall (courtyard.ts); a round tank's footing; a steep bank in the woods
HAND = [dict(p=[-150.2, 80, -183.4, 59.4], up=4.2)]          # north side of the street at (-157, 78): concrete with a pipe railing, 3 to 4 m at its east end, running out uphill


def survey():
    A = np.full((H, W), np.nan, np.float32); left, top = OX + X0, OY - Z0
    for f in glob.glob('data/cache/USGS_1m_*.tif'):
        tx, ty = map(int, re.search(r'x(\d+)y(\d+)', f).groups()); t = tifffile.imread(f); L, T = tx * 10000 - 6, ty * 10000 + 6
        c0, c1, r0, r1 = max(left - L, 0), min(left + W - L, t.shape[1]), max(T - top, 0), min(T - top + H, t.shape[0])
        if c1 <= c0 or r1 <= r0: continue
        v = t[r0:r1, c0:c1].astype(np.float32); v[v < -1e4] = np.nan; d = A[r0 + top - T:r1 + top - T, c0 + L - left:c1 + L - left]; m = np.isnan(d); d[m] = v[m]
    A[np.isnan(A)] = M['lake']; return A


def path(P):
    """The longest way through a run of cells that touch, as an ordered line."""
    S = {tuple(p): i for i, p in enumerate(P)}; nb = [[S[q] for a in range(-2, 3) for b in range(-2, 3) if (a or b) and (q := (y + a, x + b)) in S] for y, x in P]
    def far(s):
        D, back, todo = {s: 0}, {}, [s]
        for u in todo:
            for v in nb[u]:
                if v not in D: D[v] = D[u] + 1; back[v] = u; todo.append(v)
        return todo[-1], back
    a, _ = far(0); b, back = far(a); r = [b]
    while r[-1] != a: r.append(back[r[-1]])
    return P[r]


A = survey(); G = ndi.gaussian_filter(A, .8); gz, gx = np.gradient(G); m = np.hypot(gx, gz); jj, ii = np.argwhere(m > .45).T; ux, uz = gx[jj, ii] / m[jj, ii], gz[jj, ii] / m[jj, ii]
s = lambda d, g=A: ndi.map_coordinates(g, [jj + uz * d, ii + ux * d], order=1); z = {d: s(d) for d in (-6, -3, -2, -1, 1, 2, 3, 6)}
rise = z[2] - z[-2]; sharp = (z[1] - z[-1]) / np.maximum(rise, .1)
B, S = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8); px = lambda p: np.round((np.array(p).reshape(-1, 2) - [X0, Z0] - .5) * 16).astype(np.int32)
for f in glob.glob(OUT + 'c/*.json'):
    c = json.load(open(f, encoding='utf8'))
    for b in c.get('b', []): cv2.fillPoly(B, [px(b['p'])], 1, 8, 4)
    for r in c.get('r', []):
        if r['c'] not in FOOT: cv2.polylines(S, [px(r['p'])], False, 1, max(1, round(r['w'])), 8, 4)
    for a in c.get('a', []):
        if a['k'] in 'PA': cv2.fillPoly(S, [px(a['p'])], 1, 8, 4)
off, near = ndi.distance_transform_edt(B == 0), ndi.distance_transform_edt(S == 0)
ok = (m[jj, ii] >= s(1, m)) & (m[jj, ii] >= s(-1, m)) & (rise > 1.1) & (np.abs(z[6] - z[3]) < 1.05) & (np.abs(z[-3] - z[-6]) < 1.05) & (sharp > .62) & (off[jj, ii] > 1.6) & (near[jj, ii] < 25) & (A[jj, ii] > 3.2)
C, seed = np.zeros((H, W), bool), np.zeros((H, W), bool); C[jj[ok], ii[ok]] = 1; q = ok & (sharp > .76); seed[jj[q], ii[q]] = 1          # a run needs some cells as sharp as only a wall is
lab, n = ndi.label(ndi.binary_dilation(C, np.ones((3, 3)))); res = []
for k, sl in enumerate(ndi.find_objects(lab), 1):
    P = np.argwhere((lab[sl] == k) & C[sl]); sharpest = int(((lab[sl] == k) & seed[sl]).sum())
    if sharpest < max(3, .2 * len(P)): continue
    while len(P) >= LEAST:
        r = path(P); P = P[[np.abs(r - p).max(1).min() > 2 for p in P]] if len(P) > len(r) else P[:0]
        q = np.column_stack([r[:, 1] + sl[1].start + X0 + .5, r[:, 0] + sl[0].start + Z0 + .5]); q = np.column_stack([ndi.gaussian_filter1d(q[:, i], 1.2, mode='nearest') for i in (0, 1)])
        if np.hypot(*np.diff(q, axis=0).T).sum() < LEAST or any(np.hypot(*(q.mean(0) - [x, y])) < d for x, y, d in NOT): continue
        l = cv2.approxPolyDP(q.astype(np.float32)[:, None], .5, False)[:, 0]; res.append(dict(p=[round(float(v), 1) for v in l.ravel()]))
at = lambda x, y: float(ndi.map_coordinates(A, [[y - Z0 - .5], [x - X0 - .5]], order=1)[0])
for w in (walls := res + [dict(h) for h in HAND]):          # points every 4 m at most, the high side to the right as one walks along: x, z, the survey's rise from foot to top
    p = np.array(w['p'], float).reshape(-1, 2); up = w.pop('up', 2)
    d = p[-1] - p[0]; v = sum(at(*(a + (b - a) / 2 + np.array([-(b - a)[1], (b - a)[0]]) / math.dist(a, b) * 2)) - at(*(a + (b - a) / 2 - np.array([-(b - a)[1], (b - a)[0]]) / math.dist(a, b) * 2)) for a, b in zip(p, p[1:]))
    if v < 0: p = p[::-1]
    P = [p[0]]
    for a, b in zip(p, p[1:]): k = math.ceil(math.dist(a, b) / 4); P += [a + (b - a) * i / k for i in range(1, k + 1)]
    o = []
    for i, a in enumerate(P):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.hypot(*t); e = np.array([-t[1], t[0]]); o += [round(float(a[0]), 1), round(float(a[1]), 1), round(at(*(a - e * (2 if up == 2 else .8))), 2), round(at(*(a + e * up)), 2)]
    w['p'] = o
def follows(a, b): p, q = a['p'][-4:], b['p'][:4]; return math.dist(p[:2], q[:2]) < 5 and abs(p[2] - q[2]) < .6 and abs(p[3] - q[3]) < .6


while (j := next(((a, b) for a in walls for b in walls if a is not b and follows(a, b)), None)): a, b = j; a['p'] += b['p']; walls = [w for w in walls if w is not b]          # one wall, broken at a corner
walls.sort(key=lambda w: w['p'][:2]); L = sum(math.dist(w['p'][i:i + 2], w['p'][i + 4:i + 6]) for w in walls for i in range(0, len(w['p']) - 4, 4))
open('tools/regions/pa-retaining.json', 'w', encoding='utf8').write('{"source": "USGS 1 m elevation model, WA_Olympic_Peninsula_C3_2017 (public domain)", "walls": [\n' + ',\n'.join(json.dumps(w) for w in walls) + '\n]}\n')
print(len(walls), 'walls,', round(L), 'm')
