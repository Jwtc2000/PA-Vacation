"""Puts the curb ramps and traffic islands of Port Angeles on the map, from the city's own lines (data/raw-pa/city.json).
A sidewalk whose line runs out to the kerb has a ramp there. Writes in the chunks: `cr` [x, z, the way to the street, 1 with a yellow pad] and `ti` the outline of each island.
Pads go in where a main street is near; which corners really have one is a guess. Cars on the streets with an island keep clear of it (`ln` in nav.json).
Run from the repository root after paint_lanes.py; safe to repeat.   python tools/pa/make_ramps.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

OUT, CH = 'public/data-pa', 128; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); MAIN = ('pri', 'sec', 'ter'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))


def beside(e, o):
    """Puts the lane by the kerb o metres right of the middle and leaves out the lanes that no longer fit next to it (as in paint_lanes.py)."""
    e['ln'] = o
    for q in ('lf',) if e.get('o') else ('lf', 'lb'): e[q] = [v for v in e.get(q, []) if v < o - 2.6] + [o]


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; V = list(C.values()); D = json.load(open('data/raw-pa/city.json', encoding='utf8')); nav = json.load(open(OUT + '/nav.json', encoding='utf8'))
    for c in V: c.pop('cr', None); c.pop('ti', None)
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); R = [r for r in seen if r['c'] not in FOOT + ('ser',)]; L = [LineString(pairs(r['p'])) for r in R]; T = STRtree(L)
    lane = [LineString(pairs(r['p'])).buffer(r['w'] / 2) for r in seen if r['c'] == 'ser']; LT = STRtree(lane); drive = [Polygon(pairs(a['p'])) for c in V for a in c.get('a', []) if a.get('dw')]; DT = STRtree(drive); walls = [Polygon(pairs(b['p'])) for c in V for b in c.get('b', []) if len(b['p']) > 5]; WT = STRtree(walls)
    E = [LineString(e['p']) for e in D['edge'] if e['t']['Type'] == 'Street' and len(e['p']) > 1]; ET = STRtree(E); put = collections.defaultdict(list); put_all = []; file = lambda x, z: f'{OUT}/c/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
    for w in D['walk']:
        for q in (w['p'][0], w['p'][-1]):
            p = Point(q); k = ET.query(p.buffer(.8), predicate='intersects')
            if not len(k): continue
            best = min(((abs(L[i].distance(p) - R[i]['w'] / 2), i) for i in T.query(p.buffer(14))), default=None)
            if best is None or best[0] > 2.5: n['no street edge near'] += 1; continue
            i = best[1]; o = L[i].interpolate(L[i].project(p)); d = o.distance(p)
            if d < .5: continue
            vx, vz = (o.x - p.x) / d, (o.y - p.y) / d; g = R[i]['w'] / 2 + .08; x, z = o.x - vx * g, o.y - vz * g; s = Point(x - vx * .45, z - vz * .45)      # on the game's kerb, and the middle of the pad behind it
            if any(L[j].distance(s) < R[j]['w'] / 2 + .25 for j in T.query(s.buffer(12))): n['inside a junction'] += 1; continue
            if len(LT.query(s.buffer(.7), predicate='intersects')) or len(DT.query(s.buffer(.8), predicate='intersects')) or len(WT.query(s.buffer(.7), predicate='intersects')): n['in a driveway or wall'] += 1; continue
            if any(math.dist((x, z), t) < 1.9 for t in put_all): n['same ramp twice'] += 1; continue
            if file(x, z) not in C: continue
            pad = any(R[j]['c'] in MAIN and L[j].distance(s) < R[j]['w'] / 2 + 9 for j in T.query(s.buffer(22))); put_all.append((x, z)); put[file(x, z)].append([round(x, 2), round(z, 2), round(math.atan2(vx, vz), 2), int(pad)]); n['ramps with a pad' if pad else 'plain ramps'] += 1
    for f, v in put.items(): C[f]['cr'] = sorted(v)
    G = []
    for e in D['edge']:
        p = e['p']
        if e['t']['Type'] != 'Street' or len(p) < 4 or math.dist(p[0], p[-1]) > 1: continue
        g = Polygon(p).buffer(0)
        if g.geom_type != 'Polygon' or not 4 < g.area < 130: continue
        on = [L[j].buffer(R[j]['w'] / 2) for j in T.query(g.buffer(9))]
        if not any(o.contains(g) for o in on) and (g.area < 80 or unary_union(on).intersection(g).area < .85 * g.area): continue      # within one street, or a larger one where streets fork
        g = g.simplify(.05); c = g.centroid; f = file(c.x, c.y); G.append(g); C[f].setdefault('ti', []).append([round(v, 2) for q in list(g.exterior.coords)[:-1] for v in q]); n['islands'] += 1
    for e in nav['car']['e']:      # cars pass an island on their own side
        l = LineString(pairs(e['p'])); own = [g for g in G if l.buffer(e['w'] / 2).intersects(g) and l.distance(g) < .5]
        side = min((l.distance(g) for g in G), default=99)      # a one-way street that runs along an island: its cars stay nearer its own middle
        if e.get('o') and e['c'] != 'ser' and side > 1.4 and side - 1.4 < e.get('ln', e['w'] / 4): beside(e, round(side - 1.4, 2)); n['one-way streets beside an island'] += 1; print('   ', e.get('n'), 'island', round(side, 1), 'm off, cars at', e['ln'])
        if not own or e['c'] == 'ser' or e['l'] > 260: continue
        far = max((l.distance(Point(q)) for g in own for q in g.intersection(l.buffer(6, cap_style='flat')).convex_hull.exterior.coords), default=0); want = round(min(far + 1.25, e['w'] / 2 - 1.1), 2)
        if far and want > e.get('ln', 0): beside(e, want); n['streets where cars keep clear of an island'] += 1; print('   ', e.get('n'), 'width', e['w'], 'island reaches', round(far, 1), 'cars at', want, 'length', e['l'])
    for f, c in [*C.items(), (OUT + '/nav.json', nav)]:
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['files written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
