"""Stands the green transformer boxes of Port Angeles where the city has a transformer that is not up on a pole: `padbox` for a house or two,
`padbox3` for the larger three-phase ones by shops and schools. Run from the repository root after tools/place_city.py and tools/pa/make_drives.py;
safe to repeat. Needs data/raw-pa/city.json (REGION=pa python ../../tools/fetch_city.py, from data/raw-pa).   python tools/pa/make_boxes.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from make_carts import KINDS as LATER       # these are placed last, round everything else

OUT, CH, KINDS = 'public/data-pa/c', 128, ('padbox', 'padbox3'); FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))


def main():
    D = json.load(open('data/raw-pa/city.json')); C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}
    for c in C.values():
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in KINDS]
    poles = STRtree([Point(q['p']) for q in D['pole']]); V = list(C.values()); roads = [(LineString(pairs(r['p'])), r['w'] / 2, r['c'] in FOOT) for c in V for r in c.get('r', []) if len(r['p']) > 3]
    # how far from the middle of the box each thing must stay
    no = [l.buffer(w + (.5 if f else 1.1)) for l, w, f in roads] + [Polygon(pairs(b['p'])).buffer(1.1) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [Polygon(pairs(a['p'])).buffer(.7) for c in V for a in c.get('a', []) if a.get('dw') or a['k'] in 'HP']
    no += [Point(p[1], p[2]).buffer(1.) for c in V for p in c.get('p', []) if p[0] not in LATER] + [Point(t[i], t[i + 1]).buffer(1.) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(v[0], v[1]).buffer(3.2) for c in V for v in c.get('v', [])]
    T = STRtree(no); street = [l for l, _, f in roads if not f]; S = STRtree(street); done = []
    for q in sorted(D['transformer'], key=lambda q: q['p'][0]):
        x, z = q['p'][0]; p = Point(x, z)
        if q['t']['LifeCycleStatus'] != 'Active' or len(poles.query(p.buffer(1.5), predicate='intersects')): continue
        n['on the ground'] += 1; to = next((s for r in (0, .7, 1.4, 2.2, 3, 4) for a in range(1 if not r else 16) for s in [Point(x + r * math.cos(a * math.pi / 8), z + r * math.sin(a * math.pi / 8))] if not len(T.query(s, predicate='intersects')) and all(s.distance(d) > 2.5 for d in done if abs(d.x - s.x) < 3)), None)
        f = to and f'{OUT}/{math.floor(to.x / CH)}_{math.floor(to.y / CH)}.json'
        if to is None or f not in C: n['no room or off the map'] += 1; continue
        l = street[S.nearest(to)]; o = l.interpolate(l.project(to)); a, b = l.interpolate(max(l.project(to) - 1, 0)), l.interpolate(min(l.project(to) + 1, l.length)); u = (a.y - b.y, b.x - a.x)      # doors squarely to the street, wherever the nearest point of it lies
        if u[0] * (o.x - to.x) + u[1] * (o.y - to.y) < 0: u = (-u[0], -u[1])
        k = KINDS[q['t']['Phasing'] == '3']; done.append(to); C[f].setdefault('p', []).append([k, round(to.x, 2), round(to.y, 2), round(math.atan2(*u), 2)]); n[k] += 1
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
