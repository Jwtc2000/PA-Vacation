"""Paints Port Angeles buildings in their real wall colours, read from street photos into tools/regions/pa-walls.json by tools/pa/read_walls.py.
Homes and sheds that no photo shows get the colour of one of the 30 nearest of their kind that a photo does show: a guess, but the street as a whole then has the right mix.
A shed within 18 m of such a home takes the home's colour: the photos show that most do.
Run from the repo root after tools/pa/land_use.py. Safe to repeat with the same pa-walls.json; after new photos put public/data-pa/c back first, or old guesses stay. Brick, stone and other walls with a colour of their own stay as they are.
tools/regions/pa-colours-*.json hold colours chosen by eye beside several photos; they win over pa-walls.json. `python tools/pa/wall_colors.py eye` puts only those on the map and leaves every other building alone.
tools/regions/pa-roof-colours-*.json: roofs read by eye from the street, rc = colour, sm = standing-seam metal, mt = walls of ribbed metal. The map's own roof colours come from pictures taken in the air, where a green or red roof is often plain grey."""
import glob, json, os, re, sys
import numpy as np
from scipy.spatial import cKDTree
# Read by eye where the photos were too far off for read_walls.py: The Wharf's dark boards, the brown brick visitor center beside it, the black pizza shop on Lincoln Street, and near it a brown wooden house that is a shop (1692) and a dark brown clinic (1696). The tool rental shop beside it (4037) was corrected by eye in pa-walls.json.
EYE = {224: '#272c33', 49: '#6b4a3d', 1276: '#232325', 1692: '#8a5535', 1696: '#3d3330', 560: '#8b8170', 599: '#e9e8e3'}
OWN = ('brick', 'brickmod', 'stone', 'canopy', 'firehall')

def hsh(i): i = (i ^ i >> 16) * 0x45d9f3b & 0xffffffff; i = (i ^ i >> 16) * 0x45d9f3b & 0xffffffff; return i ^ i >> 16

def main():
    walls = {int(k): v for k, v in json.load(open('tools/regions/pa-walls.json')).items()} | EYE; best = {int(k): v for f in sorted(glob.glob('tools/regions/pa-colours-*.json')) for k, v in json.load(open(f)).items()}; walls |= best
    made = set(re.search(r"^HOUSE = (.*)$", open('tools/refine_buildings.py', encoding='utf8').read(), re.M)[1].replace("'", ' ').replace('(', ' ').replace(')', ' ').replace(',', ' ').replace('[', ' ').replace(']', ' ').split()) | set(walls.values())
    F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; B = [b for d in F.values() for b in d.get('b', [])]
    at = lambda b: (sum(b['p'][::2]) / len(b['p']) * 2, sum(b['p'][1::2]) / len(b['p']) * 2); seen = {}
    for s in ('house', 'shed'): q = sorted((b for b in B if b['s'] == s and b['i'] in walls), key=lambda b: b['i']); seen[s] = q, cKDTree([at(b) for b in q])
    n = [0, 0]; TOP = {int(k): v for f in sorted(glob.glob('tools/regions/pa-roof-colours-*.json')) for k, v in json.load(open(f)).items()}
    for b in B: b.update(TOP.get(b['i'], {}))
    if 'eye' in sys.argv[1:]: B = [b for b in B if b['i'] in best]; p = 'tools/regions/pa-walls.json'; json.dump(json.load(open(p)) | {str(k): v for k, v in best.items()}, open(p, 'w'), separators=(',', ':'), sort_keys=True)      # the list stays in step
    if 'eye' in sys.argv[1:]:      # and the one of brick houses that make_walls.py goes by
        p = 'tools/regions/pa-house-walls.json'; t = open(p, encoding='utf8').read(); W = json.loads(t)['walls']
        for k, v in W.items():
            if isinstance(v, list) and int(k) in best: v[1] = best[int(k)]
        open(p, 'w', encoding='utf8').write(t.split('"walls"')[0] + '"walls":{\n' + ',\n'.join(f'"{k}":{json.dumps(v)}' for k, v in W.items()) + '\n}}\n')
    for b in B:
        if b['s'] in OWN: continue
        if b['i'] in walls: b['c'] = walls[b['i']]; n[0] += 1
        elif b['s'] in seen and b['c'] in made:
            q, t = seen['house']; d, j = t.query(at(b)); n[1] += 1
            if b['s'] == 'shed' and d < 18: b['c'] = walls[q[j]['i']]; continue
            q, t = seen[b['s']]; b['c'] = walls[q[t.query(at(b), 30)[1][hsh(b['i']) % 30]]['i']]
    for f, d in F.items():
        s = json.dumps(d, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s)
    print('painted from photos', n[0], '- from a neighbour', n[1])

if __name__ == '__main__': main()
