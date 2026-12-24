"""The bands on the phone's music app (src/pa/music.ts): punk, pop-punk, rock and hip-hop from the Free Music Archive, each under CC BY by its artist. Makes a small stereo MP3 of each in public/assets/snd/pa/.
The songs come from a copy of the archive on Hugging Face, benjamin-paine/free-music-archive-full, where a song is a row of one of 972 files. Reading one row downloads about 400 MB.
Their records in docs/sounds.json, docs/assets.json and public/assets/credits.json are kept by hand (CONTRIBUTING-PA.md rule 7). Before adding a song, open its page and check that it still says CC BY.
usage: python -I tools/pa/make_band_music.py [song ...]   (needs ffmpeg on the PATH, and pyarrow, fsspec and aiohttp)"""
import pathlib, subprocess, sys, tempfile
import fsspec, pyarrow.parquet as pq
HOME = 'https://huggingface.co/datasets/benjamin-paine/free-music-archive-full/resolve/main/data/train-%05d-of-00972.parquet'
# song: (file, row)
SONGS = {
    'one_eyed_ghost': (809, 19), 'salish_sea': (803, 61), 'killer_rabbit': (922, 81), 'marie_curie': (791, 31), 'cibo_non_bombe': (934, 18),
    'love_dream': (922, 67), 'fascination': (922, 71), 'thanks_for_the_memories': (921, 12), 'think_mcfly': (490, 5), 'with_these_flames': (910, 0), 'the_dawn': (909, 107),
    'run_away': (826, 20), 'stars_collide': (566, 33), 'carry_on': (826, 24),
    'be_yourself': (795, 77), 'dancing_with_lightning': (600, 52),
}
out = pathlib.Path('public/assets/snd/pa'); out.mkdir(parents=True, exist_ok=True)
for song in sys.argv[1:] or SONGS:
    file, row = SONGS[song]
    with fsspec.open(HOME % file, 'rb', client_kwargs={'trust_env': True}).open() as web, tempfile.TemporaryDirectory() as d:
        p = pq.ParquetFile(web); g = 0
        while row >= p.metadata.row_group(g).num_rows: row -= p.metadata.row_group(g).num_rows; g += 1
        t = p.read_row_group(g, columns=['title', 'artist', 'url', 'audio.bytes']).slice(row, 1).to_pylist()[0]
        raw = pathlib.Path(d) / 'raw.mp3'; raw.write_bytes(t['audio']['bytes']); to = out / (song + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-vn', '-map_metadata', '-1', '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '2', '-ar', '44100', '-b:a', '88k', str(to)], check=True)
        print(to, to.stat().st_size // 1024, 'KB', t['artist'], '-', t['title'], t['url'])
