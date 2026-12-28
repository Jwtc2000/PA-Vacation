"""Lays flat the places downtown where the ground of the lidar survey is blurred or filled in as a slope: the covered level of the garage on Front Street, which is dug into the hill,
and the paved lot beside the old service station, where a building stood until a few years ago, and the two levels of the esplanade beside the ferry dock. Heights are set, not added, so it is safe to repeat.
Run from the repository root after everything else that changes the ground (grade_walks.py) and before photo_walls.py and tools/skate/make_rails.py.   python tools/pa/level_lots.py"""
import json
import numpy as np
O = 'public/data-pa/'
# frame (x, z, and the way u runs), u and v from and to, height there: at the corner u0, v0 and how much it climbs per metre along u and along v
LOTS = [((-52, -188, .8543, .5197), -7.6, 11, -43.6, 12.6, 5.07, 0, .008), ((-9, -56, .8536, .521), 1, 22, -20.4, -8.6, 9.45, .038, .006),
        # the esplanade by the ferry dock: the upper walk, and the walk three steps below it at the sea wall
        ((-204.69, -359.59, .8502, .5264), -20, 104, 1.5, 8, 4.76, -.0004, 0), ((-204.69, -359.59, .8502, .5264), -27, -12, -4.4, .9, 4.72, -.026, 0), ((-204.69, -359.59, .8502, .5264), -12, 88, -4.4, .9, 4.33, 0, 0), ((-204.69, -359.59, .8502, .5264), 88, 108, -4.4, .9, 4.33, .0135, 0),
        *[((-204.69, -359.59, .8502, .5264), 18.21 * k + .4, 18.21 * k + 5.1, .2, 1.6, 4.72, 0, 0) for k in range(5)]]


def main():
    M = json.load(open(O + 'world.json', encoding='utf8')); z = np.fromfile(O + 'terrain.bin', '<u2').reshape(M['h'], M['w']); c = M['cell']; n = 0
    for (x, y, a, b), u0, u1, v0, v1, h, hu, hv in LOTS:
        X, Z = np.meshgrid(M['x0'] + (np.arange(M['w']) + .5) * c - x, M['z0'] + (np.arange(M['h']) + .5) * c - y); u, v = X * a + Z * b, Z * a - X * b
        m = (u > u0) & (u < u1) & (v > v0) & (v < v1); new = np.round((h + hu * (u[m] - u0) + hv * (v[m] - v0) - M['hmin']) / M['hs']).astype('<u2'); n += int((z[m] != new).sum()); z[m] = new
    z.tofile(O + 'terrain.bin'); print(n, 'cells changed')


if __name__ == '__main__': main()
