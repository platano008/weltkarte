#!/bin/sh
# Grenzdaten holen, daraus Russland (daten/russland.geojson) bauen und die Flächen der Lagedaten
# (import/lage.geojson und der Editor-Entwurf entwurf/karte.json) an genau dieselbe Grenze anpassen.
# Natural Earth 10m (gemeinfrei); Landgrenze Ukraine–Russland aus OpenStreetMap über geoBoundaries (ODbL).
set -e
NE=/tmp/natural-earth
[ -d "$NE" ] || git clone -q --depth 1 --filter=blob:none --sparse https://github.com/nvkelso/natural-earth-vector "$NE"
git -C "$NE" sparse-checkout set --no-cone /geojson/ne_10m_admin_0_countries.geojson /geojson/ne_10m_admin_1_states_provinces.geojson
A0="$NE/geojson/ne_10m_admin_0_countries.geojson"; A1="$NE/geojson/ne_10m_admin_1_states_provinces.geojson"
GB=https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen
for L in UKR RUS; do [ -s "/tmp/osm_$L.geojson" ] || curl -sfL -o "/tmp/osm_$L.geojson" "$GB/$L/ADM0/geoBoundaries-$L-ADM0.geojson"; done
npx -y mapshaper@0.6.102 "$A1" \
  -filter "adm0_a3 == 'RUS' && ['Crimea', 'Sevastopol'].indexOf(name) < 0" -filter-fields name,name_de \
  -simplify 6% keep-shapes -o /tmp/russland_vereinfacht.geojson precision=0.0001 format=geojson
pip install --quiet shapely
python3 tools/russland.py "$A0" "$A1" /tmp/russland_vereinfacht.geojson /tmp/osm_UKR.geojson /tmp/osm_RUS.geojson
python3 tools/lage_bereinigen.py "$A0" "$A1" /tmp/osm_UKR.geojson /tmp/osm_RUS.geojson
[ -f entwurf/karte.json ] && python3 tools/lage_bereinigen.py "$A0" "$A1" /tmp/osm_UKR.geojson /tmp/osm_RUS.geojson entwurf/karte.json
ls -l daten/russland.geojson import/lage.geojson
