"""Where a 360-degree street photo was really taken. Mapillary's places are 2 to 17 m off, too much to measure a window by. Here the photo's own outlines of buildings, sky and ground are laid over what the map's buildings
would look like from there, and the camera is moved (up to 9 m) and turned until they fit. Photos of one drive share their error, so neighbours along the drive have a say.
Used by read_openings.py. Photos: Mapillary contributors, CC BY-SA 4.0; nothing of them is kept but the numbers."""
import math, numpy as np, cv2
import read_walls as r

AZ, EL0, EL1, DE = 360, -12, 38, 1.0        # columns of one degree, rows from EL0 to EL1
NE = int((EL1 - EL0) / DE); STEP, REACH, TURN = 1.0, 9, 4
HIDES = ('nature--vegetation', 'object--', 'human', 'void', 'construction--barrier', 'animal')
GROUND = ('construction--flat', 'nature--terrain', 'marking', 'nature--snow')


def rays():
    az = np.radians(np.arange(AZ) + .5); el = np.radians(EL0 + (np.arange(NE) + .5) * DE); return az, el


def masks(i, dets, W=2048):
    """The kinds of thing in the photo, by direction in game coordinates: 1 building, 2 sky, 3 ground, 0 hidden or unknown."""
    H = W // 2; m = np.zeros((H, W), np.uint8); P = lambda g: [np.round(q * [W, H]).astype(np.int32) for q in r.mvt(g)]
    for test, v in ((lambda k: k.startswith(GROUND), 3), (lambda k: k == 'nature--sky', 2), (lambda k: 'structure--building' in k or 'structure--garage' in k, 1), (lambda k: k.startswith(HIDES) and k not in ('void--unlabeled', 'void--ground') and 'wire' not in k, 0)):
        for d in dets:
            if test(d['value']): cv2.fillPoly(m, P(d['geometry']), v)
    az, el = rays(); a, e = np.meshgrid(az, el, indexing='ij'); c = r.cam(i); far = 1000
    Q = np.stack([c[0] + np.sin(a) * np.cos(e) * far, np.sin(e) * far, c[1] - np.cos(a) * np.cos(e) * far], -1).reshape(-1, 3); X, Y, _ = r.project(i, Q, c, 0)
    return m[np.clip((Y * H).astype(int), 0, H - 1), (X % 1 * W).astype(int) % W].reshape(AZ, NE)


class Town:
    def __init__(s, B, T):
        s.T, E = T, []
        for b in B.values():
            p = np.array(b['p']).reshape(-1, 2); q = np.roll(p, -1, 0)
            for a, c in zip(p, q): E.append((*a, *c, b['g'], b['g'] + b['e'], b['g'] + max(b['e'], b.get('tp') or 0)))
        s.E = np.array(E)

    def score(s, i, M, shifts=None, turns=range(-TURN, TURN + 1)):
        """How well each move fits: shape (moves along x, moves along z, turns)."""
        c = r.cam(i); y = s.T(c[0], c[1]) + 2.3; az, el = rays(); dx, dz = np.sin(az), -np.cos(az); te = np.tan(el); E = s.E
        mid = (E[:, :2] + E[:, 2:4]) / 2; E = E[np.hypot(*(mid - c[:2]).T) < 60]; S = np.arange(-REACH, REACH + .1, STEP) if shifts is None else shifts
        out = np.zeros((len(S), len(S), len(turns)), np.float32)
        if len(E) < 3 or (M == 1).sum() < 60: return out
        G = [np.roll(M, t, 0) for t in turns]; val = np.stack([np.select([g == 1, g == 2, g == 3], [1., -1.4, -.7], 0.) for g in G]).astype(np.float32)      # worth of a cell that the map says is wall
        miss = np.stack([(g == 1) for g in G]).astype(np.float32) * .8      # and of one that it says is not
        ax, az_, bx, bz = E[:, 0], E[:, 1], E[:, 2], E[:, 3]; ex, ez = bx - ax, bz - az_; den = ex[:, None] * dz[None] - ez[:, None] * dx[None]; den = np.where(np.abs(den) < 1e-6, 1e-6, den)
        for ui, u in enumerate(S):
            for vi, v in enumerate(S):
                ox, oz = ax - c[0] - u, az_ - c[1] - v; k = (dx[None] * oz[:, None] - dz[None] * ox[:, None]) / den
                t = (ex[:, None] * oz[:, None] - ez[:, None] * ox[:, None]) / den; hit = (t > 1.5) & (t < 60) & (k >= 0) & (k <= 1)
                # nearest wall first: what is over its top may be the roof (no opinion) or something further off
                t = np.where(hit, t, 1e6); n = np.argsort(t, 0)[:5]; tn = np.take_along_axis(t, n, 0); lo, hi, tp = (E[n, j] - y for j in (4, 5, 6)); lo, hi, tp = lo / tn, hi / tn, tp / tn; ok = tn < 1e5
                wall = (ok[..., None] & (te > lo[..., None]) & (te < hi[..., None])).any(0); roof = (ok[..., None] & (te >= hi[..., None]) & (te < tp[..., None] + .02)).any(0) & ~wall
                out[ui, vi] = (val * wall).sum((1, 2)) - (miss * ~(wall | roof)).sum((1, 2))
        return out


def spread(m, lam, axis):
    """The best a neighbour can offer each move when every metre (or degree) of change costs lam."""
    m = np.moveaxis(m, axis, 0).copy()
    for k in range(1, len(m)): np.maximum(m[k], m[k - 1] - lam, out=m[k])
    for k in range(len(m) - 2, -1, -1): np.maximum(m[k], m[k + 1] - lam, out=m[k])
    return np.moveaxis(m, 0, axis)


def place(I, S, stiff=2.5):
    """The move and turn of every photo. The error of a drive's places drifts slowly, so along a drive (photos of one sequence, in order) the best path through all scores is taken, where a change costs more the closer
    the photos are. I: photos, S: their scores. Gives (along x, along z, degrees, how clear it was)."""
    C = np.array([r.cam(i)[:2] for i in I]); g = np.arange(-REACH, REACH + .1, STEP); reg = -.01 * np.hypot(*np.meshgrid(g, g, indexing='ij'))[..., None]; N = [s / max(150, np.ptp(s)) + reg for s in S]; out = [None] * len(I)
    drives = {}
    for k, i in enumerate(I): drives.setdefault(i.get('sequence') or i['id'], []).append(k)
    for D in drives.values():
        D.sort(key=lambda k: I[k]['captured_at']); lam = [stiff / max(4, math.dist(C[p], C[q])) * .25 for p, q in zip(D, D[1:])]
        def run(D, lam):
            msg = [np.zeros_like(N[D[0]])]
            for k, l in zip(D, lam):
                m = N[k] + msg[-1]; m -= m.max()
                for ax, f in ((0, 1), (1, 1), (2, .5)): m = spread(m, l * f, ax)
                msg.append(m)
            return msg
        F = run(D, lam); Bk = run(D[::-1], lam[::-1])[::-1]
        for k, f, b in zip(D, F, Bk):
            t = N[k] + f + b; u, v, w = np.unravel_index(t.argmax(), t.shape); far = np.hypot(*(np.stack(np.meshgrid(g, g, indexing='ij')) - np.array([g[u], g[v]])[:, None, None])) > 3; out[k] = (float(g[u]), float(g[v]), int(w - TURN), round(float(t.max() - t.max(2)[far].max()), 3))
    return out


def moved(i, m):
    """The camera as read_walls.cam gives it, put right by a move from place()."""
    x, z, g = r.cam(i); return (x + m[0], z + m[1], g - math.radians(m[2])) if m else (x, z, g)
