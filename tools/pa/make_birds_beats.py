"""A morning's birds, and the two drum loops: the staring contest's (130 beats a minute) and the dance floor's (120). In place of the original game's three recordings, into public/assets/snd/ours/.
The birds are four public domain Freesound recordings laid over each other: a dawn far off, two singers near by, and a call from Bellingham, across the water. The drums and their notes are modelled here from nothing.
usage: python tools/pa/make_birds_beats.py <cache dir>   (see own_sounds.py)"""
import numpy as np
from own_sounds import DONE, R, S, SR, band, load, put_loop, save, write

# The birds -----------------------------------------------------------------
def birds(n):
    y = np.zeros(n); far = band(load(392635, 'birds'), 900, 9000); f = 2 * SR; u = np.sin(np.linspace(0, np.pi / 2, f))
    a = 0
    while a < n:  # the dawn goes round, each time laid under the end of the last
        x = far.copy(); x[:f] *= u; x[-f:] *= u[::-1]; k = min(len(x), n - a); y[a:a + k] += x[:k] / far.std(); a += len(x) - f
    for i, g, hp, at in ((184870, .9, 1400, (5, 27)), (182529, .75, 1600, (14, 37)), (372897, .8, 1200, (21,))):
        x = band(load(i, 'birds'), hp, 9500)[:9 * SR]; k = min(SR // 2, len(x) // 3); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
        x /= np.sqrt(np.sort(x ** 2)[-len(x) // 5:].mean())  # by its singing, not its pauses
        for t in at: a = int(t * SR); m = min(len(x), n - a); y[a:a + m] += g * 1.6 * x[:m]
    air = band(R.normal(0, 1, n + 4000), 180, 1400)[2000:2000 + n]; k = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(np.fft.rfft(y) / np.sqrt(1 + (k / 3200) ** 4), n)  # as through a stand of trees, with a breath of air in it
    return y / y.std() + .3 * air / air.std()

# The drums -----------------------------------------------------------------
def env(d, k): t = np.arange(int(d * SR)) / SR; return t, np.exp(-t * k)
def kick(d=.34, f=46, click=.35, drop=150): t, e = env(d, 11); return np.sin(2 * np.pi * (f * t + drop / 38 * (1 - np.exp(-38 * t)))) * e * np.minimum(1, t / .001) + click * band(R.normal(0, 1, len(t) + 400), 1500, 7000)[200:-200] * np.exp(-t * 260)
def clap(d=.26): t, _ = env(d, 1); e = sum(np.where(t >= a, np.exp(-(t - a) * k), 0) for a, k in ((0, 220), (.011, 220), (.021, 24))); return band(R.normal(0, 1, len(t) + 400), 900, 6500)[200:-200] * e * .75
def hat(d=.05, k=95): t, e = env(d, k); return band(R.normal(0, 1, len(t) + 400), 7000, 15000)[200:-200] * e
def snare(d=.3): t, e = env(d, 17); return .7 * np.sin(2 * np.pi * (185 * t + 1.2 * (1 - np.exp(-60 * t)))) * np.exp(-t * 26) + .9 * band(R.normal(0, 1, len(t) + 400), 1200, 9000)[200:-200] * e
def saw(f, t, cut):  # a soft saw: few overtones, so that it is warm and not sharp
    return sum(np.sin(2 * np.pi * f * k * t + k) / k * np.exp(-f * k / cut) for k in range(1, 14) if f * k < 9000)
def note(m): return 440 * 2 ** ((m - 69) / 12)
class Loop:
    def __init__(s, bpm, bars): s.b = 60 / bpm; s.n = round(bars * 4 * s.b * SR); s.y = np.zeros(s.n)
    def at(s, beat, x, g=1.): i = (int(beat * s.b * SR) + np.arange(len(x))) % s.n; np.add.at(s.y, i, g * x)  # what rings past the end is heard at the start
    def duck(s, beats, depth=.65, k=9):  # everything so far makes room for the kick
        t = np.arange(s.n) / SR; g = np.ones(s.n)
        for b in beats: d = (t - b * s.b) % (s.n / SR); g = np.minimum(g, 1 - depth * np.exp(-d * k))
        s.y *= g
def dance():
    L = Loop(120, 4); CH = [(57, 60, 64, 67), (53, 57, 60, 64), (60, 64, 67, 71), (55, 59, 62, 69)]; BASS = [33, 29, 36, 31]
    for bar, (c, b) in enumerate(zip(CH, BASS)):
        for q in (0, .75, 1.5, 2.5, 3.25):
            t, e = env(.42, 8); L.at(bar * 4 + q, sum(saw(note(m) * d, t, 2200) for m in c for d in (.997, 1.003)) * e * np.minimum(1, t / .004), .16)
        for q, up in ((.5, 0), (1.5, 0), (2.25, 12), (2.5, 0), (3.5, 7)): t, e = env(.3, 7); L.at(bar * 4 + q, (np.sin(2 * np.pi * note(b + 12 + up) * t) + .5 * saw(note(b + 12 + up), t, 700)) * e * np.minimum(1, t / .004), .3)
    L.duck(range(16))
    for i in range(16): L.at(i, kick(), .85); L.at(i + .5, hat(.13, 28), .8)
    for i in range(1, 16, 2): L.at(i, clap(), 1.1)
    for i in range(64):
        if i % 4 != 2: L.at(i / 4 + (.03 if i % 2 else 0), hat(), .26 + .18 * (i % 4 == 3))
    for q, g in ((15.25, .3), (15.5, .4), (15.75, .55)): L.at(q, snare(.16), g)
    return L.y
def stare():
    L = Loop(130, 4)
    for q, m, d in ((0, 29, 2.4), (2.75, 29, 1.1), (4, 29, 1.6), (6.5, 32, 1.4), (8, 27, 2.4), (10.75, 27, 1.1), (12, 25, 1.8), (14.5, 28, 1.3)):  # long low notes, each with a push at the front
        t, e = env(d * L.b, 1.6); f = note(m + 7); L.at(q, np.tanh(4 * np.sin(2 * np.pi * (f * t + 1.1 * (1 - np.exp(-40 * t)))) * e) * np.minimum(1, t / .002) * np.minimum(1, (t[-1] - t) / .02), .36)
    for bar in range(4):  # a bell that never quite settles
        for q, m in ((0, 72), (.75, 73), (1.5, 68), (2.5, 67), (3.25, 65 if bar % 2 else 64)): t, e = env(1., 5); f = note(m); L.at(bar * 4 + q, (np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 3.51 * t))) * e, .24)
    for q in (0, 2.75, 4, 6.5, 8, 10.75, 12, 13.5, 14.5): L.at(q, kick(.3, 50, .8, 190), .7)
    for q in (2, 6, 10, 14): L.at(q, snare(), .95); L.at(q, clap(), .8)
    for i in range(32): L.at(i / 2, hat(), .5 + .15 * (i % 2 == 0))
    for q0, n, w in ((3.5, 6, .5), (7, 4, .5), (11, 8, 1.), (15, 12, 1.)):
        for k in range(n): L.at(q0 + w * k / n, hat(.035, 130), .25 + .4 * k / n)
    return L.y

put_loop('birds', .5, 'amb', 44, 2, .07, birds)
for name, y in (('beat_dance', dance()), ('beat_mog', stare())):
    y = np.tanh(y / np.sqrt((y ** 2).mean()) * .19 / .75) * .75; save(np.concatenate([y, y[:int(.2 * SR)]]), f'{name}0.mp3'); DONE.add(name); S[name] = dict(f=[f'ours/{name}0.mp3'], v=.5); print(name, len(y) / SR)
write()
