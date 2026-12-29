"""Puts on the roofs that fit_roofs.py measured house by house in the 2017 lidar and that were then compared with the street photos (tools/regions/pa-roofs-<part>.json).
`s` in an entry gives the building another kind (canopy: a roof on posts, such as an open carport), with `c` the colour of its edge, `tr` of its trim, `pc` of its posts. `new` holds roofs on posts that the map does not have.
Run from the repository root before make_porches.py and make_openings.py; safe to repeat.   python tools/pa/photo_roofs.py south"""
import collections, glob, json, math, os, sys


def main():
    R = {int(k): v for a in sys.argv[1:] for k, v in json.load(open(f'tools/regions/pa-roofs-{a}.json', encoding='utf8'))['roofs'].items()}; n = collections.Counter(); N = collections.defaultdict(list)
    for a in sys.argv[1:]:
        for b in json.load(open(f'tools/regions/pa-roofs-{a}.json', encoding='utf8')).get('new', []): N['_'.join(str(math.floor(sum(b['p'][k::2]) / len(b['p'][k::2]) / 128)) for k in (0, 1))].append(b)
    ours = {b['i'] for v in N.values() for b in v}
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); was = json.dumps(c); q = N.get(os.path.basename(f)[:-5], [])
        if q or any(b['i'] in ours for b in c.get('b', [])): c['b'] = [b for b in c.get('b', []) if b['i'] not in ours] + [dict(b) for b in q]; n['new roofs on posts'] += len(q)
        for b in c.get('b', []):
            v = R.get(b['i'])
            if not v or b.get('mo'): continue
            for k in ('jr', 'dm'): b.pop(k, None)
            b.update(r=dict(t='g', r=[list(q) for q in v['r']]), e=v['e'], tp=max(q[5] for q in v['r']), f=max(1, round(v['e'] / 2.75)))
            if v['dm']: b['dm'] = v['dm']
            if v.get('s'): b.update({k: v[k] for k in ('s', 'c', 'tr', 'pc') if k in v}); [b.pop(k, None) for k in ('op', 'en', 'po', 'pf', 'hd', 'dc')]
            n['roofs'] += 1; n['dormers'] += len(v['dm'])
        if json.dumps(c) != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print(dict(n))


if __name__ == '__main__': main()
