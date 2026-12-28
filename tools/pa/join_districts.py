"""Joins outlying districts to the built map of Port Angeles: the streets around Fairchild airport (tools/regions/pa-west.json) and Monroe Road with Lawson
Airpark (pa-south.json), and US 101 with the shops east of town (pa-east.json). Each is built like the town by process.py and the tools after it, into data/cache/<name>, in the town's own frame. This takes from it:
  the 128 m chunks the town does not have, or has only a strip of; whole ones past its playable edge stay the town's, whose tools have worked on them
  its graded 2 m ground, as more tiles of ridge.bin (src/regions/pa/ridge.ts), fading into the 8 m ground at the outer rim
  its shop signs, where place_business.py has been run on it
  its streets and paths, tied into nav.json where they meet the town's
  where players may go: src/regions/pa/reach.ts
Run from the repository root after the town's own tools and make_ridge.py, then make_airports.py. Safe to repeat: what it added before is replaced.
python3 tools/pa/join_districts.py            all of them, from data/cache
python3 tools/pa/join_districts.py pa-east    only this one, last in the list: the others stay as they are, with what other tools have changed there since"""
import collections, glob, hashlib, json, math, os, re, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely import STRtree
from shapely.ops import substring, unary_union
from shared_lists import save

OUT, CH, NT, CELL = 'public/data-pa', 128, 65, 2
# each district: the ids its buildings start from, and the box in map metres that players may roam
DISTRICTS = {'pa-west': (5_000_000, (-6270, -1160, -3480, 680)), 'pa-south': (6_000_000, (2130, 2280, 3315, 4640)), 'pa-east': (9_000_000, (3380, 900, 4450, 1900))}
RIM = 70                  # metres over which a district's ground becomes the coarse ground around it
KERB_CARS = .08           # share of the cars process.py parks along streets that stay: these are quiet streets with driveways
jl = lambda f: json.load(open(f, encoding='utf8'))
def jd(f, o): open(f, 'w', encoding='utf8').write(json.dumps(o, separators=(',', ':'), ensure_ascii=False))
flat = lambda c: [round(float(v), 2) for q in c for v in q[:2]]
BUS = json.load(open('public/data-pa/transit.json'))['stops']
line = lambda e: LineString(list(zip(e['p'][::2], e['p'][1::2])))
part = lambda *k: int(hashlib.md5(str(k).encode()).hexdigest()[:8], 16) / 2 ** 32


def sampler(g, d):
    """As Terrain.grid() in src/world/types.ts."""
    d = d.reshape(g['h'], g['w']).astype(np.float64)
    def at(X, Z):
        c = np.clip((X - g['x0']) / g['cell'] - .5, 0, g['w'] - 1.001); r = np.clip((Z - g['z0']) / g['cell'] - .5, 0, g['h'] - 1.001); i, j = c.astype(int), r.astype(int); a, b = c - i, r - j
        return g['hmin'] + g['hs'] * ((d[j, i] * (1 - a) + d[j, i + 1] * a) * (1 - b) + (d[j + 1, i] * (1 - a) + d[j + 1, i + 1] * a) * b)
    return at


def tie(N, E, new, core, sig=()):
    """Adds a district's streets to the town's. Where both have a street the town's stays, and what is left of the other is tied to its nearest node,
    or to a new one in the middle of a street of the town that has none near. Gives how many it added and dropped, and the town's streets it had to split, as they were."""
    town = [line(e) for e in E]; T = STRtree(town); splits = collections.defaultdict(dict)
    first = len(N) // 2; near = unary_union([line(e) for e in E if line(e).distance(core) < 400]).buffer(4); P = np.array(N).reshape(-1, 2); grid = {}
    def node(p, snap):
        d = np.hypot(*(P[:first] - p).T) if first else np.array([9e9]); k = int(d.argmin())
        if d[k] < snap: return k, tuple(P[k])
        at = Point(p); i = int(T.nearest(at)); l = town[i]
        if l.distance(at) < 5 and 'y' not in E[i]:
            s = l.project(at); s = next((o for o in splits[i] if abs(o - s) < 4), s); m = l.interpolate(s); m = round(m.x, 2), round(m.y, 2)
            if s not in splits[i]: splits[i][s] = len(N) // 2; N.extend(m)
            return splits[i][s], m
        q = (round(p[0], 1), round(p[1], 1))
        if q not in grid: grid[q] = len(N) // 2; N.extend([round(float(p[0]), 2), round(float(p[1]), 2)])
        return grid[q], p
    add = 0
    for e in new['e']:
        l = line(e); rest = l.difference(near)
        for g in getattr(rest, 'geoms', [rest]):
            if g.is_empty or g.length < 6: continue
            c = list(g.coords); whole = g.equals(l); (a, pa), (b, pb) = (node(np.array(c[k]), 1.5 if whole else 14) for k in (0, -1))
            if a == b: continue
            c[0], c[-1] = pa, pb; q = {**e, 'a': a, 'b': b, 'p': flat(c), 'l': round(LineString(c).length, 1)}
            if 'y' in q and not whole: del q['y']
            E.append(q); add += 1
    cut = {}
    for i, at in splits.items():
        old = E[i]; cut[i] = old; ends = [(0, old['a'])] + sorted(at.items()) + [(town[i].length, old['b'])]; bits = [{**old, 'a': a, 'b': b, 'p': flat(g.coords), 'l': round(g.length, 1)} for (s, a), (t, b) in zip(ends, ends[1:]) if (g := substring(town[i], s, t)).length > .5]; E[i] = bits[0]; E.extend(bits[1:])
        for g in sig:      # its traffic light at the far end moves to the last piece
            if g[0] == i and g[1] > 0: g[0] = len(E) - 1
        add += len(bits) - 1
    f = list(range(len(N) // 2))
    def root(a):
        while f[a] != a: f[a] = f[f[a]]; a = f[a]
        return a
    for e in E: f[root(e['a'])] = root(e['b'])
    big = collections.Counter(root(e['a']) for e in E).most_common(1)[0][0]; lost = [i for i, e in enumerate(E) if root(e['a']) != big and i >= len(E) - add]
    for i in reversed(lost): del E[i]      # traffic can't leave a street that joins nothing
    return add - len(lost), len(lost), cut


def newer(b):
    """A house built after the lidar was flown in 2017 came out as a box of nine metres. It gets one storey, which is a guess."""
    P = Polygon(list(zip(b['p'][::2], b['p'][1::2]))); m = P.minimum_rotated_rectangle; q = list(m.exterior.coords); (u, a), (v, _) = sorted(((math.dist(q[k], q[k + 1]), math.atan2(q[k + 1][1] - q[k][1], q[k + 1][0] - q[k][0])) for k in (0, 1)), reverse=True)
    b.update(s='house', f=1, e=2.9, tp=2.9, r={'t': 'f', 'u': []}); b.pop('mt', None)
    if P.area > .8 * m.area: t = round(2.9 + min(v * .2, 2.4), 2); b.update(tp=t, r={'t': 'g', 'r': [[round(x, 3) for x in (m.centroid.x, m.centroid.y, u, v, a % math.pi, t)] + [0]]})


def kinds(play, new):
    """Which of the new trees are evergreens. No street photo shows these woods, so they are drawn by lot in the shares that trees of the same height have in town (tree_kinds.py):
    the taller ones in stands of about 40 m, the small ones of yards one by one."""
    read = lambda ks: {k: np.array(jl(f'{OUT}/c/{k[0]}_{k[1]}.json').get('t', []), float).reshape(-1, 5) for k in ks}; new = {tuple(k) for k in new}; row = lambda t: np.minimum(t[:, 2] / 3, 11).astype(int)
    town = np.concatenate(list(read(k for k in (tuple(map(int, os.path.basename(f)[:-5].split('_'))) for f in glob.glob(OUT + '/c/*.json')) if k not in new and play.contains(Point(k[0] * CH + 64, k[1] * CH + 64))).values()))
    here = read(new); T = np.concatenate(list(here.values())); x, z = T[:, 0], T[:, 1]; lot = np.abs(np.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
    G = np.random.default_rng(1914).random((256, 256)); u, v = x / 40, z / 40; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = ((q * q * (3 - 2 * q)) for q in (u - i, v - j)); g = lambda p, q: G[p & 255, q & 255]
    stand = (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; key = np.where(T[:, 2] > 6, .7 * stand + .3 * lot, lot); kind = np.zeros(len(T), int)
    for r in range(12):
        m = np.flatnonzero(row(T) == r); w = town[row(town) == r, 3]
        if not len(m) or not len(w): continue
        order = m[np.argsort(key[m])]; at = 0
        for k in (1, 3, 0): n = round(len(m) * float(np.mean(w == k))); kind[order[at:at + n]] = k; at += n
    at = 0
    for k, t in here.items():
        if not len(t): continue
        f = f'{OUT}/c/{k[0]}_{k[1]}.json'; c = jl(f); c['t'][3::5] = kind[at:at + len(t)].tolist(); at += len(t); jd(f, c)
    return dict(collections.Counter(kind.tolist()))


def clear(new):
    """Takes signs and poles out of the streets, and the town's curb ramps where a district's street now meets them."""
    ks = {tuple(k) for k in new}; street = lambda ks: unary_union([line(r).buffer(r['w'] / 2 + .45) for i, j in ks if os.path.exists(f := f'{OUT}/c/{i}_{j}.json') for r in jl(f).get('r', []) if r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc')])
    all_ = street(ks | {(i + a, j + b) for i, j in ks for a in (-1, 0, 1) for b in (-1, 0, 1)}); mine = street(ks)
    for i, j in ks | {(i + a, j + b) for i, j in ks for a in (-1, 0, 1) for b in (-1, 0, 1)}:
        f = f'{OUT}/c/{i}_{j}.json'
        if not os.path.exists(f): continue
        c = jl(f); was = len(c.get('p', [])), len(c.get('cr', []))
        if (i, j) in ks and 'p' in c: c['p'] = [p for p in c['p'] if not all_.contains(Point(p[1], p[2]))]
        if (i, j) not in ks and 'cr' in c: c['cr'] = [q for q in c['cr'] if not mine.intersects(Point(q[0] - math.sin(q[2]) * .45, q[1] - math.cos(q[2]) * .45))]
        if was != (len(c.get('p', [])), len(c.get('cr', []))): jd(f, {k: v for k, v in c.items() if v})


def plain(b):
    """The type of a building by its look and size."""
    a = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).area
    return 'shed' if b['s'] == 'shed' or b['s'] == 'house' and a < 40 else 'home' if b['s'] == 'house' and a < 330 else 'warehouse' if b['s'] in ('industrial', 'workshop') else 'commercial'


def uses(new, mine):
    """One plain type for each new building (uses.json), by its look and size: the county's land records that land_use.py reads for the town were not asked for here."""
    here = {b['i'] for f in glob.glob(OUT + '/c/*.json') for b in jl(f).get('b', [])}; U = {k: [i for i in v if not mine(i) and i in here] for k, v in jl(OUT + '/uses.json').items()}; ks = {tuple(k) for k in new}
    for i, j in sorted(ks):
        for b in jl(f'{OUT}/c/{i}_{j}.json').get('b', []):
            U.setdefault(plain(b), []).append(b['i'])
    save(OUT + '/uses.json', {k: v for k, v in U.items() if v})


def main():
    M = jl(OUT + '/world.json'); was = M.get('joined') or {'chunks': [], 'tiles': len(M['ridge']['k']), 'car': [len(jl(OUT + '/nav.json')['car']['n']) // 2, len(jl(OUT + '/nav.json')['car']['e'])], 'ped': [len(jl(OUT + '/nav.json')['ped']['n']) // 2, len(jl(OUT + '/nav.json')['ped']['e'])]}
    only = sys.argv[1] if len(sys.argv) > 1 else None; todo = {only: DISTRICTS[only]} if only else DISTRICTS; kept, whole = [], was
    if only:      # the town as it was before this district: the others count as town
        size = lambda k: (lambda g: [len(g['n']) // 2, len(g['e'])])(jl(OUT + '/nav.json')[k])
        assert only == list(DISTRICTS)[-1], 'only the last district can be joined alone'
        last = was.get('last') or {'name': only, 'chunks': [], 'tiles': len(M['ridge']['k']), 'car': size('car'), 'ped': size('ped')}; assert last['name'] == only
        kept = [c for c in was['chunks'] if c not in last['chunks']]; was = last
    play = Polygon(np.array(M['play']).reshape(-1, 2)); nav = jl(OUT + '/nav.json'); have = {tuple(c) for c in M['chunks']}
    for w in (whole.get('last', {}), whole if not only else {}):
        for k, q in w.get('cut', {}).items():
            for i, e in q.items():
                for g in nav.get('sig', []) if k == 'car' else []:      # a traffic light on a piece of it is on the whole street again
                    if g[0] >= was['car'][1] and e['b' if g[1] > 0 else 'a'] == nav[k]['e'][g[0]]['b' if g[1] > 0 else 'a']: g[0] = int(i)
                nav[k]['e'][int(i)] = e
    for k in ('car', 'ped'): nav[k]['n'], nav[k]['e'] = nav[k]['n'][:was[k][0] * 2], nav[k]['e'][:was[k][1]]
    R = M['ridge']; n0 = was['tiles']; R['b'], R['k'] = R['b'][:n0], R['k'][:n0]; rb = np.fromfile(OUT + '/ridge.bin', '<u2')[:n0 * NT * NT]; have_tile = {tuple(k) for k in R['k']}
    coarse = sampler(M['outer'], np.fromfile(OUT + '/outer.bin', '<u2')); town = (M['x0'], M['z0'], M['x0'] + M['w'] * 2, M['z0'] + M['h'] * 2); inner = box(*town).buffer(-20, join_style='mitre')
    new, tiles, zones, cuts = [], [], [], collections.defaultdict(dict)
    pois = [p for p in jl(OUT + '/pois.json') if p['b'] < min(f for f, _ in todo.values())]
    for name, (first, zone) in todo.items():
        looks = jl(f'tools/regions/{name}.json').get('looks', {})
        if not only and name == list(DISTRICTS)[-1]: before = {'name': name, 'tiles': n0 + len(tiles), **{k: [len(nav[k]['n']) // 2, len(nav[k]['e'])] for k in ('car', 'ped')}}
        D = f'data/cache/{name}'; W = jl(D + '/world.json'); rect = (W['x0'], W['z0'], W['x0'] + W['w'] * 2, W['z0'] + W['h'] * 2); fine = sampler(W, np.fromfile(D + '/terrain.bin', '<u2'))
        ks = [(i, j) for i in range(math.ceil(rect[0] / CH), int(rect[2] // CH)) for j in range(math.ceil(rect[1] / CH), int(rect[3] // CH)) if not play.contains(Point(i * CH + 64, j * CH + 64)) and not ((i, j) in have and [i, j] not in was['chunks'] and box(i * CH, j * CH, i * CH + CH, j * CH + CH).intersection(box(*town)).area > .85 * CH * CH)]; mine = set(ks); n = collections.Counter()
        for i, j in ks:
            f = f'{D}/c/{i}_{j}.json'; c = jl(f) if os.path.exists(f) else {}
            for b in c.get('b', []):
                b['i'] += first
                if b['e'] == 9 and b['tp'] == 9 and b['s'] in ('house', 'brick', 'panel'): newer(b)
            if 'a' in c: c['a'] = [a for a in c['a'] if a['k'] != 'U']      # business land is not all concrete: make_airports.py lays the lots
            for r in c.get('r', []): r['k'] = 'A' if r['k'] == 'C' and r['c'] not in ('foo', 'pat', 'ste', 'ped') else r['k']      # 'paved' is asphalt here, as in town
            for b in c.get('b', []): b.update(looks.get(str(b['i'] - first), {}))
            if 'v' in c: c['v'] = [v for v in c['v'] if len(v) > 3 or part('car', *v[:2]) < KERB_CARS]
            t = np.array(c.get('t', []), float).reshape(-1, 5)
            if len(t): c['t'] = [v for q, y in zip(t.tolist(), fine(t[:, 0], t[:, 1])) if y > M['lake'] + .3 for v in q]
            if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in ('streetlamp', 'signal') and not (p[0] == 'busstop' and min(math.hypot(q[2] - p[1], q[3] - p[2]) for q in BUS) > 70)]   # process.py's guesses; the city's real ones are polelamp, and signals need their place in nav.json. A shelter no bus of the timetable calls at would offer rides it cannot give (src/regions/pa/hop.ts)
            if (i, j) in have:      # what the town's tools have set up in the strip it had here
                old = jl(f'{OUT}/c/{i}_{j}.json'); c['mk'] = old.get('mk', []); c['p'] = [p for p in old.get('p', []) if p[0] == 'signfoot'] + [p for p in c.get('p', []) if p[0] != 'signfoot']
            c = {k: v for k, v in c.items() if v}; jd(f'{OUT}/c/{i}_{j}.json', c); n.update({k: len(v) for k, v in c.items()})
            # its ground, unless the town's own 2 m ground covers it
            here = box(i * CH, j * CH, i * CH + CH, j * CH + CH)
            if inner.contains(here) or (i, j) in have_tile: continue
            u = np.arange(NT) * CELL; X, Z = np.meshgrid(i * CH + u, j * CH + u); h = fine(X, Z); fade = np.ones_like(h)
            for di, dj, d in ((-1, 0, X - i * CH), (1, 0, i * CH + CH - X), (0, -1, Z - j * CH), (0, 1, j * CH + CH - Z), *((a, b, np.hypot(X - (i + (a > 0)) * CH, Z - (j + (b > 0)) * CH)) for a in (-1, 1) for b in (-1, 1))):
                k = (i + di, j + dj)
                if k in mine or k in have_tile or box(k[0] * CH, k[1] * CH, k[0] * CH + CH, k[1] * CH + CH).intersects(inner): continue
                t = np.clip(d / RIM, 0, 1); fade = np.minimum(fade, t * t * (3 - 2 * t))
            h = h * fade + coarse(X, Z) * (1 - fade); lo = math.floor(h.min() * 100) / 100 - .01; st = max(.002, math.ceil((h.max() - lo + .02) / 65535 * 1e5) / 1e5)
            tiles.append(np.round((h - lo) / st).clip(0, 65535).astype('<u2')); R['b'].append([round(lo, 2), st]); R['k'].append([i, j])
        here = {b['i'] for i, j in ks for b in jl(f'{OUT}/c/{i}_{j}.json').get('b', [])}; homes = {b['i'] for i, j in ks for b in jl(f'{OUT}/c/{i}_{j}.json').get('b', []) if plain(b) in ('home', 'shed')}; hung = set()      # its shop signs (place_business.py), one of a name on each building
        for p in jl(D + '/pois.json'):
            b = p['b'] + first
            if b in here - homes and (b, p['n']) not in hung: hung.add((b, p['n'])); pois.append({**p, 'b': b})
        new += ks; core = box(*rect); got = {}
        for k in ('car', 'ped'): *got[k], c = tie(nav[k]['n'], nav[k]['e'], jl(D + '/nav.json')[k], core, nav.get('sig', []) if k == 'car' else []); cuts[name][k] = {i: e for i, e in c.items()}
        zones.append(box(*zone)); print(name, len(ks), 'chunks', dict(n), 'streets and paths added, dropped', got)
    M['chunks'] = [c for c in M['chunks'] if c not in [list(k) for k in new]] + [list(k) for k in new]; cut = lambda names: {k: {i: e for n in reversed(list(names)) for i, e in cuts[n][k].items()} for k in ('car', 'ped')}
    M['joined'] = {**whole, **({} if only else {'cut': cut([n for n in todo if n != before['name']])}), 'chunks': kept + [list(k) for k in new], 'last': {**(was if only else {**before, 'chunks': []}), 'chunks': [list(k) for k in ks], 'cut': cut([name])}}
    clear(new); uses(new, lambda i: i >= min(f for f, _ in todo.values())); print('evergreens 1, round garden ones 3, the rest 0:', kinds(play, new))
    np.concatenate([rb] + [t.ravel() for t in tiles]).tofile(OUT + '/ridge.bin'); jd(OUT + '/world.json', M); jd(OUT + '/nav.json', nav); save(OUT + '/pois.json', pois)
    f = 'src/regions/pa/reach.ts'; s = open(f, encoding='utf8').read(); m = re.search(r'pa: (\[\[.*?\]\])', s); z = unary_union([Polygon(json.loads(m.group(1))).buffer(0)] + [q.union(play.intersection(q.buffer(60))) for q in zones])
    assert z.geom_type == 'Polygon', 'a district does not touch the town'
    ring = [[round(x), round(y)] for x, y in z.exterior.coords[:-1]]; ring = [p for k, p in enumerate(ring) if p != ring[k - 1]]      # an edge of no length has no direction
    s = s.replace(m.group(1), json.dumps(ring, separators=(',', ':'))); s = s.replace('a band along the road.\n', 'a band along the road.\n// tools/pa/join_districts.py adds the outlying districts.\n') if 'join_districts' not in s else s; open(f, 'w', encoding='utf8').write(s)
    print('tiles', len(tiles), 'ridge.bin', os.path.getsize(OUT + '/ridge.bin'), 'reach', round(z.area / 1e6, 1), 'km2')


if __name__ == '__main__': main()
