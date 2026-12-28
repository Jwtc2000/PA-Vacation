"""The esplanade from West End Park to the ferry dock and the street beside it, measured from Mapillary photos of April 2026 and panoramas of February 2026 (CC BY-SA 4.0, see NOTICE.md).
What each thing is comes from the photos; where it stands is a map place (x east, z south) set by eye, or `P(u, d)`: u metres along the street from the west end of the first lookout, d metres toward the water.
The harbour side repeats every 18.21 m: a glass alcove with a bench, then steps down to the lower walk, whose edge widens into a lookout. Words on business signs are left out."""
import math
from roadside_kit import board, Line
T, N, BAY, SEA, TOWN = (.8502, .5264), (.5264, -.8502), 18.21, 2.587, -.555                                                 # along the street, toward the water, one bay, and the headings that face the water and the town
UP, LOW, EDGE = 4.72, 4.33, 4.36
def P(u, d): return round(-204.69 + T[0] * u + N[0] * d, 2), round(-359.59 + T[1] * u + N[1] * d, 2)
def Z(x, d): return round(-359.59 + (T[1] * (x + 204.69) - d) / .8502, 2)                                                     # the z of a place given by its x and its distance to the water side
def pts(*q): return [v for u, d in q for v in P(u, d)]
WATER = (-111.37, -306.77, -128, -317, -137.73, -322.98, -137.78, -326.04, -142.86, -326.33, -152.83, -332.18, -152.74, -335.69, -158.36, -335.72, -168.5, -342.23, -168.43, -345.48, -174.24, -345.58, -184.06, -351.56, -183.98, -355.01,
         -189.72, -354.97, -199.74, -361.48, -199.79, -364.87, -210.63, -365.18, -222.86, -373, -228.34, -373.43)
ISLES = ((-204, -201.2), (-188.2, -185.3), (-172.9, -170.1), (-157.2, -154.4), (-141.7, -138.9))                              # planted islands between the parking places, by x
PLUMS = ((-202.6, -349.8), (-186.8, -340.2), (-171.2, -331), (-155.6, -321.2), (-140.2, -311.4))
STREET = ((-237.5, -343.5), (-243, -334.5), (-250.5, -321.5), (-221, -347.6), (-210.4, -341.3), (-200.4, -334.2), (-189.4, -327.4), (-179, -321.6), (-148, -303.2), (-127.6, -290.6), (-113.7, -281.7), (-256.6, -311.5), (-259.7, -329.5))
CARS = '#8d9093 #26282b #6f1f22 #d9dad6 #3b4a5c #52565a #b7b9b6 #1f3a33'.split()

def height(u): return LOW + max(0, u - 88) * .0135 + (max(0, -12 - u) * .026)

def dock(R, L):
    A, B = -262, -106
    # ---- what the map guessed here goes: its walls, stairs, lanterns, benches, trees; the street gets as narrow as it is
    R.nofence(L, -230, -111, 14); R.unstep(L, -205, -128, 12)
    R.clear(L, ('lamp', 'disclamp'), -262, -112, 9, -14); R.clear(L, ('bench', 'bin', 'bikerack', 'cart'), -258, -112, 9, -9); R.clear(L, ('polelamp',), -249, -247, 12); R.clear(L, ('disclamp',), -255, -250, 12)
    R.clear(L, ('streetlamp',), -165, -163, 14); R.clear(L, ('streetlamp',), -231, -230, 25); R.clear(L, ('hydrant',), -209, -208, 14); R.clear(L, ('signpost',), -251, -250, 12)
    R.swap(L, -252, -119, 14, 'streetlamp', 'armlamp'); R.swap(L, -245, -150, 45, 'lamp', 'hooklamp')
    R.narrow(-234, -119, 7.8); R.only(L, [(-232, -112)], -14, 26); R.only(L, [(-262, -232)], -10, 48)
    # ---- the harbour side, bay by bay
    R.patch('C', pts((-21.5, -6.3), (105, -6.3), (106.5, 4.05), (76, 3.95), (58, 3.85), (40, 4.1), (22, 3.9), (3.3, 4.05), (-8, 1.5), (-22.5, 1.7), (-26, -1)))
    for k in range(5):
        o = k * BAY; at = lambda u, d: P(o + u, d)
        R.run('glass', pts((o, -2), (o, 0), (o + 5.5, 0), (o + 5.5, -2)), y=[UP] * 4)
        R.run('strip', pts((o, -1), (o + 5.5, -1)), y=[UP] * 2, s=2.1, h=.5, c='#7d7b74')
        R.prop('slingbench', *at(2.75, -1.05), SEA); R.thing('glowmast', *at(-.32, -.15), 0, y=UP)
        for d, w, y in ((-1.72, .66, UP), (-1.2, .4, 4.58), (-.8, .4, 4.45)): R.run('tread', pts((o + 5.62, d), (o + 18.1, d)), y=[y] * 2, s=w, h=.35)
        for u in (6.7, 10.6, 14.6): R.thing('steprail', *at(u, -1.95), SEA, [.37, 1], y=UP)
        for u in (8.6, 12.5, 16.5): R.thing('glowbollard', *at(u, -2.15), 0, y=UP + .02)
        R.run('paint', pts((o, -2.45), (o + 18.2, -2.45)), s=.35, c='#5f5d57')                                               # a band of darker paving along the head of the steps
        # the lookout: light concrete over the sea wall, its far corner reaches past it
        q = [(x + 15.48 * (k - 1), z + 9.585 * (k - 1)) for x, z in ((-189.75, -354.95), (-189.45, -350.3), (-184.2, -347.2), (-184.1, -351.5), (-184.03, -354.95))]
        cx, cz = q[0]; R.thing('deck', round(cx, 2), round(cz, 2), 0, [round(v, 2) for x, z in q for v in (x - cx, z - cz)], c='#88867e', y=height(o + 14) + .035)
    y = [round(height((WATER[i] + 204.69) * T[0] + (WATER[i + 1] + 359.59) * T[1]) + .03, 2) for i in range(0, len(WATER), 2)]
    R.run('cable', WATER, y=y); R.run('wall', WATER, y=[round(v - 2.32, 2) for v in y], h=2.28, c='#6d6a62')
    edge = [(-8, 1.35), (3.2, 3.85), (15.2, 3.6), (21.8, 3.7), (33.3, 3.8), (40, 3.95), (52, 3.75), (58.5, 3.7), (70.1, 3.95), (76.2, 3.8), (87.6, 3.85), (107, 3.9)]
    R.run('strip', pts(*edge), y=[round(height(u) + .02, 2) for u, _ in edge], s=.62, h=.4, c='#8a8880')
    # ---- the upper walk: diamonds in the paving, dark planters with round pines and flowers, floor plates of steel
    for i in range(15): R.thing('medallion', *P(-20 + i * 7.9, -4.3), SEA, [round(.1 + i * .41 % .85, 2), .42])
    for a, b, d0, d1, seed in ((-21.6, -14.5, -2.4, -.6, 0), (-13.6, -1.9, -2.45, -.4, 1), (90, 105, -2.4, .9, 2)):
        R.run('planter', pts((a, d0), (b, d0), (b, d1), (a, d1), (a, d0)), y=[4.76] * 5, h=.52); R.run('strip', pts((a + .1, (d0 + d1) / 2), (b - .1, (d0 + d1) / 2)), y=[5.14] * 2, s=abs(d1 - d0) - .2, h=.6, c='#43392c')
        n = round((b - a) / 1.5)
        for i in range(n):
            u = a + .9 + i * (b - a - 1.8) / max(1, n - 1); w = (.95, .62, .85, 1, .7)[i % 5]
            if a < 80: R.thing('mugo', *P(u, (d0 + d1) / 2 + (.2 if i % 2 else -.15)), 0, [w, w * 1.05], y=5.12)
            else: R.thing('tulips', *P(u, d0 + .8), round(TOWN, 3), [.75, .65, .42, 34], y=5.13); R.thing('shrub', *P(u + .4, d1 - .7), 0, [.45, .5], c=('#6b7f4e', '#8a5a7a', '#4e6a3c')[i % 3], y=5.12)
        if a < 80:
            for i in range(max(2, n // 2)): R.thing('tulips', *P(a + 1.6 + i * (b - a - 3) / max(1, n // 2 - 1), d0 + .42), round(TOWN, 3), [.7, .2, .22, 10], y=5.13)
    R.run('strip', pts((-22.3, -1.6), (-21.5, -1.6)), y=[5.62] * 2, s=1.9, h=1.1, c='#6f6d66'); R.thing('steelplate', *P(-18.4, -3.3), SEA, [3, 1.05, 1.25, .45], c='#807f77')
    # ---- parking between the islands: concrete stalls that lie north and south, darker bands between them, about three in four taken
    R.patch('C', pts((-21.5, -10.95), (105, -10.95), (105, -6.1), (-21.5, -6.1)))
    R.run('curb', pts((-19, -6.12), (103.5, -6.12)), h=.035, c='#6d6b64'); cars = []
    for i, (a, b) in enumerate(ISLES):
        for s in range(4 if i < 4 else 3):
            x = b + .7 + s * 2.72; R.run('paint', [x, Z(x, -10.8), x, Z(x, -6.4)], s=.34, c='#504e49', h=.034); m = x + 1.36
            if (i * 4 + s) % 9 != 5: cars.append((round(m, 2), Z(m, -8.75), 0 if (i + s) % 3 else 3.14))
        z = [(a, -10.7), (b, -10.7), (b, -6.35), (a, -6.35)]; corner = [v for x, d in z for v in (x, Z(x, d))]; mid = (a + b) / 2
        R.run('curb', [*corner, *corner[:2]], h=.07, c='#77756e'); R.patch('S', [v for x, d in ((a + .5, -10.2), (b - .5, -10.2), (b - .5, -6.8), (a + .5, -6.8)) for v in (x, Z(x, d))])
        R.tree(*PLUMS[i], 4.6, 6, .9)
        for j, d in enumerate((-9.9, -9.3, -8.7, -7, -6.95)): x = mid + (-.45 if j % 2 else .4); R.thing('shrub', round(x, 2), Z(x, d), 0, [.42, .4], c=('#7d8a6c', '#8b9678', '#6c7f55')[j % 3])
        R.thing('tulips', round(mid, 2), Z(mid, -9.6), 0, [.75, .8, .36, 26])
    for x in (-222.6, -219.8, -217, -214.2, -211.4, -208.6):
        R.run('paint', [x, Z(x, -10.8), x, Z(x, -6.4)], s=.34, c='#504e49', h=.034)
        if x not in (-214.2, -208.6): cars.append((round(x + 1.4, 2), Z(x + 1.4, -8.75), 0 if x > -218 else 3.14))
    R.cars(L, -232, -117, -11, 0, cars)
    for x in (-131.9, -128.4): R.thing('sign', x, Z(x, -6), TOWN, [2.2], b=[dict(board(.3, .46, 1.9, '#1f4fa0', '#ffffff', ['\u267f'], 1))])
    for x in (-138.9 + .7 + 3 * 2.72, -127): R.run('paint', [x, Z(x, -10.8), x, Z(x, -6.4)], s=.34, c='#504e49', h=.034)
    # ---- the west end: a small paved square with reeds, round lamps, steel benches and bicycle rings; the trail comes in from the bend
    R.patch('C', (-251.4, -379.6, -244, -380.4, -236, -378.4, -228.6, -373.2, -224.5, -370.6, -222, -366, -231.5, -363.8, -237.4, -362.4, -240.6, -359.4, -243, -355.8, -246.4, -359.4, -249.8, -366.2, -250.4, -372))
    R.patch('S', (-240.3, -378.7, -238, -378.2, -237.9, -374.2, -240.2, -374)); R.patch('S', (-247.4, -379.7, -244.4, -379.3, -244.3, -376.8, -247.3, -376.9))
    for x, z in ((-239.2, -377.6), (-239.6, -376.4), (-238.8, -375.2), (-239.4, -374.6), (-246.6, -378.9), (-245.4, -378.3), (-246.2, -377.5), (-245, -377.4)): R.thing('plume', x, z, 0, [1.5])
    for x, z in ((-239.9, -373.6), (-246.9, -376.4)): R.prop('disclamp', x, z, .5)
    for x, z in ((-237.4, -375.8), (-243.9, -378)): R.prop('slingbench', x, z, 1.35)
    for x, z in ((-234.9, -375.6), (-234, -375), (-233, -374.4)): R.thing('bikering', x, z, 1.05)
    R.thing('slatcan', -231.9, -373.9); R.thing('slatcan', -237.2, -374.1)
    for x, z in ((-244.9, -363.3), (-243.6, -365.1), (-242.4, -366.8), (-241.3, -368.4)): R.thing('darkpost', x, z, .55)
    R.thing('sign', -241, -370.2, 1.1, [3.4], b=[board(.92, .46, 2.3, '#eda91c', '#1d2326', [], 1) | dict(f='arrow'), board(1.1, .2, 3.2, '#1c6b43', '#ffffff', ['RAILROAD AVE']), board(.3, .42, 1.2, '#2c6b46', '#ffffff', [])])
    # the yard round the yellow shop is gravel up to the sidewalk, with old logs and stones; the lane between the shops too
    R.patch('D', (-208.8, -335.8, -212.6, -330, -217, -327.4, -231, -336, -234.9, -338.6, -236.6, -336.6, -238.6, -332.8, -229, -326.4, -216.9, -321.4, -213, -319.8, -204, -326, -201.6, -331))
    R.patch('D', (-233.4, -346, -231.6, -345.6, -213.6, -334.2, -209.6, -335.2, -208.4, -337.2, -222.4, -345.8, -230.6, -350.4))
    R.thing('driftlog', -227, -346.4, .9); R.thing('driftlog', -218.6, -341.6, .3, [1.3]); R.thing('driftlog', -215.6, -339.6, 1.2, [1.1])
    for x, z, r in ((-228.6, -347.6, .35), (-224.6, -345.6, .3), (-220.4, -343, .4), (-217, -340.6, .3), (-229.8, -348, .28)): R.rock(x, z, r)
    for x, z in ((-240.6, -322.6), (-241.2, -321.4), (-240, -318), (-238.4, -316.6)): R.thing('barrel', x, z, 0)
    for x, z, h in ((-242.2, -317.4, 1.5), (-240.8, -315.8, 1.7), (-239.4, -314.6, 1.4), (-242.6, -315.6, 1.2)): R.thing('yucca', x, z, 0, [h])
    R.patch('Z', (-243.8, -318.6, -240.4, -318.4, -236.8, -314.6, -238.4, -312.6, -243, -314.2)); R.thing('powerbox', -240.6, -326.4, -2.13, [1.1, 1, .9], c='#2f4a38'); R.thing('yellowpost', -240.9, -328, 0, [1]); R.thing('easel', -242.4, -323.4, -2.1)
    for x, z, r in ((-233.2, -365.6, .42), (-230.2, -365.8, .42), (-230.6, -364.3, .3), (-231.5, -359.6, .4), (-234.2, -363.1, .4)): R.thing('manhole', x, z, .5, [r])
    R.thing('gauge', -226.6, -372.6, 0, [5.2]); R.thing('gauge', -113, -305.8, 0, [5.2])
    R.patch('C', (-251, -346, -247.6, -352, -244.4, -357, -240.4, -361.4, -235, -363.4, -229, -363, -222.6, -359.6, -218.6, -350, -221.4, -343.4, -226, -346, -229.8, -348, -232.6, -348.4, -234.6, -346.4, -238, -339.6))
    R.patch('B', (-243.5, -356.2, -241.6, -359.6, -238, -361.6, -233.6, -362.2, -229, -362.8, -229, -361.9, -233.4, -361.3, -237.6, -360.7, -240.9, -359, -242.6, -355.8))
    q = [(-243.4, -346.4), (-240.9, -351.4), (-239.2, -353.6), (-237.2, -355.4), (-234.8, -356.6), (-232.2, -357), (-229.6, -356.6), (-226.6, -355.2), (-223.4, -353.2)]
    for i in range(3): q = [q[0], *[v for a, b in zip(q, q[1:]) for v in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))], q[-1]] if i < 2 else q      # the corners of the bend cut round
    R.run('paved', [v for p in q for v in p], s=9.4); R.resurface(-244.6, -233, -369.4, -357.2)
    R.patch('C', (-259, -357.6, -254.5, -360.6, -247.4, -366.6, -244.2, -368, -243.4, -355.4, -246.4, -351.6, -249, -354.4, -250.6, -356, -254.6, -356.6)); R.patch('K', (-256, -352, -252.6, -354.2, -249.6, -353.4, -251.2, -349.6, -254.4, -346.4, -257, -346))
    R.patch('S', (-229.2, -363.2, -228.6, -364.9, -226.5, -364.9, -221.6, -362.2, -221.7, -359.3, -224, -359.9)); R.patch('S', (-220, -359.8, -217.6, -358.6, -215, -356.6, -216.8, -353.5, -219.4, -355.2, -220.4, -357.4))
    for i, (x, z) in enumerate(((-228.3, -363.9), (-227, -363.9), (-225.7, -363.2), (-224.4, -362.4), (-223.2, -361.6), (-222.6, -360.4), (-224.2, -360.8))): R.thing('shrub', x, z, 0, [.75, .85], c=('#3c5230', '#465c36')[i % 2])
    for i, (x, z) in enumerate(((-219.2, -358.4), (-218, -357.6), (-216.6, -356.6), (-218.6, -356.2), (-217.2, -355))): R.thing('shrub', x, z, 0, [.6, .55], c=('#7d8a6c', '#8b9678')[i % 2])
    for p in (((-222.2, -354.9), (-220.8, -354.1), (-221.2, -355.6)), ((-244.7, -345.4), (-243.3, -344.6), (-244.4, -343.8))): R.shape(0, [v for q in p for v in q])
    for x, z in ((-226.4, -358.6), (-229.2, -359.8), (-239.2, -355.2), (-242.4, -350)): R.thing('cone', x, z, 0)
    # ---- the town side: a broad sidewalk with tree pits, panels of brick, beds of tall grass at the bend, the old railway signal
    for a, b in ((-13, 36), (42, 62), (64, 96)): R.patch('C', pts((a, -23.4), (b, -23.4), (b, -18.9), (a, -18.9)))
    for u in (-4, 8, 14, 20, 30, 47, 58, 70, 84, 92): R.patch('B', pts((u, -20.6), (u + 3.4, -20.6), (u + 3.4, -19.2), (u, -19.2)))
    for x, z in STREET:
        c = [(-.8, -.8), (.8, -.8), (.8, .8), (-.8, .8)]; R.patch('S', [round(v, 2) for a, b in c for v in (x + a * T[0] + b * N[0], z + a * T[1] + b * N[1])]); R.tree(x, z, 4.8, 0, .95)
    for x, z in ((-247.5, -348), (-239, -344), (-243, -335), (-250, -322), (-257, -312)):
        R.patch('S', [round(v, 2) for i in range(8) for a in [i * math.pi / 4] for v in (x + math.sin(a) * 1.7, z + math.cos(a) * 1.7)])
        for i in range(4): a = i * 1.7 + x; R.thing('plume' if i % 2 else 'shrub', round(x + math.sin(a), 2), round(z + math.cos(a), 2), 0, [1.4] if i % 2 else [.55, .9], c=None if i % 2 else '#7a3b30')
    R.thing('semaphore', -183.6, -320, TOWN + math.pi / 2)
    R.run('bars', [-163, -306.2, -145.4, -294.9]); R.run('bars', [-137, -289.7, -119.6, -279])
    R.thing('sign', -164.6, -307.6, 1.02, [2.5], b=[board(2.3, 1.15, 1.85, '#1f3f94', '#ffffff', ['FERRY', 'PARKING'], 1)])
    for x, z in ((-160.4, -306.2), (-166.4, -309.6)): R.thing('cone', x, z, 0)
    S = Line([(-228.58, -357.17), (-156.17, -312.5), (-119.09, -289.64)]); R.paint(S, -229, -119, 'res', lambda a, b: [7, 0])
    for i in range(3): R.thing('bikering', round(-121.2 + i * .9, 2), round(-301.2 + i * .56, 2), .55)
    R.thing('slatcan', -118.4, -300); R.thing('easel', -118.9, -296.4, 1.1)
    R.thing('sign', -227.2, -373.4, TOWN, [1.05], b=[board(.34, .5, .74, '#e8e8e2', '#b3271f', ['NO', 'DIVING'], 1)])
    # ---- the end of the esplanade by the dock's lanes: a flower island, light bands over the crossing, a yellow line, a tall black fence
    R.patch('S', (-125.8, -301.2, -124, -301, -120.2, -297.5, -120.2, -294.6, -122.5, -295.2, -125.8, -298)); R.thing('tulips', -122.4, -297.6, .7, [1.6, 1, .38, 40]); R.thing('tulips', -124.6, -299.6, .7, [.9, .7, .38, 22]); R.thing('shrub', -121, -295.8, 0, [.6, .7]); R.thing('shrub', -123.4, -296.6, 0, [.5, .5])
    R.patch('A', (-111.6, -301.6, -80, -356.6, -52, -360, -46, -357, -68, -315, -63, -300, -84, -283.6, -92, -289)); R.run('paved', (-116.4, -298.2, -90.4, -281.6), s=8.2)
    for q in ((-93.5, -319, -76, -349, -70.5, -352.3, -45, -357.7), (-85, -328, -71.2, -352), (-88, -315, -72, -343, -66, -347, -59, -351, -46, -353.5), (-80, -330, -65.5, -347), (-79, -325, -64, -341, -58, -345.5, -49, -349)): R.run('paint', q, s=.1, c='#b8912a', h=.02)
    R.patch('C', (-121, -297.4, -112.4, -302, -111, -299.6, -93, -289, -89.4, -285, -93, -277, -97, -279.6, -101.4, -282.4, -110, -286.6, -115.8, -290.6))
    for p in ((-111.3, -299.2, -88.5, -285.5), (-112.6, -296.6, -90, -283.1)): R.run('paint', p, s=.42, c='#aaa89f', h=.05)
    R.run('paint', (-111, -301, -95, -291.5), s=.12, c='#d6a92c', h=.03); R.run('spear', (-99.4, -296, -85.2, -286.9, -82.9, -291))
    # ---- the trees stand in openings of the paving, and people on foot keep to the walks
    R.pits([(x, z, .85) for x, z in (*STREET, *PLUMS)]); R.strollers(L, -230, -106, .2, 5, 0); R.strollers(L, -224, -108, 14.5, 18, 17)
