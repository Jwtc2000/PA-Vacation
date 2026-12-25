"""The sounds of Splat Creek Paintball (src/regions/pa/paint/): a marker's shot, a paintball bursting, one caught by the net, and the air horn that starts and ends a round.
All four are modelled here from nothing, like the menu sounds: a puff of air through a short barrel, a wet slap, a soft thump, and two reeds a little out of tune. No recordings, so nothing to credit.
usage: python tools/pa/make_paint_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import numpy as np
from own_sounds import R, SR, band, fade, knock, loud, mix, put_takes, ring, room, trim, write

def shot(f=1.):
    """Air let go behind a ball: a sharp puff, the barrel ringing hollow after it, and the bolt knocking back."""
    n = int(.11 * SR); t = np.arange(n) / SR; puff = band(R.normal(0, 1, n + 2000), 500 * f, 5200 * f)[1000:1000 + n] * np.exp(-6.9 * t / .05) * np.minimum(1, t / .0015)
    return mix((0, 1, puff), (0, .7, ring(310 * f, [(1, 1, .06), (2.05, .5, .04), (3.3, .22, .025)], .09, 1.2)), (.012, .35, knock(.03, 1200, 6500, .012)), (.03, .25, ring(150 * f, [(1, 1, .05)], .07)))
def splat(f=1.):
    """A gelatin shell giving way: a slap with no note, then the paint."""
    n = int(.09 * SR); t = np.arange(n) / SR; wet = band(R.normal(0, 1, n + 2000), 350 * f, 2600 * f)[1000:1000 + n] * np.exp(-6.9 * t / .06) * (1 + .6 * np.sin(2 * np.pi * 55 * t))
    return mix((0, 1, knock(.025, 700 * f, 7500, .009)), (.004, .8, wet), (.0, .5, ring(190 * f, [(1, 1, .035)], .05)))
def net(): n = int(.12 * SR); t = np.arange(n) / SR; return mix((0, 1, band(R.normal(0, 1, n + 2000), 150, 1100)[1000:1000 + n] * np.exp(-6.9 * t / .08)), (0, .5, ring(95, [(1, 1, .06)], .09)))
def horn(d=.75):
    """A hand-held air horn: two reeds a hair apart, bright and a bit rude, starting with a cough."""
    n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for f0, a in ((438, 1), (446, .8), (551, .35)):
        f = f0 * (1 - .05 * np.exp(-t * 40)); ph = 2 * np.pi * np.cumsum(f) / SR
        for k in range(1, 14): y += a * np.sin(k * ph + k) / k ** .8
    env = np.minimum(1, t / .02) * np.minimum(1, (d - t) / .07); return band(y, 380, 6500) * env + .12 * band(R.normal(0, 1, n + 2000), 1500, 6000)[1000:1000 + n] * env

put_takes('paint_shot', .5, [fade(trim(loud(room(shot(f), .1, .12))), .0004, .04) for f in (1., .93, 1.07, 1.02)])
put_takes('paint_splat', .5, [fade(trim(loud(room(splat(f), .08, .1))), .0004, .04) for f in (1., .85, 1.18)])
put_takes('paint_net', .4, [fade(trim(loud(net())), .001, .05)])
put_takes('paint_horn', .5, [fade(loud(room(horn(), .2, .5)), .002, .2)])
write()
