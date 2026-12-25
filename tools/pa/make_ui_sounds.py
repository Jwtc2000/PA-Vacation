"""The sounds of our own menus, phone and rewards: writes public/assets/snd/ours/ with its list, sounds.json, which takes the place of the original game's recordings (src/audio/sound.ts).
Most are modelled here from nothing: a struck piece of driftwood, a cedar bar, a brass buoy bell and a drop of water, each a handful of vibrations dying away at their own speeds.
They share one scale, the G major pentatonic of the title music, so that nothing clashes with it. Going forward rises, going back falls, a refusal is a knock with no note.
Things that exist (a camera, a till, a crab leg, a splash) are cut from public domain Freesound recordings, taken from the research copy at
https://huggingface.co/datasets/Fhrozen/FSD50k; anything that is not CC0 stops the build. Records go to docs/sounds.json, docs/assets.json and public/assets/credits.json.
Run it after make_sounds.py, which rewrites the records of every Freesound clip.
usage: python tools/pa/make_ui_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import json, pathlib, subprocess, sys, urllib.request
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
SR = 44100; BASE = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/'
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd/ours'); out.mkdir(parents=True, exist_ok=True)
R = np.random.default_rng(98362)  # downtown's zip code: the same sounds every time
G4 = 392.0; note = lambda n: G4 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + n // 5)  # the n-th step of the scale, 0 is the G above middle C

def band(x, hp, lp): return sosfiltfilt(butter(2, [hp, lp], 'band', fs=SR, output='sos'), x)
def ring(f, modes, dur, bend=0.):
    """Vibrations that start together: (times the pitch, loudness, seconds to fall by 60 dB). Real things are never quite even, so each is a hair off."""
    t = np.arange(int(dur * SR)) / SR; y = np.zeros(len(t))
    for r, a, d in modes:
        q = f * r * (1 + R.normal(0, .0015))
        if q < 17000: y += a * (1 + R.normal(0, .06)) * np.exp(-6.9 * t / d) * np.sin(2 * np.pi * (q * t + bend * q * np.exp(-t * 90) / -90) + R.uniform(0, .4))
    return y * np.minimum(1, t / .0006)
def knock(dur, lo, hi, d):
    """The moment of contact: a very short scrap of noise."""
    n = int(dur * SR); t = np.arange(n) / SR; return band(R.normal(0, 1, n + 2000), lo, hi)[1000:1000 + n] * np.exp(-6.9 * t / d)
def mix(*L):
    """Puts sounds on one line: (seconds, loudness, sound)."""
    n = max(int(a * SR) + len(x) for a, _, x in L); y = np.zeros(n)
    for a, g, x in L: i = int(a * SR); y[i:i + len(x)] += g * x
    return y
def room(x, wet=.16, d=.22):
    """A small wooden room, so that nothing sounds like it happens inside a computer."""
    n = int(d * SR); t = np.arange(n) / SR; ir = R.normal(0, 1, n) * np.exp(-6.9 * t / d) * np.minimum(1, t / .006); ir = band(np.pad(ir, 800), 250, 5200)[800:-800]; ir /= np.sqrt((ir ** 2).sum())
    N = len(x) + n; w = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N); return np.pad(x, (0, n)) + wet * w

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

def fetch(path):
    f = cache / path.replace('/', '_')
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(BASE + path, headers={'User-Agent': 'pa-data-fetch/0.1'}), timeout=120).read())
    return f
INFO = {i: dict(v, set=s) for s in ('dev', 'eval') for i, v in json.loads(fetch(f'metadata/{s}_clips_info_FSD50K.json').read_text('utf8')).items()}
used: dict = {}
def load(i, name):
    v = INFO[str(i)]; assert 'publicdomain/zero' in v['license'], f'{i}: {v["license"]}'; used.setdefault(i, [])
    if name not in used[i]: used[i].append(name)
    x, sr = sf.read(fetch(f'clips/{v["set"]}/{i}.wav'), dtype='float64'); x = x.mean(1) if x.ndim > 1 else x; return x if sr == SR else resample_poly(x, SR, sr)
def fade(x, a, b): x = x.copy(); a, b = max(2, int(a * SR)), min(int(b * SR), len(x) // 2); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 2; return x
def loud(x, rms=.2, peak=.85):  # as tools/pa/make_sounds.py does it: the loudest tenth of a second, with peaks rounded off
    w = int(.1 * SR); e = np.sqrt(np.convolve(np.pad(x, w) ** 2, np.ones(w) / w, 'same').max()); y = x * rms / e; a = np.abs(y); return np.where(a > .6, np.sign(y) * (.6 + (peak - .6) * np.tanh((a - .6) / (peak - .6))), y)
def trim(x):  # nothing after the last thing that can be heard
    k = np.nonzero(np.abs(x) > np.abs(x).max() * .003)[0]; return x[:k[-1] + 1]
def save(x, f): p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '4', str(out / f)], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), capture_output=True); assert not p.returncode, p.stderr

old = out / 'sounds.json'
S = json.loads(old.read_text('utf8'))['s'] if old.exists() else {}
def put_takes(name, g, L):
    for f in S.get(name, {}).get('f', []): (out.parent / f).unlink(missing_ok=True)
    for i, x in enumerate(L): save(x, f'{name}{i}.mp3')
    S[name] = dict(f=[f'ours/{name}{i}.mp3' for i in range(len(L))], v=g)
for name, (g, L) in MADE.items(): put_takes(name, g, [fade(trim(loud(room(f(), *((.05, .1) if name == 'ui_type' else ())))), .0004, .05) for f in L])
for name, (g, L, hp, lp) in TAKEN.items(): put_takes(name, g, [fade(loud(band(load(i, name), hp, lp)[int(a * SR):int(b * SR)]), .003, .12 if b - a < 1 else .5) for i, a, b in L])
old.write_text(json.dumps(dict(s=S), separators=(',', ':')), 'utf8')

# the records, added after the ones that are there (CONTRIBUTING-PA rule 7)
def put(path, key, new, mine):
    p = pathlib.Path(path); raw = p.read_text('utf8'); d = json.loads(raw); l = d if key is None else d[key]; l[:] = [r for r in l if not mine(r)] + new; asc = '\\u' in raw
    p.write_text((json.dumps(d, indent=1, ensure_ascii=asc) if '\n' in raw.strip() else json.dumps(d, ensure_ascii=asc, separators=((', ', ': ') if '": ' in raw else (',', ':')))) + raw[len(raw.rstrip()):], 'utf8')
LU = 'https://creativecommons.org/publicdomain/zero/1.0/'; page = lambda i: f'https://freesound.org/s/{i}/'; T = lambda i: INFO[str(i)]['title']; U = lambda i: INFO[str(i)]['uploader']; mine = {page(i) for i in used}
put('docs/sounds.json', None, [dict(file=T(i), author=U(i), license='CC0 1.0', licenseUrl=LU, page=page(i), used=[f'ours/{n}' for n in u]) for i, u in used.items()], lambda r: r['page'] in mine)
put('docs/assets.json', None, [dict(id=f'freesound {i}', use='sound ' + ', '.join(f'ours/{n}' for n in u), title=T(i), source=page(i), license='CC0 1.0', licenseUrl=LU, authors=[U(i)], changes='cut, filtered, levelled and converted to MP3') for i, u in used.items()], lambda r: r['id'] in {f'freesound {i}' for i in used})
put('public/assets/credits.json', 'sounds', [dict(id=T(i), authors=[U(i)], license='CC0 1.0', source=page(i)) for i in used], lambda r: r['source'] in mine)
print(len(S), 'sounds,', sum(len(m['f']) for m in S.values()), 'files,', len(used), 'recordings,', sum((out.parent / f).stat().st_size for m in S.values() for f in m['f']) // 1024, 'KB')
