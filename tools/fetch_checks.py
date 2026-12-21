"""Checks the download scripts share so a failed or mismatched download stops the build instead of leaving holes.
ALLOW_HOLES=1 lets a build go on past failed tiles, as the tools used to."""
import json, os, sys, time


def check_extent(ex, path='extent.json'):
    """Stop if the raw folder already holds a box other than ex: its dtm.tif, lidar.npz and the rest were made for that box."""
    if not os.path.exists(path): return
    old = json.load(open(path))
    if {k: old.get(k) for k in ex} != ex:
        sys.exit(f'{path} holds {old}, but this region needs {ex}. This folder was downloaded for another box: move it aside '
                 '(or delete extent.json, dtm.tif, lidar.npz and the other downloads) and fetch again')


def holes(what, failed):
    """Stop, listing what failed, instead of leaving holes in the data, unless ALLOW_HOLES=1."""
    failed = list(failed)
    if not failed: return
    names = ', '.join(str(f) for f in failed[:20]) + (f' and {len(failed) - 20} more' if len(failed) > 20 else '')
    if os.environ.get('ALLOW_HOLES') == '1': print(f'warning: {len(failed)} {what} failed, left as holes (ALLOW_HOLES=1): {names}', flush=True); return
    sys.exit(f'{len(failed)} {what} failed: {names}. Run again to retry them, or set ALLOW_HOLES=1 to build with holes')


def get_tile(s, url, f, tries=4, wait=3):
    """Download url to file f through a .part file, retrying with a growing wait. None when done, '404' when the tile does
    not exist, otherwise the last error."""
    err = None
    for k in range(tries):
        try:
            r = s.get(url, stream=True, timeout=600)
            if r.status_code == 404: return '404'
            r.raise_for_status()
            with open(f + '.part', 'wb') as q:
                for c in r.iter_content(1 << 20): q.write(c)
            os.replace(f + '.part', f); return None
        except Exception as e: err = e; print('retry', url, e, flush=True)
        if k < tries - 1: time.sleep(wait * (k + 1))
    return str(err) or 'failed'


def overpass_error(j):
    """Why an Overpass answer cannot be used, or None. Overpass answers 200 with a 'remark' when a query timed out or ran
    out of memory, and the elements are then cut short."""
    if not isinstance(j, dict) or not isinstance(j.get('elements'), list): return 'no elements in the answer'
    if j.get('remark'): return 'remark: ' + str(j['remark'])
    return None
