"""The sounds of Little River Road (src/regions/pa/backroads/): tires and shoes on gravel, and target practice: a small rifle, a bow, an arrow in a straw bale, and bullets on steel, paper and a tin can.
All are modelled here from nothing: gravel is thousands of tiny knocks, no two alike. No recordings, so nothing to credit.
usage: python tools/pa/make_gravel_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import numpy as np
from own_sounds import R, SR, band, fade, knock, loud, mix, put_loop, put_takes, ring, room, trim, write

def stones(n, rate, lo, hi):
    """Pebbles knocking together: short scraps of noise at random moments, most of them faint."""
    y = np.zeros(n + 4000); K = [knock(.012, lo * f, min(hi * f, 15000), .004 + .004 * R.random()) for f in R.uniform(.6, 1.7, 40)]
    for _ in range(int(rate * n / SR)): k = K[R.integers(len(K))]; i = R.integers(0, n); y[i:i + len(k)] += k * R.pareto(2.2) * .4
    return y[:n]
def tires(n):
    """A tire rolling: the crunch under it, a low rumble, and loose stones thrown against the car."""
    crunch = np.tanh(stones(n, 2600, 900, 5200) * .5); low = band(R.normal(0, 1, n + 4000), 45, 230)[2000:2000 + n]; hiss = band(R.normal(0, 1, n + 4000), 700, 3600)[2000:2000 + n]; ping = np.zeros(n + SR)
    for _ in range(int(n / SR * 1.6)): k = ring(R.uniform(700, 1900), [(1, 1, .05), (2.3, .5, .03)], .07); i = R.integers(0, n); ping[i:i + len(k)] += k * R.uniform(.1, .5)
    return crunch / crunch.std() + 1.1 * low / low.std() + .55 * hiss / hiss.std() + 1.2 * ping[:n]
def step(f=1.):
    """A boot: the heel digs in, then the sole rolls over."""
    n = int(.26 * SR); t = np.arange(n) / SR; env = np.exp(-((t - .03) / .022) ** 2) + .75 * np.exp(-((t - .125) / .045) ** 2); return np.tanh(stones(n, 5200, 800 * f, 5600 * f) * .7) * env + .3 * band(R.normal(0, 1, n + 2000), 90, 320)[1000:1000 + n] * np.exp(-6.9 * t / .09)
def rifle(f=1.):
    """A .22: a dry crack with little weight behind it, then the woods giving it back."""
    n = int(1.1 * SR); t = np.arange(n) / SR; crack = band(R.normal(0, 1, n + 2000), 500, 9000)[1000:1000 + n] * np.exp(-6.9 * t / (.05 * f)); body = band(R.normal(0, 1, n + 2000), 110, 700)[1000:1000 + n] * np.exp(-6.9 * t / .11); y = crack + .8 * body
    for d, g in ((.16, .10), (.29, .075), (.43, .05), (.62, .03)): i = int(d * f * SR); y[i:] += g * band(np.pad(body, 1000), 150, 1800)[1000:1000 + n - i] * 2
    return y
def bow(f=1.): return mix((0, 1, ring(118 * f, [(1, 1, .16), (2.02, .5, .09), (3.1, .25, .05)], .2, .6)), (0, .7, knock(.03, 500, 4200, .014)), (.012, .22, band(R.normal(0, 1, int(.22 * SR) + 2000), 1500, 6500)[1000:-1000] * np.hanning(int(.22 * SR))))
def straw(f=1.): return mix((0, 1, knock(.09, 120 * f, 900 * f, .05)), (.004, .5, np.tanh(stones(int(.12 * SR), 2500, 1800, 7000)) * np.exp(-np.arange(int(.12 * SR)) / SR * 40)))
def steel(f=1.): return mix((0, .5, knock(.01, 2500, 12000, .004)), (0, 1, ring(1180 * f, [(1, 1, .9), (1.59, .6, .6), (2.41, .5, .45), (3.33, .3, .3), (4.6, .18, .2)], 1.1)))
def can(f=1.): return mix((0, .8, knock(.02, 1200, 8000, .009)), (0, 1, ring(760 * f, [(1, 1, .09), (1.9, .8, .07), (2.7, .6, .05), (4.1, .4, .04)], .13)), (.11, .35, ring(690 * f, [(1, 1, .05), (2.2, .6, .04)], .07)), (.2, .2, ring(720 * f, [(1, 1, .05)], .07)))
def paper(f=1.): return mix((0, 1, knock(.02, 900 * f, 6500 * f, .008)), (.004, .35, knock(.04, 200, 900, .02)))

put_loop('gravel', .5, 'sfx', 2.6, .5, .16, tires)
put_takes('step_gravel', .5, [fade(trim(loud(step(f), .14)), .001, .05) for f in (1., .9, 1.1, .96, 1.05, .86)])
put_takes('rifle', .55, [fade(trim(loud(rifle(f))), .0002, .25) for f in (1., .94, 1.06)])
put_takes('bow', .5, [fade(trim(loud(room(bow(f), .06, .1))), .0008, .06) for f in (1., .95, 1.05)])
put_takes('arrow_hit', .5, [fade(trim(loud(straw(f))), .0006, .05) for f in (1., .88, 1.12)])
put_takes('plate', .45, [fade(trim(loud(steel(f))), .0004, .2) for f in (1., .9, 1.12)])
put_takes('can', .5, [fade(trim(loud(can(f))), .0004, .05) for f in (1., 1.1, .92)])
put_takes('paper_hit', .4, [fade(trim(loud(paper(f))), .0004, .04) for f in (1., 1.12, .9)])
write()
