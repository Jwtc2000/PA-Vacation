"""Moves the buildings of Port Angeles onto the spots where the 2017 lidar shows their roofs (tools/regions/pa-outlines.json, from read_outlines.py). The outlines were traced from aerial photos
that lie up to a metre and a half to the east or west, strip by strip. Doors, roofs, dormers and shop signs go along; cars, trees and posts that a building would land on step aside with it.
Run from the repository root after place_business.py; safe to repeat, a building that has moved stays. Then: make_wires.py, make_gardens.py, tools/skate/make_rails.py pa and tools/make_far_buildings.py.
python tools/pa/make_outlines.py"""
import array, collections, glob, json, math, re
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.strtree import STRtree
from make_trailers import SIZE as BIG

OUT = 'public/data-pa'; pairs = lambda p: list(zip(p[::2], p[1::2])); poly = lambda b: Polygon(pairs(b['p'])).buffer(0); near = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1]) < .05


def slide(p, d): p[::2] = [round(v + d[0], 2) for v in p[::2]]; p[1::2] = [round(v + d[1], 2) for v in p[1::2]]


def spot(q, d): q[0] = round(q[0] + d[0], 3); q[1] = round(q[1] + d[1], 3)


def main():
    J = json.load(open('tools/regions/pa-outlines.json', encoding='utf8')); M = {int(k): v for k, v in J['moved'].items()}; C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; n = collections.Counter(); went = {}; dirty = set(); w = json.load(open(OUT + '/world.json', encoding='utf8'))
    T = array.array('H', open(OUT + '/terrain.bin', 'rb').read())

    def ground(x, z):
        c, r = min(max((x - w['x0']) / w['cell'] - .5, 0), w['w'] - 1.001), min(max((z - w['z0']) / w['cell'] - .5, 0), w['h'] - 1.001); i, j = int(c), int(r); a, b = c - i, r - j; k = j * w['w'] + i
        return w['hmin'] + w['hs'] * ((T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + w['w']] * (1 - a) + T[k + w['w'] + 1] * a) * b)

    # a building whose new wall would run into something that cannot give way (a post beside a street, a sign on its pole) stays, and so does one that would then touch it
    B = {b['i']: b for c in C.values() for b in c.get('b', [])}; own = {int(k) for k in re.findall(r'\bid: (\d+)', open('src/regions/pa/landmarks/lots.ts', encoding='utf8').read())}; M = {i: m for i, m in M.items() if i in B and i not in own and near(B[i]['p'], m)}; P = {i: poly(b) for i, b in B.items()}
    ways = [(LineString(pairs(r['p'])), r['w'] / 2 + .35) for c in C.values() for r in c.get('r', []) if len(r['p']) > 3 and r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc')]; W = STRtree([l for l, _ in ways]); drive = STRtree([Polygon(pairs(a['p'])).buffer(0) for c in C.values() for a in c.get('a', []) if a.get('dw') and len(a['p']) > 5])
    kind = [q[0] for c in C.values() for q in c.get('p', [])]; things = [(q[1], q[2]) for c in C.values() for q in c.get('p', [])]; T1 = STRtree([Point(q) for q in things]); signs = []; long = [affinity.translate(affinity.rotate(box(-BIG[q[0]][0] / 2, -BIG[q[0]][1], BIG[q[0]][0] / 2, BIG[q[0]][2]), -math.degrees(q[3]), origin=(0, 0)), q[1], q[2]) for c in C.values() for q in c.get('p', []) if q[0] in BIG]; T3 = STRtree(long)
    for x, z, r, wide, *_ in json.load(open(OUT + '/shopsigns.json', encoding='utf8'))['at']: signs.append(LineString([(x - math.cos(r) * wide / 2, z + math.sin(r) * wide / 2), (x + math.cos(r) * wide / 2, z - math.sin(r) * wide / 2)]))
    T2 = STRtree(signs)
    def stuck(i):
        d = M[i][2:]; was = P[i]; now = affinity.translate(was, *d)
        for k in T1.query(now.buffer(.35), predicate='intersects'):
            q = Point(things[k]); g = Point(things[k][0] + d[0], things[k][1] + d[1])
            if was.distance(q) == 0 or now.distance(q) >= was.distance(q): continue
            if kind[k] == 'signfoot' or any(l.distance(g) < e for l, e in (ways[j] for j in W.query(g.buffer(9)))) or any(j != k and math.dist(things[j], (g.x, g.y)) < .7 for j in T1.query(g.buffer(1))): return True
        if any(long[k].distance(was) > 0 for k in T3.query(now.buffer(.1), predicate='intersects')): return True      # a boat or a trailer
        return any(signs[k].distance(was) > 0 for k in T2.query(now.buffer(.2), predicate='intersects'))
    todo = [i for i in M if stuck(i)]; T0 = STRtree(list(P.values())); ids = list(P); new = {i: affinity.translate(P[i], *M[i][2:]) if i in M else P[i] for i in ids}
    while todo:
        i = todo.pop()
        if i not in M: continue
        d = M.pop(i); new[i] = P[i]; n['kept where it was, something in the way'] += 1; todo += [ids[k] for k in T0.query(P[i].buffer(4)) if ids[k] in M and new[ids[k]].intersection(P[i]).area > P[ids[k]].intersection(P[i]).area + .05]

    for f, c in C.items():
        for b in c.get('b', []):
            m = M.get(b['i'])
            if not m or not near(b['p'], m): continue
            d = m[2:]; was = poly(b); lie = [ground(*q) for q in pairs(b['p'])]; slide(b['p'], d); now = [ground(*q) for q in pairs(b['p'])]
            for h in b.get('h', []): slide(h, d)
            b['g'] = round(b['g'] + min(now) - min(lie), 2); b['gm'] = round(b['gm'] + max(now) - max(lie), 2)
            for q in b.get('en', []) + b['r'].get('r', []) + ([b['jr']] if 'jr' in b else []): spot(q, d)
            for u in b['r'].get('u', []) or []:
                slide(u['p'], d)
                for h in u.get('h', []): slide(h, d)
            went[b['i']] = d, was, poly(b); dirty.add(f)
    n['buildings moved'] = len(went)
    # what stood outside a wall and would now be inside it goes along with the building
    I = list(went); new = STRtree([went[i][2].buffer(.35) for i in I])
    def along(x, z, r=0.):
        for k in new.query(Point(x, z), predicate='intersects'):
            d, was, now = went[I[k]]
            if was.distance(Point(x, z)) > 0 and now.distance(Point(x, z)) < min(.35, was.distance(Point(x, z))): return d
    for f, c in C.items():
        for key, at in (('p', 1), ('v', 0)):
            for q in c.get(key, []):
                d = along(q[at], q[at + 1])
                if d: q[at] = round(q[at] + d[0], 2); q[at + 1] = round(q[at + 1] + d[1], 2); n[{'p': 'posts and boxes', 'v': 'cars'}[key] + ' moved along'] += 1; dirty.add(f)
        fence = []
        for q in c.get('w', []):       # a fence that ended at the old wall ends at the new one
            l = LineString(pairs(q['p'])) if len(q['p']) > 3 else None; hit = [new.geometries[k].buffer(-.33) for k in new.query(l, predicate='intersects')] if l else []; g = l
            for h in hit: g = g.difference(h)
            if g is None or g.length > l.length - .05: fence.append(q); continue
            n['fences trimmed'] += 1; dirty.add(f)
            for k in getattr(g, 'geoms', [g]):
                if k.length > .8: fence.append({**q, 'p': [round(v, 2) for e in k.coords for v in e]})
        if 'w' in c: c['w'] = fence
        t = c.get('t', [])
        for k in range(0, len(t), 5):
            d = along(t[k], t[k + 1])
            if d: t[k] = round(t[k] + d[0], 1); t[k + 1] = round(t[k + 1] + d[1], 1); n['trees moved along'] += 1; dirty.add(f)
        if len(drive.query(STRtree([Point(t[k], t[k + 1]) for k in range(0, len(t), 5)]).geometries, predicate='within').T) and f in dirty: keep = [t[k:k + 5] for k in range(0, len(t), 5) if not len(drive.query(Point(t[k], t[k + 1]), predicate='within'))]; c['t'] = [v for q in keep for v in q]
    for f in dirty: open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    P = json.load(open(OUT + '/pois.json', encoding='utf8'))
    for p in P:
        if p['b'] in went: d = went[p['b']][0]; p['x'] = round(p['x'] + d[0], 3); p['z'] = round(p['z'] + d[1], 3); n['signs moved along'] += 1
    if n['signs moved along']: json.dump(P, open(OUT + '/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print(dict(n), len(dirty), 'chunks')


if __name__ == '__main__': main()
