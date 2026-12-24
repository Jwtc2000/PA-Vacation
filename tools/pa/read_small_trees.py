"""Tells what the small trees of Port Angeles are, from winter street photos. read_trees.py only looked at trees over 6 m, and tree_kinds.py had guessed the 6,300
smaller ones from those: nearly every one became a little fir. This cuts each small tree out of up to three 360-degree photos and sorts it: bare in winter, a conifer, a
broad garden evergreen (holly, laurel, clipped cedar, shore pine), or nothing to be seen. The sorting is learnt from pictures of CLIP ViT-B/32 (MIT license, run on this
computer) that were judged by eye, `taught` in tools/regions/pa-small-trees.json; no photo is kept. The same file gets the result, `trees`, which small_trees.py uses.
Run from the repository root with MAPILLARY_TOKEN set; about 8 minutes, and see read_trees.py for the model's folder.   python3 tools/pa/read_small_trees.py folder"""
import collections, concurrent.futures as cf, glob, json, math, os, sys, urllib.request
import cv2, numpy as np, onnxruntime as ort
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
from shapely.strtree import STRtree
from sklearn.linear_model import LogisticRegression
sys.path.insert(0, os.path.dirname(__file__)); import read_trees as rt, read_walls as rw

OUT, SMALL, SIZE = 'tools/regions/pa-small-trees.json', 6, 224      # metres; side of a picture


def town():
    T, B = set(), {}
    for f in glob.glob('public/data-pa/c/*.json'):
        c = json.load(open(f, encoding='utf8')); t = c.get('t', []); T |= {tuple(t[q:q + 5]) for q in range(0, len(t), 5)}; B.update({b['i']: b for b in c.get('b', [])})
    T = np.array(sorted(T)); return T[np.round(T[:, 4] * 100) % 10 != 1], [(Polygon(list(zip(b['p'][::2], b['p'][1::2]))), b['g'] + b['tp']) for b in B.values() if len(b['p']) > 5]      # a radius ending in 1: made up by fill_woods.py


def plan(I, T, G, B, at):
    """Up to three photos for each small tree, from different sides: photo -> trees."""
    K = cKDTree(T[:, :2]); Q = STRtree([b[0] for b in B]); per, need = collections.defaultdict(list), collections.defaultdict(list)
    for i in I.values():
        c = rw.cam(i); near = K.query_ball_point(c[:2], 26)
        if any(T[j, 2] <= SMALL for j in near):
            for d, j in rt.seen(c, at(c[0], c[1]) + rt.EYE, T, G, near, B, Q):
                if T[j, 2] <= SMALL: per[int(j)].append((d, i['id'], math.atan2(T[j, 0] - c[0], T[j, 1] - c[1])))
    for j, v in per.items():
        got = []
        for d, k, a in sorted(v, key=lambda q: (q[1] not in need, abs(q[0] - 11))):
            if len(got) < 3 and all(abs((a - b + math.pi) % (2 * math.pi) - math.pi) > .35 for b in got): got.append(a); need[k].append(j)
    return need


def cut(i, want, T, G, at):
    try: im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(rw.get(i['id'], fields='thumb_original_url')['thumb_original_url'], timeout=60).read(), np.uint8), 1)
    except (OSError, RuntimeError): return []
    H, W = im.shape[:2]; c = rw.cam(i); y = at(c[0], c[1]) + rt.EYE; out = []
    for j in want:
        x, z, h, _, r = T[j]; d = math.hypot(x - c[0], z - c[1]); ux, uz = (x - c[0]) / d, (z - c[1]) / d; w = max(r * 1.3, h * .62); s, t = np.meshgrid(np.linspace(-w, w, SIZE), np.linspace(h * 1.2, h * 1.2 - 2 * w, SIZE))      # with room round the tree: photos and map differ by a metre or two
        a, b, _ = rw.project(i, np.stack([x - uz * s.ravel(), G[j] + t.ravel(), z + ux * s.ravel()], 1), c, y); k = max(1, int(2 * w / d * W / 6.283 / SIZE)); src = cv2.blur(im, (k, k)) if k > 1 else im
        out.append((i['id'], j, cv2.remap(src, (a % 1 * W).reshape(SIZE, SIZE).astype(np.float32), (b * H).reshape(SIZE, SIZE).astype(np.float32), 1)))
    return out


def sort(rows, X, T, taught):
    """rows: (photo, tree) for each line of X, the pictures as CLIP sees them. Every tree's kind, or None where the photos show none."""
    at = {(k, round(float(T[j, 0]), 1), round(float(T[j, 1]), 1)): n for n, (k, j) in enumerate(rows)}; use = [(at[k, x, z], s) for k, x, z, s in taught if (k, x, z) in at]
    P = LogisticRegression(C=30, max_iter=3000).fit(X[[n for n, _ in use]], [s for _, s in use]).predict_proba(X); per = collections.defaultdict(list)      # columns: bare, conifer, nothing, round
    for (_, j), p in zip(rows, P): per[j].append(p)
    S = {j: np.mean([p for p in v if p[2] < .5], 0) for j, v in per.items() if any(p[2] < .5 for p in v)}; J = sorted(S)
    share = collections.Counter(s for *_, s in taught if s != 'n'); n = sum(share.values()); green = np.array([S[j][1] + S[j][3] for j in J]) / np.array([S[j][0] + S[j][1] + S[j][3] for j in J]); cone = np.array([S[j][1] / (S[j][1] + S[j][3]) for j in J])
    cut_ = np.quantile(green, share['b'] / n); g = green > cut_; tip = np.quantile(cone[g], share['r'] / (share['r'] + share['c']))      # as many of each as the pictures judged by eye hold: the model leans to the commonest
    print(len(per), 'small trees looked at,', len(J), 'seen'); return [[round(float(T[j, 0]), 1), round(float(T[j, 1]), 1), 0 if not q else 1 if c > tip else 3] for j, q, c in zip(J, g, cone)]


def main(folder):
    T, B = town(); at = rw.terrain(); G = [at(*t[:2]) for t in T]; I = {i['id']: i for i in rw.photos() if i['is_pano'] and rt.winter(i['captured_at'])}; need = plan(I, T, G, B, at); V = ort.InferenceSession(folder + '/vision_model_quantized.onnx'); mu, sd = np.float32([.48145466, .4578275, .40821073]), np.float32([.26862954, .26130258, .27577711]); rows, X = [], []
    with cf.ThreadPoolExecutor(12) as ex: L = [r for q in ex.map(lambda k: cut(I[k], need[k], T, G, at), sorted(need)) for r in q]
    for k in range(0, len(L), 64): rows += [r[:2] for r in L[k:k + 64]]; X.append(V.run(None, {'pixel_values': np.stack([((r[2][..., ::-1].astype(np.float32) / 255 - mu) / sd).transpose(2, 0, 1) for r in L[k:k + 64]])})[0])
    X = np.concatenate(X); D = json.load(open(OUT, encoding='utf8')); save(D, sort(rows, X / np.linalg.norm(X, axis=1, keepdims=True), T, D['taught']))


def save(D, trees):
    one = lambda L: ',\n'.join(json.dumps(q, separators=(',', ':')) for q in L); open(OUT, 'w', encoding='utf8').write('{"about": ' + json.dumps(D['about']) + ',\n "taught": [\n' + one(D['taught']) + '\n],\n "trees": [\n' + one(sorted(trees)) + '\n]}\n')


if __name__ == '__main__': main(sys.argv[1])
