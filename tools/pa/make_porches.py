"""Gives the houses of Port Angeles what their fronts have in the street photos: porches under the main roof, little roofs over the front door, upstairs decks and shutters.
tools/regions/pa-porches.json holds what was read by eye from straightened photos (Mapillary contributors, CC BY-SA 4.0) and which houses were looked at. The others draw from the shares seen there,
always the same ones. Front doors move to where the photos show them. Run from the repository root after make_dormers.py; safe to repeat.   python tools/pa/make_porches.py"""
import collections, glob, json, math, random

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


def main():
    D = json.load(open('tools/regions/pa-porches.json', encoding='utf8')); R = collections.defaultdict(list); n = collections.Counter(); seen = set(D['seen'])
    for q in D['found']: R[q[0]].append(q[1:])
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); had = False
        for b in c.get('b', []):
            if b['s'] != 'house' or b.get('bg') or b.get('mo'): continue
            had = True
            for k in ('po', 'hd', 'dk', 'sh'): b.pop(k, None)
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
            for q in L:
                if q[0] == 'S': b['sh'] = q[1]
                elif q[0] == 'H': b['hd'] = q[3]; door(b, q[1], q[2])
                elif q[0] == 'D': b['dk'] = [q[1], round(q[2], 2), round(q[3], 2), q[4]]
                elif (p := porch(b, *q[1:])): b['po'] = p; door(b, p[0], (p[1] + p[2]) / 2)
                else: n['porches with no room'] += 1; continue
                n[{'S': 'shutters', 'H': 'roofs over the door', 'D': 'decks', 'P': 'porches'}[q[0]] + (' from photos' if real else '')] += 1
        if had: s = json.dumps(c, separators=(',', ':'), ensure_ascii=False); open(f, 'w', encoding='utf8').write(s)
    print(dict(n))


if __name__ == '__main__': main()
