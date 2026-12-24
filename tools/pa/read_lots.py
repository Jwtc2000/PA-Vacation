"""Finds paved ground the map leaves out: parking lots, yards of shops, wide driveways that the game would draw as lawn. The laser of the 2017 USGS lidar sees grass bright
and asphalt dark, whatever the season, so dark, even patches beside buildings that no street, lot or path of the map covers are pavement.
Writes tools/regions/pa-lots.json, for make_lots.py. Run from the repository root with make_lots.py's own patches taken out (make_lots.py --clear); about 3 minutes and
4 GB of memory the first time (needs laspy[lazrs]), then 20 seconds.   python3 tools/pa/read_lots.py
--zones looks only at land marked for shops and works (tools/regions/pa-zones.json), where a yard needs no building or drive beside it, and keeps every patch elsewhere as it is."""
import glob, json, os, re, sys, time
import cv2, numpy as np
from scipy import ndimage as ndi
from shapely.geometry import Polygon
from shapely.strtree import STRtree

CACHE, YARDS, OUT = 'data/cache/pa-dark.npz', 'data/cache/pa-yards.npz', 'tools/regions/pa-lots.json'; R = json.load(open('tools/regions/pa.json')); OX, OZ = R['origin']
PAVED, GRAVEL, DARKEST = 40500, 43500, 22000      # the laser's echo: asphalt is about 35,800 here, lawn 51,000

ZONES = '--zones' in sys.argv
WIDE = {(950, 2066): 'P', (1917, 684): 'P', (-2397, -1271): 'P', (3078, 1969): 'D', (-1163, -629): 'D', (1946, 322): 'P', (-3639, 1865): 'P', (1963, 485): 'P', (-1322, -694): 'P', (3445, 1601): 'P', (-1145, -432): 'P', (903, -2500): 'D', (1808, 115): 'P', (-2956, 2260): 'D', (-1688, -696): 'P', (-1258, -518): 'P', (1770, 435): 'P', (2003, 353): 'D', (2118, 394): 'D', (3341, 1493): 'P', (1779, 310): 'P', (-782, -88): 'P', (-452, 1949): 'P'}      # yards with few buildings beside them, told from beaches and bare fields by eye on aerial photos


def lidar(H, W, x, z):
    import laspy, requests
    from laspy.copc import Bounds
    L, x0, y1 = R['lidar'], OX + x, OZ - z; x1, y0 = x0 + W, y1 - H; S, N = np.zeros(H * W), np.zeros(H * W)
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
        if not (v[0] < x1 and v[1] > x0 and v[2] < y1 and v[3] > y0): continue
        for k in range(4):
            try:
                with laspy.CopcReader.open(L['base'] + n.strip()) as r: q = r.query(Bounds(mins=np.array([x0, y0]), maxs=np.array([x1, y1])))
                break
            except Exception as e: err = e; time.sleep(3 * (k + 1))
        else: raise SystemExit(f'could not read {n}: {err}')
        m = (np.asarray(q.classification) == 2) & (np.asarray(q.number_of_returns) == 1); u, w, i = (np.asarray(q.x)[m] - x0).astype(int), (y1 - np.asarray(q.y)[m]).astype(int), np.asarray(q.intensity)[m].astype(float)
        k = (u >= 0) & (u < W) & (w >= 0) & (w < H); j = w[k] * W + u[k]; S += np.bincount(j, i[k], H * W); N += np.bincount(j, minlength=H * W)
    np.savez_compressed(CACHE, m=(S / np.maximum(N, 1)).astype(np.float32).reshape(H, W), n=np.minimum(N, 255).astype(np.uint8).reshape(H, W))


def main():
    Y = np.load(YARDS); X0, Z0 = map(int, Y['at']); n = Y['n']; H, W = n.shape[:2]      # read_yards.py's grid, and what stands on it
    if not os.path.exists(CACHE): lidar(H, W, X0, Z0)
    D = np.load(CACHE); I, ok = D['m'], D['n'] > 0; sx, sz = R.get('lidar_shift', [0, 0]) if isinstance(R.get('lidar_shift'), list) else (0, 0)
    F = lambda p: np.round((np.array(p).reshape(-1, 2) + [sx, sz] - [X0, Z0] - .5) * 16).astype(np.int32); taken, bld, way = (np.zeros((H, W), np.uint8) for _ in range(3))
    for f in glob.glob('public/data-pa/c/*.json'):
        c = json.load(open(f, encoding='utf8'))
        for r in c.get('r', []):
            foot = r['c'] in ('foo', 'pat', 'ste', 'ped', 'cyc')
            for m in (taken,) if foot else (taken, way): cv2.polylines(m, [F(r['p'])], False, 1, max(1, round(r['w'])), 8, 4)
        for a in c.get('a', []):
            for m in (taken, way) if a['k'] in 'PA' else (taken,) if a['k'] != 'U' else (): cv2.fillPoly(m, [F(q) for q in [a['p'], *a.get('h', [])]], 1, 8, 4)
        for b in c.get('b', []): cv2.fillPoly(bld, [F(b['p'])], 1, 8, 4)
    zone = np.zeros((H, W), np.uint8)
    for z in json.load(open('tools/regions/pa-zones.json', encoding='utf8'))['zones'] if ZONES else []: cv2.fillPoly(zone, [F(q) for q in [z['p'], *z.get('h', [])]], 1, 8, 4)
    if ZONES: taken |= 1 - zone      # patches end where the zone does
    g = lambda s: ndi.gaussian_filter(np.where(ok, I, 0), s) / np.maximum(ndi.gaussian_filter(ok.astype(float), s), 1e-3); sm = g(1.6); has = np.maximum(ndi.uniform_filter(ok * 1., 7), 1e-3); v = np.where(ok, I, 0).astype(float)
    rough = np.sqrt(np.maximum(0, ndi.uniform_filter(v ** 2, 7) / has - (ndi.uniform_filter(v, 7) / has) ** 2)); trees = ndi.uniform_filter((n[:, :, 4:].sum(2) > 0).astype(float), 9)
    free = ~((taken | bld) > 0); u = (sm < GRAVEL) & (sm > DARKEST) & (ndi.uniform_filter(ok * 1., 5) > .4) & (trees < .35) & free; E = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    u = cv2.morphologyEx(u.astype(np.uint8), cv2.MORPH_CLOSE, E(3)) & free; u = cv2.morphologyEx(u.astype(np.uint8), cv2.MORPH_OPEN, E(5)); N, L, st, _ = cv2.connectedComponentsWithStats(u, connectivity=4); nb, nw = ndi.distance_transform_edt(bld == 0), ndi.distance_transform_edt(way == 0); out = []; eye = {int(L[z - Z0, x - X0]): k for (x, z), k in WIDE.items()}; eye.pop(0, None)
    for i in range(1, N):
        x, y, w, h, a = st[i]
        if a < (40 if ZONES else 60): continue
        s = (slice(y, y + h), slice(x, x + w)); m = L[s] == i; inz = zone[s][m].mean() > .5
        if ZONES and not inz: continue
        if i not in eye and not (ZONES and trees[s][m].mean() < .3) and ((nb[s][m] < 25).mean() < .5 or trees[s][m].mean() > .2 or nw[s][m].min() > 4 or np.median(rough[s][m]) > 9000): continue
        big = cv2.resize(np.pad(m, 2).astype(np.float32), None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR); cs, hi = cv2.findContours((cv2.GaussianBlur(big, (0, 0), 2.4) > .42).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        ring = lambda c: [round(float(q), 1) for p in cv2.approxPolyDP(c, 2.6, True)[:, 0] for q in ((p[0] + .5) / 4 - 2 + x + X0 - sx, (p[1] + .5) / 4 - 2 + y + Z0 - sz)]
        for j, c in enumerate(cs):
            if hi[0][j][3] >= 0 or cv2.contourArea(c) < 50 * 16: continue
            holes = [ring(cs[k]) for k in range(len(cs)) if hi[0][k][3] == j and cv2.contourArea(cs[k]) > 6 * 16]; p = ring(c)
            if len(p) >= 6: out.append(dict(k=eye.get(i) or ('P' if np.median(sm[s][m]) < PAVED else 'D'), p=p, **({'y': 1} if i in eye else {}), **({'h': [q for q in holes if len(q) >= 6]} if holes else {})))
    if ZONES:
        G = lambda a: Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(0); new = [G(a) for a in out]; T = STRtree(new); old = json.load(open(OUT, encoding='utf8'))['lots']
        out += [a for a in old if sum(new[i].intersection(G(a)).area for i in T.query(G(a), predicate='intersects')) < .5 * G(a).area]
    out.sort(key=lambda a: a['p']); print(len(out), 'patches,', sum(a['k'] == 'D' for a in out), 'of them gravel')
    open(OUT, 'w').write('{"about":"Paved and gravel ground the map leaves out, from the echo of the 2017 USGS lidar (read_lots.py): P asphalt or concrete, D gravel, y a yard and not a car park; outlines in game metres.",\n"lots":[\n' + ',\n'.join(json.dumps(a, separators=(',', ':')) for a in out) + '\n]}\n')


if __name__ == '__main__': main()
