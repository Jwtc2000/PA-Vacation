"""Port Angeles's four skies: clear, broken cloud, overcast and low sun. Real skies photographed all the way round, from Poly Haven (CC0).
Usage: python3 -I tools/pa/make_skies.py <cache folder>. Writes public/assets/sky/pa_*.webp and pa_sky.json.
Each picture is turned so that its sun stands where sky.ts looks for it (AT), and set to the same middle brightness."""
import sys, os, json, urllib.request
import numpy as np, cv2
from PIL import Image
SK = {'clear': 'autumn_field_puresky', 'partly': 'sunflowers_puresky', 'cloudy': 'overcast_soil_puresky', 'gold': 'kloppenheim_06_puresky'}
AT = {'clear': .6003, 'partly': .5950, 'cloudy': .5820, 'gold': .6050}
# The cloud photos have a green and a brown cast. This turns them back to blue and gray.
TINT = {'clear': (1, .96, 1.04), 'partly': (.86, .95, 1.38), 'cloudy': (.92, .98, 1.13)}
# How bright each one is, and how much of its color it keeps: the band above the horizon is what a player sees most.
LIGHT = {'clear': .5, 'cloudy': 1.35}; COLOR = {'cloudy': .45, 'clear': 1.1}
cache, out = sys.argv[1], 'public/assets/sky'; os.makedirs(cache, exist_ok=True); info = {}
for k, n in SK.items():
    f = f'{cache}/{n}_4k.hdr'
    if not os.path.exists(f):
        q = urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/{n}_4k.hdr', headers={'User-Agent': 'data-fetch/0.1'}); open(f, 'wb').write(urllib.request.urlopen(q, timeout=180).read())
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED)[:, :, ::-1].astype(np.float32) * np.float32(TINT.get(k, (1, 1, 1))); H, W = im.shape[:2]
    s = cv2.GaussianBlur(im.mean(2)[:H // 2], (0, 0), 6); y, x = np.unravel_index(s.argmax(), s.shape); im = np.roll(im, round(AT[k] * W) - int(x), 1)
    if k == 'clear':  # the game draws its own sun, so the photo's is painted over with the sky on both sides of it
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); el, a = np.pi * (.5 - yy / H), (xx / W - AT[k]) * 2 * np.pi; e0 = np.pi * (.5 - y / H)
        far = np.degrees(np.arccos(np.clip(np.sin(el) * np.sin(e0) + np.cos(el) * np.cos(e0) * np.cos(a), -1, 1))); w = np.clip((34 - far) / 24, 0, 1); w = (w * w * (3 - 2 * w))[..., None]
        d = round(W * 36 / 360); near = (np.roll(im, d, 1) + np.roll(im, -d, 1)) / 2; im = im * (1 - w) + np.minimum(im, near) * w
    up = im[:H // 2 + 24]; e = .45 / float(np.percentile(up.mean(2), 60)) * LIGHT.get(k, 1); g = up.mean(2, keepdims=True); up = np.maximum(g + (up - g) * COLOR.get(k, 1), 0); v = up * e; v = np.sqrt(v / (1 + v))
    Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).resize((4096, 1024), Image.LANCZOS).save(f'{out}/pa_{k}.webp', quality=93, method=6)
    info[k] = {'sun': AT[k], 'el': round(90 - float(y) / H * 180, 1), 'mean': [round(float(c), 3) for c in (up * e).reshape(-1, 3).mean(0)], 'src': n}; print(k, info[k], os.path.getsize(f'{out}/pa_{k}.webp') // 1024, 'KB')
json.dump(info, open(f'{out}/pa_sky.json', 'w'))
