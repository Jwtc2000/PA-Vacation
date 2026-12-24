"""The drive from Port Angeles up to Hurricane Ridge: a corridor of sharp ground along Hurricane Ridge Road, for a region's `ridge` settings.

Past the detailed town map the game stands on the 8 m coarse ground (outer.bin), and chunks with no map file are open country that the
game dresses itself: the roads in roads_wide.json painted on aerial photographs, and trees wherever the photographs show forest. This
adds what a road needs on top of that:
  ridge.bin       2 m ground in 128 m tiles along the road, with the road graded into the hillside (world.json "ridge" lists the tiles)
  roads_wide.json the road itself, and the parking aisles at the top
  src/regions/<region>/reach.ts  where players may go: the town and a band along the road

Ground is the USGS 1 m lidar DEM where the 2017 Olympic Peninsula lidar was flown (up to about Heart O' the Hills), and the USGS 1/3
arc-second DEM (about 10 m) above that, where no lidar exists. Roads are OpenStreetMap (ODbL). All public domain apart from OSM.
Run make_surround.py first: the tiles fade into outer.bin at their edges, so a new outer.bin needs this run again.
Usage, from the project folder: REGION=pa python tools/make_ridge.py <cache>"""
import sys, os, json, math, re, time, numpy as np, requests, rasterio
from rasterio.windows import from_bounds
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, Point, MultiLineString
from shapely.ops import linemerge, unary_union
from region import R as REGION, OX, OY
from round_bends import rounded
from level_lots import level_lots

C = sys.argv[1]; O = REGION['out']; G = REGION['ridge']; os.makedirs(C, exist_ok=True)
fwd = Transformer.from_crs(4326, 32610, always_xy=True); CH, CELL, NT = 128, 2, 65  # a tile is one chunk: 65 x 65 samples 2 m apart, edges shared
loc = lambda lon, lat: (lambda e, n: (np.asarray(e) - OX, OY - np.asarray(n)))(*fwd.transform(lon, lat))

# 1. roads, from OpenStreetMap
W_, S_, E_, N_ = G['bbox']; raw = f'{C}/osm_ridge_{os.path.basename(O)}.json'
if not os.path.exists(raw):
    q = f'[out:json][timeout:120];(way["highway"]({S_},{W_},{N_},{E_});way["amenity"="parking"]({S_},{W_},{N_},{E_}););out geom tags;'
    for k in range(4):
        r = requests.post('https://overpass-api.de/api/interpreter', data={'data': q}, headers={'User-Agent': 'map-data-fetch/0.1'}, timeout=180)
        if r.ok: open(raw, 'wb').write(r.content); break
        time.sleep(10 * (k + 1))
    else: sys.exit(f'Overpass failed: {r.status_code}')
els = json.load(open(raw))['elements']; line = lambda e: LineString(np.column_stack(loc([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])))
lx, lz = loc(*G['lot']); LOT = Point(float(lx), float(lz))
main = linemerge([line(e) for e in els if re.search(G['roads'], e['tags'].get('name', '')) and e['tags'].get('highway')])
main = list(main.geoms) if isinstance(main, MultiLineString) else [main]
aisles = [line(e) for e in els if e['tags'].get('highway') == 'service' and e['tags'].get('service') in (None, 'parking_aisle') and line(e).distance(LOT) < 350]
tunnels = unary_union([line(e) for e in els if e['tags'].get('tunnel') not in (None, 'no') and re.search(G['roads'], e['tags'].get('name', ''))])
lots = [Polygon(line(e).coords) for e in els if e['tags'].get('amenity') == 'parking' and len(e['geometry']) > 3 and min(line(e).distance(l) for l in main) < 40]
town = [line(e) for e in els if re.search(r'^South (Race Street|Mount Angeles Road)$', e['tags'].get('name', '')) and line(e).bounds[1] < 2300]  # the streets from the town to where the road starts
from shapely.geometry import box as rect
link = [g for l in town for g in getattr(l.intersection(rect(-1e5, 2100, 1e5, 2240)), 'geoms', [l.intersection(rect(-1e5, 2100, 1e5, 2240))]) if g.geom_type == 'LineString' and g.length > 5]
main += link  # the few metres of South Mount Angeles Road past the town map, where Hurricane Ridge Road turns off
print('road', round(sum(l.length for l in main)), 'm in', len(main), 'lines;', len(aisles), 'parking aisles,', len(lots), 'lots at the top', flush=True)

# 2. ground: 1 m lidar DEM where flown, 1/3 arc-second DEM elsewhere
allx = np.concatenate([np.asarray(l.coords)[:, 0] for l in main]); allz = np.concatenate([np.asarray(l.coords)[:, 1] for l in main])
BX0, BX1, BZ0, BZ1 = allx.min() - 600, allx.max() + 600, allz.min() - 600, allz.max() + 600
def window(url, bounds, f):  # a piece of a cloud-optimised GeoTIFF, read over HTTP once and kept in the cache
    if not os.path.exists(f):
        with rasterio.open('/vsicurl/' + url) as s:
            w = from_bounds(*bounds, s.transform).intersection(rasterio.windows.Window(0, 0, s.width, s.height)).round_offsets().round_lengths()
            np.savez(f, a=s.read(1, window=w).astype(np.float32), t=np.array(s.window_transform(w))[:6])
    z = np.load(f); return z['a'], rasterio.Affine(*z['t'])
L1, t1 = window(f'{REGION["dem"]["base"]}{REGION["dem"]["name"].format(x=G["lidar"][1:3], y=G["lidar"][4:])}', (BX0 + OX, OY - BZ1, BX1 + OX, OY - BZ0), f'{C}/ridge_lidar_{G["lidar"]}.npz')
L1[L1 < -100] = np.nan; ok = ~np.isnan(L1); ok[[0, -1], :] = ok[:, [0, -1]] = False; feather = np.clip(ndi.distance_transform_edt(ok) / 40, 0, 1)  # lidar fades out over 40 m at its edge
L1 = np.where(ok, L1, 0)
def lidar(X, Z):
    c, r = ~t1 * (X + OX, OY - Z); c, r = c - .5, r - .5
    return ndi.map_coordinates(L1, [r, c], order=1, mode='nearest'), ndi.map_coordinates(feather, [r, c], order=1, mode='constant', cval=0)
D13 = []
inv = Transformer.from_crs(32610, 4269, always_xy=True)
for n in G['dem13']:
    lo, la = inv.transform([BX0 + OX, BX1 + OX, BX0 + OX, BX1 + OX], [OY - BZ0, OY - BZ0, OY - BZ1, OY - BZ1])
    D13.append(window(f'https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{n}/USGS_13_{n}.tif', (min(lo) - .002, min(la) - .002, max(lo) + .002, max(la) + .002), f'{C}/ridge_dem13_{n}.npz'))
def coarse(X, Z):
    lo, la = inv.transform(np.ravel(X) + OX, OY - np.ravel(Z)); out = np.full(lo.shape, np.nan, np.float32)
    for a, t in D13:
        c, r = ~t * (lo, la); c, r = c - .5, r - .5; m = np.isnan(out) & (c >= 0) & (r >= 0) & (c <= a.shape[1] - 1) & (r <= a.shape[0] - 1)
        out[m] = ndi.map_coordinates(a, [r[m], c[m]], order=3, mode='nearest')
    return out.reshape(np.shape(X))
def nat(X, Z):
    a, f = lidar(X, Z); return a * f + coarse(X, Z) * (1 - f)

# 3. the road's height along its length: smoothed, so it climbs at an even grade
def steady(h, g):
    """No steeper than g per sample: halfway between the highest curve under h and the lowest curve over it that keep to that grade."""
    lo, hi = h.copy(), h.copy()
    for a in (lo, hi):
        for r in (range(1, len(a)), range(len(a) - 2, -1, -1)):
            for i in r:
                j = i - 1 if r.step == 1 else i + 1
                a[i] = min(a[i], a[j] + g) if a is lo else max(a[i], a[j] - g)
    return (lo + hi) / 2
prof = []  # each line: points, heights, half width of the flat
for l, w_, sig in [(l, G['width'], 10) for l in main] + [(l, 6, 6) for l in aisles]:
    n = max(2, int(l.length) + 1); P = np.array([l.interpolate(d).coords[0] for d in np.linspace(0, l.length, n)]); h = nat(P[:, 0], P[:, 1]); f = lidar(P[:, 0], P[:, 1])[1]
    t = np.array([tunnels.distance(Point(q)) < 3 for q in P]) if not tunnels.is_empty else np.zeros(n, bool)
    if t.any() and not t.all(): h[t] = np.interp(np.where(t)[0], np.where(~t)[0], h[~t])  # tunnels: a straight grade between the portals, cut open for now
    h = ndi.gaussian_filter1d(h, sig, mode='nearest') * f + ndi.gaussian_filter1d(h, sig * 5, mode='nearest') * (1 - f)  # lidar shows the road's bench; 10 m ground does not, so it is smoothed much more
    prof.append([P, ndi.gaussian_filter1d(steady(h, G.get('grade', .09) * l.length / (n - 1)), 4, mode='nearest'), w_ / 2 + 1.2])
# where lines meet, each end takes the height of the longest line there, and the change is spread over its last 60 m
for k, (P, h, _) in enumerate(prof):
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); fix = np.zeros_like(h)
    for e, ramp in ((0, np.clip(1 - s / 60, 0, 1)), (-1, np.clip(1 - (s[-1] - s) / 60, 0, 1))):
        best = None
        for j, (Q, g, _) in enumerate(prof):
            if j == k or len(Q) <= len(P): continue
            d = np.hypot(*(Q - P[e]).T); i = int(d.argmin())
            if d[i] < 3 and (best is None or len(Q) > best[0]): best = (len(Q), g[i])
        if best: fix += (best[1] - h[e]) * ramp
    prof[k][1] = h + fix
R = []  # x, z, height, half width of the flat
for (P, h, hw), l in zip(prof, main + aisles):
    R += [(x, z, y, hw) for (x, z), y in zip(P, h)]
    if hw == G['width'] / 2 + 1.2: g = np.abs(np.diff(h)) / np.hypot(*np.diff(P, axis=0).T).clip(.1); s50 = np.convolve(g, np.ones(50) / 50, 'valid') if len(P) > 51 else g; print(' line', round(l.length), 'm, rises', round(float(h.max() - h.min())), 'm, steepest 50 m', round(float(s50.max()) * 100, 1), '% at', P[int(s50.argmax())].round(), flush=True)
road = cKDTree(np.array(R)[:, :2]); Ry = np.array(R)[:, 2]
for p in lots:  # parking lots: level with the road beside them, so there is no kerb to drive into
    b = p.bounds; X, Z = np.meshgrid(np.arange(b[0], b[2], 2), np.arange(b[1], b[3], 2)); m = np.array([p.contains(Point(x, z)) for x, z in zip(X.ravel(), Z.ravel())])
    if m.sum() < 4: continue
    x, z = X.ravel()[m], Z.ravel()[m]; d, i = road.query(np.column_stack([x, z]), 24); wt = 1 / np.maximum(d, 1) ** 2; R += [(a, b_, y, 1.5) for a, b_, y in zip(x, z, (Ry[i] * wt).sum(1) / wt.sum(1))]
R = np.array(R); tree = cKDTree(R[:, :2]); print('road samples', len(R), flush=True)

# 4. tiles: graded ground near the road, fading into outer.bin by 190 m from it
M = json.load(open(f'{O}/world.json', encoding='utf8')); o = M['outer']; ob = np.fromfile(f'{O}/outer.bin', '<u2').reshape(o['h'], o['w']).astype(np.float64)
def outer(X, Z):  # as Terrain.grid() in src/world/types.ts
    c = np.clip((X - o['x0']) / o['cell'] - .5, 0, o['w'] - 1.001); r = np.clip((Z - o['z0']) / o['cell'] - .5, 0, o['h'] - 1.001); i, j = c.astype(int), r.astype(int); a, b = c - i, r - j
    return o['hmin'] + o['hs'] * ((ob[j, i] * (1 - a) + ob[j, i + 1] * a) * (1 - b) + (ob[j + 1, i] * (1 - a) + ob[j + 1, i + 1] * a) * b)
inner = lambda cx, cz: cx * CH >= M['x0'] + 20 and cz * CH >= M['z0'] + 20 and (cx + 1) * CH <= M['x0'] + M['w'] * M['cell'] - 20 and (cz + 1) * CH <= M['z0'] + M['h'] * M['cell'] - 20
keys = sorted({(int(math.floor(x / CH)) + i, int(math.floor(z / CH)) + j) for x, z in R[::8, :2] for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)})
FULL, ZERO = 110, 190; tiles, kept = [], []
u = np.arange(NT) * CELL
for cx, cz in keys:
    X, Z = np.meshgrid(cx * CH + u, cz * CH + u); d, i = tree.query(np.column_stack([X.ravel(), Z.ravel()]), distance_upper_bound=ZERO + 30)
    if not np.isfinite(d).any() or d.min() > ZERO or inner(cx, cz): continue
    f = np.isfinite(d); y0 = outer(X.ravel(), Z.ravel()); h = y0.copy(); idx = np.where(f)[0]; nn = nat(X.ravel()[idx], Z.ravel()[idx]); rr = R[i[idx]]; dd = d[idx]
    cut = np.clip(np.abs(nn - rr[:, 2]) * 1.1, 4, 28); t = np.clip((dd - rr[:, 3]) / cut, 0, 1); t = t * t * (3 - 2 * t); g = rr[:, 2] + (nn - rr[:, 2]) * t  # flat road, then a cut or fill slope back to the hillside
    k = np.clip((ZERO - dd) / (ZERO - FULL), 0, 1); k = k * k * (3 - 2 * k); h[idx] = g * k + y0[idx] * (1 - k)
    tiles.append(h); kept.append([cx, cz])
# each tile keeps its own base and step: one step for the whole climb would be 2.6 cm, and the car's physics catches on terraces that coarse
T = np.array(tiles).reshape(-1, NT, NT); level_lots(T, kept, [np.asarray(p.exterior.coords)[:-1] for p in lots], [np.asarray(l.coords) for l in main], CELL); T = T.reshape(-1, NT * NT); lo = np.floor(T.min(1) * 100) / 100 - .01; st = np.maximum(.002, np.ceil((T.max(1) - lo + .02) / 65535 * 1e5) / 1e5)
np.round((T - lo[:, None]) / st[:, None]).clip(0, 65535).astype('<u2').tofile(f'{O}/ridge.bin')
M['ridge'] = dict(n=NT, cell=CELL, b=[[round(float(a), 2), float(b)] for a, b in zip(lo, st)], k=kept); open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
print('tiles', len(kept), 'ridge.bin', os.path.getsize(f'{O}/ridge.bin'), flush=True)

# 5. the road for the open-country chunks and the distant ground
wide = json.load(open(f'{O}/roads_wide.json')); was = wide.get('ridge', {'n': len(wide['n']), 'e': len(wide['e'])}); Nn, E = wide['n'][:was['n']], wide['e'][:was['e']]  # "ridge" says where this script's own nodes and roads start
# a 9th field would be read as bridge heights (src/vehicles/vehicles.ts city()), so entries stay 8 long
ids = {}
def node(p):  # ends that meet share a node, so traffic drives on from one line to the next
    k = (round(p[0]), round(p[1]))
    if k not in ids: Nn.extend([round(p[0], 1), round(p[1], 1)]); ids[k] = len(Nn) // 2 - 1
    return ids[k]
for l, w_, c, la in [(l, G['width'], 'ter', 2) for l in main] + [(l, 6, 'ser', 1) for l in aisles]:
    s = l.simplify(.6); q = list(s.coords) if c == 'ser' else rounded(list(s.coords)); E.append([node(q[0]), node(q[-1]), [round(v, 2) for p in q for v in p], round(LineString(q).length, 1), w_, c, 0, la])
A = [dict(k='P', p=[round(v, 1) for q in p.exterior.coords[:-1] for v in q]) for p in lots]  # parking lots, painted as tarmac in open country
json.dump(dict(n=Nn, e=E, a=A, ridge={**was, 'round': 1}), open(f'{O}/roads_wide.json', 'w'), separators=(',', ':'))

# 6. where players may go: the town's zone, joined by a band along the road, and parks that lie across its edge (`parks` in tools/regions/<region>.json)
z = Polygon(np.array(M['play']).reshape(-1, 2)); reach = unary_union([z] + [Polygon(p) for p in REGION.get('parks', [])] + [l.buffer(110) for l in main + town] + [p.buffer(80) for p in lots] + [l.buffer(60) for l in aisles]).simplify(6)
if reach.geom_type != 'Polygon': reach = max(reach.geoms, key=lambda g: g.area)
pts = [[round(x), round(y)] for x, y in list(reach.exterior.coords)[:-1]]; rid = os.path.basename(O).replace('data-', '')
os.makedirs(f'src/regions/{rid}', exist_ok=True)
open(f'src/regions/{rid}/reach.ts', 'w').write(f'// Made by tools/make_ridge.py: where players may go in each region that has a road out of town, by region id: the town and a band along the road.\n// Do not edit by hand. src/world/bounds.ts uses it in place of the region\'s zone.\nexport const REACH: Record<string, [number, number][]> = {{ {rid}: {json.dumps(pts, separators=(",", ":"))} }};\n')
print('reach', len(pts), 'points,', round(reach.area / 1e6, 1), 'km2', flush=True)

# 7. the map sheet around the town (map_city.jpg, 8 m a pixel over outer.bin's box), drawn in the style of the town map rather than as a photograph:
# forest and open land told apart from the aerial photograph make_surround.py left there, every OpenStreetMap road, and water from outer.bin
import cv2
inv84 = Transformer.from_crs(32610, 4326, always_xy=True); bx = [o['x0'], o['z0'], o['x0'] + o['w'] * o['cell'], o['z0'] + o['h'] * o['cell']]
lo, la = inv84.transform([bx[0] + OX, bx[2] + OX], [OY - bx[3], OY - bx[1]]); raw2 = f'{C}/osm_roads_{os.path.basename(O)}.json'
if not os.path.exists(raw2):
    q = f'[out:json][timeout:180];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|track|living_street)(_link)?$"]({la[0]},{lo[0]},{la[1]},{lo[1]});way["amenity"="parking"]({la[0]},{lo[0]},{la[1]},{lo[1]}););out geom tags;'
    for k in range(4):
        r = requests.post('https://overpass-api.de/api/interpreter', data={'data': q}, headers={'User-Agent': 'map-data-fetch/0.1'}, timeout=240)
        if r.ok: open(raw2, 'wb').write(r.content); break
        time.sleep(10 * (k + 1))
    else: sys.exit(f'Overpass failed: {r.status_code}')
photo = f'{C}/map_city_photo_{os.path.basename(O)}.jpg'
if not os.path.exists(photo): os.replace(f'{O}/map_city.jpg', photo)  # keep the photograph make_surround.py made, to read forest from
ph = cv2.imread(photo).astype(np.float32); H_, W_ = o['h'], o['w']; ph = cv2.resize(ph, (W_, H_))
hgt = ob * o['hs'] + o['hmin']; lum = ph.mean(2); green = ph[:, :, 1] - (ph[:, :, 0] + ph[:, :, 2]) / 2
forest = cv2.GaussianBlur((((ph[:, :, 0] < ph[:, :, 2] + 15) & (lum < 95)) | ((green > 6) & (lum < 120))).astype(np.float32), (0, 0), 2)
LAND, PARK, FOREST, WATER = np.array([224, 232, 232.]), np.array([144, 192, 160.]), np.array([120, 168, 132.]), np.array([208, 176, 128.])  # BGR, from map.jpg
im = LAND * (1 - forest[..., None]) + FOREST * forest[..., None]; im = np.where((hgt > 1400)[..., None] & (forest < .5)[..., None], PARK * .6 + LAND * .4, im)  # subalpine meadow
gy, gx = np.gradient(hgt, o['cell']); shade = np.clip(1 + (-gx * .6 - gy * .8) / np.hypot(1, np.hypot(gx, gy)) * .35, .75, 1.12); im *= shade[..., None]
wet = (hgt < M['lake'] + .1) | ((hgt < 3) & (ph[:, :, 0] > ph[:, :, 2] + 15)); wet = cv2.morphologyEx(wet.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0; im[wet] = WATER;  # sea: low ground that the photograph shows blue
im = im.clip(0, 255).astype(np.uint8)
px = lambda x, z: ((((np.asarray(x) - bx[0]) / o['cell']) * 4).astype(np.int32), (((np.asarray(z) - bx[1]) / o['cell']) * 4).astype(np.int32))
W2 = {'motorway': 5, 'trunk': 5, 'primary': 4.5, 'secondary': 4, 'tertiary': 3.5, 'unclassified': 2.5, 'residential': 2.5, 'living_street': 2, 'service': 1.5, 'track': 1.2}
for e in json.load(open(raw2))['elements']:
    g = e.get('geometry'); t = e['tags']
    if not g: continue
    x, z = loc([p['lon'] for p in g], [p['lat'] for p in g]); P = np.column_stack(px(x, z))
    if t.get('amenity') == 'parking': cv2.fillPoly(im, [P], (200, 200, 208), cv2.LINE_AA, 2); continue
    w = W2.get(t['highway'].replace('_link', ''), 1.5) * (1.6 if re.search(G['roads'], t.get('name', '')) else 1)
    cv2.polylines(im, [P], False, (248, 248, 248) if t['highway'] != 'track' else (214, 222, 226), max(1, int(round(w * .6))), cv2.LINE_AA, 2)
cv2.imwrite(f'{O}/map_city.jpg', im, [1, 84]); print('map sheet', W_, H_, os.path.getsize(f'{O}/map_city.jpg'), flush=True)
