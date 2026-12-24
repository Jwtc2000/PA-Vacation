"""Roofs and doors for the garages, sheds and small houses of Port Angeles. The lidar has too few points on them to show a slope, so the map had about 2,000 as flat boxes, some as high as the
tree over them. Street photos show nearly all with a low pitched roof along the long side, so that is what they get, at the measured height; about one in seven stays flat. Which one is made up.
A building the map gives no way in (tools/p_buildings.py names one only close to a street) gets one on the wall that faces the nearest driveway, alley or street, so src/regions/pa/porch.ts can hang a door.
Run from the repo root after land_use.py; again at any time, it leaves its own roofs alone."""
import collections, glob, json, math, zlib
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; n = collections.Counter(); B = {}
for c in F.values():
    for b in c.get('b', []): B.setdefault(b['i'], b)
ring = lambda p: list(zip(p[::2], p[1::2])); P = {i: Polygon(ring(b['p'])).buffer(0) for i, b in B.items()}; ids = list(P); T = STRtree([P[i] for i in ids]); ways = {}
for c in F.values():
    for r in c.get('r', []):
        if r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc') and len(r['p']) > 3: ways[tuple(r['p'])] = LineString(ring(r['p'])).buffer(r['w'] / 2, cap_style='flat')
    for a in c.get('a', []):
        if a.get('dw') and len(a['p']) > 5: ways[tuple(a['p'])] = Polygon(ring(a['p'])).buffer(0)
W = list(ways.values()); L = STRtree(W); luck = lambda i, k: zlib.crc32(f'{i},{k}'.encode()) % 1000 / 1000


def roof(b, p):
    """A gable over the footprint's rectangle, its ridge along the long side."""
    m = p.minimum_rotated_rectangle
    if m.geom_type != 'Polygon' or p.area < .85 * m.area: return False
    a, d, e = list(m.exterior.coords)[:3]; u, v = math.dist(a, d), math.dist(d, e); t = math.atan2(d[1] - a[1], d[0] - a[0])
    if v > u: u, v, t = v, u, math.atan2(e[1] - d[1], e[0] - d[0])
    rise = v * (.17 + .08 * luck(b['i'], 2)); mid = b['e'] if b['e'] <= 4.6 or p.area > 60 and b['e'] <= 5.6 else 3.1      # higher than that is the tree over it
    e = min(max(mid - rise / 2, 2.25), 2.75 if p.area < 45 else 3.3); b.update(e=round(e, 2), tp=round(e + rise, 1), r={'t': 'g', 'r': [[round(x, 3) for x in (m.centroid.x, m.centroid.y, u, v, t % math.pi, e + rise)] + [0]]}, f=1); return True


def way_in(b, p, i):
    """The middle of the wall that looks at the nearest driveway or street, as [x, z, nx, nz, 1]."""
    q = ring(b['p']); best = None
    for a, d in zip(q, q[1:] + q[:1]):
        l = math.dist(a, d)
        if l < (3.4 if b['s'] == 'house' else 1.8): continue
        x, z = (a[0] + d[0]) / 2, (a[1] + d[1]) / 2; nx, nz = (d[1] - a[1]) / l, -(d[0] - a[0]) / l
        if p.contains(Point(x + nx * .2, z + nz * .2)): nx, nz = -nx, -nz
        s = LineString([(x + nx * .3, z + nz * .3), (x + nx * 2.6, z + nz * 2.6)])
        if any(ids[int(k)] != i for k in T.query(s, predicate='intersects')): continue      # a wall close to the next building
        o = Point(x + nx * 4, z + nz * 4); far = W[int(L.nearest(o))].distance(o) + (1.5 if l > 1.4 * p.area / l and b['s'] == 'shed' else 0)      # garages open at the gable end, all else being equal
        if best is None or far < best[0]: best = (far, x, z, nx, nz)
    return best and best[0] < 45 and [round(float(v), 3) for v in best[1:]] + [1]


done = {}
for i, b in B.items():
    if b.get('bg') or b['s'] not in ('shed', 'house'): continue
    p = P[i]; new = {}
    if b['r']['t'] == 'f' and not b['r']['u'] and 8 < p.area < 110:
        if luck(i, 1) < .15:
            if p.area < 60 and b['e'] > 4.6: b.update(e=2.8, tp=2.8, f=1); n['flat, lowered'] += 1; done[i] = b
        elif roof(b, p): n['pitched roofs'] += 1; done[i] = b
    if not b.get('en') and p.area > 5 and (w := way_in(b, p, i)): b['en'] = [w]; n['ways in for ' + ('houses' if b['s'] == 'house' else 'sheds')] += 1; done[i] = b
for f, c in F.items():
    if not any(b['i'] in done for b in c.get('b', [])): continue
    c['b'] = [done.get(b['i'], b) for b in c['b']]; open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks written'] += 1
print(dict(n))
