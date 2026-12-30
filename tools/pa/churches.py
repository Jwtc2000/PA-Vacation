"""Four churches of Port Angeles as street photos and the lidar show them. The map has one outline for each, with one height for a steep nave, its porch, its tower and the flat halls round it. Here each part is a building of its
own with its own roof, and its walls are drawn piece by piece (src/regions/pa/facades.ts). photo_walls.py calls both steps: `parts` before the walls are read, `walls` with its Wall. Safe to repeat: the parts are made afresh every time.
A church has its own frame: u along the street, v to the right of that (about south), metres from a point in the middle; heights of parts are above the building's ground level g, as in the lidar. Walls: W, S, E, N by the side they face,
measured from the left for somebody who faces them; their heights are from the ground in front, read off the photo with its own scale."""
import json, math
import numpy as np
from shapely.geometry import Polygon
import halls, front, old_corner

FRAMES = {117: (-719, 493, .8519, .5238), 1257: (-526, 351, .8505, .526), 11523: (-540, 539, .8558, .5174), 113: (-823, 1159, .8574, .5146)}
SIDE = {'W': 0, 'S': 1, 'E': 2, 'N': 3}
BRICK, CREAM, TAN, BROWN = '#99704a', '#bdb28f', '#ab8f66', '#6a574c'      # 117: tan brick, cream boards, tan trim, brown shingles
RED, STONE, BASE, SLATE, OLDRED = '#50352e', '#9a9187', '#a09c92', '#4a4f50', '#66402f'      # 1257: dark red brick
SAND, PALE, GREEN, PATINA = '#ab9982', '#beb394', '#3f8a6e', '#7c8a86'      # 11523: rough beige stucco, pale piers, green trim, grey-green metal
GREY, STEEL, TILE = '#abb0b0', '#868c92', '#86584a'      # 113: grey ribbed boards, dark grey metal roof, red brick
GLASS, WOOD = '#474d53', '#553022'
# building: its parts: id, u0, u1, v0, v1, height of the walls, ridge height (None: flat), which way the ridge runs, colours of walls and roof, material, roof edge
PARTS = {
    117: [(117, -20.4, -10.1, -2.9, 16.3, 6.7, 12.9, 'v', BRICK, '#7f786a', 'brick', TAN), (90117, -18.2, -13.2, 16.3, 18, 4.3, 7.3, 'v', BRICK, BROWN, 'brick', '#4f4038'), (91117, -17.6, -14.4, -4.6, -2.9, 6.3, 8.9, 'hip', CREAM, BROWN, 'siding', TAN),
          (92117, -10.1, 13.2, -2.2, 6.8, 6.6, 11, 'u', CREAM, BROWN, 'siding', CREAM), (93117, -8.6, -.2, -5, 2.4, 6.5, 11.5, 'v', CREAM, BROWN, 'siding', TAN), (94117, -8.5, 29, -10.4, -1.5, 5.1, None, '', CREAM, '#b9b6ac', 'siding', TAN), (95117, -10.1, 12.4, 6.8, 15, 5.4, None, '', CREAM, '#b9b6ac', 'siding', TAN)],
    1257: [(90257, 25, 35.2, -6, 17, 6.9, 12.6, 'v', RED, SLATE, 'brick', '#d9d6cc'), (91257, 25.8, 34.5, 17, 17.7, 7.6, None, '', RED, SLATE, 'brick', STONE), (92257, 23.2, 36.9, -5.9, .9, 6.6, 9.9, 'u', RED, SLATE, 'brick', '#d9d6cc'), (93257, 15, 25, -3, 12.5, 5.4, None, '', OLDRED, '#6c6b68', 'brick', '#6e3a30')],
    11523: [(11523, -25, -2.3, -11.2, -2, 10.8, 13.9, 'u', SAND, PATINA, 'stucco', '#37524b'), (90523, -2.3, 1.9, -9, -3.5, 9.7, 11.9, 'u', SAND, PATINA, 'stucco', '#37524b'), (91523, -25.3, -21.5, -2.6, 1.4, 19.2, 20, 'hip', PALE, GREEN, 'stucco', GREEN), (92523, -2.9, 1, -14, -9, 4.5, 6.1, 'v', SAND, GREEN, 'stucco', '#37524b'),
            (93523, -12.2, 1.2, -2, 17, 7.5, 10.2, 'v', SAND, PATINA, 'stucco', '#37524b'), (94523, -25, 1, 17, 26.4, 7.8, 10.7, 'u', SAND, PATINA, 'stucco', '#37524b'), (95523, 7.6, 23.4, -10.4, 24, 6.1, None, '', SAND, '#8d8c88', 'stucco', '#4b4a45'), (96523, 1, 7.6, 15.6, 24, 6.1, None, '', SAND, '#8d8c88', 'stucco', '#4b4a45'), (97523, 1.2, 7.6, -5.4, 3, 3.6, None, '', SAND, '#8d8c88', 'stucco', '#4b4a45'), (98523, -24.7, -22, 1.4, 17, 4.1, None, 'posts', GREEN, PATINA, None, '#5d9c84')],
    113: [(113, -19.2, 10.6, -12.4, 0, 5.8, 13.2, 'u', GREY, STEEL, 'stucco', '#3d4347'), (90113, 3.4, 9.4, 0, 12.7, 5.8, 9.2, 'v', GREY, STEEL, 'stucco', '#3d4347'), (91113, -1, 3.4, 6.4, 11.6, 5.5, 8, 'u', GREY, STEEL, 'stucco', '#3d4347'), (92113, -20.4, -10.4, 0, 5.4, 4.8, None, '', GREY, '#8f9290', 'stucco', '#4a4f52'), (93113, 10.6, 14.9, -7.4, 2.8, 5.4, None, 'posts', '#565f64', '#8f9290', None, '#8fa6ac')],
}
FRAMES.update({**halls.FRAMES, **front.FRAMES, **old_corner.FRAMES}); PARTS.update({**halls.PARTS, **front.PARTS, **old_corner.PARTS})
OWN = {p[0] for P in PARTS.values() for p in P} | set(PARTS); EXTRA = OWN - set(PARTS); BOX, LOW = {}, {}


def world(i, u, v): x, z, a, b = FRAMES[i]; return round(x + u * a - v * b, 2), round(z + u * b + v * a, 2)


def parts(C):
    """Puts the parts in place of the one building, and works out how high the ground is in front of each wall."""
    M = json.load(open('public/data-pa/world.json', encoding='utf8')); H = np.fromfile('public/data-pa/terrain.bin', '<u2').reshape(M['h'], M['w'])
    def ground(x, z): a, c = (x - M['x0']) / M['cell'], (z - M['z0']) / M['cell']; i, j = int(a), int(c); p, q = a - i, c - j; h = H[j:j + 2, i:i + 2] * M['hs'] + M['hmin']; return float((h[0, 0] * (1 - p) + h[0, 1] * p) * (1 - q) + (h[1, 0] * (1 - p) + h[1, 1] * p) * q)
    for c in C.values():
        if 'b' not in c: continue
        c['b'] = [b for b in c['b'] if b['i'] not in EXTRA]
        for b in [b for b in c['b'] if b['i'] in PARTS]:
            i = b['i']; new = []
            for q, u0, u1, v0, v1, e, ridge, way, wall, roof, mat, edge in PARTS[i]:
                P = [world(i, *t) for t in ((u0, v0), (u0, v1), (u1, v1), (u1, v0))]; _, _, a, d = FRAMES[i]; ang = math.atan2(d, a); U, V = u1 - u0, v1 - v0; m = world(i, (u0 + u1) / 2, (v0 + v1) / 2)
                r = {'t': 'f', 'u': []} if ridge is None else {'t': 'g', 'r': [[*m, round(V if way == 'v' else U, 2), round(U if way == 'v' else V, 2), round(ang + math.pi / 2 * (way == 'v'), 3), ridge, int(way == 'hip'), e]]}
                new.append({'i': q, 'p': [v for t in P for v in t], 'g': b['g'], 'gm': b['gm'], 'e': e, 'tp': ridge or e, 'r': r, 's': 'brickmod', 'c': wall, 'rc': roof, 'f': 2 if e > 6 else 1, 'mt': mat, 'tr': edge, **({'sm': 1} if ridge and i in (113, 11523, 4009) else {})} if mat else {'i': q, 'p': [v for t in P for v in t], 'g': b['g'], 'gm': b['gm'], 'e': e, 'tp': e, 'r': r, 's': 'canopy', 'c': wall, 'rc': roof, 'f': 1, 'tr': edge})
                BOX[q] = (u0, u1, v0, v1); LOW[q] = b['g']
                for k in range(4):
                    (x0, z0), (x1, z1) = P[k], P[(k + 1) % 4]; L = math.dist(P[k], P[(k + 1) % 4]); n = (-(z1 - z0) / L, (x1 - x0) / L); LOW[q, k] = sorted(ground(x0 + (x1 - x0) * (s + .5) / 9 + n[0], z0 + (z1 - z0) * (s + .5) / 9 + n[1]) for s in range(9))[4] - b['g']
            if i == 1257 and b['c'] == OLDRED and b['e'] == 3.8: c['b'] += new      # done before; cutting twice would move a corner by a hair
            elif i == 1257:       # the school beside it keeps its outline, without the church
                x = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0).difference(Polygon([world(i, *t) for t in ((15, -11.5), (15, 30), (60, 30), (60, -11.5))])); x = max(getattr(x, 'geoms', [x]), key=lambda g: g.area); p = list(x.exterior.coords)[:-1]
                if sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(p, p[1:] + p[:1])) > 0: p = p[::-1]
                k = p.index(min(p)); p = p[k:] + p[:k]      # always from the same corner, so that a second run changes nothing
                b.update(p=[round(v, 2) for t in p for v in t], e=3.8, tp=3.8, r={'t': 'f', 'u': []}, c=OLDRED, rc='#6c6b68', mt='brick', tr='#6e3a30', s='brickmod')
                for k in ('bk', 'en', 'h'): b.pop(k, None)
                c['b'] += new
            else: b.clear(); b.update(new[0]); c['b'] += new[1:]


def walls(Wall):
    def W(q, side, x0=0, h0=0, kx=1, ky=1): return Wall(q, SIDE[side], x0, h0, kx, ky)
    def long(q, side): u0, u1, v0, v1 = BOX[q]; return v1 - v0 if side in 'WE' else u1 - u0
    def up(q, side, h): return round(h - LOW[q, SIDE[side]], 2)      # from a height above g to one above the ground there
    def plain(q, sides, c, mat):
        for s in sides: W(q, s).panel(0, long(q, s), 0, 30, c, mat)
    def slab(w, a, b, lo, hi, hi2, c, mat, o0, o1): w.q.append(['V', w.x(a), w.x(b), w.h(lo), w.h(hi), c, mat, o0, o1, w.h(hi2)]); return w
    def rake(w, a, b, h0, h1, c, t=.2, o=.08): return w.bar(a, b, h0, h1, c, t, o)
    def dot(w, x, h, r, c, o0, o1, n=9):      # a round thing from thin boxes, sizes in metres
        for k in range(n): u = -r + 2 * r * (k + .5) / n; t = math.sqrt(r * r - u * u); a, b = w.x(x), w.h(h); w.q.append(['B', round(a + u - r / n, 2), round(a + u + r / n, 2), round(b - t, 2), round(b + t, 2), c, 'stucco', o0, o1])
        return w

    # ---- 117: a steep tan brick nave with a gabled porch to the corner; cream boarded halls behind and beside it
    WHITE = '#d6d0c0'; w = W(117, 'W', 80, 395, .0371, -.0371); w.panel(80, 600, 420, 230, BRICK, 'brick')
    for a, b in ((80, 107), (184, 210), (327, 351), (469, 494), (571, 598)): w.box(a, b, 420, 274, BRICK, 0, .38, 'brick').box(a - 1, b + 1, 275, 268, WHITE, 0, .42).box(a - 1, b + 1, 268, 258, WHITE, 0, .22)
    def lancet(w, a, b, lo, hi, n):      # pointed windows with stone bars and little panes at the foot
        w.box(a - 2, b + 2, lo + 4, lo, TAN, 0, .16).arch(a, b, lo, hi, TAN, GLASS, abs(hi - lo) * .3, .06, 1)
        for k in range(1, n): x = a + (b - a) * k / n; w.box(x - 1.2, x + 1.2, lo, hi + abs(hi - lo) * .17, TAN, .06, .12)
        w.box(a, b, lo - 12, lo - 14, TAN, .06, .12)
        if n > 2: m = (a + b) / 2; w.bar(m - (b - a) / 6, m, hi + 24, hi + 8, TAN, .07, .1).bar(m, m + (b - a) / 6, hi + 8, hi + 24, TAN, .07, .1)
    lancet(w, 139, 161, 355, 295, 2); lancet(w, 522, 541, 365, 296, 2)
    for a, b in ((225, 264), (279, 318), (366, 404), (419, 457)): lancet(w, a, b, 364, 278, 3)
    w = W(117, 'S', 187, 1400, .0368, -.0368); m = 327; w.panel(187, 467, 1440, 1220, BRICK, 'brick'); top = 1400 - up(117, 'S', 13.35) / .0368; sh = 1240
    for a, b in ((187, 217), (437, 467)): w.box(a, b, 1440, sh, BRICK, -.3, .22, 'brick').box(a - 1, b + 1, sh + 1, sh - 4, TAN, -.34, .27)
    slab(w, 210, m, 1243, 1240, top, BRICK, 'brick', -.3, .06); slab(w, m, 444, 1243, top, 1240, BRICK, 'brick', -.3, .06); w.bar(210, m, 1240, top, TAN, .24, 0).bar(m, 444, top, 1240, TAN, .24, 0)
    w.box(m - 18, m + 18, 1216, 1180, WHITE, .05, .12)      # the blue window in its square of stone, a point on every side
    for a, b, p, q in ((-26, 0, 1198, 1172), (0, 26, 1172, 1198), (-26, 0, 1198, 1224), (0, 26, 1224, 1198)): w.bar(m + a, m + b, p, q, WHITE, .1, .1)
    for x, y in ((-6, 0), (6, 0), (0, -6), (0, 6)): dot(w, m + x, 1198 + y, .23, '#3f5f96', .12, .14, 7)
    for a in (211, 431): w.win(a, a + 8, 1368, 1328, frame=TAN, glass='#33373b')
    plain(117, 'E', BRICK, 'brick'); L = 10.3; w = W(117, 'N'); w.panel(0, L, 0, up(117, 'N', 6.7), CREAM, 'siding'); e, t = up(117, 'N', 6.9), up(117, 'N', 12.95); slab(w, 0, L / 2, e - .3, e, t, CREAM, 'siding', 0, .05); slab(w, L / 2, L, e - .3, t, e, CREAM, 'siding', 0, .05); w.box(L - .75, L, 0, e - .2, BRICK, 0, .3, 'brick').box(L - .8, L + .05, e - .2, e, TAN, 0, .34)
    w = W(90117, 'S', 247, 1400, .037, -.037); w.panel(247, 382, 1440, 1330, BRICK, 'brick').arch(290, 339, 1392, 1316, '#8d6640', '#2c2220', 22, .06, 1).box(296, 313.8, 1392, 1334, WOOD, .06, .1).box(315.2, 333, 1392, 1334, WOOD, .06, .1).box(307, 313, 1314, 1304, '#26221f', 0, .22).box(285, 344, 1440, 1392, '#a5a29a', 0, .7, 'concrete').box(285, 344, 1440, 1400, '#a5a29a', .7, 1.05, 'concrete')
    for e in 'WE': W(90117, e).panel(0, 1.7, 0, 5, BRICK, 'brick')
    w = W(91117, 'N'); h = up(91117, 'N', 6.3); w.panel(0, 3.2, 0, 7, CREAM, 'siding').box(.75, 2.45, .55, 1.9, TAN, 0, .06).box(.9, 2.3, .7, 1.8, '#c4ab7e', .05, .09).arch(.9, 2.3, 1.95, 4.35, TAN, '#7d8a8c', .85, .06, 1).box(0, 3.2, h - .25, h, TAN, 0, .1); plain(91117, 'WE', CREAM, 'siding')
    w = W(92117, 'S'); w.panel(0, 23.3, 0, 7, CREAM, 'siding'); h = up(92117, 'S', 6.6)      # a row of low dormers half way up the roof
    h = up(92117, 'S', 7.75)
    for a in (3, 6.2, 9.4, 12.3, 16): w.box(a, a + 2.1, h - .3, h + 1.2, CREAM, -3.3, -1.45, 'siding').box(a - .2, a + 2.3, h + 1.2, h + 1.34, BROWN, -3.9, -1.2).box(a + .15, a + .95, h + .25, h + 1.05, '#6b7276', -1.45, -1.4).box(a + 1.15, a + 1.95, h + .25, h + 1.05, '#6b7276', -1.45, -1.4)
    plain(92117, 'E', CREAM, 'siding'); w = W(92117, 'N'); h = up(92117, 'N', 6.6); w.panel(0, 23.3, 0, 7, CREAM, 'siding').box(5.4, 6.9, h, up(92117, 'N', 12.4), '#8f6a4c', -3.2, -1.7, 'brick').win(20.4, 21.4, h - 1.3, h - .3, 1, 2, WHITE).box(20.2, 21.6, h - .2, h + .1, TAN, 0, .15)
    w = W(93117, 'N'); h = up(93117, 'N', 6.5); w.panel(0, 8.4, 0, 7, CREAM, 'siding').win(2.4, 3.5, h - .75, h + .1, frame='#f0eee6').win(4.5, 5.6, h - .75, h + .1, frame='#f0eee6'); plain(93117, 'WE', CREAM, 'siding')
    w = W(94117, 'N'); t = up(94117, 'N', 5.85); w.panel(0, 37.5, 0, 7, CREAM, 'siding').box(0, 37.5, t - .5, t + .06, TAN, 0, .22).box(0, 37.5, t + .02, t + .1, WHITE, -.3, .26).panel(31.6, 34.6, 0, 3.1, '#8e8877', 'siding', .06).door(32, 33, .1, 2.3, WOOD).box(34.4, 34.6, 0, 3.1, TAN, .0, .2).box(29.8, 30.2, 3.5, 3.7, '#2c2a28', 0, .25).box(35.8, 36.2, 3.5, 3.7, '#2c2a28', 0, .25)
    for a in (2.4, 6.1, 11.2, 14.6, 20.2, 27): w.win(a, a + 1.2, 1.9, 3.1, 3, 3, TAN).win(a + 1.35, a + 2.55, 1.9, 3.1, 3, 3, TAN)
    for k in range(9): w.box(17.5 + k * 1.5, 17.56 + k * 1.5, 0, 1.6, '#8a5a3c', 1.4, 1.46)      # the brown rail along the ramp
    w.box(17.5, 29.5, 1.5, 1.6, '#8a5a3c', 1.4, 1.47).box(17.5, 29.5, .95, 1.02, '#8a5a3c', 1.4, 1.46)
    for s in 'WES': plain(94117, s, CREAM, 'siding')
    w = W(94117, 'E'); w.panel(0, 8.9, 0, 7, CREAM, 'siding').win(2, 3.3, 2.1, 3.3, 3, 3, TAN).win(5.4, 6.7, 2.1, 3.3, 3, 3, TAN); t = up(94117, 'E', 5.85); w.box(0, 8.9, t - .5, t + .06, TAN, 0, .22)
    w = W(95117, 'S', 467, 1400, .0368, -.0368); t = 1400 - up(95117, 'S', 6.1) / .0368; w.panel(467, 1077, 1440, 1200, CREAM, 'siding').box(467, 1077, t + 26, t, CREAM, 0, 1.25).box(467, 1077, t + 6, t - 2, TAN, -.3, 1.32).box(467, 1077, t + 29, t + 24, TAN, 0, 1.3).box(505, 520, 1400, 1343, '#5a4334', .02, .07).sign(610, 700, t + 25, t + 8, 1.3)
    for a in (500, 604, 708, 808, 916, 1022): w.box(a, a + 6, 1440, t + 26, TAN, 1.05, 1.2)
    for a in (536, 628, 728, 845, 948, 990): w.win(a, a + 20, 1374, 1341, 3, 3, TAN).win(a + 24, a + 44, 1374, 1341, 3, 3, TAN)
    w.hedge(555, 1060, 1400, 1362, '#36401f', 1.35, 1.9)
    w = W(95117, 'E'); t = up(95117, 'E', 6.05); w.panel(0, 8.2, 0, 7, CREAM, 'siding').box(0, 8.2, t - .5, t + .06, TAN, 0, .22).win(1.5, 2.9, 1.9, 3.1, 3, 3, TAN).win(5, 6.4, 1.9, 3.1, 3, 3, TAN)

    # ---- 1257: dark red brick, a stepped front with a round window over a stone doorway and broad steps; a flat hall and a low school beside it
    FRAME = '#c6c4bc'; w = W(90257, 'E', 357, 420, .036, -.036); w.panel(357, 1000, 460, 200, RED, 'brick').box(357, 996, 460, 378, BASE, 0, .1, 'concrete').box(357, 996, 238, 232, FRAME, 0, .22)
    for a, b in ((484, 501), (603, 620), (721, 741)): w.box(a, b, 460, 258, RED, 0, .45, 'brick').box(a - 1, b + 1, 262, 250, STONE, 0, .5)
    for a in (517, 556, 635, 674, 752, 791): w.box(a - 2, a + 31, 341, 337, FRAME, 0, .14).arch(a, a + 29, 337, 262, FRAME, '#7f8480', 27, .06, 1).win(a, a + 26, 413, 381, 3, 3, FRAME, '#4a5258', .14)
    w.win(452, 467, 275, 248, frame=FRAME, glass='#8a9090').win(452, 467, 312, 295, frame=FRAME, glass='#8a9090')
    w.sign(376, 442, 330, 305, .08)
    for a in (628, 853): w.box(a, a + 3, 420, 238, FRAME, 0, .16)
    w = W(90257, 'S'); w.panel(0, 10.2, 0, 7.2, RED, 'brick').box(0, 10.2, 0, 1.5, BASE, 0, .1, 'concrete')
    for a in (.22, 9.68): w.arch(a, a + .3, 3.9, 5.3, FRAME, '#7f8480', .3, .06, 1)
    w = W(91257, 'S', 345, 930, .0295, -.0295); w.panel(345, 640, 960, 700, RED, 'brick'); m = 492.5; Y = 930 - up(91257, 'S', 13.2) / .0295; s = (930 - Y) / 420; y = lambda v: 930 - (930 - v) * s      # to the height of the real gable
    w.box(345, 361, 960, y(681), RED, -.35, .03, 'brick').box(624, 640, 960, y(681), RED, -.35, .03, 'brick')
    for a, b, p, q in ((361, 410, 678, 616), (575, 624, 616, 678), (425, m, 595, 512), (m, 560, 512, 595)): slab(w, a, b, 780, y(p), y(q), RED, 'brick', -.35, .03); w.bar(a, b, y(p), y(q), STONE, .2, -.05)
    w.box(408, 577, 960, y(733), RED, 0, .22, 'brick').box(410, 425, 960, y(597), RED, -.35, .06, 'brick').box(560, 575, 960, y(597), RED, -.35, .06, 'brick').box(345, 361, y(681), y(676), STONE, -.4, .1).box(624, 640, y(681), y(676), STONE, -.4, .1).box(409, 426, y(599), y(593), STONE, -.4, .12).box(559, 576, y(599), y(593), STONE, -.4, .12).box(402, 417, y(745), y(732), STONE, 0, .27).box(570, 585, y(745), y(732), STONE, 0, .27)
    dot(w, m, y(667), 1.12, '#4a2a25', .03, .09, 13); dot(w, m, y(667), .98, '#6c7579', .09, .11, 13); w.box(m - 33, m + 33, y(667.7), y(666.3), FRAME, .11, .14); w.box(m - 4, m + 4, y(516), y(503), STONE, -.35, .05).box(m - 1, m + 1, y(503), y(478), '#8f9290', -.2, -.14).box(m - 6, m + 6, y(488), y(486), '#8f9290', -.2, -.14)
    w.box(437, 455, 960, 796, STONE, .2, .5, 'concrete').box(533, 551, 960, 796, STONE, .2, .5, 'concrete'); D = 'concrete'      # the doorway: stone sides, a flat pointed arch over two oak doors
    for a, b, p, q in ((437, 462, 796, 778), (462, m, 778, 767), (m, 526, 767, 778), (526, 551, 778, 796)): slab(w, a, b, 806, p, q, STONE, D, .2, .5)
    w.box(455, 533, 890, 806, '#8b8479', .2, .3, D).box(467, 519, 887, 806, '#4a3426', .3, .34)
    for a in (469, 493.5): w.box(a, a + 23, 886, 820, '#845a2e', .34, .38).box(a + 8, a + 14, 852, 834, '#2b2724', .38, .4)
    w.bar(456, m, 800, 779, '#8b8479', .16, .52).bar(m, 532, 779, 800, '#8b8479', .16, .52).box(488, 497, 812, 800, '#2b2724', .3, .55)
    n = 7; H = 1.28
    for k in range(n): w.q.append(['B', round(w.x(437) - (n - 1 - k) * .16, 2), round(w.x(551) + (n - 1 - k) * .16, 2), 0, round(H * (k + 1) / n, 2), '#8f8d86', 'concrete', 0, round(1.95 - k * .2, 2)])
    for a, b in ((437, 412), (551, 576)): w.bar(min(a, b), max(a, b), *((930, 860) if b < a else (860, 930)), '#4a4d50', .05, 1.6).box(a - 1, a + 1, 890, 858, '#4a4d50', 1.1, 1.15).box(b - 1, b + 1, 940, 900, '#4a4d50', 1.8, 1.85)
    for s in 'WE': W(91257, s).panel(0, .7, 0, up(91257, s, 7.6), RED, 'brick')
    w = W(90257, 'N', 566, 1880, .038, -.038); w.panel(566, 835, 1920, 1700, RED, 'brick').box(566, 835, 1920, 1850, BASE, 0, .1, 'concrete').arch(697, 706, 1675, 1650, FRAME, '#c9c6bd', 9, .06, 1).bar(560, 700, 1880 - up(90257, 'N', 6.6) / .038, 1880 - up(90257, 'N', 12.6) / .038, FRAME, .2, .1).bar(700, 841, 1880 - up(90257, 'N', 12.6) / .038, 1880 - up(90257, 'N', 6.6) / .038, FRAME, .2, .1)
    for a, b, p, q in ((645, 660, 1781, 1763), (739, 755, 1781, 1763), (789, 809, 1815, 1792), (690, 712, 1850, 1828)): w.win(a, b, p, q, 2, 2, FRAME, '#8a9090')
    plain(90257, 'W', RED, 'brick'); w = W(92257, 'E', 862, 420, .031, -.036); w.panel(862, 1090, 460, 200, RED, 'brick').box(862, 1085, 460, 378, BASE, 0, .1, 'concrete').win(938, 1006, 248, 204, 4, 3, FRAME, '#8a9698').win(938, 1006, 328, 286, 4, 3, FRAME, '#6b7478').win(931, 1013, 425, 385, 4, 2, FRAME, '#8a9698', .14)
    L = 6.8; e, t = up(92257, 'E', 6.7), up(92257, 'E', 9.95); w.q += [['L', 0, L / 2, e, t, FRAME, .2, .1], ['L', L / 2, L, t, e, FRAME, .2, .1]]
    for s in 'WSN': plain(92257, s, RED, 'brick')
    w = W(93257, 'S'); w.panel(0, 10, 0, 7, OLDRED, 'brick').box(0, 10, up(93257, 'S', 3.6), up(93257, 'S', 3.9), '#3a2f2b', 0, 1.9).box(.3, .9, 0, up(93257, 'S', 3.6), OLDRED, 1.2, 1.8, 'brick').box(8.6, 9.2, 0, up(93257, 'S', 3.6), OLDRED, 1.2, 1.8, 'brick').door(1.6, 2.6, .1, 2.3, '#3a3a38', 1).win(3.4, 4.4, .5, 2.6, 2, 3, '#4a3a33').win(5, 6, .5, 2.6, 2, 3, '#4a3a33').win(6.6, 7.6, .5, 2.6, 2, 3, '#4a3a33').box(0, 10, up(93257, 'S', 5.8), up(93257, 'S', 6.18), '#4a2f29', 0, .1).sign(3, 6.6, up(93257, 'S', 3.95), up(93257, 'S', 4.6), .08)
    plain(93257, 'WEN', OLDRED, 'brick')

    # ---- 11523: rough beige stucco with pale piers, a tall plain tower on the corner, grey-green metal roofs round a court with a covered walk
    DARK, TEAL = '#33393c', '#8fb5a6'; w = W(11523, 'W', 297, 415, .0382, -.033); w.panel(297, 540, 460, 100, SAND)
    for a in (333, 467): w.box(a, a + 34, 460, 158, PALE, 0, .16, 'stucco').box(a + 3, a + 31, 158, 153, PALE, 0, .14, 'stucco')
    for a, b in ((390, 405), (411, 425), (431, 445)): w.win(a, b, 357, 319, 1, 4, '#4b463e', DARK)
    w.sign(382, 452, 308, 284, .1); e, t = up(11523, 'W', 11.05), up(11523, 'W', 13.95); w.q += [['L', -.1, 4.6, e, t, '#37524b', .26, .1], ['L', 4.6, 9.3, t, e, '#37524b', .26, .1]]
    w = W(11523, 'N', 148, 1392, .0389, -.0389); w.panel(148, 733, 1430, 1100, SAND).box(704, 708, 1392, 1120, '#37524b', 0, .14).box(148, 733, 1121, 1113, '#37524b', 0, .18)
    for a in (193, 288, 383, 479, 574, 669): w.box(a, a + 12, 1430, 1162, PALE, 0, .3, 'stucco').box(a + 1.5, a + 10.5, 1162, 1157, PALE, 0, .26, 'stucco').box(a + 4, a + 8, 1157, 1154, PALE, 0, .2, 'stucco')
    for a in (247, 340, 432, 524, 617): w.win(a, a + 13, 1215, 1173, 1, 3, '#5a5348', '#3a4144')
    for a in (343, 620): w.box(a, a + 4, 1388, 1381, '#33302c', 0, .05)
    w = W(11523, 'S'); w.panel(0, 22.7, 0, 12, SAND)
    for a in (7.4, ): w.box(a, a + .5, 0, 8.8, PALE, 0, .3, 'stucco')
    for a in (5.2, 9.3): w.win(a, a + .55, 6.9, 8.6, 1, 3, '#5a5348', '#3a4144')
    w = W(11523, 'E'); w.panel(0, 9.2, 0, 14, SAND); e, t = up(11523, 'E', 11.05), up(11523, 'E', 13.95); w.q += [['L', -.1, 4.6, e, t, '#37524b', .26, .1], ['L', 4.6, 9.3, t, e, '#37524b', .26, .1]]
    w = W(90523, 'E'); w.panel(0, 5.5, 0, 12, SAND).win(1.9, 2.7, up(90523, 'E', 6), up(90523, 'E', 9.2), 2, 5, '#5a5348', '#5d6a6d').box(3.4, 3.8, 5, 5.2, '#33302c', 0, .3); plain(90523, 'SN', SAND, 'stucco')
    for s in 'WSEN':      # the tower: smooth and pale, two openings a side under the little roof
        w = W(91523, s); L = long(91523, s); t = up(91523, s, 19.2); w.panel(0, L, 0, 30, PALE).box(0, L, t - .3, t, '#8d8671', 0, .08)
        for a in (L / 2 - .85, L / 2 + .25): w.box(a, a + .6, t - 2.7, t - 1, '#2b2c2b', .02, .05, 'stucco')
    w = W(91523, 'W', 534, 415, .0325, -.033); w.panel(534, 651, 460, -400, PALE, o=.035).box(551, 563, 460, 262, PALE, 0, .75, 'stucco').box(634, 645, 460, 262, PALE, 0, .75, 'stucco').box(551, 645, 303, 284, PALE, 0, .6, 'stucco').box(561, 636, 284, 278, '#2f5c4c', 0, 1).box(563, 634, 278, 269, GREEN, 0, .8).box(566, 622, 392, 301, '#2f6a56', .03, .08).box(563, 634, 460, 392, '#a5a199', 0, 1.1, 'concrete').box(563, 634, 460, 400, '#a5a199', 1.1, 1.45, 'concrete')
    for a in (568, 595.5):
        w.box(a, a + 24.5, 391, 303, '#4a9478', .08, .11)
        for k in range(4): w.bar(a + 3, a + 21.5, 385 - k * 21, 368 - k * 21, '#2f6a56', .04, .12).bar(a + 3, a + 21.5, 368 - k * 21, 385 - k * 21, '#2f6a56', .04, .12)
    for a in (565, 624): w.box(a, a + 4, 318, 308, '#e0b060', .6, .72)
    for a in (L / 2 - .85, L / 2 + .25): t = up(91523, 'W', 19.2); w.q.append(['B', a, a + .6, round(t - 2.7, 2), round(t - 1, 2), '#2b2c2b', 'stucco', .04, .06])
    t = up(91523, 'W', 19.9); w.q += [['B', 1.95, 2.05, t, t + 1.7, '#6b6f6c', 'stucco', -1.95, -1.85], ['B', 1.6, 2.4, t + 1.05, t + 1.15, '#6b6f6c', 'stucco', -1.95, -1.85]]
    w = W(92523, 'N'); w.panel(0, 3.9, 0, 6, SAND).win(1.3, 2.4, 2.2, 3.7, 3, 3, '#e4e0d4', '#a7b0b0'); plain(92523, 'E', SAND, 'stucco'); w = W(92523, 'W'); w.panel(0, 5, 0, 6, SAND).box(3.1, 4.5, 3.55, 3.75, GREEN, 0, 1.2).door(3.3, 4.2, .5, 2.8, '#2f2a27').box(3, 4.6, 0, .5, '#a5a199', 0, 1.3, 'concrete')
    w = W(93523, 'W', 172, 905, .0625, -.055); w.panel(172, 480, 950, 700, SAND)
    for a in (186, 223, 262, 301, 340, 378, 418, 457): w.win(a, a + 12, 815, 795, 2, 1, '#6b5f50', DARK)
    for a in (223, 262, 301, 346, 385, 418): w.win(a, a + 12, 865, 845, 2, 1, '#6b5f50', DARK)
    w.box(452, 465, 900, 850, '#2f2a27', .02, .06); w = W(93523, 'E'); w.panel(0, 19, 0, 9, SAND)
    for a in (2, 5, 8, 11, 14): w.win(a, a + 1, 1.2, 2.4, 2, 1, '#6b5f50', DARK).win(a, a + 1, 4.6, 5.7, 2, 1, '#6b5f50', DARK)
    w = W(94523, 'W', 470, 885, .0324, -.0365); w.panel(470, 765, 930, 600, SAND).win(580, 594, 779, 741, 1, 2, '#4b463e', '#5a5046').win(601, 629, 779, 741, 2, 2, '#4b463e', '#5a5046').win(636, 650, 779, 741, 1, 2, '#4b463e', '#5a5046').win(496, 509, 871, 835, 1, 2, '#e4e0d4').win(636, 650, 871, 835, 1, 2, '#e4e0d4'); dot(w, 589, 835, .42, '#4b4a46', 0, .2); dot(w, 589, 835, .33, '#c9ccca', .2, .3)
    for a, b in ((534, 537), (697, 700)): w.box(a, b, 930, 700, '#94836d', .02, .05, 'stucco')
    e, t = up(94523, 'W', 8.05), up(94523, 'W', 10.75); w.q += [['L', -.1, 4.7, e, t, '#37524b', .26, .1], ['L', 4.7, 9.5, t, e, '#37524b', .26, .1]]
    w = W(94523, 'S'); w.panel(0, 26, 0, 9, SAND).box(0, 26, up(94523, 'S', 7.6), up(94523, 'S', 7.85), '#37524b', 0, .18).door(4.4, 5.4, .1, 2.3, '#c9c0a6').box(1.6, 2.2, .9, 2.4, '#8d9290', 0, .22)
    for a in (7, 11, 15, 19.4): w.win(a, a + .9, 2.1, 4.3, 1, 3, '#d8d2c0', '#5a6468')
    plain(94523, 'EN', SAND, 'stucco')
    def rows(q, side, bays, x0, step):      # two storeys of wide windows between pale piers
        w = W(q, side); L = long(q, side); w.panel(0, L, 0, 9, SAND); t = up(q, side, 6.85); w.box(0, L, t - .22, t + .02, '#3c3f3c', -.3, .16)
        for k in range(bays):
            a = x0 + k * step
            for lo in (.95, 4.25): w.box(a, a + step - .4, lo - .1, lo + 2.05, '#e8e6de', .02, .06).win(a + .05, a + step / 2 - .25, lo, lo + 2, 1, 1, '#e8e6de', TEAL, .1).win(a + step / 2 - .15, a + step - .45, lo, lo + 2, 1, 1, '#e8e6de', TEAL, .1).box(a + .3, a + 1, lo + .05, lo + .42, '#3d4a4c', .12, .14).box(a + step - 1.2, a + step - .5, lo + .05, lo + .42, '#3d4a4c', .12, .14)
            w.box(a + step - .4, a + step, 0, t - .2, PALE, 0, .26, 'stucco')
        return w
    w = rows(95523, 'N', 5, .1, 3.17); w.sign(6.6, 9.2, 3.2, 3.95, .12); w.box(5.9, 7, .1, .95, '#c9ccc9', .3, .8); w = rows(95523, 'E', 11, .1, 3.12); w.box(15.7, 18.9, 2.95, 3.2, '#4b4a45', 0, 1.9).box(15.8, 18.7, .05, 2.9, '#3a3a38', .12, .16).door(16.3, 17.2, .1, 2.4, '#8d9290', 1).door(17.3, 18.2, .1, 2.4, '#8d9290', 1)
    rows(95523, 'S', 5, .1, 3.17); rows(95523, 'W', 8, .3, 3.1); rows(96523, 'S', 2, .1, 3.2)
    for s in 'NEW': plain(96523, s, SAND, 'stucco')
    for s, L in (('N', 6.4), ('S', 6.4)): w = W(97523, s); t = up(97523, s, 4.3); w.panel(0, L, 0, 5, SAND).box(0, L, t - .5, t, '#4b4a45', 0, .4).win(.4, 3, .6, 2.6, 3, 1, '#5a5348', '#59646a').door(3.5, 4.4, .1, 2.4, '#3a3a38', 1).win(4.7, 6.1, .6, 2.6, 2, 1, '#5a5348', '#59646a')

    # ---- 113: grey ribbed boards over red brick under a steep metal roof, coloured glass up the gable by the entrance
    FR, RIB = '#e2e4e2', '#9ea3a3'; w = W(113, 'N', 413, 425, .036, -.036); X = 413 + 29.8 / .036; g = 1.55 / .036; w.panel(413, X, 460, 200, GREY)
    for k in range(66): w.box(413 + (3.6 + k * .4) / .036, 413 + (3.63 + k * .4) / .036, 375, 282, RIB, .03, .05)
    w.box(413, X, 460, 375, TILE, 0, .06, 'brick').box(413, X, 377, 373, '#7d8385', 0, .12).box(413, X, 272, 262, '#3d4347', 0, .25)
    for k in range(5):
        a = 413 + (8.4 + k * 4.15) / .036; w.box(a - 3, a + 33, 373, 285, '#c3c7c6', .03, .07).win(a, a + 30, 352, 285, 4, 3, '#5b6163', '#39444a', .1)
        for j in range(4): w.box(a + j * 8 + 1, a + j * 8 + 3, 373, 354, RIB, .07, .1)
    a = 413 + 10.9 / .036
    for k in range(8): w.win(a + k * 52, a + k * 52 + 48, 421, 378, 2, 1, FR, '#3b4346', .1)
    w.box(417, 492, 460, 290, '#6d7375', .06, .1).box(465, 490, 402, 348, '#4d6a80', .1, .14).box(412, 497, 460, 403, '#8d8b85', 0, 1.1, 'concrete').box(412, 497, 460, 412, '#8d8b85', 1.1, 1.45, 'concrete').box(412, 497, 460, 421, '#8d8b85', 1.45, 1.8, 'concrete')
    for x, y, p, q, c in ((419, 402, 432, 372, '#4b5558'), (434, 402, 448, 380, '#77746a'), (450, 402, 463, 366, '#4b5558'), (419, 369, 432, 330, '#6f8580'), (434, 377, 448, 345, '#4b5558'), (450, 363, 463, 322, '#8a8468'), (419, 327, 432, 293, '#4b5558'), (434, 342, 448, 293, '#6f8580'), (450, 319, 463, 293, '#4b5558'), (465, 345, 477, 293, '#4b5558'), (479, 345, 490, 293, '#77746a')): w.box(x, p, y, q, c, .1, .13)
    H = up(113, 'E', 13.2); e = up(113, 'E', 5.8); w = W(113, 'E'); m = 6.2; L = 12.4; pitch = (H - e) / m; roof = lambda x: H - abs(x - m) * pitch - .3; w.panel(0, L, 0, e, GREY); JEWEL = ('#8a6b2f', '#3f7f7a', '#c8bfa0', '#4f7a55', '#b58a3a', '#5c5a4a', '#7fa7a0', '#d8d2bd', '#6a4a30', '#2f5f66')
    w.box(m + .1, m + 4.2, .9, e, '#4a4f50', .03, .06); slab(w, m + .1, m + 4.2, e, roof(m + .1), roof(m + 4.2), '#4a4f50', 'stucco', .01, .06)
    for k in range(6):
        x = m + .2 + k * .67; y, j = 1 + (k % 2) * .4, 0
        while y < roof(x + .6) - .5: t = 1.35 if (k + j) % 3 else .85; w.box(x, x + .6, y, min(y + t - .08, roof(x + .6) - .1), JEWEL[(k * 3 + j * 7 + k * j) % 10], .06, .1, 'stucco'); y += t; j += 1
    w.box(m + 4.7, L - .1, .9, 3.6, '#6d7375', .03, .07).box(m + 4.8, m + 5.45, 1, 3.5, '#4b5558', .07, .1).box(m + 5.55, L - .2, 1, 3.5, '#6f8580', .07, .1)
    w.box(7.6, 12.4, 0, 1.25, TILE, .1, 1.9, 'brick').box(7.5, 12.5, 1.25, 1.33, '#a5a199', .05, 1.95, 'concrete').box(0, 7.6, 0, .75, '#8d8b85', 0, 1.3, 'concrete').box(0, 7.6, 0, .5, '#8d8b85', 1.3, 1.6, 'concrete').box(0, 7.6, 0, .25, '#8d8b85', 1.6, 1.9, 'concrete')      # brick planter, steps
    w.door(2.6, 3.55, .78, 3, '#3a4a54', 1).door(3.65, 4.6, .78, 3, '#3a4a54', 1)
    w.rail(5.9, 7.3, .5, 1.35, '#eceeec', 1.75); w.sign(9, 11.6, 1.4, 2.1, 1.2)
    w = W(113, 'W'); e, H = up(113, 'W', 5.8), up(113, 'W', 13.2); w.panel(0, 12.4, 0, e, GREY).box(4.4, 8, 0, e, TILE, 0, .3, 'brick'); slab(w, 4.4, 6.2, e, H - 1.8 * pitch - .25, H - .3, TILE, 'brick', .01, .3); slab(w, 6.2, 8, e, H - .3, H - 1.8 * pitch - .25, TILE, 'brick', .01, .3)
    for a in (3.75, 8.05): w.box(a, a + .6, .8, H - 2.4 * pitch - .4, '#434a4d', .02, .07).box(a + .27, a + .33, .8, H - 2.4 * pitch - .4, '#7d8385', .07, .1)
    w.door(1.3, 2.3, .1, 2.3, '#4d6a80'); w = W(113, 'S'); w.panel(0, 29.8, 0, 7, GREY).box(9, 18, .3, 2.6, '#5b6163', .02, .06).box(0, 29.8, up(113, 'S', 5.5), up(113, 'S', 5.8), '#3d4347', 0, .25)
    for k in range(6): w.win(9.1 + k * 1.48, 10.45 + k * 1.48, .4, 2.5, 1, 2, FR, '#4b5558', .08)
    w.box(23.2, 24.9, 3, up(113, 'S', 9.9), '#8a5140', -1.1, -.1, 'brick')
    w = W(90113, 'S', 441, 1403, .0335, -.0358); w.panel(441, 621, 1440, 1200, GREY).box(507, 516, 1310, 1268, '#2f3437', .02, .07).box(540, 549, 1310, 1268, '#2f3437', .02, .07).box(526, 534, 1372, 1360, '#d8dad8', .02, .05)
    for k in range(29): w.box(443 + k * 6.1, 443.8 + k * 6.1, 1403, max(1300, 1214 + abs(443.4 + k * 6.1 - 531) * 1.09 + 10) if abs(443.4 + k * 6.1 - 531) > 75 else 1214 + abs(443.4 + k * 6.1 - 531) * 1.09 + 10, RIB, .03, .05)
    w = W(90113, 'E'); w.panel(0, 12.7, 0, 7, GREY).door(1.6, 2.6, .1, 2.3, '#4d6a80'); plain(90113, 'W', GREY, 'stucco')
    w = W(91113, 'S'); w.panel(0, 4.4, 0, 7, GREY).win(1.6, 2.8, 1.5, 2.7, 1, 1, '#c9ccc6', '#b7b296').sign(.2, 1.5, 1.75, 2.15, .08); plain(91113, 'WN', GREY, 'stucco')
    w = W(92113, 'S'); w.panel(0, 10, 0, 7, GREY).win(6.9, 7.7, 1.2, 2.4, 1, 2, FR).win(8, 8.8, 1.2, 2.4, 1, 2, FR); t = up(92113, 'S', 5.5); w.box(0, 10, t - .3, t + .1, '#3d4347', -.3, .5); w = W(92113, 'W'); w.panel(0, 5.4, 0, 7, GREY); w = W(92113, 'E'); w.panel(0, 5.4, 0, 7, GREY).door(1.5, 2.5, .1, 2.3, '#d8dad8')
    halls.walls(Wall, W, long, up, plain, slab, dot); front.walls(Wall, W, long, up, plain, slab, dot); old_corner.walls(Wall, W, long, up, plain, slab, dot)


# where the made-up names hang: building, wall. The place is the wall's sign piece.
SIGNS = {'Geoduck Church': (95117, 'S'), 'Anchor Church': (90257, 'E'), 'Fern Church': (11523, 'W'), 'Lantern Church': (113, 'E'), 'Community Center': (95523, 'N'), 'Hemlock Preschool': (91113, 'S'), 'Elementary School': (93257, 'S'), **halls.SIGNS, **front.SIGNS, **old_corner.SIGNS}


SHRUBS = {(117, 0): [(x, 1.3, h, .85) for x, h in ((-.3, 1.9), (1, 1.1), (2.4, 1), (3.9, 1.6), (5.2, 1.1), (6.5, 1.2), (8, 1.1), (9.5, 2), (10.8, 1.3), (12.2, 1.3), (13.6, 1.2), (15, 2.1), (16.4, 1.2), (17.8, 1.1), (19.2, 2.2))], (90117, 1): [(-.9, 1, 2.4, .8)],
          (90257, 2): [(3.6, 1.6, 3, 1.4), (7.3, 1.5, 2.2, 1), (11.3, 1.6, 3.2, 1.5), (14.8, 1.6, 2.9, 1.4), (17.9, 1.6, 2.4, 1.1)], (91257, 1): [(-2.5, 1.2, 1.6, 1.2), (-5, 1.2, 1.7, 1.2)], (94523, 0): [(.9, 1.4, 2, 1), (3.2, 1.3, 1.2, .8), (5, 1.4, 1.7, 1), (8.5, 1.4, 1.6, 1), (10, 1.4, 1.7, 1)],
          (95523, 3): [(1, 1.4, 1.4, .9), (3.4, 1.5, 1.5, 1), (4.8, 1.5, 1.8, 1.1), (10.5, 1.5, 1.6, 1)], (11523, 0): [(-.3, 1.4, 2.2, 1.2), (3.5, 1.2, .8, .8), (4.8, 1.2, .8, .8)], (113, 3): [(26.8, 1.3, 1.9, 1)], **halls.SHRUBS, **front.SHRUBS}


def signs(pois, at):
    for s in pois:
        spot = SIGNS.get((s['n'], s['b'])) or SIGNS.get(s['n'])
        if not spot or s['b'] not in OWN: continue
        q, side, *k = spot; e = SIDE[side]; p = at[q]['p']; A, D = p[e * 2:e * 2 + 2], (p + p)[e * 2 + 2:e * 2 + 4]; L = math.dist(A, D); u = [(D[k] - A[k]) / L for k in (0, 1)]; m = [sum(v[1:3]) / 2 for v in at[q]['fa'][e] if v[0] == 'S'][k[0] if k else 0]
        s.update(b=q, x=round(A[0] + u[0] * m, 3), z=round(A[1] + u[1] * m, 3), nx=round(-u[1], 3), nz=round(u[0], 3))
