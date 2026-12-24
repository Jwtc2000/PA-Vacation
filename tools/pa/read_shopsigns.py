"""Finds the shop signs of Port Angeles that stand on their own beside the street, on poles or low on the ground, in Mapillary's list of things its street photos show, and measures them:
how large a sign is and how high it hangs come from how it looks in the photo and how far away the camera stood, its colours from the photo. What it says is not read, and no photo is kept.
A sign counts as standing on its own when there is open sky around it, or when no building is near.
Writes what it found to the file named, as  [x, z, width, height, how high its lower edge is, ground colour, whether it is round],  and with --sheet pictures of them all. About half are
no shop signs (road signs, banners, sandwich boards) or were seen from a photo that is tilted, so tools/regions/pa-shopsigns.json, which make_shopsigns.py reads, was sorted from this by eye.
Run from the repository root with MAPILLARY_TOKEN set; about 5 minutes.   python tools/pa/read_shopsigns.py found.json --sheet found%d.jpg"""
import collections, concurrent.futures as cf, glob, json, math, os, sys, urllib.request
import numpy as np, cv2
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw, read_signs as rs, read_carts as rc

KINDS = ('object--sign--advertisement', 'object--sign--store'); FAR, EYE = 45, 1.9      # metres: past FAR a sign is too small to judge; how high a car's camera rides


def look(job):
    """How far, how wide, foot and top (metres above the road) of every sign wanted in one photo, how much sky is around it, how full its box is, its commonest colour, and a picture for --sheet."""
    k, want = job; out = []
    try: i = rw.get(k, fields=rc.FIELDS); c = rw.cam(i); im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(i['thumb_2048_url'], timeout=60).read(), np.uint8), 1); H, W = im.shape[:2]
    except Exception: return out
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); flat = cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), cv2.CV_32F)), (0, 0), 4) < 6; sky = flat & (hsv[..., 2] > 130) & ((hsv[..., 1] < 45) | ((hsv[..., 0] > 90) & (hsv[..., 0] < 125)))
    for n, (x, z), g in want:
        far = math.hypot(x - c[0], z - c[1]); r = rc.rays(i, c, g); up = r[:, 2] / np.hypot(r[:, 0], r[:, 1]); az = np.unwrap(np.arctan2(r[:, 0], r[:, 1])); q = (g * [W, H]).astype(np.int32); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [q], 1)
        a, b, w, h = cv2.boundingRect(q)
        if w < 9 or h < 7 or a < 3 or b < 3 or a + w > W - 3: continue
        e = max(4, w // 4); y0, x0, x1 = max(0, b - e), max(0, a - e), min(W, a + w + e); s = sky[y0:b + h, x0:x1]; ring = m[y0:b + h, x0:x1] == 0; px = im[b:b + h, a:a + w][m[b:b + h, a:a + w] > 0]
        if not len(px): continue
        key = (px // 32).astype(int) @ [64, 8, 1]; top = np.bincount(key, minlength=512).argmax(); col = np.median(px[key == top], 0)[::-1]; s2 = max(w, h) * .9 + 20; X, Y = a + w / 2, b + h / 2
        cut = im[int(max(0, Y - s2)):int(Y + s2), int(max(0, X - s2)):int(X + s2)]; out.append((n, far, float(np.ptp(az)) * far, float(up.min()) * far + EYE, float(up.max()) * far + EYE, float(s[ring].mean()), len(px) / (w * h), *col.tolist(), cv2.resize(cut, (200, 200))))
    return out


def main():
    F = [f for f in rs.found() if f['object_value'] in KINDS and f['last_seen_at'] >= '2017']; at = [(lambda q: (q[0] - rw.OX, rw.OY - q[1]))(rw.utm(*f['geometry']['coordinates'])) for f in F]
    B = [Polygon(list(zip(b['p'][::2], b['p'][1::2]))) for f in glob.glob('public/data-pa/c/*.json') for b in json.load(open(f, encoding='utf8')).get('b', []) if len(b['p']) > 5]; T = STRtree(B)
    with cf.ThreadPoolExecutor(16) as p: S = list(p.map(rc.sights, F))
    jobs = collections.defaultdict(list)
    for n, s in enumerate(S):
        for _, k, g in s: jobs[k].append((n, at[n], g))
    print(len(F), 'signs in', len(jobs), 'photos', flush=True); seen = collections.defaultdict(list)
    with cf.ThreadPoolExecutor(16) as p:
        for r in p.map(look, jobs.items()):
            for n, *q in r:
                if q[0] < FAR: seen[n].append(q)
    n, out, pics = collections.Counter(), [], []
    for k in sorted(seen, key=lambda k: F[k]['last_seen_at'], reverse=True):
        x, z = at[k]; q = np.array([s[:9] for s in seen[k]]); w, foot, top, sky, full = np.median(q[:, 1:6], 0); h = top - foot; near = B[int(T.nearest(Point(x, z)))].distance(Point(x, z)); col = q[np.argmin(q[:, 0]), 6:9]
        if w * h < .5 or w > 9 or h > 7: n['too small or not one'] += 1; continue
        tall = foot > 1.9 and (sky > .45 or near > 5) and near > .4; low = foot < 1.1 and top < 3.2 and top > .7 and w > 1.3 and h > .5 and near > 2.5
        if not (tall or low): n['on a wall'] += 1; continue
        if any(math.dist((x, z), o[:2]) < 3 for o in out): n['seen twice'] += 1; continue
        n['on a pole' if tall else 'on the ground'] += 1; out.append([round(float(x), 1), round(float(z), 1), round(float(w), 1), round(float(h), 1), round(float(foot), 1), '#%02x%02x%02x' % tuple(int(v) for v in col), int(full < .82 and .75 < w / h < 1.4)]); pics.append((out[-1], sky, near, seen[k][0][9]))
    json.dump(sorted(out), open(sys.argv[1], 'w'), separators=(',', ':')); print(dict(n))
    if len(sys.argv) > 3 and sys.argv[2] == '--sheet':       # what was found, to look over
        R = []
        for o, sky, near, p in pics:
            p = p.copy()
            for i, t in enumerate((f'{o[0]:.0f},{o[1]:.0f}', f'{o[2]}x{o[3]} up {o[4]}', f'sky {sky:.1f} b {near:.0f}')): cv2.putText(p, t, (3, 13 + i * 14 if i < 2 else 195), 0, .43, (0, 0, 0), 3); cv2.putText(p, t, (3, 13 + i * 14 if i < 2 else 195), 0, .43, (0, 255, 255), 1)
            R.append(p)
        for s in range(0, len(R), 70): v = R[s:s + 70]; v += [v[0] * 0] * (-len(v) % 10); cv2.imwrite(sys.argv[3] % (s // 70), np.vstack([np.hstack(v[j:j + 10]) for j in range(0, len(v), 10)]))


if __name__ == '__main__': main()
