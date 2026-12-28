"""West End Park and the esplanade from there to the events hall, measured from Mapillary photos of April 2026 taken from a bicycle and from a car (CC BY-SA 4.0, see NOTICE.md).
What each thing is comes from the photos; where it stands is a map place (x east, z south) set by eye, or a place along the trail (its x) and metres to the side of its middle:
below 0 toward the harbour, above 0 toward the town. The words on the round plates and the plaques are left out."""
import math
from roadside_kit import board, Line
LIME, INK, GOLD = '#c3dc1f', '#1d2326', '#eda91c'
LAMPS = ((-441.9, -376), (-437.6, -383), (-433.2, -390.2), (-427.2, -398.8), (-408.6, -400.4), (-416.6, -411.4), (-421.4, -444.8), (-412.4, -368))
BENCHES = ((-427.9, -390), (-411.2, -392.2), (-406.6, -384.3), (-409, -375.5), (-417, -371), (-426, -373.3), (-430.2, -381.3))        # they stand round the ring path and face its middle
MID = (-418.5, -383)
BALLS = (-386, -377.8, -369, -361.1, -352.7, -344.3, -335.7, -327.6, -319.3, -310.8, -302.1, -294.4)
POSTS = (-390, -381.8, -373.5, -365.1, -357.2, -348.5, -340.1, -331.7, -323.1, -314.8, -306.6, -298.4, -290.6, -281.8, -273.2, -265.3)
# plants: x, z, height, kind (0 leafy, 3 round evergreen, 5 shore pine, 6 dark red plum), half the crown
TREES = ((-466.4, -405.8, 9.7, 0, 4.1), (-462, -409.5, 8.6, 0, 3.4), (-455.5, -404.8, 9.4, 0, 4), (-450.4, -409, 8.2, 0, 3.2), (-445.7, -405.1, 9.7, 0, 4.4), (-439.5, -411.7, 7.6, 0, 3.4), (-433.5, -417, 7.4, 0, 3.4), (-429.4, -430.5, 4, 0, 1.9),
         (-398, -403.6, 3.4, 4, 1.2), (-396.8, -400.6, 4, 4, 1.4), (-394.6, -399.6, 3, 4, 1.1), (-404, -402.4, 1.2, 3, 1.1), (-387.3, -403.6, 2.8, 5, 1.2), (-390.2, -400.6, 1, 3, .9),                 # grey willows and a small pine by the beach
         (-320.2, -373.2, .9, 3, .9), (-317.8, -372.2, .8, 3, .8), (-460.2, -357.2, 4.4, 0, 1.6), (-453.3, -349.8, 9, 0, .8), (-443.3, -343.8, 9.4, 0, .8),                                 # a small tree and two slim ones across the street
         (-411, -358.2, 5.2, 6, 3),                                                                                          # the plum at the bus stop
         (-272.4, -346.3, 3.6, 5, 1.6), (-268.8, -349.8, 1.4, 3, 1.2), (-265.4, -345.6, 5, 5, 2.2), (-262, -349.6, 1.8, 3, 1.5), (-260.4, -346.8, 1.6, 3, 1.4),
         (-287.6, -345.4, 2.2, 5, 1.1), (-290.4, -346.8, .7, 3, .8), (-285.4, -344.7, .8, 3, .8), (-283.6, -343.9, 1, 3, .9), (-281.2, -342.4, 3.4, 2, 1.2), (-277.4, -340.8, 3.8, 2, 1.4), (-274.6, -339.6, 3.4, 2, 1.2))   # three thin trees in white flower stand before the hall's trail doors
# the heaps of grey rock that run out from the beach, from land to water
GROINS = ((-394, -404.4), (-384, -412), (-378, -420), (-369, -427), (-349, -432)), ((-312.8, -377.5), (-311, -388), (-307, -401), (-302, -407), (-290.5, -408.5)), ((-277, -397.4), (-268, -394), (-258, -389), (-250, -386))

def park(R, L):
    at = L.at; face = lambda x, z, to: round(math.atan2(to[0] - x, to[1] - z), 3)
    # ---- the made-up lanterns, benches and boxes go
    R.clear(L, ('lamp', 'bench', 'art', 'cart'), -450, -400, 32, -80); R.clear(L, ('lamp',), -400, -255, 7); R.swap(L, -312, -250, 60, 'lamp', 'disclamp')
    R.clear(L, ('signpost',), -456, -445, 12, -20)                                                                         # the city's list has three signs at the crossing; the photos show the one below
    R.only(L, [(-445, -262)], -60, 14)
    R.cut(L, 'D', -410, -389, -16, -3)                                                                                      # dry grass and willows, not gravel, between the trail and the beach
    for x, z in LAMPS: R.prop('disclamp', x, z, 0)
    for x, z in BENCHES: R.prop('parkbench', x, z, face(x, z, MID))
    R.prop('parkbench', -427, -364.3, face(-427, -364.3, (-431, -358)))
    # ---- the plaza by the shelter: dark paving in squares between bands of brick, a wider sidewalk along the red curb
    R.patch('C', (-471, -392.6, -464.5, -400, -441.5, -400, -441, -396, -432.5, -392.2, -443.5, -374.6, -446.5, -373.6)); R.patch('C', (-439.5, -384.6, -436, -381.8, -434.6, -384.2, -438.3, -386.8))
    band = lambda *p: R.patch('B', (*[v for q in p for v in q],))
    for a, b in (((-462.7, -386.6), (-456.2, -399.6)), ((-456.1, -383.6), (-449.4, -396.4)), ((-450.9, -380.7), (-445.9, -389.7)), ((-459, -390), (-447.2, -383.8)), ((-452.6, -387.9), (-444.4, -383.6))):
        d = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*d); n = (-d[1] / l * .24, d[0] / l * .24); band((a[0] + n[0], a[1] + n[1]), (b[0] + n[0], b[1] + n[1]), (b[0] - n[0], b[1] - n[1]), (a[0] - n[0], a[1] - n[1]))
    R.run('wall', [-465.5, -394.1, -458.2, -394.3], h=.5); R.run('wall', [-444.8, -394.3, -441.8, -394.5], h=.5)
    for x in (-464, -461.6): R.thing('panel', x, -394.9, 0)
    R.thing('bowl', -468.3, -394.5); R.thing('domecan', -466.8, -394.2, .5)
    R.thing('shorebirds', -446.3, -382.2, -1.35); R.thing('drum', -445.8, -379, .3); R.thing('standstone', -443.4, -392, .9, [.72, 2.1])
    for x, z in ((-440.9, -391.6), (-439.4, -393), (-438.5, -392), (-438.4, -390.6)): R.thing('flagstaff', x, z, 0, [10])
    # ---- the lawn with its ring of benches, light posts and the stone sculpture
    R.thing('archstone', -419.3, -389.3, -.43)
    for i in range(8): a = .4 + i * math.pi / 4; R.thing('lightpost', round(MID[0] + math.sin(a) * (11.9 if i % 2 else 8.4), 2), round(MID[1] + math.cos(a) * (11.9 if i % 2 else 8.4), 2))
    R.thing('powerbox', -396.6, -391.2, round(L.side(-397, 1) + 1.57, 3), [.8, 1.1, .6], c='#474a3e')
    # ---- the round plaza with the low wall on its far side, the wedge of shrubs, and the turbines among the brush by the path to the lookout
    R.pave(L, [(-440, -396, 'C', 4.2), (-396, -322, 'C', 3.4), (-322, -258, 'C', 4)])
    R.run('wall', [v for i in range(9) for a in [2.35 + i * .2] for v in (round(-421.3 - math.sin(a) * 6.5, 2), round(-404.3 + math.cos(a) * 6.5, 2))], h=.45)
    R.thing('slatcan', -407.9, -398.9)
    for x, z, h, t in ((-425.4, -441.7, 4.9, .4), (-423.8, -429.2, 4.9, 1.5), (-419.6, -416.8, 5.1, 2.4)): R.thing('turbine', x, z, 0, [h, t])
    for i, (x, y) in enumerate(((-417.5, 4.35), (-416.55, 3.95), (-415.6, 3.55))): R.thing('seatstep', x, -431 - i * .4, 1.571, [9.6 - i * .5, .95], y=y)
    R.thicket(L, ((1.5, [-441.5, -398.4, -436.3, -395.8, -430, -397.2, -425.6, -398.8, -428.4, -404, -427.6, -408.6, -424, -411.8, -419.5, -412.3, -417.8, -412.4, -419, -416, -421.4, -420, -422, -427, -421.9, -434, -423.2, -440, -425, -445, -427, -446, -427.5, -440, -430.5, -434, -431, -424, -435, -420, -441, -415, -444, -411, -443, -404]),
                  (1, [-414.5, -404.2, -413, -405, -408.8, -400.6, -408.6, -399, -416.4, -399, -415.1, -401]),
                  (1.4, [-427.3, -368.2, -426, -369.4, -419, -367.2, -413.2, -367.6, -406, -372, -403.5, -377, -401.3, -384.5, -398.5, -387.6, -396, -387.6, -396.3, -384, -400, -377.5, -404, -371, -408, -364.5, -410.8, -362.6, -414.5, -361.5, -417.5, -359.6, -424, -363.6, -427.3, -366]),
                  (2, [-469.5, -404, -465, -401, -459, -400.4, -444, -400.8, -441.5, -401, -441, -411, -445, -413, -470, -412])))
    # ---- the esplanade: a bed of crushed dark rock with a low curb, in which concrete balls with round plates and steel light posts take turns; diamonds in the paving; red stonecrop on the harbour's side
    R.ground(L, 'Z', -394, -296, 1.5, 6.3, top=True); R.run('curb', L.path(-393, -297, 6.4, 6), h=.32, c='#8d897f')
    R.ground(L, 'L', -397, -384, -1.6, -11, top=True); R.ground(L, 'F', -384, -333, -1.5, -7.5, top=True); R.patch('F', (-383, -399, -381.5, -410.5, -368, -412.5, -361, -399, -350, -388, -338, -381.5, -329.5, -376, -334, -375.5, -383, -396)); R.ground(L, 'L', -333, -317, -1.6, -13, top=True); R.ground(L, 'L', -394, -322, 6.5, 12, top=True)
    for x in BALLS: R.thing('stoneball', *at(x, 3.6), round(L.side(x, -1) - .4, 3))
    for x in POSTS: R.thing('lightpost', *at(x, 2.5 if x < -296 else 2.7), L.side(x, -1))
    for i, x in enumerate((*BALLS, -286.5, -277.8, -269.3, -261, -396, -404.8, -413.4, -430)): R.thing('medallion', *at(x, 0), L.side(x, -1), [round(.15 + i * .37 % .8, 2)])
    for x, z in ((-324.6, -356.2), (-326.8, -357.2), (-329.4, -358.6), (-331.6, -358.2), (-323.4, -354.8)): R.thing('plume', x, z, 0, [2.1])
    for x, l in ((-280, 5.4), (-278.4, 5), (-277, 5.6), (-275.4, 4.8), (-274.4, 6), (-271, 5.2), (-269.8, 6.4)): R.thing('plume', *at(x, l), 0, [1.6])
    R.thicket(L, ((1, [-275, -346.2, -268.2, -347.6, -263.2, -350, -258.6, -352, -257.5, -350, -262.4, -345.6, -267.4, -341.6, -273.6, -342.4]),))
    R.thing('slatcan', -310.9, -360.4); R.thing('steelbox', -252.3, -355, L.side(-256, -1), [1, 1.7, .6], c='#8d9294')
    for x, z, s in ((-402.2, -400.7, 1.5), (-391.6, -396.5, .8), (-385.3, -393.4, 2.1), (-326.4, -369.6, 2.1), (-326.8, -371.6, 1.1), (-323, -377.4, .9), (-320.6, -383.2, .8), (-317, -378.4, .9), (-315.4, -377.6, .7)): R.rock(x, z, s)
    for x, z, h, k, c in TREES: R.tree(x, z, h, k, c)
    # ---- the crossing by the park: bright yellow-green signs on posts of the same colour, one on each side, seen both ways; the white pole with the weathervane and the chimes across the street
    walk = [dict(board(.76, .76, 2.75, LIME, INK, [], 1), f='walk'), board(.6, .3, 2.06, LIME, INK, ['\u2199'], 1)]
    R.thing('sign', -443.5, -371.9, 1.05, [3.1], b=walk); R.thing('post', -443.5, -371.9, 0, [1.9, .035], c='#b4cf23')
    R.thing('sign', -455.1, -359.2, 1.05, [0], b=walk); R.thing('sign', -455.6, -359.4, 1.05 - math.pi, [0], b=walk)                     # these two hang on the street lamp's pole
    R.thing('chimetower', -457.4, -354.6, -.59)
    # ---- toward the water by the hall: three groins of rock, a paved yard round the oval lawn in front of the pier, and a hedge of brown and green shrubs between it and the rocks
    for g in GROINS:
        G = Line(g); a, b = g[0][0], g[-1][0]; R.rocks(G, a, b, -2.6, 2.6, 5.4, (.8, 1.7)); R.rocks(G, a, b, -.8, .8, 1.1, (1.7, 2.5))
    R.patch('C', (-318.6, -362.4, -315.2, -364.6, -295.6, -398, -297.4, -402.6, -290.4, -402.4, -277.4, -396.6, -262.4, -381.6, -257, -379.4, -250, -379.4, -250, -366.4, -262, -374.4, -271, -379, -280, -379.5, -292, -377.5, -300, -374, -305, -370.5, -310.4, -359.4))
    R.thicket(L, ((1.4, [-325.6, -369.4, -320, -368.4, -316.4, -367.4, -315, -365.4, -311, -371.4, -303, -385, -296.4, -396.4, -296, -400.4, -301.4, -402.6, -304.6, -396, -308.4, -385, -311.8, -376.4, -313.6, -371.2, -318, -370.4, -324.6, -371.6]),
                  (1.3, [-277.4, -394.6, -268, -388.4, -259, -381, -254, -380.4, -254, -384.4, -262, -389.6, -268, -391.6, -274, -396.4])))
    # ---- the bend of Marine Drive: the sidewalk's paving runs on to the red curb; no bench there, and a cover of blue-green plastic round the foot of the street lamp
    R.patch('C', (-496.6, -396.3, -492, -396.1, -483, -393.3, -474, -388.4, -474, -391.4, -483, -397, -490.6, -400, -496.4, -398.4)); R.clear(L, ('bench',), -479, -475, 40); R.clear(L, ('signpost',), -475, -473, 40); R.clear(L, ('signpost',), -520, -497, 40)
    for i, (x, z) in enumerate(((-497.3, -399.7), (-502.7, -399.4), (-508.2, -398.9), (-513.8, -397.9), (-519.4, -396.8))):                      # five arrowheads on yellow posts round the bend, an arrow over the first
        b = [dict(board(.46, .6, 1.62, GOLD, INK, [], 1), f='chev')]; R.thing('sign', x, z, 1.3, [0], b=[dict(board(.92, .46, 2.2, GOLD, INK, [], 1), f='arrow'), *b] if not i else b); R.thing('post', x, z, 0, [2.4 if not i else 1.9, .03], c='#d29c17')
    R.thing('lampfoot', -475.11, -391, -.54)
    # ---- across the street: clipped hedges round the iron tower, the hooked lamps, a fence of loose panels, the well's lid on the pump house lawn, planting beds and yellow posts
    R.thicket(L, ((1.2, [-461, -356.4, -457.4, -354, -453.4, -351.6, -455, -348.6, -462.4, -353]), (1, [-452.4, -355.2, -446.6, -351.4, -447.8, -349, -453, -352.6]))); R.swap(L, -560, -440, 60, 'lamp', 'hooklamp', 1)
    R.run('link', [-475.4, -367.4, -470, -364, -463.6, -360], h=1.8); R.thing('welllid', -499.7, -380, .5); R.thing('yellowpost', -492.6, -377.2, 0, [1.3]); R.thing('yellowpost', -490.8, -376.2, 0, [1.3])
    R.patch('S', (-499.6, -374.4, -503, -376.4, -505, -374.6, -503.6, -371.4, -500.4, -371)); R.patch('S', (-512, -374.6, -516, -377.4, -521, -379.4, -523, -377.6, -518, -374.8, -513.4, -373)); R.patch('S', (-531, -376.6, -536, -377, -538, -374.4, -534, -371.6, -530.6, -373.6))
