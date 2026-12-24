"""Puts what the City of Port Angeles has surveyed into the built map: how wide each street really is, where its sidewalks, street lights and
utility poles stand, which streets are gravel, and buildings that are gone, missing or better drawn in the city's outlines.
Run from the region's raw folder after process.py, fetch_overture.py and fetch_city.py, then refine_buildings.py, clear_streets.py,
clear_paths.py and make_far_buildings.py; safe to repeat.   REGION=pa python ../../tools/place_city.py

Inside the city the street lamps process.py spaces out by guess give way to the real ones; outside it, where the city has no records, they
stay. Main streets wider than their lanes get a parking lane on each side ("pk", metres). Things this script adds to a chunk carry "cy"."""
import collections, glob, json, math, zlib
import numpy as np
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree
import geo
from geo import CH, PLAY, REGION, ground, hsh, mask, rp
from refine_buildings import DX, DZ, HOUSE, NEW, OUT, ROOF, dsm, finish, fit, nearest_wall, poly

CITY = 3 * NEW            # ids of buildings added here, clear of refine_buildings.py's
FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); SIDE = ('res', 'ter', 'unc'); MAIN = ('pri', 'sec')
LANE = 3.6                # a driving lane, in metres
WALK = {'<36-in': .9, '>=36-in-<44-in': 1., '>=44-in-<48-in': 1.2, '>=4-ft': 1.4, '>=5-ft': 1.6, '>=6-ft': 1.9, '>=7-ft': 2.2, '>=8-ft': 2.5, '>=9-ft': 2.8, '>=10-ft': 3.1}
line = lambda p: LineString(list(zip(p[::2], p[1::2]))); flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]
at = lambda x, z: '%s/c/%d_%d.json' % (OUT, math.floor(x / CH), math.floor(z / CH)); n = collections.Counter()


def ringed(R):
    """A paved area with its holes: six blocks have a sidewalk all the way round, and are not paved inside."""
    g = sorted((Polygon(r).buffer(0) for r in R), key=lambda g: -g.area); return g[0].difference(unary_union(g[1:])).buffer(0)


def along(l, s):
    a, b, p = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)), l.interpolate(s); m = math.hypot(b.x - a.x, b.y - a.y) or 1
    return p.x, p.y, (b.x - a.x) / m, (b.y - a.y) / m


def widths(roads, edges):
    """Each street's width between the city's kerb lines (or edges of pavement), where both sides are drawn and agree along its length."""
    K = [LineString(q['p']) for q in edges if q['t']['Type'] == 'Street' and q['t']['Status'] == 'Active']; T = STRtree(K); o = {}
    for key, r in roads.items():
        if r['c'] not in SIDE + MAIN: continue
        l = line(r['p']); W = []; e = min(9, l.length / 2)
        for s in np.arange(e, l.length - e + .01, 4):
            x, z, dx, dz = along(l, s); d = []
            for g in (1, -1):
                q = LineString([(x, z), (x - dz * g * 13, z + dx * g * 13)]); d.append(min((q.intersection(K[k]).distance(Point(x, z)) for k in T.query(q, predicate='intersects')), default=None))
            if None not in d and abs(d[0] - d[1]) < 5: W.append(d[0] + d[1])
        if W and np.percentile(W, 75) - np.percentile(W, 25) < 2.5: o[key] = float(np.median(W))
    return o


def seen(g):
    """How much of an outline the 2017 lidar shows something the height of a building in."""
    r = mask(affinity.translate(g, DX, DZ)); return float(np.mean((dsm[r[1]] - geo.dtm[r[1]])[r[0]] > 1.7)) if r and r[0].any() else 0.


def edge(g):
    """How sharply an outline cuts roof from yard in the lidar: the share of roof inside less the share just outside."""
    a = affinity.translate(g, DX, DZ); r = mask(a.buffer(1.8)); i = mask(a)
    if not r or not i: return 0.
    m, s = r; y, x = i[1][0].start - s[0].start, i[1][1].start - s[1].start; h, w = i[0].shape; I = np.zeros_like(m)
    if y < 0 or x < 0 or I[y:y + h, x:x + w].shape != i[0].shape: return 0.
    I[y:y + h, x:x + w] = i[0]; u = (dsm[s] - geo.dtm[s] > 1.8) & ROOF[s]; o = m & ~I; return float(u[I].mean() - (u[o].mean() if o.any() else 0))


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; D = json.load(open('city.json', encoding='utf8')); live = lambda q: q['t'].get('Status', 'Active') == 'Active'
    pois = json.load(open(OUT + '/pois.json', encoding='utf8')); nav = json.load(open(OUT + '/nav.json', encoding='utf8'))
    for c in C.values():
        for k in ('r', 'a'):
            if k in c: c[k] = [q for q in c[k] if 'cy' not in q]
        if 'b' in c: c['b'] = [b for b in c['b'] if b['i'] < NEW]     # refine_buildings.py puts its own back where they are still missing
    key = lambda r: (r['c'], tuple(r['p'])); every = [r for c in C.values() for r in c.get('r', [])]; roads = {key(r): r for r in every if r['c'] not in FOOT}

    # ---- streets: width, parking lanes, gravel
    W = widths(roads, D['edge']); was = {k: r['w'] for k, r in roads.items()}; new = {}
    for k, w in W.items():
        r = roads[k]; w = round(min(max(w, 5), 20) * 2) / 2
        if r['c'] in MAIN:   # lanes stay as wide as they were tagged; what is over is where cars park
            la = r.get('la') or 2; w = max(w, r['w']); pk = round(min((w - la * LANE) / 2, 2.6), 1); new[k] = (w, pk if pk >= 2 else 0); n['main streets widened'] += w > r['w'] + .5; n['with parking lanes'] += pk >= 2
        else: new[k] = (w, 0); n['side streets wider'] += w > r['w'] + .5; n['side streets narrower'] += w < r['w'] - .5
    G = [LineString(q['p']).buffer(3) for q in D['surface'] if live(q) and q['t']['Surface'] in ('Gravel', 'Dirt')]; TG = STRtree(G)
    loose = {k for k in roads if sum(line(k[1]).intersection(G[j]).length for j in TG.query(line(k[1]))) > .6 * line(k[1]).length}
    for r in every:
        k = key(r)
        if k in new:
            r['w'] = new[k][0]; r.pop('pk', None)
            if new[k][1]: r['pk'] = new[k][1]
        if k in loose and r['k'] in 'AC': r['k'] = 'G'; n['gravel street pieces'] += 1
    KL = [k for k in roads]; RL = [line(k[1]) for k in KL]; TR = STRtree(RL); half = lambda j: roads[KL[j]]['w'] / 2
    for e in nav['car']['e']:   # the driving graph is cut at junctions: each piece takes the width of the street it lies on
        l = line(e['p']); m = l.interpolate(.5, normalized=True); j = [j for j in TR.query(m.buffer(.5)) if KL[j][0] == e['c'] and RL[j].distance(m) < .1 and KL[j] in new]
        if j: w, pk = new[KL[j[0]]]; e['w'] = w; e.pop('pk', None); pk and e.update(pk=pk)
    on = lambda p, m: any(RL[j].distance(p) < half(j) + m for j in TR.query(p.buffer(12)))
    # parked cars follow the kerb
    for c in C.values():
        for v in c.get('v', []):
            p = Point(v[0], v[1])
            for j in TR.query(p.buffer(11)):
                k = KL[j]
                if k not in new or k[0] not in SIDE or abs(RL[j].distance(p) - (was[k] / 2 - 1)) > .3 or abs(new[k][0] - was[k]) < .1: continue
                x, z, dx, dz = along(RL[j], RL[j].project(p)); sd = 1 if (v[0] - x) * -dz + (v[1] - z) * dx > 0 else -1; o = new[k][0] / 2 - 1; v[0], v[1] = round(x - dz * o * sd, 2), round(z + dx * o * sd, 2); n['parked cars moved to the kerb'] += 1; break
        if 'v' in c: k = [v for v in c['v'] if not any(new.get(KL[j], (9,))[0] <= 7 and KL[j][0] in SIDE and RL[j].distance(Point(v[0], v[1])) < half(j) for j in TR.query(Point(v[0], v[1]).buffer(6)))]; n['parked cars with no room left'] += len(c['v']) - len(k); c['v'] = k

    # ---- buildings
    B = {}; home = {}
    for f, c in C.items():
        for b in c.get('b', []): B[b['i']] = b; home[b['i']] = f
    ids = list(B); P = [poly(B[i]) for i in ids]; T = STRtree(P); signs = {p['b'] for p in pois}; Q = []
    for q in D['building']:
        if q['t']['BldgSubtype'] in ('Deck', 'Pier') or q['t']['Status'] not in ('Active', 'Demolished'): continue
        r = sorted((Polygon(r) for r in q['r'] if len(r) > 3), key=lambda p: -p.area); g = r[0].buffer(0) if r else None
        if g is None or g.geom_type != 'Polygon' or g.area < 6 or not PLAY.contains(g): continue
        Q.append((g.simplify(.12), q['t']['Status'] == 'Active', q['t']['BldgSubtype']))
    A = [q[0] for q in Q if q[1]]; TA = STRtree(A); share = lambda g: sum(A[k].intersection(g).area for k in TA.query(g)) / g.area; gone = set()
    for g, up, _ in Q:
        if up: continue
        for k in T.query(g):
            a = P[k].intersection(g).area
            if a > .6 * P[k].union(g).area and share(P[k]) < .3 and ids[k] not in signs: gone.add(ids[k])
    n['demolished, taken out'] = len(gone); L = [line(e['p']) for e in nav['car']['e']]; TL = STRtree(L); hits = collections.Counter(); match = []; lack = []
    for g, up, s in Q:
        if not up: continue
        v = [(P[k].intersection(g).area, k) for k in T.query(g) if ids[k] not in gone]; a, k = max(v, default=(0, None))
        if a > .4 * g.area or (k is not None and a > .4 * P[k].area): match.append((g, k, a)); hits[k] += 1
        elif sum(q[0] for q in v) < .1 * g.area and g.area > 9: lack.append((g, s))
    for g, k, a in match:   # the city's outline wins only where the lidar plainly says so
        i = ids[k]; b = B[i]; u = P[k].union(g).area
        if hits[k] > 1 or i in signs or b.get('bg') or a > .93 * u or a < .35 * u or P[k].area < 25 or edge(g) < edge(P[k]) + .08 or any(P[j].intersects(g) for j in T.query(g) if j != k): continue
        gs = [ground(*p) for p in g.exterior.coords]; b.pop('h', None); b.update(rp(g), g=round(min(gs), 2), gm=round(max(gs), 2)); w = nearest_wall(b, g, TL, L, lambda *_: True); b.pop('en', None)
        if w: b['en'] = [[*w, 1]]
        P[k] = g; n['outline redrawn'] += 1
    add = []
    for g, s in lack:
        if seen(g) < .6: n['missing, but not in the lidar'] += 1; continue
        c = g.representative_point()
        if any(L[k].intersects(g) for k in TL.query(g)) or any(g.intersects(q) for q in add): continue
        i = CITY + zlib.crc32(('%d,%d' % (round(c.x * 2), round(c.y * 2))).encode()) % NEW; f = at(c.x, c.y)
        if f not in C or i in B: continue
        gs = [ground(*p) for p in g.exterior.coords]; r = mask(affinity.translate(g, DX, DZ)); h = dsm[r[1]][r[0]] - min(gs); ht = float(np.clip(np.median(h[h > 1.7]) if (h > 1.7).any() else 2.6, 2.3, 9)); rc = np.clip(np.median(geo.aer[r[1]][r[0]], 0) * .92, 30, 225)
        b = dict(i=i, **rp(g), g=round(min(gs), 2), gm=round(max(gs), 2), e=ht, tp=ht, r={'t': 'f', 'u': []}, s='shed' if s in ('Storage', 'Garage') or g.area < 62 else 'house' if g.area < 300 else 'store', c=HOUSE[i % 14], rc='#%02x%02x%02x' % tuple(int(q) for q in rc), f=1)
        r = fit(b)
        if r and r[0] != 'bare' and r[2]: b.update(r[2])
        if b['s'] == 'shed' and max(b['e'], *[q[5] for q in b['r'].get('r', [])], *[u['y1'] for u in b['r'].get('u', [])], 0) > 5.5: b['e'] = 3.; b['r'] = {'t': 'f', 'u': []}   # a tree over the shed, not its roof
        finish(b); w = nearest_wall(b, g, TL, L, lambda *_: True) if g.area > 30 else None
        if w: b['en'] = [[*w, 1]]
        B[i] = b; C[f].setdefault('b', []).append(b); add.append(g); n['building added'] += 1
    for c in C.values():
        if 'b' in c: c['b'] = [b for b in c['b'] if b['i'] not in gone]
    P = [poly(b) for i, b in B.items() if i not in gone]; T = STRtree(P); inb = lambda p, m=.4: len(T.query(p.buffer(m), predicate='intersects')) > 0
    for c in C.values():
        t = c.get('t', []); k = [t[i:i + 5] for i in range(0, len(t), 5) if not (len(add) and inb(Point(t[i], t[i + 1]), .05))]
        if len(k) * 5 != len(t): n['trees inside a building, taken out'] += len(t) // 5 - len(k); c['t'] = [v for q in k for v in q]

    # ---- sidewalks: the paved areas the city drew, and lines of the measured width where it only walked them
    pave = [ringed(q['r']) for q in D['walkarea'] if live(q)]; pave = [g for g in pave if not g.is_empty]
    tar = unary_union([RL[j].buffer(half(j) - .1, cap_style='flat') for j in range(len(RL)) if KL[j][0] != 'ser']); PT = prep(tar)
    def put(g, k, o):
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                f = '%s/c/%d_%d.json' % (OUT, i, j)
                if f in C and g.intersects(Polygon([(i * CH, j * CH), (i * CH + CH, j * CH), (i * CH + CH, j * CH + CH), (i * CH, j * CH + CH)])): C[f].setdefault(k, []).append(o)
    for g in pave:
        for q in getattr(g.difference(tar) if PT.intersects(g) else g, 'geoms', [g.difference(tar) if PT.intersects(g) else g]):
            if q.geom_type == 'Polygon' and q.area > 1.5: q = q.simplify(.08); put(q, 'a', dict(k='C', p=flat(q.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {}), cy=1)); n['sidewalk areas'] += 1; n['sidewalk m2'] += round(q.area)
    old = [line(r['p']).buffer(1.6) for r in {key(r): r for r in every if r['c'] == 'foo' and not r.get('x')}.values()]; block = unary_union([g.buffer(.4) for g in pave] + old + [tar])
    for q in D['walk']:
        l = LineString(q['p']).simplify(.15); w = next((w for k, w in WALK.items() if q['t']['Width'].startswith(k)), 1.5); l = l.difference(block)
        for g in getattr(l, 'geoms', [l]):
            if g.geom_type == 'LineString' and g.length > 3: put(g, 'r', dict(k='C', c='foo', w=w, p=flat(g.coords), cy=1)); n['sidewalk lines'] += 1; n['sidewalk m'] += round(g.length)

    # ---- street lights and utility poles
    poles = [Point(q['p']) for q in D['pole']]; lights = [Point(q['p']) for q in D['light'] if q['t']['LifeCycleStatus'] == 'Active']; town = prep(unary_union([p.buffer(90) for p in poles + lights])); TP = STRtree(poles); used = set(); put_ = []
    for c in C.values():
        if 'p' in c: k = [p for p in c['p'] if not (p[0] in ('pole', 'polelamp') or p[4:] == ['cy'] or p[0] == 'streetlamp' and town.contains(Point(p[1], p[2])))]; n['guessed lamps taken out'] += sum(p[0] == 'streetlamp' for p in c['p']) - sum(p[0] == 'streetlamp' for p in k); c['p'] = k
    street = [j for j in range(len(RL)) if KL[j][0] != 'ser']; TS = STRtree([RL[j] for j in street])
    def stand(p, kind):
        """At the kerb if the street is drawn over its true place, facing the street it lights."""
        j = street[int(TS.nearest(p))]; d = RL[j].distance(p); x, z = p.x, p.y; q = RL[j].interpolate(RL[j].project(p))
        if d < half(j) + .4 and d > .5: k = (half(j) + .6) / d; x, z = q.x + (x - q.x) * k, q.y + (z - q.y) * k
        for j in sorted(TR.query(Point(x, z).buffer(7)), key=lambda j: RL[j].distance(Point(x, z)) - half(j))[:1]:   # an alley or a driveway drawn a little too wide
            d = RL[j].distance(Point(x, z)); e = RL[j].interpolate(RL[j].project(Point(x, z)))
            if .3 < d < half(j) + .3: k = (half(j) + .35) / d; x, z = e.x + (x - e.x) * k, e.y + (z - e.y) * k
        p = Point(x, z)
        if on(p, .1) or inb(p, .25) or at(x, z) not in C: n[kind + ' with no room'] += 1; return
        if any(math.hypot(x - a, z - c) < 1.2 for a, c in put_[-6:]) or kind == 'lamp' and any(q[0] == 'lamp' and math.hypot(q[1] - x, q[2] - z) < 4 for q in C[at(x, z)].get('p', [])): return
        put_.append((x, z)); C[at(x, z)].setdefault('p', []).append([kind, round(x, 2), round(z, 2), round(math.atan2(q.x - x, q.y - z), 2)] + ['cy'] * (kind == 'lamp')); n[kind] += 1
    wood = [q['t']['Class'] is not None for q in D['pole']]     # a pole with no class carries only a light: a metal post, not a wooden one
    for q in D['light']:
        if q['t']['LifeCycleStatus'] != 'Active': continue
        p = Point(q['p']); k = int(TP.nearest(p)); by = poles[k].distance(p) < 2.5
        if by and k in used: continue
        if by: used.add(k); p = poles[k]
        stand(p, 'polelamp' if by and wood[k] else 'lamp' if q['t']['SubType'] in (0, 3) else 'streetlamp')     # an arm on a utility pole, a low post lamp, a street light
    for k, p in enumerate(poles):
        if k not in used and wood[k]: stand(p, 'pole')

    # ---- cars at the kerb along shopping streets that have parking lanes
    stops = [Point(p[1], p[2]) for c in C.values() for p in c.get('p', []) if p[0] in ('busstop', 'signal', 'stop')]; TB = STRtree(stops); parked = [(v[0], v[1]) for c in C.values() for v in c.get('v', [])]; TV = STRtree([Point(p) for p in parked]); shop = [poly(b) for i, b in B.items() if i not in gone and b['s'] in ('store', 'brick', 'panel')]; TH = STRtree(shop)
    for k, (w, pk) in new.items():
        if not pk: continue
        l = line(k[1])
        for s in np.arange(4, l.length - 3, 6.4):
            x, z, dx, dz = along(l, s)
            for sd in (1, -1):
                o = w / 2 - 1.1; a, c = x - dz * o * sd, z + dx * o * sd; p = Point(a, c)
                if hsh('%d,%d' % (a, c)) % 100 > 55 or at(a, c) not in C or not PLAY.contains(p) or any(KL[j] != k and RL[j].distance(p) < half(j) + 5 and RL[j].distance(l) < .1 and abs(np.dot(along(RL[j], RL[j].project(p))[2:], (dx, dz))) < .9 for j in TR.query(p.buffer(16))): continue
                if len(TH.query(p.buffer(14), predicate='intersects')) == 0 or len(TB.query(p.buffer(11), predicate='intersects')) or len(TV.query(p.buffer(5.4), predicate='intersects')): continue
                C[at(a, c)].setdefault('v', []).append([round(a, 2), round(c, 2), round(math.atan2(dx * sd, dz * sd), 2)]); n['cars parked on main streets'] += 1
    for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    json.dump(nav, open(OUT + '/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
