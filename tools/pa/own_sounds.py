"""What make_ui_sounds.py and make_world_sounds.py share: modelling a sound from nothing, cutting one out of a public domain recording, and writing public/assets/snd/ours/ with its list and its records.
The first word on the command line is a cache directory for the recordings. Needs numpy, scipy, soundfile, and ffmpeg on the PATH."""
import json, pathlib, subprocess, sys, urllib.request
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
SR = 44100; BASE = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/'
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd/ours'); out.mkdir(parents=True, exist_ok=True)
R = np.random.default_rng(98362)  # downtown's zip code: the same sounds every time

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
    DONE.add(name); S[name] = dict(f=[f'ours/{name}{i}.mp3' for i in range(len(L))], v=g)
def put_loop(name, g, bus, sec, fd, rms, make):
    """A sound that goes on for ever. It starts a tenth of a second into the file, past the silence an MP3 begins with, and the file runs on past the end of the loop. make(n) gives n samples; with no cross-fade it has to end where it began."""
    n, x = int(sec * SR), int(fd * SR); y = make(n + x); y = y[:n + x] - y.mean()
    if x: u = np.sin(np.linspace(0, np.pi / 2, x)); y = np.concatenate([y[:x] * u + y[n:] * u[::-1], y[x:n]])
    e = np.sqrt((y ** 2).mean()); y = np.tanh(y * rms / e / .85) * .85; at = int(.1 * SR)
    for f in S.get(name, {}).get('f', []): (out.parent / f).unlink(missing_ok=True)
    save(np.concatenate([y[-at:], y, y[:int(.3 * SR)]]), f'{name}.mp3'); DONE.add(name); S[name] = dict(f=[f'ours/{name}.mp3'], v=g, loop=bus, at=.1, len=sec)
def put(path, key, new, mine):
    p = pathlib.Path(path); raw = p.read_text('utf8'); d = json.loads(raw); l = d if key is None else d[key]; l[:] = [r for r in l if not mine(r)] + new; asc = '\\u' in raw
    p.write_text((json.dumps(d, indent=1, ensure_ascii=asc) if '\n' in raw.strip() else json.dumps(d, ensure_ascii=asc, separators=((', ', ': ') if '": ' in raw else (',', ':')))) + raw[len(raw.rstrip()):], 'utf8')
LU = 'https://creativecommons.org/publicdomain/zero/1.0/'; page = lambda i: f'https://freesound.org/s/{i}/'; T = lambda i: INFO[str(i)]['title']; U = lambda i: INFO[str(i)]['uploader']
DONE = set()  # what this run has written
def write():
    """The list, and the records, added after the ones that are there (CONTRIBUTING-PA rule 7). A recording used by both scripts keeps the names the other one gave it."""
    old.write_text(json.dumps(dict(s=S), separators=(',', ':')), 'utf8'); had = {r['page']: r['used'] for r in json.loads(pathlib.Path('docs/sounds.json').read_text('utf8'))}
    for i, u in used.items(): u[:] = [n for n in had.get(page(i), []) if not n.startswith('ours/') or n[5:] in S and n[5:] not in DONE] + [f'ours/{n}' for n in u]
    mine = {page(i) for i in used}
    put('docs/sounds.json', None, [dict(file=T(i), author=U(i), license='CC0 1.0', licenseUrl=LU, page=page(i), used=u) for i, u in used.items()], lambda r: r['page'] in mine)
    put('docs/assets.json', None, [dict(id=f'freesound {i}', use='sound ' + ', '.join(u), title=T(i), source=page(i), license='CC0 1.0', licenseUrl=LU, authors=[U(i)], changes='cut, filtered, levelled and converted to MP3') for i, u in used.items()], lambda r: r['id'] in {f'freesound {i}' for i in used})
    put('public/assets/credits.json', 'sounds', [dict(id=T(i), authors=[U(i)], license='CC0 1.0', source=page(i)) for i in used], lambda r: r['source'] in mine)
    print(len(S), 'sounds,', sum(len(m['f']) for m in S.values()), 'files,', len(used), 'recordings,', sum((out.parent / f).stat().st_size for m in S.values() for f in m['f']) // 1024, 'KB')
