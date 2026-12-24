"""Clears the mounds and pits beside the parking lots of ridge.bin. The road and the lots are level, and the hillside was left standing in the few meters between them, as
spikes up to 6 m tall. Near a lot, ground that stands above (or lies below) the ground on both sides of it, within 10 m, comes down (or up) to the line between them. The strip where the road's shoulder and a lot's
edge meet is leveled too: it had been given to neither. make_ridge.py calls this itself. For tiles made before it did (once is enough): REGION=pa python tools/level_lots.py"""
import json, numpy as np
CH, NEAR = 128, 16  # meters a tile is wide, and how far from a lot this looks

def level_lots(tiles, keys, lots, roads, cell=2, half=5.4):
    """tiles: heights, one square per chunk of `keys`. lots, roads: outlines and center lines as [(x, z), ...]. Changes tiles; returns the numbers of those it changed."""
    ix = {tuple(k): i for i, k in enumerate(keys)}; n = CH // cell; seg = np.concatenate([np.hstack([p[:-1], p[1:]]) for p in map(np.asarray, roads)]); done = set()
    for q in map(np.asarray, lots):
        x0, z0 = (np.floor((q.min(0) - NEAR - 14) / cell) * cell).astype(int); x1, z1 = (q.max(0) + NEAR + 14).astype(int); X, Z = np.meshgrid(np.arange(x0, x1, cell), np.arange(z0, z1, cell))
        H = np.full(X.shape, np.nan)
        for cx, cz in {(int(a), int(b)) for a, b in zip(X.ravel() // CH, Z.ravel() // CH)}:
            if (cx, cz) in ix: m = (X // CH == cx) & (Z // CH == cz); H[m] = tiles[ix[cx, cz]][(Z[m] % CH) // cell, (X[m] % CH) // cell]
        def far(lines):
            d = np.full(X.shape, 1e9)
            for ax, az, bx, bz in lines: ux, uz = bx - ax, bz - az; t = np.clip(((X - ax) * ux + (Z - az) * uz) / max(ux * ux + uz * uz, 1e-9), 0, 1); d = np.minimum(d, np.hypot(ax + ux * t - X, az + uz * t - Z))
            return d
        ring = np.hstack([q, np.roll(q, -1, 0)]); inside = np.zeros(X.shape, bool)
        for ax, az, bx, bz in ring:
            if az != bz: inside ^= ((az > Z) != (bz > Z)) & (X < ax + (Z - az) * (bx - ax) / (bz - az))
        edge = far(ring); s = seg[(seg[:, [0, 2]].max(1) > x0) & (seg[:, [0, 2]].min(1) < x1) & (seg[:, [1, 3]].max(1) > z0) & (seg[:, [1, 3]].min(1) < z1)]
        # the road is level across its width and the lot right up to its edge: where the two are close, the old grading gave the strip between them to neither
        flat = H.copy(); core = inside & (edge >= 2.2) & ~np.isnan(H); rim = (edge < np.where(inside, 2.2, 3)) & ~core & ~np.isnan(H); known = core.copy()
        for _ in range(3):
            v, c = np.pad(np.where(known, flat, 0), 1), np.pad(known.astype(float), 1); S = sum(np.roll(v, k, (0, 1)) for k in ((1, 0), (-1, 0), (0, 1), (0, -1))); C = sum(np.roll(c, k, (0, 1)) for k in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            add = rim & ~known & (C[1:-1, 1:-1] > 0); flat[add] = (S[1:-1, 1:-1][add] / C[1:-1, 1:-1][add]); known |= add
        d, hx, hz = np.full(X.shape, 1e9), X.astype(float), Z.astype(float)
        for ax, az, bx, bz in s:
            ux, uz = bx - ax, bz - az; t = np.clip(((X - ax) * ux + (Z - az) * uz) / max(ux * ux + uz * uz, 1e-9), 0, 1); e = np.hypot(ax + ux * t - X, az + uz * t - Z); m = e < d; d[m] = e[m]; hx[m] = (ax + ux * t)[m]; hz[m] = (az + uz * t)[m]
        on = (d <= half) & (edge < NEAR) & ~np.isnan(H) & (~inside | (edge < 2.2)); i, j = np.clip((hx - x0) / cell, 0, X.shape[1] - 1.001), np.clip((hz - z0) / cell, 0, X.shape[0] - 1.001); a, b = i % 1, j % 1; i, j = i.astype(int), j.astype(int)
        mid = (H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b; on &= ~np.isnan(mid); flat[on] = mid[on]; old, H = H, flat
        free = ~inside & ~known & ~on & (edge < NEAR) & (d > half) & ~np.isnan(H); new = H.copy()
        for _ in range(4):
            for r in (5, 4, 3, 2, 1):
                for dx, dz in ((1, 0), (0, 1), (1, 1), (1, -1)):
                    a, b = np.roll(new, (dz * r, dx * r), (0, 1)), np.roll(new, (-dz * r, -dx * r), (0, 1)); mid = (a + b) / 2; new = np.where(free & ((new > np.fmax(a, b)) | (new < np.fmin(a, b))) & ~np.isnan(mid), mid, new)
        soft = new.copy()  # and no creases where it moved
        for _ in range(3): b = np.pad(soft, 1, 'edge'); soft = np.where(free & (abs(new - H) > .05), (b[1:-1, 1:-1] * 4 + b[:-2, 1:-1] + b[2:, 1:-1] + b[1:-1, :-2] + b[1:-1, 2:]) / 8, soft)
        new = np.where(free, H + (soft - H) * np.clip((NEAR - edge) / 8, 0, 1), H)  # fading out into the hillside
        for j, i in zip(*np.where(abs(new - old) > .01)):
            x, z = int(X[j, i]), int(Z[j, i])
            for cx in {x // CH, (x - 1) // CH}:
                for cz in {z // CH, (z - 1) // CH}:  # tiles share their edges
                    if (cx, cz) in ix: tiles[ix[cx, cz]][(z - cz * CH) // cell, (x - cx * CH) // cell] = new[j, i]; done.add(ix[cx, cz])
        print('  lot at', q[0].round(), 'highest cut', round(float(np.nanmax(old - new)), 1), 'm, deepest fill', round(float(np.nanmax(new - old)), 1), 'm')
    return sorted(done)

if __name__ == '__main__':
    from region import R
    O = R['out']; M = json.load(open(f'{O}/world.json', encoding='utf8')); g = M['ridge']; n = g['n']; w = json.load(open(f'{O}/roads_wide.json')); pts = lambda p: np.array(p).reshape(-1, 2)
    d = np.fromfile(f'{O}/ridge.bin', '<u2').reshape(-1, n, n); T = np.array([a * st + lo for a, (lo, st) in zip(d.astype(float), g['b'])])
    for t in level_lots(T, g['k'], [pts(a['p']) for a in w['a']], [pts(e[2]) for e in w['e'][w['ridge']['e']:]], g['cell']):
        lo = np.floor(T[t].min() * 100) / 100 - .01; st = max(.002, np.ceil((T[t].max() - lo + .02) / 65535 * 1e5) / 1e5); d[t] = np.round((T[t] - lo) / st).clip(0, 65535); g['b'][t] = [round(float(lo), 2), float(st)]
    d.tofile(f'{O}/ridge.bin'); open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
