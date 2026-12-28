"""The larger buildings at the top of the bluff west of the Truck Route (shops, workshops, school, apartments), wall by wall, as street photos of February 2026 show them.
photo_walls.py draws them with the rest; numbers are photo metres, read off cuts with a metre grid. `at(building, edge, xa, xb, h0)` stretches the photo so that xa to xb is the whole edge."""
import math

PAINT = {137: '#6f5046', 6571: '#cbc8c1', 6438: '#565d66', 6569: '#d9d8d2', 7031: '#a9c0a8', 1588: '#dfe0dc', 1589: '#dfe0dc', 1590: '#d3d6d6', 1549: '#a55f45', 6744: '#d6c9ab', 7155: '#bdb29b', 141: '#94604c', 11510: '#7f918b', 6623: '#a3988a', 6011: '#8a5046', 6105: '#a49a8a',
         142: '#aac9de', 144: '#46607d', 2184: '#a3492c', 134: '#a5a7a3', 139: '#4b6c90', 1846: '#cdc7bb', 6099: '#978b7c', 6252: '#6f423b', 6423: '#928c80', 7056: '#b5b3aa', 7232: '#dcdbd4', 6260: '#ddd3bb', 97: '#a05a42', 4775: '#aeada5', 2134: '#4b3e36', 6040: '#a99b88'}
TRIMS = {1846: '#8f9498', 6438: '#cdd2d6', 6569: '#3f342d', 7031: '#33483f', 1588: '#2f6ca6', 1589: '#2f6ca6', 1590: '#2f6ca6', 6744: '#6a4a37', 7155: '#7c4038', 11510: '#dfe3e4', 6623: '#5d5148', 144: '#2e333c', 2184: '#3b322f', 134: '#dcdad3', 6099: '#3a6a9c', 6252: '#5b4338', 4775: '#5a463c', 6040: '#e2ded5', 97: '#dcdad3'}
ROOFS = {6569: ('#5a5c48', ()), 7031: ('#3f554b', ()), 6623: ('#6d5448', ()), 6744: ('#8a6450', ()), 6260: ('#80584a', ()), 6438: ('#55504a', ())}
LOW = {11510: 3.85, 141: 3.2, 142: 3.6, 139: 3.05, 6423: 4.9, 2134: 3.75}      # the edge of a flat roof stands .75 m over this; at 11510 lidar took the firs over it for the roof
BLUE, IRON, PALE = '#3f6da6', '#33302e', '#e4e4de'


def draw(Wall, C):
    P = {b['i']: b['p'] for c in C.values() for b in c.get('b', []) if b['i'] in PAINT}
    def L(b, e): p = P[b]; n = len(p) // 2; return math.dist(p[e * 2:e * 2 + 2], p[(e + 1) % n * 2:(e + 1) % n * 2 + 2])
    def edges(b): return [e for e in range(len(P[b]) // 2) if L(b, e) > .3]
    def at(b, e, xa=0, xb=None, h0=0, ky=None): k = 1 if xb is None else L(b, e) / (xb - xa); w = Wall(b, e, xa, h0, k, ky or k); w.a, w.b = xa, xa + L(b, e) / k; return w
    def rock(w, a, b, lo, hi): return w.put('T', a, b, lo, hi, '#a3a199', 1)       # river stones set in mortar
    def peak(w, a, b, lo, hi, c, ridge, mat='stucco', o=.04, d=0): return w.put('Y', a, b, lo, hi, c, w.x(ridge), mat, o, d)
    def full(w, c, mat='stucco', lo=-9, hi=30, o=.02): w.q.append(['P', 0, round((w.b - w.a) * w.t[2], 2), lo if lo > -9 else 0, hi, c, mat, o]); return w      # the whole wall, up to its top
    def tall(w, a, b, lo, hi, c, mat='stucco', o=.03): return w.put('P', a, b, lo, hi, c, mat, o, 1)        # goes on over the listed height, where a higher part of the building stands
    def roll(w, a, b, lo, hi, c, nx=1, nh=4, lit=0): return w.put('U', a, b, lo, hi, c, nx, nh, lit, .06)
    def every(b, c, mat='stucco', but=()):
        for e in edges(b):
            if e not in but: full(at(b, e), c, mat)
    def lines(w, a, b, lo, hi, c, step=.4):     # upright boards
        n = round((b - a) * w.t[2] / step)
        for k in range(1, n): x = a + (b - a) * k / n; w.box(x - .012, x + .012, lo, hi, c, .02, .045)
        return w

    # ---- 141: brick under a deep band of pale blue boards
    BR, BAND = '#94604c', '#a6b7c6'; every(141, BR, 'brick', (5, 6, 7))
    for e in edges(141):
        if e not in (5, 6, 7): w = at(141, e); w.q[:0] = []; full(w, BR, 'brick'); w.box(0, L(141, e), 2.75, 4, BAND, 0, .14, 'siding')
    w = at(141, 6, -1, 12.9, .4); full(w, BR, 'brick').panel(2.1, 6.95, .5, 1.3, '#c8d3da', o=.05).win(2.2, 6.75, 1.3, 3, 5, 2, glass='#59625f').box(-1, 12.95, 3.1, 4.4, BAND, 0, .16, 'siding')
    w = at(141, 7, -.2, 9.55, .45, 1.03); full(w, BR, 'brick').door(5.6, 6.4, .45, 2.45, '#6d5a4c').win(5.6, 6.42, 2.5, 2.95).win(6.5, 8.15, 1.45, 2.95, 2, 2).panel(6.5, 8.2, .45, 1.45, '#c2cfd8', o=.06).box(.15, .24, .45, 3, '#c2cfd8', 0, .1).box(-.2, 9.55, 3, 4.15, BAND, 0, .16, 'siding').box(3.05, 3.2, 2.25, 2.4, '#c9c6bd', 0, .1)
    w = at(141, 5, -1.45, 8.75); full(w, BR, 'brick').win(2.95, 4.2, .9, 2.8, 1).win(4.25, 6.75, .9, 2.8, 2).box(7.2, 8, 0, 2.8, '#4c3a33', 0, .05).box(-1.45, 8.75, 2.85, 4, BAND, 0, .16, 'siding')

    # ---- 142: the pale blue garage, two glazed roll-up doors, blue band round the front
    B1, B2, B3 = '#aac9de', '#4f90c2', '#83bfdd'; every(142, B1, but=(0, 2, 3))
    w = at(142, 0, -2.1, 10.9, .35); full(w, B1)
    for a, b in ((1.65, 5.2), (6.2, 9.8)): w.panel(a, b, .35, 3.95, B3, o=.04).win(a + .1, b - .1, 1.3, 3.9, 3, 4, frame='#e9eef0', glass='#3c4a50', o=.07)
    w.box(-.3, .6, 3.2, 3.65, '#30363c', 0, .07).box(.95, 1.05, .4, 3.95, B2, 0, .06)
    w = at(142, 2, -.4, 12.6, .2, 1.03); full(w, '#9cc0dc').win(8.8, 9.95, 1.9, 3.15, 5, 2, frame='#d7e2ea', glass='#46525a').box(10.8, 12.35, .2, 1.35, '#5d4a40', 0, .7).box(-.4, 12.6, 3.95, 4.15, PALE, 0, .12)
    for x in (3.6, 6.1, 7.8): w.box(x, x + .07, .2, 3.95, '#7ea6c4', 0, .08)
    w = at(142, 3, .3, 8.9, .1, .87); full(w, '#cfd9e0').box(.3, 8.9, 3.12, 3.38, B2, 0, .06).box(6.05, 8.9, .1, .9, B2, 0, .06).win(6.2, 8.55, .95, 3.05, 2, frame=B2, glass='#4a565c').box(.3, 8.9, 4.72, 4.92, B2, 0, .06).box(3.72, 6.45, 3.4, 4.72, '#dfe5e8', 0, .06).sign(3.85, 6.35, 3.55, 4.6, .09)
    for a in (.78, 3.22): w.door(a, a + .78, .25, 2.5, '#c3ced6').win(a, a + .78, 2.55, 3.05, 2, 2, frame='#e9eef0')

    # ---- 6571: the corner grocery, white, its street front all windows and posters
    every(6571, '#cbc8c1', but=(3, 4)); w = at(6571, 3, 1, 1 + L(6571, 3)); full(w, '#b9bcbc'); roll(w, 13.6, 15.9, 0, 2.75, '#9ea2a3', 1, 5).door(16.75, 17.65, .1, 2.45, '#8b7a68', 1)
    w = at(6571, 4); full(w, '#cbc8c1').box(4.95, 11.8, 3.32, 3.95, '#c9b596', 0, .1).win(2.85, 4.75, .45, 3.2, 1, frame='#d8d5cc', glass='#7f8a78').box(3, 4.6, .6, 2.6, '#8b9a72', .05, .07).box(3.05, 4.55, 2.65, 3.1, '#d9d6c9', .05, .07).win(4.95, 7.05, .4, 3.2, 1, glass='#33383b').box(5.25, 6.65, 1.3, 2.45, '#2a2b2d', .05, .08).box(5.3, 6.55, 2.6, 3, '#8c2f2b', .05, .08)
    for a, b in ((7.15, 7.95), (8.05, 8.85)): w.door(a, b, .02, 2.45, '#d5d5d0', 1)
    w.win(7.1, 8.9, 2.55, 3.2, 2).win(9.05, 11.9, .05, 3.2, 1, glass='#33383b')
    for k, c in enumerate(('#46699c', '#39806a', '#8aa04a', '#c9b13c', '#b4503a')): w.box(9.2 + k * .52, 9.68 + k * .52, .2, 2.2, c, .05, .07)
    w.box(9.2, 11.75, 2.25, 3.05, '#4b3f76', .05, .07).box(1, 2.4, 1.9, 3, '#dcdcd6', 0, .05).box(12.6, 13.9, 0, 2, '#8f2f33', 0, .7).box(12.75, 13.75, .3, 1.8, '#2c3650', .7, .72).box(13.95, 15, 0, 2, '#dfe0dc', 0, .7).sign(2.4, 4.7, 3.4, 3.95, .06).sign(8.9, 11.7, 3.4, 3.9, .12)

    # ---- 6438: the electrician's shed, two red doors in dark grey
    G = '#565d66'
    for e in edges(6438): full(at(6438, e), G if e in (2, 3, 4) else '#cfcbc0', 'siding' if e not in (2, 3, 4) else 'stucco')
    w = at(6438, 3, 2.5, 11.2, .9); full(w, G); roll(w, 3.5, 5.9, .9, 3.55, '#7d3f3c', 1, 5); roll(w, 7.9, 11, .9, 3.7, '#7d3f3c', 1, 5); w.door(6.55, 7.4, .9, 2.65, '#8a4541').box(6.05, 7.72, 2.72, 3.52, '#c9d2d9', 0, .07).sign(6.15, 7.62, 2.8, 3.45, .1).box(6.12, 6.4, 2.1, 2.5, '#d4d4cf', 0, .05).box(2.5, 11.2, 4.15, 4.3, '#30353b', 0, .1)

    # ---- 6569: the hair salon, white boards under a brown gable, a covered walk with dark rails along the front
    WH, BRN = '#d9d8d2', '#4b3d34'
    w = lines(full(at(6569, 0, 2.9, 15.1, 1), WH, 'plaster'), 5.3, 14.4, 1, 3.2, '#c4c4be'); w.box(2.9, 3.05, 1, 3.35, BRN, 0, .14); peak(w, 2.9, 15.1, 3.1, 5.45, BRN, 9, 'planks', .05)
    for a, b, lo, hi, n in ((5.55, 6.5, 2.45, 3.15, 2), (7, 7.95, 2.65, 3.15, 2), (8.45, 9.4, 2.7, 3.2, 2), (9.85, 10.75, 2.7, 3.2, 2), (11.2, 12.15, 2.45, 3.2, 2)): w.win(a, b, lo, hi, n)
    w.box(7.1, 7.85, 2.2, 2.6, '#c9c9c2', .02, .06)
    w = full(at(6569, 1, 2.6, 21.6, .4), WH, 'plaster'); w.door(4, 5, .4, 2.2, BRN).box(7.8, 9.4, 1.9, 3.1, '#4a4038', 0, .05).box(2.6, 2.75, .4, 3.3, BRN, 0, .06)
    w = full(at(6569, 2, -.9, 12.1, .3), WH, 'plaster'); w.win(.7, 2.4, 1.8, 2.85, 1, glass='#8d877b').win(6.3, 7.9, 1.8, 2.85, 1, glass='#8d877b').box(3.5, 5.2, 2.1, 2.65, '#bdb9ae', 0, .05); peak(w, -.9, 12.1, 2.85, 5.1, '#6b6058', 5.6, 'planks', .05)
    w = full(at(6569, 3, 1, 19.2, .45), WH, 'plaster'); w.win(3.1, 5.2, 1.4, 2.7, 1, frame=BRN).door(6.45, 7.6, .5, 2.7, '#2f2b29', 1).win(8.1, 9, 1.3, 2.7, frame=BRN).win(9.3, 10.3, 1.3, 2.7, frame=BRN).win(10.65, 11.7, 1.2, 2.7, frame=BRN).win(15.2, 16.8, 1.9, 2.7, 2).box(14, 14.3, 1.3, 1.9, '#a9aba8', 0, .16).box(14.9, 14.98, .45, 2.9, BRN, 0, .07).rail(1.3, 6.3, .5, 1.55, BRN, 1.5).rail(8, 11.7, .5, 1.5, BRN, 1.5)
    for x in (1.3, 4.8, 8.15, 11.6): w.box(x, x + .13, .45, 2.95, BRN, 1.4, 1.54)
    w.box(1, 19.2, 2.95, 3.1, BRN, 0, 1.6).box(7.6, 8, 1.35, 1.9, '#8f3b37', 1.42, 1.5).box(8.35, 10.05, 3.35, 4.3, '#2d2f33', .3, .4)

    # ---- 7031: pale green with a dark green trim, tall workshop and low offices with a brick foot
    PG, DG, BK = '#a9c0a8', '#3a4f47', '#8a6b59'; every(7031, PG, but=(0, 1, 2, 4, 7)); full(at(7031, 4), '#d6d7d1')
    w = at(7031, 7, .3, 18, .35); full(w, PG); tall(w, .5, 9.2, .35, 4.05, PG); roll(w, 4, 8.1, .35, 3.95, '#dadbd6', 1, 6); w.door(9.6, 10.5, .3, 2.25, '#4f6175').box(9.3, 9.5, .35, 3, DG, 0, .1).box(.35, .5, .35, 4.4, DG, 0, .1).box(9.5, 18, 2.6, 2.85, DG, 0, .8).box(5.75, 6.1, 4.2, 4.5, '#c9cbc5', 0, .2).box(.75, 1.15, 1.4, 2.15, '#b9beb9', 0, .16).box(17.3, 17.4, .3, 2.6, '#8fa892', 0, .08).box(11.1, 11.2, .3, 2.4, '#8fa892', 0, .08).box(17.85, 18, .35, 1.4, BK, 0, .06, 'brick'); peak(w, 1, 10, 4.4, 6, '#7f9a92', 5.5, 'siding', .05)
    w = at(7031, 0, 1.8, 13.3, .5); full(w, PG).panel(1.8, 13.3, .5, 1.52, BK, 'brick', .06); roll(w, 3, 5.4, .5, 2.4, '#43574f', 1, 4); w.win(6.3, 7.35, 1.6, 2.28, 2).win(7.4, 8.35, 1.6, 2.28, 2).box(9, 10.9, .5, 2.55, '#4d5a50', 0, .05).door(9.3, 9.98, .55, 2.2, PALE, 1).box(1.8, 13.3, 2.6, 2.85, DG, 0, .7).box(10.2, 10.5, 1.9, 2.1, '#b98f80', .05, .09)
    w = at(7031, 1, -.95, 2.35, .5); full(w, PG).panel(-.95, 2.35, .5, 1.75, BK, 'brick', .06).box(-.95, 2.35, 2.75, 3.25, DG, 0, .5)
    w = at(7031, 2, -1.1, 3.1, .7); full(w, PG).panel(-1.1, 3.1, .7, 1.85, BK, 'brick', .06).box(.95, 2.2, 2.05, 2.6, '#c8a79b', 0, .06).box(.6, 2.7, 1.95, 2.7, '#5f7a68', 0, .03).box(-1.1, 3.1, 2.75, 3.4, DG, 0, .3)

    # ---- 1588 and 1589: open lumber sheds, a white band and a blue edge round the roof, stacks on racks inside
    WOOD = ('#a8744a', '#b98a5e', '#8c6242', '#c49a6c')
    for i in (1588, 1589):
        for e in edges(i):
            n = L(i, e); w = at(i, e); long = n > 25; w.box(0, n, 4.75, 5.9, PALE, 0, .12, 'metal').box(0, n, 5.75, 5.95, '#2f6ca6', 0, .2)
            def racks(a, b, m):
                for k in range(m):
                    x = a + (b - a - 2.1) * k / max(1, m - 1)
                    for j, y in enumerate((.1, 1.45, 2.75)):
                        if (k * 7 + j * 5 + i) % 9 > 1: w.box(x, x + 2.1, y, y + .75 + .3 * ((k + j) % 2), WOOD[(k * 3 + j) % 4] if (k + j) % 5 else '#cfd3d2', -3.4, -1.1)
            if not long:
                w.parking(.4, n - .4, 4.7, 9, '#3d3731'); racks(1, 5.6, 2); racks(n - 5.6, n - 1, 2)
                for x in (.5, 5.9, n - 5.9, n - .5): w.box(x - .12, x + .12, 0, 4.75, '#7f8286', -.3, 0)
                continue
            w.parking(9.4, n - 9.4, 4.7, 6, '#3d3731').panel(0, 9.4, 0, 4.75, '#4a433b', 'planks', .01).panel(n - 9.4, n, 0, 4.75, '#4a433b', 'planks', .01); racks(9.8, n - 9.8, 8)
            for y in (1.3, 2.62): w.box(.7, n - .7, y, y + .12, '#6a4a35', 0, .1)
            for k in range(8): x = .6 + (n - 1.2) * k / 7; w.box(x - .12, x + .12, 0, 4.75, '#7f8286', 0 if x < 9 or x > n - 9 else -.3, .1)
    # ---- 1590: white ribbed metal with the same blue edge
    every(1590, '#d3d6d6', 'metal')

    # ---- 11510: one storey, grey green, white roof edge
    every(11510, '#7f918b', but=(3,)); w = at(11510, 3, -.1, L(11510, 3) - .1, .2); full(w, '#7f918b').win(4.65, 7.8, .95, 3.75, 3, 1, frame='#e6e9ea', glass='#5a686c').box(4.65, 7.8, 3.12, 3.24, '#e6e9ea', .05, .08).win(10.55, 11.55, .8, 2.55, frame='#e6e9ea').box(15.5, 15.8, 2.9, 3.3, '#aab4b2', 0, .14)
    for e in edges(11510): at_top = Wall.eave; at_top(_same(Wall, 11510, e), 0, L(11510, e), .22, '#dfe3e4', .3, .3)

    # ---- 134: long grey boards, white eaves, an open porch at the end
    GR = '#a5a7a3'; every(134, GR, 'siding', (1, 3)); w = at(134, 1, 6.2, 20, -.7); full(w, '#989b98', 'siding').box(10.55, 16.4, -.7, 2.4, '#55565a', 0, .05).box(6.2, 20, 2.5, 2.75, PALE, 0, .12)
    for x in (6.15, 9.3, 10.05, 16.4): w.box(x, x + .42, -.7, 2.5, PALE, 0, .16)
    w.box(7.25, 8.75, 1.65, 2.6, '#d3d5d1', 0, .06).sign(7.35, 8.65, 1.75, 2.5, .09).box(11.9, 13.6, 4.2, 4.9, '#7e8180', 0, .05)
    w = at(134, 3, -4.3, 9.6, .9); full(w, '#989b98', 'siding').box(1.7, 2.1, 3.7, 4.2, '#b9bcb8', 0, .06)
    w = at(134, 0); w.box(10.2, 10.3, 0, 3.3, '#c6c4bb', 0, .1).box(0, L(134, 0), 3.2, 3.45, PALE, 0, .4)

    # ---- 139: the blue corner grocery under its shingled skirt of roof
    BL, SH, FR = '#4b6c90', '#4a4846', '#dfe5ea'; every(139, BL, 'siding', (1, 2, 3))
    w = at(139, 2, -1, 11.5, .3, 1.12); full(w, BL, 'siding').win(-.7, 2.2, 1.5, 2.55, 2, frame=FR).door(2.8, 3.8, .35, 2.55, FR).win(8, 9.5, 1.7, 2.6, 2, frame=FR).win(10.1, 10.75, 1.95, 2.55, 2, 2, frame=FR).box(4.35, 7.25, 1.55, 2.5, '#c5d6de', 0, .06).box(4.5, 6.7, 1.65, 2.4, '#3f8d97', .06, .08).box(6.72, 7.2, 1.6, 2.45, '#2c4f92', .06, .09).box(4.02, 4.12, .3, 2.8, FR, 0, .06)
    w = at(139, 3, 2.9, 14, .65); full(w, BL, 'siding').win(3.05, 3.5, 1.8, 2.3, 2, 2, frame=FR).win(3.75, 4.95, 1.8, 2.3, 3, 2, frame=FR).box(6.5, 9.4, 1.45, 2.3, '#dfe6ea', 0, .06).box(6.65, 9.25, 1.55, 2.2, '#6da3cf', .06, .08).sign(6.8, 9.1, 1.6, 2.15, .1).box(10.7, 11.75, .9, 2.4, '#33363b', 0, .06).door(11.8, 12.4, 1, 2.45, FR).box(3.6, 3.7, .65, 2.6, FR, 0, .06)
    w = at(139, 1, 0, None, .2); full(w, BL, 'siding').win(4.3, 5, 1.6, 2.65, frame=FR).box(5.1, 6.9, .2, 2, '#c9c5ba', 0, .7).box(5.45, 6.6, .4, 1.5, '#b98a4e', .7, .73).win(7.4, 8.8, 1.15, 2.6, 2, frame=FR, glass='#5c6360').door(9.5, 10.3, .3, 2.5, '#3a3e42', 1).door(10.4, 11.2, .3, 2.5, '#3a3e42', 1).win(11.7, 13.7, 1, 2.6, 2, frame=FR, glass='#5c6360').win(14.05, 14.8, 1.4, 2.6, 2, frame=FR).box(7, 7.35, .25, 1.05, '#4a4d4f', .1, .5).win(-0, .6, 1.6, 2.5, 2, 2, frame=FR).sign(11.75, 13.65, 2.1, 2.55, .08)
    for e in (1, 2, 3): n = L(139, e); _same(Wall, 139, e).q.append(['M', -.4, round(n + .4, 2), 2.68, 3.62, SH, .75, .35, round(n - .35, 2)])

    # ---- 1846: shops below and flats above on the corner, brown brick and cream boards, striped black awnings; low grey shops behind
    CR, BB, DK, AW = '#cdc7bb', '#9a8070', '#37322f', '#2b2726'; every(1846, '#8f9498', but=(1, 2, 3, 7, 8))
    w = at(1846, 3, 8.6, 32.8, .85); full(w, BB, 'brick'); tall(w, 8.6, 32.8, 3.4, 6.7, CR, 'siding', .04); w.box(8.6, 32.8, 3.25, 3.42, DK, 0, .1).box(8.4, 32.9, 6.6, 6.8, DK, 0, .5)
    for a, b, s in ((9.35, 10.75, 'both'), (12.1, 13.6, 'r'), (16.1, 17.5, 'r'), (20.7, 22.1, 'l'), (25.05, 26.45, 'both'), (29.2, 30.7, 'r')):
        w.win(a, b, 4.15, 5.2, 2, frame=DK, glass='#7f97a4', o=.08)
        if s == 'both': w.box(a - .35, a - .05, 4.15, 5.2, DK, .03, .09).box(b + .05, b + .35, 4.15, 5.2, DK, .03, .09)
        else: x = b + .1 if s == 'r' else a - .4; w.win(x, x + .28, 4.15, 5.2, frame=DK, glass='#7f97a4', o=.08)
    for a, b in ((9.2, 10.55), (12.35, 13.75), (17.5, 18.75), (21.7, 22.95), (26.75, 27.8), (30.6, 31.9)): w.win(a, b, 1.1, 2.4, frame='#b7b3a9', glass='#cfd5d6')
    for a, b in ((14.85, 16.2), (19.8, 21.05)): w.win(a, b, 1.1, 2.4, frame='#4a4541', glass='#4d5659')
    for a, c in ((11.15, '#3f3a38'), (16.45, PALE), (18.85, PALE), (23.4, PALE), (25.25, PALE), (28.6, PALE)): w.door(a, a + .68, .9, 2.4, c, 1)
    for a, b in ((8.65, 11.9), (14.4, 17.2), (18.7, 21), (23.4, 26.3), (28.2, 31)):
        w.skirt(a, b, 2.45, 3.2, AW, .95, a, b)
        for k in range(1, round((b - a) / .3)): x = a + .3 * k; w.box(x - .012, x + .012, 2.36, 2.46, '#b9ae98', .9, .97)
    for x in (12.4, 16.8, 21.4, 26): w.box(x, x + .3, 3.85, 3.95, '#6f6a62', .04, .1)
    w = at(1846, 2, 9 - L(1846, 2) / 1.1, 9, .75, 1.1); full(w, CR); tall(w, w.a, 9, 3.6, 6.7, CR, 'siding', .04); w.box(w.a, 9, 3.45, 3.62, DK, 0, .1).box(w.a, 9.1, 6.6, 6.8, DK, 0, .5).panel(8, 9, .75, 3.45, BB, 'brick', .05)
    for a, b, n in ((-.3, .2, 1), (1.7, 3, 2), (4.6, 7.8, 3)): w.win(a, b, 4.5, 5.7, n, frame=DK, glass='#7f97a4', o=.08)
    w.skirt(-1, 2.4, 2.5, 3.4, AW, .95, -1, 2.4).box(2.8, 3.4, 2.9, 3.3, '#c6bca6', 0, .14).win(6.4, 8, .8, 2.4, frame='#7a5f50', glass='#dfe0dc').door(-.75, .2, .8, 2.4, '#5a4c42', 1).win(.5, 1.6, 1.4, 2.4, 2, frame=DK)
    w = at(1846, 1); full(w, CR); tall(w, 0, L(1846, 1), 3.6, 5.6, CR, 'siding', .04).box(0, L(1846, 1), 3.45, 3.6, DK, 0, .1)
    w = at(1846, 7, 2.2, 13.5, .8, 1.02); full(w, '#90959a').panel(2.6, 13.5, .8, 1.22, '#7b5a4c', 'brick', .06).win(3.1, 4.2, 1.4, 2.6, 2, frame=PALE, glass='#a9b6ba').door(4.42, 5.2, 1, 2.7, PALE).win(5.5, 6.6, 1.4, 2.6, 2, frame=PALE, glass='#a9b6ba').win(7.2, 8.15, 1.4, 2.45, frame='#5a5f64').win(9, 10.2, 1.25, 2.4, frame='#5a5f64').door(10.4, 11.15, .85, 2.35, '#2d2f33', 1).win(11.6, 12.95, 1.25, 2.35, frame=PALE, glass='#8b979c').box(8.2, 13.5, 2.5, 2.58, '#d5dadc', 0, 1.3).skirt(2.3, 13.5, 2.75, 3.3, '#494440', .6, 2.3, 13.5).box(2.6, 13.5, 3.2, 5.55, '#8a8f94', -.35, .24).box(2.2, 2.65, .8, 3.2, '#2f2f33', 0, .5)
    w = at(1846, 8, 0, None, .3); full(w, '#7f90a1').door(8.4, 9.35, .3, 2.35, '#3b3d42').win(11.45, 12.75, 1.5, 2.45, 2).door(13.4, 14.45, .55, 2.6, '#a9bfd4').win(17, 18.8, 1.8, 2.65, 2).box(9.8, 9.95, .3, 3, '#66788a', 0, .1).panel(10.2, 25.3, .3, 2.95, '#6f88a5', 'siding')

    # ---- 6099: self storage, grey block and blue doors
    BLK, DB = '#978b7c', '#2f5c96'; every(6099, BLK, 'concrete', (1, 2)); w = at(6099, 1, 0, None, .4); full(w, BLK, 'concrete')
    for a in (.2, 1.68, 3.12, 4.58, 6.05, 7.5, 8.95): roll(w, a, a + 1, .45, 2.65, DB, 1, 9)
    w = at(6099, 2, 0, 38.3, .15, 1.09); full(w, BLK, 'concrete')
    for a, b in ((1.7, 2.75), (3.2, 5.45), (6, 8.3), (8.9, 11.2), (11.75, 14.05), (14.65, 16.95), (17.65, 18.8), (19.35, 20.5), (21.05, 23.4), (24, 26.4), (26.95, 29.4), (30, 32.35), (33, 35.4), (36, 37.1)): roll(w, a, b, .2, 2.3, DB, 1, 9)

    # ---- 6423 and 7056: river stone piers, grey ribbed walls, a deep band of blue metal
    ST, RW = '#96928a', '#b5b3aa'
    def band(w, a, b, lo, hi, o=.6): return w.box(a, b, lo, hi, BLUE, 0, o, 'metal')
    for e in edges(6423):
        if e != 1: n = L(6423, e); w = full(at(6423, e), '#928c80', 'metal'); rock(w, 0, min(3, n / 3), 0, 4.4); band(w, 0, n, 4.1, 5.7)
    w = at(6423, 1, .1, 13.5, 1.1); full(w, '#928c80', 'metal').win(3.95, 8.2, 1.25, 2.45, 5, glass='#8f9384').win(8.5, 9.9, 1.35, 2.45, 2, glass='#3f474a'); rock(w, 1.4, 3.85, 1.1, 4.4); rock(w, 10, 12.6, 1.1, 4.4); band(w, .1, 13.5, 4.35, 5.7, .5)
    for e in edges(7056):
        if e not in (0, 1, 2, 3, 4, 5): n = L(7056, e); w = full(at(7056, e), RW, 'metal'); band(w, 0, n, 3.3, 4.5)
    w = at(7056, 0); full(w, '#a3a29b', 'metal'); rock(w, 15, L(7056, 0), 0, 4.2); band(w, 0, L(7056, 0), 4.2, 5.6, .5)
    w = at(7056, 1, 4.5, 32, .8, 1.15); full(w, RW, 'metal').door(11.7, 12.3, .85, 2.5, '#c9c9c2').box(13.6, 14.3, 3, 3.65, '#dfe3e6', 0, .25)
    for a, b in ((5.8, 6.9), (9.7, 11.4), (14.3, 16), (19, 20.9), (23.8, 25.6), (28.7, 30.3)): rock(w, a, b, .8, 4.2)
    for a, b in ((7, 9.6), (12.5, 14.2), (16.2, 18.9), (21, 23.7), (25.7, 28.6)): w.win(a, b, 1.7, 2.65, 5 if b - a > 2 else 3, glass='#4d585c')
    band(w, 4.5, 32, 4.1, 5.6, .5)
    w = at(7056, 2); full(w, RW, 'metal').win(.1, 2.3, 1.5, 2.5, 4); rock(w, 2.4, L(7056, 2), 0, 4)
    w = at(7056, 3, -.5, 36.2, .6); full(w, RW, 'metal').door(4.35, 4.85, .7, 2.6, '#4a4d50', 1).door(19.25, 20.1, .7, 2.6, '#4a4540', 1)
    for a, b in ((-.5, 4.3), (4.9, 5.55), (8.4, 9.75), (9.85, 10.6), (18.4, 19.2), (20.2, 21.85)): rock(w, a, b, .6, 3.2)
    for a, b, n in ((5.6, 8.25, 5), (10.7, 13.7, 5), (14.1, 18.3, 8), (21.95, 23.3, 3), (24.25, 27, 5), (29.2, 34.15, 9)): w.win(a, b, 1.5, 2.55, n, frame='#8f8a80', glass='#3f474a')
    for x in (13.85, 23.4, 24.1): w.box(x, x + .14, .7, 2.9, PALE, 0, .12)
    band(w, 4.3, 36.2, 3.15, 4.2)
    w = at(7056, 4, -.3, 19.4, .5); full(w, RW, 'metal').win(4.6, 9.2, 1.6, 2.8, 5, frame='#6a6d70', glass='#30373a').win(10.75, 18.4, 1.6, 2.8, 8, frame='#6a6d70', glass='#30373a'); band(w, -.3, 19.4, 3.55, 4.75)
    w = at(7056, 5, 0, None, .2); full(w, RW, 'metal').win(1, 6.15, 1.5, 2.55, 6, frame='#8f8a80', glass='#6a7376').win(9.7, 14.3, 1.6, 2.55, 6, frame='#8f8a80', glass='#6a7376').box(16.25, 17.6, .8, 2.9, '#3d3a37', 0, .05).door(16.4, 17.4, .8, 2.7, '#3d3a37', 1).win(21.5, 26, 1.7, 2.7, 6, frame='#8f8a80', glass='#4d5659').win(29.8, 31, 1.75, 2.7, 3, frame='#8f8a80').box(16.5, 28.5, .1, .75, '#a3a199', .7, 1.4, 'concrete').hedge(17, 22.5, .75, 1.15, '#5a6b3c', .8, 1.3)
    for a, b in ((14.35, 16.2), (17.7, 19.4), (26, 26.6), (31.05, 31.6)): rock(w, a, b, .4, 3.2)
    roll(w, 33, 35.4, .5, 3.3, '#d9d6cb', 3, 4, 1); roll(w, 36, 38.3, .5, 3.3, '#d9d6cb', 3, 4, 1); band(w, 0, L(7056, 5), 3.35, 4.5)

    # ---- 7232, 6260, 6011: long apartment houses, only the sides the photos show
    every(7232, '#dcdbd4', 'siding', (0, 1)); full(at(7232, 1), '#8f877a', 'siding'); w = at(7232, 0, -2.9, 37.3, .4, 1.1); full(w, '#dcdbd4', 'siding')
    for a, b in ((1.7, 3.05), (7, 7.95), (10.6, 11.95), (15, 15.9), (19.2, 20.4), (23.2, 24.75), (27.15, 28.7), (31, 31.8), (34.6, 36.2)): w.win(a, b, 3.35, 4.15, 2).win(a, b, .95, 1.6, 2)
    w.box(27, 27.12, .5, 4.1, '#6b5548', 0, .1).box(17.75, 17.83, .5, 4.1, PALE, 0, .1).box(-2.9, 37.3, .4, .7, '#b9b7ae', 0, .05)
    BR, TAN = '#6d5650', '#c9bda4'; every(6260, '#ddd3bb', 'stucco', (3,)); w = at(6260, 3, -.6, 25.9, .2, 1.17); full(w, BR, 'brick')
    for a in (-.6, 2.85, 6.45, 11.25, 15.4, 19.9, 23.4): w.panel(a, a + 1.55, .2, 9, TAN, 'siding', .05).win(a + .15, a + 1.4, 4, 4.85, 2, o=.08).win(a + .15, a + 1.4, 1.65, 2.55, 2, o=.08)
    for a in (4.5, 12.95, 21.5): w.box(a, a + 1.85, .2, 4.9, '#7d7263', 0, .04).box(a, a + 1.85, 2.75, 2.95, '#a89a80', .04, .1).door(a + .5, a + 1.3, .25, 2.2, '#5f4b3e')
    w.eave(-.6, 25.9, .45, '#80584a', .6, .3)
    RB, BD = '#80625a', '#5d4139'; every(6011, '#8f4c43', 'siding', (0,)); w = at(6011, 0, 0, None, .2, 1.27); full(w, RB, 'brick')
    for a in (3.2, 8.2, 11.8, 16.7, 20.2, 24.8): w.panel(a, a + 1.5, .2, 5, BD, 'siding', .05).win(a + .2, a + 1.25, 4.1, 4.95, 2, o=.08).win(a + .2, a + 1.25, 1.6, 2.5, 2, o=.08)
    for a in (9.8, 18.3): w.box(a, a + 1.6, .2, 4.8, '#3c2f2a', 0, .04).box(a, a + 1.6, 2.65, 2.85, '#6b5548', .04, .1)

    # ---- 6105: a blank tan hall behind poplars
    every(6105, '#a49a8a')

    # ---- 6744 and 6252: three storeys on the slope side, two on the parking side with an open stair through the middle
    CM, PO = '#d6c9ab', '#694a37'; every(6744, CM, 'siding', (0, 2)); w = at(6744, 0, -.1, 17); full(w, '#d2c6a8', 'brick')
    for x in (0, 1.95, 5.8, 7.6, 9.9, 11.75, 15.4, 16.8): w.box(x, x + .2, 0, 5.5, PO, 0, .12)
    w.panel(.25, 1.9, 0, 5.5, CM, 'siding', .05).panel(6.05, 7.55, 0, 5.5, CM, 'siding', .05).panel(10.15, 11.7, 0, 5.5, CM, 'siding', .05).panel(15.65, 16.75, 0, 5.5, CM, 'siding', .05).win(.4, 1.8, 4.5, 5.2, 2, o=.08).win(.4, 1.8, 1.95, 2.6, 2, o=.08).win(10.2, 11.6, 4.5, 5.2, 2, o=.08).win(10.2, 11.6, 1.95, 2.6, 2, o=.08).win(6.1, 7.5, 4.5, 5.2, 2, o=.08).win(6.1, 7.5, 1.95, 2.6, 2, o=.08).win(15.7, 16.75, 4.5, 5.2, 2, o=.08).win(15.7, 16.75, 1.95, 2.9, 2, o=.08)
    w.box(7.8, 9.9, 0, 5.4, '#6d5a40', 0, .04).door(8.5, 9, .1, 2.2, '#6a3f2c').door(9.05, 9.75, 3.05, 5.1, '#4b3a30').box(7.8, 9.9, 2.75, 3, PO, .04, .5).rail(7.8, 9, 3, 4, PO, .5).bar(9, 9.8, .1, 3, PO, .16, .35).box(8.8, 9.05, 4.2, 4.5, '#efe9d8', .04, .2)
    w = at(6744, 2, -1.4, 15.65, .4); full(w, CM, 'siding')
    for lo in (5.15, 2.45):
        for a, b in ((2, 6.4), (8.6, 13.05)): w.box(a, b, lo + .1, lo + 2.1, '#a89a7e', 0, .03).win(a + .9, a + 2.7, lo + .25, lo + 2, 2, o=.06).box(a, b, lo - .1, lo + .1, '#cdbf9f', 0, 1.2).rail(a, b, lo + .1, lo + 1.3, '#d9cdb0', 1.2)
    for a, b in ((-.4, 1.2), (13.35, 15.1)): w.win(a, b, 6.25, 7.3, 2).win(a, b, 3.75, 4.85, 2).win(a, b, .95, 2.05, 2)
    for a in (2.9, 9.5, 11.4): w.win(a, a + 1.4, .75, 2, 2)
    RD = '#6f423b'; every(6252, RD, 'siding', (0, 1, 2, 3)); w = at(6252, 0, .75, 17.85, .3); full(w, RD, 'siding')
    for lo in (5.7, 2.85):
        for a, b in ((3.75, 7.1), (10.6, 13.9)): w.box(a, b, lo, lo + 2, '#82614f', 0, .03).win(a + 1.2, b - .45, lo + .15, lo + 1.75, 2, o=.06).box(a, b, lo - .15, lo + .03, '#5b4338', 0, 1.1).rail(a, b, lo + .03, lo + 1.15, '#7c6152', 1.1)
    for a, b in ((1.25, 3), (15.55, 16.6)): w.win(a, b, 6.35, 7.4, 2).win(a, b, 3.8, 4.85, 2)
    w.door(1.15, 1.9, .5, 2.2, '#5a322d').win(2.15, 3, .75, 2.2).win(3.75, 5.55, .75, 2.15, 2).win(5.75, 7.5, .75, 2.15, 2).win(10.4, 12.2, .75, 2.15, 2).win(12.4, 14.1, .75, 2.15, 2).win(15.55, 16.6, .9, 2.1, 2)
    w = at(6252, 3, .7, 9.4, .3); full(w, RD, 'siding').win(5.6, 6.75, 5.3, 6.3, 2).win(5.6, 6.75, 2.85, 3.85, 2).win(4.75, 5.6, .65, 1.35, 2).win(5.8, 6.95, .55, 1.35, 2).win(7.1, 8.8, .55, 1.35, 3).box(1.25, 1.33, .3, 6, '#cfcac0', 0, .1)
    w = at(6252, 1); full(w, RD, 'siding').win(3.05, 4.25, 2.7, 3.85, 2).win(1.5, 2.75, .2, 1.1, 2).win(3.1, 4.15, .2, 1.1, 2).win(4.3, 5.25, .2, 1.1, 2).win(3.05, 4.25, 5.1, 6.2, 2)
    w = at(6252, 2, -.55, 16.2, .1, 1.05); full(w, '#cbbd9f', 'brick').box(6.85, 8.75, .1, 5.5, '#4a3a30', 0, .04).bar(7.1, 8.3, .2, 3, '#c3b392', .22, .3).box(6.85, 8.75, 2.85, 3.05, '#8a7458', .04, .12).box(-.6, 16.3, 5.4, 5.62, '#5b4338', 0, .5)
    for a, b in ((-.5, .95), (4.85, 6.6), (8.9, 10.65), (14.6, 16.1)): w.panel(a, b, .2, 5.4, '#c4ad80', 'siding', .05).win(a + .15, b - .15, 4.75, 5.4, 2, o=.08).win(a + .15, b - .15, 2.1, 2.65, 2, o=.08)

    # ---- 7155: beige boards over grey plaster, red brown balconies and roof edge, on top of a wall of boulders
    BE, LOWC, RB = '#bdb29b', '#8b8375', '#7c4038'
    def two(e, xa, xb, wins=(), balc=(), h0=2.1, top=7.1):
        n = L(7155, e); g = 1; w = at(7155, e, xa, xb, h0, 1.3); full(w, BE, 'siding').panel(xa, xb, h0, 4.75, LOWC, 'stucco', .04)
        for a, b in wins: w.win(a, b, 5.35, 6.4, 2, o=.07).win(a, b, 3.15, 4.15, 2, o=.07)
        for a, b in balc: w.box(a, b, 4.55, 4.75, RB, 0, 1.2).rail(a, b, 4.75, 5.55, IRON, 1.2).box(a, a + .1, h0, 4.55, RB, 1.05, 1.16).box(b - .1, b, h0, 4.55, RB, 1.05, 1.16)
        return w.box(xa, xb, 6.8, 7.02, RB, 0, .4)
    for e in edges(7155):
        n = L(7155, e) / 1.2
        if e == 0: two(e, 9.2 - n, 9.2, ((4.9, 6.2), (6.7, 8)), ((6.4, 9.2),))
        elif e == 2: two(e, .4, .4 + n, ((2.65, 4.4),), ())
        elif e == 4: two(e, .3, .3 + n, ((.9, 2.05), (3.2, 4.3), (5.7, 7)), ((4.3, 7.9),))
        elif e == 15: two(e, 1.2, 1.2 + n, ((2.6, 4.2), (5.65, 7.1)), ((1.6, 7.7),))
        elif e == 17: two(e, -.2, -.2 + n, ((-.1, .95), (2.4, 4)), ())
        elif e == 19: two(e, 0, n, ((.2, .95), (4.5, 5.9), (8.7, 9.85), (12.5, 13.8)), ((0, 2.6),))
        else: two(e, 0, n)

    # ---- 6623: taupe over brown with a dark belt, white windows and balcony rails, storage doors at one end
    UP, DN, BE = '#a3988a', '#867763', '#544a43'
    def flats(e, xa, xb, h0, ky, belt): w = at(6623, e, xa, xb, h0, ky); return full(w, UP, 'siding').panel(xa, xb, h0, belt, DN, 'siding', .04).box(xa, xb, belt, belt + .2, BE, 0, .07)
    w = flats(0, 7.5, 40.4, .6, 1.2, 2.85)
    for s in (0, 15.95):
        w.gable(11.4 + s, 20.5 + s, 5.45, 7.2, UP, 15.95 + s, 5.5, '#6d5448', BE)
        w.box(11.55 + s, 20.45 + s, .6, 5.4, '#6f655a', 0, .05).box(10.8 + s, 20.9 + s, 3.15, 3.35, BE, 0, 1.3).rail(10.8 + s, 20.9 + s, 3.35, 4.5, '#ebebe6', 1.3).box(15.95 + s, 16.15 + s, .6, 5.4, BE, .05, 1.2)
        for a in (12.35, 17.4): w.win(a + s, a + 2.45 + s, 3.4, 5, 2, o=.08).win(a + s, a + 2.45 + s, .7, 2.35, 2, o=.08)
        for a in (8.5, 21.5): w.win(a + s, a + 1.95 + s, 4.05, 5.2, 2).win(a + s, a + 1.95 + s, 1.05, 2.35, 2)
    w = flats(2, 4.9, 35.6, .6, 1.2, 3.05)
    for a in (5.7, 9.4, 14.85, 18.45, 21.45, 25, 30.3, 33.75): w.win(a, a + 1.15, 4.4, 5.35, 2).win(a, a + 1.15, 1.8, 2.75, 2)
    for a in (11.5, 27): w.box(a, a + 2.3, .6, 5.35, '#3f3935', 0, .05).box(a, a + 2.3, 3, 3.2, BE, .05, .12).box(a + .75, a + 1.25, 1.75, 2.2, '#c9c5bb', .05, .2).bar(a + 1.3, a + 2.2, .8, 3, '#8c857a', .14, .3)
    w = flats(3, 1.2, 11.5, .3, 1.28, 2.65)
    for a in (4.25, 4.7, 5.2, 5.65): w.box(a, a + .2, 1.6, 2, '#aeb0ab', .04, .18).box(a + .08, a + .12, 2, 4.7, '#aeb0ab', .04, .09)
    w.gable(2.4, 9.8, 5, 6.5, UP, 6, 1.5, '#6d5448', BE)
    w = flats(1, 1.9, 12.3, .4, 1.21, 2.6)
    for a in (2.6, 3.92, 5.22, 6.5, 7.72, 9.02, 10.25, 11.48): w.door(a, a + .75, .45, 2.3, '#e2e3df')
    w.box(1.9, 12.3, 2.55, 2.75, BE, 0, .6).win(2.6, 3.5, 3.4, 4.3, 2)

    # ---- 6040: taupe with white bands and corner boards, balconies let into the front
    TP, TW = '#a99b88', '#e2ded5'
    w = full(at(6040, 1, 2.2, 13.1, .3), TP, 'siding'); w.box(2.2, 13.1, 2.9, 3.05, TW, 0, .06).win(3.2, 4.75, 3.7, 4.55, 2).win(3.2, 4.75, 1.15, 2.4, 2).box(7.3, 7.6, 3.2, 3.4, '#5a554e', 0, .15)
    w = full(at(6040, 2, -.65, 21.7, .2), TP, 'siding'); w.box(-.65, 21.7, 2.95, 3.12, TW, 0, .06)
    for a, b in ((3.35, 12.35), (19.8, 21.7)): w.box(a, b, 4.25, 5.55, '#4a433c', 0, .04).box(a, b, .3, 2.5, '#4a433c', 0, .04).box(a, b, 2.65, 4.25, '#9a8d7b', 0, .16, 'siding').box(a, b, 4.2, 4.32, TW, 0, .2)
    for a, b in ((.1, 2.35), (13.15, 15.4), (16.8, 19)): w.win(a, b, 4.2, 5.5, 3).win(a, b, 1.2, 2.45, 3)
    for a, b in ((5.6, 7.6), (9.7, 11.6)): w.win(a, b, 4.4, 5.3, 2, o=.07).win(a, b, .4, 2.35, 2, o=.07)
    for x in (3.25, 7.75, 12.3, 19.7): w.box(x, x + .16, .2, 5.55, TW, 0, .2)
    w = full(at(6040, 3, 0, 11.55, 0), TP, 'siding'); w.box(5.8, 6.9, 0, 5.2, '#6d6255', 0, .05).door(5.95, 6.75, 3.1, 5, '#7d6a58').rail(5.8, 7.4, 3, 3.95, TW, 1.1).box(5.8, 7.4, 2.8, 3, TW, 0, 1.1).bar(7.4, 10.4, 2.9, .4, TW, .12, 1).bar(7.4, 10.4, 3.9, 1.4, TW, .07, 1).door(5.95, 6.75, .1, 2.2, '#7d6a58')
    w = full(at(6040, 0, 0, None, 0, 1.15), TP, 'siding')
    for a in (1.15, 3.65, 9, 12, 17.2, 19.7): w.win(a, a + 1.4, 3.5, 4.5, 2).win(a, a + 1.4, 1.1, 2.1, 2)

    # ---- 137: the school's low wing: brown brick on a concrete foot, painted panels and rows of windows to the front, white painted back, a long ramp
    BK, PN, CN = '#6f5046', '#b4b6b5', '#b9b5ab'
    w = full(at(137, 2, 1.25, 20.35, .55), BK, 'brick'); w.panel(1.25, 20.35, .55, 1.92, CN, 'concrete', .06).box(11, 11.1, 1.9, 5.2, '#7f6a5f', 0, .06); full(at(137, 0), BK, 'brick').box(9.6, 9.9, 3, 3.3, '#c9c9c2', 0, .2)
    w = at(137, 3); full(w, PN); tall(w, 18.5, L(137, 3), .8, 4.65, PN); w.panel(15.3, 18.4, 0, 2.5, BK, 'brick', .05).panel(18.5, 31, .3, 1.6, BK, 'brick', .05).panel(18.5, 31, 0, .7, CN, 'concrete', .07)
    for a, b in ((.4, 1.3), (1.7, 2.7), (9.9, 10.9), (11.2, 12.1), (12.5, 13.4), (13.7, 14.6)): w.win(a, b, 1.35, 2.35)
    for a, b in ((.4, 1.25), (9.9, 10.9), (11.2, 12.1)): w.win(a, b, .1, 1.05)
    for a, b in ((22.7, 23.7), (24, 25), (25.3, 26.1), (26.4, 27.4), (32.4, 33.4), (33.7, 34.6), (37.5, 38.4), (38.7, 39.7), (44.7, 45.6), (46, 46.9), (47.2, 48.1), (48.4, 49.3)): w.win(a, b, 3.05, 3.95, glass='#6f8896')
    for a, b in ((24, 25), (25.3, 26.1), (32.4, 33.3), (38.7, 39.6)): w.win(a, b, 1.8, 2.75, glass='#a9b4b6')
    w.box(28.1, 30.35, 2.8, 3.9, '#4a3a35', 0, .06).box(7.3, 9.85, 0, 1.75, '#4c4a49', 0, .05).door(7.55, 8.55, 0, 1.7, '#3a3836', 1).door(8.65, 9.65, 0, 1.7, '#3a3836', 1).box(8, 8.9, 2, 2.4, '#5a5a58', 0, .06).door(34.9, 35.85, .7, 2.95, '#a35a48').door(35.95, 36.9, .7, 2.95, '#a35a48').box(35.55, 36.5, 3.45, 4, '#4a3a35', 0, .1)
    for x in (6.4, 31.05, 40.8): w.box(x, x + .3, 0, 2.5 if x < 18 else 4.6, '#55504d', 0, .14)
    for a, p, b, q in ((2.5, 0, 20.5, .75), (23, .85, 37, 1.75)):
        for d in (0, -.42): w.bar(a, b, p + d + .3, q + d, '#aeb4b8', .05, 1.6)
        for k in range(9): x = a + (b - a) * k / 8; h = p + .3 + (q - p - .3) * k / 8; w.box(x - .03, x + .03, 0, h, '#aeb4b8', 1.57, 1.63)
    w = at(137, 1, 1, 50.6, .6); full(w, '#dcdbd4'); tall(w, 1, 30.2, .6, 5.1, '#dcdbd4'); w.panel(5, 30.2, .6, 1.95, '#c4ae8c', 'brick', .04)
    for a, b, lo, hi in ((33.05, 33.8, 1.8, 2.1), (34.15, 34.85, 1.8, 2.1), (35.1, 35.75, 1.8, 2.1), (36.05, 36.75, 1.8, 2.1), (24.3, 24.95, 2.2, 2.5), (39.9, 40.35, 1, 1.35), (43.6, 44.3, 1, 1.45), (44.7, 45.2, 1, 1.45), (25.2, 25.9, 3.15, 3.9), (17.3, 18.6, 3.2, 3.7), (20.2, 20.8, 3.1, 3.7)): w.win(a, b, lo, hi)
    for a, h in ((12.1, 4.3), (18.2, 4.3), (25.4, 4.3), (33.1, 3.1), (40.2, 3.1)): w.box(a, a + 1.05, h, h + 1.6, '#c9c8c0', -4.5, -3.4).box(a + .2, a + .8, h + .95, h + 1.4, '#4a4846', -3.41, -3.36)

    # ---- 1549: long brick offices, tan metal over the windows
    BK, TN = '#a55f45', '#9b8a6c'; w = at(1549, 3, 0, None, .1); full(w, BK, 'brick'); tall(w, 0, L(1549, 3), .1, 5.1, BK, 'brick')
    for a, b in ((10.05, 15), (25.95, 30.5)): w.panel(a, b, .1, 1.2, '#5d4a4c', 'plaster', .05).win(a, b, 1.2, 3.35, 5, frame='#4a3b33', glass='#6a726f'); tall(w, a, b, 3.4, 5.1, TN, 'metal', .06)
    tall(w, 35.8, 38, 3.05, 5.1, TN, 'metal', .06); w.box(37.1, 39.9, .3, 3.05, '#5b3a2f', 0, .05).door(36, 37, .5, 3, '#3f6f76')
    for a, b in ((6.4, 7.9), (16.6, 18.05), (23, 24.45), (32.1, 33.45)): w.box(a, b, 3.1, 3.35, '#cbc4b6', 0, .16)

    # ---- 144: the dark blue bungalow restaurant
    NV, NT = '#46607d', '#2b2f38'; every(144, NV, 'siding', (6, 8, 13, 14)); w = full(at(144, 13, -.5, None, .2), NV, 'siding') if 0 else full(at(144, 13), NV, 'siding')
    w.win(3.95, 5.25, 1.7, 3.1, 1, 2, frame=NT).win(7.7, 9.25, 1.9, 3.3, 1, 2, frame=NT).win(3.3, 4.45, 5.4, 6.95, 1, 2, frame=NT).win(4.6, 5.75, 5.4, 6.95, 1, 2, frame=NT)
    w = full(at(144, 14), NV, 'siding'); w.panel(0, 4.2, .1, 1, '#a3b9ca', 'siding', .06).win(.05, 4.15, 1.05, 2.6, 5, frame=NT, glass='#59656a').box(4.3, 9.6, .2, 1.55, '#7c4a35', 0, .1)
    for x in (4.25, 6.1, 7.9, 9.5): w.box(x, x + .1, .2, 2.4, NT, 0, .14)
    w = full(at(144, 6), NV, 'siding'); w.panel(0, L(144, 6), 0, 1.6, '#6d5247', 'brick', .06)
    w = full(at(144, 8), NV, 'siding'); w.door(.1, .85, .4, 2.5, '#3a3d42').win(1.3, 2.3, 1.9, 3, 1, 2)

    # ---- 2184: orange walls, dark trim, an arch over green doors
    OR, DT = '#a3492c', '#3b322f'; every(2184, '#8c5043', 'siding', (1, 2)); w = at(2184, 1, -1.3, 27, .5, 1.12); full(w, OR)
    for a, b in ((-1.05, .5), (.8, 2.4), (2.8, 4.35), (8.4, 10), (10.4, 11.95), (12.6, 14.25)): w.win(a, b, 1.55, 2.55, 2, frame=DT, glass='#b5ad9d')
    w.box(15.4, 18.1, .5, 2.1, '#7a4a35', 0, .04).win(16, 17.8, 1.2, 2, 3, frame=DT).win(20.05, 21.95, .75, 1.95, 2, frame=PALE, glass='#30363a').win(24.2, 26.2, .75, 1.95, 2, frame=PALE, glass='#30363a').door(22.5, 23.4, .5, 1.95, DT, 1)
    w.gable(1, 13, 2.55, 4.6, OR, 6.4, 5, '#8c877c', DT).gable(19.5, 26.7, 2.3, 3.55, OR, 23.3, 5, '#8c877c', DT).arch(5.3, 7.4, 2.95, 4.05, DT, '#a94a2a', 1.05, .06).box(5.2, 5.36, .55, 3, DT, 0, .16).box(7.34, 7.5, .55, 3, DT, 0, .16).door(5.55, 6.33, .55, 2.55, '#84a25c', 1).door(6.38, 7.15, .55, 2.55, '#84a25c', 1).sign(5.6, 7.1, 2.75, 3.1, .16)
    w = at(2184, 2, .8, 7.7, .9, 1.45); full(w, '#744339', 'siding').win(1.2, 2.6, 1.8, 2.7, 2, frame=PALE).win(3.2, 4.6, 1.8, 2.7, 2, frame=PALE)

    # ---- 97: three storeys of offices: grey boards between orange stucco bays on a white foot, brown braces under the eaves
    OG, GY, WB, BC, GL = '#a05a42', '#b1b1aa', '#dcdad3', '#5d352c', '#4f6570'
    for e in edges(97):
        if e in (6, 8, 10): continue
        w = full(at(97, e), OG); w.panel(0, L(97, e), 0, 1.45, WB, 'concrete', .06)
        if e == 1: w.win(4.95, 6.45, 2.45, 3.2, 2)
        if e == 2: w.win(1.15, 3.45, 2.75, 6.4, 2, 3, frame='#b9bcb8', glass=GL).door(1.2, 2.25, .6, 2.65, '#b9bcb8', 1).door(2.35, 3.4, .6, 2.65, '#b9bcb8', 1)
        if e == 3: w.box(4.55, 5.5, 7.05, 8, '#8f4a33', 0, .08).box(4.75, 5.3, 7.25, 7.8, OG, .08, .12).box(.4, .65, 7.2, 7.45, WB, 0, .2)
        if e == 4: w.win(1.45, 3.75, 2.55, 6.45, 2, 3, frame='#b9bcb8', glass=GL)
        if e == 5: w.panel(.95, 2.1, 1.1, 2.3, WB, o=.08).win(1.15, 1.85, 1.25, 1.95, o=.11).box(2.7, 3.1, 5.9, 6.3, WB, 0, .2)
        if e == 13: w.box(8.55, 9.3, 6.7, 7.7, '#8f4a33', 0, .08).win(3.4, 4.5, 1.6, 3.1)
    def brace(w, *xs):
        for x in xs: w.box(x, x + .16, 5.7, 8, BC, 0, .16).bar(x + .08, x + .09, 5.9, 7.9, BC, .14, .7).box(x, x + .16, 7.8, 7.98, BC, 0, 1.1)
        return w
    w = full(at(97, 6), GY); w.win(.75, 3.45, 5.15, 6.8, 2, glass=GL).win(7.3, 10, 5.15, 6.8, 2, glass=GL).win(14.15, 16.95, 5.15, 6.8, 2, glass=GL).box(4.7, 5.1, 4.15, 4.5, '#dfe2e0', 0, .22).box(10.6, 11.1, 3, 3.5, '#dfe2e0', 0, .22).box(17.7, 18.2, 3, 3.5, '#dfe2e0', 0, .22); brace(w, 5.1, 11.95)
    w = full(at(97, 10), GY); w.win(3.5, 6.25, 5, 6.7, 2, glass=GL).win(10.2, 12.9, 5, 6.7, 2, glass=GL).win(3.55, 6.25, 1.7, 2.95, 2, glass=GL).win(10.2, 12.9, 1.7, 2.95, 2, glass=GL).panel(1, 3.45, 0, 6.2, OG, o=.12).box(1, 3.45, 6.15, 6.35, WB, 0, .2).box(2.3, 2.7, 5.2, 5.6, WB, .1, .3); brace(w, 1.45, 8.2)
    w = full(at(97, 8), GY); w.panel(0, L(97, 8), 0, 1.4, '#b9b7ae', 'concrete', .06)
    for a, b in ((2.6, 5.5), (11.3, 13.3), (18, 19.8), (26.6, 27.1)): w.box(a, b, 1.4, 5.8, OG, 0, .5, 'stucco').box(a, b, 5.8, 5.98, WB, 0, .55).box((a + b) / 2 - .2, (a + b) / 2 + .2, 5, 5.4, WB, .5, .68)
    for a, b in ((5.6, 11.2), (19.9, 26.5)): w.win(a, b, 1.7, 3.95, 5, frame='#b9bcb8', glass=GL).door((a + b) / 2 - .5, (a + b) / 2 + .5, 1.5, 3.6, '#b9bcb8', 1).box(a - 3, b + .8, 4.05, 4.28, '#8c8a82', 0, 1.7)
    w.win(8, 10.1, 5, 6.25, 2, glass=GL).win(.2, 1.9, 5, 6.25, 2, glass=GL).win(3.3, 5.2, 6, 6.3, 2, glass=GL).win(15.1, 17.9, 5, 6.25, 3, glass=GL).win(22.3, 24.8, 5, 6.25, 2, glass=GL).door(15.1, 16.4, 1.5, 3.3, '#dfe2e0', 1).door(16.6, 17.9, 1.5, 3.3, '#dfe2e0', 1).box(11, 19.9, 7.7, 8, WB, 0, 1.6)
    for a, b in ((0, 12), (14.8, 27.1)): w.rail(a, b, 1.42, 2.5, '#8fb0b0', 1.6).box(a, b, 0, 1.42, '#b9b7ae', .06, 1.62, 'concrete')
    for x in (14.9, 16.7, 18.1): w.box(x, x + .16, 1.42, 7.7, BC, 1.2, 1.36)
    brace(w, 1.6, 6.6, 21.8)

    # ---- 4775: brick red gabled middle between grey wings, white windows, concrete foot
    RE, GW, CF = '#8c4433', '#aeada5', '#a9a79e'
    w = full(at(4775, 1, 0, None, .3), GW); w.box(9.9, 20.4, .3, 5.6, RE, 0, .3, 'stucco')
    w.box(12.3, 18.05, 5.5, 5.75, RE, -.3, .3, 'stucco').box(14.6, 15.8, 6.6, 7.2, RE, -.3, .3, 'stucco').box(14.5, 15.9, 7.2, 7.3, PALE, -.35, .36); peak(w, 11, 19.3, 5.6, 7.05, RE, 15.2, 'stucco', .3, .6)
    w.box(9.85, 20.45, 5.6, 5.7, PALE, -.35, .36).bay(9.9, 20.4, .3, .35, RE, .31, .31, RE)
    w.arch(13.35, 16.8, 3.95, 5.25, PALE, '#4b5358', .45, .06).box(14.1, 14.35, 4, 5.1, PALE, .06, .1).box(15.75, 16, 4, 5.1, PALE, .06, .1).win(12, 14.2, .5, 2.75, 3, frame='#8b8478', glass='#4b5358').door(12.95, 13.9, .45, 2.6, '#b9b5ab', 1).win(14.4, 18.7, .8, 2.7, 6, 2, frame='#a89f92', glass='#6a7274').win(10.1, 10.95, 1.8, 2.7, 2, 2).win(19.4, 20.2, 1.8, 2.7, 2, 2).box(10.7, 19.3, 2.95, 3.25, '#4d4742', 0, 1.6).box(18.85, 19.05, .3, 2.95, PALE, 1.4, 1.55).box(10.85, 11.05, .3, 2.95, PALE, 1.4, 1.55).box(14.95, 15.35, 5.65, 5.95, '#6b6a66', 0, .25).flat()
    for a in (3, 4.7, 6.4, 23.05, 24.7, 26.45): w.win(a, a + .82, 1.9, 2.8, 2, 2)
    for a, b in ((.2, 10.8), (22.6, 30.4)): w.rail(a, b, .7, 1.8, '#a9b1b5', 1.7).box(a, b, .3, .5, CF, 0, 1.75, 'concrete')
    for k in range(8): x = .4 + k * 1.35 if k < 7 else 9.6; w.box(x, x + .16, 3.45, 3.95, '#5a332a', 0, .4).box(20.6 + k * 1.35, 20.76 + k * 1.35, 3.45, 3.95, '#5a332a', 0, .4)
    w = full(at(4775, 3, 0, None, .3), GW); w.panel(0, L(4775, 3), .3, 2.2, CF, 'concrete', .06).box(10.2, 21.4, .3, 1, CF, 0, .35, 'concrete').box(10.2, 21.4, 1, 6.6, RE, 0, .3, 'stucco')
    w.box(15.2, 16.6, 7.7, 8.25, RE, -.3, .3, 'stucco').box(15.1, 16.7, 8.25, 8.35, PALE, -.35, .36); peak(w, 11.2, 20.5, 6.6, 8.2, RE, 15.85, 'stucco', .3, .6)
    w.box(10.15, 21.45, 6.6, 6.7, PALE, -.35, .36).bay(10.2, 21.4, .3, .35, RE, .31, .31, RE)
    w.win(12, 13.8, 2, 4.55, 3, 5).win(17.6, 19.4, 2, 4.55, 3, 5).win(14.2, 17.1, 2, 4.75, 4, 5).arch(14.2, 17.1, 4.75, 5.8, PALE, '#4b5358', .45, .06).box(14.2, 17.1, 4.7, 4.85, PALE, .05, .1).box(15.4, 16.1, 6.4, 6.9, '#6b6a66', 0, .3).flat()
    for a in (3.05, 4.85, 6.6, 24.25, 26.15, 28.05): w.win(a, a + .85, 2.75, 3.65, 2, 2)
    for x in (1.3, 9.2, 22.1, 30.1): w.box(x, x + .13, .3, 5, PALE, 0, .15)
    w = full(at(4775, 2, 1.3, 27.45, .1), '#d6d3ca'); w.panel(9.3, 19.4, .1, 1.1, CF, 'concrete', .06); tall(w, 9.3, 19.4, 1.1, 5.9, '#a05a42', 'stucco', .04); peak(w, 9.3, 19.4, 5.9, 7.05, '#a05a42', 14.35, 'stucco', .035)
    for a in (3.75, 5.4, 7.15): w.win(a, a + .6, 1.6, 2.35, 2, 2)
    roll(w, 13, 15.7, .1, 2.8, '#d5d4cf', 1, 6); w.win(11.2, 12.25, 1.4, 2.95, 3, 4).door(16.55, 17.6, .85, 2.95, PALE, 1).win(21.05, 21.65, 1.8, 2.5, 2, 2).box(13.6, 15, 4.45, 5.5, '#dcdad3', 0, .1).box(14.05, 14.7, 5.9, 6.3, '#6b6a66', 0, .4).box(24.1, 26.9, -.1, 2.7, '#d9d7d0', 0, 1.7).box(23.95, 24.1, -.1, 2.7, '#8c5a42', 0, 1.7)
    w = full(at(4775, 0, 0, 27.5, .3), GW); w.panel(0, 27.5, .3, 1.5, CF, 'concrete', .06); tall(w, 8.9, 19.75, 1.5, 6, RE, 'stucco', .04); w.win(2.85, 3.5, 2.1, 2.95, 2, 2).win(6.3, 6.95, 2.1, 2.95, 2, 2).win(10.85, 12.1, 1.5, 3.45, 2, 3).win(16.6, 17.9, 1.5, 3.45, 2, 3); roll(w, 12.9, 15.2, .4, 3.1, '#c9c8c2', 1, 5); w.box(20.6, 23.1, .3, 3.6, '#7a4236', 0, .9, 'stucco').rail(13, 20, .9, 1.7, '#7f8e96', 1.3).win(23.6, 24.3, 2, 2.9, 2, 2)

    # ---- 2134: rough dark boards, a big shop window, a white foot at the side; its upper storey is real
    DB2 = '#4b3e36'; every(2134, DB2, 'siding', (0, 6, 7)); full(at(2134, 6), '#c5c7c4'); w = full(at(2134, 0), DB2, 'siding'); w.panel(0, L(2134, 0), 0, 1.9, '#c9ccca', o=.06)
    w = full(at(2134, 7, .2, 9.3, .4), DB2, 'siding'); w.win(3.3, 8, .8, 2.7, 3, frame='#b9b4aa', glass='#87949a').door(8.1, 8.85, .35, 2.3, '#3a3f42', 1).arch(5.42, 6, 1.72, 2.02, '#7a2f2b', '#7a2f2b', .29, .075).box(5.42, 6, 1.45, 1.72, '#7a2f2b', .06, .076).box(.2, 9.3, 3.05, 3.3, '#3a302a', 0, .5).box(1.4, 2.4, .95, 2.4, '#57473d', 0, .05)


def _same(Wall, b, e):
    """The wall again, in the outline's own metres, to add to it."""
    w = Wall.__new__(Wall); w.t = (0, 0, 1, 1); w.q = Wall.__init__.__globals__['W'][b][e]; return w


def fix(b):
    """Heights the lidar got wrong."""
    if b['i'] in LOW: b['e'] = b['tp'] = LOW[b['i']]; b['f'] = 1
    if b['i'] in PAINT: b.pop('ro', None)      # its roll-up doors are drawn
    if b['i'] == 1846: b['r']['r'][1][6] = 2; b['r']['r'][1] = b['r']['r'][1][:7] + [3.6]
    if b['i'] == 2134: b['tp'] = 10.4; b['r']['u'] = [{'p': [-2140.45, -1.19, -2135.21, 1.74, -2134.23, -.01, -2132.49, .96, -2130.54, -2.53, -2135.85, -7.51, -2136.66, -7.97, -2138.5, -4.69, -2139.94, -5.49, -2140.28, -4.88], 'y0': 4.4, 'y1': 10.4, 'q': 1}]
    if 'mo' in b and b['i'] in PAINT: b['mo']['walls'] = []
