"""Clears the ferry dock out of the Edmonds map and writes its railway down.

The generated map draws the dock as OpenStreetMap has it: flat outlines and a road on stilts. The game builds the dock, its overhead walkway,
the waiting hall and the ramp itself (src/regions/edmonds/terminal.ts), so their outlines, paths and lanes leave the map here. The streets
that lead to the dock stop at its landward end. Business and artwork names that belong to someone leave the list of places, and the railway's
centre lines go to rails.json (process.py reads roads only).
Run from the repository root after carve_water.py and before grade_roads.py; safe to repeat.   REGION=edmonds REGION_ANY_DIR=1 python tools/edmonds/clear_terminal.py"""
import json, glob, os, sys, pyproj
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from region import R as REGION
O = REGION['out']
# the dock's own directions: s runs from sea (negative) to shore, t runs south across it. The same numbers are in src/regions/edmonds/dock.ts
A = (.92192576, .38736661); st = lambda x, z: (x * A[0] + z * A[1], -x * A[1] + z * A[0]); END = 89.9
on = lambda s, t: -240 < s < END and 27 < t < 78 and not (s > -10 and t > 62)
pts = lambda p, k=2: [st(p[i], p[i + k - 1]) for i in range(0, len(p) - k + 1, k)]
n = dict(b=0, r=0, d=0, a=0, s=0, p=0, nav=0)
for f in glob.glob(f'{O}/c/*.json'):
    c = json.load(open(f, encoding='utf8')); was = json.dumps(c)
    def drop(k, test):
        if k in c: L = [q for q in c[k] if not test(q)]; n[k] += len(c[k]) - len(L); c[k] = L
    def share(q, k=2): P = pts(q['p'], k); return sum(on(*p) for p in P) / len(P)
    drop('b', lambda q: share(q) > .4); drop('d', lambda q: share(q, 3) > .5); drop('r', lambda q: share(q) == 1 and q['c'] in ('foo', 'ste', 'pri', 'ser'))
    drop('a', lambda q: q['k'] == 'J' and share(q) > .5); drop('s', lambda q: share(q) == 1)
    # bins and bike racks where the waiting hall's steps are, and grass that would come up through the head of the dock
    drop('p', lambda q: 10 < st(q[1], q[2])[0] < 84.5 and 36 < st(q[1], q[2])[1] < 67)
    if f.endswith(('/0_0.json', '/-1_0.json')): c['a'] = [q for q in c.get('a', []) if q.get('dock') is None] + [dict(k='C', p=[round(v, 1) for q in ((14, 38), (90, 38), (90, 66), (14, 66)) for v in (q[0] * A[0] - q[1] * A[1], q[0] * A[1] + q[1] * A[0])], dock=1)]
    if json.dumps(c) != was: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
nav = json.load(open(f'{O}/nav.json', encoding='utf8'))
for k in ('car', 'ped'):
    E = [e for e in nav[k]['e'] if not any(on(*p) and p[0] < 88 for p in pts(e['p']))]; n['nav'] += len(nav[k]['e']) - len(E); nav[k]['e'] = E
json.dump(nav, open(f'{O}/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
OUT = {"Anthony's Home Port", 'Trailer', 'Permit', 'Public', 'Boat Repair Yard', 'Transfixed', 'Après Le Bain', 'Cedar Dreams', 'Standing Wave', 'Emergence', 'Ananda', 'Friendship Tree', "Kayə's Gift", 'Kayə’s Gift', 'Beach Landing'}
w = json.load(open(f'{O}/world.json', encoding='utf8')); seen = set(); P = []
for p in w['places']:
    if p['n'] in OUT or p['n'] in seen: continue
    seen.add(p['n']); P.append(p)
for p in P: p['n'] = p['n'].replace('Sounder Parking', 'Train Station Parking')  # the commuter railway's own name
w['places'] = P; json.dump(w, open(f'{O}/world.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
T = pyproj.Transformer.from_crs(4326, 26910, always_xy=True); x0, z0, x1, z1 = w['x0'], w['z0'], w['x0'] + w['w'] * w['cell'], w['z0'] + w['h'] * w['cell']; R = []
W = json.load(open('data/raw-edmonds/osm_ways.json', encoding='utf8')); W = W['elements']; N = {q['id']: q for q in W if q['type'] == 'node'}
for q in W:
    if q['type'] != 'way' or q['tags'].get('railway') != 'rail': continue
    run = []
    for g in (N[i] for i in q['nodes']):
        e, m = T.transform(g['lon'], g['lat']); x, z = e - REGION['origin'][0], REGION['origin'][1] - m
        if x0 < x < x1 and z0 < z < z1: run += [round(x, 2), round(z, 2)]
        elif len(run) > 2: R.append(run); run = []
        else: run = []
    if len(run) > 2: R.append(run)
# where streets cross the railway: x, z, the street's width, the railway's heading (atan2(dx, dz))
from shapely.geometry import LineString
import math
X = []; S = {}
for f in glob.glob(f'{O}/c/*.json'):
    for r in json.load(open(f, encoding='utf8')).get('r', []):
        if r['c'] not in ('foo', 'ste', 'pat', 'cyc') and len(r['p']) >= 4: S[tuple(r['p'])] = r['w']
for p, wd in S.items():
    L = LineString(list(zip(p[::2], p[1::2])))
    for r in R:
        I = L.intersection(LineString(list(zip(r[::2], r[1::2]))))
        for g in getattr(I, 'geoms', [I]):
            if g.geom_type != 'Point' or g.is_empty or any(math.hypot(g.x - q[0], g.y - q[1]) < 3 for q in X): continue
            i = min(range(0, len(r) - 2, 2), key=lambda i: LineString([r[i:i + 2], r[i + 2:i + 4]]).distance(g)); X.append([round(g.x, 1), round(g.y, 1), wd, round(math.atan2(r[i + 2] - r[i], r[i + 3] - r[i + 1]), 3)])
print('level crossings', X); R = dict(lines=R, cross=X)
json.dump(R, open(f'{O}/rails.json', 'w'), separators=(',', ':'))
print('removed', n, 'places', [p['n'] for p in P], 'rail lines', len(R['lines']))
