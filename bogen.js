/* Gewinne als Ordner, gebündelt nach Updates (alle Bewegungen, die zusammen gepostet wurden).
   Bogen.laden()              holt die Gewinne aus import/lage.geojson (neueste zuerst); daten enthält die ganze Datei.
   Bogen.updates(L)           fasst Gewinne zu Updates zusammen (gleiche Gruppe, sonst gleiches Datum).
   Bogen.bauen(box, U, opt)   stellt die Updates als Ordner im Bogen auf; darunter liegen die Ordner aller Bewegungen
                              des vorderen Updates. In breiten Flächen liegt der Bogen waagerecht, in schmalen, hohen
                              Spalten als senkrechte Walze. opt.lage "x"/"y" erzwingt eine Lage.
   Bogen.ordner(x, W, H, k)   HTML eines Gewinn-Ordners in W × H Pixeln (auch für die Karte), k = Knöpfe auf der Klappe.
   Bogen.oeffnen(x)           zeigt einen Gewinn groß; „Zur Karte“ lässt das PLYUS wie beim Laden groß werden und
                              öffnet die Karte an dieser Stelle.
   Die Bilder im Ordner sind vereinfachte Lageskizzen (je drei für russische und ukrainische Gewinne), keine echte Karte. */
(function(){
  const SEITE = {ru:"Russischer Gewinn", ua:"Ukrainischer Gewinn", grau:"Neue Grauzone"};
  const FARBE = {ru:["#e0384b", "#8d1426"], ua:["#3a8cf0", "#163e8e"], grau:["#9a9a9a", "#454545"], upd:["#4a4e57", "#17181c"]};
  const PLYUS = 'M0.0 2.2Q0.0 0.0 2.2 0.0L81.8 0.0Q86.0 0.0 86.0 4.2L86.0 60.7Q86.0 64.3 82.4 64.3L35.4 64.3Q35.0 64.3 35.0 64.8L35.0 100.0L0.0 100.0ZM55.5 18.2L62.5 18.2L62.5 28.7L73.0 28.7L73.0 35.7L62.5 35.7L62.5 46.2L55.5 46.2L55.5 35.7L45.0 35.7L45.0 28.7L55.5 28.7Z|M93.0 0.0L121.0 0.0L121.0 70.9Q121.0 71.3 121.4 71.3L177.2 71.3Q179.0 71.3 179.0 73.2L179.0 100.0L97.2 100.0Q93.0 100.0 93.0 95.8Z|M128.0 0.0L156.0 0.0L156.0 35.3Q156.0 36.0 156.7 36.0L185.3 36.0Q186.0 36.0 186.0 35.3L186.0 0.0L214.0 0.0L214.0 100.0L186.0 100.0L186.0 64.8Q186.0 64.3 185.6 64.3L131.9 64.3Q128.0 64.3 128.0 60.4Z|M221.0 0.0L249.0 0.0L249.0 63.5Q249.0 64.3 249.8 64.3L284.2 64.3Q285.0 64.3 285.0 63.5L285.0 0.0L313.0 0.0L313.0 95.8Q313.0 100.0 308.8 100.0L225.2 100.0Q221.0 100.0 221.0 95.8Z|M320.0 3.4Q320.0 0.0 323.4 0.0L436.0 0.0Q438.0 0.0 438.0 2.0L438.0 26.7Q438.0 28.7 436.0 28.7L352.5 28.7Q352.0 28.7 352.0 29.2L352.0 35.2Q352.0 35.7 352.5 35.7L434.9 35.7Q438.0 35.7 438.0 38.7L438.0 96.1Q438.0 100.0 434.1 100.0L322.0 100.0Q320.0 100.0 320.0 98.0L320.0 73.3Q320.0 71.3 322.0 71.3L405.5 71.3Q406.0 71.3 406.0 70.8L406.0 64.8Q406.0 64.3 405.5 64.3L323.1 64.3Q320.0 64.3 320.0 61.3Z'.split("|");
  const nf = new Intl.NumberFormat("de-DE", {maximumFractionDigits:1});
  const esc = s=>String(s == null ? "" : s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const datum = d=>{ const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : (d || "–"); };
  const monat = d=>{ const t = new Date((d || "").slice(0, 7) + "-15T12:00:00"); return isNaN(t) ? "Ohne Datum" : t.toLocaleDateString(document.documentElement.lang === "en" ? "en-GB" : "de-DE", {month:"long", year:"numeric"}); };
  const z1 = n=>Math.round(n * 10) / 10;
  const streu = s=>{ let h = 0; for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const bewegungen = n=>n === 1 ? "1 Bewegung" : n + " Bewegungen";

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
      return {cid:cid(f), r, d:p.datum || "", gruppe:p.gruppe || "", name:p.name || (p.richtung === "frei" ? "Von Russland geräumt" : SEITE[r]), dir:p.direktion ? (/richtung/i.test(p.direktion) ? p.direktion : p.direktion + "-Richtung") : "",
        km2:polys(f.geometry).reduce((t,q)=>t + flaeche(q[0]), 0)}; }).sort((a,b)=>b.d.localeCompare(a.d));
    return {meta:d.meta || {}, liste, daten:d};
  }
  function updates(L){
    const m = new Map();
    L.forEach(x=>{ const k = x.gruppe || (x.d || "").slice(0, 10) || "ohne"; if(!m.has(k)) m.set(k, {key:k, d:x.d, gewinne:[]}); m.get(k).gewinne.push(x); });
    return [...m.values()].map(u=>{
      const km = {ru:0, ua:0, grau:0}, n = {ru:0, ua:0, grau:0}; u.gewinne.forEach(x=>{ km[x.r] += x.km2; n[x.r]++; });
      return {...u, km, n}; }).sort((a, b)=>b.d.localeCompare(a.d));
  }

  /* ---------- vereinfachte Lageskizzen: drei für russische, drei für ukrainische Gewinne ---------- */
  function skizze(r, v){
    const rot = "#ff3b55", blau = "#4aa3ff", an = r === "ua" ? blau : rot, ab = r === "ua" ? rot : blau, id = r === "ua" ? "B" : "R";
    const spiegel = r === "ua" ? ' transform="translate(300 0) scale(-1 1)"' : "";
    const grund = '<rect width="300" height="180" fill="#1c2620"/><path d="M0 40C60 30 90 60 150 50S240 20 300 35M0 120C70 110 110 140 170 128S250 100 300 118M0 160C80 150 140 172 300 150" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1.2"/>'
      + '<path d="M-10 150C40 140 70 100 110 104S180 150 230 140 290 96 310 92" fill="none" stroke="#2e5873" stroke-width="7" stroke-linecap="round" opacity=".8"/>'
      + '<g fill="rgba(255,255,255,.05)"><rect x="20" y="18" width="38" height="22"/><rect x="200" y="60" width="44" height="26"/><rect x="60" y="70" width="30" height="20"/></g>';
    const kopf = `<marker id="pf${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${an}"/></marker>`;
    const pfeil = d=>`<path d="${d}" fill="none" stroke="${an}" stroke-opacity=".25" stroke-width="20" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${an}" stroke-width="9" stroke-linecap="round" marker-end="url(#pf${id})"/>`;
    const linie = d=>`<path d="${d}" fill="none" stroke="${ab}" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round"/>`;
    const ort = (x, y)=>`<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="#1c2620" stroke-width="2.5"/>`;
    let inhalt;
    if(r === "grau") inhalt = '<path d="M90 30C150 20 220 40 230 90S170 160 110 150 40 80 90 30Z" fill="rgba(255,255,255,.12)" stroke="#d0d0d0" stroke-width="2.5" stroke-dasharray="6 5"/>' + ort(160, 92);
    else inhalt = `<g${spiegel}>` + [
      /* 1: ein großer Vorstoß drückt die Linie zurück */
      `<path d="M300 0V180H200C170 150 140 120 130 90S150 30 190 0Z" fill="${an}" fill-opacity=".16"/>` + linie("M190 0C150 30 130 60 130 90S170 150 200 180") + pfeil("M275 100C240 96 205 90 160 86") + ort(110, 86),
      /* 2: Zange um einen Ort */
      `<path d="M300 0V180H230C200 140 180 110 180 90S200 40 230 0Z" fill="${an}" fill-opacity=".16"/>` + linie("M150 10C120 50 112 70 112 90S120 130 150 170") + pfeil("M270 30C220 34 170 50 140 70") + pfeil("M270 152C220 148 170 132 140 112") + ort(122, 91),
      /* 3: drei Stoßkeile über den Fluss */
      `<path d="M300 0V180H210C190 120 200 60 215 0Z" fill="${an}" fill-opacity=".16"/>` + linie("M150 0C130 60 128 120 150 180") + pfeil("M262 40H178") + pfeil("M268 92H170") + pfeil("M262 144H178") + ort(98, 70)
    ][v % 3] + "</g>";
    return `<svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${kopf}</defs>${grund}${inhalt}</svg>`;
  }

  /* ---------- Ordner ---------- */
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
    const ft = Math.round(H * .42), fh = H - ft, d = Math.max(7, fh * .1), fw = W * .46;
    const vorne = `M0 ${z1(r)}Q0 0 ${z1(r)} 0L${z1(fw)} 0C${z1(fw + s * .55)} 0 ${z1(fw + s * .45)} ${z1(d)} ${z1(fw + s)} ${z1(d)}L${z1(W - r)} ${z1(d)}Q${W} ${z1(d)} ${W} ${z1(d + r)}L${W} ${z1(fh - r)}Q${W} ${fh} ${z1(W - r)} ${fh}L${z1(r)} ${fh}Q0 ${fh} 0 ${z1(fh - r)}Z`;
    return {hinten, vorne, t, ft, fh, d};
  }
  /* a = {r, titel, unter, wert, bilder:[svg…]} – bis zu drei Blätter, leicht versetzt */
  function mappe(a, W, H, knoepfe){
    verlaeufe();
    const p = pfade(W, H), bx = Math.round(W * .06), by = Math.round(p.t + 7), sw = W - 2 * bx, sh = Math.round(H * .6);
    const blaetter = a.bilder.slice(0, 3).map((b, i, l)=>{ const k = l.length - 1 - i;
      return `<span class="o-blatt" style="left:${bx + k * 7}px;top:${by - k * 5}px;width:${sw - k * 14}px;height:${sh}px">${b}</span>`; }).reverse().join("");
    return `<span class="o ${a.r}" style="--ow:${W};width:${W}px;height:${H}px">
      <svg class="o-hinten" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${p.hinten}" fill="url(#o-${a.r})"/></svg>${blaetter}
      <span class="o-vorne" style="top:${p.ft}px;height:${p.fh}px;clip-path:path('${p.vorne}')">
        <span class="o-inhalt" style="padding-top:${Math.round(p.d + W * .035)}px">
          <span class="o-titel">${a.titel}</span><span class="o-unter">${a.unter}</span>
          <span class="o-unten"><span class="o-km">${a.wert}</span>${knoepfe || ""}</span>
        </span>
      </span>
      <svg class="o-rand" style="top:${p.ft}px" width="${W}" height="${p.fh}" viewBox="0 0 ${W} ${p.fh}" aria-hidden="true"><path d="${p.vorne}"/></svg>
    </span>`;
  }
  const variante = x=>streu(x.cid || (x.d + x.name + x.km2)) % 3;
  function ordner(x, W, H, knoepfe){
    return mappe({r:x.r, titel:esc(x.name), unter:[datum(x.d), x.dir].filter(Boolean).map(esc).join(" · "),
      wert:`${nf.format(x.km2 || 0)}<small> km²</small>`, bilder:[skizze(x.r, variante(x))]}, W, H, knoepfe);
  }
  function updateOrdner(u, W, H, knoepfe){
    const teile = ["ru", "ua", "grau"].filter(r=>u.n[r]).map(r=>`<i class="o-teil ${r}">${u.n[r]} · ${nf.format(u.km[r])} km²</i>`).join("");
    return mappe({r:"upd", titel:"Update " + datum(u.d), unter:bewegungen(u.gewinne.length), wert:`<span class="o-teile">${teile}</span>`,
      bilder:u.gewinne.slice(0, 3).map(x=>skizze(x.r, variante(x)))}, W, H, knoepfe);
  }

  /* ---------- Gewinn groß öffnen, „Zur Karte“ mit PLYUS wie beim Laden ---------- */
  function zurKarte(href){
    const ov = document.createElement("div"); ov.className = "o-plyus";
    ov.innerHTML = '<svg viewBox="0 0 558.8 100" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><g transform="matrix(1.22 0 -0.244 1 24.4 0)">'
      + PLYUS.map((d, i)=>`<path d="${d}" style="--i:${i}"/>`).join("") + "</g></svg>";
    document.body.appendChild(ov);
    setTimeout(()=>{ location.href = href; }, 1050);
  }
  function oeffnen(x){
    const W = Math.min(520, innerWidth - 32), H = Math.round(W * .72), vorher = document.activeElement, href = "karte.html#chg=" + encodeURIComponent(x.cid);
    const m = document.createElement("div"); m.className = "o-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", x.name);
    m.innerHTML = `<button class="o-schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="o-gross">`
      + ordner(x, W, H, `<a class="o-zur" href="${href}">Zur Karte<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`) + "</div>";
    document.body.appendChild(m); document.documentElement.classList.add("o-offen");
    const zu = ()=>{ m.classList.add("weg"); document.documentElement.classList.remove("o-offen"); removeEventListener("keydown", taste); setTimeout(()=>m.remove(), 260); if(vorher && vorher.focus) vorher.focus({preventScroll:true}); };
    const taste = e=>{ if(e.key === "Escape") zu(); };
    addEventListener("keydown", taste);
    m.querySelector(".o-schliessen").onclick = zu;
    m.addEventListener("click", e=>{ if(e.target === m) zu(); });
    const zur = m.querySelector(".o-zur"); zur.focus({preventScroll:true});
    zur.addEventListener("click", e=>{
      if(e.metaKey || e.ctrlKey || e.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault(); zurKarte(href);
    });
  }

  /* ---------- Bogen aus Updates, darunter die Bewegungen des vorderen Updates ---------- */
  function bauen(huelle, U, opt){
    opt = opt || {};
    if(!U.length){ huelle.innerHTML = '<div class="b-leer">Keine Gewinne eingetragen.</div>'; return; }
    /* jedes Mal ein frisches Element, damit beim Neuzeichnen (z. B. Filter) keine alten Zuhörer übrig bleiben */
    const box = document.createElement("div"); box.className = "bogen"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Updates – mit Pfeiltasten blättern");
    box.innerHTML = '<svg class="b-skala" viewBox="0 0 400 70" aria-hidden="true"><path class="b-bahn" d="M14 64Q200 -18 386 64"/><g class="b-striche"></g><g class="b-knauf"><circle r="11"/><path d="M-3.5-3l-3 3 3 3M3.5-3l3 3-3 3"/></g></svg>'
      + '<div class="b-buehne"><div class="b-ring">' + U.map((u, i)=>`<button class="bk" data-i="${i}" aria-label="Update ${datum(u.d)}, ${bewegungen(u.gewinne.length)}"></button>`).join("") + "</div></div>"
      + '<div class="b-nav"><button class="b-pfeil" data-r="-1" aria-label="Neuer">‹</button><span class="b-stand" aria-live="polite"></span><button class="b-pfeil" data-r="1" aria-label="Älter">›</button></div>'
      + '<div class="b-unter"><span class="b-unter-k">Alle Bewegungen dieses Updates</span><div class="b-reihe"></div></div>';
    huelle.replaceChildren(box);
    const buehne = box.querySelector(".b-buehne"), ring = box.querySelector(".b-ring"), karten = [...box.querySelectorAll(".bk")], stand = box.querySelector(".b-stand"), knauf = box.querySelector(".b-knauf"), reihe = box.querySelector(".b-reihe"), n = U.length;
    const kurve = t=>({x:(1-t)*(1-t)*14 + 2*(1-t)*t*200 + t*t*386, y:(1-t)*(1-t)*64 + 2*(1-t)*t*(-18) + t*t*64});
    box.querySelector(".b-striche").innerHTML = U.map((_, i)=>{ const p = kurve(n > 1 ? i/(n-1) : .5); return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2"/>`; }).join("");
    const zahl = u=>`<span class="o-auf" aria-hidden="true">${u.gewinne.length}</span>`;

    let pos = 0, soll = 0, lauf = 0, senkrecht = false, W = 0, H = 0, R = 0, A = 0, vorn = -1, gezeigt = -1, unterT = 0;
    function mass(){
      const b = buehne.getBoundingClientRect(), w0 = W, h0 = H;
      senkrecht = opt.lage ? opt.lage === "y" : b.width < 440 && b.height > 300; box.classList.toggle("senk", senkrecht);
      if(senkrecht){   /* senkrecht: die Ordner sitzen auf einer Walze, die sich um die waagerechte Achse dreht */
        W = Math.round(Math.min(b.width - 28, 300)); H = Math.round(W * .6); R = Math.max(140, b.height * .5); A = 2 * Math.atan(H * .5 / R) * 180 / Math.PI;
        ring.style.transform = `translateZ(${-R}px)`;
      } else { H = Math.round(Math.max(120, Math.min(b.height - 40, 230))); W = Math.round(H * 1.3); ring.style.transform = ""; }
      box.style.setProperty("--w", W + "px"); box.style.setProperty("--h", H + "px");
      if(W !== w0 || H !== h0){ karten.forEach((k, i)=>{ k.innerHTML = updateOrdner(U[i], W, H, zahl(U[i])); }); gezeigt = -1; unter(); }
    }
    /* Ordner der Bewegungen unter dem Bogen */
    function unter(){
      if(vorn < 0 || vorn === gezeigt) return; gezeigt = vorn;
      const u = U[vorn], w = box.clientWidth < 420 ? 176 : 210, h = Math.round(w * .7);
      reihe.innerHTML = u.gewinne.map((x, i)=>`<button class="b-gewinn" data-g="${i}" style="--d:${i * 45}ms" aria-label="${esc(x.name)}, ${datum(x.d)}">${ordner(x, w, h, '<span class="o-auf" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>')}</button>`).join("");
      reihe.scrollLeft = 0;
    }
    reihe.addEventListener("click", e=>{ const b = e.target.closest(".b-gewinn"); if(b) oeffnen(U[gezeigt].gewinne[+b.dataset.g]); });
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
      if(s0 !== vorn){ if(karten[vorn]) karten[vorn].classList.remove("vorn"); vorn = s0; karten[vorn].classList.add("vorn"); stand.textContent = `${monat(U[vorn].d)} · ${vorn + 1} von ${n}`;
        clearTimeout(unterT); unterT = setTimeout(unter, 260); }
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
    /* Tippen: hinteres Update nach vorn holen; beim vorderen zu seinen Bewegungen springen */
    buehne.addEventListener("click", e=>{ const k = e.target.closest(".bk"); if(!k) return;
      if(gezogen){ gezogen = false; return; }
      const i = +k.dataset.i; if(i !== vorn){ zu(i); return; }
      clearTimeout(unterT); unter(); reihe.parentNode.scrollIntoView({block:"nearest", behavior:"smooth"});
      reihe.classList.remove("hallo"); void reihe.offsetWidth; reihe.classList.add("hallo"); });
    box.querySelectorAll(".b-pfeil").forEach(b=>b.onclick = ()=>zu(Math.round(soll) + +b.dataset.r));
    /* Mausrad: in Rasten blättern */
    let rad = 0, radT = 0;
    buehne.addEventListener("wheel", e=>{ const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if(!v) return;
      e.preventDefault(); rad += v; clearTimeout(radT); radT = setTimeout(()=>{ rad = 0; }, 160);
      if(Math.abs(rad) >= 40){ zu(Math.round(soll) + Math.sign(rad)); rad = 0; } }, {passive:false});
    buehne.addEventListener("keydown", e=>{ const r = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[e.key]; if(!r) return;
      e.preventDefault(); zu(Math.round(soll) + r); requestAnimationFrame(()=>{ if(karten[vorn]) karten[vorn].focus({preventScroll:true}); }); });

    mass(); setzen(); clearTimeout(unterT); unter();
    try{ const ro = new ResizeObserver(()=>{ if(!box.isConnected){ ro.disconnect(); return; } mass(); setzen(); }); ro.observe(buehne); }catch(e){ addEventListener("resize", ()=>{ if(box.isConnected){ mass(); setzen(); } }); }
    return {zu};
  }
  window.Bogen = {laden, updates, bauen, ordner, oeffnen, nf, datum};
})();
