/* Gewinne als Ordner: hinten die farbige Mappe mit Reiter, darin ein Blatt mit dem Satellitenbild der Stelle,
   vorn eine Milchglas-Klappe mit den Angaben.
   Bogen.laden()             holt die Gewinne aus import/lage.geojson (neueste zuerst); daten enthält die ganze Datei.
   Bogen.bauen(box, L, opt)  stellt die Ordner im Bogen auf. In breiten Flächen liegt der Bogen waagerecht,
                             in schmalen, hohen Spalten als senkrechte Walze. opt.lage "x"/"y" erzwingt eine Lage.
                             Ein Tipp holt einen Ordner nach vorn, ein Tipp auf den vorderen öffnet ihn groß.
   Bogen.ordner(x, W, H, knoepfe)  HTML eines Ordners in genau W × H Pixeln (auch für die Karte).
   Bogen.oeffnen(x)          zeigt einen Ordner groß mit „Zur Karte“: dann klappt er auf, das Satellitenbild füllt
                             den Bildschirm und die Karte öffnet sich an dieser Stelle. */
(function(){
  const SEITE = {ru:"Russischer Gewinn", ua:"Ukrainischer Gewinn", grau:"Neue Grauzone"};
  const FARBE = {ru:["#e0384b", "#8d1426"], ua:["#3a8cf0", "#163e8e"], grau:["#9a9a9a", "#454545"]};
  const KACHEL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/";
  const nf = new Intl.NumberFormat("de-DE", {maximumFractionDigits:1});
  const esc = s=>String(s == null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const datum = d=>{ const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : (d || "–"); };
  const monat = d=>{ const t = new Date((d || "").slice(0, 7) + "-15T12:00:00"); return isNaN(t) ? "Ohne Datum" : t.toLocaleDateString(document.documentElement.lang === "en" ? "en-GB" : "de-DE", {month:"long", year:"numeric"}); };
  const z1 = n=>Math.round(n * 10) / 10;

  /* Fläche und Kennung genauso wie auf der Karte, damit der Link genau diese Stelle öffnet */
  function flaeche(ring){ if(ring.length < 3) return 0; const r = Math.PI/180, R = 6371; let s = 0;
    for(let i = 0; i < ring.length; i++){ const [x1,y1] = ring[i], [x2,y2] = ring[(i+1) % ring.length]; s += (x2-x1)*r*(2 + Math.sin(y1*r) + Math.sin(y2*r)); }
    return Math.abs(s*R*R/2); }
  const polys = g=>g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  function cid(f){ if(f.properties.cid) return f.properties.cid;
    const r = f.geometry.type === "Polygon" ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    let h = 0; const s = (f.properties.datum || "") + JSON.stringify(r[0]) + r.length; for(let i = 0; i < s.length; i++) h = (h*31 + s.charCodeAt(i)) >>> 0;
    return "c" + h.toString(36); }
  async function laden(){
    const d = await fetch("import/lage.geojson", {cache:"no-cache"}).then(r=>r.json());
    const liste = (d.features || []).filter(f=>f.properties && f.properties.art === "aenderung" && f.geometry && !f.properties.alt).map(f=>{
      const p = f.properties, r = SEITE[p.richtung] ? p.richtung : "grau";
      return {cid:cid(f), r, d:p.datum || "", name:p.name || SEITE[r], dir:p.direktion ? (/richtung/i.test(p.direktion) ? p.direktion : p.direktion + "-Richtung") : "",
        km2:polys(f.geometry).reduce((t,q)=>t + flaeche(q[0]), 0), geo:f.geometry}; }).sort((a,b)=>b.d.localeCompare(a.d));
    return {meta:d.meta || {}, liste, daten:d};
  }

  /* ---------- Ordner ---------- */
  /* Verläufe für die Mappen einmal pro Seite anlegen */
  function verlaeufe(){
    if(document.getElementById("o-ru")) return;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true"); s.style.position = "absolute";
    s.innerHTML = "<defs>" + Object.entries(FARBE).map(([k, [a, b]])=>`<linearGradient id="o-${k}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("") + "</defs>";
    document.body.appendChild(s);
  }
  /* Umrisse: hinten die Mappe mit Reiter rechts oben, vorn die Klappe, links etwas höher (wie ein echter Ordner) */
  function pfade(W, H){
    const r = Math.min(18, W * .065), t = Math.max(9, H * .07), s = Math.min(28, W * .1), xs = W - W * .42 - s;
    const hinten = `M0 ${z1(t + r)}Q0 ${z1(t)} ${z1(r)} ${z1(t)}L${z1(xs)} ${z1(t)}C${z1(xs + s * .55)} ${z1(t)} ${z1(xs + s * .45)} 0 ${z1(xs + s)} 0L${z1(W - r)} 0Q${W} 0 ${W} ${z1(r)}L${W} ${z1(H - r)}Q${W} ${H} ${z1(W - r)} ${H}L${z1(r)} ${H}Q0 ${H} 0 ${z1(H - r)}Z`;
    const ft = Math.round(H * .4), fh = H - ft, d = Math.max(7, fh * .1), fw = W * .46;
    const vorne = `M0 ${z1(r)}Q0 0 ${z1(r)} 0L${z1(fw)} 0C${z1(fw + s * .55)} 0 ${z1(fw + s * .45)} ${z1(d)} ${z1(fw + s)} ${z1(d)}L${z1(W - r)} ${z1(d)}Q${W} ${z1(d)} ${W} ${z1(d + r)}L${W} ${z1(fh - r)}Q${W} ${fh} ${z1(W - r)} ${fh}L${z1(r)} ${fh}Q0 ${fh} 0 ${z1(fh - r)}Z`;
    return {hinten, vorne, t, ft, fh, d};
  }
  /* Satellitenbild der Stelle aus Kacheln, darüber der Umriss des Gewinns */
  function satellit(geo, sw, sh, r){
    const ringe = polys(geo || {}).map(p=>p[0]).filter(x=>x && x.length > 2); if(!ringe.length) return "";
    const X = (lon, z)=>(lon + 180) / 360 * 256 * 2 ** z;
    const Y = (lat, z)=>{ const s = Math.sin(lat * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
    const alle = ringe.flat(), lo = alle.map(p=>p[0]), la = alle.map(p=>p[1]);
    const b = [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)];
    let z = 16; while(z > 6 && (X(b[2], z) - X(b[0], z) > sw * .5 || Y(b[1], z) - Y(b[3], z) > sh * .5)) z--;
    const x0 = (X(b[0], z) + X(b[2], z)) / 2 - sw / 2, y0 = (Y(b[3], z) + Y(b[1], z)) / 2 - sh / 2;
    let kacheln = "";
    for(let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + sh) / 256); ty++) for(let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + sw) / 256); tx++)
      kacheln += `<img src="${KACHEL}${z}/${ty}/${tx}" style="left:${z1(tx * 256 - x0)}px;top:${z1(ty * 256 - y0)}px" alt="" loading="lazy" draggable="false">`;
    const d = ringe.map(ring=>"M" + ring.map(p=>z1(X(p[0], z) - x0) + " " + z1(Y(p[1], z) - y0)).join("L") + "Z").join("");
    return kacheln + `<svg viewBox="0 0 ${z1(sw)} ${z1(sh)}" aria-hidden="true"><path class="o-umriss ${r}" d="${d}"/></svg>`;
  }
  function ordner(x, W, H, knoepfe){
    verlaeufe();
    const p = pfade(W, H), bx = Math.round(W * .06), by = Math.round(p.t + 7), sw = W - 2 * bx, sh = Math.round(H * .62), bild = satellit(x.geo, sw, sh, x.r);
    const unter = [datum(x.d), x.dir].filter(Boolean).map(esc).join(" · ");
    return `<span class="o ${x.r}" style="--ow:${W};width:${W}px;height:${H}px">
      <svg class="o-hinten" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${p.hinten}" fill="url(#o-${x.r})"/></svg>
      <span class="o-blatt" style="left:${bx}px;top:${by}px;width:${sw}px;height:${sh}px">${bild}<small class="o-quelle">Esri</small></span>
      <span class="o-vorne" style="top:${p.ft}px;height:${p.fh}px;clip-path:path('${p.vorne}')">
        <span class="o-frost" style="left:${bx}px;top:${by - p.ft}px;width:${sw}px;height:${sh}px">${bild}</span>
        <span class="o-inhalt" style="padding-top:${Math.round(p.d + W * .035)}px">
          <span class="o-titel">${esc(x.name)}</span><span class="o-unter">${unter}</span>
          <span class="o-unten"><span class="o-km">${nf.format(x.km2 || 0)}<small> km²</small></span>${knoepfe || ""}</span>
        </span>
      </span>
      <svg class="o-rand" style="top:${p.ft}px" width="${W}" height="${p.fh}" viewBox="0 0 ${W} ${p.fh}" aria-hidden="true"><path d="${p.vorne}"/></svg>
    </span>`;
  }

  /* ---------- Ordner groß öffnen, „Zur Karte“ ---------- */
  function oeffnen(x){
    const W = Math.min(560, innerWidth - 32), H = Math.round(W * .72), vorher = document.activeElement;
    const m = document.createElement("div"); m.className = "o-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", x.name);
    m.innerHTML = `<button class="o-schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="o-gross">`
      + ordner(x, W, H, `<a class="o-zur" href="karte.html#chg=${encodeURIComponent(x.cid)}">Zur Karte<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`) + "</div>";
    document.body.appendChild(m); document.documentElement.classList.add("o-offen");
    const zu = ()=>{ m.classList.add("weg"); document.documentElement.classList.remove("o-offen"); removeEventListener("keydown", taste); setTimeout(()=>m.remove(), 260); if(vorher && vorher.focus) vorher.focus({preventScroll:true}); };
    const taste = e=>{ if(e.key === "Escape") zu(); };
    addEventListener("keydown", taste);
    m.querySelector(".o-schliessen").onclick = zu;
    m.addEventListener("click", e=>{ if(e.target === m) zu(); });
    const zur = m.querySelector(".o-zur"); zur.focus({preventScroll:true});
    zur.addEventListener("click", e=>{
      if(e.metaKey || e.ctrlKey || e.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      /* Klappe fällt weg, das Blatt mit dem Satellitenbild wächst auf den ganzen Bildschirm, dann zur Karte */
      const blatt = m.querySelector(".o-blatt"), r = blatt.getBoundingClientRect();
      const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.04;
      m.classList.add("los");
      blatt.style.transform = `translate(${z1(innerWidth / 2 - r.left - r.width / 2)}px,${z1(innerHeight / 2 - r.top - r.height / 2)}px) scale(${s.toFixed(3)})`;
      setTimeout(()=>{ location.href = zur.href; }, 900);
    });
  }

  /* ---------- Bogen ---------- */
  function bauen(huelle, L, opt){
    opt = opt || {};
    if(!L.length){ huelle.innerHTML = '<div class="b-leer">Keine Gewinne eingetragen.</div>'; return; }
    /* jedes Mal ein frisches Element, damit beim Neuzeichnen (z. B. Filter) keine alten Zuhörer übrig bleiben */
    const box = document.createElement("div"); box.className = "bogen"; box.tabIndex = 0; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Gewinne – mit Pfeiltasten blättern");
    box.innerHTML = '<svg class="b-skala" viewBox="0 0 400 70" aria-hidden="true"><path class="b-bahn" d="M14 64Q200 -18 386 64"/><g class="b-striche"></g><g class="b-knauf"><circle r="11"/><path d="M-3.5-3l-3 3 3 3M3.5-3l3 3-3 3"/></g></svg>'
      + '<div class="b-buehne"><div class="b-ring">' + L.map((x, i)=>`<a class="bk" href="karte.html#chg=${encodeURIComponent(x.cid)}" data-i="${i}" draggable="false" aria-label="${esc(x.name)}, ${datum(x.d)}"></a>`).join("") + "</div></div>"
      + '<div class="b-nav"><button class="b-pfeil" data-r="-1" aria-label="Neuer">‹</button><span class="b-stand" aria-live="polite"></span><button class="b-pfeil" data-r="1" aria-label="Älter">›</button></div>';
    huelle.replaceChildren(box);
    const buehne = box.querySelector(".b-buehne"), ring = box.querySelector(".b-ring"), karten = [...box.querySelectorAll(".bk")], stand = box.querySelector(".b-stand"), knauf = box.querySelector(".b-knauf"), n = L.length;
    /* Striche auf der Skala, einer pro Eintrag */
    const kurve = t=>({x:(1-t)*(1-t)*14 + 2*(1-t)*t*200 + t*t*386, y:(1-t)*(1-t)*64 + 2*(1-t)*t*(-18) + t*t*64});
    box.querySelector(".b-striche").innerHTML = L.map((_, i)=>{ const p = kurve(n > 1 ? i/(n-1) : .5); return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2"/>`; }).join("");
    const KNOPF = '<span class="o-auf" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>';

    let pos = 0, soll = 0, lauf = 0, senkrecht = false, W = 0, H = 0, R = 0, A = 0, vorn = -1;
    function mass(){
      const b = buehne.getBoundingClientRect(), w0 = W, h0 = H;
      senkrecht = opt.lage ? opt.lage === "y" : b.width < 440 && b.height > 360; box.classList.toggle("senk", senkrecht);
      if(senkrecht){   /* senkrecht: die Ordner sitzen auf einer Walze, die sich um die waagerechte Achse dreht */
        W = Math.round(Math.min(b.width - 28, 330)); H = Math.round(W * .6); R = Math.max(150, b.height * .5); A = 2 * Math.atan(H * .5 / R) * 180 / Math.PI;
        ring.style.transform = `translateZ(${-R}px)`;
      } else { H = Math.round(Math.min(b.height - 40, 250)); W = Math.round(H * 1.3); ring.style.transform = ""; }
      box.style.setProperty("--w", W + "px"); box.style.setProperty("--h", H + "px");
      if(W !== w0 || H !== h0) karten.forEach((k, i)=>{ k.innerHTML = ordner(L[i], W, H, KNOPF); });
    }
    function setzen(){
      const s0 = Math.round(Math.min(Math.max(pos, 0), n - 1));
      karten.forEach((k, i)=>{
        const d = i - pos, a = Math.abs(d), s = Math.sign(d), nah = Math.min(a, 1), weit = Math.max(0, a - 1);
        k.style.zIndex = 1000 - Math.round(a * 10); k.tabIndex = i === s0 ? 0 : -1;
        if(senkrecht){
          const w = d * A, weg = Math.abs(w) > 84;
          k.style.transform = `rotateX(${-w}deg) translateZ(${R}px)`;
          k.style.opacity = weg ? 0 : Math.cos(w * Math.PI / 180) ** .6; k.style.visibility = weg ? "hidden" : ""; return;
        }
        const ab = s * (nah * W * .7 + weit * W * .2), dreh = s * (nah * 55 + weit * 2.6), tief = -(nah * W * .45 + weit * W * .1), bogen = Math.min(a * a * 5, 70);
        k.style.transform = `translate3d(${ab}px,${bogen}px,${tief}px) rotateY(${-dreh}deg)`;
        k.style.opacity = a > 9 ? 0 : Math.max(0, 1 - Math.max(0, a - 5) * .22);
        k.style.visibility = a > 10 ? "hidden" : "";
      });
      const p = kurve(n > 1 ? Math.min(Math.max(pos, 0), n - 1) / (n - 1) : .5); knauf.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      if(s0 !== vorn){ if(karten[vorn]) karten[vorn].classList.remove("vorn"); vorn = s0; karten[vorn].classList.add("vorn"); stand.textContent = `${monat(L[vorn].d)} · ${vorn + 1} von ${n}`; }
    }
    function schritt(){ pos += (soll - pos) * .16; if(Math.abs(soll - pos) < .002) pos = soll; setzen(); lauf = pos !== soll ? requestAnimationFrame(schritt) : 0; }
    function zu(i){ soll = Math.min(Math.max(i, 0), n - 1); if(!lauf) lauf = requestAnimationFrame(schritt); }

    /* Ziehen */
    let zug = null, gezogen = false;
    buehne.addEventListener("pointerdown", e=>{ if(e.button) return; zug = {x:e.clientX, y:e.clientY, s:soll, id:e.pointerId}; gezogen = false; });
    buehne.addEventListener("pointermove", e=>{ if(!zug || e.pointerId !== zug.id) return;
      const dd = senkrecht ? e.clientY - zug.y : e.clientX - zug.x;
      if(!gezogen && Math.abs(dd) > 6){ gezogen = true; try{ buehne.setPointerCapture(e.pointerId); }catch(_){} }
      if(gezogen){ soll = Math.min(Math.max(zug.s - dd / (senkrecht ? H * 1.1 : W * .4), -.4), n - .6); if(!lauf) lauf = requestAnimationFrame(schritt); } });
    const los = ()=>{ if(!zug) return; zug = null; if(gezogen) zu(Math.round(soll)); };
    buehne.addEventListener("pointerup", los); buehne.addEventListener("pointercancel", los);
    /* Tippen: hinteren Ordner nach vorn holen, vorderen groß öffnen (mit Strg/⌘ geht der Link direkt auf) */
    box.addEventListener("click", e=>{ const k = e.target.closest(".bk"); if(!k) return;
      if(gezogen){ e.preventDefault(); gezogen = false; return; }
      if(e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); const i = +k.dataset.i; if(i !== vorn) zu(i); else oeffnen(L[i]); });
    box.querySelectorAll(".b-pfeil").forEach(b=>b.onclick = ()=>zu(Math.round(soll) + +b.dataset.r));
    /* Mausrad: in Rasten blättern */
    let rad = 0, radT = 0;
    buehne.addEventListener("wheel", e=>{ const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if(!v) return;
      e.preventDefault(); rad += v; clearTimeout(radT); radT = setTimeout(()=>{ rad = 0; }, 160);
      if(Math.abs(rad) >= 40){ zu(Math.round(soll) + Math.sign(rad)); rad = 0; } }, {passive:false});
    box.addEventListener("keydown", e=>{ const r = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[e.key]; if(!r) return;
      e.preventDefault(); zu(Math.round(soll) + r); requestAnimationFrame(()=>{ if(box.contains(document.activeElement) && karten[vorn]) karten[vorn].focus({preventScroll:true}); }); });

    mass(); setzen();
    try{ const ro = new ResizeObserver(()=>{ if(!box.isConnected){ ro.disconnect(); return; } mass(); setzen(); }); ro.observe(buehne); }catch(e){ addEventListener("resize", ()=>{ if(box.isConnected){ mass(); setzen(); } }); }
    return {zu};
  }
  window.Bogen = {laden, bauen, ordner, oeffnen, nf, datum};
})();
