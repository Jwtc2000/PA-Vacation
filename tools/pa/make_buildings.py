"""Puts the buildings that the map of Port Angeles lacked on it, takes away the ones that do not stand, and gives the wrongly shaped ones a better outline (`new`, `gone` and `shape` in
tools/regions/pa-outlines.json, from read_buildings.py). Cars and trees where a building now is go, fences end at its wall, doors and shop signs move to the wall they were on.
A building that something fixed stands in the way of, such as a street sign, is left as it was.
Run from the repository root after make_outlines.py; safe to repeat. Then: small_roofs.py, make_roofs.py, make_dormers.py, make_porches.py, make_walls.py, back_walls.py, make_wires.py, make_gardens.py,
tools/skate/make_rails.py pa and tools/make_far_buildings.py.   python tools/pa/make_buildings.py"""
import array, collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from make_outlines import OUT, near, pairs, poly
from make_trailers import SIZE as BIG, shape as trailer

SOFT = ('cartgreen', 'cartblue', 'cart', 'bin', 'tub', 'block', 'picnic')      # these go when a wall comes


def ground_of(w):
    T = array.array('H', open(OUT + '/terrain.bin', 'rb').read())
    def ground(x, z):
        c, r = min(max((x - w['x0']) / w['cell'] - .5, 0), w['w'] - 1.001), min(max((z - w['z0']) / w['cell'] - .5, 0), w['h'] - 1.001); i, j = int(c), int(r); a, b = c - i, r - j; k = j * w['w'] + i
        return w['hmin'] + w['hs'] * ((T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + w['w']] * (1 - a) + T[k + w['w'] + 1] * a) * b)
    return ground


def on_wall(P, x, z, nx, nz, far=4.):
    """The nearest spot on a wall of outline P that faces the same way, half a metre or more from its corners: x, z and the wall's own direction."""
    best = None; q = list(P.exterior.coords)
    for a, d in zip(q, q[1:]):
        l = math.dist(a, d)
        if l < 1.2: continue
        ux, uz = (d[0] - a[0]) / l, (d[1] - a[1]) / l; m, k = uz, -ux
        if P.contains(Point((a[0] + d[0]) / 2 + m * .1, (a[1] + d[1]) / 2 + k * .1)): m, k = -m, -k
        if m * nx + k * nz < .9: continue
        t = min(max((x - a[0]) * ux + (z - a[1]) * uz, .6), l - .6); X, Z = a[0] + ux * t, a[1] + uz * t; e = math.dist((X, Z), (x, z))
        if e < far and (best is None or e < best[0]): best = e, X, Z, m, k
    return best and [round(float(v), 3) for v in best[1:]]


def blocked(C, P, old):
    """Which of the outlines P something stands in that cannot give way, and what: a post, a sign, a boat, a row of parking stalls. What stood in the old outline already does not count."""
    fixed = [(Point(q[1], q[2]), q[0]) for c in C.values() for q in c.get('p', []) if q[0] not in SOFT] + [(trailer(*q[:4]), q[0]) for c in C.values() for q in c.get('p', []) if q[0] in BIG] + [(Point(q[0], q[1]), 'stalls') for c in C.values() for q in c.get('l', [])]
    fixed += [(LineString([(x - math.cos(r) * d / 2, z + math.sin(r) * d / 2), (x + math.cos(r) * d / 2, z - math.sin(r) * d / 2)]), 'shop sign') for x, z, r, d, *_ in json.load(open(OUT + '/shopsigns.json', encoding='utf8'))['at']]; T = STRtree([g for g, _ in fixed]); out = {}
    for i, g in P.items():
        hit = [fixed[k][1] for k in T.query(g.buffer(.35), predicate='intersects') if i not in old or old[i].distance(fixed[k][0]) > .02]
        if hit: out[i] = hit[0]
    return out


def main():
    J = json.load(open('tools/regions/pa-outlines.json', encoding='utf8')); C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; n = collections.Counter(); dirty = set(); w = json.load(open(OUT + '/world.json', encoding='utf8')); ground = ground_of(w)
    B = {b['i']: (f, b) for f, c in C.items() for b in c.get('b', [])}; gone = set(J['gone']) & set(B)
    add = {int(i): v for i, v in J['new'].items() if int(i) not in B}; redo = {int(i): v for i, v in J['shape'].items() if int(i) in B and near(B[int(i)][1]['p'], v) and B[int(i)][1]['p'] != v[2:]}
    P = {i: Polygon(pairs(v['p'])).buffer(0) for i, v in add.items()} | {i: Polygon(pairs(v[2:])).buffer(0) for i, v in redo.items()}; old = {i: poly(B[i][1]) for i in redo}
    for i, why in blocked(C, P, old).items(): n['left out, in the way: ' + why] += 1; P.pop(i); add.pop(i, 0); redo.pop(i, 0)

    def stand(b):
        g = [ground(*q) for q in pairs(b['p'])]; b['g'], b['gm'] = round(min(g), 2), round(max(g), 2)
    for i in gone: f, b = B[i]; C[f]['b'].remove(b); dirty.add(f); n['taken away'] += 1
    for i, v in redo.items():
        f, b = B[i]; b['p'] = list(v[2:]); stand(b); dirty.add(f); n['redrawn'] += 1
        for k in ('po', 'jr', 'dm', 'bk', 'dk', 'hd'): b.pop(k, None)
        b['r'] = {'t': 'f', 'u': []}; b['tp'] = round(b['e'], 1); en = [[*q, e[4]] for e in b.get('en', []) if (q := on_wall(P[i], *e[:4]))]; b.pop('en', None)
        if en: b['en'] = en
    for i, v in add.items():
        q = P[i].representative_point(); f = f'{OUT}/c/{math.floor(q.x / 128)}_{math.floor(q.y / 128)}.json'
        if f not in C: n['left out, no chunk there'] += 1; continue
        b = {'i': i, 'p': list(v['p']), 'g': 0, 'gm': 0, 'e': v['e'], 'tp': round(v['e'], 1), 'r': {'t': 'f', 'u': []}, 's': v['s'], 'c': v['c'], 'rc': v['rc'], 'f': max(1, round(v['e'] / 2.9))}; stand(b); C[f].setdefault('b', []).append(b); dirty.add(f); n['added'] += 1

    T = STRtree(list(P.values())); ids = list(P); hit = lambda x, z, r: any(P[ids[k]].distance(q) < r and (ids[k] not in old or old[ids[k]].distance(q) > 0) for q in [Point(x, z)] for k in T.query(q.buffer(r)))
    for f, c in C.items():
        v = [q for q in c.get('v', []) if not hit(q[0], q[1], 1.3)]
        if len(v) < len(c.get('v', [])): n['cars gone'] += len(c['v']) - len(v); c['v'] = v; dirty.add(f)
        p = [q for q in c.get('p', []) if q[0] not in SOFT or not hit(q[1], q[2], .5)]
        if len(p) < len(c.get('p', [])): n['carts and bins gone'] += len(c['p']) - len(p); c['p'] = p; dirty.add(f)
        t = c.get('t', []); keep = [t[k:k + 5] for k in range(0, len(t), 5) if not hit(t[k], t[k + 1], .7)]
        if len(keep) * 5 < len(t): n['trees gone'] += len(t) // 5 - len(keep); c['t'] = [q for k in keep for q in k]; dirty.add(f)
        fence = []
        for q in c.get('w', []):
            l = LineString(pairs(q['p'])) if len(q['p']) > 3 else None; g = l
            for k in T.query(l, predicate='intersects') if l else []: g = g.difference(P[ids[k]].buffer(.02))
            if g is None or g.length > l.length - .05: fence.append(q); continue
            n['fences trimmed'] += 1; dirty.add(f)
            for k in getattr(g, 'geoms', [g]):
                if k.length > .8: fence.append({**q, 'p': [round(e, 2) for s in k.coords for e in s]})
        if 'w' in c: c['w'] = fence
    for f in dirty: open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    S = json.load(open(OUT + '/pois.json', encoding='utf8')); keep = [p for p in S if p['b'] not in gone]
    for p in keep:
        if p['b'] in redo and (q := on_wall(P[p['b']], p['x'], p['z'], p['nx'], p['nz'], 9)): p['x'], p['z'], p['nx'], p['nz'] = q; n['signs moved'] += 1
    if len(keep) < len(S) or n['signs moved']: json.dump(keep, open(OUT + '/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    U = json.load(open(OUT + '/uses.json', encoding='utf8')); U = {k: [i for i in v if i not in gone] for k, v in U.items()}
    for i, v in add.items(): U[('garage' if P[i].area > 18 else 'shed') if v['s'] == 'shed' else 'home' if v['s'] == 'house' else 'commercial'].append(i)
    json.dump({k: sorted(set(v)) for k, v in U.items() if v}, open(OUT + '/uses.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print(dict(n), len(dirty), 'chunks')


if __name__ == '__main__': main()
