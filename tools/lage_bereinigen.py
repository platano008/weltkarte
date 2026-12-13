#!/usr/bin/env python3
"""Lagedaten (import/lage.geojson) genau machen:
   - Flächen gehören nach ihrer Farbe zur Ebene: blau = "ukraine-terr", rot = "russian-terr"
     (die Quelle hat blaue Flächen auch in "Russian Terr" und "Gray zone").
   - Alle Flächen enden an der echten Staatsgrenze der Ukraine (mit Krim).
   - Russisch gewinnt bei Überschneidung (neuere Frontänderungen).
   - Aneinanderstoßende Flächen einer Seite werden verschmolzen, so gibt es nur Linien an der Front und an der Grenze.
   - Grauzone ist keine Fläche, sondern die Lücke zwischen Blau und Rot. Lücken, die keine Grauzone sind
     (z. B. entlang der Westgrenze oder zwischen besetztem Gebiet und der russischen Grenze), werden gefüllt.
   - Ränder an der Staatsgrenze bestehen aus genau denselben Punkten wie Russland (daten/russland.geojson),
     so grenzen Hell- und Dunkelrot nahtlos aneinander.
Grenzen: tools/grenze.py (Natural Earth 10m, Landgrenze zu Russland aus OpenStreetMap).
Aufruf:  python3 tools/lage_bereinigen.py ne0.geojson ne1.geojson osm_ukr.geojson osm_rus.geojson [Datei]
         Datei: Lagedaten (Standard import/lage.geojson) oder ein Editor-Entwurf (entwurf/karte.json, Lage unter "lage")
"""
import sys, json, copy, os
from shapely.geometry import shape, mapping, Polygon
from shapely.ops import unary_union
import shapely
sys.path.insert(0, os.path.dirname(__file__)); import grenze

BLAU = "#0070c0"
GRENZE_STAND = 4             # erhöhen, wenn sich die Grenze ändert (gleiche Zahl in editor.html und karte.js)
GRAUZONE_BREITE = 0.12       # Lücken bis so weit (Grad) vom besetzten Gebiet sind Grauzone, alles weiter weg ist ukrainisch

ne0, ne1, osm_ukr, osm_rus = (json.load(open(p)) for p in sys.argv[1:5])
UKRAINE = grenze.ukraine(ne0, ne1, osm_ukr, osm_rus)[0]

DATEI = sys.argv[5] if len(sys.argv) > 5 else "import/lage.geojson"
huelle = json.load(open(DATEI)); lage = huelle.get("lage", huelle)
flaeche = lambda f: f["properties"].get("art") == "flaeche" and f["properties"].get("ebene") != "base"
ist_blau = lambda p: p.get("fuellung") == BLAU or p.get("ebene") in ("ukraine-terr", "gray-zone")

glatt = lambda f: shape(f["geometry"]).buffer(0).simplify(0.0002, preserve_topology=True).buffer(0)   # vor dem Zuschneiden vereinfachen
ua, ru, rest = [], [], []
for f in lage["features"]:
    if not flaeche(f): rest.append(f); continue
    p = f["properties"]
    if ist_blau(p):
        p.update(ebene="ukraine-terr", fuellung=BLAU, linie=BLAU, deckkraft=0.25); ua.append([f, glatt(f)])
    else:
        p["ebene"] = "russian-terr"; ru.append([f, glatt(f)])

for e in ru: e[1] = e[1].intersection(UKRAINE)
RU = unary_union([g for _, g in ru])
for e in ua: e[1] = e[1].intersection(UKRAINE).difference(RU)
UA = unary_union([g for _, g in ua])

def anhaengen(stueck, gruppe):
    """Lücke der Fläche zuschlagen, an die sie am längsten grenzt"""
    beste = max(gruppe, key=lambda e: stueck.buffer(1e-5).intersection(e[1]).area)
    beste[1] = unary_union([beste[1], stueck])

luecke = UKRAINE.difference(UA).difference(RU)
gefuellt = {"ua": 0.0, "ru": 0.0}
for s in (luecke.geoms if hasattr(luecke, "geoms") else [luecke]):
    an_ru, an_ua = s.distance(RU) < 1e-4, s.distance(UA) < 1e-4
    if an_ru and not an_ua: anhaengen(s, ru); gefuellt["ru"] += s.area; continue
    weit = s if not an_ru else s.difference(RU.buffer(GRAUZONE_BREITE))
    for t in (weit.geoms if hasattr(weit, "geoms") else [weit]):
        if t.area > 1e-8: anhaengen(t, ua); gefuellt["ua"] += t.area

import math
def ohne_spitzen(ring, grad=10):
    """Nadelspitzen (Ecken spitzer als 10°, z. B. wo zwei Flächen der Quelle schief aneinanderstießen) entfernen"""
    p = list(ring.coords)[:-1]; k = math.cos(math.radians(48))
    geaendert = True
    while geaendert and len(p) > 3:
        geaendert = False
        for i in range(len(p)):
            a, b, c = p[i-1], p[i], p[(i+1) % len(p)]
            u = ((a[0]-b[0])*k, a[1]-b[1]); v = ((c[0]-b[0])*k, c[1]-b[1])
            nu, nv = math.hypot(*u), math.hypot(*v)
            if nu == 0 or nv == 0 or math.degrees(math.acos(max(-1, min(1, (u[0]*v[0]+u[1]*v[1])/(nu*nv))))) < grad:
                del p[i]; geaendert = True; break
    return p + [p[0]]
def runden(c):
    return [runden(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
# aneinanderstoßende Flächen derselben Seite zu einer verschmelzen: keine Linien mitten im Gebiet (alte Oblast-Grenzen der Quelle)
def verschmelzen(gruppe):
    if not gruppe: return []
    vorlage = max(gruppe, key=lambda e: e[1].area)[0]
    return [[vorlage, unary_union([g for _, g in gruppe]).buffer(1e-7).buffer(-1e-7)]]
# schmale Risse im russischen Gebiet (unter ~300 m breit, wo zwei Flächen der Quelle nicht ganz aneinanderstoßen) schließen;
# danach wieder genau an der Staatsgrenze abschneiden, Russisch gewinnt
RISS = 0.004
RU_V, UA_V = verschmelzen(ru), verschmelzen(ua)
def risse(g):
    """nur die Risse dazunehmen (nicht die Rundungsreste des Puffers), die Ränder des Originals bleiben exakt"""
    dazu = g.buffer(RISS).buffer(-RISS).difference(g).intersection(UKRAINE)
    teile = [t.simplify(0.0002) for t in (dazu.geoms if hasattr(dazu, "geoms") else [dazu]) if t.area > 2e-6]
    return unary_union([g] + teile) if teile else g
for e in RU_V: e[1] = risse(e[1])
for e in UA_V: e[1] = e[1].difference(unary_union([g for _, g in RU_V]))
teile = lambda g: [t for t in (g.geoms if hasattr(g, "geoms") else [g]) if isinstance(t, Polygon) and t.area >= 1e-7]
neu = []
for f, g in UA_V + RU_V:
    # erst aufs Raster (dann fallen doppelte Punkte an Spitzen zusammen), dann winzige Löcher und Nadelspitzen weg
    for t in teile(shapely.set_precision(g.buffer(0), grenze.RASTER)):
        t = Polygon(ohne_spitzen(t.exterior), [ohne_spitzen(h) for h in t.interiors if Polygon(h).area > 1e-6]).buffer(0)
        for q in teile(shapely.set_precision(t, grenze.RASTER)):
            n = copy.deepcopy(f); n["geometry"] = {"type": "Polygon", "coordinates": runden(mapping(q)["coordinates"])}; neu.append(n)
lage["features"] = neu + rest

zahl = {}
for f in lage["features"]: zahl[f["properties"].get("ebene")] = zahl.get(f["properties"].get("ebene"), 0) + 1
lage["meta"]["grenze"] = GRENZE_STAND      # Editor: ältere, lokal gemerkte Stände mit alter Grenze werden nicht mehr geladen
lage["meta"]["ebenen"] = [dict(L, anzahl=zahl.get(L["id"], 0)) for L in lage["meta"]["ebenen"] if L["id"] != "gray-zone"]
json.dump(huelle, open(DATEI, "w"), ensure_ascii=False, separators=(",", ":"))
print("Lücken gefüllt (Grad²): ukrainisch", round(gefuellt["ua"], 4), "russisch", round(gefuellt["ru"], 4),
      "| verbleibende Grauzone", round(UKRAINE.difference(unary_union([g for _, g in ua])).difference(unary_union([g for _, g in ru])).area, 4))
