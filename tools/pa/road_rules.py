"""Writes the rules of the road for Port Angeles' traffic: how fast each street may be driven, the school zones, where cars must stop, and turns that are not allowed.
Speed limits come from OpenStreetMap (ODbL) and, where it has none, the city's own street records; where the two differ, the speed signs in street photos (pa-signs.json) decide. Streets
with no record are 25 mph, the usual limit in town. School zones are the city's. Cars stop where a stop sign stands (the `stop` props of make_signs.py), behind the crosswalk or the painted line.
Writes public/data-pa/rules.json for src/regions/pa/rules.ts, by the numbers streets have in nav.json, so run it after anything that changes nav.json, the signs or the paint. Takes a few seconds.
Run from the repo root:   python tools/pa/road_rules.py
`python tools/pa/road_rules.py fetch data/raw-pa/osm_ways.json` makes tools/regions/pa-rules.json anew from the raw OpenStreetMap download and the city's public map server. Needs pyproj."""
import collections, glob, json, math, sys, urllib.parse, urllib.request
from shapely.geometry import LineString, Point, Polygon
from shapely import STRtree

OUT, SRC = 'public/data-pa', 'tools/regions/pa-rules.json'; J = lambda p: json.load(open(p, encoding='utf8')); R = J('tools/regions/pa.json'); near = lambda a, b: abs((a - b + math.pi) % (2 * math.pi) - math.pi)
nav = J(OUT + '/nav.json'); N, E = nav['car']['n'], nav['car']['e']; line = lambda p: LineString(list(zip(p[::2], p[1::2]))); L = [line(e['p']) for e in E]; T = STRtree(L); ROAD = [j for j, e in enumerate(E) if e['c'] != 'ser']


def heading(l, p):
    s = l.project(p); a, b = l.interpolate(max(0, s - 2)), l.interpolate(min(l.length, s + 2)); m = math.hypot(b.x - a.x, b.y - a.y) or 1; return (b.x - a.x) / m, (b.y - a.y) / m


def matcher(items, far):
    """Finds the item whose line runs along a street."""
    g = [LineString(p) for p, _ in items]; t = STRtree(g)
    def at(l):
        c = collections.Counter()
        for f in (.2, .35, .5, .65, .8):
            p = l.interpolate(f, normalized=True); h = heading(l, p); best = None
            for j in t.query(p.buffer(far)):
                k = heading(g[j], p); d = g[j].distance(p)
                if d < far and abs(h[0] * k[0] + h[1] * k[1]) > .94 and (best is None or d < best[0]): best = d, j
            if best: c[best[1]] += 1
        return items[c.most_common(1)[0][0]][1] if c else None
    return at


def fetch(raw):
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, 32610, always_xy=True); ox, oz = R['origin']; at = lambda a, b: (lambda q: (q[0] - ox, oz - q[1]))(tr.transform(a, b)); d = J(raw)['elements']; pt = {e['id']: (e['lon'], e['lat']) for e in d if e['type'] == 'node'}
    ways = [([at(*pt[i]) for i in w['nodes']], w['tags'].get('maxspeed')) for w in d if w['type'] == 'way' and w.get('tags', {}).get('highway') not in (None, 'footway', 'path', 'steps', 'cycleway', 'pedestrian', 'corridor', 'track')]
    def city(k):
        o, n = [], 0
        while True:
            f = json.load(urllib.request.urlopen(f"{R['city']['server']}/Street/Street/MapServer/{k}/query?" + urllib.parse.urlencode(dict(where='1=1', outFields='*', orderByFields='OBJECTID', resultOffset=n, resultRecordCount=1000, outSR=4326, f='json')), timeout=60)).get('features', []); o += f; n += len(f)
            if not f: return o
    osm = matcher(ways, 14); own = matcher([([at(*v) for v in p], f['attributes']['Speed']) for f in city(14) if f['attributes']['Type'] == 'Street' for p in (f.get('geometry') or {}).get('paths', []) if len(p) > 1], 14)
    signs = [(int(k[1:]), Point(x, z), (math.sin(r), math.cos(r))) for k, x, z, r in J('tools/regions/pa-signs.json')['signs'] if k[0] == 's' and k[1:].isdigit()]; speed = []; n = collections.Counter()
    seen = []
    for v, p, h in signs:
        c = [(L[j].distance(p), j) for j in T.query(p.buffer(20)) if E[j]['c'] != 'ser' and abs(sum(a * b for a, b in zip(heading(L[j], p), h))) > .8]
        if c: seen.append((v, p, E[min(c)[1]].get('n')))
    for j in ROAD:
        o, c = osm(L[j]), own(L[j]); o = int(o.split()[0]) if o else None; v = o or c or 25
        if o and c and o != c:
            q = min(((p.distance(L[j]), s) for s, p, name in seen if name == E[j].get('n') and s in (o, c)), default=(999, o)); v = q[1] if q[0] < 300 else o; n[f'{E[j].get("n")}: map {o}, city {c}, taken {v}'] += 1
        if E[j]['c'] == 'liv': v = 15         # lanes of the mobile home parks: a guess
        if v != 25: speed.append([v, *(round(q) for q in E[j]['p'])])
    school = [[f['attributes']['School'], *(round(v) for q in f['geometry']['rings'][0] for v in at(*q))] for f in city(15)]
    old = J(SRC) if __import__('os').path.exists(SRC) else {}
    with open(SRC, 'w', encoding='utf8') as f: f.write('{\n"turns": ' + json.dumps(old.get('turns', [])) + ',\n"school": [\n' + ',\n'.join(map(json.dumps, school)) + '],\n"speed": [\n' + ',\n'.join(map(json.dumps, speed)) + ']}\n')
    for k in n.items(): print('  ', *k)


def main():
    S = J(SRC); C = [J(f) for f in sorted(glob.glob(OUT + '/c/*.json'))]; n = collections.Counter(); limit = matcher([(list(zip(q[1::2], q[2::2])), q[0]) for q in S['speed']], 9); speed = [25] * len(E); adj = collections.defaultdict(list)
    for j in ROAD: speed[j] = limit(L[j]) or 25; adj[E[j]['a']].append((j, -1)); adj[E[j]['b']].append((j, 1))          # 1: the street ends here
    zones = [Polygon(list(zip(q[1::2], q[2::2]))) for q in S['school']]; school = [j for j in ROAD if any(z.intersects(L[j]) and z.intersection(L[j]).length > .4 * L[j].length for z in zones)]
    walks = [line(r['p']) for c in C for r in c.get('r', []) if r.get('x') and len(r['p']) > 3]; wt = STRtree(walks); bars = [Point(m[1], m[2]) for c in C for m in c.get('mk', []) if m[0] == 'T']; stop = []; arms = []
    for k, a in adj.items():
        if len(a) < 3: continue
        for j, s in a:
            p = E[j]['p'][::1] if s > 0 else [v for i in range(len(E[j]['p']) - 2, -1, -2) for v in E[j]['p'][i:i + 2]]; l = line(p); q = l.interpolate(max(0, l.length - 9)); d = math.dist(p[-2:], (q.x, q.y)) or 1; arms.append((k, j, s, l, (p[-2] - q.x) / d, (p[-1] - q.y) / d))
    lit = {(q[0], q[1]) for q in nav['sig']}; got = {}
    for c in C:
        for p in c.get('p', []):
            if p[0] != 'stop': continue
            best = None
            for k, j, s, l, ux, uz in arms:
                x, z = N[2 * k], N[2 * k + 1]; back = (x - p[1]) * ux + (z - p[2]) * uz; side = (p[2] - z) * ux - (p[1] - x) * uz          # metres before the corner, and to the right
                if abs(x - p[1]) > 26 or abs(z - p[2]) > 26 or near(p[3], math.atan2(-ux, -uz)) > .6 or not 0 < back < 24 or not 1 < side < E[j]['w'] / 2 + 6 or E[j].get('o') and s < 0: continue
                v = math.hypot(back, side)
                if best is None or v < best[0]: best = v, j, s, l, back
            if not best: n['stop signs at a car park or an alley'] += 1; continue
            _, j, s, l, back = best
            if (j, s) in lit: continue
            here = [l.length - l.project(q) for q in bars if l.distance(q) < E[j]['w'] / 2]; here = [v for v in here if 2 < v < 25]; cross = [l.length - l.project(q) for i in wt.query(l) for g in [l.intersection(walks[i])] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Point']; cross = [v for v in cross if v < 25]
            got[j, s] = round(min(max(min(here) if here else max([back - .5, *(v + 2.2 for v in cross)]), 3), .6 * l.length), 1)
    for (j, s), v in sorted(got.items()): stop.append([j, s, v])
    ban = []
    for name, x, z, go in S['turns']:           # the only way on, from a street as it reaches the corner nearest to x, z
        k, j, s, l, ux, uz = min((a for a in arms if E[a[1]].get('n') == name), key=lambda a: math.dist((N[2 * a[0]], N[2 * a[0] + 1]), (x, z))); ways = []
        for i, t in adj[k]:
            if i == j or E[i].get('o') and t > 0: continue
            p = E[i]['p'] if t < 0 else [v for q in range(len(E[i]['p']) - 2, -1, -2) for v in E[i]['p'][q:q + 2]]; h = math.atan2(p[3] - p[1], p[2] - p[0]) - math.atan2(uz, ux); h = (h + math.pi) % (2 * math.pi) - math.pi; ways.append((i, 'S' if abs(h) < .7 else 'R' if h > 0 else 'L'))
        assert any(w == go for _, w in ways), (name, ways); ban += [[j, s, i] for i, w in ways if w != go]
    json.dump(dict(speed=speed, school=school, stop=stop, ban=ban), open(OUT + '/rules.json', 'w'), separators=(',', ':'))
    n.update({f'{v} mph': c for v, c in collections.Counter(speed[j] for j in ROAD).items()}); n['streets in school zones'] = len(school); n['approaches with a stop sign'] = len(stop); n['corners with one'] = len({E[j]['b' if s > 0 else 'a'] for j, s, _ in stop}); n['turns not allowed'] = len(ban)
    for q in n.items(): print('  ', *q)


if len(sys.argv) > 2 and sys.argv[1] == 'fetch': fetch(sys.argv[2])
else: main()
