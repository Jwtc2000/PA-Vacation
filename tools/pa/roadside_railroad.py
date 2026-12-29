"""Railroad Avenue's harbour side by the ferry terminal, from 266 Mapillary photos: bicycle photos of April 2026 and round views of February 2026 (CC BY-SA 4.0, see NOTICE.md). What each thing is and looks like comes from the photos; where it stands is a map place (x east, z south) worked out from two or more of them and checked by eye.
`avenue` is the sidewalk with its planters, lamps and trees and the corner by the brick station; `terminal` the lots, lanes, fences and yellow posts of the ferry. Names of businesses, the sculptures' titles and house numbers are left out."""
import math
from roadside_kit import board
SEA, TOWN = 2.601, -.541                                                                                                   # the headings that face the water and the town, square to the avenue
T, N = (.857, .515), (.515, -.857)                                                                                         # along the avenue, and from it toward the water
CURB = ((-57.4, -263.6), (-54.7, -261.3), (-21, -240), (-19.2, -239))                                                      # the west sidewalk's curb: red, then green, then red where it slopes down to the way in (colours in tools/regions/pa-kerbs.json)
YEL = '#b8922a'; WORN = '#8d7b45'                                                                                                  # the ferry lanes' paint is worn thin
off = lambda p, d: (round(p[0] + N[0] * d, 2), round(p[1] + N[1] * d, 2)); flat = lambda *q: [v for p in q for v in p]
def step(p, u, d=0): return round(p[0] + T[0] * u + N[0] * d, 2), round(p[1] + T[1] * u + N[1] * d, 2)

def avenue(R):
    around = (-64, -272, -57, -258, -20, -235, 10, -217, 48, -192, 52, -204, 40, -222, 26, -232, 20, -222, 3, -231.5, -4, -246, -12, -245, -30, -254, -56, -270)
    R.strip(around, ('art', 'bench', 'bikerack', 'signpost', 'padbox3', 'cabinet')); R.fell(around); R.mown((18, -216, 27, -209, 48, -193, 56, -200, 50, -211, 40, -219, 33, -226, 28, -233, 19, -224)); R.strip((-6, -258, -6, -252, -3, -252, -3, -258), ('pole',)); R.unpath((-57.6, -267, -57.6, -260, -20, -236, -17, -243), ('cyc', 'foo')); R.unpath((-11.5, -238, -10, -231, 8, -219, 47, -193, 50, -201, 14, -226, -4, -236), ('cyc', 'foo'))
    for x, z in ((-38.4, -252.23), (-19.3, -240.19), (3.46, -226.11)): R.strip((x - 1, z - 1, x + 1, z - 1, x + 1, z + 1, x - 1, z + 1), ('lamp',)); R.prop('swanlamp', x, z, SEA)
    # ---- the sidewalk: old concrete from the curb to the lots behind, pale new panels round the young trees, each tree in a square of bare soil
    west = [*(off(p, -1.1) for p in CURB), off(CURB[3], 4.3), off(CURB[1], 4.3), (-55.2, -266.4), (-57.6, -264.8)]; R.patch('C', flat(*west)); R.patch('C', (-11.2, -231.6, 7, -220, 25.6, -208.9, 26.6, -212.6, 24.6, -214.6, 20.4, -217.6, 18.6, -221.6, 3.2, -231, -3, -234.6, -9.4, -236.8))
    R.patch('C', (26, -210, 28.2, -209.4, 30.7, -205.3, 38, -200.9, 45, -196.8, 48.6, -199.6, 47.4, -204, 30, -214.4, 26.6, -212.6)); R.run('curb', (25.6, -210.9, 27.3, -210.2), c='#c79f2b', h=.15); BULB = (27.3, -210.2, 28.2, -209.4, 29.7, -206.5, 30.7, -205.3, 37.9, -201, 45, -196.8); R.run('curb', BULB, c='#8f3130', h=.15); R.run('paved', (31, -206.4, 45.6, -197.9), s=2.9); R.patch('A', (17.2, -222.4, 20.3, -221.4, 22.6, -224.2, 25.4, -227.6, 27.4, -231, 21, -233.4, 15.4, -230.4)); R.tree(23.6, -228.2, 4.4, 0, 1.6); R.patch('C', (-9.4, -236.8, -3, -234.6, 3.2, -231, 9.6, -242.4, 16.6, -246.6, 13.6, -250.8, -3.4, -259.6, -6.6, -249))
    BIG, YOUNG = ((-50.6, -260.4, 8.6, 2.9), (-39.8, -256.4, 7.2, 2.5), (-32.1, -248.5, 6, 2.2), (26.9, -212.9, 6.8, 2.7)), ((-21, -244.2, 8.4, 1), (-1.2, -228.9, 8.2, 1), (32.1, -205, 6.6, 1), (39.6, -203.8, 6.2, 1))
    for x, z, h, w in (*BIG, *YOUNG): R.tree(x, z, h, 0 if w > 1 else 4, w)
    R.pits([(x, z, .8) for x, z, *_ in (*BIG, *YOUNG)])
    R.stroll((-56.4, -264.7), (-12, -237.2), 1.4, [(-53.6, -261.6), (-51.3, -259.3), (-44.1, -256.1), (-37.9, -252.9), (-34.9, -250.0), (-32.6, -247.7), (-26.4, -244.8), (-19.3, -241.0)]); R.stroll((23.8, -214.9), (54.6, -195.9), 1.4, [(25.6, -214.9), (27.7, -214.1), (30.3, -212.1), (35.1, -208.4), (40.4, -205.1), (44.2, -202.2)])
    for x, z, *_ in YOUNG[:2]:
        for u, d, l, w in ((-1.55, 0, 1.5, 4.4), (1.55, 0, 1.5, 4.4), (0, 1.55, 1.5, 1.4), (0, -1.5, 1.4, 1.4)): a = step((x, z), u, d - l * 0 - w / 2); b = step((x, z), u, d + w / 2); R.run('paint', flat(a, b), s=l, c='#75756f', h=.012)
    for x, z, *_ in (*BIG, *YOUNG): R.thing('squarepost', x, z, TOWN, [.022, .72], c='#2c261e')
    # ---- planters with faded heather, two with a white bench in front; a block with a sea animal at rest; a rack for bicycles
    for a, b, bench in (((-52.2, -265.3), (-50, -263.9), 0), ((-46, -259.2), (-43.6, -257.8), 1), ((-37, -254.5), (-34.6, -253.1), 0), ((-26.8, -248.6), (-24.4, -247.2), 1)): m = off(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), .5); R.thing('heatherbox', *m, TOWN, [2.9, 1, .75, bench])
    R.thing('sealstone', -42.1, -257.6, TOWN); R.thing('paintboard', -25.5, -248.2, TOWN, y=5.35); R.thing('longhoop', -28.7, -249.7, TOWN, [1.4])
    R.thing('sign', -38.35, -252.05, TOWN, [0], b=[board(.62, .95, 2.75, '#cfd1cc', '#1d1f20', ['FERRY', 'VEHICLE', 'FARE', 'LANE', 'ONLY'], 1)])
    R.thing('sign', 3.4, -225.95, TOWN + math.pi / 2, [0], b=[board(.62, .95, 2.75, '#cfd1cc', '#1d1f20', ['FERRY', 'VEHICLE', 'FARE', 'LANE', 'ONLY'], 1)])
    # ---- the tall pole by the crossing, the power company's cabinets behind it, and the yellow posts, cones and boards round them
    R.thing('poleboxes', -55.89, -262.87, TOWN); R.thing('switchbox', -57.4, -269.05, .42 + math.pi, [2.1, 1.95, 1.6]); R.thing('meterbank', -60.3, -267.3, TOWN); R.thing('steelbox', -60.3, -269.3, TOWN, [.8, .75, .6], c='#33473a')
    for x, z in ((-61.2, -268.5), (-60.6, -271), (-58.8, -267), (-55.2, -267.6), (-57.3, -278.2), (-78, -290), (-78.9, -291.6)): R.thing('yellowpost', x, z, TOWN, [1.15])
    for x, z in ((-57.8, -272.4), (-55.6, -271.9), (-58.4, -281), (-53.6, -290), (-83.4, -289.6), (-82.3, -290.2), (-14.3, -242.2), (-10.5, -239.5)): R.thing('cone', x, z, x)
    R.thing('aframe', -56.4, -271.3, TOWN + .5, c='#d2d3cd'); R.thing('aframe', -59.9, -282.5, TOWN + .3, c='#d2d3cd'); R.thing('aframe', -60, -272.7, TOWN - .4, c='#c9a52f'); R.thing('cone', -59.6, -271.6, 1)
    # ---- the way in to the lots: a dark and a yellow post with a chain, a rail with wire mesh along the wharf's walk
    R.thing('chainpost', -18, -244.6, -.59, [6.5]); R.thing('squarepost', -12.5, -240.9, TOWN, [1.15, .05]); R.thing('chainpost', -8.6, -238.4, -.59)
    R.unfenced((-13, -238, -7, -237, -2, -250, 1, -268, -6, -268, -12, -246)); R.run('link', (-7.8, -238.8, -9.6, -245, -5.2, -257.4, -2.6, -263.4), h=1.1); R.run('strip', (-8.6, -239.6, -9.9, -245, -5.6, -257.4), s=.5, h=.3, c='#6f6d64')
    # ---- the forecourt of the wharf: a black container, the white booth, tubs of round shrubs, boards, the mast, a trailer of driftwood, tables
    R.thing('container', -5.5, -240.5, -.27, [6.1, 2.6], c='#1f2629'); R.thing('booth', -.9, -240.4, -.27)
    for x, z in ((-4.9, -235.4), (-2.9, -234.6), (0, -230.9), (1, -230.4), (1.9, -229.75), (.9, -246), (3.1, -247)): R.thing('balltub', x, z, x)
    R.thing('easel', -3.9, -234.4, TOWN + .3); R.thing('easel', -1.2, -230.9, TOWN - .3); R.thing('yardmast', 1.7, -233.4, -.3, [17]); R.thing('woodcart', 1.9, -243.6, -.35)
    for x, z in ((5.4, -243.6), (7.5, -244.8), (-3.4, -245.6)): R.thing('stonetable', x, z, x)
    for x, z in ((10.6, -248.2), (15.4, -247.5)): R.thing('panel', x, z, TOWN)
    # ---- the corner east of the brick station: the carved stump, a log, shore pines in red-brown bark with stacked stones, a planter on two levels
    R.patch('O', (20.4, -221.4, 21.6, -218.4, 24.4, -217.6, 30, -214.4, 37, -210.2, 44.6, -205.4, 45.6, -207.4, 44.6, -212.4, 40.4, -217.4, 31, -223, 28.4, -228.4, 25.8, -227.2)); R.thing('carvedstump', 20.6, -218.9, TOWN - .2); R.thing('barrel', 22.4, -218.2, 0, [.36, .5])
    R.run('split', (22, -221.9, 28, -230.2), h=.3); R.log(24.6, -225.6, .62, 1.6)
    for x, z, h, w in ((28.5, -217.4, 5.6, 2.3), (32.7, -217.6, 4.3, 1.9), (36.8, -215.4, 9.2, 3.6), (38.8, -211.2, 5, 1.9), (43.2, -207.4, 3.2, 1.5)): R.tree(x, z, h, 5, w)
    for x, z, r, h in ((22.6, -223.8, .5, .6),): R.thing('shrub', x, z, x, [r, h], c='#3a4f29')
    R.mown((24.8, -223, 27.8, -223, 28, -220, 25.2, -219.6), 1.6); R.mown((25.6, -227.6, 29, -228, 29.2, -223.6, 25.8, -223.4), 2); R.mown((37, -211.6, 40.4, -211.4, 40.4, -208.8, 37, -208.8), 1.3); R.mown((41.2, -209.6, 43.4, -209.6, 43.4, -207.4, 41.2, -207.4), 1)
    for x, z, s in ((31, -216.6, 1.3), (28.6, -214.9, .8), (30, -215.9, 1.1), (31.9, -214.8, .7), (33.9, -218.8, 1.2), (41.4, -210.8, .8)): R.rock(x, z, s)
    for x, z, n in ((32.4, -210.9, 6), (33.9, -211.4, 8), (36.6, -211.6, 7)): R.thing('cairn', x, z, x, [n])
    R.thing('longhoop', 29.4, -211.3, TOWN, [1.2]); R.thing('heatherbox', 30.85, -207.3, -1.116, [3.8, 2, .55, 0, 1, .35]); R.thing('sign', 24.7, -211.5, TOWN + .9, [3.6], b=[board(.55, .44, 2.75, '#8fb0bd', '#2c6a84', ['P', 'PARKING'], 1), board(.3, .22, 2.4, '#2f7d4f', '#dfe6dc', ['VISITOR', 'PARKING']), board(.3, .22, 2.17, '#d4d8d2', '#3a6b4c', ['15 MIN', 'LIMIT'])])
    # the street lamp's dark blue foot and boxes with the speed limit on it; a small plaque, a white garden swan, the boards at the lot's way in and a dark box behind them
    R.thing('poleboxes', 28.8, -210.6, TOWN + math.pi); R.thing('sign', 29, -210.5, TOWN + math.pi / 2, [0], b=[board(.61, .76, 2.5, '#dcdedb', '#1d1f20', ['SPEED', 'LIMIT', '20'], 1)]); R.thing('sign', 22.3, -219, 1, [1.15], b=[board(.42, .4, .95, '#8d918f', '#5d615f', ['', ''], 1)]); R.thing('swan', 29.4, -219.4, .4)
    R.thing('sign', 43.1, -216.2, TOWN - 1.1, [2.6], b=[board(1.25, .27, 2.3 - .32 * i, '#23282c', '#d7dad6', [t]) for i, t in enumerate(('PARKING', 'SHOPS', 'FOOD', 'BOATS', 'TOURS'))]); R.thing('sign', 42.6, -215.4, TOWN - 1.1, [2.7], b=[board(.32, 1.4, 1.15, '#d9d9d3', '#a5343c', ['W', 'H', 'A', 'R', 'F'])]); R.thing('steelbox', 42.4, -219.8, -.35, [1.7, 1.5, 1], c='#24292c'); R.prop('lotlamp2', 40.8, -216.2, .5)
    R.prop('stop', 45.8, -206.3, .5, 12); R.thing('aframe', 44, -201.5, TOWN, c='#d2d3cd'); R.thing('aframe', 45.6, -203, TOWN - .5, c='#5f4a86'); R.thing('barrel', 56.5, -197.5, 0, [.38, .55])

def terminal(R):
    LOT = (-111.6, -302.4, -110.6, -300.6, -85.2, -284.6, -82.2, -279.4, -66.2, -269, -57.8, -263.8, -55.5, -267.4, -52.5, -265.2, -17, -242.8, -11, -239.4, -8.6, -239.6, -9.9, -245, -5.6, -257.4, -2.8, -263.4, -3, -267.4, -13.4, -274, -21.8, -279.7, -31, -285.9, -38.3, -290.6, -45.6, -297.6, -39.6, -303.4, -36.6, -306.6, -31.4, -309, -27, -313.2, -24.6, -317, -60, -317, -69, -312, -84, -300, -86, -286.4)
    R.patch('A', LOT); R.fell(LOT); R.strip((-50, -300, -20, -290, -2, -262, -40, -270), ('pole', 'arclamp', 'arclamp2', 'signpost', 'streetlamp')); R.strip((-29, -317, -25, -317, -25, -314, -29, -314), ('pole',))
    for x, z, y in ((-90.5, -333.4, .5), (-77.5, -354.9, .5), (-61.3, -332.5, -1), (-29.3, -314.4, .3), (-8.1, -350.3, .4), (-48.95, -336.4, -1)): R.prop('lotlamp2', x, z, y)
    # ---- painted lines: the ferry's waiting lanes on both sides of the ticket building, the stalls before it, a box nobody may park in
    line = lambda *q, s=.12, c=YEL: R.run('paint', flat(*q), s=s, c=c, h=.014)
    line((-44.5, -296.6), (-48.8, -291.8), (-9.6, -267.5)); line((-43, -288.2), (-40.6, -291.8))
    for a, x in (((-44.6, -285.6), -11), ((-46, -282.9), -11.5), ((-47.5, -280.1), -12), ((-49.6, -277.8), -12.5), ((-51, -275.2), -13), ((-52.7, -272.6), -13.8), ((-54.2, -269.6), -14.5)): line(a, (x, round(a[1] + .622 * (x - a[0]), 2)), s=.09, c=WORN)
    for c, z0 in ((-34.3, -306), (-38, -299.4), (-41.5, -296.8), (-45.2, -298.8), (-48.9, -300.8), (-52.7, -302.6), (-56.4, -304.6), (-60, -306.4)): line((round(c - .64 * (z0 + 310), 2), z0), (round(c - .64 * (-352 + 310), 2), -352))
    line((-68.6, -313.2), (-66.8, -305.2), (-61, -301.6)); line((-94, -319), (-88.4, -328.4)); line((-86, -315), (-75.4, -332)); line((-82.6, -311.6), (-71.8, -329))
    for i in range(5): line((-77.2 + 1.48 * i, -313.8 - 2.3 * i), (-73 + 1.45 * i, -311.5 - 2.3 * i))
    for a, b in (((-76.7, -289.5), (-79.3, -285)), ((-74.5, -288), (-76.9, -283.7)), ((-68, -284), (-70.2, -279.5)), ((-65.3, -282.4), (-67.9, -278))): line(a, b)
    # ---- the way for wheels crosses the lots' mouth on plain asphalt between white bars; a white box before it, asphalt up to the concrete apron of the canopies
    R.patch('A', (-112.6, -303.6, -111.2, -299.8, -93, -288.8, -89, -285, -89.6, -283.4, -92.8, -277.6, -60, -260.6, -57.4, -263.8, -66, -269.4, -82.2, -279.6, -85.6, -285.6)); R.unpath((-89.4, -284.4, -87, -278, -57.4, -260.6, -57.4, -267, -82, -283), ('cyc', 'foo'))
    for i in range(29): m = (-82.3 + 24.6 * i / 28, -279.7 + 15.6 * i / 28); R.run('paint', flat(off(m, -1.05), off(m, 1.05)), s=.46, c='#d9d8d0', h=.014)
    for q in (((-88.6, -285), (-81.9, -281)), ((-90, -282.6), (-83.4, -278.7)), ((-83.4, -278.7), (-81.9, -281))): line(*q, s=.14, c='#d9d8d0')
    R.run('curb', (-77.3, -289.1, -74.7, -287.6), c='#c79f2b', h=.15); R.run('curb', (-70.7, -285.2, -65.6, -282.2), c='#c79f2b', h=.15)
    X = ((-72.3, -286.4), (-70, -285), (-72.4, -281.2), (-74.7, -282.6)); line(*X, X[0]); line(X[0], X[2]); line(X[1], X[3])
    # ---- the pier's west side: a pale concrete parapet over dark arches, a black fence two metres inside it with a round mirror, lamps on the parapet; dark broken stone below
    WEST = (-111.1, -305.6, -98.2, -326.4, -84.6, -348.8, -80.6, -355.6); R.unfenced((-62, -355, -50, -355, -50, -366, -62, -366)); R.run('arcade', WEST, y=[4.5] * 4); R.run('strip', (-109.51, -304.63, -96.61, -325.43, -83.01, -347.83, -79.01, -354.63), y=[4.52] * 4, s=3.6, h=.3, c='#4b4c4e'); R.run('spear', (-109.3, -304.2, -96.3, -325.2, -82.6, -347.8, -78.9, -355.6), h=1.7, y=[4.52] * 4); R.run('spear', (-78.9, -355.6, -46.97, -362.37, -36.38, -376.5, -33.49, -379.36, -29.11, -384), h=1.7)
    R.thing('sign', -105.2, -307.8, 2.17, [0], b=[dict(board(.55, .55, 1.35, '#d4d5d0', '#d4d5d0', [], 1), f='round')]); R.patch('A', (-111.4, -304.9, -110, -307, -83.8, -350.6, -79.6, -354.6, -76, -350, -104, -306, -108, -301.6)); R.patch('Z', (-111.7, -306.9, -109.8, -309.4, -112, -313, -127, -322, -128.4, -317.8))
    # ---- short white dashes between the avenue's lanes, orange studs along its middle, arrows
    for i in range(30): a = (-90.6 + 2.4 * i, -275.4 + 1.44 * i); line(a, (a[0] + .7, a[1] + .42), s=.14, c='#d9d8d0')
    for i in range(26): a = (-88 + 4.6 * i, -271.4 + 2.76 * i); line(a, (a[0] + .13, a[1] + .08), s=.1, c='#c27a2a')
    R.mark('M', -22.6, -234.9, -2.11, 0); R.mark('S', 21.8, -208.8, -2.11, 0); R.mark('S', 19.2, -206, 1.03, 0)
    # ---- the edge of the water: black timbers on blocks and a low fence of wire mesh, broken concrete and stones below
    EDGE = (-44.4, -297.4, -38.6, -290, -31, -285, -21.8, -278.9, -13.4, -273.2, -3.6, -267, -3, -263.4); R.run('bull', EDGE); R.run('link', [v for x, z in zip(EDGE[::2], EDGE[1::2]) for v in off((x, z), .45)], h=1.15); R.run('wall', [v for x, z in zip(EDGE[:12:2], EDGE[1:12:2]) for v in off((x, z), .9)], h=.05, c='#5d5a50')
    WALL = (-44.4, -297.6, -40.6, -303.8, -31, -309.2, -26.2, -316.8); R.run('bull', WALL); R.run('wall', [v for x, z in zip(WALL[::2], WALL[1::2]) for v in (x + .5, z + .3)], h=.05, c='#5d5a50'); R.patch('A', (-27, -357, -14.5, -371, -3, -369, 2, -360, -6, -349, -19, -350)); R.patch('Z', (-45, -297.8, -40.8, -303.8, -31, -309.4, -26.4, -317, -28, -318.6, -7.8, -350.6, -2.4, -360.5, .6, -359, 7, -357, -4, -330, -9, -318, -8, -300, -8, -276, -13.4, -273.4, -21.8, -279.1, -31, -285.2, -38.6, -290.2))
    for i in range(190): u = R.r.random(); w = R.r.random(); x, z = -25.4 + 26.6 * u + 6 * w * .857, -318.4 - 40 * u + 6 * w * .515; R.rock(round(x, 2), round(z, 2), .7 + 1.1 * R.r.random())                       # the bank of broken stone beside the lanes
    R.relot((-46, -298, -56, -284, -10, -256, -2, -266, -40, -293), [], [(-33.8, -284.6, -.62, 1, 'pickup', 5), (-37.4, -287.2, -.6, 1, 'pickup', 4)]); R.relot((-85, -307, -80, -307, -80, -302, -85, -302), [], [(-82.6, -304.5, 2.6, 1, 'sedan', 2)]); R.slim((-116, -290, -88, -286, -50, -282, -30, -303, 4, -352, 4, -372, -30, -372, -84, -360), 2.6)
    # ---- the lanes where cars leave the ferry: a black fence with a gate, the gray trailer, six groups of yellow posts, a shed by the inner fence
    R.run('spear', (-91.5, -291.8, -85.8, -289, -82.6, -293.4), h=1.85); R.run('wall', (-91.4, -291.9, -85.8, -289.15, -82.7, -293.4), h=1.6, c='#16191a'); R.thing('sign', -91.15, -291.5, TOWN, [0], b=[board(.6, .42, 1.35, '#c4c6c0', '#4a4d4c', ['', ''], 1)]); R.thing('sign', -82.75, -293, -.67 + .1 + math.pi / 2, [0], b=[board(.55, .5, 1.35, '#c4c6c0', '#4a4d4c', ['', ''], 1)])
    R.thing('bluetrailer', -80.4, -295.1, -.548, [16.6]); R.thing('yellowpost', -79.6, -293.6, 0, [1.25]); R.thing('slopeshed', -80.6, -306, -.95, [4.6, 2.4, 2.6])
    for x, z, tall in ((-99.4, -316.9, 0), (-96, -314.9, 0), (-89, -310.7, 1), (-84.8, -308, 1), (-87.8, -325.6, 0), (-83.7, -323.6, 0)): R.thing('lanegate', x, z, -.548, [tall])
    R.run('wall', (-60, -326.3, -56.4, -332.4), h=1.9, c='#16191a')
    R.thing('slopeshed', -64.6, -326.4, TOWN, [3.8, 2.4, 2.8])
