#!/bin/sh
# Grenzdaten aus Natural Earth 10m (gemeinfrei) holen, daraus Russland (daten/russland.geojson) bauen
# und die Flächen der Lagedaten an die echte Grenze anpassen (import/lage.geojson).
set -e
NE=/tmp/natural-earth
[ -d "$NE" ] || git clone -q --depth 1 --filter=blob:none --sparse https://github.com/nvkelso/natural-earth-vector "$NE"
git -C "$NE" sparse-checkout set --no-cone /geojson/ne_10m_admin_0_countries.geojson /geojson/ne_10m_admin_1_states_provinces.geojson
A0="$NE/geojson/ne_10m_admin_0_countries.geojson"; A1="$NE/geojson/ne_10m_admin_1_states_provinces.geojson"
npx -y mapshaper@0.6.102 "$A1" \
  -filter "adm0_a3 == 'RUS' && ['Crimea', 'Sevastopol'].indexOf(name) < 0" -filter-fields name,name_de \
  -simplify 6% keep-shapes -o /tmp/russland_vereinfacht.geojson precision=0.0001 format=geojson
pip install --quiet shapely
python3 tools/russland.py "$A0" "$A1" /tmp/russland_vereinfacht.geojson
python3 tools/lage_bereinigen.py "$A0" "$A1"
ls -l daten/russland.geojson import/lage.geojson
