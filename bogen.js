/* Kartenbogen: die Gebietsgewinne als aufgefächerte Karten auf einem Bogen.
   Bogen.laden()            holt die Gewinne aus import/lage.geojson (neueste zuerst); daten enthält die ganze Datei.
   Bogen.bauen(box, L, opt) zeichnet den Bogen in box. Die Lage passt sich an: in breiten Flächen liegt der Bogen
                            waagerecht, in schmalen, hohen Spalten senkrecht.
   opt.ziel                 Link-Ziel der Karten (z. B. "_blank").
   opt.lage                 "x" oder "y" erzwingt waagerecht bzw. senkrecht (sonst automatisch).
   Bedienung: ziehen, Mausrad, Pfeiltasten oder auf eine Karte tippen; ein Tipp auf die vordere Karte öffnet sie auf der Karte. */
(function(){
  const SEITE = {ru:"Russischer Gewinn", ua:"Ukrainischer Gewinn", grau:"Neue Grauzone"}, KURZ = {ru:"Russland", ua:"Ukraine", grau:"Grauzone"};
  const nf = new Intl.NumberFormat("de-DE", {maximumFractionDigits:1});
  const esc = s=>String(s == null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const datum = d=>{ const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : (d || "–"); };
  const monat = d=>{ const t = new Date((d || "").slice(0, 7) + "-15T12:00:00"); return isNaN(t) ? "Ohne Datum" : t.toLocaleDateString(document.documentElement.lang === "en" ? "en-GB" : "de-DE", {month:"long", year:"numeric"}); };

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
        km2:polys(f.geometry).reduce((t,q)=>t + flaeche(q[0]), 0)}; }).sort((a,b)=>b.d.localeCompare(a.d));
    return {meta:d.meta || {}, liste, daten:d};
  }

  function bauen(huelle, L, opt){
    opt = opt || {};
    if(!L.length){ huelle.innerHTML = '<div class="b-leer">Keine Gewinne eingetragen.</div>'; return; }
    /* jedes Mal ein frisches Element, damit beim Neuzeichnen (z. B. Filter) keine alten Zuhörer übrig bleiben */
    const box = document.createElement("div"); box.className = "bogen"; box.tabIndex = 0; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Gewinne – mit Pfeiltasten blättern");
    const ziel = opt.ziel ? ` target="${opt.ziel}" rel="noopener"` : "";
    box.innerHTML = '<svg class="b-skala" viewBox="0 0 400 70" aria-hidden="true"><path class="b-bahn" d="M14 64Q200 -18 386 64"/><g class="b-striche"></g><g class="b-knauf"><circle r="11"/><path d="M-3.5-3l-3 3 3 3M3.5-3l3 3-3 3"/></g></svg>'
      + '<div class="b-buehne"><div class="b-ring">' + L.map((x, i)=>`<a class="bk ${x.r}" href="karte.html#chg=${encodeURIComponent(x.cid)}"${ziel} data-i="${i}" draggable="false">
        <span class="bk-kopf"><i class="fl ${x.r}" aria-hidden="true"></i><small>${datum(x.d)}</small></span>
        <span class="bk-name">${esc(x.name)}</span><span class="bk-kurz">${KURZ[x.r]}</span>${x.dir ? `<span class="bk-dir">${esc(x.dir)}</span>` : ""}
        <span class="bk-km">${nf.format(x.km2)}<span>km²</span></span><span class="bk-los">Auf der Karte ansehen →</span></a>`).join("") + "</div></div>"
      + '<div class="b-nav"><button class="b-pfeil" data-r="-1" aria-label="Neuer">‹</button><span class="b-stand" aria-live="polite"></span><button class="b-pfeil" data-r="1" aria-label="Älter">›</button></div>';
    huelle.replaceChildren(box);
    const buehne = box.querySelector(".b-buehne"), karten = [...box.querySelectorAll(".bk")], stand = box.querySelector(".b-stand"), knauf = box.querySelector(".b-knauf"), n = L.length;
    /* Striche auf der Skala, einer pro Eintrag */
    const kurve = t=>({x:(1-t)*(1-t)*14 + 2*(1-t)*t*200 + t*t*386, y:(1-t)*(1-t)*64 + 2*(1-t)*t*(-18) + t*t*64});
    box.querySelector(".b-striche").innerHTML = L.map((_, i)=>{ const p = kurve(n > 1 ? i/(n-1) : .5); return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2"/>`; }).join("");

    const ring = box.querySelector(".b-ring");
    let pos = 0, soll = 0, lauf = 0, senkrecht = false, W = 180, H = 240, R = 0, A = 0, vorn = -1;
    function mass(){
      const b = buehne.getBoundingClientRect();
      senkrecht = opt.lage ? opt.lage === "y" : b.width < 440 && b.height > 360; box.classList.toggle("senk", senkrecht);
      if(senkrecht){   /* senkrecht: Karten sitzen auf einer Walze, die sich um die waagerechte Achse dreht */
        W = b.width - 32; H = 62; R = Math.max(120, b.height * .47); A = 2 * Math.atan(H * .56 / R) * 180 / Math.PI;
        ring.style.transform = `translateZ(${-R}px)`;
      } else { H = Math.min(b.height - 50, 330); W = Math.round(H * .74); ring.style.transform = ""; }
      box.style.setProperty("--w", W + "px"); box.style.setProperty("--h", H + "px");
    }
    function setzen(){
      const s0 = Math.round(Math.min(Math.max(pos, 0), n - 1));
      karten.forEach((k, i)=>{
        const d = i - pos, a = Math.abs(d), s = Math.sign(d), nah = Math.min(a, 1), weit = Math.max(0, a - 1);
        if(senkrecht){
          const w = d * A, weg = Math.abs(w) > 84;
          k.style.transform = `rotateX(${-w}deg) translateZ(${R}px)`;
          k.style.zIndex = 1000 - Math.round(a * 10); k.style.opacity = weg ? 0 : Math.cos(w * Math.PI / 180) ** .6; k.style.visibility = weg ? "hidden" : "";
          k.tabIndex = i === s0 ? 0 : -1; return;
        }
        const ab = s * (nah * W * .78 + weit * W * .24), dreh = s * (nah * 58 + weit * 2.6), tief = -(nah * W * .5 + weit * W * .1), bogen = Math.min(a * a * 5, 70);
        k.style.transform = `translate3d(${ab}px,${bogen}px,${tief}px) rotateY(${-dreh}deg)`;
        k.style.zIndex = 1000 - Math.round(a * 10);
        k.style.opacity = a > 9 ? 0 : Math.max(0, 1 - Math.max(0, a - 5) * .22);
        k.style.visibility = a > 10 ? "hidden" : "";
        k.tabIndex = i === s0 ? 0 : -1;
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
      if(gezogen){ soll = Math.min(Math.max(zug.s - dd / (senkrecht ? H * 1.1 : W * .45), -.4), n - .6); if(!lauf) lauf = requestAnimationFrame(schritt); } });
    const los = ()=>{ if(!zug) return; zug = null; if(gezogen) zu(Math.round(soll)); };
    buehne.addEventListener("pointerup", los); buehne.addEventListener("pointercancel", los);
    /* Tippen: hintere Karte nach vorn holen, vordere öffnen */
    box.addEventListener("click", e=>{ const k = e.target.closest(".bk"); if(!k) return;
      if(gezogen){ e.preventDefault(); gezogen = false; return; }
      const i = +k.dataset.i; if(i !== vorn){ e.preventDefault(); zu(i); } });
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
  window.Bogen = {laden, bauen, nf, datum};
})();
