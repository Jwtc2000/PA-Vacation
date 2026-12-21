"""Stream lidar published as COPC tiles (NOAA Digital Coast's copy on AWS) for the play area into 1 m rasters, the same rasters fetch_lidar.py makes.
Run through fetch_lidar.py, which hands over when the region's lidar kind is copc. Only the part of each tile inside the area is read. Nothing raw is kept on disk."""
import json, re, io, time, numpy as np, requests, laspy, concurrent.futures as cf
from laspy.copc import Bounds
from region import R
from fetch_checks import holes

L = R['lidar']; ex = json.load(open('extent.json')); x0, y0, x1, y1 = ex['x0'], ex['y0'], ex['x1'], ex['y1']
s = requests.Session(); s.headers['User-Agent'] = 'uw-sim-data-fetch/0.1'
# The index lists each tile's bounds in its own UTM 10N metres: name, min_x, max_x, min_y, (max_y, min_z, max_z)
tiles = []
ix = s.get(L['base'] + L['index'], timeout=120); ix.raise_for_status()
for row in ix.text.splitlines()[1:]:
    name, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
    if len(v) >= 4 and v[0] < x1 and v[1] > x0 and v[2] < y1 and v[3] > y0: tiles.append(name.strip())
print(L['dataset'], 'tiles', len(tiles), flush=True)
if not tiles: raise SystemExit('the lidar set has no tiles over this area')
W, H = x1 - x0, y1 - y0
dsm = np.full((H, W), -999, np.float32); bld = np.full((H, W), -999, np.float32); veg = np.full((H, W), -999, np.float32); nb = np.zeros((H, W), np.uint16)
hist = np.zeros(256, int); Q = Bounds(mins=np.array([x0, y0]), maxs=np.array([x1, y1]))


failed = []


def get(n):
    for k in range(4):
        try:
            with laspy.CopcReader.open(L['base'] + n) as r: return r.query(Q)
        except Exception as e: err = e
        if k < 3: time.sleep(3 * (k + 1))
    print('fail', n, err, flush=True); failed.append(n); return None


with cf.ThreadPoolExecutor(4) as p:
    for i, l in enumerate(p.map(get, tiles)):
        if l is None or not len(l): continue
        X, Y, Z, C = np.asarray(l.x), np.asarray(l.y), np.asarray(l.z), np.asarray(l.classification)
        m = (C != 7) & (C != 18); X, Y, Z, C = X[m], Y[m], Z[m], C[m]   # 7 and 18 are noise
        hist += np.bincount(C, minlength=256)
        c = (X - x0).astype(int); r = (y1 - Y).astype(int)
        m = (c >= 0) & (c < W) & (r >= 0) & (r < H); c, r, Z, C = c[m], r[m], Z[m].astype(np.float32), C[m]
        np.maximum.at(dsm, (r, c), Z)
        q = C == 6; np.maximum.at(bld, (r[q], c[q]), Z[q]); np.add.at(nb, (r[q], c[q]), 1)
        q = (C >= 3) & (C <= 5); np.maximum.at(veg, (r[q], c[q]), Z[q])
        print(i + 1, '/', len(tiles), flush=True)
holes('lidar tiles', failed)   # after trying every tile, before lidar.npz is written
print({i: int(v) for i, v in enumerate(hist) if v})
np.savez_compressed('lidar.npz', dsm=dsm, bld=bld, veg=veg, nb=nb); print('coverage', (dsm > -900).mean())
