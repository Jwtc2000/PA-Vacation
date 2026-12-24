"""Gives the people of Port Angeles the sidewalks. OpenStreetMap maps few of them there, so the walking graph in nav.json covers
little of the town; the city's own survey (place_city.py) drew the paved strips into the chunk files. This follows each street
along those strips and joins them at the corners: around a corner, and across the mouth of each street that meets there.
Reads nav.json and the chunk files, writes walks.json only; src/regions/pa/walks.ts adds it to the graph while loading.
Run from the repository root after clear_paths.py; safe to repeat.   python tools/pa/make_walks.py"""
import json, glob, math, collections
import numpy as np, shapely
from shapely.geometry import LineString, Polygon, Point
from shapely.strtree import STRtree
O = 'public/data-pa'; STEP = 3; B = {}; S = []
for f in glob.glob(O + '/c/*.json'):
    d = json.load(open(f, encoding='utf8'))
    for b in d.get('b', []): B[b['i']] = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0)
    for a in d.get('a', []):
        if a['k'] == 'C' and a.get('cy'): S.append(Polygon(list(zip(a['p'][::2], a['p'][1::2])), [list(zip(h[::2], h[1::2])) for h in a.get('h', [])]).buffer(0))
    for r in d.get('r', []):
        if r['c'] == 'foo' and r.get('cy'): S.append(LineString(list(zip(r['p'][::2], r['p'][1::2]))).buffer(r['w'] / 2, cap_style='flat'))
B = list(B.values()); BT = STRtree(B); PT = STRtree(S); nav = json.load(open(O + '/nav.json', encoding='utf8')); C = nav['car']; P = nav['ped']
E = [e for e in C['e'] if e['c'] not in ('ser', 'mot') and 'y' not in e]; roads = [LineString(list(zip(e['p'][::2], e['p'][1::2]))) for e in E]
tar = [l.buffer(e['w'] / 2 - .1, cap_style='flat') for l, e in zip(roads, E)]; TT = STRtree(tar); RT = STRtree(roads); n = collections.Counter()
paved = lambda q: len(PT.query(Point(q), predicate='intersects')) > 0
clear = lambda g, m=.5: len(BT.query(g.buffer(m), predicate='intersects')) == 0
nodes = []; out = []; ends = collections.defaultdict(list)  # street corner -> ends of the sidewalks that come to it
def node(q): nodes.append((round(q[0], 1), round(q[1], 1))); return len(nodes) - 1
def add(a, b, pts, w, k): out.append((a, b, pts, w, k))  # k: 0 a broad pavement, 1 a quiet one, 2 a corner, crossing or join
for e, l in zip(E, roads):
    m = max(2, round(l.length / STEP)); D = np.linspace(0, l.length, m + 1); at = [l.interpolate(v) for v in D]
    for side in (1, -1):
        row = []
        for i, v in enumerate(D):
            u, q = l.interpolate(max(0, v - 1)), l.interpolate(min(l.length, v + 1)); dx, dz = q.x - u.x, q.y - u.y; k = math.hypot(dx, dz) or 1; nx, nz = -dz / k * side, dx / k * side; run = []
            for o in np.arange(e['w'] / 2 + .3, e['w'] / 2 + 6.5, .3):
                if paved((at[i].x + nx * o, at[i].y + nz * o)): run.append(o)
                elif run: break
            if not run: row.append(None); continue
            wide = min(run[-1] - run[0] + .3, 4); o = run[0] + wide / 2 - .15; g = Point(at[i].x + nx * o, at[i].y + nz * o)
            row.append((o, wide, nx, nz) if wide >= .8 and clear(g) and not len(TT.query(g, predicate='intersects')) else None)
        # short gaps (driveways) are walked straight over
        i = 0; runs = []; cur = []
        for i, r in enumerate(row):
            if r:
                if cur and i - cur[-1] > 6: runs.append(cur); cur = []
                cur.append(i)
        if cur: runs.append(cur)
        for r in runs:
            o = np.array([row[i][0] for i in r]); o = np.convolve(np.pad(o, 1, 'edge'), [.25, .5, .25], 'valid'); pts = [(at[i].x + row[i][2] * v, at[i].y + row[i][3] * v) for i, v in zip(r, o)]
            if len(pts) < 3: continue
            g = LineString(pts).simplify(.2)
            if g.length < 8 or not clear(g, .3): n['too short or against a wall'] += 1; continue
            gap = min((g.distance(B[k]) for k in BT.query(g.buffer(3))), default=9); w = round(max(.4, min(float(np.median([row[i][1] for i in r])), (gap - .35) / .42)), 1)
            q = list(g.coords); a, b = node(q[0]), node(q[-1]); add(a, b, q, w, int(np.median([row[i][1] for i in r]) < 2.2)); n['quiet m'] += round(g.length) * out[-1][4]; n['sidewalks'] += 1; n['sidewalk m'] += round(g.length)
            if D[r[0]] < 24: ends[e['a']].append((a, w))
            if l.length - D[r[-1]] < 24: ends[e['b']].append((b, w))
arms = collections.Counter(v for e in E for v in (e['a'], e['b']))
for c, L in ends.items():
    x, z = C['n'][2 * c], C['n'][2 * c + 1]; L.sort(key=lambda t: math.atan2(nodes[t[0]][1] - z, nodes[t[0]][0] - x))
    for i, (a, w) in enumerate(L):
        b, v = L[(i + 1) % len(L)]
        if a == b or len(L) == 2 and i == 1: continue
        d = math.dist(nodes[a], nodes[b]); g = LineString([nodes[a], nodes[b]]) if d > .1 else Point(nodes[a]); across = len(RT.query(g, predicate='intersects')) > 0
        if across and arms[c] < 3 or d > (26 if across else 34): continue  # only an alley meets the street here: nobody crosses
        if not clear(g, .3): n['corners through a building'] += 1; continue
        add(a, b, [nodes[a], nodes[b]], min(w, v, 2), 2); n['crossings' if across else 'corners'] += 1
# to the mapped paths, where one ends close by
used = sorted({v for e in P['e'] for v in (e['a'], e['b'])}); U = [(P['n'][2 * v], P['n'][2 * v + 1]) for v in used]; UT = STRtree([Point(u) for u in U]); own = len(nodes)
for a in range(own):
    q = Point(nodes[a]); k = UT.query(q, predicate='dwithin', distance=14)
    for u in sorted(k, key=lambda i: q.distance(Point(U[i])))[:1]:
        g = LineString([nodes[a], U[u]]) if q.distance(Point(U[u])) > .1 else q
        if clear(g, .3): b = len(nodes); nodes.append(U[u]); add(a, b, [nodes[a], U[u]], 1.5, 2); n['joins to mapped paths'] += 1
# keep what hangs together with the mapped paths, or is a neighbourhood of its own
par = {}
def f(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
key = lambda v: nodes[v] if v >= own else v
for a, b, *_ in out: par[f(key(a))] = f(key(b))
for e in P['e']: par[f(tuple(P['n'][2 * e['a']:2 * e['a'] + 2]))] = f(tuple(P['n'][2 * e['b']:2 * e['b'] + 2]))
size = collections.Counter()
for a, b, p, w, k in out: size[f(key(a))] += LineString(p).length if math.dist(p[0], p[-1]) > 0 else 0
keep = [e for e in out if size[f(key(e[0]))] > 60]; n['dropped stubs'] = len(out) - len(keep)
print('parts', [round(v) for k, v in size.most_common(8)])
ids = {}; N = []; W = []
def idx(v):
    if key(v) not in ids: ids[key(v)] = len(N) // 2; N.extend(round(c * 10) for c in nodes[v])
    return ids[key(v)]
for a, b, p, w, k in keep: W.append([idx(a), idx(b), k, round(w * 10), [round(c * 10) for q in p[1:-1] for c in q]])
json.dump({'n': N, 'e': W}, open(O + '/walks.json', 'w', newline='\n'), separators=(',', ':')); print(dict(n), 'edges', len(W))
