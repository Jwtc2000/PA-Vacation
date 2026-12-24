"""The map region the tools build. Set REGION to a file name in tools/regions (default uw); every script reads the same one.
Raw downloads for a region other than uw go in data/raw-<region>, so they never mix with the campus.

Importing this refuses to run in the wrong folder, so a REGION left over in the shell cannot write one region's files into
another's: the download and build scripts run from the region's raw folder (data/raw for uw, data/raw-<region> otherwise),
the scripts in FROM_ROOT from the project folder. REGION_ANY_DIR=1 turns the check off."""
import json, os, sys

NAME = os.environ.get('REGION', 'uw')
R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regions', NAME + '.json'), encoding='utf8'))
W, S, E, N = R['bbox']
OX, OY = R['origin']
RAW = 'raw' if NAME == 'uw' else 'raw-' + NAME
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FROM_ROOT = {'make_surround.py', 'fetch_transit.py', 'apply_signals.py'}


def check_dir(cwd=None, script=None):
    """None when cwd suits the script for this region, otherwise what is wrong."""
    cwd = os.path.abspath(cwd or os.getcwd()); script = os.path.basename(script if script is not None else (sys.argv[0] if sys.argv else ''))
    if script in FROM_ROOT:
        if os.path.normcase(cwd) != os.path.normcase(ROOT): return f'{script} runs from the project folder {ROOT}, not {cwd}'
    elif os.path.basename(cwd) != RAW:
        return f'REGION={NAME} keeps its raw files in data/{RAW}, but this is {cwd}. cd there, or set REGION to the region this folder holds'
    return None


if os.environ.get('REGION_ANY_DIR') != '1':
    _bad = check_dir()
    if _bad: sys.exit(_bad + ' (REGION_ANY_DIR=1 skips this check)')
