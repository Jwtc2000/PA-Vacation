"""The sounds of the world that make_sounds.py (the town, the shore, the cars) does not cover: feet on a floor, falls and knocks, doors, bikes and boards, the dog, crows, splashes, crowds, weather, the chessboard, fireworks.
Written into public/assets/snd/ours/, in place of the original game's recordings (src/audio/sound.ts). What moves air or knocks wood is modelled; the rest is cut from public domain Freesound recordings, taken from
https://huggingface.co/datasets/Fhrozen/FSD50k. Two belong here: the rain fell in Discovery Park in Seattle, and the crow is an American crow recorded by the US National Park Service.
A loop must run on past its end for as long as its cross-fade, so its last part is laid under its first.
usage: python tools/pa/make_world_sounds.py <cache dir> [names of the only sounds to make]   (see own_sounds.py)"""
import sys
import numpy as np
from own_sounds import R, SR, band, fade, knock, load, loud, mix, put_loop, put_takes, ring, room, trim, write

def cut(i, name, a, b, hp=60, lp=14000): return band(load(i, name), hp, lp)[int(a * SR):int(b * SR)]
def noise(d, lo, hi): return band(R.normal(0, 1, int(d * SR) + 4000), lo, hi)[2000:-2000]
def thump(f, d, drop=1.):
    """A heavy thing landing: a low note that sinks as it dies."""
    t = np.arange(int(d * 1.2 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + drop * np.exp(-t / d * 9))) / SR) * np.exp(-6.9 * t / d) * np.minimum(1, t / .002)
def slow(d, every, lo, hi):
    """A line that wanders between lo and hi and ends where it began, for gusts and wheels."""
    n = max(4, round(d / every)); p = R.uniform(lo, hi, n); x = np.arange(int(d * SR)) / SR / d * n; i = x.astype(int) % n; k = x - x.astype(int); k = (1 - np.cos(np.pi * k)) / 2; return p[i] * (1 - k) + p[(i + 1) % n] * k
def swish(d, lo, hi, at=.45):
    """Air moved aside: noise that opens up and closes again."""
    t = np.linspace(0, 1, int(d * SR)); e = np.where(t < at, t / at, (1 - t) / (1 - at)) ** 2; return noise(d, lo, (lo + hi) / 2)[:len(t)] * e + .8 * noise(d, (lo + hi) / 2, hi)[:len(t)] * e ** 2
def wood(f, d=.07, hard=1.): return mix((0, 1, ring(f, [(1, 1, d), (1.58, .6, d * .8), (2.4, .4, d * .55), (3.7, .2 * hard, d * .35), (5.6, .1 * hard, d * .2)], d * 2, .03)), (0, .4 * hard, knock(.03, 1200, 8000, .009)), (0, .5, knock(.05, 120, 700, .03)))  # a turned piece of wood on a board
def shell(d, f=62.): return mix((0, 1, thump(f, d, 1.4)), (0, .55, knock(d, 40, 900, d * .8)), (0, .2, knock(d * .6, 900, 6000, d * .25)))  # an explosion, from close by
def crackle(d, n, lo=1800, hi=9000): return mix(*[(R.uniform(0, d) , R.uniform(.2, 1) ** 2, knock(.03, lo, hi, .012)) for _ in range(n)])

steps = [(405114, .04, .3), (405114, .96, 1.2), (405114, 2.34, 2.62), (405114, 3.46, 3.72), (405114, 4.54, 4.84), (389658, .34, .7), (389658, 1.58, 1.8), (389658, 2.56, 2.76)]
crow = [(182090, a, b) for a, b in ((.46, .98), (1.2, 1.54), (1.98, 2.46), (2.72, 3.18), (3.3, 3.76), (4.28, 4.72))]
def caws(*L): return mix(*[(t, g, cut(182090, 'crow', a - .03, b, 400, 9000)) for t, g, (a, b) in L])
CAW = [(a, b) for _, a, b in crow]

TAKES = {  # name: (loudness in the game, seconds to die away at the end, takes)
 'step_floor': (.42, .06, [lambda i=i, a=a, b=b: cut(i, 'step_floor', a, b, 70, 9000) for i, a, b in steps]),
 'land': (1, .08, [lambda a=a, b=b, f=f: mix((0, 1, thump(f, .2)), (0, .9, fade(loud(cut(389658, 'land', a, b, 60, 6000)), .002, .08))) for a, b, f in ((.34, .7, 58), (1.58, 1.9, 64), (2.56, 2.86, 54))]),
 'jump': (.34, .05, [lambda a=a, b=b, f=f: mix((0, 1, fade(loud(cut(389658, 'jump', a, b, 180, 5200)), .004, .07)), (0, .28, thump(f, .09, .4)), (.03, .16, swish(.2, 350, 2300 + f * 4, .3))) for a, b, f in ((.34, .5, 92), (1.58, 1.73, 100), (2.56, 2.7, 86), (.36, .5, 106))]),  # the push of two shoes off the ground, and only a breath of air: nobody hears their own shirt
 'body_fall': (0.85, .1, [lambda i=i, a=a, b=b, f=f: mix((0, .7, thump(f, .22, .6)), (0, 1.1, fade(loud(cut(i, 'body_fall', a, b, 50, 5000)), .002, .1)), (.09, .35, fade(loud(cut(396429, 'body_fall', .62, 1.1, 200, 6000)), .02, .3))) for i, a, b, f in ((346692, .46, .78, 62), (346693, .78, 1.15, 56), (346694, .46, .85, 68), (346695, .6, .9, 59))]),
 'door': (.6, .2, [lambda i=i, a=a, b=b: cut(i, 'door', a, b, 50, 9000) for i, a, b in ((413272, .48, 1.4), (428347, .4, .95), (424160, 5.66, 6.5))]),
 'crash': (.8, .5, [lambda: cut(346299, 'crash', 2.66, 5.2, 40, 12000), lambda: cut(340566, 'crash', .08, 1.5, 50, 9000), lambda: mix((0, 1, fade(cut(54850, 'crash', .16, .7, 40, 9000), .002, .3)), (.04, .5, fade(cut(340566, 'crash', .1, 1.2, 200, 9000), .01, .8)))]),
 'bikebell': (.5, .3, [lambda: cut(423626, 'bikebell', 6.58, 8.0, 300, 15000), lambda: cut(405627, 'bikebell', 6.72, 7.6, 300, 15000), lambda: cut(405627, 'bikebell', 3.44, 4.2, 300, 15000)]),
 'crow': (.5, .1, [lambda: caws((0, 1, CAW[0]), (.62, .9, CAW[3])), lambda: caws((0, 1, CAW[2]), (.55, .95, CAW[4]), (1.1, .8, CAW[2])), lambda: caws((0, 1, CAW[5])), lambda: caws((0, .9, CAW[1]), (.42, 1, CAW[1]), (.84, .9, CAW[5])), lambda: caws((0, 1, CAW[4]), (.6, .8, CAW[0]))]),
 'cloth': (.6, .1, [lambda: cut(396429, 'cloth', .34, .72, 150, 8000), lambda: cut(208689, 'cloth', 4.2, 4.6, 200, 7000), lambda: cut(208689, 'cloth', 8.02, 8.5, 200, 7000)]),
 'punch': (.6, .08, [lambda i=i, a=a, b=b: mix((0, 1, fade(loud(cut(i, 'punch', a, b, 60, 5000)), .002, .08)), (.01, .6, thump(80, .1))) for i, a, b in ((209393, .2, .46), (210897, .28, .52), (209627, .18, .46), (209490, .24, .48))]),
 'impact_heavy': (1.2, .4, [lambda f=f, d=d: mix((0, 1, shell(d, f)), (0, .4, fade(loud(cut(332661, 'impact_heavy', .01, .45, 30, 4000)), .001, .2))) for f, d in ((52, .8), (60, .6), (44, 1.2))]),
 'dog_bark': (.75, .08, [lambda i=i, a=a, b=b: cut(i, 'dog_bark', a, b, 150, 9000) for i, a, b in ((118962, .04, .46), (118962, 1.33, 1.75), (413544, 0, .38), (413544, .66, .95))]),
 'dog_whine': (0.5, .12, [lambda: cut(118968, 'dog_whine', .54, 1.42, 250, 9000), lambda: cut(118966, 'dog_whine', .15, .8, 250, 9000), lambda: cut(118969, 'dog_whine', 3.0, 3.76, 250, 9000)]),
 'dog_pant': (.3, .15, [lambda: cut(181767, 'dog_pant', 2.46, 4.36, 200, 9000), lambda: cut(181767, 'dog_pant', 4.4, 6.2, 200, 9000)]),
 'dog_sniff': (.5, .1, [lambda: cut(118965, 'dog_sniff', 1.42, 2.16, 500, 11000)]),
 'dog_howl': (0.8, .25, [lambda: cut(155313, 'dog_howl', .92, 2.2, 200, 9000)]),
 'gulp': (.7, .06, [lambda a=a, b=b: cut(418853, 'gulp', a, b, 80, 7000) for a, b in ((.08, .34), (.92, 1.3), (1.86, 2.24), (2.8, 3.14))]),
 'pour': (.6, .3, [lambda: cut(386439, 'pour', .6, 2.5, 150, 11000), lambda: cut(386439, 'pour', 3.0, 4.9, 150, 11000)]),
 'spray': (.45, .2, [lambda: cut(178751, 'spray', .96, 2.06, 300, 14000), lambda: cut(178751, 'spray', .04, .5, 300, 14000)]),
 'plunge': (.8, .7, [lambda i=i, a=a, b=b: mix((0, 1, loud(cut(i, 'plunge', a, b, 60, 9000))), (.02, .7, thump(70, .3, .8)), (.25, .3, noise(1.2, 300, 3000) * np.linspace(1, 0, int(1.2 * SR)) ** 2 * .3)) for i, a, b in ((417752, .2, 2.4), (415670, .2, 2.2), (417992, .06, 2.4))]),
 'catch': (.6, .1, [lambda a=a, f=f: mix((0, 1, fade(loud(cut(88499, 'catch', a, a + .25, 60, 5000)), .002, .12)), (0, .5, thump(f, .1))) for a, f in ((2.42, 110), (3.37, 125), (3.97, 100))]),
 'roy_honk': (.6, .06, [lambda a=a, b=b: cut(405500, 'roy_honk', a, b, 300, 9000) for a, b in ((.02, .24), (.24, .5), (.52, .78))]),
 'crowd_ooh': (.6, .5, [lambda: room(cut(333412, 'crowd_ooh', .08, 2.4, 150, 8000), .4, .6), lambda: room(cut(324895, 'crowd_ooh', .78, 2.2, 150, 8000), .4, .6)]),
 'crowd_cheer': (.6, 1.4, [lambda: cut(397434, 'crowd_cheer', 1.9, 7.2, 150, 9000), lambda: cut(397434, 'crowd_cheer', 9.6, 14.9, 150, 9000)]),
 'chess_place': (0.42, .05, [lambda f=f: room(wood(f), .12, .15) for f in (610, 655, 580, 690, 630, 720, 560, 670)]),
 'chess_knock': (0.26, .05, [lambda f=f: room(wood(f, .035, 1.4), .1, .12) for f in (1150, 1290, 1060, 1400)]),
 'chess_fall': (0.4, .1, [lambda f=f: room(mix(*[(t, g, wood(f * k, .06)) for t, g, k in ((0, 1, 1), (.13, .6, 1.12), (.22, .4, .95), (.29, .3, 1.1), (.345, .2, 1.05), (.39, .14, 1.1), (.43, .1, 1.08), (.465, .07, 1.1))]), .14, .2) for f in (590, 660)]),
 'chess_setup': (0.6, .1, [lambda: room(mix(*[(i * .17 + R.uniform(0, .07), R.uniform(.5, 1), wood(R.uniform(540, 760), .06)) for i in range(16)]), .14, .2)]),
 'heartbeat': (1.1, .08, [lambda f=f: mix((0, 1, thump(f, .14, .5)), (.2, .7, thump(f * 1.15, .11, .5)), (0, .1, knock(.06, 60, 300, .04))) for f in (50, 54)]),
 'hero_whoosh': (.6, .1, [lambda d=d, h=h: swish(d, 180, h) for d, h in ((.5, 3200), (.62, 2600), (.42, 3800))]),
 'hero_launch': (.7, .6, [lambda: mix((0, 1, shell(.9, 56)), (.05, .7, swish(1.5, 120, 2400, .2)))]),
 'hero_laser': (.4, .2, [lambda: (lambda t: (np.sign(np.sin(2 * np.pi * (180 * t + 3 * np.sin(2 * np.pi * 27 * t)))) * .3 + np.sin(2 * np.pi * 90 * t)) * np.minimum(1, t / .05))(np.arange(int(2.4 * SR)) / SR) + noise(2.4, 1200, 5000) * .1]),
 'hero_creak': (.6, .1, [lambda: cut(264154, 'hero_creak', .04, .48, 150, 8000), lambda: cut(264135, 'hero_creak', 0, .8, 150, 8000)]),
 'rage_boom': (1.4, .8, [lambda f=f: mix((0, 1, shell(1.8, f)), (.1, .4, noise(4, 40, 500) * np.exp(-np.arange(4 * SR) / SR * 1.3))) for f in (48, 42)]),
 'roy_firework': (.6, .7, [lambda i=i, a=a, b=b: mix((0, 1, loud(cut(i, 'roy_firework', a, b, 40, 10000))), (0, .5, thump(60, .5, 1.)), (.35, .3, crackle(1.3, 70) * 1.)) for i, a, b in ((422079, 0, 2.6), (178264, 0, 2.2), (198351, 0, 1.25))]),
}
def rain(n): a = band(load(328995, 'rain'), 150, 12000)[int(1.5 * SR):]; return a[:n] / a.std() + .35 * noise(n / SR, 900, 9000)[:n] / 1.
def wind(n):
    D = n / SR; g = slow(D, 1.9, .25, 1.); low = noise(D, 90, 420); mid = noise(D, 300, 900); high = noise(D, 1200, 5200); leaf = slow(D, .7, .3, 1.); f = lambda x: x[:n] / x.std(); return f(low) * g + f(mid) * .8 * g ** 1.5 + f(high) * .3 * g ** 2 * leaf
def people(n): a = band(load(399070, 'crowd'), 150, 7000); b = band(load(421168, 'crowd'), 200, 7000)[int(.3 * SR):int(6 * SR)]; return tile(a[int(.3 * SR):-int(.3 * SR)], n) / a.std() + .5 * tile(b, n) / b.std()
def tile(x, n, f=.8):
    """A short recording made longer: played again and again, each time fading into the next."""
    f = int(f * SR); y = np.zeros(n + len(x)); u = np.sin(np.linspace(0, np.pi / 2, f)); x = x.copy(); x[:f] *= u; x[-f:] *= u[::-1]; i = -f
    while i < n: a = max(0, -i); y[i + a:i + len(x)] += x[a:]; i += len(x) - f
    return y[:n]
def bugs(n): return tile(band(load(395222, 'night'), 1500, 12000)[int(.6 * SR):], n)
def board(n):  # four hard wheels on concrete: a rumble, the grain of the ground, and the deck ringing with it
    D = n / SR; f = lambda x: x[:n] / x.std(); return f(noise(D, 90, 420)) * slow(D, .13, .7, 1.1) + f(noise(D, 500, 1300)) * .5 * slow(D, .09, .6, 1.1) + f(noise(D, 1300, 5000)) * .18 + tile(band(load(105053, 'roll_board'), 120, 7000)[int(.38 * SR):int(.94 * SR)], n, .15) * 25
def bike(n):  # the freewheel ticks sixteen times a turn, over the hiss of two thin tires
    D = n / SR; f = lambda x: x[:n] / x.std(); y = f(noise(D, 400, 5000)) * .12; k = int(D * 22)
    for i in range(k): t = knock(.012, 2500, 11000, .005) * (3 if i % 2 else 2.4); a = int(i / k * n); y[a:a + len(t)] += t[:len(y) - a]
    return y
def scooter(n): D = n / SR; t = np.arange(n) / SR; f = lambda x: x[:n] / x.std(); w = round(212 * D) / D; return tile(band(load(262603, 'roll_scooter'), 150, 7000)[int(2.9 * SR):int(3.76 * SR)], n, .2) * 60 + f(noise(D, 200, 1800)) * .5 + .5 * np.sin(2 * np.pi * w * t) + .25 * np.sin(4 * np.pi * w * t) + .12 * np.sin(6 * np.pi * w * t)
def hum(n):  # two people staring each other down: low strings that never settle
    D = n / SR; t = np.arange(n) / SR; w = lambda f: round(f * D) / D; return sum(g * np.sin(2 * np.pi * w(f) * t + p) for f, g, p in ((49, 1, 0), (49.3, .9, 1), (73.5, .5, 2), (98.2, .4, .5), (98.7, .35, 3), (147.2, .16, 1))) * slow(D, 2.4, .6, 1.) + noise(D, 150, 500)[:n] * .5
def tires(n): return tile(band(load(178889, 'skid'), 250, 8000)[int(4.4 * SR):int(5.8 * SR)], n, .25)
LOOPS = {  # name: (loudness in the game, bus, seconds, cross-fade, how loud it is, the sound)
 'rain': (.7, 'amb', 16, 1.5, .12, rain), 'wind': (.6, 'amb', 16, 0, .1, wind), 'crowd': (.5, 'amb', 20, 1.5, .14, people), 'night': (.3, 'amb', 11, 1.2, .08, bugs),
 'roll_board': (.6, 'sfx', 4, .4, .13, board), 'roll_bike': (.4, 'sfx', 3, 0, .05, bike), 'roll_scooter': (.4, 'sfx', 3, .3, .09, scooter), 'skid': (.5, 'sfx', 1.6, .3, .17, tires),
}
ONLY = sys.argv[2:]; WANT = lambda n: not ONLY or n in ONLY
for name, (g, end, L) in TAKES.items():
    if WANT(name): put_takes(name, g, [fade(loud(trim(f())), .003, end) for f in L])
for name, a in LOOPS.items():
    if WANT(name): put_loop(name, *a)
if WANT('drone'): put_takes('drone', .5, [fade(hum(12 * SR) * .13, .01, .01)])
write()
