"""Stands the low walls before front yards on the map: field stone, concrete, blocks, brick and timbers that hold up a lawn beside the sidewalk, where street photos show them.
tools/regions/pa-garden-walls-<area>.json, each seen in a photo, its line and heights from the 2017 lidar points: {"walls": [{"k": what it is made of, "p": [x, z, foot, top, ...]}, ...]}, the high side to the right.
They go into `rw` of world.json with 16 added to their first number; src/regions/pa/retaining.ts draws them and holds the ground level beside them.
A wall is moved back off a sidewalk that runs along it, and opens for driveways, front paths and garden steps. One with `free` stands on level ground, that many metres high, and becomes a plain wall of the map (`w`, marked `gw`). Fences on top of one stand behind its edge; walls the map had in the same place go.
Run from the repository root after make_retaining.py (which takes them away), make_fences.py and make_garden_steps.py, before make_yard.py, make_wires.py and tools/skate/make_rails.py; safe to repeat.   python3 tools/pa/garden_walls.py"""
import collections, glob, json, math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

OUT = 'public/data-pa/'; KINDS = ('concrete', 'stone', 'brick', 'block', 'timber'); FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); LOW, LEAST, THICK = 16, 1.5, .42
line = lambda p: LineString(list(zip(p[::2], p[1::2])))


def main():
    M = json.load(open(OUT + 'world.json', encoding='utf8')); G = np.fromfile(OUT + 'terrain.bin', '<u2')[:M['w'] * M['h']].reshape(M['h'], M['w']) * M['hs'] + M['hmin']; n = collections.Counter()
    def ground(x, z): a, c = (x - M['x0']) / M['cell'], (z - M['z0']) / M['cell']; i, j = int(a), int(c); p, q = a - i, c - j; return float((G[j, i] * (1 - p) + G[j, i + 1] * p) * (1 - q) + (G[j + 1, i] * (1 - p) + G[j + 1, i + 1] * p) * q)
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + 'c/*.json'))}; was = {f: json.dumps(c) for f, c in C.items()}; walk, street, house, gap = [], [], [], []
    for c in C.values():
        for r in c.get('r', []):
            if len(r['p']) > 3 and not r.get('x'): (walk if r['c'] in FOOT else street).append(line(r['p']).buffer(r['w'] / 2, cap_style='flat'))
        for a in c.get('a', []):
            if a['k'] in 'CDAP' and len(a['p']) > 5 and not a.get('gs'): walk.append(Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(0))
        for b in c.get('b', []):
            if len(b['p']) > 5: house.append(Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(.25))
            own = any(q[8] == b['i'] for q in c.get('gs', []))
            for e in b.get('en', []):
                if e[4] and not own: gap.append(LineString([(e[0], e[1]), (e[0] + e[2] * 14, e[1] + e[3] * 14)]).buffer(.75, cap_style='flat'))      # the front path
        for q in c.get('gs', []): gap.append(LineString([(q[0] - q[2] * .8, q[1] - q[3] * .8), (q[0] + q[2] * (q[4] + 1.2), q[1] + q[3] * (q[4] + 1.2))]).buffer(q[5] / 2 + .2, cap_style='flat'))
    hard = walk + street; TH, TB, TG = STRtree(hard), STRtree(house), STRtree(gap); walls = [w for w in M.get('rw', []) if w[0] < LOW]; big = STRtree([line([v for i in range(1, len(w), 4) for v in w[i:i + 2]]) for w in walls] or [Point(9e9, 0)]); mine, loose = [], []
    for f in sorted(glob.glob('tools/regions/pa-garden-walls-*.json')):
        for w in json.load(open(f, encoding='utf8'))['walls']:
            p = np.array(w['p']).reshape(-1, 4); xy = p[:, :2]; d = xy[-1] - xy[0]; d /= np.hypot(*d); right = np.array([-d[1], d[0]]); s = (xy - xy[0]) @ d; full = s[-1]; best = None
            for back in np.r_[0, np.arange(.1, 1.75, .1), -.1, -.2, -.3]:      # its foot beside the sidewalk, not on it
                l = LineString([xy[0] + right * (back - .12), xy[-1] + right * (back - .12)]); on = sum(hard[k].intersection(l).length for k in TH.query(l, predicate='intersects')) / l.length
                if best is None or on + abs(back) * .05 < best[0] - .02: best = on + abs(back) * .05, back
            at = xy[0] + right * best[1]; n['moved back'] += best[1] > .15; l = LineString([at, at + d * full]); band = LineString([at + right * .1, at + right * .1 + d * full]).buffer(.3, cap_style='flat')
            if len(q := big.query(l.buffer(1.5), predicate='intersects')): n['the lidar survey had it'] += 1; continue
            cut = [hard[k].buffer(.1) for k in TH.query(band, predicate='intersects')] + [house[k] for k in TB.query(band, predicate='intersects')] + [gap[k] for k in TG.query(band, predicate='intersects')]; left = l.difference(unary_union(cut)) if cut else l
            for g in getattr(left, 'geoms', [left]):
                if g.length < LEAST: n['bits dropped'] += 1; continue
                a, b = sorted((l.project(Point(g.coords[0])), l.project(Point(g.coords[-1])))); K = max(1, round((b - a) / 2.5)); o, high = [], []
                for v in np.linspace(a, b, K + 1):
                    x, z = at + d * v; lo, hi = (float(np.interp(v, s, p[:, k])) for k in (2, 3)); y = ground(*(at + d * v - right * 1.1)); h = hi - lo; lo = y if abs(y - lo) < .6 else lo; h = max(.32, h); o += [round(float(x), 2), round(float(z), 2), round(lo, 2), round(lo + h, 2)]; high.append(h)
                if w.get('free'):
                    m = at + d * (a + b) / 2; loose.append((m, dict(k='wall', h=w['free'], p=[round(float(v), 2) for q in (at + d * a, at + d * b) for v in q], gw=1, **({'t': {'stone': 2, 'brick': 1}[w['k']]} if w['k'] in ('stone', 'brick') else {})))); n['on level ground'] += 1; continue
                walls.append([LOW + 2 * KINDS.index(w['k']), *o]); mine.append((LineString([at + d * a, at + d * b]), right)); n['walls'] += 1; n['metres'] += b - a; n[w['k']] += 1
    M['rw'] = walls; T = STRtree([l for l, _ in mine])
    for c in C.values():
        new = []
        for w in c.get('w', []):
            if w.get('gw'): continue
            q = line(w['p']) if len(w['p']) > 3 else None
            if q is None or not len(k := T.query(q.buffer(.8), predicate='intersects')): new.append(w); continue
            if w['k'] == 'wall' and q.intersection(unary_union([mine[i][0].buffer(1.6) for i in k])).length > .4 * q.length: n['walls it had'] += 1; continue
            p = []
            for x, z in zip(w['p'][::2], w['p'][1::2]):
                for i in k:
                    l, right = mine[i]; a = np.array(l.coords[0]); s = (np.array([x, z]) - a) @ right; e = l.project(Point(x, z))
                    if -.8 < s < .36 and l.distance(Point(x, z)) < .82: x, z = x + right[0] * (.36 - s), z + right[1] * (.36 - s); n['fence posts set behind the edge'] += 1; break
                p += [round(float(x), 2), round(float(z), 2)]
            new.append(dict(w, p=p))
        if 'w' in c: c['w'] = new
    old = STRtree([line(w['p']) for c in C.values() for w in c.get('w', []) if w['k'] == 'wall' and len(w['p']) > 3])
    for m, w in loose:
        f = f'{OUT}c/{math.floor(m[0] / 128)}_{math.floor(m[1] / 128)}.json'
        if len(old.query(line(w['p']).buffer(1.5), predicate='intersects')): n['a wall is there'] += 1; continue
        C[f].setdefault('w', []).append(w)
    n['metres'] = round(n['metres']); open(OUT + 'world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():
        if json.dumps(c) != was[f]: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print(dict(n))


if __name__ == '__main__': main()
