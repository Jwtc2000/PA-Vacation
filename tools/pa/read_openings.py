"""Finds every window, door and garage door that street photos show on the walls of Port Angeles houses, sheds and shops, and writes where they are in metres along the wall, for make_openings.py.
Each wall is cut straight-on out of the three best 360-degree photos (first moved to where they were really taken, aim_photos.py), a detector marks the openings, and the photos have to agree. Things in front of a wall
(trees, cars) are known from Mapillary's outlines, so a wall is only drawn where enough of it can be seen. Kept are places, sizes and colours of openings; no photo, no face, plate, house number or name.
Run from the repository root, for one area at a time, with a Mapillary client token in MAPILLARY_TOKEN:
  python tools/pa/read_openings.py cut  west area.json photos.json moves.json     cuts the walls out of the photos (a minute or two once the photos are there, about 1.5 MB each)
  python tools/pa/read_openings.py find west 0 2                                  the detector: part 0 of 2, run the parts side by side; about 100 minutes for 850 houses on 4 cores
  python tools/pa/read_openings.py merge west                                     puts the two photos of each wall together: tools/regions/openings/west.json, for make_openings.py
area.json: outline [[x, z], ...] in game metres (or a list of outlines). photos.json: Mapillary's entries of the 360-degree photos there (id, computed_geometry, computed_compass_angle, computed_rotation, ...). moves.json: what aim_photos.py found, by photo.
Needs numpy, opencv, shapely, onnxruntime and tokenizers<1, and the detector (OWLv2, Apache 2.0) from huggingface.co/Xenova/owlv2-base-patch16-ensemble in data/cache/owlv2 (model.onnx, tokenizer.json).
Work so far is kept in data/cache/openings, so a run that stops can go on. Photos: Mapillary contributors, CC BY-SA 4.0."""
import collections, concurrent.futures as cf, json, math, multiprocessing as mp, os, sys, time, urllib.request
import numpy as np, cv2
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
import read_walls as r, aim_photos as aim

D = 'data/cache/openings'; S = 40      # dots to a metre on a cut
WORDS = ['a window', 'a door', 'a garage door', 'a glass patio door', 'a wall lamp', 'an air conditioner', 'a satellite dish', 'a vent', 'a downspout', 'a house number', 'a chimney', 'a basement window']
KIND = 'WDGPLAKV-N-W'       # what each word is kept as; - is dropped, and so is N: house numbers are private


def outline(path):
    a = json.load(open(path)); a = a if isinstance(a[0][0], list) else [a]; return unary_union([Polygon(p).buffer(0) for p in a])


def walls_of(B, area, only=('house', 'shed')):
    """Walls to read: (building, edge), its left end for somebody facing it, the way along it, outward, length."""
    out = []
    for b in B.values():
        p = np.array(b['p']).reshape(-1, 2)
        if not area.contains(Point(p.mean(0))) or only and b['s'] not in only or b.get('gh') or b.get('bg') or b['e'] < 1.8: continue
        q = np.roll(p, -1, 0); turn = np.sign((p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]).sum())
        for e, (a, c) in enumerate(zip(p, q)):
            L = math.dist(a, c)
            if L >= 2.2: u = (c - a) / L; out.append(((b['i'], e), a, u, np.array([u[1], -u[0]]) * turn, L))
    return out


def choose(W, B, I, C, most=3):
    """The best photos for each wall: near enough, facing it, with nothing built in between, and not all from one spot."""
    ids = list(B); G = [Polygon(np.array(B[i]['p']).reshape(-1, 2)).buffer(0) for i in ids]; tr = STRtree(G); out = {}
    for key, a, u, n, L in W:
        m = a + u * L / 2; d = C - m; H = np.hypot(*d.T); f = (d @ n) / np.maximum(H, .1); ok = np.where((H > 4) & (H < 36) & (f > .34))[0]
        cost = np.abs(H[ok] - max(9, min(18, L))) + (1 - f[ok]) * 22; got = []
        for j in ok[np.argsort(cost)][:60]:
            if any(math.dist(C[j], C[k]) < 3.5 for k in got): continue
            see = 0
            for t in (.15, .5, .85):
                q = a + u * L * t + n * .25; l = LineString([C[j], q]); see += not len(tr.query(l, predicate='intersects'))
            if see >= 2: got.append(int(j))
            if len(got) == most: break
        if got: out[key] = got
    return out


def fetch(i, full=True):
    """The photo and Mapillary's outlines of what is in it."""
    p, q = f'{D}/pano/{i["id"]}.jpg', f'{D}/dets/{i["id"]}.json'
    if not os.path.exists(q) or full and not os.path.exists(p):
        v = r.get(i['id'], fields='thumb_original_url,detections.fields(value,geometry)'); json.dump([d for d in v.get('detections', {}).get('data', []) if d['value'] != 'void--unlabeled'], open(q, 'w'))
        if full:
            raw = urllib.request.urlopen(v['thumb_original_url'], timeout=90).read(); open(p + '.part', 'wb').write(raw); os.replace(p + '.part', p)
    return q


def cut(ims, i, c, y, a, u, L, g, top, side=1.2, under=1.2):
    """The wall straight-on, out of a photo and any maps of it: x from `side` metres left of its start, down from `top` over the ground g. Places are worked out for every fourth dot."""
    one = not isinstance(ims, (list, tuple)); w, h = int((L + 2 * side) * S), int((top + under) * S); A = (np.arange(0, w, 4) + .5) / S - side; Y = top - (np.arange(0, h, 4) + .5) / S; aa, yy = np.meshgrid(A, Y)
    P = np.stack([a[0] + u[0] * aa, g + yy, a[1] + u[1] * aa], -1).reshape(-1, 3); X, Z, _ = r.project(i, P, c, y); X = (X % 1).reshape(aa.shape); Z = Z.reshape(aa.shape)
    if X.max() - X.min() > .6: X = np.where(X < .5, X + 1, X)
    M = [cv2.warpAffine(v.astype('f4'), np.float32([[4, 0, 0], [0, 4, 0]]), (w, h), flags=1, borderMode=cv2.BORDER_REPLICATE) for v in (X, Z)]
    out = [cv2.remap(q, ((M[0] % 1) * q.shape[1]).astype('f4'), (M[1] * q.shape[0]).astype('f4'), 1 if q.ndim == 3 else 0, borderMode=cv2.BORDER_WRAP) for q in (ims if not one else [ims])]; return out[0] if one else out


def hidden(dets, W=4096):
    """What stands in front of buildings in a photo."""
    m = np.zeros((W // 2, W), np.uint8)
    for d in dets:
        k = d['value']
        if k.startswith(('nature--vegetation', 'object--vehicle', 'human', 'void--ego', 'construction--barrier', 'object--trash', 'void--static')): cv2.fillPoly(m, [np.round(q * [W, W // 2]).astype(np.int32) for q in r.mvt(d['geometry'])], 255)
    return m


class Finder:
    def __init__(s, words=WORDS, folder='data/cache/owlv2', threads=1):
        import onnxruntime as ort
        from tokenizers import Tokenizer
        o = ort.SessionOptions(); o.intra_op_num_threads = threads; s.s = ort.InferenceSession(folder + '/model.onnx', o, providers=['CPUExecutionProvider']); t = Tokenizer.from_file(folder + '/tokenizer.json')
        ids = [(t.encode(w).ids + [0] * 16)[:16] for w in words]; s.ids = np.array(ids, np.int64); s.on = (s.ids != 0).astype(np.int64); s.need = [i.name for i in s.s.get_inputs()]; s.names = [q.name for q in s.s.get_outputs()]

    def __call__(s, im, least=.12):
        """[(word, how sure, x0, y0, x1, y1)] in dots."""
        h, w = im.shape[:2]; m = max(h, w); q = np.full((m, m, 3), 128, np.uint8); q[:h, :w] = im; x = cv2.cvtColor(cv2.resize(q, (960, 960), interpolation=cv2.INTER_AREA if m > 960 else cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
        x = ((x - [.48145466, .4578275, .40821073]) / [.26862954, .26130258, .27577711]).astype(np.float32).transpose(2, 0, 1)[None]; v = dict(input_ids=s.ids, pixel_values=x, attention_mask=s.on)
        R = dict(zip(s.names, s.s.run(None, {k: v[k] for k in s.need}))); p = 1 / (1 + np.exp(-R['logits'][0])); b = R['pred_boxes'][0] * m; out = []
        for j in np.where(p.max(1) > least)[0]: k = int(p[j].argmax()); cx, cy, bw, bh = map(float, b[j]); out.append((k, float(p[j, k]), cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2))
        out.sort(key=lambda t: -t[1]); keep = []
        for a in out:
            if not any(over(a, k) > .5 for k in keep): keep.append(a)
        return keep


def over(a, b):
    """How much of the smaller of two boxes is in the other."""
    w = min(a[4], b[4]) - max(a[2], b[2]); h = min(a[5], b[5]) - max(a[3], b[3]); return 0 if w <= 0 or h <= 0 else w * h / max(1e-6, min((a[4] - a[2]) * (a[5] - a[3]), (b[4] - b[2]) * (b[5] - b[3])))


def cut_all(name, area, photos, moves):
    """Every wall of the area out of its two best photos: <name>/cuts/<building>_<edge>_<rank>.jpg and cuts.json."""
    global B, T, I, MV, WW, F
    F = f'{D}/{name}'; [os.makedirs(q, exist_ok=True) for q in (F + '/cuts', D + '/pano', D + '/dets')]; B = r.buildings(); T = r.terrain(); I = json.load(open(photos)); MV = json.load(open(moves)); W = [w for w in walls_of(B, outline(area)) if w[4] >= 2.5]; WW = {}
    for k, a, u, n, L in W: back = u @ np.array([n[1], -n[0]]) < 0; WW[k] = (a + u * L, -u, n, L, 1) if back else (a, u, n, L, 0)
    ch = choose(W, B, I, np.array([aim.moved(i, MV.get(i['id']))[:2] for i in I]), most=2); G = collections.defaultdict(list)
    for k, js in ch.items():
        for rk, j in enumerate(js): G[j].append((k, rk))
    print(len(ch), 'of', len(W), 'walls,', len(G), 'photos', flush=True)
    with cf.ThreadPoolExecutor(16) as p: list(p.map(lambda j: fetch(I[j]), G))
    with mp.get_context('fork').Pool(4) as p: R = [x for v in p.imap_unordered(_cuts, list(G.items()), chunksize=4) for x in v]
    json.dump(R, open(F + '/cuts.json', 'w')); print(len(R), 'cuts')


def _cuts(t):
    cv2.setNumThreads(1); j, ks = t; i = I[j]; im = cv2.imread(f'{D}/pano/{i["id"]}.jpg'); ds = json.load(open(f'{D}/dets/{i["id"]}.json')); hid = hidden(ds, 2048); bl = np.zeros_like(hid); H, Wd = bl.shape; out = []
    for d in ds:
        if 'structure--building' in d['value'] or 'structure--garage' in d['value']: cv2.fillPoly(bl, [np.round(q * [Wd, H]).astype(np.int32) for q in r.mvt(d['geometry'])], 255)
    c = aim.moved(i, MV.get(i['id'])); y = T(c[0], c[1]) + 2.3
    for k, rk in ks:
        a, u, n, L, rev = WW[k]; b = B[k[0]]; g = float(np.median([T(*(a + u * L * (q + .5) / 9 + n)) for q in range(9)])); top = min(14, b['g'] + max(b['e'], b['tp']) - g + .8)
        q, hh, bb = cut((im, hid, bl), i, c, y, a, u, L, g, top); x0, x1 = int(1.2 * S), int((1.2 + L) * S); y0, y1 = max(0, int((top - (b['g'] + b['e'] - g)) * S)), int((top - .3) * S); h = hh[y0:y1, x0:x1] > 0; bu = bb[y0:y1, x0:x1] > 0
        d = np.array(c[:2]) - (a + u * L / 2); dist = float(np.hypot(*d)); cv2.imwrite(f'{F}/cuts/{k[0]}_{k[1]}_{rk}.jpg', q, [1, 90])
        out.append(dict(b=k[0], e=k[1], r=rk, im=i['id'], L=round(L, 2), rev=rev, g=round(g, 2), top=round(top, 2), hid=round(float(h.mean()), 2) if h.size else 1, bld=round(float(bu.mean()), 2) if bu.size else 0, d=round(dist, 1), f=round(float(d @ n / dist), 2), w=q.shape[1], h=q.shape[0]))
    return out


def find_all(name, part, of, threads=2, wide=476, gap=6):
    """The detector over pages of cuts: <name>/found_<part>.jsonl, a line for each cut: building, edge, rank, [[word, how sure, from, to, foot, top in metres], ...]. Goes on where it stopped."""
    F = f'{D}/{name}'; R = [x for x in json.load(open(F + '/cuts.json')) if x['hid'] < .6 and x['bld'] > .3]; R.sort(key=lambda x: (x['r'], x['h'] / x['w'], x['b'])); out = f'{F}/found_{part}.jsonl'; done = {tuple(json.loads(q)[:3]) for q in open(out)} if os.path.exists(out) else set(); pages, cur = [], [[0, 0], []]
    scale = lambda x: min(1.25, wide / x['w'], 470 / x['h'])
    for x in R:
        h = int(x['h'] * scale(x)) + gap; c = int(cur[0][0] > cur[0][1])
        if cur[0][c] + h > 964:
            c = 1 - c
            if cur[0][c] + h > 964: pages.append(cur[1]); cur = [[0, 0], []]; c = 0
        cur[1].append((x, c * (wide + gap), cur[0][c])); cur[0][c] += h
    pages.append(cur[1]); mine = pages[part::of]; see = Finder(threads=threads); t = time.time(); f = open(out, 'a'); print(len(R), 'cuts on', len(pages), 'pages', flush=True)
    for n, p in enumerate(mine):
        p = [q for q in p if (q[0]['b'], q[0]['e'], q[0]['r']) not in done]; M = np.full((960, 960, 3), 128, np.uint8); pos = []
        if not p: continue
        for x, X, Y in p: im = cv2.imread(f"{F}/cuts/{x['b']}_{x['e']}_{x['r']}.jpg"); s = scale(x); im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); h, w = im.shape[:2]; h = min(h, 960 - Y); M[Y:Y + h, X:X + w] = im[:h]; pos.append((x, X, Y, w, h, s, []))
        for k, sure, a, b, c, d in see(M, .1):
            for q in pos:
                if q[1] <= (a + c) / 2 < q[1] + q[3] and q[2] <= (b + d) / 2 < q[2] + q[4]: g = q[5] * S; q[6].append([k, round(sure, 3), round((a - q[1]) / g - 1.2, 2), round((c - q[1]) / g - 1.2, 2), round(q[0]['top'] - (d - q[2]) / g, 2), round(q[0]['top'] - (b - q[2]) / g, 2)]); break
        for q in pos: f.write(json.dumps([q[0]['b'], q[0]['e'], q[0]['r'], q[6]]) + '\n')
        f.flush()
        if n % 20 == 0: print(n, 'of', len(mine), round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    v = sys.argv
    if v[1] == 'cut': cut_all(*v[2:6])
    elif v[1] == 'find': find_all(v[2], *map(int, v[3:]))
