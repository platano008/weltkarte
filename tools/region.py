"""Übersichtskarte für den Abspann der Gewinn-Videos: daten/region.json
   Länder rund um die Ukraine, die Ukraine (mit Krim) mit ihren Oblast-Grenzen und Russland.
   Quelle: Natural Earth 10m Admin-0 und Admin-1 (gemeinfrei). Stark vereinfacht, nur zum Zeichnen.
Aufruf:  python3 tools/region.py ne_10m_admin_0_countries.geojson ne_10m_admin_1_states_provinces.geojson
"""
import sys, json
from shapely.geometry import shape, box
from shapely.ops import unary_union

ne0, ne1 = (json.load(open(p)) for p in sys.argv[1:3])
RAHMEN = box(-5, 28, 75, 72)      # groß genug, damit auch im Hochformat keine Schnittkanten zu sehen sind
KRIM = ("Crimea", "Sevastopol")
krim = unary_union([shape(f["geometry"]) for f in ne1["features"] if f["properties"].get("adm0_a3") == "RUS" and f["properties"].get("name") in KRIM])

def ringe(g, tol):
    g = g.intersection(RAHMEN).simplify(tol, preserve_topology=True)
    out = []
    for p in (g.geoms if hasattr(g, "geoms") else [g]):
        if p.geom_type != "Polygon" or p.area < tol*tol*20: continue
        out.append([round(v, 3) for q in p.exterior.coords for v in q])
    return out

def linien(g, tol):
    g = g.simplify(tol)
    out = []
    for l in (g.geoms if hasattr(g, "geoms") else [g]):
        if l.geom_type == "LineString" and l.length > tol*3: out.append([round(v, 3) for q in l.coords for v in q])
    return out

laender, ua, ru = [], None, None
for f in ne0["features"]:
    a3, g = f["properties"]["ADM0_A3"], shape(f["geometry"]).buffer(0)
    if not g.intersects(RAHMEN): continue
    if a3 == "UKR": ua = unary_union([g, krim]); continue
    if a3 == "RUS": ru = g.difference(krim); continue
    laender += ringe(g, 0.05)
# Oblast-Grenzen: Ränder der Gebiete ohne die Staatsgrenze
obl = [shape(f["geometry"]).buffer(0) for f in ne1["features"] if f["properties"].get("adm0_a3") == "UKR"]
innen = unary_union([o.boundary for o in obl]).difference(ua.boundary.buffer(0.01))
json.dump({"quelle": "Natural Earth 10m (gemeinfrei)", "laender": laender, "ua": ringe(ua, 0.01), "ru": ringe(ru, 0.05), "oblaste": linien(innen, 0.015)},
          open("daten/region.json", "w"), separators=(",", ":"))
