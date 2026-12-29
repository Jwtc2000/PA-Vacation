"""Puts the pictures of film.mjs together with sound: a song, the sounds the game asked for while it was filmed, and the engines, rotor and siren of this film (film_sounds).
  python3 tools/trailer/mix.py pictures/ out.mp4 --song public/assets/snd/pa/salish_sea.mp3 [--fps 30] [--start 26]
Needs ffmpeg and numpy. The song is quietest where the game is loudest."""
import argparse, glob, json, os, subprocess, tempfile
import numpy as np
A = argparse.ArgumentParser(); A.add_argument('pics'); A.add_argument('out'); A.add_argument('--song', required=True); A.add_argument('--no-song', action='store_true'); A.add_argument('--song-from', type=float, default=0); A.add_argument('--fps', type=float, default=30); A.add_argument('--every', type=int, default=1); A.add_argument('--end', default='', help='a picture to close on'); A.add_argument('--hold', type=float, default=4); A.add_argument('--crf', type=int, default=20); a = A.parse_args()
R, SND = 44100, 'public/assets/snd'
def load(f, ch=2): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(R), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, 'f4').reshape(-1, ch)
P = sorted(glob.glob(os.path.join(a.pics, '[0-9]*.jpg'))); N = [int(os.path.basename(p)[:-4]) for p in P]; T0 = N[0] / a.fps; gaps = [n for n, m in zip(N, N[1:]) if m != n + a.every]
if gaps: raise SystemExit(f'pictures missing after {gaps[:5]}')
film = (N[-1] - N[0]) / a.fps; hold = a.hold if a.end else 0; L = film + hold; out = np.zeros((int((L + .1) * R), 2), 'f4'); rng = np.random.default_rng(3)
lib = {}; have = {}
for j in ('', 'pa/', 'ours/'): lib.update(json.load(open(f'{SND}/{j}sounds.json'))['s'])
def put(s, t, v):
    i = int(t * R); j = max(0, -i); n = min(len(s) - j, len(out) - max(i, 0))
    if n > 0: out[max(i, 0):max(i, 0) + n] += s[j:j + n] * v
# ---- what the game makes as it goes and so doesn't list: engines, rotor, siren. Times are film seconds; loud is a list of (time, volume)
def curve(t, pts): return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
def motor(kind, loud, beat, rate=1., pan=0.):
    """An engine out of the game's recorded drives, one turn at a time: beat gives the length of a turn in milliseconds, by film time."""
    src = load(f'{SND}/pa/drive_{kind}.mp3')[:, :1]; at, long = [], []
    for run in json.load(open(f'{SND}/pa/sounds.json'))['car'][kind]:
        m = np.cumsum(run['t']) / 1e4; at += list(m[:-2]); long += list(np.diff(m)[:-1])
    at, long = np.array(at), np.array(long); a, b = loud[0][0], loud[-1][0]; o = np.zeros((int((b - a + .2) * R), 1), 'f4'); t = 0.;
    while t < b - a:
        want = beat(a + t) / 1000 * rate; near = np.argsort(np.abs(long - want) + .0004 * rng.random(len(long)))[:12]; i = near[int(rng.integers(12))]
        n = int(2 * want / rate * R); g = src[int(at[i] * R):int((at[i] + 2 * long[i]) * R) + 2, 0]; w = np.interp(np.linspace(0, len(g) - 1, n), np.arange(len(g)), g) * np.hanning(n); j = int(t * R); m = min(n, len(o) - j); o[j:j + m, 0] += w[:m]; t += want / rate
    o *= curve(a + np.arange(len(o)) / R, loud)[:, None] / (np.sqrt((o ** 2).mean()) + 1e-6) * .12; put(np.hstack([o * min(1, 1 - pan), o * min(1, 1 + pan)]), a - T0, 1)
def smooth(x, n): return np.convolve(x, np.ones(n) / n, 'same')
def rotor(loud, hz=15.):
    a, b = loud[0][0], loud[-1][0]; n = int((b - a) * R); t = np.arange(n) / R; x = smooth(smooth(rng.standard_normal(n), 60), 40); x /= x.std(); p = (t * hz) % 1; x = x * (.25 + np.exp(-p * 7)) * .16 * curve(a + t, loud); put(np.stack([x, x], 1).astype('f4'), a - T0, 1)
def siren(loud):
    a, b = loud[0][0], loud[-1][0]; t = np.arange(int((b - a) * R)) / R; p = np.cumsum(880 + 330 * np.sin(2 * np.pi * .28 * t)) / R; x = smooth(2 * np.abs(2 * (p % 1) - 1) - 1, 12) * .1 * curve(a + t, loud); put(np.stack([x * .8, x], 1).astype('f4'), a - T0, 1)
def film_sounds():
    gear = lambda t, k: 9.6 - 2.6 * ((t * .31 + k) % 1) - (1.2 if 4.4 < t < 6.2 else 0)
    for k, pan, v in ((0, -.1, 1), (.4, .15, .55), (.75, .3, .4)): motor('sport', [(0, .5 * v), (3, .8 * v), (5.2, 1.2 * v), (7, .8 * v), (9 + 2 * k, .9 * v), (12.2 + k, .25 * v), (15, 0)], lambda t: gear(t, k), 1.7, pan)
    rotor([(22, 0), (25, .7), (26.5, 1.3), (28.5, 1.1), (30.5, 0)])
    motor('v8', [(31.5, 0), (33, .7), (34.5, .8), (36.5, 0)], lambda t: 11 - 2.5 * np.sin(t * 2.1), 1, .3); motor('old', [(31.5, 0), (33.2, .8), (34.6, .6), (36.5, 0)], lambda t: 12.5 - 2 * np.sin(t * 1.4 + 1), 1, -.3)
    motor('sport', [(52.2, .2), (54.5, .9), (56, 1.4), (57.5, 1), (60, .8), (62.5, 0)], lambda t: 7.6 - 2.4 * ((t * .27) % 1), 1.05); siren([(51.5, 0), (53.5, .7), (57, .6), (60, 1), (61.5, .6), (64, 0)])
film_sounds()
hits = set()
for f in sorted(glob.glob(os.path.join(a.pics, 'sounds-*.json'))):
    for t, name, v, rate in json.load(open(f)):
        if name not in lib or v < .02 or t < T0 or (round(t, 1), name) in hits: continue
        hits.add((round(t, 1), name)); q = lib[name]; g = q['f'][int(rng.integers(len(q['f'])))]
        if g not in have: have[g] = load(f'{SND}/{g}')
        s = have[g]
        if abs(rate - 1) > .02: k = np.arange(0, len(s) - 1, rate); s = np.stack([np.interp(k, np.arange(len(s)), s[:, c]) for c in (0, 1)], 1)
        put(s, t - T0, min(1, v) * q.get('v', 1) * .7)
if a.no_song: song = np.zeros((len(out), 2), 'f4')
else: song = load(a.song)[int(a.song_from * R):][:len(out)]
k = np.ones(len(song), 'f4'); w = R // 4; loud = np.sqrt(np.convolve((out[:len(song)] ** 2).mean(1)[::w // 8], np.ones(8) / 8, 'same')); k *= 1 - .45 * np.clip(np.interp(np.arange(len(song)), np.arange(len(loud)) * (w // 8), loud) * 5, 0, 1)
f = int(3 * R); k[-f:] *= np.linspace(1, 0, f); out[:len(song)] += song * k[:, None] * .5; out = np.tanh(out * 1.05)
d = tempfile.mkdtemp(); out.tofile(f'{d}/a.f32'); L_ = open(f'{d}/l.txt', 'w')
for p in P: L_.write(f"file '{os.path.abspath(p)}'\nduration {a.every / a.fps:.6f}\n")
if a.end: L_.write(f"file '{os.path.abspath(P[-1])}'\nduration {hold}\nfile '{os.path.abspath(P[-1])}'\n")  # the last picture stays up while the end card fades in over it
L_.close(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{d}/l.txt', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', f'{d}/a.f32', *(['-loop', '1', '-framerate', str(a.fps / a.every), '-t', f'{hold}', '-i', a.end, '-filter_complex', f'[0:v]fps={a.fps / a.every}[v];[2:v]format=rgba,fade=t=in:st=0:d=1.2:alpha=1,setpts=PTS+{film}/TB[c];[c][v]scale2ref[c2][v2];[v2][c2]overlay=eof_action=repeat,format=yuv420p[o]', '-map', '[o]', '-map', '1:a'] if a.end else ['-vf', f'fps={a.fps / a.every},format=yuv420p']), '-c:v', 'libx264', '-preset', 'slow', '-crf', str(a.crf), '-c:a', 'aac', '-b:a', '192k', '-t', f'{L:.2f}', '-movflags', '+faststart', a.out], check=True); print(f'{a.out}: {L:.1f} s, {len(hits)} sounds')
