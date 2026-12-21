"""The region's creeks as rough lines, in flow order, for carve_water.py: tools/regions/<region>-creeks.json.
Lines are the USGS National Hydrography Dataset (public domain); piped stretches are OpenStreetMap's (ODbL), from osm_ways.json.
The region's `creeks` entry names the NHD subbasin and each creek with a rough width in metres. Needs pyogrio.
Run from the region's raw folder, after fetch_osm.py. The download (about 60 MB) is kept there."""
import json, os, zipfile, warnings, requests, pyogrio
from region import R as REGION, NAME, ROOT, W, S, E, N

warnings.filterwarnings('ignore', message='Measured'); C = REGION['creeks']; base = f"NHD_H_{C['huc8']}_HU8_GPKG"
if not os.path.exists(base + '.gpkg'):
    r = requests.get(f'https://prd-tnm.s3.amazonaws.com/StagedProducts/Hydrography/NHD/HU8/GPKG/{base}.zip', timeout=600); r.raise_for_status(); open(base + '.zip', 'wb').write(r.content)
    with zipfile.ZipFile(base + '.zip') as z: z.extract(base + '.gpkg')
d = pyogrio.read_dataframe(base + '.gpkg', layer='NHDFlowline', bbox=(W - .003, S - .002, E + .003, N + .001)); key = lambda p: (round(p[0], 6), round(p[1], 6)); creeks = []
for name, w in C['widths'].items():
    L = [[(x, y) for x, y, *_ in p.coords] for g in d[d.gnis_name == name].geometry for p in getattr(g, 'geoms', [g])]; ends = {key(l[-1]) for l in L}
    for s in [l for l in L if key(l[0]) not in ends]:
        c = list(s); left = [l for l in L if l is not s]
        while nx := next((l for l in left if key(l[0]) == key(c[-1])), None): c += nx[1:]; left.remove(nx)
        creeks.append({'n': name, 'w': w, 'p': [[round(a, 6), round(b, 6)] for a, b in c]}); print(name, len(c), 'points')
j = json.load(open('osm_ways.json', encoding='utf8'))['elements']; P = {e['id']: (e['lon'], e['lat']) for e in j if e['type'] == 'node'}
pipes = [[list(P[i]) for i in e['nodes'] if i in P] for e in j if e['type'] == 'way' and e.get('tags', {}).get('waterway') in ('stream', 'river') and e['tags'].get('tunnel') in ('yes', 'culvert')]
row = lambda q: json.dumps(q, separators=(',', ':'))
open(f'{ROOT}/tools/regions/{NAME}-creeks.json', 'w', encoding='utf8').write('{"creeks":[\n' + ',\n'.join(map(row, creeks)) + '],\n"culverts":[\n' + ',\n'.join(map(row, pipes)) + ']}\n')
