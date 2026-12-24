"""Stands street-name signs and stop signs at the corners of Port Angeles. The names are the streets' own, from OpenStreetMap (nav.json).
A stop sign faces the smaller street where it meets a larger one. Where equal streets meet, the city's 2016 count of sign posts at that corner decides:
two or more posts at a crossing, or one at a T, and one of the streets stops. Which kind of sign each post carries is not on record, so that part is a guess.
Street photos settle it where they show the corner (tools/regions/pa-signs.json, from read_signs.py): a stop sign in them stands, a guess they disprove does not.
The other traffic signs, hydrants and benches of the photos are set up too. signs.json has the plates on each `signpost`, for src/regions/pa/roadsigns.ts.
Writes `stop` and `nameplate` props into the chunks, and names.json with what each name sign says, for src/regions/pa/names.ts.
Run from the repository root after make_drives.py and before make_boxes.py; safe to repeat. The count is fetched once and kept as
data/raw-pa/signposts.json, from the city's public map server.   python tools/pa/make_signs.py"""
import collections, glob, json, math, os, urllib.parse, urllib.request
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points
from shapely.strtree import STRtree
from make_carts import KINDS as LATER       # these are placed last, round everything else

OUT, CH, RAW = 'public/data-pa', 128, 'data/raw-pa/signposts.json'; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); near = lambda a, b: abs((a - b + math.pi) % (2 * math.pi) - math.pi); pairs = lambda p: list(zip(p[::2], p[1::2]))
RANK = {'pri': 4, 'sec': 3, 'ter': 2}; SHORT = {'Street': 'St', 'Avenue': 'Ave', 'Boulevard': 'Blvd', 'Road': 'Rd', 'Drive': 'Dr', 'Lane': 'Ln', 'Place': 'Pl', 'Court': 'Ct', 'Highway': 'Hwy', 'Circle': 'Cir', 'North': 'N', 'South': 'S', 'East': 'E', 'West': 'W'}


def plate(name):
    """What the sign says: West 10th Street is W 10th St. A lone first or last word stays whole."""
    if ' - ' in name: a, b = name.split(' - ', 1); return f'{plate(a)} - {b}'      # a street with a Klallam name too
    w = name.split(); return ' '.join(SHORT.get(x, x) if (i == len(w) - 1 and i) or (i == 0 and len(w) > 2 and x in ('North', 'South', 'East', 'West')) else x for i, x in enumerate(w))
def base(name):
    w = plate(name.split(' - ')[0]).split(); return ' '.join(w[1:] if len(w) > 2 and w[0] in 'NSEW' else w)


def counted():
    """How many sign posts the city lists at each pair of streets."""
    if not os.path.exists(RAW):
        c = json.load(open('tools/regions/pa.json', encoding='utf8'))['city']['server']; o = []; k = 0
        while True:
            u = f'{c}/Street/Street/MapServer/0/query?' + urllib.parse.urlencode(dict(where='1=1', outFields='Intersection', orderByFields='OBJECTID', resultOffset=k, resultRecordCount=1000, returnGeometry='false', f='json')); d = json.load(urllib.request.urlopen(u, timeout=60))['features']
            o += [f['attributes']['Intersection'] for f in d]; k += len(d)
            if not d: break
        json.dump(o, open(RAW, 'w', encoding='utf8'))
    return collections.Counter(frozenset(base(s.strip()) for s in t.split(' and ', 1)) for t in json.load(open(RAW, encoding='utf8')) if t and ' and ' in t)


def main():
    nav = json.load(open(OUT + '/nav.json', encoding='utf8')); N, E = nav['car']['n'], nav['car']['e']; C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; V = list(C.values()); posts = counted()
    real = json.load(open('tools/regions/pa-signs.json', encoding='utf8')); halts = [q[1:] for q in real['signs'] if q[0] == 'stop']; put = OUT + '/signs.json'; mine = {tuple(p) for p in json.load(open(put, encoding='utf8'))['put']} if os.path.exists(put) else set()
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in ('stop', 'nameplate', 'signpost') and tuple(p[:3]) not in mine]
    adj = collections.defaultdict(list)
    for i, e in enumerate(E): adj[e['a']].append((i, 1)); adj[e['b']].append((i, -1))
    def out(i, s):
        """Unit direction of arm i as it leaves the corner."""
        p = pairs(E[i]['p'])[::s]; l = LineString(p); q = l.interpolate(min(9, l.length)); d = math.dist(p[0], (q.x, q.y)) or 1; return (q.x - p[0][0]) / d, (q.y - p[0][1]) / d
    lit = {E[i]['a' if s < 0 else 'b'] for i, s, *_ in nav['sig']}; lights = [Point(N[2 * k], N[2 * k + 1]) for k in lit]
    # how far from the middle of a post each thing must stay
    no = [LineString(pairs(r['p'])).buffer(r['w'] / 2 + (.12 if r['c'] in FOOT else .5)) for c in V for r in c.get('r', []) if len(r['p']) > 3] + [Polygon(pairs(b['p'])).buffer(.6) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [Polygon(pairs(a['p'])).buffer(.3) for c in V for a in c.get('a', []) if a.get('dw') or a['k'] in 'HP']
    no += [Point(p[1], p[2]).buffer(.8) for c in V for p in c.get('p', []) if p[0] not in ('padbox', 'padbox3', *LATER)] + [Point(t[i], t[i + 1]).buffer(.9) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(v[0], v[1]).buffer(2.8) for c in V for v in c.get('v', [])]; T = STRtree(no); done = []
    def free(x, z, far, most=3):
        for r in [i / 2 for i in range(most * 2 + 1)]:
            for a in range(16 if r else 1):
                s = Point(x + r * math.cos(a * math.pi / 8), z + r * math.sin(a * math.pi / 8))
                if f'{OUT}/c/{math.floor(s.x / CH)}_{math.floor(s.y / CH)}.json' in C and not len(T.query(s, predicate='intersects')) and all(s.distance(d) > far for d in done if abs(d.x - s.x) < far): return s
    def stand(k, s, yaw): done.append(s); C[f'{OUT}/c/{math.floor(s.x / CH)}_{math.floor(s.y / CH)}.json'].setdefault('p', []).append([k, round(s.x, 2), round(s.y, 2), round(yaw, 2)]); n[k] += 1; return [k, round(s.x, 2), round(s.y, 2)]
    corners = []; names = {}; at = []; used = set()
    for k in sorted(adj):
        arms = [(E[i], *out(i, s), s) for i, s in adj[k] if E[i]['c'] != 'ser']
        if len(arms) > 2: corners.append((k, N[2 * k], N[2 * k + 1], arms))
    for k, x, z, arms in corners:           # ---- stop signs
        if any(math.dist((x, z), (p.x, p.y)) < 25 for p in lights): n['corners with traffic lights'] += 1; continue
        rank = [RANK.get(a[0]['c'], 1) for a in arms]; top = max(rank); who = {base(a[0]['n']) for a in arms if a[0].get('n')}; m = max([posts[frozenset((a, b))] for a in who for b in who if a < b] or [0])
        if min(rank) < top: halt = [a for a, r in zip(arms, rank) if r < top]
        else:
            thru = [a for a in arms if any(a[1] * b[1] + a[2] * b[2] < -.85 for b in arms)]
            if len(arms) == 3 and len(thru) == 2 and m >= 1: halt = [a for a in arms if a not in thru]
            elif len(arms) == 4 and len(thru) == 4 and m >= 2:      # the street whose name sorts later stops, so a street does the same all along
                pair = [[a for a in arms if abs(a[1] * arms[0][1] + a[2] * arms[0][2]) > .7]]; pair.append([a for a in arms if a not in pair[0]]); halt = max(pair, key=lambda p: (-max(a[0]['w'] for a in p), max(base(a[0].get('n', '')) for a in p)))
            else: halt = []
        seen = []
        for q in halts:                     # the photos' own stop signs, each at the arm it looks along
            if math.dist(q[:2], (x, z)) > 26: continue
            d = [(near(q[2], math.atan2(a[1], a[2])), a) for a in arms]; v, a = min(d, key=lambda t: t[0])
            if v < .7 and min(math.dist(q[:2], c[1:3]) for c in corners) > math.dist(q[:2], (x, z)) - .1: seen.append(a); used.add(tuple(q))
        gone = [a for a in arms if any(math.dist(q[:2], (x, z)) < 1 and near(q[2], math.atan2(a[1], a[2])) < .5 for q in real['none'])]
        if seen: halt = [a for a in arms if any(a is b or a not in gone and a[1] * b[1] + a[2] * b[2] < -.85 for b in seen)]; n['corners settled by photos'] += 1
        else: n['guesses the photos disprove'] += sum(a in gone for a in halt); halt = [a for a in halt if a not in gone]
        if not halt: n['corners without stop signs'] += 1; continue
        n['corners with stop signs'] += 1
        for e, ux, uz, s in halt:
            if e.get('o') and s > 0 or e['l'] < 14: continue      # one way, leaving
            w = max([a[0]['w'] for a in arms if abs(a[1] * ux + a[2] * uz) < .75] or [8]) / 2 + 1.8; h = e['w'] / 2 + 1.1; to = free(x + ux * w + uz * h, z + uz * w - ux * h, 1.2)
            if to is None: n['no room for a stop sign'] += 1; continue
            stand('stop', to, math.atan2(ux, uz))
    for k, x, z, arms in corners:           # ---- name signs
        best = None
        for i, a in enumerate(arms):
            for b in arms:
                if not a[0].get('n') or not b[0].get('n') or base(a[0]['n']) >= base(b[0]['n']) or abs(a[1] * b[1] + a[2] * b[2]) > .8: continue
                w, h = b[0]['w'] / 2 + 1.5, a[0]['w'] / 2 + 1.5; sn = abs(a[1] * b[2] - a[2] * b[1]); s = free(x + (a[1] * w + b[1] * h) / sn, z + (a[2] * w + b[2] * h) / sn, 2.2)
                if s and (best is None or s.distance(Point(x, z)) < best[0] - .3): best = (s.distance(Point(x, z)), s, a, b)
        if not best: n['corners without a name sign'] += 1; continue
        _, s, a, b = best; t = [plate(a[0]['n']), plate(b[0]['n'])]
        if any(math.dist((s.x, s.y), q[:2]) < 30 and {base(v) for v in q[3]} == {base(v) for v in t} for q in at): n['second half of a divided street'] += 1; continue
        yaw = math.atan2(-a[2], a[1]); stand('nameplate', s, yaw); at.append((round(s.x, 2), round(s.y, 2), round(yaw, 2), t))
    # ---- the other signs the photos show
    under = ('plL', 'plR', 'blU', 'blL', 'blR', 'mph15', 'mph20'); mast = ('noL', 'noR', 'onlyL', 'onlyR', 'lane'); tall = lambda k: k in under or k in ('both', 'left', 'right', 'np', 'npside')
    streets = [LineString(pairs(e['p'])) for e in E]; tree = STRtree(streets); group = []; plates = []; mine = []
    def edge(x, z, yaw, side=None):
        """Beside the street, clear of it: on the side the photos put it, or the right-hand side of those who read it."""
        best = min(((streets[i].distance(Point(x, z)), i) for i in tree.query(Point(x, z).buffer(16))), default=None)
        if best is None or best[0] > E[best[1]]['w'] / 2 + .8: return x, z
        l = streets[best[1]]; t = l.project(Point(x, z)); q, r = l.interpolate(max(0, t - 1)), l.interpolate(min(l.length, t + 1)); d = math.dist((q.x, q.y), (r.x, r.y)) or 1; ux, uz = (r.x - q.x) / d, (r.y - q.y) / d; m = l.interpolate(t); w = E[best[1]]['w'] / 2 + 1.2
        if yaw is not None and abs(ux * math.sin(yaw) + uz * math.cos(yaw)) > .6: k = 1 if ux * math.sin(yaw) + uz * math.cos(yaw) > 0 else -1; return m.x + uz * w * k, m.y - ux * w * k
        k = 1 if (x - m.x) * uz - (z - m.y) * ux >= 0 else -1; return m.x + uz * w * k, m.y - ux * w * k
    for k, x, z, r in sorted(real['signs'], key=lambda q: tall(q[0])):
        if k == 'stop': continue
        if k in mast and any(math.dist((x, z), (p.x, p.y)) < 30 for p in lights): n['signs on signal arms, left out'] += 1; continue
        g = min((g for g in group if near(g[3], r) < .5 and len(g[0]) < 3 and k not in g[0]), key=lambda g: math.dist(g[1:3], (x, z)), default=None)
        if g and math.dist(g[1:3], (x, z)) < (8 if k in under else 2.5): g[0].append(k)
        elif k in under: n['arrows and plaques with no sign above'] += 1
        else: group.append([[k], x, z, r])
    for x, z, r in halts:                   # a stop sign at a car park or a lane the map has no corner for
        if (x, z, r) not in used and not any(math.dist((x, z), (p.x, p.y)) < 25 for p in lights):
            s = free(*edge(x, z, r), 9)
            if s: stand('stop', s, r); n['stop signs away from corners'] += 1
    isles = [Polygon(pairs(q)).buffer(0) for q in {tuple(q) for c in V for q in c.get('ti', [])}]      # the raised islands of make_ramps.py: a keep right sign stands on the one it was seen by
    for ks, x, z, r in group:
        isle = min(isles, key=lambda q: q.distance(Point(x, z)), default=None) if 'keepR' in ks else None; bed = isle.buffer(-.4) if isle is not None and isle.distance(Point(x, z)) < 10 else None
        s = nearest_points(bed, Point(x, z))[0] if bed is not None and not bed.is_empty else free(*edge(x, z, r), 1.2, 5)
        n['signs on islands'] += bed is not None
        if s is None: n['no room for a sign'] += 1; continue
        stand('signpost', s, r); plates.append([round(s.x, 2), round(s.y, 2), round(r, 2), *ks])
    for k, far in (('hydrant', 25), ('bench', 6)):
        had = [p for c in V for p in c.get('p', []) if p[0] == k]
        for x, z in real[k]:
            if any(math.dist((x, z), p[1:3]) < far for p in had): n[f'{k} already there'] += 1; continue
            s = free(*edge(x, z, None), 1.2, 4)
            if s is None: n[f'no room for a {k}'] += 1; continue
            l = streets[tree.nearest(s)]; q = l.interpolate(l.project(s)); mine.append(stand(k, s, math.atan2(q.x - s.x, q.y - s.y)))
    json.dump(dict(at=plates, put=mine), open(put, 'w', encoding='utf8'), separators=(',', ':'))
    for q in at:
        for t in q[3]: names.setdefault(t, len(names))
    json.dump(dict(names=list(names), at=[v for q in at for v in (*q[:3], *(names[t] for t in q[3]))]), open(OUT + '/names.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    n['names'] = len(names)
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
