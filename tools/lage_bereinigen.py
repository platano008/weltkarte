#!/usr/bin/env python3
"""Lagedaten (import/lage.geojson) genau machen:
   - Flächen gehören nach ihrer Farbe zur Ebene: blau = "ukraine-terr", rot = "russian-terr"
     (die Quelle hat blaue Flächen auch in "Russian Terr" und "Gray zone").
   - Alle Flächen enden an der echten Staatsgrenze der Ukraine (mit Krim).
   - Russisch gewinnt bei Überschneidung (neuere Frontänderungen).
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
GRENZE_STAND = 2             # erhöhen, wenn sich die Grenze ändert (gleiche Zahl in editor.html und karte.js)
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

def runden(c):
    return [runden(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
neu = []
for f, g in ua + ru:
    g = g.buffer(0)
    for t in (g.geoms if hasattr(g, "geoms") else [g]):
        if not isinstance(t, Polygon) or t.area < 1e-7: continue
        n = copy.deepcopy(f); m = mapping(shapely.set_precision(t, grenze.RASTER))
        n["geometry"] = {"type": "Polygon", "coordinates": runden(m["coordinates"])}; neu.append(n)
lage["features"] = neu + rest

zahl = {}
for f in lage["features"]: zahl[f["properties"].get("ebene")] = zahl.get(f["properties"].get("ebene"), 0) + 1
lage["meta"]["grenze"] = GRENZE_STAND      # Editor: ältere, lokal gemerkte Stände mit alter Grenze werden nicht mehr geladen
lage["meta"]["ebenen"] = [dict(L, anzahl=zahl.get(L["id"], 0)) for L in lage["meta"]["ebenen"] if L["id"] != "gray-zone"]
json.dump(huelle, open(DATEI, "w"), ensure_ascii=False, separators=(",", ":"))
print("Lücken gefüllt (Grad²): ukrainisch", round(gefuellt["ua"], 4), "russisch", round(gefuellt["ru"], 4),
      "| verbleibende Grauzone", round(UKRAINE.difference(unary_union([g for _, g in ua])).difference(unary_union([g for _, g in ru])).area, 4))
