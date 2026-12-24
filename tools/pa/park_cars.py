"""Parks cars along the quiet streets of Port Angeles: where street photos show one (tools/regions/pa-curb-cars.json), and on streets no photo shows, about as many for each house as on the others.
Clear of traffic lanes, buses, junctions, hydrants, bus stops, driveways, crossings and anything solid. Run from the repository root after anything that moves streets, posts or driveways; 20 seconds.
Writes public/data-pa/curb-cars.json and no chunk.   python tools/pa/park_cars.py"""
import collections, glob, json, math
from random import Random
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

QUIET = ('res', 'unc'); DRIVE = QUIET + ('ter', 'sec', 'pri', 'mot'); LEAST, WIDEST = 7.5, 1.0      # metres: no parking on narrower streets, from the curb to the middle of a car
pairs = lambda p: list(zip(p[::2], p[1::2])); n = collections.Counter()
J = json.load(open('tools/regions/pa-curb-cars.json', encoding='utf8')); C = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))]
R = {}
for c in C:
    for r in c.get('r', []):
        if len(r['p']) > 3: R.setdefault((r['c'], tuple(r['p'])), r)
D = [(r, LineString(pairs(r['p']))) for r in R.values() if r['c'] in DRIVE]; DT = STRtree([l for _, l in D])
lane = lambda w: min(max(w / 2 - 3.3, 1.25), 1.75)      # as in src/regions/pa/steer.ts
spot = lambda w, v=0: max(w / 2 - WIDEST, lane(max(w, v)) + 2.3)      # how far from the middle of the street a car stands, a little over the edge of a narrow one
N = [(e['w'], LineString(pairs(e['p']))) for e in json.load(open('public/data-pa/nav.json', encoding='utf8'))['car']['e'] if e['c'] in QUIET and len(e['p']) > 3 and not e.get('o')]; NT = STRtree([l for _, l in N])      # the streets as traffic knows them

# ---- what a car must keep off
hard = []
for c in C:
    for p in c.get('p', []): hard.append(Point(p[1], p[2]).buffer({'hydrant': 4.6, 'busstop': 13, 'stop': 7, 'signal': 9}.get(p[0], .35)))
    t = c.get('t', []); hard += [Point(t[i], t[i + 1]).buffer(.4) for i in range(0, len(t), 5)]
    hard += [Polygon(pairs(a['p'])).buffer(.6) for a in c.get('a', []) if a.get('dw')] + [Polygon(pairs(b['p'])).buffer(.5) for b in c.get('b', []) if len(b['p']) > 5]
    hard += [Point(m[1], m[2]).buffer(5) for m in c.get('mk', []) if m[0] in 'ZT'] + [Point(v[0], v[1]).buffer(2.4) for v in c.get('v', []) if len(v) > 3]
hard += [LineString(pairs(r['p'])).buffer(r['w'] / 2 + .8) for r in R.values() if r['c'] == 'ser'] + [LineString(pairs(r['p'])).buffer(3) for r in R.values() if r.get('x')]
HT = STRtree(hard); T = json.load(open('public/data-pa/transit.json', encoding='utf8')); BT = [LineString(pairs(r['p'])) for q in T['routes'] for p in q['pats'] for r in p['runs'] if len(r['p']) > 3]; BB = STRtree(BT)
out, near = [], collections.defaultdict(list)


def body(x, z, a): s, c = math.sin(a) * 2.35, math.cos(a) * 2.35; return LineString([(x - s, z - c), (x + s, z + c)]).buffer(.95, cap_style='flat')


def park(j, s, side, why):
    """Puts a car s metres along street j, or says what stops it."""
    r, l = D[j]; w = r['w']
    if r['c'] not in QUIET or r.get('o') or w < LEAST: return 'street'
    if not 6 < s < l.length - 6: s = min(max(s, 6), l.length - 6)
    if l.length < 12: return 'short'
    p, a, b = l.interpolate(s), l.interpolate(s - .5), l.interpolate(s + .5); dx, dz = b.x - a.x, b.y - a.y; m = math.hypot(dx, dz); dx, dz = dx / m, dz / m; v = N[int(NT.nearest(p))][0]; o = side * spot(w, v); x, z = p.x - dz * o, p.y + dx * o; q = Point(x, z); car = body(x, z, math.atan2(dx, dz))
    for k in DT.query(car.buffer(8)):      # other streets: their pavement and the corner before it
        e, f = D[k]
        if k == j: continue
        g = f.project(q); h = f.interpolate(g); v = f.interpolate(min(f.length, g + 1)); u = f.interpolate(max(0, g - 1)); along = abs((v.x - u.x) * dx + (v.y - u.y) * dz) / (math.hypot(v.x - u.x, v.y - u.y) or 1)
        if h.distance(car) < (e['w'] / 2 + 4.5 if along < .8 else spot(min(w, e['w'])) - 1.2): return 'junction'
    if any(N[k][1].distance(q) < lane(N[k][0]) + 2.2 for k in NT.query(car.buffer(3))): return 'lane'
    if len(HT.query(car, predicate='intersects')): return 'something there'
    if any(BT[k].distance(q) < 4.15 for k in BB.query(car.buffer(5))): return 'bus'
    i, k = int(x // 8), int(z // 8)
    if any(math.hypot(x - u, z - v) < 5.6 for di in (-1, 0, 1) for dk in (-1, 0, 1) for u, v in near[i + di, k + dk]): return 'car'
    near[i, k].append((x, z)); out.append([round(x, 2), round(z, 2), round(math.atan2(dx * side, dz * side), 2)]); n[why] += 1; return ''


for x, z, a in J['cars']:
    j = int(DT.nearest(Point(x, z))); l = D[j][1]; s = l.project(Point(x, z)); a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); side = 1 if -(x - a.x) * (b.y - a.y) + (z - a.y) * (b.x - a.x) > 0 else -1; n['seen in photos'] += 1; no = ''
    for d in (0, 1, -1, 2, -2, 3, -3, 4.5, -4.5):      # the game's driveways and posts are not all where the real ones are
        no = park(j, s + d, side, 'parked where a photo shows one')
        if not no or no == 'street': break
    if no: n['left out: ' + no] += 1

# ---- streets no photo shows: as many cars for each house as where there are photos
homes = [Point(b['p'][0], b['p'][1]) for b in {b['i']: b for c in C for b in c.get('b', [])}.values() if b.get('s') == 'house']; seen = STRtree([LineString([q[:2], q[2:]]) for q in J['seen']]); was, want = [0, 0], collections.defaultdict(list)
for h in homes:
    j = int(DT.nearest(h)); r, l = D[j]
    if r['c'] not in QUIET or r['w'] < LEAST or l.distance(h) > 40: continue
    s = l.project(h); p = l.interpolate(s)
    if len(seen.query(p.buffer(4), predicate='intersects')): was[0] += 1
    else: want[j].append((s, h))
rate = len(out) / max(1, was[0]); print('houses on streets with photos', was[0], 'cars for each', round(rate, 3), 'houses on the others', sum(map(len, want.values())))
for j, L in sorted(want.items()):
    l = D[j][1]
    for s, h in sorted(L, key=lambda q: q[0]):
        rnd = Random(f'{h.x:.0f} {h.y:.0f}')
        if rnd.random() > rate: continue
        a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); side = 1 if -(h.x - a.x) * (b.y - a.y) + (h.y - a.y) * (b.x - a.x) > 0 else -1
        for d in (rnd.uniform(-6, 6), 4, -4, 8, -8):
            if not park(j, s + d, side, 'parked at a house without a photo'): break
K = collections.defaultdict(list)
for q in sorted(out): K[f'{math.floor(q[0] / 128)}_{math.floor(q[1] / 128)}'].append(q)
json.dump(K, open('public/data-pa/curb-cars.json', 'w', encoding='utf8'), separators=(',', ':')); print(dict(n), len(out), 'cars')
