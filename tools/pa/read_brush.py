"""Where thick undergrowth stands in Port Angeles, and how high, from the 2017 USGS lidar: on brush the laser stops between knee and twice head height
instead of reaching the ground. Writes public/data-pa/brush.bin, which src/regions/pa/thicket.ts plants with brambles and bare shrubs.
Run from the repo root after anything that moves streets, driveways or buildings, so none grows in one, and run clear_bridges.py after it. The first run reads the lidar tiles from
NOAA's copy (about 2 minutes, needs laspy[lazrs]) and keeps a summary in data/cache/pa-brush.npz; later runs only need that."""
import collections, concurrent.futures as cf, glob, json, os, re, sys, time
import cv2, numpy as np
from scipy import ndimage as ndi
from read_yards import home_lots

R = json.load(open('tools/regions/pa.json')); CACHE = 'data/cache/pa-brush.npz'; STEP = 2
BANDS = [.3, .6, 1.2, 2, 3, 4.5, 99]      # metres above the ground
GREEN = .025
STEEP = 20      # degrees: nobody gardens a bank steeper than this


def read():
    import laspy, requests
    from laspy.copc import Bounds
    from pyproj import Transformer
    L = R['lidar']; ox, oz = R['origin']; T = Transformer.from_crs(4326, 32610, always_xy=True); P = [T.transform(*p) for p in R['play']['lonlat']]
    lo = lambda v, o: o + int((v - 60 - o) // 4 * 4); x0, y0 = lo(min(p[0] for p in P), ox), lo(min(p[1] for p in P), oz); x1, y1 = lo(max(p[0] for p in P) + 124, ox), lo(max(p[1] for p in P) + 124, oz)
    W, H = (x1 - x0) // STEP, (y1 - y0) // STEP; tiles = []
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
        if v[0] < x1 and v[1] > x0 and v[2] < y1 and v[3] > y0: tiles.append(n.strip())

    def get(n):
        for k in range(4):
            try:
                with laspy.CopcReader.open(L['base'] + n) as r: q = r.query(Bounds(mins=np.array([x0, y0]), maxs=np.array([x1, y1])))
                return [np.asarray(a) for a in (q.x, q.y, q.z, q.classification)]
            except Exception as e: err = e; time.sleep(3 * (k + 1))
        raise SystemExit(f'could not read {n}: {err}')      # a hole would leave a square of town without brush
    zs, ng, keep = np.zeros((H, W)), np.zeros((H, W), np.uint16), []
    with cf.ThreadPoolExecutor(6) as p:
        for x, y, z, c in p.map(get, tiles):
            u, v = (x - x0) / STEP, (y1 - y) / STEP; m = (u >= 0) & (u < W) & (v >= 0) & (v < H); u, v, z, c = u[m], v[m], z[m], c[m]
            g = c == 2; ix = (v[g].astype(int), u[g].astype(int)); np.add.at(zs, ix, z[g]); np.add.at(ng, ix, 1)
            k = ~np.isin(c, (2, 6, 7, 9, 18)); keep.append((v[k], u[k], z[k]))      # not ground, building, water or noise
    a, b = ndi.gaussian_filter(zs, .6), ndi.gaussian_filter(ng.astype(float), .6); bad = b < .3
    g = np.where(bad, 0, a / np.maximum(b, 1e-6))[tuple(ndi.distance_transform_edt(bad, return_distances=False, return_indices=True))]
    n, top = np.zeros((H, W, len(BANDS) - 1), np.uint16), np.zeros((H, W), np.float32)
    for v, u, z in keep:      # height over the sloping ground under each point, not over the lowest ground in its square
        h = z - ndi.map_coordinates(g, [v - .5, u - .5], order=1, mode='nearest'); ok = h < 60; np.maximum.at(top, (v[ok].astype(int), u[ok].astype(int)), h[ok]); q = np.digitize(h, BANDS) - 1; k = (q >= 0) & (q < n.shape[2]); np.add.at(n, (v[k].astype(int), u[k].astype(int), q[k]), 1)
    os.makedirs('data/cache', exist_ok=True); np.savez_compressed(CACHE, n=n, top=top, ground=ng, g=g.astype(np.float32), at=[x0 - ox, oz - y1])


if not os.path.exists(CACHE): read()
d = np.load(CACHE); n = d['n'].astype(np.float32); X0, Z0 = (int(v) for v in d['at']); H, W = n.shape[:2]
C = [json.load(open(f)) for f in sorted(glob.glob('public/data-pa/c/*.json'))]


def raster():
    """Everything brush may not stand on, in 1 m squares: walls and paving with a metre to spare, and all water."""
    m = np.zeros((H * STEP, W * STEP), np.uint8); at = lambda p: np.round(np.array(p, float).reshape(-1, 2) - [X0, Z0]).astype(np.int32)
    for c in C:
        for b in c.get('b', []): cv2.fillPoly(m, [at(b['p'])], 1)
    built = m.copy()
    for c in C:
        for a in c.get('a', []):
            if a['k'] not in 'WGCUS': cv2.fillPoly(m, [at(a['p'])], 1)
    yards = np.zeros_like(m)      # the shrubs of a home are make_gardens.py's
    for q in home_lots(built, at): cv2.fillPoly(yards, [q], 1)
    dz, dx = np.gradient(ndi.gaussian_filter(d['g'], 1), STEP); bank = np.hypot(dx, dz) > np.tan(np.radians(STEEP))      # many lots run on down the bluff or ravine behind the house, and that part is as wild as the rest of the slope
    yards[cv2.resize(bank.astype(np.uint8), yards.shape[::-1], interpolation=cv2.INTER_NEAREST) > 0] = 0
    m = cv2.dilate(m, np.ones((3, 3), np.uint8)) | yards
    for c in C:
        for r in c.get('r', []): cv2.polylines(m, [at(r['p'])], False, 1, int(r['w'] + 2.5))
        for p in c.get('p', []): cv2.circle(m, tuple(int(v) for v in at(p[1:3])[0]), 1, 1, -1)
    return m


stop = cv2.resize(raster().astype(np.float32), (W, H), interpolation=cv2.INTER_AREA); box = lambda a: ndi.uniform_filter(a, 3)
low = n[:, :, :5].sum(2); share = box(low) / np.maximum(box(low + d['ground']), .5)      # of the light that got below the trees, how much never reached the ground
a = cv2.imread('public/data-pa/photo_a.jpg').astype(np.float32); S = json.load(open('public/data-pa/photo.json'))[0]['s']; k = a.shape[0] / S
M = np.array([[STEP * k, 0, (X0 + STEP / 2 + S / 2) * k - .5], [0, STEP * k, (Z0 + STEP / 2 + S / 2) * k - .5]]); a = cv2.warpAffine(cv2.GaussianBlur(a, (5, 5), 0), M, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
green = (2 * a[:, :, 1] - a[:, :, 0] - a[:, :, 2]) / np.maximum(a.sum(2), 30) > GREEN      # log decks, moored boats, riprap and stacked lumber stop the laser too, but are not green from the air
yes = (share > .34) & (stop < .3) & (d['g'] > 1.6) & green; yes = ndi.binary_opening(yes, np.ones((2, 2)))
lab, k = ndi.label(yes, np.ones((3, 3))); size = ndi.sum(yes, lab, np.arange(k + 1)); yes &= size[lab] >= 24      # 100 square metres or more: a lone shrub is a garden's
pile = np.stack([ndi.uniform_filter(n[:, :, i], 3) for i in range(5)], 2); cum = np.cumsum(pile, 2) / np.maximum(pile.sum(2, keepdims=True), 1e-3); top = np.array([.6, 1.1, 1.8, 2.6, 3.4])[np.argmax(cum >= .7, 2)]
v = np.where(yes, np.clip(np.round(ndi.gaussian_filter(top, .8) * 4), 2, 15), 0).astype(np.uint8)      # height in 25 cm steps
for x, z, l in json.load(open('tools/regions/pa-shore-bare.json'))['rows']: v[(z - Z0) // STEP, (x - X0) // STEP:(x - X0 + l) // STEP] = 0
out = bytearray(); q = v.ravel(); cut = np.flatnonzero(np.diff(q)) + 1; at = np.concatenate([[0], cut]); run = np.diff(np.concatenate([at, [q.size]]))
for h, r in zip(q[at].tolist(), run.tolist()):      # rows of 2 m squares, packed: height and how many alike; a bare run takes a second byte for its length
    m = 16 if h else 4096
    while r > 0: c = min(r, m); r -= c; c -= 1; out += bytes((h << 4 | c,)) if h else bytes((c >> 8, c & 255))
open('public/data-pa/brush.bin', 'wb').write(np.array([X0, Z0, W, H], '<i2').tobytes() + bytes(out))
print('squares', int(yes.sum()), 'hectares', round(yes.sum() * STEP * STEP / 1e4), 'bytes', len(out) + 8, 'heights', np.percentile(v[v > 0], [5, 50, 95]) / 4)
