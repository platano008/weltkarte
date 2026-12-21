/* Gemeinsamer Kartencode für index.html (Ansicht) und editor.html (Bearbeiten). */
(function(){
"use strict";
/* Alle Marker je Karte merken, damit das Aufnahmefenster sie spiegeln kann (MapLibre führt selbst keine Liste) */
(function(P){ const an = P.addTo, weg = P.remove;
  P.addTo = function(m){ const r = an.call(this, m); (m._plyusMarker || (m._plyusMarker = new Set())).add(this); return r; };
  P.remove = function(){ if(this._map && this._map._plyusMarker) this._map._plyusMarker.delete(this); return weg.call(this); };
})(maplibregl.Marker.prototype);

const MAPTILER_KEY = "4TDQhzPsZwABTFDNshhB";
const MT = n => `https://api.maptiler.com/maps/${n}/style.json?key=${MAPTILER_KEY}`;
const STYLES = {
  sat:  {name:"Satellit", url:MT("hybrid-v4"), theme:"sat"},
  karte:{name:"Karte",    url:()=>hellStyle(), theme:null, own:true},
  topo: {name:"Gelände",  url:()=>hellStyle(true), theme:null, own:true},
  hoehe:{name:"Topo", url:()=>topoStyle(), theme:null, own:true},
  mix:  {name:"Mix",     url:()=>mixStyle(), theme:null, own:true}
};
const STYLE_FREE = "https://tiles.openfreemap.org/styles/liberty";

/* Eigener, klarer Kartenstil „Karte“ auf Basis von OpenFreeMap (OpenMapTiles-Schema).
   Land dunkelgrau, Meer dunkelblau, klare Grenzen, deutsche Ortsnamen, kaum Straßen. */
const styleOf = k => typeof STYLES[k].url === "function" ? STYLES[k].url() : STYLES[k].url;
function darkStyle(){
  const S = "omt", Z = (...a)=>["interpolate",["linear"],["zoom"],...a];
  const NAME = ["coalesce",["get","name:de"],["get","name:latin"],["get","name"]];
  const FONT = ["Noto Sans Regular"], BOLD = ["Noto Sans Bold"], ITAL = ["Noto Sans Italic"];
  const halo = {"text-halo-color":"#0c0d10","text-halo-width":1.4};
  const notMar = ["!=",["get","maritime"],1];
  return {version:8, name:"Plyus dunkel",
    glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources:{[S]:{type:"vector", url:"https://tiles.openfreemap.org/planet"}},
    layers:[
      {id:"land", type:"background", paint:{"background-color":"#2a2e35"}},
      {id:"wood", type:"fill", source:S, "source-layer":"landcover", filter:["==",["get","class"],"wood"], paint:{"fill-color":"#27342b","fill-opacity":Z(3,0.6,8,1)}},
      {id:"grass", type:"fill", source:S, "source-layer":"landcover", filter:["in",["get","class"],["literal",["grass","wetland"]]], paint:{"fill-color":"#283029","fill-opacity":0.8}},
      {id:"ice", type:"fill", source:S, "source-layer":"landcover", filter:["in",["get","class"],["literal",["ice","glacier"]]], paint:{"fill-color":"#2b2f35"}},
      {id:"urban", type:"fill", source:S, "source-layer":"landuse", minzoom:6, filter:["in",["get","class"],["literal",["residential","suburb","neighbourhood","industrial","commercial","retail"]]], paint:{"fill-color":"#454a54","fill-opacity":Z(6,0.7,10,1)}},
      {id:"water", type:"fill", source:S, "source-layer":"water", paint:{"fill-color":"#0a1520"}},
      {id:"river", type:"line", source:S, "source-layer":"waterway", minzoom:5, filter:["in",["get","class"],["literal",["river","canal"]]], paint:{"line-color":"#2f5a7e","line-width":Z(5,0.7,10,2.2,14,4)}},
      {id:"stream", type:"line", source:S, "source-layer":"waterway", minzoom:10, filter:["==",["get","class"],"stream"], paint:{"line-color":"#284c6a","line-width":0.8}},
      {id:"road-major", type:"line", source:S, "source-layer":"transportation", minzoom:6, filter:["in",["get","class"],["literal",["motorway","trunk"]]], layout:{"line-join":"round"}, paint:{"line-color":"#50555f","line-width":Z(6,0.5,10,1.6,14,4)}},
      {id:"road-primary", type:"line", source:S, "source-layer":"transportation", minzoom:9, filter:["in",["get","class"],["literal",["primary","secondary"]]], layout:{"line-join":"round"}, paint:{"line-color":"#41454e","line-width":Z(9,0.5,14,2.5)}},
      {id:"rail", type:"line", source:S, "source-layer":"transportation", minzoom:9, filter:["==",["get","class"],"rail"], paint:{"line-color":"#34383f","line-width":1,"line-dasharray":[3,2]}},
      {id:"border-state", type:"line", source:S, "source-layer":"boundary", minzoom:4.5, filter:["all",["==",["get","admin_level"],4],notMar], paint:{"line-color":"rgba(255,255,255,0.16)","line-width":Z(5,0.5,10,1.2),"line-dasharray":[3,2]}},
      {id:"border-country", type:"line", source:S, "source-layer":"boundary", filter:["all",["==",["get","admin_level"],2],notMar,["!=",["get","disputed"],1]], layout:{"line-join":"round"}, paint:{"line-color":"#aeb3bb","line-width":Z(2,0.6,6,1.2,10,2)}},
      {id:"border-disputed", type:"line", source:S, "source-layer":"boundary", filter:["all",["==",["get","admin_level"],2],notMar,["==",["get","disputed"],1]], paint:{"line-color":"#aeb3bb","line-width":Z(2,0.6,10,1.6),"line-dasharray":[2,2]}},
      {id:"water-name", type:"symbol", source:S, "source-layer":"water_name", layout:{"text-field":NAME,"text-font":ITAL,"text-size":Z(3,10,8,13),"text-letter-spacing":0.05}, paint:{"text-color":"#6c8cab", ...halo}},
      {id:"place-village", type:"symbol", source:S, "source-layer":"place", minzoom:10, filter:["in",["get","class"],["literal",["village","suburb"]]], layout:{"text-field":NAME,"text-font":FONT,"text-size":11}, paint:{"text-color":"#aeb3bb", ...halo}},
      {id:"place-town", type:"symbol", source:S, "source-layer":"place", minzoom:7.5, filter:["==",["get","class"],"town"], layout:{"text-field":NAME,"text-font":FONT,"text-size":Z(8,11,12,13)}, paint:{"text-color":"#cfd3d9", ...halo}},
      {id:"place-city", type:"symbol", source:S, "source-layer":"place", minzoom:4, filter:["==",["get","class"],"city"], layout:{"text-field":NAME,"text-font":BOLD,"text-size":Z(4,10,7,13,11,16),"symbol-sort-key":["get","rank"]}, paint:{"text-color":"#eceef1", ...halo}},
      {id:"place-state", type:"symbol", source:S, "source-layer":"place", minzoom:5.5, maxzoom:9, filter:["==",["get","class"],"state"], layout:{"text-field":NAME,"text-font":FONT,"text-size":11,"text-transform":"uppercase","text-letter-spacing":0.12}, paint:{"text-color":"#7d838c", ...halo}},
      {id:"place-country", type:"symbol", source:S, "source-layer":"place", maxzoom:9, filter:["==",["get","class"],"country"], layout:{"text-field":NAME,"text-font":BOLD,"text-size":Z(2,11,6,15),"text-transform":"uppercase","text-letter-spacing":0.15}, paint:{"text-color":"#c5c9cf", ...halo}}
    ]};
}

/* Heller, klarer Kartenstil „Karte“ (OpenFreeMap / OpenMapTiles-Schema).
   Wie eine gedruckte Lagekarte: helles Land, klares blaues Wasser, Wald leicht grün, Häuser ab Zoom 13,
   alle Straßen deutlich (weiß mit grauem Rand, Autobahnen gelblich), deutliche Staatsgrenzen.
   gelaende = true: dieselbe Karte plus Schummerung (Höhenrelief) und Höhenlinien – für „Gelände“. */
function hellStyle(gelaende){
  const S = "omt", Z = (...a)=>["interpolate",["linear"],["zoom"],...a], E = (...a)=>["interpolate",["exponential",1.5],["zoom"],...a];
  const NAME = ["coalesce",["get","name:de"],["get","name:latin"],["get","name"]];
  const FONT = ["Noto Sans Regular"], BOLD = ["Noto Sans Bold"], ITAL = ["Noto Sans Italic"];
  const halo = {"text-halo-color":"rgba(255,255,255,0.92)","text-halo-width":1.6,"text-halo-blur":0.3};
  const notMar = ["!=",["get","maritime"],1];
  const K = ["get","class"], ist = (...c)=>["in",K,["literal",c]];
  /* Straßen: Klasse → [ab Zoom, Breite bei z6, z10, z14, z17, Farbe] */
  const STR = [
    /* Name,       ab Zoom, Breite z6, z10, z14, z17, Farbe, Rand, Klassen */
    ["track",     13, 0.3, 0.4, 1,   3,  "#ffffff", "#b3a891", ["track","path"]],
    ["service",   12.5, 0.3, 0.5, 1.6, 5,  "#ffffff", "#b3a891", ["service"]],
    ["minor",     11, 0.3, 0.8, 3,   10, "#ffffff", "#a99d86", ["minor"]],
    ["tertiary",  9,  0.4, 1.4, 4,   12, "#fff1c7", "#c2a46c", ["tertiary"]],
    ["secondary", 7,  0.5, 1.8, 5,   14, "#ffd88a", "#c9944a", ["secondary"]],
    ["primary",   6,  0.8, 2.4, 6,   16, "#ffb65c", "#c8742a", ["primary"]],
    ["trunk",     5,  1.1, 2.8, 7,   18, "#f58a3c", "#b0561c", ["trunk"]],
    ["motorway",  4,  1.3, 3.2, 8,   20, "#e8682e", "#9c3f14", ["motorway"]]
  ];
  const strassen = [];
  /* kein minzoom: jede Straße wird gezeigt, sobald die Kartenkacheln sie enthalten */
  for(const [n, mz, w6, w10, w14, w17, , rand, kl] of STR) strassen.push({id:"road-"+n+"-casing", type:"line", source:S, "source-layer":"transportation",
    filter:ist(...kl), layout:{"line-join":"round","line-cap":"round"},
    paint:{"line-color":rand, "line-width":E(6,w6+0.6,10,w10+1.2,14,w14+2,17,w17+3)}});
  for(const [n, mz, w6, w10, w14, w17, col, , kl] of STR) strassen.push({id:"road-"+n, type:"line", source:S, "source-layer":"transportation",
    filter:ist(...kl), layout:{"line-join":"round","line-cap":"round"},
    paint:{"line-color":col, "line-width":E(6,Math.max(w6,0.4),10,w10,14,w14,17,w17)}});
  /* Häuser aus den MapTiler-Daten (enthalten mehr Gebäude) – gleiche Quelle wie die 3D-Häuser und das Sichtfeld */
  const sources = {[S]:{type:"vector", url:"https://tiles.openfreemap.org/planet"}, mtb:{type:"vector", url:`https://api.maptiler.com/tiles/v3/tiles.json?key=${MAPTILER_KEY}`}};
  const relief = [];
  if(gelaende){
    sources.dem = {type:"raster-dem", tiles:["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding:"terrarium", tileSize:256, maxzoom:14,
      attribution:'Höhen: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank">Terrain Tiles (AWS)</a>'};
    sources.hl = {type:"vector", url:`https://api.maptiler.com/tiles/contours-v2/tiles.json?key=${MAPTILER_KEY}`};
    relief.push({id:"hillshade", type:"hillshade", source:"dem", paint:{"hillshade-exaggeration":Z(4,0.55,10,0.45,14,0.3),"hillshade-shadow-color":"#6f6455","hillshade-highlight-color":"#ffffff","hillshade-accent-color":"#8a7d6b","hillshade-illumination-direction":315}});
    relief.push({id:"contour", type:"line", source:"hl", "source-layer":"contour", minzoom:8, paint:{"line-color":"#b59a74","line-opacity":Z(8,0.3,12,0.5),"line-width":["case",[">=",["coalesce",["get","nth_line"],1],5],1.1,0.5]}});
  }
  const hoehenText = gelaende ? [{id:"contour-label", type:"symbol", source:"hl", "source-layer":"contour", minzoom:11, filter:[">=",["coalesce",["get","nth_line"],1],5],
    layout:{"symbol-placement":"line","text-field":["concat",["to-string",["get","height"]]," m"],"text-font":FONT,"text-size":10}, paint:{"text-color":"#8a6f4b","text-halo-color":"rgba(255,255,255,0.85)","text-halo-width":1.2}}] : [];
  return {version:8, name:gelaende ? "Plyus Gelände" : "Plyus hell",
    glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources,
    layers:[
      {id:"land", type:"background", paint:{"background-color":gelaende ? "#e6edd6" : "#e8f0dc"}},
      {id:"wood", type:"fill", source:S, "source-layer":"landcover", filter:["==",K,"wood"], paint:{"fill-color":"#b5d69c","fill-opacity":Z(4,0.7,9,1)}},
      {id:"grass", type:"fill", source:S, "source-layer":"landcover", filter:ist("grass","wetland"), paint:{"fill-color":"#d3e8bd","fill-opacity":0.85}},
      {id:"farmland", type:"fill", source:S, "source-layer":"landcover", minzoom:8, filter:ist("farmland"), paint:{"fill-color":"#eef3d2","fill-opacity":0.7}},
      {id:"sand", type:"fill", source:S, "source-layer":"landcover", filter:["==",K,"sand"], paint:{"fill-color":"#efe6cf"}},
      {id:"urban", type:"fill", source:S, "source-layer":"landuse", minzoom:5, filter:ist("residential","suburb","neighbourhood","industrial","commercial","retail"), paint:{"fill-color":"#f7d77e","fill-opacity":Z(5,0.85,10,1)}},
      {id:"urban-edge", type:"line", source:S, "source-layer":"landuse", minzoom:8, filter:ist("residential","suburb","neighbourhood","industrial","commercial","retail"), paint:{"line-color":"#e0b443","line-width":Z(8,0.4,13,1)}},
      ...relief,
      {id:"water", type:"fill", source:S, "source-layer":"water", paint:{"fill-color":"#4f9bd3"}},
      {id:"water-edge", type:"line", source:S, "source-layer":"water", minzoom:6, paint:{"line-color":"#3f88c2","line-width":0.7}},
      {id:"river", type:"line", source:S, "source-layer":"waterway", minzoom:4, filter:ist("river","canal"), layout:{"line-cap":"round","line-join":"round"}, paint:{"line-color":"#4f9bd3","line-width":Z(4,0.6,8,1.4,12,3,15,6)}},
      {id:"stream", type:"line", source:S, "source-layer":"waterway", minzoom:10, filter:["==",K,"stream"], paint:{"line-color":"#7db6e0","line-width":Z(11,0.6,15,1.6)}},
      {id:"building", type:"fill", source:S, "source-layer":"building", minzoom:13, paint:{"fill-color":"#e7b85a","fill-outline-color":"#c4923a"}},
      /* zusätzlich die MapTiler-Häuser: beide Quellen zusammen ergeben die vollständigste Abdeckung */
      {id:"building-mt", type:"fill", source:"mtb", "source-layer":"building", minzoom:13, paint:{"fill-color":"#e7b85a","fill-outline-color":"#c4923a"}},
      {id:"rail", type:"line", source:S, "source-layer":"transportation", minzoom:7, filter:["==",K,"rail"], paint:{"line-color":"#8f877b","line-width":Z(8,0.6,14,1.6)}},
      {id:"rail-dash", type:"line", source:S, "source-layer":"transportation", minzoom:10, filter:["==",K,"rail"], paint:{"line-color":"#ffffff","line-width":Z(11,0.4,14,1),"line-dasharray":[3,3]}},
      ...strassen,
      {id:"border-state", type:"line", source:S, "source-layer":"boundary", minzoom:5, filter:["all",["==",["get","admin_level"],4],notMar], paint:{"line-color":"#a7a1ab","line-width":Z(5,0.6,10,1.2),"line-dasharray":[4,2]}},
      {id:"border-country-glow", type:"line", source:S, "source-layer":"boundary", filter:["all",["==",["get","admin_level"],2],notMar], layout:{"line-join":"round"}, paint:{"line-color":"rgba(90,80,110,0.18)","line-width":Z(2,2,6,5,10,8)}},
      {id:"border-country", type:"line", source:S, "source-layer":"boundary", filter:["all",["==",["get","admin_level"],2],notMar,["!=",["get","disputed"],1]], layout:{"line-join":"round"}, paint:{"line-color":"#5d5768","line-width":Z(2,0.8,6,1.4,10,2.2)}},
      {id:"border-disputed", type:"line", source:S, "source-layer":"boundary", filter:["all",["==",["get","admin_level"],2],notMar,["==",["get","disputed"],1]], paint:{"line-color":"#5d5768","line-width":Z(2,0.8,10,1.8),"line-dasharray":[2,2]}},
      ...hoehenText,
      {id:"water-name", type:"symbol", source:S, "source-layer":"water_name", layout:{"text-field":NAME,"text-font":ITAL,"text-size":Z(3,10,8,13),"text-letter-spacing":0.06}, paint:{"text-color":"#eaf4fc","text-halo-color":"rgba(40,110,170,0.8)","text-halo-width":1}},
      {id:"place-village", type:"symbol", source:S, "source-layer":"place", minzoom:9, filter:ist("village","suburb","hamlet"), layout:{"text-field":NAME,"text-font":FONT,"text-size":Z(9,10,14,13)}, paint:{"text-color":"#4a4d53", ...halo}},
      {id:"place-town", type:"symbol", source:S, "source-layer":"place", minzoom:6, filter:["==",K,"town"], layout:{"text-field":NAME,"text-font":FONT,"text-size":Z(6,10,12,14)}, paint:{"text-color":"#2f3237", ...halo}},
      {id:"place-city", type:"symbol", source:S, "source-layer":"place", minzoom:4, filter:["==",K,"city"], layout:{"text-field":NAME,"text-font":BOLD,"text-size":Z(4,11,7,14,11,17),"symbol-sort-key":["get","rank"]}, paint:{"text-color":"#15171b", ...halo}},
      {id:"place-state", type:"symbol", source:S, "source-layer":"place", minzoom:5.5, maxzoom:9, filter:["==",K,"state"], layout:{"text-field":NAME,"text-font":FONT,"text-size":11,"text-transform":"uppercase","text-letter-spacing":0.14}, paint:{"text-color":"#8f8a95", ...halo}},
      {id:"place-country", type:"symbol", source:S, "source-layer":"place", maxzoom:9, filter:["==",K,"country"], layout:{"text-field":NAME,"text-font":BOLD,"text-size":Z(2,11,6,16),"text-transform":"uppercase","text-letter-spacing":0.2}, paint:{"text-color":"#4a4552", ...halo}}
    ]};
}

/* OpenTopoMap: topografische Karte mit Höhenfarben, Schummerung und Höhenlinien (frei, CC-BY-SA, Namensnennung Pflicht). */
function topoStyle(){
  return {version:8, name:"OpenTopoMap",
    glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources:{otm:{type:"raster", tiles:["a","b","c"].map(s=>`https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`), tileSize:256, maxzoom:17,
      attribution:'Karte: © <a href="https://opentopomap.org" target="_blank">OpenTopoMap</a> (CC-BY-SA), © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>-Mitwirkende, SRTM'}},
    layers:[{id:"land", type:"background", paint:{"background-color":"#f2efe8"}},{id:"otm", type:"raster", source:"otm", paint:{"raster-fade-duration":150}}]};
}

/* 3D-Schalter: funktioniert mit jeder Ansicht.
   Gelände wird echt hochgezogen (Höhendaten AWS Terrain Tiles, frei), Gebäude stehen als Klötze (aus den Kartendaten), Kamera kippt. */
function an3D(map, globe, kamera){
  if(!map.getSource("dem3d")) map.addSource("dem3d", {type:"raster-dem", tiles:["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding:"terrarium", tileSize:256, maxzoom:14,
    attribution:'Höhen: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank">Terrain Tiles (AWS)</a>'});
  if(!globe) map.setTerrain({source:"dem3d", exaggeration:1.5});
  /* Gebäude immer aus den MapTiler-Daten – die enthalten mehr Häuser als OpenFreeMap; so sieht 3D in jeder Ansicht gleich aus */
  const st = map.getStyle();
  let src = Object.keys(st.sources).find(k=>st.sources[k].type==="vector" && /api\.maptiler\.com\/tiles\/v3/.test(st.sources[k].url || ""));
  if(!src){ src = "mt3d"; if(!map.getSource(src)) map.addSource(src, {type:"vector", url:`https://api.maptiler.com/tiles/v3/tiles.json?key=${MAPTILER_KEY}`}); }
  const hell = document.body.classList.contains("hell");
  const vor = (st.layers.find(l=>l.type==="symbol" || /^imp-|^lage|^front/.test(l.id))||{}).id;
  const hat2d = st.layers.some(l=>l["source-layer"]==="building" && l.type==="fill" && l.id !== "gebaeude-2d");
  if(!hat2d && !map.getLayer("gebaeude-2d")) map.addLayer({id:"gebaeude-2d", type:"fill", source:src, "source-layer":"building", minzoom:13,
    paint:{"fill-color": hell ? "#e7b85a" : "#4a4f57", "fill-outline-color": hell ? "#c4923a" : "#6a707a"}}, vor);
  if(!map.getLayer("gebaeude-3d")) map.addLayer({id:"gebaeude-3d", type:"fill-extrusion", source:src, "source-layer":"building", minzoom:13,
    paint:{"fill-extrusion-color": hell ? ["interpolate",["linear"],["coalesce",["get","render_height"],8],0,"#f6f1e8",30,"#e9e2f2",80,"#c9c2e0"] : ["interpolate",["linear"],["coalesce",["get","render_height"],8],0,"#9aa1ab",40,"#c3c9d2"], "fill-extrusion-height":["*",1.3,["coalesce",["get","render_height"],8]], "fill-extrusion-base":["coalesce",["get","render_min_height"],0], "fill-extrusion-opacity":0.88, "fill-extrusion-vertical-gradient":true}}, vor);
  if(kamera && map.getPitch() < 30) map.easeTo({pitch:55, duration:900});
}
function aus3D(map){
  try{ map.setTerrain(null); }catch(e){}
  ["gebaeude-3d","gebaeude-2d"].forEach(id=>{ if(map.getLayer(id)) map.removeLayer(id); });
  if(map.getPitch() > 5) map.easeTo({pitch:0, duration:700});
}

/* Mix: Satellitenbild, darüber ein leichter, gleichmäßiger Schleier (überall, ohne Lücken),
   darauf Städte, Häuser, Wasser, Flüsse, Straßen, Grenzen und Namen. Deckkraft je Ebene, dunkel bzw. hell. */
const MIX_DECK = {mixgrund:0.2, urban:0.75, water:0.75, building:0.85, "building-mt":0.85, "urban-edge":1};
const MIX_DECK_HELL = {mixgrund:0.06, urban:0.62, water:0.65, building:0.8, "building-mt":0.8, "urban-edge":1};
/* helle Variante: knallige Farben, damit sie auf dem Satellitenbild auffallen */
function mixTag(st){
  const farbe = {urban:["fill-color","#ffc21a"], "urban-edge":["line-color","#e08a00"], building:["fill-color","#ffab00"], "building-mt":["fill-color","#ffab00"],
    water:["fill-color","#1689ff"], "water-edge":["line-color","#0a6ee0"], river:["line-color","#1a8cff"], stream:["line-color","#3aa0ff"],
    "border-country":["line-color","#3b2f5c"], "border-state":["line-color","#6d5fa0"]};
  for(const l of st.layers){
    const f = farbe[l.id]; if(f) l.paint[f[0]] = f[1];
    if(/^road-(motorway|trunk|primary|secondary|tertiary)$/.test(l.id)) l.paint["line-color"] = {"road-motorway":"#ff4d0d","road-trunk":"#ff6f1a","road-primary":"#ff9a2e","road-secondary":"#ffc640","road-tertiary":"#ffe680"}[l.id];
  }
  return st;
}
const mixDeck = ()=>mixDunkel ? MIX_DECK : MIX_DECK_HELL;
let mixDunkel = false;
/* dunkle Variante: dunkler Schleier, helle Schrift mit dunklem Rand, gedämpfte Farben */
function mixNacht(st){
  const farbe = {mixgrund:["background-color","#0d1014"], urban:["fill-color","#d39b12"], "urban-edge":["line-color","#ffc933"], building:["fill-color","#f0b62a"], "building-mt":["fill-color","#f0b62a"],
    water:["fill-color","#1c6fc4"], "water-edge":["line-color","#45a3ff"], river:["line-color","#3fa0ff"], stream:["line-color","#3b8fe6"],
    "border-state":["line-color","#c3bbd6"], "border-country":["line-color","#ffffff"], "border-disputed":["line-color","#ffffff"], "border-country-glow":["line-color","rgba(0,0,0,0.55)"],
    rail:["line-color","#a8a29a"], "rail-dash":["line-color","#2a2a2a"]};
  for(const l of st.layers){
    const f = farbe[l.id]; if(f) l.paint[f[0]] = f[1];
    if(l.type === "symbol" && l.paint){
      const hell = {"place-city":"#ffffff","place-town":"#f2f2f2","place-village":"#dcdcdc","place-state":"#c9c2d8","place-country":"#ffffff","water-name":"#8fd0ff"}[l.id];
      if(hell){ l.paint["text-color"] = hell; l.paint["text-halo-color"] = "rgba(8,9,12,0.9)"; l.paint["text-halo-width"] = 1.5; }
    }
    if(/^road-(minor|service|track)$/.test(l.id)) l.paint["line-color"] = "#f2ede4";
    if(/^road-(motorway|trunk|primary|secondary|tertiary)$/.test(l.id)) l.paint["line-color"] = {"road-motorway":"#ff5a1a","road-trunk":"#ff7a26","road-primary":"#ffa43a","road-secondary":"#ffcc55","road-tertiary":"#ffe9a8"}[l.id];
    if(/^road-(minor|service|track)-casing$/.test(l.id)) l.paint["line-color"] = "#3a3631";
  }
  return st;
}
function mixStyle(){
  const st = hellStyle(false);
  const deck = mixDeck();
  /* fleckige Flächen (Wald, Wiese, Feld, Sand) raus – stattdessen der gleichmäßige Schleier */
  st.layers = st.layers.filter(l=>!["wood","grass","farmland","sand"].includes(l.id));
  for(const l of st.layers){
    if(l.type === "fill" && deck[l.id] != null) l.paint["fill-opacity"] = deck[l.id];
    if(l.id === "urban-edge") l.paint["line-opacity"] = deck[l.id];
  }
  /* Esri World Imagery über die öffentliche Adresse: ohne Schlüssel, weltweit, alle Zoomstufen */
  st.sources.mixsat = {type:"raster", tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize:256, maxzoom:19,
    attribution:'Satellit: <a href="https://www.esri.com" target="_blank">Esri</a>, Maxar, Earthstar Geographics, GIS User Community'};
  st.layers.splice(1, 0, {id:"mixsat", type:"raster", source:"mixsat", paint:{"raster-fade-duration":200}},
    {id:"mixgrund", type:"background", paint:{"background-color":"#e8f0dc", "background-opacity":deck.mixgrund}});
  if(mixDunkel) mixNacht(st); else mixTag(st);
  st.name = "Plyus Mix";
  return st;
}

/* Esri World Imagery: schärfere Satellitenbilder, nur über der Ukraine und erst ab Zoom 7.
   Der Schlüssel ist auf platano008.github.io beschränkt. */
const ESRI_KEY = "AAPTa9KuMZUnWQGzFYq1i52nlAw..h2fE1_muFqHQuDnyNWqSWZcjtPU2Jbxwcs-6KhCrxrHhceZLvPzRTuneYNUm3ay_PxyZIXScz5yX43P4sv2ZbP4uWqaJ-TnWNxnO7wJwTASkMrYh9NHEgP01OLyUqRmIeoObk4DICPw3hWf3uxCQ4MwjHtW5-O9V5dDL5vN5PGfV5pGbe5Pi2sWyMDmJppIIPsUKmZMA7-HVfam5Xy8aAc2i6eZGWGzMoRNOwBobJ2DasxpCX1kAMUP04UQ.AT1_p9XEFpe5";
const ESRI_URLS = [
  "https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/imagery/static/tile/{z}/{y}/{x}?token=" + ESRI_KEY,
  "https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=" + ESRI_KEY
];
const ESRI_BOUNDS = [21.9, 44.2, 40.4, 52.5];   /* Ukraine inkl. Krim, mit etwas Rand */
const ESRI_ATTR = 'Ukraine: Powered by <a href="https://www.esri.com" target="_blank">Esri</a> · Esri, Maxar, Earthstar Geographics, GIS User Community';
let esriUrl = 0, esriErrs = 0, esriOff = false;
function addEsri(map){
  if(esriOff || !ESRI_KEY) return;
  const firstSymbol = (map.getStyle().layers.find(l=>l.type==="symbol")||{}).id;
  try{
    map.addSource("esri", {type:"raster", tiles:[ESRI_URLS[esriUrl]], tileSize:256, bounds:ESRI_BOUNDS, minzoom:7, maxzoom:19, attribution:ESRI_ATTR});
    map.addLayer({id:"esri", type:"raster", source:"esri", minzoom:7, paint:{"raster-fade-duration":200, "raster-saturation":map._sw ? -1 : 0}}, firstSymbol);   /* S/W auch beim Ersatz-Server */
  }catch(e){}
}
function esriFailed(map){
  esriErrs = 0;
  try{ map.removeLayer("esri"); map.removeSource("esri"); }catch(e){}
  if(esriUrl < ESRI_URLS.length-1){ esriUrl++; addEsri(map); }
  else esriOff = true;  /* beide Adressen gehen nicht: einfach MapTiler-Bilder behalten */
}
const START = {center:[31.6,48.6], zoom:5.3};

/* ---------------- Farbschema ---------------- */
const PAL = {
  dark:{bg:"#121418", land:"#16181c", water:"#1b2f42", waterway:"#2b4a63", wood:"#1f2d23", green:"#1c261e",
        urban:"#1e2024", building:"#26292e", ice:"#2a2f35", sand:"#22221f",
        minor:"#2c2f35", major:"#4a4e56", motorway:"#727780", rail:"#3a3e45", casing:"#0c0d0f",
        border:"rgba(255,255,255,0.55)", border2:"rgba(255,255,255,0.16)", contour:"rgba(255,255,255,0.12)",
        text:"#e3e5e8", textWater:"#8fb0cb", halo:"#0c0d0f"},
  topo:{bg:"#272b31", land:"#272b31", water:"#0c1a28", waterway:"#33618a", wood:"#2c3b30", green:"#29322b",
        urban:"#454a54", building:"#4d525c", ice:"#3a3f45", sand:"#33332f",
        minor:"#3f434b", major:"#5d626b", motorway:"#878c95", rail:"#4a4e56", casing:"#16181b",
        border:"rgba(255,255,255,0.65)", border2:"rgba(255,255,255,0.22)", contour:"rgba(255,255,255,0.15)",
        text:"#eceef1", textWater:"#8fb3d2", halo:"#14161a"}
};
function setP(map,id,k,v){ try{ map.setPaintProperty(id,k,v); }catch(e){} }
/* Satellit: Straßen ausblenden, Orte, Grenzen und Gewässer behalten */
const ROADS = /road|street|transport|highway|motorway|trunk|primary|secondary|tertiary|minor|service|path|track|rail|bridge|tunnel|ferry|aeroway|runway|oneway|shield|poi|housenum|building|landuse|landcover|park/;
const KEEP_SAT = /boundary|admin|border|place|city|town|village|country|state|water|ocean|sea|lake|river|marine|continent/;
function cleanSatellite(map){
  for(const l of map.getStyle().layers){
    if(l.type!=="line" && l.type!=="symbol" && l.type!=="fill") continue;
    const key = (l.id+" "+(l["source-layer"]||"")).toLowerCase();
    if(ROADS.test(key) && !KEEP_SAT.test(key)){ try{ map.setLayoutProperty(l.id,"visibility","none"); }catch(e){} }
    else if(l.type==="symbol"){ setP(map,l.id,"text-halo-color","rgba(0,0,0,0.85)"); setP(map,l.id,"text-halo-width",1.4); }
  }
}
function applyTheme(map, kind){
  if(kind==="sat") return cleanSatellite(map);
  const p = PAL[kind]; if(!p) return;
  for(const l of map.getStyle().layers){
    const key = (l.id+" "+(l["source-layer"]||"")).toLowerCase();
    const t = l.type;
    if(t==="background"){ setP(map,l.id,"background-color",p.bg); continue; }
    const sl = (l["source-layer"]||"").toLowerCase();
    if(t==="fill" && /^(landcover|land_cover|globallandcover)$/.test(sl)){
      /* Landbedeckung nach Klasse einfärben, damit Wald und Grünflächen auch von weitem sichtbar sind */
      setP(map,l.id,"fill-pattern",undefined);
      setP(map,l.id,"fill-color",["match",["get","class"], ["wood","forest","tree"], p.wood, ["ice","glacier","snow"], p.ice,
        ["sand","beach","bare_rock","rock","desert","scree"], p.sand, p.green]);
      setP(map,l.id,"fill-outline-color","rgba(0,0,0,0)"); setP(map,l.id,"fill-opacity",0.95);
      continue;
    }
    if(t==="fill" && /^(water|ocean)$/.test(sl)){
      setP(map,l.id,"fill-pattern",undefined); setP(map,l.id,"fill-color",p.water); setP(map,l.id,"fill-outline-color",p.water); setP(map,l.id,"fill-opacity",1);
      continue;
    }
    if(t==="fill" || t==="fill-extrusion"){
      const c = /water|ocean|sea|lake|reservoir/.test(key) ? p.water
        : /wood|forest/.test(key) ? p.wood
        : /grass|park|meadow|farm|scrub|crop|wetland|orchard|vineyard|garden/.test(key) ? p.green
        : /building/.test(key) ? p.building
        : /ice|glacier|snow/.test(key) ? p.ice
        : /sand|beach|desert|bare|rock|scree/.test(key) ? p.sand
        : /residential|urban|landuse|industrial|commercial|built/.test(key) ? p.urban : p.land;
      if(t==="fill"){ setP(map,l.id,"fill-pattern",undefined); setP(map,l.id,"fill-color",c); setP(map,l.id,"fill-outline-color",c); }
      else setP(map,l.id,"fill-extrusion-color",p.building);
      continue;
    }
    if(t==="line"){
      const c = /contour/.test(key) ? p.contour
        : /boundary|admin|border/.test(key) ? (/country|national|level.?2|_2\b|disputed/.test(key) ? p.border : p.border2)
        : /casing|outline/.test(key) ? p.casing
        : /water|river|stream|canal|ditch|drain/.test(key) ? p.waterway
        : /rail|transit|tram|subway/.test(key) ? p.rail
        : /motorway|highway/.test(key) ? p.motorway
        : /trunk|primary/.test(key) ? p.major
        : p.minor;
      setP(map,l.id,"line-pattern",undefined); setP(map,l.id,"line-color",c);
      if(c===p.waterway) setP(map,l.id,"line-opacity",1);
      continue;
    }
    if(t==="symbol"){
      if(/poi|housenum|house_num|shield|oneway/.test(key)){ try{ map.setLayoutProperty(l.id,"visibility","none"); }catch(e){} continue; }
      setP(map,l.id,"text-color", /water|ocean|sea|lake|river|marine/.test(key) ? p.textWater : p.text);
      setP(map,l.id,"text-halo-color",p.halo); setP(map,l.id,"text-halo-width",1.3);
      continue;
    }
    if(t==="hillshade"){ setP(map,l.id,"hillshade-shadow-color","#000000"); setP(map,l.id,"hillshade-highlight-color", kind==="topo"?"#3b3b31":"#26261f"); setP(map,l.id,"hillshade-accent-color","#000000"); continue; }
    if(t==="raster"){ setP(map,l.id,"raster-saturation",-1); setP(map,l.id,"raster-opacity",0.5); setP(map,l.id,"raster-brightness-max",0.55); continue; }
  }
}

/* ---------------- NATO-Symbole (APP-6 / MIL-STD-2525C) ---------------- */
const SIDES = {
  /* Plyus ist neutral: Seiten heißen nach dem Land, nicht Freund und Feind (Blau = Ukraine, Rot = Russland) */
  F:{name:"Ukraine",            short:"Ukraine",  color:"#80e0ff"},
  H:{name:"Russland",           short:"Russland", color:"#ff8080"},
  N:{name:"Neutral",            short:"Neutral",color:"#aaffaa"},
  U:{name:"Unbekannt",          short:"Unbekannt", color:"#ffff80"}
};
const UNITS = {
  inf:  {name:"Infanterie",              fn:"UCI---"},
  mech: {name:"Mechanisierte Infanterie",fn:"UCIZ--"},
  mot:  {name:"Motorisierte Infanterie", fn:"UCIM--"},
  pz:   {name:"Panzer",                  fn:"UCA---"},
  art:  {name:"Artillerie",              fn:"UCF---"},
  rak:  {name:"Raketenartillerie",       fn:"UCFR--"},
  flak: {name:"Luftverteidigung",        fn:"UCD---"},
  aufk: {name:"Aufklärung",              fn:"UCR---"},
  pio:  {name:"Pioniere",                fn:"UCE---"},
  uav:  {name:"Drohnen (UAV)",           fn:"UCVU--"},
  mar:  {name:"Marineinfanterie",        fn:"UCIN--"},
  vers: {name:"Versorgung",              fn:"USS---"},
  san:  {name:"Sanität",                 fn:"USM---"},
  fm:   {name:"Fernmelder",              fn:"UUS---"},
  luftl:{name:"Luftlandetruppen",        fn:"UCIA--"},
  leicht:{name:"Leichte Infanterie",     fn:"UCIL--"},
  radpz:{name:"Radpanzer",               fn:"UCAW--"},
  paw:  {name:"Panzerabwehr",            fn:"UCAA--"},
  haub: {name:"Haubitzen",               fn:"UCFH--"},
  moer: {name:"Mörser",                  fn:"UCFM--"},
  flarak:{name:"Flugabwehrraketen",      fn:"UCDM--"},
  flakg:{name:"Flugabwehrkanonen",       fn:"UCDG--"},
  rakt: {name:"Raketentruppen",          fn:"UCM---"},
  heli: {name:"Hubschrauber",            fn:"UCVR--"},
  flz:  {name:"Flugzeuge",               fn:"UCVF--"},
  kpio: {name:"Kampfpioniere",           fn:"UCEC--"},
  sich: {name:"Sicherung",               fn:"UCS---"},
  trans:{name:"Transport",               fn:"UST---"},
  inst: {name:"Instandsetzung",          fn:"USX---"},
  nd:   {name:"Militärnachrichtendienst",fn:"UUM---"},
  abc:  {name:"ABC-Abwehr",              fn:"UUA---"},
  mp:   {name:"Militärpolizei",          fn:"UUL---"},
  kmb:  {name:"Kampfmittelbeseitigung",  fn:"UUE---"}
};
const ECHELONS = {"-":"–", D:"Zug", E:"Kompanie", F:"Bataillon", G:"Regiment", H:"Brigade", I:"Division", J:"Korps", K:"Armee"};
function sidcOf(s){
  if(s.sidc) return s.sidc;
  const side = s.seite||"U", fn = (UNITS[s.einheit]||UNITS.inf).fn;
  const mod = s.hq ? "A" : "-";
  return "S"+side+"G"+(s.geplant?"A":"P")+fn+mod+(s.groesse||"-")+"---";
}
/* ---------------- Bildsymbole (zusätzlich zu den NATO-Zeichen) ---------------- */
const BILDER = {
  panzer:      {name:"Panzer",       d:"M3 19h26l-3 7H6zM9 13h12l2 6H7zM20 14.5h10v2.2H20z"},
  infanterie:  {name:"Infanterie",   d:"M16 3.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM10.5 12h11l1.2 9.5h-3.2L18.6 29h-5.2l-.9-7.5H9.3z"},
  artillerie:  {name:"Artillerie",   d:"M9.5 17.5L27 6.5l1.6 2.6L11 20.5zM11 16.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM7 23L2.5 28H8z"},
  drohne:      {name:"Drohne",       d:"M13 13h6v6h-6zM6.2 4.8l8 8-1.4 1.4-8-8zM25.8 4.8l1.4 1.4-8 8-1.4-1.4zM4.8 25.8l8-8 1.4 1.4-8 8zM27.2 25.8l-1.4 1.4-8-8 1.4-1.4zM6 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM26 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM6 22.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM26 22.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"},
  hubschrauber:{name:"Hubschrauber", d:"M2 7h24v2.2H2zM13 7h2.4v5H13zM6 12h12q5 0 5 5v4H11q-5 0-5-5zM22 15h8.5v2.4H22zM8 24.5h15v2.2H8z"},
  flugzeug:    {name:"Flugzeug",     d:"M16 2.5l2.2 9.5L29.5 18v3L18.5 18.5l-1 7 3.2 2.2V30L16 28.8 11.3 30v-2.3l3.2-2.2-1-7L2.5 21v-3l11.3-6z"},
  rakete:      {name:"Rakete",       d:"M16 2.5q4.5 5.5 4.5 13V23h-9v-7.5q0-7.5 4.5-13zM11.5 20L7 27h4.5zM20.5 20l4.5 7h-4.5zM14 24.5h4V30h-4z"},
  flugabwehr:  {name:"Flugabwehr",   d:"M4 23h24v4.5H4zM9 21L21.5 6l2.6 2.2L11.6 23zM14 21L26.5 8.5l2.4 2.4L17 23z"},
  treffer:     {name:"Treffer",      d:"M16 1.5l3.2 8 7.3-4.5-3 8 8 1.5-7 4.5 5.5 6.5-8.5-1.5L20 30.5l-4-7.5-4 7.5-1.5-6.5L2 25.5 7.5 19l-7-4.5 8-1.5-3-8 7.3 4.5z"},
  schiff:      {name:"Schiff",       d:"M2.5 20h27l-4.5 8H7zM9.5 13.5h13V20h-13zM14.8 6h2.4v7.5h-2.4z"},
  fahrzeug:    {name:"Fahrzeug",     d:"M2.5 10h17v12h-17zM19.5 14h6l4 4.5V22h-10zM8.5 20.5a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM23.5 20.5a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"},
  stellung:    {name:"Stellung",     d:"M7 3h2.6v26H7zM9.6 4.5H26l-4.5 5.5 4.5 5.5H9.6z"},
  mine:        {name:"Minen",        d:"M16 8.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM14.8 2h2.4v5h-2.4zM14.8 25h2.4v5h-2.4zM2 14.8h5v2.4H2zM25 14.8h5v2.4h-5z"},
  bruecke:     {name:"Brücke",       d:"M2 11h28v3H2zM4 14h3v13H4zM25 14h3v13h-3zM7 14h18v2.5q-9 9.5-18 0z"},
  feuer:       {name:"Brand",        d:"M16 2q9 8 9 17a9 9 0 0 1-18 0q0-6 4.5-10 .2 5.5 3.3 6.5Q17 9 16 2z"},
  radar:       {name:"Radar",        d:"M4 5q15 1 22 15L14.5 24.5zM13.5 23l-3.5 7h12l-3.5-7zM24.5 3l3 3-6.5 6.5-1.8-1.8z"},
  nachschub:   {name:"Nachschub",    d:"M4 9.5L16 5l12 4.5L16 14zM4 11.5l11 4.2V28L4 23.8zM17 15.7l11-4.2v12.3L17 28z"},
  bunker:      {name:"Bunker",       d:"M3 27h26v-8.5Q29 9 16 9T3 18.5zM10 18h12v3H10z"}
};
/* Bildsymbol: Achteck in der Farbe der Seite, Motiv schwarz, schmale schwarze Kontur; vermutete gestrichelt */
const ACHT = "M9.4 0H22.6L32 9.4V22.6L22.6 32H9.4L0 22.6V9.4Z";
function bildSVG(s, size){
  const b = BILDER[s.bild], side = s.seite || "U", c = (SIDES[side]||SIDES.U).color, w = Math.round((size||30)*1.12);
  const dash = s.geplant ? ' stroke-dasharray="3.2 2.4"' : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="-2.5 -2.5 37 37">`
    + `<path d="${ACHT}" fill="${c}" stroke="#000" stroke-width="2.2" stroke-linejoin="miter"${dash}/>`
    + `<path d="M10.4 2.4H21.6L29.6 10.4V21.6L21.6 29.6H10.4L2.4 21.6V10.4Z" fill="none" stroke="rgba(0,0,0,.28)" stroke-width=".9"/>`
    + `<path d="${b.d}" fill="#000" transform="translate(5.3 5.3) scale(.67)"/></svg>`;
  return {svg, ax:w/2, ay:w/2, w, h:w};
}
/* Bilder und Videos, die an einem Element hängen (für die Infokarte) */
function medienHTML(el){
  const M = (el && el.medien) || []; if(!M.length) return "";
  const ok = u => /^(medien\/[\w.\-]+|https:\/\/[^\s"'<>]+)$/.test(u||"") ? u : "";
  const yt = u => { const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(u||""); return m ? m[1] : null; };
  /* ein Medium direkt zeigen, mehrere als ausklappbares Band zum Wischen */
  const nB = M.filter(m=>m.t === "img").length, nV = M.length - nB;
  const titel = [nB ? nB + (nB === 1 ? " Bild" : " Bilder") : "", nV ? nV + (nV === 1 ? " Video" : " Videos") : ""].filter(Boolean).join(" · ");
  return `<details class="med"${M.length === 1 ? " open" : ""}><summary>${titel}</summary><div class="med-band">` + M.map(m=>{ const src = ok(m.src); if(!src) return "";
    if(m.t === "img") return `<a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="" loading="lazy"></a>`;
    const y = yt(src); return y ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(y)}" allow="fullscreen; picture-in-picture" loading="lazy" title="Video"></iframe>` : `<video src="${esc(src)}" controls playsinline preload="metadata"></video>`; }).join("") + "</div></details>";
}
function symbolSVG(s, size){
  size = size||30;
  if(s.bild && BILDER[s.bild]) return bildSVG(s, size);
  try{
    if(window.ms && ms.Symbol){
      const sym = new ms.Symbol(sidcOf(s), {size, uniqueDesignation:s.zusatz||"", outlineWidth:3, outlineColor:"rgba(0,0,0,0.7)"});
      if(sym.isValid && !sym.isValid()) throw 0;
      const a = sym.getAnchor(), z = sym.getSize();
      return {svg:sym.asSVG(), ax:a.x, ay:a.y, w:z.width, h:z.height};
    }
  }catch(e){}
  /* einfacher Ersatz, falls die Symbol-Bibliothek nicht lädt */
  const side = s.seite || (s.sidc && s.sidc[1]) || "U";
  const c = (SIDES[side]||SIDES.U).color, w = size*1.5, h = size;
  const shape = side==="H" ? `<polygon points="${w/2},2 ${w-2},${h/2+4} ${w/2},${h+6} 2,${h/2+4}" fill="${c}" stroke="#000" stroke-width="2"/>`
    : `<rect x="2" y="4" width="${w-4}" height="${h}" fill="${c}" stroke="#000" stroke-width="2"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h+10}">${shape}<text x="${w/2}" y="${h/2+9}" font-family="Arial" font-size="${size*0.38}" font-weight="700" text-anchor="middle">${(UNITS[s.einheit]||UNITS.inf).name.slice(0,3).toUpperCase()}</text></svg>`;
  return {svg, ax:w/2, ay:(h+10)/2, w, h:h+10};
}
function describe(el){
  if(el.typ==="symbol"){
    if(el.bild && BILDER[el.bild]) return (SIDES[el.seite]||SIDES.U).short + " · " + BILDER[el.bild].name + (el.geplant ? " · vermutet" : "");
    const parts = [(SIDES[el.seite]||SIDES.U).short, (UNITS[el.einheit]||UNITS.inf).name];
    if(el.groesse && el.groesse!=="-") parts.push(ECHELONS[el.groesse]);
    if(el.hq) parts.push("Stab");
    if(el.geplant) parts.push("vermutet/geplant");
    return parts.join(" · ");
  }
  return {linie:"Linie", pfeil:"Pfeil", flaeche:"Fläche"}[el.typ] || el.typ;
}

/* ---------------- Geometrie ---------------- */
function lineKm(c){ let d=0; const R=6371, r=Math.PI/180;
  for(let i=1;i<c.length;i++){ const [a,b]=c[i-1],[e,f]=c[i];
    const h=Math.sin((f-b)*r/2)**2+Math.cos(b*r)*Math.cos(f*r)*Math.sin((e-a)*r/2)**2; d+=2*R*Math.asin(Math.sqrt(h)); }
  return d; }
function areaKm2(ring){
  if(ring.length<3) return 0;
  const r=Math.PI/180, R=6371; let s=0;
  for(let i=0;i<ring.length;i++){ const [x1,y1]=ring[i], [x2,y2]=ring[(i+1)%ring.length]; s += (x2-x1)*r*(2+Math.sin(y1*r)+Math.sin(y2*r)); }
  return Math.abs(s*R*R/2);
}
/* Stoßpfeil: geschwungener, zur Spitze breiter werdender Körper mit Schwalbenschwanz und großer Spitze.
   Gerechnet in einer lokalen, längentreuen Ebene (x = Länge · cos(Breite), y = Breite). */
function smoothPath(pts, per){
  if(pts.length < 3) return pts.slice();
  const out = [], P = i => pts[Math.max(0, Math.min(pts.length-1, i))];
  for(let i=0;i<pts.length-1;i++){
    const p0=P(i-1), p1=P(i), p2=P(i+1), p3=P(i+2);
    for(let s=0;s<per;s++){
      const t=s/per, t2=t*t, t3=t2*t;
      out.push([0,1].map(k=>0.5*((2*p1[k]) + (-p0[k]+p2[k])*t + (2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2 + (-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)));
    }
  }
  out.push(pts[pts.length-1]);
  return out;
}
function arrow(coords, refL, planar){
  const n = coords.length; if(n<2) return {axis:coords, body:null};
  const lat0 = coords.reduce((a,c)=>a+c[1],0)/n, k = planar ? 1 : (Math.cos(lat0*Math.PI/180)||1);
  const pts = smoothPath(coords.map(([x,y])=>[x*k, y]), 14);
  const dist = [0]; for(let i=1;i<pts.length;i++) dist.push(dist[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
  const L = dist[dist.length-1]; if(!L) return {axis:coords, body:null};
  const w = (refL || L)*0.042;             /* halbe Breite des Körpers an der Spitze (refL: feste Breite beim Animieren) */
  const headLen = Math.min((refL || L)*0.28, w*4.2, L*0.92), headW = w*2.6, tailW = w, notch = Math.min(w*1.1, L*0.2);
  const at = d=>{                           /* Punkt und Richtung bei Strecke d */
    let i = 1; while(i < dist.length-1 && dist[i] < d) i++;
    const a = pts[i-1], b = pts[i], seg = (dist[i]-dist[i-1])||1e-12, t = Math.max(0, Math.min(1, (d-dist[i-1])/seg));
    const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy)||1e-12;
    return {p:[a[0]+dx*t, a[1]+dy*t], d:[dx/l, dy/l]};
  };
  const tip = pts[pts.length-1];
  const baseD = L - headLen, steps = Math.max(12, Math.min(90, Math.round(pts.length*1.2)));
  const left = [], right = [];
  for(let s=0;s<=steps;s++){
    const d = baseD*s/steps, {p, d:dir} = at(d), f = s/steps, hw = w;   /* überall gleich breit */
    let nx = -dir[1], ny = dir[0];
    if(s===steps){ const cx = tip[0]-p[0], cy = tip[1]-p[1], l = Math.hypot(cx,cy)||1; nx = -cy/l; ny = cx/l; }
    left.push([p[0]+nx*hw, p[1]+ny*hw]); right.push([p[0]-nx*hw, p[1]-ny*hw]);
  }
  const base = at(baseD);
  const cd = [tip[0]-base.p[0], tip[1]-base.p[1]], cl = Math.hypot(cd[0], cd[1]) || 1, bn = [-cd[1]/cl, cd[0]/cl];
  const start = at(0), notchPt = [start.p[0] + start.d[0]*notch, start.p[1] + start.d[1]*notch];
  const ring = [notchPt, ...left,
    [base.p[0]+bn[0]*headW, base.p[1]+bn[1]*headW], tip, [base.p[0]-bn[0]*headW, base.p[1]-bn[1]*headW],
    ...right.reverse(), notchPt];
  const back = planar ? (p=>p) : (([x,y])=>[+(x/k).toFixed(6), +y.toFixed(6)]);
  return {axis: pts.filter((_,i)=>i%3===0 || i===pts.length-1).map(back), body: ring.map(back), L};
}
/* Farben aus älteren Versionen auf die aktuelle Palette abbilden */
const LEGACY_COL = {"#f2ff1a":"#ffb800", "#ff3b30":"#e5383b", "#2f80ff":"#2f7cf6", "#ff8a3d":"#ffb800", "#3ddc84":"#45c46b"};
function farbe(c){ c = String(c||"#ffffff").toLowerCase(); return LEGACY_COL[c] || c; }
function toFeatures(els){
  const f = [];
  for(const el of els){
    const props = {id:el.id, typ:el.typ, farbe:farbe(el.farbe), stil:el.stil||"durchgezogen"};
    if(el.typ==="linie" && el.koordinaten.length>1) f.push({type:"Feature", properties:props, geometry:{type:"LineString", coordinates:el.koordinaten}});
    if(el.typ==="pfeil" && el.koordinaten.length>1){
      const a = arrow(el.koordinaten);
      if(a.body) f.push({type:"Feature", properties:props, geometry:{type:"Polygon", coordinates:[a.body]}});
      f.push({type:"Feature", properties:{...props, typ:"pfeilachse"}, geometry:{type:"LineString", coordinates:a.axis}});
    }
    if(el.typ==="flaeche" && el.koordinaten.length>2){
      const ring = el.koordinaten.concat([el.koordinaten[0]]);
      f.push({type:"Feature", properties:props, geometry:{type:"Polygon", coordinates:[ring]}});
    }
  }
  return {type:"FeatureCollection", features:f};
}

/* ---------------- Ebenen für Linien, Pfeile, Flächen ---------------- */
const W = (a,b)=>["interpolate",["linear"],["zoom"],4,a,12,b];
function addDataLayers(map, prefix, src){
  const P = prefix;
  map.addSource(P, {type:"geojson", data:src});
  const isLine = ["==",["get","typ"],"linie"];
  const isArrow = ["==",["get","typ"],"pfeil"], dashed = ["==",["get","stil"],"gestrichelt"];
  map.addLayer({id:P+"-area-fill", type:"fill", source:P, filter:["==",["get","typ"],"flaeche"], paint:{"fill-color":["get","farbe"],"fill-opacity":0.14}});
  map.addLayer({id:P+"-area-line", type:"line", source:P, filter:["==",["get","typ"],"flaeche"], layout:{"line-join":"miter"}, paint:{"line-color":["get","farbe"],"line-width":W(1.5,3),"line-dasharray":[3,2]}});
  map.addLayer({id:P+"-casing", type:"line", source:P, filter:isLine, layout:{"line-join":"miter","line-cap":"butt"}, paint:{"line-color":"#000","line-opacity":0.55,"line-width":W(5,9)}});
  map.addLayer({id:P+"-line", type:"line", source:P, filter:["all",isLine,["!=",["get","stil"],"gestrichelt"]], layout:{"line-join":"miter","line-cap":"butt"}, paint:{"line-color":["get","farbe"],"line-width":W(2.5,5)}});
  map.addLayer({id:P+"-dash", type:"line", source:P, filter:["all",isLine,["==",["get","stil"],"gestrichelt"]], layout:{"line-join":"miter","line-cap":"butt"}, paint:{"line-color":["get","farbe"],"line-width":W(2.5,5),"line-dasharray":[2,1.5]}});
  map.addLayer({id:P+"-arrow-casing", type:"line", source:P, filter:isArrow, layout:{"line-join":"miter"}, paint:{"line-color":"#000","line-opacity":0.6,"line-width":W(3.5,6)}});
  map.addLayer({id:P+"-arrow-fill", type:"fill", source:P, filter:isArrow, paint:{"fill-color":["get","farbe"],"fill-opacity":["case",dashed,0.18,0.38]}});
  map.addLayer({id:P+"-arrow-line", type:"line", source:P, filter:["all",isArrow,["!",dashed]], layout:{"line-join":"miter"}, paint:{"line-color":["get","farbe"],"line-width":W(1.5,3)}});
  map.addLayer({id:P+"-arrow-dash", type:"line", source:P, filter:["all",isArrow,dashed], layout:{"line-join":"miter"}, paint:{"line-color":["get","farbe"],"line-width":W(1.5,3),"line-dasharray":[3,2]}});
  map.addLayer({id:P+"-sel", type:"line", source:P, filter:["==",["get","id"],"__none"], layout:{"line-join":"miter"}, paint:{"line-color":"#ffffff","line-width":W(1.5,2.5),"line-gap-width":W(4,8)}});
  map.addLayer({id:P+"-hit", type:"line", source:P, paint:{"line-color":"#000","line-opacity":0,"line-width":18}});
}
const DATA_LAYERS = p => [p+"-area-fill",p+"-area-line",p+"-casing",p+"-line",p+"-dash",p+"-arrow-casing",p+"-arrow-fill",p+"-arrow-line",p+"-arrow-dash",p+"-sel",p+"-hit"];

/* ---------------- Karte erstellen ---------------- */
/* ---------------- Importierte Lagedaten (MilX → import/lage.geojson) ---------------- */
const IMPORT_URL = "import/lage.geojson";
let importData = null, importPromise = null;
const importHidden = new Set();
/* Flächen nach ihrer Farbe einordnen: blau (auch die alte "Gray zone") = ukrainisch, sonst russisch.
   So erkennt das Front-Werkzeug auch ältere Entwürfe richtig. */
function ordneFlaechen(d){
  (d && d.features || []).forEach(f=>{ const p = f.properties; if(!p || p.art !== "flaeche" || p.ebene === "base") return;
    if(p.fuellung === "#0070c0" || p.ebene === "ukraine-terr" || p.ebene === "gray-zone") Object.assign(p, {ebene:"ukraine-terr", fuellung:"#0070c0", linie:"#0070c0"});
    else p.ebene = "russian-terr"; });
  return d;
}
function loadImport(){
  if(!importPromise) importPromise = fetch(IMPORT_URL, {cache:"no-cache"}).then(r=>r.ok ? r.json() : null).catch(()=>null).then(d=>importData = ordneFlaechen(d));
  return importPromise;
}
/* NATO-Symbol als Kartenbild, Ankerpunkt in der Bildmitte */
function importIcon(sidc){
  let src = null, ax = 0, ay = 0, w = 0, h = 0;
  try{
    if(window.ms && ms.Symbol){
      const s = new ms.Symbol(sidc, {size:26, outlineWidth:3, outlineColor:"rgba(0,0,0,0.75)"});
      if(!s.isValid || s.isValid()){ src = s.asCanvas(2); const a = s.getAnchor(), z = s.getSize(); ax = a.x; ay = a.y; w = z.width; h = z.height; }
    }
  }catch(e){ src = null; }
  const W = src ? Math.ceil(2*Math.max(ax, w-ax)) : 40, H = src ? Math.ceil(2*Math.max(ay, h-ay)) : 28;
  const cv = document.createElement("canvas"); cv.width = W*2; cv.height = H*2;
  const g = cv.getContext("2d");
  if(src) g.drawImage(src, (W/2 - ax)*2, (H/2 - ay)*2);
  else { const c = (SIDES[sidc[1]]||SIDES.U).color; g.fillStyle = c; g.strokeStyle = "#000"; g.lineWidth = 4; g.fillRect(4,4,W*2-8,H*2-8); g.strokeRect(4,4,W*2-8,H*2-8); }
  return {width:cv.width, height:cv.height, data:g.getImageData(0,0,cv.width,cv.height).data};
}
function addImportIcon(map, id){
  if(!id || id.indexOf("imp-")!==0 || map.hasImage(id)) return;
  try{ map.addImage(id, importIcon(id.slice(4)), {pixelRatio:2}); }catch(e){}
}
/* Ebenen-Schalter (Tools → Ebenen): "ukraine" (blaue Flächen), "russland" (rote Flächen und Russland),
   "symbole" (Truppenzeichen), "formen" (Pfeile, Linien und sonstige Formen) */
const ebenenAus = new Set();
const UKR = ["any",["in",["get","ebene"],["literal",["ukraine-terr","gray-zone"]]],["==",["get","fuellung"],"#0070c0"]];
/* russisch: Ebene „russian-terr“ oder rot gefüllt (MilX-Rottöne beginnen mit #f…/#e…, z. B. rote Basen) */
const RUS = ["all", ["!", UKR], ["any", ["==",["get","ebene"],"russian-terr"], ["in", ["slice", ["coalesce",["get","fuellung"],""], 0, 2], ["literal",["#f","#e"]]]]];
/* Ausblendbare Teile der Lagedaten im Editor, nach Bedeutung statt nach Herkunftsebene:
   blau = ukrainisch (auch die "Gray zone" der Quelle ist blau), rot = russisch; die Grauzone ist die Lücke dazwischen */
const FLAECHE = ["==",["get","art"],"flaeche"], BLAU_UA = ["any",["==",["get","fuellung"],"#0070c0"],["in",["get","ebene"],["literal",["ukraine-terr","gray-zone"]]]];
const IMP_TEILE = {
  ua: ["all", FLAECHE, BLAU_UA],
  ru: ["all", FLAECHE, ["!", BLAU_UA], ["!=",["get","ebene"],"base"]],
  base: ["==",["get","ebene"],"base"], units: ["==",["get","ebene"],"units"], "units-lower": ["==",["get","ebene"],"units-lower"], aenderungen: ["==",["get","art"],"aenderung"]};
/* dasselbe für einzelne Objekte (Legende, Zählen) */
function impTeil(p){ if(p.art === "aenderung") return "aenderungen"; if(p.ebene === "base") return "base";
  if(p.art === "flaeche") return (p.fuellung === "#0070c0" || p.ebene === "ukraine-terr" || p.ebene === "gray-zone") ? "ua" : "ru"; return p.ebene; }
function importFilter(extra, id){
  const f = ["all", extra];
  importHidden.forEach(k=>f.push(["!", IMP_TEILE[k] || ["==",["get","ebene"],k]]));
  if(id === "imp-fill" || id === "imp-line"){
    if(ebenenAus.has("ukraine")) f.push(["!", UKR]);
    if(ebenenAus.has("russland")) f.push(["!", RUS]);
    if(ebenenAus.has("formen")) f.push(["all", ["!=",["get","ebene"],"base"], ["!=",["get","art"],"linie"]]);
  }
  if((id === "imp-sym" || id === "imp-sym-small") && ebenenAus.has("symbole")) f.push(false);
  return f;
}
const IMP_LAYERS = ["imp-fill","imp-line","imp-change-fill","imp-change-line","imp-change-dash","imp-change-label","imp-sym","imp-sym-small"];
/* Veränderungen werden so lange kräftig gezeigt */
const CHANGE_DAYS = 14;
const CHANGE_COL = {ru:"#d8344a", ua:"#2f7fe0", grau:"#d6d6d6", frei:"#ffffff"};
/* Bezugsdatum: beim Zurückspulen gelten "neue Veränderungen" relativ zum angezeigten Stand */
let refDate = null;
const changeCutoff = ()=>new Date((refDate ? refDate.getTime() : Date.now()) - CHANGE_DAYS*864e5).toISOString().slice(0,10);
function setRefDate(map, d){ refDate = d ? new Date(d) : null; try{ if(map && map.getLayer && map.getLayer("imp-change-fill")) applyImportFilters(map); }catch(e){} }
/* Kurzfassung eines Stands: Veränderungen, die im vorherigen Stand noch nicht da waren */
function changeKey(f){ const c = f.geometry && f.geometry.coordinates; let p = c; while(Array.isArray(p) && Array.isArray(p[0])) p = p[0];
  return (f.properties.datum||"") + "|" + (f.properties.richtung||"") + "|" + (Array.isArray(p) ? p.map(v=>(+v).toFixed(5)).join(",") : "") + "|" + JSON.stringify(c).length; }
function standSummary(lage, prev){
  const s = {n:0, ru:0, ua:0, grau:0}; if(!lage || !lage.features) return s;
  const old = new Set(((prev && prev.features) || []).filter(f=>f.properties && f.properties.art==="aenderung").map(changeKey));
  lage.features.forEach(f=>{ const p = f.properties || {}; if(p.art!=="aenderung" || !f.geometry || old.has(changeKey(f))) return;
    const polys = f.geometry.type==="Polygon" ? [f.geometry.coordinates] : f.geometry.type==="MultiPolygon" ? f.geometry.coordinates : [];
    const a = polys.reduce((t,pp)=>t + areaKm2(pp[0]), 0);
    s.n++; s[p.richtung in s ? p.richtung : "grau"] += a; });
  ["ru","ua","grau"].forEach(x=>s[x] = Math.round(s[x]*10)/10); return s;
}
/* "veraltet" (alt:true) heißt: Änderung wird nicht mehr hervorgehoben, sondern wie das übrige Gebiet gezeigt */
const istNeu = p=>!!p && !p.alt && (p.datum||"") >= changeCutoff();
const isRecentChange = ()=>["all",["==",["get","art"],"aenderung"],["!=",["coalesce",["get","alt"],false],true],[">=",["coalesce",["get","datum"],""],changeCutoff()]];
/* "frei": Front zurückgenommen, das Gebiet gehört keiner Seite. Keine Füllung, kein Name, nur gestrichelter Rand */
const FREI = ["==",["get","richtung"],"frei"], recentLine = ()=>["all", isRecentChange(), ["!", FREI]], recentDash = ()=>["all", isRecentChange(), FREI];
function applyImportFilters(map){
  const base = {"imp-fill":["==",["get","art"],"flaeche"], "imp-line":["in",["get","art"],["literal",["flaeche","linie"]]],
    "imp-change-fill":recentLine(), "imp-change-line":recentLine(), "imp-change-dash":recentDash(), "imp-change-label":recentLine(),
    "imp-sym":["all",["==",["get","art"],"symbol"],["!=",["get","ebene"],"units-lower"]], "imp-sym-small":["all",["==",["get","art"],"symbol"],["==",["get","ebene"],"units-lower"]]};
  for(const id of IMP_LAYERS) if(map.getLayer(id)) map.setFilter(id, importFilter(base[id], id));
}
/* Ganz Russland rot wie die russisch kontrollierten Gebiete an der Front, mit den Grenzen der Föderationssubjekte
   (daten/russland.geojson, tools/russland.sh, ohne Krim). Liegt unter den Lagedaten.
   ?grenze= wie GRENZE_STAND in tools/lage_bereinigen.py: neue Grenze, nicht die zwischengespeicherte alte Datei */
function addRussland(map){
  if(map.getSource("russland")) return;
  const before = map.getLayer("lage-area-fill") ? "lage-area-fill" : undefined;
  map.addSource("russland", {type:"geojson", data:"daten/russland.geojson?grenze=5"});
  const v = ebenenAus.has("russland") ? "none" : "visible";      /* etwas heller als die besetzten Gebiete der Ukraine */
  map.addLayer({id:"ru-fill", type:"fill", source:"russland", layout:{visibility:v}, paint:{"fill-color":"#ffa0a0", "fill-opacity":0.26}}, before);
  map.addLayer({id:"ru-line", type:"line", source:"russland", layout:{"line-join":"round", visibility:v},
    paint:{"line-color":"#ff8585", "line-opacity":0.6, "line-width":["interpolate",["linear"],["zoom"],3,0.4,6,0.9,10,1.6]}}, before);
}
function addImportLayers(map){
  if(!importData || map.getSource("imp")) return;
  const before = map.getLayer("lage-area-fill") ? "lage-area-fill" : undefined;
  const fontLayer = map.getStyle().layers.find(l=>l.type==="symbol" && l.layout && l.layout["text-font"]);
  const font = fontLayer ? fontLayer.layout["text-font"] : ["Noto Sans Regular"];
  [...new Set(importData.features.filter(f=>f.properties.art==="symbol").map(f=>f.properties.sidc))].forEach(s=>addImportIcon(map, "imp-"+s));
  if(!map.getStyle()) return;
  map.addSource("imp", {type:"geojson", data:importData, attribution: importData.meta && importData.meta.quelle ? "Lage: " + importData.meta.quelle : undefined});
  /* Ukrainisch gehaltene Flächen (auch Grauzone) einheitlich im selben Blau wie die übrigen ukrainischen Gebiete */
  const UA_BLAU = "#0070c0", ukr = ["in",["get","ebene"],["literal",["ukraine-terr","gray-zone"]]];
  map.addLayer({id:"imp-fill", type:"fill", source:"imp", filter:["==",["get","art"],"flaeche"], paint:{"fill-color":["case",ukr,UA_BLAU,["get","fuellung"]], "fill-opacity":["case",["any",ukr,["==",["get","ebene"],"russian-terr"]],0.32,["min",["get","deckkraft"],0.18]]}}, before);
  map.addLayer({id:"imp-line", type:"line", source:"imp", filter:["in",["get","art"],["literal",["flaeche","linie"]]], paint:{"line-color":["case",ukr,UA_BLAU,["get","linie"]], "line-width":["interpolate",["linear"],["zoom"],4,0.8,10,2]}}, before);
  const chCol = ["match",["get","richtung"],"ru",CHANGE_COL.ru,"ua",CHANGE_COL.ua,"frei",CHANGE_COL.frei,CHANGE_COL.grau];
  map.addLayer({id:"imp-change-fill", type:"fill", source:"imp", filter:recentLine(), paint:{"fill-color":chCol, "fill-opacity":0.3}}, before);
  map.addLayer({id:"imp-change-line", type:"line", source:"imp", filter:recentLine(), layout:{"line-join":"round"}, paint:{"line-color":chCol, "line-width":["interpolate",["linear"],["zoom"],5,1.5,10,3]}}, before);
  map.addLayer({id:"imp-change-dash", type:"line", source:"imp", filter:recentDash(), layout:{"line-join":"round"}, paint:{"line-color":CHANGE_COL.frei, "line-width":["interpolate",["linear"],["zoom"],5,1.2,10,2.2], "line-dasharray":[2,1.6]}}, before);
  map.addLayer({id:"imp-change-label", type:"symbol", source:"imp", minzoom:8, filter:recentLine(), layout:{"text-field":["case",["==",["get","nameAuto"],true],"",["coalesce",["get","name"],""]], "text-font":font, "text-size":11, "symbol-placement":"point"},
    paint:{"text-color":"#ffffff","text-halo-color":"rgba(0,0,0,0.9)","text-halo-width":1.5}}, before);
  const sym = (id, minzoom, size)=>({id, type:"symbol", source:"imp", minzoom, layout:{
      "icon-image":["concat","imp-",["get","sidc"]], "icon-size":size*SYM_GROESSE.m.f,
      "icon-allow-overlap":false, "text-optional":true,
      "text-field":["step",["zoom"],"",7.5,["coalesce",["get","name"],""]], "text-font":font, "text-size":11,
      "text-offset":[0,1.5], "text-anchor":"top", "text-max-width":9},
    paint:{"text-color":"#ffffff", "text-halo-color":"rgba(0,0,0,0.85)", "text-halo-width":1.4}});
  map.addLayer(sym("imp-sym", 4.5, 1), before);
  map.addLayer(sym("imp-sym-small", 7.5, 0.9), before);
  applyImportFilters(map);
}
function setImportHidden(map, ids){
  importHidden.clear(); ids.forEach(i=>importHidden.add(i));
  applyImportFilters(map);
}
/* Legende der Lagedaten: dieselben Teile, Namen und Farben wie in den Ebenen und auf der Karte */
function importLegend(project, inView){
  if(!importData) return [];
  const sicht = f=>{ const g = f.geometry; if(!g) return false; if(g.type === "Point") return inView(g.coordinates);
    const ringe = g.type === "Polygon" ? [g.coordinates[0]] : g.type === "MultiPolygon" ? g.coordinates.map(p=>p[0]) : [g.coordinates]; return ringe.some(r=>r.some(inView)); };
  const fs = importData.features.filter(f=>f.properties && !importHidden.has(impTeil(f.properties)) && sicht(f)), teil = k=>fs.filter(f=>impTeil(f.properties) === k);
  const haupt = (arr, key)=>{ const n = {}; arr.forEach(f=>{ const v = f.properties[key]; if(v) n[v] = (n[v]||0) + 1; }); return (Object.entries(n).sort((a,b)=>b[1]-a[1])[0] || [])[0]; };
  const out = [], ua = teil("ua"), ru = teil("ru").filter(f=>f.properties.art === "flaeche");
  if(ua.length) out.push({kind:"flaeche", color:"#0070c0", line:"#0070c0", alpha:.32, label:"Ukrainisch kontrolliert"});
  if(ru.length) out.push({kind:"flaeche", color:haupt(ru, "fuellung") || "#ff7676", line:haupt(ru, "linie") || "#ff3b3b", alpha:.32, label:"Russisch kontrolliert"});
  const cut = changeCutoff(), neu = teil("aenderungen").filter(f=>!f.properties.alt && (f.properties.datum||"") >= cut);
  const lab = {ru:"Neu russisch kontrolliert", ua:"Neu ukrainisch kontrolliert"};
  for(const k of ["ru","ua"]) if(neu.some(f=>f.properties.richtung===k)) out.push({kind:"flaeche", color:CHANGE_COL[k], line:CHANGE_COL[k], alpha:.3, label:lab[k]});
  [["units","Großverbände"],["units-lower","Verbände"],["base","Stützpunkte"]].forEach(([k, label])=>{ const sy = teil(k).filter(f=>f.properties.art === "symbol");
    if(sy.length) out.push({kind:"symbol", el:{typ:"symbol", sidc:sy[0].properties.sidc}, label}); });
  return out;
}

/* ---------------- Frontlinie bearbeiten ---------------- */
/* Ersetzt den Randabschnitt eines Rings zwischen den Ecken iA und iB durch einen neuen Verlauf.
   ring: offener Ring (ohne doppelten Endpunkt), pts: neue Zwischenpunkte von A nach B.
   Ersetzt wird der Abschnitt, der näher am neuen Verlauf liegt. */
function pointInRing(pt, ring){
  let inside = false;
  for(let i=0, j=ring.length-1; i<ring.length; j=i++){
    const [xi,yi] = ring[i], [xj,yj] = ring[j];
    if(((yi>pt[1]) !== (yj>pt[1])) && (pt[0] < (xj-xi)*(pt[1]-yi)/((yj-yi)||1e-12) + xi)) inside = !inside;
  }
  return inside;
}
function ringArea(r){ let a=0; for(let i=0;i<r.length;i++){ const [x1,y1]=r[i],[x2,y2]=r[(i+1)%r.length]; a += x1*y2-x2*y1; } return a/2; }
function replaceFront(ring, iA, iB, pts){
  const n = ring.length;
  if(iA===iB || n < 3) return null;
  const fwd = [], bwd = [];
  for(let i=iA;;i=(i+1)%n){ fwd.push(i); if(i===iB) break; }
  for(let i=iA;;i=(i-1+n)%n){ bwd.push(i); if(i===iB) break; }
  const k = Math.cos((ring[iA][1]||0)*Math.PI/180);
  const dist = (p,q)=>Math.hypot((p[0]-q[0])*k, p[1]-q[1]);
  const near = idx=>{
    if(!pts.length) return idx.length;
    let s = 0; for(const p of pts){ let m = Infinity; for(const i of idx) m = Math.min(m, dist(p, ring[i])); s += m; }
    return s / pts.length;
  };
  /* Ersetzt wird der Abschnitt, bei dem die Änderungsfläche am kleinsten ist (Frontänderungen sind örtlich) */
  const changeOf = idx => [...idx.map(i=>ring[i]), ...pts.slice().reverse()];
  const aF = Math.abs(ringArea(changeOf(fwd).map(([x,y])=>[x*k,y]))), aB = Math.abs(ringArea(changeOf(bwd).map(([x,y])=>[x*k,y])));
  const replaceFwd = aF === aB ? near(fwd) <= near(bwd) : aF < aB;
  const replaced = replaceFwd ? fwd : bwd, kept = replaceFwd ? bwd : fwd;
  /* neuer Ring: A → neue Punkte → B → behaltener Abschnitt zurück zu A */
  const keptBack = kept.slice(1, -1).reverse().map(i=>ring[i]);
  const newRing = [ring[iA], ...pts, ring[iB], ...keptBack];
  /* Änderungsfläche: alter Abschnitt A→B und neuer Verlauf B→A */
  const change = [...replaced.map(i=>ring[i]), ...pts.slice().reverse()];
  /* Ist die Fläche gewachsen? Mittelpunkt des neuen Verlaufs außerhalb der alten Fläche → ja */
  const probe = pts.length ? pts[Math.floor(pts.length/2)] : null;
  const grew = probe ? !pointInRing(probe, ring) : Math.abs(ringArea(newRing)) > Math.abs(ringArea(ring));
  return {newRing, change, grew};
}
const close = r => (r.length && (r[0][0]!==r[r.length-1][0] || r[0][1]!==r[r.length-1][1])) ? r.concat([r[0]]) : r;
const open = r => (r.length>1 && r[0][0]===r[r.length-1][0] && r[0][1]===r[r.length-1][1]) ? r.slice(0,-1) : r;
/* Nächste Randecke einer Fläche der gewählten Ebene, in Bildschirmpixeln */
function nearestEdge(map, ebene, lngLat, onlyFeature){
  if(!importData) return null;
  const p = map.project(lngLat); let best = null, seg = null;
  for(const f of importData.features){
    if(f.properties.ebene!==ebene || f.properties.art!=="flaeche" || f.geometry.type!=="Polygon") continue;
    if(onlyFeature && f!==onlyFeature) continue;
    const ring = open(f.geometry.coordinates[0]), P = ring.map(q=>map.project(q));
    for(let i=0;i<ring.length;i++){
      const q = P[i], d = Math.hypot(q.x-p.x, q.y-p.y);
      if(!best || d < best.d) best = {f, i, d, pt:ring[i]};
      /* auch zwischen zwei Punkten: Lot auf die Strecke */
      const r = P[(i+1) % ring.length], dx = r.x - q.x, dy = r.y - q.y, L = dx*dx + dy*dy; if(!L) continue;
      const t = ((p.x-q.x)*dx + (p.y-q.y)*dy)/L; if(t <= 0.02 || t >= 0.98) continue;
      const sx = q.x + t*dx, sy = q.y + t*dy, ds = Math.hypot(p.x-sx, p.y-sy);
      if(!seg || ds < seg.d){ const ll = map.unproject([sx, sy]); seg = {f, i, d:ds, pt:[+ll.lng.toFixed(5), +ll.lat.toFixed(5)]}; }
    }
  }
  if(best && seg && seg.f === best.f && seg.d < best.d - 3) best.seg = seg;
  return best;
}
/* Treffer auf einer Strecke als echten Punkt in die Linie einsetzen (Form bleibt gleich) und dessen Nummer liefern */
function snapInsert(n){
  if(!n || !n.seg) return n;
  const ring = n.f.geometry.coordinates[0]; ring.splice(n.seg.i + 1, 0, n.seg.pt);
  return {f:n.f, i:n.seg.i + 1, d:n.seg.d, pt:n.seg.pt, inserted:true};
}
function applyFrontEdit(f, iA, iB, pts, meta){
  const ring = open(f.geometry.coordinates[0]);
  const r = replaceFront(ring, iA, iB, pts);
  if(!r) return null;
  const before = f.geometry.coordinates;
  f.geometry.coordinates = [close(r.newRing)].concat(before.slice(1));
  const ebene = f.properties.ebene;
  /* größer = Gewinn dieser Seite; kleiner = Front zurückgenommen ("frei"): nur gestrichelt, kein Gewinn, in keiner Liste */
  const props = {art:"aenderung", ebene:"aenderungen", richtung: r.grew ? (ebene==="ukraine-terr" ? "ua" : "ru") : "frei", datum: meta.datum, von: ebene,
    cid: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2,6)};
  if(meta.name) props.name = meta.name;
  if(meta.direktion) props.direktion = meta.direktion;
  if(meta.gruppe) props.gruppe = meta.gruppe;
  const change = {type:"Feature", properties: props,
    geometry:{type:"Polygon", coordinates:[close(r.change)]}};
  importData.features.push(change);
  const m = importData.meta = importData.meta || {ebenen:[]};
  m.ebenen = m.ebenen || [];
  if(!m.ebenen.some(e=>e.id==="aenderungen")) m.ebenen.push({id:"aenderungen", name:"Veränderungen", anzahl:0});
  m.ebenen.find(e=>e.id==="aenderungen").anzahl = importData.features.filter(x=>x.properties.art==="aenderung").length;
  return {f, before, change};
}
function undoFrontEdit(u){
  u.f.geometry.coordinates = u.before;
  const i = importData.features.indexOf(u.change); if(i>=0) importData.features.splice(i,1);
}
/* Änderungen (Frontgewinne) mit Name, Richtung und Gruppe */
const SEITE = {ru:"Russischer Gewinn", ua:"Ukrainischer Gewinn", grau:"Neue Grauzone", frei:"Front zurückgenommen"};
function changes(d){ d = d || importData; return d && d.features ? d.features.filter(f=>f.properties && f.properties.art==="aenderung" && f.geometry) : []; }
/* Gewinne: alle Änderungen außer zurückgenommenen Fronten (die bleiben nur als gestrichelte Linie und im Editor verwaltbar) */
function gewinne(d){ return changes(d).filter(f=>f.properties.richtung !== "frei"); }
function gruppen(d){ d = d || importData; if(!d) return []; d.meta = d.meta || {}; return d.meta.gruppen || (d.meta.gruppen = []); }
/* ältere Änderungen ohne Kennung bekommen eine feste, aus dem Inhalt abgeleitete Kennung */
function ensureCids(d){ let n = 0; changes(d).forEach(f=>{ if(f.properties.cid) return;
  const r = f.geometry.type==="Polygon" ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
  let h = 0; const s = (f.properties.datum||"") + JSON.stringify(r[0]) + r.length; for(let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) >>> 0;
  f.properties.cid = "c" + h.toString(36); n++; }); return n; }
function changeArea(f){ const g = f.geometry; const polys = g.type==="Polygon" ? [g.coordinates] : g.type==="MultiPolygon" ? g.coordinates : [];
  return polys.reduce((t,p)=>t + areaKm2(p[0]), 0); }
function changeBounds(f){ let a = [180,90,-180,-90]; const g = f.geometry, polys = g.type==="Polygon" ? [g.coordinates] : g.coordinates;
  polys.forEach(p=>p[0].forEach(([x,y])=>{ a = [Math.min(a[0],x),Math.min(a[1],y),Math.max(a[2],x),Math.max(a[3],y)]; })); return [[a[0],a[1]],[a[2],a[3]]]; }
function setImportData(map, d){
  importData = ordneFlaechen(d); importPromise = Promise.resolve(d);
  if(!map) return;
  const src = map.getSource && map.getSource("imp");
  if(src) src.setData(d); else if(map.isReady && map.isReady()){ try{ addImportLayers(map); }catch(e){ console.warn("Lagedaten:", e); } }
}
function refreshImport(map){ const src = map.getSource && map.getSource("imp"); if(src) src.setData(importData); }

/* Karte mit W, A, S, D verschieben (gedrückt halten = weiter), nicht beim Schreiben in Feldern */
function wasdSteuerung(map){
  const tasten = new Set(); let lauf = 0;
  const schritt = ()=>{ const dx = tasten.has("d") - tasten.has("a"), dy = tasten.has("s") - tasten.has("w");
    if(!dx && !dy){ lauf = 0; return; } const v = 10*(map._tempo || 1)**.5; map.panBy([dx*v, dy*v], {duration:0}); lauf = requestAnimationFrame(schritt); };
  addEventListener("keydown", e=>{ const k = e.key.toLowerCase();
    if(k.length !== 1 || !"wasd".includes(k) || e.ctrlKey || e.metaKey || e.altKey || e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if(!map.getContainer().offsetWidth) return; e.preventDefault(); tasten.add(k); if(!lauf) lauf = requestAnimationFrame(schritt); });
  addEventListener("keyup", e=>tasten.delete(e.key.toLowerCase()));
  addEventListener("blur", ()=>tasten.clear());
}
function createMap(opts){
  let current = opts.style || "sat", free = false, errs = 0, globe = opts.globe!==false, satSw = !!opts.sw;   /* Satellit dunkel = schwarz-weiß */
  /* Leistung: Auflösung auf Handys mit sehr hoher Pixeldichte begrenzen, kürzere Überblendung, abgelaufene Kacheln nicht ständig neu laden */
  const map = new maplibregl.Map({container:opts.container, style:styleOf(current), center:START.center, zoom:START.zoom,
    attributionControl:false, doubleClickZoom: opts.doubleClickZoom!==false,
    pixelRatio: Math.min(window.devicePixelRatio || 1, matchMedia("(hover:none),(pointer:coarse)").matches ? 1.5 : 2), fadeDuration: 120, clickTolerance: 8, refreshExpiredTiles: false, maxTileCacheZoomLevels: 3});
  const nav = new maplibregl.NavigationControl(); let navAn = opts.navigation !== false;
  if(navAn) map.addControl(nav, "top-right");
  /* Plus, Minus und Kompass ein- oder ausblenden */
  map.zeigeNavigation = an=>{ if(an === navAn) return; navAn = an; an ? map.addControl(nav, "top-right") : map.removeControl(nav); };
  /* Empfindlichkeit von Mausrad, Touchpad und Ziehen: 1 = Standard, kleiner = ruhiger */
  map.setTempo = f=>{ map._tempo = f; map.scrollZoom.setWheelZoomRate(f/450); map.scrollZoom.setZoomRate(f/100);
    map.dragPan.enable({linearity:.3, maxSpeed:1400*f, deceleration:2500/Math.max(f, .2)}); };
  if(opts.wasd !== false) wasdSteuerung(map);
  map.addControl(new maplibregl.AttributionControl({compact:true}), "bottom-left");
  if(opts.massstab !== false) map.addControl(new maplibregl.ScaleControl({unit:"metric", maxWidth:90}), "bottom-left");
  map.on("error", e=>{
    if(e && e.sourceId==="esri"){ if(++esriErrs > 6) esriFailed(map); return; }
    if(free) return;
    const st = e && e.error && e.error.status;
    /* Nur bei klaren Absagen von MapTiler umschalten, nicht bei einzelnen langsamen Kacheln */
    const fromMT = e && e.error && /api\.maptiler\.com/.test(String(e.error.url || e.error.message || ""));
    if((st===401 || st===403 || st===429) && (fromMT || !e.sourceId)){
      free = true; const logo = document.getElementById("mtLogo"); if(logo) logo.hidden = true;
      styleReady = false; map.setStyle(STYLE_FREE, {diff:false});
      if(opts.onNotice) opts.onNotice(st===429 ? "MapTiler-Kontingent aufgebraucht – Ersatzkarte aktiv" : "MapTiler-Schlüssel abgelehnt – Ersatzkarte aktiv");
    }
  });
  let styleReady = false, drei = false;
  map.on("style.load", ()=>{
    styleReady = true;
    try{ map.setProjection({type: globe ? "globe" : "mercator"}); }catch(e){}
    const logo = document.getElementById("mtLogo"); if(logo) logo.hidden = free || !!STYLES[current].own;
    const th = free ? "dark" : STYLES[current].theme;
    if(th){ try{ applyTheme(map, th); }catch(e){ console.warn("Farbschema:", e); } }
    map._sw = !free && current === "sat" && satSw;
    if(!free && STYLES[current].theme==="sat") addEsri(map);
    /* Satellit schwarz-weiß: alle Luftbilder ohne Farbe, Lagedaten bleiben farbig */
    if(map._sw) grau(true);
    if(drei){ try{ an3D(map, globe); }catch(e){ console.warn("3D:", e); } }
    try{ addRussland(map); }catch(e){ console.warn("Russland:", e); }
    if(importData){ try{ addImportLayers(map); }catch(e){ console.warn("Lagedaten:", e); } }
    if(opts.onStyle) opts.onStyle(map);
  });
  map.setEbene = (k, an)=>{ an ? ebenenAus.delete(k) : ebenenAus.add(k); if(!styleReady) return;
    applyImportFilters(map); if(k === "russland") ["ru-fill","ru-line"].forEach(l=>{ if(map.getLayer(l)) map.setLayoutProperty(l, "visibility", an ? "visible" : "none"); }); };
  map.setBase = k=>{ if(free || !STYLES[k] || k===current) return; current = k; errs = 0; styleReady = false; map.setStyle(styleOf(k), {diff:false}); };
  map.setGlobe = g=>{ globe = g; try{ map.setProjection({type: g ? "globe" : "mercator"}); }catch(e){} if(drei && styleReady){ try{ map.setTerrain(g ? null : {source:"dem3d", exaggeration:1.5}); }catch(e){} } };
  /* Satellit: Mond = schwarz-weiß, Sonne = farbig; wirkt auf alle Luftbilder, Lagedaten bleiben farbig */
  function grau(an){ map.getStyle().layers.forEach(l=>{ if(l.type==="raster") try{ map.setPaintProperty(l.id, "raster-saturation", an ? -1 : 0); }catch(e){} }); }
  map.setSw = on=>{ satSw = !!on; if(current !== "sat" || free) return; map._sw = satSw; grau(satSw); };
  map.setMixDunkel = on=>{ mixDunkel = !!on; if(current === "mix" && !free){ styleReady = false; map.setStyle(styleOf("mix"), {diff:false}); } };
  map.set3D = on=>{ drei = on; if(!styleReady) return; try{ on ? an3D(map, globe, true) : aus3D(map); }catch(e){ console.warn("3D:", e); } };
  map.currentBase = ()=>current;
  map.isFree = ()=>free;
  map.isReady = ()=>styleReady;
  map.on("styleimagemissing", e=>addImportIcon(map, e.id));
  map.setImportHidden = ids=>setImportHidden(map, ids);
  /* Lagedaten: sofort einfügen, wenn der Kartenstil schon steht (auch wenn noch Kacheln laden), sonst beim nächsten style.load */
  if(opts.importLayers !== false) loadImport().then(d=>{ if(!d) return; if(styleReady){ try{ addImportLayers(map); }catch(e){ console.warn("Lagedaten:", e); } } if(opts.onImport) opts.onImport(d); });
  return map;
}

/* ---------------- NATO-Symbole als Marker ---------------- */
/* Zeichen werden beim Herauszoomen kleiner (Zoom 5: knapp halb so gross), damit sie die Karte nicht zudecken */
/* Symbolgröße nach Zoom: weit draußen klein, nah dran normal (eigene Symbole und Lagedaten gleich) */
/* Zeichen bleiben bei jedem Zoom gleich groß (überlappende werden ausgeblendet). Eigene Zeichen in drei Größen, Lagedaten wie „mittel“ */
const SYM_GROESSE = {s:{name:"Klein", f:.42}, m:{name:"Mittel", f:.57}, l:{name:"Groß", f:.76}};
const zeichenFaktor = el=>(SYM_GROESSE[el && el.zgr] || SYM_GROESSE.m).f;
function markerScale(z, el){ return zeichenFaktor(el)*26/30; }
/* Überlappende Zeichen ausblenden: der Reihe nach (wichtigste zuerst) behalten, was frei liegt.
   items: {x, y, w, h} in Pixeln (links oben, Größe); liefert, welche sichtbar bleiben */
function freiLiegend(items){
  const frei = [];
  return items.map(b=>{ const e = Math.min(b.w, b.h)*.12, q = {x:b.x+e, y:b.y+e, r:b.x+b.w-e, u:b.y+b.h-e};
    if(frei.some(o=>q.x < o.r && q.r > o.x && q.y < o.u && q.u > o.y)) return false; frei.push(q); return true; });
}
const natoReihe = (a, b)=>(b.sel - a.sel) || (b.el.datum||"").localeCompare(a.el.datum||"");
function hookMarkerZoom(map){
  if(map._nzHook) return; map._nzHook = true; map._natos = new Set();
  let lauf = 0;
  const f = ()=>{ lauf = 0; try{
    const liste = [...map._natos].filter(n=>n.m._map === map || !map._natos.delete(n)).map(n=>Object.assign(n, {sel: +n.div.classList.contains("sel")})).sort(natoReihe);
    const sicht = freiLiegend(liste.map(n=>{ const p = map.project(n.m.getLngLat()), nz = markerScale(0, n.el); return {x:p.x - n.r.ax*nz, y:p.y - n.r.ay*nz, w:n.r.w*nz, h:n.r.h*nz}; }));
    liste.forEach((n, i)=>{ n.div.style.visibility = sicht[i] ? "" : "hidden"; }); }catch(e){} };
  map._natoPruefen = ()=>{ if(!lauf) lauf = requestAnimationFrame(f); };
  map.on("move", map._natoPruefen); f();
}
function symbolMarker(map, el, o){
  o = o||{};
  hookMarkerZoom(map);
  const r = symbolSVG(el, o.size||30);
  const div = document.createElement("div");
  div.className = "nato"; div.title = (el.name||"")+(el.name?" – ":"")+describe(el);
  if((el.datum||"") >= changeCutoff()) div.dataset.neu = "1";
  div.innerHTML = `<div class="nz" style="transform-origin:${r.ax}px ${r.ay}px;--nz:${markerScale(0, el).toFixed(3)}">${r.svg}<i class="ring" style="left:${r.ax}px;top:${r.ay}px"></i></div>`;
  div.style.width = r.w+"px"; div.style.height = r.h+"px";
  const m = new maplibregl.Marker({element:div, anchor:"top-left", offset:[-r.ax,-r.ay], draggable:!!o.draggable})
    .setLngLat(el.koordinaten).addTo(map);
  div.addEventListener("click", ev=>{ ev.stopPropagation(); o.onClick && o.onClick(el); });
  map._natos.add({m, div, r, el}); map._natoPruefen();
  if(o.onDragEnd) m.on("dragend", ()=>{ const ll = m.getLngLat(); o.onDragEnd(el, [+ll.lng.toFixed(5), +ll.lat.toFixed(5)]); });
  return m;
}
/* Beim Öffnen: nur das Neue markieren. Neue Veränderungen (letzte 14 Tage) und neu gesetzte Zeichen
   bekommen kräftige, gestaffelte Ringe in ihrer Farbe. */
function introRings(map, els){
  const go = ()=>{
    const ab = changeCutoff(), pts = [];
    if(importData) gewinne(importData).filter(f=>!f.properties.alt && (f.properties.datum||"") >= ab).forEach(f=>{
      const g = f.geometry, r = g.type === "Polygon" ? g.coordinates[0] : g.coordinates[0][0]; let x = 0, y = 0; r.forEach(q=>{ x += q[0]; y += q[1]; });
      pts.push({type:"Feature", properties:{c: CHANGE_COL[f.properties.richtung] || CHANGE_COL.ru}, geometry:{type:"Point", coordinates:[x/r.length, y/r.length]}}); });
    (els || []).filter(el=>el.typ === "symbol" && (el.datum||"") >= ab).forEach(el=>pts.push({type:"Feature", properties:{c:"#ffffff"}, geometry:{type:"Point", coordinates:el.koordinaten}}));
    document.querySelectorAll(".nato[data-neu]").forEach(n=>{ n.classList.remove("ping"); void n.offsetWidth; n.classList.add("ping"); });
    setTimeout(()=>document.querySelectorAll(".nato.ping").forEach(n=>n.classList.remove("ping")), 7000);
    if(!pts.length || !map.getStyle()) return;
    const L = ["intro-r1","intro-r2","intro-r3","intro-kern"];
    const weg = ()=>{ try{ L.forEach(id=>{ if(map.getLayer(id)) map.removeLayer(id); }); if(map.getSource("intro-ring")) map.removeSource("intro-ring"); }catch(e){} };
    weg();
    map.addSource("intro-ring", {type:"geojson", data:{type:"FeatureCollection", features:pts}});
    L.slice(0,3).forEach(id=>map.addLayer({id, type:"circle", source:"intro-ring", paint:{"circle-radius":6, "circle-color":"rgba(0,0,0,0)", "circle-stroke-color":["get","c"], "circle-stroke-width":3, "circle-stroke-opacity":0, "circle-pitch-alignment":"map"}}));
    map.addLayer({id:"intro-kern", type:"circle", source:"intro-ring", paint:{"circle-radius":5, "circle-color":["get","c"], "circle-stroke-color":"#ffffff", "circle-stroke-width":2, "circle-opacity":0, "circle-stroke-opacity":0}});
    const t0 = performance.now(), DAUER = 1600, ENDE = 8200;
    (function tick(){
      const t = performance.now() - t0; if(!map.getLayer("intro-r1")) return;
      if(t > ENDE){ weg(); return; }
      const aus = t > ENDE - 900 ? (ENDE - t)/900 : Math.min(1, t/300);
      L.slice(0,3).forEach((id,k)=>{ const p = ((t + k*DAUER/3) % DAUER)/DAUER;
        map.setPaintProperty(id, "circle-radius", 8 + 46*p);
        map.setPaintProperty(id, "circle-stroke-width", 4.5 - 3*p);
        map.setPaintProperty(id, "circle-stroke-opacity", (1 - p)*0.95*aus); });
      const s = 0.5 + 0.5*Math.sin(t/180);
      map.setPaintProperty("intro-kern", "circle-radius", 5 + 2.5*s);
      map.setPaintProperty("intro-kern", "circle-opacity", aus); map.setPaintProperty("intro-kern", "circle-stroke-opacity", aus);
      requestAnimationFrame(tick);
    })();
  };
  const warte = ()=>{ if(map.getLayer && map.getLayer("imp-fill")) map.once("idle", go); else setTimeout(warte, 250); };
  warte();
}

/* ---------------- Bild-Export ---------------- */
/* Aufbau wie eine Lagekarte zum Teilen: Karte links (bzw. oben), Seitenleiste mit Titel, Legende,
   Übersichtskarte und Quellen. Die Ausgabegröße hängt nur von Format und Qualität ab, nicht vom Bildschirm. */
/* Logo: gekörntes Plus. Als Bild geladen; bis es da ist (oder falls es fehlt) ein schlichtes Plus. */
/* PLYUS-Schriftzug (wie im Seitenkopf), Höhe h, links oben bei x,y; teile(i) liefert je Buchstabe [Versatz x, Deckkraft] für Einblendungen */
const WORT_W = 527.1, WORT = ["M0.0 2.2Q0.0 0.0 2.2 0.0L81.8 0.0Q86.0 0.0 86.0 4.2L86.0 60.7Q86.0 64.3 82.4 64.3L35.4 64.3Q35.0 64.3 35.0 64.8L35.0 100.0L0.0 100.0ZM55.5 18.2L62.5 18.2L62.5 28.7L73.0 28.7L73.0 35.7L62.5 35.7L62.5 46.2L55.5 46.2L55.5 35.7L45.0 35.7L45.0 28.7L55.5 28.7Z",
  "M93.0 0.0L121.0 0.0L121.0 70.9Q121.0 71.3 121.4 71.3L177.2 71.3Q179.0 71.3 179.0 73.2L179.0 100.0L97.2 100.0Q93.0 100.0 93.0 95.8Z",
  "M128.0 0.0L156.0 0.0L156.0 35.3Q156.0 36.0 156.7 36.0L185.3 36.0Q186.0 36.0 186.0 35.3L186.0 0.0L214.0 0.0L214.0 100.0L186.0 100.0L186.0 64.8Q186.0 64.3 185.6 64.3L131.9 64.3Q128.0 64.3 128.0 60.4Z",
  "M221.0 0.0L249.0 0.0L249.0 63.5Q249.0 64.3 249.8 64.3L284.2 64.3Q285.0 64.3 285.0 63.5L285.0 0.0L313.0 0.0L313.0 95.8Q313.0 100.0 308.8 100.0L225.2 100.0Q221.0 100.0 221.0 95.8Z",
  "M320.0 3.4Q320.0 0.0 323.4 0.0L410.0 0.0Q412.0 0.0 412.0 2.0L412.0 26.7Q412.0 28.7 410.0 28.7L352.5 28.7Q352.0 28.7 352.0 29.2L352.0 35.2Q352.0 35.7 352.5 35.7L408.9 35.7Q412.0 35.7 412.0 38.7L412.0 96.1Q412.0 100.0 408.1 100.0L322.0 100.0Q320.0 100.0 320.0 98.0L320.0 73.3Q320.0 71.3 322.0 71.3L379.5 71.3Q380.0 71.3 380.0 70.8L380.0 64.8Q380.0 64.3 379.5 64.3L323.1 64.3Q320.0 64.3 320.0 61.3Z"];
let WORT_P = null;
function drawWortmarke(g, x, y, h, col, teile){
  if(!WORT_P) WORT_P = WORT.map(d=>new Path2D(d));
  g.save(); g.translate(x, y); g.scale(h/100, h/100); g.transform(1.22, 0, -0.244, 1, 24.4, 0); g.fillStyle = col;
  WORT_P.forEach((p, i)=>{ const [dx, a] = teile ? teile(i) : [0, 1]; if(a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(dx, 0); g.fill(p, "evenodd"); g.restore(); });
  g.restore();
}
/* Plus aus dem Logo (bild/logo.svg), schräg, als Vektor: s = Höhe */
let PLUS_P = null;
function drawLogo(g, x, y, s, col){
  if(!PLUS_P) PLUS_P = new Path2D("M17.08 0L25.62 0L23.06 10.5L35.87 10.5L34.16 17.5L21.35 17.5L18.79 28L10.25 28L12.81 17.5L0 17.5L1.71 10.5L14.52 10.5Z");
  g.save(); g.translate(x, y); g.scale(s/28, s/28); g.fillStyle = col; g.fill(PLUS_P); g.restore();
}
/* Absender oben bzw. unten: bei PLYUS der echte Schriftzug in Weiß, sonst Plus und eigener Name. h = Höhe, gibt die Breite zurück */
function drawAbsender(g, text, x, y, h, col){
  if(/^\s*plyus\s*$/i.test(text)){ drawWortmarke(g, x, y, h, col); return WORT_W*h/100*1.22; }
  drawLogo(g, x, y, h, col); g.fillStyle = col; g.font = `${h*0.9}px "Plyus Sans Display", Arial, sans-serif`; g.textBaseline = "middle";
  g.fillText(text.toUpperCase(), x + h*1.6, y + h/2); return h*1.6 + g.measureText(text.toUpperCase()).width;
}
const QUAL = {2:1920, 3:2880, 4:3840};
function exportLayout(ratio, q, layout){
  const TW = QUAL[q] || 2880, TH = Math.round(TW/ratio), u = TW/1000, p = Math.round(12*u);
  if(layout==="overlay") return {TW, TH, u, p:0, overlay:true, portrait: ratio < 1.2, map:{x:0, y:0, w:TW, h:TH}};
  if(ratio >= 1.2){
    const sw = Math.round(300*u);
    return {TW, TH, u, p, portrait:false, map:{x:p, y:p, w:TW-3*p-sw, h:TH-2*p}, side:{x:TW-p-sw, y:p, w:sw, h:TH-2*p}};
  }
  const ph = Math.round(TH*0.3);
  return {TW, TH, u, p, portrait:true, map:{x:p, y:p, w:TW-2*p, h:TH-3*p-ph}, side:{x:p, y:TH-p-ph, w:TW-2*p, h:ph}};
}
function loadImg(src){ return new Promise((res,rej)=>{ const i = new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=src; }); }
const svgImgCache = {};
function symbolImg(el, size){
  const r = symbolSVG(el, size);
  let svg = r.svg; if(!/xmlns=/.test(svg)) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  const key = svg;
  if(!svgImgCache[key]) svgImgCache[key] = loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)).then(img=>({img, r}), ()=>null);
  return svgImgCache[key];
}
function niceScale(maxMeters){
  const p = Math.pow(10, Math.floor(Math.log10(maxMeters)));
  for(const f of [5,2,1]) if(f*p <= maxMeters) return f*p;
  return p;
}
function attributionFor(map, center, zoom){
  if((map.isFree && map.isFree()) || map.currentBase()==="karte" || map.currentBase()==="topo") return "Karte: © OpenFreeMap, © OpenStreetMap-Mitwirkende";
  if(map.currentBase && map.currentBase()==="hoehe") return "Karte: © OpenTopoMap (CC-BY-SA), © OpenStreetMap-Mitwirkende";
  let a = "Karte: © MapTiler, © OpenStreetMap-Mitwirkende";
  const [w,s,e,n] = ESRI_BOUNDS;
  if(STYLES[map.currentBase()] && STYLES[map.currentBase()].theme==="sat" && !esriOff && zoom >= 7 && center[0]>w && center[0]<e && center[1]>s && center[1]<n)
    a += ". Satellit: Powered by Esri (Esri, Maxar, Earthstar Geographics)";
  return a;
}
function offMap(opts){
  const holder = document.createElement("div");
  holder.style.cssText = `position:fixed;left:-${opts.w*2+200}px;top:0;width:${opts.w}px;height:${opts.h}px;pointer-events:none;opacity:0`;
  document.body.appendChild(holder);
  const m = new maplibregl.Map(Object.assign({container:holder, interactive:false, attributionControl:false, pixelRatio:2, fadeDuration:0,
    preserveDrawingBuffer:true, canvasContextAttributes:{preserveDrawingBuffer:true}}, opts.map));
  m.on("error", ()=>{});
  m.on("styleimagemissing", e=>addImportIcon(m, e.id));
  const ready = new Promise(res=>{
    const t = setTimeout(res, 45000);
    m.once("load", ()=>{ opts.onLoad && opts.onLoad(m); m.once("idle", ()=>{ clearTimeout(t); res(); }); });
  });
  return {m, ready, done(){ try{ m.remove(); }catch(e){} holder.remove(); }};
}
function wrapText(g, text, maxW, maxLines){
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = "";
  for(const w of words){
    const t = cur ? cur+" "+w : w;
    if(g.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if(cur) lines.push(cur);
  if(maxLines && lines.length > maxLines){ lines.length = maxLines; lines[maxLines-1] += " …"; }
  return lines;
}
/* Legende auf Englisch: feste Wörter und Teile der Symbolbeschreibung (eigene Namen bleiben, wie sie sind) */
const EN = {"Ukrainisch kontrolliert":"Ukrainian-held", "Russisch kontrolliert":"Russian-held", "Neu russisch kontrolliert":"New Russian gains",
  "Neu ukrainisch kontrolliert":"New Ukrainian gains", "Großverbände":"Formations", "Verbände":"Units",
  "Stützpunkte":"Bases", "Linie":"Line", "Bewegung":"Movement", "Gebiet":"Area", "Ukraine":"Ukraine", "Russland":"Russia", "Neutral":"Neutral", "Unbekannt":"Unknown",
  "Infanterie":"Infantry", "Mechanisierte Infanterie":"Mechanized infantry", "Motorisierte Infanterie":"Motorized infantry", "Panzer":"Armor", "Artillerie":"Artillery",
  "Raketenartillerie":"Rocket artillery", "Luftverteidigung":"Air defense", "Aufklärung":"Reconnaissance", "Pioniere":"Engineers", "Drohnen (UAV)":"Drones (UAV)",
  "Marineinfanterie":"Marines", "Versorgung":"Supply", "Sanität":"Medical", "Fernmelder":"Signals", "Zug":"Platoon", "Kompanie":"Company", "Bataillon":"Battalion",
  "Regiment":"Regiment", "Brigade":"Brigade", "Division":"Division", "Korps":"Corps", "Armee":"Army", "Stab":"HQ", "vermutet/geplant":"suspected", "vermutet":"suspected",
  "Drohne":"Drone", "Hubschrauber":"Helicopter", "Flugzeug":"Aircraft", "Rakete":"Missile", "Flugabwehr":"Air defense", "Treffer":"Strike", "Schiff":"Ship", "Fahrzeug":"Vehicle", "Stellung":"Position"};
const aufEnglisch = t=>EN[t] || String(t).split(" · ").map(x=>EN[x] || x).join(" · ");
function legendItems(shown){
  const items = [], seen = new Set();
  for(const el of shown){
    let it;
    if(el.typ==="symbol") it = {kind:"symbol", el, label: el.name || describe(el), eigen: !!el.name};
    else it = {kind: el.typ, color: el.farbe||"#ffffff", dash: el.stil==="gestrichelt", label: el.name || {linie:"Linie", pfeil:"Bewegung", flaeche:"Gebiet"}[el.typ], eigen: !!el.name};
    const key = it.kind + "|" + (it.kind==="symbol" ? sidcOf(el) : it.color + it.dash) + "|" + it.label;
    if(seen.has(key)) continue; seen.add(key); items.push(it);
  }
  const order = {flaeche:0, linie:1, pfeil:2, symbol:3};
  return items.sort((a,b)=>order[a.kind]-order[b.kind]);
}
async function drawLegendRow(g, it, x, y, u, maxW){
  const sw = 26*u, cy = y + 11*u;
  /* Flächen wie auf der Karte: Füllung durchscheinend auf dunklem Grund, Rand durchgezogen (geräumt: gestrichelt) */
  if(it.kind==="flaeche"){ const bx = x, by = cy-8*u, bw = sw, bh = 16*u, rr = 3*u;
    g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, rr); g.fillStyle = "#2a2d30"; g.fill();
    g.globalAlpha = it.alpha == null ? .35 : it.alpha; g.fillStyle = it.color; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = it.line || it.color; g.lineWidth = 2*u; if(it.dash) g.setLineDash([4*u,3*u]); g.stroke(); g.restore(); }
  else if(it.kind==="pfeil"){
    g.beginPath(); g.moveTo(x, cy+1*u); g.lineTo(x+4*u, cy+3.5*u); g.lineTo(x, cy+6*u); g.lineTo(x+16*u, cy+4*u); g.lineTo(x+16*u, cy+7*u); g.lineTo(x+sw, cy); g.lineTo(x+16*u, cy-7*u); g.lineTo(x+16*u, cy-4*u); g.closePath();
    g.fillStyle = it.color; g.globalAlpha = it.dash ? .3 : .6; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = it.color; g.lineWidth = 1.5*u; if(it.dash) g.setLineDash([4*u,3*u]); g.lineJoin = "miter"; g.stroke(); g.setLineDash([]);
  }
  else if(it.kind==="linie"){
    g.strokeStyle = it.color; g.lineWidth = 3*u; if(it.dash) g.setLineDash([6*u,4*u]);
    g.beginPath(); g.moveTo(x, cy); g.lineTo(x + sw - (it.kind==="pfeil"?7*u:0), cy); g.stroke(); g.setLineDash([]);
    if(it.kind==="pfeil"){ g.fillStyle = it.color; g.beginPath(); g.moveTo(x+sw, cy); g.lineTo(x+sw-9*u, cy-6*u); g.lineTo(x+sw-9*u, cy+6*u); g.closePath(); g.fill(); }
  } else {
    const s = await symbolImg(it.el, 22);
    if(s){ const sc = Math.min(sw/s.r.w, 20*u/s.r.h); g.drawImage(s.img, x + (sw - s.r.w*sc)/2, cy - s.r.h*sc/2, s.r.w*sc, s.r.h*sc); }
  }
  g.fillStyle = "#e6e8eb"; g.font = `500 ${12*u}px "Plyus Sans", Arial, sans-serif`; g.textBaseline = "middle";
  let t = it.label; while(g.measureText(t).width > maxW - sw - 12*u && t.length > 4) t = t.slice(0,-2);
  if(t !== it.label) t = t.replace(/\s*$/,"") + "…";
  g.fillText(t, x + sw + 12*u, cy);
}

/* ===== Wochenvideo: Frontänderungen eines Zeitraums Tag für Tag als Video ===== */
const VIDEO_SIZES = {"16:9":[1920,1080], "1:1":[1080,1080], "9:16":[1080,1920]};
function videoMime(){
  if(!window.MediaRecorder) return null;
  for(const t of ["video/mp4;codecs=avc1.42E01E","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"]) if(MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
function weekChanges(von, bis, d){ return gewinne(d).filter(f=>{ const x = f.properties.datum||""; return x >= von && x <= bis; })
  .sort((a,b)=>(a.properties.datum||"").localeCompare(b.properties.datum||"")); }
/* Teilstück einer Linie (für wachsende Pfeile), Länge in "lng·cos(lat), lat" gemessen */
function cutLine(coords, f, planar){
  const lat0 = coords.reduce((a,c)=>a+c[1],0)/coords.length, k = planar ? 1 : (Math.cos(lat0*Math.PI/180)||1);
  const d = [0]; for(let i=1;i<coords.length;i++) d.push(d[i-1] + Math.hypot((coords[i][0]-coords[i-1][0])*k, coords[i][1]-coords[i-1][1]));
  const target = d[d.length-1]*f, out = [coords[0]];
  for(let i=1;i<coords.length;i++){
    if(d[i] < target){ out.push(coords[i]); continue; }
    const t = (target - d[i-1])/((d[i]-d[i-1])||1e-12); out.push([coords[i-1][0] + (coords[i][0]-coords[i-1][0])*t, coords[i-1][1] + (coords[i][1]-coords[i-1][1])*t]); break;
  }
  return out;
}
/* Video-Kodierung: Bild für Bild mit WebCodecs (exakt, ruckelfrei, schneller als Echtzeit), sonst Echtzeit-Aufnahme */
const MUX_URL = "https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.1/build/mp4-muxer.min.js";
function loadScript(src){ return new Promise((res, rej)=>{ const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
/* Software-Kodierung zuerst: manche Grafiktreiber bleiben beim Abschließen hängen */
async function avcCodec(W, H){
  if(!window.VideoEncoder || !window.VideoFrame) return null;
  for(const hw of ["prefer-software", "no-preference"])
    for(const codec of ["avc1.640028","avc1.4d0028","avc1.640032","avc1.42002a"]){
      try{ const s = await VideoEncoder.isConfigSupported({codec, width:W, height:H, bitrate:10e6, framerate:30, hardwareAcceleration:hw}); if(s && s.supported) return {codec, hw}; }catch(e){}
    }
  return null;
}
const withTimeout = (p, ms)=>Promise.race([p.then(()=>true), new Promise(r=>setTimeout(()=>r(false), ms))]);
function canVideo(){ return !!(window.VideoEncoder && window.VideoFrame); }
/* Bild für Bild kodieren und als MP4 verpacken. draw(t) zeichnet das Bild zur Zeit t (Sekunden) auf cv;
   der Fortschritt läuft von ab bis 1. */
async function encodeMp4({W, H, FPS, seconds, codec, cv, draw, say, ab = 0, ton = null}){
  const N = Math.ceil(seconds*FPS);
  /* Tonspur (falls vorhanden): AAC, sonst Opus, sonst ohne Ton */
  let acfg = null;
  if(ton && window.AudioEncoder) for(const [mc, c] of [["aac", "mp4a.40.2"], ["opus", "opus"]]){
    const cfg = {codec:c, sampleRate:ton.sampleRate, numberOfChannels:ton.numberOfChannels, bitrate:160000};
    try{ if((await AudioEncoder.isConfigSupported(cfg)).supported){ acfg = {mc, cfg}; break; } }catch(e){} }
  /* Ton zuerst komplett kodieren; klappt das nicht, wird das Video eben ohne Ton gespeichert */
  let tonTeile = null;
  if(acfg) try{ const teile = []; let afail = null;
    const ae = new AudioEncoder({output:(c, m)=>teile.push([c, m]), error:e=>{ afail = e; }}); ae.configure(acfg.cfg);
    const n = ton.length, kn = ton.numberOfChannels, step = 4800;
    for(let i=0;i<n;i+=step){ const len = Math.min(step, n - i), buf = new Float32Array(len*kn);
      for(let c=0;c<kn;c++) buf.set(ton.getChannelData(c).subarray(i, i + len), c*len);
      const ad = new AudioData({format:"f32-planar", sampleRate:ton.sampleRate, numberOfFrames:len, numberOfChannels:kn, timestamp:Math.round(i*1e6/ton.sampleRate), data:buf}); ae.encode(ad); ad.close(); }
    await withTimeout(ae.flush(), 20000); try{ ae.close(); }catch(e){}
    if(!afail && teile.length) tonTeile = teile; }catch(e){ console.warn("Ton:", e); }
  const muxer = new Mp4Muxer.Muxer({target: new Mp4Muxer.ArrayBufferTarget(), video:{codec:"avc", width:W, height:H, frameRate:FPS},
    audio: tonTeile ? {codec:acfg.mc, numberOfChannels:ton.numberOfChannels, sampleRate:ton.sampleRate} : undefined, fastStart:"in-memory"});
  if(tonTeile) tonTeile.forEach(([c, m])=>muxer.addAudioChunk(c, m));
  let fail = null, got = 0, lastOut = performance.now();
  const enc = new VideoEncoder({output:(chunk, meta)=>{ muxer.addVideoChunk(chunk, meta); got++; lastOut = performance.now(); }, error:e=>{ fail = e; }});
  enc.configure({codec: codec.codec, hardwareAcceleration: codec.hw, width:W, height:H, bitrate: 16e6, framerate:FPS});
  for(let i=0;i<N;i++){
    if(fail) throw fail;
    await draw(i/FPS);
    const vf = new VideoFrame(cv, {timestamp: Math.round(i*1e6/FPS), duration: Math.round(1e6/FPS)});
    enc.encode(vf, {keyFrame: i % (FPS*2) === 0}); vf.close(); lastOut = Math.max(lastOut, performance.now() - 25000);
    while(enc.encodeQueueSize > 6){ if(fail) throw fail; if(performance.now() - lastOut > 30000) throw Object.assign(new Error("Encoder hängt"), {code:"stuck"}); await new Promise(r=>setTimeout(r, 4)); }
    if(i % 3 === 0){ say(ab + (1 - ab)*i/N, `Bild ${i+1} von ${N}`); await new Promise(r=>setTimeout(r, 0)); }
  }
  say(1, "Wird gespeichert …");
  const flushed = await withTimeout(enc.flush(), 20000);
  try{ enc.close(); }catch(e){}
  if(fail) throw fail;
  if(!flushed && got < N*0.95) throw Object.assign(new Error("Encoder hängt"), {code:"stuck"});
  muxer.finalize();
  return new Blob([muxer.target.buffer], {type:"video/mp4"});
}
/* Geräusche für Videos, mit der Web-Audio-Schnittstelle erzeugt (keine fremden Tondateien).
   plan(k) bekommt Bausteine, die jeweils zu einer Zeit in Sekunden einsetzen. */
async function klang(dauer, plan){
  const SR = 48000, ctx = new OfflineAudioContext(2, Math.ceil(dauer*SR), SR);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  const out = ctx.createGain(); out.gain.value = .85; out.connect(comp);
  const rb = ctx.createBuffer(1, SR*2, SR), rd = rb.getChannelData(0); for(let i=0;i<rd.length;i++) rd[i] = Math.random()*2 - 1;
  const huelle = (t0, a, peak, d)=>{ const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); g.connect(out); return g; };
  const rauschen = (t0, d)=>{ const q = ctx.createBufferSource(); q.buffer = rb; q.loop = true; q.start(t0); q.stop(t0 + d + 0.05); return q; };
  const ton = (typ, f0, f1, t0, d)=>{ const o = ctx.createOscillator(); o.type = typ; o.frequency.setValueAtTime(f0, t0); if(f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + d); o.start(t0); o.stop(t0 + d + 0.05); return o; };
  const filter = (typ, f0, f1, t0, d, q = 1)=>{ const b = ctx.createBiquadFilter(); b.type = typ; b.Q.value = q; b.frequency.setValueAtTime(f0, t0); if(f1 !== f0) b.frequency.exponentialRampToValueAtTime(f1, t0 + d); return b; };
  const k = {
    /* tiefes Brummen als Untergrund */
    brummen(t0, d, vol){ const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 1.2); g.gain.setValueAtTime(vol, t0 + d - 1.2); g.gain.linearRampToValueAtTime(0.0001, t0 + d); g.connect(out);
      const lp = filter("lowpass", 170, 170, t0, d); lp.connect(g); [55, 55.7, 82.4].forEach(f=>ton("sawtooth", f, f, t0, d).connect(lp)); },
    /* Luftzug: gefiltertes Rauschen, Tonhöhe wandert */
    zug(t0, d, f0, f1, vol){ const g = huelle(t0, d*0.7, vol, d), bp = filter("bandpass", f0, f1, t0, d, 0.9); bp.connect(g); rauschen(t0, d).connect(bp); },
    piep(t0, f, vol){ const g = huelle(t0, 0.005, vol, 0.09); ton("sine", f, f, t0, 0.1).connect(g); },
    klick(t0, vol){ const g = huelle(t0, 0.002, vol, 0.035), hp = filter("highpass", 2500, 2500, t0, 0.04); hp.connect(g); rauschen(t0, 0.04).connect(hp); },
    /* dumpfer Einschlag */
    schlag(t0, vol){ const g = huelle(t0, 0.01, vol, 1.4); ton("sine", 78, 34, t0, 0.9).connect(g);
      const g2 = huelle(t0, 0.005, vol*0.5, 0.4), lp = filter("lowpass", 900, 200, t0, 0.4); lp.connect(g2); rauschen(t0, 0.4).connect(lp); },
    /* ansteigender Ton */
    steigen(t0, d, vol){ const g = huelle(t0, d*0.9, vol, d + 0.15), lp = filter("lowpass", 300, 2200, t0, d, 2); lp.connect(g); ton("sawtooth", 110, 220, t0, d).connect(lp); ton("sawtooth", 110.8, 221, t0, d).connect(lp); },
    /* heller Glockenton */
    klingen(t0, f, vol){ const g = huelle(t0, 0.004, vol, 1.6); ton("triangle", f, f, t0, 1.6).connect(g); const g2 = huelle(t0, 0.004, vol*0.4, 1.1); ton("sine", f*2.01, f*2.01, t0, 1.1).connect(g2); }
  };
  plan(k);
  return ctx.startRendering();
}
/* Web-Mercator in Pixeln (wie MapLibre, 512er Kacheln) */
function merc(lng, lat, z){ const s = 512*Math.pow(2, z), sl = Math.sin(lat*Math.PI/180);
  return [(lng + 180)/360*s, (0.5 - Math.log((1+sl)/(1-sl))/(4*Math.PI))*s]; }
function waitIdle(m){ return new Promise(res=>{ let done = false; const fin = ()=>{ if(!done){ done = true; res(); } };
  m.once("idle", fin); setTimeout(fin, 20000); }); }

function unmerc(x, y, z){ const s = 512*Math.pow(2, z); return [x/s*360 - 180, Math.atan(Math.sinh(Math.PI*(1 - 2*y/s)))*180/Math.PI]; }
async function exportWeekVideo(map, o){
  /* entweder die Änderungen eines Updates (cids) oder alle in einem Zeitraum */
  const nur = o.cids && new Set(o.cids);
  const list = nur ? gewinne().filter(f=>nur.has(f.properties.cid)).sort((a,b)=>(a.properties.datum||"").localeCompare(b.properties.datum||"")) : weekChanges(o.von, o.bis);
  if(!list.length) throw Object.assign(new Error("leer"), {code:"empty"});
  const [W,H] = VIDEO_SIZES["16:9"], portrait = false, u = Math.min(W,H)/1080, FPS = 30;
  const codec = await avcCodec(W, H);
  if(codec && !window.Mp4Muxer){ try{ await loadScript(MUX_URL); }catch(e){} }
  const exact = !!(codec && window.Mp4Muxer);
  if(!exact && !o.frames) throw Object.assign(new Error("kein Video"), {code:"nomedia"});
  const say = (p, msg)=>o.onProgress && o.onProgress(p, msg);
  const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v)), sine = x=>-(Math.cos(Math.PI*x)-1)/2, smooth = x=>x*x*(3-2*x);
  const COL = {ru:[216,52,74], ua:[47,127,224], grau:[214,214,214]}, SEITE_K = {ru:"Russland", ua:"Ukraine", grau:"Grauzone"};
  const nf = new Intl.NumberFormat("de-DE",{minimumFractionDigits:1, maximumFractionDigits:1});
  const F_D = `"Plyus Sans Display", "Archivo", Arial, sans-serif`, F_M = `"IBM Plex Mono", Menlo, monospace`, F_T = `"Archivo", Arial, sans-serif`;
  const rgba = (c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const hexRgb = h=>{ const v = parseInt(String(h).slice(1),16); return [v>>16&255, v>>8&255, v&255]; };

  /* ---------- 1. Eine echte Karte, die für jedes Bild neu gerendert wird (scharf in jeder Entfernung, schräge Kamera möglich) ---------- */
  const cw = W/2, ch = H/2, PANEL = 540*u/2;        /* CSS-Pixel; rechts bleibt Platz für die Einblendungen */
  let bb = [180,90,-180,-90]; list.forEach(f=>{ const b = changeBounds(f); bb = [Math.min(bb[0],b[0][0]),Math.min(bb[1],b[0][1]),Math.max(bb[2],b[1][0]),Math.max(bb[3],b[1][1])]; });
  const ext = Math.max(bb[2]-bb[0], (bb[3]-bb[1])*1.5, 0.45), cxL = (bb[0]+bb[2])/2, cyL = (bb[1]+bb[3])/2;
  const wb = [[cxL - ext*0.7, cyL - ext*0.4],[cxL + ext*0.7, cyL + ext*0.4]];
  const IW = Math.round(320*u), IH = Math.round(IW*0.64);
  say(0, "Karte wird geladen …");
  const hide = ["imp-change-fill","imp-change-line","imp-change-dash","imp-change-label","lage-sel","chg-sel-fill","chg-sel-line","front-edge","front-edge2","wz-fill","wz-case","wz-line","wz-prev","wz-pt","lage-arrow-casing","lage-arrow-fill","lage-arrow-line","lage-arrow-dash"];
  /* Gebietsflächen werden für den Zustand vor einer Änderung über die Deckkraft aus- und eingeblendet:
     Ein Umschalten der Sichtbarkeit würde jedes Mal die ganze Datenquelle neu zerlegen lassen und das Video sehr langsam machen. */
  const AREAS = {"imp-fill":"fill-opacity", "imp-line":"line-opacity"}, areaOrig = {};
  const off = offMap({w:cw, h:ch, map:{style:map.getStyle(), bounds:wb, fitBoundsOptions:{padding:{top:90*u, bottom:60*u, left:40*u, right:PANEL + 20*u}, maxZoom:11.5}, maxPitch:70, maxTileCacheSize:4000},
    onLoad: m=>{ hide.forEach(l=>{ try{ if(m.getLayer(l)) m.setLayoutProperty(l,"visibility","none"); }catch(e){} });
      Object.entries(AREAS).forEach(([l, p])=>{ try{ if(m.getLayer(l)){ areaOrig[l] = m.getPaintProperty(l, p); m.setPaintProperty(l, p + "-transition", {duration:0, delay:0}); } }catch(e){} });
      /* ruhiges Bild: nur Orts- und Gewässernamen, keine Straßen- oder POI-Beschriftung; keine Überblendung beim Kachelwechsel */
      try{ m.getStyle().layers.forEach(l=>{
        if(l.type==="raster"){ try{ m.setPaintProperty(l.id, "raster-fade-duration", 0); }catch(e){} }
        if(l.type==="symbol" && l.source!=="imp" && l.source!=="lage" && !/^(imp|lage)/.test(l.id)){ const s = (l["source-layer"]||"") + " " + l.id;
          if(!/place|country|state|city|town|water|capital|continent/i.test(s)){ try{ m.setLayoutProperty(l.id, "visibility", "none"); }catch(e){} } } }); }catch(e){} }});
  const ins = offMap({w:Math.round(IW/2), h:Math.round(IH/2), map:{style:darkStyle(), bounds:[[22.1,44.3],[40.2,52.4]], fitBoundsOptions:{padding:6}},
    onLoad: m=>{
      if(!importData) return;
      const isRed = c=>{ const v = parseInt(String(c||"").slice(1),16); if(isNaN(v)) return false; return (v>>16&255) > (v&255) + 40; };
      const feats = importData.features.filter(f=>f.geometry && f.geometry.type==="Polygon" && ((f.properties.ebene==="russian-terr" && f.properties.art==="flaeche" && isRed(f.properties.fuellung)) || (f.properties.art==="aenderung" && f.properties.richtung==="ru")));
      try{ m.addSource("ru", {type:"geojson", data:{type:"FeatureCollection", features:feats}});
        m.addLayer({id:"ru-fill", type:"fill", source:"ru", paint:{"fill-color":"#e5383b","fill-opacity":0.45}});
        m.addLayer({id:"ru-line", type:"line", source:"ru", paint:{"line-color":"#ff5a5c","line-width":1}}); }catch(e){}
    }});
  const m = off.m;
  /* ein Bild rendern lassen und warten, bis alle Kacheln da sind und nichts mehr nachlädt */
  const settle = (max = 20000)=>new Promise(res=>{ let done = false; const fin = ()=>{ if(!done){ done = true; res(); } };
    m.once("idle", fin); try{ m.triggerRepaint(); }catch(e){} setTimeout(fin, max); });
  let areasOn = true;
  const setAreas = on=>{ if(on === areasOn) return; areasOn = on; Object.entries(AREAS).forEach(([l, p])=>{ try{ if(l in areaOrig) m.setPaintProperty(l, p, on ? areaOrig[l] : 0); }catch(e){} }); };
  let done = false; const cleanup = ()=>{ if(!done){ done = true; off.done(); } };
  try{
  await Promise.all([off.ready, ins.ready]);
  await settle();
  const wideCam = {c:[m.getCenter().lng, m.getCenter().lat], z:m.getZoom(), pitch:0, bearing:0};
  const gcLL = m.unproject([cw/2, ch/2]), geo = {Z: wideCam.z, lng: gcLL.lng, lat: gcLL.lat};
  const attrib = attributionFor(map, wideCam.c, wideCam.z + 3);
  /* Übersichtskarte */
  const ib = document.createElement("canvas"); ib.width = IW; ib.height = IH; ib.getContext("2d").drawImage(ins.m.getCanvas(), 0, 0, IW, IH);
  const iz = ins.m.getZoom(), inw = ins.m.unproject([0,0]), iO = merc(inw.lng, inw.lat, iz), iS = IW/Math.round(IW/2);
  const toInset = ll=>{ const p = merc(ll[0], ll[1], iz); return [(p[0]-iO[0])*iS, (p[1]-iO[1])*iS]; };
  ins.done();
  /* Änderungen und Pfeile (in Längen-/Breitengrad; pro Bild neu auf den Bildschirm projiziert) */
  const P0 = ll=>{ const q = m.project(ll); return [q.x*2, q.y*2]; };
  const items = list.map(f=>{ const g = f.geometry, polys = g.type==="Polygon" ? [g.coordinates] : g.coordinates;
    const pts = polys.flatMap(p=>p[0]), c = [pts.reduce((s,q)=>s+q[0],0)/pts.length, pts.reduce((s,q)=>s+q[1],0)/pts.length];
    return {f, p:f.properties, polys, c, s0: P0(c), km2: changeArea(f), bounds: changeBounds(f)}; });
  const ZR = 12, arrows = [];
  (o.elements||[]).filter(el=>el.typ==="pfeil" && el.koordinaten && el.koordinaten.length>1).forEach(el=>{
    const full = arrow(el.koordinaten); if(!full.body) return;
    const axis = full.axis.map(c=>merc(c[0], c[1], ZR)), fw = arrow(axis, null, true); if(!fw.body) return;
    const tipLL = el.koordinaten[el.koordinaten.length-1], headLL = cutLine(full.axis, 0.72);
    arrows.push({axis, L: fw.L, tipLL, s0: P0(tipLL), headLL: headLL[headLL.length-1], col: farbe(el.farbe), dash: el.stil==="gestrichelt"}); });
  /* Gebiete: nahe Änderungen zusammenfassen, Reihenfolge entlang der Front */
  let clusters = []; const near = W*0.04;
  for(const it of items.slice().sort((a,b)=>a.s0[0] - b.s0[0])){
    const c = clusters.find(c=>c.items.length < 4 && Math.hypot(c.sx - it.s0[0], c.sy - it.s0[1]) < near);
    if(c){ c.items.push(it); c.sx = c.items.reduce((s,x)=>s+x.s0[0],0)/c.items.length; c.sy = c.items.reduce((s,x)=>s+x.s0[1],0)/c.items.length; }
    else clusters.push({items:[it], sx: it.s0[0], sy: it.s0[1]}); }
  { const rest = clusters.slice().sort((a,b)=>a.sx - b.sx), path = [rest.shift()];
    while(rest.length){ const l = path[path.length-1]; rest.sort((a,b)=>Math.hypot(a.sx-l.sx,a.sy-l.sy) - Math.hypot(b.sx-l.sx,b.sy-l.sy)); path.push(rest.shift()); }
    clusters = path; }
  arrows.forEach(a=>{ let best = null, bd = Infinity; clusters.forEach(c=>c.items.forEach(it=>{ const d = Math.hypot(a.s0[0]-it.s0[0], a.s0[1]-it.s0[1]); if(d < bd){ bd = d; best = c; } }));
    if(best && bd < W*0.2){ a.cl = best; (best.arrows = best.arrows || []).push(a); } });
  /* Kamera je Gebiet: nah heran, schräg von vorn */
  const PITCH = 50, BEAR = -14;
  clusters.forEach(c=>{ let b = [180,90,-180,-90]; const add = (x,y)=>{ b = [Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)]; };
    c.items.forEach(it=>{ add(it.bounds[0][0], it.bounds[0][1]); add(it.bounds[1][0], it.bounds[1][1]); });
    (c.arrows||[]).forEach(a=>{ add(a.tipLL[0], a.tipLL[1]); add(a.headLL[0], a.headLL[1]); });
    const span = Math.max(b[2]-b[0], (b[3]-b[1])*1.4); if(span < 0.03){ const d = (0.03 - span)/2; b = [b[0]-d, b[1]-d, b[2]+d, b[3]+d]; }
    let cam = null; try{ cam = m.cameraForBounds([[b[0],b[1]],[b[2],b[3]]], {padding:{top:ch*0.24, bottom:ch*0.2, left:cw*0.13, right:PANEL + cw*0.1}, maxZoom:15.5}); }catch(e){}
    const cc = cam && cam.center ? (cam.center.lng != null ? [cam.center.lng, cam.center.lat] : cam.center) : [(b[0]+b[2])/2, (b[1]+b[3])/2];
    c.cam = {c: cc, z: cam && cam.zoom != null ? cam.zoom + 0.1 : wideCam.z + 2, pitch: PITCH, bearing: BEAR}; });

  /* ---------- 2. Ablauf (Zeit ab Beginn des Kartenteils) ---------- */
  const day0 = new Date(o.von + "T12:00:00"), day1 = new Date(o.bis + "T12:00:00");
  const rangeTxt = day0.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}) + "–" + day1.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric"});
  const FLY = 5.2, INTRO = 1.6, OUTRO = 4.5, AR = 2.4, REV = 1.6;
  const endCam = {c: wideCam.c, z: wideCam.z + 0.35, pitch: 38, bearing: -8};
  const segs = []; let t = 0, prev = wideCam;
  segs.push({t0:0, t1:INTRO, hold:wideCam, dz:0.04, db:0}); t = INTRO;
  arrows.filter(a=>!a.cl).forEach((a,i)=>a.ta = 0.6 + i*0.5);
  clusters.forEach(c=>{
    segs.push({t0:t, t1:t+FLY, from:prev, to:c.cam, fromDrift: prev === wideCam ? {dz:0.04, db:0} : {dz:0.16, db:5}}); t += FLY;
    let at = t + 0.4;
    (c.arrows||[]).forEach((a,i)=>a.ta = at + i*0.4);
    if(c.arrows && c.arrows.length) at += AR + (c.arrows.length-1)*0.4 + 0.3;
    c.items.forEach((it,i)=>it.ta = at + i*0.8);
    const hold = (at - t) + (c.items.length-1)*0.8 + REV + 2.8;
    segs.push({t0:t, t1:t+hold, hold:c.cam, dz:0.16, db:5}); t += hold; prev = c.cam;
  });
  segs.push({t0:t, t1:t+FLY, from:prev, to:endCam, fromDrift:{dz:0.16, db:5}}); t += FLY;
  const END = t; segs.push({t0:t, t1:t+OUTRO, hold:endCam, dz:0.05, db:3}); t += OUTRO;
  const TOTAL = t;
  /* Kameraflug nach van Wijk & Nibbe (wie flyTo): weite Wege erst etwas hoch, dann wieder herunter */
  const RHO = 1.2;
  function fly(a, b, p){
    const A = merc(a.c[0], a.c[1], 0), B = merc(b.c[0], b.c[1], 0), w0 = cw/Math.pow(2, a.z), w1 = cw/Math.pow(2, b.z), u1 = Math.hypot(B[0]-A[0], B[1]-A[1]), r2 = RHO*RHO;
    let S, wAt, uAt;
    if(u1 < 1e-9){ const kk = w1 < w0 ? -1 : 1; S = Math.abs(Math.log(w1/w0))/RHO; wAt = s=>w0*Math.exp(kk*RHO*s); uAt = ()=>0; }
    else { const bq = i=>{ const n = w1*w1 - w0*w0 + (i ? -1 : 1)*r2*r2*u1*u1, d = 2*(i ? w1 : w0)*r2*u1; return n/d; }, rr = i=>{ const x = bq(i); return Math.log(Math.sqrt(x*x+1) - x); };
      const r0 = rr(0), r1 = rr(1); S = (r1 - r0)/RHO; wAt = s=>w0*Math.cosh(r0)/Math.cosh(RHO*s + r0); uAt = s=>w0*(Math.cosh(r0)*Math.tanh(RHO*s + r0) - Math.sinh(r0))/r2/u1; }
    const e = sine(p), s = S*e, f = uAt(s);
    return {c: unmerc(A[0] + (B[0]-A[0])*f, A[1] + (B[1]-A[1])*f, 0), z: Math.log2(cw/wAt(s)), pitch: a.pitch + (b.pitch-a.pitch)*e, bearing: a.bearing + (b.bearing-a.bearing)*e};
  }
  function cameraAt(tt){
    const s = segs.find(z=>tt < z.t1) || segs[segs.length-1], p = clamp((tt - s.t0)/(s.t1 - s.t0));
    if(s.hold) return {c:s.hold.c, z:s.hold.z + s.dz*sine(p), pitch:s.hold.pitch, bearing:s.hold.bearing + s.db*sine(p)};
    const a = Object.assign({}, s.from, {z: s.from.z + s.fromDrift.dz, bearing: s.from.bearing + s.fromDrift.db});
    return fly(a, s.to, p);
  }

  /* ---------- 3. Zeichnen ---------- */
  try{ await document.fonts.load(`700 40px "Plyus Sans Display"`); await document.fonts.load(`500 20px "IBM Plex Mono"`); await document.fonts.load(`600 20px "Archivo"`); }catch(e){}
  const shade = document.createElement("canvas"); shade.width = W; shade.height = H;
  { const sg = shade.getContext("2d");
    let gr = sg.createLinearGradient(0,0,0,H*0.28); gr.addColorStop(0,"rgba(0,0,0,.82)"); gr.addColorStop(1,"rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0,0,W,H*0.28);
    gr = sg.createLinearGradient(0,H,0,H*0.78); gr.addColorStop(0,"rgba(0,0,0,.85)"); gr.addColorStop(1,"rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0,H*0.5,W,H*0.5);
    gr = sg.createLinearGradient(W,0,W-640*u,0); gr.addColorStop(0,"rgba(0,0,0,.9)"); gr.addColorStop(1,"rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(W-640*u,0,640*u,H);
    gr = sg.createRadialGradient(W/2,H/2,Math.min(W,H)*0.4,W/2,H/2,Math.max(W,H)*0.78); gr.addColorStop(0,"rgba(0,0,0,0)"); gr.addColorStop(1,"rgba(0,0,0,.3)"); sg.fillStyle = gr; sg.fillRect(0,0,W,H); }
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", {alpha:false});
  const bcv = document.createElement("canvas"); bcv.width = W; bcv.height = H; const bg = bcv.getContext("2d", {alpha:false});
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const pill = (txt, x, y, col, a)=>{ g.font = `600 ${17*u}px ${F_M}`; const w = g.measureText(txt).width + 22*u, h = 34*u;
    x = Math.max(16*u, Math.min(W - w - 16*u, x)); y = Math.max(16*u, Math.min(H - h - 16*u, y));
    g.globalAlpha = a; g.fillStyle = "rgba(0,0,0,.9)"; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x, y, 3*u, h);
    g.fillStyle = "#f2f3f5"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(txt, x + 13*u, y + h/2 + 1); g.globalAlpha = 1; };
  function head(a){
    const hx = 56*u, hy = 52*u;
    g.globalAlpha = a; drawLogo(g, hx, hy - 2*u, 28*u, "#ffffff");
    g.fillStyle = "#ffffff"; g.font = `${24*u}px ${F_D}`; g.textBaseline = "top"; g.textAlign = "left"; g.fillText((o.credit || "PLYUS").toUpperCase(), hx + 40*u, hy + 2*u);
    g.font = `${72*u}px ${F_D}`; g.fillText(o.title || "Wochenrückblick", hx, hy + 46*u);
    g.fillStyle = "#a3a8b0"; g.font = `500 ${18*u}px ${F_M}`; g.fillText((rangeTxt + " · Frontänderungen").toUpperCase(), hx, hy + 130*u);
    g.globalAlpha = 1;
  }
  /* Kartenbild für einen Zeitpunkt rendern; liefert die Projektion für die Einblendungen */
  let lastKey = "";
  async function mapFrame(tt){
    const cam = cameraAt(tt), key = [cam.c[0].toFixed(7), cam.c[1].toFixed(7), cam.z.toFixed(5), cam.pitch.toFixed(3), cam.bearing.toFixed(3)].join("|");
    setAreas(true);
    if(key !== lastKey){ m.jumpTo({center:cam.c, zoom:cam.z, pitch:cam.pitch, bearing:cam.bearing}); await settle(8000); lastKey = key; }
    const src = m.getCanvas();
    g.setTransform(1,0,0,1,0,0); g.globalAlpha = 1; g.drawImage(src, 0, 0, W, H);
    /* sichtbar und nicht zu weit weg? (weit entfernte Punkte lassen sich bei schräger Kamera nicht sauber projizieren) */
    const C = merc(cam.c[0], cam.c[1], cam.z), nearCam = ll=>{ const q = merc(ll[0], ll[1], cam.z); return Math.hypot(q[0]-C[0], q[1]-C[1]) < cw*2.2; };
    const P = ll=>{ const q = m.project(ll); return [q.x*2, q.y*2]; };
    const live = items.filter(it=>nearCam(it.c));
    live.forEach(it=>{ const path = new Path2D(); let R = 0; const c = P(it.c);
      it.polys.forEach(poly=>poly.forEach(r=>{ r.forEach((ll,i)=>{ const q = P(ll); R = Math.max(R, Math.hypot(q[0]-c[0], q[1]-c[1])); i ? path.lineTo(q[0],q[1]) : path.moveTo(q[0],q[1]); }); path.closePath(); }));
      it.path = path; it.sc = c; it.R = R; });
    /* Zustand vor der Änderung: Karte ohne Gebietsflächen an der Stelle des neuen Gebiets */
    const pending = live.filter(it=>tt < it.ta + REV && it.p.richtung==="ru");
    if(pending.length){
      setAreas(false); await settle(8000); bg.drawImage(m.getCanvas(), 0, 0, W, H); lastKey = "";
      const clip = new Path2D(); pending.forEach(it=>clip.addPath(it.path));
      g.save(); g.clip(clip, "nonzero"); g.drawImage(bcv, 0, 0); g.restore();
    }
    live.filter(it=>tt < it.ta + REV && it.p.richtung==="ua").forEach(it=>{ g.fillStyle = "rgba(194,29,46,.32)"; g.fill(it.path, "evenodd"); });
    return {cam, P, live, nearCam};
  }
  function drawArrow(a, p, P){
    const hl = a.L*0.1764, fmin = Math.min(0.6, hl*1.35/a.L), e = sine(p), f = fmin + (1-fmin)*e;
    const axis = f >= 0.999 ? a.axis : cutLine(a.axis, f, true), ar = arrow(axis, a.L, true); if(!ar.body) return;
    const path = new Path2D(); ar.body.forEach((q,i)=>{ const s = P(unmerc(q[0], q[1], ZR)); i ? path.lineTo(s[0],s[1]) : path.moveTo(s[0],s[1]); }); path.closePath();
    const c = hexRgb(a.col);
    g.save(); g.globalAlpha = smooth(clamp(p*4)); g.lineJoin = "round";
    g.strokeStyle = "rgba(8,9,11,.6)"; g.lineWidth = 6*u; g.stroke(path);
    g.fillStyle = rgba(c, a.dash ? 0.45 : 0.96); g.fill(path);
    g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 1.8*u; if(a.dash) g.setLineDash([9*u, 6*u]); g.stroke(path); g.setLineDash([]);
    g.restore();
  }
  async function drawMap(tt){
    const {cam, P, live, nearCam} = await mapFrame(tt);
    for(const it of live){
      const p = clamp((tt - it.ta)/REV); if(p <= 0) continue; const c = COL[it.p.richtung] || COL.grau, e = sine(p);
      g.save(); g.beginPath(); g.arc(it.sc[0], it.sc[1], it.R*1.05*e + 0.5, 0, Math.PI*2); g.clip();
      g.fillStyle = rgba(c, 0.7); g.fill(it.path, "evenodd"); g.restore();
      g.lineJoin = "round"; g.strokeStyle = rgba(c.map(v=>Math.min(255,v+60)), 1); g.lineWidth = 2.4*u; g.globalAlpha = e; g.stroke(it.path); g.globalAlpha = 1;
    }
    for(const a of arrows){ const p = clamp((tt - a.ta)/AR); if(p > 0 && nearCam(a.tipLL)) drawArrow(a, p, P); }
    g.drawImage(shade, 0, 0);
    for(const it of live){ const a = smooth(clamp((tt - it.ta - 0.8)/0.8)); if(a <= 0) continue; const c = COL[it.p.richtung] || COL.grau;
      if(it.sc[0] < 30*u || it.sc[0] > W - 560*u || it.sc[1] < 190*u || it.sc[1] > H - 40*u) continue;   /* Schild nur, wenn die Stelle im freien Bild liegt */
      pill((it.p.name ? it.p.name + " · " : "") + "+" + nf.format(it.km2) + " km²", it.sc[0] + 26*u, it.sc[1] - Math.min(it.R*0.6, 70*u) - 46*u, rgba(c,1), a); }
    head(1);
    /* Zähler und Liste */
    let ru = 0, ua = 0; items.forEach(it=>{ const p = sine(clamp((tt - it.ta)/1.8)); if(it.p.richtung==="ru") ru += it.km2*p; else if(it.p.richtung==="ua") ua += it.km2*p; });
    const shownN = items.filter(it=>tt >= it.ta).length, panel = {x:W - 520*u, y:200*u, w:460*u};
    const stat = (lbl, val, col, x, y)=>{ g.fillStyle = col; g.fillRect(x, y + 6*u, 9*u, 9*u); g.fillStyle = "#a3a8b0"; g.font = `500 ${16*u}px ${F_M}`; g.textBaseline = "top"; g.fillText(lbl.toUpperCase(), x + 19*u, y + 3*u);
      g.fillStyle = "#ffffff"; g.font = `${56*u}px ${F_D}`; g.fillText(val, x, y + 32*u); };
    g.globalAlpha = smooth(clamp((tt-0.4)/1.0));
    stat("Gewinn Russland", "+" + nf.format(ru) + " km²", rgba(COL.ru,1), panel.x, panel.y); stat("Gewinn Ukraine", "+" + nf.format(ua) + " km²", rgba(COL.ua,1), panel.x, panel.y + 118*u);
    const ly = panel.y + 256*u, lx = panel.x, lw = panel.w;
    g.fillStyle = "#6f747c"; g.font = `500 ${14*u}px ${F_M}`; g.fillText(`ÄNDERUNGEN ${shownN}/${items.length}`, lx, ly);
    items.filter(it=>tt >= it.ta).sort((a,b)=>a.ta-b.ta).slice(-5).reverse().forEach((it,i)=>{ const a = smooth(clamp((tt - it.ta)/0.8)), y = ly + 32*u + i*56*u, c = COL[it.p.richtung] || COL.grau;
      g.globalAlpha = a * (i===0 ? 1 : 0.7); g.fillStyle = rgba(c,1); g.fillRect(lx, y + 4*u, 3*u, 38*u);
      g.fillStyle = "#f2f3f5"; g.font = `600 ${20*u}px ${F_T}`; let nm = it.p.name || ("Gewinn " + SEITE_K[it.p.richtung]); while(g.measureText(nm).width > lw - 30*u && nm.length > 4) nm = nm.slice(0,-2) + "…";
      g.fillText(nm, lx + 16*u, y + 2*u);
      g.fillStyle = "#8b9099"; g.font = `500 ${14*u}px ${F_M}`; g.fillText([it.p.direktion, "+" + nf.format(it.km2) + " km²"].filter(Boolean).join(" · "), lx + 16*u, y + 27*u); });
    g.globalAlpha = 1;
    /* Übersichtskarte: Blickfeld der Kamera */
    { const ix = 56*u, iy = H - 56*u - IH, ia = smooth(clamp((tt-0.5)/1.0));
      g.globalAlpha = ia; g.fillStyle = "#000000"; g.fillRect(ix-1, iy-1, IW+2, IH+2); g.drawImage(ib, ix, iy);
      g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 1; g.strokeRect(ix+.5, iy+.5, IW-1, IH-1);
      const top = cam.pitch > 30 ? ch*0.18 : 0, q = [[0,top],[cw,top],[cw,ch],[0,ch]].map(c=>{ const ll = m.unproject(c); return toInset([ll.lng, ll.lat]); });
      const mx = q.reduce((s,p)=>s+p[0],0)/4, my = q.reduce((s,p)=>s+p[1],0)/4, sz = Math.max(...q.map(p=>Math.hypot(p[0]-mx, p[1]-my)));
      g.save(); g.beginPath(); g.rect(ix, iy, IW, IH); g.clip();
      g.beginPath(); q.forEach((p,i)=>i ? g.lineTo(ix+p[0], iy+p[1]) : g.moveTo(ix+p[0], iy+p[1])); g.closePath();
      g.fillStyle = "rgba(255,255,255,.14)"; g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 1.6*u; g.lineJoin = "round"; g.stroke();
      if(sz < 9*u){ g.beginPath(); g.arc(ix + mx, iy + my, 13*u, 0, Math.PI*2); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.2*u; g.stroke(); }
      g.restore(); g.globalAlpha = 1; }
    const ea = smooth(clamp((tt - END - 0.4)/1.0));
    if(ea > 0){ g.globalAlpha = ea; g.fillStyle = "rgba(0,0,0,.9)"; const tx = (o.outro || "Ganze Lage auf der Karte").toUpperCase(); g.font = `600 ${17*u}px ${F_M}`; const tw = g.measureText(tx).width + 40*u;
      const ox = W/2 - tw/2 - 120*u, oy = H - 100*u; g.fillRect(ox, oy, tw, 44*u); g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.fillText(tx, ox + 20*u, oy + 23*u); g.globalAlpha = 1; }
    g.fillStyle = "rgba(200,204,210,.55)"; g.font = `${11*u}px ${F_T}`; g.textBaseline = "bottom"; g.textAlign = "right"; g.fillText(attrib, W - 16*u, H - 10*u); g.textAlign = "left";
  }

  /* ---------- Vorspann: Globus dreht sich zur Ukraine, Markierungen, dann Flug in die Karte ---------- */
  let land = null; try{ land = await fetch("daten/land.json").then(r=>r.ok ? r.json() : null); }catch(e){}
  const GL = land && geo ? (()=>{
    const D2R = Math.PI/180;
    const landR = land.ringe.map(f=>{ const r = []; for(let i=0;i<f.length;i+=2) r.push([f[i], f[i+1]]); return r; });
    /* Ukraine aus den Lagedaten: alle Gebietsflächen, rötliche = besetzt */
    const isRed = c=>{ const v = parseInt(String(c||"").slice(1),16); if(isNaN(v)) return false; return (v>>16&255) > (v&255) + 40; };
    const simp = (r, tol)=>{ const out = [r[0]]; for(let i=1;i<r.length-1;i++){ const l = out[out.length-1]; if(Math.abs(r[i][0]-l[0]) + Math.abs(r[i][1]-l[1]) > tol) out.push(r[i]); } out.push(r[r.length-1]); return out; };
    const ua = [], ru = []; let ub = [180,90,-180,-90];
    ((importData && importData.features) || []).forEach(f=>{ const p = f.properties || {}; if(p.art!=="flaeche" || !/ukraine-terr|russian-terr/.test(p.ebene||"") || !f.geometry) return;
      const polys = f.geometry.type==="Polygon" ? [f.geometry.coordinates] : f.geometry.type==="MultiPolygon" ? f.geometry.coordinates : [];
      polys.forEach(pl=>{ const r = simp(pl[0], 0.006); (isRed(p.fuellung) ? ru : ua).push(r); r.forEach(([x,y])=>{ ub = [Math.min(ub[0],x),Math.min(ub[1],y),Math.max(ub[2],x),Math.max(ub[3],y)]; }); }); });
    const uc = ub[0] < ub[2] ? [(ub[0]+ub[2])/2, (ub[1]+ub[3])/2] : [31.5, 48.6];
    /* Markierungen: je Gebiet eine */
    const marks = clusters.map((c,i)=>{ let x = 0, y = 0; c.items.forEach(it=>{ x += it.c[0]; y += it.c[1]; });
      const top = c.items.slice().sort((a,b)=>b.km2-a.km2)[0], km = c.items.reduce((s,it)=>s+it.km2,0);
      return {ll:[x/c.items.length, y/c.items.length], txt: (top.p.name || top.p.direktion || ("Gebiet " + (i+1))) + " · +" + nf.format(km) + " km²", col: COL[top.p.richtung] || COL.grau}; });
    /* Zeiten */
    const T_ROT = 5.5, T_ZOOM = 4.0, T_MARK = 0.9*marks.length + 2.6, T_DIVE = 5.0, XF = 2.2;
    const tMark0 = T_ROT + T_ZOOM - 0.8, tDive = T_ROT + T_ZOOM + T_MARK - 0.8, T0 = tDive + T_DIVE;
    marks.forEach((m,i)=>m.t = tMark0 + i*0.9);
    const R0 = Math.min(W,H)*0.36, R1 = Math.min(W,H)*0.41, R2 = (portrait ? W*0.62 : H*0.62)/((ub[2]-ub[0] || 18)*Math.cos(uc[1]*D2R)*D2R || 0.21);
    const sDeg = 2*512*Math.pow(2, geo.Z)/360, R3 = sDeg*180/(Math.PI*Math.cos(geo.lat*D2R));
    const start = [uc[0] - 78, 18];
    const gc = document.createElement("canvas"); gc.width = W; gc.height = H; const G = gc.getContext("2d");
    const hc = document.createElement("canvas"); hc.width = W; hc.height = H; const HG = hc.getContext("2d");
    const cxS = W/2, cyS = H/2;
    function state(tt){
      if(tt < T_ROT){ const e = sine(clamp(tt/T_ROT)); return {lon: start[0] + (uc[0]-start[0])*e, lat: start[1] + (uc[1]-start[1])*e, R: R0 + (R1-R0)*e}; }
      if(tt < tDive){ const e = sine(clamp((tt - T_ROT)/T_ZOOM)); return {lon: uc[0], lat: uc[1], R: Math.exp(Math.log(R1) + (Math.log(R2)-Math.log(R1))*e)}; }
      const e = sine(clamp((tt - tDive)/T_DIVE)); return {lon: uc[0] + (geo.lng-uc[0])*e, lat: uc[1] + (geo.lat-uc[1])*e, R: Math.exp(Math.log(R2) + (Math.log(R3)-Math.log(R2))*e)};
    }
    function render(tt){
      const s = state(tt), l0 = s.lon*D2R, p0 = s.lat*D2R, sp0 = Math.sin(p0), cp0 = Math.cos(p0), R = s.R;
      /* orthografische Projektion; Punkte hinter dem Horizont werden auf den Rand gelegt */
      const pr = ([lng,lat])=>{ const l = lng*D2R - l0, p = lat*D2R, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
        let x = cp*Math.sin(l), y = cp0*sp - sp0*cp*cl; const c = sp0*sp + cp0*cp*cl;
        if(c < 0){ const n = Math.hypot(x,y) || 1e-9; x /= n; y /= n; }
        return [cxS + x*R, cyS - y*R, c]; };
      const path = (ctx, rings)=>{ ctx.beginPath(); for(const r of rings){ let vis = false; const q = r.map(pt=>{ const v = pr(pt); if(v[2] > 0) vis = true; return v; }); if(!vis) continue;
        q.forEach((v,i)=>i ? ctx.lineTo(v[0],v[1]) : ctx.moveTo(v[0],v[1])); ctx.closePath(); } };
      const far = clamp((Math.log(R) - Math.log(R1))/(Math.log(R2*1.4) - Math.log(R1)));   /* 0 = ganze Kugel, 1 = nah an der Ukraine */
      G.setTransform(1,0,0,1,0,0); G.globalAlpha = 1; G.fillStyle = "#0b0c0e"; G.fillRect(0,0,W,H);
      /* Atmosphäre */
      if(far < 1){ const gr = G.createRadialGradient(cxS,cyS,R*0.96,cxS,cyS,R*1.16); gr.addColorStop(0,`rgba(110,160,255,${0.22*(1-far)})`); gr.addColorStop(1,"rgba(110,160,255,0)"); G.fillStyle = gr; G.beginPath(); G.arc(cxS,cyS,R*1.16,0,Math.PI*2); G.fill(); }
      G.save(); G.beginPath(); G.arc(cxS,cyS,R,0,Math.PI*2); G.clip();
      let gr = G.createRadialGradient(cxS - R*0.35, cyS - R*0.4, R*0.05, cxS, cyS, R); gr.addColorStop(0,"#1c2632"); gr.addColorStop(1,"#0e131a"); G.fillStyle = gr; G.fillRect(0,0,W,H);
      /* Gradnetz */
      if(far < 0.9){ G.strokeStyle = `rgba(255,255,255,${0.055*(1-far)})`; G.lineWidth = 1*u;
        for(let lon=-180; lon<180; lon+=15){ G.beginPath(); let on = false; for(let lat=-90; lat<=90; lat+=3){ const v = pr([lon,lat]); if(v[2] > 0){ on ? G.lineTo(v[0],v[1]) : G.moveTo(v[0],v[1]); on = true; } else on = false; } G.stroke(); }
        for(let lat=-75; lat<=75; lat+=15){ G.beginPath(); let on = false; for(let lon=-180; lon<=180; lon+=3){ const v = pr([lon,lat]); if(v[2] > 0){ on ? G.lineTo(v[0],v[1]) : G.moveTo(v[0],v[1]); on = true; } else on = false; } G.stroke(); } }
      /* Land */
      path(G, landR); G.fillStyle = "#2a2f37"; G.fill(); if(far < 0.25){ G.strokeStyle = `rgba(255,255,255,${0.07*(1 - far/0.25)})`; G.lineWidth = 1*u; G.stroke(); }
      /* Ukraine hervorgehoben: Umriss, besetztes Gebiet, Frontlinie */
      const ha = smooth(clamp((tt - (T_ROT - 1.6))/1.8));
      if(ha > 0 && (ua.length || ru.length)){
        HG.setTransform(1,0,0,1,0,0); HG.clearRect(0,0,W,H); HG.lineJoin = "round";
        path(HG, ua.concat(ru)); HG.strokeStyle = "#f2f3f5"; HG.lineWidth = 3.2*u; HG.stroke();
        path(HG, ua); HG.fillStyle = "#3a414b"; HG.fill(); HG.strokeStyle = "#3a414b"; HG.lineWidth = 1; HG.stroke();
        path(HG, ru); HG.strokeStyle = "#ff5368"; HG.lineWidth = 4*u; HG.stroke();
        HG.fillStyle = "#7d2230"; HG.fill(); HG.strokeStyle = "#7d2230"; HG.lineWidth = 1; HG.stroke();
        G.globalAlpha = ha; G.drawImage(hc, 0, 0); G.globalAlpha = 1;
      }
      /* Schattierung zum Rand */
      if(far < 1){ gr = G.createRadialGradient(cxS,cyS,R*0.55,cxS,cyS,R); gr.addColorStop(0,"rgba(0,0,0,0)"); gr.addColorStop(1,`rgba(0,0,0,${0.5*(1-far)})`); G.fillStyle = gr; G.fillRect(0,0,W,H); }
      G.restore();
      /* Markierungen der Vorstöße */
      const out = 1 - smooth(clamp((tt - tDive)/(T_DIVE*0.45)));
      marks.forEach((m,i)=>{ const a = smooth(clamp((tt - m.t)/0.9))*out; if(a <= 0) return; const v = pr(m.ll); if(v[2] <= 0) return;
        const pp = clamp((tt - m.t)/2.4); if(pp < 1){ G.beginPath(); G.arc(v[0], v[1], 10*u + sine(pp)*46*u, 0, Math.PI*2); G.strokeStyle = rgba(m.col, (1-pp)*0.8*out); G.lineWidth = 2*u; G.stroke(); }
        G.globalAlpha = a; G.beginPath(); G.arc(v[0], v[1], 11*u, 0, Math.PI*2); G.fillStyle = rgba(m.col, 1); G.fill(); G.lineWidth = 2.5*u; G.strokeStyle = "#ffffff"; G.stroke();
        G.beginPath(); G.arc(v[0], v[1], 3.5*u, 0, Math.PI*2); G.fillStyle = "#ffffff"; G.fill();
        /* Schild: abwechselnd nach oben und unten versetzt, mit Führungslinie */
        const dy = (i % 2 ? 1 : -1)*(58 + (i % 3)*26)*u, lx = v[0] + 34*u, lyy = v[1] + dy;
        G.strokeStyle = "rgba(255,255,255,.7)"; G.lineWidth = 1.2*u; G.beginPath(); G.moveTo(v[0] + 9*u, v[1] + Math.sign(dy)*9*u); G.lineTo(lx, lyy); G.lineTo(lx + 16*u, lyy); G.stroke();
        G.font = `600 ${17*u}px ${F_M}`; const tw = G.measureText(m.txt).width + 22*u, th = 34*u, bx = Math.min(W - tw - 16*u, lx + 16*u), by2 = lyy - th/2;
        G.fillStyle = "rgba(0,0,0,.92)"; G.fillRect(bx, by2, tw, th); G.fillStyle = rgba(m.col,1); G.fillRect(bx, by2, 3*u, th);
        G.fillStyle = "#f2f3f5"; G.textBaseline = "middle"; G.textAlign = "left"; G.fillText(m.txt, bx + 13*u, by2 + th/2 + 1); G.globalAlpha = 1; });
    }
    return {T0, XF, render, canvas: gc};
  })() : null;

  const T0 = GL ? GL.T0 : 0, TOTAL_ALL = TOTAL + T0;
  const mapStart = document.createElement("canvas"); mapStart.width = W; mapStart.height = H; let haveStart = false;
  async function draw(tt){
    if(!GL || tt >= T0){ await drawMap(tt - T0); return; }
    const xf = smooth(clamp((tt - (T0 - GL.XF))/GL.XF));
    if(xf > 0){ if(!haveStart){ await drawMap(0); mapStart.getContext("2d").drawImage(cv, 0, 0); haveStart = true; } g.setTransform(1,0,0,1,0,0); g.globalAlpha = 1; g.drawImage(mapStart, 0, 0); }
    GL.render(tt);
    g.setTransform(1,0,0,1,0,0); g.globalAlpha = 1 - xf; g.drawImage(GL.canvas, 0, 0); g.globalAlpha = 1;
    head(smooth(clamp((tt - 0.4)/1.2)));
  }
  if(o.camPath){ const out = []; for(let i=0;i<Math.ceil(TOTAL*FPS);i++){ const c = cameraAt(i/FPS); out.push([c.c[0], c.c[1], c.z, c.pitch, c.bearing]); } return {total: TOTAL_ALL, t0: T0, cams: out}; }
  if(o.frames){ const out = []; for(const tf of o.frames){ await draw(tf < 0 ? TOTAL_ALL + tf : tf); out.push(cv.toDataURL("image/jpeg", 0.85)); } return {total: TOTAL_ALL, frames: out}; }

  /* ---------- 4. Kacheln vorladen: die Kamerabahn grob abfahren, damit beim Kodieren fast alles schon im Speicher liegt
     (sonst wartet jedes einzelne Bild auf neue Kacheln aus dem Netz) ---------- */
  const VOR = 0.2, STEP = 0.4, nPre = Math.ceil(TOTAL/STEP);
  for(let k=0;k<=nPre;k++){ const cam = cameraAt(Math.min(TOTAL, k*STEP));
    m.jumpTo({center:cam.c, zoom:cam.z, pitch:cam.pitch, bearing:cam.bearing}); await settle(8000);
    if(k % 2 === 0) say(VOR*k/nPre, "Karte wird vorgeladen"); }
  lastKey = "";

  /* ---------- 5. Kodieren, Bild für Bild ---------- */
  const blob = await encodeMp4({W, H, FPS, seconds:TOTAL_ALL, codec, cv, draw, say, ab:VOR});
  return {blob, type:"video/mp4", ext:"mp4", width:W, height:H, seconds:TOTAL_ALL, count:items.length};
  } finally { cleanup(); try{ ins.done(); }catch(e){} }
}

/* ===== Gewinn-Video: eine einzelne Änderung als kurzer Lagefilm im Stil einer Lagebesprechung.
   Satellitenbild grau, besetztes Gebiet rot getönt mit Raster, Front als helle Wand, Vorstoßpfeil,
   dann füllt sich das neue Gebiet. Alles in Längen/Breiten gerechnet und für jedes Bild neu projiziert. ===== */
const GV_OVERLAY = /^(imp|lage|draft|vx|vx-umriss|intro-ring|russland|ru|wz)$/;
function gvIsRed(c){ const v = parseInt(String(c||"").slice(1),16); return !isNaN(v) && (v>>16&255) > (v&255) + 40; }
/* Ring auf ein Rechteck zuschneiden (Sutherland-Hodgman), damit pro Bild nur der sichtbare Teil projiziert wird */
function gvClip(ring, [w, s, e, n]){
  const kanten = [[p=>p[0]>=w, (a,b)=>{ const t = (w-a[0])/(b[0]-a[0]); return [w, a[1]+(b[1]-a[1])*t]; }],
    [p=>p[0]<=e, (a,b)=>{ const t = (e-a[0])/(b[0]-a[0]); return [e, a[1]+(b[1]-a[1])*t]; }],
    [p=>p[1]>=s, (a,b)=>{ const t = (s-a[1])/(b[1]-a[1]); return [a[0]+(b[0]-a[0])*t, s]; }],
    [p=>p[1]<=n, (a,b)=>{ const t = (n-a[1])/(b[1]-a[1]); return [a[0]+(b[0]-a[0])*t, n]; }]];
  let out = ring;
  for(const [drin, schnitt] of kanten){ const inp = out; out = []; if(!inp.length) break;
    for(let i=0;i<inp.length;i++){ const a = inp[(i+inp.length-1)%inp.length], b = inp[i];
      if(drin(b)){ if(!drin(a)) out.push(schnitt(a,b)); out.push(b); } else if(drin(a)) out.push(schnitt(a,b)); } }
  return out;
}
function gvInRing(p, r){ let c = false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a = r[i], b = r[j];
  if((a[1]>p[1]) !== (b[1]>p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; }
const gvInPolys = (p, polys)=>polys.some(pl=>gvInRing(p, pl[0]) && !pl.slice(1).some(h=>gvInRing(p, h)));

async function exportGainVideo(map, f, o = {}){
  const fmt = VIDEO_SIZES[o.format] ? o.format : "16:9", [W, H] = VIDEO_SIZES[fmt], u = Math.min(W, H)/1080, FPS = 30, T = 12;
  const codec = await avcCodec(W, H);
  if(codec && !window.Mp4Muxer){ try{ await loadScript(MUX_URL); }catch(e){} }
  if(!(codec && window.Mp4Muxer) && !o.frames) throw Object.assign(new Error("kein Video"), {code:"nomedia"});
  const say = (p, msg)=>o.onProgress && o.onProgress(p, msg);
  const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v)), ease = x=>x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2, smooth = x=>x*x*(3-2*x);
  const ph = (t, a, b)=>smooth(clamp((t-a)/(b-a)));
  const p = f.properties, ua = p.richtung === "ua", FARBE = ua ? [47,127,224] : [255,48,64], rgba = (c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const F_D = `"Plyus Sans Display", Arial, sans-serif`, F_T = `"Plyus Sans", Arial, sans-serif`;
  const nf = new Intl.NumberFormat("de-DE",{minimumFractionDigits:1, maximumFractionDigits:1});
  const gain = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const gb = changeBounds(f), km2 = changeArea(f), lat0 = (gb[0][1]+gb[1][1])/2, kx = Math.cos(lat0*Math.PI/180);
  const pts = gain.flatMap(q=>q[0]), C = [pts.reduce((s,q)=>s+q[0],0)/pts.length, pts.reduce((s,q)=>s+q[1],0)/pts.length];

  /* ---------- 1. Karte: nur Satellit bzw. Grundkarte, Ortsnamen erst unsichtbar (zum Auslesen), alles Eigene ausgeblendet ---------- */
  const cw = W/2, ch = H/2, orte = [];
  say(0, "Karte wird geladen …");
  const style = map.getStyle(), hatRaster = style.layers.some(l=>l.type==="raster"), ortL = [];
  const off = offMap({w:cw, h:ch, map:{style, center:C, zoom:10, maxPitch:70, maxTileCacheSize:3000},
    onLoad: m=>{ m.getStyle().layers.forEach(l=>{ try{
      if(l.type==="raster"){ m.setPaintProperty(l.id, "raster-fade-duration", 0); m.setPaintProperty(l.id, "raster-saturation", -1); m.setPaintProperty(l.id, "raster-contrast", .25); return; }
      if(l.type==="background" || l.type==="hillshade") return;
      const ort = l.type==="symbol" && /place|town|village|city|settlement|hamlet/i.test(l.id + " " + (l["source-layer"]||""));
      if(GV_OVERLAY.test(l.source||"") || (!ort && (l.type==="symbol" || hatRaster))) m.setLayoutProperty(l.id, "visibility", "none");
      else if(ort){ ortL.push(l.id); m.setPaintProperty(l.id, "text-opacity", 0); m.setPaintProperty(l.id, "icon-opacity", 0); }
    }catch(e){} }); }});
  const m = off.m;
  const settle = (max = 20000)=>new Promise(res=>{ let fertig = false; const fin = ()=>{ if(!fertig){ fertig = true; res(); } };
    m.once("idle", fin); try{ m.triggerRepaint(); }catch(e){} setTimeout(fin, max); });
  try{
  await off.ready;
  let zG = 13; try{ const c0 = m.cameraForBounds(gb, {padding:{top:ch*.34, bottom:ch*.34, left:cw*.36, right:cw*.36}, maxZoom:14.5}); if(c0 && c0.zoom != null) zG = c0.zoom; }catch(e){}
  zG = clamp(zG, 9.5, 14.5);
  /* Kamera: senkrecht von oben, dann kippen und langsam drehen */
  const K2 = {z:zG+0.1, pitch:58, b:14}, K3 = {z:zG+0.42, pitch:61, b:24};
  const mix = (a, b, x)=>({z:a.z+(b.z-a.z)*x, pitch:a.pitch+(b.pitch-a.pitch)*x, b:a.b+(b.b-a.b)*x});
  /* Sturzflug davor (t < 0): senkrecht von oben aus großer Höhe hinunter, dabei eine Vierteldrehung */
  const D = 3.4, KD = {z:zG-7.2, pitch:0, b:-95};
  /* Sturzflug, Kippen und Drehen in einem Zug: am Ende des Sturzflugs hat die Kamera genau das Tempo der langsamen Drehung,
     so gibt es keinen Halt zwischen Herunterfliegen und Drehen (Hermite-Kurve mit passender Endgeschwindigkeit) */
  const herm = (a, b, va, vb, L, x)=>{ const x2 = x*x, x3 = x2*x; return (2*x3 - 3*x2 + 1)*a + (x3 - 2*x2 + x)*L*va + (-2*x3 + 3*x2)*b + (x3 - x2)*L*vb; };
  const vT = (T - 5), vz = (K3.z - K2.z)/vT, vb = (K3.b - K2.b)/vT, vp = (K3.pitch - K2.pitch)/vT;
  const camAt = t=>{ if(t < 5){ const L = D + 5, x = clamp((t + D)/L), xp = clamp((t + 0.9)/5.9);
      return {center:C, zoom:herm(KD.z, K2.z, 0, vz, L, x), pitch:herm(0, K2.pitch, 0, vp, 5.9, xp), bearing:herm(KD.b, K2.b, 0, vb, L, x)}; }
    const k = mix(K2, K3, (t-5)/(T-5)); return {center:C, zoom:k.z, pitch:k.pitch, bearing:k.b}; };
  /* Ortsnamen in der Nähe auslesen, dann die Kartenschrift ganz ausblenden */
  m.jumpTo(camAt(2.3)); await settle(8000);
  try{ const seen = new Set();
    m.queryRenderedFeatures({layers:ortL}).forEach(q=>{ const n = q.properties["name:de"] || q.properties["name:latin"] || q.properties.name; if(!n || seen.has(n) || q.geometry.type!=="Point") return;
      seen.add(n); orte.push({n:n.toUpperCase(), ll:q.geometry.coordinates, d:Math.hypot((q.geometry.coordinates[0]-C[0])*kx, q.geometry.coordinates[1]-C[1])}); }); }catch(e){}
  orte.sort((a,b)=>a.d-b.d); orte.length = Math.min(orte.length, 7);
  ortL.forEach(id=>{ try{ m.setLayoutProperty(id, "visibility", "none"); }catch(e){} });

  /* Russland selbst (wie auf der Karte hellrot) und seine Grenzpunkte: an der Staatsgrenze gibt es keine Front */
  let russland = [];
  try{ const rj = await fetch("daten/russland.geojson?grenze=5").then(r=>r.ok ? r.json() : null);
    if(rj) russland = rj.features.flatMap(x=>x.geometry.type === "Polygon" ? [x.geometry.coordinates] : x.geometry.coordinates)
      .filter(pl=>pl[0].some(q=>Math.abs(q[0] - C[0]) < 14 && Math.abs(q[1] - C[1]) < 9)); }catch(e){}
  const grenzPunkte = new Set(); russland.forEach(pl=>pl.forEach(r=>r.forEach(q=>grenzPunkte.add(q[0].toFixed(5) + "," + q[1].toFixed(5)))));
  const anGrenze = (a, b)=>grenzPunkte.has(a[0].toFixed(5) + "," + a[1].toFixed(5)) && grenzPunkte.has(b[0].toFixed(5) + "," + b[1].toFixed(5));

  /* ---------- 2. Geometrie im Ausschnitt: besetztes Gebiet (ohne diese Änderung), Frontwand, Raster ---------- */
  const vw = cw*360/(512*Math.pow(2, zG)), R = [C[0]-vw*1.7, C[1]-vw*1.7*kx, C[0]+vw*1.7, C[1]+vw*1.7*kx];
  const besetzt = (importData ? importData.features : []).filter(x=>x !== f && x.geometry && /Polygon$/.test(x.geometry.type) && x.properties &&
    ((x.properties.ebene==="russian-terr" && x.properties.art==="flaeche" && gvIsRed(x.properties.fuellung)) || (x.properties.art==="aenderung" && x.properties.richtung==="ru")))
    .flatMap(x=>x.geometry.type==="Polygon" ? [x.geometry.coordinates] : x.geometry.coordinates);
  const imRahmen = polys=>polys.map(pl=>pl.map(r=>gvClip(r, R)).filter(r=>r.length > 2)).filter(pl=>pl.length);
  const flaechen = test=>(importData ? importData.features : []).filter(x=>x.geometry && /Polygon$/.test(x.geometry.type) && x.properties && x.properties.art==="flaeche" && test(x.properties))
    .flatMap(x=>x.geometry.type==="Polygon" ? [x.geometry.coordinates] : x.geometry.coordinates);
  const gvIsBlau = c=>{ const v = parseInt(String(c||"").slice(1),16); return !isNaN(v) && (v&255) > (v>>16&255) + 40; };
  const uaFront = (()=>{ const blau = flaechen(q=>gvIsBlau(q.fuellung)), key = (a, b)=>{ const p = a[0].toFixed(5) + "," + a[1].toFixed(5), q = b[0].toFixed(5) + "," + b[1].toFixed(5); return p < q ? p + "|" + q : q + "|" + p; };
    const zahl = new Map(); blau.forEach(pl=>pl.forEach(r=>{ for(let i=1;i<r.length;i++){ const k = key(r[i-1], r[i]); zahl.set(k, (zahl.get(k)||0) + 1); } }));
    const nah = new Set(); besetzt.forEach(pl=>pl[0].forEach(([x, y])=>{ nah.add(Math.round(x*5) + "," + Math.round(y*5)); }));
    const istNah = ([x, y])=>{ const gx = Math.round(x*5), gy = Math.round(y*5); for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) if(nah.has((gx+a) + "," + (gy+b))) return true; return false; };
    const out = []; blau.forEach(pl=>pl.forEach(r=>{ let zug = [];
      for(let i=1;i<=r.length;i++){ const a = r[i-1], b = r[i % r.length], gut = i < r.length && zahl.get(key(a, b)) === 1 && istNah(a) && !anGrenze(a, b);
        if(gut){ if(!zug.length) zug.push(a); zug.push(b); } else if(zug.length){ out.push(zug); zug = []; } } }));
    return out; })();
  const besetztR = imRahmen(besetzt), grau = flaechen(q=>q.ebene==="gray-zone"), grauR = imRahmen(grau), blauR = imRahmen(flaechen(q=>gvIsBlau(q.fuellung)));
  /* Wand entlang der Front: Ränder des besetzten Gebiets nach dem Gewinn, ohne die Kanten des Ausschnitts */
  const nachher = ua ? besetzt : besetzt.concat(gain), wand = [];
  const amRand = q=>Math.abs(q[0]-R[0])<1e-9 || Math.abs(q[0]-R[2])<1e-9 || Math.abs(q[1]-R[1])<1e-9 || Math.abs(q[1]-R[3])<1e-9;
  nachher.forEach(pl=>pl.forEach(r=>{ const c = gvClip(r, R); let zug = [];
    for(let i=0;i<=c.length;i++){ const a = c[i % c.length], b = c[(i+1) % c.length];
      if(i < c.length && !(amRand(a) && amRand(b)) && !anGrenze(a, b)){ if(!zug.length) zug.push(a); zug.push(b); } else if(zug.length){ wand.push(zug); zug = []; } } }));
  /* ukrainische Front: Rand der ukrainisch gehaltenen Fläche zum Niemandsland hin, liegt also hinter der Grauzone */
  const uaKante = []; uaFront.forEach(z=>{ let zug = []; z.forEach(q=>{ if(q[0] >= R[0] && q[0] <= R[2] && q[1] >= R[1] && q[1] <= R[3]) zug.push(q); else { if(zug.length > 1) uaKante.push(zug); zug = []; } }); if(zug.length > 1) uaKante.push(zug); });
  const gstep = (()=>{ const roh = vw/7; const e = Math.pow(10, Math.floor(Math.log10(roh))); return [1,2,2.5,5,10].map(k=>k*e).find(k=>k >= roh); })();
  /* Vorstoßrichtung: Seite, auf der das Gebiet vorher dem Angreifer gehörte */
  const rad = Math.max(gb[1][0]-gb[0][0], (gb[1][1]-gb[0][1])/kx)*0.75 + vw*0.05;
  let best = null;
  for(let a=0;a<360;a+=15){ const d = [Math.cos(a*Math.PI/180), Math.sin(a*Math.PI/180)]; let hits = 0;
    for(const k of [1, 1.4, 1.9]){ const q = [C[0] + d[0]*rad*k, C[1] + d[1]*rad*k*kx]; if(gvInPolys(q, gain)) continue; const rot = gvInPolys(q, besetzt); if(ua ? !rot : rot) hits++; }
    if(!best || hits > best.hits) best = {d, hits}; }
  const dir = best && best.hits ? best.d : (ua ? [0, 1] : [0, -1]);
  const A0 = [C[0] + dir[0]*rad*1.75, C[1] + dir[1]*rad*1.75*kx], A1 = [C[0] + dir[0]*rad*0.18, C[1] + dir[1]*rad*0.18*kx];
  const ctl = [(A0[0]+A1[0])/2 - dir[1]*rad*0.55, (A0[1]+A1[1])/2 + dir[0]*rad*0.55*kx];
  const bahn = Array.from({length:81}, (_, i)=>{ const s = i/80; return [(1-s)*(1-s)*A0[0] + 2*(1-s)*s*ctl[0] + s*s*A1[0], (1-s)*(1-s)*A0[1] + 2*(1-s)*s*ctl[1] + s*s*A1[1]]; });
  const RICHT = ["Osten","Nordosten","Norden","Nordwesten","Westen","Südwesten","Süden","Südosten"];
  const herkunft = RICHT[Math.round(((Math.atan2(dir[1], dir[0])*180/Math.PI) + 360) % 360 / 45) % 8];
  const datum = p.datum ? new Date(p.datum + "T12:00:00").toLocaleDateString("de-DE", {day:"2-digit", month:"2-digit", year:"numeric"}) : "";
  /* Beschreibung zum Video (TikTok, Instagram, YouTube): sachlich und neutral, fertig zum Kopieren */
  const tag = x=>"#" + String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
  /* Ortsname für den Text: nächster Ort am Gewinn, sonst Richtung oder ein selbst vergebener Name (nicht der automatische) */
  const ortName = (orte[0] && orte[0].d < 0.15 ? orte[0].n.charAt(0) + orte[0].n.slice(1).toLowerCase() : "") || p.direktion
    || (!p.nameAuto && p.name && !/gewinn|zurückgenommen/i.test(p.name) ? p.name : "");
  const beschreibung = [
    `${ua ? "Ukrainischer" : "Russischer"} Geländegewinn${ortName ? " bei " + ortName : ""}${datum ? " (" + datum + ")" : ""}.`,
    `${ua ? "Ukrainische" : "Russische"} Truppen haben rund ${nf.format(km2)} km² ${ua ? "zurückerobert" : "eingenommen"}, der Vorstoß kam aus dem ${herkunft}.`,
    ``,
    `Karte und Daten: Plyus Lagekarte. Angaben ohne Gewähr, Stand ${datum || "heute"}.`,
    ``,
    [tag(ua ? "Ukraine" : "Russland"), "#Ukraine", "#Russland", "#UkraineKrieg", "#Frontlage", "#Lagekarte", "#Karte", ortName && tag(ortName), "#Plyus"].filter((x, i, a)=>x && a.indexOf(x) === i).join(" ")
  ].join("\n");

  /* ---------- 3. Ein Bild zeichnen ---------- */
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", {alpha:false});
  const tcv = document.createElement("canvas"); tcv.width = W; tcv.height = H; const tg = tcv.getContext("2d");
  const fcv = document.createElement("canvas"); fcv.width = W; fcv.height = H; const fg = fcv.getContext("2d");
  try{ if(document.fonts) await Promise.all([document.fonts.load(`700 20px "Plyus Sans Display"`), document.fonts.load(`500 20px "Plyus Sans"`)]); }catch(e){}
  const P = ll=>{ const q = m.project(ll); return [q.x*2, q.y*2]; };
  /* kleine Ukraine-Karte für die Ecke, einmal gezeichnet */
  const KB = [22, 44.2, 40.4, 52.5], KW = Math.round((fmt === "9:16" ? 300 : 380)*u), kks = KW/((KB[2]-KB[0])*Math.cos(48.3*Math.PI/180));
  /* Wappen der Streitkräfte (Ukraine, Russland): liegen flach auf ihrer Fläche und sind beim Sturzflug von oben zu sehen */
  const ladeBild = src=>new Promise(res=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = ()=>res(null); i.src = src; });
  const WAPPEN = {ua:await ladeBild("bild/wappen-ua.webp"), ru:await ladeBild("bild/wappen-ru.webp")};
  /* Ort für die Wappen: ein paar Bildbreiten neben dem Gewinn, mitten in der eigenen Fläche (Russland auf der Angreiferseite) */
  const blauPolys = flaechen(q=>gvIsBlau(q.fuellung)), dirW = Math.atan2(dir[1], dir[0])*180/Math.PI, ruSeite = ua ? dirW + 180 : dirW;
  const wappenOrt = (test, winkel)=>{ for(const k of [7, 8.5, 10, 12]) for(let dw = 0; dw <= 180; dw += 15) for(const sg of dw ? [1, -1] : [1]){
      const a = (winkel + sg*dw)*Math.PI/180, q = [C[0] + Math.cos(a)*vw*k, C[1] + Math.sin(a)*vw*k*kx]; if(test(q)) return q; } return null; };
  const wappenFlach = [["ru", wappenOrt(q=>gvInPolys(q, besetzt) && !gvInPolys(q, gain), ruSeite)], ["ua", wappenOrt(q=>gvInPolys(q, blauPolys) && !gvInPolys(q, besetzt), ruSeite + 180)]]
    .filter(([art, q])=>q && WAPPEN[art]);
  /* Lage im Großen für den Sturzflug: ganze Flächen und Fronten, vereinfacht (in Bildnähe übernimmt die genaue Darstellung) */
  const grob = r=>{ const o = []; let l = null; r.forEach(q=>{ if(!l || Math.abs(q[0]-l[0]) + Math.abs(q[1]-l[1]) > 0.004){ o.push(q); l = q; } }); return o; };
  const fernRot = besetzt.map(pl=>pl.map(grob).filter(r=>r.length > 2)).filter(pl=>pl.length), fernBlau = blauPolys.map(pl=>pl.map(grob).filter(r=>r.length > 2)).filter(pl=>pl.length);
  const fernUA = uaFront.map(grob).filter(z=>z.length > 1), fernRU = (()=>{
    const key = (a, b)=>{ const p = a[0].toFixed(5) + "," + a[1].toFixed(5), q = b[0].toFixed(5) + "," + b[1].toFixed(5); return p < q ? p + "|" + q : q + "|" + p; };
    const zahl = new Map(); besetzt.forEach(pl=>pl.forEach(r=>{ for(let i=1;i<r.length;i++){ const k = key(r[i-1], r[i]); zahl.set(k, (zahl.get(k)||0) + 1); } }));
    const nah = new Set(); blauPolys.forEach(pl=>pl[0].forEach(([x, y])=>nah.add(Math.round(x*5) + "," + Math.round(y*5))));
    const istNah = ([x, y])=>{ const gx = Math.round(x*5), gy = Math.round(y*5); for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) if(nah.has((gx+a) + "," + (gy+b))) return true; return false; };
    const out = []; besetzt.forEach(pl=>pl.forEach(r=>{ let zug = [];
      for(let i=1;i<=r.length;i++){ const a = r[i-1], b = r[i % r.length], gut = i < r.length && zahl.get(key(a, b)) === 1 && istNah(a) && !anGrenze(a, b);
        if(gut){ if(!zug.length) zug.push(a); zug.push(b); } else if(zug.length){ out.push(zug); zug = []; } } }));
    return out.map(grob).filter(z=>z.length > 1); })();
  const russlandR = imRahmen(russland), fernRus = russland.map(pl=>pl.map(grob).filter(r=>r.length > 2)).filter(pl=>pl.length);
  const kleinPunkt = ([lg, la])=>[(lg - KB[0])*Math.cos(48.3*Math.PI/180)*kks + 10*u, (KB[3] - la)*kks + 10*u];
  const karteKlein = document.createElement("canvas"); karteKlein.width = KW + 20*u; karteKlein.height = Math.round((KB[3]-KB[1])*kks + 20*u);
  { const k = karteKlein.getContext("2d"), zug = polys=>{ k.beginPath(); polys.forEach(pl=>pl.forEach(r=>{ let l = null; r.forEach((q, i)=>{ if(i && l && Math.abs(q[0]-l[0]) + Math.abs(q[1]-l[1]) < 0.03) return; const s = kleinPunkt(q); l = q; i ? k.lineTo(s[0], s[1]) : k.moveTo(s[0], s[1]); }); k.closePath(); })); };
    k.fillStyle = "rgba(0,0,0,.62)"; k.fillRect(0, 0, karteKlein.width, karteKlein.height); k.strokeStyle = "rgba(255,255,255,.25)"; k.lineWidth = 1*u; k.strokeRect(.5, .5, karteKlein.width - 1, karteKlein.height - 1);
    zug(russland); k.fillStyle = "rgba(120,22,32,.55)"; k.fill("evenodd");
    zug(flaechen(q=>/ukraine-terr|russian-terr|gray-zone/.test(q.ebene||""))); k.fillStyle = "#2c2e32"; k.fill("evenodd"); k.strokeStyle = "rgba(255,255,255,.18)"; k.lineWidth = .8*u; k.stroke();
    zug(besetzt); k.fillStyle = "rgba(210,30,45,.75)"; k.fill("evenodd"); }
  /* Bildpunkte pro Meter am Ort (für Wandhöhe und Pfeilbreite mit Perspektive) */
  const PM = (ll, a)=>{ const d = 40/(111320*kx), b = P([ll[0]+d, ll[1]]); return Math.hypot(b[0]-a[0], b[1]-a[1])/40; };
  const pfad = (ctx, polys)=>{ ctx.beginPath(); polys.forEach(pl=>pl.forEach(r=>r.forEach((q,i)=>{ const s = P(q); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }))); };
  const raster = (ctx, B, step, col, lw)=>{ ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for(let x = Math.ceil(B[0]/step)*step; x <= B[2]; x += step){ const a = P([x, B[1]]), b = P([x, B[3]]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for(let y = Math.ceil(B[1]/(step*kx))*step*kx; y <= B[3]; y += step*kx){ const a = P([B[0], y]), b = P([B[2], y]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke(); };
  const mpp = 78271.517*kx/Math.pow(2, zG), wandH = mpp*cw*0.03;
  let lastKey = "";
  async function film(t){
    const cam = camAt(t), key = [cam.zoom.toFixed(4), cam.pitch.toFixed(3), cam.bearing.toFixed(3)].join();
    if(key !== lastKey){ m.jumpTo(cam); await settle(8000); lastKey = key; }
    const sinP = Math.sin(cam.pitch*Math.PI/180), auf = ph(t, 2.5, 4.2), pfeil = ease(clamp((t - 4.9)/2.8)), fuell = ph(t, 7.1, 8.5);
    /* nur zeichnen, was vor der Kamera liegt: Punkte dahinter würden beim Projizieren umklappen */
    const sb = m.getBounds(), mx = (sb.getEast()-sb.getWest())*0.06, my = (sb.getNorth()-sb.getSouth())*0.06;
    const B = [Math.max(R[0], sb.getWest()-mx), Math.max(R[1], sb.getSouth()-my), Math.min(R[2], sb.getEast()+mx), Math.min(R[3], sb.getNorth()+my)];
    const drin = q=>q[0]>=B[0] && q[0]<=B[2] && q[1]>=B[1] && q[1]<=B[3];
    const sichtbar = besetztR.map(pl=>pl.map(r=>gvClip(r, B)).filter(r=>r.length > 2)).filter(pl=>pl.length);
    const imBild = linien=>{ const out = []; linien.forEach(z=>{ let zug = []; z.forEach(q=>{ if(drin(q)) zug.push(q); else { if(zug.length > 1) out.push(zug); zug = []; } }); if(zug.length > 1) out.push(zug); }); return out; };
    const grauB = grauR.map(pl=>pl.map(r=>gvClip(r, B)).filter(r=>r.length > 2)).filter(pl=>pl.length), blauB = blauR.map(pl=>pl.map(r=>gvClip(r, B)).filter(r=>r.length > 2)).filter(pl=>pl.length);
    const wandB = []; wand.forEach(z=>{ let zug = []; z.forEach(q=>{ if(drin(q)) zug.push(q); else { if(zug.length > 1) wandB.push(zug); zug = []; } }); if(zug.length > 1) wandB.push(zug); });
    /* Grund: Satellit grau und dunkel */
    g.globalCompositeOperation = "source-over"; g.fillStyle = "#050506"; g.fillRect(0, 0, W, H);
    g.filter = "grayscale(1) brightness(.62) contrast(1.4)"; g.drawImage(m.getCanvas(), 0, 0, W, H); g.filter = "none";
    /* Gebiete tönen: Farbe multipliziert aufs Satellitenbild (Struktur bleibt sichtbar), dazu ein eigenes Raster */
    const da = smooth(clamp((cam.zoom - (zG - 1.7))/0.9));   // Lagefarben, Raster und Front erst, wenn die Kamera nah genug ist
    const toenen = (zeichne, farbe, linie, hell)=>{ if(da <= 0) return; tg.globalCompositeOperation = "source-over"; tg.clearRect(0, 0, W, H); tg.fillStyle = "#fff"; zeichne();
      tg.globalCompositeOperation = "source-in"; tg.fillStyle = farbe; tg.fillRect(0, 0, W, H);
      tg.globalCompositeOperation = "source-atop"; raster(tg, B, gstep, linie, 1.2*u);
      g.globalCompositeOperation = "multiply"; g.globalAlpha = da; g.drawImage(tcv, 0, 0);
      g.globalCompositeOperation = "screen"; g.globalAlpha = hell*da; g.drawImage(tcv, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
    /* beim Sturzflug: Wappen flach auf dem Boden, weich und durchscheinend, dreht sich mit der Karte */
    const wf = ph(t, -3.1, -1.9)*(1 - ph(t, 0.2, 1.8));
    if(wf > 0) wappenFlach.forEach(([art, q])=>{ const bild = WAPPEN[art], S = vw*(art === "ua" ? 7 : 8.5), hS = S*bild.height/bild.width*kx;
      const tl = P([q[0] - S/2, q[1] + hS/2]), tr = P([q[0] + S/2, q[1] + hS/2]), bl = P([q[0] - S/2, q[1] - hS/2]);
      if(![tl, tr, bl].every(v=>isFinite(v[0]) && isFinite(v[1]))) return;
      g.save(); g.setTransform((tr[0]-tl[0])/bild.width, (tr[1]-tl[1])/bild.width, (bl[0]-tl[0])/bild.height, (bl[1]-tl[1])/bild.height, tl[0], tl[1]);
      g.filter = `blur(${2.5*u}px)`; g.globalAlpha = .42*wf; g.drawImage(bild, 0, 0); g.restore(); });
    /* beim Sturzflug: ganze Lage schon von weit oben, rote und blaue Fläche mit leuchtender Front; blendet aus, wenn die genaue Darstellung kommt */
    const fa = ph(t, -3.0, -2.0)*(1 - da);
    if(fa > 0.01){ const ex = (sb.getEast()-sb.getWest())*0.3, ey = (sb.getNorth()-sb.getSouth())*0.3, BB = [sb.getWest()-ex, sb.getSouth()-ey, sb.getEast()+ex, sb.getNorth()+ey];
      const zuschnitt = polys=>polys.map(pl=>pl.map(r=>gvClip(r, BB)).filter(r=>r.length > 2)).filter(pl=>pl.length), rot = zuschnitt(fernRot), blau = zuschnitt(fernBlau), rus = zuschnitt(fernRus);
      g.save(); g.globalAlpha = fa; g.lineJoin = "round";
      if(rus.length){ pfad(g, rus); g.fillStyle = "rgba(205,28,42,.15)"; g.fill("evenodd"); }
      if(blau.length){ pfad(g, blau); g.fillStyle = "rgba(60,125,235,.2)"; g.fill("evenodd"); }
      if(rot.length){ pfad(g, rot); g.fillStyle = "rgba(205,28,42,.3)"; g.fill("evenodd"); }
      g.shadowBlur = 12*u; g.lineWidth = 1.8*u;
      const linie = (zuege, farbe, hell)=>{ g.shadowColor = rgba(farbe, 1); g.strokeStyle = rgba(hell, .9); g.beginPath();
        zuege.forEach(z=>{ let an = false; z.forEach(q=>{ if(q[0] < BB[0] || q[0] > BB[2] || q[1] < BB[1] || q[1] > BB[3]){ an = false; return; } const v = P(q); an ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); an = true; }); }); g.stroke(); };
      linie(fernUA, [50,130,255], [130,190,255]); linie(fernRU, [255,45,60], [255,140,150]);
      g.restore(); }
    /* Russland selbst: hellrot getönt wie auf der Karte */
    const rusB = russlandR.map(pl=>pl.map(r=>gvClip(r, B)).filter(r=>r.length > 2)).filter(pl=>pl.length);
    if(rusB.length) toenen(()=>rusB.forEach(pl=>{ pfad(tg, [pl]); tg.fill("evenodd"); }), "rgb(225,135,140)", "rgba(255,120,130,.22)", .1);
    /* ukrainisch gehaltene Flächen blau, Grauzone hell, besetztes Gebiet rot (vor dem Gewinn ohne bzw. mit dieser Fläche) */
    if(blauB.length) toenen(()=>blauB.forEach(pl=>{ pfad(tg, [pl]); tg.fill("evenodd"); }), "rgb(125,165,235)", "rgba(120,175,255,.35)", .12);
    if(grauB.length && da > 0){ g.save(); g.globalAlpha = da; pfad(g, grauB); g.fillStyle = "rgba(225,228,232,.16)"; g.fill("evenodd"); g.clip("evenodd"); g.strokeStyle = "rgba(235,238,242,.22)"; g.lineWidth = 1.4*u; g.beginPath();
      for(let k = -H; k < W; k += 16*u){ g.moveTo(k, H); g.lineTo(k + H, 0); } g.stroke(); g.restore(); }
    toenen(()=>{ sichtbar.forEach(pl=>{ pfad(tg, [pl]); tg.fill("evenodd"); });
      /* das neue Gebiet gehört erst nach dem Pfeil der neuen Seite: vorher bei russischem Gewinn ausgespart, bei ukrainischem noch rot */
      if(ua){ tg.globalAlpha = 1 - fuell; pfad(tg, gain); tg.fill(); tg.globalAlpha = 1; }
      else { tg.globalCompositeOperation = "destination-out"; tg.globalAlpha = 1 - fuell; pfad(tg, gain); tg.fill(); tg.globalAlpha = 1; tg.globalCompositeOperation = "source-over"; } },
      "rgb(200,24,36)", "rgba(255,90,100,.55)", .32);
    /* Raster über allem: fein und grob, von oben gesehen deutlicher */
    g.globalAlpha = da; raster(g, B, gstep, `rgba(255,255,255,${.05 + .03*(1-sinP)})`, 1*u); raster(g, B, gstep*4, `rgba(255,255,255,${.1 + .12*(1-sinP)})`, 1.4*u); g.globalAlpha = 1;
    /* Fronten als Leuchtwände: unten kräftig, nach oben ausblendend; russische Front rot, ukrainische blau */
    const leuchtwand = (linien, farbe)=>{ if(da <= 0 || !linien.length) return;
      const zuege = linien.map(z=>{ const fuss = z.map(P); return {fuss, hoch:z.map((q,i)=>wandH*PM(q, fuss[i])*sinP*auf)}; }), N = 7;
      if(auf > 0) for(let k=0;k<N;k++){ const a0 = k/N, a1 = (k+1)/N; g.beginPath();
        zuege.forEach(({fuss, hoch})=>{ for(let i=1;i<fuss.length;i++){ g.moveTo(fuss[i-1][0], fuss[i-1][1] - hoch[i-1]*a0); g.lineTo(fuss[i][0], fuss[i][1] - hoch[i]*a0);
          g.lineTo(fuss[i][0], fuss[i][1] - hoch[i]*a1); g.lineTo(fuss[i-1][0], fuss[i-1][1] - hoch[i-1]*a1); g.closePath(); } });
        g.fillStyle = rgba(farbe, 0.42*Math.pow(1 - a0, 1.6)*auf); g.fill(); }
      g.save(); g.lineJoin = "round"; g.shadowColor = rgba(farbe, 1); g.shadowBlur = 16*u; g.strokeStyle = rgba(farbe.map(c=>Math.min(255, c + 90)), .95*Math.max(auf, da)); g.lineWidth = 2.2*u;
      g.beginPath(); zuege.forEach(({fuss})=>fuss.forEach((s,i)=>i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]))); g.stroke(); g.restore(); };
    leuchtwand(imBild(uaKante), [50,130,255]); leuchtwand(wandB, [255,45,60]);
    /* das neue Gebiet: erst weiß markiert, dann breitet sich die Farbe weich von der Pfeilspitze aus */
    const weiss = ph(t, 2.8, 3.8);
    if(weiss > 0){ const sp = P(A1), r = Math.hypot(W, H)*0.55*ease(fuell), rand = Math.max(40*u, r*0.35);
      const welle = ctx=>{ const gr = ctx.createRadialGradient(sp[0], sp[1], Math.max(0, r - rand), sp[0], sp[1], Math.max(1, r)); gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)"); return gr; };
      /* weißer Teil: was noch nicht erreicht ist */
      fg.globalCompositeOperation = "source-over"; fg.clearRect(0, 0, W, H); pfad(fg, gain); fg.fillStyle = "#fff"; fg.fill("evenodd");
      if(fuell > 0){ fg.globalCompositeOperation = "destination-out"; fg.fillStyle = welle(fg); fg.fillRect(0, 0, W, H); }
      g.save(); g.filter = `blur(${2*u}px)`; g.globalAlpha = .38*weiss; g.drawImage(fcv, 0, 0); g.restore();
      /* farbiger Teil: von der Spitze aus mit weichem Rand */
      if(fuell > 0){ fg.globalCompositeOperation = "source-over"; fg.clearRect(0, 0, W, H); pfad(fg, gain); fg.fillStyle = rgba(FARBE, 1); fg.fill("evenodd");
        fg.globalCompositeOperation = "destination-in"; fg.fillStyle = welle(fg); fg.fillRect(0, 0, W, H);
        g.save(); g.filter = `blur(${3*u}px)`; g.globalCompositeOperation = "screen"; g.globalAlpha = .62 + .1*Math.sin(t*3.2); g.drawImage(fcv, 0, 0); g.restore(); }
      /* Rand: klar, aber weich */
      const rf = fuell > 0.6 ? FARBE.map(c=>Math.min(255, c + 80)) : [255,255,255];
      g.save(); pfad(g, gain); g.filter = `blur(${1.2*u}px)`; g.shadowColor = rgba(fuell > 0.6 ? FARBE : [255,255,255], .9); g.shadowBlur = 14*u; g.strokeStyle = rgba(rf, .85*weiss); g.lineWidth = 2*u; g.stroke(); g.restore(); }
    /* Vorstoßpfeil: liegt flach auf der Karte. Umriss in Metern auf dem Boden gebaut und erst dann projiziert,
       so wird er mit der Kamera perspektivisch verkürzt wie die Karte selbst. Wächst entlang der Bahn, zur Spitze hin breiter. */
    if(pfeil > 0.01){ const mz = pfeil*80, n = Math.floor(mz), fr = mz - n, ende = bahn[Math.min(80, n + 1)];
      const zug = bahn.slice(0, n + 1).concat(fr > 0 && n < 80 ? [[bahn[n][0] + (ende[0] - bahn[n][0])*fr, bahn[n][1] + (ende[1] - bahn[n][1])*fr]] : []).map(q=>[q[0]*kx, q[1]]);
      if(zug.length < 2) zug.push([zug[0][0] + 1e-7, zug[0][1]]);
      const breit = rad*0.12, L = [], Rr = [];
      zug.forEach((q,i)=>{ const a = zug[Math.max(0,i-1)], b = zug[Math.min(zug.length-1,i+1)], nx = -(b[1]-a[1]), ny = b[0]-a[0], l = Math.hypot(nx, ny)||1, w = breit*(0.25 + 0.75*i/(zug.length-1))*0.5;
        L.push([q[0]+nx/l*w, q[1]+ny/l*w]); Rr.push([q[0]-nx/l*w, q[1]-ny/l*w]); });
      const e = zug[zug.length-1], v = zug[zug.length-2], dl = Math.hypot(e[0]-v[0], e[1]-v[1])||1, hx = (e[0]-v[0])/dl, hy = (e[1]-v[1])/dl, kl = breit*1.25;
      const umriss = [...L, [e[0] - hy*breit*0.95, e[1] + hx*breit*0.95], [e[0] + hx*kl, e[1] + hy*kl], [e[0] + hy*breit*0.95, e[1] - hx*breit*0.95], ...Rr.reverse()].map(q=>P([q[0]/kx, q[1]]));
      const s0 = P([zug[0][0]/kx, zug[0][1]]), s1 = P([e[0]/kx, e[1]]);
      const grad = g.createLinearGradient(s0[0], s0[1], s1[0], s1[1]); grad.addColorStop(0, rgba(FARBE, 0)); grad.addColorStop(.45, rgba(FARBE, .3)); grad.addColorStop(1, rgba(FARBE, .62));
      g.save(); g.beginPath(); umriss.forEach((q,i)=>i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath();
      g.filter = `blur(${3.5*u}px)`; g.fillStyle = grad; g.fill();
      g.filter = `blur(${0.8*u}px)`; g.strokeStyle = rgba(FARBE.map(c=>Math.min(255, c+110)), .35*pfeil); g.lineWidth = 1.1*u; g.lineJoin = "round"; g.stroke(); g.restore(); }
    /* Orte: roter Punkt mit Ring, Name in Großbuchstaben */
    const oa = ph(t, 2.9, 3.8);
    /* Orte: weißer Punkt mit Ring, Name groß auf einem dunklen Glasschild, damit er auf dem Satellitenbild gut lesbar ist */
    if(oa > 0){ g.font = `700 ${19*u}px ${F_D}`; g.letterSpacing = `${1.8*u}px`; g.textBaseline = "middle";
      orte.forEach((q, i)=>{ const s = P(q.ll); if(s[0] < -50 || s[0] > W+50 || s[1] < H*0.12 || s[1] > H*0.9) return;
        const a = oa*clamp((t - 2.9 - i*0.08)/0.5), tw = g.measureText(q.n).width, bx = s[0] + 14*u, by = s[1] - 30*u, bh = 30*u;
        if(a <= 0) return; g.globalAlpha = a;
        g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.2*u; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(bx, by + bh/2); g.stroke();
        g.fillStyle = "rgba(10,11,14,.62)"; g.beginPath(); g.roundRect(bx, by, tw + 22*u, bh, 8*u); g.fill(); g.strokeStyle = "rgba(255,255,255,.18)"; g.stroke();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(s[0], s[1], 4.5*u, 0, Math.PI*2); g.fill();
        g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.4*u; g.beginPath(); g.arc(s[0], s[1], 9*u, 0, Math.PI*2); g.stroke();
        g.fillStyle = "#fff"; g.fillText(q.n, bx + 11*u, by + bh/2 + 1*u); });
      g.globalAlpha = 1; g.letterSpacing = "0px"; g.textBaseline = "alphabetic"; }
    /* Bildrand: oben ins Schwarze, Ecken dunkel, unten Platz für den Text */
    let v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, `rgba(0,0,0,${.55 + .4*sinP})`); v.addColorStop(.3, "rgba(0,0,0,0)"); v.addColorStop(.78, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.75)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    v = g.createRadialGradient(W/2, H*0.55, Math.min(W,H)*0.35, W/2, H*0.55, Math.hypot(W,H)*0.62); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.7)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    /* Logo oben links */
    g.globalAlpha = .95; drawWortmarke(g, 44*u, 40*u, 26*u, "#fff"); g.globalAlpha = 1;
    /* Übersichtskarte oben rechts: wo in der Ukraine wir gerade sind */
    const ka = Math.min(ph(t, 0.4, 1.2), 1 - ph(t, T - 0.9, T - 0.4));
    if(ka > 0){ const mw = karteKlein.width, mh2 = karteKlein.height, kx0 = W - mw - 36*u, ky0 = 36*u;
      g.globalAlpha = ka; g.drawImage(karteKlein, kx0, ky0);
      const [px, py] = kleinPunkt(C), pp = (t*0.8) % 1;
      g.strokeStyle = rgba(FARBE, 1 - pp); g.lineWidth = 1.5*u; g.beginPath(); g.arc(kx0 + px, ky0 + py, (4 + 14*pp)*u, 0, Math.PI*2); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(kx0 + px, ky0 + py, 3.2*u, 0, Math.PI*2); g.fill();
      g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1*u; const q = 9*u; g.strokeRect(kx0 + px - q, ky0 + py - q*0.7, q*2, q*1.4);
      g.globalAlpha = 1; }
    /* Ein- und Ausblenden */
    /* Anflug-Anzeige: nur vier Eckwinkel um das Ziel, blenden beim Abfangen aus */
    const hud = t < 0.4 ? 1 - ph(t, -0.4, 0.4) : 0;
    if(hud > 0){ const mx2 = W/2, my2 = H/2, ek = Math.min(W, H)*0.16;
      g.globalAlpha = hud*Math.min(1, (t + D)/0.6); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2*u; g.beginPath();
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a, b])=>{ const x = mx2 + a*ek*1.6, y = my2 + b*ek; g.moveTo(x, y - b*ek*0.25); g.lineTo(x, y); g.lineTo(x - a*ek*0.25, y); }); g.stroke();
      g.globalAlpha = 1; }
    const schwarz = Math.max(t < 0 ? 1 - ph(t, -D, -D + 0.5) : 0, ph(t, T - .5, T)); if(schwarz > 0){ g.fillStyle = `rgba(0,0,0,${schwarz})`; g.fillRect(0, 0, W, H); }
  }
  /* Gesamtbild: erst der Sturzflug (Filmzeit negativ), dann der eigentliche Film */
  /* Abspann: die Kamera fährt vom Gewinn hoch, bis die ganze Ukraine mit ihren Oblasten, Russland und die Nachbarländer zu sehen sind;
     darüber schiebt sich der PLYUS-Schriftzug herein, ein Lichtstreif läuft darüber */
  const OUT = 3.8, TT = D + T + OUT, TEMPO = 1.5, D2R = Math.PI/180;
  let region = null; try{ region = await fetch("daten/region.json").then(r=>r.ok ? r.json() : null); }catch(e){}
  const RZ = [31.6, 48.6], cosR = Math.cos(48.3*D2R), aks = Math.min(W*0.96/(25*cosR), H*0.96/11.5);
  const aP = ([lg, la])=>[W/2 + (lg - RZ[0])*cosR*aks, H/2 - (la - RZ[1])*aks];
  const flach = liste=>{ const p2 = new Path2D(); (liste || []).forEach(l=>{ for(let i=0;i<l.length;i+=2){ const q = aP([l[i], l[i+1]]); i ? p2.lineTo(q[0], q[1]) : p2.moveTo(q[0], q[1]); } }); return p2; };
  const ringPfad = polys=>{ const p2 = new Path2D(); polys.forEach(pl=>pl.forEach(r=>{ r.forEach((q, i)=>{ const v = aP(q); i ? p2.lineTo(v[0], v[1]) : p2.moveTo(v[0], v[1]); }); p2.closePath(); })); return p2; };
  const A_LAND = flach(region && region.laender), A_UA = flach(region && region.ua), A_RU = flach(region && region.ru), A_OBL = flach(region && region.oblaste);
  const A_ROT = ringPfad(fernRot), A_BLAU = ringPfad(fernBlau);
  function abspann(t){ g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none"; g.setLineDash([]); g.fillStyle = "#020203"; g.fillRect(0, 0, W, H);
    /* Kamera: vom Gewinn aus weit hoch */
    const zf = ease(clamp(t/2.2)), k = 4.2 + (1.04 - 4.2)*zf + 0.04*t/OUT, ziel = aP(C), mx = ziel[0] + (W/2 - ziel[0])*zf, my = ziel[1] + (H/2 - ziel[1])*zf;
    g.save(); g.translate(W/2, H/2); g.scale(k, k); g.translate(-mx, -my); g.lineJoin = "round";
    g.fillStyle = "rgba(255,255,255,.035)"; g.fill(A_LAND); g.lineWidth = 1.2*u/k; g.strokeStyle = "rgba(255,255,255,.34)"; g.stroke(A_LAND);
    g.fillStyle = "rgba(150,22,34,.32)"; g.fill(A_RU); g.strokeStyle = "rgba(255,90,100,.45)"; g.stroke(A_RU);
    g.fillStyle = "rgba(47,127,224,.2)"; g.fill(A_UA); g.fill(A_BLAU, "evenodd");
    g.fillStyle = "rgba(216,52,74,.55)"; g.fill(A_ROT, "evenodd");
    /* Oblast-Grenzen zeichnen sich ein */
    const lauf = 6000*u, ob = ph(t, 0.4, 2.0); g.setLineDash([lauf, lauf]); g.lineDashOffset = lauf*(1 - ob);
    g.strokeStyle = "rgba(255,255,255,.42)"; g.lineWidth = 1*u/k; g.stroke(A_OBL); g.setLineDash([]);
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.6*u/k; g.shadowColor = "rgba(255,255,255,.5)"; g.shadowBlur = 8*u; g.stroke(A_UA); g.shadowBlur = 0;
    /* der Gewinn pulsiert */
    const pp = (t*0.9) % 1; g.strokeStyle = rgba(FARBE, 1 - pp); g.lineWidth = 2*u/k; g.beginPath(); g.arc(ziel[0], ziel[1], (5 + 22*pp)*u/k, 0, Math.PI*2); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(ziel[0], ziel[1], 3.5*u/k, 0, Math.PI*2); g.fill();
    g.restore();
    /* abdunkeln, dann der Schriftzug: Buchstaben fahren nacheinander herein, leuchten, ein Lichtstreif läuft darüber */
    const dunkel = ph(t, 1.6, 2.4);
    let vg = g.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W, H)*0.62); vg.addColorStop(0, `rgba(0,0,0,${.15 + .25*dunkel})`); vg.addColorStop(1, `rgba(0,0,0,${.45 + .15*dunkel})`);   /* Karte bleibt unter dem Schriftzug sichtbar */
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if(t > 1.7){ const h = Math.min(W*0.5/WORT_W*100, H*0.14), x = W/2 - WORT_W*h/100/2, y = H/2 - h/2, tw = t - 1.7;
      tg.globalCompositeOperation = "source-over"; tg.clearRect(0, 0, W, H);
      drawWortmarke(tg, x, y, h, "#fff", i=>{ const e = ease(clamp((tw - i*0.07)/0.55)); return [(1 - e)*90, e]; });
      g.save(); g.shadowColor = "rgba(255,255,255,.55)"; g.shadowBlur = 26*u*ph(tw, 0.3, 0.9); g.drawImage(tcv, 0, 0); g.restore();
      const sw = ph(tw, 0.75, 1.45); if(sw > 0 && sw < 1){ const sx = x - h + (WORT_W*h/100 + 2*h)*sw, gr = tg.createLinearGradient(sx - h*0.6, 0, sx + h*0.6, 0);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.5, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        tg.globalCompositeOperation = "source-in"; tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
        g.save(); g.globalCompositeOperation = "lighter"; g.filter = `blur(${2*u}px)`; g.drawImage(tcv, 0, 0); g.restore(); } }
    const raus = ph(t, OUT - 0.5, OUT); if(raus > 0){ g.fillStyle = `rgba(0,0,0,${raus})`; g.fillRect(0, 0, W, H); } }
  const draw = async tt=>{ const t = tt - D; if(t >= T){ abspann(t - T); return; } await film(t); };
  /* Ton: Zeiten im Film (t, Sturzflug negativ) auf die Videozeit mit 1,5-fachem Tempo umrechnen */
  const zt = t=>(t + D)/TEMPO, LANG = TT/TEMPO;
  const tonspur = ()=>klang(LANG, k=>{
    k.brummen(0, LANG, .16);
    k.zug(zt(-D), D/TEMPO + 0.2, 180, 2600, .42);
    for(let x = -D + 0.5, i = 0; x < -0.3; x += 0.32, i++) k.piep(zt(x), 1500 + i*60, .07);
    k.schlag(zt(0), .9);
    k.steigen(zt(2.5), 1.7/TEMPO, .09);
    for(let i=0;i<4;i++) k.klick(zt(2.9) + i*0.05, .18);
    k.zug(zt(4.9), 2.8/TEMPO, 350, 1900, .26);
    k.schlag(zt(7.2), .75); k.klingen(zt(7.2), ua ? 784 : 659, .12);
    k.zug(zt(T - 0.7), 0.7/TEMPO + 0.2, 1800, 200, .25);
    k.zug(zt(T), 2.2/TEMPO, 240, 900, .16);
    k.schlag(zt(T + 1.75), .8); for(let i=0;i<5;i++) k.klick(zt(T + 1.75 + i*0.07), .2); k.klingen(zt(T + 2.5), 523, .1); });
  if(o.frames){ const out = []; for(const tf of o.frames){ await draw(tf); out.push(cv.toDataURL("image/jpeg", 0.85)); } return {total:TT, frames:out, text:beschreibung}; }

  /* ---------- 4. Kacheln vorladen, dann kodieren ---------- */
  const VOR = 0.15;
  for(let k=0, nPre = Math.ceil(TT/0.4); k<=nPre; k++){ m.jumpTo(camAt(Math.min(T, k*0.4 - D))); await settle(8000); if(k % 2 === 0) say(VOR*k/nPre, "Karte wird vorgeladen"); }
  lastKey = "";
  say(VOR, "Ton wird erzeugt"); let ton = null; try{ ton = await tonspur(); }catch(e){ console.warn("Ton:", e); }
  const blob = await encodeMp4({W, H, FPS, seconds:LANG, codec, cv, draw:tt=>draw(tt*TEMPO), say, ab:VOR, ton});
  return {blob, type:"video/mp4", ext:"mp4", width:W, height:H, seconds:LANG, text:beschreibung};
  } finally { off.done(); }
}

async function exportImage(map, o){
  const ratio = o.ratio || 16/9, L = exportLayout(ratio, o.quality || 3, o.layout), u = L.u;
  const fw = o.frame.w, fh = o.frame.h;
  const c = map.unproject([o.frame.x + fw/2, o.frame.y + fh/2]);
  const cssW = Math.round(L.map.w/2), cssH = Math.round(L.map.h/2);
  const zoom = map.getZoom() + Math.log2(cssW / fw), bearing = map.getBearing(), pitch = map.getPitch();

  /* Wahlweise ohne Orts-, Straßen- und Gewässernamen (nur Ländernamen) und/oder nur die Fronten: Blau ukrainisch, Rot russisch */
  const nurNamen = m=>{ if(o.orte !== false) return; m.getStyle().layers.forEach(l=>{ if(l.type === "symbol" && !/^(imp|lage|ru)[-_]/.test(l.id) && !/countr|continent/i.test(l.id + " " + (l["source-layer"]||"")))
    m.setLayoutProperty(l.id, "visibility", "none"); }); };
  const nurFront = m=>{ if(!o.nurFront) return; m.getStyle().layers.forEach(l=>{ if(/^(imp-sym|imp-change|lage-)/.test(l.id)) m.setLayoutProperty(l.id, "visibility", "none"); }); };
  const main = offMap({w:cssW, h:cssH, map:{style:map.getStyle(), center:c, zoom, bearing, pitch},
    onLoad: m=>{ try{ if(m.getLayer("lage-sel")) m.setFilter("lage-sel",["==",["get","id"],"__none"]); nurNamen(m); nurFront(m); }catch(e){} }});
  /* Übersichtskarte */
  const sideInner = L.overlay ? {w:(L.portrait?320:270)*u, h:(L.portrait?320:270)*u*0.64}
    : L.portrait ? {w: L.side.w*0.38, h: L.side.h - 40*u} : {w: L.side.w - 40*u, h: (L.side.w - 40*u)*0.62};
  const iw = Math.round(sideInner.w/2), ih = Math.round(sideInner.h/2);
  const inUA = c.lng > ESRI_BOUNDS[0] && c.lng < ESRI_BOUNDS[2] && c.lat > ESRI_BOUNDS[1] && c.lat < ESRI_BOUNDS[3];
  const insetMap = inUA ? {bounds:[[22.1,44.3],[40.2,52.4]], fitBoundsOptions:{padding:6}} : {center:c, zoom:Math.max(1, zoom - 4.5)};
  const useDark = true;
  const inset = o.overview===false ? null : offMap({w:iw, h:ih, map:Object.assign({style: useDark ? darkStyle() : map.getStyle()}, insetMap),
    onLoad: m=>{
      try{ nurNamen(m); }catch(e){}
      if(!importData) return;
      const isRed = c=>{ const v = parseInt(String(c||"").slice(1),16); if(isNaN(v)) return false; const r=v>>16&255, b=v&255; return r > b + 40; };
      const cut = changeCutoff();
      const feats = importData.features.filter(f=>f.geometry.type==="Polygon" && (
        (f.properties.ebene==="russian-terr" && f.properties.art==="flaeche" && isRed(f.properties.fuellung)) ||
        (f.properties.art==="aenderung" && f.properties.richtung==="ru")));
      if(!feats.length) return;
      const before = m.getLayer("water-name") ? "water-name" : undefined;
      try{
        m.addSource("ru", {type:"geojson", data:{type:"FeatureCollection", features:feats}});
        m.addLayer({id:"ru-fill", type:"fill", source:"ru", paint:{"fill-color":"#e5383b", "fill-opacity":0.45}}, before);
        m.addLayer({id:"ru-line", type:"line", source:"ru", paint:{"line-color":"#ff5a5c", "line-width":1}}, before);
      }catch(e){}
    }});


  try{
    await Promise.all([main.ready, inset ? inset.ready : null]);
    const out = document.createElement("canvas"); out.width = L.TW; out.height = L.TH;
    const g = out.getContext("2d");
    try{ if(document.fonts) await Promise.all([document.fonts.load(`${40*u}px "Plyus Sans Display"`), document.fonts.load(`500 ${12*u}px "Plyus Sans"`), document.fonts.load(`500 ${12*u}px "IBM Plex Mono"`)]); }catch(e){}
    g.fillStyle = "#000000"; g.fillRect(0, 0, L.TW, L.TH);

    /* Karte */
    const M = L.map, src = main.m.getCanvas();
    g.drawImage(src, M.x, M.y, M.w, M.h);
    const sx = M.w / cssW;
    const inView = ll=>{ const p = main.m.project(ll); return p.x >= -20 && p.y >= -20 && p.x <= cssW+20 && p.y <= cssH+20; };
    const shown = (o.nurFront ? [] : o.elements||[]).filter(el=> el.typ==="symbol" ? inView(el.koordinaten) : (el.koordinaten||[]).some(inView));
    const impLegend = importLegend(null, inView).filter(it=>!o.nurFront || it.label === "Ukrainisch kontrolliert" || it.label === "Russisch kontrolliert");

    /* Inset-Rahmen zeichnen (für beide Aufbauten) */
    const drawInsetMark = (IX, IY, IW, IH)=>{
      const isx = IW / iw, corners = [[0,0],[cssW,0],[cssW,cssH],[0,cssH]].map(p=>main.m.unproject(p)).map(ll=>inset.m.project(ll));
      const xs = corners.map(p=>IX + p.x*isx), ys = corners.map(p=>IY + p.y*isx);
      const rw = Math.max(...xs) - Math.min(...xs), rh = Math.max(...ys) - Math.min(...ys);
      g.save(); g.beginPath(); g.rect(IX, IY, IW, IH); g.clip();
      if(rw < 10*u || rh < 10*u){
        const mx = (Math.max(...xs)+Math.min(...xs))/2, my = (Math.max(...ys)+Math.min(...ys))/2, k = 9*u;
        g.strokeStyle = "#ffffff"; g.lineWidth = 2.5*u; g.strokeRect(mx-k, my-k, 2*k, 2*k);
        g.fillStyle = "#ffffff"; g.fillRect(mx-2*u, my-2*u, 4*u, 4*u);
      } else {
        g.fillStyle = "rgba(255,255,255,0.18)"; g.strokeStyle = "#ffffff"; g.lineWidth = 2*u;
        g.beginPath(); xs.forEach((x,i)=> i ? g.lineTo(x, ys[i]) : g.moveTo(x, ys[i])); g.closePath(); g.fill(); g.stroke();
      }
      g.restore();
    };
    const shadowText = (txt, x, y, color, blur)=>{ g.save(); g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = (blur||8)*u; g.fillStyle = color; g.fillText(txt, x, y); g.restore(); };
    /* Legende: alles, was zu sehen ist; passt es nicht, nur Russland und Ukraine. Auf Englisch, wenn gewählt */
    const legendeListe = platz=>{ let items = impLegend.concat(legendItems(shown));
      if(items.length > platz) items = impLegend.filter(it=>it.label === "Ukrainisch kontrolliert" || it.label === "Russisch kontrolliert");
      return o.sprache === "en" ? items.map(it=>it.eigen ? it : Object.assign({}, it, {label:aufEnglisch(it.label)})) : items; };
    /* Kasten im Stil der Kartenknöpfe: Karte dahinter verschwommen, dunkel getönt, feiner heller Rand, runde Ecken */
    const glas = (x, y, w, h, r)=>{
      const k = document.createElement("canvas"); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h));
      k.getContext("2d").drawImage(out, x, y, w, h, 0, 0, w, h);
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
      g.filter = `blur(${7*u}px) saturate(1.2)`; g.drawImage(k, x - 20*u, y - 20*u, w + 40*u, h + 40*u); g.filter = "none";
      g.fillStyle = "rgba(14,15,18,0.3)"; g.fillRect(x, y, w, h); g.restore();
      g.save(); g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 18*u; g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 1.5*u;
      g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); g.restore(); };
    /* Übersichtskarte im Glaskasten */
    const drawInset = (IX, IY, IW, IH)=>{ const pd = 8*u; glas(IX - pd, IY - pd, IW + 2*pd, IH + 2*pd, 16*u);
      g.save(); g.beginPath(); g.roundRect(IX, IY, IW, IH, 10*u); g.clip(); g.globalAlpha = .68; g.drawImage(inset.m.getCanvas(), IX, IY, IW, IH); g.restore(); drawInsetMark(IX, IY, IW, IH); };   /* durchscheinend wie der Kasten */
    /* Legende im Glaskasten, unten rechts bündig mit der Übersichtskarte */
    const drawLegend = async (rechts, unten, maxH)=>{
      const list = legendeListe(Math.max(1, Math.floor((maxH - 28*u) / (21*u)))); if(!list.length) return;
      const LW = (L.portrait ? 360 : 270)*u, rowH = 21*u, ip = 14*u;
      const LH = list.length*rowH + 2*ip, LX = rechts - LW, LY = unten - LH;
      glas(LX, LY, LW, LH, 16*u);
      let yy = LY + ip - 1*u;
      for(const it of list){ await drawLegendRow(g, it, LX + ip, yy, u, LW - 2*ip); yy += rowH; } };
    /* Maßstab als rotes Lineal über die ganze Unterkante der Karte, wie auf der Lagekarte */
    const RH = 30*u;
    const drawLineal = ()=>{
      const x0 = M.x, x1 = M.x + M.w, yb = M.y + M.h, rot = "rgba(255,53,80,0.95)";
      const gr = g.createLinearGradient(0, yb - RH, 0, yb); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.4)"); g.fillStyle = gr; g.fillRect(x0, yb - RH, M.w, RH);
      g.fillStyle = rot; g.fillRect(x0, yb - 3*u, M.w, 3*u);
      const roh = mpp*170*u, pz = Math.pow(10, Math.floor(Math.log10(roh))), step = [1, 2, 5, 10].find(k=>k*pz >= roh)*pz, px = step/mpp;
      g.font = `600 ${12*u}px "IBM Plex Mono", Menlo, monospace`; g.textBaseline = "bottom";
      for(let i = 0, x = x0; x <= x1; i++, x = x0 + i*px){
        g.fillStyle = rot; g.fillRect(x, yb - 11*u, 2*u, 11*u); if(x + px/2 < x1){ g.globalAlpha = .7; g.fillRect(x + px/2, yb - 7*u, 2*u, 7*u); g.globalAlpha = 1; }
        const m = Math.round(i*step), t = m >= 1000 ? (m/1000).toLocaleString("de-DE") + " km" : m + " m";
        if(x + 80*u < x1){ g.save(); g.shadowColor = "rgba(0,0,0,0.9)"; g.shadowBlur = 4*u; g.fillStyle = "rgb(255,53,80)"; g.fillText(t, x + 5*u, yb - 12*u); g.restore(); } } };
    const drawOverlay = async ()=>{
      const TW = L.TW, TH = L.TH, pad = 26*u;
      /* Abdunkeln an den Rändern, damit Schrift lesbar bleibt */
      const vg = g.createRadialGradient(TW/2, TH/2, Math.min(TW,TH)*0.3, TW/2, TH/2, Math.hypot(TW,TH)/2);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.5)"); g.fillStyle = vg; g.fillRect(0,0,TW,TH);
      let gr = g.createLinearGradient(0, 0, 0, 230*u); gr.addColorStop(0, "rgba(10,11,13,0.8)"); gr.addColorStop(1, "rgba(10,11,13,0)"); g.fillStyle = gr; g.fillRect(0, 0, TW, 230*u);

      /* oben links: Logo und Titel */
      let y = pad + 8*u; const x0 = pad + 8*u;
      g.textBaseline = "middle";
      if(o.credit){ g.save(); g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 6*u; drawAbsender(g, o.credit, x0, y - 4*u, 22*u, "#ffffff"); g.restore(); y += 42*u; }
      if(o.title){
        const maxW = Math.min(TW*0.55, 600*u); let fs = 56*u, lines;
        for(;;){ g.font = `${fs}px "Plyus Sans Display", "Archivo", Arial, sans-serif`; lines = wrapText(g, o.title.toUpperCase(), maxW); if((lines.length <= 2 && lines.every(l=>g.measureText(l).width <= maxW)) || fs < 24*u) break; fs -= 2*u; }
        lines = lines.slice(0, 3);
        const th = lines.length * fs * 0.98;
        g.fillStyle = "#ffffff"; g.fillRect(x0, y + 2*u, 5*u, th - 6*u);
        g.textBaseline = "top"; lines.forEach((l,i)=>shadowText(l, x0 + 20*u, y + i*fs*0.98, "#ffffff", 10));
      }
      /* oben rechts: Datum */
      if(o.subtitle){ g.textAlign = "right"; g.textBaseline = "top"; g.font = `${20*u}px "Plyus Sans Display", Arial, sans-serif`;
        shadowText(o.subtitle.toUpperCase(), TW - pad - 8*u, pad + 10*u, "#ffffff", 6); g.textAlign = "left"; }

      /* unten links Übersichtskarte, unten rechts Legende, darunter das Lineal */
      const unten = TH - RH - 18*u;
      if(inset){ const IW = sideInner.w, IH = sideInner.h; drawInset(pad + 8*u, unten - IH, IW, IH); }
      if(o.legend !== false) await drawLegend(TW - pad, unten + 8*u, TH*(L.portrait ? 0.34 : 0.42));
      drawLineal();
    };
    g.save(); g.beginPath(); g.rect(M.x, M.y, M.w, M.h); g.clip();
    /* wie auf der Karte: so groß wie bei diesem Zoom, überlappende Zeichen fallen weg */
    const nzE = el=>markerScale(0, el)*(cssW/fw), zeichen = shown.filter(e=>e.typ==="symbol").map(el=>({el, sel:0, r:symbolSVG(el, 30)})).sort(natoReihe);
    const frei = freiLiegend(zeichen.map(({el, r})=>{ const p = main.m.project(el.koordinaten), nz = nzE(el); return {x:p.x - r.ax*nz, y:p.y - r.ay*nz, w:r.w*nz, h:r.h*nz}; }));
    for(const el of zeichen.filter((z, i)=>frei[i]).map(z=>z.el)){
      const p = main.m.project(el.koordinaten), s = await symbolImg(el, 60), k = sx*nzE(el)/2;
      if(!s) continue;
      g.save(); g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 3*sx; g.shadowOffsetY = 1*sx;
      g.drawImage(s.img, M.x + p.x*sx - s.r.ax*k, M.y + p.y*sx - s.r.ay*k, s.r.w*k, s.r.h*k); g.restore();
    }
    /* Maßstab */
    const mpp = 40075016.686*Math.cos(c.lat*Math.PI/180)/(512*Math.pow(2,zoom)) / sx;
    if(!L.overlay) drawLineal();
    g.restore();
    /* Nordpfeil nur, wenn die Karte gedreht ist: runder Glasknopf wie auf der Karte, Nadel rot nach Norden, darüber ein N */
    const nordpfeil = ()=>{ if(Math.abs(bearing) <= 0.5) return;
      const R = 22*u, nx = M.x + M.w - (L.overlay ? 34 : 18)*u - R, ny = M.y + (L.overlay ? 64 : 18)*u + R;
      glas(nx - R, ny - R, 2*R, 2*R, R);
      g.save(); g.translate(nx, ny); g.rotate(-bearing*Math.PI/180);
      const nadel = (dir, farbe)=>{ g.fillStyle = farbe; g.beginPath(); g.moveTo(0, dir*14*u); g.lineTo(5*u, 0); g.lineTo(-5*u, 0); g.closePath(); g.fill(); };
      nadel(-1, "#ff3550"); nadel(1, "rgba(255,255,255,0.85)");
      g.fillStyle = "#ffffff"; g.font = `700 ${9*u}px "Plyus Sans", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "bottom"; g.fillText("N", 0, -14.5*u);
      g.textAlign = "left"; g.restore(); };
    if(L.overlay){ await drawOverlay(); nordpfeil(); }
    else {
    nordpfeil();
    g.strokeStyle = "#3a3e45"; g.lineWidth = 1.5*u; g.strokeRect(M.x, M.y, M.w, M.h);

    /* Seitenleiste */
    const S = L.side, ip = 20*u;
    g.fillStyle = "#15171a"; g.fillRect(S.x, S.y, S.w, S.h);
    g.strokeStyle = "#3a3e45"; g.lineWidth = 1.5*u; g.strokeRect(S.x, S.y, S.w, S.h);
    g.fillStyle = "#ffffff"; g.fillRect(S.x, S.y, S.w, 3*u);
    const colW = L.portrait ? S.w*0.58 - ip : S.w - 2*ip, x0 = S.x + ip;
    let y = S.y + ip + 6*u;
    if(o.subtitle){
      drawLogo(g, x0, y - 3*u, 15*u, "#ffffff");
      g.fillStyle = "#c9c9c9"; g.font = `${15*u}px "Plyus Sans Display", Arial, sans-serif`; g.textBaseline = "middle";
      g.fillText(o.subtitle.toUpperCase(), x0 + 22*u, y + 5*u); y += 26*u;
    }
    if(o.title){
      let fs = 40*u, lines;
      for(;;){ g.font = `${fs}px "Plyus Sans Display", "Archivo", Arial, sans-serif`; lines = wrapText(g, o.title.toUpperCase(), colW); if((lines.length <= 2 && lines.every(l=>g.measureText(l).width <= colW)) || fs < 18*u) break; fs -= 2*u; }
      if(lines.length > 3) lines = lines.slice(0,3);
      g.fillStyle = "#f2f3f5"; g.textBaseline = "top";
      for(const l of lines){ g.fillText(l, x0, y); y += fs*1.02; }
      y += 8*u;
    }
    g.fillStyle = "#3a3e45"; g.fillRect(x0, y, colW, 1.5*u); y += 16*u;

    /* Fußzeile: nur das Logo (Quellenangaben schreibt man zum Beitrag dazu) */
    const footY = S.y + S.h - ip - (o.credit ? 22*u : 0);
    if(o.credit) drawAbsender(g, o.credit, x0, footY, 20*u, "#ffffff");

    /* Übersichtskarte */
    let legendBottom = footY - 14*u;
    if(inset){
      const IW = sideInner.w, IH = L.portrait ? S.h - 2*ip : sideInner.h;
      const IX = L.portrait ? S.x + S.w - ip - IW : x0, IY = L.portrait ? S.y + ip : footY - 16*u - IH;
      g.save(); g.beginPath(); g.roundRect(IX, IY, IW, IH, 10*u); g.clip(); g.drawImage(inset.m.getCanvas(), IX, IY, IW, IH); g.restore();
      g.strokeStyle = "rgba(255,255,255,0.16)"; g.lineWidth = 1.5*u; g.beginPath(); g.roundRect(IX, IY, IW, IH, 10*u); g.stroke();
      drawInsetMark(IX, IY, IW, IH);
      if(!L.portrait) legendBottom = IY - 14*u;
    }

    /* Legende */
    if(o.legend !== false){
      const rowH = 22*u, cols = L.portrait ? 2 : 1, cw = (colW - (cols-1)*16*u) / cols;
      const list = legendeListe(Math.max(0, Math.floor((legendBottom - y) / rowH)) * cols), rows = Math.ceil(list.length / cols);
      for(let i=0;i<list.length;i++){ const col = Math.floor(i / rows), row = i % rows; await drawLegendRow(g, list[i], x0 + col*(cw+16*u), y + row*rowH, u, cw); }
    }

    }

    const type = o.format==="jpg" ? "image/jpeg" : "image/png";
    const blob = await new Promise((res,rej)=>{ try{ out.toBlob(b=>b?res(b):rej(new Error("leer")), type, 0.92); }catch(e){ rej(e); } });
    return {blob, width:L.TW, height:L.TH};
  } finally {
    main.done(); if(inset) inset.done();
  }
}

function emptyData(){ return {version:1, aktualisiert:null, elemente:[]}; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

window.Karte = {impTeil, istNeu, changeCutoff, snapInsert, introRings, markerScale, SYM_GROESSE, BILDER, medienHTML, exportWeekVideo, exportGainVideo, weekChanges, videoMime, canVideo, setRefDate, standSummary, SEITE, changes, gewinne, gruppen, ensureCids, changeArea, changeBounds, STYLES, START, SIDES, UNITS, ECHELONS, sidcOf, symbolSVG, describe, lineKm, areaKm2, toFeatures,
  addDataLayers, DATA_LAYERS, createMap, symbolMarker, emptyData, esc, applyTheme, exportImage, exportLayout, farbe, loadImport, replaceFront, nearestEdge, applyFrontEdit, undoFrontEdit, setImportData, refreshImport, importData: ()=>importData, importMeta: ()=>importData && importData.meta};
})();
