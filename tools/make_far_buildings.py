"""Distant buildings for a region that has no hand-made city ring: every building of the region's chunks as a simple box in farb.bin,
which the far view draws where the detailed chunks are not loaded. Same record as tools/make_outer.py writes for the campus.
Usage, from the project folder, after process.py and make_surround.py: REGION=pa python tools/make_far_buildings.py"""
import glob, json, math, sys, numpy as np
from shapely.geometry import Polygon
sys.path.insert(0, 'tools')
from region import R as REGION

O = REGION['out']; seen = set(); F = []
for f in sorted(glob.glob(f'{O}/c/*.json')):
    for b in json.load(open(f, encoding='utf8')).get('b', []):
        k = b.get('i') or tuple(round(v, 1) for v in b['p'][:4])
        if k in seen: continue
        seen.add(k); P = Polygon(np.array(b['p']).reshape(-1, 2)).buffer(0)
        if P.area <= 40: continue
        m = P.minimum_rotated_rectangle; c = list(m.exterior.coords); l1, l2 = math.dist(c[0], c[1]), math.dist(c[1], c[2]); s = math.sqrt(max(.35, min(1, P.area / max(m.area, 1)))); rc = int(b['rc'][1:], 16)
        F.append([m.centroid.x, b['g'], m.centroid.y, l1 * s, l2 * s, b['tp'], math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), rc >> 16, rc >> 8 & 255, rc & 255, 1 if b['r']['t'] == 'g' else 0])
F.sort(key=lambda q: -q[3] * q[4] * q[5]); A = np.array(F, np.float32); rec = np.zeros(len(A), dtype=[('v', '<i2', 7), ('c', 'u1', 4)])
rec['v'] = np.round(A[:, :7] * [4, 20, 4, 20, 20, 20, 5000]).clip(-32768, 32767); rec['c'] = A[:, 7:11]; rec.tofile(f'{O}/farb.bin'); print('far buildings', len(A), rec.nbytes)
