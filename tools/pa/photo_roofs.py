"""Puts on the roofs that fit_roofs.py measured house by house in the 2017 lidar and that were then compared with the street photos (tools/regions/pa-roofs-<part>.json).
Run from the repository root before make_porches.py and make_openings.py; safe to repeat.   python tools/pa/photo_roofs.py south"""
import collections, glob, json, sys


def main():
    R = {int(k): v for a in sys.argv[1:] for k, v in json.load(open(f'tools/regions/pa-roofs-{a}.json', encoding='utf8'))['roofs'].items()}; n = collections.Counter()
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); was = json.dumps(c)
        for b in c.get('b', []):
            v = R.get(b['i'])
            if not v or b.get('mo'): continue
            for k in ('jr', 'dm'): b.pop(k, None)
            b.update(r=dict(t='g', r=[list(q) for q in v['r']]), e=v['e'], tp=max(q[5] for q in v['r']), f=max(1, round(v['e'] / 2.75)))
            if v['dm']: b['dm'] = v['dm']
            n['roofs'] += 1; n['dormers'] += len(v['dm'])
        if json.dumps(c) != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print(dict(n))


if __name__ == '__main__': main()
