"""Outlines of the infields, play areas and small courts in Port Angeles's parks: src/regions/pa/parks/pads.ts.
Grass throws the lidar's light back much more strongly than dirt, wood chips, rubber or asphalt, so each patch shows as a dark shape in the strength of the ground echo
(2017 USGS lidar, public domain). A patch is found from a point inside it (SEEDS). What stands on it is listed by hand in src/regions/pa/parks/lots.ts.
Run from the repository root:   python tools/pa/read_parks.py   (needs laspy[lazrs], scipy, opencv and network; about a minute)"""
import concurrent.futures as cf, json, re
import cv2, laspy, numpy as np, requests
from laspy.copc import Bounds
from scipy import ndimage as ndi

R = json.load(open('tools/regions/pa.json')); L, (OX, OZ) = R['lidar'], R['origin']; GRASS, S = 51000, 4      # pixels a metre
# name: a point inside, how far around to look, what it is made of (letters of the ground map: D gravel or chips, A asphalt), radius that cuts off paths joined to it
SEEDS = {
    'shaneEast': (-2336, -686, 26, 'D', 1.6), 'shaneWest': (-2470, -648, 28, 'D', 1.6), 'shanePlay': (-2316, -620, 24, 'D', 1), 'elks': (-1638, 717, 26, 'D', 1.6), 'civic': (812, 822, 40, 'D', 1),
    'crownPlay': (-3151, -1517, 12, 'D', .5), 'kielPlay': (-964, 998, 14, 'D', .5), 'rainsPlay': (553, 1291, 14, 'D', .5), 'oakPlay': (-590, 264, 14, 'D', .5), 'pierPlay': (99.5, -163, 12, 'D', .8), 'willsonCourt': (-1246, 101, 16, 'A', .5),
    'lincolnNW': (-3690, 220, 26, 'D', 1), 'lincolnNE': (-3650, 230, 22, 'D', 2.2), 'lincolnSW': (-3712, 263, 34, 'D', 1), 'lincolnSE': (-3648, 272, 34, 'D', 1), 'lincolnWest': (-3570, 315, 28, 'D', 1), 'lincolnEast': (-3522, 328, 28, 'D', 1),
}


def index():
    out = []
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); out.append((n.strip(), [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]))
    return out


def echo(tiles, x, z, r):
    """Strength of the ground echo around a point, in pixels of 1/S m."""
    x0, x1, y0, y1 = x - r + OX, x + r + OX, OZ - z - r, OZ - z + r; P = []
    for n, v in tiles:
        if v[0] < x1 and v[1] > x0 and v[2] < y1 and v[3] > y0:
            with laspy.CopcReader.open(L['base'] + n) as f: q = f.query(Bounds(mins=np.array([x0, y0]), maxs=np.array([x1, y1])))
            g = np.asarray(q.classification) == 2; P.append(np.c_[np.asarray(q.x)[g] - x0, y1 - np.asarray(q.y)[g], np.asarray(q.intensity, float)[g]])
    p = np.concatenate(P); n = int(2 * r * S); i = tuple(np.clip((p[:, k] * S).astype(int), 0, n - 1) for k in (1, 0)); s, c = np.zeros((n, n)), np.zeros((n, n)); np.add.at(s, i, p[:, 2]); np.add.at(c, i, 1)
    return ndi.gaussian_filter(s, 1.8) / np.maximum(ndi.gaussian_filter(c, 1.8), 1e-6)


def outline(tiles, name):
    x, z, r, kind, cut = SEEDS[name]; e = echo(tiles, x, z, r); k = e.shape[0] // 2; here = np.median(e[k - 4:k + 5, k - 4:k + 5]); dark = e < (here + GRASS) / 2; d = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(cut * 2 * S) | 1,) * 2)
    lab, _ = ndi.label(cv2.morphologyEx(dark.astype(np.uint8), cv2.MORPH_OPEN, d)); m = (lab == lab[k, k]) & (lab > 0)
    if not m.any(): raise SystemExit(f'{name}: nothing dark there')
    if name != 'civic': m = ndi.binary_fill_holes(m)
    cs, tree = cv2.findContours(m.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); out = []
    for c, t in sorted(zip(cs, tree[0]), key=lambda q: -cv2.contourArea(q[0])):
        if cv2.contourArea(c) < 40 * S * S * (t[3] >= 0) + 9 * S * S: continue
        c = cv2.approxPolyDP(c, .3 * S, True)[:, 0]; out.append([round(float(v), 1) for q in c for v in (q[0] / S + x - r + .125, q[1] / S + z - r + .125)])
    print(name, kind, round(m.sum() / S / S), 'm2', [len(o) // 2 for o in out]); return kind, out


if __name__ == '__main__':
    tiles = index(); names = list(SEEDS)
    with cf.ThreadPoolExecutor(4) as ex: got = dict(zip(names, ex.map(lambda n: outline(tiles, n), names)))
    with open('src/regions/pa/parks/pads.ts', 'w') as f:
        f.write('// Made by tools/pa/read_parks.py from the 2017 USGS lidar. Do not edit by hand. Kind of ground, outline (x, z pairs), holes.\nexport const PADS: Record<string, [string, number[], ...number[][]]> = {\n')
        for n, (k, o) in got.items(): f.write(f"  {n}: {json.dumps([k, *o], separators=(',', ':'))},\n".replace('"', "'"))
        f.write('};\n')
