"""Puts the retaining walls of tools/regions/pa-retaining.json (read_retaining.py) on the Port Angeles map, as `rw` in world.json, which src/regions/pa/retaining.ts builds and holds the ground level beside.
A wall stops where a street, a path or a building is in its way. It gets a pipe railing where people walk or drive along its top, as on every one that street photos show. The walls OpenStreetMap has in the same place go.
Run from the repository root after grade_roads.py, make_lots.py and place_city.py, before tools/skate/make_rails.py; safe to repeat. Needs numpy and shapely.   python tools/pa/make_retaining.py"""
import collections, glob, json, math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

OUT = 'public/data-pa/'; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); LEAST, RAIL = 5, 1.2          # metres: the shortest piece kept, the lowest wall with a railing
M = json.load(open(OUT + 'world.json', encoding='utf8')); G = np.fromfile(OUT + 'terrain.bin', '<u2')[:M['w'] * M['h']].reshape(M['h'], M['w']) * M['hs'] + M['hmin']; n = collections.Counter()
line = lambda p: LineString(list(zip(p[::2], p[1::2])))


def ground(x, z):
    c, r = (x - M['x0']) / M['cell'] - .5, (z - M['z0']) / M['cell'] - .5; i, j = int(c), int(r); a, b = c - i, r - j
    return float((G[j, i] * (1 - a) + G[j, i + 1] * a) * (1 - b) + (G[j + 1, i] * (1 - a) + G[j + 1, i + 1] * a) * b)


C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + 'c/*.json'))}; stop, walk, paved, lane = [], [], [], {}
FLIGHTS = [(p[i:i + 2], p[i + 2:i + 4]) for c in C.values() for s in c.get('s', []) for p in [s['p']] for i in range(0, len(p) - 3, 2) if math.dist(p[i:i + 2], p[i + 2:i + 4]) > .3]
for c in C.values():
    for r in c.get('r', []):
        if len(r['p']) < 4 or r.get('x'): continue
        if r['c'] in FOOT: walk.append((line(r['p']), r['w']))
        else: stop.append(line(r['p']).buffer(r['w'] / 2 + .15)); lane[len(stop) - 1] = line(r['p']) if r['c'] == 'ser' else None; paved.append(line(r['p']).buffer(r['w'] / 2))
    stop += [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(.4) for b in c.get('b', [])]; paved += [Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(0) for a in c.get('a', []) if a['k'] in 'PA' and len(a['p']) > 5]
paved += [l.buffer(w / 2) for l, w in walk]; TS, TW, TP = STRtree(stop), STRtree([l for l, _ in walk]), STRtree(paved); walls = []
for w in json.load(open('tools/regions/pa-retaining.json', encoding='utf8'))['walls']:
    p = np.array(w['p']).reshape(-1, 4); l = LineString(p[:, :2]); s = np.array([l.project(Point(q)) for q in p[:, :2]]); s = np.maximum.accumulate(s)
    cut = [stop[k] for k in TS.query(l, predicate='intersects') if not lane.get(k) or lane[k].intersects(l)]          # a lane that ends beside a wall does not go through it
    cut += [l.intersection(walk[k][0]).buffer(walk[k][1] / 2 + .3) for k in TW.query(l, predicate='intersects')]; left = l.difference(unary_union(cut)) if cut else l
    for g in getattr(left, 'geoms', [left]):
        if g.length < LEAST: n['pieces dropped'] += 1; continue
        a, b = sorted((l.project(Point(g.coords[0])), l.project(Point(g.coords[-1])))); at = sorted({round(a, 2), round(b, 2), *(round(float(v), 2) for v in s if a + 1 < v < b - 1)}); o, rail, high = [], 0, []
        for v in at:
            q, e = l.interpolate(v), .5; u, t = l.interpolate(max(v - e, 0)), l.interpolate(min(v + e, l.length)); d = math.hypot(t.x - u.x, t.y - u.y) or 1; nx, nz = -(t.y - u.y) / d, (t.x - u.x) / d; lo, hi = (float(np.interp(v, s, p[:, k])) for k in (2, 3))
            for k, side in ((0, -3.5), (1, 4)):          # where the game's ground lies a little off the survey, as graded streets do, the wall goes by the game's
                y = ground(q.x + nx * side, q.y + nz * side)
                if abs(y - (hi if k else lo)) < .35: lo, hi = (lo, y) if k else (y, hi)
            for (ax, az), (bx, bz) in FLIGHTS:          # a public stair beside its top goes down along it: the ground behind the wall may not bury the steps
                L = math.hypot(bx - ax, bz - az); t = ((q.x - ax) * (bx - ax) + (q.y - az) * (bz - az)) / L ** 2; k = min(1, max(0, t)); dx, dz = ax + (bx - ax) * k - q.x, az + (bz - az) * k - q.y
                if math.hypot(dx, dz) < 3 and dx * nx + dz * nz > 0: hi = max(lo + .3, min(hi, ground(ax, az) * (1 - k) + ground(bx, bz) * k - .15)); n['kept under a stair'] += 1
            o += [round(q.x, 2), round(q.y, 2), round(lo, 2), round(hi, 2)]; high.append(hi - lo); rail += len(TP.query(Point(q.x + nx * 2, q.y + nz * 2).buffer(1.6), predicate='intersects')) > 0
        while len(high) > 2 and high[0] < .5: high, o = high[1:], o[4:]          # an end that has run out
        while len(high) > 2 and high[-1] < .5: high, o = high[:-1], o[:-4]
        if min(high) < .3 or np.median(high) < .8: n['too low here'] += 1; continue
        rail = int(rail >= len(high) / 2 and np.median(high) >= RAIL); walls.append([rail, *o]); n['walls'] += 1; n['metres'] += round(b - a); n['with a railing'] += rail
if any(M.get('rw') or [0]) or walls: M['rw'] = walls
open(OUT + 'world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
near = unary_union([LineString([(w[i], w[i + 1]) for i in range(1, len(w), 4)]).buffer(2.5) for w in walls])
for f, c in C.items():
    keep = [w for w in c.get('w', []) if w['k'] != 'wall' or (l := line(w['p'])).intersection(near).length < .5 * l.length]
    if len(keep) != len(c.get('w', [])): n['walls it had'] += len(c['w']) - len(keep); c['w'] = keep; json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(dict(n))
