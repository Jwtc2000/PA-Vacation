"""Gives Port Angeles its measured beaches and sea bed: terrain.bin, streams.json (creek mouths) and the coast on map.jpg.
The lidar the town is built from was flown over water, so the map had no beach below that day's tide and a made-up bed that fell to 4 m within a
few steps. USGS CoNED (Coastal National Elevation Database, Strait of Juan de Fuca, 1 m, public domain, NAVD88 like the rest of the map) joins
lidar of the beaches at low tide to soundings of the sea bed. It is laid in wherever the map is wet or nearly so, and fades out going up the beach.
Dry ground, streets, quays and the ground under buildings stay as they are. Anything deeper than the map can hold (hmin, 5 m of water) is
flattened there, where the water already hides it.
Run from the repository root after carve_water.py and grade_roads.py; then tools/pa/place_shore.py and tools/pa/far_woods.py. It marks world.json
("shore":1) and stops if it finds the mark: blending twice would creep up the beach. To run it again, put back the terrain.bin, streams.json, map.jpg
and world.json from before it.
  python tools/pa/shore_floor.py <folder to keep the download in> [picture.png]"""
import glob, heapq, json, os, sys
import cv2, numpy as np
from scipy import ndimage as ndi
D = 'public/data-pa/'; M = json.load(open(D + 'world.json')); W, H, X0, Z0, C, SEA = M['w'], M['h'], M['x0'], M['z0'], M['cell'], M['lake']; OX, OY = M['origin']
if M.get('shore'): sys.exit('the measured shore is already in this map')
URL = 'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/CoNED_Juan_de_Fuca_DEM_2021_9347/CoNED_Juan_de_Fuca_DEM_2021_EPSG-6339.vrt'
keep = os.path.join(sys.argv[1], f'coned_{OX + X0}_{OY - Z0}_{W}_{H}.npy')
if os.path.exists(keep): A = np.load(keep)
else:
    import rasterio; from rasterio.windows import from_bounds
    with rasterio.open('/vsicurl/' + URL) as d: A = d.read(1, window=from_bounds(OX + X0, OY - Z0 - H * C, OX + X0 + W * C, OY - Z0, d.transform))
    assert A.shape == (H * C, W * C) and A.min() > -1000, 'a hole in the survey'
    A = A.reshape(H, C, W, C).mean((1, 3)).astype(np.float32); np.save(keep, A)
T = np.fromfile(D + 'terrain.bin', '<u2').reshape(H, W) * M['hs'] + M['hmin']; T0 = T.copy()

cells = lambda p: np.round([[(x - X0) / C * 16 - 8, (z - Z0) / C * 16 - 8] for x, z in p]).astype(np.int32); pairs = lambda a, n=2: list(zip(a[::n], a[n - 1::n]))
new = lambda: np.zeros((H, W), np.uint8); street, house, creek = new(), new(), new()
def paint(m, p, fill, grow):
    if fill: cv2.fillPoly(m, [cells(p)], 1, 8, 4)
    if grow: cv2.polylines(m, [cells(p)], fill, 1, max(1, round(2 * grow / C)), 8, 4)
for f in glob.glob(D + 'c/*.json'):
    c = json.load(open(f, encoding='utf8'))
    for r in c.get('r', []): paint(street, pairs(r['p']), False, r['w'] / 2 + 1.5)
    for b in c.get('b', []): paint(house, pairs(b['p']), True, 2)
SJ = json.load(open(D + 'streams.json', encoding='utf8'))
for s in SJ['s']: paint(creek, pairs(s['p'], 3), False, s['w'] / 2 + 1)

def main_sea(h):
    lab, _ = ndi.label(h < SEA); n = np.bincount(lab.ravel()); n[0] = 0; return lab == n.argmax()
was = main_sea(T0); near = ndi.distance_transform_edt(~(was | main_sea(A))) * C
w = np.clip((1.3 - (T0 - SEA)) / 1.0, 0, 1); w = w * w * (3 - 2 * w)                    # all of it where the map is wet, none 1.3 m up
w *= np.clip((60 - near) / 30, 0, 1); w[((street > 0) | (house > 0)) & (T0 > SEA - .3)] = 0    # only by the sea; streets and quays keep their height
for j in json.load(open('src/regions/pa/fleet/decks.json')):                            # under a pier the ground stays under the planks
    m = new(); paint(m, pairs(j['p']), True, 1); A = np.where(m > 0, np.minimum(A, j['top'] - 1), A)
T = np.maximum(T0 + (A - T0) * w, M['hmin']); T = np.where(creek > 0, np.minimum(T, T0), T)

# a creek whose mouth now lies on the beach runs on over it, by the lowest way down, to the new waterline
sea = main_sea(T); longer = 0
for s in SJ['s']:
    x, y, z = s['p'][-3:]; i, k = int((x - X0) / C), int((z - Z0) / C)
    if y > SEA + .4 or sea[k, i] or not (0 < i < W - 1 and 0 < k < H - 1): continue
    best, back, heap = {(k, i): 0}, {}, [(0, k, i)]
    while heap:
        d, a, b = heapq.heappop(heap)
        if d > best[a, b]: continue
        if sea[a, b]: break
        for da, db in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            q = a + da, b + db; e = d + np.hypot(da, db) * (1 + 4 * max(0, T[q] - SEA + .3) ** 2)
            if 0 < q[0] < H - 1 and 0 < q[1] < W - 1 and e < best.get(q, 300): best[q] = e; back[q] = a, b; heapq.heappush(heap, (e, *q))
    else: print(s['n'], 'finds no way to the sea'); continue
    way = [(a, b)]
    while way[-1] in back: way.append(back[way[-1]])
    p = np.array([[x, z]] + [[X0 + (b + .5) * C, Z0 + (a + .5) * C] for a, b in way[::-1][1:]], float)
    if len(p) < 3: continue
    q = ndi.gaussian_filter1d(p, 1.5, axis=0, mode='nearest'); q[0] = p[0]; q = q[1::2] if len(q) > 4 else q[1:]
    for u, v in q: s['p'] += [round(float(u), 2), round(float(min(y, SEA + .04)), 2), round(float(v), 2)]
    m = new(); paint(m, [(x, z), *map(tuple, q)], False, 1); d = ndi.distance_transform_edt(m == 0) * C; T = np.minimum(T, np.maximum(SEA - .36 + np.maximum(0, d - s['w'] / 2) * .3, M['hmin'])) if len(q) else T
    longer += 1; print(s['n'], 'runs', round(len(p) * C), 'm further')
T = np.where((T != T0) & (street > 0) & (T0 > SEA - .3), T0, T)

# puddles left where the two surveys meet are filled: the game would show the sea in them
lab, n = ndi.label((T < SEA + .02) & ~main_sea(T)); size = np.bincount(lab.ravel(), minlength=n + 1) * C * C; T = np.where((lab > 0) & (size[lab] < 300) & (w > 0) & (creek == 0) & (near < 60) & (street == 0), SEA + .06, T)

out = np.round((T - M['hmin']) / M['hs']).clip(0, 65535).astype('<u2'); out.tofile(D + 'terrain.bin'); json.dump(SJ, open(D + 'streams.json', 'w', encoding='utf8'), separators=(',', ':'))
sea = main_sea(T); ha = lambda m: round(m.sum() * C * C / 1e4, 1); print('beach and banks gained', ha(was & ~sea), 'ha, sea gained', ha(sea & ~was), 'ha, cells changed', int((np.abs(T - T0) > .01).sum()))

# the phone map: its coast follows the new waterline
im = cv2.imread(D + 'map.jpg'); hi, wi = im.shape[:2]; big = lambda m: cv2.resize(m.astype(np.float32), (wi, hi), interpolation=cv2.INTER_LINEAR); wet, old = big(np.clip(T, SEA - 1, SEA + 1)) < SEA, big(np.clip(T0, SEA - 1, SEA + 1)) < SEA
shore = big(near) < 60; blue = im[..., 0].astype(int) - im[..., 2] > 8   # the blurred edge of the old coast as well
dry = ~wet & blue & shore & (big(creek) < .1); im[dry] = (224, 232, 235)
drown = ~old & wet & (big(house) < .1) & (big(street) < .1); im[drown] = (214, 176, 132)
if (dry | drown).any(): cv2.imwrite(D + 'map.jpg', im, [1, 86])
if len(sys.argv) > 2:
    v = np.dstack([np.clip(80 + (T - SEA) * 6, 0, 255)] * 3).astype(np.uint8); v[sea] = np.dstack([255 - (SEA - T) * 25, 190 - (SEA - T) * 35, 110 - (SEA - T) * 20]).clip(0, 255).astype(np.uint8)[sea]; v[was & ~sea] = (120, 200, 230); v[sea & ~was] = (60, 60, 230); cv2.imwrite(sys.argv[2], v)

# the lidar took masts, piles and boats over the water for trees and bushes. The water hid them; new beach must not show them.
bare = ndi.binary_dilation(was, iterations=2) & (T0 < SEA + 1) & ~sea & (creek == 0); at = lambda x, z: bare[min(H - 1, max(0, int((z - Z0) / C))), min(W - 1, max(0, int((x - X0) / C)))]; trees = 0
for f in glob.glob(D + 'c/*.json'):
    c = json.load(open(f, encoding='utf8')); t = c.get('t') or []; ok = [t[i:i + 5] for i in range(0, len(t), 5) if not at(t[i], t[i + 1])]
    if len(ok) * 5 < len(t): trees += len(t) // 5 - len(ok); c['t'] = [v for q in ok for v in q]; open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
b = open(D + 'brush.bin', 'rb').read(); bx, bz, bw, bh = (int(v) for v in np.frombuffer(b[:8], '<i2')); v = np.zeros(bw * bh, np.uint8); i, k = 8, 0   # packed as read_brush.py does
while i < len(b):
    h = b[i] >> 4
    if h: n = (b[i] & 15) + 1; v[k:k + n] = h
    else: n = ((b[i] & 15) << 8 | b[i + 1]) + 1; i += 1
    k += n; i += 1
assert k == bw * bh; gone = [q for q in np.flatnonzero(v) if at(bx + q % bw * 2 + 1, bz + q // bw * 2 + 1)]; v[gone] = 0
out = bytearray(); cut = np.concatenate([[0], np.flatnonzero(np.diff(v)) + 1]); run = np.diff(np.concatenate([cut, [v.size]]))
for h, r in zip(v[cut].tolist(), run.tolist()):
    n = 16 if h else 4096
    while r > 0: q = min(r, n); r -= q; q -= 1; out += bytes((h << 4 | q,)) if h else bytes((q >> 8, q & 255))
open(D + 'brush.bin', 'wb').write(b[:8] + bytes(out)); print('trees taken off new beach', trees, 'squares of brush', len(gone))

# squares of the map that were all water get a file of their own, or the game would take them for wilderness, draw them only close by and plant
# trees there. Rock banks and spits that stand well clear of the water are gravel, not lawn.
from shapely.geometry import Polygon, box
have = {tuple(c) for c in M['chunks']}; CH = M['chunk']; dry = was & ~sea; j, i = np.nonzero(dry); more = {(int((X0 + (a + .5) * C) // CH), int((Z0 + (b + .5) * C) // CH)) for a, b in zip(i, j)} - have
for a, b in more: open(f'{D}c/{a}_{b}.json', 'w', encoding='utf8').write('{}')
M['chunks'] += [list(c) for c in sorted(more)]; bed = ndi.binary_dilation(dry, iterations=1) & (street == 0) & (house == 0); lab, n = ndi.label(bed); high = ndi.maximum(T, lab, range(1, n + 1)); size = ndi.sum(bed, lab, range(1, n + 1)) * C * C; spots = 0
for q in range(n):
    if high[q] < SEA + 1.1 or size[q] < 200: continue
    for l in cv2.findContours((lab == q + 1).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if len(l) < 4: continue
        g = Polygon([(X0 + (a + .5) * C, Z0 + (b + .5) * C) for a, b in l[:, 0]]).buffer(1).simplify(.6); x0, z0, x1, z1 = g.bounds
        for a in range(int(x0 // CH), int(x1 // CH) + 1):
            for b in range(int(z0 // CH), int(z1 // CH) + 1):
                f = f'{D}c/{a}_{b}.json'; k = g.intersection(box(a * CH - 2, b * CH - 2, (a + 1) * CH + 2, (b + 1) * CH + 2)); k = [v for v in getattr(k, 'geoms', [k]) if v.geom_type == 'Polygon' and v.area > 4]
                if not k or not os.path.exists(f): continue
                c = json.load(open(f, encoding='utf8')); c.setdefault('a', []).extend(dict(k='G', sh=1, p=[round(o, 1) for xz in list(v.exterior.coords)[:-1] for o in xz]) for v in k); spots += len(k); open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
M['shore'] = 1; open(D + 'world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False)); print('squares added', len(more), 'pieces of gravel', spots)
