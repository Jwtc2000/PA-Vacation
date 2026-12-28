"""Decks for the piers of Port Angeles, from the outlines already in the chunks (area kind J, OpenStreetMap man_made=pier).
The ground stops at the shore, so a pier needs a deck of its own: this writes the outlines and deck heights that src/regions/pa/fleet/harbour.ts builds,
and stands the buildings on a pier on its deck. Run from the repo root after refine_buildings.py and grade_roads.py; safe to repeat. Needs numpy and shapely."""
import glob, json
import numpy as np
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

D = 'public/data-pa/'
W = json.load(open(D + 'world.json')); T = np.fromfile(D + 'terrain.bin', '<u2').reshape(W['h'], W['w']) if W['w'] else None
CITY = json.load(open('src/regions/pa/fleet/citypier.json', encoding='utf8'))['decks']  # City Pier's two levels, measured by hand
DRAWN = (3341610, 110, 111, 417, 3139494)  # its tower, hall and sheds are modelled in fleet/tower.ts and fleet/citypier.ts, so the plain buildings on their outlines go
LOG_PIER = Point(-969, -757)  # already built, see PIERS in berths.ts


def ground(x, z):
    i, j = (x - W['x0']) / W['cell'], (z - W['z0']) / W['cell']; a, b = int(i), int(j); u, v = i - a, j - b
    q = T[b:b + 2, a:a + 2].astype(float) * W['hs'] + W['hmin']
    return (q[0, 0] * (1 - u) + q[0, 1] * u) * (1 - v) + (q[1, 0] * (1 - u) + q[1, 1] * u) * v


poly = lambda p: Polygon(list(zip(p[::2], p[1::2])))
files = {f: json.load(open(f)) for f in sorted(glob.glob(D + 'c/*.json'))}
for d in files.values():
    if any(b['i'] in DRAWN for b in d.get('b', [])): d['b'] = [b for b in d['b'] if b['i'] not in DRAWN]; d['_'] = 1
parts = [poly(a['p']).buffer(0).buffer(.02, join_style=2) for d in files.values() for a in d.get('a', []) if a['k'] == 'J']
decks = []
for g in getattr(unary_union(parts), 'geoms', []):
    if g.area < 60 or g.distance(LOG_PIER) < 1 or g.contains(Point(220, -296)): continue
    x0, z0, x1, z1 = g.bounds; inside = [ground(x, z) for x in np.arange(x0, x1, 2) for z in np.arange(z0, z1, 2) if g.contains(Point(x, z))]
    if np.mean(np.array(inside) < 1.2) < .3: continue  # stands on dry land
    ring = g.buffer(1.5).exterior; shore = [h for h in (ground(q.x, q.y) for q in (ring.interpolate(s) for s in np.arange(0, ring.length, 2))) if h > 1.8]
    top = round(float(min(4.6, max(3.0, np.percentile(shore, 75)))) if len(shore) > 1 else 3.4, 2); s = g.simplify(.3)
    decks.append({'top': top, 'p': [round(v, 1) for q in list(s.exterior.coords)[:-1] for v in q]})
    for d in files.values():
        for b in d.get('b', []):
            up = top - b["g"]
            q = poly(b['p']).buffer(0)
            if up < .3 or g.intersection(q).area < .5 * q.area: continue
            e = max(3.0, round(b['e'] - up, 2)) if b['e'] > 3.4 else b['e']  # measured from the water; the small ones are a guess, not measured
            if b['r']['t'] == 'g':
                for r in b['r']['r']: r[5] = round(max(e + .6, r[5] - (b['e'] - e)), 3)
            print('lifted', b['i'], b['s'], b['g'], '->', top, 'height', b['e'], '->', e); b['e'] = e; b['g'] = top; b['gm'] = max(b['gm'], top); d['_'] = 1
for f, d in files.items():
    if d.pop('_', 0): json.dump(d, open(f, 'w'), separators=(',', ':'))
decks += [{'top': c['top'], 'p': c['p'], 'city': 1} for c in CITY]
json.dump(decks, open('src/regions/pa/fleet/decks.json', 'w'), separators=(',', ':'))
print(len(decks), 'decks', [(round(poly(d['p']).centroid.x), round(poly(d['p']).centroid.y), d['top']) for d in decks])
