"""Corrects the ground of a part of Port Angeles from street photos (tools/regions/pa-ground-<name>.json): alleys go to their true line and width, driveways, lots and
sidewalks that are lawn in the photos become lawn, gravel lots that are asphalt in the photos (`tar`, a place in each) become asphalt, and driveways, pads, planting beds and short walks to the curb that the map did not have are laid (marked `pg`).
Trees and posts that would then stand on pavement step to its edge, and parked cars that stand on lawn or in an alley go. Run from the repository root after make_drives.py,
make_lots.py and make_beds.py, and before make_fences.py, make_yard.py, make_wires.py and tools/skate/make_rails.py; safe to repeat.   python tools/pa/photo_ground.py south"""
import collections, glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
sys.path.insert(0, 'tools'); from stalls import STALL

OUT, CH, OVER = 'public/data-pa/c', 128, 13.5; n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2])); line = lambda p: LineString(pairs(p)); flat = lambda q: [round(float(v), 2) for c in q for v in c]
name = sys.argv[1]; S = json.load(open(f'tools/regions/pa-ground-{name}.json', encoding='utf8')); C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}
where = lambda f: tuple(int(v) for v in os.path.basename(f)[:-5].split('_')); runs = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > .5]


def alleys():
    new = [(line(a['old']), line(a['p']), a['w']) for a in S.get('alleys', [])]; T = STRtree([o.union(p) for o, p, _ in new])
    for f, c in C.items():
        i, j = where(f); B = box(i * CH - OVER, j * CH - OVER, i * CH + CH + OVER, j * CH + CH + OVER); out = []; put = {}
        for r in c.get('r', []):
            if r.get('sv') != 'all' or len(r['p']) < 4: out.append(r); continue
            rest = line(r['p'])
            for k in T.query(rest.buffer(3)):
                o, p, w = new[k]; on = [q for q in runs(rest.intersection(o.union(p).buffer(.3, cap_style='flat'))) if q.length > 1.5]
                if not on: continue
                put.setdefault(int(k), {q: v for q, v in r.items() if q not in ('p', 'w')})
                rest = rest.difference(o.union(p).buffer(.31, cap_style='flat'))
            left = [q for q in runs(rest) if q.length > (.5 if rest.length == line(r['p']).length else 3)]
            left = [q for q in left if q.length > 40 or not put or q.difference(unary_union([new[k][1] for k in put]).buffer(2.6)).length > .3 * q.length]      # a stub of the old line beside the new one
            out += [r] if len(left) == 1 and abs(left[0].length - line(r['p']).length) < .01 else [{**r, 'p': flat(q.coords)} for q in left]
        for k, r in put.items():
            for q in runs(new[k][1].intersection(B)): out.append({**r, 'w': new[k][2], 'p': flat(q.coords)}); n['pieces of alley'] += 1
        if 'r' in c: c['r'] = out
    strip = [p.buffer(w / 2) for _, p, w in new]; TS = STRtree(strip); solid = [Polygon(pairs(a['p'])) for c in C.values() for a in c.get('a', []) if a.get('dw') and len(a['p']) > 5] + [Polygon(pairs(b['p'])) for c in C.values() for b in c.get('b', []) if len(b['p']) > 5]; TD = STRtree(solid); tar = [(line(r['p']), r['w'] / 2 + .52) for c in C.values() for r in c.get('r', []) if len(r['p']) > 3 and r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc')]; TA = STRtree([l for l, _ in tar])
    spot = {}; key = lambda x, z: (math.floor(x / 2), math.floor(z / 2))      # what stands where, so that nothing is put into something else
    for c in C.values():
        t = c.get('t', []); [spot.setdefault(key(x, z), []).append((x, z)) for x, z in [p[1:3] for p in c.get('p', [])] + [(t[i], t[i + 1]) for i in range(0, len(t), 5)]]
    def room(p, me): a, b = key(p.x, p.y); return all(q == me or math.dist(q, (p.x, p.y)) > .95 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in spot.get((a + i, b + j), []))
    went = {}      # a box that hangs on a pole goes with it
    def aside(x, z):
        if (x, z) not in went: went[x, z] = find(x, z)
        return went[x, z]
    def find(x, z):
        """Where something goes that would stand in an alley: straight to its nearer edge, or along it where a drive, a wall or another thing is in the way."""
        gap = .62; q = Point(x, z); hit = [k for k in TS.query(q.buffer(gap)) if new[k][1].distance(q) < new[k][2] / 2 + .53]
        if not hit: return None
        _, l, w = new[hit[0]]; s = l.project(q); a, b = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)); d = math.hypot(b.x - a.x, b.y - a.y); u = ((b.x - a.x) / d, (b.y - a.y) / d); m = l.interpolate(s); side = 1 if (x - m.x) * -u[1] + (z - m.y) * u[0] >= 0 else -1
        for e in (0, .6, -.6, 1.2, -1.2, 2, -2, 3, -3, 4, -4, 5.2, -5.2, 6.5, -6.5):
            for t in (side, -side) if abs(e) > 2 else (side,):
                p = Point(m.x + u[0] * e - u[1] * t * (w / 2 + gap), m.y + u[1] * e + u[0] * t * (w / 2 + gap))
                if not TD.query(p.buffer(.3), predicate='intersects').size and not any(new[k][1].distance(p) < new[k][2] / 2 + gap - .05 for k in TS.query(p.buffer(gap))) and not any(tar[k][0].distance(p) < tar[k][1] for k in TA.query(p.buffer(9))) and room(p, (x, z)): spot[key(x, z)].remove((x, z)); spot.setdefault(key(p.x, p.y), []).append((round(p.x, 2), round(p.y, 2))); return round(p.x, 2), round(p.y, 2)
        return False
    far = []; home = lambda x, z, f: g if (g := f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json') in C else f
    for f, c in C.items():
        for p in c.get('p', []):
            q = aside(p[1], p[2]) if p[0] not in ('manhole', 'cover', 'drain', 'signfoot') else None
            if q:
                p[1:3] = q; n['posts moved'] += 1
                if home(*q, f) != f: far.append((f, 'p', p))
            elif q is False: n['posts without a place'] += 1; print('   no place', p)
        if 'p' in c: c['p'] = [p for p in c['p'] if not (p[0][:4] == 'cart' or p[0] == 'tub') or went.get((p[1], p[2])) is not False]      # a bin that finds no room goes
        t = c.get('t', []); o = []
        for i in range(0, len(t), 5):
            q = aside(t[i], t[i + 1])
            if q is False: n['trees gone'] += 1; continue
            if q: n['trees moved'] += 1
            if q and home(*q, f) != f: far.append((f, 't', [*q, *t[i + 2:i + 5]])); continue
            o += [*(q or t[i:i + 2]), *t[i + 2:i + 5]]
        if 't' in c: c['t'] = o
        if c.get('v'):
            v = [v for v in c['v'] if not any(new[k][1].distance(Point(v[:2])) < new[k][2] / 2 + .9 for k in TS.query(Point(v[:2]).buffer(1)))]; n['parked cars gone'] += len(c['v']) - len(v); c['v'] = v
    G = 'public/data-pa/signs.json'; sg = json.load(open(G, encoding='utf8')); old = json.dumps(sg)      # the plates go with their posts
    for p in sg['at'] + sg['put']: i = 0 if p in sg['at'] else 1; p[i:i + 2] = went.get((p[i], p[i + 1])) or p[i:i + 2]
    if json.dumps(sg) != old: json.dump(sg, open(G, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for f, k, v in far:
        g = C[home(*(v[1:3] if k == 'p' else v[:2]), f)].setdefault(k, [])
        if k == 'p': C[f]['p'].remove(v); g.append(v)
        else: g.extend(v)


def lawns():
    """Grass where the map had pavement, and pavement where it had grass."""
    hole = {k: [Polygon(pairs(q['p'])).buffer(0) for q in S.get(k, [])] for k in ('lawn', 'nowalk')}; tar = [Point(q) for q in S.get('tar', [])]; T = {k: STRtree(v) for k, v in hole.items()}; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); shape = lambda a: Polygon(pairs(a['p']), [pairs(h) for h in a.get('h', [])]).buffer(0)
    for c in C.values():
        out = []
        for a in c.get('a', []):
            if a.get('pg'): continue
            if a['k'] == 'D' and tar and any(shape(a).intersects(q) for q in tar): a = {**a, 'k': 'A'}; n['gravel that is asphalt'] += 1
            k = 'nowalk' if a['k'] == 'C' and a.get('cy') else 'lawn' if a['k'] in 'ADPC' and not a.get('rs') and len(a['p']) > 5 else None; g = shape(a) if k else None; near = [hole[k][i] for i in T[k].query(g, predicate='intersects')] if k else []
            if not near or (left := g.difference(unary_union(near))).area > g.area - .5: out.append(a); continue
            n[f'{k} cut'] += 1
            for q in getattr(left, 'geoms', [left]):
                if q.geom_type == 'Polygon' and q.area > 1.5: a = {**a, 'p': flat(q.exterior.coords[:-1])}; a.pop('h', None); out.append({**a, **({'h': [flat(h.coords[:-1]) for h in q.interiors]} if q.interiors else {})})
        if 'a' in c: c['a'] = out
        out = []
        for r in c.get('r', []):
            near = [hole['nowalk'][i] for i in T['nowalk'].query(line(r['p']), predicate='intersects')] if r.get('cy') and r['c'] in FOOT and len(r['p']) > 3 else []; left = line(r['p']).difference(unary_union(near)) if near else None
            out += [r] if left is None or left.length > line(r['p']).length - .5 else [{**r, 'p': flat(q.coords)} for q in runs(left) if q.length > 1.5]
        if 'r' in c: c['r'] = out
        on = lambda x, z: T['lawn'].query(Point(x, z), predicate='intersects').size > 0
        if c.get('v'): v = [v for v in c['v'] if not on(*v[:2])]; n['parked cars on lawn gone'] += len(c['v']) - len(v); c['v'] = v
        if c.get('l'):
            out = []
            for x, z, r, k in c['l']:      # rows of stalls, k of them from the first at x, z
                at = lambda i: (round(x + math.cos(r) * STALL * i, 2), round(z - math.sin(r) * STALL * i, 2)); free = [not on(*at(i)) for i in range(k)]; run = 0
                if all(free): out.append([x, z, r, k]); continue
                for i in range(k + 1):
                    if i < k and free[i]: run += 1
                    elif run: out.append([*at(i - run), r, run]); run = 0
                n['stalls off'] += k - sum(free)
            c['l'] = out
    new = [(q['k'], Polygon(pairs(q['p'])).buffer(0)) for q in S.get('add', [])] + [('C', Polygon(pairs(q['p'])).buffer(0)) for q in S.get('walks', [])]; walks = len(S.get('walks', [])); hard = []
    pole = [Point(p[1:3]).buffer(.45, 2) for c in C.values() for p in c.get('p', []) if p[0] in ('pole', 'polelamp', 'streetlamp', 'lamp', 'sign', 'hydrant')]; TP = STRtree(pole)      # the city measured where they stand: the pavement leaves room for them
    for i, (k, g) in enumerate(new):
        g = g.difference(unary_union([pole[j] for j in TP.query(g, predicate='intersects')])); x0, z0, x1, z1 = g.bounds; drive = k in 'ADC' and i < len(new) - walks; hard += [g] if drive else []; n['laid ' + k] += 1
        for a in range(math.floor((x0 - 2) / CH), math.floor((x1 + 2) / CH) + 1):
            for b in range(math.floor((z0 - 2) / CH), math.floor((z1 + 2) / CH) + 1):
                q = g.intersection(box(a * CH - 2, b * CH - 2, a * CH + CH + 2, b * CH + CH + 2)); f = f'{OUT}/{a}_{b}.json'
                if f in C: C[f].setdefault('a', []).extend(dict(k=k, p=flat(p.exterior.coords[:-1]), **({'h': [flat(h.coords[:-1]) for h in p.interiors]} if p.interiors else {}), **({'dw': 1} if drive else {}), pg=1) for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon' and p.area > .5)
    TH = STRtree(hard); TB = STRtree([Polygon(pairs(b['p'])) for c in C.values() for b in c.get('b', []) if len(b['p']) > 5]); TD = STRtree([shape(a) for c in C.values() for a in c.get('a', []) if a.get('dw') or a['k'] == 'P'])
    ways = [line(r['p']).buffer(r['w'] / 2, cap_style='flat') for c in C.values() for r in c.get('r', []) if len(r['p']) > 3 and not r.get('tn')]; TR = STRtree(ways)
    def aside(x, z, gap):
        q = Point(x, z)
        if not TH.query(q.buffer(gap - .1), predicate='intersects').size: return None
        for r in (.4, .8, 1.2, 1.7, 2.3, 3, 3.8):
            for a in range(16):
                p = Point(x + r * math.cos(a * math.pi / 8), z + r * math.sin(a * math.pi / 8))
                if not any(t.query(p.buffer(gap), predicate='intersects').size for t in (TD, TB, TR)): return round(p.x, 2), round(p.y, 2)
        return False
    for f, c in C.items():
        t = c.get('t', []); o = []
        for i in range(0, len(t), 5):
            q = aside(t[i], t[i + 1], .5)
            if q is False or q and f'{OUT}/{math.floor(q[0] / CH)}_{math.floor(q[1] / CH)}.json' != f: n['trees off pavement gone'] += 1; continue
            if q: n['trees off pavement'] += 1
            o += [*(q or t[i:i + 2]), *t[i + 2:i + 5]]
        if 't' in c: c['t'] = o


alleys(); lawns()
for f, c in C.items():
    s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
    if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
print(dict(n))
