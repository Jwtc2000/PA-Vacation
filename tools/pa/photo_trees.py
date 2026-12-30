"""Trees as the street photos and the lidar show them, area by area. tools/regions/pa-trees-<area>.json lists what differs from the map's own trees:
  gone  [x, z]                        a tree of the 2017 lidar that later photos look straight through: cut down since
  move  [x, z, x2, z2, height, kind, crown]   stands a few metres further on
  add   [x, z, height, kind, crown]   seen in photos from several sides, never in the map
  size  [x, z, height, crown]         the map took its heights from a smoothed picture of the lidar and lost the tops, a fifth to a third of most trees. These are the highest
                                      lidar returns inside each crown plus the growth since, or the height several photos agree on
Kinds are those of the chunks: 0 bare in winter, 1 conifer, 3 round evergreen. A new tree that would stand on a driveway, a road or in a wall goes to the nearest free ground, or is left out where there is none within 3 m.
Run from the repo root, `python3 tools/pa/photo_trees.py south`, after make_crowns.py, which would undo the widths, and before clear_walk_trees.py. Safe to repeat."""
import glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

near = lambda a, b: abs(a[0] - b[0]) < .02 and abs(a[1] - b[1]) < .02
key = lambda x, z: (round(x, 1), round(z, 1))
P = json.load(open(f'tools/regions/pa-trees-{sys.argv[1]}.json', encoding='utf8')); F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}
find = lambda rows: {key(r[0] + i / 20, r[1] + j / 20): r for r in rows for i in (-1, 0, 1) for j in (-1, 0, 1)}      # the same tree, however its place was rounded
gone, move, size = find(P['gone']), find(P['move']), find(P['size']); shape = lambda p: Polygon(list(zip(p[::2], p[1::2]))).buffer(0)
S = STRtree([shape(b['p']) for c in F.values() for b in c.get('b', []) if len(b['p']) > 5] + [shape(a['p']) for c in F.values() for a in c.get('a') or [] if a.get('dw')]
            + [LineString(list(zip(r['p'][::2], r['p'][1::2]))).buffer(r['w'] / 2) for c in F.values() for r in c.get('r', []) if len(r['p']) > 3 and r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc')])
n = dict(gone=0, moved=0, sized=0, added=0, blocked=0); new = []; free = lambda x, z: not len(S.query(Point(x, z), predicate='within'))
for f, c in F.items():
    t = c.get('t'); out = []
    if not t: continue
    for q in range(0, len(t), 5):
        a = t[q:q + 5]; k = key(*a[:2]); hit = lambda d: d.get(k) if k in d and near(d[k], a) else None
        if hit(gone): n['gone'] += 1; continue
        if m := hit(move):
            if free(m[2], m[3]): new.append(m[2:]); n['moved'] += 1
            continue
        if s := hit(size): n['sized'] += a[2] != s[2] or a[4] != s[3]; a[2], a[4] = s[2], s[3]
        out += a
    c['t'] = out
for x, z, *a in P['add']:
    x, z = next(((round(x + r * math.cos(w), 2), round(z + r * math.sin(w), 2)) for r in (0, .7, 1.4, 2.1, 2.8) for w in (0, 1.57, 3.14, 4.71, .79, 2.36, 3.93, 5.5) if free(x + r * math.cos(w), z + r * math.sin(w))), (x, z))      # the nearest free ground
    if free(x, z): new.append([x, z, *a]); n['added'] += 1
    else: n['blocked'] += 1
for a in new:
    f = f'public/data-pa/c/{math.floor(a[0] / 128)}_{math.floor(a[1] / 128)}.json'; t = F[f].setdefault('t', [])
    if not any(near(t[q:], a) for q in range(0, len(t), 5)): t += a
for f, c in F.items():
    s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
    if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s)
print(n)
