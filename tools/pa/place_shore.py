"""Where driftwood and rocks lie along the Port Angeles waterfront and Ediz Hook: public/data-pa/shore.bin, drawn by src/regions/pa/shore.ts.
OpenStreetMap says where the sand and gravel beaches, groynes and rock banks are. Everywhere else the ground decides: a shore that climbs steeply out of the
water is an armoured bank and gets boulders, a gentle one is a beach and gets driftwood along the high-water line and a few cobbles. The port's quays, the
piers, slipways, buildings, roads, paths and creeks are kept clear.
Each thing is four 16-bit numbers: x and z in eighths of a metre; what it is (0-2 logs, 3-8 rocks) times 256 plus its heading in 256ths of a turn; its size
in fiftieths of a metre (a log's length, a rock's longest side).
Run from the repository root:   python tools/pa/place_shore.py <folder with osm_ways.json>   (made by tools/fetch_osm.py)"""
import glob, json, math, sys
import cv2, numpy as np
from pyproj import Transformer
from scipy import ndimage as ndi
D = 'public/data-pa/'; R = json.load(open('tools/regions/pa.json')); M = json.load(open(D + 'world.json')); W, H, X0, Z0, C, SEA = M['w'], M['h'], M['x0'], M['z0'], M['cell'], M['lake']
T = np.fromfile(D + 'terrain.bin', '<u2').reshape(H, W) * M['hs'] + M['hmin']; rng = np.random.default_rng(1862)
to = Transformer.from_crs(4326, 32610, always_xy=True); els = json.load(open(sys.argv[1] + '/osm_ways.json', encoding='utf8'))['elements']; N = {}
for e in els:
    if e['type'] == 'node': x, y = to.transform(e['lon'], e['lat']); N[e['id']] = (x - R['origin'][0], R['origin'][1] - y)
cells = lambda p: np.round([[(x - X0) / C * 16, (z - Z0) / C * 16] for x, z in p]).astype(np.int32)
def paint(m, p, fill=True, grow=0.):
    q = cells(p)
    if fill and len(p) > 2: cv2.fillPoly(m, [q], 1, shift=4)
    if grow or not fill: cv2.polylines(m, [q], fill, 1, max(1, round(2 * grow / C)), shift=4)
new = lambda: np.zeros((H, W), np.uint8); beach, armour, off = new(), new(), new()
for e in els:
    t = e.get('tags', {}); p = [N[n] for n in e.get('nodes', []) if n in N]
    if e['type'] != 'way' or len(p) < 2: continue
    if t.get('natural') in ('beach', 'shingle'): paint(beach, p)
    if t.get('natural') == 'rock' or t.get('man_made') == 'groyne': paint(armour, p, len(p) > 3, 1)
    if t.get('man_made') == 'breakwater': paint(armour, p, False, 3)
    if t.get('man_made') == 'pier': paint(off, p, len(p) > 3, 4)
    if t.get('leisure') == 'slipway': paint(off, p, False, 9)
pairs = lambda a: list(zip(a[::2], a[1::2]))
for f in glob.glob(D + 'c/*.json'):
    c = json.load(open(f))
    for b in c.get('b', []): paint(off, pairs(b['p']), True, 2)
    for r in c.get('r', []): paint(off, pairs(r['p']), False, r['w'] / 2 + 1.5)
    for a in c.get('a', []):
        if a['k'] not in 'DLSWU' and not a.get('sh'): paint(off, pairs(a['p']), True, 1)
    for q in c.get('p', []) + [['', *v[:2]] for v in c.get('v', [])]: cv2.circle(off, tuple(int(v) for v in cells([q[1:3]])[0] // 16), 1, 1, -1)
for s in json.load(open(D + 'streams.json'))['s']: p = s['p']; paint(off, list(zip(p[::3], p[2::3])), False, s['w'] / 2 + 2)
# sheer quays: the port between its two docks, the marina's inner side, and the ferry's berth
for p in [[(-1060, -640), (-1060, -830), (-540, -830), (-540, -560), (-880, -560)], [(-1960, -960), (-1700, -760), (-1660, -730), (-1470, -615), (-1370, -690), (-1400, -790), (-1560, -835), (-1880, -1010)], [(-20, -350), (-20, -470), (60, -470), (60, -350)]]: paint(off, p)

lab, _ = ndi.label(T < SEA); sea = lab == np.bincount(lab.ravel())[1:].argmax() + 1
out = ndi.distance_transform_edt(~sea) * C; into = ndi.distance_transform_edt(sea) * C; d = np.where(sea, 1 - into, out - 1)
clear = cv2.dilate(off, np.ones((3, 3), np.uint8)) == 0  # a cell more, for things a few metres long
off[[0, 1, 2, -3, -2, -1]] = 1; off[:, [0, 1, 2, -3, -2, -1]] = 1; clear[:4] = clear[-4:] = clear[:, :4] = clear[:, -4:] = False  # nothing on the map's very edge
rise = ndi.maximum_filter(np.where(sea, SEA, T), 9) - SEA; steep = rise > 2.1  # climbs 2 m within 8 m
near = np.abs(d) < 60; steep = ndi.median_filter((steep & near).astype(np.uint8), 9) > 0
rock = ((steep & (beach == 0) & (d > -4) & (d < 9) & (T < SEA + 3.2)) | ((armour > 0) & (T < SEA + 4))) & (ndi.minimum_filter(T, 3) > SEA - 1.6) & clear
sand = (~steep | (beach > 0)) & (armour == 0) & (d > -2) & (d < 26) & (off == 0) & (T < SEA + 2.6) & (ndi.minimum_filter(T, 3) > SEA - 1.6)
smooth = ndi.gaussian_filter(np.clip(d, -40, 40), 4); gz, gx = np.gradient(smooth)
lump = ndi.gaussian_filter(rng.standard_normal((H, W)), 9); lump = (lump - lump[near].mean()) / lump[near].std()
ground = lambda x, z: float(ndi.map_coordinates(T, [[(z - Z0) / C], [(x - X0) / C]], order=1)[0])

def scatter(mask, gap, chance=lambda j, i: 1):
    """Points at least `gap(j, i)` apart over a mask, in random order."""
    J, I = np.nonzero(mask); o = rng.permutation(len(J)); g = {}; L = []
    for k in np.tile(o, 2):
        j, i = J[k], I[k]
        if rng.random() > chance(j, i): continue
        x = X0 + (i + rng.random() - .5) * C; z = Z0 + (j + rng.random() - .5) * C; r = gap(j, i); a, b = int(x // 8), int(z // 8)
        if any(math.hypot(x - u, z - v) < max(r, s) for m in (-1, 0, 1) for n in (-1, 0, 1) for u, v, s in g.get((a + m, b + n), ())): continue
        g.setdefault((a, b), []).append((x, z, r)); L.append((x, z, j, i))
    return L
S = []
for x, z, j, i in scatter(rock, lambda j, i: 1.5 if d[j, i] < 5 else 2.4): S.append((x, z, 3 + rng.integers(6), rng.random(), float(np.clip(rng.lognormal(.58, .27), 1, 2.8))))
big = len(S)
for x, z, j, i in scatter(sand & (T < SEA + 1.6) & (d < 14), lambda j, i: 2.4, lambda j, i: .05 + .1 * max(0, lump[j, i])): S.append((x, z, 3 + rng.integers(6), rng.random(), float(rng.uniform(.22, .65))))
small = len(S) - big
wrack = sand & clear & (T > SEA + .35) & (d > 1.5) & (d < 20); top = (d > 5) & (d < 12) & steep & clear & (T < SEA + 4) & (armour == 0)
for m, g, p in [(wrack, 3.2, lambda j, i: .16 * max(0, .55 + lump[j, i]) * (1.8 if beach[j, i] else 1)), (top, 7, lambda j, i: .12 * max(0, .4 + lump[j, i]))]:
    for x, z, j, i in scatter(m, lambda j, i: g, p):
        L = float(np.clip(rng.lognormal(1.35, .42), 1.8, 10)); y = math.atan2(-gz[j, i], gx[j, i]) + rng.normal(0, .38) + (math.pi if rng.random() < .5 else 0); fx, fz = math.sin(y), math.cos(y)
        ends = [(x + fx * L * k, z + fz * L * k) for k in (-.5, -.25, .25, .5)]
        if any(not clear[int(round((v - Z0) / C)), int(round((u - X0) / C))] for u, v in ends): continue
        h = [ground(u, v) for u, v in ends] + [ground(x, z)]
        if h[4] - (h[0] + h[3]) / 2 > .35 or abs(h[0] - h[3]) > L * .4 or min(h) < SEA + .1: continue  # would bridge a hump, stand on end or float
        S.append((x, z, rng.integers(3), y / (2 * math.pi) % 1, L))
S.sort(key=lambda s: (int(s[0] // 64), int(s[1] // 64), s[2])); o = np.array([[round(x * 8), round(z * 8), k * 256 + int(y * 256) % 256, round(s * 50)] for x, z, k, y, s in S]); assert np.abs(o).max() < 32768
o.astype('<i2').tofile(D + 'shore.bin'); print(big, 'boulders,', small, 'cobbles,', len(S) - big - small, 'logs,', o.size * 2 // 1024, 'KB')
if len(sys.argv) > 2:
    im = np.dstack([np.clip(T * 5 + 70, 0, 255)] * 3).astype(np.uint8); im[sea] = (110, 60, 30); im[off > 0] = im[off > 0] // 2 + (0, 0, 60); im[beach > 0] = (120, 200, 230)
    for x, z, k, y, s in S: j, i = int((z - Z0) / C), int((x - X0) / C); im[j, i] = (0, 255, 255) if k < 3 else (255, 255, 255) if s > .8 else (255, 160, 200)
    cv2.imwrite(sys.argv[2], im)
