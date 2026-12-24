"""Takes the 1914 courthouse off building 98, which the map draws in one piece with the county offices behind it: src/regions/pa/courthouse.ts builds it properly.
Run from the repository root after land_use.py and before make_drives.py; safe to repeat.   python tools/pa/split_courthouse.py"""
import json
from shapely.geometry import Polygon
F, ID = 'public/data-pa/c/-2_2.json', 98; O, U, E = (-190.45, 250.06), (-.516, .8567), (.8567, .516)


def main():
    d = json.load(open(F, encoding='utf8')); b = next(b for b in d['b'] if b['i'] == ID); at = lambda t, e: (O[0] + U[0] * t + E[0] * e, O[1] + U[1] * t + E[1] * e)
    poly = lambda p: Polygon(list(zip(p[::2], p[1::2]))); flat = lambda g: [round(v, 2) for q in g.exterior.coords[:-1] for v in q]
    court = Polygon([at(-4, -4), at(36, -4), at(36, 20.1), at(-4, 20.1)]); rest = poly(b['p']).difference(court)
    if rest.geom_type != 'Polygon': rest = max(rest.geoms, key=lambda g: g.area)
    rest = rest.buffer(-.4, join_style=2).buffer(.4, join_style=2); rest = max(rest.geoms, key=lambda g: g.area) if rest.geom_type != 'Polygon' else rest
    print('building 98:', round(poly(b['p']).area), 'to', round(rest.area), 'square metres')
    if poly(b['p']).area - rest.area > 5: b['p'] = flat(rest)
    b['r']['u'] = [u for u in b['r']['u'] if not court.contains(poly(u['p']).representative_point())]; b['s'] = 'concrete'; b['f'] = 2
    if 'en' in b: b['en'] = [e for e in b['en'] if poly(b['p']).exterior.distance(Polygon([(e[0], e[1]), (e[0] + .01, e[1]), (e[0], e[1] + .01)])) < 1] or b.pop('en') and None
    if b.get('en') is None: b.pop('en', None)
    P = 'public/data-pa/pois.json'; pois = json.load(open(P, encoding='utf8')); keep = [p for p in pois if not (p['b'] == ID and p.get('lu') and abs(p['x'] + 198) + abs(p['z'] - 265) < 45)]        # no made-up shop on the courthouse
    if len(keep) < len(pois): json.dump(keep, open(P, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    s = json.dumps(d, separators=(',', ':'), ensure_ascii=False)
    if s != open(F, encoding='utf8').read(): open(F, 'w', encoding='utf8').write(s); print('written')


if __name__ == '__main__': main()
