"""Lays the driveways of Port Angeles: the city has drawn the edges of about 8,000, each open where it meets the street, a garage or a wall.
They are closed there, checked to be driveways and not the lawns between them, and added to the map's areas with `dw` set: A asphalt, C concrete, D gravel.
Run from the repository root, after anything that moves buildings or streets and before make_wires.py; safe to repeat.
Needs data/raw-pa/city.json (REGION=pa python ../../tools/fetch_city.py, from data/raw-pa).   python tools/pa/make_drives.py"""
import collections, glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

OUT, RAW, CH = 'public/data-pa/c', 'data/raw-pa/city.json', 128
KIND = {'Paved': 'A', 'Concrete': 'C', 'Stone': 'C', 'Gravel': 'D', 'Dirt': 'D'}; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
OPEN, REACH, MOST = 9., .7, 1500.     # an open end closes to another this near (m); how far an edge may stop short of what it meets; the largest one (m2)
n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2])); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]


def longer(p, by):
    """The line with both ends drawn on, so that it crosses what it was meant to meet."""
    def on(a, b): d = math.dist(a, b) or 1; return (a[0] + (a[0] - b[0]) / d * by, a[1] + (a[1] - b[1]) / d * by)
    return LineString([on(p[0], p[1]), *p, on(p[-1], p[-2])])


def main():
    D = json.load(open(RAW)); files = sorted(glob.glob(OUT + '/*.json')); C = {f: json.load(open(f, encoding='utf8')) for f in files}
    for c in C.values():
        if 'a' in c:
            c['a'] = [a for a in c['a'] if not a.get('dw')]
            if not c['a']: del c['a']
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
    for k, v in sorted(got.items()):
        for g in parts(unary_union([f.buffer(.04, join_style='mitre') for f in v])):
            cut = [houses[j] for j in TH.query(g)] + [lots[j] for j in TP.query(g)]; g = g.difference(unary_union(cut)) if cut else g
            for q in parts(g.buffer(-.25, join_style='mitre').buffer(.25, join_style='mitre').simplify(.08)):
                if q.area < 3: continue
                n['driveways ' + k] += 1; n['m2'] += round(q.area); x0, z0, x1, z1 = q.bounds
                for i in range(math.floor((x0 - 2) / CH), math.floor((x1 + 2) / CH) + 1):
                    for j in range(math.floor((z0 - 2) / CH), math.floor((z1 + 2) / CH) + 1):
                        f = f'{OUT}/{i}_{j}.json'
                        if f not in C: continue
                        for s in parts(q.intersection(box(i * CH - 2, j * CH - 2, i * CH + CH + 2, j * CH + CH + 2))):
                            flat = lambda r: [round(float(v), 2) for c in r.coords[:-1] for v in c[:2]]; h = [flat(r) for r in s.interiors if Polygon(r).area > 1]
                            if s.area > .5: C[f].setdefault('a', []).append(dict(k=k, p=flat(s.exterior), **({'h': h} if h else {}), dw=1))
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
    if '--dry' not in sys.argv:
        for f, c in C.items():
            s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
            if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
