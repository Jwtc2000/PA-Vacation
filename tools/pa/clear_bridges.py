"""Clears the bridges of Port Angeles. The tools that plant trees and brush keep them off the streets, but the map has no street where a bridge is, only
its deck: so firs in a ravine grew up through the roadway. This takes out every tree whose trunk or crown comes through a deck, and the brush that would.
What stays lower than the deck stays. It also sets the height of traffic on each bridge to its deck, and stands the street lights the city lists on a bridge at the deck's edge: they stood in the ravine under it.
Before that it makes Lauridsen Boulevard's bridge the single deck the aerial photo shows: the map had a roadway and two footbridges with gaps between.
It does the same for the two 8th Street bridges, from their published widths.
Run from the repo root after grade_roads.py, fill_woods.py, tree_kinds.py, read_brush.py and make_lamps.py; safe to repeat. Needs numpy."""
import collections, glob, json, math
import numpy as np

OUT = 'public/data-pa/'; FOOT = {'foo', 'pat', 'ste', 'ped', 'cyc'}; HIGH = 3      # over a ravine this deep a tree beside the bridge is a forest tree, not a street tree
M = json.load(open(OUT + 'world.json', encoding='utf8')); T = np.fromfile(OUT + 'terrain.bin', '<u2')[:M['w'] * M['h']].reshape(M['h'], M['w']) * M['hs'] + M['hmin']; n = collections.Counter()


def ground(x, z):
    """As Terrain.at() in src/world/types.ts."""
    c, r = min(max((x - M['x0']) / M['cell'] - .5, 0), M['w'] - 1.001), min(max((z - M['z0']) / M['cell'] - .5, 0), M['h'] - 1.001); i, j = int(c), int(r); a, b = c - i, r - j
    return float((T[j, i] * (1 - a) + T[j, i + 1] * a) * (1 - b) + (T[j + 1, i] * (1 - a) + T[j + 1, i + 1] * a) * b)


_w = json.load(open(OUT + 'wires.json', encoding='utf8'))['poles']; WIRED = set(zip(_w[::2], _w[1::2]))
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + 'c/*.json'))}; decks = []
save = lambda f, c: open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))

# Lauridsen Boulevard over Peabody Creek: 16 m of deck with a raised sidewalk down each side (gen.worker.ts makes those on any deck of 14 m or more). Its lines are the street's
# own on both banks: a lane and a bike lane each way. EAST and WEST are the ends of its middle line.
EAST, WEST, WIDE, WALK, LINES = (319.1, 1523.72), (268.15, 1512.96), 16, 6.8, [2, -3.7, 2, 3.7, 3, 0]
ax, az = (WEST[0] - EAST[0]) / math.dist(EAST, WEST), (WEST[1] - EAST[1]) / math.dist(EAST, WEST); near = lambda a, b, r=.1: math.dist(a, b) < r; ends = []
f = OUT + 'c/2_11.json'; road = next(d for d in F[f]['d'] if near((d['p'][0], d['p'][2]), EAST) and d['c'] == 'sec')
if road['w'] != WIDE:
    road.update(w=WIDE, lm=LINES); walks = [d for d in F[f]['d'] if d['c'] == 'foo' and all(min(math.dist((d['p'][i], d['p'][i + 2]), e) for e in (EAST, WEST)) < 11 for i in (0, -3))]; assert len(walks) == 2
    F[f]['d'] = [d for d in F[f]['d'] if d not in walks]; ends = [(d['p'][i], d['p'][i + 2]) for d in walks for i in (0, -3)]
    for g, c in F.items():          # the sidewalks on the banks lead to the bridge's own
        hit = g == f
        for r in c.get('r', []):
            p = r['p']
            for i in (0, len(p) - 2):
                if r['c'] != 'foo' or not any(near((p[i], p[i + 1]), e) for e in ends): continue
                e = min((EAST, WEST), key=lambda q: math.dist(q, p[i:i + 2])); s = 1 if (p[i] - e[0]) * -az + (p[i + 1] - e[1]) * ax > 0 else -1; p[i:i + 2] = [round(e[0] - az * s * WALK, 2), round(e[1] + ax * s * WALK, 2)]; hit = True; n['sidewalks joined'] += 1
        if hit: save(g, c)
# West 8th Street over Tumwater and Valley Creeks: 47 feet wide, with two 12-foot lanes, two 5-foot bicycle lanes and two 6.5-foot sidewalks (Peninsula Daily News,
# 24 February 2009). The map had a bare deck of 8.9 m. The laser caught a dip of over a metre just before one end: that end now runs straight down to its bank.
EIGHTH = (((-1396.11, 114.61), (-1606.45, -14.56)), ((-956.97, 384.59), (-1172.7, 249.5))); ACROSS, STEP_UP, RUN = 14.7, 6.15, 40
_k = json.load(open(OUT + 'walks.json', encoding='utf8')); _e = {v for e in _k['e'] for v in e[:2]}; corners = [(_k['n'][2 * v] / 10, _k['n'][2 * v + 1] / 10) for v in _e]
for f, c in F.items():
    for d in c.get('d', []):
        p = d['p']; e = [(p[0], p[2]), (p[-3], p[-1])]
        if d['c'] != 'ter' or d['w'] == ACROSS or not any(near(e[0], a) and near(e[1], b) for a, b in EIGHTH): continue
        d.update(w=ACROSS, lm=LINES); n['8th Street bridges'] += 1; q = np.array(p).reshape(-1, 3); s = np.hypot(q[:, 0] - q[0, 0], q[:, 2] - q[0, 2])
        for t in (s, s[-1] - s):
            i = np.argsort(t); t, y = t[i], q[i, 1]
            if np.abs(np.diff(y[t < RUN])).max() > .3: q[i, 1] = np.where(t < RUN, np.interp(t, [0, RUN], [y[0], np.interp(RUN, t, y)]), y).round(2)
        d['p'] = [float(v) for v in q.ravel()]; ux, uz = (e[1][0] - e[0][0]) / s[-1], (e[1][1] - e[0][1]) / s[-1]
        for (x, z), out in ((e[0], -1), (e[1], 1)):          # a short path from each of the bridge's sidewalks to the city's sidewalk on the bank
            for side in (1, -1):
                a = (round(x - uz * side * STEP_UP + ux * out * .3, 2), round(z + ux * side * STEP_UP + uz * out * .3, 2)); b = min((v for v in corners if ((v[0] - x) * -uz + (v[1] - z) * ux) * side > 0 and ((v[0] - x) * ux + (v[1] - z) * uz) * out > -1), key=lambda v: math.dist(a, v)); assert math.dist(a, b) < 12, (a, b)
                g = f"{OUT}c/{math.floor((a[0] + b[0]) / 256)}_{math.floor((a[1] + b[1]) / 256)}.json"; F[g].setdefault('r', []).append({'k': 'C', 'c': 'foo', 'w': 1.9, 'p': [*a, *b]}); save(g, F[g]); n['sidewalks joined'] += 1
        save(f, c)
# The Tumwater Truck Route's ramp over the highway (US 101, Lauridsen Boulevard's line to the west): one lane, but 8.2 m between its rails on the county's aerial photo
# of 2021-22, with a white line 1.2 m inside the east rail and a yellow one at the west rail. The map had 4.2 m, a lane and nothing more. The ramp on south of it is 7 m, not 5.5.
RAMP, RAMP_ON, RAMP_W, RAMP_ON_W, RAMP_LINES = ((-2381.46, 1285.4), (-2387.1, 1250.55)), ((-2387.1, 1250.55), (-2389.05, 1198.61)), 8.2, 7, [1, 2.9, 4, -3.5]
for f, c in F.items():
    hit = False
    for d in c.get('d', []):
        if d['c'] == 'pri' and d['w'] != RAMP_W and near((d['p'][0], d['p'][2]), RAMP[0], 1) and near((d['p'][-3], d['p'][-1]), RAMP[1], 1): d.update(w=RAMP_W, lm=RAMP_LINES); n['truck route ramp'] += 1; hit = True
    for r in c.get('r', []):
        if r['c'] == 'pri' and r['w'] < RAMP_ON_W and near(r['p'][:2], RAMP_ON[0], 1): r['w'] = RAMP_ON_W; n['truck route ramp'] += 1; hit = True
    if hit: save(f, c)
for c in F.values():
    for d in c.get('d', []):
        p = np.array(d['p'], float).reshape(-1, 3); m = d['w'] / 2 + 12; decks.append((d, p, p[:, 0].min() - m, p[:, 2].min() - m, p[:, 0].max() + m, p[:, 2].max() + m))


def over(x, z):
    """Every deck near a place: the deck, metres from its middle line, its height there, and the nearest point and direction of the line."""
    for d, p, x0, z0, x1, z1 in decks:
        if not (x0 < x < x1 and z0 < z < z1): continue
        a, v = p[:-1], np.diff(p, axis=0); l = np.maximum(np.hypot(v[:, 0], v[:, 2]), 1e-6); t = np.clip(((x - a[:, 0]) * v[:, 0] + (z - a[:, 2]) * v[:, 2]) / l ** 2, 0, 1); q = a + v * t[:, None]
        g = np.hypot(q[:, 0] - x, q[:, 2] - z); i = int(g.argmin()); yield d, float(g[i]), float(q[i, 1]), q[i], v[i] / l[i]


def through(x, z, h, k, r):
    g = ground(x, z)
    for d, off, y, _, _ in over(x, z):
        half, low = d['w'] / 2, y - (.5 if d['c'] in FOOT else 1.3)
        if g + h < low: continue
        if off < half + .8: return True                          # the trunk, and its top reaches the deck
        if y - g < HIGH: continue                                # a street tree beside a low bridge
        up = max(y - g, 0) / h; wide = max(r, h * (.13 if k == 1 else .2))      # how far the crown reaches at the height of the deck: conifers are cones
        if off < half + (wide * (1 - up) if k == 1 else wide * min(1, 2.2 * (1 - up))) * 1.1 + .2: return True
    return False


# Traffic's heights on the bridges: from before grade_roads.py set the decks to their banks, and up to 5 m out
N = json.load(open(OUT + 'nav.json', encoding='utf8')); was = json.dumps(N)
for e in N['car']['e']:
    p = e['p']
    if any(near(p[:2], a) and near(p[-2:], b) for a, b in ((EAST, WEST), *EIGHTH)): e['ln'] = 1.85          # in the lane, clear of the bike lane
    for (u, v), w in ((RAMP, RAMP_W), (RAMP_ON, RAMP_ON_W)):
        if near(p[:2], u, 1) and near(p[-2:], v, 1): e['w'] = w
    for i in range(len(e.get('y', []))):
        y = [h for d, off, h, _, _ in over(p[2 * i], p[2 * i + 1]) if d['c'] not in FOOT and off < 1]
        if y: h = round(min(y, key=lambda h: abs(h - e['y'][i])), 2); n['traffic heights set'] += h != e['y'][i]; e['y'][i] = h
if json.dumps(N) != was: open(OUT + 'nav.json', 'w', encoding='utf8', newline='').write(json.dumps(N, separators=(',', ':'), ensure_ascii=False))

for f, c in F.items():
    t = c.get('t', []); keep = [q for q in (t[i:i + 5] for i in range(0, len(t), 5)) if not through(*q)]; gone = len(t) // 5 - len(keep); n['trees taken out'] += gone
    if gone: c['t'] = [v for q in keep for v in q]
    lit = 0
    for p in c.get('p', []):
        if p[0] not in ('polelamp', 'streetlamp', 'arclamp') or (p[1], p[2]) in WIRED: continue      # a pole that carries wires does stand in the ravine
        for d, off, y, q, v in over(p[1], p[2]):
            half = d['w'] / 2; side = 1 if (p[1] - q[0]) * -v[2] + (p[2] - q[2]) * v[0] >= 0 else -1
            if d['c'] in FOOT and off < half + .2 and abs(y - ground(p[1], p[2])) < 1: e = half + .3; p[1:3] = [round(float(q[0] - v[2] * side * e), 2), round(float(q[2] + v[0] * side * e), 2)]; lit += 1; break      # it stood in the way at the end of a walkway
            if d['c'] in FOOT or off > half + 1.2 or y - ground(p[1], p[2]) < 1.5: continue
            e = half - .12       # on the parapet
            new = ['arclamp' if p[0] == 'arclamp' else 'streetlamp', round(float(q[0] - v[2] * side * e), 2), round(float(q[2] + v[0] * side * e), 2), p[3], p[4] if len(p) > 4 else '', round(y + .9, 2)]
            if new != p: p[:] = new; lit += 1
            break
    n['lights stood on a bridge'] += lit
    if gone or lit: save(f, c)

# brush.bin: rows of squares, packed as read_brush.py does
b = open(OUT + 'brush.bin', 'rb').read(); X0, Z0, W, H = (int(v) for v in np.frombuffer(b[:8], '<i2')); v = np.zeros(W * H, np.uint8); i, k = 8, 0
while i < len(b):
    h = b[i] >> 4
    if h: m = (b[i] & 15) + 1; v[k:k + m] = h
    else: m = ((b[i] & 15) << 8 | b[i + 1]) + 1; i += 1
    k += m; i += 1
assert k == W * H; v = v.reshape(H, W); near = set()
for d, p, *_ in decks:
    for a, e in zip(p[:-1], p[1:]):
        r = d['w'] / 2 + 2
        for j in range(int((min(a[2], e[2]) - r - Z0) // 2), int((max(a[2], e[2]) + r - Z0) // 2) + 1):
            for i in range(int((min(a[0], e[0]) - r - X0) // 2), int((max(a[0], e[0]) + r - X0) // 2) + 1):
                if 0 <= j < H and 0 <= i < W and v[j, i]: near.add((j, i))
for j, i in near:
    x, z = X0 + i * 2 + 1, Z0 + j * 2 + 1; h = v[j, i] * .25 * 2.1 + .5      # the tallest plants() in src/regions/pa/thicket.ts makes of it
    if any(off < d['w'] / 2 + 1.8 and ground(x, z) + h > y - (.5 if d['c'] in FOOT else 1.3) for d, off, y, _, _ in over(x, z)): v[j, i] = 0; n['squares of brush taken out'] += 1
if n['squares of brush taken out']:
    out = bytearray(); q = v.ravel(); cut = np.flatnonzero(np.diff(q)) + 1; at = np.concatenate([[0], cut]); run = np.diff(np.concatenate([at, [q.size]]))
    for h, r in zip(q[at].tolist(), run.tolist()):
        m = 16 if h else 4096
        while r > 0: c = min(r, m); r -= c; c -= 1; out += bytes((h << 4 | c,)) if h else bytes((c >> 8, c & 255))
    open(OUT + 'brush.bin', 'wb').write(b[:8] + bytes(out))
print(dict(n))
