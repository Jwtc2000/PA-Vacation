"""Stands every bus stop sign in a region's transit.json at the kerb. The feed gives a stop's place to a few metres, and some come out on the tarmac:
a sign in the middle of the bus lane at the transit center. A sign on or against a road, in a building or in the way of its own buses goes to the nearest
free spot beside the road, on the side the bus's doors open if there is one. The buses still wait at the same point. Sign and
lamp posts left standing on a drive or a car park aisle are moved off it too.
Run from the repository root after process.py and fetch_transit.py; safe to repeat.   REGION=pa REGION_ANY_DIR=1 python tools/clear_stops.py"""
import json, glob, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from region import R as REGION
O = REGION['out']; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); OUT, BUS = .7, 3.6   # metres from the tarmac, and from the middle of the path a bus drives (it keeps 1.7 m right of it and is 2.6 m wide)
roads, walls, props, files = [], [], [], {}
pairs = lambda p, n=2: [tuple(p[i:i + 2]) for i in range(0, len(p), n)]
for f in glob.glob(f'{O}/c/*.json'):
    c = files[f] = json.load(open(f, encoding='utf8'))
    roads += [LineString(pairs(r['p'])).buffer(r['w'] / 2, cap_style='flat') for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]; walls += [Polygon(pairs(b['p'])).buffer(0) for b in c.get('b', [])]; props += [Point(p[1], p[2]) for p in c.get('p', [])]
T = json.load(open(f'{O}/transit.json', encoding='utf8')); S = T['stops']; paths = [LineString(pairs(r['p'])) for q in T['routes'] for p in q['pats'] for r in p['runs'] if len(r['p']) > 3]
tr, tw, tp, tb = STRtree(roads), STRtree(walls), STRtree(props), STRtree(paths)


def gap(t, L, p, far=9.):
    k = t.query(p.buffer(far)); return min((L[i].distance(p) for i in k), default=far)


def free(p, out=OUT): return gap(tr, roads, p) >= out and gap(tb, paths, p) >= BUS and gap(tw, walls, p) >= .5 and gap(tp, props, p) >= .9


def right(p, at):
    """Is p on the right of the buses that stop at `at`? (x east, z south, so right of (dx, dz) is (-dz, dx))"""
    for i in tb.query(at.buffer(12)):
        l = paths[i]; s = l.project(at)
        if l.distance(at) > 12: continue
        a, b = l.interpolate(max(0, s - 3)), l.interpolate(min(l.length, s + 3)); c = l.interpolate(s)
        if (p.x - c.x) * -(b.y - a.y) + (p.y - c.y) * (b.x - a.x) > 0: return True
    return False


# sign and lamp posts that clear_streets.py leaves: it knows the streets, not every drive and car park aisle
for f, c in files.items():
    ch = 0
    for p in c.get('p', []):
        at = Point(p[1], p[2])
        if p[0] not in ('stop', 'signal', 'lamp', 'streetlamp') or gap(tr, roads, at, 1.) > 0: continue
        c_ = [(r, q) for r in (.5, .75, 1, 1.5, 2, 3, 4, 5) for a in range(0, 360, 10) for q in [Point(at.x + r * math.cos(math.radians(a)), at.y + r * math.sin(math.radians(a)))] if gap(tr, roads, q) >= .4 and gap(tw, walls, q) >= .5]
        if c_: p[1], p[2] = round(c_[0][1].x, 2), round(c_[0][1].y, 2); ch = 1; print(p[0], 'post moved', c_[0][0], 'm', p[1:3])
    if ch: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
n = 0; taken = []
for k, s in enumerate(S):
    at = Point(s[2], s[3])
    if gap(tr, roads, at) < .4 or gap(tw, walls, at) < .2 or gap(tb, paths, at) < 3:
        best = None
        for q in range(2, 61):
            r = q * .25
            for a in range(0, 360, 10):
                p = Point(at.x + r * math.cos(math.radians(a)), at.y + r * math.sin(math.radians(a)))
                if best and r >= best[0]: break
                if free(p) and all(p.distance(o) > 2 for o in taken):
                    cost = r + (0 if right(p, at) else 5)
                    if best is None or cost < best[0]: best = (cost, p, r)
        if best: s[2], s[3] = round(best[1].x, 1), round(best[1].y, 1); n += 1; print(k, s[1], 'moved', best[2], 'm')
        else: print(k, s[1], 'NO ROOM')
    taken.append(Point(s[2], s[3]))
json.dump(T, open(f'{O}/transit.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print(n, 'of', len(S), 'stop signs moved')
