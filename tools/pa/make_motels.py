"""Gives the motels and apartment houses of Port Angeles their outside walkways, stairs, room doors and colours. Which wall has what was read off street photos by eye (tools/regions/pa-motels.json).
Writes `mo` on those buildings; src/regions/pa/motels.ts draws it. Also takes out a "building" that is really the outline of a motel's whole lot, and paves the lot round the motel instead,
and moves parked cars, trees and poles out of the way of the walkways. Run from the repository root after small_roofs.py; safe to repeat.   python tools/pa/make_motels.py"""
import collections, glob, json, math, os
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree

DEEP, STAIR = 1.45, 1.2; ring = lambda p: list(zip(p[::2], p[1::2])); flat = lambda q: [round(v, 2) for c in q for v in c]; n = collections.Counter()


def walls(b, w, deep=0):
    """The strip in front of one wall that its walkway and stairs take up."""
    p = ring(b['p']); a, d = p[w['e']], p[(w['e'] + 1) % len(p)]; s = 1 if sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])) > 0 else -1; L = math.dist(a, d); nx, nz = (d[1] - a[1]) / L * s, -(d[0] - a[0]) / L * s
    o = deep or DEEP + (STAIR if 'st' in w else 0); return Polygon([a, d, (d[0] + nx * o, d[1] + nz * o), (a[0] + nx * o, a[1] + nz * o)])


def gate(b, q):
    """What the roof over the way in covers."""
    p = ring(b['p']); a, d = p[q['e']], p[(q['e'] + 1) % len(p)]; s = 1 if sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])) > 0 else -1; L = math.dist(a, d); ux, uz = (d[0] - a[0]) / L, (d[1] - a[1]) / L; nx, nz = uz * s, -ux * s
    return Polygon([(a[0] + ux * t + nx * o, a[1] + uz * t + nz * o) for t, o in ((q['a'], 0), (q['b'], 0), (q['b'], q['o']), (q['a'], q['o']))])


def main():
    J = json.load(open('tools/regions/pa-motels.json', encoding='utf8')); M, F = ({int(k): v for k, v in J[q].items()} for q in ('motels', 'flats')); U = json.load(open('public/data-pa/uses.json', encoding='utf8')); homes = (set(U['apartments']) | set(F)) - set(M); gone = {int(k) for k in J['gone']}; lots = [Polygon(ring(p)).buffer(0) for p in J['gone'].values()]
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; was = {f: json.dumps(c, separators=(',', ':'), ensure_ascii=False) for f, c in C.items()}; strips = []
    for c in C.values():
        for b in c.get('b', []):
            if b['i'] in gone: n['made-up buildings taken out'] += 1
        if 'b' in c: c['b'] = [b for b in c['b'] if b['i'] not in gone]
        for b in c.get('b', []):
            b.pop('mo', None); m = M.get(b['i']) or F.get(b['i'])
            if b['i'] in F: b.update(s='panel', c=m['c']); b.pop('bk', None)
            if m and 'door' in m:      # the way in, where photos show it: the middle of that edge
                p = ring(b['p']); u, v = p[m['door']], p[(m['door'] + 1) % len(p)]; L = math.dist(u, v); t = 1 if sum(i[0] * j[1] - j[0] * i[1] for i, j in zip(p, p[1:] + p[:1])) > 0 else -1; b['en'] = [[round((u[0] + v[0]) / 2, 3), round((u[1] + v[1]) / 2, 3), round((v[1] - u[1]) / L * t, 3), round(-(v[0] - u[0]) / L * t, 3), 1]]
            if b['i'] in homes and b['s'] == 'panel':      # the other apartment houses: siding, white window frames and an eave, no office wall
                m = m or {'t': ('#e4e2da', '#d8d6ce', '#6b655c')[b['i'] % 3], 'd': '#5b5148', 'rail': ('bars', 'slats')[b['i'] % 2], 'rc': '#4b4d50', 'walls': [], 'ends': {}}; rise = b['e'] - (b['gm'] - b['g']) / 2
                b.update(f=max(1, m['walls'][0]['n'] if m['walls'] else round((rise - .3) / 2.9)), mo={'flat': 1, **{k: m[k] for k in ('t', 'd', 'rail', 'rc', 'walls', 'ends')}, **({'cs': m['cs']} if 'cs' in m else {})}); n['apartment houses'] += 1; strips += [walls(b, w) for w in m['walls']]; continue
            if not m: continue
            assert all(w['e'] < len(b['p']) // 2 for w in m['walls']), b['i']
            b.update(s='panel', c=m['c'], f=m['n'], mo={'t': m['t'], 'd': m['d'], 'rail': m['rail'], 'rc': m['rc'], 'walls': m['walls'], 'ends': m['ends'], **{k: m[k] for k in ('gate', 'band', 'pan') if k in m}}); b.pop('bk', None); n['motels'] += 1; strips += [walls(b, w) for w in m['walls']] + ([gate(b, m['gate'])] if 'gate' in m else [])
    out = unary_union(strips); B = [Polygon(ring(b['p'])).buffer(0) for c in C.values() for b in c.get('b', [])]
    # asphalt in front of the rooms, inside the motel's own lot and clear of its buildings; lawn on what is left of the lot that was drawn as a building
    near = [q for q in B if any(q.distance(k) < 25 for k in strips)]; T = STRtree([Polygon(q['r'][0]).buffer(0) for q in (json.load(open('data/raw-pa/parcels.json')) if os.path.exists('data/raw-pa/parcels.json') else [])]); court = []
    for c in C.values():
        c['a'] = [a for a in c.get('a', []) if not a.get('mo')]
        if not c['a']: del c['a']
        for b in c.get('b', []):
            if 'mo' not in b or not b['mo']['walls'] and 'flat' in b['mo'] or any('bal' in w for w in b['mo']['walls']): continue
            p = Polygon(ring(b['p'])).buffer(0); lot = next((k for k in lots if p.within(k)), None) or max((T.geometries[k] for k in T.query(p)), key=lambda g: g.intersection(p).area, default=None)
            if lot is not None: court.append((lot, unary_union([walls(b, w, 17) for w in b['mo']['walls']] or [Point(0, 0)]).buffer(1).intersection(lot).difference(p.buffer(.05))))
    solid = unary_union([q.buffer(.05) for q in near]); paved = unary_union([g for _, g in court]).difference(solid); lawn = unary_union(lots).difference(unary_union([paved, solid]))
    for f, c in C.items():
        cx, cz = (int(float(v)) for v in f.rsplit('/', 1)[1][:-5].split('_')); tile = box(cx * 128, cz * 128, cx * 128 + 128, cz * 128 + 128)
        for more, area in (({'k': 'L', 'mo': 1}, lawn), ({'k': 'A', 'dw': 1, 'mo': 1}, paved)):
            g = area.intersection(tile)
            for k in getattr(g, 'geoms', [g]):
                if k.area > 12: k = k.simplify(.1); c.setdefault('a', []).append({**more, 'p': flat(k.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in k.interiors if Polygon(h).area > 4]} if k.interiors else {})}); n['pieces of car park and lawn'] += 1
        v = [q for q in c.get('v', []) if out.distance(Point(q[0], q[1])) > 2.6 or not touches(out, q)]; n['cars in the way'] += len(c.get('v', [])) - len(v)
        if 'v' in c: c['v'] = v
        t = c.get('t', []); keep = [t[k:k + 5] for k in range(0, len(t), 5) if out.distance(Point(t[k], t[k + 1])) > .9 and paved.distance(Point(t[k], t[k + 1])) > .3]; n['trees in the way'] += len(t) // 5 - len(keep)
        if t: c['t'] = [x for q in keep for x in q]
        p = [q for q in c.get('p', []) if q[0] == 'pole' or out.distance(Point(q[1], q[2])) > .35]; n['props in the way'] += len(c.get('p', [])) - len(p); [n.update({'  ' + q[0]: 1}) for q in c.get('p', []) if q not in p]
        if 'p' in c: c['p'] = p
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != was[f]: open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    pois = json.load(open('public/data-pa/pois.json', encoding='utf8')); live = {b['i']: b for c in C.values() for b in c.get('b', [])}
    for q in pois:
        near = {i: math.dist((q['x'], q['z']), Polygon(ring(live[i]['p'])).centroid.coords[0]) for i in M if i in live}
        if q['b'] in gone:      # its sign goes on the real building, on the end wall that faces the same way
            i = min(near, key=near.get); p = ring(live[i]['p']); best = None
            for e in M[i]['ends']:
                a, d = p[int(e)], p[(int(e) + 1) % len(p)]; L = math.dist(a, d); s = 1 if sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])) > 0 else -1; nx, nz = (d[1] - a[1]) / L * s, -(d[0] - a[0]) / L * s
                far = math.dist(((a[0] + d[0]) / 2, (a[1] + d[1]) / 2), (q['x'], q['z']))
                if best is None or far < best[0]: best = far, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2, nx, nz
            q.update(b=i, x=round(best[1], 3), z=round(best[2], 3), nx=round(best[3], 3), nz=round(best[4], 3)); n['signs moved'] += 1
    json.dump(pois, open('public/data-pa/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    U = {k: q for k, v in U.items() if (q := [i for i in v if i not in gone])}; json.dump(U, open('public/data-pa/uses.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for k, v in n.items(): print('  ', k, v)


def touches(out, q):
    return affinity.translate(affinity.rotate(box(-1, -2.4, 1, 2.4), -math.degrees(q[2]), origin=(0, 0)), q[0], q[1]).intersects(out)


if __name__ == '__main__': main()
