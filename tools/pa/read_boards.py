"""Measures the boards on house walls in the street photos: how many centimetres show of each. It cuts out every house wall a photo sees, 64 pixels to the metre, takes the plainest 2.75 m square of it
and looks for the distance at which its rows repeat. Prints building id, centimetres and how clear the pattern is.
Walls that turned out to be trees, fences, garage doors or roofs were left out by eye, as were unclear ones (below .25), and brick, stucco and upright boards were read by eye; the result is
tools/regions/pa-house-walls.json, which make_walls.py puts in the map. About one height in seven is still doubtful.
Run from the repository root with MAPILLARY_TOKEN set; 5 minutes for 2,500 houses.   python tools/pa/read_boards.py [building ids]"""
import glob, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import wall_photos

OUT = 'data/cache/boards'; R = 64; N = 176


def plainest(m):
    """The square of wall with the least in it: no windows, no leaves."""
    H, W = m.shape[:2]; n = N // 8; best = (9, 0, 0)
    if W < N or H < N + 20: return None
    q = cv2.resize(m, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA); lab = cv2.cvtColor(q, cv2.COLOR_BGR2LAB).astype(np.float32); hsv = cv2.cvtColor(q, cv2.COLOR_BGR2HSV); leaf = (hsv[..., 0] > 28) & (hsv[..., 0] < 48) & (hsv[..., 1] > 70)
    for y in range(max(0, (H - 290) // 8), max(1, (H - N - 12) // 8) + 1, 2):
        for x in range(0, W // 8 - n + 1, 2):
            t = lab[y:y + n, x:x + n].reshape(-1, 3); mid = np.median(t, 0); s = np.mean((np.abs(t - mid) * [.6, 1.5, 1.5]).sum(1) > 14) + leaf[y:y + n, x:x + n].mean() + (.5 if mid[0] < 25 or mid[0] > 250 else 0)
            if s < best[0]: best = (s, y * 8, x * 8)
    return m[best[1]:best[1] + N, best[2]:best[2] + N]


def spacing(g):
    """Metres between the lines across a picture and how clear they are, from how well its rows match themselves further down."""
    g = g.astype(np.float32).mean(2); h = np.clip(g - cv2.GaussianBlur(g, (0, 0), 6), -25, 25); acc = np.zeros(60); n = 0
    for y in (0, 40, 80):
        for x in range(0, N - 31, 24): r = h[y:y + 96, x:x + 32].mean(1); r = (r - r.mean()) / (r.std() + 1); acc += [(r[:96 - k] * r[k:]).mean() for k in range(60)]; n += 1
    acc /= n; best = (0, 0)
    for k in range(5, 26):
        if acc[k] < acc[k - 1] or acc[k] < acc[k + 1]: continue
        v = acc[k] + .5 * acc[2 * k] - .5 * acc[int(k * 1.5)] - .6 * acc[k // 2]
        if v > best[0] * 1.05: a, b, c = acc[k - 1:k + 2]; best = (v, k + (a - c) / (2 * (a - 2 * b + c) - 1e-9))
    for q in (4, 3, 2):      # two, three or four boards taken for one
        k = best[1] / q
        if k < 4: continue
        j = max(range(max(3, round(k) - 1), round(k) + 2), key=lambda i: acc[i])
        if acc[j] >= max(acc[j - 1], acc[j + 1]) and acc[j] > .55 * acc[round(best[1])]: return best[1] / q / R, best[0]
    return best[1] / R, best[0]


if __name__ == '__main__':
    wall_photos.main(sys.argv[1:] or ['house'], OUT, R)
    for f in sorted(glob.glob(OUT + '/*.jpg')):
        p = plainest(cv2.imread(f))
        if p is not None and p.shape[:2] == (N, N): s, k = spacing(p); print(os.path.basename(f)[:-4], round(s * 100), round(float(k), 2))
