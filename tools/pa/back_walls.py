"""Marks the walls of Port Angeles shops that are not a shop front: they face an alley, a yard or a neighbour, with no way in and no sign on them. The game drew display windows all round.
Writes `bk`, the numbers of those walls, on shop buildings in the chunks; src/regions/pa/backs.ts draws them as plain back walls. FRONTS are walls that this rule would call a back
but street photos show with shop windows, most of them on a car park.
Run from the repository root after land_use.py and place_business.py; safe to repeat.   python tools/pa/back_walls.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

FRONTS = [(22, 4), (72, 3), (74, 3), (75, 0), (77, 3), (89, 3), (100, 3), (100, 10), (129, 2), (243, 3), (345, 2), (369, 2), (384, 1), (460, 3), (504, 4), (505, 6), (513, 3), (513, 11), (912, 1), (1035, 4), (1076, 4), (1168, 1), (1229, 0), (1235, 3), (1258, 8), (1274, 0), (1274, 2), (1276, 1), (1276, 2), (1314, 0), (1316, 1), (1316, 2), (1344, 7), (1367, 4), (1376, 3), (1382, 6), (1585, 13), (1701, 0), (1707, 1), (2183, 28), (2183, 30), (2184, 0), (2244, 5), (2660, 4), (2660, 5), (2948, 3), (3086, 0), (3678, 3), (4037, 0), (4037, 5), (10517, 2), (11021, 4), (3796229, 0)]
# and walls the photos show plain although the map has a door in them
PLAIN = [(19, 1), (74, 0), (74, 6), (74, 7), (74, 9), (78, 7), (100, 5), (100, 6), (104, 0), (142, 2), (173, 1), (173, 3), (191, 6), (233, 0), (268, 3), (292, 2), (307, 2), (327, 1), (338, 2), (339, 1), (340, 3), (356, 2), (402, 2), (412, 0), (412, 3), (423, 4), (433, 0), (433, 3), (440, 3), (440, 4), (442, 1), (584, 3), (1272, 2), (1276, 0), (1314, 1), (1316, 3), (1441, 2), (1590, 5), (1691, 1), (1691, 2), (1695, 2), (1701, 1), (1703, 0), (1710, 0), (2203, 3), (2225, 1), (2225, 2), (2225, 5), (2795, 0), (3102, 11), (3248, 1), (3367, 4), (3678, 11), (3944, 0), (3944, 1), (4037, 4)]
# and walls on a street that the photos show without a shop front; signs the map hung there go to the wall named after them
SOLID = {(1276, 3): 2, (1695, 0): 1, (1695, 5): 1}
STREET = ('res', 'ter', 'sec', 'pri', 'unc', 'liv'); pairs = lambda p: list(zip(p[::2], p[1::2])); n = collections.Counter()


def off(p, q, x, z):
    d = math.dist(p, q) or 1; t = max(0, min(1, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / d / d)); return math.dist((x, z), (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; signs = collections.defaultdict(list); known, plain = set(FRONTS), set(PLAIN)
    pois = json.load(open('public/data-pa/pois.json', encoding='utf8')); B = {b['i']: b for c in C.values() for b in c.get('b', [])}
    for (i, w), to in SOLID.items():      # signs off a wall that has none in the photos, spread along the wall that has them
        if i not in B: continue
        p = pairs(B[i]['p']); s = 1 if sum(a[0] * q[1] - q[0] * a[1] for a, q in zip(p, p[1:] + p[:1])) > 0 else -1; side = lambda k: (p[k], p[(k + 1) % len(p)]); a, q = side(w); L = math.dist(a, q); nx, nz = (q[1] - a[1]) / L * s, -(q[0] - a[0]) / L * s
        a, q = side(to); L = math.dist(a, q); mx, mz = (q[1] - a[1]) / L * s, -(q[0] - a[0]) / L * s; there = [t for t in pois if t['b'] == i and t['nx'] * mx + t['nz'] * mz > .8]; move = sorted((t for t in pois if t['b'] == i and t['nx'] * nx + t['nz'] * nz > .8), key=lambda t: t['n'])
        for k, t in enumerate(move): f = (k + .5) / len(move) if not there else (k + 1) / (len(move) + 1); t.update(x=round(a[0] + (q[0] - a[0]) * f, 3), z=round(a[1] + (q[1] - a[1]) * f, 3), nx=round(mx, 3), nz=round(mz, 3)); n['signs moved to the wall that has them'] += 1
    json.dump(pois, open('public/data-pa/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for s in pois: signs[s['b']].append(s)
    T = STRtree([LineString(pairs(r['p'])).buffer(r['w'] / 2 + 6) for c in C.values() for r in c.get('r', []) if r['c'] in STREET and len(r['p']) > 3])
    for f, c in C.items():
        for b in c.get('b', []):
            b.pop('bk', None)
            if b['s'] != 'store': continue
            p = pairs(b['p']); s = 1 if sum(a[0] * q[1] - q[0] * a[1] for a, q in zip(p, p[1:] + p[:1])) > 0 else -1; back = []
            for i, (a, q) in enumerate(zip(p, p[1:] + p[:1])):
                L = math.dist(a, q)
                if L < .05: continue
                nx, nz = (q[1] - a[1]) / L * s, -(q[0] - a[0]) / L * s; mid = Point((a[0] + q[0]) / 2 + nx * 9, (a[1] + q[1]) / 2 + nz * 9)
                if (b['i'], i) in SOLID: back.append(i); n['plain in photos, on a street'] += 1
                elif len(T.query(mid, predicate='intersects')): n['on a street'] += 1
                elif (b['i'], i) not in plain and any(off(a, q, *e[:2]) < .6 for e in b.get('en', [])) or any(off(a, q, t['x'], t['z']) < 1.5 and t['nx'] * nx + t['nz'] * nz > .8 for t in signs[b['i']]): n['has a way in or a sign'] += 1
                elif (b['i'], i) in known: n['shop windows in photos'] += 1
                else: back.append(i); n['back walls'] += 1
            if len(back) < len(p): b['bk'] = back
            else: n['shops left alone, no front found'] += 1
            if not back: b.pop('bk', None)
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
