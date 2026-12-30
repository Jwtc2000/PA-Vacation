"""Gives the houses of Port Angeles what their fronts have in the street photos: porches under the main roof, little roofs over the front door, upstairs decks and shutters.
tools/regions/pa-porches.json holds what was read by eye from straightened photos (Mapillary contributors, CC BY-SA 4.0) and which houses were looked at. The kinds of entry: P a porch under the main roof, F one that
stands out under a roof of its own (as in BData.pf), Q a piece of the outline that is all porch, W a wall that stands farther back than the outline has it, H a roof over the door, J a front that stands
out, D a deck, S shutters. The others draw from the shares seen there,
always the same ones. Front doors move to where the photos show them. Run from the repository root after make_dormers.py; safe to repeat. With names, only the buildings in tools/regions/openings/<area>.json.   python tools/pa/make_porches.py [area ...]"""
import collections, glob, json, math, random, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

PORCH, HOOD, SHUTTERS, DECK = .12, .16, .05, .02      # shares among houses in no photo


def wall(b, e):
    p = list(zip(b['p'][::2], b['p'][1::2])); a, c = p[e], p[(e + 1) % len(p)]; L = math.dist(a, c); ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
    s = 1 if sum(p[k][0] * p[(k + 1) % len(p)][1] - p[(k + 1) % len(p)][0] * p[k][1] for k in range(len(p))) > 0 else -1
    return a, ux, uz, uz * s, -ux * s, L


def deep(b, e, at, most=12):
    """How far it is from a place on a wall straight in to the far side of the house."""
    a, ux, uz, nx, nz, L = wall(b, e); x, z = a[0] + ux * at - nx * .05, a[1] + uz * at - nz * .05; best = most; p = list(zip(b['p'][::2], b['p'][1::2]))
    for q, r in zip(p, p[1:] + p[:1]):
        dx, dz = r[0] - q[0], r[1] - q[1]; k = -nx * dz + nz * dx
        if abs(k) < 1e-6: continue
        t = ((q[0] - x) * dz - (q[1] - z) * dx) / k; u = ((q[0] - x) * -nz + (q[1] - z) * nx) / k
        if t > .2 and 0 <= u <= 1: best = min(best, t)
    return best


def door(b, e, at):
    a, ux, uz, nx, nz, L = wall(b, e); at = min(L - .7, max(.7, at)); b['en'] = [[round(a[0] + ux * at, 3), round(a[1] + uz * at, 3), round(nx, 3), round(nz, 3), 1]] + [q for q in b.get('en', []) if not q[4]]


def porch(b, e, s0, s1, style):
    """One storey-high opening in the wall, set back into the house. None where the house is too small."""
    L = wall(b, e)[5]; p = b['p']; n = len(p) // 2; near = [wall(b, k)[5] for k in ((e - 1) % n, (e + 1) % n)]; s0 = max(s0, .3) if near[0] < 1.1 else 0 if s0 < .5 else s0; s1 = min(s1, L - .3) if near[1] < 1.1 else L if s1 > L - .5 else s1
    if b.get('h') or s1 - s0 < 1.5: return None
    d = min(deep(b, e, s0 + (s1 - s0) * k) for k in (.05, .5, .95)); depth = round(min(2.1 if s1 - s0 > 3 else 1.6, d - 3.2), 2)
    for l in [near[0]] * (s0 == 0) + [near[1]] * (s1 == L):      # as deep as the part of the house that stands out there
        if l < depth + .6: depth = math.floor(l * 100) / 100
    return None if depth < 1.1 else [e, round(s0, 2), round(s1, 2), depth, style]


def juts(b):
    """Short pieces that stand out from the house: (edge, how wide, how deep). On the street side they are nearly always the covered way in: 8 of 10 in the photos, the others bay windows and sun rooms."""
    p = list(zip(b['p'][::2], b['p'][1::2])); m = len(p); s = 1 if sum(p[k][0] * p[(k + 1) % m][1] - p[(k + 1) % m][0] * p[k][1] for k in range(m)) > 0 else -1
    def turn(i): a, o, c = p[(i - 1) % m], p[i % m], p[(i + 1) % m]; return s * ((o[0] - a[0]) * (c[1] - o[1]) - (o[1] - a[1]) * (c[0] - o[0])) / ((math.dist(a, o) * math.dist(o, c)) or 1)
    for e in range(m if m >= 8 and not b.get('h') else 0):
        W, d = math.dist(p[e], p[(e + 1) % m]), min(math.dist(p[e - 1], p[e]), math.dist(p[(e + 1) % m], p[(e + 2) % m]))
        if turn(e) > .95 and turn(e + 1) > .95 and turn(e - 1) < -.9 and turn(e + 2) < -.9 and 1.7 <= W <= 5.5 and .75 <= d <= 2.8: yield e, W, math.floor(d * 100) / 100


def ahead(x, z, nx, nz, streets, walls):
    """How far it is straight out to a street, None when there is none within 45 m or a building stands before it."""
    q = LineString([(x + nx * .3, z + nz * .3), (x + nx * 45, z + nz * 45)]); o = Point(x, z)
    d = min((streets[0].geometries[j].distance(o) for j in streets[0].query(q, predicate='intersects')), default=None)
    if d is None: return None
    q = LineString([(x + nx * .3, z + nz * .3), (x + nx * d, z + nz * d)]); return None if len(walls.query(q, predicate='intersects')) > 0 else d


def high(b, e, W):
    """Whether a piece that stands out is part of a wing taller than the rest of the house."""
    a, ux, uz, nx, nz, _ = wall(b, e); x, z = a[0] + ux * W / 2 - nx * .3, a[1] + uz * W / 2 - nz * .3
    return any(len(r) > 7 and r[7] > b['e'] + .25 and abs((x - r[0]) * math.cos(r[4]) + (z - r[1]) * math.sin(r[4])) < r[2] / 2 + .05 and abs(-(x - r[0]) * math.sin(r[4]) + (z - r[1]) * math.cos(r[4])) < r[3] / 2 + .05 for r in b['r'].get('r', []))


def gable(b, e, W, d, seen=False):
    """A little gabled roof over a piece that stands out, running back into the main one: a wing as in BData.r. None on a flat roof, or where the piece has a roof of its own. One seen in a photo also stands on a slope that comes down over the piece."""
    if b['r']['t'] != 'g': return None
    a, ux, uz, nx, nz, _ = wall(b, e); mx, mz = a[0] + ux * W / 2, a[1] + uz * W / 2
    def over(x, z):
        for r in b['r']['r']:
            c, s = math.cos(r[4]), math.sin(r[4]); u, v = (x - r[0]) * c + (z - r[1]) * s, -(x - r[0]) * s + (z - r[1]) * c
            if abs(u) < r[2] / 2 + .05 and abs(v) < r[3] / 2 + .05: return r, abs(nx * c + nz * s)
    if (q := over(mx - nx * .3, mz - nz * .3)) and (not seen or q[1] > .7 and q[0][6] != 1): return None
    out = .4 if q else 0      # its face hides the eave of that slope
    if q: d = 0
    if q and any(b['r']['r'][k[0]] is q[0] and abs((mx - q[0][0]) * math.cos(q[0][4]) + (mz - q[0][1]) * math.sin(q[0][4]) - k[2]) < W / 2 for k in b.get('dm', [])): return None      # there is a dormer over it already
    q = q or over(mx - nx * (d + .4), mz - nz * (d + .4))
    if not q: return None
    r, along = q; eave = r[7] if len(r) > 7 else b['e']; high = r[5] - eave; rise = min(W * .24, high * .75)
    if rise < .25: return None
    back = .4 if along > .7 and r[6] != 1 else min(rise / (2 * high / r[3]) + .5, r[3] / 2); deep_ = d + back + out          # under a gable, or up the slope until the main roof covers it
    return [round(mx - nx * (deep_ / 2 - out), 2), round(mz - nz * (deep_ / 2 - out), 2), round(deep_, 2), round(W, 2), round(math.atan2(nz, nx), 3), round(eave + rise, 2), 0] + ([r[7]] if len(r) > 7 else [])


def back(b, e, d, x0, z0, x1, z1):
    """The outline from the air takes in the roof of the porch: the wall behind it stands d metres farther back, with the ends of the roof over it. Does nothing where that is done already."""
    p = b['p']; m = len(p) // 2; f = (e + 1) % m
    if max(abs(v - w) for v, w in zip(p[2 * e:2 * e + 2] + p[2 * f:2 * f + 2], (x0, z0, x1, z1))) > .03: return False
    a, ux, uz, nx, nz, L = wall(b, e); at = lambda x, z: ((x - a[0]) * ux + (z - a[1]) * uz, (x - a[0]) * nx + (z - a[1]) * nz)
    for q in b.get('en', []):
        s, o = at(q[0], q[1])
        if abs(o) < .4 and -.1 < s < L + .1 and q[2] * nx + q[3] * nz > .9: q[0], q[1] = round(q[0] - nx * d, 3), round(q[1] - nz * d, 3)
    for k, r in enumerate(b['r'].get('r', [])):
        c, s = math.cos(r[4]), math.sin(r[4]); end = abs(nx * c + nz * s) > .7; half, side = (r[2], r[3]) if end else (r[3], r[2]); mid, out = at(r[0], r[1])
        if abs(out + half / 2) > .9 or min(mid + side / 2, L) - max(mid - side / 2, 0) < .5 * side: continue
        was = half; half = round(half - d, 2); r[2 if end else 3] = half; r[0], r[1] = round(r[0] - nx * d / 2, 2), round(r[1] - nz * d / 2, 2)
        for q in b.get('dm', []):
            if q[0] != k: continue
            if end: q[2] = round(q[2] + (d / 2 if nx * c + nz * s > 0 else -d / 2), 2)
            else: q[4] = round(min(q[4], half / 2), 2)
    for k in (e, f): p[2 * k], p[2 * k + 1] = round(p[2 * k] - nx * d, 2), round(p[2 * k + 1] - nz * d, 2)
    return True


def main():
    D = json.load(open('tools/regions/pa-porches.json', encoding='utf8')); R = collections.defaultdict(list); n = collections.Counter(); seen = set(D['seen']); only = {int(k.split(':')[0]) for a in sys.argv[1:] for k in json.load(open(f'tools/regions/openings/{a}.json', encoding='utf8'))['walls']}
    for q in D['found']: R[q[0]].append(q[1:])
    only |= {q[0] for q in D['found'] if q[1] in 'FQW'} if only else set()
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; pairs = lambda p: list(zip(p[::2], p[1::2])); every = {b['i']: b for c in C.values() for b in c.get('b', [])}
    streets = [STRtree([LineString(q) for q in {tuple(pairs(r['p'])) for c in C.values() for r in c.get('r', []) if r['c'] in ('res', 'ter', 'sec', 'pri', 'unc', 'liv')}])]; walls = STRtree([Polygon(pairs(b['p'])) for b in every.values() if len(b['p']) > 5])
    for f, c in C.items():
        had = False
        for b in c.get('b', []):
            if b['s'] != 'house' and not any(q[0] == 'Q' for q in R.get(b['i'], [])) or b.get('bg') or b.get('mo') or only and b['i'] not in only: continue
            had = True
            for k in ('po', 'pf', 'hd', 'dk', 'sh'): b.pop(k, None)
            if (g := b.pop('jr', None)) and b['r'].get('r') and b['r']['r'][-1] == g: b['r']['r'].pop()
            L = R.get(b['i'], []); real = b['i'] in seen
            if not real and b.get('en'):
                r = random.Random(b['i'] * 7919); x, z, *_ = next((q for q in b['en'] if q[4]), b['en'][0]); m = len(b['p']) // 2; at = lambda e: (lambda w: (x - w[0][0]) * w[1] + (z - w[0][1]) * w[2])(wall(b, e))
                e = next((e for e in range(m) if wall(b, e)[5] > 4 and abs((x - wall(b, e)[0][0]) * wall(b, e)[2] - (z - wall(b, e)[0][1]) * wall(b, e)[1]) < .4 and -.1 < at(e) < wall(b, e)[5] + .1), None); u, v, w = r.random(), r.random(), r.random()
                if e is not None:
                    W, s = wall(b, e)[5], at(e)
                    if u < PORCH and 5.5 < W < 17:
                        wide = min(W, r.choice([2.6, 3.2, 4, 5, W])); s0 = min(W - wide, max(0, s - wide / 2)); L = [['P', e, s0, s0 + wide, r.choice([0, 0, 0, 2, 2, 1])]]
                    elif u < PORCH + HOOD: L = [['H', e, s, r.choice([1, 2])]]
                    if v < SHUTTERS: L = L + [['S', r.choice([0, 0, 1, 2, 3, 4, 5])]]
                    if w < DECK and b['e'] > 4.6 and not any(q[0] == 'P' for q in L): L = L + [['D', e, W * .1, min(W * .9, W * .1 + 6), r.choice([0, 0, 1, 2])]]
            if not real or any(q[0] == 'J' for q in L):          # the way in is where the front stands out
                J = next((q[1] for q in L if q[0] == 'J'), None); best = None
                for e, W, d in juts(b):
                    if e != J and high(b, e, W): continue
                    a, ux, uz, nx, nz, _ = wall(b, e); out = 0 if e == J else ahead(a[0] + ux * W / 2, a[1] + uz * W / 2, nx, nz, streets, walls)
                    if out is not None and (best is None or out < best[0]): best = (out, e, W, d)
                if best:
                    _, e, W, d = best; L = [q for q in L if q[0] == 'S']; g = gable(b, e, W, d); b['po'] = [e, 0, round(wall(b, e)[5], 2), d, 0 if W > 2.4 else 2]; door(b, e, W / 2); n['porches where the front stands out'] += 1
                    if g: b['jr'] = g; b['r']['r'].append(list(g)); n['with a gable'] += 1
            for q in sorted(L, key=lambda q: q[0] != 'W'):
                if q[0] == 'S': b['sh'] = q[1]
                elif q[0] == 'W': n['walls behind a porch set back'] += back(b, *q[1:]); continue
                elif q[0] == 'F':
                    a, ux, uz, nx, nz, _ = wall(b, q[1]); b.setdefault('pf', []).append(q[1:]); s = next((s for x, z, u, v, _ in b.get('en', []) for s in [(x - a[0]) * ux + (z - a[1]) * uz] if abs((x - a[0]) * nx + (z - a[1]) * nz) < .4 and q[2] + .3 < s < q[3] - .3), None)
                    if s is None and q[5] != 5: door(b, q[1], (q[2] + q[3]) / 2)
                elif q[0] == 'Q':      # a piece of the outline that is all porch
                    b['po'] = q[1:6]; door(b, q[1], (q[2] + q[3]) / 2); g = gable(b, q[1], wall(b, q[1])[5], q[4], True) if q[6] else None
                    if g: b['jr'] = g; b['r']['r'].append(list(g)); n['with a gable'] += 1
                elif q[0] == 'H': b['hd'] = q[3]; door(b, q[1], q[2])
                elif q[0] == 'J': continue
                elif q[0] == 'D': b['dk'] = [q[1], round(q[2], 2), round(q[3], 2), q[4]]
                elif (p := porch(b, *q[1:])): b['po'] = p; door(b, p[0], (p[1] + p[2]) / 2)
                else: n['porches with no room'] += 1; continue
                n[{'S': 'shutters', 'H': 'roofs over the door', 'D': 'decks', 'P': 'porches', 'F': 'porches with a roof of their own', 'Q': 'porches where the front stands out'}[q[0]] + (' from photos' if real else '')] += 1
        if had and c != json.load(open(f, encoding='utf8')): s = json.dumps(c, separators=(',', ':'), ensure_ascii=False); open(f, 'w', encoding='utf8').write(s)
    print(dict(n))


if __name__ == '__main__': main()
