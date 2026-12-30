"""The sounds of the van bash (src/regions/pa/bash/): a bat through the air, a bat on sheet metal, safety glass that cracks and then bursts, and a car part landing on concrete.
All modelled here from nothing, like the menu sounds, so there is nothing to credit.
usage: python tools/pa/make_bash_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import numpy as np
from own_sounds import R, SR, band, fade, knock, loud, mix, put_takes, ring, room, trim, write

def noise(n, lo, hi): return band(R.normal(0, 1, n + 2000), lo, hi)[1000:1000 + n]
def metal(f=1.):
    """A door panel struck by a bat: the thud of the blow, the sheet booming, and the loose things inside the door rattling after."""
    n = int(.42 * SR); t = np.arange(n) / SR; boom = [(1, 1, .16), (1.52, .7, .13), (2.17, .55, .1), (3.11, .4, .08), (4.36, .3, .055), (6.2, .2, .04)]; rattle = noise(n, 1400, 5200) * np.exp(-6.9 * t / .3) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * f * t + 2 * np.sin(17 * t)))) * np.minimum(1, t / .03)
    return mix((0, 1, knock(.04, 160 * f, 3800, .016)), (0, .95, ring(118 * f, boom, .4, 1.4)), (.002, .5, noise(n, 250, 2100) * np.exp(-6.9 * t / .1)), (.02, .13, rattle))
def shards(d, count, lo=2600, hi=8200):
    """Many small pieces of glass, each a short high note, thick at first and thinning out."""
    out = [(0, 0., np.zeros(int(d * SR)))]
    for _ in range(count): at = d * .8 * R.random() ** 2.1; out.append((at, .12 + .5 * R.random() * (1 - at / d), ring(lo + (hi - lo) * R.random(), [(1, 1, .03 + .04 * R.random()), (1.63, .5, .02)], .08)))
    return mix(*out)
def glass(f=1.): n = int(.2 * SR); t = np.arange(n) / SR; return mix((0, 1, knock(.03, 500, 9000, .012)), (0, .7, noise(n, 2200 * f, 9500) * np.exp(-6.9 * t / .16)), (.01, 1, shards(.75, 90)))
def crack(f=1.): return mix((0, 1, knock(.02, 900 * f, 8000, .007)), (.012, .6, knock(.015, 1600 * f, 9000, .005)), (.031, .4, knock(.012, 2000 * f, 9000, .004)), (0, .4, ring(240 * f, [(1, 1, .05), (2.3, .5, .03)], .08)), (.02, .25, shards(.18, 9)))
def clank(f=1.):
    """A bumper or a mirror on the ground: it lands, bounces, and settles faster and faster."""
    out, at, a = [], 0., 1.
    for k in range(6): out.append((at, a, mix((0, 1, ring(410 * f * (1 + .03 * R.normal()), [(1, 1, .09), (1.83, .7, .07), (2.71, .5, .05), (4.4, .35, .03)], .16, 1.1)), (0, .7, knock(.015, 900, 6500, .006))))); at += .17 * .68 ** k; a *= .62
    return mix(*out)
def swish(f=1.): n = int(.24 * SR); t = np.arange(n) / n; e = np.sin(np.pi * t ** .8) ** 3; return noise(n, 260 * f, 900 * f) * e + .5 * noise(n, 900 * f, 2600 * f) * e ** 2

put_takes('bash_metal', .55, [fade(trim(loud(room(metal(f), .1, .15))), .0004, .08) for f in (1., .86, 1.13, .94)])
put_takes('bash_glass', .55, [fade(trim(loud(room(glass(f), .1, .15))), .0004, .1) for f in (1., .88, 1.1)])
put_takes('bash_crack', .5, [fade(trim(loud(room(crack(f), .08, .1))), .0004, .04) for f in (1., .87)])
put_takes('bash_clank', .5, [fade(trim(loud(room(clank(f), .1, .15))), .0004, .08) for f in (1., .8, 1.24)])
put_takes('bash_swish', .35, [fade(loud(swish(f)), .004, .04) for f in (1., .88, 1.12)])
write()
