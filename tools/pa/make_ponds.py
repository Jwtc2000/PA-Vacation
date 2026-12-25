"""Gives every pond, swimming pool and fountain on the map of Port Angeles its water: the level (`y`) on each 'H' area of the chunks, the same for all pieces of one pond, and what it is (`wa`).
src/regions/pa/still.ts draws it. Lidar has ponds flat, so the level is the middle one of the ground inside; where the ground inside is uneven, as under trees, a low one, and the banks stand out of it. On a slope, where the map's ground is too coarse for a pond, there is none.
Clears cars and parking stalls off the deck of the inn's pool and makes it concrete, and takes trees out of the water.   Run from the repository root, safe to repeat, after make_lots.py:   python tools/pa/make_ponds.py"""
import array, glob, json, math
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

OUT = 'public/data-pa'
# What is more than a pond, by a place in it, as the county's aerial photos show
KIND = {(110, -72): 'pool', (-4672, -1147): 'pool', (-160, 187): 'fount'}
LANES = {(-4672, -1147)}      # a long pool for swimming lengths
DRY = [(3323, 3057)]      # a water tank under a grey sheet
DECK = (110, -72)


def main():
    w = json.load(open(OUT + '/world.json', encoding='utf8')); F, S = (array.array('H', open(f'{OUT}/{f}.bin', 'rb').read()) for f in ('terrain', 'outer'))
    def ground(x, z):
        fine = w['x0'] + 18 < x < w['x0'] + w['w'] * w['cell'] - 18 and w['z0'] + 18 < z < w['z0'] + w['h'] * w['cell'] - 18; T = F if fine else S; m = w if fine else w['outer']
        c, r = min(max((x - m['x0']) / m['cell'] - .5, 0), m['w'] - 1.001), min(max((z - m['z0']) / m['cell'] - .5, 0), m['h'] - 1.001); i, j = int(c), int(r); a, b = c - i, r - j; k = j * m['w'] + i
        return m['hmin'] + m['hs'] * ((T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + m['w']] * (1 - a) + T[k + m['w'] + 1] * a) * b)
    ring = lambda p: list(zip(p[::2], p[1::2])); C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; was = {f: json.dumps(c, separators=(',', ':'), ensure_ascii=False) for f, c in C.items()}
    A = [(a, Polygon(ring(a['p']), [ring(h) for h in a.get('h', [])]).buffer(0)) for c in C.values() for a in c.get('a', []) if a['k'] == 'H']; n = 0
    for u in unary_union([g.buffer(.3) for _, g in A]).geoms:
        x0, z0, x1, z1 = u.bounds; s = max(.5, math.sqrt(u.area) / 25); q = sorted(ground(x0 + s * (i + .5), z0 + s * (k + .5)) for i in range(int((x1 - x0) / s) + 1) for k in range(int((z1 - z0) / s) + 1) if u.contains(Point(x0 + s * (i + .5), z0 + s * (k + .5))))
        near = lambda L: next((p for p in L if u.distance(Point(p)) < 3), None); wa = KIND.get(near(KIND)); at = lambda f: q[int(len(q) * f)] if q else 0
        y = at(.999) + .03 if wa else at(.5) + .08 if at(.9) - at(.1) < 1 else at(.2) + .08
        if not (q and at(.9) - at(.1) < 2.5): print('no water at', round(u.centroid.x), round(u.centroid.y))
        for a, g in A:
            if not u.contains(g.representative_point()): continue
            a.pop('y', 0); a.pop('wa', 0); a.pop('wl', 0)
            if q and y > w['lake'] + 1 and not near(DRY) and at(.9) - at(.1) < 2.5:
                a['y'] = round(y, 2); n += 1
                if wa: a['wa'] = wa
                if near(LANES):
                    r = list(u.buffer(-.3).minimum_rotated_rectangle.exterior.coords); i = max(range(2), key=lambda i: math.dist(r[i], r[i + 1])); a['wl'] = [round(r[i][0], 2), round(r[i][1], 2), round(math.atan2(r[i + 1][1] - r[i][1], r[i + 1][0] - r[i][0]), 4)]
    for c in C.values():
        for a in c.get('a', []):
            if a['k'] in 'PC' and Polygon(ring(a['p'])).buffer(0).contains(Point(DECK)) and Polygon(ring(a['p'])).area < 900 and a.get('h'):
                a['k'] = 'C'; D = Polygon(ring(a['p'])).buffer(.5)
                for k in 'vl':
                    if k in c: c[k] = [q for q in c[k] if not D.contains(Point(q[:2]))]
    wet = unary_union([g for a, g in A if 'y' in a]).buffer(-1); trees = 0      # no tree stands in the water
    for c in C.values():
        t = c.get('t', []); keep = [v for k in range(0, len(t), 5) if not wet.contains(Point(t[k], t[k + 1])) for v in t[k:k + 5]]
        if len(keep) < len(t): trees += (len(t) - len(keep)) // 5; c['t'] = keep
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != was[f]: open(f, 'w', encoding='utf8').write(s)
    print(n, 'pieces of water,', trees, 'trees out of it,', sum(json.dumps(c, separators=(',', ':'), ensure_ascii=False) != was[f] for f, c in C.items()), 'chunks')


if __name__ == '__main__': main()
