"""Plants the bushes and clipped hedges of front yards where street photos show them (drawn by src/regions/pa/plants/shrubs.ts).
tools/regions/pa-bushes-<area>.json, looked at one by one in the photos: {"bushes": [[x, z, height, width, turn, shape, colour, bare], ...]}.
  turn    the way a wide one runs, in radians from east towards south
  shape   0 as it grew, 1 clipped round, 2 a slim cone, 3 a tuft of long blades, 4 a clipped hedge, 5 a wide cone
  colour  of its leaves, as the photo has it with the shade taken off; bare: 1 where it has no leaves in winter
"none": [[x, z, radius], ...] are places where the survey from the air has shrubs and photos show none.
Writes them as `bu` into the chunks (public/data-pa/c), and takes away what stood for the same plants before: shrubs measured from the air (garden.bin, brush.bin) and small trees.
Order: after make_gardens.py and make_garden_steps.py. Run again after either.   python3 tools/pa/photo_bushes.py
Places, sizes and colours read from photos by Mapillary contributors, CC BY-SA 4.0; nothing of the photos themselves is kept."""
import collections, glob, json, math, os
import numpy as np
from brush_file import pack, read

CH = 128; TWICE = .55      # the shrubs from the air stand about so far from where the photo has them


def along(b, x, z):
    """How far a place is from the middle line of a bush, less half its depth."""
    X, Z, h, w, a, k = b[:6]; deep = min(h * .8, 1.1) if k == 4 else min(w, h * 1.3); half = max(0, (w - deep) / 2); dx, dz = x - X, z - Z; u = dx * math.cos(a) + dz * math.sin(a); v = -dx * math.sin(a) + dz * math.cos(a)
    return math.hypot(max(0, abs(u) - half), v) - deep / 2


def main():
    n = collections.Counter(); C = {f: json.load(open(f, encoding='utf8')) for f in glob.glob('public/data-pa/c/*.json')}; was = {f: json.dumps(c) for f, c in C.items()}
    for c in C.values(): c.pop('bu', None)
    J = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('tools/regions/pa-bushes-*.json'))]; L = [b for q in J for b in q['bushes']]; none = [q for j in J for q in j.get('none', [])]; near = collections.defaultdict(list)
    for b in L:
        f = f'public/data-pa/c/{math.floor(b[0] / CH)}_{math.floor(b[1] / CH)}.json'
        if f not in C: n['off the map'] += 1; continue
        C[f].setdefault('bu', []).append(b); n['bushes'] += 1; r = b[3] / 2 + 3
        for i in range(math.floor((b[0] - r) / 8), math.floor((b[0] + r) / 8) + 1):
            for j in range(math.floor((b[1] - r) / 8), math.floor((b[1] + r) / 8) + 1): near[i, j].append(b)
    for c in C.values():      # small trees of the map that are these bushes
        t = c.get('t', []); keep = [v for i in range(0, len(t), 5) if not any(t[i + 2] <= max(3.2, b[2] * (1.8 if b[5] in (2, 5) else 1.5)) and along(b, t[i], t[i + 1]) < .5 for b in near.get((t[i] // 8, t[i + 1] // 8), ())) for v in t[i:i + 5]]
        if len(keep) < len(t): n['small trees taken away'] += (len(t) - len(keep)) // 5; c['t'] = keep
    v, x0, z0 = read('public/data-pa/garden.bin')
    for b in L:
        r = b[3] / 2 + 2; i0, i1, j0, j1 = (int(q) for q in (b[0] - r - x0, b[0] + r - x0 + 1, b[1] - r - z0, b[1] + r - z0 + 1))
        for j in range(max(0, j0), min(v.shape[0], j1)):
            for i in range(max(0, i0), min(v.shape[1], i1)):
                if v[j, i] and along(b, x0 + i + .5, z0 + j + .5) < TWICE: v[j, i] = 0; n['shrubs from the air taken away'] += 1
    for x, z, r in none:
        for j in range(max(0, int(z - r - z0)), min(v.shape[0], int(z + r - z0) + 1)):
            for i in range(max(0, int(x - r - x0)), min(v.shape[1], int(x + r - x0) + 1)):
                if v[j, i] and math.hypot(x0 + i + .5 - x, z0 + j + .5 - z) < r: v[j, i] = 0; n['shrubs from the air no photo shows'] += 1
    open('public/data-pa/garden.bin', 'wb').write(pack(v, x0, z0))
    v, x0, z0 = read('public/data-pa/brush.bin'); was_ = n['shrubs from the air no photo shows']      # the undergrowth, in squares of 2 m
    for x, z, r in none:
        for j in range(max(0, int((z - r - z0) // 2)), min(v.shape[0], int((z + r - z0) // 2) + 1)):
            for i in range(max(0, int((x - r - x0) // 2)), min(v.shape[1], int((x + r - x0) // 2) + 1)):
                if v[j, i] and math.hypot(x0 + i * 2 + 1 - x, z0 + j * 2 + 1 - z) < r + .5: v[j, i] = 0; n['shrubs from the air no photo shows'] += 1
    if n['shrubs from the air no photo shows'] > was_: open('public/data-pa/brush.bin', 'wb').write(pack(v, x0, z0))
    for f, c in C.items():
        if json.dumps(c) != was[f]: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print(dict(n))


if __name__ == '__main__': main()
