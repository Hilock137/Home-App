// Silvester-Ausgabe (27. Dezember bis 1. Januar): Countdown, Partyhüte, Girlande und Feuerwerk.
// app.js blendet alles nur in diesem Zeitraum ein.
export const silvester = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 27) || (d.getMonth() === 0 && d.getDate() === 1);
export const neujahr = (d = new Date()) => d.getMonth() === 0 && d.getDate() === 1;
const jahr = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);

export function partyHut(cx, cy, rx, h, farbe) {
  const b = rx * 0.72, sx = cx + rx * 0.22, sy = cy - h * 1.15;
  return `<g class="partyhut" transform="rotate(10 ${cx} ${cy})">
    <path d="M${cx - b} ${cy} L${sx} ${sy} L${cx + b} ${cy} Q${cx} ${cy + h * 0.16} ${cx - b} ${cy} Z" fill="${farbe}"/>
    <path d="M${cx - b * 0.62} ${cy - h * 0.34} L${cx + b * 0.72} ${cy - h * 0.2} M${cx - b * 0.22} ${cy - h * 0.76} L${cx + b * 0.42} ${cy - h * 0.66}" stroke="#fff" stroke-width="${rx * 0.17}" stroke-linecap="round"/>
    <circle cx="${sx}" cy="${sy}" r="${rx * 0.22}" fill="#FFD23F"/></g>`;
}

// ---------- Countdown ----------
function rest() {
  const s = Math.max(0, Math.ceil((new Date(jahr(), 0, 1) - Date.now()) / 1000));
  const t = Math.floor(s / 86400), z = n => String(n).padStart(2, "0");
  return (t ? `<b>${t}</b><i>${t === 1 ? "Tag" : "Tage"}</i>` : "")
    + `<b>${z(Math.floor(s / 3600) % 24)}</b><i>Std</i><b>${z(Math.floor(s / 60) % 60)}</b><i>Min</i><b>${z(s % 60)}</b><i>Sek</i>`;
}
export function countdownNeon() {
  const inhalt = neujahr()
    ? `<span class="sv-frohes">Frohes neues Jahr</span><span class="sv-jahr">${jahr()}</span>`
    : `<span class="sv-zeit" data-cd>${rest()}</span><span class="sv-bis">bis ${jahr()}</span>`;
  return `<button type="button" class="sv-count" data-act="feuerwerk" aria-label="Feuerwerk zünden">${inhalt}</button>`;
}
export function abreisskalender() {
  const d = new Date(), neu = neujahr(d);
  return `<button type="button" class="sv-kalender" data-act="feuerwerk" aria-label="Feuerwerk zünden">
    <span class="sv-blatt"><span class="sv-monat">${d.toLocaleDateString("de-DE", { month: "long" })}</span><span class="sv-tag">${d.getDate()}</span><span class="ph-hand">${d.toLocaleDateString("de-DE", { weekday: "long" })}</span></span>
    <span class="sv-text">${neu
      ? `<span class="sv-gross">Frohes neues Jahr!</span><span class="ph-hand">Auf ${jahr()} mit euch zwei und vier Katzen.</span>`
      : `<span class="ph-hand">Noch</span><span class="sv-zeit" data-cd>${rest()}</span><span class="ph-hand">bis ${jahr()}</span>`}</span></button>`;
}
export function girlande() {
  const f = ["#E53935", "#FFD23F", "#2E7D5B", "#3D6AD6", "#B4489A"];
  const wimpel = Array.from({ length: 13 }, (_, i) => {
    const t = (i + 0.5) / 13, x = t * 390, y = 4 + 4 * 22 * t * (1 - t);
    return `<path d="M${(x - 12).toFixed(1)} ${(y - 1).toFixed(1)}L${(x + 12).toFixed(1)} ${(y + 1).toFixed(1)}L${x.toFixed(1)} ${(y + 24).toFixed(1)}Z" fill="${f[i % 5]}"/>`;
  }).join("");
  return `<svg class="sv-girlande" viewBox="0 0 390 54" preserveAspectRatio="none" aria-hidden="true">${wimpel}<path d="M0 4Q195 48 390 4" fill="none" stroke="#1F2A44" stroke-width="1.5"/></svg>`;
}
// Stehende Raketenblüten am Himmel über dem Meer
export function himmel() {
  const bluete = (x, y, r, farbe) => Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = n => n.toFixed(1);
    return `<path d="M${p(x + c * r * 0.42)} ${p(y + s * r * 0.42)}L${p(x + c * r)} ${p(y + s * r)}" stroke="${farbe}" stroke-width="2"/><circle cx="${p(x + c * r * 1.2)}" cy="${p(y + s * r * 1.2)}" r="1.4" fill="${farbe}"/>`;
  }).join("");
  return `<svg class="sv-himmel" viewBox="0 0 390 190" preserveAspectRatio="xMidYMin slice" aria-hidden="true" stroke-linecap="round">${bluete(334, 104, 30, "#2DE2E6")}${bluete(262, 88, 19, "#FFD77A")}${bluete(292, 40, 17, "#FF3E8A")}</svg>`;
}

// ---------- Feuerwerk ----------
const ruhig = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
let laeuft = false;
export function feuerwerk(raketen = 7) {
  if (laeuft || ruhig()) return;
  laeuft = true;
  const c = document.createElement("canvas"), x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  c.className = "sv-feuer"; c.setAttribute("aria-hidden", "true"); c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr); document.body.append(c);
  const farben = document.body.dataset.theme === "pinnwand" ? ["#E53935", "#E9A100", "#2E7D5B", "#3D6AD6", "#B4489A"] : ["#FF3E8A", "#2DE2E6", "#FFD77A", "#7CFF6B", "#FFF4F8"];
  const funken = [], start = performance.now();
  let gezuendet = 0, vorher = start;
  const bild = jetzt => {
    const dt = Math.min(0.05, (jetzt - vorher) / 1000); vorher = jetzt;
    if (gezuendet < raketen && jetzt - start > gezuendet * 380) {
      const mx = w * (0.15 + Math.random() * 0.7), my = h * (0.12 + Math.random() * 0.35), farbe = farben[gezuendet % farben.length];
      for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2, v = 60 + Math.random() * 130; funken.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, leben: 1, farbe }); }
      gezuendet++;
    }
    x.clearRect(0, 0, w, h); x.lineCap = "round"; x.lineWidth = 2.5;
    for (const f of funken) {
      if (f.leben <= 0) continue;
      f.vy += 70 * dt; f.vx *= 0.975; f.vy *= 0.975; f.x += f.vx * dt; f.y += f.vy * dt; f.leben -= dt * 0.75;
      x.globalAlpha = Math.max(0, f.leben); x.strokeStyle = f.farbe; x.beginPath(); x.moveTo(f.x, f.y); x.lineTo(f.x - f.vx * 0.06, f.y - f.vy * 0.06); x.stroke();
    }
    if (gezuendet < raketen || funken.some(f => f.leben > 0)) requestAnimationFrame(bild);
    else { c.remove(); laeuft = false; }
  };
  requestAnimationFrame(bild);
}

// Sekundentakt: nur die Ziffern tauschen; um Mitternacht einmal neu zeichnen und feiern
export function countdownStarten(neuZeichnen) {
  let warNeujahr = neujahr();
  setInterval(() => {
    if (!silvester() && !warNeujahr) return;
    const istNeujahr = neujahr();
    if (istNeujahr !== warNeujahr) { warNeujahr = istNeujahr; neuZeichnen(); if (istNeujahr) feuerwerk(14); return; }
    const felder = document.querySelectorAll("[data-cd]");
    if (felder.length) { const html = rest(); felder.forEach(el => { el.innerHTML = html; }); }
  }, 1000);
}
