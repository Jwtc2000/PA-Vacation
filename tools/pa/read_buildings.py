"""Finds which buildings of Port Angeles the map lacks, has too many or draws in the wrong shape, from the city's building survey (fetch_city.py) checked against the 2017 lidar.
New: the city has it and the map does not, and either the lidar shows its roof or the ground there was bare in 2017, so it was built since. Shape: the city's outline covers the roof
in the lidar far better than the map's. Gone (looked at one by one, GONE below): traced before the lidar was flown, which shows bare ground, or marked demolished by the city.
Run from the repository root after make_outlines.py and lidar_grid.py; a minute. Adds `new`, `shape` and `gone` to tools/regions/pa-outlines.json.   python tools/pa/read_buildings.py"""
import collections, glob, json, math, multiprocessing as mp, re, zlib
import cv2, numpy as np
from scipy import ndimage as ndi
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
import read_outlines as ro
from back_walls import FRONTS, PLAIN
from make_buildings import blocked, ground_of
from read_roofs import solve
from read_outlines import C, H, STAY, W, X0, Z0, fill, pairs, poly

J, MADE, FRONT = ('tools/regions/pa-%s.json' % k for k in ('outlines', 'roofs', 'porches')); CITY = 3_000_000; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
GONE = {108, 264, 336, 372, 712, 719, 844, 869, 881, 921, 1201,         # traced in 2015, bare ground in 2017
        10056, 4185, 4164, 7103, 2481, 894, 5375,                        # demolished, says the city
        1251565, 1016386, 1638670, 1683453, 1538658, 1004917,    # shapes a computer took for buildings: a lawn, a lot, a parked truck
        3161497,                                                 # a strip of lawn along the end of the flats
        4191, 11469}                                             # drawn twice: 279 and 245 are the same buildings
OUTSIDE = {(3637, 1602): ('industrial', '#8a3a30')}      # beyond the play area but in plain sight from it: red storage sheds
WATER = ('Boathouse',); NOT = ('Deck', 'Pier', 'Dock', 'Tank', 'Pump station', 'Control')
HOUSE = ['#8fa0a6', '#c9c3b2', '#6d7f72', '#b9a488', '#7a5f52', '#dcd8cc', '#556573', '#a77b5d', '#8a8f7d', '#e3dccb', '#4d5a55', '#b0b7b5', '#7d8ea3', '#c2b280']; ROOFS = ['#5d5f62', '#6a655f', '#4f5357', '#74706a']
flat = lambda P: [round(float(v), 2) for q in P.exterior.coords[:-1] for v in q[:2]]


def window(P, far=3):
    x0, z0, x1, z1 = P.buffer(far).bounds; j0, i0, j1, i1 = int((x0 - X0) / C), int((z0 - Z0) / C), int((x1 - X0) / C) + 1, int((z1 - Z0) / C) + 1
    return None if i0 < 0 or j0 < 0 or i1 > H or j1 > W else (i0, j0, i1, j1)


def cover(P):
    """The share of an outline that is roof in the lidar, the share where anything stands over 1.7 m, and the roof's middle height."""
    w = window(P)
    if not w: return 0., 1., 0.
    s = np.s_[w[0]:w[2], w[1]:w[3]]; m = np.zeros((w[2] - w[0], w[3] - w[1]), np.uint8); fill(m, P, X0 + w[1] * C, Z0 + w[0] * C); m = m > 0
    if np.isnan(GROUND[s]).all(): return 0., 1., 0.
    h = TOP[s] - np.nanmedian(GROUND[s]); on = m & ro.R[s] & ~np.isnan(h)
    return float(on.sum() / max(1, m.sum())), float((m & (h > 1.7)).sum() / max(1, m.sum())), float(np.median(h[on])) if on.sum() > 4 else 0.


def fits(P, Q, others):
    """How well each of two outlines covers the roof: what both cover over what either does."""
    w = window(P.union(Q))
    if not w: return 0, 0
    r = ndi.binary_closing(np.pad(np.array(ro.R[w[0]:w[2], w[1]:w[3]]), 2), np.ones((3, 3)))[2:-2, 2:-2]; ox, oz = X0 + w[1] * C, Z0 + w[0] * C; o = np.zeros(r.shape, np.uint8)
    for t in others: fill(o, t, ox, oz)
    M = []
    for p in (P, Q): m = np.zeros((r.shape[0] * 4, r.shape[1] * 4), np.uint8); fill(m, p, ox, oz, 4); M.append(m > 0)
    r = np.kron(r & (o == 0) & ndi.binary_dilation((M[0] | M[1])[::4, ::4], iterations=5), np.ones((4, 4), bool)); return [float((m & r).sum() / max(1, (m | r).sum())) for m in M]


def compare(job): return fits(*job)


def main():
    global TOP, GROUND
    ro.R = ro.roofs(); D = json.load(open(J, encoding='utf8')); TOP, GROUND = (np.load(f'data/cache/grid/{k}.npy', mmap_mode='r') for k in ('one', 'ground')); n = collections.Counter(); B, ways, own = {}, [], set(STAY) | {236, 350} | {int(i) for i in re.findall(r'(\d+): \[', re.search(r'STAND_INS.*', open('src/regions/pa/parks/lots.ts', encoding='utf8').read())[0])} | {i for i, _ in FRONTS + PLAIN}      # walls told apart by number, a hand-made model, rooms inside
    F = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))]
    for c in F:
        for b in c.get('b', []): B.setdefault(b['i'], b)
        ways += [LineString(pairs(r['p'])).buffer(r['w'] / 2) for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]
    for k in ('new', 'shape', 'gone'): assert not D.get(k) or not any(int(i) in B for i in D.get('new', {})), 'these buildings are in the map already: take main\'s chunks from before'
    kinds = json.load(open('tools/regions/pa-wall-kinds.json', encoding='utf8'))['walls']; mot = json.load(open('tools/regions/pa-motels.json', encoding='utf8')); own |= {int(i) for i, w in kinds.items() if len(w) > 2} | {int(i) for q in ('motels', 'flats') for i in mot[q]} | {i for i, b in B.items() if b.get('mo') or b.get('ro') or b.get('fu') or b['s'] in ('canopy', 'firehall')}
    B = {i: b for i, b in B.items() if i not in GONE}; ids = list(B); PP = [poly(B[i]) for i in ids]; T = STRtree(PP); RT = STRtree(ways); w = json.load(open('public/data-pa/world.json', encoding='utf8')); play = Polygon(pairs(w['play'])); A = []
    for q in json.load(open('data/raw-pa/city.json', encoding='utf8'))['building']:
        t = q['t']; g = Polygon(max(q['r'], key=len)).buffer(0)
        if t['Status'] == 'Active' and t['BldgType'] == 'Building' and t['BldgSubtype'] not in NOT + WATER and g.geom_type == 'Polygon' and g.area > 7 and (play.contains(g) or any(g.contains(Point(q)) for q in OUTSIDE)): A.append((g, t['BldgSubtype']))
    new, taken = {}, []
    for g, kind in sorted(A, key=lambda t: -t[0].area):
        if sum(PP[k].intersection(g).area for k in T.query(g)) > .08 * g.area: continue
        g = g.simplify(.12)
        if any(ways[k].intersects(g) for k in RT.query(g)) or any(q.intersection(g).area > .3 for q in taken): n['missing, but on a street or on another'] += 1; continue
        on, up, h = cover(g); thin = g.area / max(1e-6, g.length) < .55
        if thin: n['missing, but only a strip'] += 1; continue
        if any(g.contains(Point(q)) for q in OUTSIDE): how, h = 'beyond the play area', 4.5
        elif on > .45: how = 'roof in the lidar'
        elif up < .06: how, h = 'built since 2017', 0
        else: n['missing, but the lidar is not clear'] += 1; continue
        c = g.representative_point(); i = CITY + zlib.crc32(('%d,%d' % (round(c.x * 2), round(c.y * 2))).encode()) % 1_000_000
        if i in B or str(i) in new: continue
        s = 'shed' if kind in ('Storage', 'Garage') or g.area < 62 else 'house' if g.area < 330 else 'store'; e = float(np.clip(h, 2.3, 3.2 if s == 'shed' and g.area < 45 else 9)) if h else (2.5 if s == 'shed' else 3.1 if s == 'house' else 4.4)
        new[str(i)] = {'s': s, 'e': round(e, 2), 'c': HOUSE[i % 14], 'rc': ROOFS[i % 4], 'p': flat(g)}
        for q in OUTSIDE: new[str(i)].update(zip('sc', OUTSIDE[q]) if g.contains(Point(q)) else ())
        taken.append(g); n['new, ' + how] += 1
    # outlines that miss the roof: the city's pieces that lie mostly in one building make up its better outline
    mine = collections.defaultdict(list)
    for j, (g, _) in enumerate(A):
        a, k = max(((PP[k].intersection(g).area, int(k)) for k in T.query(g)), default=(0, -1))
        if a > .3 * g.area or k >= 0 and a > .4 * PP[k].area: mine[k].append(g)
    jobs, who = [], []
    for k, L in mine.items():
        if ids[k] in own or B[ids[k]].get('h') or B[ids[k]].get('bg'): continue
        g = unary_union([q.buffer(.15, join_style='mitre') for q in L]).buffer(-.15, join_style='mitre').simplify(.15)
        if g.geom_type != 'Polygon' or g.interiors: continue
        near = [PP[t] for t in T.query(g.union(PP[k]).buffer(3)) if t != k]
        if any(ways[q].intersection(g).area > ways[q].intersection(PP[k]).area + .5 for q in RT.query(g)) or sum(q.intersection(g).area for q in near) > .3 or any(q.intersects(g) for q in taken): continue
        jobs.append((PP[k], g, near)); who.append(k)
    with mp.Pool(4) as p: S = p.map(compare, jobs, chunksize=60)
    shape = {}
    for k, (_, g, _), (a, b) in zip(who, jobs, S):
        if b > a + .1 and b > .7: shape[str(ids[k])] = [*B[ids[k]]['p'][:2], *flat(g)]; n['redrawn'] += 1; gain.append((a, b))
    a = np.array(gain); print(dict(n)); print('redrawn outlines cover %.0f%% of the roof they share, before %.0f%%' % (100 * a[:, 1].mean(), 100 * a[:, 0].mean()))
    Q = {int(i): poly(v) for i, v in new.items()} | {int(i): Polygon(pairs(v[2:])).buffer(0) for i, v in shape.items()}
    for i in blocked(dict(enumerate(F)), Q, {int(i): poly(B[int(i)]) for i in shape}): new.pop(str(i), 0); shape.pop(str(i), 0); n['something fixed in the way'] += 1
    # their roofs, the way read_roofs.py measures them, from the half-metre grid
    ground = ground_of(w); todo, home, was = [], set(), json.load(open(MADE, encoding='utf8'))
    for i, v in [(int(i), v) for i, v in new.items()] + [(int(i), {'p': v[2:], 's': B[int(i)]['s'], 'e': B[int(i)]['e']}) for i, v in shape.items()]:
        P = poly(v); s = window(P, 1); b = {'i': i, 'p': v['p'], 'e': v['e'], 'g': min(ground(*q) for q in pairs(v['p'])), 'r': {}}; home |= {i} if v['s'] == 'house' else set()
        if not s or v['s'] == 'canopy' or P.area < 30: continue
        t = np.array(TOP[s[0]:s[2], s[1]:s[3]]); a, d = np.nonzero(~np.isnan(t)); todo.append((b, np.stack([0 * a, X0 + (s[1] + d + .5) * C, Z0 + (s[0] + a + .5) * C, t[a, d], 0 * a + 1], 1), (0, 0)))
    with mp.Pool(4) as p: S = {str(i): r for i, r, _, *e in p.map(solve, todo, chunksize=8) if r and e[0] <= .6 and (int(i) in home or not any(q[6] == 2 for q in r) or i in new and new[i]['s'] == 'store' or i in shape and B[int(i)]['s'] != 'shed')}
    for k in ('roofs', 'shops'): was[k] = {i: v for i, v in was[k].items() if i not in shape and i not in new and int(i) not in GONE} | {i: v for i, v in S.items() if (int(i) in home) == (k == 'roofs')}
    n['roofs measured'] = len(S); print(dict(n)); open(MADE, 'w').write('{"about":' + json.dumps(was['about']) + ',\n' + ',\n'.join(f'"{k}":{{\n' + ',\n'.join(f'"{i}":' + json.dumps(v, separators=(',', ':')) for i, v in sorted(was[k].items(), key=lambda q: int(q[0]))) + '}' for k in ('roofs', 'shops')) + '}\n')
    q = json.load(open(FRONT, encoding='utf8')); old = {int(i) for i in shape} | GONE; q['seen'] = [i for i in q['seen'] if i not in old]; q['found'] = [t for t in q['found'] if t[0] not in old]      # porches that name a wall by its number
    d = lambda v: json.dumps(v, separators=(',', ':')); open(FRONT, 'w', encoding='utf8').write('{"about":' + json.dumps(q['about']) + ',\n"seen":' + d(q['seen']) + ',\n"found":[\n' + ',\n'.join(map(d, q['found'])) + '\n]}\n')
    D.update(new=new, shape=shape, gone=sorted(GONE)); D['about'] = D['about'].split(' new:')[0] + ' new: buildings the map lacked, from the city\'s survey. shape: first corner before, then the better outline. gone: ids of buildings that do not stand.'
    open(J, 'w', encoding='utf8').write('{\n' + ',\n'.join(json.dumps(k) + ':' + ('{\n' + ',\n'.join(f'"{i}":' + json.dumps(v, separators=(',', ':')) for i, v in x.items()) + '}' if isinstance(x, dict) else json.dumps(x, separators=(',', ':'))) for k, x in D.items()) + '}\n')


gain = []
if __name__ == '__main__': main()
