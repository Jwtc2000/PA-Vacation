"""What stands knee to head high in the yards of Port Angeles: shrubs, fences or parked cars. The 2017 USGS lidar shows where something stands, in 1 m squares, and
street photos show what it is: Mapillary outlines plants, fences, vehicles and so on in every photo, and this looks up which outline each square falls in,
for squares within 16 m of a 360-degree photo with nothing in front of them. Several photos vote. No photo is kept.
Writes tools/regions/pa-yards.json, which make_gardens.py learns from. Run from the repository root with MAPILLARY_TOKEN set; about 6 minutes, and 3 more the first
time to read the lidar (needs laspy[lazrs] and 9 GB of memory). Needs data/raw-pa/parcels.json (fetch_parcels.py).   python tools/pa/read_yards.py"""
import concurrent.futures as cf, glob, json, os, re, sys, time
import cv2, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw

CACHE, OUT = 'data/cache/pa-yards.npz', 'tools/regions/pa-yards.json'; KINDS = ['plants', 'fence', 'vehicle', 'none of these']
BANDS = [.35, .7, 1.1, 1.6, 2.2, 3, 4.5, 99]      # metres above the ground
LOW, HIGH, WIDE, TALL, EYE = 380, 800, 2048, 1024, 2.2      # the part of each panorama that is looked at
SEEN = [('nature--vegetation', 0), ('construction--barrier--fence', 1), ('construction--barrier--wall', 1), ('object--vehicle', 2), ('construction--structure--building', 3), ('nature--terrain', 3), ('nature--sky', 3), ('construction--flat', 3), ('construction--barrier--curb', 3), ('object--trash-can', 3), ('void--ground', 3), ('object--support', 9), ('void--ego-vehicle', 9)]


def lidar():
    import laspy, requests
    from laspy.copc import Bounds
    from pyproj import Transformer
    R = json.load(open('tools/regions/pa.json')); L = R['lidar']; ox, oz = R['origin']; T = Transformer.from_crs(4326, 32610, always_xy=True); P = [T.transform(*p) for p in R['play']['lonlat']]
    lo = lambda v, o: o + int((v - 60 - o) // 4 * 4); x0, y0 = lo(min(p[0] for p in P), ox), lo(min(p[1] for p in P), oz); x1, y1 = lo(max(p[0] for p in P) + 124, ox), lo(max(p[1] for p in P) + 124, oz)
    W, H = x1 - x0, y1 - y0; tiles = []
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
        if v[0] < x1 and v[1] > x0 and v[2] < y1 and v[3] > y0: tiles.append(n.strip())
    zs, ng, keep = np.zeros((H, W)), np.zeros((H, W), np.uint16), []
    for name in tiles:
        for k in range(4):
            try:
                with laspy.CopcReader.open(L['base'] + name) as r: q = r.query(Bounds(mins=np.array([x0, y0]), maxs=np.array([x1, y1])))
                break
            except Exception as e: err = e; time.sleep(3 * (k + 1))
        else: raise SystemExit(f'could not read {name}: {err}')
        u, v, z, c, I, N = ((np.asarray(q.x) - x0).astype(np.float32), (y1 - np.asarray(q.y)).astype(np.float32), np.asarray(q.z, np.float32), np.asarray(q.classification, np.uint8), np.asarray(q.intensity, np.uint16), np.asarray(q.number_of_returns, np.uint8))
        m = (u >= 0) & (u < W) & (v >= 0) & (v < H); u, v, z, c, I, N = (a[m] for a in (u, v, z, c, I, N)); g = c == 2; ix = (v[g].astype(int), u[g].astype(int)); np.add.at(zs, ix, z[g]); np.add.at(ng, ix, 1)
        k = ~np.isin(c, (2, 6, 7, 9, 18)); keep.append((v[k], u[k], z[k], I[k], N[k]))      # not ground, building, water or noise
    a, b = ndi.gaussian_filter(zs, .6), ndi.gaussian_filter(ng.astype(float), .6); bad = b < .3; g = np.where(bad, 0, a / np.maximum(b, 1e-6))[tuple(ndi.distance_transform_edt(bad, return_distances=False, return_indices=True))]
    n = np.zeros((H, W, 7), np.uint8); S = {k: np.zeros(H * W, np.float32) for k in ('si', 'sr', 'sh', 's2', 'cn')}
    for v, u, z, I, N in keep:
        h = z - ndi.map_coordinates(g, [v - .5, u - .5], order=1, mode='nearest'); q = np.digitize(h, BANDS) - 1; j = v.astype(int) * W + u.astype(int); k = (q >= 0) & (q < 7)
        n = np.minimum(255, n + np.bincount(j[k] * 7 + q[k], minlength=n.size).reshape(n.shape)).astype(np.uint8); k = (h > .35) & (h < 4.5)
        for a, val in (('si', I[k].astype(float)), ('sr', N[k] > 1), ('sh', h[k]), ('s2', h[k] ** 2), ('cn', np.ones(k.sum()))): S[a] += np.bincount(j[k], val, minlength=H * W).astype(np.float32)
    os.makedirs('data/cache', exist_ok=True); np.savez_compressed(CACHE, n=n, ground=np.minimum(255, ng).astype(np.uint8), at=[x0 - ox, oz - y1], **{k: a.reshape(H, W) for k, a in S.items()})


def home_lots(house, at):
    """Lots of homes with a house on them, not farms and woods, as pixel outlines. `house` is a mask of buildings."""
    for q in json.load(open('data/raw-pa/parcels.json')):
        if not 11 <= (q['u'] or 0) <= 19 or Polygon(q['r'][0]).area >= 2500: continue
        p = at(q['r'][0]); x, y, w, h = cv2.boundingRect(p); m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [p - [x, y]], 1)
        if x >= 0 and y >= 0 and x + w <= house.shape[1] and y + h <= house.shape[0] and (m & house[y:y + h, x:x + w]).sum() > 40: yield p


class Yards:
    """`occ`: squares in the yard of a home where something low stands, clear of houses, streets, driveways and car parks."""
    def __init__(self):
        if not os.path.exists(CACHE): lidar()
        d = self.d = dict(np.load(CACHE)); self.x0, self.z0 = (int(v) for v in d['at']); self.H, self.W = d['cn'].shape; box = lambda a: ndi.uniform_filter(a.astype(np.float32), 3)
        C = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))]; at = lambda p: np.round(np.array(p, float).reshape(-1, 2) - [self.x0 + .5, self.z0 + .5]).astype(np.int32); Z = lambda: np.zeros((self.H, self.W), np.uint8)
        lot, self.house, no, paved = Z(), Z(), Z(), Z()
        for c in C:
            for b in c.get('b', []): cv2.fillPoly(self.house, [at(b['p'])], 1)
            for r in c.get('r', []): cv2.polylines(no, [at(r['p'])], False, 1, max(1, int(r['w'] + 1)))
            for a in c.get('a', []):
                if a.get('dw') or a['k'] in 'AP': cv2.fillPoly(paved, [at(a['p'])], 1)
        for q in home_lots(self.house, at): cv2.fillPoly(lot, [q], 1)
        self.lot, self.no = lot, (no | cv2.dilate(self.house, np.ones((3, 3), np.uint8))) > 0; self.paved = cv2.dilate(paved, np.ones((3, 3), np.uint8)) > 0
        cn, g = d['cn'], d['ground'].astype(np.float32); self.all = cn + g; share = box(cn) / np.maximum(box(self.all), .3)
        occ = (cn >= 2) & (cn / np.maximum(self.all, 1) > .45) & (share > .3) & (cv2.dilate(lot, np.ones((5, 5), np.uint8)) > 0) & ~self.no
        occ = ndi.binary_closing(occ, np.ones((2, 2))) & ~self.no; lab, k = ndi.label(occ, np.ones((3, 3))); self.occ = occ & (np.bincount(lab.ravel())[lab] >= 3); self.h = d['sh'] / np.maximum(cn, 1)


def outlines(i):
    """What each pixel of a photo shows, as a number from SEEN, or 9."""
    try: d = rw.get(i['id'] + '/detections', fields='value,geometry', limit=1000).get('data', [])
    except Exception: return None
    L = [(next((k for n, k in SEEN if q['value'].startswith(n)), 9), [np.round(r * [WIDE, TALL]).astype(np.int32) for r in rw.mvt(q['geometry']) if len(r) > 2]) for q in d if q['value'] != 'void--unlabeled']; a = np.full((TALL, WIDE), 9, np.uint8)
    for k, R in sorted(L, key=lambda q: -sum(cv2.contourArea(r) for r in q[1])):
        if R: cv2.fillPoly(a, R, k)
    return a[LOW:HIGH]


def main():
    Y = Yards(); at = rw.terrain(); S = [i for i in rw.photos() if i['is_pano']]; C = np.array([rw.cam(i)[:2] for i in S]); K = cKDTree(C); used = np.zeros(len(S), bool); pick = []
    for k in range(len(S)):
        if not used[k]: pick.append(S[k]); used[K.query_ball_point(C[k], 5)] = True
    O = np.stack(np.nonzero(Y.occ), 1); ix = np.full(Y.occ.shape, -1, np.int32); ix[tuple(O.T)] = np.arange(len(O)); V = np.zeros((len(O), 4), np.float32); big = np.where(Y.occ, Y.h * 1.25, 0); print(len(O), 'squares,', len(pick), 'photos', flush=True)
    def look(i):
        c = rw.cam(i); a, b = c[0] - Y.x0, c[1] - Y.z0; q, p = int(b), int(a)
        if not (20 < q < Y.H - 20 and 20 < p < Y.W - 20): return None
        k = ix[q - 16:q + 17, p - 16:p + 17]; k = k[k >= 0]; y, x = O[k].T; D = np.hypot(x + .5 - a, y + .5 - b); ok = (D > 3.5) & (D < 16); k, x, y, D = k[ok], x[ok], y[ok], D[ok]
        if not len(k): return None
        s = np.linspace(.15, 1, 24)[None] * (1 - 1.3 / D)[:, None]; r, t = (b + (y + .5 - b)[:, None] * s).astype(int), (a + (x + .5 - a)[:, None] * s).astype(int)
        ok = ~((Y.house[r, t] > 0).any(1) | (big[r, t] > Y.h[y, x][:, None] * .8 + .25).any(1)); k, x, y, D = k[ok], x[ok], y[ok], D[ok]
        if not len(k): return None
        im = outlines(i); G = np.array([at(Y.x0 + u + .5, Y.z0 + v + .5) for u, v in zip(x, y)]); out = []
        if im is None: return None
        for f in (.55, .95):
            u, v, _ = rw.project(i, np.stack([Y.x0 + x + .5, G + Y.h[y, x] * f, Y.z0 + y + .5], 1), c, at(c[0], c[1]) + EYE); u = ((u % 1) * WIDE).astype(int) % WIDE; v = (v * TALL).astype(int) - LOW; ok = (v >= 0) & (v < HIGH - LOW); l = im[np.clip(v, 0, HIGH - LOW - 1), u]; ok &= l < 4; out.append((k[ok], l[ok], 1 / np.maximum(D[ok], 5)))
        return out
    with cf.ThreadPoolExecutor(12) as ex:
        for r in ex.map(look, pick):
            for k, l, w in r or []: np.add.at(V, (k, l), w)
    s = V.sum(1); ok = (s > .2) & (V.max(1) > .6 * s); L = V.argmax(1); about = 'What stands in squares of 1 m in the yards of Port Angeles, by the outlines Mapillary draws in its street photos (CC BY-SA 4.0). Made by tools/pa/read_yards.py. Each list is x and z of the north-west corner of a square, game metres, in turn.'
    json.dump({'about': about, **{n: [int(v) for q in O[ok & (L == k)][:, ::-1] + [Y.x0, Y.z0] for v in q] for k, n in enumerate(KINDS)}}, open(OUT, 'w', encoding='utf8'), separators=(',', ':')); print({n: int((ok & (L == k)).sum()) for k, n in enumerate(KINDS)})


if __name__ == '__main__': main()
