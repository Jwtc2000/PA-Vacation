"""Makes businesses look like what they are: fuel stations get their canopy, pumps and price sign, repair shops and fire stations their roll-up
doors, parking lots the city has drawn their tarmac, and every lot painted stalls with the cars standing in them. Signs name the right trade
(trades.py). Run from the region's raw folder after refine_buildings.py; safe to repeat.   REGION=pa python ../../tools/place_business.py"""
import collections, glob, json, math, multiprocessing as mp, os, time
import numpy as np, cv2
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
from geo import CH, PLAY, REGION, domang, hsh
import geo
from refine_buildings import OUT, AT_HOME, finish, nearest_wall, poly
from trades import CIVIC, LAST, fuel, name, trade

FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); STALL, DEEP, AISLE = 2.65, 5.2, 5.6; ROOM = 836   # signs the sheet holds (materials.ts), less a few
line = lambda p: LineString(list(zip(p[::2], p[1::2]))); flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]; n = collections.Counter()
at = lambda x, z: '%s/c/%d_%d.json' % (OUT, math.floor(x / CH), math.floor(z / CH)); parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]


class Near:
    """Many shapes at once, asked only about the ones near a place: joined up, a town of them is slow to cut anything with."""
    def __init__(self, shapes): self.q = [g for g in shapes if not g.is_empty]; self.t = STRtree(self.q)
    def of(self, g, m=1.): return unary_union([self.q[i] for i in self.t.query(g.buffer(m))])
def cut(g, *near, by=0.):
    for q in near:
        o = q.of(g, by + 1); g = g.difference(o.buffer(by) if by else o)
    return g


def lots_of(D, roads, built):
    """Parking lots from the outlines the city drew: closed where they are open to the street or to a building."""
    edge = [LineString(q['p']) for q in D['lot'] if q['t']['Type'] == 'Parking' and q['t']['Status'] == 'Active' and len(q['p']) > 1]; edge = [l for l in edge if l.length > 1]
    kerb = [LineString(q['p']) for q in D['edge'] if len(q['p']) > 1]; ends = [Point(c) for l in edge if not l.is_ring for c in (l.coords[0], l.coords[-1])]; TE = STRtree(ends); gap = []
    for i, p in enumerate(ends):     # an entrance: the outline's two ends stop at the street, up to a dozen metres apart
        for j in TE.query(p.buffer(14)):
            if j > i and .01 < ends[j].distance(p) < 14: gap.append(LineString([p, ends[j]]))
    E = Near([l.buffer(.15) for l in edge]); F = [f for f in polygonize(unary_union(edge + gap + kerb)) if 90 < f.area < 40000]; o = []
    for f in F:
        if f.exterior.intersection(E.of(f)).length < .5 * f.exterior.length: continue
        g = f.buffer(-.6).buffer(.6); m = geo.mask(g)
        if not m or not m[0].any() or g.intersection(built.of(g)).area > .5 * g.area: continue
        c = np.median(geo.aer[m[1]][m[0]].astype(int), 0)
        if c[1] - max(c[0], c[2]) > 9: n['lot outline, but green'] += 1; continue      # an island, or a lawn between two lots
        o.append(g)
    return o


def stalls(A, aisles, no):
    """Rows of stalls in a lot: along its drives, then along its edges, then in double rows across what is left. Each stall needs room behind it."""
    x0, z0, x1, z1 = A.bounds; S = 4; w, h = int((x1 - x0 + 4) * S), int((z1 - z0 + 4) * S)
    if w * h > 4e6: return []
    px = lambda c: np.round((np.array([q[:2] for q in c]) - (x0 - 2, z0 - 2)) * S).astype(np.int32); M = np.zeros((h, w), np.uint8)
    cv2.fillPoly(M, [px(A.exterior.coords)] + [px(i.coords) for i in A.interiors], 1)
    for g in parts(no): cv2.fillPoly(M, [px(g.exterior.coords)], 0)
    drive = np.zeros_like(M)
    for l, hw in aisles: cv2.polylines(drive, [px(l.coords)], False, 1, max(1, int(2 * hw * S)))
    taken = np.zeros_like(M); rows = []
    def box(x, z, fx, fz, a, b, ww): u = (fz * ww / 2, -fx * ww / 2); return px([(x + fx * a + u[0], z + fz * a + u[1]), (x + fx * b + u[0], z + fz * b + u[1]), (x + fx * b - u[0], z + fz * b - u[1]), (x + fx * a - u[0], z + fz * a - u[1])])
    def read(G, q):
        a, b = q.min(0).clip(0), q.max(0) + 1
        if b[0] <= a[0] or b[1] <= a[1] or a[0] >= w or a[1] >= h: return np.zeros(0, np.uint8)
        m = np.zeros((b[1] - a[1], b[0] - a[0]), np.uint8); cv2.fillPoly(m, [q - a], 1); v = G[a[1]:b[1], a[0]:b[0]]; return v[m[:v.shape[0], :v.shape[1]] > 0]
    def fits(x, z, fx, fz):    # (fx, fz) points the way the car faces: away from the aisle behind it
        q = box(x, z, fx, fz, -DEEP / 2 + .1, DEEP / 2 - .1, STALL - .2); s = read(M, q)
        if not len(s) or s.mean() < .97 or read(taken, q).any() or read(drive, q).mean() > .03: return False
        b = box(x, z, fx, fz, -DEEP / 2 - AISLE + .4, -DEEP / 2 - .1, STALL - .6); s = read(M, b); return len(s) and s.mean() > .93 and not (read(taken, b) == 1).any()
    def run(p, d, f):          # stalls side by side from p along d, facing f
        k = []; rot = math.atan2(f[0], f[1]); lat = (f[1], -f[0]); sg = 1 if lat[0] * d[0] + lat[1] * d[1] > 0 else -1
        def close():
            if len(k) >= 2:
                a = k[0] if sg > 0 else k[-1]; rows.append([round(a[0], 2), round(a[1], 2), round(rot, 3), len(k)])
                for q in k: cv2.fillPoly(taken, [box(*q, *f, -DEEP / 2, DEEP / 2, STALL)], 1); cv2.fillPoly(taken, [box(*q, *f, -DEEP / 2 - AISLE + .5, -DEEP / 2 - .3, STALL - .4)], 2)
            k.clear()
        L, s = p[2], STALL / 2
        while s <= L - STALL / 2:
            x, z = p[0] + d[0] * s, p[1] + d[1] * s
            if fits(x, z, *f): k.append((x, z)); s += STALL
            elif k: close(); s += .5
            else: s += .5
        close()
    for l, hw in aisles:
        c = list(l.coords)
        for a, b in zip(c, c[1:]):
            m = math.dist(a, b)
            if m < 6: continue
            d = ((b[0] - a[0]) / m, (b[1] - a[1]) / m)
            for sd in (1, -1): f = (-d[1] * sd, d[0] * sd); o = hw + .1 + DEEP / 2; run((a[0] + f[0] * o, a[1] + f[1] * o, m), d, f)
    ring = list(A.simplify(.6).exterior.coords)
    for a, b in sorted(zip(ring, ring[1:]), key=lambda e: -math.dist(*e)):
        m = math.dist(a, b)
        if m < 6: continue
        d = ((b[0] - a[0]) / m, (b[1] - a[1]) / m); f = (d[1], -d[0])
        if A.contains(Point((a[0] + b[0]) / 2 + f[0], (a[1] + b[1]) / 2 + f[1])): f = (-f[0], -f[1])
        o = DEEP / 2 + .25; run((a[0] - f[0] * o, a[1] - f[1] * o, m), d, f)
    if A.area > 900:
        t = domang(A); d, f = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); c = A.centroid; r = math.hypot(x1 - x0, z1 - z0) / 2
        for v in np.arange(-r, r, 1.):
            for g in (f, (-f[0], -f[1])): run((c.x - d[0] * r + f[0] * v, c.y - d[1] * r + f[1] * v, 2 * r), d, g)
    return rows


def main():
    t0 = time.time()
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; D = json.load(open('city.json', encoding='utf8')) if os.path.exists('city.json') else dict(lot=[], edge=[], walkarea=[]); V = json.load(open('overture.json', encoding='utf8')); pois = json.load(open(OUT + '/pois.json', encoding='utf8'))
    for c in C.values():
        c.pop('l', None)
        if 'a' in c: c['a'] = [a for a in c['a'] if 'cb' not in a]
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] != 'gassign']
    roads = {(r['c'], tuple(r['p'])): r for c in C.values() for r in c.get('r', [])}; car = [(line(r['p']), r['w'] / 2, r) for r in roads.values() if r['c'] not in FOOT]; TR = STRtree([q[0] for q in car])
    street = [q for q in car if q[2]['c'] != 'ser']; TS = STRtree([q[0] for q in street]); tar = Near([l.buffer(w, cap_style='flat') for l, w, _ in street]); L = [q[0] for q in street]
    B = [b for c in C.values() for b in c.get('b', [])]; P = [poly(b) for b in B]; T = STRtree(P); PL = [q for q in V['places'] if PLAY.contains(Point(q['p']))]

    print('%.0f s' % (time.time() - t0))
    # ---- fuel stations: one for each group of listings, however many brands a pump has worn
    G = []
    for q in sorted((q for q in PL if q['c'] == 'gas_station' and 'ferrell' not in q['n'].lower()), key=lambda q: q['p']):
        g = next((g for g in G if any(math.dist(q['p'], o['p']) < 55 for o in g)), None); g.append(q) if g else G.append([q])
    roof = [Polygon(v['p']).buffer(0) for v in V['buildings'] if v.get('class') in ('roof', 'carport')]; TO = STRtree(roof); fuelled = {}; shops = {}
    for b in B: b.pop('fu', None)
    isroof = lambda k: any(roof[j].intersection(P[k]).area > .6 * P[k].area for j in TO.query(P[k])); stand = []
    for g in G:
        near = {int(k): min(P[k].distance(Point(q['p'])) for q in g) for q in g for k in T.query(Point(q['p']).buffer(45)) if P[k].distance(Point(q['p'])) < 45}
        can = [k for k in near if 45 < P[k].area < 900 and 3.4 < B[k]['tp'] < 8.5 and (isroof(k) or B[k]['s'] == 'canopy' or B[k]['s'] == 'shed' and B[k]['tp'] > 4.3)]; brand, col = fuel([q['n'] for q in g])
        if not can: n['station with no canopy'] += 1; print('no canopy', [q['n'] for q in g], g[0]['p']); continue
        k = min(can, key=lambda k: (not isroof(k) and B[k]['s'] != 'canopy', near[k])); fuelled[k] = (brand, col); rest = [j for j in near if j not in can and P[j].area > 35 and P[j].distance(P[k]) < 40]
        j = min(rest, key=lambda j: (B[j]['s'] in ('house', 'shed'), P[j].distance(P[k])), default=None)
        if j is not None: shops[j] = (brand, g); B[j]['s'] = 'store' if B[j]['s'] in ('house', 'shed') else B[j]['s']
        stand.append((k, j))
    for k, b in enumerate(B):
        if k in fuelled: b['c'] = fuelled[k][1]; b['fu'] = 1; e = max(b['e'], 4.6); b['e'] = b['tp'] = round(min(e if b['r']['t'] == 'f' else max(e, b['tp'] - .4), 6.5), 2); b['r'] = {'t': 'f', 'u': []}; b['f'] = 1
        if k in fuelled or isroof(k) and b['s'] in ('shed', 'canopy') and b['tp'] > 2.6: b['s'] = 'canopy'; b.pop('en', None); n['canopies'] += 1
    n['fuel stations'] = len(fuelled); canopy = {k for k, b in enumerate(B) if b['s'] == 'canopy'}; built = Near([P[k].buffer(.5) for k in range(len(P)) if k not in canopy]); allb = Near([p.buffer(.6) for p in P])

    print('%.0f s' % (time.time() - t0))
    # ---- the tarmac of stations and of the lots the city drew
    have = {tuple(a['p']): a for c in C.values() for a in c.get('a', []) if a['k'] == 'P'}; lots = [Polygon(list(zip(p[::2], p[1::2])), [list(zip(h[::2], h[1::2])) for h in a.get('h', [])]).buffer(0) for p, a in have.items()]; old = Near([l.buffer(.3) for l in lots])
    pave = Near([Polygon(max(q['r'], key=len)).buffer(0) for q in D['walkarea']]); green = Near([Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(0) for c in C.values() for a in c.get('a', []) if a['k'] in ('H', 'T', 'N')])
    def put(g, k, o):
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                f = '%s/c/%d_%d.json' % (OUT, i, j)
                if f in C and g.intersects(Polygon([(i * CH, j * CH), (i * CH + CH, j * CH), (i * CH + CH, j * CH + CH), (i * CH, j * CH + CH)])): C[f].setdefault(k, []).append(o)
    def tarmac(g, what):
        o = []
        for q in parts(g):
            q = q.simplify(.15)
            if q.geom_type != 'Polygon' or q.area < 60: continue
            put(q, 'a', dict(k='P', p=flat(q.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {}), cb=1)); n[what] += 1; n[what + ' m2'] += round(q.area); o.append(q)
        return o
    fore = [];
    for k, j in stand:
        g = P[k].buffer(8, join_style='mitre')
        if j is not None and P[j].distance(P[k]) < 25: g = unary_union([g, P[j].buffer(2, join_style='mitre')]).convex_hull
        fore.append(g); tarmac(cut(g, old, tar, pave, built, green), 'station forecourt')
    fore = Near(fore); drawn = [g for g in lots_of(D, tar, built) if PLAY.contains(g)]
    for g in drawn: lots += tarmac(cut(cut(g, old, pave, fore, green), tar, built, by=.35).buffer(-.8).buffer(.8), 'new lot')

    print('%.0f s' % (time.time() - t0))
    # ---- stalls, and the cars in them. A car dealer's lot is full
    sell = [Point(q['p']) for q in PL if q['c'] == 'auto_dealer']; inlot = STRtree(lots); keep = 0
    for c in C.values():
        if 'v' in c: k = [v for v in c['v'] if not len(inlot.query(Point(v[0], v[1]), predicate='intersects'))]; n['loose cars taken out of lots'] += len(c['v']) - len(k); c['v'] = k
    trees = [(t[i], t[i + 1]) for c in C.values() for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [(p[1], p[2]) for c in C.values() for p in c.get('p', [])]; TT = STRtree([Point(p) for p in trees]); jobs = []
    for g in lots:
        g = g.buffer(-.25)
        for A in parts(g):
            if A.area < 90: continue
            ais = [(q, w) for l, w, r in (car[j] for j in TR.query(A, predicate='intersects')) if r['c'] == 'ser' for q in getattr(l.intersection(A.buffer(3)), 'geoms', [l.intersection(A.buffer(3))]) if q.geom_type == 'LineString' and q.length > 4]
            bad = unary_union([tar.of(A).buffer(1), allb.of(A), fore.of(A), *[Point(trees[i]).buffer(.7) for i in TT.query(A, predicate='intersects')]]); jobs.append((A, ais, bad.intersection(A.buffer(1))))
    with mp.Pool() as pool: made = pool.starmap(stalls, jobs, chunksize=8)
    for rows in made:
            for x, z, rot, k in rows:
                f = at(x, z)
                if f not in C: continue
                fx, fz = math.sin(rot), math.cos(rot); end = (x + fz * STALL * k, z - fx * STALL * k); put(LineString([(x, z), end]).buffer(DEEP / 2), 'l', [x, z, rot, k]); n['stalls'] += k; n['rows'] += 1; full = 92 if any(p.distance(Point(x, z)) < 60 for p in sell) else 32
                for i in range(k):
                    a, b = x + fz * STALL * i, z - fx * STALL * i; h = hsh('%.1f,%.1f' % (a, b))
                    if h % 100 < full and at(a, b) in C: C[at(a, b)].setdefault('v', []).append([round(a, 2), round(b, 2), round(rot + (math.pi if h // 100 % 4 == 0 and full < 90 else 0), 2), 1]); n['cars in stalls'] += 1

    print('%.0f s' % (time.time() - t0))
    # ---- the price sign, by the street
    things = STRtree([Point(p) for p in trees])
    for k, j in stand:
        best = None
        for l, w, _ in (street[i] for i in TS.query(P[k].buffer(45))):
            c = P[k].centroid; m = l.project(c)
            for s in np.arange(m - 26, m + 26, 2.):
                if not 4 < s < l.length - 4: continue
                p, q = l.interpolate(s - .5), l.interpolate(s + .5); d = math.dist(p.coords[0], q.coords[0]) or 1; u = ((q.x - p.x) / d, (q.y - p.y) / d); o = l.interpolate(s); sd = 1 if -(c.x - o.x) * u[1] + (c.y - o.y) * u[0] > 0 else -1
                for off in (2.6, 3.6, 4.8):
                    a = Point(o.x - u[1] * sd * (w + off), o.y + u[0] * sd * (w + off))
                    if any(car[i][0].distance(a) < car[i][1] + 1.3 for i in TR.query(a.buffer(12))) or any(P[i].distance(a) < 2 for i in T.query(a.buffer(3))) or len(things.query(a.buffer(1.6), predicate='intersects')): continue
                    v = P[k].distance(a) + off + 8 * (street[0][2]['c'] == 'res'); v += 0 if best is None else 0
                    if best is None or v < best[0]: best = (v, a.x, a.y, math.atan2(u[0], u[1]))
        if best and at(best[1], best[2]) in C: C[at(best[1], best[2])].setdefault('p', []).append(['gassign', round(best[1], 2), round(best[2], 2), round(best[3], 2)]); n['price sign'] += 1

    print('%.0f s' % (time.time() - t0))
    # ---- signs: every listing with a shopfront, the trade in its name
    who = collections.defaultdict(list)
    for q in PL:
        t = trade(q)
        if not t: continue
        p = Point(q['p']); k = min((k for k in T.query(p.buffer(12)) if k not in canopy), key=lambda k: (P[k].distance(p), k), default=None)
        if q['c'] in ('police_station', 'library', 'fire_station', 'hospital') and k is None: k = min((k for k in T.query(p.buffer(60)) if P[k].area > 200 and k not in canopy), key=lambda k: P[k].distance(p), default=None)
        if k is None or P[k].distance(p) > (60 if q['c'] in CIVIC else 6): continue
        if B[k]['s'] == 'house' and q['c'] in LAST or q['c'] in AT_HOME: continue
        who[k].append(q)
    ids = {b['i']: k for k, b in enumerate(B)}; real = {q['n'].lower() for q in PL}; seen = set(); listed = {k for q in PL for k in T.query(Point(q['p']).buffer(6)) if P[k].distance(Point(q['p'])) < 6}
    keep = [p for p in pois if p['b'] in ids and ids[p['b']] not in listed and ids[p['b']] not in canopy and ids[p['b']] not in shops]; n['signs kept, no listing there'] = len(keep); seen |= {p['n'] for p in keep}; new = []
    def hang(k, text, kind, near):
        spot = [(p['x'], p['z']) for p in keep + new if p['b'] == B[k]['i']]; w = nearest_wall(B[k], P[k], TS, L, lambda x, z: all(math.hypot(x - a, z - c) > 5.5 for a, c in spot), near, T, P)
        if w: new.append(dict(n=text, k=kind, b=B[k]['i'], x=w[0], z=w[1], nx=w[2], nz=w[3], uw=0))
        return bool(w)
    for k, (brand, g) in shops.items(): hang(k, brand, 'fuel', P[k].centroid.coords[0])
    todo = []
    for k, v in who.items():
        once = set()
        for q in sorted(v, key=lambda q: (q['c'], q['n'])):
            t = trade(q); key = (t[0] or CIVIC[q['c']]) if t[0] is None or len(v) > 3 else q['n'].lower()[:7]
            if key in once: n['same business listed twice'] += 1; continue
            once.add(key); todo.append((q['c'] in LAST, q['c'] not in CIVIC, len(once) > 4, k, q))
            if t[1] == 'panel' and P[k].area > 200 and B[k]['s'] in ('store', 'house', 'brick'): B[k]['s'] = 'panel'
            elif t[1] == 'firehall' or t[1] == 'workshop' and P[k].area > 90 and k not in shops and (B[k]['s'] in ('store', 'industrial', 'shed', 'workshop') or P[k].area > 200): B[k]['s'] = t[1]; n[t[1]] += 1
            elif B[k]['s'] in ('house', 'shed') and not q['c'] in LAST and (B[k]['r']['t'] == 'f' or P[k].area > 200) and q['c'] not in ('hotel', 'lodging', 'christian_place_of_worship') and k not in canopy: B[k]['s'] = 'store'; n['house or shed made a shop'] += 1
            if B[k]['s'] == 'firehall': B[k]['c'] = '#a5573f'
    fresh = 0
    for *_, k, q in sorted(todo, key=lambda a: (*a[:3], a[3], a[4]['n'])):
        if len(keep) + len(new) >= ROOM: n['no room for sign'] += 1; continue
        if hang(k, name(q, seen, real), 'trade', q['p']): fresh += 1
        else: n['no wall for sign'] += 1
    n['signs by trade'] = fresh; pois = keep + new
    for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pois, open(OUT + '/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for k, v in n.items(): print('  ', k, v)
    print('signs', len(pois))


if __name__ == '__main__': main()
