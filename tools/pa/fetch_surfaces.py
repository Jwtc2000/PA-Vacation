"""Port Angeles surface textures: CC0 materials from Poly Haven and ambientCG, saved as public/assets/tex/pa_*.webp.
Same packing as tools/fetch_assets.py: colour at 1024, normal map at 512 with roughness in its blue channel.
Adds a record per texture to docs/assets.json and public/assets/credits.json, leaving every other record where it is."""
import io, json, re, sys, zipfile
import cv2, numpy as np, requests
s = requests.Session(); s.headers['User-Agent'] = 'uw-sim-data-fetch/0.1'
get = lambda u: s.get(u, timeout=120)
im = lambda b: cv2.imdecode(np.frombuffer(b, np.uint8), 1)
# name in the game (see src/regions/pa/surfaces.ts): library, id
T = dict(asphalt=('ph', 'asphalt_04'), g_concrete=('ph', 'concrete_floor_worn_02'), shingle=('ph', 'roof_slates_03'), siding=('ph', 'exterior_wall_cladding_03'),
         grass=('acg', 'Grass004'), soil=('acg', 'Moss001'), gravel=('acg', 'Gravel041'), rock=('ph', 'cliff_side'),
         # what walls, roofs, awnings, brick paving and tree trunks are made of
         brick=('ph', 'brick_wall_09'), brickold=('ph', 'brick_wall_02'), stone=('ph', 'old_sandstone_02'), concrete=('ph', 'concrete_wall_008'), stucco=('ph', 'white_stucco'), metal=('ph', 'corrugated_iron_02'),
         panel=('ph', 'concrete_wall_004'), gravelroof=('ph', 'tarred_gravel'), carpet=('ph', 'rough_linen'), plaster=('ph', 'plastered_wall'), planks=('ph', 'weathered_planks'), rubble=('ph', 'stone_wall'),
         redsq=('ph', 'herringbone_pavement'), bark=('ph', 'bark_brown_02'), bark2=('ph', 'japanese_cedar_bark'), dirt=('ph', 'brown_mud'))
if len(sys.argv) > 1: T = {k: v for k, v in T.items() if k in sys.argv[1:]}  # only the named ones
def polyhaven(i):
    f = get('https://api.polyhaven.com/files/' + i).json(); g = lambda k: im(get(f[k]['1k']['jpg']['url']).content)
    return g('Diffuse'), g('nor_gl'), g('Rough' if 'Rough' in f else 'rough'), 'https://polyhaven.com/a/' + i, list(get('https://api.polyhaven.com/info/' + i).json()['authors'])
def ambientcg(i):
    z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={i}_1K-JPG.zip').content)); g = lambda k: im(z.read(next(n for n in z.namelist() if n.endswith(f'_{k}.jpg'))))
    return g('Color'), g('NormalGL'), g('Roughness'), 'https://ambientcg.com/a/' + i, ['ambientCG']
SOFT = dict(g_concrete=.35, dirt=.35)  # share of the relief kept: one scan is a pitted old floor, and a sidewalk is smoother; mud under a low sun would be all black holes
EVEN = {'shingle'}  # the scan has a pale band at its top edge, which would stripe every roof
GREY = {'rubble'}  # field stone here is grey, the scan is yellow
SIZE = dict(bark=512, bark2=512)
LIKE = {'redsq', 'dirt', 'bark', 'bark2'}  # the game does not divide these by their average, so they are made as bright as the ones they stand in for
def even(d):
    m = d.astype(float).mean((1, 2)); w = len(m) // 16; k = np.convolve(np.r_[m[-w:], m, m[:w]], np.ones(w) / w, 'same')[w:-w]
    return np.clip(d * (m.mean() / k)[:, None, None], 0, 255).astype(np.uint8)
docs = json.load(open('docs/assets.json', encoding='utf8')); cred = json.load(open('public/assets/credits.json', encoding='utf8'))
for k, (lib, i) in T.items():
    d, n, r, src, who = (polyhaven if lib == 'ph' else ambientcg)(i); n = (128 + (n.astype(float) - 128) * [1, SOFT.get(k, 1), SOFT.get(k, 1)]).round().astype(np.uint8); n[:, :, 0] = r[:, :, 0]
    if k in EVEN: d = even(d)
    if k in GREY: m = d.astype(float).mean(2, keepdims=True); d = np.clip(m + (d - m) * .25, 0, 255); d = (d * (d.mean() / d.mean((0, 1)))).clip(0, 255).astype(np.uint8)
    if k in LIKE: d = np.clip(d * (cv2.imread(f'public/assets/tex/{k}.webp').mean() / d.mean()), 0, 255).astype(np.uint8)
    cv2.imwrite(f'public/assets/tex/pa_{k}.webp', cv2.resize(d, (SIZE.get(k, 1024),) * 2, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
    if not k.startswith('bark'): cv2.imwrite(f'public/assets/tex/pa_{k}_n.webp', cv2.resize(n, (512, 512), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
    use = 'texture pa_' + k; docs[:] = [a for a in docs if a.get('use') != use]; docs.append(dict(id=i, use=use, source=src, license='CC0 1.0', authors=who))
    g = cred['polyhaven' if lib == 'ph' else 'other']
    if not any(c['source'] == src for c in g): g.append(dict(id=i, authors=who, license='CC0 1.0', source=src))
json.dump(docs, open('docs/assets.json', 'w', encoding='utf8'), indent=1, ensure_ascii=False)
json.dump(cred, open('public/assets/credits.json', 'w', encoding='utf8'))
