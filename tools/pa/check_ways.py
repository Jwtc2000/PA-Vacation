"""Compares the way traffic runs on Port Angeles' streets with the way the cars that took Mapillary's street photos drove (positions only, CC BY-SA 4.0).
Prints one-way streets that were driven the wrong way and two-way streets that were only ever driven one way, and how far right of the middle the cars kept.
Run from the repo root with MAPILLARY_TOKEN set; about two minutes. Changes nothing. Needs numpy, shapely and opencv."""
import collections, concurrent.futures as cf, json, math, os, statistics as st, sys
from shapely.geometry import LineString, Point
from shapely import STRtree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw


def photos():
    F = 'id,captured_at,computed_geometry,sequence'
    def box(b, d=0):
        v = rw.get('images', fields=F, bbox=','.join('%.5f' % q for q in b), limit=2000)['data']
        if len(v) < 1900 or d > 3: return v
        w, s, e, n = b; x, y = (w + e) / 2, (s + n) / 2; return [i for q in ((w, s, x, y), (x, s, e, y), (w, y, x, n), (x, y, e, n)) for i in box(q, d + 1)]
    W, S, E, N = json.load(open('tools/regions/pa.json'))['bbox']; k = .005
    with cf.ThreadPoolExecutor(8) as p: r = list(p.map(box, [(W + i * k, S + j * k, W + i * k + k, S + j * k + k) for i in range(math.ceil((E - W) / k)) for j in range(math.ceil((N - S) / k))]))
    return [i for i in {q['id']: q for v in r for q in v}.values() if i.get('computed_geometry')]


def main():
    seq = collections.defaultdict(list)
    for i in photos(): seq[i['sequence']].append((i['captured_at'], *rw.cam(i)[:2]))
    E = [e for e in json.load(open('public/data-pa/nav.json', encoding='utf8'))['car']['e'] if e['c'] != 'ser']; L = [LineString(list(zip(e['p'][::2], e['p'][1::2]))) for e in E]; T = STRtree(L); ran = collections.defaultdict(set); off = collections.defaultdict(list)
    for s, v in seq.items():
        v.sort()
        for (t0, x0, z0), (t1, x1, z1) in zip(v, v[1:]):
            d = math.hypot(x1 - x0, z1 - z0); dt = (t1 - t0) / 1000
            if not 2 < d < 45 or dt <= 0 or not 4 < d / dt < 40: continue      # driven, not walked or cycled
            p = Point((x0 + x1) / 2, (z0 + z1) / 2); best = None
            for j in T.query(p.buffer(12)):
                l = L[j]; m = l.project(p); a, b = l.interpolate(max(0, m - 1)), l.interpolate(min(l.length, m + 1)); n = math.hypot(b.x - a.x, b.y - a.y) or 1; dx, dz = (b.x - a.x) / n, (b.y - a.y) / n; c = ((x1 - x0) * dx + (z1 - z0) * dz) / d; q = l.distance(p)
                if abs(c) > .96 and 3 < m < l.length - 3 and (best is None or q < best[0]): best = (q, j, 1 if c > 0 else -1, (-(p.x - a.x) * dz + (p.y - a.y) * dx) * (1 if c > 0 else -1))
            if best and best[0] < E[best[1]]['w'] / 2 + 2: ran[best[1], best[2]].add(s); off[best[1]].append(best[3])
    by = collections.defaultdict(lambda: [0, 0, 0, 0, []])      # name, one way or not: runs with and against the line, pieces, metres
    for j, e in enumerate(E):
        f, b = len(ran[j, 1]), len(ran[j, -1])
        if f + b: q = by[e.get('n'), e.get('o', 0)]; q[0] += f; q[1] += b; q[2] += 1; q[3] += e['l']; q[4] += off[j]
    print('photos of', len(seq), 'drives'); print('one-way streets: runs with the arrow, runs against it, pieces, metres, middle of the cars right of the line')
    for (n, o), q in sorted(by.items(), key=lambda t: -t[1][3]):
        if o: print(' ', n, q[:3], round(q[3]), round(st.median(q[4]), 1))
    print('against the arrow, piece by piece')
    for j, e in enumerate(E):
        if e.get('o') and ran[j, -1]: print(' ', e.get('n'), e['p'][:2], len(ran[j, 1]), len(ran[j, -1]))
    print('two-way streets driven one way only, four times or more')
    for j, e in enumerate(E):
        f, b = len(ran[j, 1]), len(ran[j, -1])
        if not e.get('o') and f + b > 3 and not (f and b): print(' ', e.get('n'), e['c'], e['p'][:2], e['p'][-2:], f, b)


if __name__ == '__main__': main()
