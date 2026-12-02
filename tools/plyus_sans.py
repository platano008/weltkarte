"""Baut die Hausschrift „Plyus Sans“ aus Inter (SIL Open Font License 1.1, keine reservierten Namen).
Schnitte: Text (Regular, SemiBold, Bold) und Display für Überschriften (Bold).
Auf Latein und die benutzten Zeichen reduziert, nur die nötigen OpenType-Funktionen; Ausgabe als WOFF in fonts/.
Aufruf: python3 tools/plyus_sans.py [Ordner mit den Inter-OTFs]"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools import subset

QUELLE = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter"
ZIEL = os.path.join(os.path.dirname(__file__), "..", "fonts")
SCHNITTE = [("Inter", "Regular", "Plyus Sans"), ("Inter", "SemiBold", "Plyus Sans"), ("Inter", "Bold", "Plyus Sans"), ("InterDisplay", "Bold", "Plyus Sans Display")]
ZEICHEN = "U+0020-007E,U+00A0-017F,U+0218-021B,U+2010-2027,U+2030-203A,U+2070-209F,U+20AC,U+20B4,U+20BD,U+2116,U+2190-2199,U+2212,U+2215,U+2248,U+2260-2265,U+25B2-25BC,U+2713"

for quelle, schnitt, familie in SCHNITTE:
    f = TTFont(os.path.join(QUELLE, f"{quelle}-{schnitt}.otf"))
    o = subset.Options(); o.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "case", "tnum", "frac", "sups"]; o.name_IDs = ["*"]; o.name_languages = ["*"]; o.notdef_outline = True; o.flavor = "woff"
    s = subset.Subsetter(o); s.populate(unicodes=subset.parse_unicodes(ZEICHEN)); s.subset(f)
    voll, ps = f"{familie} {schnitt}", (familie + "-" + schnitt).replace(" ", "")
    for r in f["name"].names:   # neuer Name, Lizenzangaben (0, 13, 14) bleiben unverändert
        if r.nameID in (1, 16): r.string = familie
        elif r.nameID in (2, 17): r.string = schnitt
        elif r.nameID in (3,): r.string = f"{ps};Plyus"
        elif r.nameID == 4: r.string = voll
        elif r.nameID == 6: r.string = ps
    f.flavor = "woff"; f.save(os.path.join(ZIEL, ps + ".woff"))
    print(ps, os.path.getsize(os.path.join(ZIEL, ps + ".woff")) // 1024, "KB")
