"""The words of the logo as outlines, so pictures of it need no font: brand/wordmark.svg, from National Park (SIL Open Font License).
Run it only when the name or its lettering changes, then tools/pa/make_brand.mjs, which makes everything else from it.
usage: python tools/pa/make_wordmark.py   (needs npm install, and pip install fonttools brotli)"""
import pathlib
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
SRC = 'node_modules/@fontsource-variable/national-park/files/national-park-latin-wght-normal.woff2'


def text(words, wght, size, x, y, track=0):
    f = instantiateVariableFont(TTFont(SRC), {'wght': wght}); gs, cmap, k = f.getGlyphSet(), f.getBestCmap(), size / f['head'].unitsPerEm; out = []
    for ch in words:
        g = cmap[ord(ch)]; pen = SVGPathPen(gs, lambda v: f'{v:.1f}'); gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, y))); out.append(pen.getCommands()); x += gs[g].width * k + track
    return ''.join(out), x


a, x1 = text('Strait', 800, 100, 0, 84); b, x2 = text('Up', 800, 100, x1 + 22, 75); c, x3 = text('Port Angeles', 600, 36, 4, 126, 2.7)
w = round(max(x2, x3)) + 2
pathlib.Path('brand/wordmark.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 138"><path id="strait" d="{a}"/><path id="up" d="{b}"/><path id="place" d="{c}"/></svg>\n')
print('brand/wordmark.svg', w)
