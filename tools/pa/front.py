"""Downtown buildings made of parts, drawn from street photos: the numbers for churches.py, which explains the frame and the walls."""
FRAMES = {327: (-9, -56, .8536, .521), 332: (-2, -193, .8495, .5276), 1235: (-63, -294, .8501, .5265), 173: (-185, -298, .8525, .5228),
          299: (-295, -111, .8515, .5243), 307: (-172, -230, .8526, .5226), 412: (-121, -255, .8527, .5225), 513: (-258, 116, .8514, .5246), 379: (-263, -18, .8471, .5314)}
PAINT, DUSK, INK = '#d3d6da', '#76818e', '#25282c'      # 327: white walls, blue-grey pillars and edges
TAR, CHALK = '#25272a', '#d6d3c8'      # 332: black and cream
DUNE, MOSS = '#968a72', '#4d5a4f'      # 1235: beige ribbed boards, green shingles
ICE, PLUM, RUST, CEDAR, PITCH = '#94a3b5', '#482e2b', '#b4603f', '#8a5230', '#2c3034'      # 173: pale blue block, dark red front, orange roof, wood
SKY, RIB, SANDSTONE, BLOCK = '#8597a2', '#73858f', '#8f8075', '#8b8a86'      # 412: blue-grey metal, tan brick, concrete block
CLAY, HOOD = '#5d4034', '#33383b'      # 513: red brick under a dark metal band
ROSE, LIME, SOOTY = '#ab9391', '#8d9a34', '#6b4c40'      # 307: faded pink front, lime trim, old brick
SAGE, HONEY, BARK, UMBER = '#687066', '#c39a61', '#523c2e', '#4a3426'      # 379: grey-green blocks, honey boards, a brown stair tower and roof edges
PARTS = {
    379: [(379, -7.9, 8.3, -6.6, 7, 9.1, None, '', SAGE, '#77787a', 'stucco', UMBER)],
    307: [(307, -3.7, 4.7, -16.9, 17.2, 6.35, None, '', SOOTY, '#77787a', 'brick', '#8f918f')],
    412: [(412, -10.6, 7, -12.8, 13.3, 6.6, None, '', SKY, '#a5a9ab', 'siding', '#a9b6bd'), (90412, 7, 12.3, -12.4, 12.8, 3.95, None, '', SANDSTONE, '#9b9a96', 'brick', '#6e6259')],
    513: [(513, -13.9, 15.5, -9.1, 5.3, 7.1, None, '', CLAY, '#8b8c8a', 'brick', HOOD), (90513, -13.9, -9.2, -13.1, -9.1, 7.1, None, '', CLAY, '#8b8c8a', 'brick', HOOD), (91513, 10.6, 15.5, -13.1, -9.1, 7.1, None, '', CLAY, '#8b8c8a', 'brick', HOOD)],
    327: [(327, -8.7, 7.3, -8.5, 9.6, 5.5, None, '', PAINT, '#8d8f90', 'stucco', DUSK), (90327, -.1, 7.3, -21.1, -8.5, 5.6, None, '', PAINT, '#8d8f90', 'stucco', DUSK), (91327, -8.7, 7.3, 9.6, 21.4, 7.4, None, '', PAINT, '#8d8f90', 'stucco', DUSK)],
    332: [(332, -2, 6.4, -14.2, -7.2, 4.45, None, '', TAR, '#6d6e6e', 'siding', '#1d1f21'), (90332, -2, 6.4, -7.2, 12.8, 4.85, None, '', TAR, '#6d6e6e', 'siding', '#1d1f21'), (91332, -2, 6.4, 12.8, 15.2, 3.35, None, '', TAR, '#6d6e6e', 'siding', '#1d1f21')],
    1235: [(1235, -9.5, 4, -2.9, 10.2, 3.35, None, '', DUNE, '#c9c7bf', 'siding', '#5b5346'), (91235, -2.5, 4, -6.6, -2.9, 2.75, None, '', DUNE, '#c9c7bf', 'siding', '#5b5346'), (92235, 4, 8.5, -2.7, 10.2, 4.5, None, '', '#c9c4b4', '#a9a9a4', None, '#4a4e50')],
    173: [(173, -10.2, 13.5, -14.7, 15.7, 6.4, None, '', ICE, '#8f9090', 'stucco', '#8b9099')],
}
SIGNS = {'Otter Gallery': (327, 'W'), 'Hemlock Bistro': (332, 'N'), 'Cormorant Gallery': (1235, 'S'), ('Public Offices', 1235): (1235, 'S', 1), ('Public Offices', 513): (513, 'S'), "Sou'wester Theater": (90412, 'E'), 'Osprey Books': (307, 'S'), 'Ridge Pizza': (173, 'N')}
SHRUBS = {(299, 3): [(x, 3.1, .9, .85) for x in (1.6, 2.6, 3.7, 4.7, 5.4)], }
PAVED = [(327, [(7.4, -21.6), (21.8, -21.6), (21.8, -8.4), (7.4, -8.4)]), (327, ((-9.4, -21.8), (.3, -21.8), (.3, -8.2), (-9.4, -8.2)))]      # asphalt where the map has grass: building, corners in its frame

# trees that no photo shows any more: the firs before the county offices, and those on the paved lot by the old service station
TREES = [(x, z, 0) for x, z in ((-256.5, 143.5), (-252.9, 145.1), (-248.9, 139.8), (-254.7, 138), (14.97, -69.34), (11.5, -66.5), (8.2, -58.3), (15.2, -61.8))] + [(-27.4, -206.9, 1), (-34.2, -194.7, 1), (-39.5, -184.5, 1), (-44.6, -178.7, 1), (-50.8, -168.0, 1), (-57.6, -157.7, 1)]      # street trees by the buses, bare in winter
# building, kind, height, corner points in its frame: black iron and a concrete wall round the offices' lot, a long concrete planter by the red shops
FENCES = [(327, 'wall', 3.4, [(7.6, -8.7), (22, -8.7)]), (327, 'link', 1.5, [(7.6, -7.2), (22, -7.2)]), (513, 'fence', 1, [(8.5, 22), (-7.5, 22)]), (513, 'wall', 1.5, [(16.4, 5), (16.4, 19)]), (299, 'wall', .45, [(1.8, -11.6), (6.5, -11.6), (6.5, -12.5), (1.8, -12.5), (1.8, -11.6)])]

# footpaths that ran through a wall: the first and last point of the stretch, and the bends that take it round
BENDS = [((13.01, -198.88), (-.28, -208.7), [13.2, -202.8, 3.9, -208.4]), ((12, -199.62), (-.28, -208.7), [12.9, -200.3, 13.2, -202.8, 3.9, -208.4])]


def bend(p):
    for a, b, q in BENDS:
        for i in range(0, len(p) - 3, 2):
            if tuple(p[i:i + 2]) == a and tuple(p[i + 2:i + 4]) == b: p[i + 2:i + 2] = q; return True


def walls(Wall, W, long, up, plain, slab, dot):
    def disc(w, x, h, r, c, o0, o1, lo, hi, n=17):      # a painted round, cut off at the edges of the wall
        for k in range(n):
            u = -r + 2 * r * (k + .5) / n; t = (r * r - u * u) ** .5; p, q = max(lo, h - t), min(hi, h + t)
            if q > p + .05: w.box(x + u - r / n, x + u + r / n, p, q, c, o0, o1, 'stucco')

    # ---- 327: the old service station on the corner: white walls with a stepped top, an open porch for cars cut out of the corner, a garage door, big windows between blue-grey pillars, a painted landscape on the side
    w = W(327, 'W', 0, 0); L = 18.1; t = up(327, 'W', 6.25); s = up(327, 'W', 6.65); X = lambda v: v + 8.5; w.panel(0, L, 0, 9, PAINT)
    w.box(0, X(1.75), t - .3, s - .22, PAINT, -.3, .05, 'stucco').box(0, X(1.75), s - .24, s, DUSK, -.3, .12).box(X(1.75), L, t - .24, t + .02, DUSK, -.3, .12)
    w.box(0, .95, 0, 3.55, DUSK, 0, .16, 'stucco').box(-.05, 1.05, 3.55, 4.05, DUSK, 0, .24, 'stucco').box(0, 1.05, 0, .75, DUSK, 0, .22, 'stucco').box(X(-5.75), X(-5.62), 0, 4.2, DUSK, 0, .12).box(X(-5.85), X(-5.5), 4.2, 4.7, '#4c535b', 0, .25)
    w.box(X(-5.07), X(-1.95), 0, 3.05, DUSK, .02, .05).win(X(-4.75), X(-2.05), .42, 2.95, 7, 6, DUSK, '#2b3036', .06).box(X(-5.2), X(-1.9), 3.7, 3.76, '#b6bac0', 0, .06)
    for a in (X(-.29), X(7.43)): w.box(a, a + .74, 0, 3.15, DUSK, 0, .16, 'stucco').box(a - .05, a + .79, 2.9, 3.2, DUSK, 0, .22, 'stucco').box(a - .05, a + .79, 0, .7, DUSK, 0, .22, 'stucco')
    w.box(X(.45), X(7.43), .72, .85, '#c3c7cc', 0, .12).win(X(.5), X(7.4), .85, 2.35, 7, 1, '#e2e4e6', '#39424a').win(X(.5), X(7.4), 2.4, 3.05, 7, 1, '#e2e4e6', '#424c55').sign(-1.9, .15, up(327, 'W', 5.25), up(327, 'W', 6.15), .16)
    w = W(327, 'N'); w.panel(0, 16, 0, 9, PAINT).box(9.4, 10.3, .3, 2.3, '#c9ccd0', .04, .08).box(9.33, 10.37, .25, 2.37, '#4a5058', .03, .05); dot(w, 12.9, 2, .52, DUSK, .04, .07); dot(w, 12.9, 2, .42, PAINT, .07, .09)      # inside the porch: a door and a painted wheel
    for a, b in ((12.1, 2.5), (13.6, 2.6), (12.2, 1.2), (13.7, 1.3), (12.9, 2.95)): dot(w, a, b, .16, DUSK, .04, .07, 7)
    plain(327, 'S', PAINT, 'stucco'); w = W(327, 'E'); w.panel(0, 18.1, 0, 9, '#b9babb')
    w = W(90327, 'N'); t = up(90327, 'N', 6.35); T = up(90327, 'N', 6.7); b0, b1 = up(90327, 'N', 4.15), up(90327, 'N', 4.8); w.panel(0, 7.4, 0, 9, PAINT).box(0, 7.4, t - .24, t + .02, DUSK, -.3, .12).box(0, .5, 0, t - 1.4, DUSK, 0, .12, 'stucco').box(0, .6, 0, .6, DUSK, 0, .18, 'stucco')
    for a in (1.35, 3.95): w.box(a, a + 1.15, 1.35, 3.6, DUSK, 0, .08).arch(a + .05, a + 1.1, 1.4, 3.9, DUSK, '#333b43', .3).win(a + .16, a + .99, 1.5, 3.55, 1, 3, '#e2e4e6', '#48535c', .1).box(a - .1, a + 1.25, 1.25, 1.4, DUSK, 0, .2)
    # the porch: its roof, dark ceiling, beam round two sides and the pillars, all hung on the end wall of the room
    slab(w, 7.35, 16, b1, t, t, PAINT, 'stucco', -12.6, .03); slab(w, 7.35, 16, b0 + .1, b1, b1, '#3a3d42', 'stucco', -12.6, -.1); slab(w, 7.35, 16.05, b0, b1, b1, DUSK, 'stucco', -.3, .08); slab(w, 15.7, 16.08, b0, b1, b1, DUSK, 'stucco', -12.6, .08)
    slab(w, 7.3, 16.1, t - .24, t + .02, t + .02, DUSK, 'plaster', -.3, .12); slab(w, 15.8, 16.12, t - .24, t + .02, t + .02, DUSK, 'plaster', -4.8, .12); slab(w, 7.4, 16.03, t, T - .22, T - .22, PAINT, 'stucco', -12.6, -4.8); slab(w, 15.8, 16.12, T - .24, T, T, DUSK, 'plaster', -12.6, -4.7)
    for a, b in ((6.95, 7.9), (15.2, 16.1)): slab(w, a, b, -.8, b0 + .1, b0 + .1, DUSK, 'stucco', -.75, .1); slab(w, a - .06, b + .06, -.8, .75, .75, DUSK, 'stucco', -.8, .16); slab(w, a - .06, b + .06, b0 - .3, b1, b1, DUSK, 'stucco', -.8, .16)
    w = W(90327, 'W'); L = 12.6; w.panel(0, L, 0, 9, '#c9ccd1').box(0, L, 0, .85, '#5a4037', 0, .1, 'brick')      # the shop front inside the porch
    for a, b, n in ((.9, 5.4, 4), (7.75, 12.3, 4)): w.win(a, b, .95, 2.75, n, 1, '#e2e4e6', '#39434b').win(a, b, 2.8, 3.35, n, 1, '#e2e4e6', '#39434b')
    w.door(5.95, 7.2, .3, 2.6, '#3a4047', 1).box(5.8, 7.4, 0, .3, '#a6a49e', 0, .9, 'concrete')
    w = W(90327, 'E'); lo, hi = .05, up(90327, 'E', 6.3); w.panel(0, L, 0, 9, '#1f7f7c')      # sea, sky, a green and blue sun over snowy mountains and firs
    w.box(0, L, hi - 1.6, hi, '#23262b', .03, .05).box(5, 9.6, 2.4, hi - .2, '#2f6fb8', .03, .05); disc(w, 7.3, hi - 1.6, 3.4, '#2f6fb8', .05, .06, lo, hi); disc(w, 7.3, hi - 1.6, 2.5, '#7ea52f', .06, .075, lo, hi); disc(w, 7.3, hi - 1.3, .7, '#c2402f', .075, .09, lo, hi, 9); dot(w, 1.4, hi - .8, .38, '#d9812e', .05, .07)
    for k in range(18):
        x = .15 + k * .3; p = (.5, .9, 1.4, 1.1, 1.7, 2.1, 1.6, 1.2, 1.5, .9, 1.1, .6, .8, .4, .6, .3, .4, .2)[k]; w.box(x, x + .3, 1.2, 1.9 + p, '#b4582b', .075, .1, 'stucco').box(x, x + .3, 1.9 + p, 2.15 + p * 1.15, '#dfe3e6', .075, .1, 'stucco').box(x, x + .3, lo, 1.2 + p * .35, '#6f9c2c', .1, .11, 'stucco')
    for x, h in ((.6, 1.9), (1.3, 1.4), (2.1, 2.2), (2.9, 1.5), (3.6, 1.9), (4.4, 1.3), (5, 1)):
        for k in range(4): w.box(x - .28 + k * .07, x + .28 - k * .07, .2 + h * k / 4, .2 + h * (k + 1) / 4, '#1d3a2c', .11, .125, 'stucco')
    w.box(9.7, L - .5, hi - 2.4, hi - .2, '#24303c', .1, .12).box(L - .45, L, 0, hi, '#5a4037', 0, .1, 'brick'); plain(90327, 'S', PAINT, 'stucco')
    w = W(91327, 'W'); L = 11.8; t = up(91327, 'W', 8.15); w.panel(0, L, 0, 9, PAINT).box(0, L, t - .28, t + .02, DUSK, -.3, .12).box(1.6, 8.7, t - 1.7, t - 1.64, '#b2b6bc', 0, .06).box(1.6, 8.7, t - 1.03, t - .97, '#b2b6bc', 0, .06).box(1.6, 1.66, t - 1.7, t - 1, '#b2b6bc', 0, .06).box(8.64, 8.7, t - 1.7, t - 1, '#b2b6bc', 0, .06)
    for a in (0, 4.75, 7.35, 11.2): w.box(a, a + .6, 0, 3.55, DUSK, 0, .16, 'stucco').box(a, a + .6, 3.2, 3.6, DUSK, 0, .23, 'stucco').box(a, a + .6, 0, .7, DUSK, 0, .23, 'stucco')
    for a, b, n in ((.65, 4.7, 8), (5.4, 7.3, 2)): w.box(a, b, .62, .75, '#c3c7cc', 0, .12).win(a, b, .75, 2.65, n, 1, '#e2e4e6', '#39434b').win(a, b, 2.72, 3.4, n, 1, '#e2e4e6', '#424c55')
    C = ('#a8784c', '#7b4a30', '#b8875a', '#5a3524', '#c4c2ba', '#b07f50', '#27496a', '#8f8f8c', '#a06a40', '#b98d62'); w.box(7.95, 11.2, .1, 3.45, '#a8784c', 0, .04, 'planks')      # a wall patched together from boards
    for k in range(5):
        x = 7.95
        for j in range(4): d = (.75, 1.1, .85, .95)[(j + k) % 4]; w.box(x, min(11.2, x + d - .02), .1 + k * .67, .1 + (k + 1) * .67 - .02, C[(k * 3 + j * 7 + k * j) % 10], .04, .06 + .01 * ((k + j) % 3), 'planks'); x += d
    plain(91327, 'NSE', '#bfc1c4', 'stucco')

    # ---- 332: a black burger place: a steep black roof over a cream front, a door set back in the corner, a painted sun with an eye on the side, white sliding windows
    w = W(332, 'N'); L = 8.4; w.panel(0, L, 0, 6, TAR, 'siding').box(0, 5.65, .1, 3.1, CHALK, .03, .06, 'stucco').box(5.95, L, 2.6, 3.1, CHALK, .03, .06, 'stucco').box(5.95, 8.3, 0, 2.6, '#1b1d1f', .03, .05).door(6.4, 7.5, .03, 2.25, '#2a2c2f', 1).box(8.25, L, 0, 3.1, CHALK, .03, .08)
    w.win(.3, 5.45, 1.2, 2.55, 2, 1, TAR, '#262b30', .07)
    for h in (.02, 1.1, 2.55): w.box(0, 5.7, h, h + .1, TAR, 0, .1)
    for x in (0, 5.62): w.box(x, x + .1, 0, 3.1, TAR, 0, .1)
    w.box(5.8, 5.95, 0, 3.1, TAR, 0, .16).box(.35, 2.9, 1.04, 1.1, TAR, .1, .45).box(.75, .82, .8, 1.04, TAR, .1, .35).box(1.9, 1.97, .8, 1.04, TAR, .1, .35).skirt(-.05, L + .05, 2.95, 5.05, '#2b2e31', .85, 1.3, 7.2).box(1.3, 7.2, 4, 5.1, '#2b2e31', -1.3, .02).box(-.05, L + .05, 2.85, 2.97, '#1a1c1e', 0, .9).sign(2.2, 6.2, 3.5, 4.5, .62)
    w = W(332, 'W'); L = 7; w.panel(0, L, 0, 6, TAR, 'siding').box(0, 1.25, .1, 2.95, CHALK, .03, .06, 'stucco').box(0, 1.3, 1.1, 1.2, TAR, 0, .1).box(0, .1, 0, 2.95, TAR, 0, .1).box(1.22, 1.32, 0, 2.95, TAR, 0, .1).box(1.32, 2.8, 0, 2.6, '#1b1d1f', .03, .05).door(1.55, 2.5, .03, 2.2, '#2a2c2f', 1).box(1.32, 2.8, 2.6, 2.95, CHALK, .03, .06, 'stucco').box(2.8, 2.92, 0, 2.95, CHALK, .03, .08).box(.45, .95, 1.6, 2.3, '#2a2c2f', .06, .1).box(.75, .95, .85, 1.05, '#2a2c2f', .06, .2)
    import math
    m, h = 4.95, 1.55; w.box(3, 6.6, .05, 1, CHALK, .03, .05, 'stucco')
    for k in range(26):      # rays, white on black
        a = math.pi * 2 * (k + .5) / 26; c, s = math.cos(a), math.sin(a); r = 1.95 if k % 6 == 2 else 1.55
        x0, x1, y0, y1 = m + c * .7, m + c * r, h + s * .78, h + s * r; y1 = max(.08, y1)
        if abs(c) < .12: w.box(m + c * 1.1 - .07, m + c * 1.1 + .07, min(y0, y1), max(y0, y1), CHALK, .05, .075, 'stucco')
        elif c > 0: w.bar(x0, x1, y0, y1, CHALK, .15, .075)
        else: w.bar(x1, x0, y1, y0, CHALK, .15, .075)
    dot(w, m, 1.85, .5, CHALK, .075, .09); w.box(m - .5, m + .5, 1.12, 1.85, CHALK, .075, .09, 'stucco').box(m - .54, m + .54, 1.42, 1.48, TAR, .09, .1).box(m - .54, m + .54, 1.28, 1.33, TAR, .09, .1); dot(w, m, 1.9, .23, TAR, .09, .1, 7); dot(w, m, 1.9, .16, CHALK, .1, .11, 7); dot(w, m, 1.9, .09, TAR, .11, .12, 5)
    w = W(90332, 'W'); w.panel(0, 20, 0, 6, TAR, 'siding')
    for a in (.6, 3.95, 7.4, 10.9, 14.6): w.win(a, a + 1.75, 1.3, 2.75, 2, 1, '#cfd0cd', '#3c4247')
    w = W(332, 'E'); w.panel(0, 7, 0, 6, TAR, 'siding').box(5.9, 7, .1, 2.95, CHALK, .03, .06, 'stucco').box(5.9, 7, 1.1, 1.2, TAR, 0, .1).box(5.85, 5.95, 0, 2.95, TAR, 0, .1).box(2.6, 5.8, .05, .5, '#4c8f3a', .03, .06, 'stucco')
    for k in range(20):      # a beast of crystals, pink, violet and grey
        x = 2.75 + k * .15; p = (.5, .9, 1.3, 1.1, 1.9, 2.4, 2.1, 1.6, 1.8, 1.3, 1.5, 1.1, 1.35, .9, 1.2, .8, .95, .6, .7, .3)[k]
        for j in range(3): w.box(x, x + .15, .45 + p * j / 3, .45 + p * (j + 1) / 3, ('#a58fc4', '#8b87a8', '#c39cc0', '#7f9db5', '#b9a7a0')[(k * 2 + j * 3 + k // 3) % 5], .06, .075 + .005 * (k % 2), 'stucco')
    plain(332, 'S', TAR, 'siding'); plain(90332, 'NSE', TAR, 'siding'); plain(91332, 'NWE', TAR, 'siding'); w = W(91332, 'S'); w.panel(0, 8.4, 0, 6, TAR, 'siding').door(3.6, 4.6, .05, 2.15, '#3a3d40')

    # ---- 1235: the ferry office: a low beige box with a dark line under its raised front, a green shingled hood over the doors, an open roof on the harbor side
    w = W(1235, 'S', 1250, 348, .0413, -.0413); t = up(1235, 'S', 4.15); T = 348 - t / .0413; w.panel(1250, 1577, 360, 300, DUNE, 'siding').box(1250, 1577, 294, T, '#a2967d', -.25, .04, 'siding').box(1250, 1577, T + 2, T - 1, '#5b5346', -.3, .1).box(1250, 1577, 296, 292, '#5b5346', 0, .08).box(1250, 1577, 360, 344, '#4e4a42', 0, .05)
    w.box(1334, 1444, 352, 298, '#d9d8d1', .03, .06).win(1339, 1361, 334, 301, 1, 1, '#d9d8d1', '#23282c', .08).win(1417, 1440, 334, 301, 1, 1, '#d9d8d1', '#23282c', .08).door(1367, 1389, 347, 301, '#d9d8d1', 1).door(1390, 1412, 347, 301, '#d9d8d1', 1).skirt(1332, 1447, 294, 281, MOSS, .95, 1338, 1441).box(1332, 1447, 296, 293, '#d9d8d1', 0, .96)
    w.win(1474, 1503, 310, 297, 1, 1, '#d9d8d1', '#3a4146').sign(1460, 1552, 283, 263, .1).sign(1272, 1325, 291, 279, .1)
    for x in (1313, 1452): w.box(x - 1.5, x + 1.5, 346, 292, '#cfcabb', 0, .12)
    for a, b in ((1257, 1303), (1430, 1500), (1504, 1562)): w.box(a, b, 348, 344, '#d8b02a', 1.4, 1.6)
    w.box(1251, 1254, 348, 318, '#d8b02a', .5, .65); w = W(1235, 'W'); w.panel(0, 13.1, 0, 5, DUNE, 'siding').box(0, 13.1, 2.4, 2.52, '#5b5346', 0, .08).win(3, 4.4, 1.1, 2.1, 2, 1, '#d9d8d1', '#3a4146').win(8.5, 9.9, 1.1, 2.1, 2, 1, '#d9d8d1', '#3a4146')
    w = W(1235, 'E'); w.panel(0, 13.1, 0, 5, DUNE, 'siding').box(0, 13.1, 2.4, 2.52, '#5b5346', 0, .08).door(8.6, 9.6, .03, 2.1, '#d9d8d1', 1).win(3.4, 5.2, 1, 2.1, 2, 1, '#d9d8d1', '#2f363b').win(10.6, 11.8, 1.1, 2, 2, 1, '#d9d8d1', '#2f363b')
    plain(1235, 'N', DUNE, 'siding'); plain(91235, 'WNES', DUNE, 'siding')

    # ---- 173: the pub by the ferry: a pale blue block hall, to the street a dark red front under a steep orange metal roof, with a wooden deck, a ramp and steps
    w = W(173, 'N'); L = 23.7; t = up(173, 'N', 7.15); y = t - 1.25; f = .95; w.panel(0, L, 0, 9, PLUM, 'siding').skirt(-.1, L + .1, y, t, RUST, 1.35, -.1, L + .1).box(0, L, t - .3, t + .06, RUST, -.35, .02).box(-.1, L + .1, y - .12, y + .02, '#33302f', 0, 1.38)
    for k in range(40): x = .3 + k * .6; w.q.append(['V', x, x + .04, round(y + .02, 2), round(y + .06, 2), '#9a4f33', 'plaster', 1.3, 1.37, round(y + .06, 2)])
    slab(w, 18.8, 19.5, t, t + .5, t + .5, '#4a2f28', 'brick', -1.4, -.7); w.box(1.55, 3.85, 1.8, 3.25, '#26292c', 0, .07).box(1.68, 3.72, 1.93, 3.12, '#6d7175', .07, .09).box(1.9, 3.5, 2.35, 2.95, '#8c4a3a', .09, .1).win(5.95, 7, 1.95, 3.15, 1, 1, '#26292c', '#b8bbb6')
    w.box(7.75, 10.05, f, 3.2, '#1d1f21', .03, .05).door(7.8, 8.9, f, 3.1, '#26292c', 1).door(8.92, 10, f, 3.1, '#26292c', 1).sign(8.4, 11.4, y + .1, t + .15, .95)
    for a, b, n in ((13.3, 13.95, 1), (15.3, 17.5, 3), (19.5, 20.4, 1), (21.1, 22.8, 2)): w.win(a, b, f + .75, 3.05, n, 1, '#26292c', '#7d8689').box(a, b, 2.9, 3.12, '#8c3b32', .05, .12)
    w.box(12.7, L, 0, f, PITCH, 0, 1.8, 'siding').box(12.7, L, f, f + .3, CEDAR, 1.72, 1.86, 'planks').box(12.7, L, f, f + .06, '#6d4a33', 0, 1.75, 'planks')
    P = (12.7, 15.35, 18, 20.7, L - .16)
    for x in P: w.box(x, x + .16, f, 4.35, CEDAR, 1.7, 1.86, 'planks')
    w.box(12.7, L, 4.35, 4.52, CEDAR, 1.7, 1.86, 'planks').box(12.7, L, f + 1.2, f + 1.32, CEDAR, 1.7, 1.88, 'planks').box(12.7, L, f + .42, f + .5, CEDAR, 1.74, 1.82, 'planks').box(12.7, 12.86, f + 1.2, f + 1.32, CEDAR, 0, 1.7, 'planks').box(12.7, 12.8, 4.35, 4.52, CEDAR, 0, 1.7, 'planks').box(L - .1, L, f + 1.2, f + 1.32, CEDAR, 0, 1.7, 'planks')
    for a, b in zip(P, P[1:]): w.box(a + .16, b, f + .5, f + 1.2, '#4b4f4f', 1.78, 1.79)
    slab(w, .3, 7.6, -.4, .06, f, PITCH, 'siding', 0, 1.8); w.box(7.6, 10.1, 0, f, PITCH, 0, 1.8, 'siding').box(7.6, 12.7, f, f + .05, '#6d4a33', 0, .55, 'planks').box(10.1, 12.7, 0, f, PITCH, 0, .5, 'siding')
    for k in range(4): w.box(10.2, 12.6, 0, f - .19 * (k + 1), '#5e3d2a', .5 + .3 * k, .8 + .3 * k, 'planks')
    for h in (.95, .25): slab(w, .3, 7.6, h, h + .13, f + h + .13, CEDAR, 'planks', 1.7, 1.84) if h > .5 else None; w.bar(.3, 7.6, h + .1, f + h + .1, CEDAR, .1, 1.82)
    for k in range(5): x = .3 + k * 1.8; w.box(x, x + .14, 0, min(f, f * x / 7.6) + 1.08, CEDAR, 1.7, 1.86, 'planks')
    w.box(7.6, 10.2, f + .95, f + 1.08, CEDAR, 1.7, 1.84, 'planks').box(10.06, 10.2, 0, f + 1.08, CEDAR, 1.7, 1.86, 'planks')
    L = 30.4; w = W(173, 'E'); t = up(173, 'E', 7.15); w.panel(0, L, 0, 9, ICE)
    for k in range(17): w.box(.5 + k * 1.8, 1.4 + k * 1.8, t - .22, t - .02, '#8b9099', 0, .06)
    a, b = 23.6, 27.2; w.box(a - .06, b + .06, 2.95, 5.35, '#3a3f45', 0, .05).box(a, b, 3, 5.3, '#c4552f', .05, .06).box(a, b, 3, 3.95, '#a9bcc4', .06, .07)      # a picture of dark mountains under a red sky
    dot(w, 26.4, 4.75, .33, '#e0a13a', .06, .07, 9)
    for k in range(18): x = a + k * .2; p = (.3, .5, .75, .6, .9, 1.1, .85, .6, .7, 1, .8, .55, .4, .65, .5, .35, .3, .2)[k]; w.box(x, x + .2, 3.75, 3.95 + p * .8, '#2b2f3a', .07, .08, 'stucco')
    w.box(L - .25, L - .12, 0, t - .3, '#a7b0ba', 0, .14); w = W(173, 'S'); t = up(173, 'S', 7.15); w.panel(0, 23.7, 0, 9, ICE).box(0, .13, 0, t, '#9aa3ad', 0, .14).box(23.5, 23.63, 0, t, '#9aa3ad', 0, .14)
    w.box(18.2, 20.9, .02, 2.5, '#8e99a6', .03, .08).box(19.5, 19.56, .02, 2.5, '#69737e', .08, .1).box(18, 21.6, 2.62, 2.85, '#8b8f92', 0, .3).box(16.2, 16.8, 3.6, 4.1, '#8c9196', 0, .45).door(5, 6, .03, 2.15, '#7f8a96')
    w = W(173, 'W'); t = up(173, 'W', 7.15); w.panel(0, L, 0, 9, '#bcc2c8', 'brick').box(0, L, t - .3, t, '#d4d6d6', 0, .1)
    for k in range(7): w.box(3.4 + k * 4.2, 3.85 + k * 4.2, 0, t - .7, '#c5cad0', 0, .16, 'stucco')

    # ---- 211: a corner building of dark glass: a round end of two high storeys under a jagged roof, beside it a tall dark doorway and a tower of brown boards
    SLATE, FRAME, EYE = '#5b6771', '#33393f', '#20262b'; Q = 5.93 + .75 - .5; w = Wall(211, 3); w.panel(0, 8.1, 0, 9, SLATE).box(0, 3.6, 0, Q - .1, '#54392e', -.3, .4, 'planks').box(-.05, 3.65, Q - .12, Q, FRAME, -.35, .45).door(1.45, 2.65, .03, 2.1, FRAME, 1).box(1.4, 2.7, 0, 2.15, '#26201d', .4, .43).box(1.5, 2.6, .05, 2.05, '#3b4147', .43, .46).box(2.3, 2.4, .95, 1.1, '#b9bcbe', .46, .5).sign(.65, 3, 3.45, 4.55, .46)
    w.box(3.6, 7.2, 0, 3.4, EYE, .03, .05).box(3.6, 3.75, 0, 5.2, FRAME, 0, .14).box(7, 7.2, 0, 5.2, FRAME, 0, .14).box(3.6, 7.2, 3.4, 3.5, FRAME, 0, .14).box(5.35, 5.42, 3.5, 5.1, FRAME, .03, .08).box(3.6, 7.2, 4.28, 4.34, FRAME, .03, .08).box(3.6, 7.2, 5.1, 5.25, FRAME, -.3, .2)
    for k in range(6): w.box(3.75, 7, .5 + k * .5, .53 + k * .5, '#2c3339', .05, .07)
    import math as M
    for e, L in ((4, 1.84), (5, 1.77), (6, 1.75), (7, 1.8), (8, 1.75), (9, 1.84), (10, 1.71)):
        w = Wall(211, e); w.panel(0, L, 0, 9, SLATE).box(0, .12, 0, 6.2, FRAME, 0, .14).box(L - .12, L, 0, 6.2, FRAME, 0, .14)
        if e == 7: w.box(.12, L - .12, 0, 2.55, EYE, .03, .05).door(.2, 1.1, .03, 2.2, FRAME, 1).win(1.15, L - .14, .1, 2.45, 2, 11, '#737d78', '#8d9b93', .06)
        else: w.win(.12, L - .12, .55, 2.5, 1, 1, FRAME, EYE)
        w.box(0, L, 2.5, 2.62, FRAME, 0, .12).box(0, L, 3.4, 3.52, FRAME, 0, .12).win(.12, L - .12, 3.52, 4.72, 1, 1, FRAME, '#2c353c').win(.12, L - .12, 4.8, 6, 1, 1, FRAME, '#39444c').box(0, L, .45, .55, FRAME, 0, .12)
        z = .22 * (e % 2); slab(w, -.45, L + .45, 6.02 + z, 6.24 + z, 6.36 - z, FRAME, 'siding', -1.6, 1.15); w.box(0, .16, 4.6, 6.05, '#2a2420', .1, .5, 'planks')
    w = Wall(211, 0); w.panel(0, 40.5, 0, 9, '#58636c', 'siding')

    # ---- 422: a white shop with slanting boards along the top, black lines round every part, two doorways boarded up
    w = Wall(422, 5, 66, 893, .01645, -.0165); w.panel(66, 820, 920, 625, '#c9ccce', 'siding').box(66, 820, 632, 618, INK, -.3, .14).box(66, 70, 920, 625, INK, 0, .1).box(814, 820, 920, 625, INK, 0, .1)
    for a, b, d in ((70, 265, 1), (265, 455, -1), (455, 638, 1), (638, 814, -1)):
        w.box(a, b, 734, 632, '#d2d5d6', .03, .05, 'stucco').box(b - 2, b + 2, 734, 632, INK, .05, .09)
        for k in range(-4, 9):      # slanting lines cut off at the edges of the field
            x0, x1 = a + k * 23, a + k * 23 + 102; p, q = max(a, x0), min(b, x1)
            if q - p > 8: y = (lambda v: 734 - (v - x0)) if d > 0 else (lambda v: 632 + (v - x0)); w.bar(p, q, y(p), y(q), '#8f9598', .025, .07)
    w.box(66, 820, 738, 733, INK, .03, .1).box(66, 820, 750, 738, '#dcdedf', .03, .12).box(66, 820, 753, 749, INK, .03, .1).box(66, 235, 849, 844, INK, .03, .09).box(438, 820, 849, 844, INK, .03, .09)
    for a, b, n, g in ((95, 210, 2, '#a4bcc6'), (452, 567, 1, '#a4bcc6'), (616, 792, 3, '#9fb0b4')): w.win(a, b, 842, 754, n, 1, INK, g)
    for a, b in ((248, 312), (368, 430)): w.box(a, b, 905, 752, INK, .03, .06).box(a + 5, b - 6, 893, 765, '#7d6148', .06, .08, 'planks')
    w.box(312, 350, 905, 752, '#c9ccce', 0, .12, 'siding').box(235, 248, 905, 752, INK, .03, .1).sign(622, 786, 790, 758, .1)

    # ---- 412: a blue ribbed metal hall on concrete blocks with a painted board of the bay, and low tan brick offices along its side
    w = W(412, 'N', 431, 345, .031, -.031); w.panel(431, 999, 360, 80, SKY).box(431, 999, 357, 306, BLOCK, .03, .08, 'concrete').box(431, 999, 106, 99, '#a9b6bd', -.3, .1).box(470, 505, 345, 270, '#c9ced0', .08, .1).door(473, 502, 344, 273, '#a9afb2').box(481, 495, 302, 278, '#3a4248', .09, .12).box(536, 715, 347, 196, '#a9b6bd', .03, .1).box(540, 711, 345, 201, '#d9dbd8', .1, .12)
    for k in range(1, 9): w.box(540, 711, 345 - k * 16, 344 - k * 16, '#b4b8b7', .12, .13)
    w.box(738, 916, 246, 150, '#2f5a48', 0, .1).box(742, 912, 242, 154, '#cdb98a', .1, .12).box(796, 908, 222, 189, '#2f8f8c', .12, .13).bar(796, 850, 186, 196, '#3f6248', .3, .125).bar(796, 908, 191, 189, '#6d8d5f', .12, .127).box(752, 902, 236, 228, '#d39a5e', .12, .13).box(764, 770, 238, 180, '#5a4630', .12, .135).box(866, 884, 212, 209, '#4a3626', .13, .15).box(874, 876, 209, 196, '#4a3626', .13, .15).box(868, 874, 207, 199, '#e6dfcc', .13, .145).box(877, 882, 207, 201, '#e6dfcc', .13, .145).box(792, 796, 224, 187, '#5a4630', .12, .135).box(796, 908, 188, 186, '#5a4630', .12, .135)
    for x, h, r, c in ((758, 178, .3, '#31523a'), (774, 170, .34, '#3b6244'), (786, 182, .24, '#31523a'), (768, 196, .26, '#3b6244'), (782, 207, .2, '#31523a')): dot(w, x, h, r, c, .12, .14)
    dot(w, 827, 152, .42, '#d39a5e', .1, .14, 9)
    for k in range(19): x = 446 + k * 29; w.box(x, x + 2.5, 306 if x < 530 or x > 715 else 196, 107, RIB, .03, .06)
    for x in (770, 838, 906): w.box(x - 1, x + 1, 140, 128, '#2c2f31', 0, .5).box(x - 8, x + 4, 143, 138, '#2c2f31', .35, .75)
    for side, L in (('W', 26.1), ('S', 17.6)):
        w = W(412, side); t = up(412, side, 7.3)
        for k in range(1, int(L / .9)): w.box(k * .9, k * .9 + .08, 1.25, t - .12, RIB, .03, .06)
        w.panel(0, L, 0, 9, SKY).box(0, L, 0, 1.25, BLOCK, .03, .08, 'concrete').box(0, L, t - .12, t + .06, '#a9b6bd', -.3, .1).box(L - .3, L - .15, .2, t, '#c2ccd1', 0, .14)
        for a in ((3.5, 12, 20) if side == 'W' else (4, 12)): w.box(a, a + .4, t - 1.5, t - 1.25, '#6d6a60', 0, .3)
        if side == 'S': w.box(5.2, 5.8, t - 1.7, t - .9, '#c9ced0', 0, .12).door(13.5, 14.5, .03, 2.15, '#a9afb2')
    w = W(412, 'E'); w.panel(0, 26.1, 0, 9, SKY); w = W(90412, 'N', 254, 342, .031, -.031); w.panel(254, 425, 350, 180, SANDSTONE, 'brick')
    def bands(w, L, t):
        for k, o in ((0, .14), (.28, .1), (.56, .06)): w.box(0, L, t - .08 - k, t + .02 - k, '#6e6259', -.25 if not k else 0, o, 'brick')
    for a, b in ((293, 321), (376, 404)): w.win(a, b, 318, 240, 1, 2, '#d4d6d4', '#7f8b91').box(a - 3, b + 3, 322, 318, '#6e6259', 0, .14)
    w = W(90412, 'S'); t = up(90412, 'S', 4.68); w.panel(0, 5.3, 0, 6, SANDSTONE, 'brick').win(.7, 1.6, .8, 3.1, 1, 2, '#d4d6d4', '#7f8b91').win(3.3, 4.3, .8, 3.1, 1, 2, '#d4d6d4', '#7f8b91'); bands(w, 5.3, t)
    w = W(90412, 'E'); L = 25.2; t = up(90412, 'E', 4.68); w.panel(0, L, 0, 6, SANDSTONE, 'brick'); bands(w, L, t)
    for a, b, n in ((1.4, 3.4, 2), (5.1, 6.2, 1), (7.3, 8.4, 1), (17.5, 19.5, 2), (21.5, 23.5, 2)): w.win(a, b, .8, 3.1, n, 2, '#d4d6d4', '#7f8b91').box(a - .1, b + .1, .68, .8, '#6e6259', 0, .14)
    w.box(9.7, 11.5, 0, 2.9, '#4e4640', .03, .05).door(10, 11.2, .03, 2.3, '#5a5049', 1).sign(12.6, 16.4, 2.5, 3.5, .1)

    # ---- 513: county offices: red brick under a tall dark metal band, long rows of windows over a shaded ground floor between brick piers, two bays with slanted glass
    w = W(513, 'S'); L = 29.4; t = up(513, 'S', 7.85); w.panel(0, L, 0, 9, CLAY, 'brick').box(0, L, t - 1.6, t + .04, HOOD, -.3, .5, 'metal').box(0, L, t - 1.66, t - 1.6, '#26292b', 0, .52)
    for k in range(48): x = .3 + k * .61; w.box(x, x + .05, t - 1.58, t, '#3d4346', .5, .54)
    for a, b, n in ((.8, 3.6, 3), (8.5, 11.75, 4), (12, 15.25, 4), (15.5, 18.7, 4), (18.95, 22, 4), (25.9, 28.6, 3)): w.win(a, b, 3.75, 6.05, n, 1, '#2b2826', '#66727a').win(a, b, 3.2, 3.7, n, 1, '#2b2826', '#4b555c')
    w.box(8.3, 22.1, 0, 2.35, '#221f1e', .03, .06).box(.8, 3.6, 0, 2.3, '#221f1e', .03, .06).box(25.9, 28.6, .9, 2.3, '#2a2624', .03, .06)
    for a in (8.3, 11.75, 15.2, 18.6, 21.9): w.box(a, a + .35, 0, 2.4, CLAY, 0, .45, 'brick')
    for a, b in ((8.9, 11.5), (12.4, 14.9), (15.8, 18.3)): w.win(a, b, .75, 2.2, 3, 1, '#3a3431', '#3f484e', .08)
    w.door(9.2, 10.2, .03, 2.15, '#c9cbc9', 1).door(19.4, 20.4, .03, 2.15, '#c9cbc9', 1).door(20.5, 21.5, .03, 2.15, '#c9cbc9', 1).box(22.1, 25.8, 2.4, 3, CLAY, 0, .1, 'brick').sign(26, 28.6, 2.42, 3.05, .1)
    for a, b in ((3.9, 7.4), (22.4, 25.6)):
        for x in (a, b - .4): w.box(x, x + .4, 0, 4.5, CLAY, 0, 1.75, 'brick').box(x, x + .4, 4.5, 5.2, CLAY, 0, 1.15, 'brick').box(x, x + .4, 5.2, 5.8, CLAY, 0, .55, 'brick')
        w.box(a + .4, b - .4, 0, 1.9, CLAY if a < 9 else '#2a2624', 0, 1.6, 'brick').box(a + .4, b - .4, 1.9, 4.55, '#2f3539', 0, 1.6).skirt(a + .4, b - .4, 4.5, 6.05, '#3b4348', 1.68, a + .4, b - .4)
        for k in range(1, 4): x = a + .4 + (b - a - .8) * k / 4; w.box(x - .03, x + .03, 1.9, 4.55, '#6f767a', 1.6, 1.64)
        w.box(a + .4, b - .4, 4.45, 4.55, '#6f767a', 1.6, 1.72)
    for q, side, L in ((513, 'W', 14.4), (513, 'E', 14.4), (513, 'N', 29.4), (90513, 'W', 4), (90513, 'N', 4.7), (90513, 'E', 4), (91513, 'W', 4), (91513, 'N', 4.9), (91513, 'E', 4)):
        w = W(q, side); t = up(q, side, 7.85); w.panel(0, L, 0, 9, CLAY, 'brick').box(0, L, t - 1.6, t + .04, HOOD, -.3, .5, 'metal')
        if (q, side) == (513, 'N'):
            for a in (6, 9.4, 12.8, 16.2): w.win(a, a + 2.6, .9, 2.5, 3, 1, '#2b2826', '#4b555c')
            w.door(20.6, 21.6, .03, 2.15, '#c9cbc9', 1)
        if q == 91513 and side == 'E': w.box(1, 2, 0, 2.3, '#8d9496', 0, .3)

    # ---- 307: an old shop with a faded pink front, a stepped top with lime trim and a thin lime canopy on chains; long brick side walls, one end of it painted white, on a pale concrete foot
    w = W(307, 'S', 52, 448, .0191, -up(307, 'S', 7.95) / 364); w.panel(52, 492, 470, 110, ROSE).box(50, 460, 240, 117, ROSE, -.35, .031, 'stucco')
    def top(a, b, h0, h1): slab(w, a, b, 118, h0, h1, ROSE, 'stucco', -.35, .03); w.bar(a, b, h0, h1, LIME, .12, .09)
    top(52, 82, 117, 117); top(110, 235, 106, 88); top(235, 300, 88, 88); top(300, 388, 88, 106); top(420, 458, 112, 112); w.box(82, 112, 128, 106, ROSE, -.35, .03, 'stucco').box(386, 420, 124, 104, ROSE, -.35, .03, 'stucco').box(82, 116, 130, 124, LIME, 0, .09).box(384, 420, 126, 120, LIME, 0, .09).box(80, 84, 130, 116, LIME, 0, .09).box(112, 116, 130, 105, LIME, 0, .09).box(384, 388, 126, 104, LIME, 0, .09).box(417, 421, 126, 110, LIME, 0, .09)
    w.box(205, 298, 185, 122, '#a8916f', .031, .045, 'stucco').sign(170, 334, 236, 208, .08).box(80, 428, 262, 260, '#6b5a5a', 0, .06).box(80, 428, 246, 243, '#6b5a5a', 0, .06).box(458, 492, 470, 106, '#8a5a40', 0, .14, 'brick').box(40, 458, 303, 285, LIME, 0, 1.7).box(52, 458, 307, 303, '#4e5558', 0, 1.6)
    w.box(52, 430, 448, 409, '#565c5e', .03, .07).box(52, 430, 411, 407, LIME, .03, .1).box(88, 328, 409, 312, '#2b3033', .03, .06).win(91, 326, 407, 315, 3, 1, '#23282b', '#5d686d', .08).box(350, 428, 448, 310, '#2b2a2b', .03, .07).win(353, 392, 407, 325, 1, 1, '#23282b', '#434b50', .09).door(395, 427, 446, 330, '#8a806d', 1)
    for a in (75, 232, 440): w.box(a - 1, a + 1, 285, 203, '#33302f', .1, .14)
    w = W(307, 'W'); L = 34.1; a, b, c = (up(307, 'W', h) for h in (7.12, 7.5, 7.95)); w.panel(0, 25.8, 0, 9, SOOTY, 'brick').panel(25.8, L, 0, 9, '#b9b7ab', 'brick').box(0, 13.8, a - .3, a, SOOTY, -.35, .05, 'brick').box(13.8, 27, a - .3, b, SOOTY, -.35, .05, 'brick').box(27, L, a - .3, c, '#b9b7ab', -.35, .05, 'brick')
    for p, q, h in ((0, 13.8, a), (13.8, 27, b), (27, L, c)): w.box(p, q, h, h + .1, '#8f918f', -.4, .1)
    w.box(0, L, 0, 1.7, '#bfc1ba', .03, .09, 'concrete').box(0, L, 0, .35, '#8d8f8b', .09, .12, 'concrete')
    for x in (3, 9, 15, 21): w.box(x, x + .6, .95, 1.35, '#2e2f2f', .09, .11)
    w = W(307, 'N'); L = 8.4; t = up(307, 'N', 7.12); w.panel(0, L, 0, 9, SOOTY, 'brick').box(0, L, t - .1, t + .08, '#8f918f', -.35, .12).bar(.6, 3.6, 3.9, 5, '#4d3830', .1, .07).bar(3.6, 7.6, 5, 3.6, '#4d3830', .1, .07).door(2.5, 3.6, .5, 2.7, '#3c4142').box(2.3, 3.8, 0, .5, '#7d756a', 0, .9, 'planks').box(7.7, 7.82, .2, t, '#c9cbc8', 0, .13).box(.6, .72, .2, t, '#c9cbc8', 0, .13).box(1.5, 1.8, t - .7, t - .4, '#c9cbc8', 0, .3)
    w = W(307, 'E'); L = 34.1; t = up(307, 'E', 7.12); w.panel(0, L, 0, 9, '#a59c80').box(0, L, t - .1, t + .08, '#8f918f', -.35, .1).box(0, 7, t, t + .8, '#a59c80', -.35, .03, 'stucco').box(7, 20, t, t + .38, '#a59c80', -.35, .03, 'stucco').box(0, .9, 0, t + .8, '#8a5a40', 0, .16, 'brick').box(24, 25, 0, t, '#8a5a40', 0, .14, 'brick')
    for k in range(5): w.box(5 + k * 6, 5.12 + k * 6, .2, t, '#8d8468', 0, .1)

    # ---- 299: a red plaster front with four windows under round brown awnings, stone piers and old wooden shop fronts below
    RED, BARN, STONE, PAPER = '#a24f3b', '#8c3a28', '#9a8068', '#a48b69'; w = Wall(299, 3); L = 15.3; w.panel(0, L, 0, 11, RED).box(0, L, 9.72, 9.92, '#4a4543', -.3, .12).box(0, L, 5.86, 5.92, '#6d2c20', 0, .06).box(0, L, 3.28, 3.52, '#4a3a36', 0, .16)
    for m in (2.17, 5.8, 9.5, 13.2):
        w.win(m - .92, m + .92, 6, 7.6, 2, 2, '#d6d8d6', '#3d484e')
        for k in range(8): h0 = 7.45 + k * .16; r = 1.16 * (1 - (k / 9) ** 2.6); w.box(m - r - .06, m + r + .06, h0, h0 + .165, ('#5b463c', '#64503f')[k % 2], 0, .95 * (1 - (k / 8.4) ** 2) ** .5, 'plaster')
    for a, b in ((0, .75), (14.5, L), (7.05, 7.45)): w.box(a, b, 0, 3.28, STONE, 0, .16, 'stone')
    w.box(.85, 2.05, 0, 3.25, BARN, .03, .07).door(1.05, 1.9, .03, 2.15, '#3a2f2b', 1).arch(1.05, 1.9, 2.3, 3.15, '#d6d3c8', '#3b4a48', .3, .08).box(2.05, 4.85, .05, 3.25, BARN, .03, .07).win(2.2, 4.7, .4, 3.1, 1, 1, BARN, '#323b40', .08).sign(2.35, 4.55, 2.55, 3.05, .13)
    w.box(4.85, 7.05, 0, 3.25, '#2a2422', .03, .05).door(5.05, 5.85, .03, 2.2, BARN, 1).win(6, 7, .4, 3.1, 1, 2, BARN, '#4a5458', .08).box(8.6, 9.05, 0, 3.28, '#a87a4c', 0, .2, 'planks').box(7.45, 8.6, 0, 3.25, BARN, .03, .06).win(7.55, 8.5, 1.8, 3.1, 1, 1, BARN, '#323b40', .08).box(7.55, 8.5, .3, 1.8, PAPER, .06, .08)
    w.box(9.05, 14.5, 0, 3.25, BARN, .03, .06).sign(9.4, 11, 2.55, 3.05, .13)
    for a, b, n in ((9.25, 11.05, 2), (11.85, 14.4, 3)): w.win(a, b, 1.8, 3.1, n, 1, BARN, '#323b40', .08).box(a, b, .3, 1.8, PAPER, .06, .1)
    w.door(11.15, 11.75, .03, 2.2, '#4f3a30', 1); w = Wall(299, 0); w.panel(0, 17.7, 0, 11, '#a0452f').box(0, 17.7, 9.72, 9.92, '#4a4543', -.3, .1).bar(0, 9, 6, 5.8, '#6d2417', .05, .05).bar(9, 17.7, 5.8, 6.1, '#6d2417', .05, .05)

    # ---- 379: three-storey flats: grey-green end blocks, honey board bays with wide windows, a brown boarded tower on the south side, butterfly roof edges, an open stair on the east and balconies to the north
    w = W(379, 'S'); L = 16.2; H = up(379, 'S', 9.1); y = lambda f: round(H * (1 - f), 2)
    w.panel(0, L, 0, H, SAGE).panel(3.2, 13, 0, H - 1.35, HONEY, 'siding').box(3.2, 5.4, H - 1.35, H, '#39424a', .03, .05).box(8.55, 13, H - 1.35, H, '#39424a', .03, .05).box(5.4, 8.55, 0, H + .65, BARK, 0, .45, 'siding').box(5.4, 8.55, H + .65, H + .72, UMBER, -.05, .5)
    for x in (5.9, 6.4, 6.9, 7.4, 7.9): w.box(x, x + .04, 0, H + .65, '#5a3d2a', .45, .47)
    for a, b in ((3.3, 5.3), (8.7, 10.7), (10.9, 12.9)):
        for f0, f1 in ((.22, .4), (.55, .71)): w.win(a, b, y(f1), y(f0), 2 if b - a > 1.9 else 1, 1, '#d9d2c0', '#39424a', .06)
    for f in (.47, .78): w.box(3.2, 5.4, y(f) - .12, y(f), '#b08a55', .03, .08).box(8.55, 13, y(f) - .12, y(f), '#b08a55', .03, .08)
    w.door(3.5, 4.3, 0, y(.9), '#3a3531').box(10.9, 12.9, 0, y(.9), '#2a2826', .03, .05).box(13.4, 15.6, y(.44), y(.2), '#2b2e2f', .03, .05).rail(13.4, 15.6, y(.44), y(.44) + .9, '#3b3d3e', .08)
    w.bar(2.4, 5.4, H - .3, H - 1.35, UMBER, .16, .7).bar(8.55, 10.7, H - .55, H - 1.35, UMBER, .16, .7).bar(10.7, L + .4, H - 1.35, H - .2, UMBER, .16, .7)
    w = W(379, 'E'); L = 13.6; H = up(379, 'E', 9.1); y = lambda f: round(H * (1 - f), 2)
    w.panel(0, L, 0, H, HONEY, 'siding').box(3.9, 10.1, 0, H + .95, SAGE, 0, .12, 'stucco').box(0, 2.6, 0, H - .25, '#2d2a27', .03, .05).box(-.3, 3.9, H - .25, H, UMBER, 0, .5).box(10.1, L + .4, H - .25, H, UMBER, 0, .5)
    for f in (.32, .66): w.box(0, 2.6, y(f) - .18, y(f), '#9a7a4c', .05, .2).rail(0, 2.6, y(f), y(f) + .95, '#4a3a2c', .2); w.bar(.3, 2.3, y(f + .32 if f < .6 else 1), y(f), '#7a5c3c', .16, .12)
    for x in (.06, 2.5): w.box(x, x + .12, 0, H - .25, UMBER, .1, .22)
    for f0, f1 in ((.07, .24), (.4, .58), (.72, .9)): w.win(2.75, 3.75, y(f1), y(f0), 1, 2, '#d9d2c0', '#39424a', .06).win(10.25, 11.3, y(f1 + .04), y(f0), 1, 2, '#d9d2c0', '#39424a', .06)
    for f in (0, .33, .66): w.box(11.4, L, y(f + .29), y(f + .02), '#2b2e2f', .03, .05).box(11.4, L + .1, y(f + .33), y(f + .29), '#8d7a5c', .03, .25).rail(11.4, L, y(f + .29), y(f + .29) + .95, '#3b3d3e', .22)
    w = W(379, 'N'); L = 16.2; H = up(379, 'N', 9.1); y = lambda f: round(H * (1 - f), 2)
    w.panel(0, L, 0, H, HONEY, 'siding').box(0, 2.9, 0, H + .95, SAGE, 0, .1, 'stucco').box(13.3, L, 0, H + .95, SAGE, 0, .1, 'stucco').box(2.6, 13.6, H - .2, H, UMBER, 0, 1.1)
    for f in (0, .33, .66):
        w.win(3.1, 13.1, y(f + .29), y(f + .04), 6, 1, '#d9d2c0', '#3b4750', .06).box(2.9, 13.3, y(f + .33), y(f + .29), '#8d7a5c', 0, 1.2).rail(2.9, 13.3, y(f + .29), y(f + .29) + .95, '#3b3d3e', 1.15)
    for x in (2.9, 8.05, 13.2): w.box(x, x + .1, 0, H - .2, UMBER, 1.05, 1.15)
    w = W(379, 'W'); L = 13.6; H = up(379, 'W', 9.1); y = lambda f: round(H * (1 - f), 2)      # no photo shows this side squarely: the east side mirrored, without its stair
    w.panel(0, L, 0, H, HONEY, 'siding').box(3.5, 9.7, 0, H + .95, SAGE, 0, .12, 'stucco').box(-.4, 3.5, H - .25, H, UMBER, 0, .5).box(9.7, L + .3, H - .25, H, UMBER, 0, .5)
    for f0, f1 in ((.07, .24), (.4, .58)): w.win(2.3, 3.35, y(f1), y(f0), 1, 2, '#d9d2c0', '#39424a', .06).win(9.85, 10.85, y(f1), y(f0), 1, 2, '#d9d2c0', '#39424a', .06)
    for f in (0, .33): w.box(0, 2.2, y(f + .29), y(f + .02), '#2b2e2f', .03, .05).box(-.1, 2.2, y(f + .33), y(f + .29), '#8d7a5c', .03, .25).rail(0, 2.2, y(f + .29), y(f + .29) + .95, '#3b3d3e', .22)

