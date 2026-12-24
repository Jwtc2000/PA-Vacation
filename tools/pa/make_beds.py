"""Puts the lawns and planting beds inside paved lots into the map (tools/regions/pa-beds.json, from read_beds.py) with a curb where they meet the pavement, and takes the
stalls and parked cars off them. Run from the repository root after make_lots.py and before make_wires.py; safe to repeat.   python3 tools/pa/make_beds.py"""
import collections, glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union
from shapely.strtree import STRtree
sys.path.insert(0, 'tools'); from stalls import DEEP, STALL

OUT, CH = 'public/data-pa/c', 128; n = collections.Counter(); FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
pairs = lambda p: list(zip(p[::2], p[1::2])); flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]; area = lambda a: Polygon(pairs(a['p']), [pairs(h) for h in a.get('h', [])]).buffer(0); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if not q.is_empty]


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); sq = lambda i, j: box(i * CH, j * CH, i * CH + CH, j * CH + CH)
    def put(k, g, o):
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                f = f'{OUT}/{i}_{j}.json'
                if f in C and g.intersects(sq(i, j)): C[f].setdefault(k, []).append(o)
    for c in V:
        c.pop('ck', None)
        if any(a.get('bd') for a in c.get('a', [])): c['a'] = [a for a in c['a'] if not a.get('bd')]
    lots = [area(a) for a in {tuple(a['p']): a for c in V for a in c.get('a', []) if a['k'] == 'P'}.values()]; LT = STRtree(lots); W = [(LineString(pairs(r['p'])).buffer(r['w'] / 2, cap_style='flat'), r) for r in {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values()]; WT = STRtree([w for w, _ in W])
    B = [Polygon(pairs(b['p'])).buffer(0) for c in V for b in c.get('b', []) if len(b['p']) > 5]; BT = STRtree(B); beds = []
    for a in json.load(open('tools/regions/pa-beds.json', encoding='utf8'))['beds']:
        g = area(a); r = g.minimum_rotated_rectangle; g = r if g.area > .72 * r.area else g.simplify(.9); hit = lambda T, G, d=0: [G[i] for i in T.query(g.buffer(d), predicate='intersects')]; ways = [w for w, _ in hit(WT, W)]; house = unary_union(hit(BT, B, 1.6))
        if not house.is_empty: g = g.union(g.buffer(1.6, join_style='mitre').intersection(house.buffer(1.6)).intersection(unary_union(hit(LT, lots))))      # up to the walls beside it
        g = g.difference(unary_union(ways)).difference(house).intersection(unary_union(hit(LT, lots, 1))).buffer(-.9).buffer(.9, join_style='mitre').simplify(.7)
        for q in parts(g):
            if q.geom_type != 'Polygon' or q.area < 12: continue
            beds.append(q); n['planted' if a['k'] == 'S' else 'lawns'] += 1; n['m2'] += round(q.area); put('a', q, dict(k=a['k'], p=flat(q.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {}), bd=1))
            hard = unary_union([lots[i] for i in LT.query(q.buffer(1), predicate='intersects')]).buffer(-.6); near = [B[i] for i in BT.query(q.buffer(1), predicate='intersects')]; foot = [w for w, r in (W[i] for i in WT.query(q.buffer(1), predicate='intersects')) if r['c'] in FOOT]
            for r in [q.exterior, *q.interiors]:      # its edge, where there is lot on the other side: not along the lot's own edge, a wall or a footway
                e = r.intersection(hard).difference(unary_union([b.buffer(.5) for b in near + foot])) if near or foot else r.intersection(hard)
                for l in parts(e if e.geom_type != 'MultiLineString' else linemerge(e)):
                    if l.geom_type in ('LineString', 'LinearRing') and l.length > 2: n['curb m'] += round(l.length); put('ck', l, flat(l.coords))
    T = STRtree(beds); on = lambda g: len(T.query(g, predicate='intersects')) > 0
    for c in V:
        if 'v' in c: k = [v for v in c['v'] if not on(Point(v[0], v[1]).buffer(1))]; n['cars off'] += len(c['v']) - len(k); c['v'] = k
        if 'l' in c:
            out = []
            for x, z, r, k in c['l']:
                fx, fz = math.sin(r), math.cos(r); run = 0; at = lambda i: (round(x + fz * STALL * i, 2), round(z - fx * STALL * i, 2)); free = [not on(LineString([(X - fx * DEEP * .4, Z - fz * DEEP * .4), (X + fx * DEEP * .4, Z + fz * DEEP * .4)]).buffer(.7)) for X, Z in map(at, range(k))]
                if all(free): out.append([x, z, r, k]); continue
                for i in range(k + 1):
                    if i < k and free[i]: run += 1
                    elif run: out.append([*at(i - run), r, run]); run = 0
                n['stalls off'] += k - sum(free)
            c['l'] = out
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
