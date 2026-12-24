"""Grades the roads of a region's built map into its ground (terrain.bin), as a road crew would: along its length a road climbs in one smooth
line instead of following every lump of the lidar survey, across its width it lies level, and the land beside it is cut or filled to meet it.
The land beside a street also ends a kerb's height above it, so streets lie in the ground rather than on it. Car parks are smoothed the same way.

All roads are solved together as one surface on the 2 m ground grid, so junctions meet without steps. Each cell is held to the survey by a
weight that lets go of outliers, and to its neighbours by stiffness against bending (SMOOTH: the length in metres below which bumps go) and
against leaning sideways. Where a road runs onto a bridge it is held to the bridge deck's height.

Run from the repository root after process.py and any other tool that changes the ground, with REGION set. It refuses to grade a map twice:
world.json gets "graded", and process.py writes a new one.   REGION=pa REGION_ANY_DIR=1 python tools/grade_roads.py"""
import json, glob, sys, math, numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
from scipy import ndimage as ndi
from region import R as REGION
O = REGION['out']; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')
SMOOTH = {'pri': 70, 'sec': 70, 'ter': 65, 'unc': 60, 'mot': 80, 'res': 52, 'liv': 44, 'ser': 40}; LOT = 32
LEVEL = 6; LOOSE = .35      # stiffness against leaning sideways; metres off the survey at which a cell starts to count as an outlier
MARGIN = .7                 # the level part reaches this far past the tarmac
KERB, KERB_RUN = .14, 2.    # the land beside a street ends this much above it, reached this far from its edge
SLOPE, CUT = 2., (3., 16.)  # banks: metres out per metre of cut or fill, and how short or long a bank may be

M = json.load(open(f'{O}/world.json', encoding='utf8'))
if M.get('graded'): sys.exit('this map is graded already: rebuild it with process.py first')
W, H, X0, Z0 = M['w'], M['h'], M['x0'], M['z0']; C = M['cell']
z = np.fromfile(f'{O}/terrain.bin', '<u2').reshape(H, W) * M['hs'] + M['hmin']
cx = lambda x: (np.asarray(x) - X0) / C - .5; cz = lambda v: (np.asarray(v) - Z0) / C - .5


def sample(g, x, v): return ndi.map_coordinates(g, [cz(v), cx(x)], order=1, mode='nearest')


roads, lots, decks, builds, chunks = {}, [], [], [], {}
for f in sorted(glob.glob(f'{O}/c/*.json')):
    c = chunks[f] = json.load(open(f, encoding='utf8'))
    for r in c.get('r', []):
        if r['c'] not in FOOT and not r.get('x'): roads[(r['c'], r['w'], tuple(r['p']))] = r
    lots += [a for a in c.get('a', []) if a['k'] == 'P']; decks += [(f, d) for d in c.get('d', [])]; builds += c.get('b', [])

# 1. which cells are road: the distance to the nearest road's edge, that road's direction and stiffness
edge = np.full((H, W), 99., np.float32); street = np.full((H, W), 99., np.float32); stiff = np.zeros((H, W), np.float32); dx = np.zeros((H, W), np.float32); dz = np.zeros((H, W), np.float32); mixed = np.zeros((H, W), bool)
REACH = CUT[1] + 4
for r in roads.values():
    p = np.array(r['p']).reshape(-1, 2); hw = r['w'] / 2; k = SMOOTH.get(r['c'], 40)
    for (ax, az), (bx, bz) in zip(p[:-1], p[1:]):
        L = math.hypot(bx - ax, bz - az)
        if L < .05: continue
        ux, uz = (bx - ax) / L, (bz - az) / L; m = hw + REACH
        i0, i1 = max(0, math.floor(cx(min(ax, bx) - m))), min(W, math.ceil(cx(max(ax, bx) + m)) + 1); j0, j1 = max(0, math.floor(cz(min(az, bz) - m))), min(H, math.ceil(cz(max(az, bz) + m)) + 1)
        if i0 >= i1 or j0 >= j1: continue
        X = X0 + (np.arange(i0, i1) + .5) * C - ax; Y = (Z0 + (np.arange(j0, j1) + .5) * C - az)[:, None]; t = np.clip(X * ux + Y * uz, 0, L); d = np.hypot(X - ux * t, Y - uz * t) - hw
        s = (slice(j0, j1), slice(i0, i1)); on = d < MARGIN
        mixed[s] |= on & (edge[s] < MARGIN) & (np.abs(dx[s] * ux + dz[s] * uz) < .9)   # where roads cross there is no one direction to be level across
        stiff[s] = np.where(on, np.maximum(stiff[s], k), stiff[s]); n = d < edge[s]; edge[s] = np.where(n, d, edge[s]); dx[s] = np.where(n, ux, dx[s]); dz[s] = np.where(n, uz, dz[s])
        if not r.get('sv') and r['c'] != 'ser': street[s] = np.minimum(street[s], d)
road = edge < MARGIN


def stamp(ring, holes=()):
    """Cells whose middle is inside a polygon: (slices, mask)."""
    p = np.array(ring).reshape(-1, 2); i0, i1 = max(0, math.floor(cx(p[:, 0].min()))), min(W, math.ceil(cx(p[:, 0].max())) + 1); j0, j1 = max(0, math.floor(cz(p[:, 1].min()))), min(H, math.ceil(cz(p[:, 1].max())) + 1)
    if i0 >= i1 or j0 >= j1: return None
    X, Y = np.meshgrid(X0 + (np.arange(i0, i1) + .5) * C, Z0 + (np.arange(j0, j1) + .5) * C); m = np.zeros(X.shape, bool)
    for q in [ring, *(holes or ())]:
        q = np.array(q).reshape(-1, 2)
        for (ax, az), (bx, bz) in zip(q, np.roll(q, -1, 0)):
            if az != bz: m ^= ((az > Y) != (bz > Y)) & (X < (bx - ax) * (Y - az) / (bz - az) + ax)
    return (slice(j0, j1), slice(i0, i1)), m


inb = np.zeros((H, W), bool); lot = np.zeros((H, W), bool)
for b in builds:
    q = stamp(b['p'], b.get('h'))
    if q: inb[q[0]] |= q[1]
for a in lots:
    q = stamp(a['p'], a.get('h'))
    if q: lot[q[0]] |= q[1]
lot &= ~inb & ~road; stiff[lot] = LOT
dry = z > M['lake'] + .15; mask = (road | lot) & dry
# 2. bridges: the road's last cells before a deck take the deck's height
def ends():
    """Both ends of every road bridge, each with the point before it. The survey is cut away under a bridge and its first returns catch trees, so a deck's ends
    (and all of a short creek bridge) can be metres off: they are set to the height of the road 6 to 12 m before the bridge, blended in along the deck."""
    cars = [(f, d, np.array(d['p']).reshape(-1, 3)) for f, d in decks if d['c'] not in FOOT]; tips = [(q[i][[0, 2]], k) for k, (_, _, q) in enumerate(cars) for i in (0, -1)]; res, files = [], {}
    for k, (f, d, p) in enumerate(cars):
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p[:, [0, 2]], axis=0).T))]); fix = np.zeros(len(p)); at = []
        for i, j in ((0, 1), (-1, -2)):
            u = (p[i] - p[j])[[0, 2]]; u = u / (np.hypot(*u) or 1); q = p[i][[0, 2]] + u * np.arange(6, 13, 2)[:, None]; on = ndi.map_coordinates(mask.astype(np.uint8), [np.rint(cz(q[:, 1])), np.rint(cx(q[:, 0]))], order=0) > 0
            joined = any(m != k and np.hypot(*(t - p[i][[0, 2]])) < 3 for t, m in tips); at.append(None if joined or on.sum() < 2 else float(np.median(sample(z, q[on, 0], q[on, 1]))))
        if s[-1] < 40 and None not in at: y = np.interp(s, [0, s[-1]], at)
        else:
            run = min(40, s[-1] / 2); y = p[:, 1].copy()
            for h_, d_, y_ in ((at[0], s, p[0, 1]), (at[1], s[-1] - s, p[-1, 1])):
                if h_ is not None: y = y + (h_ - y_) * np.clip(1 - d_ / run, 0, 1)
        if np.abs(y - p[:, 1]).max() > .25:
            print('  bridge at', p[0][[0, 2]].round(), 'ends', p[[0, -1], 1].round(1), '->', y[[0, -1]].round(1)); p[:, 1] = y; d['p'] = [round(float(v), 2) for v in p.ravel()]; files[f] = 1
        for i, j, h_ in ((0, 1, at[0]), (-1, -2, at[1])):
            if h_ is not None: res.append(((np.append(p[i], d['w']), p[j]),))
    for f in files: json.dump(chunks[f], open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    return res


want, hold = z.copy(), np.ones((H, W)); under = np.full((H, W), np.inf); pins = 0; tips = ends()
for _, d in decks:
    p = np.array(d['p']).reshape(-1, 3)
    for a, b in zip(p[:-1], p[1:]):   # the ground may not be filled up through a deck
        L = math.hypot(*(b - a)[[0, 2]]); n = max(2, int(L / .7)); hw = d['w'] / 2 + .6
        if L < .05: continue
        t = np.linspace(0, 1, n)[:, None]; o = np.arange(-hw, hw + .1, .7); nx, nz = -(b - a)[2] / L, (b - a)[0] / L; q = a + (b - a) * t
        jj, ii = np.rint(cz(q[:, 2:3] + nz * o)).astype(int), np.rint(cx(q[:, 0:1] + nx * o)).astype(int); ok = (ii >= 0) & (ii < W) & (jj >= 0) & (jj < H); np.minimum.at(under, (jj[ok], ii[ok]), np.broadcast_to(q[:, 1:2], ii.shape)[ok])
for d in tips:
    for e, i in d:
        out = (e[:3] - i)[[0, 2]]; out = out / (np.hypot(*out) or 1); j0, i0 = int(cz(e[2])), int(cx(e[0])); s = (slice(max(0, j0 - 6), j0 + 8), slice(max(0, i0 - 6), i0 + 8))
        if not (6 < j0 < H - 8 and 6 < i0 < W - 8): continue
        Y, X = np.mgrid[s]; X = X0 + (X + .5) * C - e[0]; Y = Z0 + (Y + .5) * C - e[2]; al = X * out[0] + Y * out[1]; ac = np.abs(X * out[1] - Y * out[0]); g = (al > -2) & (al < 3.5) & (ac < e[3] / 2 + 1.5) & mask[s]
        want[s] = np.where(g, e[1] + .03, want[s]); hold[s] = np.where(g, 60, hold[s]); pins += bool(g.any())
# 3. solve
ix = np.full((H, W), -1, np.int64); N = int(mask.sum()); ix[mask] = np.arange(N); a_ = (np.sqrt((stiff / (2 * np.pi * C)) ** 4))
rows = []


def term(cells, coef, wt):
    """Rows sum(coef * h) = 0 for every place where all the cells are road."""
    n = wt.size; r = np.repeat(np.arange(n), len(coef)); rows.append(sp.csr_matrix(((np.array(coef).T * wt[:, None]).ravel() if np.ndim(coef[0]) else (np.array(coef)[None] * wt[:, None]).ravel(), (r, np.array(cells).T.ravel())), shape=(n, N)))


def triple(a, b, c, sa, sb, sc):
    ok = (a >= 0) & (b >= 0) & (c >= 0); term([a[ok], b[ok], c[ok]], [1, -2, 1], np.minimum(np.minimum(sa, sb), sc)[ok])


triple(ix[:, :-2], ix[:, 1:-1], ix[:, 2:], a_[:, :-2], a_[:, 1:-1], a_[:, 2:]); triple(ix[:-2], ix[1:-1], ix[2:], a_[:-2], a_[1:-1], a_[2:])
q4 = [ix[:-1, :-1], ix[:-1, 1:], ix[1:, :-1], ix[1:, 1:]]; ok = np.logical_and.reduce([q >= 0 for q in q4]); term([q[ok] for q in q4], [1, -1, -1, 1], (a_[:-1, :-1] * math.sqrt(2))[ok])
lv = ok & (road & ~mixed)[:-1, :-1]; nx, nz = -dz[:-1, :-1][lv], dx[:-1, :-1][lv]   # level across: the slope along the road's normal, from the four cells of a square
term([q[lv] for q in q4], [(-nx - nz) / 2, (nx - nz) / 2, (-nx + nz) / 2, (nx + nz) / 2], np.full(nx.size, math.sqrt(LEVEL)))
A = sp.vstack(rows).tocsr(); K = (A.T @ A).tocsr(); y = want[mask]; w0 = hold[mask]; h = y.copy(); print('road cells', N, 'bridge ends', pins, flush=True)
for it in range(4):
    w = w0 * np.where(w0 > 1, 1, 1 / (1 + ((h - y) / LOOSE) ** 2)) if it else w0
    S = K + sp.diags(w); D = sp.diags(1 / S.diagonal()); h, bad = cg(S, w * y, x0=h, rtol=2e-5, maxiter=400, M=D); print(' pass', it, 'moved', round(float(np.abs(h - y).mean()), 3), 'm on average', 'NOT SOLVED' if bad else '', flush=True)
out = z.copy(); out[mask] = h
# 4. banks: land beside the road is cut or filled back to the survey, and stands a kerb above a street
P = np.argwhere(mask); jj, ii = np.where(~mask & dry); dist, k = cKDTree(P).query(np.column_stack([jj, ii]), distance_upper_bound=REACH / C); f = np.isfinite(dist); jj, ii, dist, k = jj[f], ii[f], dist[f] * C, k[f]
idx = np.minimum(k[:, None], N - 1); near = h[idx[:, 0]]; nat = z[jj, ii]
# the height of the road beside a cell: the mean of the nearest few, so the bank does not copy the grid's steps
dd, kk = cKDTree(P).query(np.column_stack([jj, ii]), 5); wt = 1 / np.maximum(dd, .5) ** 2; near = (h[kk] * wt).sum(1) / wt.sum(1)
sd = np.maximum(0, np.where(edge[jj, ii] < 90, np.minimum(edge[jj, ii] - MARGIN, dist), dist)); sd = np.where(lot[P[k][:, 0], P[k][:, 1]], dist - 1, sd).clip(0)
rise = np.where(street[jj, ii] < 90, KERB * np.clip((street[jj, ii] - .1) / KERB_RUN, 0, 1), 0) * (sd < 99); off = nat - near; run = np.clip(np.abs(off) * SLOPE, *CUT); t = np.clip(sd / run, 0, 1); t = t * t * (3 - 2 * t)
g = near + rise + (off - rise) * t; g = np.where(near + rise > nat, np.maximum(g, nat), g)
u = under[jj, ii]; g = np.where((g > nat) & np.isfinite(u), np.maximum(nat, np.minimum(g, u - .25)), g); out[jj, ii] = g
np.round((out - M['hmin']) / M['hs']).clip(0, 65535).astype('<u2').tofile(f'{O}/terrain.bin')
M['graded'] = 1; M.pop('walks', None); open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
ch = np.abs(out - z)[mask]; print('road moved: median', round(float(np.median(ch)), 2), '95%', round(float(np.percentile(ch, 95)), 2), 'most', round(float(ch.max()), 2), 'm')
for b in np.argsort(-np.abs(h - y))[:4000:400]: print('  ', round(X0 + (P[b][1] + .5) * C), round(Z0 + (P[b][0] + .5) * C), round(float(h[b] - y[b]), 2))
doors = [(e[0] + e[2], e[1] + e[3]) for b in builds for e in b.get('en', [])]; a = np.array(doors); d = np.abs(sample(out, *a.T) - sample(z, *a.T)); print('doorsteps', len(a), 'moved over 0.3 m:', int((d > .3).sum()), 'most', round(float(d.max()), 2))
