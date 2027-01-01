// Tipp-Feedback: Knöpfe, Kacheln und Zeilen geben beim Antippen kurz nach.
// Wird von der App und vom Training benutzt.
(() => {
  const ZIEL = "button, a[href], [data-act], [data-go], [data-tab], [role=button], summary";
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  let unten = false, wechsel = 0; // Finger liegt auf, Seitenwechsel läuft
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

  // Solange das wahr ist, soll im Hintergrund nichts neu gezeichnet werden
  window.tippenAktiv = () => unten || wechsel > 0;
  const hoch = () => setTimeout(() => { unten = false; }, 50); // erst nach dem Klick freigeben
  addEventListener("pointerup", hoch, { passive: true, capture: true });
  addEventListener("pointercancel", hoch, { passive: true, capture: true });

  addEventListener("pointerdown", e => {
    unten = true;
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

  // Seitenwechsel: Der Browser blendet ein fertiges Bild der neuen Seite über das der alten.
  // Bewegt werden nur diese zwei Bilder, nicht die einzelnen Elemente, deshalb läuft es flüssig.
  // Tiefer hinein kommt von rechts, zurück von links, daneben blendet nur ein.
  const stil = document.createElement("style");
  stil.textContent = `
    ::view-transition { pointer-events: none; }
    html.wechselt #app * { animation-play-state: paused !important; } /* Katzen & Co. halten kurz still */
    ::view-transition-old(root) { animation: none; mix-blend-mode: normal; }
    ::view-transition-new(root) { mix-blend-mode: normal; animation: seite-da .24s cubic-bezier(.25,.8,.25,1) both; }
    @keyframes seite-da { from { opacity: 0; transform: translateX(var(--seite-von, 0px)); } }
    @media (prefers-reduced-motion: reduce) { ::view-transition-new(root) { transform: none; --seite-von: 0px; } }`;
  document.head.append(stil);

  let wischGeste = false; // Safari zeigt beim Zurückwischen schon selbst eine Animation
  addEventListener("popstate", e => { wischGeste = !!e.hasUAVisualTransition; });

  window.seitenwechsel = (zeichnen, richtung = 0) => {
    const ohne = wischGeste;
    wischGeste = false;
    if (ohne) return zeichnen();
    if (!document.startViewTransition) { // ältere iPhones: nur sanft einblenden
      zeichnen();
      document.body.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
      return;
    }
    document.documentElement.style.setProperty("--seite-von", ruhig.matches ? "0px" : `${richtung * 24}px`);
    wechsel++;
    document.documentElement.classList.add("wechselt");
    const t = document.startViewTransition(zeichnen);
    const fertig = () => { if (!--wechsel) document.documentElement.classList.remove("wechselt"); };
    t.finished.then(fertig, fertig);
    t.ready.catch(() => { }); // schnelles Weitertippen bricht den alten Übergang ab
  };
})();
