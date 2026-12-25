"""Takes the trees off the pavement of Port Angeles. The tree lists come from lidar and from filling the woods, and neither knows where people walk:
trunks stood in the middle of sidewalks, on the Gateway's platform and in driveways. This takes out every tree and bush whose trunk is on a sidewalk
(walks.json, its own width plus a hand's breadth), on concrete (areas `C`) or on a driveway (areas `D`). Crossings need no look: no tree is in a street.
Run from the repo root after make_walks.py, grade_walks.py and anything that plants trees (fill_woods.py, tree_kinds.py, read_small_trees.py), before
clear_bridges.py; safe to repeat. tests/pa_walk_trees.test.ts says the same rule in the game's own words."""
import collections, glob, json, math

OUT = 'public/data-pa/'; EDGE = .1; G = 16
W = json.load(open(OUT + 'walks.json', encoding='utf8')); lines = collections.defaultdict(list); areas = collections.defaultdict(list)
for a, b, kind, wide, *mid in W['e']:
    if kind == 2: continue
    p = [v / 10 for v in [W['n'][a * 2], W['n'][a * 2 + 1], *(mid[0] if mid and mid[0] else []), W['n'][b * 2], W['n'][b * 2 + 1]]]
    for q in range(0, len(p) - 3, 2):
        s = (*p[q:q + 4], wide / 20 + EDGE)
        for i in range(int((min(s[0], s[2]) - 3) // G), int((max(s[0], s[2]) + 3) // G) + 1):
            for j in range(int((min(s[1], s[3]) - 3) // G), int((max(s[1], s[3]) + 3) // G) + 1): lines[i, j].append(s)
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + 'c/*.json'))}
for c in F.values():
    for a in c.get('a') or []:
        if a['k'] in 'CD':
            xs, zs = a['p'][::2], a['p'][1::2]
            for i in range(int(min(xs) // G), int(max(xs) // G) + 1):
                for j in range(int(min(zs) // G), int(max(zs) // G) + 1): areas[i, j].append(a['p'])


def inside(p, x, z):
    c = False; n = len(p) // 2
    for i in range(n):
        x1, z1, x2, z2 = p[2 * i], p[2 * i + 1], p[2 * ((i + 1) % n)], p[2 * ((i + 1) % n) + 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c


def paved(x, z):
    k = (int(x // G), int(z // G))
    for x1, z1, x2, z2, r in lines[k]:
        dx, dz = x2 - x1, z2 - z1; t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz or 1e-9)))
        if math.hypot(x - x1 - t * dx, z - z1 - t * dz) < r: return True
    return any(inside(p, x, z) for p in areas[k])


gone = 0
for f, c in F.items():
    t = c.get('t') or []; keep = [v for i in range(0, len(t), 5) if not paved(t[i], t[i + 1]) for v in t[i:i + 5]]
    if len(keep) != len(t):
        gone += (len(t) - len(keep)) // 5; c['t'] = keep; open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
print(f'{gone} trees taken off the pavement')
