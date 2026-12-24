"""Finds the red and yellow painted curbs of Port Angeles in street photos. Along every curb line of the city (data/raw-pa/city.json) it lays the road beside the curb out flat, as seen
from above, in each 360-degree photo taken within 11 m, and looks for a band of paint that runs along it. No photo is kept.
Writes candidates as [colour, x, z, x, z, ...] with where to look; sort those by eye (parked cars, brick and dry grass fool it) before they go in tools/regions/pa-kerbs.json.
Run from the repository root with MAPILLARY_TOKEN set; about 5 minutes.   python tools/pa/read_kerbs.py found.json"""
import collections, concurrent.futures as cf, json, math, os, sys, urllib.request
import numpy as np, cv2
from shapely.geometry import LineString, Point
from shapely.ops import substring
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw

FIELDS = 'id,computed_geometry,computed_rotation,camera_type,camera_parameters,width,height,thumb_2048_url'; EYE = 2.25      # metres from the road up to the camera on the car's roof
ACROSS, ALONG = np.arange(-1.6, 1.61, .04), np.arange(-.45, .46, .09); TEST = {'r': (.13, .2), 'y': (.13, .33)}      # most grain, least colour


def curbs(edges):
    out = []
    for n, l in enumerate(edges):
        for q in range(int(l.length) + 1):
            a, b = l.interpolate(max(0, q - .5)), l.interpolate(min(l.length, q + .5)); d = math.hypot(b.x - a.x, b.y - a.y)
            if d > .2: p = l.interpolate(q); out.append((n, q, p.x, p.y, (b.x - a.x) / d, (b.y - a.y) / d))
    return np.array(out)


def coloured(im):
    f = im[..., ::-1].astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]; m = np.maximum(f.max(-1), 1)
    return {'r': (r - np.maximum(g, b) > .17 * m) & (np.abs(g - b) < .22 * m) & (r > 60), 'y': (np.minimum(r, g) - b > .33 * m) & (r >= g * 1.13) & (r - g < .42 * m) & (r > 70) & (g > .55 * r)}


def look(i, K, T):
    """For every metre of curb near one photo: how far off, and for each colour whether a clean band of it runs along the curb and where."""
    c = rw.cam(i); k = [q for q in T.query(Point(c[0], c[1]).buffer(11)) if 2.5 < math.hypot(K[q, 2] - c[0], K[q, 3] - c[1]) < 11]
    if not k: return []
    im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(i['thumb_2048_url'], timeout=60).read(), np.uint8), 1); H, W = im.shape[:2]; K = K[k]; al, ac = ALONG[None, :, None], ACROSS[None, None, :]; v = lambda n: K[:, n, None, None]
    X, Z = v(2) + v(4) * al - v(5) * ac, v(3) + v(5) * al + v(4) * ac; a, b, _ = rw.project(i, np.stack([X.ravel(), np.full(X.size, -EYE), Z.ravel()], 1), c, 0.); N = len(ACROSS)
    s = cv2.remap(im, ((a % 1) * W).reshape(-1, N).astype(np.float32), (b * H).reshape(-1, N).astype(np.float32), 1, borderMode=cv2.BORDER_WRAP).reshape(*X.shape, 3); hit = [{} for _ in k]
    for col, m in coloured(s).items():
        for j, row in enumerate(m.mean(1) > .6):
            e = np.flatnonzero(np.diff(np.r_[0, row.astype(int), 0])); band = max([(q - p, p) for p, q in zip(e[::2], e[1::2]) if 3 <= q - p <= 20 and p > 0 and q < N], default=None)
            if not band: continue
            w, p = band; z = s[j][:, p:p + w].astype(float); g = z.mean(-1); grain = np.abs(np.diff(g, axis=0)).mean() / max(20, g.mean()); q = z.reshape(-1, 3).mean(0); at = ACROSS[min(p + w // 2, N - 1)]
            if abs(at) < 1.3 and grain < TEST[col][0] and (q[2] - q[0]) / q[2] > TEST[col][1]: hit[j][col] = at
    return [(int(K[j, 0]), int(K[j, 1]), math.hypot(K[j, 2] - c[0], K[j, 3] - c[1]), hit[j]) for j in range(len(k))]


def main():
    E = [LineString(e['p']) for e in json.load(open('data/raw-pa/city.json', encoding='utf8'))['edge'] if e['t']['Type'] in ('Street', 'Alley') and len(e['p']) > 1]; K = curbs(E); T = STRtree([Point(a, b) for a, b in K[:, 2:4]]); cells, keep = set(), []
    for i in sorted((i for i in rw.photos() if i['is_pano']), key=lambda i: -i['captured_at']):      # one photo for every six metres, the newest
        x, z, _ = rw.cam(i); k = round(x / 6), round(z / 6)
        if k not in cells and len(T.query(Point(x, z).buffer(9))): cells.add(k); keep.append(i['id'])
    V = collections.defaultdict(list)
    def batch(ids): return [r for i in rw.get('', ids=','.join(ids), fields=FIELDS).values() for r in look(i, K, T)]
    with cf.ThreadPoolExecutor(14) as ex:
        for r in ex.map(batch, [keep[k:k + 20] for k in range(0, len(keep), 20)]):
            for e, s, d, h in r: V[e, s].append((d, h))
    out = []
    for e in sorted({k[0] for k in V}):
        S = sorted(s for q, s in V if q == e)
        for col in 'ry':
            yes = [s for s in S if sum((col in h) / max(3, d) for d, h in V[e, s]) >= .45 * sum(1 / max(3, d) for d, _ in V[e, s])]; run = []
            for s in yes + [1e9]:
                if run and s - run[-1] > 3:
                    at = [min(V[e, q], key=lambda t: t[0])[1].get(col) for q in run]; at = [a for a in at if a is not None]
                    if run[-1] - run[0] >= 2 and len(run) >= .7 * (run[-1] - run[0] + 1) and (len(at) < 3 or np.median(np.abs(np.diff(at))) < .17): out.append([col, *[round(c, 1) for p in substring(E[e], max(0, run[0] - .5), run[-1] + .5).simplify(.12).coords for c in p]])
                    run = []
                run.append(s)
    json.dump({'at': sorted(out)}, open(sys.argv[1], 'w', encoding='utf8')); print(len(keep), 'photos', len(out), 'painted curbs')


if __name__ == '__main__': main()
