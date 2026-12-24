"""Stands the street lights and parking lot lights that the city's own map leaves out (US 101, shopping centers, the hospital, motels), where street photos show them
(tools/regions/pa-lamps.json). A lamp by a street reaches over it; one in a lot faces away from the nearest street. Run from the repository root after make_mail.py and
before make_wires.py; safe to repeat.   python3 tools/pa/make_lamps.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from make_trailers import SIZE as BIG, shape

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))
KINDS, REACH = ('arclamp', 'arclamp2', 'lotlamp', 'lotlamp2', 'lotdisc', 'mastlamp'), 5.


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); D = json.load(open('tools/regions/pa-lamps.json', encoding='utf8'))['lamps']
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in KINDS]
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in seen]
    walks = STRtree([l.buffer(max(w, .5) + .1) for l, w, k in ways if k in FOOT]); streets = [(l, w) for l, w, k in ways if k not in FOOT and k != 'ser']; S = STRtree([l for l, _ in streets])
    hard = [l.buffer(w + .35) for l, w, k in ways if k not in FOOT] + [Polygon(pairs(b['p'])).buffer(.5) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [LineString(pairs(w['p'])).buffer(.3) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    hard += [shape(*p[:4], .4) if p[0] in BIG else Point(p[1], p[2]).buffer(.9) for c in V for p in c.get('p', [])] + [Point(t[i], t[i + 1]).buffer(.7) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)]
    hard += [LineString([(v[0] - math.sin(v[2]) * 1.6, v[1] - math.cos(v[2]) * 1.6), (v[0] + math.sin(v[2]) * 1.6, v[1] + math.cos(v[2]) * 1.6)]).buffer(1.25) for c in V for v in c.get('v', []) if len(v) > 2]
    hard += [Polygon(pairs(a['p'])).buffer(.25) for c in V for a in c.get('a', []) if a.get('dw') and len(a['p']) > 5] + [Point(e[0], e[1]).buffer(1.5) for c in V for b in c.get('b', []) for e in b.get('en', [])]; H = STRtree(hard)
    lit = [(p[1], p[2]) for c in V for p in c.get('p', []) if p[0] in ('streetlamp', 'polelamp', 'lamp')]; file = lambda x, z: f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
    ring = sorted((math.hypot(a, b), a, b) for a in [i * .3 for i in range(-17, 18)] for b in [i * .3 for i in range(-17, 18)] if math.hypot(a, b) <= REACH)
    for k, x, z in D:
        for _, a, b in ring:
            X, Z = x + a, z + b; p = Point(X, Z)
            if file(X, Z) in C and not len(H.query(p, predicate='within')) and not len(walks.query(p, predicate='within')) and all(math.dist((X, Z), q) > 6 for q in lit): break
        else: n['no room'] += 1; continue
        l, w = streets[int(S.nearest(p))]; s = l.project(p); o = l.interpolate(s); out = math.atan2(o.x - X, o.y - Z); yaw = out if k == 'arclamp' else out + math.pi / 2 if k in ('arclamp2', 'lotlamp2') else out + math.pi
        lit.append((X, Z)); C[file(X, Z)].setdefault('p', []).append([k, round(X, 2), round(Z, 2), round(math.atan2(math.sin(yaw), math.cos(yaw)), 2)]); n[k] += 1; n['far arc'] += k == 'arclamp' and o.distance(p) - w > 7
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
