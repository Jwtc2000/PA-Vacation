"""Gives shops, offices, halls and apartment houses the wall material street photos show, and another style where the map had taken a wooden hall for a stone church or a home for a shop (tools/regions/pa-wall-kinds.json).
Houses get the boards, stucco or brick of tools/regions/pa-house-walls.json; those in no photo have none noted and draw theirs in src/regions/pa/walls.ts.
Run from the repository root after make_roofs.py and before make_motels.py; safe to repeat.   python tools/pa/make_walls.py"""
import collections, glob, json

OWN = {'store': 'stucco', 'panel': 'panel', 'brick': 'brick', 'brickmod': 'brick', 'firehall': 'brick', 'industrial': 'metal', 'workshop': 'metal', 'stone': 'stone', 'concrete': 'concrete'}      # what each style is made of, as in src/world/spec.ts


def main():
    W = json.load(open('tools/regions/pa-wall-kinds.json', encoding='utf8'))['walls']; H = json.load(open('tools/regions/pa-house-walls.json', encoding='utf8'))['walls']; n = collections.Counter()
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); seen = 0
        for b in c.get('b', []):
            if b['s'] == 'house':
                h = H.get(str(b['i'])); had = b.pop('sd', None), b.pop('mt', None)
                if isinstance(h, list): b['mt'], b['c'] = h; n['brick houses'] += 1
                elif h: b['sd'] = h; n['houses with their own boards'] += 1
                seen += bool(h) or had != (None, None); continue
            w = W.get(str(b['i']))
            if not w: continue
            if len(w) > 1: n['style'] += b['s'] != w[1]; b['s'] = w[1]
            b.pop('mt', None); seen += 1
            if b['s'] != 'store': b.pop('bk', None)      # only shops have plain backs
            if len(w) > 3: b['c'], b['f'] = w[3:]
            if len(w) > 2 and w[2]: b['ro'] = w[2]; n['roll-up doors'] += w[2][1]
            if w[0] and w[0] != OWN.get(b['s']): b['mt'] = w[0]; n[w[0]] += 1
        if seen: s = json.dumps(c, separators=(',', ':'), ensure_ascii=False); open(f, 'w', encoding='utf8').write(s)
    print(dict(n))


if __name__ == '__main__': main()
