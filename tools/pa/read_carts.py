"""Finds the trash carts, alley tubs, dumpsters and utility boxes of Port Angeles in Mapillary's list of things its street photos show, and tells them apart by looking at the photos:
how large a thing is comes from how wide and tall it looks and how far away the camera stood, the kind of cart from the colour of its lid. No photo is kept.
Writes tools/regions/pa-carts.json for tools/pa/make_carts.py:   things  [kind, x, z]   and   poles  [x, z] where a box hangs up on a pole.
Run from the repository root with MAPILLARY_TOKEN set; about 20 minutes.   python tools/pa/read_carts.py"""
import collections, concurrent.futures as cf, json, math, os, sys, urllib.request
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw, read_signs as rs

FIELDS = 'id,computed_geometry,computed_rotation,camera_type,camera_parameters,width,height,thumb_2048_url'; FAR = 25      # metres: past this a thing is too small to judge
CONCRETE = (400, 900, 40, 130)      # concrete blocks beside the waterfront trail that are listed as junction boxes


def sights(f):
    """The three photos that show a thing largest, with its outline in each."""
    try: d = rw.get(f['id'] + '/detections', fields='image,geometry')['data']
    except Exception: return []
    s = [(np.ptp(g[:, 0]) * np.ptp(g[:, 1]), q['image']['id'], g) for q in d for g in rw.mvt(q['geometry'])[:1]]; return sorted(s, key=lambda t: -t[0])[:3]


def rays(i, c, g):
    """Which way each point of an outline lies from the camera: east, north and up on the game's grid."""
    if i['camera_type'] in ('spherical', 'equirectangular'): a, b = (g[:, 0] - .5) * 2 * np.pi, (g[:, 1] - .5) * np.pi; d = np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], 1)
    else: f, W, H = i['camera_parameters'][0], i['width'], i['height']; m = max(W, H); d = np.stack([(g[:, 0] - .5) * W / m / f, (g[:, 1] - .5) * H / m / f, np.ones(len(g))], 1)
    d = d @ rw.rot(i); cg, sg = math.cos(c[2]), math.sin(c[2]); return np.stack([d[:, 0] * cg - d[:, 1] * sg, d[:, 0] * sg + d[:, 1] * cg, d[:, 2]], 1)


def look(job):
    """Width, foot and top (metres from the camera's height) of everything wanted in one photo, how much of its lid is blue, and the lid's colour."""
    k, want = job; out = []
    try: i = rw.get(k, fields=FIELDS); c = rw.cam(i); im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(i['thumb_2048_url'], timeout=60).read(), np.uint8), 1); H, W = im.shape[:2]
    except Exception: return out
    for n, (x, z), g in want:
        far = math.hypot(x - c[0], z - c[1]); r = rays(i, c, g); up = r[:, 2] / np.hypot(r[:, 0], r[:, 1]); az = np.unwrap(np.arctan2(r[:, 0], r[:, 1])); q = (g * [W, H]).astype(np.int32); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [q], 1)
        a, b, w, h = cv2.boundingRect(q); t = b + max(1, h // 4); s = cv2.cvtColor(im[b:t, a:a + w], cv2.COLOR_BGR2HSV)[m[b:t, a:a + w] > 0]
        if len(s): out.append((n, far, float(np.ptp(az)) * far, float(up.min()) * far, float(up.max()) * far, float(((s[:, 0] > 98) & (s[:, 0] < 122) & (s[:, 1] > 110) & (s[:, 2] > 50)).mean()), *np.median(s, 0).tolist()))
    return out


def main():
    F = [f for f in rs.found() if f['object_value'] in ('object--trash-can', 'object--junction-box') and f['last_seen_at'] >= rs.SINCE]; at = [(lambda q: (q[0] - rw.OX, rw.OY - q[1]))(rw.utm(*f['geometry']['coordinates'])) for f in F]
    with cf.ThreadPoolExecutor(16) as p: S = list(p.map(sights, F))
    jobs = collections.defaultdict(list)
    for n, s in enumerate(S):
        for _, k, g in s: jobs[k].append((n, at[n], g))
    print(len(F), 'things in', len(jobs), 'photos', flush=True); seen = collections.defaultdict(list)
    with cf.ThreadPoolExecutor(16) as p:
        for r in p.map(look, jobs.items()):
            for n, *q in r:
                if q[0] < FAR: seen[n].append(q)
    things, poles = [], []; n = collections.Counter()
    for k in sorted(seen, key=lambda k: F[k]['last_seen_at'], reverse=True):        # the newest sighting stands for older ones on the same spot
        (x, z), q = at[k], np.array(seen[k]); w, foot, top = np.median(q[:, 1:4], 0); h = top - foot; blue = q[:, 4].max(); hue, sat = q[np.argmin(q[:, 0]), 5:7]
        if F[k]['object_value'] == 'object--trash-can':
            if h < .7 or h > 3.2 or foot > -.9: n['trash: not one'] += 1; continue
            kind = 'dumpster' if w > 1.75 and h > 1.2 else 'cartblue' if blue >= .4 else 'tub' if w > 1.22 and h < 1.8 and blue < .3 else 'cartgreen' if 60 < hue < 95 and sat >= 50 else 'cart'
        elif foot > .2:
            if .35 < w < 1.4 and all(math.dist((x, z), p) > 6 for p in poles): poles.append((round(float(x), 1), round(float(z), 1))); n['pole box'] += 1
            continue
        else:
            if foot > -1.1 or h < .6 or (CONCRETE[0] < x < CONCRETE[1] and CONCRETE[2] < z < CONCRETE[3]): n['box: not one'] += 1; continue
            kind = 'cabinet2' if w > .95 and h > 1.1 else 'cabinet'
        if any(math.dist((x, z), t[1:]) < (.55 if kind.startswith('cart') else 1.4) for t in things if t[0].startswith('cart') == kind.startswith('cart')): n['seen twice'] += 1; continue
        things.append((kind, round(float(x), 1), round(float(z), 1))); n[kind] += 1
    json.dump({'things': sorted(things, key=lambda t: (t[1], t[2])), 'poles': sorted(poles)}, open('tools/regions/pa-carts.json', 'w'), separators=(',', ':')); print(dict(n))


if __name__ == '__main__': main()
