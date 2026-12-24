"""Port Angeles' own sounds: cuts them out of public domain (CC0) Freesound recordings and writes public/assets/snd/pa/ with its list, sounds.json.
The recordings come from FSD50K, the research copy of Freesound, because it can be downloaded one clip at a time without an account:
https://huggingface.co/datasets/Fhrozen/FSD50k. Its lists give each clip's title, uploader and license; anything that is not CC0 stops the build.
It also adds one record a clip to docs/sounds.json, docs/assets.json and public/assets/credits.json, after what is there (CONTRIBUTING-PA rule 7).
usage: python tools/pa/make_sounds.py <cache dir>   (needs numpy, scipy, soundfile, and ffmpeg on the PATH)"""
import json, pathlib, subprocess, sys, urllib.request
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, stft, istft, resample_poly
SR = 44100; BASE = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/'; CC0 = 'publicdomain/zero'
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd/pa'); out.mkdir(parents=True, exist_ok=True)

# Loops: name: (clip, start, seconds, high pass, low pass, gain, bus)
LOOPS = {
 'surf': (372020, 1.5, 23, 60, 9000, .6, 'amb'), 'harbour': (254130, 1.2, 22, 90, 9000, .5, 'amb'), 'town': (319184, .5, 26, 70, 7000, .5, 'amb'), 'drizzle': (387225, .5, 13, 150, 12000, .5, 'amb'), 'puddles': (202898, 1, 15, 150, 12000, .45, 'amb'),
 'creek': (405138, .5, 14, 120, 10000, .5, 'amb'), 'ferry': (328615, 1, 17, 28, 3000, .8, 'amb'),
 'road': (184609, 1, 17, 90, 9000, .7, 'sfx'),
}
# Engines, from recordings made while driving: kind: [(clip, start, end, firings a second at the start, firings a turn)]. src/regions/pa/motor.ts plays whichever stretch was running at the speed it needs.
DRIVES = {
 # an ordinary car pulling through its gears, recorded inside it, and another settling to idle after it starts
 'car': [(362943, 11.7, 19.9, 58, 2), (152661, 2.2, 5.4, 58, 2), (152661, 6.4, 8.25, 122, 2), (152661, 9.2, 13.6, 103, 2), (152661, 16.7, 20.5, 126, 2), (152661, 21.6, 25.1, 112, 2), (362938, 1.85, 3.4, 90, 2), (362938, 3.75, 5.75, 112, 2), (362938, 6.55, 7.75, 67, 2)],
 # an old Mazda with the microphone under the hood
 'old': [(19025, 1.1, 10.3, 66, 2), (19024, 2.45, 3.95, 62, 2), (19024, 6.45, 10, 58, 2), (19024, 11.9, 13.9, 78, 2), (19024, 15.4, 16.2, 97, 2)],
 # a Mercedes 190E 2.3-16 pulling up to the redline and running down again, by the headlight and behind the exhaust
 'sport': [(162515, .2, 8, 34.4, 2), (162499, 1.2, 4.1, 65, 2), (162501, .1, 2.15, 62, 2), (162502, .1, 3.7, 228, 2)],
 # a V8 Holden pickup, from behind
 'v8': [(143601, 4.5, 7.1, 58, 4), (143601, 7.3, 10.2, 52, 4), (143599, .1, 2.6, 52, 4)],
 # three heavy trucks: one waiting at a light, one driving away, one working its way out of the dirt
 'truck': [(125169, .1, 3.5, 36.2, 3), (125169, 4, 6, 62, 3), (134898, 1.8, 8.8, 64, 3), (331336, 1.7, 5.2, 115, 4), (331336, 8.6, 12, 125, 4)],
}
CREDITED = {19024, 19025, 143599, 143601} # CC BY 3.0: used with credit; everything else is CC0
# One-shots: name: (gain, [(clip, (start, end) pairs, or a number of footfalls to find, seconds each)], high pass, low pass, denoise)
SHOTS = {
 'step_concrete': (.4, [(431902, 5, .3), (219673, 7, .3), (272380, 4, .3)], 110, 9000, 1), 'step_grass': (.34, [(48248, 8, .36), (335176, 6, .38)], 150, 9000, 1), 'step_dirt': (.36, [(353799, 6, .5), (398778, 8, .4)], 110, 10000, 0),
 'step_dock': (.36, [(275252, 8, .42), (405114, 5, .38)], 45, 7000, 1), 'step_wet': (.2, [(404472, 10, .34), (48248, 4, .34)], 400, 11000, 1),
 'gull': (.5, [(73497, [(0, 1.9), (1.75, 3.65)]), (318092, [(1.9, 6), (6.9, 13.4)]), (331685, [(2.8, 5.6), (6.4, 10), (10.4, 14.2), (15.4, 18.4), (18.5, 21.4), (24.8, 27.5)])], 600, 9500, 0),
 'songbird': (.3, [(394851, [(5.4, 9.8), (13.6, 16.2)]), (394850, [(1.2, 4), (16.8, 19.2)])], 1500, 11000, 1), 'eagle': (.4, [(39338, [(3, 4.2), (4.15, 5)])], 1300, 10000, 1), 'owl': (.5, [(398734, [(1, 3.6), (1.3, 2.2)])], 250, 1500, 1),
 'fardog': (.35, [(35296, [(.4, 4), (7.2, 9.4), (11.6, 15.4)]), (317538, [(.2, 1.9), (6.4, 7.9), (9.5, 11.9)])], 250, 3500, 1),
 'rigging': (.35, [(179906, [(0, 5.8), (6, 9.8)]), (179900, [(3, 8.6)]), (181936, [(.5, 3.4), (4.4, 9.4), (15, 18.2)])], 350, 11000, 0),
 'buoy': (.35, [(353233, [(.05, 4)]), (353232, [(.3, 2.85)])], 150, 6000, 0), 'foghorn': (.6, [(371290, [(.15, 4.6)]), (99630, [(0, 7.9)])], 60, 1600, 0), 'ferryhorn': (.8, [(261847, [(.1, 3.35)]), (398415, [(.15, 5.8)])], 50, 4000, 0),
 'busdoor': (.4, [(379372, [(0, 1.98)]), (379373, [(1.2, 3.6)])], 150, 9000, 0), 'airbrake': (.35, [(393663, [(.25, 2.4)]), (379368, [(0, .37)])], 200, 9000, 0),
 'cardoor': (.5, [(387983, [(2.65, 3.25)]), (387981, [(2.3, 2.68)]), (411526, [(1.55, 2.2), (4.2, 4.9), (6.85, 7.6)])], 60, 9000, 0), 'caropen': (.35, [(387983, [(.35, .75)]), (387981, [(.15, .6)]), (411526, [(2.8, 3.7)])], 100, 9000, 0), 'starter': (.4, [(410137, [(2.8, 3.95)])], 100, 7000, 1),
 # each entry is one car's horn: a short tap, or a longer one
 'horn': (.4, [(331540, [(1.7, 2.35), (4.15, 5)]), (431841, [(.35, .85), (1.85, 2.55)]), (164626, [(.8, 1.65)]), (433578, [(0, .8)])], 200, 7000, 0),
 'thud': (.55, [(164220, [(.2, .55)]), (164219, [(.12, .42)]), (363181, [(.88, 1.38), (1.38, 1.8)]), (411526, [(.35, .9)])], 60, 8000, 0),
 'smash': (.8, [(346299, [(3.5, 6.4)]), (426021, [(1.36, 3.1)])], 40, 11000, 0),
}

def fetch(path):
    f = cache / path.replace('/', '_')
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(BASE + path, headers={'User-Agent': 'pa-data-fetch/0.1'}), timeout=120).read())
    return f
INFO = {i: dict(v, set=s) for s in ('dev', 'eval') for i, v in json.loads(fetch(f'metadata/{s}_clips_info_FSD50K.json').read_text('utf8')).items()}
used: dict = {}
def load(i, name):
    v = INFO[str(i)]; assert CC0 in v['license'] or i in CREDITED and 'licenses/by/3.0' in v['license'], f'{i}: {v["license"]}'
    if name not in used.setdefault(i, []): used[i].append(name)
    x, sr = sf.read(fetch(f'clips/{v["set"]}/{i}.wav'), dtype='float64'); x = x.mean(1) if x.ndim > 1 else x; return x if sr == SR else resample_poly(x, SR, sr)
def band(x, hp, lp): return sosfiltfilt(butter(2, [hp, lp], 'band', fs=SR, output='sos'), x)
def clean(x):
    """Takes a steady hiss out: each frequency is turned down where it is no louder than it is in the clip's quiet moments."""
    n = 1024; _, _, Z = stft(x, SR, nperseg=n, noverlap=n * 3 // 4); m = np.abs(Z); floor = np.quantile(m, .3, axis=1, keepdims=True) * 1.8; g = np.clip(1 - (floor / (m + 1e-12)) ** 2, .06, 1); g = np.apply_along_axis(lambda r: np.convolve(r, np.ones(3) / 3, 'same'), 1, g); return istft(Z * g, SR, nperseg=n, noverlap=n * 3 // 4)[1][:len(x)]
def fade(x, a=.004, b=.06): x = x.copy(); a, b = min(int(a * SR), len(x) // 4), min(int(b * SR), len(x) // 2); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 2; return x
def loud(x, peak=.85, rms=.2):
    """Same loudness from one take to the next: the loudest tenth of a second sets it, and the peak is a limit."""
    w = min(len(x), int(.1 * SR)); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max()); return x * min(rms / max(e, 1e-6), peak / max(np.abs(x).max(), 1e-6))
def hits(x, n, d):
    h = 256; e = np.sqrt(np.convolve(x ** 2, np.ones(1024) / 1024, 'same'))[::h]; w = int(d * SR / h); c = e.copy(); o = []
    while len(o) < n and c.max() > e.max() * .12:
        k = j = int(c.argmax())
        while j > 1 and k - j < w // 4 and e[j - 1] > e[k] * .15: j -= 1
        if j * h + int(d * SR) <= len(x): o.append(j)
        c[max(0, k - w):k + w] = 0
    return [x[max(0, j * h - 300):j * h + int(d * SR)] for j in sorted(o)]
def save(x, f, *q): p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', *q, str(out / f)], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), capture_output=True); assert not p.returncode, p.stderr

old = out / 'sounds.json'  # only this script's own files: the songs of the music app are in the same folder
for f in (n for m in json.loads(old.read_text('utf8'))['s'].values() for n in m['f']) if old.exists() else []: (out / f.removeprefix('pa/')).unlink(missing_ok=True)
man = {}; AT = .1
for name, (i, a, L, hp, lp, g, bus) in LOOPS.items():
    # the last second runs into the first one, and a little of the start is repeated after the end so that the join is never at the edge of the file
    x = band(load(i, name), hp, lp)[int(a * SR):]; f = SR if L > 6 else SR // 3; n = int(L * SR); assert len(x) >= n + f, f'{name} is too short: {len(x) / SR:.1f}s'; t = np.linspace(0, 1, f); y = x[:n].copy(); y[:f] = y[:f] * np.sqrt(t) + x[n:n + f] * np.sqrt(1 - t)
    e = np.sqrt((y ** 2).mean()); y *= min(.14 / e, .9 / np.abs(y).max()); save(np.concatenate([y, y[:int(.3 * SR)]]), f'{name}.mp3', '-b:a', '64k'); man[name] = dict(f=[f'pa/{name}.mp3'], v=g, loop=bus, at=AT, len=n / SR)
for name, (g, src, hp, lp, hiss) in SHOTS.items():
    fs = []
    for i, cut, *d in src:
        x = load(i, name); x = band(x, hp, lp); x = clean(x) if hiss else x
        for y in (hits(x, cut, d[0]) if d else [x[int(a * SR):int(b * SR)] for a, b in cut]): f = f'{name}{len(fs)}.mp3'; s = len(y) / SR; save(loud(fade(y, .003 if s < 1 else .03, s * .4 if s < .6 else .25)), f, '-q:a', '5'); fs.append('pa/' + f)
    man[name] = dict(f=fs, v=g); print(name, len(fs), flush=True)

def turns(x, f0):
    """The clip as the crankshaft saw it: follows the firing frequency from f0 and returns, for each sample, how many firings there have been, and the frequency."""
    n = 4096; h = 256; F, t, Z = stft(x, SR, nperseg=n, noverlap=n - h, nfft=n * 4); A = np.abs(Z); f = f0; tr = []
    for k in range(A.shape[1]):
        w = np.abs(F - f) < max(3.5, f * .05); f = .5 * f + .5 * F[w][A[w, k].argmax()]; tr.append(f)
    f = np.interp(np.arange(len(x)) / SR, t, np.convolve(np.pad(tr, 6, 'edge'), np.ones(13) / 13, 'valid')); ph = np.cumsum(f) / SR
    # what is left between that and the recording itself, so that every firing falls on a whole number
    lo = butter(2, 5, 'low', fs=SR, output='sos'); z = x * np.exp(-2j * np.pi * ph); z = sosfiltfilt(lo, z.real) + 1j * sosfiltfilt(lo, z.imag); d = np.unwrap(np.angle(z)) / 2 / np.pi; ph = ph + d; return ph, np.gradient(ph) * SR
def drive(L, name):
    """The stretches one after another in a file, evenly loud, and for each the moment of every firing (tenths of a millisecond, each counted from the one before)."""
    y = [np.zeros(int(AT * SR))]; marks = []; n = len(y[0])
    for i, a, b, f0, o in L:
        x = band(load(i, name), 22, 12000)[int((a - .1) * SR):int((b + .1) * SR)]; ph, _ = turns(band(x, 20, 2000), f0); w = int(.6 * SR); e = np.sqrt(np.convolve(np.pad(x ** 2, w // 2, 'edge'), np.ones(w) / w, 'valid')[:len(x)]); x = fade(x * .15 / e, .02, .02); lim = np.abs(x) > .7; x[lim] = np.sign(x[lim]) * (.7 + .25 * np.tanh((np.abs(x[lim]) - .7) / .25))
        k = np.arange(np.ceil(ph[int(.05 * SR)]), np.floor(ph[-int(.05 * SR)])); t = np.interp(k, ph, np.arange(len(x))); q = np.round((t + n) / SR * 1e4).astype(int); marks.append(dict(o=o, t=[int(q[0]), *map(int, np.diff(q))])); y += [x, np.zeros(int(.05 * SR))]; n += len(x) + int(.05 * SR); print(i, a, name, f'{60 / o * SR / np.diff(t)[:9].mean():.0f} to {60 / o * SR / np.diff(t)[-9:].mean():.0f} rpm', flush=True)
    save(np.concatenate(y), f'{name}.mp3', '-b:a', '96k'); return marks
marks = {}
for k, L in DRIVES.items(): marks[k] = drive(L, f'drive_{k}'); man[f'drive_{k}'] = dict(f=[f'pa/drive_{k}.mp3'], v=1)
(out / 'sounds.json').write_text(json.dumps(dict(s=man, car=marks), separators=(',', ':')), 'utf8')

# the records: one for each clip, added after the ones that are there
def put(path, key, new, mine):
    p = pathlib.Path(path); d = json.loads(p.read_text('utf8')); raw = p.read_text('utf8'); l = d if key is None else d[key]; l[:] = [r for r in l if not mine(r)] + new
    asc = '\\u' in raw # as the file is already written, so that only the new records change
    p.write_text((json.dumps(d, indent=1, ensure_ascii=asc) if '\n' in raw.strip() else json.dumps(d, ensure_ascii=asc, separators=((', ', ': ') if '": ' in raw else (',', ':')))) + raw[len(raw.rstrip()):], 'utf8')
L0 = 'https://creativecommons.org/publicdomain/zero/1.0/'; LN = lambda i: 'CC BY 3.0' if i in CREDITED else 'CC0 1.0'; LU = lambda i: 'https://creativecommons.org/licenses/by/3.0/' if i in CREDITED else L0; page = lambda i: f'https://freesound.org/s/{i}/'; T = lambda i: INFO[str(i)]['title']; U = lambda i: INFO[str(i)]['uploader']
put('docs/sounds.json', None, [dict(file=T(i), author=U(i), license=LN(i), licenseUrl=LU(i), page=page(i), used=[f'pa/{n}' for n in u]) for i, u in used.items()], lambda r: r['page'].startswith('https://freesound.org/s/'))
put('docs/assets.json', None, [dict(id=f'freesound {i}', use='sound ' + ', '.join(f'pa/{n}' for n in u), title=T(i), source=page(i), license=LN(i), licenseUrl=LU(i), authors=[U(i)], changes='cut, filtered, levelled and converted to MP3') for i, u in used.items()], lambda r: r['id'].startswith('freesound '))
put('public/assets/credits.json', 'sounds', [dict(id=T(i), authors=[U(i)], license=LN(i), source=page(i)) for i in used], lambda r: r['source'].startswith('https://freesound.org/s/'))
print(len(man), 'sounds,', sum(len(m['f']) for m in man.values()), 'files,', len(used), 'recordings,', sum((out.parent / f).stat().st_size for m in man.values() for f in m['f']) // 1024, 'KB')
