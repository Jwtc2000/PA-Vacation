"""Fills the parts of a region's distant photographs (photo_*.jpg) that USGS imagery leaves blank, such as Vancouver Island seen from Port Angeles.
Source: Copernicus Sentinel-2 level 2A true colour, from the Registry of Open Data on AWS (sentinel-cogs). Free to use with the credit "Contains modified Copernicus Sentinel data [year]".
The clearest summer scenes of each 100 km square are laid over each other, then toned to match the USGS photographs where both exist.
Usage, from the project folder, after make_surround.py: REGION=pa python tools/fill_canada.py <cache>"""
import sys, os, re, json, numpy as np, cv2, requests, rasterio
from concurrent.futures import ThreadPoolExecutor
from region import R as REGION, OX, OY

C = sys.argv[1]; O = REGION['out']; os.makedirs(C, exist_ok=True); B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com'; P = 'sentinel-s2-l2a-cogs'; YEARS = (2025, 2024); BEST = 3
SQUARES = [f'10/{band}/{col}{row}' for col in 'CDE' for band, row in (('T', 'T'), ('U', 'U'), ('U', 'V'))]


def scenes(q):
    f = f'{C}/{q.replace("/", "")}.json'
    if os.path.exists(f): return json.load(open(f))
    ids = [k for y in YEARS for m in (6, 7, 8, 9) for k in re.findall(r'<Prefix>([^<]+_L2A)/</Prefix>', requests.get(B, params={'list-type': 2, 'delimiter': '/', 'prefix': f'{P}/{q}/{y}/{m}/'}, timeout=60).text)]
    def meta(k):
        r = requests.get(f'{B}/{k}/{k.split("/")[-1]}.json', timeout=60)
        if not r.ok: return [999, k]   # a few scenes were never described
        j = r.json()['properties']; return [j.get('eo:cloud_cover', 100) + j.get('s2:nodata_pixel_percentage', j.get('sentinel:nodata_pixel_percentage', 0)) * .5, k]
    with ThreadPoolExecutor(8) as p: r = sorted(p.map(meta, ids))[:BEST]
    json.dump(r, open(f, 'w')); return r


def shot(k, st):
    f = f'{C}/{k.split("/")[-1]}_{st:.0f}.npz'
    if not os.path.exists(f):
        with rasterio.open(f'{B}/{k}/TCI.tif') as d: b = d.bounds; n = round((b.right - b.left) / st); np.savez_compressed(f, im=np.moveaxis(d.read(out_shape=(3, n, n)), 0, 2), b=[b.left, b.top, b.right, b.bottom])
    return f


def sentinel(x0, y0, size, px):
    """RGB for a square of UTM zone 10 whose north-west corner is x0, y0; 0 where there is none. The darkest clear look at each place wins, which leaves clouds out."""
    out = np.zeros((px, px, 3), np.uint8); st = size / px
    with ThreadPoolExecutor(6) as p: r = list(p.map(scenes, SQUARES)); list(p.map(lambda k: shot(k, st), [k for a in r for _, k in a]))
    for q in SQUARES:
        for cc, k in scenes(q):
            f = shot(k, st)
            z = np.load(f); im, b = z['im'], z['b']; n = im.shape[0]; i, j = round((b[0] - x0) / st), round((y0 - b[1]) / st); a, c, e, g = max(0, i), max(0, j), min(px, i + n), min(px, j + n)
            if a >= e or c >= g: continue
            s, t = im[c - j:g - j, a - i:e - i], out[c:g, a:e]; have, new = t.any(2), s.any(2); take = new & (~have | (s.sum(2, dtype=int) < t.sum(2, dtype=int) - 60)); t[take] = s[take]
    return out


for p in json.load(open(f'{O}/photo.json')):
    f = f'{O}/photo_{p["n"]}.jpg'; im = cv2.imread(f)[:, :, ::-1]; px = im.shape[0]; k = np.ones((9, 9), np.uint8)
    blank = cv2.dilate(cv2.morphologyEx(((im.min(2) >= 248) | (im.max(2) <= 6)).astype(np.uint8), cv2.MORPH_OPEN, k), k)
    if p['s'] < 60000 or blank.mean() < .002: continue   # the nearer photographs are only blank over open water, which the game draws itself
    s = sentinel(p['x'] + OX - p['s'] / 2, OY - p['z'] + p['s'] / 2, p['s'], px).astype(np.float32); both = (blank == 0) & s.any(2) & (s[:, :, 1] > s[:, :, 2]) & (s.max(2) < 200)   # land that both have photographed
    mean, std, m2, s2 = s[both].mean(0), s[both].std(0), im[both].mean(0), im[both].std(0); got = s.any(2); t = np.clip((s - mean) * np.minimum(s2 / std, 1.3) + m2, 7, 235)
    soft = cv2.GaussianBlur(blank.astype(np.float32), (0, 0), 2.5) * got; soft[blank > 0] = got[blank > 0]; o = im * (1 - soft[..., None]) + t * soft[..., None]; left = (blank > 0) & ~got; o[left] = (18, 34, 52)
    cv2.imwrite(f, np.clip(o, 0, 255).astype(np.uint8)[:, :, ::-1], [1, 80]); print('photo', p['n'], 'blank', round(float(blank.mean()), 2), 'still blank', round(float(left.mean()), 3), os.path.getsize(f), flush=True)
