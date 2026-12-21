"""The title screen's music: "Chill Wave" by Kevin MacLeod (incompetech.com), CC BY 4.0. Downloads it, makes a small stereo MP3 and keeps its record in docs/sounds.json.
Like the other make_*_sounds tools, run it after tools/make_sounds.py (which rewrites docs/sounds.json), then add its record to docs/assets.json and public/assets/credits.json by hand so the credits screen lists it (CONTRIBUTING-PA rule 7: don't run tools/build_credits.py, which rewrites whole files).
usage: python -I tools/make_menu_music.py   (needs ffmpeg on the PATH)"""
import json, pathlib, subprocess, tempfile, urllib.request
SRC = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Chill%20Wave.mp3'
REC = {'file': 'Chill Wave', 'author': 'Kevin MacLeod (incompetech.com)', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
       'page': 'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600048', 'used': ['menu music']}
out = pathlib.Path('public/assets/snd/menu.mp3')
with tempfile.TemporaryDirectory() as d:
    raw = pathlib.Path(d) / 'raw.mp3'; raw.write_bytes(urllib.request.urlopen(urllib.request.Request(SRC, headers={'User-Agent': 'uw-sim-data-fetch/0.1'}), timeout=90).read())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', '-b:a', '88k', str(out)], check=True)
p = pathlib.Path('docs/sounds.json'); recs = [q for q in json.loads(p.read_text('utf8')) if q['file'] != REC['file']] + [REC]
p.write_text(json.dumps(recs, indent=1, ensure_ascii=False), 'utf8'); print(out, out.stat().st_size // 1024, 'KB')
