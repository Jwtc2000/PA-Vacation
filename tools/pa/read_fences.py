"""Measures the fences of Port Angeles in street photos. In every column of a 360-degree photo it takes the foot of the fence, where Mapillary's outline of it meets the
ground, and works out where on the map that is and how high the fence stands there. Points of several photos that lie in a row make a line. A small picture
model (CLIP ViT-B/32, see read_trees.py; pa-fence-kinds.json) then says of each line whether it is boards, chain link, pickets or a wall. No photo is kept.
Writes tools/regions/pa-fences.json: `fences`, each as x and z of both ends, height and kind, and `open`, places on lot lines where photos show there is none.
Run from the repository root with MAPILLARY_TOKEN set; about 15 minutes. Needs data/raw-pa/parcels.json.   python tools/pa/read_fences.py folder
With --kinds after the folder it only sorts the lines in the file again."""
import collections, concurrent.futures as cf, glob, json, math, os, sys, urllib.request
import cv2, numpy as np, onnxruntime as ort
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw
from read_yards import EYE, HIGH, LOW, TALL, WIDE, outlines

OUT = 'tools/regions/pa-fences.json'
KINDS = 'tools/regions/pa-fence-kinds.json'
TONES = [(60, 50, 42), (136, 130, 120), (122, 92, 66), (196, 194, 184), (190, 150, 104), (180, 104, 62), (78, 88, 100)]      # tarred, weathered, brown, white, new cedar, red stain, shade (taken for weathered)


def feet(i, im, at):
    """Where the fences in one photo stand: x, z, how far, how high, and where the camera was."""
    c = rw.cam(i); A = rw.rot(i); cols = np.arange(0, WIDE, 4); f = im[:, cols] == 1; H = len(f); low = H - 1 - np.argmax(f[::-1], 0); k = np.nonzero(f.any(0) & (low < H - 4))[0]; k = k[np.isin(im[np.minimum(low[k] + 3, H - 1), cols[k]], (0, 3))]
    if not len(k): return np.zeros((0, 6))
    r = low[k]; top = np.array([(lambda w: w[-1] + 1 if len(w) else 0)(np.nonzero(~f[:b + 1, q])[0]) for q, b in zip(k, r)])
    def ray(row):
        u = (cols[k] + .5) / WIDE * 2 * np.pi - np.pi; v = ((row + LOW + .5) / TALL - .5) * np.pi; w = np.stack([np.sin(u) * np.cos(v), np.sin(v), np.cos(u) * np.cos(v)], 1) @ A; g = c[2]
        return w[:, 0] * math.cos(g) - w[:, 1] * math.sin(g), -(w[:, 0] * math.sin(g) + w[:, 1] * math.cos(g)), w[:, 2]
    x, z, y = ray(r); a, b, e = ray(top); h = np.hypot(x, z); down = -y / h; ok = down > .05; down = np.maximum(down, 1e-3); y0 = at(c[0], c[1]) + EYE; D = EYE / down
    for _ in range(3): D = np.clip([(y0 - at(c[0] + p * d, c[1] + q * d)) / s if d < 25 else 99 for p, q, d, s in zip(x / h, z / h, D, down)], .5, 99)
    up = D * (e / np.hypot(a, b) + down); m = ok & (D > 2.5) & (D < 15) & (up > .5) & (up < 3.5); return np.stack([c[0] + x / h * D, c[1] + z / h * D, D, up, np.full(len(D), c[0]), np.full(len(D), c[1])], 1)[m]


def lines(O, near=.4, gap=1.6, least=2.4):
    """Straight runs of points seen in two photos or more: both ends and the middle height."""
    X = O[:, :2]; w = 1 / np.maximum(O[:, 2], 4); cam = np.unique(O[:, 4:6], axis=0, return_inverse=True)[1].ravel(); K = cKDTree(X); left = np.ones(len(X), bool); out = []; dirs = np.arange(0, math.pi, math.pi / 36)
    for s in np.argsort([-len(q) for q in K.query_ball_point(X, .5)], kind='stable'):
        if not left[s]: continue
        q = np.array(K.query_ball_point(X[s], 2.2)); q = q[left[q]]; left[s] = False
        if len(q) < 8: continue
        a = max(dirs, key=lambda a: (np.abs((X[q] - X[s]) @ [-math.sin(a), math.cos(a)]) < .35).sum()); m, run = X[s], None
        for reach in (4, 12, 36, 40):
            u, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); q = np.array(K.query_ball_point(m, reach)); q = q[left[q]]; q = q[np.abs((X[q] - m) @ n) < near]; t = (X[q] - m) @ u; o = np.argsort(t); q, t = q[o], t[o]
            if len(q) < 8: break
            br = np.nonzero(np.diff(t) > gap)[0]; i = np.searchsorted(t, 0); q = q[br[br < i].max() + 1 if (br < i).any() else 0:br[br >= i].min() + 1 if (br >= i).any() else len(t)]
            if len(q) < 8: break
            m = np.average(X[q], 0, w[q]); V = np.linalg.eigh(((X[q] - m) * w[q][:, None]).T @ (X[q] - m))[1]; a = math.atan2(V[1, 1], V[0, 1]); run = q
        if run is None: continue
        u, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); t0, t1 = np.percentile((X[run] - m) @ u, [.5, 99.5]); k = np.array(K.query_ball_point(m, (t1 - t0) / 2 + 1)); t = (X[k] - m) @ u; left[k[(np.abs((X[k] - m) @ n) < .9) & (t > t0 - .3) & (t < t1 + .3)]] = False
        if t1 - t0 >= least and len(run) / (t1 - t0) >= 3 and len(np.unique(cam[run])) > 1: out.append([*(m + u * t0), *(m + u * t1), float(np.median(O[run, 3]))])
    return out


def nothing(i, im, M, K, at, walls):
    """Places on lot lines where a photo shows open ground all the way through."""
    c = rw.cam(i); J = np.array(K.query_ball_point(c[:2], 15), int); d = M[J] - c[:2]; D = np.hypot(*d.T); J, d, D = J[D > 3], d[D > 3], D[D > 3]
    if not len(J): return []
    hit = set(walls.query([LineString([c[:2], tuple(M[j])]) for j in J], predicate='intersects')[0].tolist()); keep = [k for k in range(len(J)) if k not in hit]; J, d, D = J[keep], d[keep], D[keep]
    if not len(J): return []
    s = np.linspace(-2.5, 2.5, 21); x = c[0] + d[:, :1] / D[:, None] * (D[:, None] + s); z = c[1] + d[:, 1:] / D[:, None] * (D[:, None] + s); y = np.repeat([[at(*M[j])] for j in J], 21, 1)
    u, v, _ = rw.project(i, np.stack([x.ravel(), y.ravel(), z.ravel()], 1), c, at(c[0], c[1]) + EYE); u = ((u % 1) * WIDE).astype(int) % WIDE; v = (v * TALL).astype(int) - LOW; l = np.where((v >= 0) & (v < HIGH - LOW), im[np.clip(v, 0, HIGH - LOW - 1), u], 9).reshape(-1, 21); return J[~(l == 1).any(1) & ((l == 0) | (l == 3)).all(1)].tolist()


def main(folder):
    at = rw.terrain(); S = [i for i in rw.photos() if i['is_pano']]; C = np.array([rw.cam(i)[:2] for i in S]); T = cKDTree(C); used = np.zeros(len(S), bool); pick = []
    for k in range(len(S)):
        if not used[k]: pick.append(k); used[T.query_ball_point(C[k], 5)] = True
    S = [S[k] for k in pick]; C = C[pick]; B = {b['i']: b for f in sorted(glob.glob('public/data-pa/c/*.json')) for b in json.load(open(f, encoding='utf8')).get('b', [])}; walls = STRtree([Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(-.2) for b in B.values() if len(b['p']) > 5]); M = []
    for q in json.load(open('data/raw-pa/parcels.json')):
        if not 11 <= (q['u'] or 0) <= 19 or not 250 < Polygon(q['r'][0]).area < 2600: continue
        for a, b in zip(q['r'][0], q['r'][0][1:]): n = max(1, round(math.dist(a, b) / 4)); M += [(a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n) for k in range(n)]
    if '--kinds' in sys.argv: J = json.load(open(OUT, encoding='utf8')); return save(J['open'], sort([q[:5] for q in J['fences']], S, C, at, folder))
    M = np.array(sorted({(round(x, 1), round(z, 1)) for x, z in M})); K = cKDTree(M); P, free = [], collections.Counter()
    def one(i):
        im = outlines(i); return None if im is None else (feet(i, im, at), nothing(i, im, M, K, at, walls))
    with cf.ThreadPoolExecutor(12) as ex:
        for r in ex.map(one, S):
            if r: P.append(r[0]); free.update(r[1])
    P = np.concatenate(P); P = P[np.setdiff1d(np.arange(len(P)), walls.query([LineString([(x, z), (x + .01, z)]) for x, z in P[:, :2]], predicate='intersects')[0])]; L = []; print(len(S), 'photos,', len(P), 'points', flush=True); cell = np.floor(P[:, :2] / 256).astype(int)
    for q in np.unique(cell, axis=0): p = P[(cell == q).all(1)]; L += lines(p) if len(p) > 20 else []
    feet_ = cKDTree(P[:, :2]); bare = [M[j].tolist() for j in sorted(free) if len(feet_.query_ball_point(M[j], 1.5)) < 3]; save([v for q in bare for v in q], sort(L, S, C, at, folder))


def sort(L, S, C, at, folder):
    """The kind of each line and, for wood, its colour, from the nearest photo that faces it. Lines that are no fence are dropped."""
    J = json.load(open(KINDS, encoding='utf8')); W, bias, mean = np.array(J['weights']), np.array(J['bias']), np.array(J['mean']); net = ort.InferenceSession(folder + '/vision_model_quantized.onnx'); mu, sd = np.float32([.48145466, .4578275, .40821073]), np.float32([.26862954, .26130258, .27577711])
    need, V, tone = collections.defaultdict(list), np.zeros((len(L), len(bias))), [[] for _ in L]
    for k, (x0, z0, x1, z1, h) in enumerate(L):
        n = math.hypot(x1 - x0, z1 - z0); u = np.array([x1 - x0, z1 - z0]) / n
        for f in (.5,) if n < 7 else (.3, .7):
            p = np.array([x0, z0]) + u * n * f; d = C - p; D = np.hypot(*d.T); s = np.where((D > 3) & (np.abs(d @ [-u[1], u[0]]) > .5 * D), D, 99); j = int(s.argmin())
            if s[j] < 17: need[j].append((k, p, D[j], h))
    def crops(j):
        i = S[j]
        try: im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(rw.get(i['id'], fields='thumb_original_url')['thumb_original_url'], timeout=60).read(), np.uint8), 1)
        except Exception: return []
        c = rw.cam(i); out = []
        for k, p, D, h in need[j]:
            d = (p - c[:2]) / D; w = max(.75, min(1.3, h * .6)); s, t = np.meshgrid(np.linspace(-w, w, 224), np.linspace(h / 2 + w, h / 2 - w, 224)); u, v, _ = rw.project(i, np.stack([p[0] - d[1] * s.ravel(), at(*p) + t.ravel(), p[1] + d[0] * s.ravel()], 1), c, at(c[0], c[1]) + EYE)
            g = cv2.remap(im, (u % 1 * im.shape[1]).reshape(224, 224).astype(np.float32), (v * im.shape[0]).reshape(224, 224).astype(np.float32), 1).astype(np.float32); lo, hi = np.percentile(g, [1, 99]); out.append((k, np.clip((g - lo) * 235 / max(hi - lo, 25) + 10, 0, 255)[..., ::-1]))      # a wet evening as bright as a sunny noon
        return out
    ids = sorted(need)
    with cf.ThreadPoolExecutor(10) as ex:
        for m in range(0, len(ids), 50):
            r = [q for o in ex.map(crops, ids[m:m + 50]) for q in o]
            for e in range(0, len(r), 32):
                x = net.run(None, {'pixel_values': np.stack([((g / 255 - mu) / sd).transpose(2, 0, 1) for _, g in r[e:e + 32]]).astype(np.float32)})[0]; x = x / np.linalg.norm(x, axis=1, keepdims=True) - mean; x /= np.linalg.norm(x, axis=1, keepdims=True); p = np.exp(x @ W.T + bias); p /= p.sum(1, keepdims=True)
                for (k, g), q in zip(r[e:e + 32], p): V[k] += q; tone[k].append(np.median(g[40:185, 30:195].reshape(-1, 3), 0))
    lab = lambda q: cv2.cvtColor(np.uint8([q]), cv2.COLOR_RGB2LAB)[0].astype(float) * [.6, 1.6, 1.6]; T = lab(TONES); out = []
    for q, v, t in zip(L, V, tone):
        kind = J['kinds'][int(v.argmax())] if v.sum() else ''
        if kind: q = [*(round(float(a), 1) for a in q), kind]; out.append(q + ([[0, 1, 2, 3, 4, 5, 1][int(((T - lab([np.mean(t, 0)])) ** 2).sum(1).argmin())]] if kind in ('board', 'picket') else []))
    return sorted(out)


def save(bare, F):
    about = 'The fences of Port Angeles as measured in Mapillary street photos (CC BY-SA 4.0) by tools/pa/read_fences.py, in game metres. fences: x and z of both ends, height, kind and, for wood, colour (TONES). open: x and z in turn of places on lot lines without a fence.'
    open(OUT, 'w', encoding='utf8').write('{"about": ' + json.dumps(about) + ',\n "open": ' + json.dumps(bare, separators=(',', ':')) + ',\n "fences": [\n' + ',\n'.join(json.dumps(q, separators=(',', ':')) for q in F) + '\n]}\n'); print(len(F), 'fences', dict(collections.Counter(q[5] for q in F)), 'colours', dict(collections.Counter(q[6] for q in F if len(q) > 6)), round(sum(math.hypot(q[2] - q[0], q[3] - q[1]) for q in F)), 'm;', len(bare) // 2, 'open')


if __name__ == '__main__': main(sys.argv[1])
