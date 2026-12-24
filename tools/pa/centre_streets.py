"""Moves the streets of Port Angeles to the middle of their pavement. OpenStreetMap's lines run up to 7 m beside it; the city's own lines (data/raw-pa/city.json, fetch_city.py)
show both kerbs. Every street is moved sideways to halfway between them, corners included, and gets the width between them where place_city.py had to leave it.
All corners of all streets are solved together, so that junctions stay whole and streets run into bridges, and into the country, where they did.
With the streets move the traffic's map, buses, the ends of alleys and paths, crossing signals and the cars parked at the kerb. Sidewalks are cut anew along the new edges; poles, lamps and
trees that would stand in the road step off it, and poles that had stepped off it before go back to their real place.
Run once from the repository root, before land_use.py and all that follows it, then put back an ungraded terrain.bin and run grade_roads.py (see its header). world.json gets "centred"."""
import collections, glob, json, math, sys
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree

OUT, CH = 'public/data-pa', 128; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); SIDE = ('res', 'ter', 'unc', 'liv'); MAIN = ('pri', 'sec'); STREET = SIDE + MAIN
LANE = 3.6; REACH = 17; STIFF = 150; FAR = 8          # metres: a lane, how far a kerb may be, how gently a street may bend (squared metres), the most a street may move
WALK = {'<36-in': .9, '>=36-in-<44-in': 1., '>=44-in-<48-in': 1.2, '>=4-ft': 1.4, '>=5-ft': 1.6, '>=6-ft': 1.9, '>=7-ft': 2.2, '>=8-ft': 2.5, '>=9-ft': 2.8, '>=10-ft': 3.1}
n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2])); line = lambda p: LineString(pairs(p)); flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]
kf = lambda x, z: (round(x, 1), round(z, 1))


def ringed(R):
    """A paved area with its holes: six blocks have a sidewalk all the way round, and are not paved inside."""
    g = sorted((Polygon(r).buffer(0) for r in R), key=lambda g: -g.area); return g[0].difference(unary_union(g[1:])).buffer(0)


def along(l, s):
    a, b, p = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)), l.interpolate(s); m = math.hypot(b.x - a.x, b.y - a.y) or 1
    return p.x, p.y, (b.x - a.x) / m, (b.y - a.y) / m


def sides(l, T, K, skip, w=0):
    """At every 4 m of a street: how far it is to the kerb on its left and right and how far to trust it, None where another street lies between.
    Where only one kerb of a main street is drawn, the other is taken to be as far off as a street w metres wide has it."""
    for s in np.arange(2, l.length - 1, 4):
        x, z, dx, dz = along(l, s); d = []
        for g in (1, -1):
            q = LineString([(x, z), (x - dz * g * REACH, z + dx * g * REACH)]); d.append(min((q.intersection(K[k]).distance(Point(x, z)) for k in T.query(q, predicate='intersects')), default=None))
        t = 1
        if w and (d[0] is None) != (d[1] is None) and (d[0] or 0) + (d[1] or 0) < w / 2 + 2: i = d.index(None); d[i] = max(w - d[1 - i], .1); t = .25
        if None in d or not 3.2 <= d[0] + d[1] <= 21: yield s, None, 0; continue
        cut = LineString([(x - dz * d[0], z + dx * d[0]), (x + dz * d[1], z - dx * d[1])]); yield s, None if skip(cut, l, Point(x, z)) else d, t


def main():
    M = json.load(open(OUT + '/world.json', encoding='utf8'))
    if M.get('centred'): sys.exit('the streets are in the middle already')
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; D = json.load(open('data/raw-pa/city.json', encoding='utf8')); nav = json.load(open(OUT + '/nav.json', encoding='utf8'))
    key = lambda r: (r['c'], tuple(r['p'])); every = [r for c in C.values() for r in c.get('r', [])]; roads = {key(r): r for r in every if r['c'] in STREET and not r.get('sv')}
    ring = lambda p: len(p) > 3 and math.dist(p[0], p[-1]) < 1 and Polygon(p).buffer(0).area < 400          # a traffic island is no kerb
    K = [LineString(q['p']) for q in D['edge'] if q['t']['Type'] == 'Street' and q['t']['Status'] == 'Active' and len(q['p']) > 1 and not ring(q['p'])]; T = STRtree(K)
    KL = list(roads); L = [line(k[1]) for k in KL]; W0 = [roads[k]['w'] for k in KL]; TR = STRtree(L)

    def skip(cut, l, p):
        """Another street in the same pavement (the two halves of a divided road), or a junction."""
        return any(L[j] is not l and L[j].distance(cut) < .01 and L[j].distance(p) > 1.5 for j in TR.query(cut))
    # ---- 1. how far off the middle, solved for all points of all streets at once
    V = {}; rows, cols, vals, rhs = [], [], [], []; at = lambda p: V.setdefault(kf(*p), len(V))
    def eq(terms, b, w):
        r = len(rhs); rhs.append(b * w)
        for c, v in terms: rows.append(r); cols.append(c); vals.append(v * w)
    S = []; fixed = {kf(d['p'][i], d['p'][i + 2]) for c in C.values() for d in c.get('d', []) for i in (0, -3)} | {kf(*q) for r in every if r.get('x') and r['c'] not in FOOT for q in pairs(r['p'])}
    out_ = json.load(open(OUT + '/roads_wide.json', encoding='utf8')); far = STRtree([Point(q) for e in out_['e'] for q in pairs(e[2])] + [Point(q) for q in pairs(out_['n'])])      # the roads out of town start here
    fixed |= {kf(*q) for k in KL for q in pairs(k[1]) if len(far.query(Point(q).buffer(1.5), predicate='intersects'))}
    for l, k in zip(L, KL):
        P = pairs(k[1]); cum = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(P, P[1:])])]); got = [(s, (d[0] - d[1]) / 2, t) for s, d, t in sides(l, T, K, skip, roads[k]['w'] if k[0] in MAIN else 0) if d and abs(d[0] - d[1]) / 2 < FAR]
        for i, (a, b) in enumerate(zip(P, P[1:])):
            m = math.dist(a, b); i0, i1 = at(a), at(b)
            if i0 == i1 or m < .05: continue
            w = math.sqrt(STIFF / m); eq([(2 * i0, 1), (2 * i1, -1)], 0, w / 3); eq([(2 * i0 + 1, 1), (2 * i1 + 1, -1)], 0, w / 3)
        for s, o, u in got:
            i = min(int(np.searchsorted(cum, s, 'right')) - 1, len(P) - 2); m = cum[i + 1] - cum[i]; t = (s - cum[i]) / (m or 1); nx, nz = -(P[i + 1][1] - P[i][1]) / (m or 1), (P[i + 1][0] - P[i][0]) / (m or 1); a, b = at(P[i]), at(P[i + 1])
            S.append(([(2 * a, nx * (1 - t)), (2 * a + 1, nz * (1 - t)), (2 * b, nx * t), (2 * b + 1, nz * t)], o, u))
    # the chunks' pieces of one street overlap by 24 m, and some streets meet between two points: a point that lies on another piece goes where that piece goes
    E = {}
    for k in KL:
        for a, b in zip(pairs(k[1]), pairs(k[1])[1:]):
            if kf(*a) != kf(*b): E[tuple(sorted((kf(*a), kf(*b))))] = (a, b)
    E = list(E.values()); EL = [LineString(q) for q in E]; TE = STRtree(EL)
    for k in KL:
        for q in pairs(k[1]):
            i = at(q); p = Point(q)
            for j in TE.query(p.buffer(.12)):
                a, b = E[j]; ia, ib = at(a), at(b)
                if i in (ia, ib) or EL[j].distance(p) > .1: continue
                t = EL[j].project(p) / EL[j].length; eq([(2 * i, 1), (2 * ia, t - 1), (2 * ib, -t)], 0, 40); eq([(2 * i + 1, 1), (2 * ia + 1, t - 1), (2 * ib + 1, -t)], 0, 40); n['points tied to another piece'] += 1
    base = len(rhs); w = np.array([u for *_, u in S]); N = 2 * len(V)
    for q in V: 
        if q in fixed: eq([(2 * V[q], 1)], 0, 100); eq([(2 * V[q] + 1, 1)], 0, 100)
        eq([(2 * V[q], 1)], 0, .05); eq([(2 * V[q] + 1, 1)], 0, .05)
    A0 = sp.csr_matrix((vals, (rows, cols)), shape=(len(rhs), N)); r0 = np.array(rhs)
    A1 = sp.csr_matrix(([v for q, *_ in S for _, v in q], ([i for i, (q, *_) in enumerate(S) for _ in q], [c for q, *_ in S for c, _ in q])), shape=(len(S), N)); o = np.array([b for _, b, _ in S]); u = np.array([b for *_, b in S])
    for _ in range(8):                                  # single wild readings (a bay, a corner) lose their say
        X = spsolve((A0.T @ A0 + A1.T @ sp.diags(w) @ A1).tocsc(), A0.T @ r0 + A1.T @ (w * o)); w = u / (1 + ((A1 @ X - o) / .5) ** 2)
    X = X.reshape(-1, 2); size = np.hypot(*X.T); X[size < .15] = 0; print('points', len(V), 'moved over 1 m', int((size > 1).sum()), 'most', round(float(size.max()), 1), 'readings', len(S), 'left over', round(float(np.median(np.abs(A1 @ X.ravel() - o))), 2))
    seg = [(a, b, X[at(a)], X[at(b)], roads[k]['w'] / 2) for k in KL for P in [pairs(k[1])] for a, b in zip(P, P[1:]) if math.dist(a, b) > .05]; SG = [LineString(q[:2]) for q in seg]; TS = STRtree(SG)

    def shift(x, z, reach=None):
        """How far the street under or beside a place has moved, None away from streets."""
        q = V.get(kf(x, z))
        if q is not None: return X[q]
        p = Point(x, z); c = [(SG[j].distance(p) - (0 if reach is None else seg[j][4]), j) for j in TS.query(p.buffer(.3 if reach is None else 13))]; c = min(c, default=None)
        if c is None or c[0] > (.3 if reach is None else reach): return None
        a, b, da, db, _ = seg[c[1]]; t = SG[c[1]].project(p) / SG[c[1]].length; return da * (1 - t) + db * t
    move = lambda x, z, reach=None: (lambda d: (x, z) if d is None else (round(x + float(d[0]), 2), round(z + float(d[1]), 2)))(shift(x, z, reach))

    # ---- 2. the streets themselves; alleys, drives and paths keep their line but still end on the street they came to
    NEW = {}
    for k in KL: NEW[k] = [v for q in pairs(k[1]) for v in move(*q)]
    for r in every:
        k = key(r)
        if k in NEW: r['p'] = NEW[k]; r['_k'] = k
        else:
            P = pairs(r['p'])
            if r['c'] in STREET: r['p'] = [v for q in P for v in move(*q)]; continue
            if r['c'] in FOOT and r.get('cy') : continue
            for i in (0, -1): P[i] = move(*P[i])
            r['p'] = [v for q in P for v in q]
    L2 = [line(NEW[k]) for k in KL]; T2 = STRtree(L2); wide = {}
    def skip2(cut, l, p): return any(L2[j] is not l and L2[j].distance(cut) < .01 and L2[j].distance(p) > 1.5 for j in T2.query(cut))
    for l, k in zip(L2, KL):
        r = roads[k]; g = [d for _, d, _ in sides(l, T, K, skip2) if d and abs(d[0] - d[1]) < 5]
        if len(g) < 3: continue
        q = np.sum(g, 1)
        if np.percentile(q, 75) - np.percentile(q, 25) >= 2.5: continue
        w = round(min(max(float(np.median(q)), 5), 20) * 2) / 2
        if k[0] in MAIN: w = max(w, min(r['w'], (r.get('la') or 2) * 3.2)); pk = round(min((w - (r.get('la') or 2) * LANE) / 2, 2.6), 1); pk = pk if pk >= 2 else 0
        else: pk = r.get('pk', 0)
        if abs(w - r['w']) < .6: continue
        wide[k] = (w, pk); n['streets wider'] += w > r['w']; n['streets narrower'] += w < r['w']
    # a short piece beside a changed one, with no reading of its own, takes after it
    for r in every:
        k = r.pop('_k', None)
        if k in wide:
            r['w'] = wide[k][0]; r.pop('pk', None)
            if wide[k][1]: r['pk'] = wide[k][1]
    W = [wide.get(k, (roads[k]['w'],))[0] if k in wide else w0 for k, w0 in zip(KL, W0)]

    # ---- 3. the traffic's map, buses
    car = nav['car']; old = [line(e['p']) for e in car['e']]
    for g in ('car', 'ped'):
        N_ = nav[g]['n']; N_[:] = [v for q in pairs(N_) for v in move(*q)]
        for e in nav[g]['e']:
            P = pairs(e['p']); Q = [move(*q) if g == 'car' or i in (0, len(P) - 1) else q for i, q in enumerate(P)]
            Q[0], Q[-1] = (N_[2 * e['a']], N_[2 * e['a'] + 1]), (N_[2 * e['b']], N_[2 * e['b'] + 1]); was, now = (sum(math.dist(a, b) for a, b in zip(R, R[1:])) for R in (P, Q)); e['l'] = round(e['l'] + now - was, 1); e['p'] = [v for q in Q for v in q]
    for e, l in zip(car['e'], old):
        m = l.interpolate(.5, normalized=True); j = [j for j in TR.query(m.buffer(.5)) if KL[j][0] == e['c'] and L[j].distance(m) < .15 and KL[j] in wide]
        if j: w, pk = wide[KL[j[0]]]; e['w'] = w; e.pop('pk', None); pk and e.update(pk=pk)
    bus = json.load(open(OUT + '/transit.json', encoding='utf8'))
    for r in bus['routes']:
        for q in r['pats']:
            for s in q['runs']:
                if 'p' in s: s['p'] = [v for a in pairs(s['p']) for v in move(*a)]

    TS_ = bus['stops']

    # ---- 4. cars at the kerb, sidewalks along the new edges
    half = [w / 2 for w in W]; on = lambda p, m: any(L2[j].distance(p) < half[j] + m for j in T2.query(p.buffer(14)))
    for c in C.values():
        keep = []
        for v in c.get('v', []):
            p = Point(v[0], v[1]); j = min(TR.query(p.buffer(12)), key=lambda j: L[j].distance(p) - W0[j] / 2, default=None); d = j is not None and L[j].distance(p) - W0[j] / 2
            if j is None or d > 0: keep += [v] if j is None or not on(p, .8) else []; n['cars with no room'] += len(keep) and keep[-1] is not v; continue
            x, z = move(v[0], v[1], 2); g = W0[j] / 2 - L[j].distance(p); q = Point(x, z); a, b, dx, dz = along(L2[j], L2[j].project(q)); s = 1 if (x - a) * -dz + (z - b) * dx > 0 else -1; o = W[j] / 2 - g; v[0], v[1] = round(a - dz * o * s, 2), round(b + dx * o * s, 2); keep.append(v); n['cars moved with their street'] += 1
        if 'v' in c: c['v'] = keep
    live = lambda q: q['t'].get('Status', 'Active') == 'Active'; pave = [g for g in (ringed(q['r']) for q in D['walkarea'] if live(q)) if not g.is_empty]
    tar = unary_union([L2[j].buffer(half[j] - .1, cap_style='flat') for j in range(len(L2))]); PT = prep(tar)
    for c in C.values():
        for k in ('r', 'a'):
            if k in c: c[k] = [q for q in c[k] if 'cy' not in q]
    def put(g, k, o):
        x0, z0, x1, z1 = g.bounds
        for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1):
            for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1):
                f = f'{OUT}/c/{i}_{j}.json'
                if f in C and g.intersects(Polygon([(i * CH, j * CH), (i * CH + CH, j * CH), (i * CH + CH, j * CH + CH), (i * CH, j * CH + CH)])): C[f].setdefault(k, []).append(o)
    for g in pave:
        g = g.difference(tar) if PT.intersects(g) else g
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'Polygon' and q.area > 1.5: q = q.simplify(.08); put(q, 'a', dict(k='C', p=flat(q.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {}), cy=1)); n['sidewalk areas'] += 1
    foot = {key(r): r for c in C.values() for r in c.get('r', []) if r['c'] == 'foo' and not r.get('x')}; block = unary_union([g.buffer(.4) for g in pave] + [line(r['p']).buffer(1.6) for r in foot.values()] + [tar])
    for q in D['walk']:
        l = LineString(q['p']).simplify(.15); w = next((w for k, w in WALK.items() if q['t']['Width'].startswith(k)), 1.5); l = l.difference(block)
        for g in getattr(l, 'geoms', [l]):
            if g.geom_type == 'LineString' and g.length > 3: put(g, 'r', dict(k='C', c='foo', w=w, p=flat(g.coords), cy=1)); n['sidewalk lines'] += 1

    # ---- 5. what stands beside the street
    true = {'pole': [q['p'] for q in D['pole']], 'light': [q['p'] for q in D['light'] if q['t']['LifeCycleStatus'] == 'Active']}; true['pole'] = true['pole'] + true['light']; true = {k: STRtree([Point(*(q[0] if isinstance(q[0], list) else q)) for q in v]) for k, v in true.items()}
    B = [Polygon(pairs(b['p'])).buffer(.25) for c in C.values() for b in c.get('b', []) if len(b['p']) > 5]; TB = STRtree(B); inb = lambda p: len(TB.query(p, predicate='intersects')) > 0
    A = [Polygon(pairs(a['p'])).buffer(.2) for c in C.values() for a in c.get('a', []) if a['k'] in 'PAG' and len(a['p']) > 5]; TA = STRtree(A); S2 = {key(r): r for c in C.values() for r in c.get('r', []) if r['c'] == 'ser'}; TD = STRtree([line(r['p']).buffer(r['w'] / 2 + .3) for r in S2.values()])
    SV = [line(r['p']) for r in S2.values()]; SW = [r['w'] / 2 for r in S2.values()]; TV = STRtree(SV); alley = lambda p: any(SV[j].distance(p) < SW[j] + .1 for j in TV.query(p.buffer(8)))
    def out(x, z, m):
        """The nearest place clear of every street, and of alleys where that is possible."""
        r = edge(x, z, m)
        if r is None or not alley(Point(r)) and not inb(Point(r)): return r
        j = min(T2.query(Point(r).buffer(20)), key=lambda j: L2[j].distance(Point(r)) - half[j]); _, _, dx, dz = along(L2[j], L2[j].project(Point(r)))
        for a in (1, -1, 2, -2, 3, -3, 4.5, -4.5, 6, -6):
            q = edge(r[0] + dx * a, r[1] + dz * a, m)
            if q and not alley(Point(q)) and not inb(Point(q)): return q
        return r
    def edge(x, z, m):
        for _ in range(4):
            p = Point(x, z); j = min((j for j in T2.query(p.buffer(14)) if L2[j].distance(p) < half[j] + m - .02), key=lambda j: L2[j].distance(p) - half[j], default=None)
            if j is None: return round(x, 2), round(z, 2)
            q = L2[j].interpolate(L2[j].project(p)); d = q.distance(p)
            if d < .2: _, _, dx, dz = along(L2[j], L2[j].project(p)); x, z = q.x - dz * (half[j] + m), q.y + dx * (half[j] + m)
            else: k = (half[j] + m) / d; x, z = q.x + (x - q.x) * k, q.y + (z - q.y) * k
        return None
    moved = collections.defaultdict(list)
    for f, c in C.items():
        keep = []
        for p in c.get('p', []):
            x, z = p[1], p[2]; k = p[0]; q = Point(x, z)
            if k == 'signal': x, z = move(x, z, 9)
            if k in ('pole', 'polelamp', 'lamp', 'streetlamp') and len(p) < 6:
                T_ = true['pole' if k != 'lamp' else 'light']; j = T_.nearest(q); g = T_.geometries[j]
                if .3 < g.distance(q) < 6 and not on(g, .35) and on(Point(*[g.x, g.y]), 8) and not inb(g) and not len(TA.query(g, predicate='intersects')) and not len(TD.query(g, predicate='intersects')): x, z = round(g.x, 2), round(g.y, 2); n['poles back in their place'] += 1
            if k not in ('rwylight', 'rwygreen') and on(Point(x, z), .3): r = out(x, z, .6); n['things moved off the street'] += 1
            else: r = (x, z)
            if (r is None or r != (p[1], p[2]) and inb(Point(r))): n['things with no room: ' + k] += 1; continue
            p[1], p[2] = r; keep.append(p)
        if 'p' in c: c['p'] = keep
        t = c.get('t', []); tt = []
        for i in range(0, len(t), 5):
            q = t[i:i + 5]
            if on(Point(q[0], q[1]), .7):
                r = out(q[0], q[1], 1.); n['trees moved off the street'] += 1
                if r is None or inb(Point(r)) or math.dist(r, q[:2]) > 5: n['trees taken out'] += 1; continue
                q[:2] = r
            tt += q
        if t: c['t'] = tt
    for q in TS_:
        if on(Point(q[2], q[3]), .5) and (r := out(q[2], q[3], .6)): q[2:4] = r; n['bus stops moved off the street'] += 1
    for c in C.values():
        for b in c.get('b', []):
            if any(L2[j].buffer(half[j]).intersection(Polygon(pairs(b['p'])).buffer(0)).area > 1 for j in T2.query(Polygon(pairs(b['p'])).buffer(8))) and not b.get('bg'): n['buildings in a street'] += 1; print('  building in a street', b['i'], b['p'][:2])
    UP = [(c, p) for c in C.values() for p in c.get('p', []) if p[0] in ('pole', 'polelamp', 'streetlamp', 'lamp')]; UP.sort(key=lambda q: q[1][0] == 'lamp')   # one light, drawn twice before: the city's stays
    T3 = STRtree([Point(p[1:3]) for _, p in UP]); gone = set()
    for i, (c, p) in enumerate(UP):
        if i not in gone:
            for j in T3.query(Point(p[1:3]).buffer(.3), predicate='intersects'):
                if j > i and j not in gone: gone.add(j); n['lamps drawn twice'] += 1
    drop = {id(UP[j][1]) for j in gone}
    for c in C.values():
        if 'p' in c: c['p'] = [p for p in c['p'] if id(p) not in drop]
    for f in list(C):   # things that crossed a chunk's border go to their new chunk
        for p in [p for p in C[f].get('p', [])]:
            g = f'{OUT}/c/{math.floor(p[1] / CH)}_{math.floor(p[2] / CH)}.json'
            if g != f and g in C: C[f]['p'].remove(p); C[g].setdefault('p', []).append(p); n['changed chunk'] += 1
        for v in [v for v in C[f].get('v', [])]:
            g = f'{OUT}/c/{math.floor(v[0] / CH)}_{math.floor(v[1] / CH)}.json'
            if g != f and g in C: C[f]['v'].remove(v); C[g].setdefault('v', []).append(v)
    if '--dry' not in sys.argv:
        for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
        for f, o in (('nav', nav), ('transit', bus)): json.dump(o, open(f'{OUT}/{f}.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
        M['centred'] = 1; json.dump(M, open(OUT + '/world.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for k, v in sorted(n.items()): print('  ', k, v)


if __name__ == '__main__': main()
