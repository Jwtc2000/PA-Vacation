"""Fences in Port Angeles. Along streets and alleys they stand where street photos show them (tools/regions/pa-fences.json, measured by read_fences.py). Photos do not
reach the rest of the back yards: there they run on the real lot lines, from the county's parcels (fetch_parcels.py), and which yards have one is made up, except that
a yard with a measured fence goes on in the same kind and a line that photos show open stays open. A made-up fence keeps behind the front of the house. All keep
clear of buildings, streets, alleys, driveways, paths, water and garage doors on an alley.
Writes the chunks (`w` entries of the kinds in KINDS, and those marked q), and takes back the ones it wrote before, so it can be run again.
Where a part of town has a list of its own (tools/regions/pa-fences-<name>.json, with its outlines), that one counts there and pa-fences.json does not. Its `open` holds lines [x, z, x2, z2] where photos show no fence.
Run from the project folder after make_boxes.py and before make_wires.py.   python tools/pa/make_fences.py [name]      with a name, only that part of town is done again"""
import collections, glob, hashlib, json, math, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge as line_merge, unary_union
from shapely.strtree import STRtree
from make_carts import KINDS as CARTS
from make_trailers import SIZE as TRAILERS      # these are placed last, round everything else

O, CH = 'public/data-pa', 128; KINDS = {'board', 'link', 'picket', 'slat', 'rail', 'lattice', 'metal', 'topped'}; SPAN = {'board': (1.2, 2.3), 'link': (1, 2.6), 'picket': (.8, 1.3), 'fence': (.9, 1.9), 'wall': (.4, 1.6)}      # least and greatest height
SEEN = {'board': (.7, 2.6), 'link': (.8, 3.4), 'picket': (.7, 1.9), 'fence': (.7, 2.2), 'wall': (.4, 2.4), 'slat': (.7, 2.4), 'rail': (.7, 2.1), 'lattice': (.6, 2.2), 'metal': (1, 2.5), 'topped': (1.2, 2.6)}      # the same where someone looked at every one
YARDS = 40      # of a hundred yards that no photo shows, those that get a fence
FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
hsh = lambda s: int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16); ring = lambda p: list(zip(p[::2], p[1::2])); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString']
area = lambda a: Polygon(ring(a['p']), [ring(h) for h in a.get('h', [])]).buffer(0)


def corner(f, g):
    """Where two lines cross, unless they run nearly the same way."""
    (x1, z1), (x2, z2), (x3, z3), (x4, z4) = f[0], f[1], g[0], g[1]; d = (x1 - x2) * (z3 - z4) - (z1 - z2) * (x3 - x4)
    if abs(d) < .35 * math.dist(f[0], f[1]) * math.dist(g[0], g[1]): return None
    a, b = x1 * z2 - z1 * x2, x3 * z4 - z3 * x4; return [(a * (x3 - x4) - (x1 - x2) * b) / d, (a * (z3 - z4) - (z1 - z2) * b) / d]


def main(name=''):
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(O + '/c/*.json'))}; n = collections.Counter(); was = {f: json.dumps(c.get('w') or None) for f, c in C.items()}
    own = {f.split('pa-fences-')[1][:-5]: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('tools/regions/pa-fences-*.json'))}; part = {k: unary_union([Polygon(ring(r)) for r in q['area']]) for k, q in own.items()}
    here = lambda x, z: not name or part[name].contains(Point(x, z)); whose = lambda x, z: next((k for k, g in part.items() if g.contains(Point(x, z))), '')
    gone = unary_union([LineString(ring(q)).buffer(1.5) for o in own.values() for q in o.get('open', [])])      # fences of the map that photos do not show
    mid = lambda p: LineString(ring(p)).interpolate(.5, normalized=True).coords[0]
    for c in C.values():
        if 'w' in c:
            c['w'] = [w for w in c['w'] if (w['k'] not in KINDS and not w.get('q') or not here(*mid(w['p']))) and not (w['k'] == 'fence' and len(w['p']) > 3 and (lambda l: l.intersection(gone).length > .8 * l.length)(LineString(ring(w['p']))))]
            if not c['w']: del c['w']
    B = list({b['i']: b for c in C.values() for b in c.get('b', [])}.values()); P = [Polygon(ring(b['p'])).buffer(0) for b in B]; T = STRtree(P)
    roads = list({(r['c'], tuple(r['p'])): r for c in C.values() for r in c.get('r', [])}.values()); R = [LineString(ring(r['p'])) for r in roads]; TR = STRtree(R)
    street = [k for k, r in enumerate(roads) if r['c'] not in FOOT and r['c'] != 'ser']; SL = [R[k] for k in street]; TS = STRtree(SL)
    paved = [area(a) for c in C.values() for a in c.get('a', []) if a['k'] in ('C', 'A', 'P', 'W') or a.get('dw')]; TP = STRtree(paved)
    lot = {j for j, q in enumerate(q for c in C.values() for q in c.get('a', []) if q['k'] in ('C', 'A', 'P', 'W') or q.get('dw')) if q['k'] == 'P' and not q.get('dw')}      # parking lots: a fence that photos show stands at their edge, or in them
    old = [LineString(ring(w['p'])).buffer(1) for c in C.values() for w in c.get('w', []) if len(w['p']) > 3]; TO = STRtree(old)
    stuck = [Point(t[i], t[i + 1]) for c in C.values() for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(p[1], p[2]) for c in C.values() for p in c.get('p', []) if p[0] not in CARTS and p[0] not in TRAILERS]; cars = [Point(v[0], v[1]).buffer(2.9) for c in C.values() for v in c.get('v', [])]; TC = STRtree(cars); TK = STRtree(stuck)
    L = [q for q in json.load(open('data/raw-pa/parcels.json')) if q['u'] in (11, 12)]; lots = []
    for q in L:
        G = Polygon(max(q['r'], key=lambda r: Polygon(r).area)).buffer(0).simplify(.25)
        if G.geom_type != 'Polygon' or not 250 < G.area < 2600 or not here(G.centroid.x, G.centroid.y): continue
        inside = [int(k) for k in T.query(G) if P[k].intersection(G).area > .6 * P[k].area]; homes = [k for k in inside if B[k]['s'] == 'house' and P[k].area > 45]
        if homes: lots.append((G, inside, max(homes, key=lambda k: P[k].area)))
    # measured ones first: ends that nearly meet are brought together at the corner
    J = json.load(open('tools/regions/pa-fences.json', encoding='utf8')); M = []
    for k, q in [('', q) for q in J['fences']] + [(k, q) for k, o in own.items() for q in o['fences']]:
        x, z = (q[0] + q[2]) / 2, (q[1] + q[3]) / 2; lo, hi = (SEEN if k else SPAN)[q[5]]
        if whose(x, z) == k and here(x, z): M.append([list(q[:2]), list(q[2:4]), min(hi, max(lo, q[4])), q[5], q[6] if len(q) > 6 else None, len(q) > 7 and q[7]])
    for i, f in enumerate(M):
        for g in M[:i]:
            for a in (0, 1):
                for b in (0, 1):
                    if math.dist(f[a], g[b]) > 1.8: continue
                    x = corner(f, g)
                    if x and math.dist(x, f[a]) < 1.8 and math.dist(x, g[b]) < 1.8: f[a][:] = x; g[b][:] = x
    lines = []; real = []
    for a, b, h, kind, tone, over in M:
        g = LineString([a, b]); near = g.buffer(9); full = g; bad = [P[int(j)].buffer(.15) for j in T.query(near)] + [paved[int(j)].buffer(.2) for j in TP.query(near) if int(j) not in lot and not over] + [old[int(j)] for j in TO.query(near)] + [cars[int(j)].buffer(-1) for j in TC.query(near)] + [stuck[int(j)].buffer(.3) for j in TK.query(near)]
        for j in TR.query(near): bad.append(R[int(j)].buffer(roads[int(j)]['w'] / 2 + .2))
        bad = unary_union(bad); best = 0; nx, nz = (b[1] - a[1]) / full.length, (a[0] - b[0]) / full.length
        for d in (0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2, 1.5, -1.5, 1.8, -1.8, 2.2, -2.2):      # the game's alleys and walks are not to the centimetre: a fence gives way a little sideways
            q = LineString([(x + nx * d, z + nz * d) for x, z in (a, b)]); c = q.difference(bad)
            if c.length > best + .15 * full.length: best, g, full = c.length, c, q
        if not best: n['measured, no room'] += 1; continue
        tall = round(h, 1); real.append((full, kind, tall, tone))
        lines += [(q, kind, tall, 1, tone) for q in parts(g) if not q.is_empty]
    TM = STRtree([q[0] for q in real]); clear = unary_union([Point(p).buffer(2.4) for p in ring(J['open'])] + [LineString(ring(q)).buffer(2.4) for o in own.values() for q in o.get('open', [])]); near_open = STRtree(list(clear.geoms))
    for G, inside, k in sorted(lots, key=lambda t: t[0].bounds):
        h = hsh('%.1f,%.1f' % G.centroid.coords[0]); r = h % 100; c = P[k].centroid; s = SL[int(TS.nearest(c))]; a = s.interpolate(s.project(c)); d = math.hypot(a.x - c.x, a.y - c.y)
        if d < 3 or d > 70: n['no street in front'] += 1; continue
        f = ((a.x - c.x) / d, (a.y - c.y) / d); front = max((x - c.x) * f[0] + (z - c.y) * f[1] for x, z in P[k].exterior.coords) - 1.6      # fences start a little behind the front wall
        w = 200; o = (c.x + f[0] * front, c.y + f[1] * front); u = (-f[1], f[0]); back = Polygon([(o[0] + u[0] * w, o[1] + u[1] * w), (o[0] - u[0] * w, o[1] - u[1] * w), (o[0] - u[0] * w - f[0] * w, o[1] - u[1] * w - f[1] * w), (o[0] + u[0] * w - f[0] * w, o[1] + u[1] * w - f[1] * w)])
        mine = [real[int(j)] for j in TM.query(G.buffer(2)) if real[int(j)][1] in KINDS]; mine = max(((q, G.buffer(2).intersection(back).intersection(q[0]).length) for q in mine), key=lambda t: t[1], default=(None, 0))      # a front fence says nothing of the back yard
        if mine[1] < 3 and r >= YARDS: n['yard left open'] += 1; continue
        kind, tall, tone = mine[0][1:] if mine[1] >= 3 else ('board', 1.8, None) if r < YARDS * .6 else ('link', 1.2, None) if r < YARDS * .9 else ('picket', 1.05, None); n['yard goes on from a measured fence' if mine[1] >= 3 else 'yard made up'] += 1
        near = G.buffer(8); bad = [P[int(j)].buffer(.5) for j in T.query(near)] + [paved[int(j)].buffer(.4) for j in TP.query(near)] + [old[int(j)] for j in TO.query(near)] + [cars[int(j)] for j in TC.query(near)] + [stuck[int(j)].buffer(.55) for j in TK.query(near)]
        for j in TR.query(near): bad.append(R[int(j)].buffer(roads[int(j)]['w'] / 2 + (3 if roads[int(j)]['c'] not in FOOT and roads[int(j)]['c'] != 'ser' else .8)))
        alley = [R[int(j)] for j in TR.query(near) if roads[int(j)]['c'] == 'ser']
        if alley: bad += [P[j].buffer(7, join_style='mitre') for j in inside if B[j]['s'] == 'shed' and P[j].area > 17 and min(P[j].distance(q) for q in alley) < 14]     # the way into a garage from the alley
        bad += [real[int(j)][0].buffer(2.2, cap_style='flat') for j in TM.query(near)] + [near_open.geometries[int(j)] for j in near_open.query(near)]
        g = LineString(G.exterior.coords).intersection(back).difference(unary_union(bad))
        lines += [(q, kind, tall, 0, tone) for q in parts(g if g.geom_type != 'MultiLineString' else line_merge(g)) if not q.is_empty]
    # a line two neighbours share gets one fence, the first one's
    kept = []; grid = collections.defaultdict(list); stay = [LineString(ring(w['p'])) for c in C.values() for w in c.get('w', []) if w['k'] in KINDS]; TW = STRtree(stay)
    for g, kind, h, q0, tone in lines:
        next_to = [stay[int(j)].buffer(.5 if q0 else 1.1, cap_style='flat') for j in TW.query(g.buffer(2))]
        if next_to: g = g.difference(unary_union(next_to))
        x0, z0, x1, z1 = g.bounds; cells = [(i, j) for i in range(int(x0 // 32) - 1, int(x1 // 32) + 2) for j in range(int(z0 // 32) - 1, int(z1 // 32) + 2)]; near = {k for q in cells for k in grid[q]}
        if near: g = g.difference(unary_union([kept[k][0].buffer(.5 if q0 else 1.1, cap_style='flat') for k in near]))
        for q in parts(g):
            if q.is_empty or q.length < (1.6 if q0 else 2.6): continue
            for i in {(int(x // 32), int(z // 32)) for x, z in (q.interpolate(t).coords[0] for t in range(0, int(q.length) + 1, 8))}: grid[i].append(len(kept))
            kept.append((q, kind, h, q0, tone))
    for g, kind, h, q0, tone in kept:
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                c = C.get('%s/c/%d_%d.json' % (O, i, j))
                if c is None: continue
                for q in parts(g.intersection(box(i * CH, j * CH, i * CH + CH, j * CH + CH))):
                    if q.length < 1.2: continue
                    c.setdefault('w', []).append(dict(k=kind, h=h, p=[round(v, 2) for p in q.coords for v in p], **({'q': 1} if q0 else {}), **({'t': tone} if tone is not None else {}))); n[kind + ' pieces'] += 1; n[('measured ' if q0 else 'made up ') + kind + ' m'] += q.length
    for f, c in C.items():
        if not name or json.dumps(c.get('w') or None) != was[f]: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print('lots with a house', len(lots))
    for k, v in sorted(n.items()): print('  ', k, round(v))


if __name__ == '__main__': main(*sys.argv[1:])
