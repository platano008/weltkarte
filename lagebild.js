/* Lagebild für den Editor: die Ukraine als Feld aus kleinen 3D-Säulen auf der Satellitenkarte.
   Weiß = ukrainisch, grau = Grauzone, rot = russisch kontrolliert (an der Front heller und höher),
   leuchtend = Gewinne der letzten Tage.
   Lagebild.rechnen(lage)  baut die Säulen aus den Lagedaten (Bogen.laden()) und dem Umriss der Ukraine
                           und liefert Kennzahlen zurück.
   Lagebild.ebenen(map)    hängt die Säulen an eine Karte (bei jedem Stilwechsel erneut aufrufen).
   Lagebild.zeitraum(map, tage)  zeigt nur Gewinne der letzten „tage“ Tage. */
(function(){
  const DX = .11, DY = .075, KM = 111.32;            // Zellgröße in Grad, gut 8 × 8 km
  let zellen = null, gewinne = null, tage = 30;
  const STAEDTE = [["Kiew",30.52,50.45],["Lwiw",24.03,49.84],["Odessa",30.73,46.48],["Charkiw",36.23,49.99],["Dnipro",35.05,48.46],["Saporischschja",35.14,47.84],
    ["Donezk",37.8,48.0],["Luhansk",39.31,48.57],["Mariupol",37.55,47.1],["Cherson",32.62,46.64],["Mykolajiw",31.99,46.97],["Sumy",34.8,50.91],["Tschernihiw",31.29,51.5],
    ["Poltawa",34.55,49.59],["Winnyzja",28.47,49.23],["Simferopol",34.1,44.95],["Schytomyr",28.66,50.25],["Kropywnyzkyj",32.26,48.51]];
  const mitSchrift = new WeakSet();
  const warten = [];

  /* Punkt in Ring (Strahlverfahren); Ringe als [[x,y], …] mit vorab berechneter Box */
  const box = r=>{ let a = 180, b = 90, c = -180, d = -90; for(const [x,y] of r){ if(x < a) a = x; if(y < b) b = y; if(x > c) c = x; if(y > d) d = y; } return [a,b,c,d]; };
  function imRing(x, y, r){ let drin = false; for(let i = 0, j = r.length - 1; i < r.length; j = i++){ const [xi,yi] = r[i], [xj,yj] = r[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) drin = !drin; } return drin; }
  const form = ringe=>({ringe, b:box(ringe[0])});
  const drin = (x, y, f)=>x >= f.b[0] && x <= f.b[2] && y >= f.b[1] && y <= f.b[3] && imRing(x, y, f.ringe[0]) && !f.ringe.slice(1).some(h=>imRing(x, y, h));
  const flaechen = g=>g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  const rausch = (i, j)=>{ let h = (i * 374761393 + j * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const quadrat = (x, y, s)=>[[[x - s*DX, y - s*DY], [x + s*DX, y - s*DY], [x + s*DX, y + s*DY], [x - s*DX, y + s*DY], [x - s*DX, y - s*DY]]];
  const mischen = (a, b, t)=>"#" + [0,1,2].map(k=>Math.round(parseInt(a.substr(1 + 2*k, 2), 16) * (1 - t) + parseInt(b.substr(1 + 2*k, 2), 16) * t).toString(16).padStart(2, "0")).join("");

  async function rechnen(lage){
    const land = await fetch("daten/laender.json").then(r=>r.json());
    const ua = land.ua.map(f=>{ const r = []; for(let i = 0; i < f.length; i += 2) r.push([f[i], f[i+1]]); return form([r]); });
    /* Flächen wie auf der Karte einteilen (gleiche Regeln wie karte.js) */
    const rus = [], grau = [], ukr = [];
    for(const f of lage.daten.features || []){
      const p = f.properties || {}; if(p.art !== "flaeche" || !f.geometry || p.ebene === "base") continue;
      const istUkr = p.ebene === "ukraine-terr" || p.ebene === "gray-zone" || p.fuellung === "#0070c0";
      const istRus = !istUkr && (p.ebene === "russian-terr" || /^#[ef]/i.test(p.fuellung || ""));
      for(const q of flaechen(f.geometry)){ if(p.ebene === "gray-zone") grau.push(form(q)); else if(istUkr) ukr.push(form(q)); else if(istRus) rus.push(form(q)); }
    }
    /* Raster über die Ukraine legen */
    const b = ua.reduce((a, f)=>[Math.min(a[0], f.b[0]), Math.min(a[1], f.b[1]), Math.max(a[2], f.b[2]), Math.max(a[3], f.b[3])], [180, 90, -180, -90]);
    const ni = Math.ceil((b[2] - b[0]) / DX), nj = Math.ceil((b[3] - b[1]) / DY), feld = new Int8Array(ni * nj).fill(-1);
    const flaecheVon = y=>DX * KM * Math.cos(y * Math.PI / 180) * DY * 110.57;
    const km = {ru:0, ua:0, grau:0};
    for(let j = 0; j < nj; j++) for(let i = 0; i < ni; i++){
      const x = b[0] + (i + .5) * DX, y = b[1] + (j + .5) * DY;
      if(!ua.some(f=>drin(x, y, f))) continue;
      /* Vorrang: russisch, dann ukrainische Flächen (liegen auf der Karte über der Grauzone), dann Grauzone */
      const s = rus.some(f=>drin(x, y, f)) ? 2 : ukr.some(f=>drin(x, y, f)) ? 0 : grau.some(f=>drin(x, y, f)) ? 1 : 0;
      feld[j * ni + i] = s; km[["ua","grau","ru"][s]] += flaecheVon(y);
    }
    /* Nähe zur Front: russische Zellen mit ukrainischen oder grauen Nachbarn im Umkreis von 3 Zellen */
    const front = (i, j)=>{ for(let dj = -3; dj <= 3; dj++) for(let di = -3; di <= 3; di++){ const a = i + di, c = j + dj; if(a < 0 || c < 0 || a >= ni || c >= nj) continue; const v = feld[c * ni + a]; if(v === 0 || v === 1) return 1 - Math.hypot(di, dj) / 4.3; } return 0; };
    const z = [];
    for(let j = 0; j < nj; j++) for(let i = 0; i < ni; i++){
      const s = feld[j * ni + i]; if(s < 0) continue;
      const x = b[0] + (i + .5) * DX, y = b[1] + (j + .5) * DY, n = rausch(i, j);
      let h, c;
      if(s === 2){ const fr = Math.max(0, front(i, j)); h = 9000 + n * 9000 + fr * 26000; c = mischen(mischen("#8f1f2b", "#d8333f", n), "#ff7a6e", fr); }
      else if(s === 1){ h = 6000 + n * 3000; c = mischen("#77776f", "#9b9b92", n); }
      else { h = 2500 + n * 3500; c = mischen("#bdb6aa", "#f1ede6", n); }
      z.push({type:"Feature", properties:{h:Math.round(h), c}, geometry:{type:"Polygon", coordinates:quadrat(x, y, .39)}});
    }
    zellen = {type:"FeatureCollection", features:z};
    /* Gewinne: die Zelle unter jeder veränderten Fläche, mit Alter in Tagen */
    const heute = Date.now(), g = [];
    for(const f of lage.daten.features || []){
      const p = f.properties || {}; if(p.art !== "aenderung" || !f.geometry || p.alt) continue;
      const t = Math.max(0, Math.floor((heute - new Date((p.datum || "").slice(0, 10) + "T12:00:00")) / 864e5)); if(isNaN(t)) continue;
      const pts = flaechen(f.geometry).flatMap(q=>q[0]), cx = pts.reduce((s, q)=>s + q[0], 0) / pts.length, cy = pts.reduce((s, q)=>s + q[1], 0) / pts.length;
      const i = Math.floor((cx - b[0]) / DX), j = Math.floor((cy - b[1]) / DY), x = b[0] + (i + .5) * DX, y = b[1] + (j + .5) * DY;
      g.push({type:"Feature", properties:{t, c:p.richtung === "ua" ? "#8fd0ff" : p.richtung === "ru" ? "#ffe2d6" : "#ffffff"}, geometry:{type:"Polygon", coordinates:quadrat(x, y, .46)}});
    }
    gewinne = {type:"FeatureCollection", features:g};
    warten.splice(0).forEach(ebenen);
    return km;
  }

  function ebenen(map){
    if(!zellen){ if(!warten.includes(map)) warten.push(map); return; }
    if(!map.isReady || !map.isReady()) return;
    /* Satellitenbild abdunkeln, Schrift und flache Lagedaten ausblenden: nur Umrisse und Säulen bleiben */
    for(const l of map.getStyle().layers){
      if(l.type === "raster") try{ map.setPaintProperty(l.id, "raster-brightness-max", .5); map.setPaintProperty(l.id, "raster-saturation", -.35); }catch(e){}
      if(l.type === "symbol" || /^imp-|^ru-/.test(l.id)) try{ map.setLayoutProperty(l.id, "visibility", "none"); }catch(e){}
    }
    if(!mitSchrift.has(map)){ mitSchrift.add(map);
      STAEDTE.forEach(([n, x, y])=>{ const e = document.createElement("span"); e.className = "lb-stadt"; e.textContent = n; new maplibregl.Marker({element:e, anchor:"bottom"}).setLngLat([x, y]).addTo(map); }); }
    if(map.getSource("lb-zellen")){ map.getSource("lb-zellen").setData(zellen); map.getSource("lb-gewinne").setData(gewinne); return; }
    map.addSource("lb-zellen", {type:"geojson", data:zellen});
    map.addSource("lb-gewinne", {type:"geojson", data:gewinne});
    map.addLayer({id:"lb-zellen", type:"fill-extrusion", source:"lb-zellen", paint:{"fill-extrusion-color":["get","c"], "fill-extrusion-height":["get","h"], "fill-extrusion-opacity":.94, "fill-extrusion-vertical-gradient":true}});
    map.addLayer({id:"lb-gewinne", type:"fill-extrusion", source:"lb-gewinne", filter:["<=", ["get","t"], tage], paint:{"fill-extrusion-color":["get","c"], "fill-extrusion-height":62000, "fill-extrusion-opacity":.96}});
  }
  function zeitraum(map, t){ tage = t; try{ if(map.getLayer("lb-gewinne")) map.setFilter("lb-gewinne", ["<=", ["get","t"], tage]); }catch(e){} }

  window.Lagebild = {rechnen, ebenen, zeitraum};
})();
