"""Footsteps in snow: cuts the eight clearest steps out of "Crunchy Snow Walking Sound Effect" (Free Sounds Library, CC BY 4.0, from Wikimedia Commons) into step_snow0-7.mp3.
Run it after tools/make_sounds.py, which rewrites docs/sounds.json and public/assets/snd/sounds.json. The credits in docs/assets.json and public/assets/credits.json are kept by hand (CONTRIBUTING-PA rule 7).
usage: python -I tools/pa/make_snow_sounds.py [recording]   (needs numpy, and ffmpeg on the PATH)"""
import json, pathlib, subprocess, sys, urllib.request
import numpy as np
NAME = 'Crunchy Snow Walking Sound Effect - Human Sounds.opus'; SRC = 'https://upload.wikimedia.org/wikipedia/commons/f/f8/' + NAME.replace(' ', '_')
REC = {'file': 'File:' + NAME, 'author': 'Free Sounds Library', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0', 'page': 'https://commons.wikimedia.org/wiki/File:' + NAME.replace(' ', '_'), 'used': ['step_snow']}
SR, N, LEN, V = 44100, 8, .46, .55
raw = pathlib.Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urllib.request.urlopen(urllib.request.Request(SRC, headers={'User-Agent': 'uw-sim-data-fetch/0.1'}), timeout=60).read()
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-af', 'highpass=f=90,acompressor=threshold=0.06:ratio=5:attack=1:release=60', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=raw, capture_output=True, check=True).stdout, np.float32)
w = int(LEN * SR); env = np.convolve(np.abs(x), np.ones(w) / w, 'valid')[::200]; at = []
while len(at) < N: # the loudest stretches that do not overlap
    i = int(env.argmax()); at.append(i * 200); env[max(0, i - w // 200):i + w // 200] = 0
out = pathlib.Path('public/assets/snd')
for k, a in enumerate(sorted(at)):
    y = x[a:a + w].copy(); y[:400] *= np.linspace(0, 1, 400); y[-6000:] *= np.linspace(1, 0, 6000) ** 2; y *= .16 / np.sqrt((y ** 2).mean()); y = np.tanh(y)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-q:a', '6', str(out / f'step_snow{k}.mp3')], input=y.astype(np.float32).tobytes(), check=True); print(f'step_snow{k}.mp3 from {a / SR:.2f} s, peak {np.abs(y).max():.2f}')
p = out / 'sounds.json'; j = json.loads(p.read_text('utf8')); j['s']['step_snow'] = {'f': [f'step_snow{k}.mp3' for k in range(N)], 'v': V}; p.write_text(json.dumps(j, indent=1, ensure_ascii=False), 'utf8')
p = pathlib.Path('docs/sounds.json'); p.write_text(json.dumps([q for q in json.loads(p.read_text('utf8')) if q['file'] != REC['file']] + [REC], indent=1, ensure_ascii=False), 'utf8')
