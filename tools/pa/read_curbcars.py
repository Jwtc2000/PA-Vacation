"""Finds where cars stand along the curbs of Port Angeles in Mapillary street photos (CC BY-SA 4.0, credited in NOTICE.md). Only places are kept: no photo, no plate, no kind or colour of car.
The lower edge of each car's outline gives the ground under its near side. A stretch of curb counts as taken when at least half of the photos that pass it show a car there, so that moving cars drop out.
Run from the repository root with MAPILLARY_TOKEN set; about 25 minutes, or seconds once data/cache/pa-cars-seen.pkl exists. Writes tools/regions/pa-curb-cars.json, which park_cars.py puts on the map."""
import collections, concurrent.futures as cf, glob, json, math, os, pickle, sys
import numpy as np, cv2
from scipy.spatial import cKDTree
from shapely import STRtree
from shapely.geometry import LineString, Point
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw

SEEN, OUT = 'data/cache/pa-cars-seen.pkl', 'tools/regions/pa-curb-cars.json'; EYE, WIDE, TALL = 2.2, 2048, 1024
REACH = 13; KINDS = ('object--vehicle--car', 'object--vehicle--truck'); STREET = ('res', 'unc', 'ter', 'sec', 'pri')
NEAR, FAR, BIN, LONG = 1.6, 16, .5, 5.9      # metres: how close and how far a car is read, a step along the curb, what one parked car takes


def fetch():
    S = [i for i in rw.photos() if i['is_pano']]; C = np.array([rw.cam(i)[:2] for i in S]); T = cKDTree(C); used = np.zeros(len(S), bool); pick = []
    for k in range(len(S)):
        if not used[k]: pick.append(S[k]); used[T.query_ball_point(C[k], 3)] = True
    def one(i):
        try: d = rw.get(i['id'] + '/detections', fields='value,geometry', limit=1000).get('data', [])
        except Exception: return i, None
        return i, [(q['value'], [r.astype(np.float32) for r in rw.mvt(q['geometry']) if len(r) > 2]) for q in d if 'vehicle' in q['value']]
    with cf.ThreadPoolExecutor(24) as ex: out = list(ex.map(one, pick))
    os.makedirs('data/cache', exist_ok=True); pickle.dump(out, open(SEEN, 'wb')); return out


def feet(i, cars, at):
    """Ground points under the near sides of the cars in one photo."""
    a = np.zeros((TALL, WIDE), np.uint8)
    for v, R in cars:
        if v in KINDS and R: cv2.fillPoly(a, [np.round(r * [WIDE, TALL]).astype(np.int32) for r in R], 1)
    if not a.any(): return np.zeros((0, 2))
    a = a[:, ::4]; has = a.any(0); u = np.nonzero(has)[0]; v = TALL - 1 - a[::-1].argmax(0)[u]; c = rw.cam(i); A = rw.rot(i); g = c[2]
    p, t = (u * 4 + 2) / WIDE * 2 * math.pi - math.pi, ((v + 1) / TALL - .5) * math.pi; w = np.stack([np.sin(p) * np.cos(t), np.sin(t), np.cos(p) * np.cos(t)], 1) @ A
    x, z, y = w[:, 0] * math.cos(g) - w[:, 1] * math.sin(g), -(w[:, 0] * math.sin(g) + w[:, 1] * math.cos(g)), w[:, 2]; h = np.hypot(x, z); ok = y < -.12 * h; x, z, y, h = x[ok], z[ok], y[ok], h[ok]
    y0 = at(c[0], c[1]) + EYE; D = EYE * h / -y
    for _ in range(3): D = np.minimum(60, (y0 - .08 - np.array([at(c[0] + a / b * d, c[1] + e / b * d) for a, e, b, d in zip(x, z, h, D)])) * h / -y)
    ok = (D > NEAR) & (D < FAR); return np.stack([c[0] + x[ok] / h[ok] * D[ok], c[1] + z[ok] / h[ok] * D[ok]], 1)


def streets():
    R = {}
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        for r in json.load(open(f, encoding='utf8')).get('r', []):
            if r['c'] in STREET and len(r['p']) > 3: R.setdefault((r['c'], tuple(r['p'])), r)
    return [(r['c'], r['w'], LineString(list(zip(r['p'][::2], r['p'][1::2])))) for r in R.values()]


def main():
    got = pickle.load(open(SEEN, 'rb')) if os.path.exists(SEEN) else fetch(); got = [(i, d) for i, d in got if d is not None]; at = rw.terrain(); R = streets(); C = np.array([rw.cam(i)[:2] for i, _ in got]); T = STRtree([r[2] for r in R])
    pts = [feet(i, d, at) for i, d in got]; who = np.concatenate([np.full(len(p), k) for k, p in enumerate(pts)]); P = np.concatenate(pts); print(len(got), 'photos', len(P), 'points', flush=True)
    def lay(X):
        """The street each point is on, how far along it and how far right of its middle."""
        G = [Point(*p) for p in X]; j = T.nearest(G); L = np.array([r[2] for r in R], object)[j]; import shapely; s = shapely.line_locate_point(L, G); a, b = shapely.line_interpolate_point(L, np.maximum(s - .5, 0)), shapely.line_interpolate_point(L, np.minimum(s + .5, shapely.length(L)))
        a, b = shapely.get_coordinates(a), shapely.get_coordinates(b); d = b - a; d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; m = X - (a + b) / 2; return j, s, -m[:, 0] * d[:, 1] + m[:, 1] * d[:, 0]
    cj, cs, co = lay(C); pj, ps, po = lay(P); byc, byp = collections.defaultdict(list), collections.defaultdict(list)
    for k, j in enumerate(cj):
        if abs(co[k]) < R[j][1] / 2 + 1: byc[j].append(k)
    for k, j in enumerate(pj): byp[j].append(k)
    out, seen, n = [], [], collections.Counter()
    for j, ks in byc.items():
        c, w, l = R[j]; m = max(1, int(l.length / BIN)); views, close = np.zeros(m), lambda k: np.where(np.abs(mid - cs[k]) < REACH, 1 / (9 + (mid - cs[k]) ** 2), 0); ks = np.array(ks); q = np.array(byp.get(j, []), int); mid = (np.arange(m) + .5) * BIN; own = set(ks.tolist())
        for k in ks: views += close(k)
        seen.append([j, views]); n[c + ' km seen'] += (views > 0).sum() * BIN / 1000; n[c + ' km'] += l.length / 1000
        q = q[[who[k] in own for k in q]] if len(q) else q
        for side in (1, -1):
            o = po[q] * side; e = q[(o > w / 2 - 3.6) & (o < w / 2 + 1.2) & (np.abs(ps[q] - cs[who[q]]) < REACH)] if len(q) else q; 
            if not len(e): continue
            hit = np.zeros(m); b = np.clip((ps[e] / BIN).astype(int), 0, m - 1)
            for k in np.unique(who[e]):
                h = np.zeros(m, bool); h[b[who[e] == k]] = True; h |= np.roll(h, 1) & np.roll(h, -1); hit += h * close(k)
            on = (hit >= .5 * views) & (views > 0); on = np.convolve(on, [1, 1, 1], 'same') > 0; on = np.convolve(on, [1, 1, 1], 'same') > 2; k = 0
            while k < m:
                if not on[k]: k += 1; continue
                t = k
                while t < m and on[t]: t += 1
                long = (t - k) * BIN; g = e[(b >= k) & (b < t)]
                if long >= 2.6 and len(g) > 5:
                    near = np.percentile(po[g] * side, 25); u = max(1, round((long + .8) / LONG))
                    for i in range(u):
                        s = (k * BIN) + long * (i + .5) / u; a, z = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); d = math.hypot(z.x - a.x, z.y - a.y) or 1; dx, dz = (z.x - a.x) / d, (z.y - a.y) / d; y = side * (near + .95); f = l.interpolate(s); out.append([round(f.x - dz * y, 2), round(f.y + dx * y, 2), round(math.atan2(dx * side, dz * side), 2), round(near - w / 2, 2), j]); n[c + ' cars'] += 1
                k = t
    return out, seen, n, R, (P, who, C)


if __name__ == '__main__':
    out, seen, n, R, _ = main(); S = []
    for j, v in seen:      # which stretches of street the photos show
        on = np.concatenate([[0], v > 0, [0]]); d = np.diff(on.astype(int)); l = R[j][2]
        for a, b in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]): p, q = l.interpolate(a * BIN), l.interpolate(b * BIN); S.append([round(float(t), 1) for t in (p.x, p.y, q.x, q.y)])
    K = []
    for c in sorted([round(float(c[0]), 1), round(float(c[1]), 1), round(float(c[2]), 2)] for c in out):      # one car seen from two streets counts once
        if all(math.hypot(c[0] - k[0], c[1] - k[1]) > 3 for k in K): K.append(c)
    about = 'Where cars stood along the curbs of Port Angeles in February 2026, as measured in Mapillary street photos (CC BY-SA 4.0) by tools/pa/read_curbcars.py, in game metres. cars: x, z and the way traffic on that side runs. seen: both ends of each stretch of street the photos show.'
    rows = lambda L: ',\n'.join(json.dumps(q, separators=(',', ':')) for q in L); open(OUT, 'w', encoding='utf8').write('{"about": ' + json.dumps(about) + ',\n"cars": [\n' + rows(K) + '\n],\n"seen": [\n' + rows(sorted(S)) + '\n]}\n'); print(len(K), 'cars', {k: round(float(v), 1) for k, v in sorted(n.items())})
