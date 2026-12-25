"""Paints Port Angeles' main streets the way they really are: bike lanes, centre turn lanes, edge lines, turn arrows, stop lines and missing crosswalks.
How many lanes there are, which way they go and where bikes and parked cars have their own come from OpenStreetMap's lane tags (ODbL). Arrows, stop lines
and crosswalks stand where Mapillary found them in street photos (CC BY-SA 4.0). The width of each lane is a guess that shares out the measured street.
Writes `lm` (lines) on the roads and `mk` (marks) in the chunks; src/world/gen.worker.ts draws them. In nav.json it writes where cars drive: `ln` (how far off centre the
lane by the kerb is), `lf` and `lb` (every lane along the street and against it, metres right of the middle as its cars see it, from the left), `lt` (the centre turn lane),
`tf` and `tb` (which way the arrows of each lane point, by the next corner), and it moves the spot where cars wait at a red light to the painted stop line.
`python tools/pa/paint_lanes.py nav` does only the part in nav.json and leaves the chunks alone.
Then it parks cars where people park along the street (which spaces are taken is made up) and takes away any that stood in a painted lane.
Run from the repo root after make_signs.py, so that the hydrants stay clear. Run raised_markers.py right after (not after `nav`). Reads tools/regions/pa-lanes.json; `python tools/pa/paint_lanes.py fetch` makes that anew and needs
MAPILLARY_TOKEN and, for the crosswalks, the map_features saved by read_signs.py."""
import collections, glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely import STRtree

R = json.load(open('tools/regions/pa.json')); SRC = 'tools/regions/pa-lanes.json'; CH = 128
KINDS = {'arrow--left': 'L', 'arrow--right': 'R', 'arrow--straight': 'S', 'arrow--split-left-or-straight': 'LS', 'arrow--split-right-or-straight': 'RS', 'stop-line': 'T', 'crosswalk-zebra': 'Z'}
DASH, EDGE, BIKE, DOUBLE, YELLOW, TURN_L, TURN_R = range(7)      # as in src/world/gen.worker.ts
BIKE_W, PARK_W = 1.6, 2.4


def fetch():
    import requests
    from pyproj import Transformer
    T = Transformer.from_crs(4326, 32610, always_xy=True); ox, oz = R['origin']; at = lambda lon, lat: [round(v, 1) for v in (lambda q: (q[0] - ox, oz - q[1]))(T.transform(lon, lat))]
    w, s, e, n = R['bbox']; q = f'[out:json][timeout:90];way["highway"~"^(trunk|primary|secondary|tertiary)$"]({s},{w},{n},{e});out tags geom;'
    if len(sys.argv) > 3: got = json.load(open(sys.argv[3]))      # a saved answer to the same question
    else: r = requests.post('https://overpass-api.de/api/interpreter', data={'data': q}, headers={'User-Agent': 'map-data-fetch/0.1'}, timeout=120); r.raise_for_status(); got = r.json()
    ways = []
    for a in got['elements']:
        if a['tags']['highway'] not in ('trunk', 'primary', 'secondary', 'tertiary'): continue
        t = {k: v for k, v in a['tags'].items() if k in ('highway', 'lanes', 'oneway', 'parking:both', 'parking:left', 'parking:right') or k.startswith(('lanes:', 'cycleway')) and k.count(':') < 2}
        ways.append({'t': t, 'p': [v for g in a['geometry'] for v in at(g['lon'], g['lat'])]})
    marks = []
    for f in json.load(open(sys.argv[2])):
        v = f['object_value']; k = KINDS.get(v.replace('marking--discrete--', '')) if v.startswith('marking--') else None
        if k: marks.append([k, *at(*f['geometry']['coordinates'])])
    json.dump({'ways': ways, 'marks': sorted(marks)}, open(SRC, 'w'), separators=(',', ':')); print('ways', len(ways), 'marks', len(marks))


if len(sys.argv) > 2 and sys.argv[1] == 'fetch': fetch()
S = json.load(open(SRC)); files = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}
MAIN = {'pri', 'sec', 'ter'}; line = lambda p: LineString(list(zip(p[::2], p[1::2]))); n = collections.Counter()
W = [line(w['p']) for w in S['ways']]; WT = STRtree(W)


def along(l, s):
    a, b, p = l.interpolate(max(s - 1, 0)), l.interpolate(min(s + 1, l.length)), l.interpolate(s); m = math.hypot(b.x - a.x, b.y - a.y) or 1
    return p.x, p.y, (b.x - a.x) / m, (b.y - a.y) / m


def way(l):
    """The OpenStreetMap way a piece of street came from, and whether it runs the other way."""
    x, y, dx, dy = along(l, l.length / 2); best = None
    for j in WT.query(Point(x, y).buffer(7.5)):     # centre_streets.py has moved the streets off OpenStreetMap's lines
        g = W[j]; d = g.distance(Point(x, y)); _, _, a, b = along(g, g.project(Point(x, y))); c = dx * a + dy * b
        if abs(c) > .97 and d < 7.5 and (best is None or d < best[0]): best = (d, j, c < 0)
    return best and (S['ways'][best[1]]['t'], best[2])


def lanes(r, t, back):
    """What is painted across a street, from its left kerb to its right as the road's points run: lines as (kind, metres right of the middle),
    lane centres as (offset, direction), bike lanes as (offset, direction)."""
    num = lambda k: int(t[k]) if t.get(k, '').isdigit() else 0
    side = lambda key, s: t.get(f'{key}:{s}') or t.get(f'{key}:both') or (t.get(key) if key == 'cycleway' else None); L, Rr = ('right', 'left') if back else ('left', 'right')
    one = bool(r.get('o')); total = num('lanes') or r.get('la') or 2; both = num('lanes:both_ways'); f, b = num('lanes:forward'), num('lanes:backward')
    if one: f, b, both = total, 0, 0
    elif not (f and b): f = b = max(1, (total - both) // 2); both = max(both, 1) if total % 2 and total > 1 and total - 2 * f == 1 else both
    if back and not one: f, b = b, f
    bike = [side('cycleway', s) == 'lane' for s in (L, Rr)]
    if one and not t.get('cycleway:both') and t.get('cycleway') == 'lane': bike = [False, True]      # one lane, on the right
    said = [side('parking', s) for s in (L, Rr)]; k = f + b + both; w = r['w']
    park = [PARK_W if q and q not in ('no', 'none') else 0 for q in said]
    spare = w - sum(park) - BIKE_W * sum(bike) - 3 * k
    if spare < -.6 * k: return None      # more tagged than fits: leave the street as it was
    loose_edge = not any(said)      # nobody says cars park there: the spare width is a shoulder
    room = w - sum(park) - BIKE_W * sum(bike); lw = min(room / k, 3.7); loose = room - lw * k      # what is left over is shoulder, half at each kerb, or wider bike lanes
    x = -w / 2; out, mid, cyc = [], [], []; rim = [park[0], park[1]]; give = [loose / 2, loose / 2]
    lbike = BIKE_W + min(give[0], .5) if bike[0] else 0; rbike = BIKE_W + min(give[1], .5) if bike[1] else 0
    x0 = -w / 2 + park[0] + BIKE_W * bike[0] + give[0]; x1 = x0 + lw * k      # the car lanes
    if bike[0]: out.append((BIKE, x0)); out.append((EDGE, x0 - lbike)) if park[0] or give[0] > .8 else None; cyc.append((x0 - lbike / 2, 1 if one else -1))
    elif one and (loose_edge or not park[0]): out.append((YELLOW, max(x0, -w / 2 + .35)))
    elif x0 + w / 2 > .5: out.append((EDGE, x0))
    if bike[1]: out.append((BIKE, x1)); out.append((EDGE, x1 + rbike)) if park[1] or give[1] > .8 else None; cyc.append((x1 + rbike / 2, 1))
    elif w / 2 - x1 > .5 or one: out.append((EDGE, min(x1, w / 2 - .35)))
    for i in range(k + 1):
        o = x0 + lw * i
        if 0 < i < k:
            if i == b and both: out.append((TURN_L, o))
            elif i == b + both and both: out.append((TURN_R, o))
            elif i == b and b: out.append((DOUBLE, o))
            else: out.append((DASH, o))
        if i < k: mid.append((o + lw / 2, -1 if i < b else 0 if i < b + both else 1))
    return [(a, round(o, 2)) for a, o in out], mid, cyc, park


def beside(e, o):
    """Puts the lane by the kerb o metres right of the middle, clear of an island, and leaves out the lanes that no longer fit next to it."""
    e['ln'] = o
    for q in ('lf',) if e.get('o') else ('lf', 'lb'): e[q] = [v for v in e.get(q, []) if v < o - 2.6] + [o]


# Pieces of US 101 where the highway lost a lane and found it again a block on. Three were far too narrow on the map, and one counted a turn pocket as a second lane east.
# A point on each, its width between the kerbs on the county's aerial photo of 2021-22, and the lane tags to set right. The sidewalks already stood at the real kerbs.
FIX = [((-3366, 1403.5), 15.5, {}), ((-3433, 1413), 18, {'lanes': '4', 'lanes:forward': '1', 'lanes:backward': '2', 'lanes:both_ways': '1'}),
       *(((x, z), 17, {'lanes': '5', 'lanes:forward': '2', 'lanes:backward': '2', 'lanes:both_ways': '1'}) for x, z in ((2129, 1300.5), (2172, 1306.8)))]
fixed = {}
key = lambda r: (r['c'], tuple(r['p'])); roads = {}
for c in files.values():
    c.pop('mk', None)
    for r in c.get('r', []):
        r.pop('lm', None); roads.setdefault(key(r), r)
        for at, wide, tags in FIX:
            if r['c'] == 'pri' and len(r['p']) > 3 and line(r['p']).distance(Point(at)) < 1.5: r['w'] = wide; r['la'] = int(tags.get('lanes', r.get('la', 2))); fixed[key(r)] = tags
CAR = {k: r for k, r in roads.items() if r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc') and not r.get('sv') and r['k'] in 'AM' and len(r['p']) > 3}
plan = {}; L = {k: line(k[1]) for k in CAR}
for k, r in CAR.items():
    if r['c'] not in MAIN or r['w'] <= 6 or r.get('mt'): continue
    q = way(L[k])
    if not q or L[k].length < 1: n['streets with no lane tags'] += 1; continue
    if k in fixed: q = ({**q[0], **fixed[k]}, q[1]); n['pieces set right by hand'] += 1
    g = lanes(r, *q)
    if not g: n['too narrow for its tags'] += 1; continue
    plan[k] = g; n['streets painted'] += 1; n['with bike lanes'] += bool(g[2]); n['with a turn lane'] += any(a == TURN_L for a, _ in g[0])
lm = {k: [v for a in g[0] for v in a] for k, g in plan.items()}

# ---- junctions: where three or more pieces of street meet
ends = collections.Counter()
for k, r in CAR.items():
    p = r['p']
    for i in range(0, len(p), 2): ends[(p[i], p[i + 1])] += 1 if i in (0, len(p) - 2) else 2
J = [q for q, c in ends.items() if c > 2]; JT = STRtree([Point(q) for q in J]); clear = lambda x, z: min((Point(J[j]).distance(Point(x, z)) for j in JT.query(Point(x, z).buffer(40))), default=99)
marks = []; keys = list(L); LT = STRtree([L[k] for k in keys]); put = lambda kind, x, z, yaw, w=0: marks.append([kind, round(x, 2), round(z, 2), round(yaw, 3)] + ([round(w, 2)] if w else []))
for k, g in plan.items():      # a bicycle and arrow in the bike lanes past each corner
    l = L[k]
    for o, d in g[2]:
        s = 14
        while s < l.length - 8:
            x, z, dx, dz = along(l, s)
            if clear(x, z) > 13: put('B', x - dz * o, z + dx * o, math.atan2(dx * d, dz * d)); s += 75
            else: s += 4
cross = STRtree([Point((r['p'][0] + r['p'][-2]) / 2, (r['p'][1] + r['p'][-1]) / 2) for r in roads.values() if r.get('x') == 1] or [Point(9e9, 9e9)])
for kind, x, z in S['marks']:
    p = Point(x, z); near = sorted((L[keys[j]].distance(p) - (0 if keys[j] in plan else 1), j) for j in LT.query(p.buffer(11)) if L[keys[j]].distance(p) < CAR[keys[j]]['w'] / 2 + 2)
    if not near: n['marks off the street'] += 1; continue
    k = keys[near[0][1]]; r, l = CAR[k], L[k]; s = l.project(p); a, b, dx, dz = along(l, s); o = -(x - a) * dz + (z - b) * dx; yaw = math.atan2(dx, dz)
    if kind == 'Z':
        if len(cross.query(p.buffer(9))) or any(m[0] == 'Z' and math.hypot(m[1] - x, m[2] - z) < 9 for m in marks) or r['w'] < 6: n['crosswalks already there'] += 1; continue
        if clear(a, b) < r['w'] / 2: continue
        put('Z', a, b, yaw, r['w'] - .6); n['crosswalks added'] += 1; continue
    if kind == 'T':
        js = [j for j in JT.query(p.buffer(26)) if l.distance(Point(J[j])) < .1]
        if not js or r['w'] < 6: n['stop lines without a corner'] += 1; continue
        q = min((Point(J[j]) for j in js), key=p.distance); t = l.project(q); d = 1 if t > s else -1
        if r.get('o') and d < 0: continue
        need = 5 + r['w'] / 2 if abs(t - s) < 5 + r['w'] / 2 else abs(t - s); s = t - d * need
        if not 0 < s < l.length: continue
        a, b, dx, dz = along(l, s); half = r['w'] / 2 - .4 - (0 if k in plan else r.get('pk', 0)); lo, hi = (-half, half) if r.get('o') else (.25, half)
        if k in plan:
            e = [o for o, c in plan[k][1] if c == d]; h = abs(plan[k][1][0][0] - plan[k][1][1][0]) / 2 if len(plan[k][1]) > 1 else 1.7; lo, hi = sorted((min(e) * d - h, max(e) * d + h)) if len(e) < 2 else (min(v * d for v in e) - h, max(v * d for v in e) + h)
        m = (lo + hi) / 2 * d; x, z = a - dz * m, b + dx * m
        if any(q[0] == 'T' and math.hypot(q[1] - x, q[2] - z) < 5 for q in marks): continue
        put('T', x, z, math.atan2(dx * d, dz * d), hi - lo - .3); n['stop lines'] += 1; continue
    if k not in plan: n['arrows on plain streets'] += 1; continue
    lane = plan[k][1]; d = 1 if r.get('o') or o > 0 else -1; mine = [(v, c) for v, c in lane if c in (d, 0)]
    if 'L' in kind: v = min(mine, key=lambda q: q[0] * d)[0]
    elif 'R' in kind: v = max(mine, key=lambda q: q[0] * d)[0]
    else: v = min(mine, key=lambda q: abs(q[0] - o))[0]
    if clear(a, b) < r['w'] / 2 + 6: n['arrows in a junction'] += 1; continue
    x, z = a - dz * v, b + dx * v
    if any(q[0] not in 'BTZ' and math.hypot(q[1] - x, q[2] - z) < 7 and abs(-(q[1] - x) * dz + (q[2] - z) * dx) < 1 for q in marks): continue
    put(kind, x, z, math.atan2(dx * d, dz * d)); n['arrows'] += 1

# ---- parked cars: none in a bike lane, and most spaces taken where people park along the street
from random import Random
SP, TAKEN, CLEAR = 6.6, .62, 13; put_down = []; PS = STRtree([L[k] for k in plan]); pk = list(plan)
def side_of(x, z):
    """The painted street a spot is on, and how far right of its middle."""
    p = Point(x, z); near = [(L[pk[j]].distance(p), j) for j in PS.query(p.buffer(9))]; near = [q for q in near if q[0] < CAR[pk[q[1]]]['w'] / 2]
    if not near: return None
    k = pk[min(near)[1]]; a, b, dx, dz = along(L[k], L[k].project(p)); return k, -(x - a) * dz + (z - b) * dx
for c in files.values():
    keep = []
    for v in c.get('v', []):
        q = side_of(v[0], v[1]) if len(v) < 4 or v[3] == 3 else None
        if q:
            k, o = q; edge = max((e * (1 if o > 0 else -1) for _, e in plan[k][0]), default=0)
            if len(v) > 3 or any(plan[k][3]) or CAR[k]['w'] / 2 - edge < 2: n['cars taken off painted lanes'] += len(v) < 4; continue
        keep.append(v)
    if 'v' in c: c['v'] = keep
every = lambda kinds: [Point(p[1], p[2]) for c in files.values() for p in c.get('p', []) if p[0] in kinds]
shut = [p.buffer(r) for r, ks in ((4.6, ('hydrant',)), (13, ('busstop',)), (9, ('stop', 'signal'))) for p in every(ks)] + [Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(3.4) for c in files.values() for a in c.get('a', []) if a.get('dw')]
shut += [Point(m[1], m[2]).buffer(9) for m in marks if m[0] == 'Z'] + [L[k].buffer(CAR[k]['w'] / 2 + 3.4) for k in L if CAR[k]['c'] == 'ser'] + [line(r['p']).buffer(5) for r in roads.values() if r.get('x') and len(r['p']) > 3]; SH = STRtree(shut)
for k, g in plan.items():
    l, r = L[k], CAR[k]
    for i, d in ((0, -1), (1, 1)):
        if not g[3][i]: continue
        o = d * (r['w'] / 2 - 1.2); s = 5; rnd = Random(repr((k[1][:4], i)))
        while s < l.length - 3:
            x, z, dx, dz = along(l, s); a, b = x - dz * o, z + dx * o
            if clear(x, z) < CLEAR or len(SH.query(Point(a, b), predicate='within')): s += 1; continue
            s += SP
            if rnd.random() > TAKEN: continue
            a, b = a + dx * rnd.uniform(-.4, .4), b + dz * rnd.uniform(-.4, .4); way1 = 1 if r.get('o') else d; f = f'public/data-pa/c/{math.floor(a / CH)}_{math.floor(b / CH)}.json'
            if any(math.hypot(a - u, b - v) < 5.6 for u, v in put_down) or any(abs(L[pk[j]].distance(Point(a, b)) - CAR[pk[j]]['w'] / 2 + 1.2) > .2 for j in PS.query(Point(a, b).buffer(4))): continue      # where the street changes width or meets another
            put_down.append((a, b))
            if f in files: files[f].setdefault('v', []).append([round(a, 2), round(b, 2), round(math.atan2(dx * way1, dz * way1), 2), 3]); n['cars parked along the street'] += 1
ONLY = sys.argv[1:] == ['nav']
for f, c in files.items():
    if ONLY: break
    cx, cz = (int(v) * CH for v in os.path.basename(f)[:-5].split('_'))
    for r in c.get('r', []):
        if key(r) in lm: r['lm'] = lm[key(r)]
    mk = sorted(m for m in marks if cx - 9 < m[1] < cx + CH + 9 and cz - 9 < m[2] < cz + CH + 9)
    if mk: c['mk'] = mk
    json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
nav = json.load(open('public/data-pa/nav.json', encoding='utf8')); PK = list(plan); PT = STRtree([L[k] for k in PK]); NE = nav['car']['e']; NL = [line(e['p']) for e in NE]; was = [e.get('ln') for e in NE]
for e, l in zip(NE, NL):      # cars keep to the middle of the lanes
    for q in ('ln', 'lf', 'lb', 'lt', 'tf', 'tb'): e.pop(q, None)
    m = l.interpolate(.5, normalized=True); j = [j for j in PT.query(m.buffer(.5)) if PK[j][0] == e['c'] and L[PK[j]].distance(m) < .1]
    if not j: continue
    k = PK[j[0]]; g, h = along(L[k], L[k].project(m)), along(l, l.length / 2); t = 1 if g[2] * h[2] + g[3] * h[3] > 0 else -1; mid = [(o * t, d * t) for o, d in plan[k][1]]
    v = sorted(o for o, d in mid if d == 1); b = sorted(-o for o, d in mid if d == -1); c = [o for o, d in mid if d == 0]
    e['ln'] = round(max(v) if not b else (max(v) + max(b)) / 2, 2); e['w'] = CAR[k]['w']; e['lf'] = [round(o, 2) for o in v]
    if b: e['lb'] = [round(o, 2) for o in b]
    if c: e['lt'] = round(c[0], 2)
if ONLY:      # make_ramps.py has moved some streets' cars clear of an island; keep that
    for e, o in zip(NE, was):
        if o is None or o == e.get('ln'): continue
        beside(e, o); n['lanes beside an island kept'] += 1
# ---- arrows say where a lane may go: from the arrow to the next corner with another street
AT = collections.defaultdict(list); NT = STRtree(NL)
for j, e in enumerate(NE):
    if e['c'] != 'ser': AT[e['a']].append(j); AT[e['b']].append(j)
def on(x, z, yaw, reach):
    """The painted street under a mark, the way its traffic runs there, and how far right of the middle that is."""
    p = Point(x, z); best = None
    for j in NT.query(p.buffer(reach)):
        if 'lf' not in NE[j]: continue
        a, b, dx, dz = along(NL[j], NL[j].project(p)); c = dx * math.sin(yaw) + dz * math.cos(yaw); q = NL[j].distance(p)
        if abs(c) > .9 and (best is None or q < best[0]): d = 1 if c > 0 else -1; best = (q, j, d, (-(x - a) * dz + (z - b) * dx) * d)
    return best and best[1:]
for kind, x, z, yaw in (m[:4] for m in marks if m[0] not in 'BTZ'):
    q = on(x, z, yaw, 9)
    if not q: continue
    j, d, o = q
    for _ in range(12):
        e = NE[j]; own = e['lf'] if d > 0 else e.get('lb', []); key_ = 'tf' if d > 0 else 'tb'
        k = min(range(len(own)), key=lambda i: abs(own[i] - o), default=None)
        if k is not None and abs(own[k] - o) < 1.2: v = e.setdefault(key_, [''] * len(own)); v[k] = ''.join(sorted(set(v[k]) | set(kind))); n['lanes with an arrow'] += 1
        node = e['b'] if d > 0 else e['a']; go = [i for i in AT[node] if i != j]
        if len(go) != 1 or 'lf' not in NE[go[0]]: break
        j = go[0]; d = 1 if NE[j]['a'] == node else -1
# ---- cars wait behind the painted stop line
for s in nav['sig']:
    e, l = NE[s[0]], NL[s[0]]; best = None
    for m in marks:
        if m[0] != 'T' or l.distance(Point(m[1], m[2])) > e['w'] / 2: continue
        t = l.project(Point(m[1], m[2])); _, _, dx, dz = along(l, t); far = l.length - t if s[1] > 0 else t
        if (dx * math.sin(m[3]) + dz * math.cos(m[3])) * s[1] > .8 and 5 < far < l.length - 6 and (best is None or far < best): best = far
    if best: n['lights with a stop line'] += 1; s[4] = round(best + .4, 1)
json.dump(nav, open('public/data-pa/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(dict(n), collections.Counter(m[0] for m in marks))
