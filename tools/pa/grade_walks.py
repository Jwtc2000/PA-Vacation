"""Lays the sidewalks and public stairs of Port Angeles into its ground (terrain.bin), as tools/grade_roads.py does with the streets. A sidewalk drawn straight onto
the lidar survey leans with the hill and copies every lump of the lawn beside it. Here it climbs in one smooth line and lies nearly level across, the lawn or bank
beside it is cut or filled to meet it, and the ground under a public stair is taken down so that the flight is straight, and trees and bicycle racks on its steps go.

Streets, lots, creeks, water and the ground under buildings keep their height. Sidewalks are held to the survey like streets, with a weight that lets go of outliers.
Run from the repository root after everything else that changes the ground (grade_roads.py, shore_floor.py) and before tools/skate/make_rails.py; needs numpy and scipy, 1 minute.
It keeps its own mark in world.json ("walks") and refuses a second run; grade_roads.py takes the mark away.   python tools/pa/grade_walks.py"""
import json, glob, math, sys, numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
from scipy import ndimage as ndi
O = 'public/data-pa'; FOOT = ('foo', 'pat', 'ped', 'cyc')
SMOOTH, TRAIL = 40, 20      # lengths in metres below which bumps go, on sidewalks and on other paths
LEVEL, LOOSE = 10, .3       # stiffness against leaning sideways; metres off the survey at which a cell starts to count as an outlier
MARGIN = 1.5                # the level part reaches this far past the edge: the game's ground is a 2 m grid between these cells
SLOPE, BANK = 2., (2., 9.)  # banks: metres out per metre of cut or fill, and how short or long one may be
CROSS, KERB = .02, .14      # a sidewalk beside a street falls this much towards it, and starts this far above it

M = json.load(open(f'{O}/world.json', encoding='utf8'))
if M.get('walks'): sys.exit('the sidewalks are graded already: start again from the ground of grade_roads.py')
W, H, X0, Z0, C = M['w'], M['h'], M['x0'], M['z0'], M['cell']; z = np.fromfile(f'{O}/terrain.bin', '<u2').reshape(H, W) * M['hs'] + M['hmin']
cx = lambda x: (np.asarray(x) - X0) / C - .5; cz = lambda v: (np.asarray(v) - Z0) / C - .5; at = lambda x, v: ndi.map_coordinates(z, [cz(v), cx(x)], order=1, mode='nearest')


def window(p, m):
    i0, i1 = max(0, math.floor(cx(p[:, 0].min() - m))), min(W, math.ceil(cx(p[:, 0].max() + m)) + 1); j0, j1 = max(0, math.floor(cz(p[:, 1].min() - m))), min(H, math.ceil(cz(p[:, 1].max() + m)) + 1)
    return None if i0 >= i1 or j0 >= j1 else ((slice(j0, j1), slice(i0, i1)), X0 + (np.arange(i0, i1) + .5) * C, (Z0 + (np.arange(j0, j1) + .5) * C)[:, None])


def edges(rings, X, Y):
    """Distance to the nearest edge of some rings, that edge's direction and length, and which places are inside."""
    d = np.full((Y.size, X.size), 99.); ux = np.zeros_like(d); uz = np.zeros_like(d); ln = np.zeros_like(d); m = np.zeros(d.shape, bool)
    for q in rings:
        for (ax, az), (bx, bz) in zip(q, np.roll(q, -1, 0)):
            L = math.hypot(bx - ax, bz - az)
            if L < .02: continue
            x, y = (bx - ax) / L, (bz - az) / L; t = np.clip((X - ax) * x + (Y - az) * y, 0, L); e = np.hypot(X - ax - x * t, Y - az - y * t); n = e < d; d = np.where(n, e, d); ux = np.where(n, x, ux); uz = np.where(n, y, uz); ln = np.where(n, L, ln)
            if az != bz: m ^= ((az > Y) != (bz > Y)) & (X < (bx - ax) * (Y - az) / (bz - az) + ax)
    return d, ux, uz, ln, m


def line(p, hw, m):
    """Cells near a line: distance from its edge, direction, and how far along."""
    s = window(p, hw + m)
    if s is None: return None
    s, X, Y = s; d = np.full((Y.size, X.size), 99.); ux = np.zeros_like(d); uz = np.zeros_like(d); al = np.zeros_like(d); run = 0
    for (ax, az), (bx, bz) in zip(p[:-1], p[1:]):
        L = math.hypot(bx - ax, bz - az)
        if L < .05: continue
        x, y = (bx - ax) / L, (bz - az) / L; t = np.clip((X - ax) * x + (Y - az) * y, 0, L); e = np.hypot(X - ax - x * t, Y - az - y * t) - hw; n = e < d
        d = np.where(n, e, d); ux = np.where(n, x, ux); uz = np.where(n, y, uz); al = np.where(n, run + t, al); run += L
    return s, d, ux, uz, al


walk = np.full((H, W), 99.); dx, dz, stiff = np.zeros((H, W)), np.zeros((H, W)), np.zeros((H, W)); fixed = z < M['lake'] + .3; street = np.full((H, W), 99.); stairs = []
ring = lambda p: np.array(p).reshape(-1, 2)
D = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(f'{O}/c/*.json'))]; seen = set()


def lay(s, d, ux, uz, k):
    n = d < walk[s]; walk[s] = np.where(n, d, walk[s]); dx[s] = np.where(n, ux, dx[s]); dz[s] = np.where(n, uz, dz[s]); stiff[s] = np.where(d < MARGIN, np.maximum(stiff[s], k), stiff[s])


for c in D:
    for a in c.get('a', []):
        if a['k'] == 'C' and a.get('cy'):
            R = [ring(a['p']), *map(ring, a.get('h', []))]; w = window(R[0], 3)
            if w: d, ux, uz, ln, m = edges(R, w[1], w[2]); lay(w[0], np.where(m, -d, d), np.where(ln > 3, ux, 0), np.where(ln > 3, uz, 0), SMOOTH)
        elif a['k'] in 'PH': # car parks are smooth already; ponds
            w = window(ring(a['p']), 0)
            if w: fixed[w[0]] |= edges([ring(a['p']), *map(ring, a.get('h', []))], w[1], w[2])[4]
    for r in c.get('r', []):
        key = (r['c'], r['w'], tuple(r['p']))
        if key in seen: continue
        seen.add(key); p = ring(r['p']); foot = r['c'] in FOOT
        if r['c'] == 'ste' or r.get('x') or r.get('tn'): continue
        q = line(p, r['w'] / 2, 3)
        if not q: continue
        if foot: lay(*q[:4], SMOOTH if r.get('cy') else TRAIL)
        else: fixed[q[0]] |= q[1] < .7; street[q[0]] = np.minimum(street[q[0]], q[1])
    for b in c.get('b', []):
        w = window(ring(b['p']), 0)
        if w: fixed[w[0]] |= edges([ring(b['p']), *map(ring, b.get('h', []))], w[1], w[2])[4]
    for d in c.get('d', []): # the ground under a bridge, and at its ends
        q = line(np.array(d['p']).reshape(-1, 3)[:, [0, 2]], d['w'] / 2, 2)
        if q: fixed[q[0]] |= q[1] < 2
    for s in c.get('s', []): stairs.append(s)
for s in json.load(open(f'{O}/streams.json'))['s']:
    q = line(np.array(s['p']).reshape(-1, 3)[:, [0, 2]], s['w'] / 2, 3)
    if q: fixed[q[0]] |= q[1] < 2
for s in stairs: # a sidewalk ends at a stair
    q = line(ring(s['p']), s['w'] / 2, 3)
    if q: stiff[q[0]] = np.where(q[1] < .5, 0, stiff[q[0]]); walk[q[0]] = np.where(q[1] < .5, 99, walk[q[0]])
for r in M.get('rw', []):        # beside a retaining wall the game uses the heights of its foot and top, and blends them into this ground by 5 m
    q = line(np.array([r[1::4], r[2::4]]).T, 0, 5.5)
    if q: fixed[q[0]] |= q[1] < 5
mask = (stiff > 0) & ~fixed

# solve: cells of a sidewalk move, streets and buildings beside them stay and are part of what it has to meet
ix = np.full((H, W), -1, np.int64); N = int(mask.sum()); ix[mask] = np.arange(N); a_ = np.sqrt((stiff / (2 * np.pi * C)) ** 4); rows, rhs = [], []; base = z.ravel(); id_ = np.arange(H * W).reshape(H, W); flat = ix.ravel()


def term(cells, coef, wt, aim=0.):
    """Rows sum(coef * h) = aim. Cells that stay where they are go to the right-hand side."""
    n = wt.size; cells = np.stack(cells, 1); coef = np.stack([np.broadcast_to(c, n) for c in coef], 1) * wt[:, None]; j = flat[cells]; on = j >= 0; r = np.repeat(np.arange(n)[:, None], cells.shape[1], 1)
    rows.append(sp.csr_matrix((coef[on], (r[on], j[on])), shape=(n, N))); rhs.append(np.broadcast_to(aim, n) * wt - (coef * base[cells] * ~on).sum(1))


for s0, s1, s2 in (((slice(None), slice(None, -2)), (slice(None), slice(1, -1)), (slice(None), slice(2, None))), ((slice(None, -2),), (slice(1, -1),), (slice(2, None),))): # against bending, along what is walked on
    ok = mask[s0] & mask[s1] & mask[s2]; term([id_[s][ok] for s in (s0, s1, s2)], [1, -2, 1], np.minimum(np.minimum(a_[s0], a_[s1]), a_[s2])[ok])
q4 = [(slice(None, -1), slice(None, -1)), (slice(None, -1), slice(1, None)), (slice(1, None), slice(None, -1)), (slice(1, None), slice(1, None))]
ok = np.logical_and.reduce([mask[q] for q in q4]); term([id_[q][ok] for q in q4], [1, -1, -1, 1], (a_[q4[0]] * math.sqrt(2))[ok])
lv = ok & (np.hypot(dx, dz) > .5)[q4[0]]; same = np.logical_and.reduce([np.abs(dx[q] * dx[q4[0]] + dz[q] * dz[q4[0]]) > .94 for q in q4]); lv &= same; nx, nz = -dz[q4[0]][lv], dx[q4[0]][lv]
fall = np.zeros(nx.size); sd = [street[q][lv] for q in q4]; gx, gz = (sd[1] + sd[3] - sd[0] - sd[2]) / 2 / C, (sd[2] + sd[3] - sd[0] - sd[1]) / 2 / C; near = np.max(sd, 0) < 5; fall[near] = np.sign(gx * nx + gz * nz)[near] * CROSS * C
term([id_[q][lv] for q in q4], [(-nx - nz) / 2, (nx - nz) / 2, (-nx + nz) / 2, (nx + nz) / 2], np.full(nx.size, math.sqrt(LEVEL)), fall)
# beside a street the first cell stands a kerb's height above it
P = np.argwhere(street < .7); dist, k = cKDTree(P).query(np.argwhere(mask), distance_upper_bound=2.9 / C + .01); want = z[mask].copy(); hold = np.ones(N); g = np.isfinite(dist); want[g] = z[P[k[g]][:, 0], P[k[g]][:, 1]] + KERB; hold[g] = 1
town = stiff[mask] > TRAIL # a trail through a ravine follows the ground: nothing there is an outlier
A = sp.vstack(rows).tocsr(); B = np.concatenate(rhs); K = (A.T @ A).tocsr(); Kb = A.T @ B; y = want; h = y.copy(); print('sidewalk cells', N, flush=True)
for it in range(4):
    w = hold * np.where(town, 1 / (1 + ((h - y) / LOOSE) ** 2), 1) if it else hold; S = K + sp.diags(w); D_ = sp.diags(1 / S.diagonal()); h, bad = cg(S, w * y + Kb, x0=h, rtol=2e-5, maxiter=600, M=D_); print(' pass', it, 'moved', round(float(np.abs(h - z[mask]).mean()), 3), 'm on average', 'NOT SOLVED' if bad else '', flush=True)
# where a sidewalk is squeezed in below a bank there is no level line: it stays between the heights that are there
h = np.clip(h, ndi.minimum_filter(z, 3)[mask] - .05, ndi.maximum_filter(z, 3)[mask] + .05); out = z.copy(); out[mask] = h

# banks: the land beside a sidewalk is cut or filled back to the survey
def banks(level, src, keep):
    """Land near the cells of src, which now stand at level, runs back to its own height."""
    P = np.argwhere(src); R = BANK[1] + 2; near_ = ndi.binary_dilation(src, iterations=int(R / C)) & ~src & ~keep; Q = np.argwhere(near_); dd, kk = cKDTree(P).query(Q, 4); wt = 1 / np.maximum(dd, .5) ** 2; dl = level[src][kk] - z[src][kk]; off = (dl * wt).sum(1) / wt.sum(1); s = np.maximum(dd[:, 0] * C - 1, 0); run = np.clip(np.abs(off) * SLOPE, *BANK); t = np.clip(s / run, 0, 1); t = 1 - t * t * (3 - 2 * t); level[near_] = z[near_] + off * t


banks(out, mask, fixed)
# stairs: level ground at both ends, and none above the line of the flight between them
n_ = 0; high = lambda e: float(ndi.map_coordinates(out, [[cz(e[1])], [cx(e[0])]], order=1)[0]); ends = {tuple(e): (high(e), s['w'] / 2) for s in stairs for e in (ring(s['p'])[0], ring(s['p'])[-1])}
for (ex, ez), (y, r) in ends.items():
    w, X, Y = window(np.array([[ex, ez]]), r + 4); k = np.clip((r + 3.2 - np.hypot(X - ex, Y - ez)) / 1.6, 0, 1) * ~fixed[w]; out[w] += (y - out[w]) * k
for s in stairs:
    p = ring(s['p']); q = line(p, s['w'] / 2, 6)
    if not q: continue
    w, d, _, _, al = q; L = np.hypot(*np.diff(p, axis=0).T).sum(); ya, yb = (ends[tuple(e)][0] for e in (p[0], p[-1])); top = ya + (yb - ya) * al / L - .22 * np.clip(np.minimum(al, L - al) / 1.2, 0, 1); cut = np.clip((d - 1.6) / 1., 0, None) * 1.2
    over = (d < 6) & ~fixed[w] & (al > 0) & (al < L) & (out[w] > top + cut); n_ += int(over.sum()); out[w] = np.where(over, top + cut, out[w])
print('cells under stairs taken down', n_)
# nobody can climb past a tree or a bicycle rack that stands on the steps
def on_steps(x, y, m):
    for s in stairs:
        p = ring(s['p'])
        for (ax, az), (bx, bz) in zip(p[:-1], p[1:]):
            L = math.hypot(bx - ax, bz - az) or 1; t = min(1, max(0, ((x - ax) * (bx - ax) + (y - az) * (bz - az)) / L ** 2))
            if math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - y) < s['w'] / 2 + m: return True
    return False


for f in sorted(glob.glob(f'{O}/c/*.json')):
    c = json.load(open(f, encoding='utf8')); t = c.get('t', []); p = c.get('p', []); T_ = [v for i in range(0, len(t), 5) if not on_steps(t[i], t[i + 1], .4) for v in t[i:i + 5]]; P_ = [q for q in p if q[0] not in ('bikerack',) or not on_steps(q[1], q[2], .4)]
    if len(T_) + len(P_) == len(t) + len(p): continue
    print('off the steps in', f, (len(t) - len(T_)) // 5, 'trees', len(p) - len(P_), 'racks')
    if t: c['t'] = T_
    if p: c['p'] = P_
    open(f, 'w', encoding='utf8', newline='').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
np.round((out - M['hmin']) / M['hs']).clip(0, 65535).astype('<u2').tofile(f'{O}/terrain.bin'); M['walks'] = 1; open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
ch = np.abs(out - z); print('sidewalks moved: median', *(round(float(np.percentile(ch[mask], q)), 2) for q in (50, 95, 99)), 'most', round(float(ch.max()), 2), 'at', *(round(float(v)) for v in (lambda j, i: (X0 + (i + .5) * C, Z0 + (j + .5) * C))(*np.unravel_index(ch.argmax(), ch.shape))))
