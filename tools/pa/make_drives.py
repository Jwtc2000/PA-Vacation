"""Lays the driveways of Port Angeles: the city has drawn the edges of about 8,000, each open where it meets the street, a garage or a wall.
They are closed there, checked to be driveways and not the lawns between them, and added to the map's areas with `dw` set: A asphalt, C concrete, D gravel.
Trees, poles and lamps that stood in one go beside it. A third of those with room for it get a parked car (`v` with 2 as its fourth number), up by the house.
Run from the repository root, after anything that moves buildings or streets and before make_wires.py; safe to repeat.
Needs data/raw-pa/city.json (REGION=pa python ../../tools/fetch_city.py, from data/raw-pa).   python tools/pa/make_drives.py"""
import collections, glob, hashlib, json, math, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

OUT, RAW, CH = 'public/data-pa/c', 'data/raw-pa/city.json', 128
KIND = {'Paved': 'A', 'Concrete': 'C', 'Stone': 'C', 'Gravel': 'D', 'Dirt': 'D'}
SEALED = [(-715, -222)]      # gravel in the city's survey, asphalt in newer photos
FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
OPEN, REACH, MOST = 9., .7, 1500.     # an open end closes to another this near (m); how far an edge may stop short of what it meets; the largest one (m2)
n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2])); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]


def longer(p, by):
    """The line with both ends drawn on, so that it crosses what it was meant to meet."""
    def on(a, b): d = math.dist(a, b) or 1; return (a[0] + (a[0] - b[0]) / d * by, a[1] + (a[1] - b[1]) / d * by)
    return LineString([on(p[0], p[1]), *p, on(p[-1], p[-2])])


def main():
    D = json.load(open(RAW)); files = sorted(glob.glob(OUT + '/*.json')); C = {f: json.load(open(f, encoding='utf8')) for f in files}
    M = json.load(open('public/data-pa/world.json', encoding='utf8')); H = np.fromfile('public/data-pa/terrain.bin', '<u2').reshape(M['h'], M['w'])
    ground = lambda x, z: float(H[min(max(round((z - M['z0']) / M['cell']), 0), M['h'] - 1), min(max(round((x - M['x0']) / M['cell']), 0), M['w'] - 1)]) * M['hs']
    for c in C.values():
        if 'v' in c: c['v'] = [v for v in c['v'] if len(v) < 4 or v[3] != 2]
        if 'a' in c:
            c['a'] = [a for a in c['a'] if not a.get('dw')]
    raw = [q for q in D['lot'] if q['t']['Type'] == 'Driveway' and q['t']['Status'] == 'Active']; E = []
    for q in raw:
        p = [q['p'][0]] + [b for a, b in zip(q['p'], q['p'][1:]) if math.dist(a, b) > .02]
        if len(p) > 1 and LineString(p).length > .8: E.append((p, KIND.get(q['t']['Surface'], 'A')))
    kerb = [LineString(q['p']) for q in D['edge'] if len(q['p']) > 1]; houses = [g for g in (Polygon(pairs(b['p'])).buffer(0) for c in C.values() for b in c.get('b', []) if not b.get('bg')) if not g.is_empty]
    lots = [Polygon(pairs(a['p']), [pairs(h) for h in a.get('h', [])]).buffer(0) for c in C.values() for a in c.get('a', []) if a['k'] in 'PBH']
    roads = [LineString(pairs(r['p'])).buffer(r['w'] / 2, cap_style='flat') for c in C.values() for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]
    # ---- close what is open
    line = [LineString(p) for p, _ in E]; walls = [g.exterior for h in houses for g in parts(h)]; stop = line + kerb + walls; TS = STRtree(stop); ends = []; loose = []
    for i, (p, _) in enumerate(E):
        for a in (p[0], p[-1]):
            if math.dist(p[0], p[-1]) < .3: continue
            loose.append(not any(j != i and stop[j].distance(Point(a)) < REACH for j in TS.query(Point(a).buffer(REACH)))); ends.append((Point(a), i))
    TE = STRtree([e[0] for e in ends]); gap = {}
    for k, (e, _) in enumerate(ends):
        for j in sorted((j for j in TE.query(e.buffer(OPEN)) if j != k and .3 < ends[j][0].distance(e) < OPEN), key=lambda j: ends[j][0].distance(e) + (0 if loose[j] else 2))[:2 if loose[k] else 1]: gap[min(j, k), max(j, k)] = LineString([e, ends[j][0]])
    gap = list(gap.values()); n['edges'] = len(E); n['open ends'] = sum(loose); n['closed across'] = len(gap)
    faces = list(polygonize(unary_union([longer(p, 2 * REACH) for p, _ in E] + gap + kerb + walls)))
    # ---- which of the shapes are driveways
    fat = [l.buffer(.12) for l in line]; TL = STRtree(fat); TH = STRtree(houses); TR = STRtree(roads); TP = STRtree(lots); good = []; got = collections.defaultdict(list)
    for f in faces:
        if not 3 < f.area < MOST: n['too small or large'] += 1; continue
        run = {int(j): f.exterior.intersection(fat[j]).length for j in TL.query(f.exterior)}; run = {j: l for j, l in run.items() if l > .4}; L = f.exterior.length
        if not run: continue
        top = sorted(run.values(), reverse=True)
        if not (top[0] > .45 * L or len(top) > 1 and top[1] > .1 * L and sum(top) > .38 * L): n['a yard beside one'] += 1; continue
        if unary_union([houses[j] for j in TH.query(f)]).intersection(f).area > .4 * f.area: n['inside a building'] += 1; continue
        if unary_union([roads[j] for j in TR.query(f)]).intersection(f).area > .6 * f.area: n['on the street'] += 1; continue
        good.append((f, run))
    TG = STRtree([f for f, _ in good])
    for i, (f, run) in enumerate(good):     # a strip of lawn between two driveways has one on either side of it, along most of both its edges
        side = [sum(good[j][0].exterior.intersection(fat[k]).intersection(f.exterior.buffer(.05)).length for k in run) for j in TG.query(f.buffer(.05)) if j != i]
        if len([v for v in side if v > .25 * sum(run.values())]) > 1 and sum(side) > .7 * sum(run.values()): n['a lawn between two'] += 1; continue
        w = collections.Counter()
        for j, l in run.items(): w[E[j][1]] += l
        got[w.most_common(1)[0][0]].append(f); n['shapes'] += 1
    # ---- into the chunks
    whole = []
    for k, v in sorted(got.items()):
        for g in parts(unary_union([f.buffer(.04, join_style='mitre') for f in v])):
            cut = [houses[j] for j in TH.query(g)] + [lots[j] for j in TP.query(g)]; g = g.difference(unary_union(cut)) if cut else g
            for q in parts(g.buffer(-.25, join_style='mitre').buffer(.25, join_style='mitre').simplify(.08)):
                if q.area < 3: continue
                kind = 'A' if any(q.contains(Point(v)) for v in SEALED) else k; whole.append(q); n['driveways ' + k] += 1; n['m2'] += round(q.area); x0, z0, x1, z1 = q.bounds
                for i in range(math.floor((x0 - 2) / CH), math.floor((x1 + 2) / CH) + 1):
                    for j in range(math.floor((z0 - 2) / CH), math.floor((z1 + 2) / CH) + 1):
                        f = f'{OUT}/{i}_{j}.json'
                        if f not in C: continue
                        for s in parts(q.intersection(box(i * CH - 2, j * CH - 2, i * CH + CH + 2, j * CH + CH + 2))):
                            flat = lambda r: [round(float(v), 2) for c in r.coords[:-1] for v in c[:2]]; h = [flat(r) for r in s.interiors if Polygon(r).area > 1]
                            if s.area > .5: C[f].setdefault('a', []).append(dict(k=kind, p=flat(s.exterior), **({'h': h} if h else {}), dw=1))
    # ---- trees came from the canopy, so a trunk can stand in a driveway: it goes to the nearest free edge, or away when there is none
    lay = [Polygon(pairs(a['p']), [pairs(h) for h in a.get('h', [])]).buffer(0) for c in C.values() for a in c.get('a', []) if a.get('dw')]; TD = STRtree(lay)
    free = lambda p, m: not any(T.query(p.buffer(m), predicate='intersects').size for T in (TD, TH, TR, TP))
    for c in C.values():
        t = c.get('t', []); o = []
        for i in range(0, len(t), 5):
            q = t[i:i + 5]; p = Point(q[:2])
            if TD.query(p, predicate='intersects').size:
                to = next((s for r in (1, 2, 3, 4.5) for a in range(16) for s in [Point(q[0] + r * math.cos(a * math.pi / 8), q[1] + r * math.sin(a * math.pi / 8))] if free(s, .5)), None)
                if to is None: n['trees taken out'] += 1; continue
                q = [round(to.x, 2), round(to.y, 2), *q[2:]]; n['trees moved aside'] += 1
            o += q
        if 't' in c: c['t'] = o
    # ---- the city draws some poles and lamps a little off, in a driveway or on an alley: they go beside it, never so far that make_wires.py would lose them
    UP = ('pole', 'polelamp', 'streetlamp', 'lamp'); feet = [LineString(pairs(r['p'])).buffer(r['w'] / 2, cap_style='flat') for c in C.values() for r in c.get('r', []) if r['c'] in FOOT and len(r['p']) > 3]
    city = STRtree([Point(q['p']) for q in D['pole']]); trunk = STRtree([Point(t[i], t[i + 1]) for c in C.values() for t in [c.get('t', [])] for i in range(0, len(t), 5)]); TF = STRtree(feet); move = []
    tar = STRtree([LineString(pairs(r['p'])).buffer(r['w'] / 2) for c in C.values() for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3])       # round at the ends, for corners
    near = lambda s: city.geometries[city.nearest(s)].distance(s) < 4.5
    stand = [Point(q[1], q[2]) for c in C.values() for q in c.get('p', [])]; TS = STRtree(stand)
    for f, c in C.items():
        for q in c.get('p', []):
            p = Point(q[1:3])
            if q[0] not in UP or not TD.query(p, predicate='intersects').size and not any(tar.geometries[j].exterior.distance(p) > .2 for j in tar.query(p, predicate='intersects')): continue
            ring = [Point(q[1] + r * math.cos(a * math.pi / 12), q[2] + r * math.sin(a * math.pi / 12)) for r in (.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5) for a in range(24)]
            to = next((s for walk in (True, False) for s in ring if free(s, .3) and not tar.query(s, predicate='intersects').size and all(s.distance(m[2]) > .8 for m in move) and not trunk.query(s.buffer(.6), predicate='intersects').size and not (walk and TF.query(s, predicate='intersects').size)
                       and all(stand[j].distance(p) < .01 for j in TS.query(s.buffer(.8), predicate='intersects')) and ('pole' not in q[0] or near(s)) and f'{OUT}/{math.floor(s.x / CH)}_{math.floor(s.y / CH)}.json' in C), None)
            if to is None: n['poles and lamps with nowhere to go'] += 1; continue
            move.append((f, q, to)); n['poles and lamps moved aside'] += 1
    for f, q, to in move:
        C[f]['p'].remove(q); g = f'{OUT}/{math.floor(to.x / CH)}_{math.floor(to.y / CH)}.json'; C[g].setdefault('p', []).append([q[0], round(to.x, 2), round(to.y, 2), *q[3:]])
        if not C[f]['p']: del C[f]['p']
    # ---- a car in some of them: lengthways, as near the house as it fits, clear of the street, the sidewalk, trees, poles and other cars
    things = [Point(t[i], t[i + 1]).buffer(.5) for c in C.values() for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(q[1], q[2]).buffer(.45) for c in C.values() for q in c.get('p', [])]
    things += [Point(v[0], v[1]).buffer(2.6) for c in C.values() for v in c.get('v', [])]; feet = [LineString(pairs(r['p'])).buffer(r['w'] / 2 + .3, cap_style='flat') for c in C.values() for r in c.get('r', []) if r['c'] in FOOT and len(r['p']) > 3]
    street = [LineString(pairs(r['p'])) for c in C.values() for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]; TX, TF, TW = STRtree(things), STRtree(feet), STRtree(street)
    def car(x, z, u, l=4.9, w=2.1): v = (-u[1], u[0]); return Polygon([(x + u[0] * a * l / 2 + v[0] * b * w / 2, z + u[1] * a * l / 2 + v[1] * b * w / 2) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
    for q in sorted(whole, key=lambda q: q.bounds):
        cx, cz = q.representative_point().coords[0]; h = int(hashlib.md5(b'%.1f,%.1f' % (cx, cz)).hexdigest()[:8], 16)
        if h % 100 >= 45 or q.area < 14: continue
        r = list(q.minimum_rotated_rectangle.exterior.coords); a, b = sorted(((r[1][0] - r[0][0], r[1][1] - r[0][1]), (r[2][0] - r[1][0], r[2][1] - r[1][1])), key=lambda e: -math.hypot(*e)); road = street[TW.nearest(q)]
        fit = q.buffer(.2); shapely.prepare(fit); x0, z0, x1, z1 = q.bounds; spots = []
        for e in (a, b):
            d = math.hypot(*e) or 1; u = (e[0] / d, e[1] / d); v = (-u[1], u[0]); m = q.minimum_rotated_rectangle.centroid; R = math.hypot(x1 - x0, z1 - z0) / 2
            I, J = (k.ravel() for k in np.meshgrid(np.arange(-R, R + .1, .6), np.arange(-R, R + .1, .6))); X, Z = m.x + u[0] * I + v[0] * J, m.y + u[1] * I + v[1] * J; on = shapely.contains_xy(fit, X, Z)
            spots += [(-road.distance(Point(x, z)) + abs(j) * .3, x, z, u) for x, z, j in zip(X[on], Z[on], J[on]) if fit.contains(car(x, z, u))]
            if spots: break
        for _, x, z, u in sorted(spots, key=lambda s: s[0]):
            g = car(x, z, u)
            if any(T.query(g, predicate='intersects').size for T in (TX, TF, TR)) or TH.query(car(x, z, u, 5.3, 2.3), predicate='intersects').size: continue
            if max(e := [ground(x + u[0] * i + -u[1] * j, z + u[1] * i + u[0] * j) for i in (-2, 0, 2) for j in (-.8, .8)]) - min(e) > .35: n['spots too steep for a car'] += 1; continue
            f = f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
            if f not in C: continue
            if road.distance(Point(x + u[0], z + u[1])) < road.distance(Point(x - u[0], z - u[1])): u = (-u[0], -u[1])
            if h // 100 % 5 == 0: u = (-u[0], -u[1])      # most drive in nose first
            C[f].setdefault('v', []).append([round(x, 2), round(z, 2), round(math.atan2(*u), 2), 2]); n['cars parked'] += 1; break
    if '--dry' not in sys.argv:
        for f, c in C.items():
            if not c.get('a', 1): del c['a']
            s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
            if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
