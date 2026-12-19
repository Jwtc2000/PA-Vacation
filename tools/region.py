"""The map region the tools build. Set REGION to a file name in tools/regions (default uw); every script reads the same one.
Raw downloads for a region other than uw go in data/raw-<region>, so they never mix with the campus."""
import json, os

NAME = os.environ.get('REGION', 'uw')
R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regions', NAME + '.json'), encoding='utf8'))
W, S, E, N = R['bbox']
OX, OY = R['origin']
