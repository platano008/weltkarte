"""Gemeinsame Staatsgrenze der Ukraine (mit Krim) für tools/russland.py und tools/lage_bereinigen.py.
   Küste und übrige Grenzen: Natural Earth 10m (gemeinfrei).
   Landgrenze zu Russland: OpenStreetMap über geoBoundaries (ODbL, © OpenStreetMap-Mitwirkende), viel genauer.
   Die Grenze liegt auf einem 0,00001°-Raster, damit Russland und die Lagedaten exakt dieselben Punkte benutzen.
Aufruf in den Skripten:  UKRAINE, OSM_RUS, STREIFEN = grenze.ukraine(ne0, ne1, osm_ukr, osm_rus)
"""
from shapely.geometry import shape
from shapely.ops import unary_union
import shapely

RASTER = 1e-5
BREITE = 0.15          # so weit (Grad) um die Landgrenze zu Russland gilt die OSM-Grenze


def ukraine(ne0, ne1, osm_ukr, osm_rus):
    ukr = [shape(f["geometry"]) for f in ne0["features"] if f["properties"]["ADM0_A3"] == "UKR"][0]
    rus = [shape(f["geometry"]) for f in ne0["features"] if f["properties"]["ADM0_A3"] == "RUS"][0]
    krim = [shape(f["geometry"]) for f in ne1["features"] if f["properties"].get("adm0_a3") == "RUS" and f["properties"].get("name") in ("Crimea", "Sevastopol")]
    ne_ukr = unary_union([ukr] + krim).buffer(0)
    o_ukr = shape(osm_ukr["features"][0]["geometry"]).buffer(0)
    o_rus = shape(osm_rus["features"][0]["geometry"]).buffer(0)
    land = unary_union([ne_ukr, rus]).buffer(0.01)                  # OSM-Grenzen reichen ins Meer, nur Land zählt
    streifen = ne_ukr.buffer(BREITE).intersection(rus.buffer(BREITE)).intersection(land)
    genau = o_ukr.intersection(streifen).simplify(0.0001, preserve_topology=True)
    u = unary_union([ne_ukr.difference(streifen).simplify(0.0002, preserve_topology=True), genau]).buffer(0)
    return shapely.set_precision(u, RASTER), o_rus.intersection(streifen), streifen
