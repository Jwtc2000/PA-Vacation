"""Lists the curbside mailboxes in the street photos of Port Angeles: where each stands and which photo shows it best, from the outlines Mapillary draws. One photo gives the
direction and, as mailboxes are all about as high, roughly how far; two or more give the place. About one in ten of what it lists is something else (a trash cart, a meter, a
bird bath), so tools/regions/pa-mail.json holds only what was sorted by eye, with shape, color and number.
Run from the repository root with MAPILLARY_TOKEN set; 5 minutes. Writes data/cache/pa-mail-found.json.   python tools/pa/read_mail.py"""
import concurrent.futures as cf, heapq, json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw
from read_yards import EYE

HIGH = 1.2      # the middle of a mailbox above the ground


def look(i, at):
    """Every mailbox in one photo: photo, camera x and z, direction, how far, how high and how wide it is."""
    try: d = rw.get(i['id'] + '/detections', fields='value,geometry', limit=1000).get('data', [])
    except Exception: return []
    c = rw.cam(i); A = rw.rot(i); y0 = at(c[0], c[1]) + EYE; g = c[2]; out = []
    def ray(u, v):
        u, v = u * 2 * math.pi - math.pi, (v - .5) * math.pi; w = np.array([math.sin(u) * math.cos(v), math.sin(v), math.cos(u) * math.cos(v)]) @ A; return w[0] * math.cos(g) - w[1] * math.sin(g), -(w[0] * math.sin(g) + w[1] * math.cos(g)), w[2]
    for q in d:
        R = [r for r in rw.mvt(q['geometry']) if len(r) > 2] if q['value'] == 'object--mailbox' else []
        if not R: continue
        r = max(R, key=lambda r: np.ptp(r[:, 0]) * np.ptp(r[:, 1])); (l, t), (m, b) = r.min(0), r.max(0)
        if not .0015 < m - l < .4: continue
        x, z, y = ray((l + m) / 2, b); h = math.hypot(x, z); a, e, o = ray((l + m) / 2, t); lo, hi = y / h, o / math.hypot(a, e); s = (lo + hi) / 2
        if s > -.025: continue
        D = -1 / s
        for _ in range(4): D = .5 * D + .5 * min(30, max(1, (y0 - at(c[0] + x / h * D, c[1] + z / h * D) - HIGH) / -s))
        if 2 < D < 17 and .1 < (hi - lo) * D < 1.3: out.append((i['id'], c[0], c[1], x / h, z / h, D, (hi - lo) * D, (m - l) * 2 * math.pi * D))
    return out


def main():
    at = rw.terrain(); S = [i for i in rw.photos() if i['is_pano']]
    with cf.ThreadPoolExecutor(16) as ex: R = [q for r in ex.map(lambda i: look(i, at), S) for q in r]
    P, J = [], []
    for j, r in enumerate(R): s = np.arange(max(1.5, r[5] * .65 - .3), r[5] * 1.4 + .3, .25); P.append(np.stack([r[1] + r[3] * s, r[2] + r[4] * s], 1)); J += [j] * len(s)
    P = np.concatenate(P); cell = np.unique(np.round(P / .4).astype(int), axis=0) * .4; near = cKDTree(P).query_ball_point(cell, .6); left = np.ones(len(R), bool); G = []
    count = lambda k: len({R[J[a]][0] for a in near[k] if left[J[a]]}); Q = [(-count(k), k) for k in range(len(cell))]; heapq.heapify(Q)
    while Q and Q[0][0] <= -2:          # the place most photos look at, then the next
        v, k = heapq.heappop(Q); s = count(k)
        if s < -v:
            if s > 1: heapq.heappush(Q, (-s, k))
            continue
        js = sorted({J[a] for a in near[k] if left[J[a]]}); A, b = np.zeros((2, 2)), np.zeros(2)
        for j in js: _, cx, cz, x, z, D, *_ = R[j]; U = np.outer([x, z], [x, z]); N = np.eye(2) - U; A += (N + U * .03) / D ** 2; b += (N @ [cx, cz] + U @ [cx + x * D, cz + z * D] * .03) / D ** 2
        left[js] = False; G.append([*np.linalg.solve(A, b), js])
    G += [[R[j][1] + R[j][3] * R[j][5], R[j][2] + R[j][4] * R[j][5], [j]] for j in np.flatnonzero(left) if R[j][5] < 11]; out = []
    for x, z, js in G:
        if len(js) == 1:                # one more look at a mailbox that is listed already
            r = R[js[0]]; f = [((q['x'] - r[1]) * r[3] + (q['z'] - r[2]) * r[4], abs((q['x'] - r[1]) * -r[4] + (q['z'] - r[2]) * r[3])) for q in out]
            if any(.5 * r[5] < a < 1.8 * r[5] and s < .3 + .05 * a for a, s in f): continue
        ph = [R[j][0] for j in js]; e = next((q for q in out if math.hypot(q['x'] - x, q['z'] - z) < .9 and not set(q['photos']) & set(ph)), None)
        if e: e['photos'] += ph; continue
        b = min(js, key=lambda j: math.hypot(x - R[j][1], z - R[j][2])); out.append({'x': round(float(x), 2), 'z': round(float(z), 2), 'wide': round(R[b][7], 2), 'high': round(R[b][6], 2), 'best': R[b][0], 'photos': ph})
    os.makedirs('data/cache', exist_ok=True); json.dump(out, open('data/cache/pa-mail-found.json', 'w')); print(len(S), 'photos', len(out), 'places')


if __name__ == '__main__': main()
