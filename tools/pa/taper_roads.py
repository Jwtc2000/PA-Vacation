"""Lets the streets of Port Angeles draw in where they run on narrower. Each piece of street has one width, so where a piece of 18 m met one of 15 the kerbs
stepped in at a point. This writes `tp` on the narrower piece: how wide the street before its first point and after its last one is (0: no wider), wherever
exactly two pieces of street meet and nothing else joins. src/regions/pa/taper.ts turns that into edges and kerbs that draw in over up to 36 m.
Where a lane ends at such a place it also paints two arrows in that lane that bend into the one beside it (`M` in `mk`).
Run from the repo root after paint_lanes.py and raised_markers.py (paint_lanes.py takes the arrows away) and after anything that changes street widths; safe to repeat."""
import collections, glob, json, math

OUT = 'public/data-pa/'; FOOT = {'foo', 'pat', 'ste', 'ped', 'cyc'}; STEP = 1; ARROWS = (14, 38)
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + 'c/*.json'))}; was = {f: json.dumps(c) for f, c in F.items()}
car = lambda r: r['c'] not in FOOT and not r.get('sv') and r['k'] in 'AM' and len(r['p']) > 3
key = lambda r: (r['c'], tuple(r['p'])); pieces = {}
for c in F.values():
    c['mk'] = [m for m in c.get('mk', []) if m[0] != 'M']
    if not c['mk']: del c['mk']
    for r in c.get('r', []):
        r.pop('tp', None)
        if car(r): pieces.setdefault(key(r), r)
ends = collections.defaultdict(list); inner = collections.Counter()
for k, r in pieces.items():
    p = r['p']; ends[(p[0], p[1])].append((k, 0)); ends[(p[-2], p[-1])].append((k, 1))
    for i in range(2, len(p) - 2, 2): inner[(p[i], p[i + 1])] += 1
tp = {}
for at, l in ends.items():
    if len(l) != 2 or inner[at]: continue
    (a, ea), (b, eb) = l; ra, rb = pieces[a], pieces[b]
    if ra['c'] == 'ser' or rb['c'] == 'ser' or abs(ra['w'] - rb['w']) < STEP: continue
    (n, e), wide = ((a, ea), rb['w']) if ra['w'] < rb['w'] else ((b, eb), ra['w']); tp.setdefault(n, [0, 0])[e] = wide
n = collections.Counter()
for c in F.values():
    for r in c.get('r', []):
        if car(r) and key(r) in tp: r['tp'] = tp[key(r)]
n['ends that draw in'] = sum(bool(v) for t in tp.values() for v in t)

# a lane that ends: by the lanes traffic drives (nav.json), where two pieces of one street meet and the one ahead has fewer lanes that way
N = json.load(open(OUT + 'nav.json', encoding='utf8'))['car']; E = N['e']; adj = collections.defaultdict(list)


def lanes(e, d):
    """As lanesOf() in src/regions/pa/steer.ts."""
    own = e.get('lf') if d > 0 else e.get('lb')
    if own: return own
    if 'ln' in e: return [e['ln']]
    pk = e.get('pk', 0); main = e['c'] in ('pri', 'sec', 'ter', 'mot'); la = e.get('la', 2)
    if e.get('o'): w = e['w'] - 2 * pk; k = max(1, la if main and la * 2.6 < w else min(la, round(w / 3.9))); return [-w / 2 + w * (i + .5) / k for i in range(k)]
    half = e['w'] / 2 - pk; k = max(1, la // 2) if main and e['w'] > 6 else 1
    return [half * (i + .5) / k for i in range(k)] if k > 1 else [min(e['w'] / 4, 3)]


for i, e in enumerate(E):
    if e['c'] != 'ser': adj[e['a']].append((i, 1)); adj[e['b']].append((i, -1))
marks = []
for v, l in adj.items():
    if len(l) != 2: continue
    for (i, out_i), (j, out_j) in (l, l[::-1]):
        e, f = E[i], E[j]; d, g = -out_i, out_j      # along e towards the corner, then away along f
        if (e.get('o') and d < 0) or (f.get('o') and g < 0) or not e.get('n') or e.get('n') != f.get('n'): continue
        a, b = lanes(e, d), lanes(f, g)
        if len(a) <= len(b) or len(a) < 2: continue
        p = e['p'] if d > 0 else [v for q in reversed(list(zip(e['p'][::2], e['p'][1::2]))) for v in q]; o = a[-1]      # the lane by the kerb is the one that ends
        for back in ARROWS:
            if back > e['l'] * .9: continue
            s = e['l'] - back; k = 0
            while k + 4 < len(p) and s > math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]): s -= math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]); k += 2
            dx, dz = p[k + 2] - p[k], p[k + 3] - p[k + 1]; m = math.hypot(dx, dz) or 1; dx /= m; dz /= m
            marks.append(['M', round(p[k] + dx * s - dz * o, 2), round(p[k + 1] + dz * s + dx * o, 2), round(math.atan2(dx, dz), 2)])
for f, c in F.items():
    cx, cz = (int(v) * 128 for v in f.split('/')[-1][:-5].split('_')); mk = sorted(m for m in marks if cx - 9 < m[1] < cx + 137 and cz - 9 < m[2] < cz + 137)
    if mk: c['mk'] = sorted(c.get('mk', []) + mk)
    if json.dumps(c) != was[f]: open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['files'] += 1
n['merge arrows'] = len(marks); print(dict(n))
