"""Port Angeles's 2017 lidar on a half-metre grid in the map's own frame, for tools that look at whole roofs: the height a single echo came from, how many echoes, and the bare ground.
Run from the repository root; needs laspy[lazrs], 8 GB of memory, 4 GB of downloads and about 15 minutes. Writes data/cache/pa-grid.npz.   python tools/pa/lidar_grid.py"""
import json, multiprocessing as mp, os, re
import numpy as np

C = .5
OUT = 'data/cache/pa-grid.npz'


def frame():
    w = json.load(open('public/data-pa/world.json')); return int(w['x0']), int(w['z0']), int(w['w'] * w['cell'] / C), int(w['h'] * w['cell'] / C)


def tile(job):
    """One lidar tile: the highest single echo, the highest echo of all, the lowest ground echo and the counts, with the corner they belong at."""
    import laspy, requests, io
    url, ox, oz, dx, dz = job; X0, Z0, W, H = frame()
    raw = requests.get(url, timeout=600); raw.raise_for_status(); q = laspy.read(io.BytesIO(raw.content))
    x, z, y = np.asarray(q.x) - ox - dx, oz - np.asarray(q.y) - dz, np.asarray(q.z, np.float32); c = np.asarray(q.classification); one = np.asarray(q.number_of_returns) == 1
    i, j = np.floor((z - Z0) / C).astype(np.int64), np.floor((x - X0) / C).astype(np.int64); k = (i >= 0) & (i < H) & (j >= 0) & (j < W) & (y > -10) & (y < 260) & ~np.isin(c, (7, 18)); i, j, y, c, one = i[k], j[k], y[k], c[k], one[k]
    if not len(i): return None
    i0, j0 = i.min(), j.min(); h, w = i.max() - i0 + 1, j.max() - j0 + 1; f = (i - i0) * w + j - j0
    def top(m, sign=1):
        o = np.full(h * w, -np.inf, np.float32); np.maximum.at(o, f[m], sign * y[m]); return np.where(np.isfinite(o), sign * o, np.nan).reshape(h, w).astype(np.float32)
    up = c != 2
    return int(i0), int(j0), top(one & up), top(up), top(c == 2, -1), np.bincount(f[one & up], minlength=h * w).clip(0, 255).astype(np.uint8).reshape(h, w), np.bincount(f, minlength=h * w).clip(0, 255).astype(np.uint8).reshape(h, w)


def main():
    import requests
    R = json.load(open('tools/regions/pa.json')); L = R['lidar']; (ox, oz), (dx, dz) = R['origin'], R.get('lidar_shift', (0, 0)); X0, Z0, W, H = frame(); jobs = []
    for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
        n, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
        if v[0] < X0 + ox + W * C + 2 and v[1] > X0 + ox and v[2] < oz - Z0 and v[3] > oz - Z0 - H * C - 2: jobs.append((L['base'] + n.strip(), ox, oz, dx, dz))
    G = [np.full((H, W), np.nan, np.float32) for _ in range(3)] + [np.zeros((H, W), np.uint8) for _ in range(2)]
    with mp.Pool(3) as p:
        for n, r in enumerate(p.imap_unordered(tile, jobs)):
            print(n + 1, 'of', len(jobs), flush=True)
            if r is None: continue
            s = np.s_[r[0]:r[0] + r[2].shape[0], r[1]:r[1] + r[2].shape[1]]
            G[0][s] = np.fmax(G[0][s], r[2]); G[1][s] = np.fmax(G[1][s], r[3]); G[2][s] = np.fmin(G[2][s], r[4]); G[3][s] = np.maximum(G[3][s], r[5]); G[4][s] = np.maximum(G[4][s], r[6])
    os.makedirs('data/cache', exist_ok=True); np.savez(OUT, one=G[0], top=G[1], ground=G[2], ones=G[3], all=G[4]); print('cells with an echo %.0f%%' % (100 * (G[4] > 0).mean()))


if __name__ == '__main__': main()
