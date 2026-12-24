"""Back-yard fences in Port Angeles, on the real lot lines. Where the lines run comes from the county's parcels (fetch_parcels.py); nobody maps the fences themselves,
so which yards have one, and of which kind, is made up: tall boards round most, chain link or low pickets round some. A fence keeps behind the front of the house and
clear of buildings, streets, alleys, driveways, paths, water and garage doors on an alley.
Writes the chunks (`w` entries of the kinds in KINDS), and takes back the ones it wrote before, so it can be run again.
Run from the project folder after make_boxes.py and before make_wires.py.   python tools/pa/make_fences.py"""
import collections, glob, hashlib, json, math
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge as line_merge, unary_union
from shapely.strtree import STRtree
from make_carts import KINDS as LATER       # these are placed last, round everything else

O, CH = 'public/data-pa', 128; KINDS = {'board': 1.8, 'link': 1.2, 'picket': 1.05}; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
hsh = lambda s: int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16); ring = lambda p: list(zip(p[::2], p[1::2])); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString']
area = lambda a: Polygon(ring(a['p']), [ring(h) for h in a.get('h', [])]).buffer(0)


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(O + '/c/*.json'))}; n = collections.Counter()
    for c in C.values():
        if 'w' in c:
            c['w'] = [w for w in c['w'] if w['k'] not in KINDS]
            if not c['w']: del c['w']
    B = list({b['i']: b for c in C.values() for b in c.get('b', [])}.values()); P = [Polygon(ring(b['p'])).buffer(0) for b in B]; T = STRtree(P)
    roads = list({(r['c'], tuple(r['p'])): r for c in C.values() for r in c.get('r', [])}.values()); R = [LineString(ring(r['p'])) for r in roads]; TR = STRtree(R)
    street = [k for k, r in enumerate(roads) if r['c'] not in FOOT and r['c'] != 'ser']; SL = [R[k] for k in street]; TS = STRtree(SL)
    paved = [area(a) for c in C.values() for a in c.get('a', []) if a['k'] in ('C', 'A', 'P', 'W') or a.get('dw')]; TP = STRtree(paved)
    old = [LineString(ring(w['p'])).buffer(1) for c in C.values() for w in c.get('w', []) if len(w['p']) > 3]; TO = STRtree(old)
    stuck = [Point(t[i], t[i + 1]) for c in C.values() for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(p[1], p[2]) for c in C.values() for p in c.get('p', []) if p[0] not in LATER]; cars = [Point(v[0], v[1]).buffer(2.9) for c in C.values() for v in c.get('v', [])]; TC = STRtree(cars); TK = STRtree(stuck)
    L = [q for q in json.load(open('data/raw-pa/parcels.json')) if q['u'] in (11, 12)]; lots = []
    for q in L:
        G = Polygon(max(q['r'], key=lambda r: Polygon(r).area)).buffer(0).simplify(.25)
        if G.geom_type != 'Polygon' or not 250 < G.area < 2600: continue
        inside = [int(k) for k in T.query(G) if P[k].intersection(G).area > .6 * P[k].area]; homes = [k for k in inside if B[k]['s'] == 'house' and P[k].area > 45]
        if homes: lots.append((G, inside, max(homes, key=lambda k: P[k].area)))
    lines = []
    for G, inside, k in sorted(lots, key=lambda t: t[0].bounds):
        h = hsh('%.1f,%.1f' % G.centroid.coords[0]); r = h % 100
        if r >= 58: n['yard left open'] += 1; continue
        kind = 'board' if r < 40 else 'link' if r < 52 else 'picket'; c = P[k].centroid; s = SL[int(TS.nearest(c))]; a = s.interpolate(s.project(c)); d = math.hypot(a.x - c.x, a.y - c.y)
        if d < 3 or d > 70: n['no street in front'] += 1; continue
        f = ((a.x - c.x) / d, (a.y - c.y) / d); front = max((x - c.x) * f[0] + (z - c.y) * f[1] for x, z in P[k].exterior.coords) - 1.6      # fences start a little behind the front wall
        w = 200; o = (c.x + f[0] * front, c.y + f[1] * front); u = (-f[1], f[0]); back = Polygon([(o[0] + u[0] * w, o[1] + u[1] * w), (o[0] - u[0] * w, o[1] - u[1] * w), (o[0] - u[0] * w - f[0] * w, o[1] - u[1] * w - f[1] * w), (o[0] + u[0] * w - f[0] * w, o[1] + u[1] * w - f[1] * w)])
        near = G.buffer(8); bad = [P[int(j)].buffer(.5) for j in T.query(near)] + [paved[int(j)].buffer(.4) for j in TP.query(near)] + [old[int(j)] for j in TO.query(near)] + [cars[int(j)] for j in TC.query(near)] + [stuck[int(j)].buffer(.55) for j in TK.query(near)]
        for j in TR.query(near): bad.append(R[int(j)].buffer(roads[int(j)]['w'] / 2 + (3 if roads[int(j)]['c'] not in FOOT and roads[int(j)]['c'] != 'ser' else .8)))
        alley = [R[int(j)] for j in TR.query(near) if roads[int(j)]['c'] == 'ser']
        if alley: bad += [P[j].buffer(7, join_style='mitre') for j in inside if B[j]['s'] == 'shed' and P[j].area > 17 and min(P[j].distance(q) for q in alley) < 14]     # the way into a garage from the alley
        g = LineString(G.exterior.coords).intersection(back).difference(unary_union(bad))
        lines += [(q, kind, h) for q in parts(g if g.geom_type != 'MultiLineString' else line_merge(g)) if not q.is_empty]
    # a line two neighbours share gets one fence, the first one's
    kept = []; grid = collections.defaultdict(list)
    for g, kind, h in lines:
        x0, z0, x1, z1 = g.bounds; cells = [(i, j) for i in range(int(x0 // 32) - 1, int(x1 // 32) + 2) for j in range(int(z0 // 32) - 1, int(z1 // 32) + 2)]; near = {k for q in cells for k in grid[q]}
        if near: g = g.difference(unary_union([kept[k][0].buffer(1.1, cap_style='flat') for k in near]))
        for q in parts(g):
            if q.is_empty or q.length < 2.6: continue
            for i in {(int(x // 32), int(z // 32)) for x, z in (q.interpolate(t).coords[0] for t in range(0, int(q.length) + 1, 8))}: grid[i].append(len(kept))
            kept.append((q, kind, h))
    for g, kind, h in kept:
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                c = C.get('%s/c/%d_%d.json' % (O, i, j))
                if c is None: continue
                for q in parts(g.intersection(box(i * CH, j * CH, i * CH + CH, j * CH + CH))):
                    if q.length < 1.2: continue
                    c.setdefault('w', []).append(dict(k=kind, h=KINDS[kind], p=[round(v, 2) for p in q.coords for v in p])); n[kind + ' pieces'] += 1; n[kind + ' m'] += q.length
    for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print('lots with a house', len(lots))
    for k, v in sorted(n.items()): print('  ', k, round(v))


if __name__ == '__main__': main()
