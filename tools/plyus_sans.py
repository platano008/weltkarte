"""Baut die Hausschrift „Plyus Sans“ aus Inter (SIL Open Font License 1.1, keine reservierten Namen).
Eigene Züge, angelehnt an das PLYUS-Logo:
  - Rundungen eckiger (die Bézier-Henkel werden verlängert, Bögen werden „squircle“-artig) und etwas breiter,
  - die Punkte von Satzzeichen werden schräge Parallelogramme wie im Logo, i-, j- und Umlautpunkte werden eckig,
  - Bindestriche und Gedankenstriche bekommen schräge Enden, das Plus steht schräg wie im Logo.
Schnitte: Text (Regular, SemiBold, Bold) und Display für Überschriften (Bold); auf Latein und die benutzten Zeichen
reduziert, nur die nötigen OpenType-Funktionen; Ausgabe als WOFF in fonts/.
Aufruf: python3 tools/plyus_sans.py [Ordner mit den Inter-OTFs]"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen

QUELLE = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter"
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts")
#            Quelle          Schnitt     Familie               Breite
SCHNITTE = [("Inter",        "Regular",  "Plyus Sans",         1.06),
            ("Inter",        "SemiBold", "Plyus Sans",         1.06),
            ("Inter",        "Bold",     "Plyus Sans",         1.06),
            ("InterDisplay", "Bold",     "Plyus Sans Display", 1.08)]
ECKIG = 1.45                 # Faktor für die Henkel der Kurven (1 = Original)
SCHRAEG = 0.244              # Neigung wie im Schriftzug (matrix 1.22 0 -0.244 1)
PUNKT_SCHRAEG = SCHRAEG      # Satzzeichen-Punkte im Winkel des Logos (stärker sieht aus wie ein Komma)
SATZZEICHEN = {"period", "colon", "semicolon", "exclam", "exclamdown", "question", "questiondown", "ellipsis", "periodcentered", "uni2024", "uni2025"}
STRICHE = {"hyphen", "endash", "emdash", "minus", "underscore", "uni00AD"}
ZEICHEN = "U+0020-007E,U+00A0-017F,U+0218-021B,U+2010-2027,U+2030-203A,U+2070-209F,U+20AC,U+20B4,U+20BD,U+2116,U+2190-2199,U+2212,U+2215,U+2248,U+2260-2265,U+25B2-25BC,U+2713"

def konturen(rec):
    k, akt = [], []
    for op, args in rec.value:
        akt.append((op, args))
        if op in ("closePath", "endPath"): k.append(akt); akt = []
    return k
def punkte(kontur): return [p for op, args in kontur for p in args]
def flaeche(pts): return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) / 2
def teilen(p0, c1, c2, p, t):
    """Bézier bei t teilen (de Casteljau)."""
    L = lambda a, b: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    a, b, c = L(p0, c1), L(c1, c2), L(c2, p); d, e = L(a, b), L(b, c); m = L(d, e)
    return (a, d, m), (e, c, p)
def hoehe_bei(p0, c1, c2, p, y):
    """t, an dem die Kurve die Höhe y erreicht (vom Stamm-Ende her gesucht)."""
    Y = lambda t: (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * c1[1] + 3 * (1 - t) * t * t * c2[1] + t ** 3 * p[1]
    ts = [1 - i / 400 for i in range(401)]
    for t0, t1 in zip(ts, ts[1:]):
        if (Y(t0) - y) * (Y(t1) - y) <= 0:
            for _ in range(40):
                tm = (t0 + t1) / 2
                if (Y(t0) - y) * (Y(tm) - y) <= 0: t1 = tm
                else: t0 = tm
            return (t0 + t1) / 2
    return None
def zwischen(y, a, b): return min(a, b) < y < max(a, b)
def ohne_kerben(kontur, upm):
    """Inter lässt Bögen schräg in den Stamm laufen; am Ansatz bleibt eine spitze Kerbe (oben am g, am Bauch vom b,
    an der Schulter vom n …). Die Kerbe wird vollständig gefüllt:
      - reicht der Stamm über den Bogen hinaus (b, d, p, q), wird die Ecke des Bogens am Stamm eckig;
      - endet der Stamm innerhalb des Bogens (n, m, h, g), wird das Stammende auf die Höhe des Bogens gesetzt
        und der Bogen ebenfalls eckig angeschlossen."""
    ops = []
    for op, a in kontur:   # kurze waagrechte Stücke zwischen Bogen und Stamm weglassen, Bogenende dorthin verschieben
        if op == "lineTo" and ops and ops[-1][1]:
            v = ops[-1][1][-1]; dx, dy = a[0][0] - v[0], a[0][1] - v[1]
            if abs(dx) < upm * .02 and abs(dy) < 2:
                if ops[-1][0] == "curveTo":
                    c1, c2, p = ops[-1][1]; ops[-1] = ("curveTo", (c1, (c2[0] + dx, c2[1]), a[0])); continue
                if ops[-1][0] == "lineTo" and abs(dx) + abs(dy) < 8: continue
        if op == "curveTo" and len(ops) > 1 and ops[-1][0] == "lineTo" and ops[-2][1]:
            v, w = ops[-2][1][-1], ops[-1][1][0]; dx = v[0] - w[0]
            if abs(dx) < upm * .02 and abs(v[1] - w[1]) < 2:          # kurzes Stück vor einem Bogen: Bogen beginnt gleich dort
                ops.pop(); c1, c2, p = a; a = ((c1[0] + dx, c1[1]), c2, p)
        ops.append((op, a))
    def hoehe_setzen(op_arg, y):   # Endpunkt eines lineTo/moveTo auf neue Höhe setzen
        op, a = op_arg; return (op, ((a[0][0], y),))
    out, i = [], 0
    while i < len(ops):
        op, a = ops[i]; nach = ops[i + 1] if i + 1 < len(ops) else (None, None)
        vor = out[-1][1][-1] if out and out[-1][1] else None
        if op == "curveTo" and nach[0] == "lineTo" and vor:            # Bogen → Stamm
            c1, c2, p = a; q = nach[1][0]
            if abs(q[0] - p[0]) < 8 and abs(q[1] - p[1]) > upm * .03 and not achsig(p, c2):
                if (q[1] - p[1]) * (vor[1] - p[1]) > 0 and abs(q[1] - p[1]) >= abs(vor[1] - p[1]):
                    out.append(("lineTo", ((p[0], vor[1]),))); i += 1; continue          # Stamm reicht weiter: Ecke eckig
                weiter = ops[i + 2] if i + 2 < len(ops) else (None, None)
                if zwischen(q[1], p[1], vor[1]) and (weiter[0] == "curveTo" or weiter[0] == "lineTo" and abs(weiter[1][0][1] - q[1]) < 2):
                    out.append(("lineTo", ((p[0], vor[1]),)))                           # Stamm endet im Bogen: Stammende auf Bogenhöhe
                    ops[i + 1] = hoehe_setzen(nach, vor[1])
                    if weiter[0] == "lineTo": ops[i + 2] = hoehe_setzen(weiter, vor[1])
                    i += 1; continue
                if zwischen(q[1], p[1], vor[1]):                                         # sonst: Bogen auf Höhe des Stammendes abschneiden
                    t = hoehe_bei(vor, c1, c2, p, q[1])
                    if t:
                        (k1, k2, m), _ = teilen(vor, c1, c2, p, t); out += [("curveTo", (k1, k2, m)), ("lineTo", (q,))]; i += 2; continue
        if op == "curveTo" and nach[0] == "curveTo" and vor:           # zwei Bögen treffen sich in einer Spitze (Mitte vom m)
            c1, c2, p = a; d1, d2, p2 = nach[1]
            if not achsig(p, c2) and not achsig(p, d1) and abs(vor[1] - p2[1]) < upm * .03 and p[1] < min(vor[1], p2[1]) - upm * .05:
                out.append(("lineTo", (p2,))); i += 2; continue
        if op == "lineTo" and nach[0] == "curveTo" and vor:            # Stamm → Bogen
            p0 = a[0]; c1, c2, p = nach[1]
            if abs(vor[0] - p0[0]) < 8 and abs(vor[1] - p0[1]) > upm * .03 and not achsig(p0, c1):
                if (vor[1] - p0[1]) * (p[1] - p0[1]) > 0 and abs(vor[1] - p0[1]) >= abs(p[1] - p0[1]):
                    out += [("lineTo", ((p0[0], p[1]),)), ("lineTo", (p,))]; i += 2; continue
                if zwischen(vor[1], p0[1], p[1]) and len(out) > 1 and out[-1][0] in ("lineTo", "moveTo") and out[-2][0] in ("lineTo", "moveTo") \
                        and abs(out[-2][1][0][1] - vor[1]) < 2:
                    out[-1] = hoehe_setzen(out[-1], p[1]); out[-2] = hoehe_setzen(out[-2], p[1])
                    out.append(("lineTo", (p,))); i += 2; continue
                if zwischen(vor[1], p0[1], p[1]):
                    t = hoehe_bei(p, c2, c1, p0, vor[1])
                    if t:
                        (u1, u2, mm), _ = teilen(p, c2, c1, p0, t); out += [("lineTo", (mm,)), ("curveTo", (u2, u1, p))]; i += 2; continue
        out.append((op, a)); i += 1
    return out
def achsig(a, b):
    """Henkel liegt waagrecht oder senkrecht (Tangente an einem Scheitelpunkt)."""
    dx, dy = abs(b[0] - a[0]), abs(b[1] - a[1])
    return dx + dy > 0 and min(dx, dy) <= .06 * max(dx, dy)
def parallelogramm(x0, y0, x1, y1, links_dreh, neigung=SCHRAEG):
    """Rechteck mit schräg geschnittenen Seiten; Drehsinn wie die ursprüngliche Kontur."""
    t = (y1 - y0) / 2 * neigung
    p = [(x0 - t, y0), (x1 - t, y0), (x1 + t, y1), (x0 + t, y1)]
    return p if links_dreh else p[::-1]

def umbauen(f, breite):
    upm = f["head"].unitsPerEm; top = f["CFF "].cff.topDictIndex[0]; cs = top.CharStrings
    # Die Stifte unten schreiben die volle Breite in jedes Zeichen; dann müssen die Basiswerte 0 sein,
    # sonst lesen manche Systeme (z. B. Windows) viel zu breite Zeichen und die Schrift läuft weit auseinander.
    for p in ([top.Private] if not hasattr(top, "FDArray") else [fd.Private for fd in top.FDArray]): p.nominalWidthX = 0; p.defaultWidthX = 0
    for name in list(cs.keys()):
        alt = cs[name]; rec = RecordingPen(); alt.draw(rec)
        rec.value = [(op, tuple((x * breite, y) for x, y in args)) for op, args in rec.value]
        pen = T2CharStringPen(round(f["hmtx"][name][0] * breite), None)
        for kontur in konturen(rec):
            pts = punkte(kontur)
            if not pts: continue
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]; w, h = max(xs) - min(xs), max(ys) - min(ys)
            kurven = sum(op == "curveTo" for op, _ in kontur)
            ecken = [args[-1] for op, args in kontur if args]
            if kurven == 4 and max(w, h) < upm * .24 and .75 < w / max(h, 1) < 1.33:          # runder Punkt
                s = max(w, h) * .9; cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
                neu = parallelogramm(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2, flaeche(ecken) > 0, PUNKT_SCHRAEG if name.split(".")[0] in SATZZEICHEN else 0)
                pen.moveTo(neu[0]); [pen.lineTo(p) for p in neu[1:]]; pen.closePath(); continue
            if name.split(".")[0] in STRICHE and kurven == 0:                                               # Striche: schräge Enden
                neu = parallelogramm(min(xs) + h * SCHRAEG / 2, min(ys), max(xs) - h * SCHRAEG / 2, max(ys), flaeche(ecken) > 0)
                pen.moveTo(neu[0]); [pen.lineTo(p) for p in neu[1:]]; pen.closePath(); continue
            kontur = ohne_kerben(kontur, upm)
            schief = name.split(".")[0] == "plus"
            if schief: cy = (min(ys) + max(ys)) / 2
            T = (lambda p: (p[0] + (p[1] - cy) * SCHRAEG, p[1])) if schief else (lambda p: p)
            p0 = None
            for op, args in kontur:
                args = tuple(T(a) for a in args)
                if op == "moveTo": pen.moveTo(args[0]); p0 = args[0]
                elif op == "lineTo": pen.lineTo(args[0]); p0 = args[0]
                elif op == "curveTo":
                    c1, c2, p = args
                    c1 = (p0[0] + (c1[0] - p0[0]) * ECKIG, p0[1] + (c1[1] - p0[1]) * ECKIG)
                    c2 = (p[0] + (c2[0] - p[0]) * ECKIG, p[1] + (c2[1] - p[1]) * ECKIG)
                    pen.curveTo(c1, c2, p); p0 = p
                elif op == "qCurveTo": pen.qCurveTo(*args); p0 = args[-1]
                elif op == "closePath": pen.closePath()
                elif op == "endPath": pen.endPath()
        neu = pen.getCharString(private=alt.private, globalSubrs=alt.globalSubrs)
        if cs.charStringsAreIndexed: cs.charStringsIndex[cs.charStrings[name]] = neu
        else: cs.charStrings[name] = neu
    for n, (w, l) in list(f["hmtx"].metrics.items()): f["hmtx"].metrics[n] = (round(w * breite), round(l * breite))

for quelle, schnitt, familie, breite in SCHNITTE:
    f = TTFont(os.path.join(QUELLE, f"{quelle}-{schnitt}.otf"))
    o = subset.Options(); o.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "case", "tnum", "frac", "sups"]
    o.name_IDs = ["*"]; o.name_languages = ["*"]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=subset.parse_unicodes(ZEICHEN)); s.subset(f)
    umbauen(f, breite)
    voll, ps = f"{familie} {schnitt}", (familie + "-" + schnitt).replace(" ", "")
    for r in f["name"].names:   # neuer Name, Lizenzangaben (0, 13, 14) bleiben unverändert
        if r.nameID in (1, 16): r.string = familie
        elif r.nameID in (2, 17): r.string = schnitt
        elif r.nameID == 3: r.string = f"{ps};Plyus"
        elif r.nameID == 4: r.string = voll
        elif r.nameID == 6: r.string = ps
    f.flavor = "woff"; ziel = os.path.join(ZIEL, ps + ".woff"); f.save(ziel)
    print(ps, os.path.getsize(ziel) // 1024, "KB")
