"""The parking lot at the foot of the city pier and the green corner beside it, from 17 Mapillary panoramas of February 2026 (CC BY-SA 4.0, see NOTICE.md); the shape of its islands and stalls set by eye.
Places are map metres. The stalls run in four rows a little turned from north: `row` gives a row's middle line, `NORTH` and `SOUTH` the way a car stands in it."""
import math
from roadside_kit import board
NORTH, SOUTH = -2.93, .21
LOT = (66.5, -187.6, 68.6, -188.25, 70.24, -189.25, 72.78, -192.43, 78.88, -202.66, 81.4, -203.2, 82.6, -204.6, 82.4, -208.8, 85, -210.9, 96.6, -214.6, 106.6, -217, 107.9, -212, 108.2, -209.96, 111.03, -210.4, 117.35, -206.3, 118.4, -196.5, 116.6, -190, 113.2, -185, 111.2, -183.7, 112.7, -177.6, 83, -169.7, 81.5, -175.4, 76, -176, 66, -181.6)
WEST = (86.2, -191.9, 85.6, -194.4, 84.4, -195.8, 82.4, -195.6, 80.6, -193.6, 79, -191, 77.2, -188.4, 75.2, -186.9, 74.2, -185.4, 74.6, -183.6, 76.2, -182.2, 78.6, -181.3, 80.4, -181.5, 81.3, -183, 81.2, -187, 81.3, -189.2, 86.2, -190.7)
APRON = (77.2, -188.4, 75.2, -186.9, 74.2, -185.4, 74.6, -183.6, 76.2, -182.2, 78.6, -181.3, 80.2, -182.3, 78.4, -184.2, 77.5, -186.2)
EAST = (108.3, -196.8, 108.6, -199.5, 109.2, -202, 110.6, -203.2, 112.2, -202.4, 113.2, -200, 113.5, -196.5, 112.6, -192.4, 111, -190.8, 109.2, -191.4, 108.4, -193.4, 108.4, -195.6)
BED = (66.5, -187.9, 68.6, -188.3, 70.2, -189.3, 72.8, -192.4, 78.9, -202.7, 81.4, -203.2, 82.6, -204.6, 82.4, -208.8, 81.2, -210.4, 72.8, -200.4, 67, -190.6)
BOX = (74.6, -177.4, 82, -178, 84.8, -175.2, 84.5, -171.4, 82.4, -169.9, 80.8, -170.4, 79.3, -177.2)
SALAL, RUST, CURB = '#2f3f28', '#43342a', '#75726a'

def lot(R):
    r = R.r; row = lambda x, x0, z0, s: round(z0 - s * (x - x0), 2)
    R.slim((66, -182, 118, -176, 118, -208, 80, -206, 70, -192), 4.6)
    R.strip((60, -186, 80, -170, 118, -177, 119, -200, 106, -218, 80, -214, 62, -199), ('polelamp', 'art', 'cart', 'bikerack', 'plazatable')); R.fell((60, -186, 80, -170, 118, -177, 119, -200, 106, -218.6, 80, -214.5, 62, -199))
    # ---- blacktop with its stalls, islands of dark mulch inside grey curbs, a strip of gravel with green posts between the two middle rows
    A = [82.9, 85.8, 88.9, 92.1, 95, 97.9, 100.7, 103, 104.8, 107.9]; B = [88.7, 91.5, 94.1, 96.9, 99.9, 102.7, 105.6]; C = [81.2, 84.2, 87.2, 90.2, 93.1, 96, 99, 102, 104.9, 108]; D = [84.4, 86.9, 89.7, 92.6, 95.3, 98.1, 100.9, 103.7, 106.6, 109.4, 112]
    a, b, c, d = (lambda x: row(x, 84.4, -207.2, .215)), (lambda x: row(x, 87.3, -194.6, .25)), (lambda x: row(x, 82.7, -186.7, .22)), (lambda x: row(x, 85.7, -172.7, .27))
    cars = [(x, a(x), NORTH, 1) for x in (84.4, 96.5, 99.3)] + [(x, b(x), SOUTH, 1) for x in (90.1, 98.4, 104.1, 107)] + [(x, c(x), NORTH, 1) for x in (82.7, 85.7, 88.7, 91.7, 94.5, 97.5, 103.4, 106.4)]
    R.patch('P', LOT); R.relot(LOT, [(x, f(x), NORTH) for X, f in ((A, a), (B, b), (C, c), (D, d)) for x in X], cars)
    R.patch('O', WEST); R.patch('C', APRON); R.patch('O', EAST); R.patch('O', BED); R.patch('O', BOX); R.patch('D', (111, -190.8, 109.2, -191.4, 108.6, -193, 113, -193.4, 112.6, -192.4)); R.patch('D', (84.9, -190.4, 108.4, -195.6, 108.3, -196.8, 85.8, -191.9, 83.2, -191.4))
    ring = lambda p, *cut: [R.run('curb', p[2 * i:2 * j + 2], c=CURB, h=.15) for i, j in cut]; n = len(WEST) // 2 - 1
    ring(WEST, (0, n)); ring((*EAST, *EAST[:2]), (0, len(EAST) // 2)); R.run('curb', (86.2, -191.9, 108.3, -196.8), c=CURB, h=.15); R.run('curb', (86.2, -190.7, 108.4, -195.6), c=CURB, h=.15); ring(BED, (0, 8)); ring(BOX, (0, 5))
    for x in (87.6, 92, 96.4, 100.8, 105.2): R.thing('chainpost', x, round(-191.3 - .221 * (x - 86.2), 2), .218, [4.5 if x < 105 else 0])
    # ---- a place for wheelchairs beside a ladder of white bars, storm drains, a yellow pad at the ramp to the plaza
    white, blue = dict(s=.1, c='#e4e5e0', h=.02), '#2f62a8'; at = lambda x, z, u, v: (round(x + .978 * u - .21 * v, 2), round(z - .21 * u - .978 * v, 2)); bar = lambda s, col, *q, **k: R.run('paint', [w for p in q for w in p], s=s, c=col, **k)
    for i in range(6): bar(.5, '#dcddd8', at(103.9, -211.9, -.8, -2.6 + i * 1.02), at(103.9, -211.9, .8, -2.6 + i * 1.02))
    m = (106.4, -210.6); bar(1.5, '#d9dad5', at(*m, -.75, 0), at(*m, .75, 0)); bar(1.34, blue, at(*m, -.67, 0), at(*m, .67, 0), h=.016); bar(.1, '#e4e5e0', *[at(*m, -.05 + .33 * math.cos(q / 7 * 5.2 + .6), -.12 + .33 * math.sin(q / 7 * 5.2 + .6)) for q in range(8)], h=.02); bar(.1, '#e4e5e0', at(*m, -.1, .42), at(*m, -.06, -.05), at(*m, .28, -.08), at(*m, .42, -.4), h=.02)
    R.thing('pebblebin', 107.4, -213.9, .4, c='#4a5661'); R.thing('drain', 114.5, -200.8, .2, [.7]); R.thing('drain', 75.2, -195.6, .5, [.7]); R.run('paint', (108.7, -175.7, 110.8, -176.25), s=1.2, c='#c0982c'); R.thing('sign', 101.6, -217.6, SOUTH, [2], b=[board(.32, .48, 1.75, '#1f4fa0', '#ffffff', ['\u267f'])])
    # ---- on the islands: lamps with two heads and banner arms, the carved sign, a meter box, salal, dogwood, a camellia in flower
    for x, z, y in ((79.4, -190.2, 1.35), (109.5, -197.2, 1.35)): R.prop('lotlamp2', x, z, y); R.thing('lampbars', x, z, y - math.pi, [5.4])
    R.thing('carvedsign', 78.9, -187.5, -1.22, b=[board(1.1, .8, 1.35, '#6b3322', '#d9b05c', ['MARINE', 'LIFE', 'CENTER']), board(1.05, .3, .92, '#6b3322', '#e3ddcd', ['Public Welcome'])]); R.thing('steelbox', 83.7, -191.4, .22, [.5, 1.65, .32], c='#a3a8a6')
    for x, z, q, h, col in ((78.5, -188.7, .9, .95, SALAL), (79.7, -189.4, .8, .9, SALAL), (80.6, -191.4, .8, .8, SALAL), (81.4, -192.9, .8, .75, SALAL), (80.3, -188.6, .8, .8, SALAL), (78.2, -186.6, .7, .7, SALAL), (79.9, -185.6, .8, .55, RUST), (80.4, -184.2, .7, .5, RUST), (79.3, -184.6, .6, .5, RUST), (80.4, -186.9, .6, .55, RUST), (82, -194.2, .8, .6, '#3f5230'), (83.2, -195, .8, .5, RUST), (84.5, -194.9, .6, .5, '#3f5230'), (82.2, -192.6, .8, .6, RUST),
                            (110.3, -193.9, .7, .65, SALAL), (111.7, -194.4, .7, .6, SALAL), (109.7, -195, .6, .6, RUST), (112.4, -196, .6, .5, SALAL), (109.5, -199, .6, .5, RUST), (111.6, -198.6, .7, .65, '#3f5230'), (110.4, -200.6, .6, .5, '#3f5230'), (111.8, -200.4, .4, .35, '#3f5230')): R.thing('shrub', x, z, 0, [q, h], c=col)
    for x, z, h in ((84.6, -193.5, 1.25), (83.6, -193.9, 1.35), (82.9, -193.4, 1.1), (110.5, -195.3, 1.1), (111.6, -195.6, .95), (110.8, -199.4, .9), (109.9, -200, .8)): R.thing('redtwig', x, z, 0, [h])
    R.thing('rhodo', 110.7, -196.9, 0, [1, 2.2], c='#e9e4d8')
    # ---- the bed along the walk: three old maples, evergreen shrubs, the city's boxes, a white post; two young pines in openings of the walk, a dark one on the bank
    for x, z, h, w in ((69.4, -191.7, 9.4, 4.2), (72.8, -197.2, 9, 3.8), (76.8, -204, 8.6, 3.8)): R.tree(x, z, h, 0, w)
    for x, z, q, h, col in ((68.2, -190.1, .6, .4, '#5b7a35'), (67.7, -189, .5, .35, '#5b7a35'), (70.8, -193, .7, .6, SALAL), (71.4, -195.6, .8, .8, SALAL), (74.2, -198.4, .8, .7, SALAL), (74.3, -200.6, .8, .7, SALAL), (76, -201.6, .7, .55, RUST), (78.4, -204.4, .8, .7, SALAL), (79.4, -206.4, .9, .8, SALAL), (81, -205.6, 1.2, 1.7, '#38502c'), (81, -208.4, .7, .6, SALAL), (72.4, -193.4, .7, .4, RUST)): R.thing('shrub', x, z, 0, [q, h], c=col)
    R.thing('steelbox', 70.3, -194.1, 1.1, [.6, 1.5, .3], c='#a3a8a6'); R.thing('post', 73.4, -195.6, 0, [1.1, .06], c='#d5d6d2')
    R.patch('C', (64.2, -192.3, 70.2, -202.2, 79.2, -213.2, 95.9, -218, 104.4, -219.8, 104.9, -216.9, 96.7, -214.9, 81.2, -210.4, 72.8, -200.5, 67, -190.7)); W = ((86.8, -213.9), (95.9, -216.4))
    for x, z in W: R.patch('O', (x - .75, z - .75, x + .75, z - .75, x + .75, z + .75, x - .75, z + .75)); R.tree(x, z, 2.7, 5, .9)
    R.tree(102, -222.4, 6.4, 5, 2.6); R.tree(107, -221.8, 2.8, 5, .8); R.tree(109.8, -222.8, 2.6, 5, .8)
    # ---- the lawn at the corner: two bells on tall timbers with a stone at the foot of each, a planter of old beams, a black railing over the creek, three flags, the big green switch box
    for x, z, c, sx, sz in ((66.4, -199.4, '#7d4a26', 67.4, -199.7), (70, -203.9, '#777469', 71, -204.4)): R.thing('bellpost', x, z, -.43, [4.3], c=c); R.thing('slab', sx, sz, .9, [.75, .3, .45], c='#8f8d84')
    P = (58.9, -201.7, 64.6, -198.9, 66, -201.3, 59, -204.8); R.patch('O', P); R.run('strip', (*P, *P[:2]), s=.24, h=.34, c='#57504a'); R.run('navy', (66.4, -201.8, 71.2, -207.2, 73.8, -209.8), c='#2a2927', h=1.15)
    for i, (x, z) in enumerate(((57.6, -197.1), (58.9, -197.8), (60.5, -198.5))): R.thing('flagstaff', x, z, 0, [7.4 + .3 * i]); R.thing('cloth', x, z, -.5, [7.3 + .3 * i, i])
    R.patch('C', (62.5, -194.3, 64.9, -192.9, 65.6, -194.1, 63.2, -195.5)); R.thing('steelbox', 64.1, -194.2, .53, [2.1, 1.05, 1], c='#46524a'); R.thing('steelbox', 62.3, -195.3, .53, [.35, .6, .3], c='#8fa394')
    # ---- the plaza side: mulch under the round tree, the long green rack, three blue lockers, a navy hoop, the concrete walk past the marine life center's corner
    for x, z, q, h in ((80, -176.4, .8, .6), (81.6, -176.6, .9, .7), (83.2, -175.4, .8, .65), (83.6, -173.4, .8, .6), (83.4, -171.6, .7, .6), (82, -171.2, .7, .55), (80.4, -174.8, .6, .5)): R.thing('shrub', x, z, 0, [q, h], c=SALAL)
    R.thing('greenrack', 78.7, -174, -.3); [R.thing('bikelocker', round(75 + .51 * i, 2), round(-172.6 - .82 * i, 2), 2.58, [1 if i else 0]) for i in range(3)]; R.thing('navyhoop', 95.2, -171.6, .25)
    R.patch('C', (117.6, -196, 118.6, -203, 120.6, -205.4, 124, -202.6, 130.5, -198.3, 133, -196.6, 131, -194, 125.4, -196.2))
