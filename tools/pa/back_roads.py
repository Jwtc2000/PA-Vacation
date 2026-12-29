"""The roads that close the loop behind Port Angeles: US 101 west to the Elwha valley, the start of Highway 112, Olympic Hot Springs Road, Black Diamond Road,
and Little River Road, which runs from there through the forest to Hurricane Ridge Road. In the game Little River Road is gravel, as it used to be.
Like make_ridge.py it adds what a road through open country needs:
  outer.bin, map_city.jpg   the coarse ground and the map sheet reach farther west (world.json "outer")
  ridge.bin                 2 m ground along the roads, each graded into its hillside; terrain.bin the last meters inside the town map
  roads_wide.json           the roads, after the mountain road's own; "back" says where they start and which are gravel, and holds the shooting spots
  woods_back.json           where trees stand near them, from aerial photographs (USGS, public domain)
  streams.json              Little River where it runs beside the road
  src/regions/pa/reach.ts   where players may go
The lines are in tools/regions/pa-back-roads.json: OpenStreetMap (ODbL) through Overture Maps. The ground is the USGS 1 m survey of 2017, which shows the bed of
each road, so a line is first moved onto the bed it lies beside. Where the shooting spots are is made up: flat ground beside the road with a bank behind it.
Run once, from the repository root, after make_ridge.py and join_districts.py, on a map without these roads (it marks world.json with "back"):
  python3 tools/pa/back_roads.py data/cache"""
import json, math, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np, rasterio, requests
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
sys.path.insert(0, 'tools')
from round_bends import rounded

C, O = sys.argv[1], 'public/data-pa'; CH, CELL, NT = 128, 2, 65; OX, OY = 467940, 5329540; WEST = -12288
FULL, ZERO = 60, 130      # meters from a road where the sharp ground is whole, and where it is gone
jl = lambda f: json.load(open(f, encoding='utf8'))
def jd(f, o): open(f, 'w', encoding='utf8').write(json.dumps(o, separators=(',', ':'), ensure_ascii=False))
M = jl(f'{O}/world.json'); assert 'back' not in M, 'these roads are on the map already: start from public/data-pa without them'
P = jl('tools/regions/pa-back-roads.json'); wide = jl(f'{O}/roads_wide.json')

# 1. the survey, and the coarse ground farther west
X0, X1, Z0, Z1 = -12000, 900, 1100, 9000; f = f'{C}/back_roads_dem.npz'; os.makedirs(C, exist_ok=True)
if not os.path.exists(f):
    B = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/'
    def tile(u):
        out = np.full((Z1 - Z0, X1 - X0), np.nan, np.float32)
        with rasterio.open(B + u) as s:
            l, b, r, t = s.bounds; x0, x1, y0, y1 = (round(v) for v in (max(l, X0 + OX), min(r, X1 + OX), max(b, OY - Z1), min(t, OY - Z0)))
            a = s.read(1, window=from_bounds(x0, y0, x1, y1, s.transform), out_shape=(y1 - y0, x1 - x0)).astype(np.float32)
        a[a < -100] = np.nan; out[OY - y1 - Z0:OY - y0 - Z0, x0 - OX - X0:x1 - OX - X0] = a; return out
    with ThreadPoolExecutor(4) as p: got = list(p.map(tile, [f'WA_Olympic_Peninsula_C3_2017/TIFF/USGS_1m_x{x}y533_WA_Olympic_Peninsula_C3_2017.tif' for x in (45, 46)] + [f'WA_Olympic_Peninsula_Lidar_2017_B17/TIFF/USGS_1M_10_x{x}y533_WA_Olympic_Peninsula_Lidar_2017_B17.tif' for x in (45, 46)]))
    a = got[0]
    for g in got[1:]: a = np.where(np.isnan(a), g, a)
    np.savez(f, a=a)
DEM = np.load(f)['a']; ok = ~np.isnan(DEM); sure = np.clip(ndi.distance_transform_edt(ok[::4, ::4]) / 10, 0, 1).astype(np.float32); DEM = np.where(ok, DEM, 0)
def survey(x, z):
    q = [np.asarray(z) - Z0 - .5, np.asarray(x) - X0 - .5]; return ndi.map_coordinates(DEM, q, order=1, mode='nearest'), ndi.map_coordinates(sure, [q[0] / 4, q[1] / 4], order=1, mode='nearest')

S = requests.Session(); S.headers['User-Agent'] = 'map-data-fetch/0.1'; inv = Transformer.from_crs(32610, 4326, always_xy=True)
def mosaic(kind, z, X, Z):
    url = {'dem': 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 'img': 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'}[kind]
    n = 2 ** z * 256; lo, la = inv.transform(X + OX, OY - Z); s = np.sin(np.radians(la)); px, py = (lo + 180) / 360 * n - .5, (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * n - .5; a, b, c, d = int(px.min() // 256), int(px.max() // 256) + 1, int(py.min() // 256), int(py.max() // 256) + 1
    def get(t):
        g = f'{C}/{kind}_{z}_{t[0]}_{t[1]}'
        for k in range(5):
            if os.path.exists(g): return cv2.imread(g)
            r = S.get(url.format(z=z, x=t[0], y=t[1]), timeout=60)
            if r.ok and r.content: open(g, 'wb').write(r.content)
            else: time.sleep(2 * k + 1)
        sys.exit(f'no {kind} tile {t}')
    T = [(x, y) for y in range(c, d + 1) for x in range(a, b + 1)]; m = np.zeros(((d - c + 1) * 256, (b - a + 1) * 256, 3), np.uint8)
    with ThreadPoolExecutor(12) as p:
        for (x, y), im in zip(T, p.map(get, T)): m[(y - c) * 256:(y - c + 1) * 256, (x - a) * 256:(x - a + 1) * 256] = im
    if kind == 'dem': m = m[:, :, 2].astype(np.float32) * 256 + m[:, :, 1] + m[:, :, 0].astype(np.float32) / 256 - 32768
    return cv2.remap(m, (px - a * 256).astype(np.float32), (py - c * 256).astype(np.float32), cv2.INTER_LINEAR)
o = M['outer']; ob = np.fromfile(f'{O}/outer.bin', '<u2').reshape(o['h'], o['w']); add = (o['x0'] - WEST) // o['cell']; assert add > 0
GX, GZ = np.meshgrid(WEST + (np.arange(add) + .5) * 8, o['z0'] + (np.arange(o['h']) + .5) * 8); h = mosaic('dem', 14, GX, GZ); h = np.where(h < .4, M['lake'] - 2, np.maximum(h, M['lake'] + .3))
ob = np.hstack([np.round((h - o['hmin']) / o['hs']).clip(0, 65535).astype('<u2'), ob]); ob.tofile(f'{O}/outer.bin'); o.update(x0=WEST, w=ob.shape[1])
# its part of the map sheet, in the colours of make_ridge.py
ph = cv2.GaussianBlur(mosaic('img', 14, GX, GZ), (0, 0), .8).astype(np.float32); lum = ph.mean(2); green = ph[:, :, 1] - (ph[:, :, 0] + ph[:, :, 2]) / 2; wood = cv2.GaussianBlur((((ph[:, :, 0] < ph[:, :, 2] + 15) & (lum < 95)) | ((green > 6) & (lum < 120))).astype(np.float32), (0, 0), 2)[..., None]
im = np.array([224, 232, 232.]) * (1 - wood) + np.array([120, 168, 132.]) * wood; gy, gx = np.gradient(h, 8); im *= np.clip(1 + (-gx * .6 - gy * .8) / np.hypot(1, np.hypot(gx, gy)) * .35, .75, 1.12)[..., None]
im[h < M['lake'] + .1] = [208, 176, 128]; im = im.clip(0, 255).astype(np.uint8)
for w_, l in P['sheet']:
    q = np.array(l).reshape(-1, 2); cv2.polylines(im, [np.int32((q - [WEST, o['z0']]) / 8 * 4)], False, (248, 248, 248), max(1, round(w_)), cv2.LINE_AA, 2)
was = cv2.imread(f'{O}/map_city.jpg'); assert was.shape[1] == o['w'] - add; cv2.imwrite(f'{O}/map_city.jpg', np.hstack([im, was]), [1, 84])

# 2. the ground as the game has it now
tb = np.fromfile(f'{O}/terrain.bin', '<u2').reshape(M['h'], M['w']); R = M['ridge']; rb = np.fromfile(f'{O}/ridge.bin', '<u2').reshape(-1, NT, NT); ix = {tuple(k): i for i, k in enumerate(R['k'])}
def grid(g, d, X, Z):      # Terrain.grid() in src/world/types.ts
    c = np.clip((X - g['x0']) / g['cell'] - .5, 0, g['w'] - 1.001); r = np.clip((Z - g['z0']) / g['cell'] - .5, 0, g['h'] - 1.001); i, j = c.astype(int), r.astype(int); a, b = c - i, r - j
    return g['hmin'] + g['hs'] * ((d[j, i] * (1 - a) + d[j, i + 1] * a) * (1 - b) + (d[j + 1, i] * (1 - a) + d[j + 1, i + 1] * a) * b)
def ground(X, Z):          # Terrain.at()
    X, Z = np.asarray(X, float), np.asarray(Z, float); y = grid(o, ob, X, Z)
    kx, kz = np.floor(X / CH).astype(int), np.floor(Z / CH).astype(int)
    for k in {*zip(kx.ravel().tolist(), kz.ravel().tolist())}:
        if k not in ix: continue
        m = (kx == k[0]) & (kz == k[1]); d = rb[ix[k]]; u, v = (X[m] - k[0] * CH) / CELL, (Z[m] - k[1] * CH) / CELL; i, j = np.minimum(NT - 2, u.astype(int)), np.minimum(NT - 2, v.astype(int)); a, b = u - i, v - j; lo, st = R['b'][ix[k]]
        y[m] = lo + st * ((d[j, i] * (1 - a) + d[j, i + 1] * a) * (1 - b) + (d[j + 1, i] * (1 - a) + d[j + 1, i + 1] * a) * b)
    e = np.minimum(np.minimum(X - M['x0'], M['x0'] + M['w'] * 2 - X), np.minimum(Z - M['z0'], M['z0'] + M['h'] * 2 - Z)); k = np.clip((e - 2) / 16, 0, 1); return y * (1 - k) + grid(M, tb, X, Z) * k

# 3. each road: its line moved onto its bed, and an even grade along it
def stations(l): n = max(2, round(l.length) + 1); return np.array([l.interpolate(s).coords[0] for s in np.linspace(0, l.length, n)])
def sides(p): t = np.gradient(ndi.gaussian_filter1d(p, 3, axis=0, mode='nearest'), axis=0); t /= np.hypot(*t.T)[:, None].clip(1e-6); return np.column_stack([-t[:, 1], t[:, 0]])
def bed(p, half, reach=7, step=.5):
    """The survey shows a road as a level strip across the slope: finds how far beside the line it lies, all the way along."""
    n = sides(p); off = np.arange(-reach, reach + .1, step); u = np.arange(-half, half + .1, .5); cost = np.zeros((len(p), len(off)))
    for i, d in enumerate(off):
        h = np.stack([survey(*(p + n * (d + v)).T)[0] for v in u], 1); cost[:, i] = np.abs(h - h.mean(1, keepdims=True)).mean(1) + .012 * abs(d)
    cost = ndi.gaussian_filter1d(cost, 5, axis=0, mode='nearest'); best, back = cost[0].copy(), []; J = np.abs(off[:, None] - off[None]) * .35
    for c in cost[1:]: q = best[None] + J; k = q.argmin(1); back.append(k); best = q[np.arange(len(off)), k] + c
    k = [int(best.argmin())]
    for b in reversed(back): k.append(int(b[k[-1]]))
    d = ndi.gaussian_filter1d(off[k[::-1]], 12, mode='nearest'); s = np.arange(len(p)); d *= np.clip(np.minimum(s, s[::-1]) / 40, 0, 1); return p + n * d[:, None], d
def steady(h, g):
    lo, hi = h.copy(), h.copy()
    for a in (lo, hi):
        for r in (range(1, len(a)), range(len(a) - 2, -1, -1)):
            for i in r: j = i - 1 if r.step == 1 else i + 1; a[i] = min(a[i], a[j] + g) if a is lo else max(a[i], a[j] - g)
    return (lo + hi) / 2
old = np.concatenate([stations(LineString(np.array(e[2]).reshape(-1, 2))) for e in wide['e']]); OLD = cKDTree(old)
roads = []
for r in P['roads']:
    l = LineString(np.array(r['p']).reshape(-1, 2)); p, d = bed(stations(l), r['w'] / 2 - .4); p = np.column_stack([ndi.gaussian_filter1d(p[:, 0], 2.5, mode='nearest'), ndi.gaussian_filter1d(p[:, 1], 2.5, mode='nearest')]); p[0], p[-1] = l.coords[0], l.coords[-1]
    l = LineString(rounded(list(LineString(p).simplify(.25).coords))); p = stations(l); h, f = survey(*p.T); h = h * f + ground(*p.T) * (1 - f); h = steady(ndi.gaussian_filter1d(h, r.get('even', 8), mode='nearest'), r.get('grade', .12)); h = ndi.gaussian_filter1d(h, 4, mode='nearest'); v, f = survey(*p.T); v = np.abs(v - h)[f > .9]
    print('  off the survey along its middle:', round(float(v.mean()), 2), 'm on average,', round(float(np.percentile(v, 99)), 2), 'm at the 99th percentile, most', round(float(v.max()), 2), 'over 1 m at', [(int(p[j][0]), int(p[j][1]), round(float(survey(*p[j:j + 1].T)[0][0] - h[j]), 1)) for j in np.flatnonzero(np.abs(survey(*p.T)[0] - h) * (f > .9) > 1)[::15]])
    print(r['n'], round(l.length), 'm, moved', round(float(np.abs(d).mean()), 1), 'm on average, most', round(float(np.abs(d).max()), 1), ', climbs from', round(float(h.min())), 'to', round(float(h.max())), 'm, steepest', round(float(np.abs(h[40:] - h[:-40]).max() / .4), 1), '%', flush=True); roads.append([r, l, p, h])
# an end that meets a road of the map takes that road's height, one that meets another of these the height there (the first in the list leads)
for k, (r, l, p, h) in enumerate(roads):
    s = np.arange(len(p)) * l.length / (len(p) - 1); fix = np.zeros(len(p))
    for e, away in ((0, s), (-1, s[-1] - s)):
        to = None
        for q in roads[:k]:
            d = np.hypot(*(q[2] - p[e]).T)
            if d.min() < 3: to = q[3][d.argmin()]
        if to is None and r['ends'][e] == 'map': to = float(ground([p[e][0]], [p[e][1]])[0])
        if to is not None: t = np.clip(1 - away / 70, 0, 1); fix += (to - h[e]) * t * t * (3 - 2 * t)
    roads[k][3] = h + fix

# 4. shooting spots: level ground beside the gravel, at its height, with the hillside rising behind
r, l, p, h = next(q for q in roads if q[0]['k'] == 'G'); n = sides(p); wide_, deep, first = 9, 34, 4.5; found = []
for i in range(300, len(p) - 300, 12):
    for s in (1, -1):
        out, along = n[i] * s, np.array([n[i][1], -n[i][0]]); U, V = np.meshgrid(np.arange(-wide_, wide_ + 1, 2), np.arange(first, deep + 1, 2)); q = p[i] + U[..., None] * along + V[..., None] * out; y, f = survey(q[..., 0], q[..., 1])
        if f.min() < 1: continue
        b = p[i] + np.arange(-6, 7, 3)[:, None] * along + out * (deep + 12); up = survey(*b.T)[0].min() - h[i]
        if min(np.hypot(*(o_[2][::10] - (p[i] + out * 25)).T).min() for o_ in roads if o_[0]['k'] != 'G') < 150 or np.sort(np.hypot(*(p[::10] - (p[i] + out * deep)).T))[0] < 25: continue
        found.append((float(np.abs(y - h[i]).mean() + max(0, 5 - up) * .6 - min(up, 12) * .05), i, s, round(float(up), 1)))
spots = []
for c, i, s, up in sorted(found):
    if len(spots) < 4 and all(abs(i - q[1]) > 1500 for q in spots): spots.append((c, i, s, up))
spots.sort(key=lambda q: q[1]); print('shooting spots: how far off level, meters along, side, bank', [(round(c, 1), i, s, up) for c, i, s, up in spots])
lots = []
for _, i, s, _ in spots:
    out, along = n[i] * s, np.array([n[i][1], -n[i][0]]); at = lambda u, v, o_=p[i], along=along, out=out: o_ + along * u + out * v
    lots.append(dict(at=at, x=p[i][0], z=p[i][1], out=out, along=along, y=float(h[i]), i=i))

# 5. the roads into the ground. Close to a road the survey counts, farther off what was there
pts = np.concatenate([np.column_stack([p, h, np.full(len(p), r['w'] / 2 + r.get('verge', .9))]) for r, l, p, h in roads]); tree = cKDTree(pts[:, :2])
def shaped(X, Z):
    q = np.column_stack([X.ravel(), Z.ravel()]); base = ground(q[:, 0], q[:, 1]); d, i = tree.query(q, distance_upper_bound=ZERO + 5); y = base.copy(); m = np.flatnonzero(np.isfinite(d))
    if len(m):
        a, f = survey(q[m, 0], q[m, 1]); a = a * f + base[m] * (1 - f); r = pts[i[m]]; dd = d[m]
        for L in lots:       # a spot is level with the road, and its banks run out like the road's
            v = q[m] - [L['x'], L['z']]; u, w = v @ L['along'], v @ L['out']; e = np.maximum(np.maximum(np.abs(u) - wide_ - 1, w - deep - 1), -w); t = np.clip(e / np.clip(np.abs(a - L['y']) * 1.2, 2, 14), 0, 1); a = L['y'] + (a - L['y']) * t * t * (3 - 2 * t)
        cut = np.clip(np.abs(a - r[:, 2]) * 1.0, 2.5, 22); t = np.clip((dd - r[:, 3]) / cut, 0, 1); g = r[:, 2] + (a - r[:, 2]) * t * t * (3 - 2 * t); k = np.clip((ZERO - dd) / (ZERO - FULL), 0, 1); k = k * k * (3 - 2 * k)
        near = OLD.query(q[m], distance_upper_bound=60)[0]; near = np.clip((np.where(np.isfinite(near), near, 60) - 6) / 25, 0, 1); k *= near * near * (3 - 2 * near)      # a road that is there already keeps its bed
        y[m] = g * k + base[m] * (1 - k)
    return y
inner = lambda i, j: i * CH >= M['x0'] + 20 and j * CH >= M['z0'] + 20 and (i + 1) * CH <= M['x0'] + M['w'] * 2 - 20 and (j + 1) * CH <= M['z0'] + M['h'] * 2 - 20
keys = sorted({(int(x // CH) + a, int(z // CH) + b) for x, z in pts[::16, :2] for a in (-1, 0, 1) for b in (-1, 0, 1)}); u = np.arange(NT) * CELL; new = {}
for k in keys:
    X, Z = np.meshgrid(k[0] * CH + u, k[1] * CH + u)
    if inner(*k) or tree.query(np.column_stack([X.ravel(), Z.ravel()]), distance_upper_bound=ZERO)[0].min() > ZERO: continue
    new[k] = shaped(X, Z).reshape(NT, NT)
# the last meters in the town's own ground: from its last mapped street outward
jz, jx = np.mgrid[0:M['h'], 0:M['w']]; TX, TZ = M['x0'] + (jx + .5) * 2, M['z0'] + (jz + .5) * 2; mine = np.zeros(TX.shape, bool)
for x, z in P['joints']: mine |= (np.hypot(TX - x, TZ - z) < 420)
m = mine & ((TX < -3790) | (TZ > 2440)); fresh = shaped(TX[m], TZ[m]); e = np.where(TX[m] < -3790, -3790 - TX[m], TZ[m] - 2440).clip(0, 25) / 25; fresh = fresh * e + grid(M, tb, TX[m], TZ[m]) * (1 - e); tb = tb.copy(); tb[m] = np.round((fresh - M['hmin']) / M['hs']).clip(0, 65535); tb.astype('<u2').tofile(f'{O}/terrain.bin')
rb = list(rb)
for k, t in new.items():
    lo = math.floor(t.min() * 100) / 100 - .01; st = max(.002, math.ceil((t.max() - lo + .02) / 65535 * 1e5) / 1e5); a = np.round((t - lo) / st).clip(0, 65535).astype('<u2'); b = [round(lo, 2), st]
    if k in ix: rb[ix[k]] = a; R['b'][ix[k]] = b
    else: ix[k] = len(rb); rb.append(a); R['b'].append(b); R['k'].append(list(k))
rb = np.array(rb); rb.astype('<u2').tofile(f'{O}/ridge.bin'); print('tiles', len(new), 'ridge.bin', rb.nbytes)

# 6. the roads for the open country, the traffic and the map
N, E = wide['n'], wide['e']; first_n, first_e = len(N) // 2, len(E); gravel = []
def node(q):
    for i in range(len(N) // 2):
        if math.hypot(N[i * 2] - q[0], N[i * 2 + 1] - q[1]) < 1: return i
    N.extend([round(float(q[0]), 2), round(float(q[1]), 2)]); return len(N) // 2 - 1
def split(l):      # where another of these roads ends on this one, traffic needs a node
    at = sorted({round(l.project(Point(c)), 1) for q in roads if q[1] is not l for c in (q[1].coords[0], q[1].coords[-1]) if l.distance(Point(c)) < 3}); at = [0] + [a for a in at if 5 < a < l.length - 5] + [l.length]
    from shapely.ops import substring
    return [substring(l, a, b) for a, b in zip(at, at[1:])]
for r, l, p, h in roads:
    for g in split(l):
        c = [(round(x, 2), round(z, 2)) for x, z in g.coords]; ends = []
        for e in (0, -1):
            near = [q for q in N and [(N[i], N[i + 1]) for i in range(first_n * 2, len(N), 2)] if math.hypot(q[0] - c[e][0], q[1] - c[e][1]) < 3]
            if near: c[e] = near[0]
            ends.append(node(c[e]))
        if r['k'] == 'G': gravel.append(len(E))
        E.append([*ends, [v for q in c for v in q], round(LineString(c).length, 1), r['w'], r['c'], 0, 2])
wide['ridge']['to'] = first_e
# the gravel ends on the mountain road between two of its junctions: traffic (vehicles.ts) cuts that road in two there, at one of its own points
end = E[max(gravel)]; q = N[end[1] * 2:end[1] * 2 + 2]; hill = min(range(first_e), key=lambda i: LineString(np.array(E[i][2]).reshape(-1, 2)).distance(Point(q))); v = np.array(E[hill][2]).reshape(-1, 2); at_ = int(np.hypot(*(v - q).T).argmin())
assert np.hypot(*(v[at_] - q)) < 12, 'the gravel road does not reach the mountain road'; N[end[1] * 2:end[1] * 2 + 2] = end[2][-2:] = v[at_].tolist()
def ring(L): return [round(float(v), 1) for a, b in ((-wide_ + 3, 0), (-wide_, first), (-wide_, deep), (wide_, deep), (wide_, first), (wide_ - 3, 0)) for v in L['at'](a, b)]
# where the aerial photographs show trees, in squares of 8 m, for every chunk by these roads (hex, 16 squares to a row)
S8 = 16; wood_ = {}
for k in sorted({(int(x // CH) + a, int(z // CH) + b) for x, z in pts[::16, :2] for a in (-1, 0, 1) for b in (-1, 0, 1)}):
    if tree.query([k[0] * CH + 64, k[1] * CH + 64])[0] < 200: wood_[k] = 1
kx0, kx1, kz0, kz1 = min(k[0] for k in wood_), max(k[0] for k in wood_), min(k[1] for k in wood_), max(k[1] for k in wood_); WX, WZ = np.meshgrid(kx0 * CH + (np.arange((kx1 - kx0 + 1) * 32) + .5) * 4, kz0 * CH + (np.arange((kz1 - kz0 + 1) * 32) + .5) * 4)
ph = mosaic('img', 16, WX, WZ).astype(np.float32); lum = ph.mean(2); green = ph[:, :, 1] - (ph[:, :, 0] + ph[:, :, 2]) / 2; t = ((lum < 62) | ((ph[:, :, 0] < ph[:, :, 2] + 15) & (lum < 95)) | ((green > 6) & (lum < 110))).astype(np.float32); t = cv2.resize(cv2.GaussianBlur(t, (0, 0), 1.2), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) > .5
for k in wood_: i, j = (k[0] - kx0) * S8, (k[1] - kz0) * S8; wood_[k] = np.packbits(t[j:j + S8, i:i + S8]).tobytes().hex()
jd(f'{O}/woods_back.json', {f'{a}_{b}': v for (a, b), v in wood_.items()}); print('chunks with trees from the photographs:', len(wood_), ', wooded', round(100 * sum(bin(int(v, 16)).count('1') for v in wood_.values()) / 256 / len(wood_)), '%')
wide['back'] = dict(n=first_n, e=first_e, gravel=gravel, cut=[hill, at_, end[1]], spots=[dict(x=round(float(L['x']), 1), z=round(float(L['z']), 1), yaw=round(math.atan2(*L['out']), 3), p=ring(L)) for L in lots], shut=P['shut'])
jd(f'{O}/roads_wide.json', wide); print(len(E) - first_e, 'stretches of road,', len(lots), 'spots')
# the piece of each road that still lies in a chunk of the town map
for r, l, p, h in roads:
    if not r.get('town'): continue
    x, z = p[(p[:, 0] > -3990) & (p[:, 1] < 2740)].T; ks = {(int(a // CH), int(b // CH)) for a, b in zip(x, z)}; keep = np.hypot(x - r['town'][0], z - r['town'][1]) >= 0; i0 = int(np.hypot(x - r['town'][0], z - r['town'][1]).argmin()); q = LineString(np.column_stack([x, z])[i0:]).simplify(.2)
    for i, j in ks:
        g = f'{O}/c/{i}_{j}.json'
        if os.path.exists(g) and q.distance(Polygon([(i * CH, j * CH), (i * CH + CH, j * CH), (i * CH + CH, j * CH + CH), (i * CH, j * CH + CH)])) < 1:
            c = jl(g); c.setdefault('r', []).append(dict(k=r['k'], c=r['c'], w=r['w'], la=2, mt=1, p=[round(float(v), 2) for a in q.coords for v in a])); t = np.array(c.get('t', []), float).reshape(-1, 5)
            c['t'] = [v for a in t.tolist() if q.distance(Point(a[0], a[1])) > r['w'] / 2 + 2 for v in a]; c['t'] = [int(v) if v == int(v) else v for v in c['t']]; jd(g, c); print('town chunk', i, j)

# 7. Little River beside its road
T = LineString(next(q for q in roads if q[0]['k'] == 'G')[2]); allr = unary_union([q[1] for q in roads]); st = jl(f'{O}/streams.json')
def height(q): return ground(q[:, 0], q[:, 1])
for l in P['river']:
    q = stations(LineString(np.array(l).reshape(-1, 2)))[::4]; n = sides(q); d = np.arange(-9, 9.1, 1.5); H = np.stack([height(q + n * v) for v in d], 1) + np.abs(d) * .02; q = q + n * ndi.gaussian_filter1d(d[H.argmin(1)], 1.5)[:, None]; y = height(q)
    y = np.minimum.accumulate(y) if y[0] > y[-1] else np.minimum.accumulate(y[::-1])[::-1]; q, y = (q, y) if y[0] > y[-1] else (q[::-1], y[::-1]); run = []
    for a, b in [*zip(q, y), (None, 0)]:
        if a is not None and T.distance(Point(a)) < FULL and allr.distance(Point(a)) > 9: run.append([round(float(a[0]), 1), round(float(b) + .22, 2), round(float(a[1]), 1)]); continue
        if len(run) > 5: st['s'].append(dict(n='Little River', w=5, p=[v for w in run for v in w]))
        run = []
jd(f'{O}/streams.json', st); print('pieces of river', sum(s['n'] == 'Little River' for s in st['s']))

# 8. where players may go
M['back'] = 1; jd(f'{O}/world.json', M); f = 'src/regions/pa/reach.ts'; s = open(f, encoding='utf8').read(); m = re.search(r'pa: (\[\[.*?\]\])', s)
heads = [Point(l.coords[i]) for _, l, _, _ in roads for i in (0, -1)]; meet = [LineString(np.array(e['p']).reshape(-1, 2)) for e in jl(f'{O}/nav.json')['car']['e'] if e['c'] in ('pri', 'sec', 'ter')]   # the town's own highway up to where a new road takes over: the old edge of the map ran across it
meet = [l for l in meet if min(l.distance(q) for q in heads) < 2]; print('town roads that lead on', [round(l.length) for l in meet])
z = unary_union([Polygon(json.loads(m.group(1))).buffer(0)] + [l.buffer(110) for _, l, _, _ in roads] + [l.buffer(70) for l in meet]).simplify(4)
assert z.geom_type == 'Polygon', 'a road does not touch the map'
z = Polygon(z.exterior); print('reach', round(z.area / 1e6, 1), 'km2')
# the land the new roads go round is open too: it is all forest and field, and one plain ring is what inside() in bounds.ts and join_districts.py read
ring_ = [[round(x), round(y)] for x, y in list(z.exterior.coords)[:-1]]; ring_ = [p for k, p in enumerate(ring_) if p != ring_[k - 1]]
open(f, 'w', encoding='utf8').write(s[:m.start(1)] + json.dumps(ring_, separators=(',', ':')) + s[m.end(1):])

# 9. how true the hillsides along the gravel road are: the game's ground against the survey, across the road every 10 m
rb = np.fromfile(f'{O}/ridge.bin', '<u2').reshape(-1, NT, NT); tb = np.fromfile(f'{O}/terrain.bin', '<u2').reshape(M['h'], M['w']); r, l, p, h = next(q for q in roads if q[0]['k'] == 'G'); n = sides(p)[::10]; p = p[::10]; near = OLD.query(p)[0] > 60
for L in lots: near &= np.hypot(p[:, 0] - L['x'], p[:, 1] - L['z']) > 50
for a, b in ((0, 2), (3, 6), (7, 12), (13, 25), (26, 45)):
    d = [v for u in range(a, b + 1) for v in (u, -u)]; q = np.concatenate([p[near] + n[near] * v for v in d]); y, f = survey(*q.T); e = np.abs(ground(*q.T) - y)[f > .95]; print(f'{a} to {b} m from the middle: off by', round(float(e.mean()), 2), 'm on average,', round(float(np.percentile(e, 95)), 2), 'm at the 95th percentile, most', round(float(e.max()), 1))
