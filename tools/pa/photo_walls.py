"""Walls drawn as street photos show them, piece by piece: src/regions/pa/facades.ts explains the kinds of piece. Every number below was read by eye off a photo of that wall, straightened with a metre grid
(tools/pa/wall_grid.py), so x and h are metres on the photo: x to the right for somebody facing the wall, h up. Each wall says where on the photo it starts (x0) and stands (h0), and how much to
stretch the photo (kx, ky) so that it fits the outline and the height of the building, since the camera's place is only good to a few metres.
Also takes the two-storey front of building 228 off the three storeys behind it. Writes `fa` on the buildings. Run from the repository root after make_motels.py; safe to repeat.   python tools/pa/photo_walls.py"""
import collections, glob, json, math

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
    def bar(s, a, b, lo, hi, c, t=.1, o=.06): return s.put('L', a, b, lo, hi, c, t, o)
    def rail(s, a, b, lo, hi, c, o): return s.put('R', a, b, lo, hi, c, o)
    def skirt(s, a, b, lo, hi, c, o, p, q): return s.put('M', a, b, lo, hi, c, o, s.x(p), s.x(q))
    def gable(s, a, b, lo, hi, c, ridge, depth, roof, edge=WHITE): return s.put('G', a, b, lo, hi, c, s.x(ridge), depth, roof, edge)
    def bay(s, a, b, lo, hi, c, o0, o1, cap): return s.put('F', a, b, lo, hi, c, o0, o1, cap)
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
ORDER = {(302, 3): ('Sea Otter Clothing', 'Sandpiper Gallery', 'Sandpiper Salon', 'Hemlock Bakery'), (231, 3): ('Geoduck Pizza', 'Geoduck Scoops', 'Orca Chicken', "Sou'wester Pub")}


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
TONES = {104: '#cbb488', 105: '#b08c80', 221: '#7f6450', 310: '#6b6058', 253: '#77604e', 262: '#33353a', 402: '#727d94', 245: '#cfc49c', 101: '#6d7688', 374: '#809a5c', 340: '#563631', 338: '#a08777', 250: '#cbbf9c', 231: '#694a43', 71: '#6e594a', 90071: '#6e594a', 239: '#303134', 302: '#7c6752', 49: '#5c4a44'}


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


# 86 and 11521: roofs that slope down over the end walls as well; colour of the roof where the aerial photo has it wrong
ROOFS = {86: ('#8a6655', (0, 1)), 11521: (None, (0, 1, 2, 3))}


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; was = {f: json.dumps(c, separators=(',', ':'), ensure_ascii=False) for f, c in C.items()}; split(C); rebuild(C); inns(); sheds(); laurel(); downtown(); shops(); n = 0; done = set()
    for f, c in C.items():
        for b in c.get('b', []):
            b.pop('fa', None); b['c'] = TONES.get(b['i'], b['c'])
            if b['i'] in ROOFS:
                c0, hip = ROOFS[b['i']]; b['rc'] = c0 or b['rc']
                for k in hip: b['r']['r'][k][6] = 1
            if b['i'] not in W: continue
            p = list(zip(b['p'][::2], b['p'][1::2])); turned = sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])) > 0; b['fa'] = {}; done.add(b['i'])
            for e, q in W[b['i']].items():
                L = math.dist(p[e], p[(e + 1) % len(p)]); assert not turned, b['i']; out = []
                for k, x, y, *m in q:       # nothing past the corners, but for what stands out over them
                    if k in 'PBWDRTHOA': x, y = max(0, x), min(L, y)
                    if y - x > .03 or k == '-': out.append([k, round(x, 2), round(y, 2), *m]); n += 1
                b['fa'][e] = out
            if b['i'] == 624: b['mo']['walls'] = []      # plain walls without a walk or posts, as the photos show
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != was[f]: open(f, 'w', encoding='utf8').write(s)
    assert done == set(W), set(W) - done; P = 'public/data-pa/pois.json'; pois = json.load(open(P, encoding='utf8'))
    for q in pois:      # the inn's sign is by its own office door, not on the motel next to it
        if q['n'] == 'Gull Inn' and q['b'] in (174, 228, 90228):
            b = next(b for c in C.values() for b in c.get('b', []) if b['i'] == 90228); a, d = b['p'][6:8], b['p'][8:10]; L = math.dist(a, d); q.update(b=90228, x=round(a[0] + (d[0] - a[0]) * 1.7 / L, 3), z=round(a[1] + (d[1] - a[1]) * 1.7 / L, 3), nx=round((d[1] - a[1]) / L, 3), nz=round(-(d[0] - a[0]) / L, 3))
        if q['n'] == 'Chaste Bank' and q['b'] == 71: q['b'] = 90071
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
    Q = 'public/data-pa/uses.json'; U = json.load(open(Q, encoding='utf8'))
    for v in U.values():      # its front is the same kind of building as the rest of the inn
        for a, *new in ((228, 90228), (437, 90437), (11490, 91490, 91491), (71, 90071)):
            if a in v: v += [i for i in new if i not in v]
    json.dump(U, open(Q, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pois, open(P, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print(len(W), 'buildings,', sum(map(len, W.values())), 'walls,', n, 'pieces')


if __name__ == '__main__': main()
