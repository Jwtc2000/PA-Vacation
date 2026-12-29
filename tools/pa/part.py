"""One part of town: the outlines in tools/regions/pa-fences-<name>.json. A tool that takes a name takes away and stands only what lies inside them, so the rest of town stays as it is."""
import json
from shapely import contains_xy, prepare
from shapely.geometry import Polygon
from shapely.ops import unary_union


def part(names):
    """names: what follows the tool's name on the command line. Returns a test for a place; without a name every place is in."""
    names = [a for a in names if not a.startswith('-')]
    if not names: return lambda x, z: True
    A = json.load(open(f'tools/regions/pa-fences-{names[0]}.json', encoding='utf8'))['area']; U = unary_union([Polygon(list(zip(p[::2], p[1::2])) if not isinstance(p[0], list) else p).buffer(0) for p in A]); prepare(U)
    return lambda x, z: bool(contains_xy(U, x, z))
