"""Lists the camping vehicles, boats and trailers in the street photos of Port Angeles: where the near side of each stands and how wide and high it looks, from the outlines
Mapillary draws. About a third of what it lists is something else (a truck, a shed, a deck), so tools/regions/pa-trailers.json holds only what was sorted by eye.
Run from the repository root with MAPILLARY_TOKEN set; 5 minutes. Writes data/cache/pa-trailers-found.json, with the photo each is seen best in.   python tools/pa/read_trailers.py"""
import collections, concurrent.futures as cf, json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw
from read_yards import EYE

NAMES = {'object--vehicle--caravan': 'camper', 'object--vehicle--boat': 'boat', 'object--vehicle--trailer': 'trailer'}


def look(i, at):
    """Everything of these kinds in one photo: kind, x, z, how far, how wide, how high, photo, and left, right, top and bottom in it."""
    try: d = rw.get(i['id'] + '/detections', fields='value,geometry', limit=1000).get('data', [])
    except Exception: return []
    c = rw.cam(i); A = rw.rot(i); y0 = at(c[0], c[1]) + EYE; out = []
    def ray(u, v):
        u, v = u * 2 * math.pi - math.pi, (v - .5) * math.pi; w = np.array([math.sin(u) * math.cos(v), math.sin(v), math.cos(u) * math.cos(v)]) @ A; g = c[2]; return w[0] * math.cos(g) - w[1] * math.sin(g), -(w[0] * math.sin(g) + w[1] * math.cos(g)), w[2]
    for q in d:
        R = [r for r in rw.mvt(q['geometry']) if len(r) > 2] if q['value'] in NAMES else []
        if not R: continue
        r = max(R, key=lambda r: np.ptp(r[:, 0]) * np.ptp(r[:, 1])); (l, t), (m, b) = r.min(0), r.max(0); x, z, y = ray((l + m) / 2, b); h = math.hypot(x, z)
        if m - l > .5 or y > -.03 * h: continue
        D = EYE * h / -y
        for _ in range(3): D = min(60, (y0 - at(c[0] + x / h * D, c[1] + z / h * D)) * h / -y)
        if not 2 < D < 20: continue
        a, e, o = ray((l + m) / 2, t); wide, high = 2 * D * math.tan(min(1.3, (m - l) * math.pi)), D * (o / math.hypot(a, e) - y / h)
        if wide > 1.2 and .7 < high < 4.6: out.append([NAMES[q['value']], c[0] + x / h * D, c[1] + z / h * D, D, wide, high, i['id'], l, m, t, b, c[0], c[1]])
    return out


def main():
    at = rw.terrain(); S = [i for i in rw.photos() if i['is_pano']]; X = np.array([rw.cam(i)[:2] for i in S]); T = cKDTree(X); used = np.zeros(len(S), bool); pick = []
    for k in range(len(S)):
        if not used[k]: pick.append(S[k]); used[T.query_ball_point(X[k], 5)] = True
    with cf.ThreadPoolExecutor(16) as ex: P = [q for r in ex.map(lambda i: look(i, at), pick) for q in r]
    K = cKDTree([q[1:3] for q in P]); near = K.query_ball_point([q[1:3] for q in P], 4); left = set(range(len(P))); G = []
    for s in sorted(left, key=lambda k: -len(near[k])):         # the same one in several photos
        q = [P[j] for j in near[s] if j in left] if s in left else []; left -= set(near[s])
        if q: b = min(q, key=lambda p: p[3]); G.append([b[0], len({p[6] for p in q}), *[round(float(v), 4) if not isinstance(v, str) else v for v in b[1:]]])
    os.makedirs('data/cache', exist_ok=True); json.dump(G, open('data/cache/pa-trailers-found.json', 'w')); print(len(pick), 'photos', len(G), 'places', dict(collections.Counter(g[0] for g in G)))


if __name__ == '__main__': main()
