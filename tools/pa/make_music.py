"""The town's songs on the phone's music app (src/pa/music.ts), by Kevin MacLeod (incompetech.com), CC BY 4.0. Downloads each and makes a small stereo MP3 in public/assets/snd/pa/.
Their records in docs/sounds.json, docs/assets.json and public/assets/credits.json are kept by hand (CONTRIBUTING-PA.md rule 7).
usage: python -I tools/pa/make_music.py [name ...]   (needs ffmpeg on the PATH)"""
import pathlib, subprocess, sys, tempfile, urllib.parse, urllib.request
SONGS = {'cattails': 'Cattails', 'clear_air': 'Clear Air', 'surf_shimmy': 'Surf Shimmy', 'porch_blues': 'Porch Blues', 'dreamy_flashback': 'Dreamy Flashback'}
WANT = sys.argv[1:] or list(SONGS)  # names to make only those
out = pathlib.Path('public/assets/snd/pa'); out.mkdir(parents=True, exist_ok=True)
for f, n in ((f, SONGS[f]) for f in WANT):
    with tempfile.TemporaryDirectory() as d:
        raw = pathlib.Path(d) / 'raw.mp3'; url = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/' + urllib.parse.quote(n + '.mp3')
        raw.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'game-data-fetch/0.1'}), timeout=90).read()); to = out / (f + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-vn', '-map_metadata', '-1', '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '2', '-ar', '44100', '-b:a', '88k', str(to)], check=True)
        print(to, to.stat().st_size // 1024, 'KB')
