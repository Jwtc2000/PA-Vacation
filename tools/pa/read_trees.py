"""Tells which trees of Port Angeles are green in winter, from street photos. For every tree near a 360-degree photo taken between December and the middle of March
it cuts out the crown (where the lidar says it is), skips crowns hidden behind a building or a nearer tree, and asks a small picture model (CLIP ViT-B/32, MIT
license, run on this computer) whether it sees an evergreen, a bare tree or neither. Up to four photos vote on a tree. No photo is kept.
Writes tools/regions/pa-trees.json, which tree_kinds.py uses. Run from the repository root with MAPILLARY_TOKEN set; about 12 minutes.
Needs onnxruntime and tokenizers, and a folder with vision_model_quantized.onnx, text_model_quantized.onnx and tokenizer.json from
huggingface.co/Xenova/clip-vit-base-patch32.   python tools/pa/read_trees.py folder"""
import collections, concurrent.futures as cf, glob, json, math, os, sys, time, urllib.request
import cv2, numpy as np, onnxruntime as ort
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from tokenizers import Tokenizer
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw

FIELDS = 'id,computed_geometry,computed_rotation,camera_type,camera_parameters,width,height,thumb_original_url'; EYE = 2.2; SIZE = 224
SAY = {'green': ['a photo of an evergreen conifer tree, a fir or spruce', 'a photo of a cedar tree with dense green foliage', 'a dark conifer against the sky', 'dense evergreen foliage', 'a pine tree', 'a silhouette of a fir tree'],
       'bare': ['a photo of a bare tree in winter with no leaves', 'bare branches against the sky', 'bare twigs and branches', 'a leafless deciduous tree in winter', 'a silhouette of a leafless tree'],
       'none': ['a photo of the sky with power lines', 'a photo of a building', 'a photo of a house roof', 'a cloudy sky', 'a utility pole', 'a blue sky', 'a street sign', 'a wall', 'a blurry photo of nothing']}


def town():
    T, B = set(), {}
    for f in glob.glob('public/data-pa/c/*.json'):
        c = json.load(open(f, encoding='utf8')); t = c.get('t', []); T |= {tuple(t[q:q + 5]) for q in range(0, len(t), 5)}; B.update({b['i']: b for b in c.get('b', [])})
    T = np.array(sorted(T)); return T[(np.round(T[:, 4] * 100) % 10 != 1) & (T[:, 2] > 6)], [(Polygon(list(zip(b['p'][::2], b['p'][1::2]))), b['g'] + b['tp']) for b in B.values() if len(b['p']) > 5]      # a radius ending in 1: made up by fill_woods.py


def winter(ms):
    t = time.gmtime(ms / 1000); return t.tm_mon in (12, 1, 2) or t.tm_mon == 3 and t.tm_mday < 20


def seen(c, y, T, G, near, B, S):
    """The trees a photo shows: (distance, tree) for crowns with nothing in front of them."""
    q = sorted((d, math.atan2(T[j, 0] - c[0], T[j, 1] - c[1]), min(T[j, 4], T[j, 2] * .3) / d, (G[j] + T[j, 2] * .5 - y) / d, (G[j] + T[j, 2] * .92 - y) / d, j) for j in near for d in [math.hypot(T[j, 0] - c[0], T[j, 1] - c[1])] if d >= 7); out = []
    for k, (d, a, w, lo, _, j) in enumerate(q):
        if any(e < d - 2 and abs((a - b + math.pi) % (2 * math.pi) - math.pi) < w * .5 + v * .8 and top > lo for e, b, v, _, top, _ in q[:k]): continue
        x, z = T[j, :2]; ray = LineString([c[:2], (x + (c[0] - x) * 1.5 / d, z + (c[1] - z) * 1.5 / d)])
        if not any((B[int(b)][1] - y) / max(B[int(b)][0].distance(Point(c[:2])), 1) > lo for b in S.query(ray, predicate='intersects')): out.append((d, j))
    return out


def crowns(i, want, T, G, y):
    try: im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(i['thumb_original_url'], timeout=60).read(), np.uint8), 1)
    except OSError: return []
    H, W = im.shape[:2]; c = rw.cam(i); out = []
    for d, j in want:
        x, z, h, _, r = T[j]; ux, uz = (x - c[0]) / d, (z - c[1]) / d; w = max(min(r, h * .25) * 1.25, h * .24); s, t = np.meshgrid(np.linspace(-w, w, SIZE), np.linspace(h * 1.02, h * 1.02 - 2 * w, SIZE))
        a, b, _ = rw.project(i, np.stack([x - uz * s.ravel(), G[j] + t.ravel(), z + ux * s.ravel()], 1), c, y); a = a % 1
        if b.min() < .01 or b.max() > .99: continue
        k = max(1, int(2 * w / d * W / 6.283 / SIZE)); src = cv2.blur(im, (k, k)) if k > 1 else im
        out.append((j, cv2.remap(src, (a * W).reshape(SIZE, SIZE).astype(np.float32), (b * H).reshape(SIZE, SIZE).astype(np.float32), 1)))
    return out


def judge(folder):
    V, X = (ort.InferenceSession(f'{folder}/{n}_model_quantized.onnx') for n in ('vision', 'text')); tk = Tokenizer.from_file(folder + '/tokenizer.json'); unit = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
    E = unit(np.concatenate([X.run(None, {'input_ids': np.array([tk.encode(t).ids], np.int64)})[0] for v in SAY.values() for t in v])); kind = np.array([k for k, v in SAY.items() for _ in v]); mu, sd = np.float32([.48145466, .4578275, .40821073]), np.float32([.26862954, .26130258, .27577711])
    def go(ims):
        s = 100 * unit(V.run(None, {'pixel_values': np.stack([((m[..., ::-1].astype(np.float32) / 255 - mu) / sd).transpose(2, 0, 1) for m in ims])})[0]) @ E.T; p = np.exp(s - s.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); return np.stack([p[:, kind == k].sum(1) for k in SAY], 1)
    return go


def main(folder, most=None):
    T, B = town(); S = STRtree([b[0] for b in B]); K = cKDTree(T[:, :2]); at = rw.terrain(); G = [at(*t[:2]) for t in T]; per, need = collections.defaultdict(list), collections.defaultdict(list); ask = judge(folder); votes = collections.defaultdict(lambda: np.zeros(2))
    for i in rw.photos():
        if not i['is_pano'] or not winter(i['captured_at']): continue
        c = rw.cam(i); y = at(c[0], c[1]) + EYE
        for d, j in seen(c, y, T, G, K.query_ball_point(c[:2], 45), B, S): per[j].append((d, i['id']))
    for j, v in per.items():
        for d, k in sorted(v)[:4]: need[k].append((d, j))
    ids = sorted(need)[:most]; print(len(per), 'trees in sight,', len(ids), 'photos to read', flush=True)
    def batch(q): return [r for i in rw.get('', ids=','.join(q), fields=FIELDS).values() for c in [rw.cam(i)] for r in crowns(i, need[i['id']], T, G, at(c[0], c[1]) + EYE)]
    with cf.ThreadPoolExecutor(6) as ex:
        for L in ex.map(batch, [ids[k:k + 10] for k in range(0, len(ids), 10)]):
            for k in range(0, len(L), 32):
                for (j, _), p in zip(L[k:k + 32], ask([m for _, m in L[k:k + 32]])):
                    if p[2] <= .5: votes[j] += p[:2]
    out = sorted([round(float(T[j, 0]), 1), round(float(T[j, 1]), 1), int(g > b)] for j, (g, b) in votes.items() if not .35 <= g / (g + b) <= .65); print(len(out), 'trees judged,', sum(o[2] for o in out), 'evergreen'); return out


if __name__ == '__main__':
    P = 'tools/regions/pa-trees.json'; about = json.load(open(P, encoding='utf8'))['about']; most = int(sys.argv[2]) if len(sys.argv) > 2 else None; out = main(sys.argv[1], most)      # a second argument reads only so many photos, as a test, and writes nothing
    if most: was = {(a, b): k for a, b, k in json.load(open(P, encoding='utf8'))['trees']}; both = [(k, was[a, b]) for a, b, k in out if (a, b) in was]; print('same as the file:', sum(a == b for a, b in both), 'of', len(both))
    else: open(P, 'w', encoding='utf8').write('{"about": ' + json.dumps(about) + ',\n "trees": [\n' + ',\n'.join(json.dumps(o, separators=(',', ':')) for o in out) + '\n]}\n')
