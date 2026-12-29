"""Stands the trash carts, alley tubs, dumpsters and utility cabinets of Port Angeles where street photos show them (tools/regions/pa-carts.json, from read_carts.py),
and hangs the grey power boxes on the nearest utility pole. Carts that stand together become a neat row that faces the street or alley, as their owners leave them.
Run from the repository root after make_fences.py and make_trailers.py and before make_wires.py; safe to repeat.   python tools/pa/make_carts.py [south]
With a name it does that part of town alone (part.py)."""
import collections, glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from part import part

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))
KINDS = ('cart', 'cartblue', 'cartgreen', 'tub', 'dumpster', 'cabinet', 'cabinet2', 'polebox'); SIZE = {'cart': (.38, .78), 'cartblue': (.38, .78), 'cartgreen': (.38, .78), 'tub': (.5, 1.05), 'dumpster': (1., 2.2), 'cabinet': (.35, .9), 'cabinet2': (.7, 1.5)}     # half its reach, and the room it takes in a row


def main():
    from make_trailers import SIZE as BIG, shape
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); D = json.load(open('tools/regions/pa-carts.json', encoding='utf8')); IN = part(sys.argv[1:])
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in KINDS or not IN(p[1], p[2])]
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2) for r in seen if r['c'] not in FOOT]; L = [l for l, _ in ways]; S = STRtree(L)
    no = [l.buffer(w + .05) for l, w in ways] + [LineString(pairs(r['p'])).buffer(r['w'] / 2 - .25) for r in seen if r['c'] in FOOT and r['w'] > .6] + [Polygon(pairs(b['p'])).buffer(.1) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [LineString(pairs(w['p'])).buffer(.12) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    no += [Point(p[1], p[2]).buffer(.65 if p[0].startswith('padbox') else .35) for c in V for p in c.get('p', []) if p[0] not in BIG] + [shape(*p[:4], .1) for c in V for p in c.get('p', []) if p[0] in BIG] + [Point(t[i], t[i + 1]).buffer(.4) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(v[0], v[1]).buffer(2.3) for c in V for v in c.get('v', [])] + [Point(e[0], e[1]).buffer(1.1) for c in V for b in c.get('b', []) for e in b.get('en', [])]; T = STRtree(no); done = collections.defaultdict(list)
    def file(x, z): return f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
    def free(k, x, z):
        r = SIZE[k][0]; s = Point(x, z).buffer(r)
        return file(x, z) in C and not len(T.query(s, predicate='intersects')) and all(math.dist((x, z), q[:2]) > r + q[2] - (.02 if k.startswith('cart') else 0) for i in (-1, 0, 1) for j in (-1, 0, 1) for q in done[int(x // 4) + i, int(z // 4) + j])
    def stand(k, x, z, yaw):
        if k != 'polebox': done[int(x // 4), int(z // 4)].append((x, z, SIZE[k][0]))
        C[file(x, z)].setdefault('p', []).append([k, round(x, 2), round(z, 2), round(yaw, 2)]); n[k] += 1
    def road(x, z):
        """The nearest street or alley: how far along it, how far to the side of it, its direction and its half width."""
        p = Point(x, z); i = int(S.nearest(p)); l, w = ways[i]; s = l.project(p); a, b = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)); d = a.distance(b) or 1; u = ((b.x - a.x) / d, (b.y - a.y) / d); o = l.interpolate(s); return o, u, (x - o.x) * -u[1] + (z - o.y) * u[0], w
    left = [q for q in D['things'] if IN(*q[1:3])]; rows = []
    while left:             # things of a kind that stand within a step or two of each other make a row
        row = [left.pop(0)]; big = not row[0][0].startswith('cart'); go = not big
        while go and len(row) < 6:
            q = next((q for q in left if q[0].startswith('cart') and any(math.dist(q[1:], r[1:]) < 2.2 for r in row)), None); go = q is not None
            if go: left.remove(q); row.append(q)
        rows.append(row)
    for row in sorted(rows, key=lambda r: -SIZE[r[0][0]][0]):
        x, z = (sum(q[i] for q in row) / len(row) for i in (1, 2)); o, u, side, w = road(x, z); g = 1 if side >= 0 else -1; v = (-u[1] * g, u[0] * g); off = min(abs(side), 25)      # v: from the street to the thing
        if math.dist((o.x, o.y), (x, z)) > 26: n['far from any street'] += len(row); continue
        row.sort(key=lambda q: (q[1] - x) * u[0] + (q[2] - z) * u[1]); step = SIZE[row[0][0]][1]; reach = SIZE[row[0][0]][0]; at = lambda a, b: [(k, o.x + u[0] * (a + (i - (len(row) - 1) / 2) * step) + v[0] * b, o.y + u[1] * (a + (i - (len(row) - 1) / 2) * step) + v[1] * b) for i, (k, *_) in enumerate(row)]
        base = max(off, w + reach + .15); best = None
        for cost, a, b in sorted((abs(a) * .6 + abs(b - off), a, b) for a in [i * .5 for i in range(-8, 9)] for b in {base + j * .3 for j in range(-6, 9)} if b >= w + reach + .1):
            s = at(a, b); ok = [q for q in s if free(*q)]
            if len(ok) == len(row): best = ok; break
            if not best or len(ok) > len(best): best = ok
        turn = math.atan2(-v[0], -v[1])
        for k, X, Z in best: stand(k, X, Z, turn + (((X * 7.3 + Z * 3.1) % 1) - .5) * (.24 if k.startswith('cart') else 0))
        n['no room'] += len(row) - len(best)
    poles = [p for c in V for p in c.get('p', []) if p[0] in ('pole', 'polelamp')]; P = STRtree([Point(p[1], p[2]) for p in poles]); used = set()
    for x, z in [q for q in D['poles'] if IN(*q)]:
        i = int(P.nearest(Point(x, z))); p = poles[i]
        if math.dist((x, z), p[1:3]) > 7 or i in used: n['no pole'] += 1; continue
        used.add(i); _, u, _, _ = road(*p[1:3]); stand('polebox', p[1], p[2], math.atan2(*u))
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
