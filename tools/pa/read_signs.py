"""Finds the traffic signs, hydrants and benches of Port Angeles in Mapillary's list of things its street photos show (positions are good to 3 to 5 m).
Writes tools/regions/pa-signs.json for tools/pa/make_signs.py:
  signs    [kind, x, z, turn], the kinds as src/regions/pa/roadsigns.ts draws them, plus `stop`; the turn is the way the sign looks
  none     [x, z, turn] where three or more photos come up to a corner and no stop sign is in any of them
  hydrant  [x, z]   and   bench  [x, z]
Run from the repository root with MAPILLARY_TOKEN set; about a minute.   python tools/pa/read_signs.py"""
import concurrent.futures as cf, json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__)); import read_walls as rw

KIND = {'regulatory--stop--g1': 'stop', 'warning--pedestrians-crossing--g4': 'ped', 'warning--school-zone--g2': 'school', 'warning--playground--g3': 'play', 'regulatory--no-entry--g1': 'dne', 'regulatory--one-way-left--g3': 'owL', 'regulatory--one-way-right--g3': 'owR',
        'regulatory--one-way-left--g2': 'owvL', 'regulatory--one-way-right--g2': 'owvR', 'regulatory--yield--g1': 'yield', 'regulatory--no-parking-or-no-stopping--g1': 'np', 'regulatory--no-parking-or-no-stopping--g3': 'npside', 'information--hospital--g1': 'hosp',
        'information--tsunami-evacuation_route--g1': 'wave', 'regulatory--no-right-turn--g1': 'noR', 'regulatory--no-left-turn--g1': 'noL', 'regulatory--turn-left--g2': 'onlyL', 'regulatory--turn-right--g3': 'onlyR', 'regulatory--bicycles-yield-or-use-signal--g1': 'bike',
        'warning--stop-ahead--g1': 'stopah', 'warning--traffic-signals--g3': 'sigah', 'warning--trucks-crossing--g2': 'truck', 'warning--turn-right--g1': 'turnR', 'warning--turn-left--g1': 'turnL', 'warning--junction-with-a-side-road-perpendicular-left--g3': 'sideL',
        'warning--junction-with-a-side-road-perpendicular-right--g3': 'sideR', 'complementary--both-directions--g1': 'both', 'complementary--one-direction-left--g1': 'left', 'complementary--one-direction-right--g1': 'right', 'complementary--chevron-left--g1': 'chevL',
        'complementary--chevron-right--g1': 'chevR', 'regulatory--keep-right--g4': 'keepR', 'regulatory--lane-control--g1': 'lane', 'regulatory--end-of-school-zone--g1': 'endsch', 'regulatory--texts-four-lines--g1': 'ferry', 'regulatory--truck-route--g1': 'trucks',
        'complementary--maximum-speed-limit-20--g1': 'mph20', 'complementary--maximum-speed-limit-15--g1': 'mph15', 'complementary--keep-left--g1': 'plL', 'complementary--keep-right--g1': 'plR', 'regulatory--one-way-straight--g1': 'blU', 'regulatory--one-way-left--g1': 'blL', 'regulatory--one-way-right--g1': 'blR'}
for v, g in ((15, 3), (20, 3), (25, 2), (30, 3), (35, 2), (40, 3), (45, 3)): KIND[f'regulatory--maximum-speed-limit-{v}--g{g}'] = f's{v}'
SINCE = '2021'      # older sightings may be gone by now


def found():
    F = 'id,object_value,geometry,aligned_direction,last_seen_at'
    def box(b):
        v = rw.get('map_features', fields=F, bbox=','.join('%.5f' % q for q in b), limit=2000)['data']
        if len(v) < 1900 or b[2] - b[0] < .0004: return v
        w, s, e, n = b; x, y = (w + e) / 2, (s + n) / 2; return [i for q in ((w, s, x, y), (x, s, e, y), (w, y, x, n), (x, y, e, n)) for i in box(q)]
    W, S, E, N = json.load(open('tools/regions/pa.json'))['bbox']; st = .004
    with cf.ThreadPoolExecutor(12) as p: r = list(p.map(box, [(W + i * st, S + j * st, W + i * st + st, S + j * st + st) for i in range(math.ceil((E - W) / st)) for j in range(math.ceil((N - S) / st))]))
    return list({q['id']: q for v in r for q in v}.values())


def turned(a, b): return abs((a - b + math.pi) % (2 * math.pi) - math.pi)


def main():
    S, two = [], {'object--fire-hydrant': [], 'object--bench': []}
    for q in sorted(found(), key=lambda q: q['last_seen_at'], reverse=True):       # the newest sighting of a thing stands for the older ones beside it
        k = KIND.get(q['object_value'])
        if q['last_seen_at'] < SINCE or not k and q['object_value'] not in two: continue
        x, y, g = rw.utm(*q['geometry']['coordinates']); x -= rw.OX; z = rw.OY - y
        if not k:
            if all(math.dist((x, z), o) > 9 for o in two[q['object_value']]): two[q['object_value']].append((round(x, 1), round(z, 1)))
        elif q.get('aligned_direction') is not None:
            r = math.pi - math.radians(q['aligned_direction']) + g; r = (r + math.pi) % (2 * math.pi) - math.pi
            if not any((o[0] == k or o[0][0] == k[0] == 's' and o[0][1:].isdigit() and k[1:].isdigit()) and math.dist((x, z), o[1:3]) < 11 and turned(r, o[3]) < .7 for o in S): S.append((k, round(x, 1), round(z, 1), round(r, 2)))
    P = np.array([rw.cam(i)[:2] for i in rw.photos()]); T = cKDTree(P); nav = json.load(open('public/data-pa/nav.json', encoding='utf8'))['car']; none = []
    for e in nav['e']:
        for p in (e['p'], [v for i in range(len(e['p']) - 2, -1, -2) for v in e['p'][i:i + 2]]):        # up to each end of every street
            x, z = p[-2:]; k = len(p) - 4
            while k > 0 and math.dist(p[k:k + 2], (x, z)) < 9: k -= 2
            r = math.atan2(p[k] - x, p[k + 1] - z); s, c = math.sin(r), math.cos(r); near = P[T.query_ball_point((x, z), 45)] - (x, z)
            if len(near) and ((near @ (s, c) > 12) & (abs(near @ (c, -s)) < e['w'] / 2 + 2)).sum() >= 3 and not any(o[0] == 'stop' and math.dist((x, z), o[1:3]) < 24 and turned(r, o[3]) < .8 for o in S): none.append((round(x, 1), round(z, 1), round(r, 2)))
    o = dict(signs=sorted(S), none=sorted(none), hydrant=sorted(two['object--fire-hydrant']), bench=sorted(two['object--bench'])); print({k: len(v) for k, v in o.items()})
    with open('tools/regions/pa-signs.json', 'w', encoding='utf8') as f: f.write('{\n' + ',\n'.join(f'"{k}": [\n' + ',\n'.join(json.dumps(q) for q in v) + ']' for k, v in o.items()) + '}\n')


if __name__ == '__main__': main()
