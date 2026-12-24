"""Finds lawns and planting beds inside what the map draws as one big paved lot: the reverse of read_lots.py, from the same echo of the 2017 USGS lidar, which sees grass and
soil bright and asphalt dark. New concrete is bright too, so NOT lists the patches that aerial photos show to be concrete or a roof, and WHOLE the lots that are all lawn.
Writes tools/regions/pa-beds.json, for make_beds.py. Run from the repository root after read_lots.py, which leaves its lidar grid in data/cache.   python3 tools/pa/read_beds.py"""
import glob, json, math, os
import cv2, numpy as np
from scipy import ndimage as ndi

OUT = 'tools/regions/pa-beds.json'; R = json.load(open('tools/regions/pa.json')); GRASS, EDGE, LEAST = 46500, 43400, 44      # the laser's echo: lawn is about 51,000, asphalt 35,800
KEPT = json.load(open(OUT, encoding='utf8')); NOT, WHOLE = KEPT['not'], KEPT['whole']      # kept by hand: middles of patches that are something else, and points in lots that are lawn all over


def main():
    Y = np.load('data/cache/pa-yards.npz'); X0, Z0 = map(int, Y['at']); up = Y['n']; H, W = up.shape[:2]; D = np.load('data/cache/pa-dark.npz'); I, ok = D['m'], D['n'] > 0
    F = lambda p: np.round((np.array(p).reshape(-1, 2) - [X0, Z0] - .5) * 16).astype(np.int32); lot, no = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8); whole, out = {}, []
    C = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))]
    for c in C:
        for a in c.get('a', []):
            if a['k'] == 'P' and not a.get('af'):
                whole[tuple(a['p'])] = a; q = np.array(a['p']).reshape(-1, 2) - [X0, Z0]; x, y = np.maximum(np.floor(q.min(0)).astype(int) - 2, 0); u, v = np.ceil(q.max(0)).astype(int) + 3; m = np.zeros((max(1, v - y), max(1, u - x)), np.uint8); G = lambda p: F(p) - np.array([x, y], np.int32) * 16
                cv2.fillPoly(m, [G(p) for p in [a['p'], *a.get('h', [])]], 1, 8, 4); s = lot[y:v, x:u]; s |= m[:s.shape[0], :s.shape[1]]
    for c in C:
        for a in c.get('a', []):
            if a['k'] in 'GL' and not a.get('bd') and not a.get('cr') or a['k'] == 'C' and not a.get('cy') and not a.get('dw'): cv2.fillPoly(no, [F(a['p'])], 1, 8, 4)
        for q in c.get('ti', []): cv2.fillPoly(no, [F(q)], 1, 8, 4)
        for r in c.get('r', []): cv2.polylines(no, [F(r['p'])], False, 1, max(1, round(r['w'])), 8, 4)
        for b in c.get('b', []): cv2.fillPoly(no, [F(b['p'])], 1, 8, 4)
    for q in WHOLE:
        for a in whole.values():
            if cv2.pointPolygonTest(np.float32(a['p']).reshape(-1, 2), (float(q[0]), float(q[1])), False) >= 0: out.append(dict(k='L', p=a['p'], **({'h': a['h']} if a.get('h') else {}))); cv2.fillPoly(no, [F(a['p'])], 1, 8, 4)
    g = lambda s: ndi.gaussian_filter(np.where(ok, I, 0), s) / np.maximum(ndi.gaussian_filter(ok * 1., s), 1e-3); sm = g(1.1); on = (lot > 0) & (no == 0); E = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    u = cv2.morphologyEx((on & ok & (sm > GRASS)).astype(np.uint8), cv2.MORPH_CLOSE, E(3)) & on; u = cv2.morphologyEx(u.astype(np.uint8), cv2.MORPH_OPEN, E(3)); u = ndi.binary_dilation(u > 0, iterations=2, mask=on & (sm > EDGE)); u = ndi.binary_fill_holes(u) & on
    n, L, st, mid = cv2.connectedComponentsWithStats(u.astype(np.uint8), connectivity=4); low = up[:, :, 0:4].sum(2) > 0
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < LEAST or any(math.dist(mid[i] + [X0, Z0], q) < 6 for q in NOT): continue
        s = (slice(y, y + h), slice(x, x + w)); m = L[s] == i; wide = 2 * ndi.distance_transform_edt(np.pad(m, 1)).max(); shrubs = low[s][m].mean()
        big = cv2.resize(np.pad(m, 2).astype(np.float32), None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR); cs, hi = cv2.findContours((cv2.GaussianBlur(big, (0, 0), 3) > .42).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        ring = lambda c: [round(float(q), 1) for p in cv2.approxPolyDP(c, 2.2, True)[:, 0] for q in ((p[0] + .5) / 4 - 2 + x + X0, (p[1] + .5) / 4 - 2 + y + Z0)]
        for j, c in enumerate(cs):
            if hi[0][j][3] >= 0 or cv2.contourArea(c) < 18 * 16: continue
            holes = [ring(cs[k]) for k in range(len(cs)) if hi[0][k][3] == j and cv2.contourArea(cs[k]) > 6 * 16]; p = ring(c)
            if len(p) >= 6: out.append(dict(k='S' if shrubs > .3 and wide < 9 else 'L', p=p, **({'h': [q for q in holes if len(q) >= 6]} if holes else {})))
    out.sort(key=lambda a: a['p']); print(len(out), 'patches,', sum(a['k'] == 'S' for a in out), 'of them planted;', sum(int(cv2.contourArea(np.float32(a['p']).reshape(-1, 2))) for a in out), 'm2')
    open(OUT, 'w').write('{"about":"Lawns (L) and planting beds (S) inside paved lots, from the echo of the 2017 USGS lidar (read_beds.py); outlines in game metres. not: middles of patches that are concrete or a roof, by eye. whole: points in lots that are lawn all over, by eye.",\n"not":' + json.dumps(NOT) + ',\n"whole":' + json.dumps(WHOLE) + ',\n"beds":[\n' + ',\n'.join(json.dumps(a, separators=(',', ':')) for a in out) + '\n]}\n')


if __name__ == '__main__': main()
