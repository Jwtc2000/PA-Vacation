"""Puts the garages, sheds and small houses on the map of Port Angeles that street photos show and the map lacked, with the size, colours, roof, doors and windows measured on the
photos, and takes away the buildings that the photos show are gone (tools/regions/pa-sheds-<name>.json). Trees and parked cars where a wall now is go, and fences end at it.
Run from the repository root after make_buildings.py and the tools for roofs, walls and openings, and before photo_ground.py, make_fences.py, make_yard.py, make_wires.py and
tools/skate/make_rails.py; safe to repeat.   python tools/pa/photo_sheds.py south"""
import collections, glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from make_buildings import SOFT, ground_of
from make_outlines import OUT, pairs
from shared_lists import save

D = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False); n = collections.Counter(); J = json.load(open(f'tools/regions/pa-sheds-{sys.argv[1]}.json', encoding='utf8')); gone = set(J['gone'])
C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; ground = ground_of(json.load(open(OUT + '/world.json', encoding='utf8'))); new = {v['i']: v for v in J['new']}; P = {i: Polygon(pairs(v['p'])) for i, v in new.items()}
T = STRtree(list(P.values())); ids = list(P); hit = lambda x, z, r: any(P[ids[k]].distance(Point(x, z)) < r for k in T.query(Point(x, z).buffer(r)))


def record(v):
    """The building as the map's chunks hold it: heights over the sea, and only the walls that have something on them."""
    g = [ground(*q) for q in pairs(v['p'])]; b = {'i': v['i'], 'p': v['p'], 'g': round(min(g), 2), 'gm': round(max(g), 2), 'e': v['e'], 'tp': v['tp'], 'r': v['r'], 's': v['s'], 'c': v['c'], 'rc': v['rc'], 'f': 1, 'en': v['en'], 'op': {k: q for k, q in v['op'].items() if q}, 'tr': v['tr']}
    b |= {k: v[k] for k in ('mt', 'sd') if k in v}
    return b


was = {f: D(c) for f, c in C.items()}; have = {b['i'] for c in C.values() for b in c.get('b', [])}
for f, c in C.items():
    if 'b' in c: c['b'] = [b for b in c['b'] if b['i'] not in gone and b['i'] not in new]
    if v := c.get('v'): c['v'] = [q for q in v if not hit(q[0], q[1], 1.3)]; n['cars gone'] += len(v) - len(c['v'])
    if p := c.get('p'): c['p'] = [q for q in p if q[0] not in SOFT or not hit(q[1], q[2], .5)]; n['carts and bins gone'] += len(p) - len(c['p'])
    if t := c.get('t'): c['t'] = [q for k in range(0, len(t), 5) if not hit(t[k], t[k + 1], .7) for q in t[k:k + 5]]; n['trees gone'] += (len(t) - len(c['t'])) // 5
    fence = []
    for q in c.get('w', []):
        l = g = LineString(pairs(q['p'])) if len(q['p']) > 3 else None
        for k in T.query(l, predicate='intersects') if l else []: g = g.difference(P[ids[k]].buffer(.02))
        if g is None or g.length > l.length - .05: fence.append(q); continue
        n['fences trimmed'] += 1; fence += [{**q, 'p': [round(e, 2) for s in k.coords for e in s]} for k in getattr(g, 'geoms', [g]) if k.length > .8]
    if 'w' in c: c['w'] = fence
for i, v in new.items():
    q = P[i].centroid; C[f'{OUT}/c/{math.floor(q.x / 128)}_{math.floor(q.y / 128)}.json'].setdefault('b', []).append(record(v)); n['added'] += i not in have
n['taken away'] = len(gone & have)
for f, c in C.items():
    if D(c) != was[f]: open(f, 'w', encoding='utf8').write(D(c)); n['chunks written'] += 1
U = json.load(open(OUT + '/uses.json', encoding='utf8')); U = {k: [i for i in v if i not in gone and i not in new] for k, v in U.items()}
for i, v in new.items(): U['home' if v['s'] == 'house' else v.get('u', 'shed')].append(i)
save(OUT + '/uses.json', {k: sorted(set(v)) for k, v in U.items() if v}); print(dict(n))
