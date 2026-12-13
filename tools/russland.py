#!/usr/bin/env python3
"""Russland mit seinen Föderationssubjekten für die Karte -> daten/russland.geojson
   Quelle: Natural Earth 10m Admin-0 und Admin-1 (gemeinfrei), Landgrenze zur Ukraine aus OpenStreetMap
   (tools/grenze.py). Krim und Sewastopol gehören zur Ukraine.
   Weit weg vereinfacht (mapshaper, ohne Spalten zwischen den Gebieten), entlang der Ukraine in voller
   Genauigkeit: Russland endet genau an derselben Grenze wie die besetzten Gebiete, ohne Lücke und ohne Überlappung.
Aufruf:  python3 tools/russland.py ne0.geojson ne1.geojson russland_vereinfacht.geojson osm_ukr.geojson osm_rus.geojson
"""
import sys, json, os
from shapely.geometry import shape, mapping, Polygon, MultiPolygon
from shapely.ops import unary_union
import shapely
sys.path.insert(0, os.path.dirname(__file__)); import grenze

ne0, ne1, einfach, osm_ukr, osm_rus = (json.load(open(p)) for p in sys.argv[1:6])
UKRAINE, OSM_RUS, _ = grenze.ukraine(ne0, ne1, osm_ukr, osm_rus)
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
spalt = unary_union([o.intersection(NAH) for o in genau.values()] + [OSM_RUS]).difference(UKRAINE).difference(belegt)
for s in (spalt.geoms if hasattr(spalt, "geoms") else [spalt]):
    if s.area < 1e-10: continue
    beste = max(teil, key=lambda e: s.buffer(1e-4).intersection(e[1]).area); beste[1] = unary_union([beste[1], s])

def runden(c):
    return [runden(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
out = []
for p, g in teil:
    g = shapely.set_precision(g.buffer(0), grenze.RASTER)
    teile = [t for t in (g.geoms if hasattr(g, "geoms") else [g]) if isinstance(t, Polygon) and t.area > 1e-5]
    if not teile: continue
    geo = mapping(MultiPolygon(teile) if len(teile) > 1 else teile[0])
    out.append({"type": "Feature", "properties": {"name": p.get("name"), "name_de": p.get("name_de")},
                "geometry": {"type": geo["type"], "coordinates": runden(geo["coordinates"])}})
json.dump({"type": "FeatureCollection", "features": out}, open("daten/russland.geojson", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(out), "Gebiete")
