"""Lays the paved ground the map leaves out (tools/regions/pa-lots.json, from read_lots.py), paints stalls on the bigger lots of shops and offices and parks a car in about
one stall in three. Run from the repository root after make_lamps.py and before make_wires.py; safe to repeat. --clear only takes everything out again.
Also takes out land marked for shops and works (U), which the map would draw as one slab of concrete.
python3 tools/pa/make_lots.py"""
import collections, glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from make_trailers import SIZE as BIG, shape

ROOT = os.getcwd(); sys.path.insert(0, 'tools'); OUT, CH, ROOM, FULL = 'public/data-pa/c', 128, 420, 32; n = collections.Counter()
pairs = lambda p: list(zip(p[::2], p[1::2])); flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]; area = lambda a: Polygon(pairs(a['p']), [pairs(h) for h in a.get('h', [])]).buffer(0)
hsh = lambda s: sum(ord(ch) * 131 ** i for i, ch in enumerate(s)) % 1000003


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); at = lambda x, z: f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
    old = [area(a) for c in V for a in c.get('a', []) if a.get('lt')]; O = STRtree(old); inside = lambda x, z: len(O.query(Point(x, z), predicate='within')) > 0
    for c in V:
        for k, keep in (('a', lambda a: not a.get('lt') and a['k'] != 'U'), ('l', lambda q: not inside(q[0], q[1])), ('v', lambda q: len(q) < 5)):
            q = [q for q in c.get(k, []) if keep(q)]
            if len(q) < len(c.get(k, [])): c[k] = q
    if '--clear' not in sys.argv:
        from stalls import DEEP, STALL, stalls
        seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in seen]; W = STRtree([l for l, _, _ in ways])
        B = [(Polygon(pairs(b['p'])).buffer(0), b) for c in V for b in c.get('b', []) if len(b['p']) > 5]; BT = STRtree([p for p, _ in B]); doors = [Point(e[0], e[1]).buffer(2.4) for _, b in B for e in b.get('en', [])]
        things = [shape(*p[:4], .4) if p[0] in BIG else Point(p[1], p[2]).buffer(.8) for c in V for p in c.get('p', [])] + [Point(t[i], t[i + 1]).buffer(.8) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [LineString(pairs(w['p'])).buffer(.3) for c in V for w in c.get('w', []) if len(w['p']) > 3] + [Point(v[0], v[1]).buffer(2.6) for c in V for v in c.get('v', [])] + doors; TT = STRtree(things)
        lots = [area(a) for c in V for a in c.get('a', []) if a['k'] in 'PA']; LT = STRtree(lots)
        for a in json.load(open('tools/regions/pa-lots.json', encoding='utf8'))['lots']:
            g = area(a); near = [ways[i] for i in W.query(g.buffer(6), predicate='intersects') if ways[i][2] in ('ser', 'all')]; hard = unary_union([l.buffer(w + 1.3) for l, w, _ in near] + [lots[i].buffer(1.3) for i in LT.query(g.buffer(2.5), predicate='intersects')] + [B[i][0].buffer(1) for i in BT.query(g.buffer(2.5), predicate='intersects')])
            g = unary_union([g.buffer(.7, join_style='mitre'), g.buffer(2.5).intersection(hard)]).buffer(.3).buffer(-.3)      # up to the walls, drives and lots beside it, with no strip of grass between
            for q in [g] if g.geom_type == 'Polygon' else g.geoms:
                q = q.simplify(.1); o = dict(k=a['k'], p=flat(q.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {}), lt=1); n['gravel' if a['k'] == 'D' else 'paved'] += 1; n['m2'] += round(q.area); x0, z0, x1, z1 = q.bounds
                for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
                    for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                        f = f'{OUT}/{i}_{j}.json'
                        if f in C and q.intersects(Polygon([(i * CH, j * CH), (i * CH + CH, j * CH), (i * CH + CH, j * CH + CH), (i * CH, j * CH + CH)])): C[f].setdefault('a', []).append(o)
            by = [B[i][1] for i in BT.query(g.buffer(4), predicate='intersects')]
            if a['k'] != 'P' or a.get('y') or g.area < ROOM or not any(b.get('s') not in ('house', 'shed') for b in by): continue
            near = [ways[i] for i in W.query(g.buffer(6), predicate='intersects')]; no = unary_union([l.buffer(w + (.6 if k != 'ser' else .1)) for l, w, k in near] + [things[i] for i in TT.query(g, predicate='intersects')] + [B[i][0].buffer(.6) for i in BT.query(g.buffer(1), predicate='intersects')])
            aisles = [(q, w) for l, w, k in near if k == 'ser' for q in getattr(l.intersection(g.buffer(3)), 'geoms', [l.intersection(g.buffer(3))]) if q.geom_type == 'LineString' and q.length > 4]
            for A in getattr(g.buffer(-.4), 'geoms', [g.buffer(-.4)]):
                if A.area < 120: continue
                for x, z, rot, k in stalls(A, aisles, no.intersection(A.buffer(1))):
                    fx, fz = math.sin(rot), math.cos(rot); row = LineString([(x, z), (x + fz * STALL * k, z - fx * STALL * k)]).buffer(DEEP / 2); x0, z0, x1, z1 = row.bounds; n['stalls'] += k
                    for f in {at(X, Z) for X in (x0, x1) for Z in (z0, z1)} & set(C): C[f].setdefault('l', []).append([x, z, rot, k])
                    for i in range(k):
                        X, Z = x + fz * STALL * i, z - fx * STALL * i; h = hsh('%.1f,%.1f' % (X, Z))
                        if h % 100 < FULL and at(X, Z) in C: C[at(X, Z)].setdefault('v', []).append([round(X, 2), round(Z, 2), round(rot + (math.pi if h // 100 % 4 == 0 else 0), 2), 1, 1]); n['cars'] += 1
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
