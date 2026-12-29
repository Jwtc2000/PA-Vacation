"""Stands what people keep in their yards, on porches and beside shops in Port Angeles where street photos show it: toys, garden furniture, pots, grills, flags and so on (models: src/regions/pa/yard.ts).
Each area of town has its own list, tools/regions/pa-yard-<area>.json, read by eye from the photos: {"things": [[kind, x, z, facing, colour, size, up], ...]}.
  facing  the way its front looks, in degrees: 0 north, 90 east, 180 south
  colour  "#rrggbb" for the kinds that take one, else null or left out
  size    1 as the model is drawn; .8 is a fifth smaller (left out: 1)
  up      metres above the ground, for a porch or a flag on a post (left out: on the ground)
A thing that would stand in a wall, a street, a sidewalk, a parked car or another thing is moved up to 2 m, and left out if there is no room. Never list a name, a number, a plate or a face.
Run from the repository root after the other tools that stand things (make_carts.py, make_trailers.py, make_fences.py); safe to repeat, all lists are placed afresh.   python tools/pa/make_yard.py"""
import collections, glob, json, math, os, re, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.affinity import rotate, translate
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(__file__))
from make_porches import wall as wallof

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))
SRC = open('src/regions/pa/yard.ts', encoding='utf8').read(); KINDS = {m[1]: m[2] for m in re.finditer(r'^  (\w+): \{( (?:s: (?:\[[^\]]*\]|undefined), )?d: \d+, (?:t: 1, )?(?:m: \d+, )?)f:', SRC, re.M)}
BOX = {k: json.loads(re.sub(r'(?<![\d])\.', '0.', m[1])) for k, v in KINDS.items() if (m := re.search(r's: (\[[^\]]*\])', v))}; TINT = {k for k, v in KINDS.items() if 't: 1' in v}
BIG = {'carport': (1.9, 3), 'canopytent': (1.5, 1.5), 'arbor': (.7, .4), 'arch': (.65, .3), 'gablearbor': (.7, .5), 'widecarport': (3.4, 3.7), 'busshed': (2, .9)}       # walked through, but they need room
ROOFS = ('carport', 'widecarport', 'tentopen')       # what these stand over may be a trailer or a boat
CARTS = ('cart', 'cartblue', 'cartgreen', 'tub', 'dumpster', 'cabinet', 'cabinet2')


def main():
    M = json.load(open('public/data-pa/world.json', encoding='utf8')); H = np.fromfile('public/data-pa/terrain.bin', '<u2').reshape(M['h'], M['w'])
    def ground(x, z): a, c = (x - M['x0']) / M['cell'], (z - M['z0']) / M['cell']; i, j = int(a), int(c); p, q = a - i, c - j; h = H[j:j + 2, i:i + 2] * M['hs'] + M['hmin']; return float((h[0, 0] * (1 - p) + h[0, 1] * p) * (1 - q) + (h[1, 0] * (1 - p) + h[1, 1] * p) * q)
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values())
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in KINDS]
    L = [(a, t) for a in sorted(glob.glob('tools/regions/pa-yard-*.json')) for t in json.load(open(a, encoding='utf8'))['things']]
    near = {(math.floor(t[1] / CH) + i, math.floor(t[2] / CH) + j) for _, t in L for i in (-1, 0, 1) for j in (-1, 0, 1)}; N = [c for f, c in C.items() if tuple(map(int, re.findall(r'-?\d+', f.split('/')[-1])[:2])) in near]
    road = [LineString(pairs(r['p'])).buffer(r['w'] / 2 + .1) for c in N for r in c.get('r', []) if len(r['p']) > 3 and r['c'] not in FOOT]; walk = [LineString(pairs(r['p'])).buffer(r['w'] / 2 - .2) for c in N for r in c.get('r', []) if len(r['p']) > 3 and r['c'] in FOOT and r['w'] > .6]
    def nook(b):       # the floor of a porch set back into the house
        e, s0, s1, d = b['po'][:4]; a, ux, uz, nx, nz, _ = wallof(b, e); at = lambda s, o: (a[0] + ux * s - nx * o, a[1] + uz * s - nz * o); return Polygon([at(s0, -.1), at(s1, -.1), at(s1, d), at(s0, d)])
    wall = [q if not b.get('po') else q.difference(nook(b)) for c in N for b in c.get('b', []) if len(b['p']) > 5 for q in [Polygon(pairs(b['p'])).buffer(.02)]]; door = [Point(e[0], e[1]).buffer(.6) for c in N for b in c.get('b', []) for e in b.get('en', [])]
    rest = [Point(p[1], p[2]).buffer(.25) for c in N for p in c.get('p', [])] + [Point(v[0], v[1]).buffer(1.6) for c in N for v in c.get('v', [])] + [Point(t[i], t[i + 1]).buffer(.15) for c in N for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [LineString(pairs(w['p'])).buffer(.06) for c in N for w in c.get('w', []) if len(w['p']) > 3]
    def floor(b):      # as levels() in types.ts has it, raised as in stoop.ts
        w = next((q for q in b.get('en', []) if q[4]), (b.get('en') or [None])[0]); top = b['g'] + b['e']; y = ground(w[0] + w[2], w[1] + w[3]) + .06 if w else b['g'] + .1; y = min(max(y, b['g']), max(b['g'], min(b['gm'] + .3, top - 2.6))); k = max(1, b['f'])
        while k > 1 and (top - y - .25) / k < 2.55: k -= 1
        while (top - y - .25) / k > 5.4: k += 1
        up = top - (2.95 if b.get('hd') else 2.6) - (k - 1) * 2.7 - y; return y + (0 if up < .12 else min(1.05, up))
    decks = []       # porches: what is put there stands on their floor
    for c in N:
        for b in c.get('b', []):
            for e, s0, s1, d, *_ in b.get('pf', []):
                a, ux, uz, nx, nz, _ = wallof(b, e); at = lambda s, o: (a[0] + ux * s + nx * o, a[1] + uz * s + nz * o); decks.append((Polygon([at(s0, 0), at(s1, 0), at(s1, d), at(s0, d)]), max(floor(b), ground(*at((s0 + s1) / 2, 1)) + .03)))
            if b.get('po') and len(b['p']) > 5: decks.append((nook(b), floor(b)))
    ways = STRtree([LineString([(e[0] - e[2] * (b['po'][3] if b.get('po') else 0), e[1] - e[3] * (b['po'][3] if b.get('po') else 0)), (e[0] + e[2] * 4.6, e[1] + e[3] * 4.6)]).buffer(.38) for c in N for b in c.get('b', []) for e in b.get('en', []) if e[4]] or [Point(9e9, 0)])      # the way to a front door stays open
    posts = STRtree([Point(p[1], p[2]).buffer(.72) for c in N for p in c.get('p', []) if p[0] in ('signpost', 'stop', 'nameplate', 'bench')] or [Point(9e9, 0)])
    DT = STRtree([q for q, _ in decks] or [Point(9e9, 0)])
    rest += [LineString([(q[0] - q[2] * .3, q[1] - q[3] * .3), (q[0] + q[2] * (q[4] + .3), q[1] + q[3] * (q[4] + .3))]).buffer(q[5] / 2 + .2, cap_style=2) for c in N for q in c.get('gs', [])]      # garden steps stay free
    T = STRtree(road + walk + wall + door + rest); TW = STRtree(road + walk + wall); done = collections.defaultdict(list)
    TR = json.loads(re.sub(r'(\w+):', r'"\1":', re.sub(r'(?<![\d])\.', '0.', re.search(r'TRAILERS[^=]*= (\{[^}]*\})', open('src/regions/pa/trailers.ts', encoding='utf8').read())[1])))     # trailers and boats: nothing stands inside their box
    park = [translate(rotate(box(-TR[p[0]][0] - .1, -TR[p[0]][2] - .1, TR[p[0]][0] + .1, TR[p[0]][2] + .1), -math.degrees(p[3]), origin=(0, 0)), p[1], p[2]) for c in N for p in c.get('p', []) if p[0] in TR]; PT = STRtree(park) if park else None
    carts = STRtree([Point(p[1], p[2]).buffer(.68) for c in N for p in c.get('p', []) if p[0] in CARTS] or [Point(9e9, 0)])     # nor right against a trash cart or a utility box (tests/pa_carts)
    def shape(k, x, z, yaw, s): a, _, l = BOX.get(k) or (BIG.get(k, (.12, .12))[0], 0, BIG.get(k, (.12, .12))[1]); return translate(rotate(box(-a * s, -l * s, a * s, l * s), -math.degrees(yaw), origin=(0, 0)), x, z)
    def free(k, x, z, yaw, s):
        if k in ROOFS and PT and len(PT.query(Point(x, z), predicate='intersects')): return not len(TW.query(shape(k, x, z, yaw, s * .8), predicate='intersects'))      # over a trailer: its eaves may reach over a fence or a wall
        q = shape(k, x, z, yaw, s); return not len(T.query(q, predicate='intersects')) and not (PT and len(PT.query(Point(x, z), predicate='intersects'))) and not len(carts.query(Point(x, z), predicate='intersects')) and not any(q.intersects(o) for i in (-1, 0, 1) for j in (-1, 0, 1) for o in done[int(x // 8) + i, int(z // 8) + j])
    ring = [(0, 0)] + [(r * math.cos(a * math.pi / 6), r * math.sin(a * math.pi / 6)) for r in (.25, .5, .75, 1, 1.35, 1.7, 2) for a in range(12)]
    for a, (k, x, z, face, *more) in sorted(L, key=lambda q: -math.prod((BOX.get(q[1][0]) or [.1])[::2])):
        col, size, up = (list(more) + [None, None, None][len(more):])[:3]; yaw = math.pi - math.radians(face); assert k in KINDS, f'{a}: no kind {k}'; assert (k in TINT) == bool(col), f'{a}: {k} at {x}, {z} ' + ('needs a colour' if k in TINT else 'takes no colour')
        careful = 'south' in a
        at = (0, 0) if up else next((o for o in ring if free(k, x + o[0], z + o[1], yaw, size or 1) and not (careful and (BOX.get(k) and len(ways.query(shape(k, x + o[0], z + o[1], yaw, size or 1), predicate='intersects')) or len(posts.query(Point(x + o[0], z + o[1]), predicate='intersects'))))), None)
        if at is None: n['no room'] += 1; print('   no room:', k, x, z, a.split('-')[-1]); continue
        x, z = round(x + at[0], 2), round(z + at[1], 2); n['moved'] += at != (0, 0); f = f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'; p = [k, x, z, round(math.remainder(yaw, math.tau), 2)]
        j = [] if up else DT.query(Point(x, z), predicate='intersects')
        if len(j): up = decks[j[0]][1] - ground(x, z); up = max(up, .01); n['on a porch'] += 1; done[int(x // 8), int(z // 8)].append(shape(k, x, z, yaw, size or 1))
        if col or up or size: p.append(col or '')
        if up or size: p.append(round(ground(x, z) + up, 2) if up else None)
        if size: p.append(size)
        if not up: done[int(x // 8), int(z // 8)].append(shape(k, x, z, yaw, size or 1))
        C[f].setdefault('p', []).append(p); n['stand'] += 1
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    print(len(KINDS), 'kinds;', ', '.join(f'{v} {k}' for k, v in n.items()))


if __name__ == '__main__': main()
