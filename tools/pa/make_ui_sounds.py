"""The sounds of our own menus, phone and rewards: writes public/assets/snd/ours/ with its list, sounds.json, which takes the place of the original game's recordings (src/audio/sound.ts).
Most are modelled here from nothing: a struck piece of driftwood, a cedar bar, a brass buoy bell and a drop of water, each a handful of vibrations dying away at their own speeds.
They share one scale, the G major pentatonic of the title music, so that nothing clashes with it. Going forward rises, going back falls, a refusal is a knock with no note.
Things that exist (a camera, a till, a crab leg, a splash) are cut from public domain Freesound recordings, taken from the research copy at
https://huggingface.co/datasets/Fhrozen/FSD50k; anything that is not CC0 stops the build. Records go to docs/sounds.json, docs/assets.json and public/assets/credits.json.
Run it after make_sounds.py, which rewrites the records of every Freesound clip.
usage: python tools/pa/make_ui_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import numpy as np
from own_sounds import R, SR, band, fade, knock, load, loud, mix, put_takes, ring, room, trim, write
G4 = 392.0; note = lambda n: G4 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + n // 5)  # the n-th step of the scale, 0 is the G above middle C

# what things are made of
def drift(f=420., d=.055, hard=1.): return mix((0, 1, ring(f, [(1, 1, d), (1.72, .5, d * .7), (2.63, .32, d * .5), (3.9, .16 * hard, d * .3)], .16, .03)), (0, .32 * hard, knock(.03, 900, 7000, .012)))  # a tap on driftwood: hardly a note
def cedar(n, d=.42, hard=1.): f = note(n); return mix((0, 1, ring(f, [(1, 1, d), (3.93, .22 * hard, d * .28), (9.4, .07 * hard, d * .1)], d * 1.25)), (0, .16 * hard, knock(.03, 500, 5000, .014)))  # a tuned bar, struck with a soft mallet
def brass(n, d=1.6, hard=1.): f = note(n) / 2; return mix((0, 1, ring(f, [(1, .45, d), (2, 1, d * .8), (2.4, .42, d * .6), (3, .3, d * .45), (4, .34, d * .4), (5.33, .16 * hard, d * .22), (6.67, .1 * hard, d * .15)], d)), (0, .06 * hard, knock(.02, 2500, 11000, .01)))  # a bell on a buoy
def drop(n, d=.11):  # a drop: the bubble it leaves shrinks, so the note runs upwards
    t = np.arange(int(d * 1.6 * SR)) / SR; f = note(n); return np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * np.minimum(1, t / d) ** 2)) / SR) * np.exp(-6.9 * t / d) * np.minimum(1, t / .003)
def rope(d, up): t = np.arange(int(d * SR)) / SR; x = R.normal(0, 1, len(t) + 2000); a, b = band(x, 500, 1500)[1000:1000 + len(t)], band(x, 1500, 5000)[1000:1000 + len(t)]; k = t / d if up else 1 - t / d; return (a * (1 - k) + b * k * .8) * np.sin(np.pi * t / d) ** 2  # a sail or a page moving

MADE = {  # name: (loudness in the game, takes)
 'ui_click': (.5, [lambda f=f: drift(f, .05) for f in (430, 455, 410, 470)]),
 'ui_type': (.42, [lambda f=f: drift(f, .028, .7) for f in (760, 820, 700, 880, 790, 740)]),
 'ui_open': (.45, [lambda a=a, b=b: mix((0, .3, rope(.17, True)), (.02, .55, cedar(a, .2, .6)), (.085, .8, cedar(b, .3, .6))) for a, b in ((0, 2), (0, 3))]),
 'ui_close': (.42, [lambda a=a, b=b: mix((0, .26, rope(.15, False)), (.01, .6, cedar(a, .18, .6)), (.075, .7, cedar(b, .24, .6))) for a, b in ((2, 0), (3, 0))]),
 'ui_good': (.5, [lambda: mix((0, .7, cedar(2, .35)), (.09, 1, cedar(5, .55)))]),
 'ui_found': (.5, [lambda a=a: mix((0, .55, drop(a + 4)), (.07, .7, drop(a + 7)), (.14, .55, cedar(a + 5, .6, .6)), (.14, .2, brass(a + 5, 1.1, .5))) for a in (0, 1)]),
 'ui_msg': (.36, [lambda: mix((0, .7, brass(5, 1., .7)), (.13, 1, brass(7, 1.5, .7)))]),
 'ui_bad': (.45, [lambda f=f: mix((0, 1, drift(f, .09, .5)), (.1, .8, drift(f * .9, .1, .4))) for f in (190, 178)]),
 'ui_fail': (.5, [lambda: mix((0, .8, cedar(-1, .3, .8)), (.13, .8, cedar(-3, .34, .7)), (.27, 1, cedar(-5, .6, .6)))]),
 # the five lines of the logo, water to peak
 'ui_mission': (.5, [lambda: mix(*[(i * .095, .62 + i * .07, cedar(n, .5 + i * .08)) for i, n in enumerate((0, 2, 3, 5, 7))], (.38, .5, brass(7, 2.4)), (.38, .28, cedar(3, 1.)), (.38, .28, cedar(5, 1.)))]),
 'ui_bell': (.5, [lambda: mix((0, 1, brass(0, 3.2)), (.34, .7, brass(0, 3.)))]),
 'ui_elevator': (.45, [lambda: mix((0, 1, brass(5, 1.6, .6))), lambda: mix((0, .8, brass(5, 1.2, .6)), (.3, 1, brass(3, 1.6, .6)))]),
 'ui_scooter': (.5, [lambda: mix((0, 1, drift(230, .11)), (.055, .55, drift(340, .07)), (.12, .3, drift(260, .06)))]),
 'ui_hoop': (.55, [lambda: mix((0, .5, rope(.22, False)), (.05, .8, drop(5)), (.12, .9, cedar(5, .5)), (.19, .8, cedar(7, .6)))]),
 # the bar that puzzles and scores play at other pitches (Sound.roy and Sound.pluck): it has to be 284 Hz, like the one it replaces
 'roy_note': (.6, [lambda: mix((0, 1, ring(284, [(1, 1, .6), (3.93, .24, .17), (9.4, .06, .05)], .8)), (0, .12, knock(.03, 500, 5000, .014)))]),
 'roy_ping': (.45, [lambda: brass(5, 1.4, .6), lambda: brass(6, 1.4, .6)]),
 'roy_buzz': (.5, [lambda f=f: mix(*[(i * .052, 1 - i * .1, drift(f, .06, 1.2)) for i in range(4)]) for f in (150, 165)]),
 'roy_pop': (.5, [lambda n=n: drop(n, .06) for n in (3, 5, 6)]),
 'roy_fanfare': (.5, [lambda L=L: mix(*[(t, .8, cedar(n, .55, 1.2)) for t, n in L], (L[-1][0], .5, brass(L[-1][1], 2.6)), (L[-1][0], .4, cedar(L[-1][1] - 3, .9))) for L in ([(0, 3), (.12, 3), (.24, 5), (.42, 4), (.54, 7)], [(0, 0), (.12, 3), (.24, 5), (.36, 3), (.48, 5), (.62, 8)])]),
 # people talking in a speech bubble: a murmur of low, soft wood, higher or lower by who speaks
 **{f'voice_{k}': (.5, [lambda L=L, u=u: mix(*[(i * .085 + R.uniform(0, .02), .8 - i * .12, cedar(n + u, .15, .25)) for i, n in enumerate(L)]) for L in ((0, 1), (1, 0), (0, 2, 1), (2, 0), (0, 1, 0))]) for k, u in (('m', -4), ('f', 0))},
}
# name: (loudness in the game, [(clip, start, end)], high pass, low pass)
TAKEN = {
 'ui_shutter': (.6, [(155385, 3.1, 3.5), (271010, .72, 1.35), (390620, .95, 1.35)], 200, 12000), 'ui_cash': (.5, [(351304, .48, 1.9), (209578, .22, 1.5)], 250, 12000), 'ui_spend': (.45, [(334937, 1.17, 1.9), (391951, .28, .95), (391951, 2.98, 3.6)], 300, 12000),
 'ui_eat': (.5, [(420463, .08, .7), (420463, 1.1, 1.7), (398764, 0, .5)], 200, 11000), 'ui_splash': (.6, [(391948, 0, .6), (398038, 0, .7), (386440, .83, 1.25), (386440, 2.22, 2.65)], 120, 10000), 'ui_ball': (.6, [(88499, 2.42, 2.72), (88499, 3.37, 3.67), (88499, 3.97, 4.27)], 60, 9000),
}

for name, (g, L) in MADE.items(): put_takes(name, g, [fade(trim(loud(room(f(), *((.05, .1) if name == 'ui_type' else ())))), .0004, .05) for f in L])
for name, (g, L, hp, lp) in TAKEN.items(): put_takes(name, g, [fade(loud(band(load(i, name), hp, lp)[int(a * SR):int(b * SR)]), .003, .12 if b - a < 1 else .5) for i, a, b in L])
write()
