# Cuts the page's fonts down to the letters it uses. Run after any change of Korean words:
#   python3 scripts/joule/fonts.py MonaSans[wdth,wght].ttf WantedSansVariable.woff2     (needs: pip install fonttools brotli)
# Mona Sans has a reserved font name, so the cut version carries another one, as its license asks.
import io, sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer
out = 'public/joule/fonts/'
def cut(font, chars, name, to):
    o = subset.Options(); o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk']; o.flavor = 'woff2'; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(font)
    for r in list(font['name'].names):
        if r.nameID in (1, 3, 4, 16): font['name'].setName(name, r.nameID, r.platformID, r.platEncID, r.langID)
        if r.nameID == 6: font['name'].setName(name.replace(' ', ''), 6, r.platformID, r.platEncID, r.langID)
    subset.save_font(font, to, o)
latin = list(range(0x20, 0x7f)) + [0xa0, 0xb0, 0xb7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2212]
f = TTFont(sys.argv[1]); f = instancer.instantiateVariableFont(f, {'wdth': (100, 125), 'wght': (400, 900)})
b = io.BytesIO(); f.save(b); b.seek(0); f = TTFont(b)
cut(f, latin, 'Joule Display', out + 'joule-display.woff2')
words = {ord(c) for p in ('src/joule/texts.ts', 'src/joule/guide.ts', 'src/joule/Page.astro', 'src/joule/Guide.astro') for c in open(p, encoding='utf8').read() if ord(c) > 0x2e7f}
f = TTFont(sys.argv[2]); cut(f, sorted(words), 'Joule Hangul', out + 'joule-hangul.woff2')
