/* Liquid Glass für die Verwaltung: ein Lichtreflex folgt dem Zeiger über Glasflächen und Knöpfen (wie der
   Glanz, mit dem Apples Liquid Glass auf Bewegung reagiert). Die Seite setzt dafür nur --mx/--my am jeweiligen
   Element; das Licht selbst ist der Verlauf --glanz in verwaltung.css. Ohne Maus oder bei „Bewegung reduzieren“ aus. */
(function(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
  const SEL = ".glas,.knopf,.btn,.glas-gruppe,.panel,.savebox";
  let el = null, x = 0, y = 0, raf = 0;
  addEventListener("pointermove", e=>{
    const t = e.target.closest ? e.target.closest(SEL) : null;
    if(el && el !== t){ el.style.removeProperty("--mx"); el.style.removeProperty("--my"); }
    el = t; if(!t) return; x = e.clientX; y = e.clientY;
    if(!raf) raf = requestAnimationFrame(()=>{ raf = 0; if(!el) return; const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", Math.round(x - r.left) + "px"); el.style.setProperty("--my", Math.round(y - r.top) + "px"); });
  }, {passive:true});
})();
