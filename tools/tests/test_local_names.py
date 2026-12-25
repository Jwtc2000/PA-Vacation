"""Offline check of tools/local_names.py: python3 tools/tests/test_local_names.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from local_names import swapper, table

assert table('uw') == {}, 'the campus must keep its names'
f = swapper(table('pa'))
for a, b in [('Brooklyn Ave Bistro', 'Lincoln Street Bistro'), ('Ave Mart', 'Front Street Mart'), ('Hungry Husky Pho', 'Hungry Gull Pho'), ("McDawgal's", "McClammy's"), ('Iron Dawg Barbell', 'Iron Ridge Barbell'),
             ('Dawg Grocery', 'Harbor Grocery'), ('Avenue Books', 'Avenue Books'), ('Dog-Eared Press', 'Dog-Eared Press'), ('Soundwave Studio', 'Soundwave Studio')]:
    assert f(a) == b, (a, f(a), b)
places = table('pa', 'places')
assert places['Platypus Marine'] == 'Boatyard' and table('uw', 'places') == {}
for r in ('pa', 'edmonds'): assert swapper(table(r))('Rainshadow Realty') == 'Soggy Acre Realty' and swapper(table(r))('U.S.ish Bank') == 'Loose Change Bank' and swapper(table(r))('AT&Tea') == 'One Bar Wireless'
assert swapper({})('Ave Mart') == 'Ave Mart'
print('all passed')
