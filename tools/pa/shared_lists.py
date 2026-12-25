"""Writes the three lists that most Port Angeles map tools change (public/data-pa/pois.json, uses.json and wires.json) with one entry on each
line: one shop sign, one building number under its type, one pole, span, drop, transformer or guy wire. They are still plain JSON, so the game
and the tests read them as before, but two changes to different entries now merge by themselves instead of clashing on one long line.

Every tool that writes one of the three calls `save(path, data)` here. Any other file is written on one line, as it always was."""
import json, os

D = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
STEP = dict(poles=2, lines=3, drops=4, cans=3, guys=3)      # numbers per entry in wires.json (src/regions/pa/wires.ts)
rows = lambda r: '[\n' + ',\n'.join(r) + '\n]'


def text(name, o):
    if name == 'pois.json': return rows(map(D, o)) + '\n'
    if name == 'uses.json': return '{\n' + ',\n'.join(D(k) + ':' + rows(map(D, sorted(v))) for k, v in o.items()) + '\n}\n'      # in rising order, so that new numbers land in different places
    if name == 'wires.json': return '{\n' + ',\n'.join(D(k) + ':' + rows(','.join(map(D, v[i:i + n])) for i in range(0, len(v), n)) for k, v in o.items() for n in [STEP.get(k, 1)]) + '\n}\n'
    return D(o)


def save(path, o):
    s = text(os.path.basename(path), o); back = json.loads(s); assert back == o or {k: sorted(v) for k, v in o.items()} == back, path
    with open(path, 'w', encoding='utf8') as f: f.write(s)


if __name__ == '__main__':      # python3 tools/pa/shared_lists.py: puts the three lists in this form, whatever wrote them last
    for f in ('pois', 'uses', 'wires'): p = f'public/data-pa/{f}.json'; save(p, json.load(open(p, encoding='utf8')))
