"""The radio in the taxi: a click, a hiss, somebody talking who cannot be made out, and the squelch tail. All of it is made here from noise and sine waves, no recording is used.
usage: python tools/pa/make_radio_sound.py   Writes public/assets/snd/ours/radio*.mp3 and their line in its sounds.json. Needs numpy, scipy, and ffmpeg on the PATH."""
import json, pathlib, subprocess
import numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100; out = pathlib.Path('public/assets/snd/ours'); R = np.random.default_rng(98362)
def band(x, lo, hi, n=2): return sosfiltfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def say(pitch, words):
    """A voice through a small loudspeaker: a buzz at the pitch of a voice, shaped by two moving resonances, in bursts as long as syllables."""
    L = []
    for w in words:
        for _ in range(w):
            n = int(R.uniform(.085, .15) * SR); t = np.arange(n) / SR; f = pitch * R.uniform(.9, 1.15) * (1 - .12 * t / t[-1]); ph = np.cumsum(f) / SR; buzz = 2 * (ph % 1) - 1 + R.normal(0, .12, n)
            a, b = R.choice([(400, 1900), (650, 1200), (520, 1500), (330, 2200), (700, 1700)]); y = band(buzz, a * .8, a * 1.25) + .7 * band(buzz, b * .88, b * 1.14); L.append(y / np.abs(y).max() * np.sin(np.pi * np.linspace(0, 1, n)) ** .6 * R.uniform(.7, 1))
        L.append(np.zeros(int(R.uniform(.04, .09) * SR)))
    return np.concatenate(L)
def radio(pitch, words):
    v = say(pitch, words); lead, tail = int(.09 * SR), int(.16 * SR); n = lead + len(v) + tail; hiss = band(R.normal(0, 1, n), 700, 3400); hiss /= np.abs(hiss).max(); y = hiss * .1; y[lead:lead + len(v)] += v
    y[-tail:] += hiss[-tail:] * .55 * np.exp(-np.arange(tail) / SR * 14); c = int(.012 * SR); y[:c] += hiss[:c] * 1.2; y = np.tanh(band(y, 380, 3200) * 2.2); y[-400:] *= np.linspace(1, 0, 400)
    w = int(.1 * SR); return y * .2 / np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same').max())
S = json.loads((out / 'sounds.json').read_text('utf8')); L = [(118, (3, 2, 4)), (190, (2, 3, 2)), (126, (4, 3)), (180, (1, 3, 3))]
for i, (p, w) in enumerate(L): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '24k', str(out / f'radio{i}.mp3')], input=radio(p, w).astype(np.float32).tobytes(), check=True)
S['s']['radio'] = dict(f=[f'ours/radio{i}.mp3' for i in range(len(L))], v=.45); (out / 'sounds.json').write_text(json.dumps(S, separators=(',', ':')), 'utf8')
