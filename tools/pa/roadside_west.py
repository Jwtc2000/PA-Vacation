"""Marine Drive's north sidewalk east of the truck route and the trail through the estuary park, measured from Mapillary photos of April 2026 taken from a bicycle
(CC BY-SA 4.0, see NOTICE.md). A ground grid was drawn on every photo, so each thing here is a place along the trail (its x) and metres to the side of its middle:
below 0 on the left of someone riding east (the harbour's side), above 0 on the right (the road's side). Where the trail loops north to the creek's mouth the photos'
places turn with the rider, so the park's plants (PARK, the patches of brush) are map places, set by eye."""
import math
from roadside_kit import board
BLACK, YEL, INK, BLUE, PALE = '#2b2f30', '#e7b416', '#1d2326', '#1c4e9a', '#f1f4ee'
def dia(y, t, s=.76): return dict(board(s, s, y, YEL, INK, t, 1), f='dia')
# beside the sidewalk: x, to the side, height, kind (0 leafy, 1 fir, 3 round evergreen, 5 shore pine), half the crown
TREES = ((-723, -2.8, 1.5, 3, 1.3), (-718, -1.9, .8, 3, .8), (-716, -1.9, .7, 3, .8), (-714.5, -3.6, 1.2, 3, 1.4), (-713.5, -1.9, .8, 3, .8), (-711.5, -1.9, .7, 3, .8),         # low junipers and mountain pines under the old pines
         (-703, -1.9, .8, 3, .8), (-701, -3.4, 1.2, 3, 1.3), (-694.5, -1.9, .8, 3, .8), (-692.5, -1.9, .7, 3, .8), (-691.5, -4, 1.5, 3, 1.5), (-690.5, -1.9, .8, 3, .8),
         (-664, -10, 4, 1, 1.1), (-660, -10.5, 4.5, 1, 1.2), (-655, -9.5, 7, 1, 1.1), (-651, -10.5, 6, 1, .9),                                                               # small spruces behind the fence
         (-645, -3.3, 11, 1, 2.8), (-641, -3.2, 9, 1, 2.5), (-636.5, -3.4, 10, 1, 2.8), (-631.5, -3.2, 8, 1, 2.3), (-626.5, -3.3, 7, 1, 2.1))                                 # drooping conifers between the park's trail and the fence
# map places, where the view from above shows the crown: x, z, height, kind, half the crown
PARK = ((-819, -388.5, 1.6, 3, 1.2), (-818, -384, 1.3, 3, 1.3), (-815.5, -383.3, 1.1, 3, 1.1), (-816.5, -386.3, 1.2, 3, 1), (-811, -385.6, 1.3, 3, 1), (-808.5, -384, 1, 3, .9),   # the bark bed in front of the grey building
        (-806, -382.6, 1.1, 3, 1), (-801.6, -382.8, 1.2, 3, 1.1), (-799, -382.3, 2.1, 3, 2.1),                                                                           # and the wide juniper by the power pole
        (-721, -377.2, 12, 5, 4.2), (-718.6, -378.2, 10, 5, 3.6), (-708, -376.2, 13, 5, 4.8), (-697, -375.2, 10, 5, 4.2), (-686, -375.4, 9, 5, 3.6),                     # the five old shore pines east of the notice board
        (-632.5, -386.5, 4.5, 5, 2), (-626.5, -392, 4, 5, 1.8), (-617, -394.5, 5, 5, 2.2), (-606.3, -395.2, 7, 5, 3), (-600.6, -390.3, 6, 5, 2.6), (-595.8, -403.8, 8, 5, 3.5),   # pines in the loop and the pair the trail passes between
        (-606, -421.8, 2.4, 3, 1.5), (-600, -420.6, 2, 3, 1.3), (-594, -418.7, 2.6, 3, 1.6), (-596.5, -425.2, 2.2, 3, 1.4), (-590, -424.6, 2, 3, 1.3),   # round shrubs on the sand north of the footbridge
        (-581, -410.6, 6, 5, 3), (-575.2, -408.2, 4.5, 5, 2.2))                                                                           # pines by the creek's mouth

def lookout(R):
    "The round lookout at the creek's mouth: a ramp between two concrete walls down to a sunken floor, a wall round it, and a blue-green railing toward the water. Its floor is set by level_lots.py."
    X, Z, r = -543.6, -412.9, 3.05; ring = lambda a, b, n: [round(v, 2) for i in range(n + 1) for v in (X + r * math.sin(math.radians(a + (b - a) * i / max(n, 1))), Z - r * math.cos(math.radians(a + (b - a) * i / max(n, 1))))]
    R.run('wall', ring(-157, 137, 20), y=[4.3] * 21, h=.98, c='#a9a79b'); R.run('bars', ring(-105, 82, 12), y=[5.28] * 13, h=.72, c='#2f7f8e')
    R.run('wall', (-543.05, -404.35, -543.75, -407.2, *ring(-157, -157, 0)), y=[4.75, 4.5, 4.3], h=.98, c='#a9a79b'); R.run('wall', (-540.35, -404.75, -541.05, -407.4, *ring(137, 137, 0)), y=[4.75, 4.62, 4.3], h=1.08, c='#a9a79b')
    R.thing('readboard', -544.7, -414.6, -.6); R.tree(-546.9, -408.6, 3.1, 0, 1.6)
    for x, z in ((-549.4, -409.8), (-551.6, -407.6), (-555, -407), (-538.6, -413.4)): R.thing('blossom', x, z, x, [1.1, 1.5, 9])
    # behind the pump house: the bark bed beside its wall, no board fence on the lot, the transformer inside the yard
    R.unfenced((-556, -360, -545, -352, -543, -354, -554, -362)); R.patch('O', (-545.4, -367.5, -536.2, -362.9, -534.4, -366.8, -531.8, -372.6, -545.6, -370.9)); R.patch('L', (-549.8, -364.6, -547.6, -363.6, -545.4, -367.5, -545.6, -370.9, -548.6, -370.6)); R.run('curb', (-549.6, -364.4, -547.6, -363.5, -545.3, -367.4, -536.4, -363), c='#8f8d84', h=.12)
    R.strip((-535, -361.5, -532, -361.5, -532, -358.5, -535, -358.5), ('padbox3',)); R.prop('padbox3', -532.9, -363.9, -.57)
    for x, z in ((-541.4, -368.7), (-536.8, -367.4)): R.thing('shrub', x, z, x, [.55, .8], c='#5a4a3c')

def drive(R, L):
    "R: the plan being written. L: the middle of the sidewalk and of the trail it becomes."
    at = L.at; S, E = (lambda x: L.side(x, 1)), (lambda x: L.along(x, 1))
    # ---- the sidewalk: old asphalt with a faded red curb; concrete where a drive crosses it, by the lamp post and at the crossing by the tower; the trail through the park is asphalt
    R.pave(L, [(-836, -794, 'A', 2.4), (-794, -787, 'C', 2.4), (-787, -744, 'A', 2.4), (-744, -729, 'C', 2.4), (-729, -673, 'A', 2.4), (-673, -662, 'C', 2.8), (-662, -500, 'A', 3)])
    R.ground(L, 'K', -822, -812, -1.2, -9.5, top=True); R.ground(L, 'K', -812, -800, -1.2, -4.2, top=True)                                   # red bark in front of the building
    for a, b, l in ((-794, -770, -3.3), (-770, -750, -2.8), (-750, -729, -2.1)): R.ground(L, 'X', a, b, -1.3, l, top=True, rs=2)                         # worn paving in front of the fence
    R.ground(L, 'O', -726, -683, -1.3, -8.3, top=True); R.ground(L, 'D', -683, -660, -1.4, -6.6, top=True, rs=2)                                   # needles under the pines, then a bed of round gravel
    for x, l, s in ((-817, -2.4, .7), (-813.5, -2.6, .55), (-685.6, -3.2, .8), (-684.8, -4.4, .6)): R.rock(*at(x, l), s)
    R.thing('kiosk', -724.2, -377, E(-724), [2.6]); R.thing('post', *at(-696, -3.3), 0, [1.3, .1], c='#9aa39a'); R.thing('post', *at(-683.6, -2.4), 0, [1, .1])
    # ---- the fence of the old mill's lot: black chain link, head high, behind the worn strip; it steps back behind the pines and turns north along the trail to the creek's mouth
    R.nofence(L, -735, -645, 9)
    R.unstall(L, -800, -712, -75, -3, 1)                                           # the log yard behind the fence is bare and empty in the photos and from above: no painted places, no parked cars
    R.undrive(L, (-755, -374.6), (-772, -375.4))                                                  # the map's driveway into the log yard: the photos show the red curb and the fence running on
    R.run('link', [-797.5, -381.6, *at(-794.5, -3.4), *L.path(-789, -765, -3.4, 8), *at(-750, -2.9), *at(-740, -2.3), *at(-731, -2.2), -726, -380.3, *L.path(-720, -690, -8.5, 10), *at(-683, -8.6),
                   *L.path(-675, -660, -7, 5), *at(-652, -6.2), *L.path(-646, -618, -4.5, 5), -612.5, -422.5, -600, -428.5, -588, -433.5, -581.5, -438, -578, -448, -573, -460], h=1.8, c=BLACK)
    for x, l in ((-792, -3.3), (-669, -6.9)): R.thing('sign', *at(x, l), S(x), [0], b=[board(.45, .6, 1.35, BLUE, PALE, ['TSUNAMI', 'HAZARD', 'ZONE'], 1)])
    R.thing('sign', -728.4, -377.5, S(-728) + .7, [0], b=[board(.45, .6, 1.35, BLUE, PALE, ['TSUNAMI', 'HAZARD', 'ZONE'], 1)])
    # ---- the lamp post stands at the curb where the photos have it; the warnings face those driving west
    R.clear(L, ('polelamp',), -735, -720, 4); R.clear(L, ('streetlamp',), -748, -740, 4); R.prop('streetlamp', *at(-744, 1.3), -.07)
    R.thing('sign', *at(-771, -1.25), E(-771), [3.3], b=[dict(dia(2.75, [], .9), f='walk'), board(.6, .3, 1.98, YEL, INK, ['AHEAD'], 1)])
    R.thing('sign', *at(-744, 1.3), E(-744), [0], b=[dia(2.7, ['\u2193\u2191'])])
    R.only(L, [(-836, -500)], -16, 11)
    R.cut(L, 'D', -669, -657, -13, -5)                                                                                         # the yard's gravel ends where the small spruces grow
    for x, l, h, k, c in TREES: R.tree(*at(x, l), h, k, c)
    for x, z, h, k, c in PARK: R.tree(x, z, h, k, c)
    # ---- the estuary park: thickets of wild rose, willow and broom close the trail in; the lamps are slender black posts with a hooked arm
    R.thicket(L, ((-648, -618, -4.2, -1.9, 2.2), (-596, -566, -8, -1.9, 2.4), (-519, -499, -4.6, -1.9, 2.6), (1.7, [-566, -404.6, -556, -405.2, -549, -407.4, -547.6, -411.6, -549, -415, -556, -412, -566, -409]), (1.5, [-540, -414.4, -531, -414.6, -519, -415, -519, -417.6, -531, -417.6, -541, -417.4]),
                  (1.4, [-638, -383.5, -631, -395, -624, -398.5, -619, -392, -611, -397.5, -604.5, -397, -602, -391, -600, -385, -608, -381.5, -630, -377.5])))
    lookout(R)
    R.swap(L, -620, -488, 7, 'lamp', 'hooklamp', 1)
    R.thing('domecan', *at(-595, 2.2), S(-595)); R.thing('domecan', *at(-546, -2.2), S(-546))
    R.thing('kiosk', -492.3, -404.8, -.905, [1.1])                                                                     # the park's map board, where the trail meets the sidewalk again
