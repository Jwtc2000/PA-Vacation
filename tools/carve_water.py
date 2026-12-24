"""Gives a region's built map all of its sea and its creeks.
Sea: lidar flown at another tide leaves a flat shelf a little above the water level, which the game would draw as dry land. Such
shelves become sea bed, in the detailed map (terrain.bin), the coarse ground around it (outer.bin) and the relief beyond (far.bin).
Creeks: tools/regions/<region>-creeks.json (made by fetch_creeks.py) gives rough lines. Each is moved to the bottom of its ravine,
given a water surface that only ever falls, and a shallow bed is cut for it, except under roads, buildings and embankments, where it
runs in a pipe. The open stretches go to streams.json, which src/world/streams.ts draws.
Run from the repository root, after make_ridge.py and before grade_roads.py, with REGION set; safe to repeat: a second run reads its own streams.json and
only cuts what is not cut yet.   REGION_ANY_DIR=1 REGION=pa python tools/carve_water.py"""
import json, glob, math, os, collections, numpy as np, cv2
from scipy import ndimage as ndi
from shapely.geometry import LineString, Polygon, Point, box
from shapely.strtree import STRtree
from pyproj import Transformer
from region import R as REGION, NAME, OX, OY

O = REGION['out']; M = json.load(open(O + '/world.json', encoding='utf8')); LAKE = M['lake']; CELL = M['cell']; CH = M['chunk']; W, H = M['w'], M['h']
x0, z0 = M['x0'], M['z0']; T = np.fromfile(O + '/terrain.bin', '<u2').reshape(H, W) * M['hs'] + M['hmin']; T0 = T.copy()

# ---------------- sea
sea = T < LAKE + .12
flat = (T < LAKE + .8) & (ndi.maximum_filter(T, 3) - ndi.minimum_filter(T, 3) < .03)
lab, n = ndi.label(flat & ~sea); size = np.bincount(lab.ravel()); touch = np.unique(lab[ndi.binary_dilation(sea, iterations=4)])
shelf = np.isin(lab, [k for k in touch if k and size[k] * CELL * CELL > 5000])
if shelf.any(): shelf = ndi.binary_dilation(shelf, iterations=3) & (T < T[shelf].max() + .05) & ~sea
wet = ndi.binary_closing(sea | shelf, iterations=2) & (T < LAKE + .8) | sea | shelf
if shelf.any():
    bed = LAKE - np.minimum(.25 + ndi.distance_transform_edt(np.pad(wet, 1, constant_values=True))[1:-1, 1:-1] * CELL * .22, 4); T = np.where(wet, np.minimum(T, bed), T)
new = wet & ~sea; print('sea added', round(new.sum() * CELL * CELL / 1e4, 1), 'ha')


def drown(h, wrap=False):
    """Sea level shelves reached from open water, in a coarser grid of heights. wrap: the columns go round in a circle."""
    lo = h < LAKE + .8; g = np.hstack([lo, lo]) if wrap else lo; deep = h < LAKE - .5; lab, _ = ndi.label(g); hit = np.unique(lab[np.hstack([deep, deep]) if wrap else deep]); m = np.isin(lab, hit[hit > 0]) & g
    return (m[:, :h.shape[1]] | m[:, h.shape[1]:] if wrap else m) & ~(h < LAKE - .5)


o = M['outer']; f = O + '/outer.bin'; D = np.fromfile(f, '<u2').reshape(o['h'], o['w']); m = drown(D * o['hs'] + o['hmin'])
if m.any(): D[m] = round((LAKE - 2 - o['hmin']) / o['hs']); D.tofile(f)
print('sea added around the map', round(m.sum() * o['cell'] ** 2 / 1e4), 'ha')
j = json.load(open(O + '/far.json')); D = np.fromfile(O + '/far.bin', '<i2'); A, NR, N = j['A'], len(j['rad']), j['rn']['n']; ring = D[:A * NR].reshape(NR, A); m = drown(ring / 8., True)
if m.any(): ring[m] = round((LAKE - 2) * 8); D.tofile(O + '/far.bin')
print('relief points put under water', int(m.sum()))

# ---------------- creeks
CK = f'tools/regions/{NAME}-creeks.json'; SF = O + '/streams.json'; again = os.path.exists(SF); runs = json.load(open(SF))['s'] if again else []
files = {f: json.load(open(f, encoding='utf8')) for f in glob.glob(O + '/c/*.json')}
FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
road = [LineString(list(zip(r['p'][::2], r['p'][1::2]))).buffer(r['w'] / 2 + (.4 if r['c'] in FOOT else 1.8)) for c in files.values() for r in c.get('r', []) if len(r['p']) > 3]
solid = road + [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(.8) for c in files.values() for b in c.get('b', [])]; ST = STRtree(solid)
blocked = lambda x, z: any(solid[k].contains(Point(x, z)) for k in ST.query(Point(x, z)))
G = ndi.gaussian_filter(T, .6)
samp = lambda g, x, z: ndi.map_coordinates(g, [(np.asarray(z) - z0) / CELL - .5, (np.asarray(x) - x0) / CELL - .5], order=1, mode='nearest')


STEP, REACH = 3., 18
if not again and os.path.exists(CK):
    fwd = Transformer.from_crs(4326, 32610, always_xy=True); J = json.load(open(CK, encoding='utf8')); loc = lambda p: [(a - OX, OY - b) for a, b in (fwd.transform(*q) for q in p)]
    pipes = [LineString(loc(p)).buffer(14, cap_style='flat') for p in J['culverts'] if len(p) > 1]; area = box(x0 + 30, z0 + 30, x0 + W * CELL - 30, z0 + H * CELL - 30)
    for c in J['creeks']:
        l = LineString(loc(c['p'])).intersection(area)
        for l in getattr(l, 'geoms', [l]):
            if l.length < 60: continue
            n = int(l.length / STEP) + 1; P = np.array([l.interpolate(i * STEP).coords[0] for i in range(n)]); sm = ndi.gaussian_filter1d(P, 4, axis=0, mode='nearest')
            t = np.gradient(sm, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; nr = np.stack([-t[:, 1], t[:, 0]], 1); off = np.arange(-REACH, REACH + 1.)
            # the cheapest way down the ravine: low ground, no sudden steps sideways
            E = samp(G, sm[:, :1] + nr[:, :1] * off, sm[:, 1:] + nr[:, 1:] * off); E = E - E.min(1, keepdims=True) + np.abs(off) * .012; cost = E[0]; back = []; dd = np.abs(off[:, None] - off[None]); dd = np.where(dd > 3, 1e3, dd * .12)
            for i in range(1, n): q = cost[None] + dd; k = q.argmin(1); back.append(k); cost = q[np.arange(len(off)), k] + E[i]
            k = int(cost.argmin()); path = [k]
            for b in back[::-1]: k = int(b[k]); path.append(k)
            Q = sm + nr * ndi.gaussian_filter1d(off[path[::-1]], 1.5, mode='nearest')[:, None]; Q = ndi.gaussian_filter1d(Q, 1, axis=0, mode='nearest')
            raw = samp(T0, Q[:, 0], Q[:, 1]); med = ndi.median_filter(raw, 5, mode='nearest'); y = np.minimum.accumulate(np.minimum(ndi.grey_opening(med, 31, mode='nearest'), med)); y = np.minimum(ndi.gaussian_filter1d(y, 2, mode='nearest'), y + .1) - .06
            salt = samp(wet.astype(np.float32), Q[:, 0], Q[:, 1]) > .5; end = int(np.argmax(salt)) + 3 if salt.any() else n; y = np.maximum(y, LAKE + .04)
            shut = np.array([raw[i] > y[i] + 1.3 or blocked(*Q[i]) or any(p.contains(Point(Q[i])) for p in pipes) for i in range(n)]); shut[end:] = True; shut = ~ndi.binary_opening(~shut, np.ones(5)); i = 0; kept = 0   # nothing shorter than 15 m
            while i < n:
                if shut[i]: i += 1; continue
                e = i
                while e < n and not shut[e]: e += 1
                if (e - i) * STEP < 60 and e < end: i = e; continue   # a scrap between two pipes, not at the sea
                a, b = max(0, i - 1), min(n, e + 1); runs.append(dict(n=c['n'], w=c['w'], p=[round(float(v), 2) for k in range(a, b) for v in (Q[k][0], y[k], Q[k][1])])); kept += (e - i) * STEP; i = e
            print(c['n'], round(n * STEP), 'm, open', round(kept), 'm, from', round(float(y[0]), 1), 'to', round(float(y[min(end, n) - 1]), 1), 'm')

# the bed: .4 m of water in the middle, banks sloping up to the ground that is there, steeply, so the ravine's own sides stay. Road surfaces keep their height.
DEEP, BANK = .4, 1.4; cut = 0
for s in runs:
    p = np.array(s['p']).reshape(-1, 3); w = s['w']
    for u, v in zip(p, p[1:]):
        ca, cb = sorted((u[0], v[0])); ra, rb = sorted((u[2], v[2])); C, Rr = np.meshgrid(np.arange(max(0, int((ca - 10 - x0) / CELL)), min(W, int((cb + 10 - x0) / CELL) + 1)), np.arange(max(0, int((ra - 10 - z0) / CELL)), min(H, int((rb + 10 - z0) / CELL) + 1)))
        X, Z = x0 + (C + .5) * CELL, z0 + (Rr + .5) * CELL; dx, dz = v[0] - u[0], v[2] - u[2]; k = np.clip(((X - u[0]) * dx + (Z - u[2]) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); d = np.hypot(X - u[0] - k * dx, Z - u[2] - k * dz)
        g = u[1] + (v[1] - u[1]) * k - DEEP + np.maximum(0, d - w / 2) * BANK; t = T[Rr, C]; hit = (d < w / 2 + 5) & (g < t)
        if hit.any():
            hit &= ~np.array([[bool(h_) and blocked(xx, zz) for h_, xx, zz in zip(*q)] for q in zip(hit, X, Z)]); T[Rr[hit], C[hit]] = g[hit]; cut += int(hit.sum())
print('creek bed cells cut', cut)
np.round((T - M['hmin']) / M['hs']).clip(0, 65535).astype('<u2').tofile(O + '/terrain.bin')
json.dump({'s': runs}, open(SF, 'w', encoding='utf8'), separators=(',', ':'))

# gravel beds instead of lawn, and no trees or street furniture standing in the water
n = collections.Counter(); wetp = [LineString(list(zip(s['p'][::3], s['p'][2::3]))).buffer(s['w'] / 2) for s in runs]; WT = STRtree(wetp) if wetp else None
r1 = lambda q: [round(v, 2) for p in q for v in p]
for f, c in files.items():
    i, k = map(int, os.path.basename(f)[:-5].split('_')); bx = box(i * CH - 2, k * CH - 2, (i + 1) * CH + 2, (k + 1) * CH + 2); near = [wetp[q] for q in WT.query(bx)] if WT else []; was = json.dumps(c, sort_keys=True)
    ar = [a for a in c.get('a', []) if not a.get('cr')]
    for g in near:
        q = g.buffer(.7).intersection(bx)
        for q in getattr(q, 'geoms', [q]):
            if q.geom_type == 'Polygon' and q.area > .5: ar.append(dict(k='G', p=r1(list(q.simplify(.1).exterior.coords)[:-1]), cr=1)); n['bed pieces'] += 1
    if ar: c['a'] = ar
    if near and c.get('t'):
        t = c['t']; keep = [t[q:q + 5] for q in range(0, len(t), 5) if not any(g.contains(Point(t[q], t[q + 1])) for g in near)]; n['trees dropped'] += len(t) // 5 - len(keep); c['t'] = [v for q in keep for v in q]
    if near and c.get('p'): keep = [p for p in c['p'] if not any(g.contains(Point(p[1], p[2])) for g in near)]; n['props dropped'] += len(c['p']) - len(keep); c['p'] = keep
    if json.dumps(c, sort_keys=True) != was: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(dict(n))

# the phone map: the same blue as the rest of its water
if new.any() or not again:
    im = cv2.imread(O + '/map.jpg'); s = im.shape[1] / (W * CELL); BLUE = (214, 176, 132)
    seam = ndi.binary_dilation(new, iterations=3) & wet   # the land edge the shelf had on the map
    im[cv2.resize(seam.astype(np.uint8), (im.shape[1], im.shape[0]), interpolation=0) > 0] = BLUE
    for r in runs: cv2.polylines(im, [np.round((np.array(r['p']).reshape(-1, 3)[:, ::2] - [x0, z0]) * s * 8).astype(np.int32)], False, BLUE, max(2, round(r['w'] * s)), 16, 3)
    cv2.imwrite(O + '/map.jpg', im, [1, 86])
