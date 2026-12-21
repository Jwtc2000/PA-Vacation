"""Builds what lies past a region's detailed map, for regions that have no hand-made city ring: coarse ground around the map (outer.bin), relief out to the horizon (far.bin, far.json) and aerial photographs for the distance (photo_*.jpg). The campus uses fetch_outer.py, make_outer.py and make_far.py instead.
Elevation is AWS terrarium tiles, photographs are USGS National Map imagery (public domain).
Usage, from the project folder: REGION=pa python tools/make_surround.py <cache> [outer]
With `outer` only the coarse ground (outer.bin) and its map sheet (map_city.jpg) are made again, for a new surround box."""
import sys, os, json, math, time, numpy as np, cv2, requests
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
from region import R as REGION, OX, OY
from fetch_checks import holes

C = sys.argv[1]; O = REGION['out']; os.makedirs(C, exist_ok=True); S = REGION['surround']
s = requests.Session(); s.headers['User-Agent'] = 'uw-sim-data-fetch/0.1'
inv = Transformer.from_crs(32610, 4326, always_xy=True); fwd = Transformer.from_crs(4326, 32610, always_xy=True)
URL = {'dem': 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 'img': 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'}


def get(kind, z, x, y):
    f = f'{C}/{kind}_{z}_{x}_{y}.' + ('png' if kind == 'dem' else 'jpg')
    if os.path.exists(f): return f
    for k in range(5):
        try:
            r = s.get(URL[kind].format(z=z, x=x, y=y), timeout=60)
            if r.status_code == 404: return None
            if r.ok and r.content: open(f + '.tmp', 'wb').write(r.content); os.replace(f + '.tmp', f); return f
        except Exception: pass
        time.sleep(3 * (k + 1))
    print('failed', kind, z, x, y, flush=True); return False


def mosaic(kind, z, X, Z):
    """Map tiles resampled at local metres: heights for dem, colours for img."""
    out = None; n = 2 ** z * 256
    for i in range(0, X.shape[0], 512):
        lo, la = inv.transform(X[i:i + 512] + OX, OY - Z[i:i + 512]); px = (lo + 180) / 360 * n - .5; q = np.sin(np.radians(la)); py = (.5 - np.log((1 + q) / (1 - q)) / (4 * np.pi)) * n - .5
        a, b, c, d = int(px.min() // 256), int(px.max() // 256) + 1, int(py.min() // 256), int(py.max() // 256) + 1; m = np.zeros(((d - c + 1) * 256, (b - a + 1) * 256, 3), np.uint8)
        T = [(tx, ty) for ty in range(c, d + 1) for tx in range(a, b + 1)]
        with ThreadPoolExecutor(8) as p: F = list(p.map(lambda t: get(kind, z, *t), T))
        bad = []   # None from get() is a tile that does not exist (404); False, or a file that will not open, failed
        for (tx, ty), f in zip(T, F):
            im = cv2.imread(f, cv2.IMREAD_COLOR) if f else None
            if f is False or (f and im is None): bad.append(f'{z}/{tx}/{ty}')
            if im is not None: m[(ty - c) * 256:(ty - c + 1) * 256, (tx - a) * 256:(tx - a + 1) * 256] = im
        holes(f'{kind} tiles', bad)
        if kind == 'dem': m = m[:, :, 2].astype(np.float32) * 256 + m[:, :, 1] + m[:, :, 0].astype(np.float32) / 256 - 32768
        r = cv2.remap(m, (px - a * 256).astype(np.float32), (py - c * 256).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if out is None: out = np.zeros(X.shape + r.shape[2:], r.dtype)
        out[i:i + 512] = r
    return out


def points(kind, z, x, zz):
    """mosaic() for a plain list of points, in rows short enough for the resampler."""
    n = len(x); k = -n % 1024; q = lambda v: np.concatenate([v, np.full(k, v[0])]).reshape(-1, 1024)
    return mosaic(kind, z, q(x), q(zz)).ravel()[:n]


M = json.load(open(f'{O}/world.json', encoding='utf8')); LAKE = M['lake']; ALL = sys.argv[2:] != ['outer']
px_, py_ = fwd.transform(*S['peak']); cx, cz = px_ - OX, OY - py_
# 1. relief in rings around the origin, finer near the middle, and a finer square over the region's mountain
A = 900; rad = np.concatenate([np.linspace(0, 2400, 25), np.geomspace(2500, 170000, 120)]); ang = np.arange(A) / A * 2 * np.pi; RR, TT = np.meshgrid(rad, ang, indexing='ij'); X, Z = np.sin(TT) * RR, np.cos(TT) * RR; H = np.zeros(X.shape, np.float32)
for lo, hi, z in ((0, 15000, 12), (15000, 45000, 10), (45000, 2e5, 8)) if ALL else (): m = (RR >= lo) & (RR < hi); H[m] = points('dem', z, X[m], Z[m])
N = 230; g = (np.arange(N) / (N - 1) - .5) * 30000; GX, GZ = np.meshgrid(cx + g, cz + g)
if ALL: RH = mosaic('dem', 11, GX, GZ); print('peak', RH.max(), 'm,', round(math.hypot(cx, cz) / 1000, 1), 'km away', flush=True)
if ALL: np.concatenate([H.ravel(), RH.ravel()]).clip(-5, 4500).__mul__(8).astype('<i2').tofile(f'{O}/far.bin')
if ALL: json.dump({'A': A, 'rad': [round(float(r), 1) for r in rad], 'rn': {'x': round(cx, 1), 'z': round(cz, 1), 'n': N, 's': 30000}, 'roads': []}, open(f'{O}/far.json', 'w'), separators=(',', ':'))
# 2. coarse ground around the map; open water sits a little under the water level
x0, z0, x1, z1 = S['box']; CELL = 8; W, Hh = (x1 - x0) // CELL, (z1 - z0) // CELL; GX, GZ = np.meshgrid(x0 + (np.arange(W) + .5) * CELL, z0 + (np.arange(Hh) + .5) * CELL); h = mosaic('dem', 14, GX, GZ); h = np.where(h < .4, LAKE - 2, np.maximum(h, LAKE + .3))
# heights are stored as hmin + hs * 0..65535: hs .02 tops out at 1,305 m, so a box over the mountains gives a larger hs
hmin, hs = -5., S.get('hs', .02); np.round((h - hmin) / hs).clip(0, 65535).astype('<u2').tofile(f'{O}/outer.bin')
M['outer'] = dict(x0=x0, z0=z0, w=W, h=Hh, cell=CELL, hmin=hmin, hs=hs); open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False)); print('outer', W, Hh, 'water', round(float((h < LAKE).mean()), 2), flush=True)
# 3. photographs, from 3 m a pixel over the town to 130 m a pixel at the horizon
SH = [('a', 0, 0, 11264, 4096, 15), ('b', 0, 0, 25600, 2048, 14), ('c', 0, 0, 80000, 2048, 12), ('d', 0, 0, 260000, 2048, 10), ('r', cx, cz, 30000, 2048, 13)]
for n, ax, az, size, px, z in SH if ALL else ():
    g = (np.arange(px) + .5) / px * size - size / 2; im = mosaic('img', z, *np.meshgrid(ax + g, az + g))
    cv2.imwrite(f'{O}/photo_{n}.jpg', im, [1, 80]); print('photo', n, round(size / px, 1), 'm/px', os.path.getsize(f'{O}/photo_{n}.jpg'), flush=True)
if ALL: json.dump([dict(n=n, x=ax, z=az, s=sz) for n, ax, az, sz, _, _ in SH], open(f'{O}/photo.json', 'w'))
# 4. nothing mapped past the detailed map yet: no distant buildings, highways or outer streets
if ALL:
    open(f'{O}/farb.bin', 'wb').close()
    for f in ('roads_wide.json', 'nav_outer.json'): json.dump({'n': [], 'e': []}, open(f'{O}/{f}', 'w'))
    nav = json.load(open(f'{O}/nav.json'))
    if 'sig' not in nav: nav['sig'] = []; json.dump(nav, open(f'{O}/nav.json', 'w'), separators=(',', ':'))
# the map sheet of the coarse ground: cut from photo_a where it reaches, else photographed again at 8 m a pixel
if max(-x0, -z0, x1, z1) <= 5632: sheet = cv2.resize(cv2.imread(f'{O}/photo_a.jpg')[int((z0 + 5632) / 11264 * 4096):int((z1 + 5632) / 11264 * 4096), int((x0 + 5632) / 11264 * 4096):int((x1 + 5632) / 11264 * 4096)], (W, Hh), interpolation=cv2.INTER_AREA)
else: sheet = mosaic('img', 14, GX, GZ)
cv2.imwrite(f'{O}/map_city.jpg', sheet, [1, 82])
