#!/usr/bin/env python3
"""Russland mit seinen Föderationssubjekten für die Karte -> daten/russland.geojson
   Quelle: Natural Earth 10m Admin-0 und Admin-1 (gemeinfrei). Krim und Sewastopol gehören zur Ukraine.
   Weit weg vereinfacht (mapshaper, ohne Spalten zwischen den Gebieten), entlang der Ukraine in voller
   Genauigkeit, damit Russland genau an der Staatsgrenze endet und nicht in die Grauzone hineinragt.
Aufruf:  python3 tools/russland.py ne_10m_admin_0_countries.geojson ne_10m_admin_1_states_provinces.geojson russland_vereinfacht.geojson
"""
import sys, json
from shapely.geometry import shape, mapping, Polygon, MultiPolygon
from shapely.ops import unary_union

ne0, ne1, einfach = (json.load(open(p)) for p in sys.argv[1:4])
ukr = [shape(f["geometry"]) for f in ne0["features"] if f["properties"]["ADM0_A3"] == "UKR"][0]
krim = [shape(f["geometry"]) for f in ne1["features"] if f["properties"].get("adm0_a3") == "RUS" and f["properties"].get("name") in ("Crimea", "Sevastopol")]
UKRAINE = unary_union([ukr] + krim).buffer(0)
NAH = UKRAINE.buffer(0.08)                 # Streifen entlang der Grenze: hier volle Genauigkeit

genau = {f["properties"]["name"]: shape(f["geometry"]).buffer(0) for f in ne1["features"] if f["properties"].get("adm0_a3") == "RUS"}
teil, belegt = [], None
for f in einfach["features"]:
    p, g = f["properties"], shape(f["geometry"]).buffer(0)
    o = genau.get(p["name"])
    if o is not None and o.distance(UKRAINE) < 0.1: g = unary_union([g.difference(NAH), o.intersection(NAH)])
    g = g.difference(UKRAINE).buffer(0)
    if belegt is not None: g = g.difference(belegt)        # Überlappungen am Rand des Streifens dem ersten Gebiet lassen
    belegt = g if belegt is None else unary_union([belegt, g]); teil.append([p, g])
# kleine Spalten, wo genaue und vereinfachte Grenzen am Streifenrand aufeinandertreffen, dem Nachbarn geben
spalt = unary_union([o.intersection(NAH) for o in genau.values()]).difference(UKRAINE).difference(belegt)
for s in (spalt.geoms if hasattr(spalt, "geoms") else [spalt]):
    if s.area < 1e-10: continue
    beste = max(teil, key=lambda e: s.buffer(1e-4).intersection(e[1]).area); beste[1] = unary_union([beste[1], s])

def runden(c):
    return [runden(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 4), round(c[1], 4)]
out = []
for p, g in teil:
    g = g.buffer(0)
    teile = [t for t in (g.geoms if hasattr(g, "geoms") else [g]) if isinstance(t, Polygon) and t.area > 1e-5]
    if not teile: continue
    geo = mapping(MultiPolygon(teile) if len(teile) > 1 else teile[0])
    out.append({"type": "Feature", "properties": {"name": p.get("name"), "name_de": p.get("name_de")},
                "geometry": {"type": geo["type"], "coordinates": runden(geo["coordinates"])}})
json.dump({"type": "FeatureCollection", "features": out}, open("daten/russland.geojson", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(out), "Gebiete")
