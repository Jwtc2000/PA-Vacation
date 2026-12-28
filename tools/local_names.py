"""Regions other than the campus swap campus words out of the made-up shop names brands.py writes: tools/regions/<region>.names.json
maps a word or phrase to its local one ("Hungry Husky" -> "Hungry Gull"). The campus has no such file, so its names stay as they were.

An already built pois.json can be fixed in place, from the project folder: python3 tools/local_names.py pa public/data-pa/pois.json"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def table(region, kind='names'):
    """kind 'places': the names of businesses that the public map gives to grounds, yards and car parks, and what the game calls them instead (whole names only)."""
    p = os.path.join(HERE, 'regions', f'{region}.{kind}.json')
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}


def swapper(t):
    """One pass, longest phrase first, whole words only, so 'Brooklyn Ave' wins over 'Ave' and 'McDawgal's' is not read as 'Dawg'."""
    if not t: return lambda n: n
    pat = re.compile(r"(?<![\w'-])(" + '|'.join(re.escape(a) for a in sorted(t, key=len, reverse=True)) + r")(?![\w-])")
    return lambda n: pat.sub(lambda m: t[m.group(1)], n)


localize = swapper(table(os.environ.get('REGION', 'uw')))

if __name__ == '__main__':
    region, path = sys.argv[1], sys.argv[2]; f = swapper(table(region)); P = json.load(open(path, encoding='utf8')); n = 0
    for p in P:
        new = f(p['n'])
        if new != p['n']: n += 1; p['n'] = new
    sys.path.insert(0, os.path.join(HERE, 'pa')); from shared_lists import save; save(path, P)      # one sign on each line
    print(f'{n} of {len(P)} names changed in {path}')
