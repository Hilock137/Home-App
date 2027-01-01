// Tipp-Feedback: Knöpfe, Kacheln und Zeilen geben beim Antippen kurz nach.
// Wird von der App und vom Training benutzt.
(() => {
  const ZIEL = "button, a[href], [data-act], [data-go], [data-tab], [role=button], summary";
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  let el = null, warten = 0, anim = null, seit = 0, x = 0, y = 0;

  // dunkle Designs hellen beim Drücken auf, die Pinnwand dunkelt ab
  const licht = () => document.body.dataset.theme === "pinnwand" ? "brightness(.9)" : "brightness(1.25)";

  function finden(t) {
    const z = t.closest?.(ZIEL);
    if (!z || z.disabled || z.matches(".sheet-bg") || z.closest(".gk")) return null;
    // Bei Listen gibt die ganze Zeile nach, nicht nur der Text darin
    return z.matches(".main") ? z.closest(".item") || z : z;
  }
  function druecken() {
    warten = 0;
    const basis = getComputedStyle(el).filter;
    // große Flächen bewegen sich weniger als kleine Knöpfe
    const klein = el.offsetWidth > 240 ? .98 : el.offsetWidth > 100 ? .96 : .9;
    anim = el.animate(
      { scale: ruhig.matches ? 1 : klein, filter: basis === "none" ? licht() : `${basis} ${licht()}` },
      { duration: 80, easing: "ease-out", fill: "forwards" });
    seit = performance.now();
  }
  function loslassen(abbruch) {
    if (warten) {
      clearTimeout(warten);
      if (abbruch) warten = 0; else druecken(); // ganz kurzer Tipp: trotzdem zeigen
    }
    const a = anim;
    el = anim = null;
    if (!a) return;
    setTimeout(() => {
      a.onfinish = () => a.cancel();
      a.reverse();
    }, abbruch ? 0 : Math.max(0, 110 - (performance.now() - seit)));
  }

  addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button) return;
    loslassen(true);
    el = finden(e.target);
    if (!el) return;
    x = e.clientX; y = e.clientY;
    warten = setTimeout(druecken, 50); // kurz warten, damit beim Scrollen nichts flackert
  }, { passive: true, capture: true });
  addEventListener("pointermove", e => {
    if (el && Math.hypot(e.clientX - x, e.clientY - y) > 10) loslassen(true);
  }, { passive: true, capture: true });
  addEventListener("pointerup", () => loslassen(false), { passive: true, capture: true });
  addEventListener("pointercancel", () => loslassen(true), { passive: true, capture: true });

  // Seitenwechsel: tiefer hinein kommt von rechts, zurück von links, daneben blendet nur ein.
  window.seiteEinblenden = (seite, richtung) => {
    const dx = ruhig.matches ? 0 : richtung * 22;
    for (const kind of seite.children) {
      // fest stehende Teile (Plus-Knopf) nur einblenden, damit sie nicht springen
      const fest = getComputedStyle(kind).position === "fixed";
      kind.animate(
        [{ opacity: 0, translate: fest ? "none" : `${dx}px 0` }, { opacity: getComputedStyle(kind).opacity, translate: fest ? "none" : "0 0" }],
        { duration: 220, easing: "cubic-bezier(.2,.8,.3,1)" });
    }
  };
})();
