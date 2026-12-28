"""Hollywood Beach and the trail in front of the shingled restaurant and the hotel, from Mapillary panoramas of February 2026 and bike photos of April 2026 (CC BY-SA 4.0, see NOTICE.md); trees and edges set by eye and by the 2019 lidar survey.
Places are map metres, or `at(x, l)`: a place along the trail (its x) and metres to the side of its middle, below 0 toward the sea, above 0 toward the town."""
import math
from roadside_kit import board
WAY = ((56.5, -179.8), (65, -174.6), (75, -168), (90, -158.8), (101, -151.47), (116.09, -141.94), (132.13, -131.83), (157.7, -116), (184, -100), (211, -83), (238, -65), (266, -48), (293, -32))
CONCRETE = (56.5, -179.5, 60, -185, 76, -176, 81.5, -175.4, 83, -169.7, 112.7, -177.6, 111.2, -183.7, 113.2, -185, 116.6, -190, 118.4, -196.5, 125.6, -196, 125.2, -185.5, 127.5, -184.5, 124, -180, 121.5, -175, 116, -173, 111.5, -166, 109.5, -160, 110, -150, 111.5, -147.3, 101, -154, 90, -161, 75, -170.3, 65, -176.6)
SAND = (124, -181, 124.4, -193.6, 131, -191.6, 140, -190.6, 147, -187, 148, -182, 142, -177, 141, -160, 146, -151, 158, -139, 152, -136.6, 140, -139.5, 134, -152, 129, -156, 118.6, -155.5, 119.2, -146, 116.8, -144.8, 115.2, -154, 110.4, -156.5, 108.7, -160.4, 110.8, -166.6, 115.2, -174, 120.6, -176, 123, -180.6)
GRASS = ((128, -173, 131, -176, 138.5, -176.5, 139.6, -170, 141, -163, 138, -161.5, 135, -166, 131, -169.5, 128, -170.5), (126, -170, 129, -169.5, 132.5, -166, 133, -162.5, 129, -160, 123.5, -160, 121.5, -163, 123, -167), (119.5, -154.5, 122, -156.5, 129, -157, 133, -154, 137, -149, 139.5, -143, 139, -140.5, 136, -137.4, 131, -135.6, 123, -140.6, 119.2, -143.4, 119, -150),
         (136.5, -157, 139, -155, 143, -147, 149, -141.5, 149, -139.5, 144, -141, 140.5, -146, 137, -153), (139, -138, 143, -137.4, 151, -136.6, 157, -138, 176, -119, 196, -104, 188, -99.8, 170, -111, 157, -119.2, 140, -129.6, 137, -134), (112, -167, 114, -170.5, 117.5, -170.5, 118.5, -166, 114.5, -162, 111, -163.4))
OCTAGON = ((98, -168), (102.5, -168), (106, -164), (104, -160), (101.3, -157.2), (98, -157.2), (95, -160), (94.5, -164.5))
CORNER = ((110.3, -155.4), (110, -150), (112.6, -146.6), (116.3, -144.8), (116, -148), (115, -154))
TRIANGLE = ((82.7, -165.2), (87.5, -166.5), (87, -162.6))
MULCH = ((113.3, -178.1), (113.8, -182), (118.3, -190.8), (120.4, -192.4), (121.7, -190.6), (117.5, -182), (115.6, -177.8))
LAVA = ((90.6, -153), (109.6, -141.3), (107.6, -138.6), (89.6, -149.8))
WALL = (107.5, -136.5, 109.5, -139, 113, -138, 127.3, -127.5, 127.5, -125)
flat = lambda P: [v for q in P for v in q]
GREEN, DARKLEAF = '#46592f', '#2f4028'

def beach(R, L):
    at, r = L.at, R.r
    R.strip((80, -178, 80, -150, 96, -150, 118, -138, 122, -146, 122, -172, 113, -180), ('picnic', 'bench', 'lamp', 'polelamp', 'bollard', 'lotdisc', 'cart')); R.fell((100, -200, 128, -194.4, 131, -182, 141, -176, 142, -140, 186, -108, 186, -97, 140, -122, 108, -140, 82, -156, 78, -170, 82, -178, 112, -180))
    # ---- the ground: concrete from the parking lot to the trail, trodden sand with islands of grass behind the beach, dry gravel and red mulch on the town side
    R.rewalk((57, -178, 60, -184, 76, -176, 83, -170, 112.7, -177.6, 116.4, -173, 111.5, -166, 109.5, -160, 110, -150, 113.6, -144.2, 98, -153.4, 82, -163.4), None)
    R.rewalk((116.4, -173, 109.4, -160, 116.2, -157.2, 117, -142.6, 121, -140, 141, -127, 163, -140, 142, -160, 142, -177, 128, -186, 124, -181), 'G')
    R.patch('G', SAND); [R.patch('Y', p) for p in GRASS]; R.patch('C', CONCRETE); R.patch('D', [v for x in (57, 66, 76, 90) for v in at(x, 2.2)] + [89.6, -149.8, 86.4, -151.4, 71, -160.8, 55, -170.6])
    R.patch('A', [v for x in (56.6, 65, 75, 90, 101.4) for v in at(x, -2.3)] + [v for x in (101.4, 90, 75, 65, 56.6) for v in at(x, 2.3)]); R.patch('A', flat(OCTAGON)); R.patch('O', flat(TRIANGLE)); R.patch('S', flat(CORNER)); R.patch('O', flat(MULCH)); R.patch('O', flat(LAVA)); R.patch('O', (131, -128.6, 134, -128.2, 141, -124.6, 140.4, -122.8, 132.4, -124.6))
    R.patch('D', [v for x in (92, 104, 118, 131) for v in at(x, 2.3)] + [v for x in (131, 118, 104, 92) for v in at(x, 3.7)]); R.patch('S', [v for x in (112.4, 118, 130) for v in at(x, 3.7)] + [128.9, -127.3, 127.6, -127.7, 113.2, -138.2]); R.patch('C', (*WALL, 126, -121.7, 105.7, -133.4)); R.patch('C', (89.6, -149.8, 107.4, -138.9, 105.8, -136.2, 90.6, -145.2, 82, -138.4, 78.8, -141.2, 86.6, -151.2))
    R.patch('C', (125.2, -193.5, 125.2, -185.8, 127.6, -184.8, 128, -186.6, 126.4, -192.6))
    # ---- the edge by the marine life center: a navy railing, two tall birds, a reading stand, a low curb beside the walk
    R.run('navy', (125.2, -194.6, 125, -185.8, 127.6, -184.8)); R.thing('seabirds', 124.2, -188.2, -1.35); R.thing('panel', 124.1, -184.7, 2.4); R.run('strip', (126.4, -193.4, 131, -191.9, 140, -193.6, 146.5, -194.7), s=.2, h=.16, c='#8a877e')
    # ---- the parking lot's rim: dense evergreen shrubs in red mulch, cabinets, signs, trees
    R.run('strip', flat((*MULCH, MULCH[0])), s=.16, h=.15, c='#8b8980')
    for i in range(16): t = i / 15; x, z = 114.4 + 6 * t, -179.4 - 11.4 * t; R.thing('shrub', round(x + (.55 if i % 2 else -.4), 2), round(z + (.3 if i % 2 else -.2), 2), 0, [round(.75 + .2 * r.random(), 2), round(.85 + .25 * r.random(), 2)], c=DARKLEAF)
    R.thing('steelbox', 115.6, -178.7, 1.1, [.8, 1.15, .5], c='#8b9294'); R.thing('steelbox', 116.7, -179.7, 1.1, [.6, .95, .45], c='#8b9294')
    R.thing('sign', 113.3, -177.1, .26, [2.1], b=[board(.3, .45, 1.75, '#1c4e9a', '#f1f4ee', ['ACCESS'], 1)]); R.thing('sign', 117.2, -177.9, -.6, [2], b=[board(.45, .6, 1.6, '#eceee9', '#1d2326', ['BEACH', 'HOURS'], 1)])
    for x, z in ((112.2, -175.9), (88.3, -168.2)): R.thing('pebblebin', x, z, .8)
    for x, z, h, c in ((120.5, -191, 4.2, 2), (122, -185.5, 4.6, 2.6), (118.5, -178, 4.8, 2.6), (115, -169.5, 5, 3.2), (112.6, -164.6, 4, 2), (81.5, -173.5, 4.8, 3.3)): R.tree(x, z, h, 0, c)
    R.pits([(81.5, -173.5, .8), (122, -185.5, .8), (118.5, -178, .8), (120.5, -191, .6), (127, -198.2, .8), (86.8, -213.9, .75), (95.9, -216.4, .75), (115, -169.5, .7), (112.6, -164.6, .6), (169.7, -114.78, .5), (172.81, -113.13, .5), (195.71, -30.11, .5)])
    # ---- the plaza: dark octagon with yellow lines, picnic tables of dark steel, a triangle of mulch, bicycle locker and rack
    for i in range(5): x = 95.6 + i * 2; R.run('paint', (x, -158.6 - (1.6 if i in (0, 4) else 0), x + 2.2, -166.8 + (1.8 if i in (0, 4) else 0)), s=.1, c='#b8983a')
    for x, z, a in ((90.2, -166, .5), (107.2, -169.6, 1.1), (105.2, -155.4, -.6)): R.prop('plazatable', x, z, a)
    R.run('strip', flat((*TRIANGLE, TRIANGLE[0])), s=.2, h=.16, c='#8d8a81'); R.rock(85.6, -164.8, .5); 
    R.run('paint', L.path(88, 110.6, -2.42, 4), s=.14, c='#c0982c'); R.run('daisies', L.path(89, 110, -2.75, 6), h=.18, c='#d9b11c')
    # ---- the bed at the corner: a curb of timber, large bushes, a grey slab, a warning about logs
    R.run('strip', flat((*CORNER, CORNER[0])), s=.18, h=.2, c='#5b5044')
    for x, z, q, h in ((111.6, -153.6, 1, 1.1), (111.8, -151.2, 1.2, 1.4), (113.4, -152.4, 1.1, 1.5), (112.6, -149, 1.2, 1.5), (114.4, -149.8, 1.1, 1.3), (114.9, -147.2, .9, 1)): R.thing('shrub', x, z, 0, [q, h], c=GREEN)
    R.thing('slab', 115.4, -145.8, .6, [.9, .5, .35], c='#8b8a84'); R.thing('sign', 111, -155.9, 1.2, [1.9], b=[board(.45, .6, 1.5, '#e0b52c', '#1d2326', ['CAUTION', 'BEACH', 'LOGS'], 1)])
    # ---- the town side: a bird of plates on its trough, boulders, a roofed notice board, a lamp, lava rocks in a row, cobbles, white mushroom lamps in red mulch
    R.thing('platebird', 76.5, -161.3, 2.58); R.rock(80.6, -158.3, 1.1); R.thing('kiosk', 86.5, -157.3, 2.58); R.prop('belllamp', 90.4, -156.1, L.side(90, -1)); R.rock(88, -151.5, 1.5)
    R.run('cobbles', L.path(92, 131, 3, 6), s=1.3); R.run('lava', L.path(92, 108.6, 4, 6), h=.75, s=.8); R.run('lava', L.path(112.4, 129.5, 4, 6), h=.6, s=.9)
    for x, l, s in ((106, 3.6, 1.15), (107.6, 4.2, 1.3), (113.2, 4.5, 1.1)): R.rock(*at(x, l), s)
    for x, z in ((88.6, -150.7), (92.3, -150.3), (96.8, -147.5), (101.2, -144.7), (105.7, -141.8)): R.thing('mushroom', x, z, 0)
    for i, (x, z) in enumerate(((94.5, -149.8), (99, -146.9), (103.4, -144.1), (98, -148.6))): R.thing('shrub', x, z, 0, [.45, .4], c='#4b5a3a')
    x, z = at(110.5, 2.75); R.thing('boardstair', x, z, L.side(110.5, -1), [2.2, .42, 1.7])
    # ---- the wind wall of the terrace and the junipers before it, then a bed with stones and rhododendrons
    R.run('windwall', WALL, h=1.5)
    for i in range(18): t = i / 17; x, l = 114.5 + 14 * t, 4.9 + 1.2 * r.random(); R.thing('shrub', *at(x, l), 0, [round(.7 + .3 * r.random(), 2), round(.45 + .3 * r.random(), 2)], c='#4a5c40' if i % 3 else '#5d6b3c')
    R.thing('rhodo', 135.5, -125.4, 0, [1, 1.5], c='#e6c3b4'); R.thing('rhodo', 138.5, -124.6, 0, [1.1, 1.6], c='#b82a78'); [R.rock(x, z, s) for x, z, s in ((132.6, -126.6, .8), (134, -126.9, .5), (137, -125.6, .55), (140, -124.4, .6))]
    # ---- the yellow post in the middle of the trail, with the lines that part around it
    x, z = 116.4, -141.8; R.thing('yellowpost', x, z, L.side(x, 1))
    for s in (-1, 1): R.run('paint', [v for a, l in ((109, 0), (112.6, .08 * s), (114.6, .5 * s), (117.6, .5 * s), (119.8, .08 * s), (123.5, 0)) for v in at(a, l)], s=.1, c='#c0982c')
    # ---- between the trail and the beach: seats, a reading panel, shrubs, last year's dock, boulders and beach grass
    for x, l in ((125.5, -3.7), (129, -3.6), (157, -3.4)): R.prop('trailbench', *at(x, l), L.side(x, -1))
    R.thing('panel', *at(132, -4), L.side(132, 1))
    for x, l, q, h in ((151.5, -5.6, 1.5, 3), (149.5, -6.6, 1.2, 2.2), (153.6, -6.4, 1.3, 2.4), (142.4, -8.4, 1.1, 1.2), (122.6, -5.2, 1.2, 1.4), (127, -8.6, 1.6, 1.9), (123.6, -9.6, 1.8, 2), (126.6, -12, 1.8, 2.2), (121.6, -11.6, 1.6, 1.8), (129.4, -11, 1.5, 1.7), (187, -5, 1.2, 1.5), (179.6, -5.2, 1.1, 1.3), (182, -5.4, 1.2, 1.4)): R.thing('shrub', *at(x, l), 0, [q, h], c=GREEN)
    for x, l, h, c in ((167, -5.2, 3, .9), (170, -5.4, 3.2, 1)): R.tree(*at(x, l), h, 4, c)
    for a, b, l, h in ((128, 136, -6.2, .9), (150, 156, -7.4, .9), (205, 222, -4.2, .9)): R.run('reeds', L.path(a, b, l, 10), h=h, c='#7a4a2c')
    R.rocks(L, 158, 163, -8, -6.4, 1.4, (.7, 1.2)); R.run('dune', L.path(222, 262, -4, 8), h=1.05, s=2.6); [R.run('herbs', L.path(a, b, l, 8), s=w, h=h) for a, b, l, w, h in ((119, 128, -4.4, 2.6, .32), (128, 158, -4.8, 3.4, .36), (160, 196, -4.7, 3.2, .34), (196, 222, -4, 1.8, .24))]; R.run('reeds', L.path(126, 134, -7.4, 8), h=1.3, c='#8a6a48'); R.run('reeds', L.path(149, 158, -8.4, 8), h=1.5, c='#8a5a3c')
    for a, b, l in ((119, 158, -2.9), (159, 222, -2.9), (160, 222, -3.9), (133, 262, 2.8)): R.run('daisies', L.path(a, b, l, 10), h=.2, c='#d9b11c')
    for p in GRASS[:4]:
        n = len(p) // 2; cx, cz = sum(p[::2]) / n, sum(p[1::2]) / n
        for f in (.45, .8): R.run('daisies', [round(v, 2) for i in range(n + 1) for v in (cx + (p[i % n * 2] - cx) * f, cz + (p[i % n * 2 + 1] - cz) * f)], h=.3, c='#8d9150')

RED, PALE, GOLD, BLUE = '#b3372c', '#d3d3cd', '#c9a227', '#2f62a8'
def hotel(R, L):
    "The hotel's two wings and the parking lot between them, from panoramas of the lot and the aerial photo: P(s, l) is metres from the long wing's west corner by the trail, and from there toward the lot."
    P = lambda s, l: (round(129.27 + .8502 * s - .5265 * l, 2), round(-121.13 + .5265 * s + .8502 * l, 2)); r = R.r; row = lambda *q: flat([P(*v) for v in q]); OUT, SEA, EAST, WEST = 2.587, 2.587 - math.pi, 1.016, 1.016 + math.pi
    curb = lambda c, *q, h=.15: R.run('curb', row(*q), c=c, h=h); line = lambda *q, s=.11, c='#c4c5bf', h=None: R.run('paint', row(*q), s=s, c=c, h=h)
    R.undrive(L, *(P(s, l) for s in range(0, 186, 3) for l in (-3, -1.5, 0))); R.patch('L', [*flat([L.at(x, 2.35) for x in (142, 157, 184, 211, 238, 262, 287)]), *row((184.6, -1.2), (103, -1.2), (103, .1), (14, .1), (9, -1.5))])
    # ---- the whole lot is one sheet of blacktop, up to the pool's fence, the second wing and the foot of the bluff
    LOT = [113.4, -103, 139.8, -86.6, 168.8, -68.6, 205, -46.4, 262, -11.2, 274.3, -4.2, 279, -3, 285.6, -24.8, 290.6, -24.2, 283.6, -7, 279.4, 4.4, 271.2, 6, 271.8, 24, 260, 20.2, 250, 17.4, 244, 11, 236, 4, 221, -5, 206, -13, 199.4, -17.6, 194.2, -17.8, 162.6, -29, 120.4, -54.8, 117, -53.4, 111.6, -54.2, 113.9, -60.4, 123.2, -69.4, 107.4, -85.6, 105.4, -88.2]
    rows = [(6.3, 39.8, 26.9), (66.3, 101, 27.4), (113.6, 181.6, 29.3), (42, 89.4, 39.3), (42, 58.2, 44.9), (61.4, 89.4, 44.9), (110.6, 163.4, 40.2), (110.6, 163.4, 45.4)]; stalls = [(*P(a + (b - a) * i / n, l), OUT) for a, b, l in rows for n in [round((b - a) / 2.65)] for i in range(n + 1)]
    u, v = (.8529, .5223), (.9429, .3333); W2 = lambda t, w: (round(120.5 + u[0] * t + u[1] * w, 2), round(-54.1 + u[1] * t - u[0] * w, 2)) if t < 49 else (round(162.3 + v[0] * (t - 49) + v[1] * w, 2), round(-28.5 + v[1] * (t - 49) - v[0] * w, 2))   # along the front of the second wing, and out from it
    stalls += [(*W2(t, 3.05), OUT) for t in [3.3 + 2.68 * i for i in range(17)]] + [(*W2(t, 3.05), 2.8) for t in [62.6 + 2.68 * i for i in range(8)]] + [(x, z, OUT) for x, z in ((257.6, 5.8), (260.4, 7), (262.8, 8.6), (265, 10), (267.2, 11.6))] + [(*P(s, 44.4), OUT) for s in (32.2, 34.9, 37.4)]
    cars = [(*P(s, l), q, 1) for s, l, q in ((25.9, 26.9, SEA), (72, 27.4, OUT), (96.6, 27.4, OUT), (52.6, 39.4, OUT), (69.4, 39.4, OUT), (8, 26.8, OUT))]
    R.relot(LOT, stalls, cars); R.patch('P', LOT); R.fell(LOT); R.strip(LOT, ('arclamp2', 'cartgreen', 'hydrant'))
    for a, b in ((42, 89.4), (110.6, 163.4)): line((a, 41.85), (b, 41.95)); line((a, 42.65), (b, 42.75))                       # two lines a step apart run down the middle of the double rows
    for (a, b, l0, l1, n) in ((58.4, 60.9, 42.7, 47.4, 9), (30, 32.2, 46.4, 41.4, 6), (64.2, 66.3, 25, 29.6, 6), (39.8, 43.4, 25.1, 25.3, 0)):
        for i in range(n): t = i / n; line((a, l0 + (l1 - l0) * t), (b, l0 + (l1 - l0) * (t + .14)), s=.14)
        if n: line((a, l0), (a, l1)); line((b, l0), (b, l1))
    line((39.8, 24.9), (39.8, 29.3)); line((39.8, 29.3), (43.8, 25)); [line((39.8, 25.4 + i * .55), (43.3 - i * .5, 25.4 + i * .55), s=.09) for i in range(7)]; line((44.4, 30.5), (46, 34), s=.35)
    for s, l in ((4, 27.3), (67.6, 27.2), (62.8, 27.2), (183.2, 28.6), (188.6, 27.4)):                                              # places for wheelchairs: a blue square with a white edge and the sign of the wheelchair
        line((s - .75, l), (s + .75, l), s=1.5, c='#d9dad5'); line((s - .67, l), (s + .67, l), s=1.34, c=BLUE, h=.016); w = dict(s=.1, c='#e4e5e0', h=.02); line(*[(s - .05 + .33 * math.cos(q / 7 * 5.2 + .6), l + .12 + .33 * math.sin(q / 7 * 5.2 + .6)) for q in range(8)], **w); line((s - .1, l - .42), (s - .06, l + .05), (s + .28, l + .08), (s + .42, l + .4), **w)
    # ---- islands of dark gravel inside painted curbs: two with a double lamp, one with a tree, one with a tree, a lamp and the hydrant
    for q, c in (([(37.6, 38.1), (40.9, 38.9), (40.9, 47.5), (37.4, 47.8)], (RED, PALE, RED, PALE)), ([(90.4, 37.9), (94.4, 38.1), (94.7, 46.2), (90.4, 45.7)], (RED, RED, RED, PALE)), ([(102, 37.8), (107, 37.9), (106, 46), (102.6, 46)], (RED, PALE, PALE, RED)), ([(166, 37.8), (170.9, 38), (169.6, 46.6), (163.5, 48.4), (163.8, 42.9)], (RED, RED, RED, None, PALE))):
        R.patch('Z', row(*q)); q.append(q[0]); [curb(c[i], q[i], q[i + 1]) for i in range(len(c)) if c[i]]
    for s, l in ((39.2, 43.4), (92.5, 42.6), (167.6, 43.6)): R.prop('arclamp2', *P(s, l), WEST)
    R.tree(*P(104.4, 42.4), 9.4, 0, 3.4); R.tree(*P(164.9, 45.6), 9, 0, 3); R.prop('hydrant', *P(168.2, 40), SEA)
    # ---- toward the long wing: dark crushed rock with stones between the wall and the painted curbs
    for a in ((1.5, 21, 24.4), (21, 45.8, 24.2), (62, 103, 25)): R.patch('Z', row((a[0], 20.6), (a[1], 20.6), (a[1], a[2]), (a[0], a[2])))
    curb(BLUE, (1.5, 24.4), (9, 24.4)); curb(PALE, (9, 24.4), (21, 24.3), (45.8, 24.2)); curb(RED, (61.8, 25), (64.4, 25)); curb(BLUE, (64.4, 25), (70, 25)); curb(PALE, (70, 25), (103, 25))
    R.patch('Z', row((111, 23.4), (182, 23.4), (182, 26.4), (112, 26.8))); curb(PALE, (113.5, 27), (120, 26.6), (176, 26.4)); curb(BLUE, (176, 26.4), (182, 26.4)); R.patch('Z', row((103.6, 24.3), (105.9, 24.3), (105.8, 27.8), (104.4, 29), (102, 28.6), (101.2, 26.6), (102, 25)))
    curb(GOLD, (102.4, 25), (101.2, 26.6), (102, 28.6), (104.4, 29), (105.8, 27.8), (105.9, 26.9)); curb(GOLD, (110.3, 26.9), (113.5, 27)); curb(RED, (-1, 24.8), (1.5, 24.4))
    for a, b, l0, l1, each, q in ((3, 45, 22.6, 24, 1.1, (.2, .5)), (63, 102, 22.8, 24.6, 1.1, (.2, .5)), (112, 181, 24.3, 26.1, 1.6, (.2, .55)), (112, 181, 24.6, 25.8, .16, (.7, 1.1)), (102, 105, 25.2, 28, 2, (.3, .6))):
        for _ in range(round((b - a) * each)): R.rock(*P(a + (b - a) * r.random(), l0 + (l1 - l0) * r.random()), round(q[0] + (q[1] - q[0]) * r.random() ** 1.4, 2))
    for s, l in ((47.4, 28), (61.4, 27.8), (.2, 24)): R.thing('yellowpost', *P(s, l), 0)
    board = lambda w, h, y, c, i, t, b=1: dict(w=w, h=h, y=y, c=c, i=i, t=t, **({'b': 1} if b else {})); chair = lambda s, l, h=1.75: R.thing('sign', *P(s, l), SEA, [h + .25], b=[board(.32, .48, h, '#1f4fa0', '#ffffff', ['\u267f'])])
    chair(3.4, 23.9); chair(-1.6, 23.2); chair(64.6, 24.5); chair(68.8, 24.5); chair(178.4, 25.9); chair(184.6, 25.4); chair(188.2, 24)
    R.thing('sign', *P(45, 23.6), SEA, [1.5], b=[board(.32, .46, 1.3, '#dfe3df', '#2c6b46', ['COMPACT', 'CAR', 'PARKING'])]); R.thing('sign', *P(56.6, 26), SEA, [2.1], b=[board(.32, .46, 1.85, '#b3271f', '#ffffff', ['NO', 'PARKING', 'LOADING', 'ZONE'])])
    R.thing('trashbox', *P(104.6, 26.2), SEA); R.thing('trashbox', *P(63, 26.3), SEA); R.thing('post', *P(103, 27.4), 0, [1.3, .09], c='#1f2125')
    # ---- the east end: hedges and gray cabinets behind blue and red curbs, a striped post in the drive to the trail, mulch and old trees behind a rail fence
    R.patch('O', row((182.4, 24.2), (182.4, 1), (184.2, 1), (185.6, 14), (186.4, 18.4), (189.6, 21.2), (189.6, 23.2), (187.2, 25.2), (182.6, 26.2))); curb(BLUE, (182.6, 26.2), (187.2, 25.2)); curb(RED, (187.2, 25.2), (189.6, 23.2), (189.6, 21.2), (186.4, 18.4), (185.6, 14), (184.2, 1))
    for s, l, a, h in ((184.4, 22.3, .9, .95), (185.2, 23.4, 1, .8), (184.7, 19.4, .8, 1), (185, 20.4, .9, .9), (184.6, 16.4, .6, 1.1)): R.thing('shrub', *P(s, l), 0, [a, h], c='#3a4a2c')
    R.thing('powerbox', *P(187.6, 22.2), OUT, [1.2, 1.3, .8]); R.thing('powerbox', *P(188.4, 21.4), OUT, [.8, 1.55, .6], c='#6f7a70'); R.thing('trashbox', *P(182.6, 25.4), SEA); R.thing('stripepost', *P(191.4, 21), 0)
    EDGE = [(195.2, 45), (194.6, 36.4), (193.6, 30), (192.6, 24), (191.6, 14), (190.4, 4), (189.4, -1)]; curb(RED, *EDGE); R.patch('O', row(*EDGE, (194, -1), (197, 8), (199.5, 22), (200, 34), (199, 45))); R.run('split', row((190.6, -1.6), (194.2, 8), (197, 20), (198, 30), (197.6, 36))); R.thing('gate', *P(197.6, 41), OUT - 1.4, [4.4, 1.3])
    R.tree(*P(194.6, 20.5), 9.6, 5, 3.6); R.tree(*P(196.4, 31), 8, 5, 3); R.tree(*P(196, 38), 12, 0, 4.4); R.tree(*P(192.6, 3), 8.6, 0, 3); R.tree(*P(195.6, 10), 7.6, 5, 2.6); R.thing('powerbox', *P(195.4, 25.6), OUT + .5, [.9, 1.1, .7]); R.thing('powerbox', *P(196.4, 26.5), OUT + .5, [.9, 1.1, .7])
    R.thing('sign', *P(195.8, 35), WEST, [1.1], b=[board(.6, .32, .95, '#b3271f', '#ffffff', ['NO', 'PARKING'])]); [R.thing('shrub', *P(s, l), 0, [a, h]) for s, l, a, h in ((196.8, 40, .9, .8), (195.8, 28.6, 1, .9), (195, 14, .8, .7))]
    # ---- the foot of the bluff: a pale and then a yellow curb, and what the builders keep there: containers, stacks under tarps
    curb(PALE, (109.6, 53.6), (111.6, 50.6), (114.4, 50.6), (118, 52), (133, 50)); curb(PALE, (133, 50), (150.6, 48.8), (159, 49.8)); curb(GOLD, (165.4, 52.6), (178, 50.4), (189, 48.6), (195.2, 45)); R.patch('Z', row((109.6, 54), (109.4, 64), (112.6, 62), (112.4, 52), (111.6, 50.8)))
    for s, l, c, yaw in ((143.8, 43.6, '#cfc9b8', OUT), (148, 43.2, '#2b3f38', OUT), (153.4, 43.4, '#cbb779', OUT), (187.6, 44.4, '#cfc6ab', WEST)): R.thing('container', *P(s, l), yaw, [12.2], c=c)
    for s, l, w, d, h, c, t in ((150.8, 46, 1.8, 3.6, 1.2, '#7a6a55', 0), (150.8, 41, 1.6, 3, 1, BLUE, 0), (156, 47, 1.8, 4, 1.1, '#8c7c63', 0), (118, 48.6, 2.4, 5, 1.1, '#17181a', .2), (122.6, 47.6, 2.4, 4.6, 1.2, '#17181a', 0), (128, 46.8, 3, 6, 1.5, '#17181a', -.1), (134, 47.4, 2.2, 4, .9, '#7a6a55', .1), (139, 47.4, 2.4, 4.4, 1, BLUE, 0), (171, 49.6, 2.4, 5, 1.1, BLUE, 1.6), (177, 48.6, 2.4, 6, 1.2, BLUE, 1.5)): R.thing('tarp', *P(s, l), OUT + t, [w, h, d], c=c)
    # ---- the second wing's west end: bark mulch behind a red curb, a post light, two notices; the pool's red curb, tall black posts on its fence
    R.patch('O', [120.4, -54.6, 118.8, -53.2, 113, -52.8, 107, -47, 113.6, -43.6, 116.4, -44.4, 121.6, -53.4]); R.run('curb', [120.2, -54.9, 118.6, -53.4, 113, -53, 110, -50.4, 107, -47.2], c=RED, h=.15); R.thing('post', 118.6, -52.2, 0, [1.35, .09], c='#1f2125'); R.thing('sign', 116.2, -51.4, .4, [1.9], b=[board(.46, .8, 1.5, '#d9dad5', '#23262a', ['SLOW', 'BLIND', 'CORNER'])]); R.thing('sign', 111, -48.6, .4, [1.2], b=[board(.3, .3, 1, '#b3271f', '#ffffff', [])])
    pool = [107.2, -85.5, 115.2, -77.5, 123.3, -69.5, 118.7, -65, 114.1, -60.4, 105.7, -62.1]; R.run('curb', pool, c=RED, h=.17)
    for x, z in ((109.8, -82.6), (113.6, -78.7), (117.4, -74.9), (121.2, -71.1), (119, -65.7), (115, -61.9), (109, -61.7)): R.thing('post', x, z, 0, [3.9, .08], c='#17191b')
    for x, z in ((111.6, -80.9), (119.4, -73.1)): R.thing('sign', x + .1, z - .1, 2.36, [1.55], b=[board(.32, .46, 1.3, '#e8e8e2', '#b3271f', ['NO', 'PARKING', 'FIRE', 'LANE'])])
    R.prop('hydrant', 122.4, -70.6, 2.3)
def forecourt(R):
    "Before the shingled restaurant, from the panoramas of the lot: Q(u, v) is metres west along the trail from its corner there, and from there toward the lot."
    Q = lambda u, v: (round(125.92 - .8653 * u - .5013 * v, 2), round(-121.64 - .5013 * u + .8653 * v, 2)); row = lambda *q: flat([Q(*w) for w in q]); curb = lambda c, *q: R.run('curb', row(*q), c=c, h=.15)
    R.patch('P', row((-3, 22), (36, 20), (36, 30), (-1, 31))); R.patch('C', row((23, 18.2), (36.2, 18.2), (36.2, 21.4), (20.4, 23.4), (20.4, 21.4)))
    R.rewalk(row((-3.4, 22), (36, 20), (36, 30), (-1, 31)), None); R.patch('B', row((6.6, 22.8), (15, 22), (15.4, 24), (18, 25), (19, 27.4), (9, 30.4), (3.4, 28.4), (5, 24.8))); R.fell(row((-3, 22), (36, 20), (36, 30), (-1, 31)))
    bed = [(6.9, 23.3), (5.4, 23.9), (4.2, 25.3), (2.4, 26.2), (.2, 26.3), (-1.8, 25.4), (-3, 23.6), (-3.2, 22.8)]; R.patch('O', row(*bed)); curb(RED, *bed[:-1])
    side = [(15.2, 21.8), (15.4, 23.7), (17.8, 24.7), (20.2, 23.6), (20.4, 21.8)]; R.patch('O', row(*side)); curb(GOLD, *side[1:-1])
    R.thing('ballshrub', *Q(1.9, 24.3), 0, [2.1], c='#8a8a3a'); R.thing('powerbox', *Q(.9, 23.7), 2.6, [.45, .55, .3], c='#8d9290'); R.thing('manhole', *Q(4.2, 24.2), 0, [.45], c='#2f7a55'); R.thing('ballshrub', *Q(19.2, 23), 0, [1.8], c='#7a7a35')
    for u, v, a, h in ((17.9, 23.6, .7, .6), (16.9, 23.5, .6, .55), (16.2, 23.6, .5, .8), (18.6, 23.4, .5, .5)): R.thing('shrub', *Q(u, v), 0, [a, h], c='#5a4632' if h > .7 else '#3a4a2c')
    R.run('bars', row((20.8, 22.9), (23.4, 22.7)), h=1.2, c='#c99b1e'); R.run('bars', row((20.8, 24), (23.4, 23.8)), h=1.2, c='#c99b1e')
