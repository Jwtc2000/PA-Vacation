"""Things to grind in Port Angeles and Edmonds: curbs, bench seats, handrails on stairs, footbridge rails, bridge parapets, low walls and fences, and the edges of the piers.
Reads the finished map squares (public/data-*/c) and heights, and follows the same rules the game draws these things by (extras() in src/world/gen.worker.ts, edges() in
src/regions/pa/fleet/harbour.ts), so a rail lies where the player sees one. Nothing is guessed: what the game does not draw gets no rail.
Writes one SkateSet (src/skate/contracts/spline.ts) for each square to public/data-*/skate, and index.json with the ground each file covers. A rail is in the file of the
square its middle lies in, and can reach into the next one.
A square does not say which OpenStreetMap way a street came from, so a rail is named after its kind and the metre its middle lies on. That stays the same as long as that
curb does, whatever changes elsewhere.
Run from the project folder, after everything that changes streets, driveways, stairs, walls or benches. Needs nothing but Python.
  python3 tools/skate/make_rails.py [pa|edmonds ...] [--squares 0_-1,1_-1] [--out folder]"""
import collections, json, math, os, re, sys
from array import array

CH, FOOT, MAX_BEND = 128, ('foo', 'pat', 'ste', 'ped', 'cyc'), math.radians(30)     # a little under MAX_BEND in spline.ts, so that rounding cannot pass it
KERB, SHORT = .14, 2.0                                                               # height of a curb, and the shortest one worth keeping
TOWNS = {'pa': 'public/data-pa', 'edmonds': 'public/data-edmonds'}
GANGWAYS = json.loads(re.search(r'AT = (\[\[.*?\]\]);', open('src/regions/pa/fleet/ramps.ts', encoding='utf8').read()).group(1))


class Ground:
    """Terrain.grid() in src/world/types.ts."""
    def __init__(self, d):
        m = json.load(open(d + '/world.json', encoding='utf8')); self.x0, self.z0, self.w, self.h, self.cell, self.lo, self.k, self.lake = (m[k] for k in ('x0', 'z0', 'w', 'h', 'cell', 'hmin', 'hs', 'lake'))
        self.a = array('H'); self.a.frombytes(open(d + '/terrain.bin', 'rb').read())
        if sys.byteorder == 'big': self.a.byteswap()
        if len(self.a) != self.w * self.h: raise SystemExit(d + '/terrain.bin is not a plain grid')

    def at(self, x, z):
        c = min(max((x - self.x0) / self.cell - .5, 0), self.w - 1.001); r = min(max((z - self.z0) / self.cell - .5, 0), self.h - 1.001); i, j = int(c), int(r); a, b, k, d, w = c - i, r - j, j * self.w + i, self.a, self.w
        return self.lo + self.k * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + w] * (1 - a) + d[k + w + 1] * a) * b)

    def sure(self, x, z):
        """Well inside the sharp heights. Nearer their edge the game blends in a coarser map, and nobody gets there."""
        return min(x - self.x0, self.x0 + self.w * self.cell - x, z - self.z0, self.z0 + self.h * self.cell - z) > 20


pts = lambda p: list(zip(p[::2], p[1::2]))


def inside(x, z, p):
    c = False; j = len(p) - 2
    for i in range(0, len(p), 2):
        if (p[i + 1] > z) != (p[j + 1] > z) and x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]: c = not c
        j = i
    return c


def turn(a, b): return abs(math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]))


def dist3(p, a, b):
    d = [b[i] - a[i] for i in range(3)]; q = sum(v * v for v in d) or 1; t = max(0, min(1, sum((p[i] - a[i]) * d[i] for i in range(3)) / q)); return math.dist(p, [a[i] + d[i] * t for i in range(3)])


def simple(P, tol):
    """Leaves out points that the line passes within tol of anyway."""
    keep = {0, len(P) - 1}; todo = [(0, len(P) - 1)]
    while todo:
        a, b = todo.pop(); m, w = 0, tol
        for i in range(a + 1, b):
            d = dist3(P[i], P[a], P[b])
            if d > w: m, w = i, d
        if m: keep.add(m); todo += [(a, m), (m, b)]
    return [P[i] for i in sorted(keep)]


def pieces(P):
    """Splits a line where it turns too sharply for a smooth curve, and where it has come more than 60 degrees round, because a rail has one side to come from."""
    out, run, first = [], [P[0]], None
    for a, b in zip(P, P[1:]):
        d = (b[0] - a[0], b[2] - a[2])
        if math.hypot(*d) < .06: continue
        if len(run) > 1:
            c, e = run[-2], run[-1]; v = (e[0] - c[0], e[2] - c[2]); up = abs(math.atan2(b[1] - e[1], math.hypot(b[0] - e[0], b[2] - e[2])) - math.atan2(e[1] - c[1], math.hypot(*v)))
            if math.hypot(turn(v, (b[0] - e[0], b[2] - e[2])), up) > MAX_BEND or turn(first, d) > math.radians(60): out.append(run); run = [run[-1]]
        if len(run) == 1: first = (b[0] - run[0][0], b[2] - run[0][2])
        run.append(b)
    out.append(run); return [r for r in out if len(r) > 1]


def hug(P):
    """Points close to each bend, so that the smooth curve through them keeps to the straights instead of swinging wide."""
    bend = [0.] * len(P)
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1:i + 2]; u, v = [b[k] - a[k] for k in range(3)], [c[k] - b[k] for k in range(3)]; bend[i] = math.acos(max(-1, min(1, sum(map(lambda p, q: p * q, u, v)) / math.hypot(*u) / math.hypot(*v))))
    out = [P[0]]
    for i in range(1, len(P)):
        a, b = P[i - 1], P[i]; l = math.dist(a, b); at = lambda t: tuple(a[k] + (b[k] - a[k]) * t / l for k in range(3)); e, f = (max(.5, .3 / max(q, .01)) for q in (bend[i - 1], bend[i])); e, f = e if l > 1.5 * e else 0, f if l > 1.5 * f else 0
        if e and f and e + f > l - .4: e, f = l / 2, 0
        if e: out.append(at(e))
        if f: out.append(at(l - f))
        out.append(b)
    return out


def clip(P, x0, z0):
    """The parts of a line inside one square, cut exactly at its edge."""
    runs, run = [], []
    for a, b in zip(P, P[1:]):
        t0, t1 = 0., 1.
        for p, d, lo in ((a[0], b[0] - a[0], x0), (a[2], b[2] - a[2], z0)):
            if abs(d) < 1e-9:
                if not lo <= p < lo + CH: t1 = -1
                continue
            u, v = sorted(((lo - p) / d, (lo + CH - p) / d)); t0, t1 = max(t0, u), min(t1, v)
        if t1 - t0 < 1e-6:
            if run: runs.append(run); run = []
            continue
        at = lambda t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
        if t0 > 0 and run: runs.append(run); run = []
        if not run: run = [at(t0)]
        run.append(at(t1))
        if t1 < 1: runs.append(run); run = []
    if run: runs.append(run)
    return runs


def kerbs(c, cx, cz, G):
    """The stone edging of streets, 2 m at a time, left out at junctions, crossings and driveways."""
    x0, z0 = cx * CH, cz * CH; roads = [r for r in c.get('r', []) if r['c'] not in FOOT]; cross = [q for r in c.get('r', []) if r.get('x') for q in pts(r['p'])]; drives = [a['p'] for a in c.get('a', []) if a.get('dw')]; lots = [a for a in c.get('a', []) if a['k'] == 'P']
    segs = [(a[0], a[1], b[0], b[1], r['w'] / 2, i) for i, r in enumerate(roads) for q in [pts(r['p'])] for a, b in zip(q, q[1:])]; out = []
    box = [(min(a, d), min(b, e), max(a, d), max(b, e), w) for a, b, d, e, w, _ in segs]
    for ri, r in enumerate(roads):
        if r.get('sv') or r.get('mt') or r['c'][0] == 'm' or r['k'] not in 'AC': continue        # the game turns a concrete street into a paved one before it draws
        q = pts(r['p']); w = r['w'] / 2; reach = w + 3
        for sd in (1, -1):
            run, last = [], None
            def done():
                nonlocal run
                if len(run) > 1: out.append((run, sd))
                run = []
            for (ax, az), (bx, bz) in zip(q, q[1:]):
                L = math.hypot(bx - ax, bz - az)
                if L < .4: continue
                ux, uz = (bx - ax) / L, (bz - az) / L; n = math.ceil(L / 2); s = L / n; o = (w + .08) * sd; ox, oz = -uz * o, ux * o
                bb = (min(ax, bx) - reach, min(az, bz) - reach, max(ax, bx) + reach, max(az, bz) + reach); near = [e for e, b in zip(segs, box) if b[0] - b[4] < bb[2] and b[2] + b[4] > bb[0] and b[1] - b[4] < bb[3] and b[3] + b[4] > bb[1] and not (e[5] == ri and e[0] == ax and e[1] == az)]
                if last and run and turn(last, (ux, uz)) > MAX_BEND: done()
                last = (ux, uz)
                for k in range(n):
                    x, z = ax + ux * s * (k + .5) + ox, az + uz * s * (k + .5) + oz; ok = x0 - 2 <= x < x0 + CH + 2 and z0 - 2 <= z < z0 + CH + 2
                    if ok:
                        for e in near:
                            dx, dz = e[2] - e[0], e[3] - e[1]; t = min(1, max(0, ((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz or 1))); lim = e[4] + (-.02 if e[5] == ri else 1.1)
                            if (x - e[0] - dx * t) ** 2 + (z - e[1] - dz * t) ** 2 < lim * lim: ok = False; break
                    if ok and any(abs(m[0] - x) < 1.9 and abs(m[1] - z) < 1.9 for m in cross) or ok and any(inside(x - uz * .7 * sd, z + ux * .7 * sd, a) for a in drives): ok = False
                    if ok and r['c'] == 'ser' and any(inside(x - uz * .6 * sd, z + ux * .6 * sd, a['p']) and not any(inside(x - uz * .6 * sd, z + ux * .6 * sd, h) for h in a.get('h', [])) for a in lots): ok = False      # an aisle beside its stalls
                    if not ok: done(); continue
                    a, b = ((ax + ux * s * j + ox, 0, az + uz * s * j + oz) for j in (k, k + 1))
                    if not run: run = [a]
                    elif not k: e = run[-1]; run[-1] = ((a[0] + e[0]) / 2, 0, (a[2] + e[2]) / 2)     # the corner between two straights
                    run.append(b)
            done()
    for run, sd in out:
        for p in clip(run, x0, z0):
            p = [(x, G.at(x, z) + KERB, z) for x, _, z in p]; yield 'curb', p if sd > 0 else p[::-1], 1       # the street is always on the left, looking along it
    beds = [a['p'] for a in c.get('a', []) if a.get('bd')]
    for q in c.get('ck', []):       # curbs round the lawns in parking lots
        q = pts(q); run = q[:1]
        for i in range(1, len(q)):
            run.append(q[i]); d = [((b[0] - a[0]) / (math.dist(a, b) or 1), (b[1] - a[1]) / (math.dist(a, b) or 1)) for a, b in zip(q[i - 1:i + 2], q[i:i + 2])]
            if len(d) > 1 and turn(*d) <= MAX_BEND: continue
            (ax, az), (bx, bz) = run[:2]; l = math.dist(run[0], run[1]) or 1; flip = any(inside((ax + bx) / 2 + (bz - az) / l * .5, (az + bz) / 2 - (bx - ax) / l * .5, a) for a in beds)
            for p in clip([(x, 0, z) for x, z in run], x0, z0): p = [(x, G.at(x, z) + KERB, z) for x, _, z in p]; yield 'curb', p[::-1] if flip else p, 1
            run = [q[i]]


def along(q, t):
    for i, (a, b) in enumerate(zip(q, q[1:])):
        l = math.dist(a, b)
        if t <= l or i == len(q) - 2: u = t / (l or 1); return a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / (l or 1), (b[1] - a[1]) / (l or 1)
        t -= l


def stairs(c, G):
    for s in c.get('s', []):
        q = [p for i, p in enumerate(pts(s['p'])) if not i or p != tuple(s['p'][i * 2 - 2:i * 2])]; L = sum(math.dist(a, b) for a, b in zip(q, q[1:]))
        if L < .5: continue
        a, b = along(q, 0), along(q, L); ya, yb = G.at(*a[:2]), G.at(*b[:2]); rise = yb - ya
        if abs(rise) <= .45: continue
        n = max(2, min(90, round(abs(rise) / .16))); m = max(1, round(L / 1.35))
        for e in (1, -1):
            P = []
            for i in range(m + 1):
                t = min(L - .08, max(.08, L * i / m)); x, z, ux, uz = along(q, t); k = min(n - 1, math.floor(t / L * n)); y = max(ya + rise * (k + (rise > 0)) / n, G.at(x, z)) + .03; o = e * (s['w'] / 2 - .09); x, z = x - uz * o, z + ux * o; P.append((x, max(y, G.at(x, z)) + .95, z))
            yield 'rail', P, 0


def walls(c, G):
    for w in c.get('w', []):
        if w['k'] == 'wall' and w['h'] > 3: continue      # the wall behind a yard dug into a hill: nobody gets up there
        if w['k'] == 'wall': top = w['h'] + .08
        elif w['k'] == 'fence' and .5 < w['h'] <= 1.3: top = w['h'] * .95 + .05
        else: continue
        run, wet = [], False; q = pts(w['p'])       # the top goes down in steps, one every 2.4 m: the rail takes the middle way
        for (ax, az), (bx, bz) in zip(q, q[1:]):
            L = math.hypot(bx - ax, bz - az)
            if L < .1: continue
            ux, uz = (bx - ax) / L, (bz - az) / L; n = math.ceil(L / 2.4); s = L / n; H = [min(G.at(ax + ux * s * k, az + uz * s * k), G.at(ax + ux * s * (k + 1), az + uz * s * (k + 1))) + top for k in range(n)]
            wet = wet or any(G.at(ax + ux * s * k - uz * o, az + uz * s * k + ux * o) < G.lake + .6 for k in range(n + 1) for o in (-6, 6))
            for k in range(n):      # where the ground on one end comes up to the top there is nothing to ride
                a, b = ((ax + ux * s * j, H[k], az + uz * s * j) for j in (k, k + 1)); show = H[k] - max(G.at(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t) for t in (0, .25, .5, .75, 1)) > .25
                if not show: run.append(None); continue
                if run and run[-1]: a = run.pop(); a = (a[0], (a[1] + H[k]) / 2, a[2]) if abs(a[1] - H[k]) <= .4 else a
                run += [a, b]
        cut = [[]]
        for p in run:
            if p is None: cut.append([]); continue
            if (up := p[1] - G.at(p[0], p[2])) < .22 or up > 1.72 and not wet: cut.append([]); continue      # the middle way can come down to the ground too, and nobody jumps onto a wall as tall as a person
            if cut[-1] and abs(p[1] - cut[-1][-1][1]) > .4: cut.append([])
            cut[-1].append(p)
        for P in cut:
            if len(P) > 1: yield 'rail' if w['k'] == 'fence' else 'seawall' if wet else 'ledge', P, 0


def bridges(c, town):
    for d in c.get('d', []):
        p = d['p']; q = [(p[i], p[i + 1] + .05, p[i + 2]) for i in range(0, len(p), 3)]
        if town == 'pa' and d['c'] == 'foo' and any(math.hypot(x - a, z - b) < 1 for x, _, z in q for a, b in GANGWAYS): continue       # the harbour draws these itself
        hw = d['w'] / 2; foot = d['w'] < 6; o, up = (hw - .05, 1.095) if foot else (hw - .125, .85)
        for s in (1, -1):
            P = []
            for i, a in enumerate(q):
                A, B = q[max(0, i - 1)], q[min(len(q) - 1, i + 1)]; l = math.hypot(B[0] - A[0], B[2] - A[2]) or 1; P.append((a[0] - (B[2] - A[2]) / l * o * s, a[1] + up, a[2] + (B[0] - A[0]) / l * o * s))
            yield 'rail' if foot else 'ledge', P, 0


def benches(c, G):
    """The front edge of the seat (src/world/props.ts)."""
    for p in c.get('p', []):
        if p[0] != 'bench': continue
        x, z, a = p[1:4]; y = G.at(x, z) + .45; C, S = math.cos(a), math.sin(a); f = lambda u, v: (x + C * u + S * v, y, z - S * u + C * v); P = [f(.9, .22), f(-.9, .22)]
        if all(y - G.at(q[0], q[2]) > .2 for q in P): yield 'bench', P, 1       # some stand half in a slope


def piers(G):
    """The heavy timber along the edge of each pier, and the railing above it."""
    D = json.load(open('src/regions/pa/fleet/decks.json'))
    for r in json.load(open('src/regions/pa/fleet/citypier.json', encoding='utf8'))['rails']:                     # City Pier's rails do not follow the edge of its decks
        for up, kind in ((r['curb'] + .075, 'ledge'), (1.155, 'rail')): yield kind, [(x, r['y'] + up, z) for x, z in pts(r['p'])], 0
    for d in D:
        if d.get('city'): continue
        o = pts(d['p']); top = d['top']
        for up, kind in ((.345, 'ledge'), (1.155, 'rail')):
            run = []
            for a, b in zip(o, o[1:] + o[:1]):
                l = math.dist(a, b); n = max(1, math.floor(l / 5 + .5)); dx, dz = b[0] - a[0], b[1] - a[1]
                for j in range(n):
                    mx, mz = a[0] + dx * (j + .5) / n, a[1] + dz * (j + .5) / n; on = lambda s: any(inside(mx + dz / l * s, mz - dx / l * s, q['p']) for q in D)
                    if G.at(mx, mz) > top - .5 or on(.6) and on(-.6):
                        if len(run) > 1: yield kind, run, 0
                        run = []; continue
                    A, B = ((a[0] + dx * k / n, top + up, a[1] + dz * k / n) for k in (j, j + 1))
                    if not run: run = [A]
                    run.append(B)
            if len(run) > 1: yield kind, run, 0


def join(R):
    """Puts back together what the edges of the squares cut in two."""
    ends = collections.defaultdict(list); key = lambda p: (round(p[0]), round(p[2])); edge = lambda p: min(p[0] % CH, -p[0] % CH, p[2] % CH, -p[2] % CH) < .02
    for i, (k, P, o) in enumerate(R):
        if edge(P[0]): ends[key(P[0])].append(i)
    gone, busy = set(), {}
    for i in range(len(R)):
        while i not in gone and edge(R[i][1][-1]):
            k, P, o = R[i]; e = P[-1]; c = key(e); hit = None
            for j in (j for a in (-1, 0, 1) for b in (-1, 0, 1) for j in ends.get((c[0] + a, c[1] + b), [])):
                if j == i or j in gone or R[j][0] != k: continue
                Q = R[j][1]
                if math.dist(Q[0], e) < .3 and turn((e[0] - P[-2][0], e[2] - P[-2][2]), (Q[1][0] - Q[0][0], Q[1][2] - Q[0][2])) < MAX_BEND and (hit is None or math.dist(Q[0], e) < math.dist(R[hit][1][0], e)): hit = j
            if hit is None: break
            R[i] = (k, P + R[hit][1][1:], o); gone.add(hit)
    return [r for i, r in enumerate(R) if i not in gone]


def make(town, only=None):
    d = TOWNS[town]; G = Ground(d); R, seen = [], set(); names = sorted(f[:-5] for f in os.listdir(d + '/c') if f.endswith('.json'))
    want = names if not only else [n for n in names if any(abs(int(n.split('_')[0]) - int(o.split('_')[0])) < 2 and abs(int(n.split('_')[1]) - int(o.split('_')[1])) < 2 for o in only)]
    for n in want:
        c = json.load(open(f'{d}/c/{n}.json', encoding='utf8')); cx, cz = map(int, n.split('_')); R += kerbs(c, cx, cz, G)
        for k in 'sd':      # stairs and bridges can be in more than one square
            new = [q for q in c.get(k, []) if tuple(q['p']) not in seen]; seen.update(tuple(q['p']) for q in new); c[k] = new
        R += list(stairs(c, G)) + list(walls(c, G)) + list(bridges(c, town)) + list(benches(c, G))
    if town == 'pa': R += list(piers(G))
    out, ids = collections.defaultdict(list), collections.Counter(); r2 = lambda v: round(v, 2) + 0.; rails = []
    for kind, P, side in join(R):
        for q in pieces(simple(P, .05 if kind == 'rail' else .03)):
            q = [tuple(map(r2, p)) for p in q]; q = [p for i, p in enumerate(q) if not i or math.dist(p, q[i - 1]) >= .06]
            if not all(G.sure(x, z) for x, _, z in q): continue
            if len(q) < 2 or sum(map(math.dist, q, q[1:])) < (1.5 if kind == 'bench' else SHORT): continue
            q = [tuple(map(r2, p)) for p in hug(q)]; half, m = sum(map(math.dist, q, q[1:])) / 2, q[0]
            for a, b in zip(q, q[1:]):
                l = math.dist(a, b)
                if l >= half: m = tuple(a[i] + (b[i] - a[i]) * half / l for i in range(3)); break
                half -= l
            rails.append((kind, m, q, side))
    for kind, m, q, side in sorted(rails):
        id = f'{town}:{kind}/{math.floor(m[0] + .5)}_{math.floor(m[2] + .5)}'; ids[id] += 1; o = {'id': id + (f':{ids[id]}' if ids[id] > 1 else ''), 'kind': kind, 'p': [int(v) if v == int(v) else v for p in q for v in p]}
        if side:
            dx, dz = q[-1][0] - q[0][0], q[-1][2] - q[0][2]; l = math.hypot(dx, dz); o['out'] = [r3(dz / l), 0, r3(-dx / l)]
        out[f'{math.floor(m[0] / CH)}_{math.floor(m[2] / CH)}'].append(o)
    return {k: v for k, v in sorted(out.items()) if not only or k in only}


def r3(v): v = round(v, 4); return int(v) if v == int(v) else v


def write(town, sets, folder, whole):
    os.makedirs(folder, exist_ok=True)
    if whole:
        for f in os.listdir(folder):
            if f.endswith('.json'): os.remove(f'{folder}/{f}')
    box = {}
    for k, R in sets.items():
        X, Z = [v for r in R for v in r['p'][::3]], [v for r in R for v in r['p'][2::3]]; box[k] = [math.floor(min(X)), math.floor(min(Z)), math.ceil(max(X)), math.ceil(max(Z))]
        with open(f'{folder}/{k}.json', 'w', newline='\n') as f: json.dump({'v': 1, 'rails': R, 'ramps': [], 'gaps': []}, f, separators=(',', ':'))
    with open(f'{folder}/index.json', 'w', newline='\n') as f: json.dump({'v': 1, 'sets': box}, f, separators=(',', ':'))
    n = collections.Counter(r['kind'] for R in sets.values() for r in R); print(town, len(sets), 'squares', dict(sorted(n.items())))


if __name__ == '__main__':
    a = sys.argv[1:]; opt = lambda k: a.pop(a.index(k) + 1) if k in a else None; out = opt('--out'); only = opt('--squares'); a = [v for v in a if not v.startswith('--')]; only = only.split(',') if only else None
    if only and not out: raise SystemExit('--squares is for a look at a few: give it an --out folder')
    for t in a or list(TOWNS): write(t, make(t, only), f'{out}/{t}' if out else TOWNS[t] + '/skate', not only)
