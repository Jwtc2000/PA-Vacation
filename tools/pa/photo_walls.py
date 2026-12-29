"""Walls drawn as street photos show them, piece by piece: src/regions/pa/facades.ts explains the kinds of piece. Every number below was read by eye off a photo of that wall, straightened with a metre grid
(tools/pa/wall_grid.py), so x and h are metres on the photo: x to the right for somebody facing the wall, h up. Each wall says where on the photo it starts (x0) and stands (h0), and how much to
stretch the photo (kx, ky) so that it fits the outline and the height of the building, since the camera's place is only good to a few metres.
Also takes the two-storey front of building 228 off the three storeys behind it. Writes `fa` on the buildings. Run from the repository root after make_motels.py; safe to repeat.   python tools/pa/photo_walls.py"""
import collections, glob, json, math, os
import churches, west_walls
import south_fronts as south
from shared_lists import save

W = collections.defaultdict(dict); WHITE, DARK = '#e6e2d8', '#2f2a27'


class Wall:
    """The pieces of one wall. Methods take photo metres."""
    def __init__(s, b, e, x0=0, h0=0, kx=1, ky=1): s.t, s.q = (x0, h0, kx, ky), []; W[b][e] = s.q
    def x(s, v): return round((v - s.t[0]) * s.t[2], 2)
    def h(s, v): return round((v - s.t[1]) * s.t[3], 2)
    def put(s, k, a, b, lo, hi, c, *m): s.q.append([k, s.x(a), s.x(b), s.h(lo), s.h(hi), c, *m]); return s
    def panel(s, a, b, lo, hi, c, mat='stucco', o=.03): return s.put('P', a, b, lo, hi, c, mat, o)
    def win(s, a, b, lo, hi, nx=1, ny=1, frame=WHITE, glass='#4a5258', o=.05): return s.put('W', a, b, lo, hi, frame, nx, ny, glass, o)
    def door(s, a, b, lo, hi, c, glass=0): return s.put('D', a, b, lo, hi, c, glass)
    def box(s, a, b, lo, hi, c, o0=0, o1=.1, mat='plaster'): return s.put('B', a, b, lo, hi, c, mat, o0, o1)
    def eave(s, a, b, deep, c, out, side=0):
        """The edge of a flat roof: how deep, how far out over the wall. Its heights are from the top of the wall; side: how far past the corners."""
        s.q.append(['E', round(s.x(a) - side, 2), round(s.x(b) + side, 2), -deep, .06, c, out]); return s
    def hedge(s, a, b, lo, hi, c, o0, o1): return s.put('H', a, b, lo, hi, c, o0, o1)
    def ledge(s, a, b, lo, hi, c): return s.put('T', a, b, lo, hi, c)
    def parking(s, a, b, hi, deep, c): return s.put('O', a, b, s.t[1], hi, c, deep)
    def bar(s, a, b, lo, hi, c, t=.1, o=.06, *m): return s.put('L', a, b, lo, hi, c, t, o, *m)
    def rail(s, a, b, lo, hi, c, o): return s.put('R', a, b, lo, hi, c, o)
    def skirt(s, a, b, lo, hi, c, o, p, q): return s.put('M', a, b, lo, hi, c, o, s.x(p), s.x(q))
    def gable(s, a, b, lo, hi, c, ridge, depth, roof, edge=WHITE): return s.put('G', a, b, lo, hi, c, s.x(ridge), depth, roof, edge)
    def bay(s, a, b, lo, hi, c, o0, o1, cap, *mat): return s.put('F', a, b, lo, hi, c, o0, o1, cap, *mat)
    def back(s, d): return s.put('N', s.t[0], s.t[0] + 99, 0, 1, WHITE, d)      # what follows is on a wall that stands this far behind, such as an upper storey's
    def flat(s): s.q.append(['-', 0, 0, 0, 0, WHITE]); return s
    def arch(s, a, b, lo, hi, c, fill, rise, o=.05, pointed=0): return s.put('A', a, b, lo, hi, c, fill, round(rise * abs(s.t[3]), 2), pointed, o)
    def sign(s, a, b, lo, hi, o): return s.put('S', a, b, lo, hi, WHITE, o)


def inns():
    # ---- 394: three storeys, two of them folded into bays over open parking, brown between pale pink ends, white brick piers
    BROWN, PINK, BRICK, EAVE, TINT = '#63544c', '#c6b8ad', '#a5a29b', '#453a34', '#a3b5ae'
    w = Wall(394, 1, 8.2, .9, 1.355, 1.36); w.panel(8.2, 39.7, 2.85, 7.4, BROWN).parking(9.1, 22.7, 2.75, 6.8, '#4d4945').parking(27.7, 38.9, 2.75, 6.8, '#4d4945').box(8.2, 39.7, 2.72, 2.88, EAVE, 0, .12)
    for x in (11.7, 13.9, 16.2, 18.5, 20.7, 29.8, 32, 34.2, 36.3): w.box(x, x + .14, .9, 2.8, '#b9b4aa', 0, .25)
    for a, b in ((8.25, 9.1), (38.9, 39.65)): w.box(a, b, .9, 2.85, BRICK, 0, .4, 'brick')
    for a, b in ((8.2, 9.3), (38.75, 39.7)): w.panel(a, b, 2.88, 7, PINK, o=.05)
    w.box(22.7, 27.7, .9, 2.8, '#cdbbae', 0, .35).win(22.9, 23.85, 1.15, 2.6, frame=WHITE, o=.4).win(24.05, 24.65, 1.15, 2.6, o=.4).win(24.85, 25.5, 1, 2.6, 1, 2, frame='#4a4541', o=.4).win(26.55, 27.4, 1.25, 2.6, o=.4).box(25.75, 26.4, .95, 2.55, '#4c3a33', .35, .4)
    folds = [(9.3, .9, 12.65, 0), (12.65, 0, 13.2, .9), (13.2, .9, 16, 0), (16, 0, 16.9, .9), (16.9, .9, 19.5, 0), (19.5, 0, 20.6, .9), (20.6, .9, 22.8, 0), (22.8, 0, 24.05, .9), (24.05, .9, 25.5, 0), (25.5, 0, 27.2, .9), (27.2, .9, 28.85, 0), (28.85, 0, 31, .9), (31, .9, 32.2, 0), (32.2, 0, 34.5, .9), (34.5, .9, 35.45, 0), (35.45, 0, 38.1, .9), (38.1, .9, 38.75, .1)]
    for a, p, b, q in folds:
        w.bay(a, b, 2.88, 7.4, BROWN, p, q, EAVE)
        if a in (22.8, 24.05): w.win(a + .12, b - .12, 3.45, 6.95, 1, 3, glass='#5d6a6d')     # the stairs, glass from top to bottom
        else:
            for lo, hi in ((3.72, 4.72), (5.72, 6.75)):
                w.win(a + .12, b - .1, lo, hi, 2 if b - a > 2 else 1, glass=TINT)
                if b - a > 1.6: w.box((a + b) / 2 - .4, (a + b) / 2 + .4, lo - .34, lo - .08, '#a39a90', .01, .1)
        w.box(a, b, 6.98, 7.42, EAVE, 0, .5)
    w.flat().sign(32.4, 35.2, 2.96, 3.6, 1.05)
    w = Wall(394, 0, -.4, .6, 1.175, 1.1); w.panel(-.4, 7.6, 2.9, 8.6, PINK, 'siding').panel(-.4, 7.6, .6, 2.9, '#5c4b45', 'brick').box(6.9, 7.6, .6, 2.9, BRICK, 0, .12, 'brick').panel(4.75, 5.95, 2.9, 8.1, BROWN, o=.05).win(4.8, 5.9, 3.95, 5.35, 1, 2, glass=TINT, o=.09).win(4.8, 5.9, 6.6, 8, 1, 2, glass=TINT, o=.09).eave(-.4, 7.6, .5, EAVE, .45)
    w = Wall(394, 2, 3.3, 0, .88, .88); w.panel(3.3, 14, 2.75, 10, PINK, 'siding').panel(3.3, 14, 0, 2.75, BRICK, 'brick').panel(4.12, 5.68, 2.75, 9.7, BROWN, o=.05).win(4.17, 5.63, 4, 5.85, 1, 2, glass=TINT, o=.09).win(4.17, 5.63, 7.4, 9.3, 1, 2, glass=TINT, o=.09).eave(3.3, 14, .5, EAVE, .45)
    for a, b, p, q in ((4.7, 7.8, 1.35, 2.45), (7.8, 10.9, 2.45, 1.35), (4.7, 7.8, 1.35, .25), (7.8, 10.9, .25, 1.35)): w.bar(a, b, p, q, '#c9c3b6', .16, .05)

    # ---- 174: the corner office under a tall copper-brown skirt of roof, white brick below, pink boards and rows of windows above
    PINK, BRICK, EAVE, COPPER = '#d3c3b5', '#aaa59b', '#483a32', '#80604f'
    w = Wall(174, 10, -5.5, .1); w.panel(-5.5, 5.7, 3.05, 5.9, PINK, 'siding').panel(-5.5, 5.7, 0, 3.05, BRICK, 'brick').box(-5.5, 2.6, 2.72, 3.1, EAVE, 0, .5).eave(-5.5, 2.6, .5, EAVE, .5).win(-5.35, -1.75, 3.95, 4.95, 4).win(-1.6, 2.4, 3.95, 4.95, 4).box(-.55, .6, 3.35, 3.72, '#b8b2a6', 0, .16).box(-4.5, -3.4, 3.35, 3.72, '#b8b2a6', 0, .16)
    w.win(-5.3, -1.8, .6, 2.62, 4, frame=EAVE, glass='#33393c').win(-1.65, 1.85, .6, 2.62, 4, frame=EAVE, glass='#33393c').box(-5.5, 5.4, 0, .4, BRICK, 0, .55, 'brick').skirt(2.2, 7.2, 2.85, 6.35, COPPER, 1.5, 2.95, 5.72)
    w = Wall(174, 0, .2, .9, 1.26, 1.78); w.panel(.2, 8.4, 2.6, 4.2, PINK, 'siding').panel(.2, 8.4, .9, 2.6, BRICK, 'brick').door(1, 1.55, .95, 2.25, '#7c2f2a', 1).win(1.7, 2.45, 1.4, 2.3, 2, frame=EAVE).win(2.75, 3.6, 1.4, 2.3, 2, frame=EAVE).door(3.75, 4.35, .95, 2.25, '#33302e', 1).win(4.6, 5.8, 1.95, 2.35, 3, frame=EAVE).win(6.95, 8.2, 1.95, 2.35, 3, frame=EAVE)
    w.win(5.2, 6.25, 3.05, 3.7, 2).win(7.25, 8.3, 3.05, 3.7, 2).box(7.7, 8.25, 2.75, 2.92, '#b8b2a6', 0, .16).eave(4.4, 8.4, .6, EAVE, .5).box(4.4, 8.4, 2.5, 2.64, EAVE, 0, .5).skirt(-.99, 5.6, 2.45, 4.48, COPPER, 1.5, .19, 4.35).sign(1.6, 4.1, 2.75, 3.03, 1.32)
    w = Wall(174, 9, -.6, 0, .9); w.panel(-.6, 6.1, 3.1, 6.6, PINK, 'siding').panel(-.6, 6.1, 0, 3.1, PINK).eave(-.6, 6.1, .4, EAVE, 1.4, .1).box(-.6, 6.1, 2.72, 3.08, EAVE, 0, 1.3).rail(-.6, 6.1, 3.1, 4.4, '#e6e3da', 1.3).win(-.55, 1.4, .75, 2.3, 2).win(2.5, 5.2, 1.5, 2.35, 3).win(-.5, 1.4, 4.4, 5.5, 2).door(2.2, 3.3, 3.12, 5.6, '#4b3d35').win(3.5, 5.7, 4.2, 5.5, 2)

    # ---- 90228: the inn's front, a chalet with brick below, brown boards between white posts above and a balcony round the corner
    BOARD, BELT, BRICK, IRON = '#85745f', '#ddd6c6', '#7a5c52', '#37322f'
    w = Wall(90228, 2, 0, .65, 1.4, 1.4); w.panel(0, 6.55, 2.95, 5.3, BOARD).panel(0, 6.55, .65, 2.95, BRICK, 'brick').box(0, 6.55, .65, 1.2, BRICK, 0, .9, 'brick').hedge(.1, 6.4, 1.2, 1.55, '#3c4527', .15, .8).win(2.05, 4.6, 1.52, 2.32, 4, frame='#c9c2b2', glass='#33393c').box(0, 6.55, 2.92, 3.08, BELT, 0, .06).box(0, 6.55, 4.93, 5.05, BELT, 0, .06)
    for x in (0, 1.95, 4.65, 6.42): w.box(x, x + .13, 3.05, 5.3, BELT, 0, .06)
    w.win(2.12, 3.25, 4, 4.95, 2).win(3.4, 4.6, 4, 4.95, 2).door(.85, 1.3, 3.65, 4.9, '#84694f').box(0, 6.55, 3.42, 3.62, IRON, 0, 1.3).rail(0, 6.55, 3.62, 4.32, IRON, 1.3)
    for x in (.3, 2.2, 4.3, 6.2): w.box(x, x + .14, 3.2, 3.42, IRON, 0, 1.2)
    w = Wall(90228, 3, 2.7, .1, 1.26, 1.14); w.panel(2.7, 22, 2.75, 6, BOARD).panel(5, 12, .1, 2.75, BOARD).panel(2.7, 5.05, .1, 2.8, BRICK, 'brick').panel(5.05, 12, .1, .95, BRICK, 'brick', .06).panel(12, 17, .1, 2.8, '#2b2725', 'plaster').panel(17, 19, .1, 3.3, BRICK, 'brick', .08).panel(19, 21.1, .1, 5.6, '#51402f', 'plaster').panel(21.1, 22, .1, 2.6, BRICK, 'brick', .1)
    w.win(3.15, 4.4, .15, 2.55, 2, 1, frame='#a27c4b', glass='#3a4144').box(3.4, 4.75, 2.98, 5.2, '#5a2b27', 0, .16).sign(3.42, 4.73, 4.0, 4.24, .18).win(6.95, 8.2, 1, 1.95, 2)
    for x in (5.2, 6.35, 8.6, 11.9, 15): w.box(x, x + .14, .95 if x < 9 else .1, 2.8, BELT, 0, .07)
    for x in (2.7, 5.7, 12.5, 15.6, 17.4, 19.2): w.box(x, x + .14, 2.8, 5.6, BELT, 0, .07)
    w.box(5.2, 19, 3.3, 3.55, IRON, 0, 1.3).rail(5.2, 19, 3.55, 4.55, IRON, 1.3).win(6.9, 8, 4.15, 5.4, 2).door(9.15, 9.95, 3.6, 5.4, '#dcd8ce', 1).win(12.75, 14.4, 4.15, 5.3, 2).win(16.2, 17.2, 4.15, 5.3).box(3.9, 5.1, 5.3, 7.5, BRICK, -1.6, -.5, 'brick')

    # ---- 509 and 515: one storey of brown stucco under a deep dark eave, small white windows, brick planter to the street
    BROWN, EAVE = '#8a6e54', '#2f2925'
    w = Wall(509, 3, -1.9, .5, 1, 1.05); w.panel(-1.9, 27.2, .5, 3.6, BROWN).eave(-1.9, 27.2, .4, EAVE, .45).box(9.8, 11.2, 1.3, 1.75, '#b3aea4', 0, .25)
    for x in (-1.35, 2.85, 5.6, 11, 14.1, 16.2, 20, 23.8): w.win(x, x + .75, 2.1, 2.85, 2)
    for x in (5.2, 12.7, 16.9, 22.5): w.box(x, x + .09, .5, 3.1, '#6b5040', 0, .1)
    w = Wall(515, 3, 2.2, 0); w.panel(2.2, 45.4, 0, 3.4, BROWN).eave(2.2, 45.4, .42, EAVE, .45, .4)
    for x, l in ((8.35, .7), (10, 1.8), (14.3, .7), (20.7, .7), (23, .7)): w.win(x, x + l, 1.98, 2.66, 2)
    for x in (7.2, 15.8, 26.5): w.box(x, x + .09, 0, 2.8, '#6b5040', 0, .1)
    w = Wall(515, 2); w.panel(0, 9.2, 0, 3.4, BROWN).eave(0, 9.2, .42, EAVE, .45, .4).win(1.1, 1.8, 1.8, 2.4, 2).win(3.6, 4.3, 1.8, 2.4, 2).win(6.6, 7.3, 1.8, 2.4, 2)
    w = Wall(515, 1, -2.3, .3); w.panel(-2.3, 4.9, .3, 3.6, BROWN).eave(-2.3, 4.9, .42, EAVE, .45, .4).door(-1.95, -1.15, .6, 2.45, '#7c423d').win(-.75, -.12, 1.55, 2.35, 2, 3).hedge(-.6, 4, .3, .95, '#36401f', .15, .8)
    for m in (.95, 2.95):       # trellises like open fans
        for d in (-.5, -.25, 0, .25, .5): w.bar(m + d * .15, m + d, .9, 2.6, '#6d2b25', .045)
    w = Wall(515, 4, .3, -1, 1, .82); w.panel(.3, 9, -1, 5, BROWN).eave(.3, 9, .45, EAVE, .9, .45).box(.3, 9, -1, .5, '#6f4f45', 0, 1.1, 'brick').hedge(.4, 8.9, .5, .95, '#3c4527', .15, 1).win(5.95, 8.85, 1.95, 3.45, 6, 3).box(1.5, 2.85, 2.5, 3.15, '#a8926f', 0, .07).box(4.75, 4.85, .5, 4, '#6b5040', 0, .1)

    # ---- 638: a yellow western false front with a porch, pale blue sides
    BLUE, YELLOW, TRIM = '#a4b8c2', '#d0a850', '#ebe8de'
    w = Wall(638, 4, -2.1, .6, 1.33, 1.4); w.panel(-2.1, 4.9, 3.2, 5.6, YELLOW, 'siding').panel(-2.1, 4.9, .6, 3.2, BLUE, 'siding')
    for a, b, h in ((-2.1, 4.9, 4.72), (-1.2, 4, 4.98), (.1, 2.7, 5.2)): w.box(a, b, 4.6, h, YELLOW, -.25, .05, 'siding').box(a - .06, b + .06, h, h + .08, TRIM, -.3, .14)
    for x in (-.95, 1.05, 3.05): w.win(x, x + .75, 3.42, 4.32, 1, 2, frame=TRIM, glass='#59646a')
    for x in (-2, -.35, 2.1): w.win(x + .75, x + 1.55, 1.25, 2.35, 1, frame=TRIM, glass='#3a4144').door(x + .1, x + .6, .85, 2.35, TRIM, 1)
    w.win(3.8, 4.7, 1.25, 2.35, 1, frame=TRIM, glass='#3a4144').win(-2, 4.8, 2.45, 2.75, 10, frame=TRIM, glass='#3a4144').box(-2.1, 4.9, .6, .84, '#a5b5ba', 0, 1.6).box(-2.1, 4.9, 2.92, 3.08, TRIM, 0, 1.7).rail(-2.1, 4.9, 3.08, 3.42, TRIM, 1.65)
    for x in (-2.05, -.35, 1.35, 3.1, 4.75): w.box(x, x + .1, .84, 2.95, TRIM, 1.45, 1.58)
    w = Wall(638, 5, 4.6, .4); w.panel(4.6, 11.6, 0, 6.9, BLUE, 'siding').box(4.6, 4.75, .4, 6.7, TRIM, 0, .06).win(6.5, 7.1, 4.8, 5.5, frame=TRIM).win(8.2, 8.9, 1.5, 2.9, 1, 2, frame=TRIM)

    # ---- 657 and 942: pink stone below, cream boards above, red eaves
    STONE, CREAM, RED = '#bda9a6', '#e6e0d4', '#86504b'
    w = Wall(657, 0, -.4, .1); w.panel(-.4, 7.6, 1.95, 3.8, CREAM, 'siding').panel(-.4, 7.6, .1, 1.95, STONE, 'stone').box(-.4, 7, .1, .9, STONE, 0, .7, 'stone').hedge(-.2, 6.8, .9, 1.25, '#4a5530', .1, .6).gable(-.4, 7.6, 3.5, 4.4, CREAM, 3.9, 9, '#8b8478', RED).box(7.1, 7.6, .8, 3.4, '#d8d0c2', 0, .06)
    w = Wall(942, 0, .9, .9, 1.19, 1.12); w.panel(.9, 8.1, .9, 3.9, STONE, 'stone').win(1.4, 4.8, 1.05, 3, 4, frame='#d9d4c8', glass='#343b3e').door(4.95, 5.6, .95, 2.95, '#3a3a38', 1).box(6.3, 6.8, 1.75, 2.5, RED, 0, .2).box(1.6, 8.1, 3.6, 5.25, CREAM, -1.4, -1.1).gable(.9, 8.1, 3.32, 4.05, CREAM, 4.5, 1, '#8b8478', RED).sign(5.75, 7.95, 2.98, 3.28, .08)
    for e in (1, 3): Wall(942, e).panel(0, 23.6, 0, 3.4, STONE, 'stone').eave(0, 23.6, .3, RED, .4, .4)

    # ---- 1025 and 519: cream walls with dark upright battens to the street, red eaves
    w = Wall(1025, 0); w.panel(0, 10.8, 0, 5.8, '#efe9db').eave(0, 10.8, .36, RED, .7, .5)
    for k in range(17): w.box(.35 + k * .62, .49 + k * .62, .15, 5.4, '#5d463c', 0, .06)
    Wall(519, 11).panel(0, 32.8, 0, 5.8, '#efe9db').eave(0, 32.8, .36, RED, .6, .5)

    # ---- 86: cream cottages with white windows either side
    w = Wall(86, 4, 0, -.2); w.panel(0, 7.5, -.2, 3, '#efdca6', 'siding').win(1, 1.6, .95, 2.1, 1, 2).win(5.2, 6, .95, 2.1, 1, 2).eave(0, 7.5, .2, '#e3cf98', .2)

    # ---- 624: the ends of two white wings to the street, dark boards beside a window on one, a brick chimney by the corner of the other
    WHITE2, SHADE, STACK = '#dde1e3', '#4a4f55', '#6a5046'
    Wall(624, 10, -10.1, .7, 1.1, 1.15).panel(-10.1, -3.3, .7, 4, WHITE2, 'siding').win(-7.2, -6.3, 1.9, 3.05, 1, 2).panel(-9.4, -8.6, 1.65, 3.1, SHADE, 'plaster', .07).panel(-4.95, -4.15, 1.65, 3.1, SHADE, 'plaster', .07).eave(-10.1, -3.3, .16, WHITE, .2)
    Wall(624, 6, 9.3, .7, .86, 1.15).panel(9.3, 17.3, .7, 4, WHITE2, 'siding').win(9.8, 11.2, 1.7, 3, glass='#6b665c').win(13.9, 15.2, 1.8, 3).door(16.05, 16.95, .75, 2.75, '#e8e8e4', 1).eave(9.3, 17.3, .16, WHITE, .2)
    w = Wall(624, 3); w.panel(0, 4.9, 0, 4, WHITE2, 'siding').box(1.2, 3.4, 0, 1.2, STACK, 0, .75, 'brick').box(1.35, 3.25, 1.2, 2.6, STACK, 0, .7, 'brick').box(1.55, 3.05, 2.6, 5.3, STACK, 0, .65, 'brick')
    w = Wall(624, 11); w.panel(0, 18.5, 0, 4, WHITE2, 'siding').panel(18.5, 24, 2.45, 4, WHITE2, 'siding').panel(24, 35.7, 0, 4, WHITE2, 'siding').box(.25, 1.95, 1.35, 3, '#d9b32e', 0, .06).box(.33, 1.87, 1.85, 2.92, '#e6e2d6', .05, .08).box(.45, 1.75, 2.5, 2.82, '#a8352c', .07, .1).eave(0, 35.7, .16, WHITE, .4)
    for a in (2.9, 9.5, 11.5): w.door(a, a + .9, .1, 2.2, '#e8e8e4')
    for a in (13.5, 31.6): w.door(a, a + .9, .1, 2.2, '#3b302b')
    w.win(4.5, 5.4, 1.9, 2.5).win(7.1, 8, 1.2, 2.5, 1, 2).win(16, 17, 1.2, 2.5, 1, 2).parking(18.5, 24, 2.45, 5.5, '#4a4744')
    for a in (25.2, 27.6, 29.6, 33.6): w.win(a, a + 1, 1.2, 2.5, 1, 2)
    w = Wall(624, 0); w.panel(0, 15.5, 0, 4, WHITE2, 'siding').eave(0, 15.5, .16, WHITE, .4)
    for a, b in ((.6, 1.7), (4.2, 5), (7.5, 8.05), (10.7, 11.5), (14.1, 15.3)): w.win(a, b, 1.2, 2.4)
    for a in (2, 5.9, 9, 12.9): w.door(a, a + .85, .1, 2.2, '#3b302b')
    w = Wall(624, 1); w.panel(0, 26.3, 0, 4, WHITE2, 'siding').eave(0, 26.3, .16, WHITE, .4)
    for a in (2.6, 8.6, 14.6, 20.6): w.door(a, a + .9, .1, 2.2, '#3b302b').win(a + 2, a + 3, 1.2, 2.5, 1, 2).win(a - 1.8, a - .9, 1.8, 2.5)
    Wall(624, 5).panel(0, 3.3, 0, 4, WHITE2, 'siding').win(.5, 2.5, .95, 2.15, glass='#4a4744')

    # ---- 1051: the office under the walkway at the street end, white painted brick, glazed doors and a shop window to the corner
    w = Wall(1051, 2); w.panel(0, 10.2, 0, 6, '#c3c6c6', 'brick').door(1.3, 2, .08, 2.3, '#e8e8e4', 1).door(2.05, 2.75, .08, 2.3, '#e8e8e4', 1).box(3.45, 4.15, 1.5, 2.2, '#3a3a72', 0, .06).door(5.9, 6.95, .08, 2.35, '#e8e8e4', 1).win(7.05, 10.05, .75, 2.4, 2, 1, glass='#4a4744').box(5.7, 7.1, 2.42, 2.68, '#2e2a28', 0, .1)

    # ---- 1490: the office wing's end, cream under a wide flat white roof
    w = Wall(1490, 17); w.panel(0, 15.8, 0, 4.4, '#dcd7c4').eave(0, 15.8, .3, '#e9e7de', 1.1, 1.1).win(.7, 2.5, 1.15, 2.65).door(4, 5.1, .08, 2.4, '#e8e8e4', 1).win(6.3, 7.8, 1.15, 2.65).win(9, 10.3, 1.15, 2.65).door(11.9, 13, .08, 2.45, '#3a3433').panel(0, 15.8, 0, .16, '#a8a49a', 'concrete', .1)

    # ---- 11521: slate blue ends over a band of ledge stone
    for e, l in ((2, 11.3), (5, 10.6)): Wall(11521, e).panel(0, l, 1.5, 5.6, '#323a4c').panel(0, l, 0, 1.5, '#4c4640', o=.03).ledge(0, l, 0, 1.5, '#85786a').eave(0, l, .36, '#23262c', .5, .3)

    # ---- 11520: white walls between slate blue fins that stand above the roof, a window with its cooling unit or a balcony in each bay, and the way in under a slate blue gable
    SLATE, WALL, RAIL = '#3a4250', '#dedfdd', '#24272c'
    def bays(e, L, wide, over, skip=()):
        w = Wall(11520, e); w.panel(0, L, 0, 7.2, WALL).eave(0, L, .3, RAIL, .9).box(0, L, 3.25, 3.5, SLATE, 0, 1.15 if over else .3); k = round(L / wide); d = L / k
        for j in range(k + 1):
            x = min(L - .3, max(0, j * d - .15))
            if not any(a < x < b for a, b in skip): w.box(x, x + .3, 0, 7.5, SLATE, 0, 1.3)
        for j in range(k):
            a, b = j * d + .15, (j + 1) * d - .15; m = (a + b) / 2
            if any(p < m < q for p, q in skip): continue
            for y in (.25, 3.5):
                if over and b < over:
                    w.win(a + .35, a + 2.1, y + .05, y + 2.15, 2, glass='#59636a').win(b - 2.1, b - .35, y + .05, y + 2.15, 2, glass='#59636a').rail(a, b, y, y + 1.02, RAIL, 1.15)
                else: w.win(m - .85, m + .85, y + 1.05, y + 2.25, 2, frame='#3b3f45', glass='#59636a').box(m - .5, m + .5, y + .45, y + .85, '#c3c3bf', 0, .16)
        return w
    bays(0, 9.8, 3.27, 0).sign(6.75, 9.45, 2.75, 3.2, .4); bays(6, 48.6, 6.1, 24.5)
    w = bays(2, 128.5, 6.12, 200, ((55.2, 67.2),)); w.panel(55.1, 67.4, 0, 7.2, '#343a44', o=.05).win(57, 65.5, .3, 2.9, 6, frame=RAIL, glass='#2c3236', o=.09).win(57, 65.5, 3.7, 6.3, 5, frame=RAIL, glass='#2c3236', o=.09).box(55.1, 55.7, 0, 7.6, SLATE, 0, 1.3).box(66.8, 67.4, 0, 7.6, SLATE, 0, 1.3).box(55.1, 67.4, 3.05, 3.45, '#d8d8d4', 0, .3).gable(55.1, 67.4, 6.9, 9.6, SLATE, 61.25, 9, '#4b4d50', RAIL)


def laurel():
    """More of First and Front Street, the hotel with the arches and the long brick front on Lincoln Street's slope. Read off plain views square to each wall: x and h are picture points, h down from the top."""
    PANE = '#33393b'
    # ---- 374: lime green with a brown sloped awning, its name on the cream edge
    LIME, w = '#809a5c', Wall(374, 0, 268, 427, 7.9 / 300, -.0263); w.panel(268, 568, 427, 160, LIME, 'siding').box(268, 568, 330, 243, LIME, -.3, .04, 'siding').box(268, 568, 243, 238, '#3a2f2a', -.35, .12)
    w.panel(284, 551, 425, 337, '#26221f', 'stucco', .05).win(288, 407, 416, 345, frame='#3a332e', glass=PANE, o=.09).box(284, 410, 427, 416, LIME, 0, .1).door(418, 450, 422, 345, '#3a332e', 1).win(500, 548, 402, 340, frame='#3a332e', glass=PANE, o=.08)
    w.skirt(270, 457, 327, 268, '#4a423e', 1.3, 290, 430).box(270, 457, 329, 313, '#c9bfa6', 1.24, 1.32).sign(285, 442, 327.5, 314.5, 1.34)

    # ---- 340: dark red brick, its top stepped up to a flat middle under a white cap, a long grey-green canopy
    RED, CAP = '#563631', '#c6cac8'; w = Wall(340, 0, 175, 994, 14.4 / 591, -.0244); w.panel(175, 766, 994, 700, RED, 'brick')
    line = [(175, 768), (222, 768), (222, 779), (235, 779), (235, 765), (420, 703), (515, 703), (702, 765), (702, 777), (715, 777), (715, 765), (766, 765)]
    top = lambda x: next(p + (q - p) * (x - a) / (b - a) for (a, p), (b, q) in zip(line, line[1:]) if a < b and a <= x <= b)
    for k in range(90): a, b = 175 + 591 * k / 90, 175 + 591 * (k + 1) / 90; y = top((a + b) / 2); w.box(a, b, 860, y, RED, -.3, .04, 'brick')
    for (a, p), (b, q) in zip(line, line[1:]):
        if a < b: w.bar(a, b, p, q, CAP, .22, -.02)
        else: w.box(a - 3, a + 3, max(p, q), min(p, q), CAP, -.13, .09)
    for a, b, lo, hi in ((303, 640, 830, 800), (427, 507, 766, 740), (208, 231, 832, 802), (705, 730, 830, 798)): w.box(a, b, lo, hi, '#49302c', .02, .07, 'brick')
    w.box(175, 766, 856, 842, '#77857b', 0, 1.7).panel(213, 731, 980, 856, '#2a2422', 'stucco', .05)
    for a, b in ((175, 213), (411, 441), (570, 600), (731, 766)): w.box(a, b, 994, 856, RED, 0, .12, 'brick')
    w.door(247, 274, 976, 905, '#b9bdbb', 1).win(277, 408, 968, 862, 2, frame='#b9bdbb', glass=PANE, o=.09).win(215, 244, 968, 862, frame='#b9bdbb', glass=PANE, o=.09).box(277, 408, 978, 968, '#8f938f', 0, .11).win(602, 729, 968, 862, 2, frame='#b9bdbb', glass=PANE, o=.09).box(602, 729, 978, 968, '#8f938f', 0, .11)
    w.win(443, 568, 900, 862, 3, frame='#b9bdbb', glass=PANE, o=.09).win(443, 477, 972, 903, frame='#b9bdbb', glass=PANE, o=.09).win(541, 568, 972, 903, frame='#b9bdbb', glass=PANE, o=.09).door(481, 508, 976, 905, '#b9bdbb', 1).door(510, 537, 976, 905, '#b9bdbb', 1)
    for x, y, r, c in ((630, 925, 5, '#c0506e'), (655, 915, 4, '#c0506e'), (672, 900, 5, '#c98a9c'), (702, 907, 5, '#c98a9c'), (690, 935, 7, '#d8cf9a'), (318, 922, 15, '#6fae62'), (357, 952, 8, '#d3c457'), (396, 950, 8, '#7ea6c9')): w.box(x - r, x + r, y + r * 1.3, y - r * 1.3, c, .09, .12)     # hearts and pictures on the glass
    w.sign(240, 330, 884, 866, .14)

    # ---- 338: pinkish plaster above a thin rust-red canopy, clothes in the windows
    CLAY, RUST = '#9b8779', '#5c342b'; w = Wall(338, 0, 272, 1520, 16.3 / 423, -.0375); w.panel(272, 695, 1520, 1340, CLAY, 'stucco').box(272, 695, 1430, 1362, CLAY, -.3, .04).box(272, 695, 1362, 1356, '#8f8b82', -.35, .1).box(272, 695, 1418, 1411, RUST, 0, 1.8).panel(371, 604, 1519, 1420, '#221f1e', 'stucco', .05)
    for a, b in ((293, 370), (605, 694)): w.win(a, b, 1505, 1428, 2, frame='#9a9c98', glass=PANE, o=.08)
    for a, b in ((375, 395), (396, 416), (561, 580), (581, 600)): w.door(a, b, 1519, 1467, '#a9adab', 1)
    w.win(373, 417, 1463, 1430, frame='#6b6e6c', glass=PANE, o=.08).win(560, 602, 1463, 1430, frame='#6b6e6c', glass=PANE, o=.08).win(419, 506, 1508, 1430, 2, frame='#6b6e6c', glass=PANE, o=.08).win(508, 558, 1508, 1430, frame='#6b6e6c', glass=PANE, o=.08).box(511, 555, 1458, 1430, '#b9b4a8', .08, .11).sign(425, 552, 1476, 1463, .13)

    # ---- 250: faded sea green round wide weathered boards, a flat canopy with a peak over the door
    SEA, BOARD = '#5b7a6f', '#705a42'; w = Wall(250, 0, 490, 433, 14.9 / 600, -.0245); w.panel(490, 1090, 433, 135, SEA, 'stucco').box(490, 1090, 300, 140, SEA, -.3, .04).box(490, 1090, 140, 132, '#83908a', -.35, .14).box(490, 522, 300, 140, SEA, 0, .25).box(1068, 1090, 300, 140, SEA, 0, .25).box(490, 1090, 168, 140, SEA, 0, .25).box(522, 1068, 297, 168, BOARD, .03, .08, 'planks')
    for k in range(1, 5): w.box(522 + 109 * k - 1.5, 522 + 109 * k + 1.5, 297, 168, '#5e4630', .08, .1)
    w.box(490, 1090, 310, 296, '#43615a', 0, 1.6).gable(765, 975, 300, 212, '#4c4238', 868, .1, '#8f8a78', '#6a8c80').panel(500, 1086, 428, 310, '#26221f', 'stucco', .05).box(500, 1086, 433, 418, '#5b5650', 0, .12, 'concrete')
    for a, b, n in ((512, 620, 2), (626, 722, 2), (848, 1080, 4)): w.win(a, b, 416, 316, n, frame='#55534c', glass=PANE, o=.09)
    w.door(735, 772, 426, 325, '#6b5a48', 1).door(785, 835, 426, 325, '#55534c', 1).sign(540, 690, 330, 313, .14).sign(890, 1040, 330, 313, .14)

    # ---- 231: brick piers and bays down the slope: a taproom, a tavern with a dark green foot, then bays closed with cream boards; a black band with cream diamonds on top
    BRICK, CREAM, BLACK, GREEN = '#694a43', '#c9bfa5', '#232528', '#23453c'; k = 42.7 / 1373; w = Wall(231, 3, -443, 974, k, -.0325); w.panel(-443, 930, 974, 760, BRICK, 'brick').box(-443, 930, 850, 806, BRICK, -.3, .04, 'brick').box(-443, 145, 806, 768, BRICK, -1.6, -1.2, 'brick').box(-443, 145, 768, 764, '#8f8b82', -1.65, -1.1)
    w.box(-443, 930, 806, 791, BLACK, -.3, .1).box(-443, 930, 791, 786, CREAM, -.35, .2).box(-443, 930, 809, 805, CREAM, 0, .14).box(388, 612, 806, 780, BLACK, -.3, .14).box(384, 616, 780, 775, CREAM, -.35, .24)
    X = lambda x: 145 + (x - 715) * .953
    def diamond(x, y, r, c):
        for j in range(5): q = (j - 2) / 2.5 * r; h = r - abs(q); w.box(x - h, x + h, y + q + r * .2, y + q - r * .2, c, .1, .17)
    for x in (X(103), X(333), X(513), X(692), 105, 133, 418, 577, 743, 915): w.box(x - 11, x + 11, 807, 790, CREAM, .1, .15); diamond(x, 798.5, 5, '#3a3a38')
    for a, b in ((X(122), X(327)), (X(347), X(505)), (X(526), X(676))):
        w.panel(a, b, 958, 818, BLACK, 'stucco', .05).win(a + 3, b - 3, 860, 824, 6, frame=BLACK, glass='#4a5453', o=.08)
    a, b = X(122), X(327); w.win(a + 4, b - 4, 916, 868, 3, frame=BLACK, glass='#46616a', o=.09).box(a, b, 974, 916, GREEN, 0, .1)
    for j, c in enumerate(('#7fa8ab', '#c9c2b4', '#55808f', '#b9a99a', '#3f6f80')): w.box(a + 12 + j * 34, a + 38 + j * 34, 910 - j % 2 * 8, 876 + j % 3 * 5, c, .1, .12)      # painted panes
    a, b = X(347), X(505); w.box(a + 4, a + 64, 910, 868, '#a9aaa5', .05, .08).win(a + 62, a + 72, 930, 868, frame=BLACK, glass=PANE, o=.09).door(a + 78, a + 104, 936, 868, '#3a3d3f', 1).win(a + 108, b - 4, 912, 868, frame=BLACK, glass=PANE, o=.09)
    a, b = X(526), X(676); w.win(a + 4, a + 48, 918, 868, frame=BLACK, glass=PANE, o=.09).door(a + 56, a + 84, 936, 868, '#3a3d3f', 1).win(a + 90, b - 4, 918, 868, frame=BLACK, glass=PANE, o=.09)
    w.panel(147, 410, 974, 840, GREEN, 'stucco', .05).box(147, 410, 838, 818, CREAM, 0, .1); diamond(233, 828, 7, BLACK); diamond(323, 828, 7, BLACK); w.win(150, 408, 884, 850, 8, frame='#2c4a42', glass='#4a5453', o=.09).win(150, 240, 937, 887, 2, frame=GREEN, glass='#c3c3c8', o=.09).win(245, 273, 937, 887, frame=GREEN, glass=PANE, o=.09).door(281, 314, 952, 887, GREEN, 1).win(318, 408, 937, 887, 2, frame=GREEN, glass=PANE, o=.09)
    w.box(322, 362, 933, 891, '#c9b14a', .1, .12).box(364, 404, 933, 891, '#4f9a86', .1, .12).box(239, 243, 868, 804, '#174a3a', .1, 1.1)      # beer posters and the tavern's hanging sign
    w.panel(430, 569, 985, 848, CREAM, 'siding', .05).box(432, 567, 830, 809, CREAM, 0, .1)
    for a, b in ((590, 731), (751, 901)): w.box(a, b, 836, 815, CREAM, 0, .1).panel(a, b, 990, 848, CREAM, 'siding', .05).box(a, b, 962, 900, GREEN, .03, .08).win(a + 3, b - 3, 958, 905, 4, frame='#d6d6cf', glass=PANE, o=.11); diamond((a + b) / 2, 825.5, 7.5, BLACK)
    w.sign(X(160), X(290), 838, 824, .13).sign(X(375), X(485), 838, 824, .13).sign(X(545), X(660), 838, 824, .13).sign(246, 311, 836, 820, .14)

    # ---- 71 and 90071: a bank in tan brick and rough stone, tan boxes above every window, a thin blue line along the roofs; low part with the drive-through at its left, two storeys on the corner
    TAN, STONE, BOX, BLUEL, STEEL = '#6e594a', '#74685c', '#94836f', '#3f6596', '#b9bdbb'; X = lambda x: 133 + (x - 722) * .836; Y = lambda y: (y - 412) * .836 + 972
    w = Wall(71, 1, -324, 972, 17.7 / 577, -.0317); w.panel(X(410), 253, 972, 800, TAN, 'brick').panel(-324, X(410), Y(300), 800, BOX, 'stucco').parking(-324, X(410), Y(293), 7.2, '#8a8478').box(-324, X(408), Y(293), Y(260), BOX, 0, .5).box(-324, X(411), Y(260), Y(255), BLUEL, -.3, .55)
    w.box(X(445), X(692), Y(412), Y(305), STONE, .03, .06, 'stone').box(X(440), X(697), Y(305), Y(250), BOX, 0, .5).box(X(440), X(697), Y(250), Y(245), BLUEL, -.3, .55).box(X(722), X(862), Y(303), Y(246), BOX, 0, .5).box(X(722), X(862), Y(246), Y(241), BLUEL, -.3, .55)
    for a, b in ((410, 440), (697, 722), (862, 877)): w.box(X(a), X(b), Y(418), Y(254), TAN, 0, .35, 'brick')
    w.box(X(581), X(631), Y(407), Y(312), '#2a4c9c', .05, .12).box(X(588), X(620), Y(395), Y(346), '#a9adb0', .1, .2).box(X(596), X(612), Y(385), Y(362), '#24282a', .2, .23).box(X(452), X(474), Y(412), Y(370), '#4a4d4c', .2, .7).box(X(447), X(568), Y(415), Y(404), '#a9a59a', 0, .6, 'concrete')
    w.panel(X(722), X(862), Y(412), Y(303), '#2a2725', 'stucco', .05).win(X(725), X(820), Y(330), Y(307), 2, frame=STEEL, glass=PANE, o=.08).door(X(727), X(749), Y(406), Y(334), STEEL, 1).door(X(752), X(775), Y(406), Y(334), STEEL, 1).win(X(779), X(820), Y(402), Y(334), frame=STEEL, glass=PANE, o=.08)
    w = Wall(90071, 0, 253, 972, 13.3 / 396, -.0336); w.panel(253, 649, 972, 700, TAN, 'brick').box(253, 649, 731, 724, BLUEL, -.3, .12).box(278, 373, 812, 757, STONE, 0, .06, 'stone').win(379, 456, 812, 756, 3, frame=STEEL, glass='#8fa3ab', o=.07).win(484, 621, 808, 750, 5, frame=STEEL, glass='#8fa3ab', o=.07)
    for a, b in ((262, 457), (481, 622)): w.box(a, b, 868, 813, BOX, 0, .6).box(a, b, 813, 809, BLUEL, 0, .66)
    w.box(281, 457, 972, 868, '#978f86', 0, .08).win(487, 620, 966, 870, 4, frame=STEEL, glass=PANE, o=.07).box(481, 622, 972, 966, '#978f86', 0, .1)
    for a, b in ((458, 480), (623, 649)): w.box(a, b, 972, 731, TAN, 0, .14, 'brick')
    w = Wall(90071, 1, 378, 1525, 28.2 / 785, -.0365); w.panel(378, 1163, 1525, 1290, TAN, 'brick').box(378, 1163, 1306, 1299, BLUEL, -.3, .12)
    for j, (a, b) in enumerate(((399, 557), (586, 725), (757, 905), (938, 1093))):
        w.box(a, b, 1428, 1378, BOX, 0, .12).win(a, b, 1377, 1327, 4, frame=STEEL, glass='#8fa3ab', o=.07).box(a, b, 1525, 1516, '#978f86', 0, .1)
        if j < 3: w.win(a, b, 1515, 1430, 4, frame=STEEL, glass='#a0b0b5' if j else PANE, o=.07)
    w.win(938, 1012, 1515, 1430, 2, frame=STEEL, glass='#a0a59e', o=.07).door(1016, 1044, 1520, 1430, STEEL, 1).win(1048, 1093, 1515, 1430, frame=STEEL, glass='#a0a59e', o=.07)
    for a in (557, 726, 905, 1093): w.box(a, a + 29, 1525, 1307, TAN, 0, .2, 'brick')
    w.sign(404, 545, 1417, 1390, .15)

    # ---- 239: narrow brick front with upright courses on top and antlers, black below; its long side painted black
    BRICK, SAND, BLACK = '#5f4139', '#92745c', '#242528'; w = Wall(239, 0, 224, 412, 8.2 / 258, -.0325); w.panel(224, 482, 412, 120, BRICK, 'brick').box(224, 482, 137, 129, BLACK, -.3, .14)
    for k in range(25): w.box(228 + k * 10.2, 232.5 + k * 10.2, 173, 141, SAND, 0, .06)
    for lo, hi in ((179, 174), (201, 196), (300, 294), (266, 261)): w.box(224, 482, lo, hi, SAND, 0, .07)
    for a, b in ((264, 329), (374, 446)): w.box(a - 5, b + 5, 264, 203, SAND, 0, .06).win(a, b, 261, 207, 2, 2, frame='#3a3733', glass='#6b7476', o=.09)
    w.box(249, 463, 412, 304, BLACK, 0, .1).win(255, 299, 392, 334, frame='#3a3733', glass='#b2b2ad', o=.12).door(306, 345, 408, 335, '#2e2f32').win(350, 405, 392, 334, frame='#2e2f32', glass=PANE, o=.12).box(412, 461, 410, 326, '#111112', .08, .12).door(420, 454, 409, 338, '#2e2f32', 1).box(322, 326, 322, 250, '#1c3a36', .1, 1.2).sign(350, 456, 323, 308, .13)
    for m in (-1, 1):       # antlers
        for a, p, b, q in ((0, 160, 9, 150), (9, 150, 15, 132), (9, 150, 20, 143), (12, 141, 5, 128)): u, v = sorted(((343 + m * a, p), (343 + m * b, q))); w.bar(u[0], v[0], u[1], v[1], '#cfc6b0', .07, .3)
    Wall(239, 1).panel(0, 30.1, 0, 10, '#303134', 'brick').box(0, 30.1, 8.85, 9.1, BLACK, -.3, .1).box(3, 5.6, 4.2, 6.9, '#1f4a44', 0, .1).sign(3.1, 5.5, 5.2, 5.7, .13).door(20, 21, .1, 2.2, '#242528')

    # ---- 302: the old hotel, five storeys: cream shop floors with wide glass, tan brick above in cream bands, tall arched windows of the ballroom to Lincoln Street
    BRICK, CREAM, GOLD, FOOT = '#7c6752', '#bfb9ab', '#a07c4c', '#858582'
    w = Wall(302, 0, 370, 955, 28.8 / 638, -.0465); w.panel(370, 1008, 955, 540, BRICK, 'brick').panel(370, 1008, 960, 800, CREAM, 'stucco', .05).box(368, 1010, 800, 784, CREAM, 0, .3).box(368, 1010, 657, 641, CREAM, 0, .18).box(368, 1010, 601, 570, CREAM, 0, .12).box(364, 1014, 576, 561, CREAM, -.3, .75)
    for k in range(42): w.box(372 + k * 15.2, 378 + k * 15.2, 586, 576, CREAM, .1, .6)
    for c in (452, 566, 640, 689, 738, 787, 861, 954): w.win(c - 12, c + 12, 640, 602, 1, 2, frame='#5c5248', glass='#7a8488')
    for c in (452, 954):
        for lo, hi in ((717, 677), (787, 747)): w.win(c - 13, c + 13, lo, hi, 1, 2, frame='#5c5248', glass='#7a8488').box(c - 15, c + 15, lo + 3, lo, CREAM, 0, .14)
    for c in (565, 666, 764, 861): w.arch(c - 27, c + 27, 788, 680, '#6e543c', '#6e543c', 26, .05).arch(c - 22, c + 22, 734, 685, GOLD, '#566066', 21, .09).win(c - 22, c + 22, 787, 750, 3, frame=GOLD, glass='#566066', o=.09).box(c - 23, c + 23, 750, 737, GOLD, .05, .12).box(c - 8.5, c - 6.5, 737, 688, GOLD, .08, .13).box(c + 6.5, c + 8.5, 737, 688, GOLD, .08, .13)
    for a, b, n in ((401, 503, 3), (527, 604, 3), (628, 701, 3), (728, 803, 3), (827, 899, 4), (924, 991, 4)): w.win(a, b, 859, 823, n, frame='#a3a6a4', glass='#4a5459', o=.09)
    for a, b, c in ((401, 503, PANE), (527, 604, '#2f4a42'), (628, 702, '#2f4038'), (728, 803, '#2f4038'), (924, 990, '#59635f')): w.win(a, b, 947, 887, 4 if c != PANE else 3, frame='#8b8f8c', glass=c, o=.09)
    w.win(828, 860, 958, 898, frame='#8b8f8c', glass=PANE, o=.09).door(864, 890, 962, 898, '#4a4d4c', 1).box(400, 504, 886, 870, '#6fb0cc', 0, .22)
    for a, b in ((530, 603), (631, 700), (731, 801)):
        for j in range(4): w.box(a + (b - a) * j / 4 + 2, a + (b - a) * (j + 1) / 4 - 2, 925 + j % 2 * 6, 896, ('#b9b59f', '#6b8a76', '#c9a15a', '#8c9a90')[(j + a) % 4], .1, .12)
    for a, b in ((371, 398), (505, 525), (606, 626), (704, 726), (805, 825), (901, 922), (992, 1007)): w.box(a, b, 962, 940, FOOT, 0, .12)
    for x in (382, 717): w.box(x - 5, x + 5, 834, 824, '#a39d8e', 0, .12)
    w.sign(410, 494, 885, 871, .25).sign(640, 692, 899, 890, .15)
    U = lambda h: 415 - h / .0281; w = Wall(302, 3, -25, 415, 31.2 / 1252, -.0281); w.panel(-25, 1227, 415, U(20), BRICK, 'brick').panel(-25, 1227, 425, U(7.3), CREAM, 'stucco', .05).box(-28, 1230, U(7.2), U(7.95), CREAM, 0, .3).box(-28, 1230, U(13.85), U(14.6), CREAM, 0, .18).box(-28, 1230, U(16.45), U(17.9), CREAM, 0, .12).box(-34, 1236, U(17.6), U(18.3), CREAM, -.3, .75)
    for k in range(46): w.box(-20 + k * 27.2, -8 + k * 27.2, U(17.15), U(17.6), CREAM, .1, .6)
    for c in (104, 265, 418, 554, 648, 784, 937, 1098):
        for lo, hi in ((7.95, 9.75), (11, 12.9), (14.65, 16.4)): w.win(c - 22, c + 22, U(lo), U(hi), 1, 2, frame='#5c5248', glass='#7a8488').box(c - 26, c + 26, U(lo) + 4, U(lo), CREAM, 0, .14)
    for a, b, n in ((78, 260, 4), (296, 503, 4), (545, 660, 3), (700, 914, 4), (949, 1130, 4)): w.win(a, b, 266, 190, n, frame='#a3a6a4', glass='#4a5459', o=.09)
    for a, b in ((-24, 74), (263, 294), (506, 543), (662, 698), (916, 946), (1134, 1226)): w.box(a, b, 430, 385, FOOT, 0, .12)
    for a, b in ((78, 260), (298, 503), (952, 1120)): w.box(a, b, 430, 404, '#a07a5e', 0, .12, 'brick')
    w.win(78, 260, 404, 332, 3, frame='#2a2a2a', glass=PANE, o=.09).box(78, 260, 332, 318, '#8fb04a', 0, .12).win(298, 503, 402, 320, 3, frame='#a3a6a4', glass='#8f927c', o=.09).box(210, 224, 398, 346, '#b0403c', .1, .13).box(232, 246, 398, 350, '#c98a8a', .1, .13)
    for k in range(18): w.box(79 + k * 10, 84 + k * 10, 410, 404, '#26262a' if k % 2 else '#d9d9d4', .1, .15)
    w.panel(545, 660, 415, 308, '#2b2826', 'stucco', .06).win(548, 657, 333, 311, 3, frame='#8b8f8c', glass=PANE, o=.09).door(562, 600, 409, 336, '#a3a6a4', 1).door(602, 640, 409, 336, '#a3a6a4', 1).box(516, 532, 378, 354, '#3a3a38', 0, .1)
    w.box(700, 914, 303, 250, '#39443c', 0, .12).panel(700, 914, 415, 303, '#241f1c', 'stucco', .06).door(703, 730, 409, 325, '#8b8f8c', 1).win(735, 912, 392, 306, 2, frame='#3a3a38', glass=PANE, o=.1).box(735, 912, 405, 392, '#1c1c1e', 0, .14)
    w.win(952, 1016, 395, 294, frame='#a3a6a4', glass=PANE, o=.09).win(1028, 1120, 395, 294, frame='#a3a6a4', glass=PANE, o=.09).box(949, 1125, 292, 266, '#6fb0cc', 0, .22)
    w.box(599, 613, U(7.9), U(12.9), '#c9c9c4', .05, 1.3).box(600, 612, U(7.4), U(7.9), '#6b2f34', .05, 1.1)
    w.sign(100, 238, 352, 334, .15).sign(330, 470, 296, 278, .1).sign(715, 900, 292, 262, .16).sign(960, 1115, 290, 268, .26)

    # ---- 49: the visitor center: low dark brick under an edge of red tiles, windows with a row of small panes on top, a sandstone door frame, plants in a brick bed
    BRICK, TILE, SAND, LEAF = '#5c4a44', '#8a5244', '#ab9474', '#55562e'; w = Wall(49, 3, 470, 402, 15.24 / 487, -.0313); w.panel(470, 957, 402, 250, BRICK, 'brick').box(470, 492, 300, 260, BRICK, -.6, .12, 'brick').box(929, 957, 300, 253, BRICK, -.6, .12, 'brick').box(492, 929, 277, 272, '#4a3a35', 0, .3).skirt(492, 929, 273, 262, TILE, .45, 492, 929)
    for k in range(44): w.box(493 + k * 9.9, 499 + k * 9.9, 274, 270, '#75423a', .38, .5)
    for a, b in ((519, 596), (640, 719)): w.box(a - 3, b + 3, 382, 305, SAND, 0, .05).win(a, b, 328, 308, 6, frame='#c9c0a6', glass='#8a9498', o=.09).win(a, b, 379, 330, frame='#c9c0a6', glass=PANE, o=.09)
    w.box(761, 804, 396, 298, SAND, 0, .1).door(769, 796, 393, 330, '#c9bf9c', 1).win(769, 796, 326, 312, 4, frame='#c9bf9c', glass='#8a9498', o=.13).box(860, 907, 362, 300, SAND, 0, .1).win(866, 901, 358, 307, frame='#4a423c', glass=PANE, o=.13).box(867, 900, 357, 335, '#d6d8d9', .13, .16).box(736, 748, 348, 337, '#8b8272', 0, .1)
    w.box(462, 760, 402, 389, '#7d5548', .1, .9, 'brick').hedge(500, 755, 389, 372, LEAF, .2, .85).rail(764, 806, 395, 366, '#4a4d4c', 1.2).box(858, 895, 253, 221, BRICK, -3.2, -2.2, 'brick').box(855, 898, 224, 219, '#4a3a35', -3.3, -2.1).sign(600, 820, 294, 279, .1)
    w = Wall(49, 2); w.panel(0, 12.5, 0, 4.2, BRICK, 'brick').box(0, 12.5, 3.75, 3.9, '#4a3a35', 0, .3)
    for a in (6.6, 9.4): w.box(a - .1, a + 1.5, .85, 2.75, SAND, 0, .05).win(a, a + 1.4, .95, 2.65, 3, 4, frame='#c9c0a6', glass=PANE, o=.09)


# Which shop has which sign, from the left, where the order along the wall in the map data is not the photo's
ORDER = {(302, 3): ('Sea Otter Clothing', 'Sandpiper Gallery', 'Sandpiper Salon', 'Hemlock Bakery'), (498, 7): ('Gull Sweets', 'Foghorn Sports Center', 'Sitka Books', 'Cormorant Espresso', 'Harbor Boutique'), (231, 3): ('Geoduck Pizza', 'Geoduck Scoops', 'Orca Chicken', "Sou'wester Pub")}


def corner():
    """More of Front and First Street, west of Lincoln Street. Here x and h are picture dots of a view square to the wall, not metres."""
    PANE, SILVER = '#33393b', '#9da09c'
    # ---- 433: a green pressed-metal front with rust-red trim, two shop windows under small panes; its long side by the parking lot is red boards
    GREEN, RUST = '#48685b', '#7d4a40'
    w = Wall(433, 2, 232, 398, .0243, -.0264); w.panel(232, 825, 398, 130, GREEN, 'siding').box(232, 825, 152, 142, RUST, 0, .12).box(232, 825, 140, 129, RUST, 0, .22)
    for a, b, p, q in ((248, 533, 355, 433), (551, 806, 655, 678)):
        w.box(a - 4, b + 3, 225, 212, RUST, 0, .1).win(a, b, 266, 226, 7 if a < 300 else 6, frame=RUST, glass=PANE, o=.08).box(a - 4, b + 3, 270, 264, RUST, 0, .1).win(a, b, 284, 270, 7 if a < 300 else 6, frame='#5a4a42', glass='#59646a', o=.07).box(a - 2, b + 2, 398, 368, GREEN, 0, .12)
        w.panel(p, q, 398, 288, '#241f1c', 'plaster', .07).win(a, p, 368, 288, 2, frame=RUST, glass=PANE, o=.13).win(q, b, 368, 288, 2, frame=RUST, glass=PANE, o=.13)
    w.door(380, 420, 394, 296, '#8c2f2a', 1).door(657, 677, 394, 296, '#8c2f2a', 1).sign(355, 682, 196, 168, .07)
    w = Wall(433, 3); w.panel(0, 25.8, 0, 7.1, '#843b35', 'siding').box(0, 25.8, 6.95, 7.2, '#5d2f2b', 0, .08)

    # ---- 447: white plaster with a moulded cornice, yellow and black boards along the top of two dark shop windows on brick feet, a brown fin between them
    WHITE1, YELLOW, BLACK = '#a9acae', '#c5b62c', '#1d1e1f'
    w = Wall(447, 2, 297, 405, .0226, -.0236); w.panel(297, 974, 405, 150, WHITE1).box(297, 974, 176, 138, WHITE1, -.3, .03).box(297, 974, 150, 143, '#8d9091', 0, .18).box(297, 974, 143, 136, WHITE1, -.3, .3).box(297, 974, 136, 130, '#6d7072', -.3, .42).box(297, 974, 240, 235, '#94979a', 0, .06)
    for a in (302, 944): w.box(a, a + 9, 164, 150, '#8d9091', 0, .3).box(a + 14, a + 23, 164, 150, '#8d9091', 0, .3)
    for a, b, (p, q), m in ((335, 580, (390, 523), (452, 487)), (622, 932, (703, 843), (703, 737))):
        w.panel(a, b, 400, 243, '#231f1e', 'plaster', .04).box(a, p, 286, 247, YELLOW, 0, .1).box(p, q, 286, 243, BLACK, 0, .1).box(q, b, 286, 243, YELLOW, 0, .1)
        for x, y in ((p, q),):      # white hills on the black boards
            for k in range(4): c = x + (y - x) * (k + .5) / 4; w.bar(c - 14, c, 256, 248 + k % 2 * 3, '#d8dad8', .05, .12).bar(c, c + 14, 248 + k % 2 * 3, 256, '#d8dad8', .05, .12)
        w.win(a, m[0] - 3, 376, 290, 2, frame='#3a3431', glass=PANE, o=.09).win(m[1] + 3, b, 376, 290, 2 if a < 400 else 4, frame='#3a3431', glass=PANE, o=.09).box(a, m[0] - 3, 400, 376, '#6e453a', 0, .14, 'brick').box(m[1] + 3, b, 400, 376, '#6e453a', 0, .14, 'brick').door(m[0], m[1], 400, 303, SILVER, 1)
    w.box(588, 612, 285, 172, '#432722', 0, .5).sign(420, 487, 283, 258, .12)

    # ---- 451: the shoe store, one tall cream board front with big blue letters under a dark blue cornice, cream shop windows below and a blue-framed doorway
    CREAM, NAVY, TRIM = '#a89880', '#2c3350', '#b7a894'
    w = Wall(451, 3, -64, 1405, .0242, -.0246); w.panel(-64, 473, 1405, 1190, CREAM).box(-64, 473, 1210, 1050, CREAM, -.3, .04).box(-64, 475, 1053, 1026, NAVY, -.3, .2).box(-64, 475, 1026, 1016, '#23283c', -.35, .45).box(-64, 475, 1209, 1196, NAVY, 0, .14).panel(473, 600, 1405, 1190, '#8f836f', 'siding')
    for k in range(7): w.box(-45 + k * 82, -39 + k * 82, 1046, 1028, '#7e3a34', .1, .4)
    w.box(473, 510, 1390, 1306, '#b0a48e', 0, .3).sign(-20, 398, 1180, 1072, .08)
    w.box(-64, 473, 1222, 1211, TRIM, 0, .1).panel(-55, 460, 1390, 1222, '#2a2522', 'plaster', .05)
    for a, b, n in ((-48, 20, 2), (82, 145, 2), (216, 285, 2), (290, 318, 1), (388, 460, 2)): w.win(a, b, 1355, 1224, n, 2, frame=TRIM, glass=PANE, o=.12).box(a, b, 1390, 1355, TRIM, 0, .16)
    w.win(27, 78, 1284, 1230, frame=TRIM, glass=PANE, o=.08).door(38, 74, 1385, 1288, '#6b4a30', 1).win(325, 382, 1254, 1230, frame=TRIM, glass=PANE, o=.08).door(328, 353, 1378, 1262, '#6f4a2c', 1).door(355, 380, 1378, 1262, '#6f4a2c', 1)
    for a in (147, 205): w.box(a, a + 10, 1388, 1220, NAVY, 0, .2)
    w.panel(157, 205, 1388, 1222, '#1b1918', 'plaster', .07).door(166, 196, 1385, 1262, '#2e2a28', 1)
    w = Wall(451, 2); w.panel(0, 29.2, 0, 4.9, '#9a8d77', 'siding').box(0, 29.2, 4.85, 8.4, '#9a8d77', -.3, .03, 'siding').box(0, 29.2, 8.35, 8.55, '#5a5550', -.35, .1)
    for x in (13.3, 16, 18.4): w.box(x, x + 1.15, 5.5, 7.7, NAVY, 0, .08).box(x + .14, x + 1.01, 5.65, 7.55, '#59636b', .05, .1)

    # ---- 484: a cream board framed in green and dark red over a thin green canopy on rods, antique shops behind glass, green piers
    CREAM, GREEN, RED = '#a3966f', '#3f6757', '#4f2522'
    w = Wall(484, 0, 520, 1431, .01805, -.0211); w.panel(520, 1373, 1431, 1105, GREEN).box(520, 1373, 1190, 1105, GREEN, -.3, .03).box(545, 1337, 1258, 1128, RED, 0, .05).box(552, 1318, 1200, 1136, CREAM, 0, .08).box(545, 1318, 1258, 1212, CREAM, 0, .08).box(520, 1373, 1108, 1100, '#2f3330', 0, .12)
    w.box(520, 1390, 1272, 1255, GREEN, 0, 1.1)
    for x in (540, 695, 865, 1020, 1185, 1345): w.bar(x, x + 45, 1216, 1256, '#3a3f3c', .05, .5)
    w.panel(562, 1332, 1408, 1272, '#28221f', 'plaster', .05)
    for a, b in ((562, 590), (612, 726), (803, 920), (993, 1072), (1150, 1262), (1300, 1328)): w.win(a, b, 1388, 1278, 2 if b - a > 100 else 1, frame=SILVER, glass=PANE, o=.1).box(a, b, 1408, 1388, '#4b2c26', 0, .12, 'brick')
    w.panel(922, 988, 1408, 1272, GREEN, o=.12).door(734, 780, 1400, 1300, SILVER, 1).door(842 + 22, 842 + 58, 1400, 1300, SILVER, 1).door(1094, 1142, 1400, 1300, SILVER, 1).box(932, 980, 1370, 1300, '#a08a5c', .1, .18).sign(936, 976, 1350, 1318, .2).sign(880, 1022, 1166, 1145, .14).sign(618, 720, 1300, 1284, .13)

    # ---- 345: the corner block of 1915, brown-grey plaster, seven sash windows over dark shops on First Street and eight bays of three down Laurel Street
    WALL, FRAME, BLACK, PALE = '#66605a', '#b0a895', '#26282b', '#958e7c'
    w = Wall(345, 0, -206, 1926, .0188, -.0197); w.panel(-206, 618, 1926, 1466, WALL).box(-206, 618, 1550, 1466, WALL, -.3, .035).box(-206, 618, 1472, 1462, '#4a4b4c', 0, .25).box(-206, 618, 1742, 1722, PALE, 0, .14).box(128, 282, 1526, 1480, '#b5ab95', 0, .06).box(140, 270, 1494, 1484, '#6b3a34', .05, .09).box(180, 230, 1520, 1503, '#6b3a34', .05, .09)
    for x in (-153, -53, 47, 168, 290, 390, 487): w.win(x, x + 75, 1673, 1580, 1, 2, frame=FRAME, glass='#6f7d79').box(x, x + 75, 1580, 1574, '#5a3330', 0, .07)
    w.box(-206, 618, 1772, 1742, BLACK, 0, .1).skirt(210, 640, 1790, 1750, BLACK, 1.3, 210, 640).panel(-190, 605, 1905, 1772, '#28231f', 'plaster', .05)
    for a, b in ((-170, -52), (78, 192), (228, 410)): w.win(a, b, 1890, 1780, 2 if b - a > 150 else 1, frame='#d6d4cc' if a == 78 else '#4a443c', glass=PANE, o=.1).box(a, b, 1926, 1890, '#8d8478', 0, .14, 'brick')
    w.door(-32, 20, 1905, 1795, '#4b2c26', 1).door(470, 545, 1912, 1782, SILVER, 1).ledge(412, 440, 1926, 1782, '#8a867c').ledge(565, 618, 1926, 1782, '#8a867c')
    w = Wall(345, 1, -489, 379, .0448, -.04355); w.panel(-489, 436, 379, 168, WALL).box(-489, 436, 195, 168, WALL, -.3, .035).box(-489, 436, 170, 166, '#4a4b4c', 0, .25).box(-489, 436, 272, 263, PALE, 0, .14)
    for k in range(8):
        g = 331 - 114.3 * k
        for a, b in ((45, 67), (72, 91)) if k == 4 else ((0, 21), (31, 57), (68, 89)): w.win(g + a, g + b, 246, 210, 1, 2, frame=FRAME, glass='#6f7d79')
        a, b = g - 8, g + 92
        if k == 4:      # the arched entrance to the rooms upstairs, under the building's name
            w.arch(-86, -32, 374, 318, PALE, '#28231f', 17, .08).door(-70, -48, 372, 326, '#33393b', 1); continue
        if k == 7: continue         # the corner shop goes round the corner
        w.panel(a, b, 372, 274, '#28231f', 'plaster', .05)
        if k == 1: w.box(a, b, 308, 275, '#8a6238', 0, .1, 'planks').box(a + 42, a + 58, 306, 278, '#24211f', .1, .5)
        else: w.win(a, b, 303, 275, 11, frame='#8f897c', glass='#454b4b', o=.09).box(a - 2, b + 2, 308, 303, PALE, 0, .16)
        shop = [(a + 26, b), (a, a + 74), (a, a + 62), (a + 26, b)][k % 4]; d = a + 5 if k % 4 in (0, 3) else a + 78 if k % 4 == 1 else a + 70
        w.win(*shop, 355, 309, 2, frame='#4a443c', glass=PANE, o=.1).box(*shop, 372, 355, '#c0bcb0' if k == 0 else '#5d564e', 0, .13, 'brick').door(d, d + 20, 371, 314, '#4a3a30' if k else '#3a2f29', 1)
        if k in (0, 1, 2, 3): w.sign(*((a + 30, b - 12) if k != 1 else (a + 6, a + 38)), 301 if k != 1 else 303, 289 if k != 1 else 284, .14)
    w.box(-88, -30, 199, 178, '#b5ab95', 0, .06).box(-80, -38, 187, 181, '#6b3a34', .05, .09).box(-68, -50, 197, 190, '#6b3a34', .05, .09)
    w.box(-489, -392, 300, 278, BLACK, 0, .1).skirt(-500, -392, 311, 300, BLACK, 1.3, -500, -392).ledge(-489, -472, 379, 311, '#8a867c').ledge(-410, -392, 379, 311, '#8a867c').win(-470, -412, 362, 311, 3, frame='#4a443c', glass=PANE, o=.1).box(-470, -412, 379, 362, '#8a867c', 0, .12).box(-440, -424, 298, 282, '#b9bab6', .1, .6)

    # ---- 498: the four-storey hotel of tan brick: a band of brick lozenges between stone pegs, a carved stone strip over the entrance, dark shops between grey piers; the west third is paler and plain
    BRICK, LIGHT, STONE, DUSK, PIER, IRON = '#7d634c', '#937860', '#ab9c84', '#2b2a2c', '#77706f', '#33292a'
    w = Wall(498, 7, 127, 1050, .03377, -.0327); P5 = 1016; P6 = 1267; END = 1510; w.panel(127, P5, 1050, 591, BRICK, 'brick').panel(P5, END, 1050, 591, LIGHT, 'brick').box(127, END, 598, 590, '#3a3534', 0, .22)
    w.box(127, P5, 602, 597, STONE, 0, .1).box(127, P5, 643, 638, STONE, 0, .07)
    for x in (127, 298, 472, 643, 828, P5 - 6): w.box(x, x + 7, 656, 596, STONE, 0, .2)
    for a, b in ((134, 298), (305, 472), (479, 520), (592, 643), (650, 828), (835, P5 - 6)):
        n = max(1, round((b - a) / 20)); t = (b - a) / n
        for k in range(n): w.bar(a + t * k, a + t * (k + .5), 635, 606, '#42322a', .1, .05).bar(a + t * (k + .5), a + t * (k + 1), 606, 635, '#42322a', .1, .05).bar(a + t * k, a + t * (k + .5), 606, 635, '#42322a', .1, .05).bar(a + t * (k + .5), a + t * (k + 1), 635, 606, '#42322a', .1, .05)
    for x in (P5 + 40, P5 + 126, P6 - 40, P6 + 47, P6 + 130, END - 25): w.box(x, x + 20, 668, 604, LIGHT, 0, .12, 'brick')
    cols = [160, 239, 327, 409, 667, 752, 848, 937, 1060, 1147, 1235, 1325, 1412]
    for x in cols:
        for lo, hi in ((695, 650), (777, 731), (858, 813)): w.win(x, x + 38, lo, hi, 1, 2, frame='#2c2a2b', glass='#7b8a90').box(x - 3, x + 41, lo + 4, lo, STONE if x < P5 else LIGHT, 0, .12)
    w.box(526, 588, 860, 628, STONE, 0, .1).box(516, 598, 862, 815, STONE, 0, .08).box(520, 594, 632, 622, STONE, 0, .16)
    for lo, hi in ((692, 646), (774, 730), (858, 814)): w.win(536, 575, lo, hi, 1, 2, frame='#2c2a2b', glass='#7b8a90', o=.14)
    for lo, hi in ((726, 698), (808, 781)): w.box(538, 573, lo, hi, '#8a7c66', .1, .13).bar(543, 568, lo - 3, hi + 3, '#c0b196', .07, .16).bar(543, 568, hi + 3, lo - 3, '#c0b196', .07, .16)
    w.box(127, END, 868, 860, IRON, 0, .22).box(127, END, 896, 868, PIER, 0, .1).box(127, END, 902, 895, IRON, 0, .16).panel(133, END - 6, 1036, 902, DUSK, 'plaster', .05)
    for x in (127, 296, 818, P5 - 4, P6 - 5, END - 12): w.box(x, x + 9, 1050, 862, PIER, 0, .24).box(x + 1, x + 8, 862, 842 if x < END - 20 else 858, PIER, 0, .2)
    for x in (462, 632): w.box(x, x + 16, 1050, 846, PIER, 0, .34).box(x + 3, x + 13, 846, 834, PIER, 0, .3)
    w.box(480, 630, 899, 864, '#87857f', .1, .24).box(518, 536, 899, 864, DUSK, .2, .26).box(536, 572, 899, 864, DUSK, .2, .26).box(572, 590, 899, 864, DUSK, .2, .26)
    for a, b, p, q in ((539, 554, 882, 867), (554, 569, 867, 882), (539, 554, 882, 897), (554, 569, 897, 882), (546, 554, 882, 874), (554, 562, 874, 882), (546, 554, 882, 890), (554, 562, 890, 882)): w.bar(a, b, p, q, '#a98a72', .07, .28)
    w.box(458, 652, 953, 945, '#2a1f1f', 0, 1.9)      # the canopy over the entrance
    for a, b, n in ((152, 288, 7), (310, 455, 8), (482, 630, 7), (652, 804, 8), (830, 1000, 8), (P5 + 25, P6 - 12, 9), (P6 + 14, END - 26, 9)): w.win(a, b, 938, 908, n, frame='#3d3b3c', glass='#4d585c', o=.09)
    for a, b, n in ((152, 200, 1), (240, 288, 1), (310, 352, 1), (412, 455, 1), (482, 508, 1), (592, 630, 1), (652, 742, 2), (764, 804, 1), (830, 905, 2), (932, 1000, 2), (P5 + 25, P5 + 100, 2), (P6 - 70, P6 - 12, 1), (P6 + 14, P6 + 80, 2), (P6 + 120, END - 26, 3)): w.win(a, b, 1018, 942, n, frame='#3d3b3c', glass=PANE, o=.1).box(a, b, 1034, 1018, IRON, 0, .13)
    for a, b in ((206, 236), (360, 382), (384, 406), (524, 552), (556, 584), (744, 762), (908, 930), (P5 + 118, P5 + 146), (P6 + 86, P6 + 114)): w.door(a, b, 1034, 950, '#2c2422', 1)
    w.sign(202, 236, 945, 930, .2).sign(660, 798, 944, 912, .13).sign(845, 985, 944, 912, .13).sign(P5 + 68, P5 + 108, 945, 918, .2).sign(P6 + 24, P6 + 76, 1008, 985, .14).box(536, 584, 942, 932, '#c9ccc8', .1, .14)

    # ---- 475: dark green-grey plaster; a rust-red board fascia under a black metal roof over the restaurant's windows, a smaller one over the shop beside the hotel
    GREY, RUST, ROOF, FOOT = '#575b51', '#5f2f24', '#23272a', '#4d2c22'
    w = Wall(475, 5, 18, 1555, .02425, -.02194); w.panel(18, 1090, 1555, 1312, GREY).box(18, 1090, 1316, 1306, '#5d605a', 0, .12).panel(18, 640, 1555, 1488, FOOT, 'brick', .05)
    w.box(18, 640, 1388, 1345, RUST, 0, 1).skirt(18, 645, 1346, 1330, ROOF, 1.1, 40, 640).panel(24, 634, 1488, 1388, '#28221f', 'plaster', .06)
    for a, b, n in ((24, 120, 2), (130, 312, 3), (322, 502, 1), (510, 632, 2)): w.win(a, b, 1482, 1390, n, frame='#4a443c', glass='#4b4640', o=.1)
    for a, b, q in ((132, 180, 1430), (190, 245, 1430), (255, 308, 1418), (512, 566, 1424), (574, 630, 1424)): w.box(a, b, q, 1393, '#a8a495', .1, .13)
    for a, b in ((328, 376), (496, 436)):
        for k in range(4): w.bar(*((a + k * 9, a + 9 + k * 10) if a < b else (a - 9 - k * 10, a - k * 9)), *((1470 - k * 20, 1396) if a < b else (1396, 1470 - k * 20)), '#aaa69a', .16, .14)
    w.door(388, 446, 1530, 1396, '#2d2320', 1).sign(396, 438, 1428, 1420, .2)
    w.box(850, 1046, 1385, 1354, '#383b34', 0, .05).box(822, 1070, 1430, 1398, RUST, 0, .95).skirt(818, 1074, 1399, 1386, ROOF, 1.05, 826, 1068).panel(822, 1046, 1532, 1430, '#28221f', 'plaster', .06).win(824, 882, 1488, 1432, frame='#4a443c', glass='#4b4640', o=.1).win(952, 1030, 1490, 1432, 2, frame='#4a443c', glass='#4b4640', o=.1).door(912, 948, 1530, 1434, '#2f2926', 1).box(822, 905, 1555, 1490, FOOT, 0, .1, 'brick').box(952, 1040, 1555, 1490, FOOT, 0, .1, 'brick')

    # ---- 355: an empty shop, three courses of old dark brick over a black ledge and sand-grey plaster with two long windows papered up inside
    SAND, OLD = '#979083', '#573733'
    w = Wall(355, 0, 475, 1875, .0321, -.0321); w.panel(475, 945, 1875, 1736, SAND).box(475, 938, 1738, 1672, OLD, -.3, .04, 'brick').box(475, 945, 1672, 1667, '#2e2a29', -.35, .14).box(475, 938, 1694, 1690, '#38221f', 0, .1).box(475, 938, 1717, 1713, '#38221f', 0, .1).box(938, 945, 1738, 1670, '#b5ad9c', -.3, .08).box(475, 945, 1748, 1737, '#1f1f20', 0, .55)
    w.win(496, 658, 1840, 1767, 4, frame='#26282a', glass='#6d7269', o=.08).box(498, 656, 1782, 1768, '#1f2122', .06, .12).door(548, 574, 1850, 1786, '#4f4a43', 1).door(576, 602, 1850, 1786, '#4f4a43', 1).win(683, 919, 1843, 1768, 6, frame='#26282a', glass='#9b9c90', o=.08).box(686, 916, 1788, 1771, '#26282a', .06, .12).box(690, 915, 1775, 1773, '#d6d2a8', .1, .14)

    # ---- 388: tall ribbed metal over the same black ledge, a door and a long dark shop window below
    RIB = '#918b80'
    w = Wall(388, 1, 490, 1366, .0367, -.0382); w.panel(490, 945, 1366, 1258, SAND).box(490, 942, 1262, 1129, RIB, -.3, .05, 'stucco').box(490, 945, 1130, 1125, '#2b2b2c', -.35, .16).box(490, 945, 1267, 1257, '#1f1f20', 0, .55)
    for k in range(38): w.box(493 + k * 11.9, 495 + k * 11.9, 1256, 1131, '#7a756b', 0, .09)
    w.panel(498, 542, 1352, 1276, '#24211f', 'plaster', .05).door(506, 532, 1350, 1282, '#2d2826', 1).win(557, 894, 1342, 1268, 6, frame='#26282a', glass=PANE, o=.08).box(560, 892, 1281, 1270, '#7d5a3c', .06, .11).box(781, 803, 1339, 1296, '#4f8fc0', .06, .12).box(806, 824, 1339, 1313, '#5fa9ac', .06, .12)

    # ---- 395: the restaurant under one long black awning with a grey slope, dark red doors and sills, dark green posts
    RED, POST, AWN, SLOPE = '#6d1f25', '#20352c', '#1c1d1f', '#4a4c4d'
    w = Wall(395, 0, 427, 1403, .0232, -.0223); w.panel(427, 1056, 1403, 1206, POST).box(427, 1056, 1279, 1252, AWN, 0, 1.25).skirt(427, 1056, 1254, 1184, SLOPE, 1.25, 427, 1056).box(427, 1056, 1403, 1357, RED, 0, .08)
    for a, b, n in ((456, 572, 2), (628, 818, 3), (886, 966, 2), (984, 1034, 1)): w.win(a, b, 1357, 1284, n, frame=SILVER, glass='#3b2d28', o=.1)
    w.door(596, 624, 1390, 1284, RED, 1).door(852, 882, 1390, 1300, RED, 1).box(832, 848, 1345, 1300, '#a8aaa4', .02, .09).sign(690, 776, 1275, 1255, 1.27)

    # ---- 272: teal plaster with a painted line of rust-brown hills, brick along the top, yellow wooden doors either side of two shop windows
    TEAL, CLAY, OCHRE = '#4c7577', '#8a5a48', '#8f6a32'
    w = Wall(272, 0, 386, 885, .0234, -.0231); w.panel(386, 676, 885, 700, TEAL).box(386, 676, 703, 660, '#5b362e', -.3, .05, 'brick').box(386, 676, 687, 682, '#3d2823', 0, .12)
    pts = [(396, 728), (415, 724), (430, 716), (448, 722), (470, 730), (600, 730), (628, 722), (640, 717), (655, 724), (672, 728)]
    for (a, p), (b, q) in zip(pts, pts[1:]): w.panel(a, b, 737, (p + q) / 2, CLAY, o=.05)
    w.panel(402, 660, 862, 757, '#3f2a25', 'brick', .06).door(411, 442, 860, 790, OCHRE).door(623, 652, 864, 796, OCHRE, 1).win(460, 531, 845, 767, 3, 2, frame='#3a2b27', glass=PANE, o=.11).win(545, 611, 845, 767, 3, 2, frame='#3a2b27', glass=PANE, o=.11).box(458, 614, 866, 845, '#5b362e', 0, .16, 'brick')
    w.box(489, 585, 741, 717, '#1c1b1d', 0, .14).box(495, 545, 733, 724, '#c7c4b8', .1, .17).box(549, 583, 737, 720, '#b9c3c0', .1, .17).skirt(537, 539, 754, 742, '#1c1b1d', .1, 522, 554)

    # ---- 392: two storeys of brown brick with a pale blue cornice of small arches, two wide upper windows over blue boards, narrow windows and doors under blue awnings
    BRICK, SKY, BLUE = '#5d4039', '#7f9fb2', '#33527a'
    w = Wall(392, 0, 676, 885, .03, -.02425); w.panel(676, 965, 885, 524, BRICK, 'brick').box(676, 965, 562, 552, SKY, 0, .22).box(676, 965, 594, 560, SKY, 0, .12).box(676, 965, 552, 545, '#a9bfca', 0, .4).box(676, 965, 545, 532, '#4c342f', -.25, .1, 'brick').box(795, 845, 532, 522, '#4c342f', -.25, .12, 'brick')
    for k in range(8): w.arch(684 + k * 34.5, 706 + k * 34.5, 593, 569, '#a9bfca', '#55707f', 10, .15)
    for a, b in ((704, 802), (831, 928)): w.win(a, b, 690, 616, 2, frame='#a49c90', glass='#8b9897', o=.08).box(a - 3, b + 3, 695, 690, '#8f867a', 0, .14)
    w.box(676, 965, 702, 696, '#4a332d', 0, .12, 'brick').box(704, 804, 758, 709, SKY, 0, .06).box(831, 934, 758, 709, SKY, 0, .06)
    for a, b in ((703, 742), (898, 946)): w.panel(a + 2, b - 2, 870, 785, '#1f1b1a', 'plaster', .05).door(a + 7, b - 8, 868, 792, '#2b2522', 1).skirt(a, b, 787, 760, BLUE, .8, a, b)
    for a, b in ((745, 762), (779, 797), (831, 848), (857, 882)): w.win(a, b, 834, 765, frame='#3a2b27', glass=PANE, o=.08)
    for x in (676, 764, 805, 884, 950): w.box(x, x + 14, 885, 703, BRICK, 0, .12, 'brick')
    w.box(676, 965, 885, 836, '#543a33', 0, .1, 'brick').box(822, 836, 768, 742, '#2f6047', .1, .16).sign(820, 838, 764, 746, .5)

    # ---- 356: dark green and purple, orange boards in a cream band along the top, orange lozenges and pegs, a striped awning over stone-footed windows
    DARKG, PURPLE, ORANGE, BONE = '#22382f', '#3a2a37', '#8c4230', '#8d8072'
    w = Wall(356, 3, -278, 690, .01764, -.0194); w.panel(-278, 272, 690, 290, DARKG).box(-278, 272, 262, 176, BONE, 0, .06).box(-278, 272, 176, 163, '#23302b', 0, .22).box(-278, 272, 292, 260, PURPLE, 0, .14).box(-262, 262, 284, 268, BONE, .1, .16).box(-278, -262, 690, 160, PURPLE, 0, .2)
    for a, b in ((-230, -59), (-30, 141), (170, 237)): w.box(a, b, 250, 192, ORANGE, 0, .1)
    for x in (-241, -42, 154, 249):
        w.box(x - 10, x + 10, 341, 326, ORANGE, 0, .2).box(x - 6, x + 6, 326, 320, ORANGE, 0, .14)
        for a, b, p, q in ((-11, 0, 276, 269), (0, 11, 269, 276), (-11, 0, 276, 283), (0, 11, 283, 276)): w.bar(x + a, x + b, p, q, ORANGE, .1, .18)
    for a, b, n in ((-223, -73, 3), (-24, 141, 3), (190, 236, 1)): w.box(a - 8, b + 8, 334, 326, '#1a2b25', 0, .16).win(a, b, 418, 333, n, frame='#2b2430', glass='#6f7676')
    w.skirt(-250, 266, 521, 424, '#1f302a', 1.25, -250, 266)
    for k in range(7):
        x = -238 + k * 77
        for a, b, c in ((0, 20, ORANGE), (24, 33, '#4a3140'), (38, 56, ORANGE)):
            if x + b < 266: w.skirt(x + a, x + b, 520, 425.5, c, 1.28, x + a, x + b)
    w.box(-250, 266, 534, 520, '#1b2a25', 1.2, 1.25).panel(-255, 262, 690, 522, '#1d211f', 'plaster', .05)
    for a, b, n in ((-216, -60, 3), (-52, 0, 1), (84, 146, 1)): w.win(a, b, 606, 524, n, frame='#1a2b25', glass=PANE, o=.1).box(a - 6, b + 6, 690, 606, '#5a5b5a', 0, .16, 'brick')
    w.door(18, 66, 676, 545, '#2b2f2c', 1).door(188, 236, 676, 545, '#2b2f2c', 1).box(110, 140, 602, 575, '#6a5aa0', .1, .14).sign(-180, -96, 590, 530, .14).sign(90, 142, 566, 548, .14)

    # ---- 294: olive plaster, nine paired windows in ochre frames, teal bands and a long teal canopy hung on rods, raised in the middle; shops between piers of grey stone
    OLIVE, TEAL, OCHRE, LIME, ROCK = '#5c5e54', '#285f6b', '#8f6424', '#74745a', '#5f5f5a'
    w = Wall(294, 3, 272, 690, .0166, -.0187); w.panel(272, 1580, 690, 178, OLIVE).box(272, 1580, 262, 178, OLIVE, -.3, .035).box(272, 1580, 222, 214, LIME, 0, .08).box(272, 1580, 246, 228, TEAL, 0, .4).box(272, 1580, 228, 224, '#2b2f30', 0, .44).box(272, 1580, 182, 170, TEAL, 0, .16).box(722, 1132, 200, 148, OLIVE, -.3, .05).box(740, 1112, 200, 160, TEAL, 0, .1).box(722, 1132, 150, 141, TEAL, -.3, .18)
    w.box(272, 1580, 478, 470, LIME, 0, .1)
    for g in (318, 738, 1158):
        w.box(g - 4, g + 376, 284, 267, TEAL, 0, .08).box(g, g + 372, 466, 446, LIME, 0, .07)
        for k in (0, 131.5, 263): w.win(g + k, g + k + 109, 412, 303, 2, frame=OCHRE, glass='#4c5353', o=.12).box(g + k + 6, g + k + 103, 442, 420, '#5d5f52', 0, .05)
    for x in (274, 695, 1115, 1537):
        w.box(x, x + 41, 474, 290, '#66685d', 0, .16)
        for a, b, p, q in ((8, 20, 274, 266), (20, 32, 266, 274), (8, 20, 274, 282), (20, 32, 282, 274)): w.bar(x + a, x + b, p, q, OCHRE, .12, .14)
        w.bar(x + 20, x + 58, 392, 470, '#2c2e2f', .07, .7)
    w.box(262, 1582, 502, 479, TEAL, 0, 1.4).panel(322, 1530, 680, 504, '#25211f', 'plaster', .04)
    for a, b in ((272, 319), (689, 739), (1107, 1157), (1527, 1580)): w.ledge(a, b, 690, 504, ROCK)
    w.win(325, 457, 660, 508, frame=SILVER, glass=PANE, o=.09).door(496, 554, 676, 524, SILVER, 1).win(568, 689, 660, 508, frame=SILVER, glass=PANE, o=.09)
    for a, b, n in ((742, 862, 1), (866, 968, 1), (972, 1100, 2)): w.win(a, b, 638, 508, n, frame='#6f7371', glass=PANE, o=.09)
    w.ledge(742, 1100, 690, 640, ROCK).box(868, 952, 580, 530, '#8f8a36', .08, .13).win(1169, 1219, 662, 508, frame=SILVER, glass=PANE, o=.09).door(1262, 1350, 676, 524, SILVER, 1).win(1365, 1520, 660, 508, frame=SILVER, glass=PANE, o=.09).box(1368, 1505, 606, 556, '#b3b3a4', .08, .14)
    w.sign(345, 440, 556, 520, .12).sign(1385, 1490, 598, 564, .16)


def between():
    """The shops between those of corner() and laurel(). Again x and h are picture dots."""
    PANE, SILVER = '#33393b', '#9da09c'
    # ---- 274: brown brick under a red cap, a wide brown board over the dark windows of two restaurants, a black railing in front
    BRICK, CAP, BOARD, IRON = '#7b6d5e', '#8c3a42', '#614b3f', '#1f1f20'
    w = Wall(274, 4, 417, 386, .02794, -.0285); w.panel(417, 986, 386, 175, BRICK, 'brick').box(417, 986, 215, 168, BRICK, -.3, .035, 'brick').box(417, 986, 173, 163, CAP, -.35, .14).box(417, 986, 192, 189, '#4b423a', 0, .07)
    w.box(436, 625, 298, 246, BOARD, 0, .08).box(646, 968, 298, 246, BOARD, 0, .08).panel(436, 625, 378, 298, '#241f1d', 'plaster', .05).panel(646, 968, 378, 298, '#241f1d', 'plaster', .05).win(442, 620, 362, 300, 3, 2, frame='#2b2725', glass=PANE, o=.09).win(650, 755, 362, 300, 2, 2, frame='#2b2725', glass=PANE, o=.09).win(845, 964, 362, 300, 2, 2, frame='#2b2725', glass=PANE, o=.09)
    w.box(808, 836, 380, 300, '#a7a3a6', .04, .12).door(770, 805, 380, 312, '#40261f', 1).box(758, 768, 380, 298, '#5b3a35', 0, .12).sign(442, 620, 283, 260, .1).sign(712, 890, 283, 256, .1).box(636, 646, 272, 242, '#6d3a38', .1, .7)
    for x in (478, 512, 545, 692): w.box(x, x + 10, 290, 281, '#1b1b1c', .08, .3)
    w.rail(444, 745, 392, 356, IRON, 1.6)

    # ---- 276: the corner eatery, dark olive above with red windows, old brown boards below, cream trim; down Laurel Street blind windows over cream and brown stripes
    OLIVE, WOOD, BONE, RED = '#696b62', '#59403a', '#c6c1b1', '#96404a'
    w = Wall(276, 3, -160, 386, .02794, -.0262); w.panel(-160, 417, 386, 198, OLIVE).box(-160, 417, 70, 52, OLIVE, -.3, .035).panel(-160, 417, 386, 205, WOOD, 'planks', .04).panel(-160, 417, 195, 60, OLIVE, o=.035).box(-160, 417, 60, 47, '#4a2e30', -.35, .3).box(-160, 417, 206, 194, BONE, 0, .16)
    for a, b in ((-55, 55), (95, 205), (255, 370)): w.win(a, b, 191, 128, 3, 2, frame=RED, glass='#5e676a', o=.08)
    w.win(-30, 68, 353, 286, 3, frame='#c9c4b4', glass=PANE, o=.09).win(108, 186, 336, 286, 2, frame='#5a4a40', glass=PANE, o=.08).win(260, 392, 360, 291, 3, frame='#c9c4b4', glass=PANE, o=.1).box(256, 396, 386, 360, BONE, 0, .12).box(256, 262, 386, 286, BONE, 0, .12).door(222, 250, 380, 290, '#c2bdad', 1)
    w.ledge(-160, -140, 386, 206, '#b7b3a8').door(-125, -90, 383, 290, '#33241f', 1).box(118, 172, 256, 236, '#5b6a3b', .1, .22).sign(116, 174, 262, 230, .24)
    OLIVE, BONE = '#54564e', '#a39e8f'      # this side has the sun
    w = Wall(276, 2, -214, 347, .053, -.0545); w.panel(-214, 290, 347, 188, OLIVE).box(-214, 290, 205, 190, OLIVE, -.3, .035).box(-214, 290, 194, 186, '#4a2e30', -.35, .3).panel(-214, 290, 347, 262, BONE, o=.04).box(-214, 290, 264, 256, BONE, 0, .16)
    for k in range(12): x = -201 + k * 42.6; w.box(x, x + 16, 249, 224, '#3a3c37', 0, .05).box(x - 1, x + 17, 252, 249, '#5d6057', 0, .12)
    for x in (50, 79, 133, 175, 214): w.panel(x, x + 13, 345, 264, WOOD, 'planks', .07)
    w.panel(228, 278, 345, 264, WOOD, 'planks', .07).ledge(278, 290, 347, 264, '#b7b3a8').box(-200, -60, 280, 264, '#aaa698', 0, 1.2).panel(-196, -64, 344, 282, '#2d2826', 'plaster', .06).win(-190, -130, 334, 288, 3, frame='#8d897c', glass=PANE, o=.09).door(-122, -106, 343, 290, '#b9b4a6', 1).win(-100, -68, 334, 288, 2, frame='#8d897c', glass=PANE, o=.09).door(10, 26, 344, 292, '#4a372f')
    w.sign(-186, -138, 277, 267, 1.22).sign(-124, -72, 277, 267, 1.22).sign(238, 274, 285, 268, .1).rail(120, 228, 347, 327, '#1f1f20', 1.5)

    # ---- 322: dark brown brick under a stone cornice, paired black windows, a cream band of diamonds, then an art shop in white stone and teal beside a brown-boarded one
    BRICK, BONE, DIAMOND, TEAL, BOARD = '#493a38', '#9b978b', '#3a3f43', '#3b6b6b', '#4b3c34'
    w = Wall(322, 3, 557, 1350, .0492, -.0514); w.panel(557, 880, 1350, 1166, BRICK, 'brick').box(557, 880, 1180, 1166, BRICK, -.3, .035, 'brick').box(557, 880, 1170, 1164, '#77706a', -.35, .12).box(562, 878, 1198, 1186, BONE, 0, .35).box(562, 878, 1207, 1204, BONE, 0, .16)
    for a in (580, 610, 653, 686, 730, 762, 806, 838): w.win(a, a + 21, 1246, 1210, 1, 2, frame='#24272a', glass='#6b7679')
    w.box(557, 880, 1271, 1248, BONE, 0, .07).box(557, 880, 1251, 1246, BONE, 0, .3)
    for k in range(9): w.box(562 + k * 38.5, 570 + k * 38.5, 1255, 1251, BONE, 0, .26)
    for k in range(24):
        x = 563 + k * 13.4
        for a, b, p, q in ((-2.4, 0, 1262, 1259.6), (0, 2.4, 1259.6, 1262), (-2.4, 0, 1262, 1264.4), (0, 2.4, 1264.4, 1262)): w.bar(x + a, x + b, p, q, DIAMOND, .13, .1)
    w.ledge(557, 640, 1350, 1272, '#aeb0ad').win(574, 625, 1336, 1274, 2, frame='#8d9390', glass=PANE, o=.12).box(576, 624, 1288, 1275, '#9da097', .13, .15).box(625, 640, 1350, 1272, TEAL, 0, .16).panel(640, 680, 1348, 1272, '#2a3232', 'plaster', .06).win(642, 676, 1284, 1274, 2, frame=SILVER, glass=PANE, o=.09).door(652, 672, 1347, 1290, SILVER, 1).box(680, 696, 1350, 1272, TEAL, 0, .16)
    w.panel(696, 880, 1350, 1272, BOARD, 'planks', .05).panel(705, 735, 1348, 1280, '#1f1a18', 'plaster', .08).door(712, 728, 1347, 1290, '#3a2c26').win(750, 868, 1336, 1307, 4, frame='#8d8a82', glass=PANE, o=.12).box(750, 868, 1307, 1293, '#9b9484', .05, .1).sign(633, 668, 1289, 1280, .6).sign(766, 850, 1305, 1295, .13)

    # ---- 378 and 342: one black front for two buildings, a rust-brown board with the restaurant's name across both
    COAL, RUST = '#2b2b2b', '#3f2421'
    for i, a, b in ((378, -16, 249), (342, 249, 528)):
        w = Wall(i, 3, a, 888, .0272, -.0285); w.panel(a, b, 888, 690, COAL).box(a, b, 740, 655, COAL, -.3, .035).box(a, b, 662, 652, '#1d1d1e', -.35, .4).box(a, b, 673, 668, '#1d1d1e', 0, .26)
        for k in range(int((b - a) / 11)): w.box(a + 2 + k * 11, a + 7 + k * 11, 668, 662, '#232324', 0, .3)
        w.box(a + (40 if a < 0 else 0), b - (30 if a > 0 else 0), 727, 684, RUST, 0, .1).box(a, b, 742, 736, '#1d1d1e', 0, .16)
        if a < 0: w.box(-16, 22, 888, 668, COAL, 0, .16).win(28, 92, 769, 746, 2, frame='#1f1f20', glass='#59636a', o=.1).win(96, 155, 769, 746, 2, frame='#1f1f20', glass='#59636a', o=.1).win(28, 155, 842, 776, 3, frame='#1f1f20', glass=PANE, o=.1).box(24, 158, 888, 846, '#262627', 0, .14).panel(160, 200, 884, 746, '#141313', 'plaster', .05).door(166, 195, 882, 780, '#26211f', 1).box(205, 249, 888, 742, COAL, 0, .14)
        else: w.box(249, 266, 888, 742, COAL, 0, .14).panel(268, 332, 884, 746, '#1b1918', 'plaster', .05).win(282, 328, 783, 757, frame='#6a412c', glass=PANE, o=.09).door(281, 304, 880, 791, '#6d4227', 1).door(306, 329, 880, 791, '#6d4227', 1).win(340, 412, 768, 747, 2, frame='#1f1f20', glass='#59636a', o=.1).win(416, 490, 768, 747, 2, frame='#1f1f20', glass='#59636a', o=.1).win(340, 490, 838, 776, 3, frame='#1f1f20', glass=PANE, o=.1).box(336, 494, 888, 842, '#262627', 0, .14).box(500, 528, 888, 668, COAL, 0, .16).box(505, 518, 792, 758, '#8c8a85', .16, .3)
    w.sign(262, 450, 716, 696, .12)

    # ---- 318: the blue corner shop with a brown foot and brown diamonds, then along Oak Street a red-brown brick front with pink panels over the bistro's windows
    BLUE, FOOT, FRAME, ROSE, BRICK = '#30557a', '#5d4d46', '#6b4038', '#b08a8a', '#5f3a32'
    w = Wall(318, 2, 525, 888, .0272, -.0285); w.panel(525, 1084, 888, 720, BLUE, 'brick').box(525, 1084, 745, 660, BLUE, -.3, .17, 'brick').box(525, 1084, 662, 654, FRAME, -.35, .22).panel(525, 1084, 888, 850, FOOT, 'brick', .05)
    for a, b in ((545, 637), (677, 773)): w.win(a, b, 843, 800, 4, 2, frame=FRAME, glass=PANE, o=.06).box(a - 4, b + 4, 853, 845, '#8b8176', 0, .14)
    w.panel(803, 922, 880, 719, '#25292c', 'plaster', .05).win(807, 888, 797, 723, 3, 3, frame=SILVER, glass=PANE, o=.09).door(808, 836, 877, 803, SILVER, 1).door(838, 866, 877, 803, SILVER, 1).win(870, 888, 875, 803, frame=SILVER, glass=PANE, o=.09).box(955, 1040, 850, 712, FRAME, 0, .05).win(962, 1034, 843, 718, 2, 2, frame=FRAME, glass=PANE, o=.08)
    w.box(632, 705, 725, 680, '#8d8577', .3, .5).box(642, 694, 722, 690, '#a14b2c', .5, .55).sign(778, 952, 700, 672, .22)
    w = Wall(318, 3, 35, 1902, .02345, -.0246); X = lambda x: 1062 + (x - 512) * 1.06; Z = lambda x: 1062 + (75 + x) * 1.06; Y = lambda y: 1902 - (396 - y) * 1.06; END = 1860
    w.panel(35, 1062, 1902, 1720, BLUE, 'brick').box(35, 1062, 1732, 1650, BLUE, -.3, .17, 'brick').box(35, 1062, 1650, 1641, FRAME, -.35, .22).panel(35, 1062, 1902, 1846, FOOT, 'brick', .05).box(570, 650, 1641, 1630, FRAME, -.35, .1)
    for k in range(9):
        x = 48 + k * 124.3
        for a, b, p, q in ((-8, 0, 1695, 1687), (0, 8, 1687, 1695), (-8, 0, 1695, 1703), (0, 8, 1703, 1695)): w.bar(x + a, x + b, p, q, '#6b4038', .2, .2)
    for a in (202, 325, 447, 570): w.win(a, a + 55, 1836, 1742, 1, 2, frame=FRAME, glass='#6a6a5c', o=.07).box(a - 9, a + 64, 1844, 1836, FRAME, 0, .16)
    for a, c in ((733, '#1f7f86'), (892, '#9c4a2a')): w.box(a, a + 38, 1826, 1779, FRAME, 0, .06).box(a + 4, a + 34, 1822, 1802, c, .06, .08).box(a + 4, a + 34, 1802, 1783, '#a8842c' if c[1] == '1' else '#2f5b46', .06, .08).box(a - 4, a + 42, 1836, 1828, FRAME, 0, .14)
    w.box(178, 278, 1686, 1664, '#a5a298', .15, .23).sign(180, 276, 1684, 1666, .25)
    w.panel(1062, END, 1902, 1720, BRICK, 'brick').box(1062, END, 1730, Y(127), BRICK, -.3, .035, 'brick').box(1062, END, Y(128), Y(122), '#8b8f90', -.35, .1).box(X(790), Z(400), Y(126), Y(104), BRICK, -.3, .06, 'brick').box(X(788), Z(402), Y(104), Y(97), '#8b8f90', -.35, .14)
    for f in (lambda x: X(x), lambda x: Z(x) - 0):
        a0, b0 = (552, 790) if f(552) < X(700) else (405, 640); n = 5; t = (b0 - a0) / n
        w.box(f(a0), f(b0), Y(250), Y(132), '#5b2f2a', 0, .05)
        for k in range(n):
            for lo, hi in ((188, 134), (248, 200)): w.box(f(a0 + t * k + 3), f(a0 + t * (k + 1) - 3), Y(lo), Y(hi), ROSE, .05, .1)
        w.win(f(a0), f(b0), Y(345), Y(262), 4, frame='#26211f', glass=PANE, o=.08)
    w.box(X(835), Z(360), Y(213), Y(191), '#8b7f66', 0, .12).panel(X(835), Z(360), Y(384), Y(217), '#2a2220', 'plaster', .07).box(X(838), Z(358), Y(250), Y(232), ROSE, .07, .12).door(X(858), X(888), Y(366), Y(268), '#24211f', 1).door(X(892), X(918), Y(366), Y(268), '#24211f', 1).box(X(835), Z(360), 1902, Y(368), '#6a6258', 0, .5)
    w.box(X(812), X(852), Y(212), Y(130), '#b7b4a8', .5, .62).box(X(853), X(870), Y(204), Y(140), '#2a2a3c', .5, .62).sign(X(814), X(850), Y(190), Y(150), .64)
    for a, b in ((X(520), X(915)), (Z(345), Z(642))):
        for h in (345, 360, 375): w.box(a, b, Y(h + 5), Y(h - 4), '#7d5a35', 1.55, 1.6, 'planks')
        for k in range(6): x = a + (b - a) * k / 5; w.box(min(x, b - 5), min(x, b - 5) + 5, Y(392), Y(338), '#7d5a35', 1.52, 1.62, 'planks')
    w.sign(Z(420), Z(520), Y(282), Y(268), .12)

    # ---- 256: rough grey-brown pebbled plaster over one long bright blue awning, the shop's glass set back on both sides of a deep doorway
    ROUGH, AWN, FOOT = '#646160', '#2a5fa8', '#8f8b82'
    w = Wall(256, 3, 525, 1412, .0212, -.0230); w.panel(525, 1293, 1412, 1062, ROUGH, 'concrete').box(525, 1293, 1110, 1062, ROUGH, -.3, .035, 'concrete').box(525, 1293, 1062, 1053, '#3a3735', -.35, .12)
    w.skirt(540, 1283, 1221, 1155, AWN, 1.4, 540, 1283).box(540, 1283, 1237, 1220, '#24528f', 1.33, 1.4).panel(540, 1262, 1405, 1238, '#241f1d', 'plaster', .04).win(546, 798, 1368, 1240, 2, frame='#6f7371', glass=PANE, o=.12).box(546, 800, 1412, 1370, FOOT, 0, .2).win(928, 1258, 1394, 1240, 5, frame='#8d918f', glass=PANE, o=.12).box(928, 1258, 1412, 1396, FOOT, 0, .16).door(838, 888, 1404, 1258, SILVER, 1)
    for k in range(6): w.box(1273, 1283, 1350 - k * 11, 1339 - k * 11, ('#a8323a', '#d8d6cf', '#2f4f9c')[k % 3], .08, .2)
    w.box(872, 916, 1112, 1098, '#c4c2ba', .03, .08).sign(812, 958, 1235, 1222, 1.42).sign(1010, 1060, 1275, 1262, .15)

    # ---- 423: tan brick with a stepped, curved top, a line of brick lozenges, and four shop openings: blue boards, black glass, purple, and the pink-signed cafe
    TAN, NAVY, PLUM, PINK = '#a58768', '#335f94', '#4a3a55', '#cf9bbb'
    w = Wall(423, 0, 162, 1888, .0272, -.0280); w.panel(162, 703, 1888, 1720, TAN, 'brick').box(162, 703, 1730, 1668, TAN, -.3, .035, 'brick').box(318, 545, 1670, 1660, TAN, -.3, .035, 'brick')
    for a, b, p, q in ((162, 318, 1668, 1668), (318, 330, 1668, 1658), (330, 530, 1658, 1658), (530, 548, 1658, 1668), (548, 703, 1668, 1668)): w.bar(a, b, p, q, '#5a4c40', .2, .02)
    for k in range(20):
        x = 180 + k * 26
        for a, b, p, q in ((0, 8, 1698, 1691), (8, 16, 1691, 1698), (0, 8, 1698, 1705), (8, 16, 1705, 1698)): w.bar(x + a, x + b, p, q, '#5d4836', .08, .05)
    w.box(180, 306, 1736, 1728, '#6f5743', 0, .07, 'brick').box(338, 522, 1736, 1728, '#6f5743', 0, .07, 'brick').box(546, 678, 1736, 1728, '#6f5743', 0, .07, 'brick').box(318, 328, 1888, 1660, '#6f5743', 0, .1, 'brick')
    w.panel(184, 304, 1880, 1737, NAVY).win(186, 302, 1763, 1739, 6, frame='#24272a', glass='#4b5356', o=.06).win(206, 292, 1822, 1780, 2, frame='#24272a', glass=PANE, o=.08).panel(184, 304, 1880, 1832, '#23252a', 'brick', .05)
    w.panel(338, 446, 1880, 1737, '#23262a').win(340, 446, 1763, 1739, 6, frame='#24272a', glass='#4b5356', o=.06).door(364, 398, 1876, 1774, '#1c1d1f', 1).box(402, 446, 1840, 1765, NAVY, 0, .06).panel(456, 522, 1880, 1737, PLUM).win(468, 516, 1850, 1772, frame='#2a2530', glass=PANE, o=.08)
    w.panel(546, 678, 1880, 1737, '#2a2530').box(548, 677, 1768, 1737, PINK, 0, .12).win(576, 676, 1855, 1770, 4, 2, frame='#3a3440', glass=PANE, o=.09).door(550, 573, 1872, 1774, '#3a2f42', 1).sign(560, 666, 1764, 1741, .14)

    # ---- 443: cream boards over a long row of high panes in brown wood, purple corner posts, big letters over the cafe's pale blue-green front
    BONE, PURPLE, WOOD, AQUA = '#c4b792', '#5f4459', '#735240', '#6d8383'
    M = lambda x: -121 + (x - 703) * .938
    w = Wall(443, 0, -121, 1883, .0322, -.0295); w.panel(-121, 320, 1883, 1725, BONE).box(-121, 320, 1730, 1656, BONE, -.3, .035).box(-121, 320, 1658, 1648, '#6a5561', -.35, .3).box(-70, 270, 1650, 1642, '#7c7060', -.3, .2).box(-121, 320, 1680, 1674, '#8b8068', 0, .12).box(-121, 320, 1726, 1718, '#7c7060', 0, .12)
    for a in (-121, 297): w.box(a, a + 23, 1883, 1680, PURPLE, 0, .1)
    w.panel(-96, 296, 1876, 1728, '#29231f', 'plaster', .04)
    for k in range(6): w.win(-94 + k * 65, -34 + k * 65, 1762, 1730, frame=WOOD, glass='#66706f', o=.09)
    w.box(-96, 296, 1773, 1763, WOOD, 0, .1).box(-96, 60, 1883, 1850, AQUA, 0, .12).box(-96, -90, 1883, 1775, AQUA, 0, .12).box(M(765), M(772), 1883, 1775, AQUA, 0, .14).door(-86, -56, 1874, 1780, '#2b2f30', 1).win(M(774), 58, 1848, 1778, 4, 2, frame='#30383a', glass=PANE, o=.1)
    w.win(92, 164, 1862, 1788, 2, frame='#6a5a48', glass=PANE, o=.1).door(170, 197, 1872, 1782, WOOD, 1).win(218, 294, 1840, 1776, 3, frame='#6a5a48', glass='#77756b', o=.1).box(218, 294, 1883, 1842, '#54413a', 0, .12).box(92, 200, 1787, 1776, '#22252a', .08, .13).sign(M(733), M(885), 1772, 1738, .16)

    # ---- 416: brown brick under a red tile eave, five wide arched windows in red frames, a thin red canopy, a pale shop window and a dark garage door
    BRICK, TILE, BONE, RED, MORTAR = '#8d6f55', '#a3564a', '#c0b69f', '#a04a40', '#94775e'
    w = Wall(416, 3, 320, 1883, .0291, -.0277); w.panel(320, 915, 1883, 1640, BRICK, 'brick').box(320, 915, 1690, 1650, BRICK, -.3, .035, 'brick').skirt(348, 908, 1652, 1634, TILE, .7, 348, 908).box(348, 908, 1657, 1651, '#5e3029', 0, .7).box(320, 350, 1883, 1626, '#5c4738', -.3, .16, 'brick').box(880, 915, 1770, 1620, '#5c4738', -.3, .16, 'brick').box(345, 885, 1672, 1660, BONE, 0, .3)
    for a, b in ((343, 425), (452, 535), (560, 642), (677, 768), (793, 888)):
        w.arch(a, b, 1743, 1687, RED, '#5b6668', 14, .06)
        for k in range(1, 6): x = a + (b - a) * k / 6; w.bar(x, x + .1, 1741, 1694, RED if k in (2, 4) else '#8d8f8a', .06 if k in (2, 4) else .025, .1)
        for y in (1705, 1718, 1731): w.bar(a + 3, b - 3, y, y, '#8d8f8a', .025, .09)
        w.box(a - 3, b + 3, 1749, 1743, '#8b7d68', 0, .14)
    w.box(325, 900, 1766, 1757, BONE, 0, .2).box(296 + 24, 915, 1777, 1770, RED, 0, 1.5).panel(328, 608, 1878, 1780, '#2c2623', 'plaster', .04).box(348, 432, 1870, 1784, '#25272b', .04, .1).box(438, 470, 1883, 1780, MORTAR, 0, .12, 'brick').win(474, 524, 1845, 1786, 2, frame='#5a4a40', glass=PANE, o=.09).door(528, 552, 1872, 1788, SILVER, 1).door(555, 580, 1872, 1788, SILVER, 1)
    w.box(588, 915, 1883, 1778, MORTAR, 0, .03, 'brick').win(617, 882, 1866, 1784, 3, frame='#c2bfb2', glass=PANE, o=.09).box(612, 887, 1883, 1868, BONE, 0, .14).sign(478, 560, 1784, 1779, 1.52)

    # ---- 191: long and white: smooth above, blocks below, a grey ledge between, a strip of high windows, a dark glass entrance near the left end
    WHITE1, BLOCK, LEDGE = '#b9babb', '#a3a5a1', '#7d807f'
    w = Wall(191, 9, 328, 860, .0249, -.0205); w.panel(328, 1060, 860, 636, BLOCK, 'stucco').panel(510, 1060, 717, 640, WHITE1, o=.05).box(328, 512, 720, 638, BLOCK, -.3, .035, 'stucco').box(510, 1060, 716, 638, WHITE1, -.3, .06).box(328, 1060, 639, 633, '#6d7070', -.35, .1).box(497, 1060, 728, 716, LEDGE, 0, .9)
    for y in (752, 775, 798, 821, 844, 867): w.box(328, 510, y + 1, y, '#8e908c', 0, .045).box(700, 1060, y + 1, y, '#8e908c', 0, .045)
    w.panel(514, 696, 856, 730, '#23262a', 'plaster', .05).win(518, 612, 848, 733, 2, 2, frame='#2b2d2f', glass='#6f8090', o=.08).door(616, 650, 853, 744, '#2b2b2d', 1).win(654, 692, 848, 733, 1, 2, frame='#2b2d2f', glass='#6f8090', o=.08).box(464, 470, 768, 738, '#2c2e30', .02, .05)
    w.box(745, 1045, 766, 731, '#4a4c4d', 0, .04)
    for a in (752, 827, 900, 975): w.win(a, a + 66, 762, 733, 1, frame='#5a5d5e', glass='#8b9190', o=.07)
    w.sign(520, 640, 712, 690, .08)

    # ---- 247: teal painted brick with dark blue piers, zigzags and lozenges in the brick, white windows, a dining front behind a board fence and an open corner
    TEAL, NAVY, BONE, WOOD = '#15766e', '#1f4157', '#c9c5b6', '#6a4630'
    w = Wall(247, 2, 342, 505, .0209, -.0205); w.panel(342, 1075, 505, 145, TEAL, 'brick').box(342, 1075, 170, 98, TEAL, -.3, .035, 'brick').box(342, 1075, 99, 90, NAVY, -.35, .12).box(342, 1075, 145, 140, NAVY, 0, .06)
    for a, b in ((353, 380), (497, 523), (882, 915), (1040, 1066)): w.box(a, b, 290, 84, NAVY, -.3, .1, 'brick')
    for a, b in ((384, 494), (527, 878), (919, 1036)):
        n = round((b - a) / 28); t = (b - a) / n
        for k in range(n): w.bar(a + t * k, a + t * (k + .5), 136, 104, NAVY, .07, .06).bar(a + t * (k + .5), a + t * (k + 1), 104, 136, NAVY, .07, .06)
    for x in (439, 580, 709, 833, 978):
        for a, b, p, q in ((-11, -6, 177, 164), (-6, 6, 164, 164), (6, 11, 164, 177), (-11, -6, 177, 190), (-6, 6, 190, 190), (6, 11, 190, 177)): w.bar(x + a, x + b, p, q, NAVY, .06, .06)
        w.box(x - 3, x + 3, 181, 173, '#d9d7cd', .02, .08).win(x - 23, x + 25, 285, 218, 1, 2, frame=BONE, glass='#8a9391', o=.08).box(x - 26, x + 27, 216, 206, NAVY, 0, .08).box(x - 26, x + 27, 293, 286, NAVY, 0, .14)
    w.box(390, 432, 350, 340, NAVY, 0, .08).win(388, 436, 380, 354, 4, frame=BONE, glass=PANE, o=.08).box(388, 438, 402, 381, BONE, 0, .07).door(396, 436, 500, 398, WOOD, 1).box(460, 875, 351, 341, NAVY, 0, .12)
    w.panel(458, 872, 504, 352, '#2a2623', 'plaster', .05).win(460, 870, 381, 354, 22, frame=BONE, glass='#4b5150', o=.09).door(462, 498, 500, 392, WOOD, 1).win(503, 546, 472, 386, frame=BONE, glass=PANE, o=.1).win(549, 586, 472, 386, frame=BONE, glass=PANE, o=.1).win(594, 812, 472, 386, 3, frame=BONE, glass=PANE, o=.1).box(503, 812, 505, 474, TEAL, 0, .12).door(818, 862, 500, 410, WOOD, 1).win(818, 866, 407, 386, 2, frame=BONE, glass=PANE, o=.1)
    w.panel(907, 1035, 504, 352, '#1d3b30', 'stucco', .05).box(880, 906, 505, 352, TEAL, 0, .1, 'brick').box(1036, 1075, 505, 300, TEAL, 0, .1, 'brick').win(925, 1020, 480, 390, 3, frame='#2b4a3c', glass='#3f5a4a', o=.08)
    w.box(582, 1050, 505, 440, '#5b4a3a', 1.7, 1.78, 'planks').sign(638, 795, 343, 300, .14).box(716, 748, 345, 296, '#a33a47', .1, .13)

    # ---- 354: the grey bank: concrete posts from ground to roof, smooth panels above a ribbed band, tall dark glass with posters behind
    GREY, POST, BAND, RIB = '#5b6063', '#4c5053', '#3e4245', '#2f3336'
    w = Wall(354, 0, -225, 1382, .0294, -.0310); w.panel(-225, 238, 1382, 1160, GREY).box(-225, 238, 1185, 1160, GREY, -.3, .035).box(-225, 238, 1161, 1153, '#2c2b2a', -.35, .2).box(-225, 238, 1222, 1194, BAND, 0, .08).panel(-225, 238, 1378, 1222, '#26282a', 'plaster', .05)
    for k in range(77): w.box(-223 + k * 6, -221 + k * 6, 1221, 1195, RIB, .06, .11)
    cols = [-225, -178, -78, 22, 122, 224]
    for a, b in zip(cols, cols[1:]): w.win(a + 12, b, 1368, 1226, 1 if b - a < 60 else 2, 2, frame='#2f3132', glass='#4a5459', o=.08)
    for x in cols: w.box(x, x + 14, 1382, 1156, POST, -.05, .38)
    w.box(42, 106, 1342, 1308, '#2b5a86', .1, .13).box(46, 102, 1326, 1312, '#8fa9b8', .13, .14).box(144, 206, 1350, 1286, '#22323f', .1, .13).box(150, 190, 1300, 1293, '#a9b0b3', .13, .14)
    for k in range(3): w.box(150 + k * 14, 160 + k * 14, 1318 + k * 8, 1306 + k * 8, '#7f95a0', .13, .14)
    w.door(-66, -38, 1376, 1290, '#3a3c3d', 1).door(-34, -6, 1376, 1290, '#3a3c3d', 1)

    # ---- 420: the low link beside the bank: a ribbed band, a flat canopy with lamps, brown boards and a dark door
    BROWN = '#292527'
    w = Wall(420, 5, 238, 1382, .0294, -.0310); w.panel(238, 507, 1382, 1232, GREY).box(238, 507, 1262, 1234, BAND, -.3, .05).box(238, 507, 1236, 1230, '#2c2b2a', -.35, .12)
    for k in range(44): w.box(240 + k * 6, 242 + k * 6, 1261, 1237, RIB, .05, .09)
    w.box(238, 507, 1272, 1262, '#57544f', 0, 1.7).panel(262, 498, 1376, 1274, BROWN, 'planks', .04).win(266, 385, 1308, 1288, 3, frame='#4a4642', glass=PANE, o=.08).win(436, 496, 1308, 1288, 2, frame='#4a4642', glass=PANE, o=.08).door(390, 430, 1376, 1288, '#2b2827', 1).box(238, 262, 1382, 1272, POST, 0, .2).box(262, 386, 1382, 1360, '#7d7a72', 0, .1).box(434, 507, 1382, 1360, '#7d7a72', 0, .1)

    # ---- 440: the white auto parts shop: red, yellow and black stripes along the top, a wide black-framed window, the door set back at the open corner
    WHITE1, RED, GOLD, BLACK = '#b3b5bd', '#96283a', '#b5882c', '#1e1f20'
    w = Wall(440, 0, 97, 420, .01873, -.0205); w.panel(97, 775, 420, 200, WHITE1).box(97, 775, 215, 172, WHITE1, -.3, .035).box(97, 775, 181, 169, RED, -.35, .1).box(97, 775, 184, 181, GOLD, 0, .1).box(97, 775, 190, 184, BLACK, 0, .1).box(97, 775, 169, 166, '#8d3a30', -.35, .14)
    w.panel(105, 638, 382, 261, '#1c1d1e', 'plaster', .05).box(97, 105, 420, 261, BLACK, 0, .1).win(224, 634, 298, 264, 6, frame=BLACK, glass='#4b5254', o=.1).win(224, 634, 379, 302, 6, frame=BLACK, glass=PANE, o=.1).door(184, 217, 392, 312, '#7d807f', 1).win(184, 217, 308, 264, frame=BLACK, glass=PANE, o=.1).win(112, 172, 379, 264, 1, 2, frame=BLACK, glass=PANE, o=.08)
    for a, b in ((226, 294), (302, 370), (440, 506), (512, 568), (574, 632)): w.box(a, b, 377, 367, '#a9adb5', .115, .135).box(a + 8, a + 28, 375, 369, '#2f62a0', .135, .14)
    for k, c in enumerate(('#8a7048', '#7d6440', '#8d7550')): w.box(408 + k * 34, 438 + k * 34, 364, 330 - k % 2 * 14, c, .1, .115)
    w.box(352, 374, 258, 158, '#b5b4ac', .25, .4).sign(330, 396, 212, 180, .42).sign(470, 610, 232, 206, .06)


def blocks():
    """The brick bank, the market hall and the offices round the shops of between(). x and h are picture dots, except where a wall is given in metres."""
    PANE, SILVER = '#33393b', '#9da09c'
    # ---- 72: the old bank, brick between a tall stone doorway with two round columns; a lower wing of glass on its left; down Laurel Street a row of tall dark windows between brick piers
    BRICK, PIER, STONE = '#7a5f53', '#69503f', '#cbc5b6'
    w = Wall(72, 11, 135, 860, .03445, -.0352); w.panel(135, 611, 860, 660, BRICK, 'brick').box(135, 611, 670, 632, STONE, -.3, .06)
    for a, b in ((135, 182), (265, 302), (428, 465), (571, 611)): w.box(a, b, 848, 668, PIER, 0, .22, 'brick').box(a, b, 860, 846, STONE, 0, .28)
    w.box(135, 168, 670, 629, STONE, 0, .3).box(576, 611, 670, 629, STONE, 0, .3).box(141, 162, 663, 642, '#bdb6a6', .3, .33).box(582, 605, 663, 642, '#bdb6a6', .3, .33).box(135, 611, 638, 630, STONE, -.35, .34).box(264, 463, 668, 630, STONE, -.3, .3).box(294, 432, 672, 622, STONE, -.35, .42).box(303, 423, 664, 634, '#bdb6a6', .42, .44)
    w.panel(302, 428, 860, 668, STONE, o=.05).box(182, 265, 860, 846, STONE, 0, .1).box(465, 571, 860, 846, STONE, 0, .1).box(340, 400, 752, 748, '#b5ae9e', .05, .14).box(338, 402, 774, 768, '#b5ae9e', .05, .2)
    for a, b in ((305, 330), (404, 427)):
        w.box(a, b, 850, 680, STONE, .05, .5).box(a - 3, b + 3, 860, 848, STONE, 0, .56).box(a - 3, b + 3, 682, 672, STONE, .05, .56)
        for k in range(4): w.box(a + 3 + k * 5.4, a + 4.4 + k * 5.4, 846, 684, '#a49d8e', .5, .51)
    for k in range(6): w.box(343 + k * 9.6, 348 + k * 9.6, 765, 755, '#b0a898', .05, .09)
    w.win(342, 398, 746, 712, 3, 2, frame='#2b2e30', glass='#86949a', o=.09).box(346, 398, 860, 776, '#26292b', .05, .08).win(350, 395, 796, 778, 1, frame='#3a3d3f', glass=PANE, o=.12).door(352, 372, 859, 798, '#3a3d3f', 1).door(373, 393, 859, 798, '#3a3d3f', 1)
    w.win(195, 265, 761, 713, 3, 2, frame='#2b2e30', glass='#829196', o=.07).skirt(163, 264, 787, 774, '#6e7048', .9, 166, 261).box(193, 257, 850, 788, '#2f3436', .02, .08).box(197, 214, 842, 800, '#b9b7ae', .08, .09).box(222, 252, 835, 797, '#b98a3c', .08, .09).box(222, 252, 818, 806, '#3f7f94', .09, .1)
    w.win(474, 560, 757, 711, 3, 2, frame='#2b2e30', glass='#829196', o=.07).box(474, 560, 775, 757, '#2b2e30', 0, .08).win(474, 560, 829, 775, 3, 1, frame='#2b2e30', glass='#82837c', o=.07).box(466, 568, 837, 829, STONE, 0, .16).box(148, 156, 748, 735, '#3a3c3e', .22, .5).sign(306, 420, 660, 638, .46)
    w = Wall(72, 9, 204, 848, .042, -.0505); w.panel(204, 485, 848, 690, PIER, 'brick').box(204, 485, 717, 690, STONE, -.3, .1).box(204, 485, 692, 687, '#a9a292', -.35, .16).panel(266, 484, 842, 717, '#23282a', 'plaster', .05)
    for a, b in ((268, 312), (314, 352), (354, 397), (399, 440), (442, 482)): w.win(a, b, 776, 719, 1, 1, frame='#24282a', glass='#82959b', o=.08).win(a, b, 836, 791, 1, 1, frame='#24282a', glass='#82817a', o=.08)
    w.box(266, 484, 848, 838, STONE, 0, .14).door(217, 237, 846, 792, '#25282a').box(204, 218, 848, 717, PIER, 0, .14, 'brick')
    w = Wall(72, 0, 22, 331, .0912, -.1035); w.panel(22, 305, 331, 262, BRICK, 'brick').box(22, 305, 270, 259, STONE, -.3, .16).box(22, 305, 261, 258, '#b5ae9e', -.35, .24).box(22, 305, 331, 325, STONE, 0, .2)
    for a, b in ((22, 30), (69, 84), (107, 115), (140, 148), (173, 181), (208, 222), (238, 243), (296, 305)): w.box(a, b, 325, 270, PIER, 0, .2, 'brick')
    for a, b in ((33, 42), (46, 55), (59, 68), (86, 103), (118, 137), (150, 170), (184, 205), (246, 256)): w.win(a, b, 322, 284, 1, 2, frame='#25282a', glass='#3b4245', o=.06).box(a - 1, b + 1, 325, 322, STONE, 0, .14)
    w.win(226, 236, 295, 284, frame='#25282a', glass='#3b4245', o=.06).box(225, 238, 330, 305, '#bab5a8', 0, .12).door(226, 233, 330, 308, '#8d9088').box(258, 294, 325, 284, '#6b5044', 0, .06, 'brick')

    # ---- 21: two storeys of dark grey plaster with pale window frames, a pale band between the storeys and a cornice that steps down along Oak Street; brown gabled porches
    GREY, TRIM, SASH, PORCH = '#494a48', '#7d7d77', '#dcdcd6', '#553c32'
    def pane(w, a, b, lo, hi, n, peak=0):
        w.box(a - .17, b + .17, lo - .17, hi + .17, TRIM, 0, .06).win(a, b, lo, hi, n, frame=SASH, glass='#7d9095', o=.1)
        if peak: w.bar(a - .17, (a + b) / 2, hi + .2, hi + .36, TRIM, .2, .04).bar((a + b) / 2, b + .17, hi + .36, hi + .2, TRIM, .2, .04)
    K = .02866; X = lambda v: (v - 72) * K; Z = lambda v: X(976 + (v - 73) * 1.02)
    w = Wall(21, 1); w.panel(0, 42.1, 0, 10.6, GREY).box(0, 42.1, 10.2, 10.75, GREY, -.3, .035)
    for a, b, h in ((0, X(432), 10.75), (X(432), X(795), 10.36), (X(795), X(1170), 10.03), (X(1170), 42.1, 9.7)): w.box(a, b, h - .16, h, TRIM, -.35, .3).box(a, b, h - .42, h - .16, TRIM, 0, .16)
    w.box(0, 42.1, 4.32, 4.5, TRIM, 0, .14).box(0, 42.1, 4.5, 4.72, TRIM, 0, .07)
    for a, b, n in ((113, 147, 1), (174, 208, 1), (343, 376, 1), (405, 437, 1), (604, 732, 4), (872, 972, 3)): pane(w, X(a), X(b), 5.55, 7.6, n)
    for a, b, n in ((139, 235, 4), (273, 337, 3), (416, 481, 2), (514, 577, 2)): pane(w, Z(a), Z(b), 5.55, 7.6, n)
    for a, b, n in ((114, 205, 3), (342, 434, 3), (603, 729, 4), (871, 971, 3)): pane(w, X(a), X(b), .85, 2.9, n, 1)
    pane(w, Z(415), Z(479), .95, 3, 2, 1)
    a, b, m = Z(108), Z(340), Z(223); w.box(a, a + 1.35, 0, 4.0, PORCH, 0, 1.3).box(b - .8, b, 0, 4.0, PORCH, 0, 1.3).box(a, b, 3.0, 4.0, PORCH, 0, 1.3).bar(a - .1, m, 4.05, 4.75, PORCH, .3, 1.2).bar(m, b + .1, 4.75, 4.05, PORCH, .3, 1.2)
    for k in range(6): u = k / 6; w.box(a + (m - a) * u, b - (b - m) * u, 4 + .6 * u, 4 + .6 * (u + 1 / 6), '#a29d92', .9, 1.2)
    w.box(Z(153), Z(212), 0, 2.95, SASH, 0, .05).door(Z(156), Z(182), .05, 2.2, SASH, 1).win(Z(156), Z(182), 2.3, 2.9, frame=SASH, glass=PANE, o=.07).win(Z(185), Z(208), .3, 2.9, frame=SASH, glass=PANE, o=.07).win(Z(230), Z(311), 1.4, 2.9, 4, frame=SASH, glass='#7d9095', o=.07)
    S = lambda v: 9.07 * (math.tan(math.radians(48) + math.atan((v - 550) / 504)) - .690)
    w = Wall(21, 0); w.panel(0, 30.4, 0, 10.6, GREY).box(0, 30.4, 10.2, 10.75, GREY, -.3, .035).box(0, 30.4, 10.6, 10.75, TRIM, -.35, .3).box(0, 30.4, 10.33, 10.6, TRIM, 0, .16).box(0, 30.4, 4.32, 4.5, TRIM, 0, .14).box(0, 30.4, 4.5, 4.72, TRIM, 0, .07)
    for a, b, n in ((461, 539, 3), (558, 624, 3), (661, 704, 3), (742, 769, 3), (787, 813, 3)): pane(w, S(a), S(b), 5.55, 7.6, n)
    for a, b, n in ((479, 553, 3), (578, 612, 3)): pane(w, S(a), S(b), .85, 2.9, n, 1)
    for a, b in ((680, 718), (742, 794)):
        a, b = S(a), S(b); m = (a + b) / 2; w.panel(a, b, 0, 3, '#2a2725', 'plaster', .04).door(m - .5, m + .5, .05, 2.2, SASH, 1).box(a, a + .5, 0, 3.4, PORCH, 0, 1.2).box(b - .5, b, 0, 3.4, PORCH, 0, 1.2).box(a, b, 2.75, 3.4, PORCH, 0, 1.2).bar(a - .1, m, 3.4, 4, PORCH, .28, 1.1).bar(m, b + .1, 4, 3.4, PORCH, .28, 1.1)
        for k in range(4): u = k / 4; w.box(a + (m - a) * u, b - (b - m) * u, 3.4 + .5 * u, 3.4 + .5 * (u + .25), '#a29d92', .8, 1.05)
    w.sign(S(721), S(735), 2.4, 3.3, .12).box(S(642), S(655), 2.4, 2.95, '#2f5f7a', 0, .06).box(S(797), S(808), 2.4, 3, '#2f5f7a', 0, .06)

    # ---- 404 and 376: one dark shop with a black canopy hung on rods; left a roof terrace behind a wooden rail, right a second storey of dark boards
    BOARD, COAL, FRAME, CURTAIN = '#45483f', '#1d1f1e', '#1a1c1b', '#c9ccca'
    for i, a, b in ((404, 160, 462), (376, 462, 776)):
        w = Wall(i, 3, a, 396, .0252, -.0262); w.panel(a, b, 396, 180, BOARD, 'siding').panel(a, b, 396, 246, COAL, 'plaster', .04).box(a, b, 243, 231, COAL, 0, 1.6).box(a, b, 252, 243, COAL, 0, .2)
        if i == 404:
            w.box(160, 462, 187, 181, BOARD, -.35, .1).box(168, 462, 181, 177, '#8a6a48', -.3, -.22)
            for x in (168, 240, 312, 384, 456): w.box(x, x + 3, 187, 177, '#8a6a48', -.3, -.24)
            w.box(162, 170, 396, 252, COAL, 0, .16).panel(180, 224, 392, 258, '#262827', 'planks', .06).win(229, 321, 371, 258, 1, 1, frame=FRAME, glass=PANE, o=.08).win(327, 416, 371, 258, 1, 1, frame=FRAME, glass=PANE, o=.08).box(420, 462, 294, 256, FRAME, 0, .1).door(425, 461, 391, 298, '#6b4a30', 1).sign(238, 312, 281, 263, .1)
        else:
            w.box(462, 776, 205, 8, BOARD, -.3, .22, 'siding').box(454, 776, 20, 6, COAL, -.35, .35).box(462, 467, 187, 18, COAL, 0, .27).box(768, 776, 232, 18, COAL, 0, .27)
            for a1, b1 in ((488, 540), (610, 663), (664, 718)):
                w.box(a1, b1, 188, 88, FRAME, 0, .27).box(a1 + 6, b1 - 6, 153, 96, CURTAIN, .27, .28, 'panel').box(a1 + 6, b1 - 6, 178, 157, '#4b5658', .27, .28, 'panel').box(a1 + 5, b1 - 5, 157, 153, SILVER, .27, .3)
            w.win(473, 511, 391, 258, 1, 1, frame=FRAME, glass=PANE, o=.08)
            for a1, b1 in ((519, 594), (602, 677), (684, 757)): w.win(a1, b1, 288, 257, 1, 1, frame=FRAME, glass='#59605f', o=.08).win(a1, b1, 371, 292, 1, 1, frame=FRAME, glass=PANE, o=.08)
            for a1, b1 in ((523, 533), (581, 591), (606, 632), (643, 670), (688, 698), (740, 752)): w.box(a1, b1, 368, 294, CURTAIN, .08, .1)
            w.sign(536, 578, 285, 262, .1)
        for x in (172, 315, 455) if i == 404 else (604, 741): w.box(x - 6, x + 6, 205, 193, COAL, .03, .34).bar(x, x + 16, 199, 233, COAL, .03, .6)

    # ---- 320: the narrow burgundy shop of 1900: black eaves on brackets under a rounded name plate, two sash windows, a cream shop front
    WINE, CREAM, BLACK = '#5b2a35', '#bcb49e', '#1f1f20'
    w = Wall(320, 0, 36, 598, .0376, -.0385); w.panel(36, 238, 598, 510, CREAM).panel(36, 238, 512, 396, WINE, 'siding').box(40, 234, 510, 396, WINE, -.3, .035, 'siding').box(36, 40, 510, 396, CREAM, -.3, .06).box(234, 238, 510, 396, CREAM, -.3, .06).box(30, 244, 398, 386, BLACK, -.35, .55)
    for k in range(13): w.box(40 + k * 16, 45 + k * 16, 405, 397, CREAM, 0, .3)
    for a, b, p, q in ((93, 173, 386, 366), (98, 168, 366, 359), (110, 156, 359, 354)): w.box(a, b, p, q, BLACK, -.1, .3).box(a + 3, b - 3, p, q + 2, CREAM, .3, .33)
    w.box(110, 156, 372, 369, BLACK, .33, .34).box(104, 162, 380, 377, BLACK, .33, .34)
    for a, b in ((86, 112), (156, 182)): w.box(a - 4, b + 4, 472, 418, CREAM, 0, .08).box(a, b, 443, 422, '#7f8b8c', .08, .1, 'panel').box(a, b, 468, 445, '#4a5354', .08, .1, 'panel').box(a - 6, b + 6, 420, 416, CREAM, 0, .16)
    w.box(36, 238, 522, 510, BLACK, 0, .14)
    for k in range(12): w.box(42 + k * 16.4, 48 + k * 16.4, 519, 513, CREAM, .14, .2)
    w.win(46, 84, 577, 525, 1, frame=BLACK, glass='#5a4a48', o=.09).box(88, 121, 534, 523, BLACK, 0, .1).box(94, 115, 532, 525, CREAM, .1, .11).door(92, 116, 595, 537, BLACK, 1).win(130, 173, 577, 525, 1, frame=BLACK, glass=PANE, o=.09).win(182, 226, 577, 525, 1, frame=BLACK, glass=PANE, o=.09).box(140, 170, 545, 528, '#4f8a4a', .11, .12).box(205, 214, 575, 530, '#a9aeb0', .11, .12)
    for a, b in ((36, 45), (174, 181), (228, 238)): w.box(a, b, 598, 522, CREAM, 0, .16)
    w.sign(70, 200, 503, 477, .1)

    # ---- 343 and 380: the red market hall with three rounded posts along its top, and its long low side, under one yellow metal awning
    RED, GOLD, PALE, GLAZE = '#94452f', '#c08f3a', '#c9c8c2', '#8a9893'
    w = Wall(343, 2, 186, 394, .0334, -.0355); w.panel(186, 850, 394, 165, RED, 'stucco').box(186, 850, 240, 196, RED, -.3, .035, 'stucco').box(300, 700, 200, 180, RED, -.3, .035, 'stucco').box(190, 487, 246, 242, '#7c3a28', 0, .07).box(545, 770, 246, 242, '#7c3a28', 0, .07)
    for a, b, p, q in ((219, 487, 214, 182), (514, 803, 181, 194), (832, 850, 212, 212)): w.bar(a, b, p, q, PALE, .12, .08)
    for a, b, q in ((190, 219, 212), (487, 514, 174), (803, 832, 196)): w.box(a, b, 252, q, RED, -.3, .25, 'stucco').box(a + 3, b - 3, q, q - 6, RED, -.3, .25, 'stucco').box(a + 9, b - 9, q - 6, q - 9, RED, -.3, .25, 'stucco').box(a + 7, b - 7, 244, q + 4, '#7c3a28', .25, .28)
    w.skirt(186, 850, 292, 251, GOLD, 1.75, 186, 850).box(186, 850, 298, 291, PALE, 1.7, 1.85).sign(560, 760, 243, 220, .1)
    for a, b in ((213, 335), (352, 488), (679, 813)): w.win(a, b, 377, 305, 4, 2, frame='#25302b', glass=GLAZE, o=.08)
    w.panel(520, 642, 392, 300, '#2b2320', 'plaster', .04).win(530, 634, 316, 303, 4, frame='#25302b', glass=PANE, o=.08).win(530, 565, 388, 318, 1, frame='#25302b', glass=PANE, o=.08).door(568, 597, 391, 318, '#25302b', 1).door(599, 628, 391, 318, '#25302b', 1)
    for x in (345, 662, 845): w.box(x - 3, x, 394, 300, PALE, .05, .16).bar(x - 1, x + .1, 318, 296, PALE, .1, .9)
    w = Wall(380, 0, 345, 896, .0363, -.0365); w.panel(345, 975, 896, 725, RED, 'stucco').box(345, 975, 750, 728, RED, -.3, .035, 'stucco').box(345, 975, 729, 725, '#6a2a22', -.35, .1).skirt(345, 975, 788, 750, GOLD, 1.75, 345, 960).box(345, 975, 794, 787, PALE, 1.7, 1.85)
    for a, b in ((642, 787), (810, 936)): w.win(a, b, 873, 803, 4, 2, frame='#25302b', glass=GLAZE, o=.08).box(a - 3, b + 3, 878, 873, '#7c3a28', 0, .12)
    w.panel(576, 608, 894, 830, '#211c1a', 'plaster', .05).box(576, 608, 896, 890, '#c9b23a', 0, .2).box(350, 403, 892, 828, '#7a3a2a', 0, .06, 'planks').box(412, 428, 861, 852, PALE, 0, .05)
    for x in (470, 798): w.box(x - 3, x, 896, 796, PALE, .05, .16)
    w.box(945, 972, 810, 801, GOLD, 0, .05).sign(652, 776, 818, 805, .13).sign(816, 930, 818, 805, .13)

    # ---- 442: the brown seafood corner under a rim of tan tiles: two long black awnings, dark boards above them; round the corner the plain side with square windows, a roll-up door of glass and a railing
    CLAY, TILE, BLACK = '#665448', '#82765c', '#232425'
    w = Wall(442, 0, 218, 380, .0302, -.0318); w.panel(218, 768, 380, 160, CLAY).box(218, 768, 230, 156, CLAY, -.3, .035).box(218, 768, 161, 154, BLACK, -.35, .3).skirt(218, 768, 154, 134, TILE, .55, 224, 762)
    for a, b, p, q in ((281, 448, 197, 176), (542, 711, 196, 173)): w.box(a, b, p, q, '#7a6236', 0, .06).box(a + 2, b - 2, p - 2, q + 2, BLACK, .06, .08)
    for a, b in ((218, 499), (505, 768)): w.skirt(a, b, 264, 213, BLACK, 1.45, a + 6, b - 6).box(a, b, 273, 263, BLACK, 1.37, 1.45)
    w.sign(290, 412, 266, 246, 1.5).sign(580, 694, 264, 244, 1.5).win(252, 336, 346, 276, 3, frame=SILVER, glass=PANE, o=.08).door(368, 398, 372, 290, '#a5552c', 1).win(403, 486, 345, 275, 3, 1, frame=SILVER, glass=PANE, o=.08).win(368, 398, 288, 275, frame=SILVER, glass=PANE, o=.08)
    w.win(510, 592, 356, 268, 2, frame=SILVER, glass=PANE, o=.08).box(595, 645, 366, 268, SILVER, 0, .05).win(598, 642, 290, 270, 2, frame=SILVER, glass=PANE, o=.08).door(603, 640, 364, 293, SILVER, 1).win(660, 742, 352, 268, 2, frame=SILVER, glass=PANE, o=.08).box(754, 761, 338, 330, '#2f5f9a', 0, .05)
    CLAY = '#80675a'; w = Wall(442, 5, -93, 335, .0656, -.0665); w.panel(-93, 322, 335, 212, CLAY).box(-93, 322, 250, 212, CLAY, -.3, .035).box(-93, 250, 213, 210, '#3a3532', -.35, .16).box(258, 322, 215, 210, BLACK, -.3, .3).skirt(254, 322, 210, 204, TILE, .5, 256, 320)
    for a in (8, 56, 104): w.win(a, a + 33, 271, 248, frame=SILVER, glass='#6b7577', o=.08)
    w.panel(8, 42, 334, 293, SILVER, 'metal', .05).win(13, 41, 326, 299, 2, 3, frame='#c9cac6', glass=PANE, o=.08).win(57, 90, 325, 294, 1, 1, frame=SILVER, glass=PANE, o=.08).win(104, 138, 325, 294, 1, 1, frame=SILVER, glass=PANE, o=.08).win(155, 166, 320, 297, frame=SILVER, glass=PANE, o=.08)
    w.box(263, 305, 241, 232, BLACK, 0, .08).win(260, 309, 305, 274, 4, frame=SILVER, glass=PANE, o=.08).bar(257, 312, 256, 256, '#66493c', .08, .04)
    for h in (318, 325): w.box(-20, 150, h + 1, h, BLACK, 1.4, 1.46)
    for k in range(9): w.box(-20 + k * 20.8, -18.6 + k * 20.8, 335, 316, BLACK, 1.4, 1.5)
    w.sign(265, 303, 240.6, 232.6, .1)

    # ---- 381: brick and cream bands set with small diamonds, a flower shop and a cafe under one yellow canopy; its uphill side is plain
    BRICK, CREAM, GOLD = '#593a34', '#938465', '#8c7f3c'
    w = Wall(381, 1, 222, 906, .0204, -.0216); w.panel(222, 845, 906, 628, BRICK, 'brick').box(222, 845, 700, 630, BRICK, -.3, .035, 'brick').box(222, 845, 631, 627, '#4a4540', -.35, .12).box(224, 843, 650, 633, CREAM, 0, .1).box(228, 838, 712, 696, CREAM, 0, .1).box(228, 241, 718, 712, CREAM, 0, .1).box(825, 838, 718, 712, CREAM, 0, .1)
    for k in range(9):
        x, y = 232 + k * 75, 641
        for a, b, p, q in ((-6, 0, y, y - 6), (0, 6, y - 6, y), (-6, 0, y, y + 6), (0, 6, y + 6, y)): w.bar(x + a, x + b, p, q, '#d1c06a', .07, .12)
        w.box(x - 3, x + 3, y + 3, y - 3, '#d1c06a', .1, .14).box(x + 1, x + 5, 705, 701, '#d1c06a', .1, .13)
    for p, q in ((657, 653), (684, 680)): w.box(258, 808, p, q, '#4d2a25', 0, .06, 'brick')
    for a, b in ((345, 391), (682, 725)): w.box(a, b, 682, 667, '#4d2a25', 0, .06).box(a + 3, b - 3, 680, 669, CREAM, .06, .09).bar(a + 8, b - 8, 674.5, 674.5, '#d1c06a', .08, .11)
    w.panel(262, 811, 900, 731, '#2c2725', 'plaster', .04).win(264, 536, 738, 731, 6, frame=SILVER, glass='#8c989b', o=.08).win(552, 806, 738, 731, 6, frame=SILVER, glass='#8c989b', o=.08).box(222, 845, 759, 738, GOLD, 0, 1.75).sign(276, 438, 757, 740, 1.78).sign(664, 816, 757, 740, 1.78)
    w.door(273, 312, 902, 794, SILVER, 1).win(273, 312, 791, 768, frame=SILVER, glass=PANE, o=.08).win(319, 386, 887, 768, frame=SILVER, glass=PANE, o=.08).door(396, 439, 899, 796, SILVER, 1).win(396, 439, 793, 768, frame=SILVER, glass=PANE, o=.08).win(443, 520, 887, 768, frame=SILVER, glass=PANE, o=.08).box(524, 547, 904, 738, '#8d8a7e', 0, .1).win(551, 626, 885, 768, frame=SILVER, glass=PANE, o=.08).door(630, 670, 901, 806, '#3a3432', 1).win(630, 670, 803, 772, frame='#3a3432', glass=PANE, o=.08).win(675, 727, 880, 768, frame=SILVER, glass=PANE, o=.08).win(731, 808, 883, 768, frame=SILVER, glass=PANE, o=.08)
    w.box(262, 811, 906, 888, '#7a6a5c', 0, .08).box(222, 262, 906, 759, BRICK, 0, .12, 'brick').box(811, 845, 906, 759, BRICK, 0, .12, 'brick')
    TAN = '#675c50'; w = Wall(381, 0, 50, 378, .0856, -.0500); w.panel(50, 238, 378, 230, TAN).box(50, 238, 262, 238, TAN, -.3, .035).box(50, 238, 240, 236, '#4a4540', -.35, .08).box(218, 238, 378, 240, BRICK, 0, .05, 'brick').box(53, 79, 356, 318, '#7d6e5a', 0, .07, 'planks').door(103, 114, 377, 334, '#8a7d6b')

    # ---- 504: the arcaded office: pale piers under flat arches all along, dark glass on two floors with pale panels between; the end wall long bricks on a white foot
    SAND, SPAN, DARK1 = '#807b70', '#9d978b', '#272b2d'
    w = Wall(504, 0, 316, 328, .0760, -.0725); w.panel(316, 870, 328, 232, SAND).box(316, 870, 250, 232, SAND, -.3, .035).box(316, 870, 242, 231, SAND, -.3, .9).box(316, 870, 233, 230, '#5e584c', -.35, 1)
    P = [316, 368, 421, 472, 524, 568, 620, 660, 713, 766, 818, 866]
    for k, (a, b) in enumerate(zip(P, P[1:])):
        for j, t in enumerate((13, 8, 4)): w.box(a + 4, a + 4 + t, 243.5 + j * 1.6, 242 + j * 1.6, SAND, 0, .85).box(b - t, b, 243.5 + j * 1.6, 242 + j * 1.6, SAND, 0, .85)
        if k in (4, 6): w.panel(a, b, 326, 246, '#77726a', 'brick', .05).box((a + b) / 2 - 1, (a + b) / 2 + 1, 288, 284, '#4a463d', .05, .2); continue
        n = 2 if k == 5 else 3; w.win(a + 5, b - 1, 274, 247, n, frame=DARK1, glass='#5d686b', o=.08).box(a + 4, b, 293, 274, SPAN, 0, .08).win(a + 5, b - 1, 325, 294, n, frame=DARK1, glass=PANE, o=.08)
        if k in (1, 2, 5, 8): w.door(a + 20, a + 33, 326, 300, DARK1, 1)
    for x in P: w.box(x, x + 4.5, 328, 232, SAND, 0, .95)
    SAND = '#96968f'; w = Wall(504, 1, 143, 1890, .0302, -.0315); w.panel(143, 610, 1890, 1677, SAND, 'brick').box(143, 610, 1700, 1677, SAND, -.3, .035, 'brick').box(143, 610, 1679, 1674, '#4f4c46', -.35, .08).panel(143, 378, 1890, 1876, '#bfc1c0', o=.05).box(378, 610, 1890, 1822, '#bfc1c0', 0, .08).panel(378, 566, 1822, 1680, '#a5a39a', o=.05)
    w.win(380, 468, 1800, 1730, 2, frame='#3a3630', glass='#6f7d82', o=.09).win(475, 564, 1800, 1730, 2, frame='#3a3630', glass='#6f7d82', o=.09).box(468, 475, 1824, 1680, '#2f2b27', 0, .16).sign(190, 330, 1735, 1705, .06)

    # ---- 500: the long ribbed metal shed, white above, grey below. 501 beside it: a low shop under a deep black shingled roof edge, the door set back in the middle
    WHITE1, GREY = '#d2d1cb', '#8f9090'
    w = Wall(500, 1, -6, 1368, .0306, -.0312); w.panel(-6, 592, 1368, 1213, WHITE1).box(-6, 592, 1235, 1214, WHITE1, -.3, .035).box(-6, 592, 1216, 1212, '#8d9195', -.35, .08).panel(-6, 592, 1368, 1303, GREY, o=.04).box(-6, 592, 1305, 1302, '#5f6468', 0, .07)
    for k in range(60): w.box(-5 + k * 9.95, -2.6 + k * 9.95, 1302, 1217, '#bcbbb6', .02, .055).box(-5 + k * 9.95, -2.6 + k * 9.95, 1366, 1306, '#7d7e7f', .03, .07)
    SHINGLE, NIGHT = '#303133', '#232425'
    for e, x0 in ((7, -297), (1, 40), (3, 303)):
        L = {7: 6.36, 1: 4.97, 3: 4.53}[e]; w = Wall(501, e, x0, 868, .019, -.0200); x1 = round(x0 + L / .019, 1); w.panel(x0, x1, 868, 600, NIGHT)
        w.skirt(x0, x1, 742, 612, SHINGLE, .55 if e != 1 else 1.7, x0, x1)
        if e == 3: w.box(303, 510, 860, 757, SILVER, 0, .05).win(305, 508, 857, 760, 3, frame=SILVER, glass='#858f91', o=.08).box(512, x1, 868, 742, '#2b2d30', 0, .2)
        if e == 1: w.win(184, 226, 862, 762, 1, frame='#5a4a40', glass='#7f8787', o=.08).door(229, 262, 866, 768, '#7a4a3c', 1).box(133, 222, 866, 842, '#5b2f28', .3, 1.1).box(230, 272, 866, 842, '#5b2f28', .3, 1.1).box(68, 272, 712, 660, '#1c1c1d', 0, 1.55).sign(76, 264, 706, 666, 1.6).win(44, 101, 838, 757, 1, frame=SILVER, glass='#858f91', o=.08)
        if e == 7: w.win(-250, -70, 838, 757, 3, frame=SILVER, glass='#858f91', o=.08).win(-62, 36, 838, 757, 2, frame=SILVER, glass='#858f91', o=.08)


def downtown():
    """Shop fronts on Front and First Street, and the row by the landing."""
    # ---- 104: cream plaster with a brown zigzag, scalloped along its raised top, dark green shop front under a flat green awning
    CREAM, GREEN, ZIG, PANE = '#cbb488', '#1f463b', '#7d6547', '#33393b'
    w = Wall(104, 3, -7.8, -1, .632, .632); w.panel(-7.8, 13.1, -1, 11, CREAM, 'plaster').box(-7.8, 13.1, 9.45, 9.6, CREAM, -.3, .06)
    w.box(-4.1, 9.4, 9.5, 10.1, CREAM, -.3, .02)
    for k in range(18): w.box(-4.1 + k * .75, -3.7 + k * .75, 10.1, 10.32, CREAM, -.3, .04)
    pts = [(-4.9, 7.3), (-5.5, 6.75), (-6.1, 7.5), (-5.3, 8.4)] + [(-4.6 + k * 1.27 / 2, 8.4 if k % 2 else 7.65) for k in range(23)] + [(10, 8.4), (11, 7.5), (10.3, 6.75), (9.7, 7.3)]
    for (a, p), (b, q) in zip(pts, pts[1:]): w.bar(min(a, b), max(a, b), p if a < b else q, q if a < b else p, ZIG, .12, .05)
    for x in (-2.9, 7.45): w.win(x - .75, x + .75, 5.5, 7.4, 1, 2, glass='#6b777c').box(x - .12, x + .12, 7.65, 7.85, ZIG, 0, .07)
    w.panel(-7.8, 13.1, -1, 4.7, GREEN, o=.05).box(-7.8, 13.1, 3.6, 4.7, GREEN, 0, 1.1).panel(-7, 11.8, -.75, 3.5, '#2a2522', 'plaster', .06).panel(2, 2.9, -.75, 3.5, '#5a3a30', 'brick', .07)
    for a, b in ((-6.9, -4.15), (-4.1, -1.35), (5.85, 8.85), (8.9, 11.7)): w.win(a, b, -.55, 3.4, frame='#c9ccc8', glass=PANE, o=.1)
    for a, b in ((-1.3, .15), (4.35, 5.8)): w.win(a, b, -.55, 3.4, frame='#8f938f', glass=PANE, o=.08)
    w.door(.3, 1.9, -.8, 2.5, '#c9ccc8', 1).door(3, 4.2, -.8, 2.5, '#c9ccc8', 1).sign(-1.7, 6.9, 8.75, 9.75, .09)

    # ---- 105: pink plaster, three wide windows in dark red frames above, a brick foot, a carved cream portal at its right end
    PINK, RED, CARVED, IRON = '#b08c80', '#7e3a2e', '#c3ad86', '#4a3336'
    w = Wall(105, 3, -7.2, -1, .704, .704); w.panel(-7.2, 15.1, -1, 13, PINK, 'plaster').box(-7.2, 15.1, 11.5, 11.9, '#7f5d55', -.2, .12, 'brick')
    for a, b in ((-6.1, -.7), (.7, 6.3), (7.7, 13.6)):
        w.box(a, b, 6.05, 9.75, RED, 0, .05).win(a + .05, a + 1.35, 6.2, 9.6, 1, 2, glass='#6b777c', o=.09).win(a + 1.75, b - 1.75, 6.25, 9.5, frame=RED, glass='#59646a', o=.09).win(b - 1.35, b - .05, 6.2, 9.6, 1, 2, glass='#6b777c', o=.09)
    for a, b in ((-7.15, -6.5), (14.3, 15.05)): w.box(a, b, 8.6, 11, IRON, 0, .1, 'brick')
    w.box(-6.7, 14.4, 4.02, 4.2, RED, 0, .16).box(-7, 11.4, 3.6, 3.85, '#8a4634', 0, .1).panel(-6.6, 11.4, -.7, 3.6, '#2a2522', 'plaster', .05)
    for a, b in ((-6.4, -1.65), (.35, 5.6), (8.7, 11.3)): w.box(a, b, -.8, .2, '#7d4537', 0, .14, 'brick').win(a, b, .2, 3.5, 2 if b - a > 4 else 1, frame='#c9ccc8', glass=PANE, o=.12)
    w.door(-1.5, -.15, -.7, 2.6, '#d9dad6', 1).box(5.75, 6.1, -.8, 3.6, '#a2492f', 0, .14).door(6.2, 7.3, -.7, 2.6, '#c9ccc8', 1).win(7.4, 8.6, .2, 3.5, frame='#8f938f', glass=PANE, o=.07)
    for a, b in ((11.6, 12.35), (14.2, 14.95)):
        w.box(a, b, -.9, .3, '#e0d6bc', 0, .3).box(a + .06, b - .06, .3, 3.1, CARVED, 0, .24)
        for k in range(4): w.box(a + .02, b - .02, .7 + k * .65, .95 + k * .65, '#d9c79f', .2, .28)
        for k in range(3): w.box(a + .1 + k * .22, a + .2 + k * .22, -.8, .2, '#5a4a3a', .28, .32)
    w.box(11.6, 14.95, 3, 3.9, CARVED, 0, .26).box(12.35, 14.2, -.8, 3, '#241a18', 0, .06).door(12.65, 13.95, -.7, 2.6, '#6b2f27', 1)
    for k in range(7): w.box(11.9 + k * .42, 12.16 + k * .42, 3.1, 3.3 + .4 * math.sin((k + .5) / 7 * math.pi), '#d9c79f', .22, .32)
    w.sign(-6, 2.9, 4.65, 5.6, .06).sign(10.8, 14.3, 4.7, 5.5, .06)

    # ---- 221: warm brick with cream windows in rows, a weathered raised parapet, an arched door by the corner; the same round the corner to Laurel Street
    BRICK, STONE, IVORY, GLASS = '#7f6450', '#5a554b', '#cbbd99', '#56646a'
    w = Wall(221, 0, 1.5, -.7, .9286, .93); w.panel(1.5, 18.3, -.7, 12, BRICK, 'brick').box(1.5, 18.3, 10.2, 11, BRICK, -.35, .02, 'brick').box(1.4, 18.3, 10.95, 11.35, STONE, -.4, .1).box(5.4, 14.6, 11, 11.75, STONE, -.4, .12)
    for a, b in ((3, 5.4), (6.8, 8.9), (10.8, 13), (15, 17)): w.box(a, b, 9.85, 10.25, '#8b8272', 0, .07)
    w.box(1.5, 18.3, 9.3, 9.6, STONE, 0, .2).box(1.5, 18.3, 6.4, 6.8, STONE, 0, .3)
    for a, b in ((2.7, 5.4), (6.2, 9.4), (10.2, 13.4), (14.3, 17)): w.win(a, b, 6.9, 9, 3, frame=IVORY, glass=GLASS)
    w.box(2.2, 11.9, 3.85, 5.45, IVORY, 0, .06)
    for k in range(4): w.win(2.35 + k * 2.4, 4.55 + k * 2.4, 4, 5.35, 2, frame=IVORY, glass=GLASS, o=.1)
    w.box(2.2, 11.9, 3.05, 3.8, IVORY, 0, .16).panel(2.3, 11.8, -.6, 3.05, '#241f1c', 'plaster', .04).win(5.5, 11.8, .8, 3, 4, frame='#4a443c', glass=PANE, o=.1).box(5.5, 11.8, -.6, .8, '#6b4b38', 0, .1, 'brick').win(2.4, 3.5, .8, 3, frame='#4a443c', glass=PANE, o=.08).door(3.7, 5.1, -.6, 2.6, '#3a332e', 1)
    w.arch(12.5, 15, -.6, 4.4, IVORY, '#1f1b19', 1.25, .06).box(13.2, 14.5, 4.95, 5.95, '#9a927f', 0, .08).box(13.4, 14.3, 5.1, 5.8, '#7b7466', .06, .1).box(16.3, 16.75, 4.6, 5.3, '#8b8272', 0, .08).win(15.8, 17.3, .8, 4, 1, 2, frame=IVORY, glass=GLASS)
    for x in (1.75, 12.15, 15.55): w.box(x, x + .3, 4.2, 5, '#2b2725', 0, .3)
    w.box(1.55, 2, 3.3, 4.4, '#b8c0bd', .05, .12).sign(3.6, 10.6, 3.12, 3.72, .18)
    w = Wall(221, 1, -.8, .5, .972, 1.01); w.panel(-.8, 20.5, .5, 12, BRICK, 'brick').box(-.8, 15.6, 10.8, 11.5, STONE, -.4, .1).box(-.8, 15.6, 10.2, 10.9, BRICK, -.35, .02, 'brick').box(-.8, 15.6, 9.75, 10.05, STONE, 0, .2).box(-.8, 15.6, 6.8, 7.2, STONE, 0, .3)
    for a, b, n in ((.5, 5.2, 3), (6.1, 8.3, 2), (9.2, 11.4, 2), (12.3, 14.6, 2)): w.win(a, b, 7.3, 9.5, n, frame=IVORY, glass=GLASS).win(a, b, 2.05, 5.9, n, 2, frame=IVORY, glass=GLASS).box(a, b, 4.65, 5, IVORY, .04, .1)
    w.win(16, 17.7, 4.2, 6, 2, frame=IVORY, glass=GLASS).win(18.6, 20.2, 4.2, 6, 2, frame=IVORY, glass=GLASS).skirt(15.2, 20.4, 1.7, 3.2, '#7fae95', 1.2, 15.2, 20.4).door(16.5, 17.6, .6, 2.9, '#3a332e', 1).sign(1.6, 4.1, 2.3, 2.9, .12)

    # ---- 310: brown brick below a white cornice with a row of little arches, tall shop windows in two bays with cream boards between
    BROWN, WHT = '#6b6058', '#c9c5b8'
    w = Wall(310, 0, 1.7, -.9, .934, .934); w.panel(1.7, 18.3, -.9, 10, BROWN, 'brick').box(1.7, 18.3, 6.2, 9, BROWN, -.35, .03, 'brick').box(1.6, 18.35, 8.75, 9.6, WHT, -.4, .3).box(1.7, 18.3, 7.85, 8.8, WHT, -.2, .12)
    for k in range(17):
        x = 1.95 + k * .955; w.arch(x, x + .75, 7.4, 8.5, WHT, '#4a413b', .4, .13)
        if k: w.box(x - .17, x - .03, 7.35, 7.9, WHT, .02, .14).box(x - .16, x - .04, 6.75, 6.87, WHT, .02, .08)
    for k in range(28): w.box(1.75 + k * .59, 2 + k * .59, 8.95, 9.12, '#a9a598', .28, .36)
    w.box(1.7, 18.3, 6.05, 6.25, '#8b8478', 0, .14)
    for x in (1.72, 8.3, 17.55): w.box(x, x + .6, -.7, 5.5, '#77665b', 0, .14, 'brick').box(x - .05, x + .65, 5.5, 5.95, WHT, 0, .2)
    for a, b, n in ((2.35, 8.25, 4), (9, 17.45, 5)): w.win(a, b, 4.2, 5.85, n, frame=WHT, glass='#7f8b8f', o=.08).box(a, b, 3.05, 4.05, '#bdb8a9', 0, .1)
    w.win(2.35, 5, .95, 3, 2, frame=WHT, glass=PANE, o=.08).win(6.45, 8.25, .95, 3, frame=WHT, glass=PANE, o=.08).win(9, 17.45, .95, 3, 5, frame=WHT, glass=PANE, o=.08).box(2.35, 5, -.8, .85, '#d3d1c9', 0, .08).box(6.45, 8.25, -.8, .85, '#d3d1c9', 0, .08).box(9, 17.45, -.8, .85, '#d3d1c9', 0, .08).box(5, 6.45, -.8, .95, '#2b2725', 0, .03).door(5.1, 6.35, -.6, 2.6, '#6b6660', 1).sign(9.4, 17, 3.12, 3.98, .12)

    # ---- 253: brown brick and a grey cornice with a blue line; a white shop with blue trim, a black one, a door under a dark awning
    TAN, NAVY, WH = '#77604e', '#364160', '#d6d8d9'
    w = Wall(253, 0, .5, -.6, .896, .9); w.panel(.5, 16.9, -.6, 7, TAN, 'brick').box(.5, 16.9, 4.9, 5.7, TAN, -.3, .03, 'brick').box(.5, 16.9, 5.6, 6.1, '#8f8c83', -.35, .28).box(.5, 16.9, 4.95, 5.25, NAVY, 0, .06).box(.5, 16.9, 4.6, 4.8, '#8b7a68', 0, .14)
    w.panel(1.2, 6.7, -.5, 4.5, WH, 'plaster', .05).box(1.2, 6.7, 2.95, 3.15, NAVY, 0, .1).win(1.65, 2.55, .3, 2.5, frame=NAVY, glass=PANE, o=.08).door(1.6, 2.6, -.5, 2.5, NAVY, 1).win(3, 4, .6, 2.75, frame=NAVY, glass=PANE, o=.08).box(4.15, 5.05, 1.35, 2.25, NAVY, .04, .09).box(4.27, 4.93, 1.47, 2.13, '#b0a78c', .06, .11).win(5.2, 6.45, .5, 2.8, frame=NAVY, glass=PANE, o=.08).sign(1.3, 6.6, 3.2, 4.45, .08)
    w.panel(6.8, 12.5, -.5, 4.5, '#1d1d20', 'plaster', .05).win(6.95, 8.4, .4, 2.95, frame='#1d1d20', glass=PANE, o=.08).door(8.6, 9.6, -.5, 2.5, '#2a2a2c', 1).win(9.8, 12.35, .4, 2.95, 2, frame='#1d1d20', glass=PANE, o=.08).sign(8.1, 11.2, 3.35, 4.3, .08)
    w.panel(13.7, 16.1, -.5, 4.5, '#1f1d1c', 'plaster', .05).box(13.7, 16, 4.45, 4.85, NAVY, 0, .1).skirt(13.6, 16.1, 3.4, 4.4, '#2e2f31', .9, 13.6, 16.1).box(15.5, 16, -.5, 3.3, '#2f4f94', 0, .1).door(14.1, 15.2, -.5, 2.5, '#3a3a3c', 1)

    # The next three are read off plain views across First Street, so x and h are picture points there, h down from the top
    # ---- 402: a lavender dress shop with pink windows, an orange bakery, a navy surf shop with brown boards
    w = Wall(402, 0, 128, 430, 14.8 / 579, -.0275); w.box(128, 353, 312, 209, '#727d94', -.3, .045).box(353, 471, 311, 203, '#c07a1e', -.3, .045, 'siding').box(471, 707, 311, 199, '#2d4152', -.3, .045); w.panel(128, 353, 430, 160, '#727d94', 'plaster').panel(353, 471, 430, 160, '#c07a1e', 'siding').panel(471, 707, 430, 160, '#2d4152', 'plaster').box(128, 353, 214, 209, '#b9bdc4', 0, .08).box(353, 471, 208, 203, '#b9bdc4', 0, .08).box(471, 707, 204, 199, '#1d2a35', 0, .1)
    w.panel(145, 341, 428, 318, '#bf9ab2', 'plaster', .05).win(148, 236, 404, 334, frame='#d3b4c8', glass='#4a3f47', o=.1).win(264, 339, 402, 334, frame='#d3b4c8', glass='#4a3f47', o=.1).door(241, 261, 424, 340, '#5a4350', 1).box(128, 145, 428, 318, '#86b4b8', 0, .1).box(341, 353, 428, 305, '#86b4b8', 0, .1).skirt(128, 353, 318, 297, '#352c33', .9, 128, 353).box(175, 202, 341, 323, '#4fa3a3', .1, .16)
    for a, b in ((148, 236), (264, 339)):
        for k in range(5): w.bar(a + k * 4, a + 4 + k * 4, 334 + [15, 7, 3, 1, 0][k], 334 + [7, 3, 1, 0, -1][k], '#e0c4d6', .1, .13).bar(b - 4 - k * 4, b - k * 4, 334 + [7, 3, 1, 0, -1][k], 334 + [15, 7, 3, 1, 0][k], '#e0c4d6', .1, .13)
    w.panel(357, 471, 428, 311, '#b9bdc4', 'plaster', .05).win(364, 436, 397, 313, frame='#d0d3d2', glass=PANE, o=.09).box(364, 436, 424, 397, '#c07a1e', 0, .1).win(440, 469, 339, 313, frame='#d0d3d2', glass=PANE, o=.09).door(441, 468, 420, 342, '#c9ccc8', 1).sign(383, 452, 296, 249, .07)
    w.box(471, 707, 310, 296, '#3f6076', 0, .07).panel(474, 705, 428, 311, '#5b4a45', 'siding', .05)
    for a, b in ((484, 546), (629, 691)): w.win(a, b, 407, 337, frame='#d9dad6', glass='#46565a', o=.1)
    w.panel(551, 625, 428, 313, '#1c1a19', 'plaster', .06).door(566, 588, 420, 341, '#55595a', 1).door(590, 612, 420, 341, '#55595a', 1).box(566, 611, 297, 262, '#7a4f33', 0, .1, 'planks').box(577, 600, 303, 256, '#7a4f33', 0, .1, 'planks')
    for x in (471, 547, 624, 703): w.box(x, x + 4, 428, 311, '#a9adad', 0, .1)

    # ---- 262: one long charcoal front with a raised middle, feet of dark stone, windows full of lamps
    COAL, ROCK = '#33353a', '#4d4a47'
    w = Wall(262, 0, 275, 990, 16.3 / 610, -.0267); w.panel(275, 885, 990, 780, COAL).box(275, 508, 840, 805, COAL, -.3, .04).box(645, 885, 840, 805, COAL, -.3, .04).box(275, 508, 814, 800, COAL, -.3, .22).box(645, 885, 814, 800, COAL, -.3, .22).box(275, 508, 836, 829, '#2a2b2f', 0, .12).box(645, 885, 836, 829, '#2a2b2f', 0, .12).box(508, 645, 830, 784, COAL, -.3, .14).box(503, 650, 786, 777, '#2a2b2f', -.35, .26)
    for a, b in ((278, 302), (504, 530), (620, 648), (858, 885)): w.box(a, b, 943, 836, '#3a3c42', 0, .14).box(a - 1, b + 1, 990, 943, ROCK, 0, .22, 'stone')
    w.panel(303, 503, 990, 874, '#1b1b1d', 'plaster', .05).win(312, 410, 980, 878, frame='#2a2b2f', glass=PANE, o=.09).door(418, 452, 984, 890, '#2a2b2f', 1).win(456, 501, 980, 878, frame='#2a2b2f', glass=PANE, o=.09).box(312, 410, 980, 968, '#1b1b1d', .08, .12).sign(362, 440, 832, 808, .26)
    w.panel(531, 619, 990, 874, '#1b1b1d', 'plaster', .05).door(575, 612, 984, 885, '#2a2b2f', 1).win(534, 572, 980, 878, frame='#2a2b2f', glass=PANE, o=.09).box(580, 609, 924, 898, '#2f7f63', .08, .13).sign(537, 615, 870, 846, .06)
    w.panel(649, 857, 990, 874, '#1b1b1d', 'plaster', .05).door(652, 676, 984, 885, '#2a2b2f', 1).win(680, 848, 980, 876, 2, frame='#2a2b2f', glass=PANE, o=.09).sign(722, 800, 912, 887, .13)
    for a, b in ((312, 501), (652, 848)):       # strings of lamps
        for k in range(12): w.box(a + (b - a) * (k + .5) / 12 - 1.3, a + (b - a) * (k + .5) / 12 + 1.3, 888 + 3 * (k % 2), 884 + 3 * (k % 2), '#f2d9a0', .1, .14)

    # ---- 245: two storeys of dark red brick, three wide upper windows papered with posters, one grey awning across; its west side bare cream above the roof next door
    MAROON = '#583936'
    w = Wall(245, 1, 410, 1555, 15.4 / 620, -.0248); w.panel(410, 1030, 1555, 1100, MAROON, 'brick').box(404, 1034, 1147, 1128, '#2e2422', -.3, .5).box(406, 1032, 1156, 1147, '#b39d6c', 0, .3).box(410, 1030, 1349, 1339, '#6b4a42', 0, .12)
    for a, b, lo, hi, c in ((448, 599, 1303, 1212, '#bfbe92'), (637, 789, 1299, 1208, '#8dc0c4'), (832, 989, 1294, 1199, '#c6c4cb')): w.box(a - 5, b + 5, lo + 5, hi - 5, '#2e2422', 0, .04).win(a, b, lo, hi, 3, 1, '#cfcfc6', c, .07)
    for x in (521, 713, 913): w.box(x - 6, x + 6, 1187, 1169, '#a8998a', 0, .06)
    for x in (461, 653, 777, 966): w.box(x - 3, x + 3, 1181, 1175, '#a8998a', 0, .05)
    w.skirt(412, 1030, 1417, 1347, '#747578', 1.5, 412, 1030).box(412, 1030, 1425, 1417, '#606164', 1.42, 1.5).panel(418, 1022, 1555, 1417, '#2b2120', 'plaster', .05)
    for a, b in ((445, 540), (545, 640), (662, 700)): w.win(a, b, 1530, 1445, frame='#4a3c38', glass=PANE, o=.09)
    w.door(705, 740, 1550, 1450, '#4a3c38', 1).door(747, 778, 1550, 1450, '#2f3a36', 1).win(800, 1015, 1510, 1440, 3, frame='#3a3230', glass=PANE, o=.09).rail(840, 1025, 1550, 1500, '#3a2f2a', 1.3).box(410, 432, 1555, 1417, MAROON, 0, .1, 'brick').box(1010, 1030, 1555, 1417, MAROON, 0, .1, 'brick')
    w.sign(470, 578, 1290, 1240, .12).sign(655, 770, 1288, 1220, .12).sign(850, 970, 1285, 1212, .12)
    Wall(245, 0).panel(0, 41.3, 0, 12, '#cfc49c', 'plaster').box(33, 38.5, 7.6, 9, '#2b3fae', 0, .12)

    # ---- 101: the long blue-grey row by the landing: white mouldings, a raised middle in white frames, a striped awning, a wine bottle and a glass on the wall
    SLATE, MOULD, PINK2 = '#6d7688', '#d3d6da', '#a8527e'
    w = Wall(101, 4, 0, 0, .978, .978); w.panel(0, 44.6, 0, 9, SLATE).box(0, 10, 3.6, 5.5, SLATE, -.3, .03).box(31.2, 44.6, 3.6, 5.5, SLATE, -.3, .03).box(10, 31.2, 3.6, 6.9, SLATE, -.3, .06)
    for a, b in ((0, 10), (31.2, 44.6)): w.box(a, b, 5.45, 5.65, MOULD, -.35, .14).box(a, b, 4.68, 4.9, MOULD, 0, .16)
    w.box(9.9, 31.3, 4.9, 5.15, MOULD, 0, .22).box(9.9, 31.3, 6.85, 7.05, MOULD, -.35, .2).box(16.8, 24.7, 7.05, 7.3, MOULD, -.35, .14).box(19.9, 21.6, 7.3, 7.75, MOULD, -.3, .1)
    for x in (10, 10.55, 15.3, 24.75, 30.45, 30.97): w.box(x, x + .22, .3, 4.9, MOULD, 0, .16)
    for x in (10, 10.55, 13.85, 16.6, 24.75, 27.4, 30.45, 30.97): w.box(x, x + .22, 5.15, 6.85, MOULD, 0, .16)
    for a, b in ((11, 13.6), (14.3, 16.4), (25.2, 27.2), (27.85, 30.25)): w.box(a, b, 5.35, 6.6, MOULD, .04, .1).box(a + .09, b - .09, 5.44, 6.51, SLATE, .06, .12)
    w.box(43.95, 44.6, 4.4, 5.9, MOULD, 0, .3).box(0, .5, 4.4, 5.9, MOULD, 0, .3)
    w.panel(.9, 7.3, .3, 3.6, '#26282a', 'plaster', .05).win(1.1, 3.4, .9, 3.4, 2, frame='#3a3d3f', glass=PANE, o=.09).door(3.8, 4.8, .3, 2.6, '#3a3d3f', 1).win(5.2, 7.1, .9, 3.4, frame='#3a3d3f', glass=PANE, o=.09).skirt(.8, 7.5, 3.5, 4.4, '#2a2e2c', 1.1, .8, 7.5).box(.8, 7.5, 3.25, 3.5, '#2a2e2c', 1.02, 1.1).sign(2.2, 6.1, 3.1, 3.5, 1.13).panel(7.6, 9.8, .3, 3.5, '#1f2123', 'plaster', .05).door(8.1, 9.2, .3, 2.5, '#4a4e52', 1)
    for a, b in ((12.5, 15.1), (19.3, 22.3), (36.3, 39.3), (41, 44)):
        lo, hi = (.95, 2.95) if a < 30 else (1.35, 3.35); w.win(a, b, lo + .45, hi, 2, frame=MOULD, glass=PANE).win(a, b, lo, lo + .42, 4, frame=MOULD, glass=PANE)
    w.sign(12.2, 15.2, 3.5, 4.4, .08).door(17.55, 18.55, .35, 2.75, PINK2, 1).box(22.7, 23.7, 2.2, 2.9, '#c9cbc9', 0, .4).box(22.8, 23.6, 2.3, 2.8, '#8b8f90', .38, .42)
    for k in range(23): w.skirt(17 + k * .3, 17.3 + k * .3, 3, 3.9, '#c9cbc4' if k % 2 else '#28322e', 1.1, 17 + k * .3, 17.3 + k * .3)
    w.box(18.55, 23.05, 5.55, 6.55, '#3f342e', 0, .12).sign(18.65, 22.95, 5.65, 6.45, .14)
    w.box(25.95, 28.75, 1, 3.15, '#b0466f', 0, .05).win(26.1, 28.6, 1.55, 3.05, 2, frame=MOULD, glass=PANE, o=.09).win(26.1, 28.6, 1.12, 1.5, 4, frame=MOULD, glass=PANE, o=.09)
    w.box(26.1, 28.3, 3.3, 4.08, '#1f2c5e', 0, .1).box(28.3, 28.6, 3.4, 3.98, '#1f2c5e', 0, .1).box(28.6, 29.3, 3.5, 3.88, '#b08a4a', 0, .09).sign(26.4, 28.1, 3.4, 3.98, .12)
    w.box(29.15, 30.1, 1.75, 2.75, '#c56f92', 0, .07).box(29.3, 29.95, 1.55, 1.75, '#c56f92', 0, .07).box(29.58, 29.68, 1.1, 1.55, '#c56f92', 0, .07).box(29.35, 29.9, 1.02, 1.1, '#c56f92', 0, .07).rail(25.2, 31, .2, 1.05, '#33302e', 1.3)
    w.panel(31.45, 35.1, 0, 3.55, '#1d1e20', 'plaster', .05).door(32.6, 33.6, .05, 2.4, '#4a4e52', 1).door(33.7, 34.7, .05, 2.4, '#4a4e52', 1).box(32.35, 34.35, 3.62, 4.62, '#1b1b1d', 0, .1).sign(32.45, 34.25, 3.7, 4.54, .12)

    for i in TONES:
        for q in W[i].values():
            for v in q:     # `plaster` comes out blotchy on anything wide
                if v[0] in 'PB' and v[6] == 'plaster': v[6] = 'stucco'


# Colours of the walls without a photo of their own
TONES = {279: '#a07650', 415: '#6a5e59', 104: '#cbb488', 105: '#b08c80', 221: '#7f6450', 310: '#6b6058', 253: '#77604e', 262: '#33353a', 402: '#727d94', 245: '#cfc49c', 101: '#6d7688', 374: '#809a5c', 340: '#563631', 338: '#a08777', 250: '#cbbf9c', 231: '#694a43', 71: '#6e594a', 90071: '#6e594a', 239: '#303134', 302: '#7c6752', 49: '#5c4a44', 433: '#843b35', 447: '#a9acae', 451: '#9a8d77', 484: '#8f9389', 345: '#66605a', 498: '#a69c8b', 475: '#575b51', 355: '#6f6a62', 388: '#7d786f', 395: '#3f4a45', 272: '#4c7577', 392: '#5d4039', 356: '#2b4239', 294: '#5c5e54', 274: '#7b6d5e', 276: '#696b62', 322: '#8d877c', 378: '#8c9178', 342: '#4a4744', 318: '#5f3a32', 256: '#8d8778', 423: '#a58768', 443: '#b0a486', 416: '#8d6f55', 191: '#a3a5a1', 247: '#15766e', 354: '#a59c8b', 420: '#5b6063', 440: '#b3b5bd', 72: '#7a5f53', 21: '#494a48', 404: '#6a6963', 376: '#45483f', 320: '#7d4a3a', 343: '#94452f', 380: '#94452f', 442: '#80675a', 381: '#675c50', 504: '#96968f', 500: '#c4c3be', 501: '#303133', 460: '#1f8f82', 268: '#77695f', 400: '#6f8798', 357: '#7a4a42', 505: '#8f8981', 99: '#2c313f', 100: '#3f322a', 295: '#96a4b4'}


def shops():
    # ---- 599: a flooring shop, black above shop windows set in wood, then a bright blue shop under a sloped glass roof, then two white storeys of glass at the east end (the building's own colour, wall_colors.py)
    WOOD, BLUE, PALE, GLASS = '#74452b', '#2148d6', '#e9e8e3', '#39424a'
    w = Wall(599, 3, 10.5); w.panel(10.5, 33.9, 0, 3.51, '#1d1d20', 'siding').panel(11.2, 24.8, .1, 2.25, WOOD, 'planks', .05)
    w.win(12.2, 14.9, .5, 2.1, 2, frame=DARK).door(15.2, 16, .1, 2.1, DARK, 1).win(16.3, 19, .5, 2.1, 2, frame=DARK).door(19.1, 19.8, .1, 2.1, DARK).win(20.6, 22.5, .5, 2, frame=DARK).win(22.7, 24.2, .5, 2, frame=DARK)
    w.box(23.4, 25.2, 2.35, 3.45, '#b07a45', 0, .08, 'planks').sign(13.3, 18.7, 2.5, 3.4, .06)
    w.panel(24.8, 33.9, 0, 2.3, BLUE, o=.05).door(25.2, 26.1, 0, 2, BLUE, 1).win(27, 28.1, .7, 2).win(28.5, 29.6, .7, 2).win(30.3, 31.3, .7, 2).door(31.8, 32.6, 0, 1.95, DARK).skirt(26.5, 31.8, 2.3, 3.3, '#2f3840', .6, 26.5, 31.8)
    w.win(34.3, 45.9, .4, 3, 6, 2, frame=PALE, glass=GLASS)
    # ---- 795: a white tire shop on a blue base, a row of shop windows with one boarded up (the photo stands 17 m off along the street: cut it with 795:0:0:-17)
    AWN, PANE = '#1f55c4', '#3d464c'
    w = Wall(795, 0, 0, 0, .945, 1.3); w.panel(0, 16.5, 0, .75, '#2f6fc4').win(5.1, 11.6, .75, 2.1, 4).panel(11.7, 13.3, .75, 2.1, '#b5a78f', 'planks').win(13.4, 16.4, .75, 2.1, 2).sign(6, 11, 2.3, 2.9, .06)
    # ---- 827: two storeys of pale boards beside it, blue awnings over two shop windows and two upper windows, a plain door at the left end. The upper windows are boxes: the wall's listed height is that of the low back part
    w = Wall(827, 0, -8.5, 0, 1.2, 1.2); w.door(-8.2, -7.45, 0, 1.75, '#e6e0d2').win(-6.55, -4.5, .1, 1.6, 2).win(-4.25, -2.3, .1, 1.6, 2)
    for a, b in ((-6.7, -4.35), (-4.3, -2.1)): w.box(a, b, 1.62, 2.05, AWN, 0, .8, 'carpet')
    for a, b in ((-5.9, -4.6), (-2.9, -1.7)): w.box(a, b, 3.15, 3.9, PANE, 0, .04, 'panel').box(a - .25, b + .25, 3.9, 4.3, AWN, 0, .6, 'carpet')
    w.box(-8.3, -7.7, 3.6, 4.2, PANE, 0, .04, 'panel')
    # ---- 1691: red only where it faces the street, with three shuttered windows under a band of dark roof; the block behind is white, with a yellow panel and one window with an awning on its east side
    RED, ROOF = '#a8261d', '#3d3a38'
    w = Wall(1691, 0, 1.3); w.panel(1.3, 17.2, 0, 5.2, RED).panel(1.3, 17.2, 5.2, 6.05, ROOF, 'shingle', .12).box(3, 14.2, 3.4, 3.5, '#2b2b2d', 0, .06)
    for a in (4.1, 7.8, 11.6): w.panel(a, a + 2.4, 2.1, 3.4, '#2b2b2d', 'panel', .04).win(a + .75, a + 1.7, 2.15, 3.35, frame='#d8d4cc', o=.06)
    w = Wall(1691, 3, 0, 0, 1, 1.2); w.panel(20, 37.1, 0, 4.3, RED).panel(20, 37.1, 4.3, 5.05, ROOF, 'shingle', .12).panel(11, 12.3, 1.3, 4.3, '#e2b21c', 'panel', .04).win(5.8, 7.5, 1.2, 2.2, 2).box(5.6, 7.7, 2.2, 2.5, '#3a2d2d', 0, .5, 'carpet')
    # a porch runs along the red part: a deep blue band on posts under a low dark roof
    w.box(20, 37.1, 2.4, 3.5, '#4d6384', 0, 1.8, 'panel').box(19.8, 37.3, 3.5, 3.75, ROOF, 0, 1.9, 'shingle')
    for a in (20.1, 24.3, 28.5, 32.7, 36.7): w.box(a, a + .25, 0, 2.4, '#d8d4cc', 1.55, 1.8)
    # ---- 783: a white shop under a low gable with a pink stripe, two windows either side of a door; a glass shop under a striped awning takes the east end
    PALE, GLASS = '#e9e8e4', '#3f4a50'
    w = Wall(783, 3); w.panel(0, 8.8, 0, 3.05, PALE).gable(0, 8.8, 3.05, 4.8, PALE, 4.4, 10, '#8f8d88').panel(.2, 8.6, 2.72, 2.95, '#e79aa8', 'panel', .04).panel(0, 8.8, 0, .45, '#b9c3cc', 'stucco', .04)
    w.win(.5, 1.8, 1.2, 2.3, 2, 2, glass='#59626a').win(3.4, 4.6, 1.2, 2.3, 2, 2, glass='#59626a').door(2.1, 2.65, .45, 2.2, '#dfe2e4', 1)
    w.panel(8.8, 15.2, 0, 3.05, '#c9a9a2').win(9, 13.4, .35, 2.35, 5, frame='#8d8f90', glass=GLASS).door(11, 11.9, .1, 2.3, '#8d8f90', 1).box(8.8, 15.2, 2.4, 2.95, '#b8463f', 0, .9, 'carpet').box(8.8, 15.2, 2.95, 3.3, '#7b2f2c', 0, .15)
    # ---- 1186 and 949: one long cream front with a wavy top, stone along its foot, shop windows with curtains and white panelled doors. Its west half has a band of tan above
    CREAM, TAN, STONE = '#ebe5d8', '#cba57e', '#8f8a82'
    w = Wall(1186, 5, -6); w.panel(-6, 13.5, 0, 3.4, CREAM).box(-6, 13.5, 3.4, 5.6, TAN, -.3, .06, 'stucco').box(-6, 13.5, 5.6, 5.8, CREAM, -.3, .12).box(13.5, 24.4, 0, 4.9, '#e6e2d8', -.3, .05, 'stucco').box(13.5, 24.4, 4.9, 5.1, CREAM, -.3, .12)
    w.panel(-2.4, 13.5, 0, .85, STONE, 'stone', .06).panel(13.5, 24.4, 0, .8, STONE, 'stone', .06)
    for a, b in ((-5.2, -2.5), (.2, 3.4)): w.panel(a, b, .7, 2.5, '#e2d9c6', 'panel', .05)
    w.door(-1.2, -.3, 0, 2.1, '#dfe6e4', 1).win(4.8, 8, .2, 2.7, 2, glass='#6f8fae').door(8.2, 9.4, 0, 2.1, '#f1f1ee', 1).win(10, 13, .2, 2.7, 2, glass='#a9c0d6')
    w.win(15, 17.5, .3, 2.5, 2, glass='#2f3436').door(18.3, 19.4, 0, 2.1, '#f1f1ee', 1).win(20.2, 22.8, .3, 2.5, 2, glass='#2f3436').win(23.4, 24.3, .3, 2.5, glass='#3a3f42')
    w = Wall(949, 3, 24.4); w.box(24.4, 32.5, 0, 4.9, '#e6e2d8', -.3, .05, 'stucco').box(24.4, 32.5, 4.9, 5.1, CREAM, -.3, .12).panel(24.4, 32.5, 0, .8, STONE, 'stone', .06)
    w.win(24.5, 25.6, .3, 2.5, glass='#3a3f42').door(26.5, 27.5, 0, 2.1, '#f1f1ee', 1).win(28.6, 31, .3, 2.5, 2, glass='#3a3f42')
    # ---- 1042: a low office of brown boards under a red roof: a gable end to the street with a glass porch, a pink door and a window over it, a brick planter with a hedge, then a long low wing
    WOOD, REDROOF = '#6f4a34', '#a8503f'
    w = Wall(1042, 4); w.panel(0, 9.5, 0, 3, WOOD, 'planks').gable(0, 9.5, 3, 4.7, WOOD, 4.8, 10, REDROOF).win(.3, 3, 1.3, 2.6, 4, glass='#8a9aa0').door(3.8, 4.6, .2, 2.4, '#d9737f', 1).win(3.5, 5.1, 2.7, 3.5, 2, frame='#5a3a28', glass='#2e3030')
    w.box(6.1, 8.3, 2.2, 2.6, '#c8403a', 0, .08).box(5.5, 9, 0, .8, '#b08a78', 0, 1, 'brick').hedge(5.6, 8.9, .8, 1.5, '#6d7a35', .1, .9)
    w.panel(9.5, 15.2, 0, 2.6, '#c9b79c').win(10.2, 14.6, 1, 2.2, 4, frame='#5a3a28').box(9.5, 15.2, 2.6, 3.3, REDROOF, 0, .5, 'shingle')
    # ---- 728: a dark blue house turned office: a pale gable over its west half, a porch on posts under a blue metal roof along the rest. Its widths are fitted to the outline, the photos' places differ by metres here
    NAVY = '#2f3a4a'
    w = Wall(728, 0); w.panel(0, 10.7, 0, 2.79, NAVY, 'siding').gable(0, 5.2, 2.79, 4.9, '#c9cfd6', 3, 8, '#4b4f52').box(1.9, 3.1, 3.3, 4.2, '#e9e9e6', 0, .06).win(1, 2.3, 1, 2.2, glass='#39424a')
    w.box(5.2, 10.7, 2.5, 2.95, '#35507a', 0, 1.9, 'metal').door(6.6, 7.5, 0, 2.1, '#3a4656', 1).win(8.2, 9.8, .9, 2.1, 2, glass='#39424a')
    for a in (5.3, 7.9, 10.4): w.box(a, a + .2, 0, 2.5, '#2b3038', 1.6, 1.8)
    PAINT[728] = NAVY
    # ---- 1190: a long low taupe front under a flat roof with a dark red edge that runs on past its west end; flat piers, one window, then three bands of shop glass
    TAUPE = '#8f8579'
    w = Wall(1190, 5); w.panel(7, 34.3, 0, 3.45, TAUPE).eave(3.5, 34.3, .22, '#6e3a3a', .9)
    for a in (7, 13.4, 19.8, 25.9, 32.4): w.box(a, a + .45, 0, 3.45, '#857b70', 0, .12, 'stucco')
    w.win(17.4, 19.4, 1.2, 2.6, glass='#2b3238', frame='#c9c6c0').win(20.4, 25.6, 1.2, 2.6, 3, glass='#2b3238', frame='#5b5550').win(26.5, 32.2, 1.1, 2.6, 4, glass='#2b3238', frame='#5b5550').win(33, 34.2, 1.1, 2.6, glass='#2b3238', frame='#5b5550')
    # ---- 952: a small bright pink shop with a white band along its top, a window, a wooden double door and a boarded white window
    PINK = '#d8336f'
    w = Wall(952, 3, -2.3, 0, 1.12); w.panel(-2.3, 4.4, 0, 2.6, PINK).panel(-2.3, 4.4, 2.6, 3.1, '#ecebe8', 'panel', .05).win(-1.5, -.6, .9, 2, glass='#6f7f86').door(0, 1.1, 0, 2.1, '#b98a3c').panel(1.9, 3.5, 1, 2, '#ecebe8', 'panel', .05)
    PAINT[952] = PINK
    # ---- 619: the charcoal gable end of a salon: two white-framed triple windows with pink displays, a brass band over them, white corner boards
    COAL = '#4a4e55'
    w = Wall(619, 9); w.panel(0, 13, 0, 3.55, COAL, 'siding').win(1.6, 5.2, .85, 2.75, 3, frame='#eceae6', glass='#8a4a74', o=.08).win(6.05, 10.05, .85, 2.75, 3, frame='#eceae6', glass='#8a4a74', o=.08).box(4.2, 8.15, 2.92, 3.08, '#b08a5a', .03, .08)
    for a in (0, 12.85): w.box(a, a + .15, 0, 3.55, '#eceae6', 0, .08)
    PAINT[619] = COAL
    # ---- 1158: an old filling station: a deep pale shingle band over a small brick room with a row of windows, the rest open under the roof behind one dark pier (drawn as shadow)
    SHADE = '#35363a'
    w = Wall(1158, 4, 3.3, 0, 1.27, 1.08); w.panel(3.3, 17.6, 0, 2.9, SHADE).panel(5, 9.5, 0, 2.9, '#9a5a44', 'brick', .06).win(5.15, 9.35, 1, 2.45, 5, frame='#e4e0d8', glass='#8a8672', o=.1).box(3.3, 17.6, 2.9, 4.45, '#c4b8a4', 0, .35, 'shingle').box(13.7, 14.8, 0, 2.9, '#2c2d30', .1, .5, 'stucco')
    PAINT[1158] = '#6a625c'
    # ---- 1001: the drugstore's street side: red-brown brick wings, a pale stone middle with three window bays under green metal awnings, a taller corner with a big gridded window, low hedges
    BRICK, STONE, GREEN, GLASS = '#8a5a44', '#b3b0a8', '#3f5a50', '#7f9db5'
    w = Wall(1001, 3, -4.8, 0, .857, .85); w.panel(-4.8, 32.3, 0, 8.7, BRICK, 'brick').panel(.5, 25, 5.4, 8.75, STONE, 'stucco', .06).panel(-4.8, 32.3, 0, 1.65, '#8b8a86', 'concrete', .07).box(-4.8, .5, 8.1, 8.7, '#6e4a3a', 0, .1, 'brick').box(.5, 25, 8.6, 8.9, '#8f8c85', 0, .2)
    for a, b in ((.5, 1.8), (5.3, 6.9), (12.8, 13.9), (18.9, 19.9), (24.4, 25.2)): w.box(a, b, 1.65, 5.4, STONE, 0, .12, 'stucco')
    for a, b in ((7.9, 12.8), (13.9, 18.9), (19.9, 24.4)): w.win(a + .1, b - .1, 2.5, 4.7, 3, frame='#5d6a66', glass=GLASS, o=.08).skirt(a - .4, b + .2, 4.8, 5.7, GREEN, 1.2, a - .4, b + .2)
    w.box(25.2, 32.3, 8.7, 9.9, BRICK, 0, .12, 'brick').box(25.2, 32.3, 9.75, 9.95, '#6e4a3a', 0, .25, 'brick').win(26.3, 31, 6, 8.6, 5, 3, frame='#d9dcdc', glass=GLASS, o=.08).win(26.5, 31, 2.9, 4.6, 3, frame='#5d6a66', glass=GLASS, o=.08).skirt(26, 32.6, 5, 5.8, GREEN, 1.2, 26, 32.6)
    w.hedge(-4, 24, 0, 1, '#2f3a26', .3, 1.3)
    PAINT[1001] = BRICK
    # ---- 1124: a charcoal pizza restaurant: four tall windows over a brick planter with a hedge, shop glass at the east end under a taller near-black part
    w = Wall(1124, 2, 1.4, 0, 1.04); w.panel(1.4, 18.3, 0, 4.4, '#5b5e63').box(1.4, 13.4, 4.3, 4.9, '#3c3e42', 0, .15, 'stucco').box(13.4, 18.3, 0, 5.1, '#44464b', 0, .12, 'stucco')
    for a in (2.7, 5.1, 7.3, 9.6): w.win(a, a + 1.3, 1.5, 3.6, 1, 2, frame='#d9dcdc', glass='#8fa4b5', o=.08)
    w.win(12.4, 17.2, 1, 3, 5, frame='#c9cccc', glass='#6f828e', o=.15).box(2, 12, 0, .9, '#4a3a34', 0, .9, 'brick').hedge(2.2, 11.8, .9, 1.35, '#2f3a26', .15, .75)
    PAINT[1124] = '#5b5e63'
    # ---- 1052: a long tan board-sided wall under a dark green roof edge, a few small high windows and one green door (its east third is not in the photos and stays plain)
    TANB = '#a8967f'
    w = Wall(1052, 0, -14); w.panel(-14, 32.7, 0, 4.44, TANB, 'siding').eave(-14, 32.7, .28, '#4a5a52', .25)
    for a, b in ((1.3, 3.5), (5.2, 7.3), (22.8, 24.8), (27.3, 28.7)): w.win(a, b, 2.35, 3.3, 2 if b - a > 1.8 else 1, frame='#6e6253', glass='#4a5560', o=.06)
    w.door(25.6, 26.5, 0, 2.05, '#4f6f62')
    PAINT[1052] = TANB
    # ---- 78: the cream laundry on Lincoln Street: a taller middle with a gable and a dark louvre, shop windows either side between end piers with dark slots; drawn a little lower than the photo, to the outline's height
    CREAM78, SLOT = '#d6cfbd', '#3d3b39'
    w = Wall(78, 1, 2.4, 0, 1.297, 1.16); w.panel(2.4, 18.9, 0, 4.4, CREAM78).box(2.4, 3.4, 0, 4.4, CREAM78, 0, .15, 'stucco').box(17.9, 18.9, 0, 4.4, CREAM78, 0, .15, 'stucco').box(7.1, 14.1, 0, 5.6, CREAM78, 0, .25, 'stucco').gable(7.1, 14.1, 5.6, 6.6, CREAM78, 10.6, 1, '#3a3a3c', SLOT)
    w.box(2.75, 2.92, 1.6, 3.9, SLOT, .15, .18).box(18.38, 18.55, 1.6, 3.9, SLOT, .15, .18).box(3.7, 6.7, 3.2, 3.35, SLOT, .03, .06).box(14.5, 17.5, 3.2, 3.35, SLOT, .03, .06).box(9.8, 11.8, 3.3, 3.45, SLOT, .25, .28).box(8.8, 12.4, 5.2, 5.5, SLOT, .25, .28).box(9.4, 11.8, 5.5, 5.85, SLOT, .25, .28)
    w.win(3.5, 7, 1.4, 2.9, 4, frame='#4a4a48', glass='#3f4a50', o=.06).win(14.2, 17.8, 1.4, 2.9, 4, frame='#4a4a48', glass='#3f4a50', o=.06).win(7.9, 8.8, 1.4, 2.9, frame='#4a4a48', glass='#3f4a50', o=.3).win(12.5, 13.4, 1.4, 2.9, frame='#4a4a48', glass='#3f4a50', o=.3).win(9.5, 10.1, 1.4, 2.9, frame='#e6e2d8', glass='#3f4a50', o=.3).win(11.1, 11.7, 1.4, 2.9, frame='#e6e2d8', glass='#3f4a50', o=.3)
    w.win(7.9, 8.7, 3.85, 4.7, frame='#e6e2d8', glass='#9aa4a6', o=.3).win(9.9, 11.7, 3.85, 4.7, 2, frame='#e6e2d8', glass='#9aa4a6', o=.3).win(12.5, 13.3, 3.85, 4.7, frame='#e6e2d8', glass='#9aa4a6', o=.3).box(10.1, 11.05, 0, .9, '#8f8b82', .25, .9, 'concrete').panel(10.15, 11, .9, 2.9, '#a9a79f', 'panel', .3)
    PAINT[78] = CREAM78
    # ---- 1272: the thrift store's long white side wall with a blue stripe, a dark top edge and the shingle roof of its front corner
    w = Wall(1272, 7, 4, 0, 1.28, 1.13); w.panel(4, 36.5, 0, 5.7, '#dcdcda').box(4, 32, 4, 4.25, '#2f5f9e', .03, .06).box(4, 32, 5.5, 5.7, '#3d4f66', 0, .12).box(31.8, 36.5, 4.2, 5.7, '#3a3d42', 0, .5, 'shingle')
    # ---- 1710: a small brick restaurant: a wide curtained window and a coral door under a coral canopy, a tan rounded top above
    CORAL = '#d9705a'
    w = Wall(1710, 7, 1, 0, 1.1); w.panel(1, 8.4, 0, 3.05, '#8a5546', 'brick').win(2.5, 6, 1.45, 2.45, 3, frame='#c9bfb0', glass='#d9d6cc', o=.07).door(1.25, 2, 0, 2.3, CORAL, 1).box(.4, 8.6, 3.05, 3.4, CORAL, 0, 1.2).box(1, 8.4, 3.4, 5.6, '#d9b877', -.3, .05, 'stucco').box(1, 8.4, 5.55, 5.7, CORAL, -.3, .1).box(7.55, 7.9, 4.9, 5.3, '#b39a66', .05, .08)
    # ---- 74 wall 1: tan-red brick with paler bands and a small plaque (the grocery's short Lincoln Street corner)
    w = Wall(74, 1); w.panel(0, 7.6, 0, 6.84, '#94705f', 'brick').panel(1, 1.5, 2.2, 2.6, '#d9d6d0', 'panel', .06)
    for h in (1.95, 3.3, 4.6, 5.9): w.box(0, 7.6, h, h + .14, '#b39686', .03, .05, 'brick')
    # ---- 3877: a two-storey pale clapboard house on Lincoln Street with a turquoise shop under a flat canopy, a stone and orange restaurant front beside it and a pink board wing behind
    TRQ, ORG, PINK, GLS = '#45b4d2', '#cf5a30', '#e3aca0', '#566068'
    def up(w, a, b, lo, hi, mid=0):      # an upper window above the listed height: a white frame and dark glass as thin boxes
        w.box(a - .1, b + .1, lo - .1, hi + .1, '#dfe5e2', .03, .07).box(a, b, lo, hi, GLS, .07, .09)
        if mid: w.box((a + b) / 2 - .05, (a + b) / 2 + .05, lo, hi, '#dfe5e2', .09, .11)
        w.box(a, b, (lo + hi) / 2 - .04, (lo + hi) / 2 + .04, '#dfe5e2', .09, .11)
    w = Wall(3877, 0); w.door(.5, 1.5, 0, 2.45, '#2a3f8f').door(10.2, 11.2, .35, 2.6, '#e4e6e4', 1).box(10.1, 11.3, 0, .35, '#8a8c8a', 0, .8, 'concrete').box(9.6, 11.8, 2.85, 3.3, '#8fa09c', 0, .7, 'shingle').win(13.1, 14.4, 1.4, 2.3, 2, frame='#dfe5e2', glass=GLS).win(17.6, 18.7, 1.5, 2.2, 2, frame='#dfe5e2', glass=GLS).box(5.6, 7.5, 1.4, 1.9, '#2e2f31', .03, .25).box(7.9, 8.7, 1.5, 2.7, '#8d9496', .03, .3).box(2.3, 2.42, 0, 6.3, '#aebcb9', .03, .13).box(8.15, 8.27, 2.7, 6.3, '#7c8482', .03, .1)
    for a, b, m in ((1, 2, 0), (4.6, 6.7, 1), (12.7, 13.6, 0), (14.9, 15.7, 0), (17.5, 18.5, 0)): up(w, a, b, 4.1, 5.5, m)
    w = Wall(3877, 1, 3.6, 0, 1.447, 1.17); w.panel(3.6, 10.3, 0, 2.6, TRQ).box(3.6, 10.35, 2.6, 2.9, '#7fcbe0', 0, 1.3).win(4.2, 5.4, .5, 2.1, 2, frame='#e8eef0', glass=GLS).door(5.6, 6.2, 0, 2.1, '#e8eef0', 1).win(6.5, 7.9, .5, 2.1, 2, frame='#e8eef0', glass=GLS).door(8, 8.6, 0, 2.1, '#e8eef0', 1).win(9.3, 9.9, 1.6, 2.1, 2, frame='#e8eef0', glass=GLS)
    for a, b in ((4.45, 5.05), (6.2, 6.9), (8.6, 9.2)): w.box(a, b, 3.6, 4.6, GLS, .07, .09).box(a - .07, b + .07, 3.53, 4.67, '#dfe5e2', .03, .07).box(a, b, 4.07, 4.13, '#dfe5e2', .09, .11)
    w.panel(10.4, 11.3, 0, 1.9, '#e6e6e2').panel(11.3, 16.8, 0, 2.2, '#8c8676', 'rubble', .12).box(11.9, 13.1, .3, 1.75, '#2b2622', .12, .15).box(14.6, 16, .3, 1.75, '#2b2622', .12, .15).door(13.5, 14.2, 0, 1.9, '#6e2a22').skirt(11.2, 16.9, 2.2, 3.3, ORG, .9, 11.5, 16.6).box(13.3, 16.8, 3.3, 4.4, ORG, -.3, .1, 'stucco').box(11.3, 13.3, 3.3, 3.75, ORG, -.3, .1, 'stucco').box(13.95, 14.55, 3.4, 5.4, '#2a2624', .1, .35)
    w = Wall(3877, 2, 1.2, 0, 1.24); w.panel(1.2, 3.1, 0, 3.24, '#8c8676', 'rubble', .05).panel(3.1, 21.5, 0, 3.24, PINK, 'siding').win(16.2, 17.9, 1.9, 2.95, 2, frame='#b9857a', glass=GLS).win(20, 20.7, 1.8, 2.4, frame='#b9857a', glass=GLS).box(3.1, 21.5, 3.1, 3.24, '#d8dcd8', 0, .3).hedge(5, 12, 0, 1.6, '#4a5a3a', .4, 1.6).hedge(13.5, 16, 0, .9, '#3f5a36', .4, 1.4)
    w = Wall(3877, 3); w.panel(0, 7.9, 0, 4.02, PINK, 'siding').win(2.7, 5.2, .6, 2.1, 3, frame='#b9857a', glass=GLS)
    # ---- 1230: the pale blue metal furniture hall on US 101: a low glazed front under a deep white canopy, round shrubs before it
    w = Wall(1230, 7, -1.3, 0, 1.1, 1.25); w.panel(-1.3, 22.2, 0, 2.3, '#b4bec6').win(.2, 8.6, .45, 2.1, 6, frame='#3a4046', glass='#39434b').door(8.8, 9.9, .15, 2.1, '#3a4046', 1).win(10.2, 21.6, .45, 2.1, 8, frame='#3a4046', glass='#39434b').box(-1.3, 22.2, 2.3, 3, '#e6eaec', 0, 1.6).hedge(5, 8, 0, 1.1, '#2f4a2c', .7, 1.9).hedge(10.4, 12.2, 0, 1, '#2f4a2c', .7, 1.9).hedge(16, 19, 0, 1.1, '#2f4a2c', .7, 1.9)
    PAINT[1230] = '#a3b9ca'
    # ---- 1344: the six-sided bank: grey pebble piers at the corners, tan walls, windows with pale blinds, a deep roof edge with fins all round
    for e, L in enumerate([10.09, 10.28, 9.76, 10.41, 9.82, 10.57]):
        w = Wall(1344, e); w.panel(0, 1.5, 0, 5.5, '#7f7c74', 'concrete', .08).panel(L - 1.5, L, 0, 5.5, '#7f7c74', 'concrete', .08).win(L / 2 - 1.6, L / 2 + 1.6, 3.7, 4.4, 3, frame='#4a4238', glass='#59636a').box(-.87, L + .87, 5.45, 6.5, '#a8946f', 0, 1.5, 'stucco').hedge(1.5, L - 1.5, 0, .8, '#3a5231', .5, 1.6)
        if e == 5: w.win(2, L / 2 - 1.3, .9, 2.5, 2, frame='#4a4238', glass='#c3cace').door(L / 2 - .9, L / 2 + .9, 0, 2.4, '#4a4238', 1).win(L / 2 + 1.3, L - 2, .9, 2.5, 2, frame='#4a4238', glass='#c3cace')
        else: w.win(2, L - 2, .9, 2.5, 5, frame='#4a4238', glass='#c3cace')
        for k in range(int(L + 1.6)): w.box(-.8 + k, -.68 + k, 5.5, 6.45, '#8a7856', 1.5, 1.56)


def split(C):
    """The inn's two-storey front, on the street side of a line across building 228."""
    for c in C.values():
        B = c.get('b', []); b = next((b for b in B if b['i'] == 228), None)
        if not b or any(q['i'] == 90228 for q in B): continue
        p = b['p']; P = [p[k:k + 2] for k in range(0, len(p), 2)]; u, v = P[2], P[3]; t = ((P[6][0] - u[0]) * (v[0] - u[0]) + (P[6][1] - u[1]) * (v[1] - u[1])) / math.dist(u, v) ** 2; X = [round(u[0] + (v[0] - u[0]) * t, 2), round(u[1] + (v[1] - u[1]) * t, 2)]
        front = [P[6], X, P[3], P[4], P[5]]; rest = P[:3] + [X] + P[6:]; L = math.dist(X, P[3]); wide = math.dist(P[3], P[4]); d = [(P[3][k] - X[k]) / L for k in (0, 1)]; m = [(X[k] + P[3][k]) / 2 + (P[4][k] - P[3][k]) / 2 for k in (0, 1)]
        b['p'] = [v for q in rest for v in q]
        B.append({**{k: b[k] for k in ('g', 'gm', 's', 'rc', 'mt')}, 'i': 90228, 'p': [v for q in front for v in q], 'c': '#85745f', 'f': 2, 'e': 6.4, 'tp': 8.2, 'r': {'t': 'g', 'r': [[round(m[0], 3), round(m[1], 3), round(L + 1.2, 1), round(wide + 1.2, 1), round(math.atan2(d[1], d[0]), 3), 8.3, 0]]}, 'en': b.pop('en', [])})


def rect(P, d, t0, t1, o0, o1):
    """Corners of a rectangle beside a wall through P that runs along d: t along it, o out from it. Its edges: 0 behind, 1 the left end, 2 in front, 3 the right end."""
    n = (d[1] * -1, d[0]); n = (-n[0], -n[1]) if n[0] * -.855 + n[1] * -.52 < 0 else n; return [[round(P[k] + d[k] * t + n[k] * o, 2) for k in (0, 1)] for t, o in ((t1, o0), (t0, o0), (t0, o1), (t1, o1))]


def rebuild(C):
    """Two places by First and Marine Drive with more than one building where the map had one. 11490: a new workshop in the shape of an L with a small office (it had the outline of what stood there before).
    437: a garage with a flat roof, and a house with a gable to the street on its corner."""
    for c in C.values():
        B = c.get('b', []); at = {b['i']: b for b in B}; ang = lambda d: round(math.atan2(d[1], d[0]), 3)
        def roof(q, long, w, l, top): return {'t': 'g', 'r': [[round(sum(v[0] for v in q) / 4, 3), round(sum(v[1] for v in q) / 4, 3), round(l + .8, 1), round(w + .8, 1), long, top, 0]]}
        if 11490 in at and 91490 not in at:
            b = at[11490]; P, Q = b['p'][4:6], b['p'][6:8]; L = math.dist(P, Q); d = [(Q[k] - P[k]) / L for k in (0, 1)]; n = (d[1] * -1, d[0]); base = {**{k: b[k] for k in ('g', 'gm')}, 's': 'industrial', 'c': BLUE, 'rc': '#dfe4e8', 'mt': 'metal'}
            m, w, o = rect(P, d, -6.3, 15.5, -13.4, 0), rect(P, d, -18.8, -6.3, -13.4, 10.7), rect(P, d, 15.52, 18, -4, 0); flat = lambda q: [v for u in q for v in u]
            b.update(base, p=flat(m), e=4.8, tp=7.2, f=1, r=roof(m, ang(d), 13.4, 21.8, 7.2)); b.pop('en', None)
            B += [{**base, 'i': 91490, 'p': flat(w), 'e': 4.8, 'tp': 7.2, 'f': 1, 'r': roof(w, ang(n), 12.5, 24.1, 7.25)}, {**base, 'i': 91491, 'p': flat(o), 'e': 2.8, 'tp': 2.8, 'f': 1, 'r': {'t': 'f', 'u': []}}]
        if 437 in at and 90437 not in at:
            b = at[437]; p = [b['p'][k:k + 2] for k in range(0, 12, 2)]; u, v = p[2], p[3]; e, f = p[5], p[0]; den = (v[0] - u[0]) * (f[1] - e[1]) - (v[1] - u[1]) * (f[0] - e[0]); t = ((e[0] - u[0]) * (f[1] - e[1]) - (e[1] - u[1]) * (f[0] - e[0])) / den; X = [round(u[k] + (v[k] - u[k]) * t, 2) for k in (0, 1)]
            q = [X, p[3], p[4], p[5]]; w, l = math.dist(p[4], p[5]), math.dist(p[3], p[4]); d = [(p[4][k] - p[3][k]) / l for k in (0, 1)]; g = b['g']
            B.append({'i': 90437, 'p': [v for u in q for v in u], 'g': g, 'gm': b['gm'], 'e': 3.8, 'tp': 6.4, 's': 'store', 'c': '#dcdcd6', 'rc': '#55585a', 'f': 1, 'mt': 'siding', 'r': roof(q, ang(d), w, l, 6.5)}); b['p'] = [v for u in p[:3] + [X] for v in u]; b.pop('en', None); b.pop('bk', None)
        if 5002 in at and 95002 not in at:   # by the Truck Route: the two-storey house that the map left out
            b = at[5002]; q = [[-1132.4, -279], [-1142.3, -285.8], [-1147.9, -277.6], [-1138, -270.8]]; d = (.826, .564)
            B.append({'i': 95002, 'p': [v for u in q for v in u], 'g': b['g'], 'gm': b['gm'], 'e': 5.5, 'tp': 7.4, 's': 'house', 'c': '#8f9aa3', 'rc': '#57534c', 'f': 2, 'mt': 'siding', 'r': roof(q, ang(d), 9.9, 12, 7.5)})
        if 340 in at: at[340]['tp'] = at[340]['r']['r'][0][5] = 9.5     # its roof stays below the stepped front, as in the photo
        if 71 in at and 90071 not in at:     # the bank: a low part with the drive-through, two storeys on the corner; the line between them is the step at the back
            b = at[71]; p = [b['p'][k:k + 2] for k in range(0, 20, 2)]; L = math.dist(p[1], p[2]); u = [(p[2][k] - p[1][k]) / L for k in (0, 1)]; t = sum((p[6][k] - p[1][k]) * u[k] for k in (0, 1)); X = [round(p[1][k] + u[k] * t, 2) for k in (0, 1)]; flat = {'t': 'f', 'u': []}
            B.append({'i': 90071, 'p': [v for q in (X, *p[2:7]) for v in q], 'g': b['g'], 'gm': b['gm'], 'e': 8.3, 'tp': 8.3, 's': 'store', 'c': b['c'], 'rc': b['rc'], 'f': 2, 'mt': 'brick', 'r': flat, 'bk': [2, 3, 4]}); b.update(p=[v for q in (p[0], p[1], X, *p[7:]) for v in q], tp=4.5, r=flat, bk=[0, 2, 3, 4, 5])
        if 437 in at: at[437].update(c='#dcdcd6', rc='#e6e6e4', mt='brick')
        if 418 in at: at[418].update(c='#8f8d86', rc='#dcdcda', mt='concrete', r={'t': 'f', 'u': []}); at[418].pop('en', None); at[418].pop('bk', None)
        if 266 in at:
            b = at[266]; p = [b['p'][k:k + 2] for k in range(0, 8, 2)]; d = [(p[2][k] - p[1][k]) / math.dist(p[1], p[2]) for k in (0, 1)]; vault = lambda s: [round(sum(p[j][0] * z for j, z in s), 3), round(sum(p[j][1] * z for j, z in s), 3), 42, 22.4, ang(d), 8.9, 0]
            b.update(c='#d9dad6', rc='#cfd1d0', mt='brick', s='store', e=7.4, tp=8.9, r={'t': 'g', 'r': [vault(((0, .375), (1, .125), (2, .125), (3, .375))), vault(((0, .125), (1, .375), (2, .375), (3, .125)))]}); b.pop('en', None)


BLUE = '#2c4678'


def sheds():
    """Workshops and shops by the west end of First Street and Marine Drive."""
    # ---- 11490, 91490, 91491: dark blue ribbed metal, pale blue garage doors, white corners
    PALE, EDGE = '#c3d2e0', '#dde3e8'; w = Wall(11490, 2, -6.3); w.panel(-6.3, 15.5, 0, 4.8, BLUE, 'metal').box(-6.3, 15.5, 0, .12, '#a9a9a4', 0, .1, 'concrete').box(-6.3, 15.5, 4.62, 4.8, EDGE, 0, .14)
    for a, b in ((-5.3, -.9), (.5, 3.8), (4.2, 7.6), (8, 11.4), (11.8, 15.1)): w.box(a - .12, b + .12, .05, 4.45, '#c6d3df', .02, .07).box(a, b, .05, 4.33, PALE, .05, .1, 'siding')
    for a in (-6.25, -.3, 15.35): w.box(a, a + .12, 0, 4.7, EDGE, .03, .12)
    for i, e, L in ((11490, 0, 21.8), (11490, 1, 13.4), (11490, 3, 13.4), (91490, 0, 12.5), (91490, 1, 24.1), (91491, 0, 2.48), (91491, 1, 4), (91491, 3, 4)): Wall(i, e).panel(0, L, 0, 7, BLUE, 'metal').box(0, .12, 0, 2.7, EDGE, .02, .1).box(L - .12, L, 0, 2.7, EDGE, .02, .1)
    w = Wall(91490, 2); w.panel(0, 12.5, 0, 4.8, BLUE, 'metal').gable(0, 12.5, 4.8, 7.2, BLUE, 6.25, .3, '#dfe4e8', EDGE).win(5.7, 6.8, 5.9, 6.6, 2, frame='#8c9aa8').box(2.6, 2.8, 1.9, 2.4, '#8c9298', 0, .1).box(8.6, 8.8, 1.9, 2.4, '#8c9298', 0, .1).door(10.95, 11.95, .05, 2.15, PALE).box(12.38, 12.5, 0, 4.7, EDGE, .02, .12).box(0, .12, 0, 4.7, EDGE, .02, .12)
    Wall(91490, 3).panel(0, 24.1, 0, 4.8, BLUE, 'metal').box(5, 9.6, .05, 4.45, '#c6d3df', .02, .07).box(5.12, 9.48, .05, 4.33, PALE, .05, .1, 'siding').box(0, 10.7, 4.62, 4.8, EDGE, 0, .14)
    Wall(91491, 2).panel(0, 2.48, 0, 2.8, BLUE, 'metal').door(.05, .95, .05, 2.1, PALE).win(1.3, 2.2, 1.2, 2.1, frame=EDGE).box(0, 2.48, 2.65, 2.8, EDGE, 0, .12)

    # ---- 266: white painted blocks; a parts shop with black window walls under a steep tiled awning on its corner; seen on the other shops of the front: only that they have green awnings
    BLOCK, RED, TILE = '#d9dad6', '#8f2f28', '#2f4a63'; w = Wall(266, 1); w.panel(10.8, 41.9, 0, 8, BLOCK, 'stucco').panel(0, 10.8, 0, 8, '#232323', 'plaster')
    def shop(w, a, b, cuts):
        for p, q in cuts: w.win(p, q, 1.1, 4.7, 1, 1, '#2a2a2a', '#5d5c56', .06)
        w.box(a, b, .75, .95, RED, 0, .1).box(a, b, 4.8, 5.1, RED, 0, .75).skirt(a, b, 5.1, 6.4, TILE, .75, a, b).box(a, b, 6.4, 6.5, RED, 0, .1); n = round((b - a) / 1.5)
        for k in range(n): w.box(a + (b - a) * k / n + .06, a + (b - a) * (k + 1) / n - .06, 6.55, 6.95, '#c9c9c4', 0, .08)
    shop(w, 0, 10.8, ((.7, 5.3), (5.5, 10.4)))
    for a, b in ((13.7, 16.2), (19.5, 21.7), (24.8, 27.1), (29.9, 32), (34.7, 36.7)): w.box(a - .1, b + .1, 3, 4.65, RED, 0, .05).win(a, b, 3.1, 4.55, 4, 4, RED, '#4b4a45', .07)
    w.box(13.75, 14.9, 3.15, 4.5, RED, .05, .085).panel(19.6, 20.6, 3.15, 4.1, '#a08a6e', 'planks', .1)      # one half boarded with red, the next with bare wood
    for a in (17.9, 24.3, 33.4): w.box(a - .2, a + .2, 6.35, 6.7, '#6b5a4c', 0, .25).box(a - .05, a + .05, .5, 6.4, '#a5a49c', .02, .12)
    w.sign(5.2, 9.6, 5.5, 6.1, .78); w = Wall(266, 0); w.panel(0, 31, 0, 8, BLOCK, 'stucco').panel(31, 45, 0, 8, '#232323', 'plaster'); shop(w, 31, 45, ((31.5, 34.6), (36.6, 40.4), (40.6, 44.4))); w.door(34.9, 36.2, .1, 2.6, RED, 1)
    for a in (.5, 10.7, 20.9): w.box(a, a + 9.7, .9, 1.05, '#c9c9c4', 0, .06).win(a + .3, a + 4, 1.1, 3.6, 3, 1).door(a + 4.3, a + 5.4, .1, 2.6, '#3a4a40', 1).win(a + 5.7, a + 9.4, 1.1, 3.6, 3, 1).box(a, a + 9.7, 3.8, 4, '#2f5140', 0, 1).skirt(a, a + 9.7, 4, 5.1, '#2f5140', 1, a, a + 9.7)
    Wall(266, 2).panel(0, 45.4, 0, 8, BLOCK, 'stucco'); Wall(266, 3).panel(0, 41.9, 0, 8, BLOCK, 'stucco')

    # ---- 418: grey cement, red frames and red boards under the windows, the door across the cut corner
    GREY, R2 = '#8f8d86', '#8e2c27'; w = Wall(418, 1); w.panel(0, 13, 0, 5, GREY, 'concrete').box(.35, 12.65, .15, 1.2, R2, 0, .05).box(.35, 12.65, 2.58, 2.7, R2, 0, .12)
    for a, b, c in ((.35, 2.4, 0), (2.5, 4.3, 0), (4.4, 6.2, 0), (6.3, 8.1, 0), (8.2, 9.8, 0), (9.9, 12.6, 1)): w.win(a, b, 1.2, 2.58, 1, 1, R2, '#b9b9b2' if c else '#4b5054')
    w.box(8.6, 10, 3.55, 4.85, '#a3a199', 0, .08)
    Wall(418, 2).panel(0, 3.3, 0, 5, GREY, 'concrete').box(0, 3.3, 2.55, 2.85, '#6d3a2f', 0, .3).win(.1, .95, .9, 2.45, 1, 1, R2).door(1.08, 2.1, .1, 2.4, R2, 1).win(2.25, 3.1, .9, 2.45, 1, 1, R2)
    Wall(418, 3).panel(0, 12.5, 0, 5, GREY, 'concrete').win(2.4, 5.6, .95, 2.75, 3, 1, R2).box(3.2, 6.8, 3.2, 4.3, '#dcdcd4', 0, .08)
    Wall(418, 0).panel(0, 14.9, 0, 5, GREY, 'concrete').panel(3.2, 3.9, 1.6, 2.4, '#a29f97', o=.05).win(11.6, 12.8, 1.2, 2.2, 1, 1, '#77756e'); Wall(418, 4).panel(0, 15.2, 0, 5, GREY, 'concrete').door(2, 3, .1, 2.3, R2).box(4.6, 5.6, 2.6, 3.4, '#dcdcd4', .3, .36)

    # ---- 437: the white garage behind it, 90437: the little house with turquoise trim
    WH, TEAL = '#dcdcd6', '#4f9a9c'; w = Wall(437, 2); w.panel(0, 17.8, 0, 6, WH, 'stucco').win(4.7, 5.8, .9, 2.5, 3, 4).door(6.1, 7, .1, 2.2, '#8f8d86', 1)
    for a in (.8, 7.4, 11.6): w.box(a - .1, a + 3.1, 0, 2.9, '#c9c9c2', 0, .05).box(a, a + 3, 0, 2.8, '#e2e2dc', .04, .08, 'siding')
    for a in (7.4, 11.6): w.win(a + .15, a + 2.85, 1.1, 1.9, 6, 2, '#e2e2dc', o=.1)
    w = Wall(437, 1); w.panel(0, 16.9, 0, 6, WH, 'stucco')
    for a in (3.2, 5.2, 10.4, 13.6): w.win(a, a + 1.4, 1.4, 2.7, 4, 3)
    w = Wall(90437, 2); w.panel(0, 8.4, 0, 4, WH, 'siding').gable(0, 8.4, 3.2, 5.8, WH, 4.2, .3, '#55585a').win(.4, 2.9, .55, 2.45, 2, 1, TEAL, '#3c4144').win(5.5, 8, .55, 2.45, 2, 1, TEAL, '#3c4144').box(.2, 8.2, 2.5, 2.68, TEAL, 0, .1).box(0, .16, 0, 3, TEAL, .02, .1).box(8.24, 8.4, 0, 3, TEAL, .02, .1).door(3.15, 4.17, .1, 2.35, '#e4e4de', 1).door(4.23, 5.25, .1, 2.35, '#e4e4de', 1).sign(2.6, 5.8, 2.78, 3.3, .1).box(4.1, 4.3, 3.6, 3.8, '#5a4636', 0, .3)
    Wall(90437, 1).panel(0, 12.8, 0, 4, WH, 'siding').win(3, 4.2, 1, 2.2, 1, 2); Wall(90437, 3).panel(0, 12.8, 0, 4, WH, 'siding').win(5, 6.2, 1, 2.2, 1, 2)


# buildings that are whole models by now (src/regions/pa/landmarks), so their drawn walls below stay out of the map
MODELS = {49, 100, 224, 1235, 1236, 1984, 11520, 11521, 91235, 92235}
# 86 and 11521: roofs that slope down over the end walls as well; colour of the roof where the aerial photo has it wrong
ROOFS = {5441: ('#6d6252', ()), 86: ('#8a6655', (0, 1)), 460: ('#5a5d48', ()), 505: ('#5c6349', ()), 99: ('#3d3f43', ()), 100: ('#4a4a4b', ()), 11521: (None, (0, 1, 2, 3))}

# Colours of the edge of the roof, where it is not the pale one of the building's style
# houses that only need their real colour
south.PARTS[1344] = ((-475, 598), (.4475, .8943), [(0, [(1.79, 4.52), (11.86, 3.92), (16.39, -5.31), (11.09, -13.5), (0.68, -13.5), (-3.51, -4.62)], {}), (101344, [0, 1, 2, 9, 10, 11], dict(s='canopy', e=3.8, c='#b9a27c', rc='#8f8d86', r={'t': 'f', 'u': []}))])      # the bank on Lincoln Street: a six-sided hall set back under its roof edge, and the drive-through canopy
DOORS = {1344: [-475.34, 597.2, -.836, -.549, 1]}      # a door that goes to a wall of the new outline
south.LOOK[1344] = dict(c='#b9a27c', mt='stucco', tr='#9c8a66', rc='#8f8d86', e=5.5, tp=6.5, flat=1, rest=1)
PAINT = {5441: '#beb492', 1692: '#a8683c', 1693: '#a5c283'}
TRIMS = {5441: '#5a4a3c', 1692: '#8a3c35', 99: '#2b2f3a', 505: '#3a3d42', 100: '#56657c', 460: '#94321f', 400: '#4a3c32'}


def harbor():
    # ---- 460: a corner restaurant, teal under a deep red band, windows to the corner, a brick planter in front
    TEAL, RED = '#1f8f82', '#b53d25'; BAND = lambda w, a, b, red=RED: [w.box(a, b, 2.42, 3.68, red, -.3, .55, 'stucco')] + [w.box(a + .3 * k, a + .3 * k + .02, 2.42, 3.68, '#8d2e1a', .55, .57, 'stucco') for k in range(1, int((b - a) / .3))]
    for e, L in ((0, 10.47), (1, 6.69), (2, 1.09), (3, 9.18), (6, 1.34)): w = Wall(460, e); w.panel(0, L, 0, 3.6, TEAL); BAND(w, 0, L)
    w = Wall(460, 3); w.panel(0, 9.18, 0, 3.6, TEAL).door(7.5, 8.4, .05, 2.15, '#7c2b28'); BAND(w, 0, 9.18)
    w = Wall(460, 4, 488, 880, .0416, -.0416); w.panel(488, 733.2, 880, 795, TEAL)
    for a, b in ((494, 548), (554, 608), (612, 664), (670, 727)): w.win(a, b, 873, 824, frame=DARK, glass='#3b454b')
    w.t = (0, 0, 1, 1); BAND(w, 0, 10.2, '#863020'); w.box(.1, 10.1, 0, .32, '#7d5f55', .1, 1.2, 'brick').hedge(.2, 10, .3, .75, '#5f6d38', .3, 1.1).sign(2.6, 7.6, 2.62, 3.45, .62)
    w = Wall(460, 5, 138, 322, .061, -.045); w.panel(138, 270, 322, 244, TEAL).win(145, 185, 308, 274, 2, frame=DARK, glass='#3b454b').win(189, 230, 308, 274, 3, frame=DARK, glass='#3b454b').door(250, 266, 322, 274, DARK, 1).box(138, 226, 324, 319, '#5f6d38', .1, .5, 'carpet')
    w.t = (0, 0, 1, 1); BAND(w, 0, 8.05); w.bar(5.7, 6.4, .75, 1, '#7c4238', .05, .9).box(5.68, 5.73, 0, .78, '#7c4238', .88, .93).box(6.38, 6.43, 0, 1.02, '#7c4238', .88, .93)
    w = Wall(460, 7, 262, 326, .044, -.044); w.panel(262, 440, 326, 244, TEAL).box(262, 440, 336, 325, '#75594f', 0, .12, 'brick').box(285, 293, 293, 275, '#8d8f8c', .03, .07).box(405, 428, 319, 298, '#80888a', .03, .4).box(429, 437, 309, 298, '#80888a', .03, .2)
    w.t = (0, 0, 1, 1); BAND(w, 0, 7.83); w.sign(1.4, 6.4, 2.62, 3.45, .62)

    # ---- 246: the theater's sides, bare brick behind its white front
    for e, L in ((0, 43.11), (2, 43.1), (3, 13.77)): Wall(246, e).panel(0, L, 0, 9.3, '#7d6157', 'brick')
    Wall(246, 0).panel(0, 43.11, 0, 9.3, '#7d6157', 'brick').box(42, 43.11, 0, 8.4, '#cfcbc2', .02, .16, 'stucco').box(0, 42, 8.2, 8.42, '#8f8c86', -.3, .1)
    Wall(246, 2).panel(0, 43.1, 0, 9.3, '#7d6157', 'brick').box(0, 1.1, 0, 6.4, '#cfcbc2', .02, .16, 'stucco').box(1.1, 43.1, 6.2, 6.42, '#8f8c86', -.3, .1)

    # ---- 268: a row of shops in brown painted brick, red striped awnings, a white sign panel standing over the roof; the street falls to the right
    BR, RIB, SOFT, SHUT = '#77695f', '#7d3727', '#968875', '#9da099'; w = Wall(268, 1, 465, 371, .0333, -.0335); g = 985    # the second photo stands 985 dots on
    w.panel(465, 1741, 420, 232, BR, 'brick').box(465, 1741, 241, 236, '#9b968d', -.3, .1).box(465, 1741, 262, 260, '#695c53', 0, .06)
    w.win(497, 588, 345, 297, 2, frame=DARK).door(591, 625, 372, 297, '#1d2826', 1).box(631, 642, 337, 316, '#2b2a2a', .03, .08).box(630, 644, 308, 301, '#c9c8c0', .03, .06)
    w.box(649, 790, 290, 270, SOFT, .03, .1, 'stucco').win(649, 790, 346, 291, 3, frame='#3b3029', glass='#353c40').box(665, 780, 344, 336, '#a99f8c', .1, .13).box(649, 790, 379, 374, '#c5c0b4', 0, .06).box(638, 652, 270, 248, '#c08a4a', .1, .9).box(812, 957, 299, 276, SOFT, .03, .1, 'stucco')
    w.win(812, 853, 371, 300, frame=DARK).win(903, 957, 366, 300, frame=DARK).door(855, 877, 378, 322, DARK, 1).door(879, 901, 378, 322, DARK, 1).win(855, 901, 319, 301, 2, frame=DARK).box(792, 810, 381, 270, '#8a7468', .02, .1, 'brick')
    for a, b in ((495, 642), (972, g + 152), (g + 140, g + 338)):
        w.skirt(a, b, 291, 267, RIB, 1.25, a + 6, b - 6).box(a, b, 297, 291, '#70261f', 1.2, 1.25)
    w.t = (465, 833, .0333, -.0335)
    w.win(g - 6, g + 120, 838, 760, 4, frame=DARK, glass=SHUT).door(g + 126, g + 150, 853, 768, DARK, 1).win(g + 175, g + 270, 830, 760, 3, frame=DARK, glass='#6d706c').box(g + 250, g + 270, 829, 761, '#c6c5bd', .1, .14).box(g + 185, g + 200, 826, 802, '#24483f', .1, .16)
    w.panel(g + 275, g + 333, 858, 793, '#64594f', o=.05).door(g + 305, g + 330, 853, 795, '#c3c2ba', 1)
    for a, b in ((358, 495), (522, 638), (663, 742)): w.win(g + a, g + b, 808, 759, 3 if b - a > 90 else 2, frame='#4d3f35', glass=SHUT if a != 522 else '#4d5558').box(g + a - 5, g + b + 4, 813, 809, '#5d4f45', .02, .14)
    w.box(g + 455, g + 477, 807, 795, '#2c7a55', .1, .13).box(g + 555, g + 592, 798, 777, '#2b3b41', .1, .13)
    w.panel(g + 333, 1741, 930, 852, '#a98f89', o=.06).box(1712, 1741, 795, 733, '#b9b8ae', .15, .5).box(1715, 1738, 773, 758, '#444b47', .5, .52)
    w.box(g + 67, g + 250, 726, 683, '#a7a096', -.3, .22, 'stucco').box(g + 90, g + 228, 726, 668, '#a7a096', -.3, .25, 'stucco').box(g + 88, g + 230, 670, 666, '#7b6055', -.32, .34).box(g + 65, g + 90, 685, 681, '#7b6055', -.32, .34).box(g + 228, g + 252, 685, 681, '#7b6055', -.32, .34)
    w.box(g + 92, g + 226, 704, 672, '#d2d0c9', .25, .28, 'stucco').box(g + 92, g + 226, 723, 710, '#d2d0c9', .25, .28, 'stucco').box(g + 72, g + 86, 722, 689, '#d2d0c9', .22, .27, 'stucco').box(g + 232, g + 246, 722, 689, '#d2d0c9', .22, .27, 'stucco')
    for k, (x, bits) in enumerate(((149, '1'), (155, '9'), (161, '2'), (167, '0'))):      # a made-up year, in bars
        X = g + x; T, M, O = 677, 680.5, 684
        if bits != '1': w.box(X, X + 4, T + .8, T, '#6c6862', .28, .3).box(X, X + 4, O, O - .8, '#6c6862', .28, .3)
        if bits in '92': w.box(X, X + 4, M + .4, M - .4, '#6c6862', .28, .3)
        if bits in '90': w.box(X, X + .8, M if bits == '9' else O, T, '#6c6862', .28, .3)
        if bits == '2': w.box(X, X + .8, O, M, '#6c6862', .28, .3).box(X + 3.2, X + 4, M, T, '#6c6862', .28, .3)
        else: w.box(X + 3.2 * (bits != '1') + 1.6 * (bits == '1'), X + 4 - 1.6 * (bits == '1'), O, T, '#6c6862', .28, .3)
    w.sign(g + 100, g + 218, 702, 687, .3)
    w = Wall(268, 0); w.panel(0, 18.31, 0, 3, BR, 'brick').win(2.2, 3.2, 1.35, 1.7, frame=DARK).win(11, 12.3, 1.35, 1.7, frame=DARK).box(0, 18.31, 2.05, 2.3, '#9b968d', -.3, .1)

    # ---- 400: dark brown brick with a stepped white top, four pairs of windows, and a black awning that swells into an arch at the right
    BRK, CAP, GREEN, BLK = '#5b4638', '#d9dad6', '#33494a', '#1d1e20'; w = Wall(400, 3, 68, 893, .0251, -.021); w.panel(68, 697, 893, 640, '#33302e'); w.box(68, 697, 770, 500, BRK, -.3, .2, 'brick'); P2 = 372
    TOP = [(68, 104, 497, 497), (104, 122, 509, 509), (122, 344, 485, 470), (344, 352, 460, 460), (352, 396, 449, 449), (396, 404, 460, 460), (404, 635, 470, 473), (635, 662, 490, 490), (662, 697, 477, 477)]
    for a, b, p, q in TOP:
        n = 6 if p != q and p == 485 else 1
        for k in range(n):
            y = p + (q - p) * (k + .5) / n; c, d = a + (b - a) * k / n, a + (b - a) * (k + 1) / n; w.box(c, d, 520, y, BRK, -.3, .2, 'brick').box(c, d, y + 1, y - 5, CAP, -.34, .28)
    w.box(347, 403, 508, 490, '#3b3a38', .2, .24).box(349, 401, 506, 492, '#c6c1b2', .24, .27)
    w.box(68, 697, 528, 516, GREEN, .2, .75, 'stucco').box(68, 697, 541, 528, GREEN, .2, .6, 'stucco').box(68, 697, 517, 514, CAP, .2, .8).box(68, 697, 558, 547, '#6f7776', .2, .35, 'stucco')
    at = 68
    for a, b in ((97, 207), (245, 357), (395, 510), (548, 668)):
        w.box(at, a, 611, 604, CAP, .2, .3).box(a, b, 603, 595, CAP, .2, .3).box(a, a + 5, 611, 595, CAP, .2, .3).box(b - 5, b, 611, 595, CAP, .2, .3); at = b
        m = (a + b) / 2; w.box(a + 8, b - 7, 679, 604, BLK, .2, .24); blind = '#98a19c'
        w.win(a + 12, m - 5, 676, 609, 1, 2, BLK, blind if a != 395 else '#55605f', .3).win(m + 5, b - 11, 676, 609, 1, 2, BLK, blind if a > 300 else '#4c5659', .3).box(a, b - 1, 688, 681, '#3e5663', .2, .4).box(a + 5, a + 11, 693, 688, '#3e5663', .2, .35).box(b - 13, b - 7, 693, 688, '#3e5663', .2, .35)
    w.box(at, 697, 611, 604, CAP, .2, .3)
    for a, b in ((62, 90), (125, 152), (388, 422), (682, 697)): w.panel(a, b, 893, 770, '#54342b', 'brick', .1)
    w.door(93, 122, 893, 790, '#231d1a').win(155, 386, 876, 782, 3, frame=BLK, glass='#474a4d').box(155, 388, 893, 877, '#5c382d', 0, .22, 'brick').win(424, 440, 880, 782, frame=BLK).door(445, 480, 893, 788, BLK, 1).door(484, 519, 893, 788, BLK, 1).win(537, 680, 852, 776, 2, frame=BLK, glass='#474a4d').panel(537, 680, 880, 853, '#22302f', o=.08).box(533, 682, 893, 880, '#5c382d', 0, .2, 'brick').box(133, 146, 850, 832, '#7a5a3a', .1, .14)
    w.t = (0, 0, 1, 1); ARC = 14.72
    def awning(w, a, b, off):
        w.box(a, b, 2.75, 3.55, BLK, 0, 1.75, 'stucco').skirt(a, b, 3.55, 3.9, '#3a3c3f', 1.75, a, b)
    def barrel(w, off, L, y):
        n = 30; R, r = 2.4, 1.85
        for k in range(n):
            x0, x1 = -R + 2 * R * k / n, -R + 2 * R * (k + 1) / n; m = (x0 + x1) / 2; hi, lo = y + math.sqrt(R * R - m * m), y - .2 + (.2 + math.sqrt(r * r - m * m) if abs(m) < r else 0); a, b = ARC + x0 - off, ARC + x1 - off
            if b > .01 and a < L - .01:
                w.box(a, b, lo, hi, BLK, 0, 1.9, 'stucco')
                if abs(m) < r: w.box(a, b, y - .2, lo, '#55534f', .2, .3, 'stucco')
    awning(w, 0, ARC - 2.38, 0); barrel(w, 0, 15.79, 2.95); w.sign(1.2, 5.2, 2.84, 3.46, 1.8).sign(6.2, 10.6, 2.84, 3.46, 1.8)
    # its side to the parking lot: blue boards with a painted view of the harbor (our own picture) in a green frame
    SIDE = '#6f8798'; w = Wall(400, 2); w.panel(0, 43.14, 0, 6.3, SIDE, 'siding').box(15.4, 43.14, 5.5, 9.35, SIDE, -.3, .19, 'siding').box(0, 15.4, 5.4, 6.5, SIDE, -.3, .19, 'siding').box(15.4, 43.14, 9.35, 9.5, '#8b9196', -.32, .26).box(0, 15.4, 6.5, 6.62, '#8b9196', -.32, .26)
    for a, b in ((26.7, 28.3), (29.6, 31.1)): w.box(a, b, 5.35, 6.45, '#dddcd6', .19, .24).box(a + .1, (a + b) / 2 - .05, 5.47, 6.33, '#4a555c', .24, .26).box((a + b) / 2 + .05, b - .1, 5.47, 6.33, '#4a555c', .24, .26)
    a, b = 21, 38.9; w.box(a, b, .5, 5.15, '#2f8a72', .02, .1, 'stucco').box(a + .3, b - .3, .75, 4.92, '#4f9fd0', .1, .12, 'stucco').box(a + .3, b - .3, 4.35, 4.92, '#7fbbdd', .12, .13, 'stucco').box(a + .3, b - .3, .75, 3.95, '#1f6fb0', .12, .13, 'stucco')
    for k in range(24): x = a + .3 + k * (b - a - .6) / 24; h = .18 + .12 * math.sin(k * .9) + .1 * math.sin(k * 2.3); w.box(x, x + .73, 3.95, 4.05 + h, '#5b7f9e', .13, .14, 'stucco')      # the far shore
    for k in range(16): x = b - 6.7 + k * .4; w.box(x, x + .4, .75, .95 + k * .075, '#4b7a43', .14, .16, 'stucco')      # a green point at the right with firs
    for k in range(9): x = b - 4 + k * .42; w.box(x, x + .16, 1.3 + k * .06, 2.3 + .1 * (k % 3) + k * .06, '#234b34', .16, .18, 'stucco')
    for k in range(12): x = a + .3 + k * .42; w.box(x, x + .42, .75, 3.5 - k * .22, '#6d7f6a', .14, .16, 'stucco').box(x + .08, x + .3, 1 + .13 * (k % 4), 1.3 + .13 * (k % 4), ('#d9d2c2', '#b45a44', '#e4e2da')[k % 3], .16, .18, 'stucco')      # the town on its hill
    for x, h, q in ((28.6, 3.2, 1.6), (32.4, 3, 1), (30.4, 2.3, 1.1)): w.box(x, x + q, h, h + .12, '#22313f', .13, .16, 'stucco').box(x + q * .55, x + q * .8, h + .12, h + .34, '#e8e6df', .13, .16, 'stucco')
    w.box(26, 27.5, 2.55, 2.72, '#efeee8', .13, .16, 'stucco').box(26.3, 27.1, 2.72, 2.95, '#efeee8', .13, .16, 'stucco').box(33.6, 35, 1.5, 1.62, '#c9b79a', .16, .19, 'stucco').box(33.9, 34.7, 1.62, 1.95, '#e6e2d6', .16, .19, 'stucco')
    w.box(39.7, 41.2, 1, 2.2, '#d6d5cf', .03, .06).box(39.85, 41.05, 1.15, 2.05, '#8f9aa3', .06, .07)

    # ---- 357 and 295: one front over two shops, ribbed slate blue round an orange line and a white panel with dark diamonds, a black canopy along both
    def gallery(i, e, L, lo, hi, left):
        w = Wall(i, e, 0, 0 if left else .27);      # the pavement is higher there, the front is level
        w.panel(0, L, 0, 5.6, '#2a2523').box(0, L, 2.6, 5.75, '#46505a', -.3, .06, 'stucco')
        a, b = (lo, L) if left else (0, hi); w.box(a, b, 3.3, 5.3, '#874626', .06, .09, 'stucco'); c, d = (a + .27, L) if left else (0, b - .27); w.box(c, d, 3.3, 5.05, '#b9b3ae', .09, .12, 'stucco')
        for k in range(1, int(L / .4)): x = k * .4; w.box(x, x + .03, 3.4 if x < c or x > d else 3.35, 5.7 if x < a or x > b else 5.05, '#3b444d' if x < c or x > d else '#a39d98', .06, .14, 'stucco')
        m = 1.06 if left else 6.6
        for k in range(8): u = -.28 + .07 * k + .035; h = .42 * (1 - abs(u) / .28); w.box(m + u - .035, m + u + .035, 4.35 - h, 4.35 + h, '#3d4a58', .12, .15, 'stucco')
        w.box(0, L, 5.68, 5.8, '#38414a', -.32, .16); w.t = (0, 0, 1, 1); return w
    w = gallery(357, 3, 7.85, .25, 0, 1); w.box(ARC + 2.38 - 15.79, 7.85, 2.5, 3.3, BLK, 0, 1.75, 'stucco'); barrel(w, 15.79, 7.85, 2.56)
    w.panel(0, .55, 0, 2.6, '#54342b', 'brick', .1).win(.7, 2, .75, 2.4, frame=BLK, glass='#474a4d').box(.6, 2.1, 0, .7, '#5c382d', 0, .16, 'brick').panel(2.1, 5.5, 0, 2.6, '#17181a', o=.05).door(2.9, 3.75, 0, 2.15, BLK, 1).door(3.85, 4.7, 0, 2.15, BLK, 1).win(5.55, 6.95, .75, 2.4, frame=BLK, glass='#474a4d').box(5.5, 7, 0, .7, '#5c382d', 0, .16, 'brick').panel(7.05, 7.85, 0, 2.6, '#54342b', 'brick', .1).sign(2.4, 6.6, 2.6, 3.2, 1.8)
    w = gallery(295, 0, 7.9, 0, 7.45, 0); w.box(0, 7.9, 2.23, 3.03, BLK, 0, 1.75, 'stucco').panel(0, .2, 0, 2.6, '#54342b', 'brick', .1).win(.3, 5.8, .55, 2.4, 3, frame=BLK, glass='#474a4d').box(.25, 5.85, 0, .5, '#5c382d', 0, .16, 'brick').door(5.98, 7, 0, 2.2, BLK, 1).panel(7.2, 7.9, 0, 2.6, '#54342b', 'brick', .1)
    for k in range(7): w.box(.6 + k * .72, 1.05 + k * .72, .65, 1.15, ('#cfcabc', '#8a9aa0', '#d8d3c6')[k % 3], .08, .11).box(.67 + k * .72, .98 + k * .72, .73, 1.07, ('#4a6a80', '#6b4a3a', '#7a8a5a')[k % 3], .11, .12)
    w = Wall(295, 1, 415 - 1598, 985, .026, -.0255); w.panel(-1183, 415, 985, 745, '#96a4b4').box(-1183, 415, 762, 712, '#9a6357', -.3, .1, 'stucco').box(-1183, 415, 713, 708, '#6d7276', -.32, .14).box(397, 415, 865, 762, '#9a6357', 0, .1, 'stucco')
    for x in range(-1000, 400, 175): w.box(x, x + 4, 985, 762, '#7f8b98', .03, .05, 'stucco')
    for x in (15, -335, -685): w.box(x, x + 57, 845, 768, '#8c9aab', .03, .06, 'stucco').box(x, x + 57, 925, 878, '#8c9aab', .03, .06, 'stucco')

    # ---- 505: a low office in grey boards and dark trim, big windows on a bed of heather, a porch behind a planter wall
    LAP, TRIM = '#8f8981', '#34373c'; w = Wall(505, 5, 92, 1395, .0195, -.0205); w.panel(92, 953.5, 1395, 1206, LAP, 'siding').box(92, 953.5, 1212, 1198, TRIM, -.3, .5).box(92, 953.5, 1234, 1212, LAP, 0, .45, 'siding').box(92, 953.5, 1396, 1376, TRIM, 0, .06)
    w.box(92, 104, 1376, 1234, TRIM, 0, .08).box(291, 304, 1346, 1245, TRIM, 0, .08)
    for a, b in ((105, 290), (305, 486), (512, 688)): w.win(a, b, 1346, 1246, frame=TRIM, glass='#5d686a')
    w.panel(692, 733, 1376, 1234, '#77726b', 'siding', .04)
    for a in (490, 734): w.box(a, a + 6, 1395, 1234, TRIM, .3, .55).box(a + 6, a + 15, 1395, 1234, LAP, .3, .55, 'siding').box(a + 15, a + 21, 1395, 1234, TRIM, .3, .55)
    w.t = (0, 0, 1, 1); w.box(7.8, 16.8, 0, .68, '#a19e95', 1.35, 1.55, 'concrete').box(7.8, 16.8, .68, .88, TRIM, 1.3, 1.6).box(7.8, 8, 0, .68, '#a19e95', .5, 1.35, 'concrete')
    for x in (8.6, 9.9, 11.1, 14.1, 15.5): w.box(x, x + .75, .2, .95, '#85847d', .7, 1.25, 'concrete').hedge(x + .1, x + .65, .9, 1.1, '#4f5a3c', .75, 1.2)
    w.hedge(.1, 3.2, 0, .6, '#8d8286', .15, 1.5).hedge(3.2, 7.2, 0, .55, '#5f4050', .15, 1.4).hedge(12.6, 13.8, .5, 1.5, '#66756a', .5, 1.2).sign(13.1, 16.4, 2.4, 2.95, .1)
    w = Wall(505, 2, 428, 1858, .0392, -.0392); w.panel(428, 715, 1858, 1755, LAP, 'siding').box(428, 715, 1858, 1851, TRIM, 0, .06).box(430, 440, 1820, 1807, '#8a8c8a', .03, .2).box(580, 587, 1822, 1810, '#c9b5b8', .03, .05).box(534, 589, 1761, 1722, '#26282b', .17, .24).box(537, 586, 1758, 1725, '#dcdcd6', .24, .26).sign(537, 586, 1749, 1735, .28)
    w.hedge(430, 470, 1858, 1845, '#5a2f33', .2, 1).hedge(535, 575, 1858, 1848, '#5a2f33', .2, 1).hedge(585, 650, 1858, 1844, '#5a2f33', .2, 1.1).box(690, 706, 1856, 1830, '#8d9190', .1, .6)

    # ---- 99: the inn's office, dark navy, white doors, porch roofs that sweep up to a point on black round posts
    NAVY, WHT, POST = '#2c313f', '#c9cacb', '#17181b'; ROOF = '#3d3f43'
    for e, L in ((0, 2.4), (6, 2.46)): Wall(99, e).panel(0, L, 0, 3.1, NAVY).box(0, L, 2.95, 3.25, '#23262f', -.3, .3)
    w = Wall(99, 1, 33, 412, .0129, -.014); w.panel(33, 826, 412, 185, NAVY).door(190, 250, 412, 277, WHT, 1)
    for x in (85, 113, 336, 812): w.box(x, x + 22, 412, 185, POST, 1.2, 1.5)
    for a, b in ((441, 499), (506, 561)): w.win(a, b, 385, 275, frame=WHT, glass='#4a4f55').box(a, b, 409, 388, WHT, .02, .06).box(a + 4, b - 4, 407, 391, NAVY, .06, .07)
    w.door(572, 630, 412, 280, '#1b1c20', 1).door(632, 690, 412, 280, '#1b1c20', 1).sign(575, 687, 268, 240, .06).box(402, 427, 301, 285, '#b9b8b2', .03, .05)
    w.t = (0, 0, 1, 1); w.box(0, 10.23, 2.95, 3.25, '#23262f', -.3, .45).gable(3.8, 10.2, 3.1, 4.95, NAVY, 7.25, 3.5, ROOF, '#262a35')
    w = Wall(99, 7, 355, 1888, .0167, -.0205); w.panel(355, 610, 1888, 1737, NAVY).win(426, 443, 1853, 1788, frame=WHT).win(542, 560, 1855, 1788, frame=WHT).door(446, 491, 1888, 1790, WHT, 1).door(493, 539, 1888, 1790, WHT, 1)
    w.t = (0, 0, 1, 1); w.box(0, 4.27, 2.95, 3.2, '#23262f', -.3, .3).gable(-.3, 4.57, 3.1, 4.6, NAVY, 2.14, 3, ROOF, '#262a35')
    for x in (.02, 3.97): w.box(x, x + .28, 0, 3.05, POST, .9, 1.18)
    w = Wall(99, 5); w.panel(0, 4.73, 0, 3.1, NAVY).win(.45, 1.25, .95, 2.1, frame=WHT, glass='#8a8d8c').box(0, 4.73, 2.95, 3.25, '#23262f', -.3, .4)
    w = Wall(99, 4, 520, 1343, .0575, -.0575); w.panel(520, 744.8, 1343, 1288, NAVY).door(572, 587, 1343, 1307, WHT).win(603, 617, 1326, 1307, frame=WHT).door(623, 639, 1343, 1307, WHT, 1).door(640, 656, 1343, 1307, WHT, 1).door(676, 692, 1343, 1307, WHT, 1).door(693, 709, 1343, 1307, WHT, 1).win(714, 729, 1326, 1307, frame=WHT).box(633, 645, 1306, 1303.5, '#3c7a5a', .03, .06)
    w.t = (0, 0, 1, 1); w.box(0, 12.93, 2.9, 3.2, '#23262f', -.3, .4).gable(6.4, 12.9, 3.1, 4.9, NAVY, 9.4, 3, ROOF, '#262a35')
    w = Wall(99, 2, 476, 837, .052, -.052); w.panel(476, 721.5, 837, 780, NAVY).ledge(588, 672, 837, 782, '#77766f')
    for a, b in ((506, 524), (526, 544), (546, 564), (566, 584)): w.win(a, b, 824, 796, frame=WHT, glass='#4d5357')
    w.t = (0, 0, 1, 1); w.box(0, 12.77, 2.95, 3.3, '#23262f', -.3, .45).hedge(1.4, 11, 0, .85, '#3f4d31', .5, 1.7)

    # ---- 100: the restaurant on the water: white under a slate blue band that goes up and down in folds, the upper floor all wooden shingles in deep pleats
    SHAKE, SLATE, SNOW, NIGHT = '#3f322a', '#56657c', '#c9c8c3', '#23262a'; Z = 2.05
    def fold(w, a, b, base=3.45, up=.42, first=0):
        w.box(a, b, base - .1, base + .55, SLATE, -.3, .2, 'stucco'); x, k = a, first
        while x < b - .05: y = min(b, x + Z); p, q = (0, up) if k % 2 == 0 else (up, 0); w.bar(x, y, base + p, base + p + (q - p) * (y - x) / Z, SLATE, .6, .32); x, k = y, k + 1
    def pleats(w, a, b, first=0, panes=()):
        x, k = a, first
        while x < b - .05:
            y = min(b, x + Z); p, q = (.08, .8) if k % 2 == 0 else (.8, .08); q = p + (q - p) * (y - x) / Z; w.bay(x, y, 3.95, 9.45, SHAKE, p, q, SHAKE, 'shingle')
            if any(u - .1 < x and y < v + .1 for u, v in panes): w.box(x, y, 4.75, 7.05, '#59402d', .01, .05, 'planks').box(x + .12, y - .06, 4.9, 6.9, '#a3b0ad', .05, .07)
            x, k = y, k + 1
        w.flat()
    def disc(w, m, h, r, o):
        for k in range(11): u = -r + 2 * r * (k + .5) / 11; t = math.sqrt(r * r - u * u); w.box(m + u - r / 11, m + u + r / 11, h - t, h + t, NIGHT, .03, o, 'stucco')
    w = Wall(100, 10); w.panel(0, 18.77, 0, 3.5, SNOW).ledge(1.1, 3.7, .05, 3.3, '#8b8069').box(6.3, 8.25, 2.02, 2.72, '#16171a', .03, .28)
    for k, L in enumerate(('0', 'P', 'E', 'N')):     # the red letters in the window sign
        x = 6.52 + k * .4; f = lambda a, b, c, d: w.box(x + a, x + b, 2.17 + c, 2.17 + d, '#d8262b', .28, .29); f(0, .06, 0, .4)
        if L in '0N': f(.2, .26, 0, .4)
        if L != 'N': f(0, .26, .34, .4)
        if L in '0E': f(0, .26, 0, .06)
        if L in 'PE': f(0, .24, .17, .23)
        if L == 'P': f(.2, .26, .2, .4)
        if L == 'N': f(.06, .14, .22, .34); f(.12, .2, .1, .24)
    w.panel(11.4, 14.55, 1.1, 3.4, '#202327', o=.05).win(11.5, 12.6, 1.2, 3.3, frame=NIGHT, o=.08).door(12.75, 13.55, 1.1, 3.2, NIGHT, 1).door(13.65, 14.45, 1.1, 3.2, NIGHT, 1).box(10.75, 11.1, 2.05, 2.5, '#3a2f29', .03, .08); disc(w, 16.05, 2.9, .5, .12)
    for k in range(6): w.box(9.7, 11.85, 0, 1.1 - k * .18, '#6d6f6e', .6 if k == 0 else .6 + .22 * k, .82 + .22 * k, 'concrete')
    w.box(9.7, 18.77, 0, 1.1, '#6d6f6e', 0, .6, 'concrete').box(11.85, 18.77, 0, 1.1, '#6d6f6e', .6, 1.2, 'concrete').box(11.85, 18.77, 0, 1.32, '#3c475b', 1.2, 1.36, 'stucco').rail(11.9, 18.75, 1.32, 1.95, NIGHT, 1.32)
    for x in (9.68, 11.8): w.bar(x, x + .04, .95, .95, NIGHT, .05, 1.8).box(x, x + .04, 0, .98, NIGHT, 1.8, 1.84).box(x, x + .04, 1.1, 2, NIGHT, .62, .66)
    for x in (9.0, 9.33, 17.9, 18.23): w.box(x, x + .29, 0, 4.3, '#1c1c1d', 1.45, 1.74)
    for x in (.3, 1.6, 2.9): w.box(x, x + .05, 0, 1.25, '#c99b1e', 1.2, 1.25)
    for h in (.65, 1.2): w.bar(.3, 2.95, h, h, '#c99b1e', .06, 1.22)
    w.hedge(4.6, 5.7, .5, 1.6, '#7a7a35', .6, 1.4).hedge(6.4, 8.8, 0, .55, '#6b4436', .5, 1.4); fold(w, 0, 18.77, first=1); pleats(w, 3.6, 18.77, 0, ((13.8, 18),))
    w = Wall(100, 11); w.panel(0, 4.43, 0, 3.5, SNOW).box(0, 4.43, 0, .9, '#6d6f6e', 0, 1.2, 'concrete').box(0, 4.43, 0, 1.12, '#3c475b', 1.2, 1.36, 'stucco').rail(.05, 4.38, 1.12, 1.75, NIGHT, 1.32); fold(w, 0, 4.43, first=1); pleats(w, 0, 4.43, 0, ((0, 4.2),))
    w = Wall(100, 12); w.panel(0, 23.5, 0, 3.5, SNOW).door(10.2, 11.1, 0, 2.1, NAVY); fold(w, 0, 23.5); pleats(w, 0, 23.5)
    w = Wall(100, 9); w.panel(0, 4.78, 0, 3.5, SNOW); fold(w, 0, 4.78)
    w = Wall(100, 8); w.panel(0, 12.86, 0, 3.3, SNOW).box(0, 12.86, .1, 1.95, '#6f332c', 1.5, 1.55, 'planks'); fold(w, 0, 12.86, 3.2)
    for k in range(6): w.box(.1 + k * 2.5, .18 + k * 2.5, 0, 2.05, '#55585a', 1.42, 1.5)
    w = Wall(100, 7); w.panel(0, 1.91, 0, 3, SNOW).box(0, 1.91, 2.75, 3.4, SLATE, -.3, .4, 'stucco')
    w = Wall(100, 6, 305, 1985, .0381, -.037); w.panel(305, 640, 1985, 1905, SNOW).box(499, 502, 1985, 1910, '#7c8182', .03, .1).box(513, 519, 1965, 1955, '#7c8182', .03, .15).box(532, 540, 1960, 1949, '#7c8182', .03, .2).box(311, 321, 1950, 1933, '#2c5fa8', .03, .05).box(492, 522, 1990, 1972, '#56615c', .15, .8)
    w.t = (0, 0, 1, 1); w.box(0, 12.78, 2.75, 3.3, SLATE, -.3, .5, 'stucco').bar(10.1, 12.78, 3.1, 3.55, SLATE, .5, .3).hedge(.4, 3, 0, .8, '#33422c', .3, 1.4).hedge(3.1, 6.8, 0, .75, '#33422c', .3, 1.4).hedge(8.3, 11.4, 0, .6, '#33422c', .3, 1.4)
    w = Wall(100, 5, 358, 855, .0301, -.0305); w.panel(358, 734.8, 855, 760, SNOW).box(515, 526, 790, 775, '#2a2b2e', .03, .3).box(363, 372, 808, 793, '#2c5fa8', .03, .05)
    w.t = (0, 0, 1, 1); disc(w, 2.05, 2.05, .88, .12); w.box(0, 11.34, 2.65, 3.15, SLATE, -.3, .3, 'stucco').bar(0, 11.34, 3.55, 2.8, SLATE, .6, .32).box(0, 5.6, 3.1, 3.5, SLATE, -.3, .2, 'stucco').sign(1.35, 2.75, 1.85, 2.3, .15).hedge(0, .5, 0, .8, '#33422c', .4, 1.7).hedge(6.9, 9.6, 0, .85, '#33422c', .5, 1.8)
    w = Wall(100, 4); w.panel(0, 4.25, 0, 3, SNOW).box(0, 4.25, 2.7, 3.3, SLATE, -.3, .4, 'stucco')
    w = Wall(100, 3); w.panel(0, 10.98, 0, 2.85, '#24292c').win(.2, 2.3, .1, 2.35, 2, frame=NIGHT, glass='#4f5c60').win(2.5, 6.6, .8, 2.35, 3, frame=NIGHT, glass='#4f5c60').win(6.75, 10.8, .8, 2.35, 3, frame=NIGHT, glass='#4f5c60').box(2.4, 10.98, 0, .74, SNOW, 0, .14, 'stucco').box(0, 10.98, 2.4, 3, SLATE, -.3, .3, 'stucco').bar(0, 10.98, 2.75, 3.35, SLATE, .6, .32)
    w = Wall(100, 2); w.panel(0, 18.79, 0, 2.65, '#24292c').box(0, 18.79, 0, .74, SNOW, 0, .14, 'stucco').box(0, 18.79, 2.4, 3, SLATE, -.3, .4, 'stucco')
    for k in range(6): w.win(.15 + k * 3.1, 3.05 + k * 3.1, .8, 2.35, 2, frame=NIGHT, glass='#4f5c60')


# shrubs in front of a wall as the photos show them: building, wall, then along it, out from it, height and radius
SHRUBS = {(279, 1): ((6.9, 1.9, 2.5, 1.5), (11.6, 2, 3.4, 1.5), (13.2, 1.6, .9, .9), (27.6, 1.5, 1, 1.1)), (279, 2): ((4.1, 1.6, 2, 1.3), (7.3, 1.5, 1.4, .8), (9.1, 1.5, 1.2, .8), (19.4, 1.8, 2.1, 1.3))}


def exchange():
    # ---- 279: the telephone exchange of about 1930, tan brick with pink stone panels between the windows, a brick chimney and a duct at the back (its tower: src/regions/pa/landmarks/mast.ts)
    BRK, DARKER, PINK, SHADE, CREAM, PANE, GAP = '#957358', '#7d5136', '#cda091', '#a77c6e', '#b5ae97', '#7d8b89', '#3a3f40'
    def leaf(w, a, b, lo, hi, vent=0, pane=PANE):      # a sash window of three by two panes, with a low bar across the lower one
        if vent == 2: w.box(a, b, lo, hi, GAP, 0, .05); return louvre(w, a, b, lo, hi)
        w.win(a, b, lo, hi, 1, 2, CREAM, pane)
        for y in (lo + (hi - lo) * .16, hi - (hi - lo) * .1): w.box(a, b, y, y + .025, CREAM, .05, .08)
        for k in (1, 2): w.box(a + (b - a) * k / 3 - .014, a + (b - a) * k / 3 + .014, lo, hi, CREAM, .05, .08)
        if vent == 1: louvre(w, a, b, lo, lo + (hi - lo) * .6)
        if vent == 3: w.box(a, b, hi - (hi - lo) * .14, hi, CREAM, .05, .1)
    def louvre(w, a, b, lo, hi):
        w.box(a, b, lo, hi, GAP, .05, .08); n = round((hi - lo) / .17)
        for k in range(n): w.box(a, b, lo + (hi - lo) * k / n, lo + (hi - lo) * k / n + .09, CREAM, .08, .11)
    def orna(w, m, lo, hi, n):      # a column of small carved arrows between two grooves
        w.box(m - .27, m - .25, lo, hi, SHADE, .05, .062).box(m + .25, m + .27, lo, hi, SHADE, .05, .062)
        for k in range(n): y = lo + (hi - lo) * (k + .5) / n; w.box(m - .2, m + .2, y - .05, y - .01, SHADE, .05, .075).box(m - .09, m + .09, y + .06, y + .09, SHADE, .05, .075)
    def front(e, L, narrow, wide, odd, brk=BRK, pane=PANE):
        w = Wall(279, e); w.panel(0, L, 0, 9.7, brk, 'brick').box(0, L, 0, 1.07, PINK, 0, .1, 'stucco').box(0, L, 9.45, 9.9, PINK, -.35, .1, 'stucco')
        for k in range(1, round(L / 1.03)): w.box(k * 1.03 - .03, k * 1.03 + .03, 9.45, 9.94, SHADE, -.35, .12)
        for k in range(1, round(L / 1.2)): w.box(k * 1.2 - .012, k * 1.2 + .012, 0, 1.07, SHADE, .1, .106)
        for a, b in narrow:
            for lo, hi, n in ((3.65, 5.15, 4), (7.72, 9.45, 4)): w.panel(a, b, lo, hi, PINK, o=.05); orna(w, (a + b) / 2, lo, hi, n)
            leaf(w, a, b, 1.1, 3.62, 0, pane); leaf(w, a, b, 5.28, 7.7, 0, pane); w.box(a - .03, b + .03, 5.12, 5.28, PINK, 0, .12, 'stucco').bar(a - .17, a - .17, 1.07, 9.45, DARKER, .06, .04).bar(b + .17, b + .17, 1.07, 9.45, DARKER, .06, .04)
        for i, (a, b) in enumerate(wide):
            m = (a + b) / 2; w.panel(a, b, 3.65, 5.15, PINK, o=.05)
            for x in ((a + m) / 2 - .13, (m + b) / 2 + .13): orna(w, x, 3.68, 5.12, 4)
            for j, (lo, hi) in enumerate(((1.1, 3.62), (5.28, 7.7))):
                l, r = odd.get((i, j), (0, 0))
                if l == 4:      # boarded above, louvres below
                    w.box(a, b, lo, hi, CREAM, 0, .06, 'stucco'); louvre(w, a, b, lo, lo + (hi - lo) * .42)
                else: leaf(w, a, m - .12, lo, hi, l, pane); leaf(w, m + .12, b, lo, hi, r, pane)
                w.box(m - .12, m + .12, lo, hi, CREAM, 0, .13, 'stucco')
                for y in (lo + .33, hi - .38): w.box(m - .04, m + .04, y, y + .08, '#4d4a42', .13, .17)
            w.box(a - .04, b + .04, 5.12, 5.28, PINK, 0, .12, 'stucco').bar(a - .06, a - .06, 7.7, 9.45, DARKER, .04, .03).bar(b + .06, b + .06, 7.7, 9.45, DARKER, .04, .03)
            for y in (8.05, 8.5):        # chevrons laid in the brick
                for s in (-1, 1): w.bar(m + s * .38, m, y, y + .34, '#b48c67', .07, .02).bar(m + s * .38, m, y - .13, y + .21, DARKER, .035, .02)
        for (a, b), (c, d) in zip(wide, wide[1:]): w.bar((b + c) / 2 + .42, (b + c) / 2 + .42, 1.07, 9.45, DARKER, .05, .03)
        return w
    P = lambda x0, k, L: [(round((a - x0) * k, 2), round((b - x0) * k, 2)) for a, b in L]
    w = front(1, 29.29, P(77, .03594, [(129, 155), (817, 841)]), P(77, .03594, [(209, 270), (310, 371), (409, 470), (508, 568), (608, 667), (706, 764)]), {(2, 1): (2, 2), (4, 1): (1, 0), (1, 0): (2, 1), (3, 0): (0, 3), (5, 0): (4, 4)})
    w.t = (77, 856, .03594, -.0333); w.panel(127, 157, 856, 740, BRK, 'brick', .1).box(104, 171, 856, 737, PINK, .1, .2, 'stucco').box(104, 117, 856, 785, '#9d9686', .2, .22, 'stucco').box(160, 171, 856, 785, '#9d9686', .2, .22, 'stucco').box(117, 160, 856, 746, '#2c2320', .2, .22)
    w.door(118, 159, 855, 795, '#241d1b').box(130, 144, 821, 802, '#c9c4bd', .22, .27).box(130, 144, 808, 802, '#a83c34', .27, .28).box(161, 184, 819, 807, '#26282a', .22, .5)
    front(2, 19.65, P(24, .0237, [(102, 141), (755, 795)]), P(24, .0237, [(202, 291), (341, 430), (480, 569), (619, 705)]), {(1, 0): (2, 1)}, '#ab8a68', '#98a3a0').box(18.55, 18.95, 3.2, 3.65, GAP, 0, .05).box(.45, .85, 3.2, 3.6, '#a59c8c', 0, .05)
    w = Wall(279, 0, 201, 365, .03914, -.0373); w.panel(201, 703, 365, 108, BRK, 'brick').box(201, 703, 111.6, 99.6, PINK, -.35, .1, 'stucco').box(317, 363, 369, 41, '#876a53', -.4, .8, 'brick').box(317, 363, 72, 40, '#5f4b3c', -.42, .82, 'brick')
    for a, b, lo, hi, v in ((226, 252, 334, 266, 0), (289, 314, 334, 266, 0), (289, 314, 220, 156, 0), (379, 405, 334, 266, 0), (379, 405, 220, 156, 0), (596, 622, 334, 266, 0)): w.t = (201, 365, .03914, -.0373); A, B, C, D = w.x(a), w.x(b), w.h(lo), w.h(hi); w.t = (0, 0, 1, 1); leaf(w, A, B, C, D); w.box(A - .05, B + .05, C - .12, C, PINK, 0, .1, 'stucco')
    louvre(w, 15.46, 16.48, 2.6, 3.65); w.t = (201, 365, .03914, -.0373)
    for x in (270, 548): w.box(x - 5, x + 5, 131, 123, '#c9c7be', 0, .06).box(x - 2, x + 2, 129, 125, '#26282a', .06, .08)
    w.bar(322, 433, 240, 247, '#5a5049', .04, .06).bar(433, 433, 365, 247, '#5a5049', .04, .06).box(633, 641, 336, 323, '#a9a595', 0, .2)
    w = Wall(279, 3); w.panel(0, 29.29, 0, 9.7, '#a58667', 'brick').box(0, 29.29, 9.45, 9.9, PINK, -.35, .1, 'stucco').box(.15, .6, 2.1, 9.7, '#b3b3ad', .05, .45, 'stucco').box(.15, .6, 9.5, 9.95, '#b3b3ad', -.7, .45, 'stucco').box(22.5, 23, 0, 9.7, '#a58a6b', .05, .5, 'stucco').box(22.5, 23, 9.5, 9.95, '#a58a6b', -.7, .5, 'stucco')
    for a, b in ((1.06, 1.87), (2.45, 3.7), (6.9, 7.7), (23.35, 24.5)):
        for lo, hi in ((1.1, 3.62), (5.28, 7.7)):
            if a > 23 and lo < 5: continue
            leaf(w, a, b, lo, hi); w.box(a - .05, b + .05, lo - .12, lo, PINK, 0, .1, 'stucco')
    louvre(w, 26.3, 27.4, 7.4, 8); louvre(w, 15.2, 16.4, 7.35, 7.95); w.box(8.6, 9.5, 3.6, 7.9, '#c0b8a4', 0, .08, 'stucco').bar(17.4, 17.4, 0, 9.4, '#4d4741', .08, .08)

    # ---- 415: a small corner shop, brown plaster with a pale framed panel, white shop windows with nine panes over them, its door across the corner
    BROWN, FIELD = '#5f5350', '#8d8371'; w = Wall(415, 1, 541, 1893, .0281, -.0296); w.panel(541, 733, 1893, 1731, BROWN).box(556, 727, 1776, 1738, FIELD, 0, .06, 'stucco').box(541, 734, 1739, 1731, '#6b5e5c', -.3, .08, 'stucco').box(541, 734, 1786, 1776, '#4e4543', 0, .08, 'stucco').box(556, 558, 1776, 1738, '#453d3b', .06, .08)
    w.panel(556, 724, 1893, 1872, '#6a5c4c', o=.04).box(554, 734, 1874, 1784, WHITE, 0, .08, 'stucco').box(722, 734, 1893, 1874, WHITE, 0, .1, 'stucco').box(554, 722, 1874, 1866, WHITE, .08, .14, 'stucco')
    for k, (a, b) in enumerate(((558, 606), (614, 662), (670, 717))):
        for j in range(3): c = a + (b - a) * j / 3; w.box(c, c + (b - a) / 3 - 2.5, 1806, 1790, '#2b2d2c', .05, .1, 'stucco')
        w.win(a - 2, b + 2, 1866, 1811, frame=WHITE, glass='#31373a', o=.1).box(a + 1, b - 1, 1825.5, 1813.5, '#93a5a3', .13, .15)
        for x in (a + 2, a + 6, b - 10, b - 6):       # arrow heads either side of a word nobody can read from here
            for y0, y1 in ((1823, 1819.5), (1816, 1819.5)): w.bar(x, x + 3, y0, y1, '#2f3340', .04, .15)
        w.box(a + 12, b - 13, 1822, 1817, '#2f3340', .15, .155)
    w.box(691, 709, 1839, 1829, '#30345e', .13, .15).box(693, 707, 1837, 1831, '#d8323c', .15, .16)
    w = Wall(415, 2); w.t = (0, 0, 1, 1); w.panel(0, 3.35, 0, 5, BROWN).box(.3, 3.05, 3.4, 4.6, FIELD, 0, .06, 'stucco').box(0, 3.35, 4.58, 4.8, '#6b5e5c', -.3, .08, 'stucco').box(0, 3.35, 3.12, 3.42, '#4e4543', 0, .08, 'stucco').box(0, 3.35, 0, 3.14, WHITE, 0, .06, 'stucco').win(.55, 1.75, 2.35, 3, frame=WHITE, glass='#6f706a', o=.08).door(.6, 1.7, .1, 2.3, '#c9cdd0', 1).win(1.95, 2.9, .6, 3, frame=WHITE, glass='#31373a', o=.08)


def seaside():
    """The waterfront hotel's side toward the trail, from the trail's photos of April 2026: slate blue fins from the ground to the eaves between the rooms, white behind them, a glass door in the half
    of each room nearer the ferry, black rails over a grey edge, a lantern on every second fin."""
    SLATE, L = '#333b4b', 186.8; w = Wall(11520, 4); w.panel(0, L, 0, 7.2, '#dcdddb').panel(0, L, 0, .5, SLATE, o=.05).eave(0, L, .34, '#2b303a', 1.75); k = 31; d = L / k
    for y in (.45, 3.5): w.box(0, L, y - .3, y, '#7f828a', 0, 1.45)
    for j in range(k + 1):
        x = min(L - .3, max(0, j * d - .15)); w.box(x, x + .3, 0, 7.2, SLATE, 0, 1.6)
        if j % 2 and j < k: w.box(x + .02, x + .28, 5.05, 5.5, '#8d8672', 1.6, 1.85).box(x + .02, x + .28, 1.95, 2.4, '#8d8672', 1.6, 1.85)
    for j in range(k):
        a, b = j * d + .15, (j + 1) * d - .15
        for y in (.45, 3.5): w.win(b - 2.75, b - .75, y + .05, y + 2.15, 2, frame='#23262c', glass='#4d585f').rail(a, b, y, y + 1.05, '#1f2227', 1.5)


def truck_route():
    """The shops at the foot of the Tumwater Truck Route, from bicycle photos of April 2026: a white garage with a blue base, two roll doors and a row of windows under its canopy, and three blue houses and sheds across the road."""
    PALE, BASE, DARK, TAN = '#d3d4ce', '#22345c', '#2b3236', '#bdb9a8'
    w = Wall(1346, 2); w.panel(0, 16.5, .75, 4.85, '#c9cac5', 'siding').panel(0, 16.5, 0, .75, BASE, o=.05).box(1.3, 7.1, .7, 3.55, '#8e8f8a', 0, .05).box(9.7, 15.4, .2, 4.25, '#8e8f8a', 0, .05).box(1.5, 6.9, .7, 3.35, '#b4b5af', 0, .07).box(9.9, 15.2, .2, 4.05, '#b4b5af', 0, .07)
    for a, b, lo, hi in ((1.5, 6.9, .7, 3.35), (9.9, 15.2, .2, 4.05)):
        for k in range(1, 7): w.box(a, b, lo + (hi - lo) * k / 7 - .015, lo + (hi - lo) * k / 7 + .025, '#83847f', .07, .085)
    w = Wall(1346, 3); w.panel(0, 12.4, .75, 4.85, '#a9aa9d', 'metal').panel(0, 12.4, 0, .75, BASE, o=.05).box(7.4, 12.2, 2.65, 2.95, '#2f7a45', 0, .08).box(5.9, 8.1, 3.15, 4.25, '#20493a', 0, .1).box(6.1, 7.9, 3.35, 3.6, PALE, .1, .11).door(6.7, 7.8, 0, 2.05, '#3a3f43', 1).box(10.7, 11.6, .1, 2.1, '#8fb4c0', 0, .5)
    for k in range(4): w.box(.6, 3.1, 2.75 + k * .42, 3.08 + k * .42, DARK, 0, .08)
    for a, b in ((.4, 1.5), (3.8, 4.8), (5.3, 6.2), (8.3, 9.2), (9.6, 10.4)): w.win(a, b, .95, 2.05, frame='#8b8d88', glass='#3f484b')
    w = Wall(95002, 1); w.win(1.4, 3, 3.6, 4.7, 2, glass='#6d7f82').win(6.1, 8.1, 3.95, 5.15, glass='#6d8a86').win(1.3, 3.3, .95, 2.2, 2).box(5.5, 8.7, 0, 2.3, '#d9d7cf', 0, .07).box(0, .14, 0, 5.5, '#e3e2dc', 0, .05).box(9.8, 9.93, 0, 5.5, '#e3e2dc', 0, .05)
    w = Wall(95002, 2); w.win(.8, 1.6, 3.8, 4.9).door(7.4, 8.5, 2.95, 5, TAN).box(0, .14, 0, 5.5, '#e3e2dc', 0, .05)
    w = Wall(5002, 2); w.box(.2, 10.2, 2.35, 2.72, '#d9d9d2', 0, .05).door(1.6, 2.6, 0, 2.1, '#dcdad2', 1).win(5.1, 6.9, 1.3, 2.15, 2).box(0, .14, 0, 2.75, '#e3e2dc', 0, .05).box(10.25, 10.39, 0, 2.75, '#e3e2dc', 0, .05)
    w = Wall(6255, 0); w.panel(0, 12.4, 0, 6.2, '#7f8d96', 'metal').box(9.2, 10.3, 0, 2.2, PALE, 0, .06).box(9.35, 10.15, 1, 2.05, '#5d6a70', .06, .07).box(0, 12.4, 5.95, 6.25, '#5f86a3', 0, .12)      # the metal hall in the yard of the power company
    w = Wall(6255, 3); w.panel(0, 19.6, 0, 6.2, '#aeb1a7', 'metal').box(0, 19.6, 5.95, 6.25, '#5f86a3', 0, .12)
    for a, b in ((2.6, 4.8), (7, 9.5)): w.box(a, b, 0, 2.5, '#22282a', 0, .05)
    w = Wall(1353, 1); w.panel(0, 51.6, 0, 4.7, '#a89c8d').box(0, 51.6, 4.72, 5.9, '#b9c4b8', 0, .06).box(26, 42, .2, 4.05, '#cfccc3', 0, .06).box(0, 42.6, 4.2, 4.5, '#2f5a48', 0, 1.3).box(0, 51.6, 2.5, 2.62, '#c3b9ab', 0, .05).win(29, 40, .35, 1.3, 5, frame='#6d6f6b', glass='#23292b')      # the hall by the first big crossing: a band of pale sheets that let light in, a green roof over its docks
    for x in range(1, 13): w.box(x * 4 - .03, x * 4 + .03, 4.72, 5.9, '#8b958c', .06, .08)
    w = Wall(1353, 2); w.panel(0, 17, 0, 3.3, '#a89c8d').box(0, 17, 3.32, 5.9, '#c0cabf', 0, .06)
    w = Wall(1354, 15); w.panel(0, 13.9, 0, 2.6, '#b9b07f', 'siding').win(1.2, 3.4, .95, 2.1, 2).win(5.6, 8.2, .95, 2.1, 2).win(10.2, 12.6, .95, 2.1, 2)      # the boat shop's white-framed windows
    w = Wall(3459065, 5); w.win(.5, 1.5, .95, 1.95).win(1.8, 2.8, .95, 1.95); w = Wall(3459065, 2); w.win(.6, 2.7, .95, 1.95, 2)
    w = Wall(4954, 1); w.win(4.7, 6, 3.35, 4.1).box(10.6, 10.75, 0, 3.1, '#e3e2dc', 0, .05)
    w = Wall(4954, 2); w.box(1, 2.2, 0, 2.15, TAN, 0, .06).box(3, 7, 0, 2.4, '#c9c5b4', 0, .06)


def angeles():
    """The church beside Mount Angeles Road, from photos of autumn 2021: cream boards with battens under a long low roof of brown shakes, dark red frames round wide windows, an entrance of glass in the corner toward the woods."""
    CREAM, FRAME, GLASS = '#beb492', '#46302a', '#2f373a'; b = next(b for f in glob.glob('public/data-pa/c/2_1[34].json') for b in json.load(open(f, encoding='utf8'))['b'] if b['i'] == 5441); p = list(zip(b['p'][::2], b['p'][1::2])); H = 2.8
    for e in range(len(p)):
        L = math.dist(p[e], p[(e + 1) % len(p)]); w = Wall(5441, e); w.panel(0, L, 0, H, CREAM)
        for k in range(1, int(L / .61) + 1): w.box(k * .61 - .03, k * .61 + .03, 0, H, '#c9c0a0', 0, .05)
        if e == 10: w.box(.25, 1.2, 1.25, 2, '#d9d6cc', .05, .09).box(.32, 1.13, 1.32, 1.93, '#8c8a86', .09, .1).win(1.6, 4.3, 1.05, 2.15, 2, frame='#cfccc0', glass=GLASS, o=.09).box(L - .24, L - .12, 0, 2.6, '#d8cfb2', .04, .16)
        elif e == 11: w.win(1.1, 5.2, 1.2, 2.25, 3, frame=FRAME, glass=GLASS, o=.09).box(1.2, 1.95, 1.2, 1.7, '#a9aba6', .05, .5).box(1.27, 1.88, 1.26, 1.64, '#565a5b', .5, .51).box(1.2, 1.95, 1.7, 2.18, '#bdb492', .09, .1)
        elif e == 12: w.win(1.1, 2.9, 1.15, 2.2, 1, frame=FRAME, glass=GLASS, o=.09).win(5.1, 7.4, 1.15, 2.2, 2, frame=FRAME, glass=GLASS, o=.09).box(.95, 1.65, 0, .62, '#8d8f8a', .1, .6).box(.35, .47, 0, 2.6, '#d8cfb2', .04, .16)
        elif e == 14: w.win(.3, L - .3, .12, 2.35, 5, frame=FRAME, glass='#262c2e', o=.09)
        elif e == 15: w.win(.5, 2.9, .9, 2.2, 2, frame=FRAME, glass=GLASS, o=.09).win(6, 8.4, 1.15, 2.2, 2, frame=FRAME, glass=GLASS, o=.09).win(10.6, 13, 1.15, 2.2, 2, frame=FRAME, glass=GLASS, o=.09)
        elif L > 4: w.win(L / 2 - 1.1, L / 2 + 1.1, 1.15, 2.2, 2, frame=FRAME, glass=GLASS, o=.09)
        if L > 1: w.box(0, L, H - .22, H, '#5a4a3c', .04, .12)


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; was = {f: json.dumps(c, separators=(',', ':'), ensure_ascii=False) for f, c in C.items()}; split(C); rebuild(C); churches.parts(C); south.parts(C); TRIMS.update({p[0]: p[11] for q in churches.PARTS.values() for p in q} | {1257: '#6e3a30'}); churches.walls(Wall); south.walls(Wall); inns(); sheds(); laurel(); corner(); between(); blocks(); downtown(); harbor(); exchange(); shops(); seaside(); truck_route(); angeles(); west_walls.draw(Wall, C); PAINT.update(west_walls.PAINT); TRIMS.update(west_walls.TRIMS); ROOFS.update(west_walls.ROOFS); n = 0; done = set()
    for f, c in C.items():
        for b in c.get('b', []):
            if b['i'] == 5441: b['s'] = 'brickmod'; b['r']['r'] = [[*q[:5], h, 1, 2.74] for q, h in zip(b['r']['r'], (4.7, 4.3, 4.4, 4.7))]      # low hips of shakes over all of it
            west_walls.fix(b); b.pop('fa', None); b['c'] = TONES.get(b['i'], PAINT.get(b['i'], b['c']))
            if b['i'] == 279: b['r']['u'] = []     # what the lidar took for an upper storey is the lattice tower, a model of its own
            if b['i'] in (5000467, 9038): b['r']['u'] = []; b['tp'] = b['e']     # and here it was a big tree over the roof
            b.pop('tr', None)
            if b['i'] in TRIMS: b['tr'] = TRIMS[b['i']]
            if b['i'] in ROOFS:
                c0, hip = ROOFS[b['i']]; b['rc'] = c0 or b['rc']
                for k in hip: b['r']['r'][k][6] = 1
            south.look(b, W)
            if b['i'] in DOORS: b['en'] = [DOORS[b['i']]]
            if b['i'] in MODELS: done.add(b['i'])
            if b['i'] not in W or b['i'] in MODELS: continue
            p = list(zip(b['p'][::2], b['p'][1::2])); turned = sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])) > 0; b['fa'] = {}; done.add(b['i'])
            for e, q in W[b['i']].items():
                L = math.dist(p[e], p[(e + 1) % len(p)]); assert not turned, b['i']; out = []
                for k, x, y, *m in q:       # nothing past the corners, but for what stands out over them
                    if k in 'PBWDRTHOAUY': x, y = max(0, x), min(L, y)
                    if y - x > .03 or k == '-': out.append([k, round(x, 2), round(y, 2), *m]); n += 1
                b['fa'][e] = out
            if b['i'] == 624: b['mo']['walls'] = []      # plain walls without a walk or posts, as the photos show
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != was[f]: open(f, 'w', encoding='utf8').write(s)
    assert done >= set(W), set(W) - done; P = 'public/data-pa/pois.json'; pois = json.load(open(P, encoding='utf8'))
    for q in pois:      # the inn's sign is by its own office door, not on the motel next to it
        if q['n'] == 'Gull Inn' and q['b'] in (174, 228, 90228):
            b = next(b for c in C.values() for b in c.get('b', []) if b['i'] == 90228); a, d = b['p'][6:8], b['p'][8:10]; L = math.dist(a, d); q.update(b=90228, x=round(a[0] + (d[0] - a[0]) * 1.7 / L, 3), z=round(a[1] + (d[1] - a[1]) * 1.7 / L, 3), nx=round((d[1] - a[1]) / L, 3), nz=round(-(d[0] - a[0]) / L, 3))
        if q['n'] == 'Deep Pockets Bank' and q['b'] == 71: q['b'] = 90071
        if q['n'] == 'Ridge Chicken' and q['b'] == 437: q['b'] = 90437
    at = {b['i']: b for c in C.values() for b in c.get('b', [])}
    moved = set()
    for i in TONES:     # shops stand where the photo has their signs, in the order they were in along the wall
        p = at[i]['p']; n0 = len(p) // 2
        for e, q in W[i].items():
            A, D = p[e * 2:e * 2 + 2], p[(e + 1) % n0 * 2:(e + 1) % n0 * 2 + 2]; L = math.dist(A, D); u = [(D[k] - A[k]) / L for k in (0, 1)]; S = sorted((v[1] + v[2]) / 2 for v in q if v[0] == 'S'); t = lambda s: (s['x'] - A[0]) * u[0] + (s['z'] - A[1]) * u[1]
            on = sorted((s for s in pois if s.get('b') == i and abs((s['x'] - A[0]) * u[1] - (s['z'] - A[1]) * u[0]) < .6 and -.5 < t(s) < L + .5), key=t)
            if (i, e) in ORDER: on.sort(key=lambda s: ORDER[i, e].index(s['n']))
            for s, a in zip(on, S): s.update(x=round(A[0] + u[0] * a, 3), z=round(A[1] + u[1] * a, 3))
            for d in at[i].get('en', []):       # and people go in where it has a door
                t0 = (d[0] - A[0]) * u[0] + (d[1] - A[1]) * u[1]; G = [(v[1] + v[2]) / 2 for v in q if v[0] == 'D']
                if G and abs((d[0] - A[0]) * u[1] - (d[1] - A[1]) * u[0]) < .6 and 0 < t0 < L: a = min(G, key=lambda a: abs(a - t0)); d[:2] = round(A[0] + u[0] * a, 3), round(A[1] + u[1] * a, 3); moved.add(i)
            if len(on) != len(S): print(f'{i} wall {e}: {len(S)} signs in the photo, {len(on)} shops:', *(s['n'] for s in on))
    for f, c in C.items():
        if any(b['i'] in moved for b in c.get('b', [])): open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    churches.signs(pois, at); south.signs(pois, at); south.carts(C, at); south.trees(C); south.drops(at)
    for (i, e), L in {**SHRUBS, **churches.SHRUBS, **south.SHRUBS}.items():
        p = at[i]['p']; n0 = len(p) // 2; A, D = p[e * 2:e * 2 + 2], p[(e + 1) % n0 * 2:(e + 1) % n0 * 2 + 2]; d = math.dist(A, D); u = [(D[k] - A[k]) / d for k in (0, 1)]
        for a, o, h, r in L:
            x, z = round(A[0] + u[0] * a - u[1] * o, 2), round(A[1] + u[1] * a + u[0] * o, 2); f = next(f for f in C if os.path.basename(f) == f'{math.floor(x / 128)}_{math.floor(z / 128)}.json'); t = C[f]['t']
            if not any(math.dist(t[k:k + 2], (x, z)) < .3 for k in range(0, len(t), 5)): t += [x, z, h, 3, r]; open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    for x, z, now in churches.halls.TREES + churches.front.TREES:
        f = next(f for f in C if os.path.basename(f) == f'{math.floor(x / 128)}_{math.floor(z / 128)}.json'); t = C[f]['t']; k = next((k for k in range(0, len(t), 5) if math.dist(t[k:k + 2], (x, z)) < .1), None)
        if k is not None: t[k:k + 5] = [*now, *t[k + 2:k + 5]] if isinstance(now, tuple) else [x, z, 6.8, 0, 2.6] if now else []; open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():
        P0 = c.get('p', []); P1 = [q for q in P0 if q[0] != 'polelamp' or all(math.dist(q[1:3], v) > .1 for v in churches.halls.LAMPS)]
        if len(P1) < len(P0): c['p'] = P1; open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    for i, q in churches.front.PAVED + churches.old_corner.PAVED:
        q = [v for t in q for v in churches.world(i, *t)]; f = next(f for f in C if os.path.basename(f) == f'{math.floor(q[0] / 128)}_{math.floor(q[1] / 128)}.json'); a = C[f].setdefault('a', [])
        if not any(o['p'] == q for o in a): a.append({'k': 'P', 'p': q}); open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():
        if any([churches.front.bend(r['p']) for r in c.get('r', []) if r['c'] == 'foo']): open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    N = json.load(open('public/data-pa/nav.json', encoding='utf8'))
    for e in N['ped']['e']:
        if churches.front.bend(e['p']): e['l'] = round(sum(math.dist(e['p'][i:i + 2], e['p'][i + 2:i + 4]) for i in range(0, len(e['p']) - 2, 2)), 2); json.dump(N, open('public/data-pa/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for i, k, h, q in churches.front.FENCES:
        q = [v for t in q for v in churches.world(i, *t)]; f = next(f for f in C if os.path.basename(f) == f'{math.floor(q[0] / 128)}_{math.floor(q[1] / 128)}.json'); w = C[f].setdefault('w', [])
        if not any(o['p'] == q for o in w): w.append({'k': k, 'h': h, 'p': q}); open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():
        for w in c.get('w', []):
            if tuple(w['p'][:2]) in churches.halls.WIRE and w['k'] != 'link': w['k'] = 'link'; w.pop('t', None); open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():      # garden walls the map guessed where the photos show none
        keep = [w for w in c.get('w', []) if not any(math.dist(w['p'][:2], q) < .1 for q in churches.halls.NO_WALLS)]
        if len(keep) != len(c.get('w', [])): c['w'] = keep; open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    Q = 'public/data-pa/uses.json'; U = json.load(open(Q, encoding='utf8'))
    for v in U.values():      # its front is the same kind of building as the rest of the inn
        for a, *new in ((228, 90228), (437, 90437), (11490, 91490, 91491), (71, 90071), (5002, 95002)):
            if a in v: v += [i for i in new if i not in v]
        for a, q in churches.PARTS.items():
            if a in v: v += [p[0] for p in q if p[0] not in v]
        for a, (_, _, q) in south.PARTS.items():
            if a in v: v += [p[0] for p in q if p[0] and p[0] not in v]
    save(Q, U)
    save(P, pois); print(len(W), 'buildings,', sum(map(len, W.values())), 'walls,', n, 'pieces')


if __name__ == '__main__': main()
