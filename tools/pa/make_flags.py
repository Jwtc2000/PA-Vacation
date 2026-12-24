"""Hangs the banners of Port Angeles on their lamp posts and stands the feather flags in front of shops, where street photos show them (tools/regions/pa-flags.json).
Writes public/data-pa/flags.json for src/regions/pa/flags.ts:  lamps [x, z, turn, picture]  feathers [x, z, turn, words]
Run from the repository root after make_shopsigns.py; safe to repeat.   python tools/pa/make_flags.py"""
import glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

OUT = 'public/data-pa'; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); pairs = lambda p: list(zip(p[::2], p[1::2]))


def main():
    V = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))]; S = json.load(open('tools/regions/pa-flags.json', encoding='utf8')); posts = [p for c in V for p in c.get('p', []) if p[0] in ('streetlamp', 'polelamp')]; used = set(); lamps, feathers = [], []
    for x, z, pic in S['lamps']:
        near = min((p for p in posts if (p[1], p[2]) not in used), key=lambda p: math.dist(p[1:3], (x, z)))
        if math.dist(near[1:3], (x, z)) > 16: print('no lamp post near', x, z); continue
        used.add((near[1], near[2])); lamps.append([near[1], near[2], near[3], pic])
    ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for c in V for r in c.get('r', []) if len(r['p']) > 3]; big = [l for l, _, k in ways if k not in FOOT + ('ser', 'all', 'trk')]; BT = STRtree(big)
    no = [l.buffer(w + (.2 if k in FOOT else 1.6)) for l, w, k in ways] + [Polygon(pairs(b['p'])).buffer(.5) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [Point(p[1], p[2]).buffer(.9) for c in V for p in c.get('p', [])] + [Point(v[0], v[1]).buffer(2.5) for c in V for v in c.get('v', [])] + [Point(t[i], t[i + 1]).buffer(1) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)]; NT = STRtree(no)
    for x, z, say in S['feathers']:
        spots = sorted((math.hypot(i, j), i, j) for i in [q * .5 for q in range(-24, 25)] for j in [q * .5 for q in range(-24, 25)])
        at = next((Point(x + i, z + j) for _, i, j in spots if not len(NT.query(Point(x + i, z + j), predicate='within')) and all(math.dist((x + i, z + j), f[:2]) > 3 for f in feathers)), None)
        if at is None: print('no room', x, z, say); continue
        l = big[int(BT.nearest(at))]; s = l.project(at); a, b = l.interpolate(max(s - 1, 0)), l.interpolate(min(s + 1, l.length)); feathers.append([round(at.x, 2), round(at.y, 2), round(math.atan2(b.x - a.x, b.y - a.y), 2), say])      # it shows its flat side to the traffic
    open(OUT + '/flags.json', 'w', encoding='utf8').write(json.dumps({'lamps': lamps, 'feathers': feathers}, separators=(',', ':'))); print(len(lamps), 'banners,', len(feathers), 'feather flags')


if __name__ == '__main__': main()
