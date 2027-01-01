import { store, safeLS, newId } from "./store.js?v=131";
import { PAKET, ALPAKA } from "./weihnachten.js?v=115";
import { silvester, partyHut, countdownNeon, abreisskalender, girlande, himmel, feuerwerk, countdownStarten } from "./silvester.js?v=114";
import { istPdf, pdfsListe, pdfHinzu, pdfLoeschen, pdfsDesModulsLoeschen, speicherDauerhaft, groesseText, cloudMoeglich, cloudZuGross, cloudHoch, cloudWeg, cloudRunter, b64 } from "./lernen.js?v=102";
import { KAT_STATUS, KAT_WICHTIG, themaNeu, antwortLesen, vorhandenText, einsortieren, pakete, fortschrittText } from "./kategorien.js?v=116";
import { ART, GAS_ZUSTANDSZAHL, GAS_BRENNWERT, monatlich, verbrauch, standPasst, boniListe, vertragAusCode } from "./vertraege.js?v=120";
import { DISH_RECIPES, CATEGORIES } from "./recipes-data.js?v=90";

// ============================================================
//  Hilfsfunktionen
// ============================================================
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Formatierer einmal anlegen und wiederverwenden: das Anlegen ist teuer, lange Listen brauchen sie hunderte Male
const euroFormat = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const euro = n => euroFormat.format(n || 0);
const datumFormate = new Map();
function datumFormat(opts) {
  const k = JSON.stringify(opts);
  if (!datumFormate.has(k)) datumFormate.set(k, new Intl.DateTimeFormat("de-DE", opts));
  return datumFormate.get(k);
}
const parseNum = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isNaN(n) ? 0 : n; };
const pad = n => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const parseDate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmtDate = (s, opts = { day: "numeric", month: "short" }) => s ? datumFormat(opts).format(parseDate(s)) : "";
const daysUntil = s => Math.round((parseDate(s) - parseDate(today())) / 86400000);
function weekInfo(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return { key: `${d.getUTCFullYear()}-W${pad(week)}`, week, year: d.getUTCFullYear() };
}

const nextWeekInfo = () => weekInfo(new Date(Date.now() + 7 * 86400000));
const isSunday = () => new Date().getDay() === 0;
const weekRange = date => {
  const d = new Date(date); const day = d.getDay() || 7;
  const mon = new Date(d); mon.setDate(d.getDate() - day + 1);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  const f = x => x.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  return `${f(mon)} – ${f(sun)}`;
};

function toast(msg, undo) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("has-undo", !!undo);
  if (undo) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = "Rückgängig";
    b.onclick = () => { t.classList.remove("show", "has-undo"); undo(); };
    t.append(b);
  }
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show", "has-undo"), undo ? 5000 : 2200);
}

// ---------- Personen ----------
const settings = () => store.get("settings", "main") || {};
const names = () => ({ a: settings().nameA || "Ich", b: settings().nameB || "Partner" });
const me = () => safeLS.get("zuhause-ich") || "a";
const other = p => (p === "a" ? "b" : "a");
const nameOf = p => names()[p];

// ============================================================
//  Bottom Sheet (Eingabe-Fenster von unten)
// ============================================================
let sheetHandlers = null;
function openSheet(title, body, handlers = {}) {
  sheetHandlers = handlers;
  $("#sheet-root").innerHTML = `
    <div class="sheet-bg" data-act="closeSheet"></div>
    <form class="sheet" id="sheet-form" autocomplete="off">
      <div class="grab"></div>
      ${title ? `<h3>${title}</h3>` : ""}
      ${body}
    </form>`;
  const form = $("#sheet-form");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if (handlers.onSubmit && handlers.onSubmit(data, form) !== false) closeSheet();
  });
  handlers.onMount && handlers.onMount(form);
}
// Das Fenster gleitet nach unten weg. Die Kopie dafür ist nur noch Bild: ohne ids, nicht antippbar.
function sheetWegGleiten(root) {
  if (!root.childElementCount || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const weg = document.createElement("div"), y = root.querySelector(".sheet")?.scrollTop || 0;
  weg.className = "sheet-weg"; weg.setAttribute("aria-hidden", "true"); weg.inert = true;
  weg.append(...root.childNodes);
  weg.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
  document.body.append(weg);
  const s = weg.querySelector(".sheet"); if (s) s.scrollTop = y;
  setTimeout(() => weg.remove(), 220);
}
function closeSheet(sofort = false) { const root = $("#sheet-root"); if (!sofort) sheetWegGleiten(root); root.innerHTML = ""; sheetHandlers = null; cookRelease(); if (!spinning) secondChance = null; }


// Eigenes Bestätigungsfenster (schöner als das System-Popup)
function ask(question, yesLabel, onYes) {
  openSheet(question, `
    <div class="row2"><button type="button" class="btn" data-act="closeSheet">Abbrechen</button>
    <button class="btn primary">${yesLabel}</button></div>`, { onSubmit() { onYes(); } });
}

const seg = (name, options, value) => `
  <input type="hidden" name="${name}" value="${esc(value)}">
  <div class="seg" data-seg="${name}">
    ${options.map(([v, label]) => `<button type="button" data-val="${esc(v)}" class="${v === value ? "on" : ""}">${label}</button>`).join("")}
  </div>`;

// ============================================================
//  Konstanten
// ============================================================
const EXPENSE_CATS = [["🛒", "Einkauf"], ["🍽️", "Essen gehen"], ["🏠", "Wohnen"], ["🚗", "Mobilität"], ["🎉", "Freizeit"], ["✈️", "Urlaub"], ["🎁", "Geschenke"], ["📦", "Sonstiges"]];
const IDEA_CATS = [["🌳", "Ausflug"], ["🍽️", "Restaurant"], ["🎬", "Film/Serie"], ["💕", "Date"], ["🏠", "Zuhause"], ["✨", "Sonstiges"]];
const WHEEL_COLORS = ["#ff6b6b", "#ff9f43", "#feca57", "#1dd1a1", "#48dbfb", "#5f7cff", "#a55eea", "#f368e0", "#ff7f50", "#10ac84"];
// Glücksrad-Farben passend zum Design (Neon Miami = kräftig auf dunkel, Pinnwand = Pastell-Zettel mit dunkler Schrift)
const WHEEL_PALETTES = {
  miami: { fill: ["#FF3E8A", "#7A3CFF", "#FF7A2C", "#2D7BE6", "#D02E7E", "#12B08F", "#8B4DFF", "#E8A400"], text: "#fff", shadow: "rgba(0,0,0,.45)", line: "#170A26", rim: "#231038", bulb: ["#FFE45C", "#2DE2E6"] },
  pinnwand: { fill: ["#FFE07A", "#FFB3A7", "#B9E4C9", "#A8D8F0", "#D9C8FF", "#FFCB8E", "#F7B5D9", "#C5E8A0"], text: "#1F2A44", shadow: "", line: "#fff", rim: "#fff", bulb: ["#E53935", "#E53935"] },
  _: { fill: WHEEL_COLORS, text: "#fff", shadow: "rgba(0,0,0,.35)", line: "rgba(255,255,255,.6)", rim: "#fff", bulb: ["#feca57", "#feca57"] }
};
const wheelPalette = () => WHEEL_PALETTES[document.body.dataset.theme] || WHEEL_PALETTES._;
const MACHINES = ["Beinpresse", "Brustpresse", "Latzug", "Rudern sitzend", "Schulterpresse", "Bizepscurl", "Trizepsdrücken", "Beinstrecker", "Beinbeuger", "Bankdrücken", "Kniebeugen", "Kreuzheben", "Butterfly", "Bauchmaschine"];

// ============================================================
//  Bildschirme
// ============================================================
function header(title, back = "#/", right = "") {
  return `<div class="top"><a class="back" href="${back}">‹</a><h1>${title}</h1>${right}</div>`;
}
// Reiter: Symbol oben, Text darunter
const tabs = (base, list, active) => `<div class="tabs">${list.map(([k, l]) => {
  const sp = l.indexOf(" "), icon = sp > 0 ? l.slice(0, sp) : "", text = sp > 0 ? l.slice(sp + 1) : l;
  return `<a href="${base}/${k}" class="${k === active ? "on" : ""}">${icon ? `<span class="tab-i">${icon}</span>` : ""}<span class="tab-t">${text}</span></a>`;
}).join("")}</div>`;
const empty = (e, text) => `<div class="empty"><span class="e">${e}</span>${text}</div>`;
const fab = (act, area) => `<button class="fab" style="background:var(--${area})" data-act="${act}">＋</button>`;

function syncPill() {
  if (store.mode === "local" && cloudBackup.db && cloudBackup.status === "ok") return `<span class="sync-pill ok"><span class="dot"></span>Automatisch gesichert</span>`;
  if (store.mode === "local") return `<span class="sync-pill"><span class="dot"></span>Nur auf diesem Handy</span>`;
  const cls = store.status === "synchronisiert" ? "ok" : store.status === "Sync-Fehler" ? "err" : "";
  return `<span class="sync-pill ${cls}"><span class="dot"></span>${esc(store.status)}</span>`;
}

// ---------- Start: Haushalt verbinden (nur mit Firebase) ----------
function viewHousehold() {
  return `
    <div class="top"><h1>Willkommen 👋</h1></div>
    <div class="card">
      <h2>Gemeinsamer Haushalt</h2>
      <p>Damit eure beiden Handys dieselben Daten sehen, braucht ihr einen gemeinsamen Code.</p>
      <button class="btn primary full" data-act="newHousehold">Neuen Haushalt anlegen</button>
    </div>
    <div class="card">
      <h2>Ich habe schon einen Code</h2>
      <div class="addline"><input class="input" id="hh-code" placeholder="Code vom Partner"></div>
      <button class="btn full" data-act="joinHousehold">Beitreten</button>
    </div>`;
}

// ---------- Start: Namen ----------
function viewSetup() {
  return `
    <div class="top"><h1>Hallo! 💕</h1></div>
    <p class="note">Kurz einrichten, dann kann's losgehen.</p>
    <form id="setup-form" class="card">
      <label class="field"><span>Dein Name</span><input class="input" name="nameA" required placeholder="z.B. Cedi"></label>
      <label class="field"><span>Name deiner Freundin</span><input class="input" name="nameB" required placeholder="Name"></label>
      <button class="btn primary full">Los geht's</button>
    </form>
    <div class="card">
      <h2>Schon Daten?</h2>
      <p class="note" style="padding:0">Backup-Datei aus der Vorschau oder einem anderen Handy laden.</p>
      <button type="button" class="btn full" data-act="importData">⬆️ Backup laden</button>
    </div>
    <input type="file" id="import-file" accept="application/json,.json,text/plain" hidden>`;
}

// ---------- Hauptmenü ----------
// Weihnachtsmützen für die Katzen (1. Dezember bis 6. Januar)
const weihnacht = () => { const d = new Date(), m = d.getMonth(), t = d.getDate(); return m === 11 || (m === 0 && t <= 6); };
function santaHat(cx, cy, rx, h, farbe) {
  if (silvester()) return partyHut(cx, cy, rx, h, farbe); // Silvester: Partyhut statt Weihnachtsmütze
  if (!weihnacht()) return "";
  const tx = cx + rx * 1.3, ty = cy - h * 0.1;
  return `<g class="santa" transform="rotate(-8 ${cx} ${cy})">
    <path d="M${cx - rx} ${cy} Q${cx - rx * 0.7} ${cy - h * 1.35} ${cx + rx * 0.3} ${cy - h} Q${cx + rx * 1.05} ${cy - h * 0.75} ${tx} ${ty} Q${cx + rx * 0.95} ${cy - h * 0.25} ${cx + rx} ${cy} Z" fill="#d62839"/>
    <path d="M${cx - rx * 0.4} ${cy - h * 0.55} Q${cx} ${cy - h * 0.9} ${cx + rx * 0.5} ${cy - h * 0.78}" fill="none" stroke="#f0586a" stroke-width="${rx * 0.16}" stroke-linecap="round"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.1}" ry="${h * 0.2}" fill="#fff"/>
    <circle cx="${tx}" cy="${ty}" r="${rx * 0.22}" fill="#fff"/></g>`;
}
// Unsere 4 Katzen für die Startseite (nach Cedis Fotos; Schwanz, Blinzeln, Ohren/Kopf animiert)
function catSvg(o, i) {
  const f = o.fur, w = "#fbfbfd";
  return `<svg class="cat cat${i}" viewBox="0 0 120 124" aria-hidden="true" style="overflow:visible">
  <path class="cat-tail" d="M84 98 C112 96 116 66 100 58 C94 55 90 60 95 64 C104 70 100 88 82 90 Z" fill="${f}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="1.5"` : ""}/>
  <ellipse cx="60" cy="92" rx="30" ry="26" fill="${f}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="1.5"` : ""}/>
  ${o.bib === "v" ? `<path d="M48 70 L60 96 L72 70 Z" fill="${w}"/>` : ""}
  ${o.bib === "big" ? `<ellipse cx="60" cy="94" rx="17" ry="20" fill="${w}"/>` : ""}
  ${o.bib === "belly" ? `<ellipse cx="60" cy="98" rx="17" ry="18" fill="#fff"/>` : ""}
  <g class="cat-head">
    <g class="ear-l"><path d="M33 34 L38 6 L54 24 Z" fill="${f}"/><path d="M38 28 L40 14 L49 24 Z" fill="${o.ear}"/></g>
    <g class="ear-r"><path d="M87 34 L82 6 L66 24 Z" fill="${f}"/><path d="M82 28 L80 14 L71 24 Z" fill="${o.ear}"/></g>
    <ellipse cx="60" cy="46" rx="30" ry="26" fill="${f}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="1.5"` : ""}/>
    ${o.muzzle ? `<ellipse cx="60" cy="64.5" rx="5.5" ry="3.6" fill="${o.muzzle}"/>` : ""}
    <g class="cat-eyes"><ellipse cx="48" cy="44" rx="5" ry="6" fill="${o.eye}"/><ellipse cx="72" cy="44" rx="5" ry="6" fill="${o.eye}"/>
      <ellipse cx="48" cy="44" rx="1.8" ry="5" fill="#111"/><ellipse cx="72" cy="44" rx="1.8" ry="5" fill="#111"/>
      <circle cx="49.5" cy="41.5" r="1.4" fill="#fff"/><circle cx="73.5" cy="41.5" r="1.4" fill="#fff"/></g>
    <path d="M56 52 h8 l-4 4 z" fill="${o.nose}"/>
    <path d="M60 56 q-3 4 -7 2 M60 56 q3 4 7 2" stroke="${o.mouth}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M42 54 l-16 -3 M42 58 l-16 2 M78 54 l16 -3 M78 58 l16 2" stroke="${o.whisker}" stroke-width="1.2" opacity=".85" stroke-linecap="round"/>
    ${santaHat(60, 23, 20, 26, o.hut)}
  </g>
  <ellipse cx="48" cy="117" rx="9" ry="6" fill="${o.paw}"/><ellipse cx="72" cy="117" rx="9" ry="6" fill="${o.paw}"/>
</svg>`;
}
const OUR_CATS = [
  { name: "Mogli", hut: "#FF3E8A", fur: "#f4f4f7", stroke: "#d9dbe3", ear: "#f9a8b8", eye: "#b5c46a", nose: "#f4a3b4", mouth: "#c98a96", whisker: "#9aa0ad", paw: "#ffffff" },
  { name: "Milky", hut: "#3D6AD6", fur: "#f7f7fa", stroke: "#d9dbe3", ear: "#f9a8b8", eye: "#8fb9a8", nose: "#f4a3b4", mouth: "#c98a96", whisker: "#9aa0ad", paw: "#ffffff" },
  { name: "Pröppi", hut: "#E53935", fur: "#17171c", stroke: "#4b4b5c", bib: "v", ear: "#3a2a30", eye: "#c3c25a", nose: "#2b2b30", mouth: "#555", whisker: "#e5e7eb", paw: "#fbfbfd" },
  { name: "Alma", hut: "#12A58B", fur: "#141418", stroke: "#4b4b5c", bib: "big", muzzle: "#fbfbfd", ear: "#3a2a30", eye: "#e2c93f", nose: "#2b2b30", mouth: "#777", whisker: "#e5e7eb", paw: "#fbfbfd" }
];
const CAT_SVG = `<div class="cats">${OUR_CATS.map((c, i) => `<span class="cat-btn" data-act="catTap" data-val="${i}" role="button" aria-label="${c.name}">${catSvg(c, i)}<span class="cat-name">${c.name}</span></span>`).join("")}</div>`;

// ============================================================
//  Zwei Designs: Neon Miami (Cedi) und Kühlschranktür (Anna)
//  Welches Design gilt, hängt davon ab, wer auf diesem Handy ausgewählt ist.
// ============================================================
// Standard: Anna = Pinnwand, sonst Neon Miami. In den Einstellungen kann man es pro Handy umstellen.
const isAnna = () => /^anna\b/i.test((nameOf(me()) || "").trim());
const DESIGNS = [["miami", "GTA", "Neon Miami"], ["pinnwand", "Pinnwand", "Zettel & Pinnnadeln"]];
const designChoice = () => { const v = safeLS.get("zuhause-design"); return DESIGNS.some(([k]) => k === v) ? v : ""; };
const theme = () => designChoice() || (isAnna() ? "pinnwand" : "miami");
function applyTheme() {
  const t = theme();
  document.body.toggleAttribute("data-silvester", silvester());
  if (document.body.dataset.theme !== t) {
    document.body.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "pinnwand" ? "#CFE6F5" : "#2B0A4A");
  }
}
const TICON = {
  sport: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
  geld: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  freizeit: '<path d="M3 20h18M12 20V9M12 9c-3-3-7-2-8 0M12 9c3-3 7-2 8 0M12 9c-1-3-4-5-6-4M12 9c1-3 4-5 6-4"/>',
  wohnung: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z"/>',
  essen: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 21V3c-2 1-3 4-3 8h3"/>',
  buch: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M19 19v2H6"/><path d="M9 7h6M9 10h4"/>',
  katze: '<path d="M5 20c0-5 2-8 7-8s7 3 7 8"/><path d="M7 12.5L6 4l4 3.5h4L18 4l-1 8.5"/><path d="M10 10.5h.01M14 10.5h.01"/><path d="M19 20c2 0 3-1.5 2.5-3"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
};
const ticon = (k, size, cls = "") => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TICON[k]}</svg>`;

// Naturgetreue Katzen in ihren echten Fellfarben
function realCat(o, w, edge) {
  const dark = !!o.bib, white = "#F6F3F0", sh = dark ? "#2A2A33" : "#D6D8E2", f = o.fur, h = Math.round(w * 80 / 60);
  const g = ` stroke="${edge}" stroke-width="0.8"`;
  const marks = o.bib === "v" ? `<path d="M25 33 L30 50 L35 33 C33 36 27 36 25 33 Z" fill="${white}"/>`
    : o.bib === "big" ? `<path d="M22 33 C22 48 26 56 30 58 C34 56 38 48 38 33 C35 36 25 36 22 33 Z" fill="${white}"/>` : "";
  const paw = dark ? white : f;
  return `<svg class="rcat" width="${w}" height="${h}" viewBox="0 0 60 80" aria-hidden="true" style="overflow:visible">
    <g class="rc-tail"><path d="M44 75 C58 76 60 60 52 52" fill="none" stroke="${f}" stroke-width="5.5" stroke-linecap="round"/></g>
    <g class="rc-body">
      <ellipse cx="16.5" cy="64" rx="8" ry="11" fill="${sh}"/><ellipse cx="43.5" cy="64" rx="8" ry="11" fill="${sh}"/>
      <path d="M18 75 C11 75 10 64 14 52 C17 42 20 36 23 31 L37 31 C40 36 43 42 46 52 C50 64 49 75 42 75 Z" fill="${f}"${g}/>${marks}
      <path d="M24 50 L24 73 M36 50 L36 73" stroke="${sh}" stroke-width="0.8"/>
      <ellipse cx="25.5" cy="74.5" rx="4" ry="2.4" fill="${paw}"/><ellipse class="rc-paw" cx="34.5" cy="74.5" rx="4" ry="2.4" fill="${paw}"/>
    </g>
    <g class="rc-head">
      <g class="rc-ear-l"><path d="M17.5 21 L19 5 L28 13 Z" fill="${f}"${g}/><path d="M20 17 L20.8 9 L25.5 13.5 Z" fill="${o.ear}"/></g>
      <g class="rc-ear-r"><path d="M42.5 21 L41 5 L32 13 Z" fill="${f}"${g}/><path d="M40 17 L39.2 9 L34.5 13.5 Z" fill="${o.ear}"/></g>
      <ellipse cx="30" cy="23" rx="12.5" ry="10.5" fill="${f}"${g}/>
      ${o.muzzle ? `<ellipse cx="30" cy="31.6" rx="3" ry="1.8" fill="${white}"/>` : ""}
      <g class="rc-eyes">
        <ellipse cx="25" cy="22" rx="2.8" ry="2.3" fill="${o.eye}"/><ellipse cx="35" cy="22" rx="2.8" ry="2.3" fill="${o.eye}"/>
        <ellipse cx="25" cy="22" rx="0.7" ry="1.9" fill="#111"/><ellipse cx="35" cy="22" rx="0.7" ry="1.9" fill="#111"/>
        <circle cx="25.8" cy="21.2" r="0.5" fill="#fff"/><circle cx="35.8" cy="21.2" r="0.5" fill="#fff"/>
      </g>
      <path d="M28.6 26.2 h2.8 l-1.4 1.6 z" fill="#E88FA0"/>
      <path d="M30 27.8 v1.2 M30 29 c-1 1 -2 1 -2.6 0.4 M30 29 c1 1 2 1 2.6 0.4" fill="none" stroke="#777" stroke-width="0.5"/>
      <ellipse class="rc-yawn" cx="30" cy="30.5" rx="2.2" ry="2.4" fill="#8A3A4A"/>
      <path d="M24 27 L13 25.5 M24 28.2 L13 29 M36 27 L47 25.5 M36 28.2 L47 29" stroke="${dark ? "#E5E7EB" : "#9AA0AD"}" stroke-width="0.45"/>
      ${santaHat(30, 14.5, 9.5, 12, o.hut)}
    </g>
  </svg>`;
}
// Die Katzen oben wechseln zufällig ihre Haltung: sitzen, liegen, strecken, umschauen, putzen, tippeln
const CAT_POSES = [["sit", 4], ["lie", 3], ["stretch", 1], ["look-l", 2], ["look-r", 2], ["groom", 2], ["shift", 1]];
function pickPose(prev) {
  const list = CAT_POSES.filter(([p]) => p !== prev), total = list.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [p, w] of list) { if ((r -= w) < 0) return p; }
  return "sit";
}
setInterval(() => {
  if (document.hidden || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  const now = Date.now();
  document.querySelectorAll(".rc-btn").forEach(b => {
    if (+(b.dataset.until || 0) > now) return;
    const pose = pickPose(b.dataset.pose || "sit");
    b.dataset.pose = pose;
    const ms = pose === "lie" ? 9000 + Math.random() * 12000 : pose === "sit" ? 4000 + Math.random() * 6000 : 2500 + Math.random() * 2500;
    b.dataset.until = String(now + ms);
  });
}, 1500);
const realCats = (w, edge, cls) => `<div class="${cls}">${OUR_CATS.map((c, i) => `<span class="cat-btn rc-btn" data-act="catTap" data-val="${i}" data-pose="sit" data-until="${Date.now() + 1500 + i * 1700}" style="--d:${(i * 1.3).toFixed(1)}s" role="button" aria-label="${c.name}">${realCat(c, w, edge)}<span class="cat-name">${c.name}</span></span>`).join("")}</div>`;

function essenInfo() {
  const thisKey = weekInfo().key, nk = nextWeekInfo().key;
  const cur = plannedDays(thisKey).filter(([i]) => +i >= todayIdx());
  const [key, days] = cur.length ? [thisKey, cur] : [nk, plannedDays(nk)];
  const isThis = key === thisKey;
  return { isThis, wk: store.get("weeks", key), days: days.map(([i, m]) => ({ i: +i, dish: m.dish, today: isThis && +i === todayIdx() })) };
}
const shortDay = i => DAY_NAMES[i].slice(0, 2);

function homeParts() {
  const n = names(), bal = balance();
  const balText = Math.abs(bal) < 0.005 ? "Ihr seid quitt" :
    bal > 0 ? `${esc(n.b)} schuldet ${esc(n.a)} ${euro(bal)}` : `${esc(n.a)} schuldet ${esc(n.b)} ${euro(-bal)}`;
  const openShop = store.list("shopping").filter(i => !i.done).length;
  const myOpenChores = chores().filter(c => mine(c) && !choreDone(c)).length;
  const date = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  const below = `
    <div class="th-more">${eventsBox()}</div>
    <div class="glance">
      <a href="#/geld"><b>${Math.abs(bal) < 0.005 ? "Quitt" : euro(Math.abs(bal))}</b><span>${Math.abs(bal) < 0.005 ? "Geld" : (bal > 0) === (me() === "a") ? "bekommst du" : "schuldest du"}</span></a>
      <a href="#/essen/einkauf"><b>${openShop || "✓"}</b><span>${openShop ? "einkaufen" : "Liste leer"}</span></a>
      <a href="#/wohnung"><b>${myOpenChores || "✓"}</b><span>${myOpenChores === 1 ? "Aufgabe" : "Aufgaben"}</span></a>
    </div>
    ${todoOverview()}
    <p style="text-align:center;margin-top:20px">${syncPill()}</p>`;
  return { balText, date, below, name: esc(nameOf(me())) };
}

// ---------- Startseite Neon Miami ----------
function viewHomeMiami() {
  const p = homeParts(), e = essenInfo();
  const palm = side => `<svg class="mh-palm mh-palm-${side}" width="96" height="160" viewBox="0 0 120 200" aria-hidden="true"><path d="M58 200 C60 150 66 100 78 60" fill="none" stroke="#170A26" stroke-width="7" stroke-linecap="round"/><path d="M78 60 C60 40 30 42 8 58 C34 50 56 54 78 60 Z M78 60 C70 34 52 18 30 14 C50 28 64 42 78 60 Z M78 60 C88 36 104 26 120 26 C104 38 92 48 78 60 Z M78 60 C98 56 112 66 118 84 C104 72 92 66 78 60 Z M78 60 C66 66 52 80 46 98 C58 82 68 72 78 60 Z" fill="#170A26"/></svg>`;
  let essen;
  if (!e.days.length) {
    essen = `<a class="mh-essen" href="#/essen"><span class="mh-band"><span class="mh-band-top"><span class="mh-script">Essen</span></span><span class="mh-dish">Glücksrad, Liste, Rezepte</span></span></a>`;
  } else {
    const [first, ...rest] = e.days;
    const label = first.today ? "Heute Abend" : e.isThis ? DAY_NAMES[first.i] : `Nächste Woche, ${DAY_NAMES[first.i]}`;
    essen = `<a class="mh-essen" href="#/essen/woche">
      <span class="mh-band"><span class="mh-band-top"><span class="mh-script">${label}</span>${e.wk ? `<span class="mh-theme">${esc(e.wk.emoji || "")} ${esc(e.wk.theme)}</span>` : ""}</span>
        <span class="mh-dish">${esc(first.dish)}</span></span>
      ${rest.length ? `<span class="mh-rest">${rest.map(d => `<span class="mh-row"><span class="mh-day">${shortDay(d.i)}</span><span>${esc(d.dish)}</span></span>`).join("")}</span>` : ""}
    </a>`;
  }
  const tile = (href, area, k, name, sub, size) => `<a class="mh-tile mh-${area}" href="${href}">${ticon(k, size, "mh-bigicon")}<span class="mh-tname">${name}</span><span class="mh-tsub">${sub}</span></a>`;
  return `
    <div class="mh-hero">
      <svg class="mh-sun" width="200" height="100" viewBox="0 0 200 100" aria-hidden="true"><defs><linearGradient id="mhsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE45C"/><stop offset="1" stop-color="#FF3E8A"/></linearGradient><clipPath id="mhsc"><rect x="0" y="0" width="200" height="56"/><rect x="0" y="62" width="200" height="8"/><rect x="0" y="75" width="200" height="6"/><rect x="0" y="86" width="200" height="4"/><rect x="0" y="95" width="200" height="3"/></clipPath></defs><circle cx="100" cy="100" r="98" fill="url(#mhsg)" clip-path="url(#mhsc)"/></svg>
      ${palm("l")}${palm("r")}<div class="mh-water"></div>
      ${isAnna() ? ALPAKA : ""}
      ${silvester() ? himmel() : ""}
      ${realCats(58, "#FF8FB8", "mh-cats")}
      <div class="mh-head"><div><div class="mh-date">${p.date}</div><h1 class="mh-hello">Hallo ${p.name}</h1></div>
        <button class="mh-gear" data-act="openSettings" aria-label="Einstellungen">${ticon("gear", 20)}</button></div>
      ${silvester() ? countdownNeon() : ""}
    </div>
    ${essen}
    <div class="mh-grid with-lern${isAnna() ? "" : " with-ern"}">
      ${tile("#/sport", "sport", "sport", "Sport", "Fortschritte & Workout", 150)}
      ${tile("#/geld", "geld", "geld", "Geld", p.balText, 80)}
      ${tile("#/freizeit", "freizeit", "freizeit", "Freizeit", "Urlaub, Ideen, Termine", 80)}
      ${tile("#/wohnung", "wohnung", "wohnung", "Wohnung", "Wochenplan", 90)}
      ${tile("#/katzen", "katzen", "katze", "Katzen", katzenSub(), 90)}
      ${isAnna() ? tile("#/ausbildung", "ausbildung", "buch", "Ausbildung", lernSub(), 90) : tile("#/studium", "studium", "buch", "Studium", studiumSub(), 90)}
      ${isAnna() ? "" : tile("#/ernaehrung", "ernaehrung", "essen", "Ernährung", ernSub(), 90)}
    </div>
    ${p.below}`;
}

// ---------- Geschenk: liegt bei Anna in den Terminen beim Tsokos Event, öffnet erst mit Code (Inhalt verschlüsselt in geschenk/daten.js) ----------
// Datum, Ort und Uhrzeit stehen nur im verschlüsselten Ticket. Nach dem ersten richtigen Code wird daraus der Termin.
const TSOKOS = "tsokos";
function tsokosTermin(g) {
  if (!g?.datum || store.get("events", TSOKOS)) return;
  store.add("events", { title: "Tsokos Event", emoji: "🔬", date: g.datum, repeat: "none", yearly: false, ort: g.ort || "", uhrzeit: g.uhrzeit || "" }, TSOKOS);
}
function geschenkKarte() {
  giftVorladen();
  const ev = store.get("events", TSOKOS), tage = ev ? daysUntil(ev.date) : null;
  const wann = !ev ? "Das Datum steht in deinem Geschenk."
    : `${fmtDate(ev.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}${tage > 1 ? `, noch ${tage} Tage` : tage === 1 ? ", morgen" : tage === 0 ? ", heute!" : ""}`;
  const wo = [ev?.uhrzeit, ev?.ort].filter(Boolean).join(", ");
  return `<section class="tsk">
    <div class="tsk-info"${ev ? ` data-act="editEvent" data-id="${TSOKOS}"` : ""}><h2>${esc(ev?.emoji || "🔬")} ${esc(ev?.title || "Tsokos Event")}</h2><p>${wann}</p>${wo ? `<p>${esc(wo)}</p>` : ""}</div>
    <button type="button" class="tsk-geschenk" data-act="openGift">${PAKET}<span>Geschenk öffnen</span></button>
  </section>`;
}
let giftOpen = false, giftGeholt = false;
// Dateien leise vorab holen, damit nach dem Code keine Wartezeit entsteht
function giftVorladen() {
  if (giftGeholt) return; giftGeholt = true;
  setTimeout(() => { if (!giftOpen) import("./geschenk/geschenk.js?v=115").then(m => m.vorladen()).catch(() => { giftGeholt = false; }); }, 2500);
}
// Übergang: Das Paket der Startseite fliegt an den Platz des 3D-Pakets, der Raum dahinter wird dunkelrot. Nur Verschiebung und Deckkraft,
// damit es weiterläuft, während die 3D-Szene entsteht; die blendet sich dann über das gleiche Bild.
function giftFlug(quelle) {
  const el = document.createElement("div"); el.className = "gift-flug"; el.innerHTML = `<div></div>`; const [raum] = el.children;
  const sanft = !matchMedia("(prefers-reduced-motion: reduce)").matches, dauer = 780; let bild = null;
  if (quelle) {
    const r = quelle.getBoundingClientRect(), w = innerWidth, h = innerHeight, g = Math.min(w, h * 4.1 / 6.6); // 4,1 m im Bild, so groß wie in szene.js (groesse)
    bild = quelle.cloneNode(); bild.className = ""; Object.assign(bild.style, { width: `${g}px`, height: `${g}px`, left: `${(w - g) / 2}px`, top: `${(h - g) / 2}px` }); el.append(bild);
    if (sanft) bild.animate([{ transform: `translate(${r.left + r.width / 2 - w / 2}px,${r.top + r.height / 2 - h / 2}px) scale(${r.width / g})` }, { transform: "none" }], { duration: dauer, easing: "cubic-bezier(.45,.05,.15,1)", fill: "both" });
    else bild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" });
    quelle.style.visibility = "hidden";
  }
  raum.animate([{ opacity: 0 }, { opacity: 1 }], { duration: sanft ? 520 : 300, easing: "ease-out", fill: "both" }); document.body.append(el);
  const da = new Promise(f => setTimeout(f, sanft ? dauer : 300)), los = new Promise(f => { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(f, 60))); setTimeout(f, 400); });
  return { los, da, weg() { el.remove(); if (quelle) quelle.style.visibility = ""; } }; // los: Flug läuft, da: angekommen
}
async function openGift(_, knopf) {
  if (giftOpen) return; giftOpen = true;
  const flug = giftFlug(knopf?.querySelector?.(".gift-bild"));
  const done = () => { flug.weg(); giftOpen = false; if (location.hash === "#/geschenk") location.hash = "#/"; };
  try {
    const { openGeschenk } = await import("./geschenk/geschenk.js?v=115");
    await flug.los; openGeschenk({ name: "SatzN", onClose: done, flug, onInhalt: i => tsokosTermin(i.g) });
  } catch (e) { console.warn("Geschenk", e); done(); toast("Dafür brauchst du kurz Internet"); }
}

// ---------- Startseite Kühlschranktür ----------
function viewHomePinnwand() {
  const p = homeParts(), e = essenInfo();
  const pin = c => `<svg class="ph-pin" width="26" height="34" viewBox="0 0 26 34" aria-hidden="true"><ellipse cx="17" cy="30" rx="5" ry="1.6" fill="rgba(31,42,68,0.25)"/><path d="M12 18 L15.5 30" stroke="#9AA3AE" stroke-width="1.6" stroke-linecap="round"/><path d="M8 14 C8 11 18 11 18 14 L17 19 C15 20.5 11 20.5 9 19 Z" fill="${c}"/><path d="M8 14 C8 11 18 11 18 14 L17 19 C15 20.5 11 20.5 9 19 Z" fill="rgba(0,0,0,0.18)"/><rect x="10" y="8" width="6" height="6" rx="1.5" fill="${c}"/><ellipse cx="13" cy="7" rx="8" ry="5.5" fill="${c}"/><ellipse cx="10.5" cy="5.2" rx="3" ry="1.6" fill="rgba(255,255,255,0.65)"/></svg>`;
  // Essen als Spiralblock: ganze Woche, Vergangenes durchgestrichen, heute eingekreist, freie Tage mit kleinem +
  const essenKey = e.isThis || !e.days.length ? weekInfo().key : nextWeekInfo().key;
  const essenThis = essenKey === weekInfo().key, essenPlan = mealPlan(essenKey), essenWk = store.get("weeks", essenKey);
  const shopOpen = store.list("shopping").filter(i => !i.done).length;
  const essen = `<div class="ph-plan ph-pad">
      <span class="ph-spiral" aria-hidden="true">${"<i></i>".repeat(11)}</span>
      <a class="ph-plan-head" href="#/essen/woche"><span class="ph-title">Essen</span><span class="ph-hand ph-red">${essenThis ? "" : "Nächste Woche: "}${essenWk ? `${esc(essenWk.emoji || "")} ${esc(essenWk.theme)}` : "Noch kein Thema"}</span></a>
      <div class="ph-pad-lines">${(() => {
        // Freie Tage ohne Gericht: Vergangene ausblenden, mehrere freie Tage hintereinander zu einer Zeile zusammenfassen
        const rows = [];
        for (let i = 0; i < 7; i++) {
          const m = essenPlan[i], past = essenThis && i < todayIdx(), today = essenThis && i === todayIdx();
          if (!m?.dish && past) continue;
          if (!m?.dish && !today) {
            let j = i; while (j + 1 < 7 && !essenPlan[j + 1]?.dish && !(essenThis && j + 1 === todayIdx())) j++;
            if (j > i) { rows.push(`<div class="ph-ln free run"><span class="ph-hand ph-dd run">${DAY_NAMES[i].slice(0, 2)}–${DAY_NAMES[j].slice(0, 2)}</span><span class="ph-hand ph-none">nichts geplant</span><button class="ph-plus" data-act="homeMeal" data-val="${i}" data-week="${essenThis ? "this" : "next"}" aria-label="${DAY_NAMES[i]}: Gericht eintragen">+</button></div>`); i = j; continue; }
          }
          const name = DAY_NAMES[i];
          const r = m?.dish && recipeFor(m);
          const day = `<span class="ph-hand ph-dd">${name.slice(0, 2)}${today ? `<svg class="ph-ring" viewBox="0 0 60 40" aria-hidden="true"><path d="M8 22 C6 8 50 4 54 18 C58 32 14 38 9 24 C7 17 20 9 34 9" fill="none" stroke="#E53935" stroke-width="2.6" stroke-linecap="round"/></svg>` : ""}</span>`;
          if (m?.dish) rows.push(`<a class="ph-ln ${past ? "past" : ""}" href="#/essen/woche">${day}<span class="ph-hand ph-dish">${r?.flag ? `<span class="ph-flag">${esc(r.flag)}</span>` : ""}${esc(m.dish)}</span></a>`);
          else rows.push(`<div class="ph-ln free">${day}<button class="ph-plus" data-act="homeMeal" data-val="${i}" data-week="${essenThis ? "this" : "next"}" aria-label="${name}: Gericht eintragen">+</button></div>`);
        }
        return rows.join("");
      })()}</div>
      <div class="ph-pad-foot"><a class="ph-chip green" href="#/essen/einkauf">🛒 ${shopOpen ? `${shopOpen} einkaufen` : "Liste leer"}</a><a class="ph-chip pink" href="#/essen/rezepte">Rezepte</a></div>
    </div>`;
  const note = (href, area, k, name, sub, mag) => `<a class="ph-note ph-${area}" href="${href}">${pin(mag)}${ticon(k, 28)}<span class="ph-tname">${name}</span><span class="ph-hand">${sub}</span></a>`;
  return `
    ${silvester() ? girlande() : ""}
    <div class="ph-head"><div><div class="ph-hand ph-date">${p.date}</div><h1 class="ph-hello">Hallo ${p.name}</h1></div>
      <button class="ph-gear" data-act="openSettings" aria-label="Einstellungen">${ticon("gear", 20)}</button></div>
    <div class="ph-catrow"><div class="ph-cloudbox"><svg class="ph-cloud" width="250" height="56" viewBox="0 0 250 56" aria-hidden="true"><path d="M18 52 C2 52 0 30 18 28 C16 12 40 6 52 18 C60 2 92 2 100 18 C110 6 136 8 140 22 C150 8 178 10 182 24 C196 12 222 18 220 32 C240 30 248 52 230 52 Z" fill="#FFFFFF"/><path d="M18 52 C8 52 4 44 8 38 C14 48 30 50 60 50 L200 50 C220 50 236 46 242 40 C246 48 240 52 230 52 Z" fill="#E3EEF7"/></svg>${realCats(50, "#1F2A44", "ph-cats")}</div>${isAnna() ? ALPAKA : ""}${napfSvg()}</div>
    ${silvester() ? abreisskalender() : ""}
    ${essen}
    <div class="ph-grid">
      ${note("#/sport", "sport", "sport", "Sport", "Fortschritte & Workout", "#1F2A44")}
      ${note("#/geld", "geld", "geld", "Geld", p.balText, "#E53935")}
      ${note("#/freizeit", "freizeit", "freizeit", "Freizeit", "Urlaub, Ideen, Termine", "#FFD23F")}
      ${note("#/wohnung", "wohnung", "wohnung", "Wohnung", "Wochenplan & Aufgaben", "#2E7D5B")}
      ${note("#/katzen", "katzen", "katze", "Katzen", katzenSub(), "#FF7A3D")}
      ${isAnna() ? note("#/ausbildung", "ausbildung", "buch", "Ausbildung", lernSub(), "#7C4DFF") : note("#/studium", "studium", "buch", "Studium", studiumSub(), "#00A3A3")}
      ${isAnna() ? "" : note("#/ernaehrung", "ernaehrung", "essen", "Ernährung", ernSub(), "#2E7D5B")}
    </div>
    ${p.below}`;
}

function lernSub() { const c = lernWeek().length, t = lernTimer(); return t.running ? "Timer läuft gerade" : c >= LERN_ZIEL ? "Wochenziel geschafft" : `${c} von ${LERN_ZIEL} Einheiten diese Woche`; }

function viewHome() {
  syncGymToProgress();
  ensureThemes();
  seedChores();
  seedWeeks();
  cleanDuplicates();
  return theme() === "pinnwand" ? viewHomePinnwand() : viewHomeMiami();
}

// ============================================================
//  GELD
// ============================================================
function shareOf(e) { return e.split === "half" ? e.amount / 2 : e.split === "other" ? e.amount : 0; }
// positiv = b schuldet a
function balance() {
  return store.list("expenses").reduce((sum, e) => sum + (e.paidBy === "a" ? 1 : -1) * shareOf(e), 0);
}

function viewGeld() {
  const n = names();
  const bal = balance();
  const list = store.list("expenses", "date").sort((x, y) => (y.date || "").localeCompare(x.date || "") || y.createdAt - x.createdAt);
  const month = today().slice(0, 7);
  const monthTotal = list.filter(e => e.kind !== "settle" && (e.date || "").startsWith(month)).reduce((s, e) => s + e.amount, 0);
  const debtor = bal > 0 ? "b" : "a";
  const quitt = Math.abs(bal) < 0.005;

  // nach Monat gruppieren
  let lastMonth = "", rows = "";
  list.forEach(e => {
    const m = (e.date || "").slice(0, 7);
    if (m !== lastMonth) {
      if (rows) rows += `</div>`;
      rows += `<div class="section-title">${fmtDate(e.date, { month: "long", year: "numeric" })}</div><div class="list">`;
      lastMonth = m;
    }
    const isSettle = e.kind === "settle";
    const splitText = isSettle ? `${esc(nameOf(e.paidBy))} → ${esc(nameOf(other(e.paidBy)))}` :
      `${esc(nameOf(e.paidBy))} hat bezahlt · ${e.split === "half" ? "geteilt" : e.split === "other" ? `nur für ${esc(nameOf(other(e.paidBy)))}` : "privat"}`;
    rows += `
      <div class="item lang" data-act="editExpense" data-id="${e.id}">
        <div class="ic">${isSettle ? "🤝" : esc(e.cat || "📦")}</div>
        <div class="main"><div class="t">${esc(e.title)}</div><div class="s">${fmtDate(e.date)} · ${splitText}</div></div>
        <div class="r">${euro(e.amount)}${!isSettle && e.split === "half" ? `<small>je ${euro(e.amount / 2)}</small>` : ""}</div>
      </div>`;
  });
  if (rows) rows += `</div>`;

  return `
    ${header("Geld")}
    <div class="hero" style="background:var(--geld)">
      <div class="label">Aktueller Stand</div>
      <div class="big">${quitt ? "Quitt 🎉" : euro(Math.abs(bal))}</div>
      <div class="small">${quitt ? "Niemand schuldet niemandem etwas." : `${esc(nameOf(debtor))} schuldet ${esc(nameOf(other(debtor)))}`}</div>
      <div class="row">
        ${quitt ? "" : `<button class="btn small" data-act="settleUp">🤝 Ausgleichen</button>`}
        <span class="btn small" style="pointer-events:none">Diesen Monat: ${euro(monthTotal)}</span>
      </div>
    </div>
    ${rows || empty("💸", "Noch keine Ausgaben. Tippe auf ＋, um die erste einzutragen.")}
    ${fab("addExpense", "geld")}`;
}

function expenseSheet(e) {
  const isNew = !e;
  e = e || { title: "", amount: "", paidBy: me(), split: "half", cat: "🛒", date: today() };
  const n = names();
  openSheet(isNew ? "Neue Ausgabe" : e.kind === "settle" ? "Ausgleich" : "Ausgabe bearbeiten", `
    <label class="field"><span>Wofür?</span><input class="input" name="title" value="${esc(e.title)}" placeholder="z.B. Wocheneinkauf" required></label>
    <div class="row2">
      <label class="field"><span>Betrag (€)</span><input class="input" name="amount" inputmode="decimal" value="${e.amount ? String(e.amount).replace(".", ",") : ""}" placeholder="0,00" required></label>
      <label class="field"><span>Datum</span><input class="input" type="date" name="date" value="${esc(e.date)}"></label>
    </div>
    <div class="field"><span>Wer hat bezahlt?</span>${seg("paidBy", [["a", esc(n.a)], ["b", esc(n.b)]], e.paidBy)}</div>
    ${e.kind === "settle" ? "" : `
    <div class="field"><span>Aufteilung</span>${seg("split", [["half", "50 / 50"], ["other", "Komplett für den anderen"], ["self", "Privat"]], e.split)}</div>
    <div class="field"><span>Kategorie</span>${seg("cat", EXPENSE_CATS.map(([em, l]) => [em, `${em} ${l}`]), e.cat)}</div>`}
    <button class="btn primary full">${isNew ? "Speichern" : "Änderungen speichern"}</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteExpense" data-id="${e.id}">Löschen</button>`}
  `, {
    onSubmit(d) {
      const amount = parseNum(d.amount);
      if (amount <= 0) { toast("Bitte einen Betrag eingeben"); return false; }
      const obj = { title: d.title.trim(), amount, paidBy: d.paidBy, date: d.date || today() };
      if (e.kind !== "settle") Object.assign(obj, { split: d.split, cat: d.cat, kind: "expense" });
      if (isNew) store.add("expenses", obj); else store.update("expenses", e.id, obj);
      toast("Gespeichert ✓");
    }
  });
}

// ============================================================
//  ESSEN
// ============================================================
let wheelRotation = 0;
let spinning = false;
// Zweiter Versuch: { first: Thema vom ersten Dreh, wk: Zielwoche } während des zweiten Drehs und der Auswahl
let secondChance = null;

function viewEssen(tab = "rad", id) {
  if (tab === "rezept" && id) return viewRecipe(id);
  ensureThemes();
  seedWeeks();
  if (tab === "flyer" && id) return viewFlyer(id);
  let body = "";
  if (tab === "rad") body = viewWheel();
  else if (tab === "woche") body = viewPlan();
  else if (tab === "einkauf") body = viewShopping();
  else body = viewRecipes();
  return `
    ${header("Essen")}
    ${tabs("#/essen", [["rad", "🎡 Rad"], ["woche", "🗓️ Woche"], ["einkauf", "🛒 Einkauf"], ["rezepte", "📖 Rezeptbuch"]], tab)}
    ${body}`;
}

function themes() { return store.list("themes", "createdAt", false); }
const GROUPS = { A: "Länderküchen", B: "Deutschland & Nachbarn" };
const themeByName = name => themes().find(t => t.name === name);
const wheelSkip = () => settings().wheelSkip !== false;
// Themen, die gerade auf dem Rad sind: angeschaltet und (bei "nicht nochmal ziehen") noch nicht gezogen
function wheelPool() {
  const drawn = wheelSkip() ? store.list("weeks").filter(w => w.counted !== false).map(w => w.theme) : [];
  return themes().filter(t => t.active !== false && !drawn.includes(t.name) && t.name !== secondChance?.first.name);
}

function seedWeeks() {
  const fixed = window.APP_CONFIG.festeWochen || {};
  const done = settings().seededWeeks || [];
  const todo = Object.keys(fixed).filter(k => !done.includes(k));
  if (!todo.length || !settings().nameA || !dataReady()) return;
  store.update("settings", "main", { seededWeeks: [...done, ...todo] });
  todo.forEach(k => {
    const { meals, ...w } = fixed[k];
    const data = { key: k, by: "a", counted: true, ...w };
    if (!store.get("weeks", k)) store.add("weeks", data, k);
    else if (w.override) store.update("weeks", k, data);
    if (meals && !store.get("meals", k)) Object.entries(meals).forEach(([d, dish]) => setMeal(k, Number(d), dish, true));
  });
}

const THEMES_VERSION = 3; // 3 = eure Themen + Skandinavisch-Gerichte aus dem Flyer
function ensureThemes() {
  if (!settings().nameA || !dataReady()) return;
  // Skandinavisch: nur die 4 Gerichte, die wirklich gekocht werden (Cedis Wunsch)
  if (settings().themesVersion === THEMES_VERSION && !settings().skandiFix) {
    const t = themes().find(x => x.name === "Skandinavisch");
    if (t) store.update("themes", t.id, { dishes: (t.dishes || []).filter(d => !["Smørrebrød", "Zimtschnecken"].includes(d)) });
    store.update("settings", "main", { skandiFix: true });
  }
  if (settings().themesVersion === THEMES_VERSION) return;
  themes().forEach(t => store.remove("themes", t.id));
  (window.APP_CONFIG.startThemen || []).forEach((t, i) => store.add("themes", { ...t, active: true, createdAt: Date.now() + i }));
  store.update("settings", "main", { themesVersion: THEMES_VERSION, skandiFix: true });
}

function weekCard(label, w, cls = "") {
  const t = w && themeByName(w.theme);
  return `<div class="week-box ${cls}">
    <div class="lbl">${label}</div>
    ${w ? `<div class="e">${esc(w.emoji)}</div><div class="n">${esc(w.theme)}</div>${t?.group ? `<div class="grp">${esc(GROUPS[t.group] || "")}</div>` : ""}${w.by && w.spunAt ? `<div class="by">gedreht von ${esc(nameOf(w.by) || "")}</div>` : ""}`
      : `<div class="e">${cls ? "🎡" : "🤷"}</div><div class="n muted">${cls ? (isSunday() ? "Heute drehen!" : "Am Sonntag drehen") : "Kein Thema"}</div>`}
  </div>`;
}
function dishesCard(title, w) {
  const t = w && themeByName(w.theme);
  if (!t?.dishes?.length) return "";
  const recipes = store.list("recipes").filter(r => r.theme === w.theme);
  return `<div class="card">
    <h2>${title}: ${esc(w.emoji)} ${esc(w.theme)}</h2>
    ${t.dishes.filter(d => !recipes.some(r => r.title === d)).map(d => `<div class="dish">• ${esc(d)}</div>`).join("")}
    ${recipes.length ? `<div class="list" style="margin-top:12px">${recipes.map(recipeRow).join("")}</div>` : ""}
  </div>`;
}

function viewWheel() {
  const wk = weekInfo(), nx = nextWeekInfo();
  const current = store.get("weeks", wk.key);
  const next = store.get("weeks", nx.key);
  const pool = wheelPool();
  const all = themes();
  const history = store.list("weeks", "key").filter(w => w.counted !== false);
  const target = wheelTarget();
  const tw = target === "this" ? current : next;
  const roundOver = !pool.length && wheelSkip() && all.some(t => t.active !== false);
  return `
    <div class="week-pair">
      ${weekCard(`Diese Woche · KW ${wk.week}`, current)}
      ${weekCard(`Nächste Woche · KW ${nx.week}`, next, "next")}
    </div>
    ${isSunday() && !next ? `<p class="note warn">🎡 Heute ist Sonntag: Zeit, das Thema für nächste Woche (${weekRange(Date.now() + 7 * 86400000)}) zu drehen!</p>` : ""}
    ${!current && !isSunday() ? `<div class="wheel-target"><span>Drehen für</span>
      <div class="seg">${[["this", "Diese Woche"], ["next", "Nächste Woche"]].map(([v, l]) => `<button type="button" data-act="wheelTarget" data-val="${v}" class="${v === target ? "on" : ""}">${l}</button>`).join("")}</div></div>` : ""}
    ${pool.length ? `
    <div class="wheel-wrap">
      <div class="wheel-pointer" aria-hidden="true"><svg viewBox="0 0 32 60" width="32" height="60"><path class="tongue" d="M9 15 Q16 62 16 58 Q16 62 23 15 Z"/><circle class="knob" cx="16" cy="15" r="12"/><circle class="screw" cx="16" cy="15" r="4"/><path class="slot" d="M13 15 h6"/></svg></div>
      <canvas id="wheel" width="680" height="680" style="transform:rotate(${wheelRotation}deg)" data-act="spin" role="button" aria-label="Rad drehen"></canvas>
      <div class="wheel-hub" aria-hidden="true">${wheelHub()}</div>
    </div>` : roundOver ? `<div class="round-over"><div class="e">🏆</div><b>Runde geschafft!</b><p>Alle ${all.filter(t => t.active !== false).length} Themen waren schon dran. Startet eine neue Runde, dann kommen alle wieder aufs Rad. Der Verlauf bleibt sichtbar.</p><button class="btn primary full" style="background:var(--essen)" data-act="resetHistory">Neue Runde starten</button></div>`
      : `<p class="note warn">Keine Themen angeschaltet. Schaltet unten welche an.</p>`}
    ${pool.length ? `<button class="btn primary full" style="background:var(--essen)" data-act="spin">${tw ? (target === "this" ? "Diese Woche neu drehen" : "Nächste Woche neu drehen") : target === "this" ? "Für diese Woche drehen!" : "Für nächste Woche drehen!"}</button>
    <div class="wheel-meta"><span>${pool.length === 1 ? "Nur noch 1 Thema" : `${pool.length} Themen`} auf dem Rad</span>
      <button type="button" class="wheel-sound ${wheelSoundOn() ? "on" : ""}" data-act="wheelSound" aria-pressed="${wheelSoundOn()}">${wheelSoundOn() ? "Ton an" : "Ton aus"}</button></div>` : ""}

    ${next ? `<button class="btn full" style="margin:4px 0 14px" data-act="goPlanNext">🗓️ Abendessen für KW ${nx.week} planen</button>` : ""}
    ${dishesCard("Diese Woche", current)}
    ${dishesCard("Nächste Woche", next)}

    <div class="section-title">Was darf aufs Rad? <button data-act="editThemes">Bearbeiten</button></div>
    ${Object.entries(GROUPS).map(([g, label]) => `
      <div class="grp-label">${label}</div>
      <div class="theme-chips">${all.filter(t => (t.group || "A") === g).map(t => `
        <button class="tchip ${t.active === false ? "off" : ""}" data-act="toggleTheme" data-id="${t.id}">${esc(t.emoji)} ${esc(t.name)}</button>`).join("")}
      </div>`).join("")}
    <div class="seg" style="margin-top:10px">
      <button data-act="themePreset" data-val="all">Alle an</button>
      <button data-act="themePreset" data-val="A">Nur Länder</button>
      <button data-act="themePreset" data-val="B">Nur Deutschland & Nachbarn</button>
    </div>

    <div class="section-title">Schon gekocht</div>
    <button class="toggle-row" data-act="toggleSkip"><span class="check ${wheelSkip() ? "on" : ""}">${wheelSkip() ? "✓" : ""}</span> Gezogene Themen nicht nochmal ziehen</button>
    ${history.length ? `<div class="list">${history.map(w => `<div class="item"><div class="ic">${esc(w.emoji)}</div><div class="main"><div class="t">${esc(w.theme)}</div><div class="s">KW ${esc(w.key.split("-W")[1])} · ${weekRangeFromKey(w.key)}</div></div></div>`).join("")}</div>
      <div class="row2" style="margin-top:10px"><button class="btn small" data-act="undoWeek">Letzten Eintrag löschen</button><button class="btn small" data-act="resetHistory">Neue Runde</button></div>`
      : `<div class="empty" style="padding:16px">Noch nichts gezogen.</div>`}`;
}
function weekRangeFromKey(key) {
  const [y, w] = key.split("-W").map(Number);
  const jan4 = new Date(y, 0, 4);
  const mon = new Date(jan4); mon.setDate(jan4.getDate() - ((jan4.getDay() || 7) - 1) + (w - 1) * 7);
  return weekRange(mon);
}

let wheelList = [];
// Deko in der Radmitte: Miami = Neon-Sonne wie auf der Startseite, Pinnwand = Kopf einer Pinnnadel
function wheelHub() {
  const t = document.body.dataset.theme;
  if (t === "miami") return `<svg viewBox="0 0 80 80"><defs><linearGradient id="hubg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE45C"/><stop offset="1" stop-color="#FF3E8A"/></linearGradient><clipPath id="hubc"><rect x="0" y="0" width="80" height="44"/><rect x="0" y="48" width="80" height="5"/><rect x="0" y="57" width="80" height="4"/><rect x="0" y="65" width="80" height="3"/></clipPath></defs><circle cx="40" cy="40" r="39" fill="#170A26"/><circle cx="40" cy="44" r="27" fill="url(#hubg)" clip-path="url(#hubc)"/></svg>`;
  if (t === "pinnwand") return `<svg viewBox="0 0 80 80"><defs><radialGradient id="hubp" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FF8A80"/><stop offset=".55" stop-color="#E53935"/><stop offset="1" stop-color="#9E1F1C"/></radialGradient></defs><circle cx="42" cy="44" r="30" fill="rgba(31,42,68,.18)"/><circle cx="40" cy="40" r="30" fill="url(#hubp)"/><ellipse cx="31" cy="29" rx="9" ry="6" fill="rgba(255,255,255,.7)"/></svg>`;
  return `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" fill="#feca57" stroke="#fff" stroke-width="5"/></svg>`;
}
let wheelTargetChoice = null;
// Wurde für diese Woche noch nicht gedreht (z.B. Sonntag vergessen), darf man unter der Woche auch für diese Woche drehen
function wheelTarget() {
  if (isSunday() || store.get("weeks", weekInfo().key)) return "next";
  return wheelTargetChoice || "this";
}
const wheelSoundOn = () => safeLS.get("zuhause-radton") !== "aus";
function drawWheel() {
  const c = $("#wheel");
  if (!c) return;
  const th = wheelList = wheelPool();
  const pal = wheelPalette();
  const ctx = c.getContext("2d");
  const size = c.width, R = size / 2, r = R - 26;
  const n = th.length, segA = (Math.PI * 2) / n, L = pal.fill.length;
  ctx.clearRect(0, 0, size, size);
  // Rand; die Stifte an den Feldgrenzen kommen nach den Feldern
  ctx.beginPath(); ctx.arc(R, R, R - 1, 0, Math.PI * 2); ctx.fillStyle = pal.rim; ctx.fill();
  th.forEach((t, i) => {
    const start = -Math.PI / 2 + i * segA;
    // Farbe: nie zwei gleiche nebeneinander (auch nicht letztes neben erstem Feld)
    let ci = i % L;
    if (i === n - 1 && n > 1 && ci === 0) ci = 1;
    ctx.beginPath();
    ctx.moveTo(R, R);
    ctx.arc(R, R, r, start, start + segA);
    ctx.closePath();
    ctx.fillStyle = n === 1 ? pal.fill[0] : pal.fill[ci];
    ctx.fill();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(start + segA / 2);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = pal.text;
    // Emoji groß außen als Bild, Name davor; der Name wird kleiner, bis er bis zur Mitte passt
    const es = n > 14 ? 40 : n > 8 ? 50 : 60;
    ctx.font = `${es}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText(t.emoji || "🍽️", r - 12, 2);
    const end = r - 12 - es - 12, avail = end - 96;
    let fs = n > 14 ? 24 : n > 8 ? 28 : 32;
    const font = () => `700 ${fs}px -apple-system, "Instrument Sans", sans-serif`;
    ctx.font = font();
    while (fs > 17 && ctx.measureText(t.name).width > avail) { fs--; ctx.font = font(); }
    if (pal.shadow) { ctx.shadowColor = pal.shadow; ctx.shadowBlur = 4; }
    ctx.fillText(t.name, end, 1, avail);
    ctx.restore();
  });
  // Stifte an jeder Feldgrenze: daran hakt der Zeiger
  if (n > 1) for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + k * segA, x = R + Math.cos(a) * (R - 14), y = R + Math.sin(a) * (R - 14);
    ctx.beginPath(); ctx.arc(x + 1.5, y + 2.5, 9, 0, Math.PI * 2); ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = pal.bulb[0]; ctx.fill();
    ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 3, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill();
  }
}

// Klick-Geräusch, wenn ein Feld am Zeiger vorbeirauscht (iPhones können nicht vibrieren)
let audioCtx = null;
function tick() {
  if (!wheelSoundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(1500, t0); o.frequency.exponentialRampToValueAtTime(500, t0 + 0.04);
    g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    o.connect(g).connect(audioCtx.destination); o.start(t0); o.stop(t0 + 0.06);
  } catch { }
}
function fanfare() {
  if (!wheelSoundOn() || !audioCtx) return;
  try {
    [523, 659, 784, 1047].forEach((f, i) => {
      const t0 = audioCtx.currentTime + i * 0.11, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.13, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + (i === 3 ? 0.5 : 0.18));
      o.connect(g).connect(audioCtx.destination); o.start(t0); o.stop(t0 + 0.55);
    });
  } catch { }
}
// Echte Dreh-Physik: Reibung bremst, jeder Stift an einer Feldgrenze drückt gegen den Zeiger.
// Reicht der Schwung nicht mehr über einen Stift, stockt das Rad und rollt ein Stück zurück.
const SPIN_PHYS = { A: 40, B: 0.35, K: 120, D: 6 };
function physStep(st, dt, n) {
  const seg = 360 / n, d = Math.min(seg * 0.4, SPIN_PHYS.D), { A, B, K } = SPIN_PHYS;
  const pos = th => ((-th % 360) + 360) % 360;
  const p = pos(st.th), s = p - Math.round(p / seg) * seg; // Abstand zum nächsten Stift
  if (n > 1 && st.side === 0 && !st.free && Math.abs(s) < d) st.side = s > 0 ? 1 : -1;
  let acc = -Math.sign(st.w) * (A + B * Math.abs(st.w));
  if (st.side === 1) acc -= K * (d - s);
  if (st.side === -1) acc += K * (d + s);
  let nw = st.w + acc * dt;
  if (st.side === 0 && st.w !== 0 && Math.sign(nw) !== Math.sign(st.w)) nw = 0;
  st.w = nw; st.th += nw * dt;
  const p2 = pos(st.th), s2 = p2 - Math.round(p2 / seg) * seg;
  let snap = false;
  if (st.side === 1 && (s2 <= 0 || s2 < s - seg / 2)) { st.side = 0; st.free = true; snap = true; }
  else if (st.side === -1 && (s2 >= 0 || s2 > s + seg / 2)) { st.side = 0; st.free = true; snap = true; }
  else if (st.side !== 0 && Math.abs(s2) >= d) st.side = 0;
  if (Math.abs(s2) >= d) st.free = false;
  // Zeiger biegt sich mit dem Stift, schnippt danach zurück
  st.bend = st.side === 1 ? -(d - s2) / d * 32 : st.side === -1 ? (d + s2) / d * 32 : st.bend;
  if (st.side === 0) { st.bv = (st.bv || 0) + (-260 * st.bend - 9 * (st.bv || 0)) * dt; st.bend += st.bv * dt; } else st.bv = 0;
  return snap;
}
function runSpin(c, n, done) {
  const ptr = $(".wheel-pointer");
  const st = { th: 0, w: 900 + Math.random() * 500, side: 0, bend: 0 };
  let last = performance.now(), total = 0, wentBack = false;
  const frame = now => {
    if (!c.isConnected) return done(st, wentBack);
    let dt = Math.min((now - last) / 1000, 1 / 20); last = now; total += dt;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240); dt -= h;
      if (physStep(st, h, n)) tick();
      if (st.w < 0) wentBack = true;
    }
    c.style.transform = `rotate(${st.th}deg)`;
    if (ptr) ptr.style.transform = `translateX(-50%) rotate(${st.bend}deg)`;
    const resting = Math.abs(st.w) < 1.5 && st.side === 0 && Math.abs(st.bend) < 0.5;
    if (resting || total > 14) { if (ptr) ptr.style.transform = ""; return done(st, wentBack); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function spin(ds, el, confirmed) {
  const th = wheelList.length ? wheelList : wheelPool();
  if (spinning || !th.length) return;
  const second = secondChance;
  const targetWeek = second ? second.wk : wheelTarget() === "this" ? weekInfo() : nextWeekInfo();
  const label = targetWeek.key === weekInfo().key ? "diese Woche" : "nächste Woche";
  const existing = second ? null : store.get("weeks", targetWeek.key);
  const planned = Object.keys(mealPlan(targetWeek.key)).length;
  if (existing && !confirmed) return ask(`${esc(existing.emoji)} ${esc(existing.theme)} für ${label} ersetzen?${planned ? `<span class="ask-sub">Der Essensplan für KW ${targetWeek.week} (${planned} ${planned === 1 ? "Gericht" : "Gerichte"}) wird dabei geleert, die Einkaufsliste passt sich an.</span>` : ""}`, "Neu drehen", () => setTimeout(() => spin(null, null, true), 350));
  // Ton auf dem iPhone nur nach Fingertipp erlaubt: hier entsperren
  if (wheelSoundOn()) { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch { } }
  spinning = true;
  const c = $("#wheel");
  c.style.transition = "none";
  $(".wheel-wrap")?.classList.add("spinning");
  if (navigator.vibrate) navigator.vibrate(30);
  runSpin(c, th.length, (st, wentBack) => {
    // Ergebnis = Feld, auf dem der Zeiger am Ende wirklich steht
    const p = ((-st.th % 360) + 360) % 360;
    const t = th[Math.min(th.length - 1, Math.floor(p / (360 / th.length)))];
    wheelRotation = st.th;
    if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
    fanfare();
    $(".wheel-wrap")?.classList.remove("spinning");
    $(".wheel-wrap")?.classList.add("won");
    // speichern, kurz stehen lassen, dann Ergebnis groß zeigen
    if (!second) {
      if (existing && planned) { store.add("meals", { key: targetWeek.key, days: {} }, targetWeek.key); syncShopping(targetWeek.key, true); }
      saveWeekTheme(t, targetWeek);
    }
    setTimeout(() => {
      wheelRotation = 0;
      spinning = false;
      wheelTargetChoice = null;
      render();
      if (second) choiceSheet(second.first, t, targetWeek);
      else revealSheet(t, targetWeek, true);
    }, wentBack ? 1300 : 1100);
  });
}

const saveWeekTheme = (t, wk) => store.add("weeks", { key: wk.key, theme: t.name, emoji: t.emoji || "🍽️", by: me(), counted: true, spunAt: Date.now() }, wk.key);
// Zweites Mal drehen: erstes Ergebnis bleibt gespeichert, bis eins der beiden gewählt ist
function spinAgain(ds) {
  const first = themes().find(t => t.name === ds.name);
  const wk = { key: ds.key, week: Number(ds.key.split("-W")[1]) };
  closeSheet();
  if (!first) return;
  secondChance = { first, wk };
  render();
  setTimeout(() => spin(null, null, true), 250);
}
// Nach dem zweiten Dreh: zwischen beiden Themen wählen
function choiceSheet(a, b, wk) {
  const card = t => `<button type="button" class="pick" data-act="pickTheme" data-name="${esc(t.name)}" data-key="${esc(wk.key)}">
    <span class="e">${esc(t.emoji || "🍽️")}</span><span class="n">${esc(t.name)}</span>
    ${(t.dishes || []).length ? `<span class="d">${(t.dishes || []).slice(0, 3).map(esc).join(" · ")}</span>` : ""}</button>`;
  openSheet("", `
    <div class="choice">
      <div class="lbl">KW ${wk.week} · ${weekRangeFromKey(wk.key)}</div>
      <div class="q">Welches Thema nehmt ihr?</div>
      <div class="picks">${card(a)}<span class="vs">oder</span>${card(b)}</div>
    </div>`);
}
function pickTheme(ds) {
  const t = themes().find(x => x.name === ds.name);
  const wk = { key: ds.key, week: Number(ds.key.split("-W")[1]) };
  secondChance = null;
  closeSheet();
  if (!t) return;
  saveWeekTheme(t, wk);
  revealSheet(t, wk, false);
}

// Großes Ergebnis nach dem Drehen, mit den Gerichten und direktem Weg zum Essensplan
function revealSheet(t, wk, canSpinAgain) {
  const dishes = t.dishes || [];
  const confetti = Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 6) * 0.12}s;background:${wheelPalette().fill[i % wheelPalette().fill.length]}"></i>`).join("");
  openSheet("", `
    <div class="reveal">
      <div class="confetti" aria-hidden="true">${confetti}</div>
      <div class="lbl">KW ${wk.week} · ${weekRangeFromKey(wk.key)}</div>
      <div class="e">${esc(t.emoji || "🍽️")}</div>
      <div class="n">${esc(t.title || t.name)}</div>
      ${t.group ? `<div class="grp">${esc(GROUPS[t.group] || "")}</div>` : ""}
      ${dishes.length ? `<div class="ideas"><span>Ideen für die Woche</span>${dishes.map(d => `<div>${esc(d)}</div>`).join("")}</div>` : ""}
    </div>
    <button type="button" class="btn primary full" style="background:var(--essen)" data-act="${wk.key === weekInfo().key ? "goPlanThis" : "goPlanNext"}">🗓️ Abendessen planen</button>
    ${canSpinAgain && wheelPool().some(x => x.name !== t.name) ? `<button type="button" class="btn full" style="margin-top:8px" data-act="spinAgain" data-name="${esc(t.name)}" data-key="${esc(wk.key)}">🎡 Zweites Mal drehen</button><p class="note" style="text-align:center;margin:6px 0 0">Danach könnt ihr zwischen beiden Themen wählen.</p>` : ""}
    <button type="button" class="btn full" style="margin-top:8px" data-act="closeSheet">Fertig</button>`);
}

function themesSheet() {
  const list = () => Object.entries(GROUPS).map(([g, label]) => `
    <div class="section-title">${label}</div>
    <div class="list">${themes().filter(t => (t.group || "A") === g).map(t => `
      <div class="item"><div class="ic">${esc(t.emoji)}</div>
      <div class="main" data-act="editTheme" data-id="${t.id}"><div class="t">${esc(t.name)}</div><div class="s">${(t.dishes || []).length} Gerichte · antippen zum Bearbeiten</div></div>
      <button type="button" class="del" data-act="deleteTheme" data-id="${t.id}">✕</button></div>`).join("")}</div>`).join("");
  openSheet("Themen fürs Glücksrad", `
    <div class="addline">
      <input class="input" name="emoji" placeholder="🍕" style="flex:0 0 64px;text-align:center">
      <input class="input" name="name" placeholder="Neues Thema">
      <button class="btn primary">＋</button>
    </div>
    <div class="field"><span>Gruppe für neues Thema</span>${seg("group", [["A", "Länderküche"], ["B", "Deutschland & Nachbarn"]], "A")}</div>
    <div id="theme-list">${list()}</div>
  `, {
    onSubmit(d, form) {
      if (!d.name.trim()) return false;
      store.add("themes", { name: d.name.trim(), emoji: d.emoji.trim() || "🍽️", group: d.group, dishes: [], active: true });
      form.name.value = ""; form.emoji.value = "";
      $("#theme-list").innerHTML = list();
      return false;
    }
  });
  themesSheet.refresh = () => { const el = $("#theme-list"); if (el) el.innerHTML = list(); };
}
function themeEditSheet(t) {
  themesSheet.refresh = null;
  openSheet(`${esc(t.emoji)} ${esc(t.name)}`, `
    <div class="addline">
      <input class="input" name="emoji" value="${esc(t.emoji)}" style="flex:0 0 64px;text-align:center">
      <input class="input" name="name" value="${esc(t.name)}" required>
    </div>
    <div class="field"><span>Gruppe</span>${seg("group", [["A", "Länderküche"], ["B", "Deutschland & Nachbarn"]], t.group || "A")}</div>
    <label class="field"><span>Gerichte (eins pro Zeile)</span><textarea class="input" name="dishes" style="min-height:150px">${esc((t.dishes || []).join("\n"))}</textarea></label>
    <button class="btn primary full" style="background:var(--essen)">Speichern</button>
  `, {
    onSubmit(d) {
      store.update("themes", t.id, { emoji: d.emoji.trim() || "🍽️", name: d.name.trim(), group: d.group,
        dishes: d.dishes.split("\n").map(s => s.trim()).filter(Boolean) });
      toast("Thema gespeichert ✓");
    }
  });
}

// ---------- Einkaufsliste ----------
function viewShopping() {
  const items = store.list("shopping", "createdAt", false);
  const open = items.filter(i => !i.done), done = items.filter(i => i.done);
  const row = i => `
    <div class="item ${i.done ? "done" : ""}">
      <button class="check ${i.done ? "on" : ""}" data-act="toggleShop" data-id="${i.id}">${i.done ? "✓" : ""}</button>
      <div class="main" data-act="toggleShop" data-id="${i.id}"><div class="t">${esc(i.text)}</div>${i.from ? `<div class="s">${esc(i.from)}</div>` : ""}</div>
      <button class="del" data-act="deleteShop" data-id="${i.id}">✕</button>
    </div>`;
  const groups = Object.keys(CATEGORIES).map(c => [c, open.filter(i => (i.cat || "sonst") === c)]).filter(([, l]) => l.length);
  return `
    <form class="addline" id="shop-form">
      <input class="input" id="shop-input" name="text" placeholder="Was brauchen wir?" enterkeyhint="done">
      <button class="btn primary" style="background:var(--essen)">＋</button>
    </form>
    ${open.length ? groups.map(([c, l]) => `<div class="section-title">${CATEGORIES[c]} (${l.length})</div><div class="list">${l.map(row).join("")}</div>`).join("") : empty("🛒", "Die Einkaufsliste ist leer.")}
    ${done.length ? `<div class="section-title">Erledigt (${done.length}) <button data-act="clearShop">Aufräumen</button></div><div class="list">${done.map(row).join("")}</div>` : ""}`;
}

// ---------- Rezepte ----------
let recipeFilter = "";
function recipeRow(r) {
  const th = themes().find(t => t.name === r.theme);
  return `<a class="item" href="#/essen/rezept/${r.id}">
    <div class="ic">${esc(th?.emoji || "📖")}</div>
    <div class="main"><div class="t">${r.flag ? esc(r.flag) + " " : ""}${esc(r.title)}</div><div class="s">${esc(r.subtitle || r.theme || "Ohne Thema")}${r.duration ? ` · ${esc(r.duration)}` : ""}</div></div>
    <div class="r" style="color:var(--muted)">›</div></a>`;
}
// ============================================================
//  REZEPTBUCH: alles, was laut Wochenplan schon gegessen wurde, mit Sternen
// ============================================================
let recipeView = "buch"; // "buch" | "alle"
let bookSort = "land";
const RATE_CATS = [
  ["taste", "Geschmack", "1 = naja · 5 = super lecker"],
  ["time", "Zeitaufwand", "1 = dauert lange · 5 = sehr schnell"],
  ["effort", "Schwierigkeit", "1 = knifflig · 5 = sehr einfach"]
];
const BOOK_SORTS = [["land", "Nach Ländern"], ["taste", "Sehr lecker"], ["time", "Sehr schnell"], ["effort", "Sehr einfach"], ["last", "Zuletzt gegessen"], ["often", "Am häufigsten"], ["unrated", "Noch nicht bewertet"]];
const dishKey = s => String(s || "").trim().toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "") || "gericht";
const endOfToday = () => { const d = parseDate(today()); d.setHours(23, 59, 59); return d; };
// Alle gegessenen Gerichte aus den Wochenplänen (heute und früher), gruppiert nach Gericht
function bookEntries() {
  const map = new Map(), now = endOfToday();
  store.list("meals").forEach(m => {
    if (!m.key || !/^\d{4}-W\d{2}$/.test(m.key)) return;
    const wk = store.get("weeks", m.key);
    Object.entries(m.days || {}).forEach(([i, d]) => {
      if (!d || !d.dish) return;
      const date = dayDate(m.key, Number(i));
      if (date > now) return;
      const k = dishKey(d.dish), r = recipeFor(d);
      const e = map.get(k) || { key: k, dish: d.dish, dates: [], theme: "", emoji: "", recipe: null };
      e.dates.push(date);
      if (!e.recipe && r) e.recipe = r;
      const theme = wk?.theme || r?.theme || "";
      if (theme && (!e.theme || date >= Math.max(...e.dates))) { e.theme = theme; e.emoji = wk?.emoji || themes().find(t => t.name === theme)?.emoji || ""; }
      map.set(k, e);
    });
  });
  return [...map.values()].map(e => {
    e.dates.sort((a, b) => a - b);
    e.last = e.dates[e.dates.length - 1];
    e.ratings = store.list("bewertungen").filter(b => b.key === e.key);
    const avg = c => { const v = e.ratings.map(b => b[c]).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
    e.avg = Object.fromEntries(RATE_CATS.map(([c]) => [c, avg(c)]));
    e.rated = e.ratings.some(b => RATE_CATS.some(([c]) => b[c]));
    return e;
  });
}
const starsTxt = v => v ? "★".repeat(Math.round(v)) + "☆".repeat(5 - Math.round(v)) : "";
function bookRow(e, showLand) {
  const n = e.dates.length;
  return `<button type="button" class="item book-row" data-act="openBook" data-val="${esc(e.key)}">
    <div class="main"><div class="t">${esc(e.dish)}</div>
      <div class="s">${showLand && e.theme ? `${esc(e.emoji)} ${esc(e.theme)} · ` : ""}${n}× gegessen · zuletzt ${shortDate(e.last)}</div>
      ${e.rated ? `<div class="book-mini">${RATE_CATS.map(([c, l]) => e.avg[c] ? `<span><i>${l}</i> <b>${starsTxt(e.avg[c])}</b></span>` : "").join("")}</div>` : ""}</div>
    ${e.rated ? "" : `<span class="book-rate">Bewerten</span>`}
  </button>`;
}
function viewBook() {
  const all = bookEntries();
  if (!all.length) return empty("📖", "Noch nichts gegessen. Sobald ein Tag aus eurem Wochenplan vorbei ist, landet das Gericht hier.");
  const unrated = all.filter(e => !e.rated).length;
  const by = (c) => (a, b) => (b.avg[c] || -1) - (a.avg[c] || -1) || b.last - a.last;
  let body;
  if (bookSort === "land") {
    const lands = [...new Set(all.map(e => e.theme || "Ohne Thema"))].sort((a, b) => a === "Ohne Thema" ? 1 : b === "Ohne Thema" ? -1 : a.localeCompare(b, "de"));
    body = lands.map(l => { const list = all.filter(e => (e.theme || "Ohne Thema") === l).sort(by("taste"));
      return `<div class="section-title">${esc(list[0].emoji || "🍽️")} ${esc(l)} (${list.length})</div><div class="list">${list.map(e => bookRow(e, false)).join("")}</div>`; }).join("");
  } else {
    let list = [...all];
    if (bookSort === "last") list.sort((a, b) => b.last - a.last);
    else if (bookSort === "often") list.sort((a, b) => b.dates.length - a.dates.length || b.last - a.last);
    else if (bookSort === "unrated") list = list.filter(e => !e.rated).sort((a, b) => b.last - a.last);
    else list.sort(by(bookSort));
    body = list.length ? `<div class="list">${list.map(e => bookRow(e, true)).join("")}</div>` : empty("⭐", "Alles bewertet!");
  }
  return `
    <div class="book-head"><b>${all.length} Gericht${all.length === 1 ? "" : "e"} gegessen</b>
      <span>${unrated ? `${unrated} noch nicht bewertet` : "Alle bewertet ⭐"}</span></div>
    <div class="seg mini book-sort">${BOOK_SORTS.map(([k, l]) => `<button data-act="bookSort" data-val="${k}" class="${bookSort === k ? "on" : ""}">${l}</button>`).join("")}</div>
    ${body}`;
}
function bookSheet(key) {
  const e = bookEntries().find(x => x.key === key);
  if (!e) return;
  const n = names(), mine = e.ratings.find(b => b.person === me()) || {}, theirs = e.ratings.find(b => b.person === other(me())) || {};
  openSheet(esc(e.dish), `
    <p class="note" style="margin-top:-6px">${e.theme ? `${esc(e.emoji)} ${esc(e.theme)} · ` : ""}gegessen am ${e.dates.map(d => d.toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" })).join(", ")}</p>
    <div class="section-title">Deine Bewertung</div>
    ${RATE_CATS.map(([c, l, hint]) => `<div class="rate-row"><div><b>${l}</b><span>${hint}</span></div>
      <div class="rate-stars" role="radiogroup" aria-label="${l}">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="star ${mine[c] >= v ? "on" : ""}" data-act="rateDish" data-key="${esc(key)}" data-dish="${esc(e.dish)}" data-cat="${c}" data-val="${v}" role="radio" aria-checked="${mine[c] === v}" aria-label="${v} Sterne">★</button>`).join("")}</div></div>`).join("")}
    ${RATE_CATS.some(([c]) => theirs[c]) ? `<p class="note">${esc(n[other(me())])}: ${RATE_CATS.filter(([c]) => theirs[c]).map(([c, l]) => `${l} ${starsTxt(theirs[c])}`).join(" · ")}</p>` : ""}
    ${e.recipe ? `<button type="button" class="btn full" data-act="bookRecipe" data-id="${e.recipe.id}" style="margin-top:12px">📖 Rezept öffnen</button>` : ""}
    <button type="button" class="btn primary full" data-act="closeSheet" style="margin-top:8px">Fertig</button>`);
}
function viewRecipes() {
  const toggle = `<div class="seg book-toggle" style="margin-bottom:14px">
    <button data-act="recipeView" data-val="buch" class="${recipeView === "buch" ? "on" : ""}">Gegessen</button>
    <button data-act="recipeView" data-val="alle" class="${recipeView === "alle" ? "on" : ""}">Alle Rezepte</button></div>`;
  return toggle + (recipeView === "buch" ? viewBook() : viewAllRecipes());
}
function viewAllRecipes() {
  const all = store.list("recipes", "title", false);
  const usedThemes = [...new Set(all.map(r => r.theme).filter(Boolean))];
  const list = recipeFilter ? all.filter(r => r.theme === recipeFilter) : all;
  return `
    ${usedThemes.length ? `<div class="seg" style="margin-bottom:14px">
      <button data-act="recipeFilter" data-val="" class="${!recipeFilter ? "on" : ""}">Alle</button>
      ${usedThemes.map(t => `<button data-act="recipeFilter" data-val="${esc(t)}" class="${recipeFilter === t ? "on" : ""}">${esc(t)}</button>`).join("")}
    </div>` : ""}
    ${list.length ? `<div class="list">${list.map(recipeRow).join("")}</div>` : empty("📖", "Noch keine Rezepte. Tippe auf ＋.")}
    ${fab("addRecipe", "essen")}`;
}
// Rezept-Inhalte aus beiden Formaten (strukturiert wie im Flyer, oder einfache Liste/Text)
const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
function recipeGroups(r) {
  if (r.groups?.length) return r.groups;
  return r.ingredients?.length ? [{ title: "Zutaten", items: r.ingredients }] : [];
}
function recipeSteps(r) {
  if (r.stepList?.length) return r.stepList;
  return String(r.steps || "").split("\n").map(s => s.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean).map(s => {
    const m = s.match(/^([^:]{2,28}):\s*(.+)$/);
    return m ? [m[1], m[2]] : ["", s];
  });
}
const flatIngredients = r => recipeGroups(r).flatMap(g => g.items);
function viewRecipe(id) {
  const r = store.get("recipes", id);
  if (!r) return `${header("Rezept", "#/essen/rezepte")}${empty("🤷", "Rezept nicht gefunden.")}`;
  const steps = recipeSteps(r);
  return `
    ${header(esc(r.title), "#/essen/rezepte", `<button class="icon-btn" data-act="editRecipe" data-id="${r.id}">✏️</button>`)}
    <div class="rec-hero" style="--c:${esc(r.color || "#ff7a52")}">
      ${r.country ? `<div class="rec-country">${esc(r.flag || "")} ${esc(r.country)}</div>` : ""}
      ${r.subtitle ? `<div class="rec-sub">${esc(r.subtitle)}</div>` : ""}
      <div class="rec-chips">
        ${r.theme ? `<span class="chip">${esc(r.theme)}</span>` : ""}
        ${r.duration ? `<span class="chip">⏱ ${esc(r.duration)}</span>` : ""}
        <span class="chip">👥 2 Personen</span>
      </div>
      ${r.kcal ? `<div class="nutri"><div><b>${r.kcal}</b><span>kcal</span></div><div><b>${r.protein} g</b><span>Eiweiß</span></div><div><b>${r.fat} g</b><span>Fett</span></div><div><b>${r.carbs} g</b><span>KH</span></div></div>` : ""}
      ${r.tools?.length ? `<div class="rec-tools">${r.tools.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
    </div>
    ${steps.length ? `<button class="btn primary full" style="background:var(--essen);margin-bottom:14px" data-act="cookMode" data-id="${r.id}">👩‍🍳 Schritt für Schritt kochen</button>` : ""}
    <div class="card">
      ${recipeGroups(r).map(g => `<h2>${esc(g.title)}</h2>${g.items.map(i => `<div class="ing">${esc(i)}</div>`).join("")}`).join('<div style="height:10px"></div>') || `<span class="note">Keine Zutaten eingetragen</span>`}
      ${r.pantry ? `<p class="note" style="padding:0;margin:10px 0 0">Außerdem (meist vorrätig): ${esc(r.pantry)}</p>` : ""}
      ${flatIngredients(r).length ? `<button class="btn full" style="margin-top:12px" data-act="recipeToShop" data-id="${r.id}">🛒 Alles auf die Einkaufsliste</button>` : ""}
    </div>
    ${steps.length ? `<div class="card"><h2>So wird's gemacht</h2><ol class="steps">${steps.map(([k, t]) => `<li>${k ? `<b>${esc(k)}:</b> ` : ""}${timerize(bold(t), esc(k || "Timer"))}</li>`).join("")}</ol></div>` : ""}
    ${r.link ? `<a class="btn full" href="${esc(r.link)}" target="_blank" rel="noopener">🔗 Original-Rezept öffnen</a>` : ""}`;
}
// ---------- Kochmodus: Timer + Bildschirm bleibt an ----------
const cook = { timers: [], tick: null, lock: null, audio: null, open: false };
// Zeitangaben wie "25 Min.", "12–14 Min.", "20 Sek." antippbar machen (bei Spannen zählt die kürzere Zeit)
const TIME_RE = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(Min\.?|Minuten|Sek\.?|Sekunden|Std\.?|Stunden?)(?![a-zäöü])/g;
function timerize(html, label) {
  return html.replace(TIME_RE, (m, a) => {
    const unit = /^S(ek|ekunden)/.test(m.replace(/[\d.,\s–-]/g, "")) ? 1 : /Std|Stunde/.test(m) ? 3600 : 60;
    const secs = Math.round(parseFloat(a.replace(",", ".")) * unit);
    return `<button type="button" class="cook-time" data-act="cookTimer" data-val="${secs}" data-label="${label}">⏱ ${m}</button>`;
  });
}
const mmss = s => s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
function cookBeep() {
  try {
    const ctx = cook.audio; if (!ctx) return;
    [0, .35, .7].forEach(t0 => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(.0001, ctx.currentTime + t0); g.gain.exponentialRampToValueAtTime(.4, ctx.currentTime + t0 + .02);
      g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + t0 + .3); o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + .32); });
  } catch { }
  try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch { }
}
function cookTimersHtml() {
  const now = Date.now();
  return cook.timers.map((t, i) => { const left = Math.max(0, Math.ceil((t.end - now) / 1000));
    return `<button type="button" class="ct-chip ${left ? "" : "done"}" data-act="cookTimerStop" data-val="${i}" aria-label="Timer ${esc(t.label)} ${left ? "abbrechen" : "schließen"}">
      <span>${esc(t.label)}</span><b>${left ? mmss(left) : "Fertig!"}</b><i>✕</i></button>`; }).join("");
}
function cookUpdate() {
  const now = Date.now();
  cook.timers.forEach(t => { if (!t.rang && t.end <= now) { t.rang = true; cookBeep(); toast(`⏰ ${t.label} ist fertig`); } });
  let fl = document.getElementById("cook-float");
  if (!cook.timers.length) { if (fl) fl.remove(); clearInterval(cook.tick); cook.tick = null; if (!cook.open) cookRelease(); return; }
  if (!fl) { fl = document.createElement("div"); fl.id = "cook-float"; document.body.appendChild(fl); }
  fl.innerHTML = cookTimersHtml();
}
async function cookKeepAwake() {
  try { if ("wakeLock" in navigator && !cook.lock) { cook.lock = await navigator.wakeLock.request("screen"); cook.lock.addEventListener("release", () => { cook.lock = null; }); } } catch { cook.lock = null; }
}
function cookRelease() {
  cook.open = false;
  if (cook.timers.length) return; // läuft noch ein Timer, bleibt der Bildschirm an
  try { cook.lock && cook.lock.release(); } catch { } cook.lock = null;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && (cook.open || cook.timers.length)) { cookKeepAwake(); cookUpdate(); } });

// Kochmodus: ein Schritt pro Bildschirm, große Schrift
function cookSheet(r, i = 0) {
  const steps = recipeSteps(r);
  const [k, t] = steps[i];
  const label = esc(k || `Schritt ${i + 1}`);
  openSheet(`${esc(r.title)}`, `
    <div class="cook-progress">${steps.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>
    <div class="cook-num">Schritt ${i + 1} von ${steps.length}</div>
    ${k ? `<div class="cook-key">${esc(k)}</div>` : ""}
    <div class="cook-text">${timerize(bold(t), label)}</div>
    <p class="note" style="padding:0">Tippe auf eine Zeit, um einen Timer zu starten. Wischen geht zum nächsten Schritt.</p>
    <div class="row2" style="margin-top:14px">
      <button type="button" class="btn" data-act="cookStep" data-id="${r.id}" data-val="${i - 1}" ${i === 0 ? "disabled" : ""}>‹ Zurück</button>
      ${i < steps.length - 1 ? `<button type="button" class="btn primary" style="background:var(--essen)" data-act="cookStep" data-id="${r.id}" data-val="${i + 1}">Weiter ›</button>`
      : `<button class="btn primary" style="background:var(--essen)">Fertig 🎉</button>`}
    </div>`, {
      onSubmit() { toast("Guten Appetit! 💕"); },
      onMount(form) {
        cook.open = true; cookKeepAwake();
        let x0 = null, y0 = null;
        form.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
        form.addEventListener("touchend", e => {
          if (x0 === null) return;
          const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
          if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return;
          const next = i + (dx < 0 ? 1 : -1);
          if (next >= 0 && next < steps.length) cookSheet(r, next);
        }, { passive: true });
      }
    });
}
function recipeSheet(r) {
  const isNew = !r;
  r = r || { title: "", theme: store.get("weeks", weekInfo().key)?.theme || "", ingredients: [], steps: "", link: "", duration: "" };
  openSheet(isNew ? "Neues Rezept" : "Rezept bearbeiten", `
    <label class="field"><span>Name</span><input class="input" name="title" value="${esc(r.title)}" required placeholder="z.B. Spaghetti Carbonara"></label>
    <div class="row2">
      <label class="field"><span>Thema</span><select class="input" name="theme">
        <option value="">Ohne Thema</option>
        ${themes().map(t => `<option ${t.name === r.theme ? "selected" : ""}>${esc(t.name)}</option>`).join("")}
      </select></label>
      <label class="field"><span>Dauer</span><input class="input" name="duration" value="${esc(r.duration)}" placeholder="30 Min"></label>
    </div>
    <label class="field"><span>Zutaten (eine pro Zeile)</span><textarea class="input" name="ingredients" placeholder="200 g Spaghetti&#10;2 Eier">${esc(flatIngredients(r).join("\n"))}</textarea></label>
    <label class="field"><span>Zubereitung (ein Schritt pro Zeile, z. B. „Sauce: …“)</span><textarea class="input" name="steps" style="min-height:160px">${esc(recipeSteps(r).map(([k, t], i) => `${i + 1}. ${k ? k + ": " : ""}${t}`).join("\n"))}</textarea></label>
    <label class="field"><span>Link (optional)</span><input class="input" name="link" type="url" value="${esc(r.link)}" placeholder="https://…"></label>
    <button class="btn primary full">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteRecipe" data-id="${r.id}">Löschen</button>`}
  `, {
    onSubmit(d) {
      const obj = { title: d.title.trim(), theme: d.theme, duration: d.duration.trim(), steps: d.steps.trim(), link: d.link.trim(),
        ingredients: d.ingredients.split("\n").map(s => s.trim()).filter(Boolean), groups: null, stepList: null };
      if (isNew) { const id = store.add("recipes", obj); location.hash = `#/essen/rezept/${id}`; }
      else store.update("recipes", r.id, obj);
      toast("Rezept gespeichert ✓");
    }
  });
}

// ============================================================
//  ABENDESSEN-WOCHENPLAN, Einkaufsliste & Flyer
// ============================================================
const DAY_NAMES = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
let planWeek = null; // "this" | "next"
function mondayOfKey(key) {
  const [y, w] = key.split("-W").map(Number);
  const jan4 = new Date(y, 0, 4);
  const mon = new Date(jan4); mon.setDate(jan4.getDate() - ((jan4.getDay() || 7) - 1) + (w - 1) * 7);
  return mon;
}
const dayDate = (key, i) => { const d = mondayOfKey(key); d.setDate(d.getDate() + i); return d; };
const shortDate = d => datumFormat({ day: "numeric", month: "short" }).format(d);
function planKey() {
  const which = planWeek || (isSunday() || store.get("weeks", nextWeekInfo().key) && !store.get("weeks", weekInfo().key) ? "next" : "this");
  return which === "next" ? nextWeekInfo() : weekInfo();
}
const mealPlan = key => store.get("meals", key)?.days || {};
const plannedDays = key => Object.entries(mealPlan(key)).filter(([, m]) => m && m.dish).sort((a, b) => a[0] - b[0]);
const recipeFor = m => m && (store.get("recipes", m.recipeId) || store.list("recipes").find(r => r.title.toLowerCase() === (m.dish || "").toLowerCase()));

// Startseite: eingetragene Abendessen (diese Woche, sonst schon die nächste)
const todayIdx = () => (new Date().getDay() + 6) % 7;
function essenTile() {
  const thisKey = weekInfo().key, nk = nextWeekInfo().key;
  const cur = plannedDays(thisKey).filter(([i]) => +i >= todayIdx());
  const [key, days] = cur.length ? [thisKey, cur] : [nk, plannedDays(nk)];
  if (!days.length) return `<a class="tile t-essen" href="#/essen"><span class="emoji">🍽️</span><div><div class="name">Essen</div><div class="sub">Glücksrad, Liste, Rezepte</div></div></a>`;
  const isThis = key === thisKey, wk = store.get("weeks", key);
  return `<a class="tile t-essen essen-wide" href="#/essen/woche">
    <div class="ew-head"><span class="emoji">🍽️</span><div><div class="name">Essen</div>
      <div class="sub">${isThis ? "Diese Woche" : "Nächste Woche"}${wk ? ` · ${esc(wk.emoji)} ${esc(wk.theme)}` : ""}</div></div></div>
    <div class="meal-days">${days.map(([i, m]) => { const t = isThis && +i === todayIdx();
      return `<div class="${t ? "today" : ""}"><em>${t ? "Heute" : DAY_NAMES[i]}</em><b>${esc(m.dish)}</b></div>`; }).join("")}</div>
  </a>`;
}

function viewPlan() {
  const wk = planKey();
  const isNext = wk.key === nextWeekInfo().key;
  const theme = store.get("weeks", wk.key);
  const plan = mealPlan(wk.key);
  const count = plannedDays(wk.key).length;
  const autoItems = store.list("shopping").filter(i => i.auto === wk.key && !i.done).length;
  return `
    <div class="seg" style="margin-bottom:14px">
      <button data-act="planWeek" data-val="this" class="${!isNext ? "on" : ""}">Diese Woche · KW ${weekInfo().week}</button>
      <button data-act="planWeek" data-val="next" class="${isNext ? "on" : ""}">Nächste Woche · KW ${nextWeekInfo().week}</button>
    </div>
    <div class="hero" style="background:var(--essen)">
      <div class="label">Abendessen · ${shortDate(dayDate(wk.key, 0))} – ${shortDate(dayDate(wk.key, 6))}</div>
      <div class="big">${theme ? `${esc(theme.emoji)} ${esc(theme.theme)}` : "Noch kein Thema"}</div>
      <div class="small">${count ? `${count} Abend${count > 1 ? "e" : ""} geplant · ${autoItems} ${autoItems === 1 ? "Sache" : "Sachen"} auf der Einkaufsliste` : "Tippe auf einen Tag, um ein Gericht einzutragen. Tage ohne Eintrag = kein Kochen."}</div>
    </div>
    ${!theme ? `<p class="note warn">Für diese Woche wurde noch nicht gedreht. <a href="#/essen/rad" style="text-decoration:underline">Zum Glücksrad</a></p>` : ""}
    <div class="list">
      ${DAY_NAMES.map((name, i) => {
        const m = plan[i];
        const r = recipeFor(m);
        const today = dayDate(wk.key, i).toDateString() === new Date().toDateString();
        return `<div class="item day-row ${m?.dish ? "" : "free"}" data-act="editMeal" data-val="${i}">
          <div class="day-badge ${today ? "today" : ""}"><b>${name.slice(0, 2)}</b><span>${dayDate(wk.key, i).getDate()}.</span></div>
          <div class="main"><div class="t">${m?.dish ? `${r?.flag ? `<span class="plan-flag">${esc(r.flag)}</span>` : ""}${esc(m.dish)}` : "Kein Kochen"}</div>
            <div class="s">${m?.dish ? (r ? "📖 Rezept vorhanden" : "Ohne Rezept") : "Tippen zum Eintragen"}</div></div>
          ${r ? `<a class="del" href="#/essen/rezept/${r.id}" onclick="event.stopPropagation()">📖</a>` : `<span class="del">＋</span>`}
        </div>`;
      }).join("")}
    </div>
    <div class="row2" style="margin-top:14px">
      <a class="btn" href="#/essen/einkauf">🛒 Einkaufsliste</a>
      <a class="btn primary" style="background:var(--essen)" href="#/essen/flyer/${wk.key}">🖨️ Flyer (A4)</a>
    </div>
    <p class="note">Sobald ihr ein Gericht eintragt oder ändert, wird die Einkaufsliste automatisch aktualisiert. Abgehakte Sachen bleiben erhalten.</p>`;
}

function mealSheet(dayIdx) {
  mealSheet.day = dayIdx;
  const wk = planKey();
  const theme = store.get("weeks", wk.key);
  const t = theme && themeByName(theme.theme);
  const cur = mealPlan(wk.key)[dayIdx] || {};
  const dishes = t?.dishes || [];
  const ownRecipes = store.list("recipes", "title", false).filter(r => !dishes.includes(r.title));
  const chip = (name, hasRecipe) => `<button type="button" class="tchip ${cur.dish === name ? "sel" : ""}" data-act="pickDish" data-val="${esc(name)}">${hasRecipe ? "📖 " : ""}${esc(name)}</button>`;
  openSheet(`${DAY_NAMES[dayIdx]}, ${shortDate(dayDate(wk.key, dayIdx))}`, `
    ${dishes.length ? `<div class="field"><span>${esc(theme.emoji)} Gerichte der Themenwoche</span>
      <div class="theme-chips">${dishes.map(d => chip(d, !!DISH_RECIPES[d] || store.list("recipes").some(r => r.title === d))).join("")}</div></div>` : ""}
    ${ownRecipes.length ? `<div class="field"><span>Eure Rezepte</span><div class="theme-chips">${ownRecipes.map(r => chip(r.title, true)).join("")}</div></div>` : ""}
    <label class="field"><span>Oder selbst eintragen</span><input class="input" name="dish" id="meal-input" value="${esc(cur.dish || "")}" placeholder="z. B. Reste-Essen"></label>
    <button class="btn primary full" style="background:var(--essen)">Speichern</button>
    <button type="button" class="btn full" style="margin-top:8px" data-act="clearMeal" data-val="${dayIdx}">🚫 An diesem Tag kein Kochen</button>
  `, {
    onSubmit(d) { setMeal(wk.key, dayIdx, d.dish.trim()); }
  });
}

function ensureRecipe(dish, themeName) {
  let r = store.list("recipes").find(x => x.title.toLowerCase() === dish.toLowerCase());
  if (r) return r.id;
  const b = DISH_RECIPES[dish];
  if (!b) return null;
  const { steps, ...rest } = b;
  return store.add("recipes", { ...rest, title: dish, theme: themeName || "", stepList: steps, pantry: (b.vorrat || []).join(", "), link: "" });
}
function setMeal(key, dayIdx, dish, quiet) {
  const plan = { ...mealPlan(key) };
  if (!dish) delete plan[dayIdx];
  else {
    const themeName = store.get("weeks", key)?.theme;
    plan[dayIdx] = { dish, recipeId: ensureRecipe(dish, themeName) };
  }
  store.add("meals", { key, days: plan }, key);
  syncShopping(key, quiet);
}
// Mengen schön schreiben: 1400 g → 1,4 kg
function fmtShop([qty, unit, name]) {
  if (!qty) return name;
  let q = qty, u = unit;
  if (u === "g" && q >= 1000) { q = q / 1000; u = "kg"; }
  if (u === "ml" && q >= 1000) { q = q / 1000; u = "l"; }
  const n = String(Math.round(q * 100) / 100).replace(".", ",");
  return `${n}${u ? " " + u : ""} ${name}`;
}
// Zutaten aller geplanten Gerichte einer Woche zusammenrechnen
function weekShopping(key) {
  const sum = {}, vorrat = new Set(), loose = [];
  plannedDays(key).forEach(([, m]) => {
    const r = recipeFor(m);
    if (!r) return;
    (r.vorrat || (r.pantry ? r.pantry.split(",").map(x => x.trim()) : [])).forEach(v => v && vorrat.add(v));
    if (r.shop?.length) r.shop.forEach(([qty, unit, name, cat, shared]) => {
      const id = `${name}|${unit}`;
      const e = sum[id] || (sum[id] = { qty: 0, unit, name, cat, from: [] });
      e.qty = shared ? Math.max(e.qty, qty) : e.qty + qty;
      if (!e.from.includes(m.dish)) e.from.push(m.dish);
    });
    else flatIngredients(r).forEach(text => loose.push({ text, cat: "sonst", from: [m.dish] }));
  });
  const items = Object.values(sum).map(e => ({ text: fmtShop([e.qty, e.unit, e.name]), key: `${e.name}|${e.unit}`, cat: e.cat, from: e.from }));
  loose.forEach(l => items.push({ ...l, key: l.text }));
  return { items, vorrat: [...vorrat] };
}
// Einkaufsliste aus dem Wochenplan neu aufbauen (nur die automatisch erzeugten, noch offenen Einträge)
function syncShopping(key, quiet) {
  const old = store.list("shopping").filter(i => i.auto === key);
  const doneKeys = new Set(old.filter(i => i.done).map(i => i.key));
  old.filter(i => !i.done).forEach(i => store.remove("shopping", i.id));
  const { items } = weekShopping(key);
  let added = 0;
  items.forEach((it, i) => {
    if (doneKeys.has(it.key)) return;
    store.add("shopping", { text: it.text, key: it.key, cat: it.cat, from: it.from.join(", "), auto: key, done: false, createdAt: Date.now() + i });
    added++;
  });
  if (!quiet) toast(added ? `Einkaufsliste aktualisiert (${added}) 🛒` : "Gespeichert ✓");
}

// ---------- Flyer (DIN A4), Aufbau wie euer PDF „Skandinavische Woche“ ----------
function viewFlyer(key) {
  const theme = store.get("weeks", key);
  const t = theme && themeByName(theme.theme);
  const days = plannedDays(key);
  const dishes = days.map(([d, m]) => ({ day: Number(d), m, r: recipeFor(m) }));
  const { vorrat } = weekShopping(key);
  const shop = store.list("shopping", "createdAt", false).filter(i => i.auto === key || !i.done);
  const byCat = {};
  shop.forEach(i => (byCat[i.cat || "sonst"] = byCat[i.cat || "sonst"] || []).push(i));
  const countries = [...new Set(dishes.map(x => x.r?.country).filter(Boolean))];
  const flags = [...new Set(dishes.map(x => x.r?.flag).filter(Boolean))];
  const title = t?.title || (theme ? `Themenwoche ${theme.theme}` : "Unser Essensplan");
  const greeting = t?.greeting || "Guten Appetit!";
  const sub = `${dishes.length} Gericht${dishes.length === 1 ? "" : "e"}${countries.length ? ` aus ${countries.length > 1 ? countries.slice(0, -1).join(", ") + " & " + countries.at(-1) : countries[0]}` : ""} · für 2 Personen`;
  const pad2 = n => String(n).padStart(2, "0");
  const withRecipe = dishes.filter(x => x.r && recipeSteps(x.r).length);
  const pages = [];
  for (let i = 0; i < withRecipe.length; i += 2) pages.push(withRecipe.slice(i, i + 2));
  const card = (x, i) => `
    <div class="fc" style="--c:${esc(x.r?.color || "#ff7a52")}">
      <div class="fc-top"><span class="fc-country">${x.r?.flag ? `<span class="fc-flag">${esc(x.r.flag)}</span>` : ""}${esc(x.r?.country || DAY_NAMES[x.day])}</span><span class="fc-num">${pad2(i + 1)}</span></div>
      <div class="fc-day">${DAY_NAMES[x.day]} · ${shortDate(dayDate(key, x.day))}</div>
      <div class="fc-name">${esc(x.m.dish)}</div>
      ${x.r?.subtitle ? `<div class="fc-sub">${esc(x.r.subtitle)}</div>` : ""}
      ${x.r?.kcal ? `<div class="fc-nut"><div><b>${x.r.kcal}</b>kcal</div><div><b>${x.r.protein} g</b>Eiweiß</div><div><b>${x.r.fat} g</b>Fett</div><div><b>${x.r.carbs} g</b>KH</div></div>` : ""}
    </div>`;
  const catCol = c => byCat[c]?.length ? `<div><div class="fs-cat fs-${c}">${CATEGORIES[c]}</div>${byCat[c].map(i => `<div class="fs-item"><span class="box ${i.done ? "on" : ""}"></span>${esc(i.text)}</div>`).join("")}</div>` : "";
  return `
    <div class="no-print">
      ${header("Flyer", "#/essen/woche")}
      <div class="row2" style="margin-bottom:12px">
        <button class="btn primary" style="background:var(--essen)" data-act="printFlyer">🖨️ Drucken / PDF</button>
        <a class="btn" href="#/essen/woche">Plan bearbeiten</a>
      </div>
      <p class="note">Auf dem iPhone: Drucken → in der Vorschau oben rechts teilen, um es als PDF zu sichern oder an einen Drucker zu schicken.</p>
    </div>
    <div class="flyer-wrap">
      <div class="page">
        <div class="fl-band">
          <div class="fl-flags">${flags.map(f => `<span>${esc(f)}</span>`).join("") || `<span>${theme ? esc(theme.emoji) : "🍽️"}</span>`}<em>Themenwoche · KW ${esc(key.split("-W")[1])} · ${shortDate(dayDate(key, 0))} – ${shortDate(dayDate(key, 6))}</em></div>
          <div class="fl-h1">${esc(title)}</div>
          <div class="fl-sub">${esc(sub)}</div>
        </div>
        <div class="fl-body">
          ${dishes.length ? `<div class="fc-grid">${dishes.map(card).join("")}</div>` : `<p>Noch keine Gerichte geplant.</p>`}
          <div class="fs">
            <div class="fs-head"><b>🛒 Einkaufsliste</b><span>für 2 Personen · alle ${dishes.length} Gerichte</span></div>
            <div class="fs-cols">
              ${catCol("obst")}${catCol("kuehl")}
              <div>${catCol("trocken")}${catCol("sonst")}${vorrat.length ? `<div class="fs-cat fs-vorrat">Vorrat prüfen</div><div class="fs-vor">${esc(vorrat.join(", "))}</div>` : ""}</div>
            </div>
          </div>
          <div class="fl-foot"><span>Nährwerte: grobe Schätzung pro Portion · KH = Kohlenhydrate</span><b>${esc(greeting)}</b></div>
        </div>
      </div>
      ${pages.map((pg, pi) => `
      <div class="page">
        <div class="fl-band small">
          <div class="fl-kick">${esc(title)} · Rezepte ${pi + 1}/${pages.length}</div>
          <div class="fl-h2">So wird’s gemacht</div>
          <div class="fl-bandflags">${[...new Set(pg.map(x => x.r.flag).filter(Boolean))].join(" ")}</div>
        </div>
        <div class="fl-body">
          ${pg.map(x => {
            const n = dishes.indexOf(x) + 1;
            return `<div class="rc" style="--c:${esc(x.r.color || "#ff7a52")}">
              <div class="rc-head"><b>${x.r.flag ? esc(x.r.flag) + " " : ""}${pad2(n)} · ${esc(x.m.dish)}</b><span>${esc(x.r.duration || "")}</span></div>
              ${x.r.tools?.length ? `<div class="rc-tools">${x.r.tools.map(tl => `<span>${esc(tl)}</span>`).join("")}</div>` : ""}
              <div class="rc-cols">
                <div class="rc-ing">${recipeGroups(x.r).map(g => `<div class="rc-gt">${esc(g.title)}</div>${g.items.map(i => `<div>${esc(i)}</div>`).join("")}`).join("")}</div>
                <ol class="rc-steps">${recipeSteps(x.r).map(([k, tx]) => `<li>${k ? `<b>${esc(k)}:</b> ` : ""}${bold(tx)}</li>`).join("")}</ol>
              </div>
            </div>`;
          }).join("")}
          <div class="fl-foot"><span>Alle Mengen für 2 Personen · TM6-Zeiten bei Bedarf anpassen</span><b>${esc(greeting)}</b></div>
        </div>
      </div>`).join("")}
    </div>`;
}

// ============================================================
//  SPORT
// ============================================================
let sportPerson = null;
function viewSport(tab = "uebersicht") {
  seedSportPlans();
  syncGymToProgress();
  cleanDuplicates();
  const body = tab === "workout" ? viewWorkout() : tab === "fortschritt" ? viewProgress() : viewPlans();
  return `
    ${header("Sport")}
    ${tabs("#/sport", [["uebersicht", "📋 Übersicht"], ["fortschritt", "📈 Fortschritt"], ["workout", "🏋️ Workout"]], tab)}
    ${body}`;
}

// ---------- Trainingspläne (Übersicht) ----------
// Cedis Fitnessraum-Einheiten aus der Trainings-App (gleiche Übungen, Sätze, Startgewichte)
const GYM_EX = {
  legpress: ["Beinpresse", 40, 5], legext: ["Beinstrecker", 25, 5], legcurl: ["Beinbeuger", 20, 5],
  chestpress: ["Brustpresse (Multi Press)", 30, 5], inclinepress: ["Schrägdrücken (Multi Press)", 25, 5],
  shoulderpress_m: ["Schulterpresse (Multi Press)", 20, 5], latpull: ["Latzug", 40, 5], seatedrow: ["Rudern sitzend", 35, 5],
  dbshoulder: ["Schulterdrücken", 10, 2, "je Hand"], dbbench: ["Kurzhantel-Bankdrücken", 16, 2, "je Hand"],
  dbrow: ["Einarmiges Rudern", 18, 2, "je Seite"], dbrdl: ["Rumänisches Kreuzheben", 16, 2, "je Hand"],
  dblunge: ["Ausfallschritt rückwärts", 8, 2, "je Hand"], gobletsquat: ["Goblet Squat", 16, 4], kbswing: ["Kettlebell Swing", 16, 4],
  tricepsrope: ["Trizepsdrücken (Seil)", 15, 2.5], facepull: ["Face Pulls (Seil)", 12.5, 2.5], pallof: ["Pallof-Press", 5, 2.5, "je Seite"],
  woodchop: ["Holzhacker (Kabel)", 10, 2.5, "je Seite"], cablecrunch: ["Kabel-Crunch (kniend)", 25, 5], szcurl: ["SZ-Curls", 20, 2.5, "inkl. Stange"],
  hangknee: ["Hängendes Knieheben", null, 0, "Körpergewicht"], plank: ["Unterarmstütz", null, 0, "Sekunden"]
};
const GYM_PLANS = [
  { id: "gymW", name: "Wache · Ganzkörper", cardio: "Rudern 5 Min · Steigungsgehen 15 Min",
    ex: [["legpress", 3, "10–12"], ["latpull", 3, "10–12"], ["chestpress", 3, "10–12"], ["dbrdl", 3, "10–12"], ["seatedrow", 3, "10–12"], ["woodchop", 2, "10–12"]] },
  { id: "gymA", name: "Einheit A · Drücken & Beine", cardio: "Rudern 5 Min · StairMaster-Intervalle 10 Min",
    ex: [["legpress", 3, "10–12"], ["chestpress", 3, "10–12"], ["latpull", 3, "10–12"], ["dbshoulder", 3, "10–12"], ["legcurl", 2, "12–15"], ["tricepsrope", 2, "12–15"], ["pallof", 2, "10–12"], ["plank", 2, "30–45 s"]] },
  { id: "gymB", name: "Einheit B · Ziehen & Core", cardio: "Crosstrainer 5 Min · Rudern-Intervalle 8 Min",
    ex: [["gobletsquat", 3, "10–12"], ["seatedrow", 3, "10–12"], ["dbbench", 3, "8–12"], ["dbrdl", 3, "10–12"], ["shoulderpress_m", 2, "10–12"], ["facepull", 2, "12–15"], ["szcurl", 2, "10–12"], ["hangknee", 2, "8–12"], ["cablecrunch", 2, "12–15"]] },
  { id: "gymC", name: "Einheit C · Kraft-Ausdauer-Zirkel", cardio: "Ergometer 6 Min · Steigungsgehen 20 Min",
    ex: [["legext", 2, "12–15"], ["kbswing", "3 R.", "12–15"], ["dblunge", "3 R.", "8–10"], ["dbrow", "3 R.", "10–12"], ["woodchop", "3 R.", "10–12"], ["plank", "3 R.", "30–45 s"], ["latpull", 3, "12–15"], ["inclinepress", 2, "12–15"]] },
  { id: "gymD", name: "Einheit D · Oberkörper", cardio: "Ergometer locker 5 Min",
    ex: [["chestpress", 3, "10–12"], ["seatedrow", 3, "10–12"], ["dbshoulder", 3, "10–12"], ["latpull", 3, "10–12"], ["facepull", 2, "12–15"], ["szcurl", 2, "10–12"], ["tricepsrope", 2, "12–15"], ["cablecrunch", 2, "12–15"], ["pallof", 2, "10–12"]] },
  { id: "gymE", name: "Einheit E · Ausdauer & Rumpf", cardio: "Crosstrainer 5 Min · Steigungsgehen 30 Min",
    ex: [["woodchop", 2, "10–12"], ["cablecrunch", 2, "12–15"], ["plank", 2, "30–45 s"]] }
];
const gymPerson = () => settings().gymPerson || "a";
const fmtKg = v => String(Math.round(v * 100) / 100).replace(".", ",");

// Wann welches Heim-Workout zuletzt dran war (nur auf dem Handy, auf dem trainiert wird)
function heimStand() {
  const o = {};
  try { JSON.parse(localStorage.getItem("tapp_hist") || "[]").forEach(r => { if (HEIM_MUSKELN[r.id]) o[r.id] = Math.max(o[r.id] || 0, r.t); }); } catch { }
  return o;
}

// Stand aus der Trainings-App lesen (liegt auf dem Handy, auf dem trainiert wird) und für das andere Handy mitsyncen
function gymStatus() {
  let log = [];
  try { log = JSON.parse(localStorage.getItem("tapp_gymlog") || "[]"); } catch { }
  if (!log.length) {
    const alt = store.get("settings", "gym"), heim = me() === gymPerson() ? heimStand() : {};
    if (Object.keys(heim).length && JSON.stringify(alt?.heim) !== JSON.stringify(heim)) setTimeout(() => store.add("settings", { ...store.get("settings", "gym"), heim }, "gym"), 0);
    return alt?.ex || {};
  }
  const plans = {};
  log.forEach(e => { if (e.id) plans[e.id] = Math.max(plans[e.id] || 0, e.t); });
  const heim = heimStand();
  const ex = {};
  log.forEach(e => (e.sets || []).forEach(s => {
    if (!ex[s.ex] || ex[s.ex].t !== e.t) ex[s.ex] = { t: e.t, sets: [] };
    ex[s.ex].sets.push({ kg: s.kg || 0, reps: s.reps || 0, hi: s.hi, lo: s.lo });
  }));
  for (const k in ex) {
    const ss = ex[k].sets, kg = Math.max(...ss.map(s => s.kg)), inc = GYM_EX[k]?.[2] || 0;
    const allTop = ss.every(s => s.hi && s.reps >= s.hi);
    ex[k] = { t: ex[k].t, kg, reps: ss.map(s => s.reps), next: allTop && inc ? kg + inc : kg };
  }
  const old = store.get("settings", "gym");
  if (JSON.stringify([old?.ex, old?.plans, old?.heim]) !== JSON.stringify([ex, plans, heim])) setTimeout(() => store.add("settings", { ex, plans, heim }, "gym"), 0);
  return ex;
}

// Geschaffte Gewichte der Trainings-App automatisch in den Fortschritt (Fitnessbereich) übernehmen,
// dorthin, wo auch die andere Person ihre Werte einträgt. Je Einheit und Übung ein Eintrag (festes Kennzeichen, kein Doppeln).
function syncGymToProgress() {
  if (!settings().nameA || !dataReady() || store.needsHousehold()) return;
  let log = [];
  try { log = JSON.parse(localStorage.getItem("tapp_gymlog") || "[]"); } catch { }
  const mark = settings().gymSyncT || 0;
  const neu = log.filter(e => e.t > mark && (e.sets || []).length);
  if (!neu.length) return;
  const p = gymPerson();
  neu.forEach(e => {
    const per = {};
    e.sets.forEach(s => { if (GYM_EX[s.ex] && GYM_EX[s.ex][1] !== null && s.kg > 0) (per[s.ex] = per[s.ex] || []).push(s); });
    const d = new Date(e.t), date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    for (const k in per) {
      const ss = per[k], kg = Math.max(...ss.map(s => s.kg)), top = ss.filter(s => s.kg === kg);
      const id = `tapp_${e.t}_${k}`;
      if (!store.get("workouts", id)) store.add("workouts", { person: p, machine: GYM_EX[k][0], weight: kg, sets: ss.length,
        reps: Math.min(...top.map(s => s.reps || 0)), date, note: "aus der Trainings-App" }, id);
    }
  });
  store.update("settings", "main", { gymSyncT: Math.max(...neu.map(e => e.t)) });
}

// Annas Pläne aus ihren Bildern (einmalig anlegen)
function seedSportPlans() {
  if (!settings().nameA || settings().sportPlansSeeded || !dataReady()) return;
  const n = names(), anna = /anna/i.test(n.a) ? "a" : "b";
  const ex = (name, weight = null) => ({ id: newId(), name, sets: 3, reps: "", weight });
  [["Push", [ex("Brustpresse"), ex("Trizeps"), ex("Seitheben"), ex("Beinpresse")]],
   ["Pull", [ex("Latziehen", 17.5), ex("Bizepscurls", 8.75), ex("Rudern", 30), ex("RDL"), ex("Beinpresse")]],
   ["Beine", [ex("Beinpresse"), ex("Hip Thrust"), ex("Abduktion"), ex("Beinstrecker"), ex("Beinbeuger")]]]
    .forEach(([name, exercises], i) => store.add("sportplans", { person: anna, name, order: i, cardio: "Kardio", exercises }));
  store.update("settings", "main", { sportPlansSeeded: true, gymPerson: anna === "a" ? "b" : "a" });
}

// ---------- Körperfigur: zeigt, welche Muskeln trainiert werden ----------
const MUSKELN = [["brust", "Brust"], ["ruecken", "Rücken"], ["schultern", "Schultern"], ["arme", "Arme"], ["bauch", "Bauch"], ["po", "Po"], ["beine", "Beine"]];
// je Übung: erst der Hauptmuskel, dann was mitarbeitet
const GYM_MUSKELN = {
  legpress: ["beine", "po"], legext: ["beine"], legcurl: ["beine"], chestpress: ["brust", "schultern", "arme"], inclinepress: ["brust", "schultern"],
  shoulderpress_m: ["schultern", "arme"], latpull: ["ruecken", "arme"], seatedrow: ["ruecken", "schultern"], dbshoulder: ["schultern", "arme"],
  dbbench: ["brust", "arme"], dbrow: ["ruecken", "arme"], dbrdl: ["beine", "po", "ruecken"], dblunge: ["beine", "po"], gobletsquat: ["beine", "po", "bauch"],
  kbswing: ["po", "beine"], tricepsrope: ["arme"], facepull: ["schultern", "ruecken"], pallof: ["bauch"], woodchop: ["bauch"], cablecrunch: ["bauch"],
  szcurl: ["arme"], hangknee: ["bauch"], plank: ["bauch"]
};
const HEIM_MUSKELN = { oberkoerper: ["brust", "schultern", "arme", "bauch"], core: ["bauch"], ganzkoerper: ["beine", "po", "brust", "bauch"], fatburn: ["beine", "bauch"], mix: ["beine", "brust", "bauch"] };
const GYM_FOTO = {
  legpress: "legpress", legext: "legmachine", legcurl: "legmachine", chestpress: "multipress", inclinepress: "multipress", shoulderpress_m: "multipress",
  latpull: "cablestation", seatedrow: "cablestation", cablecrunch: "cablestation", dbshoulder: "dumbbells", dbbench: "dumbbells", dbrow: "dumbbells", dbrdl: "dumbbells", dblunge: "dumbbells",
  gobletsquat: "kettlebells", kbswing: "kettlebells", tricepsrope: "cabletower", facepull: "cabletower", pallof: "cabletower", woodchop: "cabletower", szcurl: "sz", hangknee: "rack"
};
// Frei eingetippte Übungen am Namen erkennen. Die erste passende Zeile gilt.
const MUSKEL_WORTE = [
  [/bein|squat|kniebeug|ausfall|lunge|wade|quad/i, ["beine", "po"]],
  [/rdl|kreuzheben|deadlift/i, ["beine", "po", "ruecken"]],
  [/hip|glute|abdukt|abduct|\bpo\b|kickback/i, ["po"]],
  [/addukt|adduct/i, ["beine"]],
  [/trizeps|bizeps|curl|dips|pushdown/i, ["arme"]],
  [/schulter|seitheben|frontheben|face ?pull|shoulder/i, ["schultern"]],
  [/brust|bankdr|butterfly|fly|liegest|push/i, ["brust", "arme"]], // vor dem Rücken, sonst passt „Bankdrücken“ auf „rücken“
  [/lat|rudern|row|klimmz|rücken|pull/i, ["ruecken", "arme"]],
  [/bauch|crunch|plank|stütz|core|sit-?up|knieheben|pallof|holzhacker/i, ["bauch"]]
];
const GYM_NACH_NAME = Object.fromEntries(Object.entries(GYM_EX).map(([k, v]) => [v[0], GYM_MUSKELN[k]]));
const muskelnVon = name => GYM_NACH_NAME[name] || MUSKEL_WORTE.find(([re]) => re.test(name || ""))?.[1] || [];

// Rechte Körperhälfte; die linke ist gespiegelt
const KOERPER = '<path d="M50 30L55 30C56 37 66 38 72 41C80 43 83 50 83 59C83 68 85 75 85 83C88 92 90.5 102 91 112C93 118 92 125 88 126C85 125 84 119 85 113C81 104 77 95 76 85C74 76 71 69 70 62C69 76 66 84 66 92C67 100 70 106 71 114C73 128 71 143 68 156C70 168 68 181 66 194C69 198 69 203 64 203L58 203C57 190 54 172 55.5 157C53 144 51 132 50 121Z"/>';
const VORN = {
  schultern: '<path d="M70.5 42.500C78 43 81.5 49 81.5 57C77 55.5 73 52 70 47Z"/>',
  brust: '<path d="M51 45C57 43 64 44 68.5 48C71 55 68 62 62 64C57 65 53 64 51 62Z"/>',
  arme: '<path d="M72.5 56C76 58.5 79 60 81.5 60.500C82 69 83.5 75 83 81L77.5 81C75.5 73 73 65 72.5 56Z"/><path d="M78 85.500L83.8 84.500C86.5 93 88.5 101 89 109L86 110C82.5 102 79.5 94 78 85.500Z"/>',
  bauch: '<rect x="51" y="67.5" width="8.5" height="8.5" rx="2.5"/><rect x="51" y="78" width="8.5" height="8.5" rx="2.5"/><path d="M51 88.500H59.500V99C59 105 54 110 51 111Z"/><path d="M61.5 67.500L68 63.500C68 74 64.5 84 64.3 92L65.3 101L61.5 103Z"/>',
  beine: '<path d="M53 122C58 119 64 115 69 110C72 126 70 141 66 153L58 153C55 143 53 132 53 122Z"/><path d="M58 160C61 158 65 158 67 160C68 171 66.5 181 64.5 190L60.5 190C58.5 179 57 169 58 160Z"/>'
};
const HINTEN = {
  schultern: VORN.schultern,
  arme: VORN.arme,
  ruecken: '<path d="M51 33L54 34C56 40 63 42 68 43.500L58.5 54L51 67Z"/><path d="M68.8 49C70 60 68.5 70 65 80C60 82 55 87 51 95L51 71L60 56.500Z"/>',
  po: '<path d="M51 105C56 99 65 100 68.5 107C71 116 66 123 60 123C55 123 52 121 51 117Z"/>',
  beine: '<path d="M53 126C58 127 65 126 70 120C71 133 69 144 66 153L57.5 153C55 143 53.5 134 53 126Z"/><path d="M57.5 160C60 157 65 157 67 160C69.5 170 67 178 64.5 185L60.5 185C57.5 177 56 168 57.5 160Z"/>'
};
// stufe: { brust: 2, arme: 1 } → 2 kräftig, 1 zart
function koerper(stufe, cls = "") {
  const seite = teile => {
    const haelfte = KOERPER + Object.entries(teile).map(([m, d]) => `<g class="mk${stufe[m] ? ` mk${stufe[m]}` : ""}">${d}</g>`).join("");
    return `<svg viewBox="6 2 88 203" aria-hidden="true"><ellipse cx="50" cy="16" rx="9.5" ry="12"/>${haelfte}<g transform="translate(100) scale(-1 1)">${haelfte}</g></svg>`;
  };
  return `<span class="koerper ${cls}">${seite(VORN)}${seite(HINTEN)}</span>`;
}
// Aus Übungen [Muskeln, Sätze] wird, worauf der Plan seinen Schwerpunkt legt
function planStufen(uebungen) {
  const saetze = {}, stufe = {};
  uebungen.forEach(([ms, n]) => ms.forEach((m, i) => { saetze[m] = (saetze[m] || 0) + (i ? n / 3 : n); }));
  const max = Math.max(...Object.values(saetze), 1);
  for (const m in saetze) stufe[m] = saetze[m] > max / 2 ? 2 : 1;
  return stufe;
}
// Wann war welcher Muskel zuletzt dran? Was nur ganz nebenbei mitarbeitet, zählt nicht.
function muskelStand(p) {
  const t = {}, merke = (ms, zeit, n = 2) => ms.slice(0, n).forEach(m => { t[m] = Math.max(t[m] || 0, zeit); });
  store.list("workouts").filter(w => w.person === p && w.date).forEach(w => merke(muskelnVon(w.machine), parseDate(w.date).getTime()));
  if (p === gymPerson()) {
    Object.entries(gymStatus()).forEach(([k, s]) => merke(GYM_MUSKELN[k] || [], s.t));
    const heim = me() === p ? heimStand() : {};
    Object.entries(Object.keys(heim).length ? heim : store.get("settings", "gym")?.heim || {}).forEach(([id, zeit]) => merke(HEIM_MUSKELN[id] || [], zeit, 9));
  }
  return t;
}
const tageHer = t => { const d = new Date(t); return Math.round((parseDate(today()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000); };
const vorTagen = n => n <= 0 ? "heute" : n === 1 ? "gestern" : n <= 30 ? `vor ${n} Tagen` : "länger her";

function muskelKarte(p) {
  const stand = muskelStand(p), stufe = {};
  if (!Object.keys(stand).length) return `<div class="card mk-karte leer">${koerper({})}<p>${p === gymPerson() ? "Nach dem ersten Training zeigt die Figur, welche Muskeln zuletzt dran waren." : "Sobald bei einer Übung ein neues Gewicht eingetragen wird, zeigt die Figur, welche Muskeln zuletzt dran waren."}</p></div>`;
  const zeilen = MUSKELN.map(([m, name]) => {
    const n = stand[m] ? tageHer(stand[m]) : null;
    if (n !== null && n <= 7) stufe[m] = n <= 3 ? 2 : 1;
    return `<li class="${stufe[m] ? `s${stufe[m]}` : ""}"><span>${name}</span><b>${n === null ? "noch nicht" : vorTagen(n)}</b></li>`;
  }).join("");
  return `<div class="card mk-karte">${koerper(stufe)}<div class="mk-text"><h2>Zuletzt trainiert</h2><ul>${zeilen}</ul></div></div>`;
}

const planOffen = new Set(); // aufgeklappte Pläne
function planKarte({ id, name, sub, meta, marke = "", stufe, zeilen, fuss }) {
  const auf = planOffen.has(id);
  return `<div class="card pl ${auf ? "auf" : ""}">
    <button type="button" class="pl-kopf" data-act="planAuf" data-val="${esc(id)}" aria-expanded="${auf}">
      ${koerper(stufe, "klein")}
      <span class="pl-t">${marke ? `<span class="pl-marke">${marke}</span>` : ""}<b>${esc(name)}</b>${sub ? `<span class="pl-sub">${esc(sub)}</span>` : ""}<span class="pl-meta">${meta}</span></span>
      <svg class="pl-pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="pl-mehr"><div><div class="pl-innen">${zeilen}${fuss}</div></div></div>
  </div>`;
}
const cardioZeile = text => !text ? "" : `<div class="pl-cardio"><b>Kardio</b>${/^(kardio|cardio)$/i.test(text.trim()) ? "" : `<span>${esc(text)}</span>`}</div>`;

// Was diese Woche schon gemacht ist und was als Nächstes kommt
function wochenStand() {
  const zuletzt = { ...(store.get("settings", "gym")?.plans || {}) };
  try { JSON.parse(localStorage.getItem("tapp_gymlog") || "[]").forEach(e => { zuletzt[e.id] = Math.max(zuletzt[e.id] || 0, e.t); }); } catch { }
  const lokal = me() === gymPerson() ? heimStand() : {}, heim = Object.keys(lokal).length ? lokal : store.get("settings", "gym")?.heim || {};
  const montag = wochenStart(), gym = Object.values(zuletzt).some(t => t >= montag);
  const offen = HEIM_PLANS.filter(w => !(heim[w.id] >= montag)).map(w => w.id);
  // kurz nach dem Fitnessraum lieber Ausdauer als noch einmal Kraft
  const frisch = Object.values(zuletzt).some(t => Date.now() - t < 36 * 3600000);
  const naechstes = frisch && offen.includes("fatburn") ? "fatburn" : offen[0] || (gym ? "" : "gymW");
  return { zuletzt, heim, naechstes, fertig: id => id === "gymW" ? gym : !offen.includes(id) };
}
// Starten geht nur auf dem Handy, auf dem trainiert wird. Sonst landet das Training beim Falschen.
const startKnopf = (id, text) => me() === gymPerson() ? `<a class="btn primary full" style="background:var(--sport)" href="training/index.html#${id}">${text}</a>` : "";
const HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function wochenKarte({ naechstes, fertig }) {
  const felder = [["gymW", "Wache"], ...HEIM_PLANS.map(w => [w.id, w.kurz])], n = felder.filter(([id]) => fertig(id)).length;
  const name = naechstes === "gymW" ? "Wache" : HEIM_PLANS.find(w => w.id === naechstes)?.name;
  const el = me() === gymPerson() ? "a" : "span";
  return `<div class="card wo">
    <div class="wo-kopf"><h2>Diese Woche</h2><span>${n === 4 ? "alles geschafft" : `${n} von 4`}</span></div>
    <div class="wo-felder">${felder.map(([id, kurz]) => `<${el} class="wo-f ${fertig(id) ? "fertig" : id === naechstes ? "jetzt" : ""}" ${el === "a" ? `href="training/index.html#${id}"` : ""} aria-label="${kurz}: ${fertig(id) ? "erledigt" : "offen"}"><i>${fertig(id) ? HAKEN : ""}</i><span>${kurz}</span></${el}>`).join("")}</div>
    ${name ? startKnopf(naechstes, `${name} starten`) : ""}
  </div>`;
}
function gymKarten(stand) {
  const st = gymStatus(), { zuletzt } = stand;
  const karten = GYM_PLANS.map(plan => {
    const [name, sub] = plan.name.split(" · ");
    const mehr = plan.ex.filter(([k]) => st[k] && GYM_EX[k][1] !== null && st[k].next > st[k].kg).length;
    const zeilen = plan.ex.map(([k, sets, reps]) => {
      const [uebung, start, , note] = GYM_EX[k], s = st[k], foto = GYM_FOTO[k];
      const soll = `${typeof sets === "number" ? `${sets} ×` : `${parseInt(sets)} Runden,`} ${reps}`;
      const rechts = start === null ? `<span class="mut">${note === "Sekunden" ? "auf Zeit" : note}</span>`
        : `${s ? `<b>${fmtKg(s.kg)} kg</b>` : `<span class="mut">Start ${fmtKg(start)} kg</span>`}${s && s.next > s.kg ? `<small class="delta up">▲ jetzt ${fmtKg(s.next)} kg</small>` : note ? `<small class="mut">${note}</small>` : ""}`;
      return `<div class="pl-zeile">${foto ? `<img src="training/img/${foto}.jpg" alt="" loading="lazy" width="48" height="48">` : `<span class="pl-ohne">${koerper(planStufen([[GYM_MUSKELN[k], 1]]), "mini")}</span>`}
        <span class="pl-u"><span>${esc(uebung)}</span><small class="mut">${soll}${s && start !== null ? `, zuletzt ${s.reps.join("/")}` : ""}</small></span>
        <span class="pl-g">${rechts}</span></div>`;
    }).join("");
    return planKarte({
      id: plan.id, name, sub, marke: plan.id === stand.naechstes ? "Als Nächstes" : "", zeilen,
      stufe: planStufen(plan.ex.map(([k, sets]) => [GYM_MUSKELN[k], parseInt(sets)])),
      meta: `${zuletzt[plan.id] ? `zuletzt ${vorTagen(tageHer(zuletzt[plan.id]))}` : "noch nicht trainiert"}${mehr ? `<span class="delta up">▲ ${mehr} ${mehr === 1 ? "Übung" : "Übungen"} mit mehr Gewicht</span>` : ""}`,
      fuss: cardioZeile(plan.cardio) + startKnopf(plan.id, `${name} starten`)
    });
  });
  const auf = planOffen.has("mehr");
  return `<h2 class="pl-titel">Im Fitnessraum, einmal pro Woche</h2>${karten[0]}
    <h2 class="pl-titel">Zu Hause, zwei- bis dreimal pro Woche</h2>${heimKarten(stand)}
    <div class="pl weitere ${auf ? "auf" : ""}"><button type="button" class="btn full" data-act="planAuf" data-val="mehr" aria-expanded="${auf}">Weitere Einheiten A bis E</button>
      <div class="pl-mehr"><div><div class="weitere-innen">${karten.slice(1).join("")}</div></div></div></div>`;
}
const wochenStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime(); };
// Heim-Workouts aus der Trainings-App, gleiche Reihenfolge wie dort
const HEIM_PLANS = [
  { id: "ganzkoerper", name: "Ganzkörper Kraft", kurz: "Kraft", ex: "Kniebeugen, Liegestütze, Ausfallschritte, Dips, Brücke, Superman, Unterarmstütz" },
  { id: "fatburn", name: "Fatburner", kurz: "Fatburner", ex: "Hampelmann ohne Sprung, Kniebeugen, Mountain Climbers, Boxen, Burpee ohne Sprung, Hohe Knie, Plank Up-Down" },
  { id: "oberkoerper", name: "Oberkörper & Core", kurz: "Oberkörper", ex: "Liegestütze, Pike Push-ups, Trizeps-Dips, Unterarmstütz, Dead Bug, Hollow Hold" }
];
function heimKarten({ heim, naechstes }) {
  const minuten = localStorage.getItem("tapp_rounds") === "1" ? 10 : 20; // eine oder zwei Runden, im Training einstellbar
  return HEIM_PLANS.map(w => planKarte({
    id: w.id, name: w.name, stufe: Object.fromEntries(HEIM_MUSKELN[w.id].map(m => [m, 2])),
    marke: w.id === naechstes ? "Als Nächstes" : "",
    meta: `${minuten} Minuten, ${heim[w.id] ? `zuletzt ${vorTagen(tageHer(heim[w.id]))}` : "noch nicht trainiert"}`,
    zeilen: `<p class="pl-text">${w.ex}</p>`,
    fuss: startKnopf(w.id, `${w.name} starten`)
  })).join("");
}
function viewPlans() {
  const p = sportPerson || me();
  const n = names();
  const plans = store.list("sportplans", "order", false).filter(x => x.person === p);
  const stand = p === gymPerson() ? wochenStand() : null, gym = stand ? gymKarten(stand) : "";
  const own = plans.map(plan => {
    const ex = plan.exercises || [], ohne = ex.filter(e => e.weight == null).length;
    return planKarte({
      id: plan.id, name: plan.name, stufe: planStufen(ex.map(e => [muskelnVon(e.name), e.sets || 1])),
      meta: ex.length ? `${ex.length} ${ex.length === 1 ? "Übung" : "Übungen"}${ohne ? `, ${ohne === ex.length ? "noch" : ohne} ohne Gewicht` : ""}` : "noch keine Übungen",
      zeilen: ex.map(e => `<button type="button" class="pl-zeile" data-act="editPlanEx" data-id="${plan.id}" data-val="${e.id}">
        <span class="pl-u"><span>${esc(e.name)}</span><small class="mut">${e.sets || "–"} ${e.reps ? `× ${esc(e.reps)}` : e.sets === 1 ? "Satz" : "Sätze"}</small></span>
        <span class="pl-g">${e.weight != null ? `<b>${fmtKg(e.weight)} kg</b>` : `<span class="pl-leer">Gewicht eintragen</span>`}</span></button>`).join(""),
      fuss: `${cardioZeile(plan.cardio)}<div class="pl-knoepfe"><button type="button" class="btn" data-act="addPlanEx" data-id="${plan.id}">＋ Übung</button><button type="button" class="btn" data-act="editPlan" data-id="${plan.id}">Plan bearbeiten</button></div>`
    });
  }).join("");
  return `
    <div class="person-switch">
      <button class="${p === "a" ? "on" : ""}" data-act="sportPerson" data-val="a">${esc(n.a)}</button>
      <button class="${p === "b" ? "on" : ""}" data-act="sportPerson" data-val="b">${esc(n.b)}</button>
    </div>
    ${stand ? wochenKarte(stand) : ""}${gym || own ? muskelKarte(p) + gym + own : empty("📋", `Noch kein Trainingsplan für ${esc(nameOf(p))}.`)}
    <button type="button" class="btn full" data-act="addPlan">＋ Neuer Trainingsplan</button>`;
}
function planSheet(plan) {
  const p = plan?.person || sportPerson || me();
  openSheet(plan ? "Plan bearbeiten" : "Neuer Trainingsplan", `
    <label class="field"><span>Name</span><input class="input" name="name" value="${esc(plan?.name || "")}" required placeholder="z.B. Push"></label>
    <label class="field"><span>Kardio / Notiz (optional)</span><input class="input" name="cardio" value="${esc(plan?.cardio || "")}" placeholder="z.B. 15 Min Laufband"></label>
    <button class="btn primary full" style="background:var(--sport)">Speichern</button>
    ${plan ? `<button type="button" class="btn full" style="margin-top:8px;color:var(--bad)" data-act="deletePlan" data-id="${plan.id}">Plan löschen</button>` : ""}
  `, {
    onSubmit(d) {
      if (plan) store.update("sportplans", plan.id, { name: d.name.trim(), cardio: d.cardio.trim() });
      else store.add("sportplans", { person: p, name: d.name.trim(), cardio: d.cardio.trim(), order: Date.now(), exercises: [] });
    }
  });
}
function planExSheet(planId, exId) {
  const plan = store.get("sportplans", planId);
  const e = (plan.exercises || []).find(x => x.id === exId);
  openSheet(e ? esc(e.name) : "Neue Übung", `
    <label class="field"><span>Übung</span><input class="input" name="name" value="${esc(e?.name || "")}" required placeholder="z.B. Seitheben"></label>
    <div class="row2" style="grid-template-columns:1fr 1fr 1fr">
      <label class="field"><span>Gewicht (kg)</span><input class="input" name="weight" inputmode="decimal" value="${e?.weight != null ? fmtKg(e.weight) : ""}" placeholder="–"></label>
      <label class="field"><span>Sätze</span><input class="input" name="sets" inputmode="numeric" value="${e?.sets || 3}"></label>
      <label class="field"><span>Wdh.</span><input class="input" name="reps" value="${esc(e?.reps || "")}" placeholder="z.B. 12"></label>
    </div>
    <button class="btn primary full" style="background:var(--sport)">Speichern</button>
    ${e ? `<button type="button" class="btn full" style="margin-top:8px;color:var(--bad)" data-act="deletePlanEx" data-id="${planId}" data-val="${exId}">Übung entfernen</button>` : ""}
  `, {
    onSubmit(d) {
      const weight = d.weight.trim() ? parseNum(d.weight) : null;
      const item = { id: e?.id || newId(), name: d.name.trim(), sets: parseInt(d.sets) || 0, reps: d.reps.trim(), weight };
      const list = plan.exercises || [];
      store.update("sportplans", planId, { exercises: e ? list.map(x => x.id === e.id ? item : x) : [...list, item] });
      // neues Gewicht auch im Fortschritt festhalten
      if (weight != null && weight !== e?.weight)
        store.add("workouts", { person: plan.person, machine: item.name, weight, sets: item.sets, reps: parseInt(item.reps) || 0, date: today(), note: plan.name });
      toast("Gespeichert 💪");
    }
  });
}
// Cedis Trainings-App liegt unter training/ (eigene App, speichert auf diesem Handy)
function viewWorkout() {
  let hist = [];
  try { hist = JSON.parse(localStorage.getItem("tapp_hist") || "[]"); } catch { }
  const d = new Date(); const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
  const week = hist.filter(r => r.t >= monday).length;
  const last = hist.length ? hist[hist.length - 1] : null;
  return `
    <a class="workout-card" href="training/index.html">
      <div class="wk-label">Cedis Trainings-App</div>
      <div class="wk-title">Bereit für dein Workout?</div>
      <div class="wk-sub">Zu Hause (20 Min) oder Fitnessraum (ca. 65 Min) · Timer, Animationen, Gewichte</div>
      <div class="wk-stats">
        <div><b>${week}/4</b><span>diese Woche</span></div>
        <div><b>${hist.length}</b><span>gesamt</span></div>
        <div><b>${last ? new Date(last.t).toLocaleDateString("de-DE", { day: "numeric", month: "short" }) : "–"}</b><span>zuletzt</span></div>
      </div>
      <div class="wk-btn">▶ Training öffnen</div>
    </a>
    <p class="note">Die Trainings-App speichert ihre Daten auf dem Handy, auf dem trainiert wird. Oben links in der App kommst du mit „‹ Zuhause“ zurück.</p>
    <p class="note">Deine bisherigen Trainings übernimmst du so: In der alten Trainings-App unten bei „Daten sichern“ auf <b>Backup kopieren</b> tippen, dann hier in der App <b>Backup einfügen</b> → Wiederherstellen.</p>`;
}

function viewProgress() {
  const p = sportPerson || me();
  const n = names();
  const entries = store.list("workouts", "date").filter(w => w.person === p)
    .sort((x, y) => (y.date || "").localeCompare(x.date || "") || y.createdAt - x.createdAt);
  const byMachine = {};
  entries.forEach(e => (byMachine[e.machine] = byMachine[e.machine] || []).push(e));
  const machines = Object.keys(byMachine).sort((a, b) => (byMachine[b][0].date || "").localeCompare(byMachine[a][0].date || ""));
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const thisWeek = new Set(entries.filter(e => parseDate(e.date) >= weekAgo).map(e => e.date)).size;
  const last = entries[0];
  return `
    <div class="person-switch">
      <button class="${p === "a" ? "on" : ""}" data-act="sportPerson" data-val="a">${esc(n.a)}</button>
      <button class="${p === "b" ? "on" : ""}" data-act="sportPerson" data-val="b">${esc(n.b)}</button>
    </div>
    <div class="stats3">
      <div><b>${machines.length}</b><span>Geräte</span></div>
      <div><b>${thisWeek}</b><span>Trainingstage (7 T.)</span></div>
      <div><b>${last ? fmtDate(last.date) : "–"}</b><span>Zuletzt</span></div>
    </div>
    ${machines.length ? `<div class="list">${machines.map(m => {
      const [cur, prev] = byMachine[m];
      const diff = prev ? cur.weight - prev.weight : 0;
      return `<div class="item" data-act="machineHistory" data-val="${esc(m)}">
        <div class="ic">🏋️</div>
        <div class="main"><div class="t">${esc(m)}</div><div class="s">${cur.sets}×${cur.reps} · ${fmtDate(cur.date)}</div></div>
        <div class="r">${String(cur.weight).replace(".", ",")} kg${diff ? `<small class="delta ${diff > 0 ? "up" : "down"}">${diff > 0 ? "▲" : "▼"} ${String(Math.abs(diff)).replace(".", ",")} kg</small>` : ""}</div>
      </div>`;
    }).join("")}</div>` : empty("📈", `Noch keine Einträge für ${esc(nameOf(p))}. Tippe auf ＋.`)}
    ${fab("addWorkout", "sport")}`;
}
function workoutSheet(prefill = {}) {
  const n = names();
  const p = prefill.person || sportPerson || me();
  const known = [...new Set([...store.list("workouts").map(w => w.machine), ...MACHINES])];
  openSheet("Neuer Eintrag", `
    <div class="field"><span>Wer?</span>${seg("person", [["a", esc(n.a)], ["b", esc(n.b)]], p)}</div>
    <label class="field"><span>Gerät / Übung</span><input class="input" name="machine" list="machine-list" value="${esc(prefill.machine || "")}" required placeholder="z.B. Beinpresse">
      <datalist id="machine-list">${known.map(m => `<option value="${esc(m)}">`).join("")}</datalist></label>
    <div class="row2" style="grid-template-columns:1fr 1fr 1fr">
      <label class="field"><span>Gewicht (kg)</span><input class="input" name="weight" inputmode="decimal" value="${prefill.weight ? String(prefill.weight).replace(".", ",") : ""}" required></label>
      <label class="field"><span>Sätze</span><input class="input" name="sets" inputmode="numeric" value="${prefill.sets || 3}"></label>
      <label class="field"><span>Wdh.</span><input class="input" name="reps" inputmode="numeric" value="${prefill.reps || 10}"></label>
    </div>
    <label class="field"><span>Datum</span><input class="input" type="date" name="date" value="${today()}"></label>
    <label class="field"><span>Notiz (optional)</span><input class="input" name="note" placeholder="z.B. Sitz auf Stufe 4"></label>
    <button class="btn primary full" style="background:var(--sport)">Speichern</button>
  `, {
    onSubmit(d) {
      store.add("workouts", { person: d.person, machine: d.machine.trim(), weight: parseNum(d.weight), sets: parseInt(d.sets) || 0,
        reps: parseInt(d.reps) || 0, date: d.date || today(), note: d.note.trim() });
      sportPerson = d.person;
      toast("Stark! 💪");
    }
  });
}
function machineHistory(machine) {
  const p = sportPerson || me();
  const entries = store.list("workouts", "date").filter(w => w.person === p && w.machine === machine)
    .sort((x, y) => (y.date || "").localeCompare(x.date || "") || y.createdAt - x.createdAt);
  const max = Math.max(...entries.map(e => e.weight), 1);
  openSheet(`${esc(machine)} · ${esc(nameOf(p))}`, `
    <div class="card" style="display:flex;align-items:flex-end;gap:4px;height:120px;padding:12px">
      ${entries.slice(0, 14).reverse().map(e => `<div title="${e.weight} kg" style="flex:1;background:var(--sport);border-radius:6px 6px 2px 2px;height:${Math.max(8, (e.weight / max) * 100)}%"></div>`).join("")}
    </div>
    <div class="list" style="margin-bottom:14px">
      ${entries.map(e => `<div class="item"><div class="main"><div class="t">${String(e.weight).replace(".", ",")} kg · ${e.sets}×${e.reps}</div><div class="s">${fmtDate(e.date, { weekday: "short", day: "numeric", month: "short" })}${e.note ? ` · ${esc(e.note)}` : ""}</div></div>
        <button type="button" class="del" data-act="deleteWorkout" data-id="${e.id}">✕</button></div>`).join("")}
    </div>
    <button type="button" class="btn primary full" style="background:var(--sport)" data-act="addWorkoutFor" data-val="${esc(machine)}">＋ Neuer Eintrag</button>
  `);
}

// ============================================================
//  FREIZEIT
// ============================================================
let ideaFilter = "";
function viewFreizeit(tab = "urlaub", id, sub) {
  if (tab === "reise" && id) return viewTrip(id, sub);
  let body = tab === "ideen" ? viewIdeas() : tab === "termine" ? viewEvents() : viewTrips();
  return `
    ${header("Freizeit")}
    ${tabs("#/freizeit", [["urlaub", "✈️ Urlaub"], ["ideen", "💡 Ideen"], ["termine", "🗓️ Termine"]], tab)}
    ${body}`;
}

// ---------- Urlaub ----------
function viewTrips() {
  const trips = store.list("trips", "from", false);
  const upcoming = trips.filter(t => !t.to || daysUntil(t.to) >= 0), past = trips.filter(t => t.to && daysUntil(t.to) < 0);
  const card = t => {
    const pack = t.packing || [];
    const done = pack.filter(p => p.done).length;
    const d = t.from ? daysUntil(t.from) : null;
    return `<a class="trip-card" href="#/freizeit/reise/${t.id}" style="display:block">
      <div class="head">
        <div><div class="dest">${esc(t.emoji || "✈️")} ${esc(t.title)}</div>
        <div class="note" style="margin:2px 0 0;padding:0">${t.from ? `${fmtDate(t.from)} – ${fmtDate(t.to, { day: "numeric", month: "short", year: "numeric" })}` : "Datum offen"}</div></div>
        ${d !== null && d >= 0 ? `<div class="countdown"><div class="days"><b>${d}</b><span>Tage</span></div></div>` : d !== null && daysUntil(t.to) >= 0 ? `<span class="chip">Gerade unterwegs 🌞</span>` : ""}
      </div>
      ${pack.length ? `<div class="progress"><div style="width:${(done / pack.length) * 100}%"></div></div><div class="note" style="margin:0;padding:0">Packliste ${done}/${pack.length}</div>` : ""}
    </a>`;
  };
  const boni = boniListe(alleVertraege());
  const da = boni.filter(b => b.erhalten).reduce((s, b) => s + b.amount, 0), offen = boni.filter(b => !b.erhalten).reduce((s, b) => s + b.amount, 0);
  return `
    ${boni.length ? `<a class="card" href="#/wohnung/vertraege" style="display:block"><h2>🏝️ Urlaubskonto: Boni</h2><b>${euro(da)} eingegangen</b><div class="note" style="margin:0;padding:0">${euro(offen)} kommen noch</div></a>` : ""}
    ${upcoming.length ? upcoming.map(card).join("") : empty("🏝️", "Noch kein Urlaub geplant. Wohin soll's gehen?")}
    ${past.length ? `<div class="section-title">Vergangene Reisen</div>${past.map(card).join("")}` : ""}
    ${fab("addTrip", "freizeit")}`;
}
// Alle Tage von..bis (höchstens 120), leer bei fehlendem oder falschem Zeitraum
function tripDays(t) {
  if (!t.from || !t.to || t.to < t.from) return [];
  const out = [];
  for (let d = parseDate(t.from); out.length < 120 && `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` <= t.to; d.setDate(d.getDate() + 1)) {
    out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }
  return out;
}
const tripRangeBad = t => !!(t.from && t.to && t.to < t.from);
// scope "shared": einmal gemeinsam, "each": jede Person bekommt ihre eigene Liste
const PACK_SUGGESTION = [
  ["Dokumente", "shared", ["Tickets und Buchungen", "Bargeld und Karten"]],
  ["Dokumente", "each", ["Ausweis oder Reisepass", "Versicherungskarte"]],
  ["Kleidung", "each", ["Unterwäsche und Socken", "T-Shirts", "Hosen", "Jacke", "Schlafsachen", "Schuhe"]],
  ["Hygiene", "each", ["Zahnbürste und Zahnpasta", "Medikamente"]],
  ["Hygiene", "shared", ["Duschzeug", "Sonnencreme"]],
  ["Technik", "shared", ["Powerbank", "Reiseadapter"]],
  ["Technik", "each", ["Handy und Ladekabel", "Kopfhörer"]]
];
const PACK_CATS = ["Dokumente", "Kleidung", "Hygiene", "Technik", "Sonstiges"];
const COST_CATS = ["Anreise & Fahrtkosten", "Unterkunft", "Verpflegung vor Ort", "Unternehmungen", "Shopping", "Sonstiges"];
const packWho = p => p.who || "both"; // ältere Einträge ohne Angabe gelten als gemeinsam
function viewTrip(id, sub = "info") {
  const t = store.get("trips", id);
  if (!t) return `${header("Reise", "#/freizeit/urlaub")}${empty("🤷", "Reise nicht gefunden.")}`;
  const d = t.from ? daysUntil(t.from) : null;
  const hero = `
    <div class="hero" style="background:var(--freizeit)">
      <div class="label">${t.from ? `${fmtDate(t.from, { weekday: "short", day: "numeric", month: "long" })} – ${fmtDate(t.to, { weekday: "short", day: "numeric", month: "long" })}` : "Datum noch offen"}</div>
      <div class="big">${d === null ? "Bald 🌍" : d > 0 ? `Noch ${d} Tage` : daysUntil(t.to) >= 0 ? "Gute Reise! 🌞" : "War schön 💕"}</div>
      ${t.budget ? `<div class="small">Budget: ${euro(t.budget)}</div>` : ""}
    </div>`;
  const body = sub === "geld" ? tripMoney(t) : sub === "packen" ? tripPacking(t) : sub === "tage" ? tripItinerary(t) : tripOverview(t);
  return `
    ${header(`${esc(t.emoji || "✈️")} ${esc(t.title)}`, "#/freizeit/urlaub", `<button class="icon-btn" data-act="editTrip" data-id="${t.id}">✏️</button>`)}
    ${hero}
    ${tabs(`#/freizeit/reise/${t.id}`, [["info", "📋 Übersicht"], ["geld", "💶 Finanzen"], ["packen", "🧳 Packliste"], ["tage", "🗓️ Tage"]], sub)}
    ${body}`;
}
function tripOverview(t) {
  const pack = t.packing || [], costs = t.costs || [], plan = costs.reduce((a, c) => a + (c.plan || 0), 0), paid = costs.reduce((a, c) => a + (c.paid || 0), 0);
  const itin = t.itin || [];
  return `
    ${tripRangeBad(t) ? `<div class="card"><b>Zeitraum prüfen</b><div class="note" style="margin:4px 0 0;padding:0">Das Ende liegt vor dem Beginn. Mit ✏️ oben rechts korrigieren.</div></div>` : ""}
    ${t.notes ? `<div class="card"><h2>Notizen</h2><div style="white-space:pre-wrap">${esc(t.notes)}</div></div>` : ""}
    <div class="card"><h2>Stand der Planung</h2>
      <div class="item"><div class="main"><div class="t">💶 Finanzen</div><div class="s">${costs.length ? `Geplant ${euro(plan)}, bezahlt ${euro(paid)}` : "Noch keine Posten"}</div></div></div>
      <div class="item"><div class="main"><div class="t">🧳 Packliste</div><div class="s">${pack.length ? `${pack.filter(p => p.done).length} von ${pack.length} gepackt` : "Noch leer"}</div></div></div>
      <div class="item"><div class="main"><div class="t">🗓️ Tagesplanung</div><div class="s">${itin.length ? `${itin.length} Einträge` : "Noch keine Einträge"}</div></div></div>
    </div>`;
}
const costShare = (c, person) => c.who === "a" || c.who === "b" ? (c.who === person ? 1 : 0) : 0.5; // ohne Angabe oder „beide": halbe-halbe
function tripMoney(t) {
  const costs = t.costs || [], plan = costs.reduce((a, c) => a + (c.plan || 0), 0), paid = costs.reduce((a, c) => a + (c.paid || 0), 0);
  const open = costs.reduce((a, c) => a + Math.max(0, (c.plan || 0) - (c.paid || 0)), 0);
  const cats = [...new Set([...COST_CATS, ...costs.map(c => c.cat || "Sonstiges")])].filter(k => costs.some(c => (c.cat || "Sonstiges") === k));
  const person = p => costs.reduce((a, c) => ({ plan: a.plan + (c.plan || 0) * costShare(c, p), paid: a.paid + (c.paid || 0) * costShare(c, p) }), { plan: 0, paid: 0 });
  const pa = person("a"), pb = person("b");
  const rowItem = c => `
      <div class="item" data-act="editCost" data-id="${t.id}" data-val="${c.id}">
        <div class="main"><div class="t">${esc(c.text)}</div><div class="s">geplant ${euro(c.plan)} · bezahlt ${euro(c.paid)} · ${c.who === "a" || c.who === "b" ? esc(nameOf(c.who)) : "beide"}</div></div>
      </div>`;
  return `
    <div class="card"><h2>Summen</h2>
      <div class="item"><div class="main"><div class="t">Geplant (kalkuliert)</div></div><div class="r">${euro(plan)}</div></div>
      <div class="item"><div class="main"><div class="t">Bezahlt</div></div><div class="r">${euro(paid)}</div></div>
      <div class="item"><div class="main"><div class="t">Noch zu zahlen</div></div><div class="r">${euro(open)}</div></div>
      ${t.budget ? `<div class="item"><div class="main"><div class="t">Budget ${euro(t.budget)}</div><div class="s">${plan <= t.budget ? "Geplant liegt im Budget" : "Geplant liegt über dem Budget"}</div></div><div class="r">${euro(t.budget - plan)}</div></div>` : ""}
    </div>
    ${costs.length ? `<div class="card"><h2>Kostenaufstellung</h2>
      <div class="note" style="margin:0 0 6px;padding:0">Was auf jeden zukommt. Gemeinsame Posten werden halbe-halbe gerechnet.</div>
      <div class="item"><div class="main"><div class="t">${esc(nameOf("a"))}</div><div class="s">bezahlt ${euro(pa.paid)}</div></div><div class="r">${euro(pa.plan)}</div></div>
      <div class="item"><div class="main"><div class="t">${esc(nameOf("b"))}</div><div class="s">bezahlt ${euro(pb.paid)}</div></div><div class="r">${euro(pb.plan)}</div></div>
    </div>
    <div class="card"><h2>Nach Kategorie</h2>
      ${cats.map(k => { const l = costs.filter(c => (c.cat || "Sonstiges") === k); return `<div class="item"><div class="main"><div class="t">${esc(k)}</div><div class="s">bezahlt ${euro(l.reduce((a, c) => a + (c.paid || 0), 0))}</div></div><div class="r">${euro(l.reduce((a, c) => a + (c.plan || 0), 0))}</div></div>`; }).join("")}
    </div>` : ""}
    <div class="section-title">Posten <button data-act="addCost" data-id="${t.id}">＋ Posten</button></div>
    ${costs.length ? cats.map(k => `<div class="note" style="margin:6px 4px 2px;padding:0"><b>${esc(k)}</b></div><div class="list">${costs.filter(c => (c.cat || "Sonstiges") === k).map(rowItem).join("")}</div>`).join("")
      : empty("💶", "Noch keine Posten. Fahrtkosten, Essen vor Ort, Unternehmungen, Shopping … mit geschätzten Kosten.")}`;
}
function tripPacking(t) {
  const pack = t.packing || [], mine = me(), other_ = mine === "a" ? "b" : "a";
  const row = p => `
      <div class="item ${p.done ? "done" : ""}">
        <button class="check ${p.done ? "on" : ""}" data-act="togglePack" data-id="${t.id}" data-val="${p.id}">${p.done ? "✓" : ""}</button>
        <div class="main" data-act="togglePack" data-id="${t.id}" data-val="${p.id}"><div class="t">${(p.qty || 1) > 1 ? `<b>${p.qty}×</b> ` : ""}${esc(p.text)}</div></div>
        <button class="btn" style="padding:4px 10px;min-width:34px" data-act="packQty" data-id="${t.id}" data-val="${p.id}" data-d="-1" aria-label="Weniger">−</button>
        <button class="btn" style="padding:4px 10px;min-width:34px" data-act="packQty" data-id="${t.id}" data-val="${p.id}" data-d="1" aria-label="Mehr">＋</button>
        <button class="del" data-act="deletePack" data-id="${t.id}" data-val="${p.id}">✕</button>
      </div>`;
  const block = (title, who) => {
    const list = pack.filter(p => packWho(p) === who);
    const cats = [...new Set(list.map(p => p.cat || ""))];
    const done = list.filter(p => p.done).length;
    return `<div class="section-title">${title} ${list.length ? `(${done}/${list.length})` : ""}</div>` +
      (list.length ? cats.map(c => `${c ? `<div class="note" style="margin:6px 4px 2px;padding:0"><b>${esc(c)}</b></div>` : ""}<div class="list">${list.filter(p => (p.cat || "") === c).map(row).join("")}</div>`).join("")
        : `<div class="note" style="margin:0 4px">Noch nichts auf dieser Liste.</div>`);
  };
  return `
    <form class="addline" id="pack-form" data-id="${t.id}" style="flex-wrap:wrap">
      <input class="input" id="pack-input" name="text" placeholder="z.B. Socken" style="flex:1 1 70%">
      <input class="input" name="qty" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Anzahl" style="flex:0 0 76px;text-align:center">
      <select class="input" name="who" style="flex:1 1 40%">
        <option value="both">👥 Gemeinsam</option>
        <option value="${mine}">🙋 Nur ich (${esc(nameOf(mine))})</option>
        <option value="${other_}">Für ${esc(nameOf(other_))}</option>
      </select>
      <select class="input" name="cat" style="flex:1 1 40%">${PACK_CATS.map(c => `<option>${c}</option>`).join("")}</select>
      <button class="btn primary" style="background:var(--freizeit)">＋</button>
    </form>
    <button class="btn full" style="margin-bottom:6px" data-act="suggestPack" data-id="${t.id}">✨ Vorschlag einfügen</button>
    ${block("👥 Gemeinsame Packliste", "both")}
    ${block(`🙋 Meine Liste (${esc(nameOf(mine))})`, mine)}
    ${block(`Liste von ${esc(nameOf(other_))}`, other_)}`;
}
function tripItinerary(t) {
  const days = tripDays(t), itin = (t.itin || []).slice().sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
  const item = x => `
      <div class="item">
        <div class="main" data-act="editItin" data-id="${t.id}" data-val="${x.id}"><div class="t">${x.time ? `<b>${esc(x.time)}</b> ` : ""}${esc(x.text)}</div></div>
        <button class="del" data-act="deleteItin" data-id="${t.id}" data-val="${x.id}">✕</button>
      </div>`;
  const card = day => `
    <div class="section-title">${fmtDate(day, { weekday: "short", day: "numeric", month: "long" })} <button data-act="addItin" data-id="${t.id}" data-day="${day}">＋ Eintrag</button></div>
    ${itin.some(x => x.day === day) ? `<div class="list">${itin.filter(x => x.day === day).map(item).join("")}</div>` : `<div class="note" style="margin:0 4px">Noch nichts geplant.</div>`}`;
  const outside = itin.filter(x => !days.includes(x.day));
  const days2 = [...new Set(outside.map(x => x.day))].sort();
  return `
    ${!t.from || !t.to ? `<div class="card"><b>Zeitraum fehlt</b><div class="note" style="margin:4px 0 0;padding:0">Trage Beginn und Ende mit ✏️ ein, dann entsteht die Tagesplanung.</div></div>` : ""}
    ${tripRangeBad(t) ? `<div class="card"><b>Zeitraum prüfen</b><div class="note" style="margin:4px 0 0;padding:0">Das Ende liegt vor dem Beginn.</div></div>` : ""}
    ${days.map(card).join("")}
    ${days2.length ? `<div class="section-title">Außerhalb des Zeitraums</div>${days2.map(card).join("")}` : ""}`;
}
function costSheet(tripId, c) {
  const isNew = !c;
  c = c || { text: "", plan: "", paid: "", cat: "Anreise & Fahrtkosten", who: "both" };
  const cat = c.cat || "Sonstiges", who = c.who === "a" || c.who === "b" ? c.who : "both";
  openSheet(isNew ? "Neuer Posten" : "Posten bearbeiten", `
    <label class="field"><span>Wofür?</span><input class="input" name="text" value="${esc(c.text)}" placeholder="z.B. Zug, Abendessen, Eintritt" required></label>
    <label class="field"><span>Kategorie</span><select class="input" name="cat">${COST_CATS.map(k => `<option ${k === cat ? "selected" : ""}>${k}</option>`).join("")}</select></label>
    <label class="field"><span>Wer zahlt?</span><select class="input" name="who">
      <option value="both" ${who === "both" ? "selected" : ""}>👥 Beide (halbe-halbe)</option>
      <option value="a" ${who === "a" ? "selected" : ""}>${esc(nameOf("a"))}</option>
      <option value="b" ${who === "b" ? "selected" : ""}>${esc(nameOf("b"))}</option></select></label>
    <div class="row2">
      <label class="field"><span>Kalkuliert (€)</span><input class="input" name="plan" inputmode="decimal" value="${c.plan ? String(c.plan).replace(".", ",") : ""}"></label>
      <label class="field"><span>Schon bezahlt (€)</span><input class="input" name="paid" inputmode="decimal" value="${c.paid ? String(c.paid).replace(".", ",") : ""}"></label>
    </div>
    <button class="btn primary full" style="background:var(--freizeit)">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteCost" data-id="${tripId}" data-val="${c.id}">Löschen</button>`}
  `, {
    onSubmit(d) {
      const t = store.get("trips", tripId), costs = t.costs || [];
      const obj = { text: d.text.trim(), cat: d.cat, who: d.who, plan: parseNum(d.plan), paid: parseNum(d.paid) };
      store.update("trips", tripId, { costs: isNew ? [...costs, { id: newId(), ...obj }] : costs.map(x => x.id === c.id ? { ...x, ...obj } : x) });
    }
  });
}
function itinSheet(tripId, x, day) {
  const isNew = !x;
  x = x || { text: "", time: "", day };
  openSheet(isNew ? "Neuer Eintrag" : "Eintrag bearbeiten", `
    <div class="row2">
      <label class="field"><span>Uhrzeit (optional)</span><input class="input" type="time" name="time" value="${esc(x.time)}"></label>
      <label class="field"><span>Tag</span><input class="input" type="date" name="day" value="${esc(x.day)}" required></label>
    </div>
    <label class="field"><span>Was steht an?</span><input class="input" name="text" value="${esc(x.text)}" required></label>
    <button class="btn primary full" style="background:var(--freizeit)">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteItin" data-id="${tripId}" data-val="${x.id}">Löschen</button>`}
  `, {
    onSubmit(d) {
      const t = store.get("trips", tripId), itin = t.itin || [];
      const obj = { text: d.text.trim(), time: d.time || "", day: d.day };
      store.update("trips", tripId, { itin: isNew ? [...itin, { id: newId(), ...obj }] : itin.map(y => y.id === x.id ? { ...y, ...obj } : y) });
    }
  });
}
function tripSheet(t) {
  const isNew = !t;
  t = t || { title: "", emoji: "✈️", from: "", to: "", budget: "", notes: "" };
  openSheet(isNew ? "Neue Reise" : "Reise bearbeiten", `
    <div class="addline">
      <input class="input" name="emoji" value="${esc(t.emoji)}" style="flex:0 0 64px;text-align:center">
      <input class="input" name="title" value="${esc(t.title)}" placeholder="Wohin?" required>
    </div>
    <div class="row2">
      <label class="field"><span>Von</span><input class="input" type="date" name="from" value="${esc(t.from)}"></label>
      <label class="field"><span>Bis</span><input class="input" type="date" name="to" value="${esc(t.to)}"></label>
    </div>
    <label class="field"><span>Budget (€, optional)</span><input class="input" name="budget" inputmode="decimal" value="${t.budget ? String(t.budget).replace(".", ",") : ""}"></label>
    <label class="field"><span>Notizen (Unterkunft, Flüge, Ideen…)</span><textarea class="input" name="notes">${esc(t.notes)}</textarea></label>
    <button class="btn primary full" style="background:var(--freizeit)">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteTrip" data-id="${t.id}">Löschen</button>`}
  `, {
    onSubmit(d) {
      const obj = { title: d.title.trim(), emoji: d.emoji.trim() || "✈️", from: d.from, to: d.to || d.from, budget: parseNum(d.budget), notes: d.notes.trim() };
      if (isNew) { obj.packing = []; const id = store.add("trips", obj); location.hash = `#/freizeit/reise/${id}`; }
      else store.update("trips", t.id, obj);
      toast("Gespeichert ✓");
    }
  });
}

// ---------- Ideen ----------
function viewIdeas() {
  const all = store.list("ideas");
  const list = ideaFilter ? all.filter(i => i.cat === ideaFilter) : all;
  const open = list.filter(i => !i.done), done = list.filter(i => i.done);
  const row = i => `
    <div class="item ${i.done ? "done" : ""}">
      <button class="check ${i.done ? "on" : ""}" data-act="toggleIdea" data-id="${i.id}">${i.done ? "✓" : ""}</button>
      <div class="main"><div class="t">${esc(i.cat)} ${esc(i.text)}</div><div class="s">von ${esc(nameOf(i.by))}</div></div>
      <button class="del" data-act="deleteIdea" data-id="${i.id}">✕</button>
    </div>`;
  return `
    <div class="seg" style="margin-bottom:14px">
      <button data-act="ideaFilter" data-val="" class="${!ideaFilter ? "on" : ""}">Alle</button>
      ${IDEA_CATS.map(([e, l]) => `<button data-act="ideaFilter" data-val="${e}" class="${ideaFilter === e ? "on" : ""}">${e} ${l}</button>`).join("")}
    </div>
    ${open.length > 1 ? `<button class="btn full" style="margin-bottom:14px" data-act="randomIdea">🎲 Was machen wir? Zufallsidee!</button>` : ""}
    ${open.length ? `<div class="list">${open.map(row).join("")}</div>` : empty("💡", "Noch keine Ideen. Sammelt hier alles, was ihr mal machen wollt.")}
    ${done.length ? `<div class="section-title">Schon gemacht (${done.length})</div><div class="list">${done.map(row).join("")}</div>` : ""}
    ${fab("addIdea", "freizeit")}`;
}
function ideaSheet() {
  openSheet("Neue Idee", `
    <label class="field"><span>Idee</span><input class="input" name="text" required placeholder="z.B. Picknick am See"></label>
    <div class="field"><span>Kategorie</span>${seg("cat", IDEA_CATS.map(([e, l]) => [e, `${e} ${l}`]), ideaFilter || "🌳")}</div>
    <button class="btn primary full" style="background:var(--freizeit)">Speichern</button>
  `, {
    onSubmit(d) { store.add("ideas", { text: d.text.trim(), cat: d.cat, by: me(), done: false }); toast("Idee gespeichert 💡"); }
  });
}

// ---------- Termine & Countdowns (Extra) ----------
const REPEATS = [["none", "Einmalig"], ["daily", "Täglich"], ["weekly", "Wöchentlich"], ["biweekly", "Alle 2 Wochen"],
  ["monthly", "Monatlich"], ["quarterly", "Alle 3 Monate"], ["halfyear", "Halbjährlich"], ["yearly", "Jährlich"]];
const repeatOf = e => e.repeat || (e.yearly ? "yearly" : "none");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function nthOccurrence(start, rep, n) {
  const d = parseDate(start);
  if (rep === "daily") d.setDate(d.getDate() + n);
  else if (rep === "weekly") d.setDate(d.getDate() + 7 * n);
  else if (rep === "biweekly") d.setDate(d.getDate() + 14 * n);
  else {
    const months = { monthly: 1, quarterly: 3, halfyear: 6, yearly: 12 }[rep] * n;
    const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + months);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); // z.B. 31. → Monatsende
  }
  return ymd(d);
}
function nextOccurrence(e) {
  const rep = repeatOf(e);
  if (rep === "none" || daysUntil(e.date) >= 0) return e.date;
  const days = -daysUntil(e.date);
  const per = { daily: 1, weekly: 7, biweekly: 14, monthly: 30.44, quarterly: 91.3, halfyear: 182.6, yearly: 365.25 }[rep];
  let n = Math.max(1, Math.floor(days / per) - 1);
  while (daysUntil(nthOccurrence(e.date, rep, n)) < 0) n++;
  return nthOccurrence(e.date, rep, n);
}
function viewEvents() {
  const list = store.list("events").filter(e => !(isAnna() && e.id === TSOKOS)).map(e => ({ ...e, next: nextOccurrence(e) }))
    .filter(e => daysUntil(e.next) >= 0).sort((a, b) => a.next.localeCompare(b.next));
  return `
    <p class="note">Jahrestag, Geburtstage, Konzerte, feste Termine: alles mit Countdown. Tippe auf einen Termin, um ihn zu ändern.</p>
    ${isAnna() ? geschenkKarte() : ""}
    ${list.length ? `<div class="list">${list.map(e => {
      const d = daysUntil(e.next), rep = repeatOf(e);
      return `<div class="item" data-act="editEvent" data-id="${e.id}">
        <div class="countdown"><div class="days"><b>${d === 0 ? "🎉" : d}</b><span>${d === 0 ? "Heute" : d === 1 ? "Tag" : "Tage"}</span></div></div>
        <div class="main"><div class="t">${esc(e.emoji)} ${esc(e.title)}</div><div class="s">${fmtDate(e.next, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}${rep !== "none" ? ` · 🔁 ${REPEATS.find(r => r[0] === rep)[1]}` : ""}</div></div>
        <button class="del" data-act="deleteEvent" data-id="${e.id}">✕</button>
      </div>`;
    }).join("")}</div>` : isAnna() ? "" : empty("🗓️", "Keine Termine. Tragt z.B. euren Jahrestag ein.")}
    ${fab("addEvent", "freizeit")}`;
}
function eventSheet(ev) {
  const rep = ev ? repeatOf(ev) : "yearly";
  openSheet(ev ? "Termin bearbeiten" : "Neuer Termin", `
    <div class="addline">
      <input class="input" name="emoji" value="${esc(ev?.emoji || "💕")}" style="flex:0 0 64px;text-align:center">
      <input class="input" name="title" placeholder="z.B. Jahrestag" value="${esc(ev?.title || "")}" required>
    </div>
    <label class="field"><span>Datum${ev ? " (erster Termin)" : ""}</span><input class="input" type="date" name="date" value="${ev?.date || today()}" required></label>
    <label class="field"><span>Wiederholen</span><select class="input" name="repeat">
      ${REPEATS.map(([v, l]) => `<option value="${v}" ${v === rep ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <button class="btn primary full" style="background:var(--freizeit)">Speichern</button>
  `, {
    onSubmit(d) {
      const data = { title: d.title.trim(), emoji: d.emoji.trim() || "🗓️", date: d.date, repeat: d.repeat, yearly: d.repeat === "yearly" };
      if (ev) store.update("events", ev.id, data); else store.add("events", data);
      toast("Termin gespeichert 🗓️");
    }
  });
}
function upcoming() {
  const evRaw = store.list("events").map(e => {
    const date = nextOccurrence(e), rep = repeatOf(e);
    const years = rep === "yearly" ? parseDate(date).getFullYear() - parseDate(e.date).getFullYear() : 0;
    return { title: e.title, emoji: e.emoji, date, rep, years, origin: e.date, href: "#/freizeit/termine" };
  });
  // Monatstag am selben Tag wie ein Jahrestag (gleiches Startdatum) nicht doppelt zeigen
  const ev = evRaw.filter(x => !(x.rep === "monthly" && evRaw.some(y => y.rep === "yearly" && y.date === x.date && y.origin === x.origin)));
  const tr = store.list("trips").filter(t => t.from).map(t => ({ title: t.title, emoji: t.emoji || "✈️", date: t.from, href: `#/freizeit/reise/${t.id}` }));
  return [...ev, ...tr, ...studiumUpcoming()].map(x => ({ ...x, days: daysUntil(x.date) })).filter(x => x.days >= 0).sort((a, b) => a.days - b.days);
}
// To-do-Kategorien verwalten: anlegen und löschen (auch die vorgegebenen)
function todoCatSheet() {
  const cats = todoCats(), hidden = settings().hiddenTodoCats || [];
  openSheet("Kategorien", `
    <div class="addline">
      <input class="input" name="emoji" value="📌" style="flex:0 0 64px;text-align:center">
      <input class="input" name="name" placeholder="Neue Kategorie, z.B. Familie" required>
    </div>
    <button class="btn primary full">＋ Kategorie anlegen</button>
    <div class="section-title">Deine Kategorien · mit ▲▼ sortieren</div>
    ${cats.length ? `<div class="list">${cats.map((c, i) => `
      <div class="item"><div class="main"><div class="t">${esc(c.emoji)} ${esc(c.name)}</div></div>
      <button type="button" class="move-btn" data-act="moveTodoCat" data-id="${esc(c.id)}" data-val="-1" ${i === 0 ? "disabled" : ""} aria-label="nach oben">▲</button>
      <button type="button" class="move-btn" data-act="moveTodoCat" data-id="${esc(c.id)}" data-val="1" ${i === cats.length - 1 ? "disabled" : ""} aria-label="nach unten">▼</button>
      <button type="button" class="del" data-act="deleteTodoCat" data-id="${esc(c.id)}" aria-label="${esc(c.name)} löschen">✕</button></div>`).join("")}</div>`
      : `<p class="note">Keine Kategorien.</p>`}
    ${hidden.length ? `<button type="button" class="btn full small" style="margin-top:10px" data-act="restoreTodoCats">Gelöschte Standard-Kategorien zurückholen</button>` : ""}
    <p class="note">To-dos einer gelöschten Kategorie bleiben erhalten und stehen dann unter „Ohne Kategorie“.</p>
  `, {
    onSubmit(d) {
      const id = store.add("todoCats", { name: d.name.trim(), emoji: d.emoji.trim() || "📌" });
      todoDraft.cat = id; render(); toast("Kategorie angelegt ✓");
    }
  });
}

// Startseite: Kasten mit den nächsten Terminen
function eventsBox() {
  const list = upcoming().slice(0, 4);
  const when = d => d === 0 ? "Heute" : d === 1 ? "Morgen" : `in ${d} Tagen`;
  const badge = (date, big) => { const d = parseDate(date);
    return `<span class="evb-date${big ? " big" : ""}"><b>${d.getDate()}</b><i>${d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "")}</i></span>`; };
  const title = x => `${esc(x.emoji)} ${esc(x.title)}${x.years > 0 ? ` · ${x.years} Jahr${x.years > 1 ? "e" : ""}` : ""}`;
  // Solange das Datum noch im Geschenk steckt, weist Annas Kasten auf das Tsokos Event hin
  const offen = isAnna() && !store.get("events", TSOKOS) ? `<span class="evb-row"><span class="evb-date"><b>🎁</b></span><b>Tsokos Event</b><i>Geschenk öffnen</i></span>` : "";
  if (!list.length) return `<a class="evb" href="#/freizeit/termine"><span class="evb-head">Termine</span>${offen || `<span class="evb-empty">Noch nichts geplant. Tippe hier, um euren ersten Termin einzutragen.</span>`}</a>`;
  const [first, ...rest] = list;
  return `<a class="evb" href="#/freizeit/termine">
    <span class="evb-head">Termine</span>
    ${offen}
    <span class="evb-first ${first.days === 0 ? "today" : ""}">${badge(first.date, true)}<span class="evb-main"><b>${title(first)}</b>
      <span>${when(first.days)}${first.days > 1 ? `, am ${parseDate(first.date).toLocaleDateString("de-DE", { weekday: "long" })}` : ""}</span></span></span>
    ${rest.map(x => `<span class="evb-row">${badge(x.date)}<b>${title(x)}</b><i>${x.days === 1 ? "Morgen" : `${x.days} Tage`}</i></span>`).join("")}
  </a>`;
}
function nextCountdown() {
  const ev = store.list("events").map(e => ({ title: e.title, emoji: e.emoji, date: nextOccurrence(e), href: "#/freizeit/termine" }));
  const tr = store.list("trips").filter(t => t.from).map(t => ({ title: t.title, emoji: t.emoji || "✈️", date: t.from, href: `#/freizeit/reise/${t.id}` }));
  const all = [...ev, ...tr, ...studiumUpcoming()].map(x => ({ ...x, days: daysUntil(x.date) })).filter(x => x.days >= 0).sort((a, b) => a.days - b.days);
  return all[0];
}


// ============================================================
//  KATZEN: Gesundheit, Vorrat, Katzen-Aufgaben aus der Wohnung
// ============================================================
const PFLEGE_PRESETS = [["💉", "Impfung", 12], ["🪱", "Wurmkur", 3], ["🐜", "Flohmittel", 1], ["🩺", "Tierarzt-Check", 12], ["✂️", "Krallen schneiden", 1]];
const VORRAT_PRESETS = [["🥫", "Nassfutter", 14], ["🥣", "Trockenfutter", 30], ["🪣", "Katzenstreu", 21], ["🍬", "Leckerlis", 30]];
const PFLEGE_EVERY = [[0, "einmalig"], [1, "jeden Monat"], [3, "alle 3 Monate"], [6, "alle 6 Monate"], [12, "jedes Jahr"]];
const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const addMonths = (s, n) => { const d = parseDate(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const catChores = () => chores().filter(c => c.emoji === "🐈" || /katz|trinkbrunnen|futter|streu/i.test(c.name));
const vorratLeft = v => v.days - (daysUntil(today()) - daysUntil(v.since)) ; // Tage, die der Vorrat noch reicht
function pflegeDue() { return store.list("katzenpflege").filter(p => daysUntil(p.next) <= 7); }
// Ampel im Katzen-Bereich: rot = überfällig oder leer, gelb = in den nächsten 7 Tagen oder fast leer, sonst grün
const kzPflege = p => { const d = daysUntil(p.next); return d <= 0 ? "rot" : d <= 7 ? "gelb" : "gruen"; };
const kzVorrat = v => { const l = vorratLeft(v); return l <= 0 ? "rot" : l <= 3 ? "gelb" : "gruen"; };
const KZ_STUFEN = { gruen: ["Gut", "Alles im grünen Bereich"], gelb: ["Bald", "Bald ist etwas zu tun"], rot: ["Dringend", "Jetzt dringend"] };
function katzenSub() {
  const due = pflegeDue().length, low = store.list("katzenvorrat").filter(v => vorratLeft(v) <= 3).length;
  if (due) return `${due} × Pflege bald fällig`;
  if (low) return `${low} × Vorrat fast leer`;
  return "Pflege & Vorrat";
}
// Vorrat fast leer → einmal automatisch auf die Einkaufsliste
function vorratToShop() {
  store.list("katzenvorrat").forEach(v => {
    if (vorratLeft(v) <= 3 && v.shopFor !== v.since) {
      store.add("shopping", { text: v.name, key: `katze|${v.name}`, cat: "sonst", from: "Katzen-Vorrat", done: false });
      store.update("katzenvorrat", v.id, { shopFor: v.since });
    }
  });
}
function viewKatzen() {
  seedChores();
  vorratToShop();
  const pflege = store.list("katzenpflege").sort((a, b) => a.next.localeCompare(b.next));
  const vorrat = store.list("katzenvorrat", "createdAt", false);
  const cc = catChores();
  const when = d => d < 0 ? `seit ${-d} Tag${d === -1 ? "" : "en"} fällig` : d === 0 ? "heute fällig" : d === 1 ? "morgen" : `in ${d} Tagen`;
  const punkte = [
    ...pflege.map(p => ({ stufe: kzPflege(p), text: `${p.emoji} ${p.name}: ${when(daysUntil(p.next))}` })),
    ...vorrat.map(v => ({ stufe: kzVorrat(v), text: `${v.emoji} ${v.name}: ${vorratLeft(v) <= 0 ? "leer" : `noch ${vorratLeft(v)} Tag${vorratLeft(v) === 1 ? "" : "e"}`}` }))
  ].filter(x => x.stufe !== "gruen").sort((a, b) => (a.stufe === "rot" ? 0 : 1) - (b.stufe === "rot" ? 0 : 1));
  const stufe = punkte.length ? punkte[0].stufe : "gruen";
  return `
    ${header("Katzen")}
    <div class="hero kz-hero kz-${stufe}">
      ${realCats(46, theme() === "pinnwand" ? "#1F2A44" : "#170A26", "kz-cats")}
      <div class="kz-status">${KZ_STUFEN[stufe][1]}</div>
      ${punkte.length ? `<div class="small">${punkte.slice(0, 3).map(x => esc(x.text)).join("<br>")}${punkte.length > 3 ? `<br>und ${punkte.length - 3} weitere` : ""}</div>` : ""}
      <div class="kz-ampel" role="img" aria-label="Status: ${KZ_STUFEN[stufe][0]}">${["gruen", "gelb", "rot"].map(k => `<span class="kz-${k} ${k === stufe ? "an" : ""}"><i></i>${KZ_STUFEN[k][0]}</span>`).join("")}</div>
    </div>

    <div class="section-title">Gesundheit & Pflege <button type="button" data-act="addPflege">＋ Neu</button></div>
    ${pflege.length ? `<div class="list">${pflege.map(p => { const d = daysUntil(p.next);
      return `<div class="item kz-zeile kz-${kzPflege(p)}">
        <button class="check" data-act="donePflege" data-id="${p.id}" aria-label="${esc(p.name)} erledigt"></button>
        <div class="main" data-act="editPflege" data-id="${p.id}"><div class="t">${esc(p.emoji)} ${esc(p.name)}</div>
          <div class="s">${esc(p.who || "Alle vier")} · ${fmtDate(p.next, { day: "numeric", month: "short", year: "numeric" })} · ${when(d)}</div></div>
        <span class="r mini">${p.every ? PFLEGE_EVERY.find(x => x[0] === p.every)?.[1] || "" : ""}</span></div>`; }).join("")}</div>`
      : `<div class="card kz-empty"><p class="note" style="padding:0;margin:0 0 10px">Noch keine Termine. Schnell anlegen:</p>
        <div class="seg">${PFLEGE_PRESETS.map(([e, n, m]) => `<button type="button" data-act="addPflege" data-val="${esc(n)}" data-emoji="${e}" data-every="${m}">${e} ${n}</button>`).join("")}</div></div>`}

    <div class="section-title">Vorrat <button type="button" data-act="addVorrat">＋ Neu</button></div>
    ${vorrat.length ? `<div class="list">${vorrat.map(v => { const left = Math.max(0, vorratLeft(v)), pct = Math.max(0, Math.min(100, left / v.days * 100));
      return `<div class="item kz-vorrat kz-zeile kz-${kzVorrat(v)}">
        <div class="main" data-act="editVorrat" data-id="${v.id}"><div class="t">${esc(v.emoji)} ${esc(v.name)}</div>
          <div class="kz-bar"><i style="width:${pct}%"></i></div>
          <div class="s">${left ? `reicht noch etwa ${left} Tag${left === 1 ? "" : "e"}` : "leer"}${left <= 3 ? " · steht auf der Einkaufsliste" : ""}</div></div>
        <button class="btn small" data-act="refillVorrat" data-id="${v.id}">Aufgefüllt</button></div>`; }).join("")}</div>`
      : `<div class="card kz-empty"><p class="note" style="padding:0;margin:0 0 10px">Trag ein, wie lange eine Packung reicht. Wird es knapp, landet sie automatisch auf der Einkaufsliste.</p>
        <div class="seg">${VORRAT_PRESETS.map(([e, n, d]) => `<button type="button" data-act="addVorrat" data-val="${esc(n)}" data-emoji="${e}" data-days="${d}">${e} ${n}</button>`).join("")}</div></div>`}

    ${cc.length ? `<div class="section-title">Aus dem Wohnungsplan</div><div class="list">${cc.map(c => { const d = choreDone(c), who = whoLabel(c.assignee);
      return `<div class="item ${d ? "done" : ""}"><button class="check ${d ? "on" : ""}" data-act="toggleChore" data-id="${c.id}">${d ? "✓" : ""}</button>
        <a class="main" href="#/wohnung"><div class="t">${esc(c.emoji)} ${esc(c.name)}</div><div class="s">${d ? `erledigt von ${esc(nameOf(d.by))}` : c.freq === "monthly" ? "diesen Monat" : "diese Woche"}${who ? ` · ${esc(who)}` : ""}</div></a></div>`; }).join("")}</div>` : ""}
    <p class="note">Tippe auf einen Eintrag, um ihn zu ändern oder zu löschen. Wiederkehrende Pflege rückt nach dem Abhaken automatisch auf den nächsten Termin.</p>`;
}
function pflegeSheet(p) {
  const isNew = !p || !p.id;
  p = { emoji: "💉", name: "", who: "", every: 12, next: today(), ...(p || {}) };
  const whoOpts = ["Alle vier", ...OUR_CATS.map(c => c.name)];
  openSheet(isNew ? "Neuer Pflege-Termin" : `${esc(p.emoji)} ${esc(p.name)}`, `
    <div class="addline"><input class="input" name="emoji" value="${esc(p.emoji)}" style="flex:0 0 64px;text-align:center"><input class="input" name="name" value="${esc(p.name)}" placeholder="z.B. Impfung" required></div>
    <label class="field"><span>Für wen?</span><select class="input" name="who">${whoOpts.map(o => `<option ${o === (p.who || "Alle vier") ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>
    <div class="row2">
      <label class="field"><span>Nächster Termin</span><input class="input" type="date" name="next" value="${esc(p.next)}" required></label>
      <label class="field"><span>Wiederholen</span><select class="input" name="every">${PFLEGE_EVERY.map(([m, l]) => `<option value="${m}" ${m === Number(p.every) ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    <button class="btn primary full">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full small" style="margin-top:8px" data-act="deletePflege" data-id="${p.id}">Löschen</button>`}
  `, { onSubmit(d) {
      const obj = { emoji: d.emoji.trim() || "🐾", name: d.name.trim(), who: d.who === "Alle vier" ? "" : d.who, every: Number(d.every), next: d.next };
      if (isNew) store.add("katzenpflege", obj); else store.update("katzenpflege", p.id, obj);
      toast("Gespeichert 🐾");
  } });
}
function vorratSheet(v) {
  const isNew = !v || !v.id;
  v = { emoji: "🥫", name: "", days: 14, since: today(), ...(v || {}) };
  openSheet(isNew ? "Neuer Vorrat" : `${esc(v.emoji)} ${esc(v.name)}`, `
    <div class="addline"><input class="input" name="emoji" value="${esc(v.emoji)}" style="flex:0 0 64px;text-align:center"><input class="input" name="name" value="${esc(v.name)}" placeholder="z.B. Nassfutter" required></div>
    <div class="row2">
      <label class="field"><span>Reicht etwa (Tage)</span><input class="input" type="number" inputmode="numeric" min="1" name="days" value="${esc(v.days)}" required></label>
      <label class="field"><span>Zuletzt aufgefüllt</span><input class="input" type="date" name="since" value="${esc(v.since)}" required></label>
    </div>
    <button class="btn primary full">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full small" style="margin-top:8px" data-act="deleteVorrat" data-id="${v.id}">Löschen</button>`}
  `, { onSubmit(d) {
      const obj = { emoji: d.emoji.trim() || "📦", name: d.name.trim(), days: Math.max(1, parseInt(d.days, 10) || 14), since: d.since };
      if (isNew) store.add("katzenvorrat", obj); else store.update("katzenvorrat", v.id, obj);
      toast("Gespeichert 🐾");
  } });
}

// ============================================================
//  WOHNUNG (Wochenplan)
// ============================================================
const DEFAULT_CHORES = [
  ["🛁", "Badezimmer", "weekly"], ["🍳", "Küche", "weekly"], ["🛋️", "Wohnzimmer", "weekly"],
  ["🛏️", "Schlafzimmer", "weekly"], ["🚪", "Flur", "weekly"], ["💻", "Büro", "weekly"], ["🛒", "Wocheneinkauf", "weekly"], ["🚰", "Trinkbrunnen Wasserwechsel", "weekly"],
  ["🐈", "Katzenklo tauschen", "monthly"], ["💧", "Trinkbrunnen reinigen", "monthly"]
];
let choreFilter = "all";
const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const periodKey = c => c.freq === "monthly" ? monthKey() : weekInfo().key;
const choreDone = c => store.get("choreDone", `${c.id}_${periodKey(c)}`);
const chores = () => store.list("chores", "createdAt", false);
const whoLabel = w => w === "both" ? "Beide" : w ? nameOf(w) : null;
const mine = c => c.assignee === me() || c.assignee === "both";

// In der Cloud erst anlegen/aufräumen, wenn alle Listen geladen sind (sonst entstehen Doppelte)
const dataReady = () => store.mode !== "cloud" || store.allLoaded;
// Doppelte Einträge (gleicher Name) zusammenführen: der "echte" bleibt, die Kopie geht
function cleanDuplicates() {
  if (!dataReady()) return;
  const groups = (list, key) => { const m = new Map(); list.forEach(x => { const k = key(x); if (!k) return; m.set(k, [...(m.get(k) || []), x]); }); return [...m.values()].filter(g => g.length > 1); };
  // Wohnungsaufgaben: behalten, was schon abgehakt wurde bzw. jemandem zugewiesen ist
  const done = store.list("choreDone");
  groups(chores(), c => `${(c.name || "").trim().toLowerCase()}|${c.freq}`).forEach(g => {
    const score = c => done.filter(d => d.chore === c.id).length * 10 + (c.assignee ? 5 : 0) - (c.createdAt || 0) / 1e13;
    const [keep, ...drop] = g.sort((a, b) => score(b) - score(a));
    drop.forEach(c => {
      done.filter(d => d.chore === c.id).forEach(d => {
        if (!store.get("choreDone", `${keep.id}_${d.period}`)) store.add("choreDone", { ...d, chore: keep.id }, `${keep.id}_${d.period}`);
        store.remove("choreDone", d.id);
      });
      if (!keep.assignee && c.assignee) store.update("chores", keep.id, { assignee: c.assignee });
      store.remove("chores", c.id);
    });
  });
  // Glücksrad-Themen
  groups(themes(), t => (t.name || "").trim().toLowerCase()).forEach(g => {
    const score = t => (t.title ? 2 : 0) + (t.greeting ? 2 : 0) + (t.dishes || []).length * .1 - (t.createdAt || 0) / 1e13;
    const [, ...drop] = g.sort((a, b) => score(b) - score(a));
    drop.forEach(t => store.remove("themes", t.id));
  });
  // Sportpläne (z.B. Annas Push/Pull/Beine): der mit eingetragenen Gewichten bleibt
  groups(store.list("sportplans"), p => `${p.person}|${(p.name || "").trim().toLowerCase()}`).forEach(g => {
    const score = p => (p.exercises || []).filter(e => e.weight != null).length * 2 + (p.exercises || []).length * .1 - (p.createdAt || 0) / 1e13;
    const [, ...drop] = g.sort((a, b) => score(b) - score(a));
    drop.forEach(p => store.remove("sportplans", p.id));
  });
  // Lernkategorien: Themen der Kopie wandern in die behaltene Kategorie
  groups(store.list("lernkategorien"), c => `${c.person}|${(c.name || "").trim().toLowerCase()}`).forEach(g => {
    const n = c => store.list("lernthemen").filter(x => x.cat === c.id).length;
    const [keep, ...drop] = g.sort((a, b) => n(b) - n(a) || (a.createdAt || 0) - (b.createdAt || 0));
    drop.forEach(c => { store.list("lernthemen").filter(x => x.cat === c.id).forEach(x => store.update("lernthemen", x.id, { cat: keep.id })); store.remove("lernkategorien", c.id); });
  });
  // Einkaufsliste: automatisch angelegte Einträge nur einmal
  groups(store.list("shopping").filter(i => i.auto), i => `${i.auto}|${i.key || i.text}`).forEach(g => {
    const [, ...drop] = g.sort((a, b) => (b.done ? 1 : 0) - (a.done ? 1 : 0) || (a.createdAt || 0) - (b.createdAt || 0));
    drop.forEach(i => store.remove("shopping", i.id));
  });
  // Rezepte: das im Essensplan verwendete bleibt, Verweise werden umgebogen
  const meals = store.list("meals");
  const used = id => meals.some(m => Object.values(m.days || {}).some(d => d.recipeId === id));
  groups(store.list("recipes"), r => (r.title || "").trim().toLowerCase()).forEach(g => {
    const score = r => (used(r.id) ? 10 : 0) + ((r.stepList || []).length ? 2 : 0) - (r.createdAt || 0) / 1e13;
    const [keep, ...drop] = g.sort((a, b) => score(b) - score(a));
    drop.forEach(r => {
      meals.forEach(m => {
        const days = m.days || {};
        if (Object.values(days).some(d => d.recipeId === r.id))
          store.update("meals", m.id, { days: Object.fromEntries(Object.entries(days).map(([k, d]) => [k, d.recipeId === r.id ? { ...d, recipeId: keep.id } : d])) });
      });
      store.remove("recipes", r.id);
    });
  });
}
function seedChores() {
  if (!dataReady()) return;
  // später ergänzte Standardaufgaben auch in bestehende Pläne übernehmen
  if (settings().choresSeeded && !settings().choresV2) {
    if (!chores().some(c => c.name === "Trinkbrunnen Wasserwechsel"))
      store.add("chores", { emoji: "🚰", name: "Trinkbrunnen Wasserwechsel", freq: "weekly", assignee: null, createdAt: Date.now() });
    store.update("settings", "main", { choresV2: true });
    return;
  }
  if (settings().choresSeeded || chores().length) return;
  DEFAULT_CHORES.forEach(([emoji, name, freq], i) => store.add("chores", { emoji, name, freq, assignee: null, createdAt: Date.now() + i }));
  store.update("settings", "main", { choresSeeded: true, choresV2: true });
}
function choreSummary() {
  const list = chores();
  if (!list.length) return "";
  const open = list.filter(c => !choreDone(c));
  const myOpen = open.filter(mine).length;
  return `<a class="card" href="#/wohnung"><div class="e">🏡</div><div><b>${open.length ? `${open.length} Aufgabe${open.length > 1 ? "n" : ""} offen` : "Wohnung erledigt ✨"}</b><span>${open.length ? `davon ${myOpen} für dich` : "Wochenplan"}</span></div></a>`;
}

// ============================================================
//  VERTRÄGE (Miete, Gas, Strom, Boni, Zählerstände)
// ============================================================
const wohnTabs = active => tabs("#/wohnung", [["plan", "🧹 Wochenplan"], ["vertraege", "📄 Verträge"]], active);
const alleVertraege = () => Object.fromEntries(Object.keys(ART).map(k => [k, store.get("vertraege", k)]));
const zahl = (n, stellen = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: stellen });
const datumLang = s => fmtDate(s, { day: "2-digit", month: "2-digit", year: "numeric" });
const feldWert = v => v || v === 0 ? String(v).replace(".", ",") : "";
// „8.000“ heißt achttausend, nicht acht
const parseMenge = w => parseNum(/^\s*\d{1,3}(\.\d{3})+(,\d*)?\s*$/.test(w) ? w.replace(/\./g, "") : w);
const staendeVon = art => store.list("zaehler", "date").filter(z => z.art === art);

function monatsKosten() {
  const v = alleVertraege();
  const posten = Object.keys(ART).map(k => ({ art: k, betrag: monatlich(k, v[k]) }));
  return { posten, summe: posten.reduce((s, p) => s + p.betrag, 0) };
}

// Das Haus: jedes Stockwerk ist ein Vertrag (Höhe nach Betrag), die Schnittlinie teilt alles durch 2
function kostenHaus() {
  const { posten, summe } = monatsKosten(), n = names();
  const etagen = posten.filter(p => p.betrag).reverse(); // Miete liegt unten
  return `<div class="vh" role="img" aria-label="${summe ? `Fixkosten: ${euro(summe / 2)} pro Person im Monat` : "Noch keine Fixkosten"}">
      <div class="vh-dach"></div>
      <div class="vh-haus">${etagen.length ? etagen.map(p => `<div class="vh-etage v-${p.art}" style="height:${Math.round(40 + 130 * p.betrag / summe)}px">
        <span>${ART[p.art].emoji} ${p.art === "miete" ? "Miete" : ART[p.art].name}</span><b>${euro(p.betrag / 2)}</b></div>`).join("")
    : `<div class="vh-etage vh-leer">Tragt unten eure Verträge ein</div>`}</div>
    </div>
    ${summe ? `<div class="vh-haelften">${["a", "b"].map(p => `<div><span>${esc(n[p])} zahlt</span><b>${euro(summe / 2)}</b></div>`).join("")}</div>
    <p class="vh-summe">im Monat, zusammen ${euro(summe)}</p>` : ""}`;
}

function laufzeit(v) {
  if (!v.beginn || !v.ende || v.ende <= v.beginn) return "";
  const dauer = daysUntil(v.ende) - daysUntil(v.beginn), rest = daysUntil(v.ende);
  const anteil = Math.min(100, Math.max(0, (1 - rest / dauer) * 100));
  return `<div class="vk-lauf"><div class="vk-balken"><i style="width:${anteil}%"></i></div>
    <div><span>${datumLang(v.beginn)}</span><span>${rest < 0 ? "abgelaufen" : daysUntil(v.beginn) > 0 ? "startet noch" : `noch ${rest} Tage`}</span><span>${datumLang(v.ende)}</span></div></div>`;
}

function vertragKarte(art, v) {
  const kopf = `<div class="vk-kopf"><span class="vk-icon">${ART[art].emoji}</span>
    <div class="vk-name"><h2>${ART[art].name}</h2><span>${v ? esc([v.anbieter, v.tarif].filter(Boolean).join(", ")) : "Noch nicht eingetragen"}</span></div>
    <button class="btn small" data-act="editVertrag" data-val="${art}">${v ? "Ändern" : "Eintragen"}</button></div>`;
  const fakt = (t, w) => w ? `<div><dt>${t}</dt><dd>${w}</dd></div>` : "";
  let inhalt = "";
  if (v) {
    const betrag = monatlich(art, v);
    const fakten = art === "miete"
      ? `${fakt("Kaltmiete", v.kalt && euro(v.kalt))}${fakt("Nebenkosten", v.neben && euro(v.neben))}${fakt("Sonstiges", v.sonst && euro(v.sonst))}${fakt("Kaution", v.kaution && euro(v.kaution))}${fakt("Mietbeginn", v.beginn && datumLang(v.beginn))}`
      : `${fakt("Arbeitspreis", v.arbeitspreis && `${zahl(v.arbeitspreis, 3)} ct/kWh`)}${fakt("Grundpreis", v.grundpreis && `${euro(v.grundpreis)}/Monat`)}${fakt("Geplant im Jahr", v.jahresverbrauch && `${zahl(v.jahresverbrauch)} kWh`)}${fakt("Zählernummer", esc(v.zaehlernr))}${v.ende && v.beginn ? "" : `${fakt("Lieferbeginn", v.beginn && datumLang(v.beginn))}${fakt("Läuft bis", v.ende && datumLang(v.ende))}`}`;
    inhalt = `${betrag ? `<p class="vk-betrag"><b>${euro(betrag)}</b> ${art === "miete" ? "warm" : "Abschlag"} im Monat</p>` : ""}
      ${fakten ? `<dl class="vk-fakten">${fakten}</dl>` : ""}${art === "miete" ? "" : laufzeit(v)}${v.notiz ? `<p class="note">${esc(v.notiz)}</p>` : ""}`;
  }
  return `<section class="card vk v-${art}">${kopf}${inhalt}
    ${art === "miete" ? "" : `<div class="vk-knoepfe"><a class="btn" href="#/wohnung/${art}">Zählerstände</a>
    <button class="btn" data-act="addBonus" data-val="${art}">+ Bonus</button></div>`}</section>`;
}

function bonusPunkt(b) {
  const faellig = !b.erhalten && b.date && b.date <= today();
  return `<li class="v-${b.art} ${b.erhalten ? "da" : ""}">
    <button class="vb-punkt" data-act="toggleBonus" data-val="${b.art}" data-id="${b.id}" aria-pressed="${!!b.erhalten}" aria-label="${esc(b.name)} auf dem Urlaubskonto">${b.erhalten ? "✓" : ART[b.art].emoji}</button>
    <div class="vb-text" data-act="editBonus" data-val="${b.art}" data-id="${b.id}">
      <span>${ART[b.art].name}, ${b.date ? datumLang(b.date) : "Datum offen"}${b.erhalten ? ", ist drauf" : faellig ? ", schon da?" : ""}</span>
      <div>${esc(b.name).replace(" (", "<br>(")}</div></div>
    <b>${euro(b.amount)}</b></li>`;
}

function viewVertraege() {
  const v = alleVertraege(), boni = boniListe(v);
  const summe = list => list.reduce((s, b) => s + b.amount, 0);
  const alle = summe(boni), da = summe(boni.filter(b => b.erhalten));
  return `
    ${header("Wohnung")}
    ${wohnTabs("vertraege")}
    ${kostenHaus()}
    ${["miete", "gas", "strom"].map(art => vertragKarte(art, v[art])).join("")}
    <div class="section-title">🏝️ Boni fürs Urlaubskonto</div>
    ${boni.length ? `<div class="vb-kasse">
        <div class="vb-stand"><b>${euro(da)}</b><span>von ${euro(alle)} auf dem Konto</span></div>
        <div class="vb-balken"><i style="width:${alle ? da / alle * 100 : 0}%"></i></div></div>
      <ol class="vb-zeit">${boni.map(bonusPunkt).join("")}</ol>
      <p class="note">Tippt auf den Punkt, sobald der Bonus auf dem Urlaubskonto liegt.</p>`
      : empty("🎁", "Noch kein Bonus eingetragen. Das geht oben bei Gas und Strom.")}
    <button class="btn full" style="margin-top:18px" data-act="vertragCode">Vertrag per Einfügecode eintragen</button>`;
}

// Vertragsdaten kommen per eingefügtem Text, damit sie nicht im (öffentlichen) Programmcode stehen
function codeSheet() {
  openSheet("Einfügecode", `
    <label class="field"><span>Code hier einfügen</span><textarea class="input" name="code" rows="6" required></textarea></label>
    <button class="btn primary full" style="background:var(--wohnung)">Übernehmen</button>`, {
    onSubmit(d) {
      const neu = vertragAusCode(d.code);
      if (!neu) { toast("Das ist kein gültiger Einfügecode"); return false; }
      const { art, ...obj } = neu;
      if (store.get("vertraege", art)) store.update("vertraege", art, obj); else store.add("vertraege", obj, art);
      toast(`${ART[art].name} eingetragen ✓`);
    }
  });
}

function viewEnergie(art) {
  const v = store.get("vertraege", art), staende = staendeVon(art), e = ART[art].einheit;
  const { abschnitte, gesamt } = verbrauch(art, v, staende);
  const kwhText = kwh => art === "gas" ? ` · ${zahl(kwh)} kWh` : "";
  return `
    ${header(`${ART[art].emoji} ${ART[art].name}`, "#/wohnung/vertraege")}
    ${gesamt ? `<div class="card"><h2>Hochrechnung aufs Jahr</h2>
      <b style="font-size:26px">${zahl(gesamt.jahrKwh)} kWh</b>
      ${gesamt.kosten != null ? `<div>ca. ${euro(gesamt.kosten)} im Jahr</div>` : `<div class="note" style="margin:0;padding:0">Für die Kosten den Arbeitspreis beim Vertrag eintragen.</div>`}
      ${gesamt.differenz != null ? `<div><b>${gesamt.differenz >= 0 ? `Voraussichtlich ${euro(gesamt.differenz)} Guthaben` : `Voraussichtlich ${euro(-gesamt.differenz)} Nachzahlung`}</b></div>` : ""}
      ${v?.jahresverbrauch ? `<div class="note" style="margin:6px 0 0;padding:0">Geplant: ${zahl(v.jahresverbrauch)} kWh, ihr liegt ${zahl(Math.abs(gesamt.jahrKwh / v.jahresverbrauch - 1) * 100)} % ${gesamt.jahrKwh > v.jahresverbrauch ? "darüber" : "darunter"}.</div>` : ""}
      <p class="note" style="margin-bottom:0">Aus ${gesamt.tage} Tagen gerechnet (${zahl(gesamt.menge, 1)} ${e}).${art === "gas" ? " Im Winter liegt die Schätzung zu hoch, im Sommer zu niedrig." : ""}</p></div>` : ""}
    <div class="section-title">Zählerstände<button data-act="addStand" data-val="${art}">+ Eintragen</button></div>
    ${staende.length ? `<div class="list">${staende.map(z => {
      const a = abschnitte.find(x => x.bis === z.date);
      return `<div class="item"><div class="main"><div class="t">${zahl(z.wert, 2)} ${e}</div>
        <div class="s">${datumLang(z.date)}${a ? ` · +${zahl(a.menge, 1)} ${e} in ${a.tage} Tagen${kwhText(a.kwh)} · ${zahl(a.proTag, 2)} ${e}/Tag` : ""}</div></div>
        <button class="who unset" data-act="deleteStand" data-id="${z.id}" aria-label="Löschen">✕</button></div>`;
    }).join("")}</div>` : empty("🔢", "Noch kein Zählerstand. Ab zwei Ständen wird der Verbrauch berechnet.")}`;
}

function vertragSheet(art) {
  const v = store.get("vertraege", art) || {};
  const text = (name, label, ph = "") => `<label class="field"><span>${label}</span><input class="input" name="${name}" value="${esc(v[name] || "")}" placeholder="${ph}"></label>`;
  const num = (name, label, ph = "") => `<label class="field"><span>${label}</span><input class="input" name="${name}" inputmode="decimal" value="${feldWert(v[name])}" placeholder="${ph}"></label>`;
  const datum = (name, label) => `<label class="field"><span>${label}</span><input class="input" type="date" name="${name}" value="${esc(v[name] || "")}"></label>`;
  const felder = art === "miete"
    ? `${text("anbieter", "Vermieter")}<div class="row2">${num("kalt", "Kaltmiete (€)")}${num("neben", "Nebenkosten (€)")}</div>
       <div class="row2">${num("sonst", "Sonstiges (€/Monat)", "Stellplatz …")}${num("kaution", "Kaution (€)")}</div>${datum("beginn", "Mietbeginn")}`
    : `${text("anbieter", "Anbieter")}${text("tarif", "Tarif")}
       <div class="row2">${num("abschlag", "Abschlag (€/Monat)")}${num("grundpreis", "Grundpreis (€/Monat)")}</div>
       <div class="row2">${num("arbeitspreis", "Arbeitspreis (ct/kWh)")}${num("jahresverbrauch", "Geplant (kWh/Jahr)")}</div>
       <div class="row2">${datum("beginn", "Lieferbeginn")}${datum("ende", "Läuft bis")}</div>${text("zaehlernr", "Zählernummer")}
       ${art === "gas" ? `<div class="row2">${num("zustandszahl", "Zustandszahl", feldWert(GAS_ZUSTANDSZAHL))}${num("brennwert", "Brennwert (kWh/m³)", feldWert(GAS_BRENNWERT))}</div>
       <p class="note" style="margin-top:-6px">Beides steht auf der Gasrechnung. Leer = üblicher Durchschnitt.</p>` : ""}`;
  openSheet(`${ART[art].emoji} ${ART[art].name}`, `${felder}${text("notiz", "Notiz", "Kündigungsfrist …")}
    <button class="btn primary full" style="background:var(--wohnung)">Speichern</button>`, {
    onSubmit(d) {
      const zahlen = ["kalt", "neben", "sonst", "kaution", "abschlag", "grundpreis", "arbeitspreis", "zustandszahl", "brennwert", "jahresverbrauch"];
      const obj = Object.fromEntries(Object.entries(d).map(([k, w]) => [k, zahlen.includes(k) ? parseMenge(w) : w.trim()]));
      if (store.get("vertraege", art)) store.update("vertraege", art, obj); else store.add("vertraege", obj, art);
      toast("Gespeichert ✓");
    }
  });
}

function bonusSheet(art, id) {
  const alt = (store.get("vertraege", art)?.boni || []).find(b => b.id === id);
  const b = alt || { name: `Bonus ${ART[art].name}`, amount: "", date: "" };
  openSheet(alt ? "Bonus ändern" : "Neuer Bonus", `
    <label class="field"><span>Bezeichnung</span><input class="input" name="name" value="${esc(b.name)}" placeholder="z.B. Sofortbonus" required></label>
    <div class="row2">
      <label class="field"><span>Betrag (€)</span><input class="input" name="amount" inputmode="decimal" value="${feldWert(b.amount)}" required></label>
      <label class="field"><span>Auszahlung am</span><input class="input" type="date" name="date" value="${esc(b.date)}"></label>
    </div>
    <button class="btn primary full" style="background:var(--wohnung)">Speichern</button>
    ${alt ? `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteBonus" data-val="${art}" data-id="${id}">Löschen</button>` : ""}`, {
    onSubmit(d) {
      const amount = parseNum(d.amount);
      if (amount <= 0) { toast("Bitte einen Betrag eingeben"); return false; }
      const neu = { id: alt?.id || newId(), name: d.name.trim(), amount, date: d.date, erhalten: !!alt?.erhalten };
      const v = store.get("vertraege", art), boni = v?.boni || [];
      const liste = alt ? boni.map(x => x.id === id ? neu : x) : [...boni, neu];
      if (v) store.update("vertraege", art, { boni: liste }); else store.add("vertraege", { boni: liste }, art);
      toast("Gespeichert ✓");
    }
  });
}

function standSheet(art) {
  openSheet(`${ART[art].emoji} Zählerstand ${ART[art].name}`, `
    <div class="row2">
      <label class="field"><span>Stand (${ART[art].einheit})</span><input class="input" name="wert" inputmode="decimal" required></label>
      <label class="field"><span>Abgelesen am</span><input class="input" type="date" name="date" value="${today()}"></label>
    </div>
    <button class="btn primary full" style="background:var(--wohnung)">Speichern</button>`, {
    onSubmit(d) {
      const wert = parseMenge(d.wert), date = d.date || today();
      if (!/\d/.test(d.wert) || wert < 0) { toast("Bitte den Zählerstand eingeben"); return false; }
      if (!standPasst(staendeVon(art), date, wert)) { toast("Passt nicht zu den anderen Ständen, bitte prüfen"); return false; }
      store.add("zaehler", { art, date, wert }, `${art}_${date}`);
      toast("Gespeichert ✓");
    }
  });
}

function viewWohnung() {
  seedChores();
  cleanDuplicates();
  const wk = weekInfo();
  const all = chores();
  const list = choreFilter === "mine" ? all.filter(mine) : all;
  const doneCount = all.filter(choreDone).length;
  const weekly = list.filter(c => c.freq !== "monthly"), monthly = list.filter(c => c.freq === "monthly");
  const monthName = new Date().toLocaleDateString("de-DE", { month: "long" });
  const n = names();
  const count = p => all.filter(c => c.assignee === p).length;
  const row = c => {
    const d = choreDone(c);
    const who = whoLabel(c.assignee);
    return `<div class="item ${d ? "done" : ""}">
      <button class="check ${d ? "on" : ""}" data-act="toggleChore" data-id="${c.id}">${d ? "✓" : ""}</button>
      <div class="main" data-act="toggleChore" data-id="${c.id}"><div class="t">${esc(c.emoji)} ${esc(c.name)}</div>
        <div class="s">${d ? `erledigt von ${esc(nameOf(d.by))}` : c.freq === "monthly" ? `am 1. ${monthName} fällig` : "diese Woche"}</div></div>
      <button class="who ${who ? "" : "unset"}" data-act="assignChore" data-id="${c.id}">${who ? esc(who) : "Wer?"}</button>
    </div>`;
  };
  const unassigned = all.filter(c => !c.assignee).length;
  return `
    ${header("Wohnung")}
    ${wohnTabs("plan")}
    <div class="hero" style="background:var(--wohnung)">
      <div class="label">Wochenplan KW ${wk.week}</div>
      ${all.length ? `<div class="big">${doneCount} / ${all.length} erledigt</div>
      <div class="progress" style="background:rgba(255,255,255,.25)"><div style="width:${(doneCount / all.length) * 100}%;background:#fff"></div></div>
      <div class="small">${esc(n.a)}: ${count("a")} Aufgabe${count("a") === 1 ? "" : "n"} · ${esc(n.b)}: ${count("b")} · Beide: ${count("both")}</div>`
      : `<div class="big">Noch keine Aufgaben</div><div class="small">Tippe unten rechts auf ＋, um eure erste Aufgabe anzulegen.</div>`}
    </div>
    ${unassigned ? `<p class="note warn">Bei ${unassigned} Aufgabe${unassigned > 1 ? "n" : ""} steht noch nicht fest, wer sie übernimmt. Tippe rechts auf „Wer?“.</p>` : ""}
    <div class="seg" style="margin-bottom:6px">
      <button data-act="choreFilter" data-val="all" class="${choreFilter === "all" ? "on" : ""}">Alle</button>
      <button data-act="choreFilter" data-val="mine" class="${choreFilter === "mine" ? "on" : ""}">Nur meine</button>
    </div>
    <div class="section-title">Jede Woche</div>
    ${weekly.length ? `<div class="list">${weekly.map(row).join("")}</div>` : empty("🧹", "Keine wöchentlichen Aufgaben.")}
    <div class="section-title">Jeden Monat (am 1.)</div>
    ${monthly.length ? `<div class="list">${monthly.map(row).join("")}</div>` : empty("🗓️", "Keine monatlichen Aufgaben.")}
    <p class="note">Jeden Montag werden die Wochenaufgaben wieder frei, die Monatsaufgaben am 1. des Monats. Zum Ändern oder Löschen einfach auf den Namen rechts tippen.</p>
    ${fab("addChore", "wohnung")}`;
}

function choreSheet(c) {
  const isNew = !c;
  c = c || { emoji: "🧽", name: "", freq: "weekly", assignee: me() };
  const n = names();
  openSheet(isNew ? "Neue Aufgabe" : `${esc(c.emoji)} ${esc(c.name)}`, `
    ${isNew ? "" : `<p class="note" style="margin-top:-8px">Wer übernimmt diese Aufgabe? Das gilt dauerhaft, bis ihr es ändert.</p>`}
    <div class="field"><span>Wer übernimmt sie?</span>${seg("assignee", [["a", esc(n.a)], ["b", esc(n.b)], ["both", "Beide"]], c.assignee || "")}</div>
    <div class="addline">
      <input class="input" name="emoji" value="${esc(c.emoji)}" style="flex:0 0 64px;text-align:center">
      <input class="input" name="name" value="${esc(c.name)}" placeholder="Aufgabe" required>
    </div>
    <div class="field"><span>Wie oft?</span>${seg("freq", [["weekly", "Jede Woche"], ["monthly", "Jeden Monat (am 1.)"]], c.freq)}</div>
    <button class="btn primary full" style="background:var(--wohnung)">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full danger" style="margin-top:8px" data-act="deleteChore" data-id="${c.id}">Aufgabe löschen</button>`}
  `, {
    onSubmit(d) {
      if (!d.assignee) { toast("Bitte auswählen, wer sie übernimmt"); return false; }
      const obj = { emoji: d.emoji.trim() || "🧽", name: d.name.trim(), freq: d.freq, assignee: d.assignee };
      if (isNew) store.add("chores", obj); else store.update("chores", c.id, obj);
      toast("Gespeichert ✓");
    }
  });
}


// ============================================================
//  Persönliche To-do-Übersicht (Startseite)
// ============================================================
let todoPerson = null;
let todoShowAll = false;
let todoFilter = "";
let todoHomeAll = false;
let todoCompose = false;                    // Zusatzfelder (Kategorie, Datum) sichtbar?
let todoDraft = { cat: "", due: "" };
const TODO_CATS = [["uni", "🎓", "Uni"], ["schule", "🏫", "Schule"], ["arbeit", "💼", "Arbeit"], ["privat", "🏠", "Privat"],
  ["erledigungen", "📬", "Erledigungen"], ["gesundheit", "❤️", "Gesundheit"]];
function todoCats() {
  const hidden = settings().hiddenTodoCats || [];
  const list = [...TODO_CATS.filter(([id]) => !hidden.includes(id)).map(([id, emoji, name]) => ({ id, emoji, name })),
    ...store.list("todoCats", "createdAt", false)];
  const order = settings().todoCatOrder || [];
  const pos = c => { const i = order.indexOf(c.id); return i < 0 ? 1000 + list.indexOf(c) : i; };
  return list.sort((x, y) => pos(x) - pos(y));
}
const catOf = id => todoCats().find(c => c.id === id);
// Fälligkeit als antippbares Feld: zeigt „heute“, „morgen“, „seit 2 Tagen“ oder das Datum; Tippen öffnet die Datumsauswahl.
function dueText(due) {
  const d = daysUntil(due);
  if (d < 0) return d === -1 ? "seit gestern" : `seit ${-d} Tagen`;
  if (d === 0) return "heute";
  if (d === 1) return "morgen";
  if (d < 7) return fmtDate(due, { weekday: "short", day: "numeric", month: "numeric" });
  return fmtDate(due);
}
function dueChip(t) {
  if (!t.due) return "";
  const d = daysUntil(t.due);
  if (d === 0) return ""; // steht schon unter „Heute“
  const cls = d < 0 ? "late" : d <= 1 ? "soon" : "";
  return `<label class="due-chip ${cls}" title="Fällig am">${esc(dueText(t.due))}<input type="date" data-due="${t.id}" value="${esc(t.due)}" aria-label="Fälligkeitsdatum"></label>`;
}
// Jede Kategorie hat eine feste Farbe (eigene Kategorien bekommen eine aus der Reihe)
const CAT_COLORS = ["#4f8cff", "#ff9f43", "#17b897", "#e05fc0", "#9b7bff", "#e0a800", "#f0605d", "#22a7c4"];
const DEFAULT_CAT_COLOR = { uni: 0, schule: 1, arbeit: 2, privat: 3 };
function catColor(id) {
  if (!catOf(id)) return "var(--muted)";
  const i = DEFAULT_CAT_COLOR[id] ?? 4 + [...String(id)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return CAT_COLORS[i % CAT_COLORS.length];
}
const catDot = id => `<i class="td-dot" style="background:${catColor(id)}"></i>`;
// Kategorie für ein neues To-do: gewählt > Filter > zuletzt benutzt > erste
function newTodoCat() {
  const found = [todoDraft.cat, todoFilter, safeLS.get("zuhause-todo-kat"), "privat"].find(id => id && catOf(id));
  return found || todoCats()[0]?.id || "";
}

function todoRow(t, p) {
  const c = catOf(t.cat);
  const late = t.due && daysUntil(t.due) < 0;
  const from = t.by && t.by !== p ? `<span class="td-from">von ${esc(nameOf(t.by))}</span>` : "";
  return `<div class="td-swipe" data-id="${t.id}">
    <span class="td-behind" aria-hidden="true">Löschen</span>
    <div class="td-row ${late ? "late" : ""}">
      <button type="button" class="check" data-act="doneTodo" data-id="${t.id}" aria-label="${esc(t.text)} erledigt"></button>
      <button type="button" class="td-main" data-act="editTodo" data-id="${t.id}">
        <span class="td-text">${catDot(t.cat)}<span class="sr-only">${c ? esc(c.name) : "Ohne Kategorie"}: </span>${esc(t.text)}</span>${from}
      </button>
      ${dueChip(t)}
    </div>
  </div>`;
}

function todoGroups(todos, p) {
  const groups = [["Überfällig", "late"], ["Heute", ""], ["Diese Woche", ""], ["Später", ""], ["Ohne Datum", ""]].map(([name, cls]) => ({ name, cls, list: [] }));
  todos.forEach(t => {
    const d = t.due ? daysUntil(t.due) : null;
    groups[d === null ? 4 : d < 0 ? 0 : d === 0 ? 1 : d < 7 ? 2 : 3].list.push(t);
  });
  // Überfälliges und Heutiges immer zeigen, der Rest wird bei vielen Einträgen eingeklappt
  const LIMIT = 8;
  let room = todoShowAll ? Infinity : Math.max(0, LIMIT - groups[0].list.length - groups[1].list.length);
  let hidden = 0;
  const onlyUndated = groups.slice(0, 4).every(g => !g.list.length);
  const html = groups.map((g, i) => {
    let list = g.list;
    if (i > 1) { list = list.slice(0, room); room -= list.length; hidden += g.list.length - list.length; }
    if (!list.length) return "";
    return `${onlyUndated ? "" : `<h3 class="td-group ${g.cls}">${g.name}</h3>`}<div class="td-list">${list.map(t => todoRow(t, p)).join("")}</div>`;
  }).join("");
  const more = hidden ? `${hidden} weitere anzeigen` : todoShowAll && todos.length > LIMIT ? "Weniger anzeigen" : "";
  return html + (more ? `<button type="button" class="btn small full td-more" data-act="todoShowAll">${more}</button>` : "");
}

// Wohnung, Schulden und Glücksrad: gehören allen, darum getrennt von den eigenen To-dos
function todoHousehold(p) {
  const rows = [];
  if (isSunday() && !store.get("weeks", nextWeekInfo().key))
    rows.push(`<a class="td-home-row" href="#/essen/rad"><span class="check">🎡</span><span class="td-home-text">Glücksrad für nächste Woche drehen</span><small>Essen</small></a>`);
  const bal = balance();
  const owes = bal > 0.005 ? "b" : bal < -0.005 ? "a" : null;
  if (owes === p) rows.push(`<a class="td-home-row" href="#/geld"><span class="check">€</span><span class="td-home-text">${euro(Math.abs(bal))} an ${esc(nameOf(other(p)))} zurückzahlen</span><small>Geld</small></a>`);
  chores().filter(c => (c.assignee === p || c.assignee === "both") && !choreDone(c)).forEach(c =>
    rows.push(`<div class="td-home-row"><button type="button" class="check" data-act="toggleChore" data-id="${c.id}" aria-label="${esc(c.name)} erledigt"></button><a class="td-home-text" href="#/wohnung">${esc(c.emoji)} ${esc(c.name)}</a><small>${c.freq === "monthly" ? "Monat" : "Woche"}${c.assignee === "both" ? ", zusammen" : ""}</small></div>`));
  if (!rows.length) return "";
  const LIMIT = 3;
  return `<div class="td-home">
    <h3 class="td-group">Im Haushalt</h3>
    ${(todoHomeAll ? rows : rows.slice(0, LIMIT)).join("")}
    ${rows.length > LIMIT ? `<button type="button" class="td-home-more" data-act="todoHomeAll">${todoHomeAll ? "Weniger anzeigen" : `${rows.length - LIMIT} weitere anzeigen`}</button>` : ""}
  </div>`;
}

function todoOverview() {
  const p = todoPerson || me();
  const isMe = p === me();
  const n = names();
  const cats = todoCats();
  if (todoFilter && !cats.some(c => c.id === todoFilter)) todoFilter = "";
  const byDue = (x, y) => (x.due || "9999") < (y.due || "9999") ? -1 : (x.due || "9999") > (y.due || "9999") ? 1 : 0;
  const all = store.list("todos", "createdAt", false).filter(t => t.person === p && !t.done);
  const todos = all.filter(t => !todoFilter || t.cat === todoFilter).sort(byDue);
  const count = id => all.filter(t => t.cat === id).length;
  const cat = newTodoCat();
  const short = k => { const a = String(n.a || ""), b = String(n.b || ""); return (k === "a" ? a : b).slice(0, a[0] === b[0] ? 2 : 1); };
  const chip = (id, label, num) => `<button type="button" data-act="todoFilter" data-val="${esc(id)}" class="${todoFilter === id ? "on" : ""}" aria-pressed="${todoFilter === id}">${label}${num ? ` <b>${num}</b>` : ""}</button>`;
  return `
    <div class="todo-card">
      <div class="todo-head">
        <h2>${isMe ? "Meine To-dos" : `To-dos von ${esc(nameOf(p))}`}${all.length ? ` <span class="td-count">· ${all.length}</span>` : ""}</h2>
        <div class="td-who">
          ${["a", "b"].map(k => `<button type="button" data-act="todoPerson" data-val="${k}" class="${p === k ? "on" : ""}" aria-label="To-dos von ${esc(nameOf(k))}" aria-pressed="${p === k}">${esc(short(k))}</button>`).join("")}
        </div>
      </div>
      <form id="todo-form" data-person="${p}" class="${todoCompose ? "open" : ""}">
        <div class="addline">
          <input class="input" id="todo-input" name="text" placeholder="${isMe ? "Neues To-do…" : `To-do für ${esc(nameOf(p))}…`}" enterkeyhint="done" autocomplete="off">
          <button class="btn primary" aria-label="Hinzufügen">＋</button>
        </div>
        <div class="td-extra">
          <label class="td-pill">${catDot(cat)}<select name="cat" aria-label="Kategorie">${cats.map(c => `<option value="${esc(c.id)}" ${c.id === cat ? "selected" : ""}>${esc(c.emoji)} ${esc(c.name)}</option>`).join("")}</select></label>
          <label class="td-pill due-pick ${todoDraft.due ? "set" : ""}"><span>${todoDraft.due ? esc(dueText(todoDraft.due)) : "📅 Datum"}</span><input type="date" name="due" value="${esc(todoDraft.due)}" aria-label="Fällig am (optional)"></label>
        </div>
      </form>
      <div class="td-cats">
        ${chip("", "Alles", all.length)}
        ${cats.map(c => chip(c.id, `${catDot(c.id)}${esc(c.emoji)} ${esc(c.name)}`, count(c.id))).join("")}
        <button type="button" class="add-cat" data-act="addTodoCat">✎ Kategorien</button>
      </div>
      ${todos.length ? todoGroups(todos, p)
      : `<div class="empty" style="padding:14px">${todoFilter && all.length ? `Nichts in ${esc(catOf(todoFilter).name)}. Oben eintippen, um etwas anzulegen.` : "Nichts zu tun 🎉"}</div>`}
      ${todoHousehold(p)}
    </div>`;
}

// Löschen und Erledigen lassen sich rückgängig machen
function removeTodo(id, msg) {
  const t = store.get("todos", id);
  if (!t) return;
  const copy = { ...t };
  store.remove("todos", id);
  toast(msg, () => store.add("todos", copy, id));
}

function todoSheet(id) {
  const t = store.get("todos", id);
  if (!t) return;
  openSheet("To-do bearbeiten", `
    <label class="field"><span>Was ist zu tun?</span><textarea class="input" name="text" required>${esc(t.text)}</textarea></label>
    <div class="row2">
      <label class="field"><span>Kategorie</span><select class="input" name="cat">
        ${catOf(t.cat) ? "" : `<option value="${esc(t.cat || "")}" selected>Ohne Kategorie</option>`}
        ${todoCats().map(c => `<option value="${esc(c.id)}" ${c.id === t.cat ? "selected" : ""}>${esc(c.emoji)} ${esc(c.name)}</option>`).join("")}
      </select></label>
      <label class="field"><span>Fällig am</span><input class="input" type="date" name="due" value="${esc(t.due || "")}"></label>
    </div>
    <div class="field"><span>Für wen</span>${seg("person", [["a", esc(names().a)], ["b", esc(names().b)]], t.person)}</div>
    <button class="btn primary full">Speichern</button>
    <div class="row2" style="margin-top:10px">
      <button type="button" class="btn" data-act="clearSheetDate">Datum entfernen</button>
      <button type="button" class="btn danger" data-act="deleteTodo" data-id="${t.id}">To-do löschen</button>
    </div>`, {
      onSubmit(d) {
        const text = d.text.trim();
        if (!text) return false;
        store.update("todos", id, { text, cat: d.cat, person: d.person, due: d.due || null });
      }
    });
}

// Wischen nach links löscht ein To-do
let todoSwipe = null, todoSwiped = false;
document.addEventListener("pointerdown", e => {
  todoSwiped = false;
  const row = e.target.closest?.(".td-row");
  todoSwipe = row && e.isPrimary ? { row, x: e.clientX, y: e.clientY, dx: 0, on: false } : null;
});
document.addEventListener("pointermove", e => {
  const s = todoSwipe;
  if (!s) return;
  const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (!s.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { todoSwipe = null; return; }
    if (dx > -12) return;
    s.on = true;
    s.row.parentElement.classList.add("swiping");
  }
  s.dx = Math.min(0, dx);
  s.row.style.transform = `translateX(${s.dx}px)`;
});
function endSwipe(cancelled) {
  const s = todoSwipe;
  todoSwipe = null;
  if (!s || !s.on) return;
  todoSwiped = true;
  if (!cancelled && s.dx < -Math.min(110, s.row.offsetWidth * 0.35)) removeTodo(s.row.parentElement.dataset.id, "Gelöscht");
  else { s.row.style.transform = ""; setTimeout(() => s.row.parentElement?.classList.remove("swiping"), 200); }
}
document.addEventListener("pointerup", () => endSwipe(false));
document.addEventListener("pointercancel", () => endSwipe(true));
// der Klick direkt nach dem Wischen soll nichts öffnen oder abhaken
document.addEventListener("click", e => {
  if (todoSwiped && e.target.closest(".td-swipe")) { e.preventDefault(); e.stopPropagation(); }
  todoSwiped = false;
}, true);

// Eingabefeld angetippt: Kategorie und Datum einblenden; Tippen daneben klappt sie wieder ein
document.addEventListener("focusin", e => {
  if (e.target.id !== "todo-input") return;
  todoCompose = true;
  e.target.form.classList.add("open");
});
document.addEventListener("click", e => {
  const form = document.getElementById("todo-form");
  if (!todoCompose || !form || e.target.closest("#todo-form") || $("#todo-input").value.trim() || todoDraft.due) return;
  todoCompose = false;
  form.classList.remove("open");
});

// ============================================================
//  Einstellungen
// ============================================================
function settingsSheet() {
  const s = settings(), n = names();
  const invite = store.household ? `${location.origin}${location.pathname}?haushalt=${store.household}` : "";
  openSheet("Einstellungen", `
    <label class="field"><span>Dein Name</span><input class="input" name="nameA" value="${esc(s.nameA || "")}"></label>
    <label class="field"><span>Name deiner Freundin</span><input class="input" name="nameB" value="${esc(s.nameB || "")}"></label>
    <div class="field"><span>Wer benutzt dieses Handy?</span>${seg("me", [["a", esc(n.a)], ["b", esc(n.b)]], me())}</div>
    <button class="btn primary full">Speichern</button>

    <div class="section-title">Design</div>
    <div class="design-pick">${DESIGNS.map(([k, label, sub]) => `<button type="button" class="design-opt dp-${k} ${theme() === k ? "on" : ""}" data-act="setDesign" data-val="${k}" aria-pressed="${theme() === k}">
      <span class="dp-mini" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="dp-name">${label}</span><span class="dp-sub">${sub}</span></button>`).join("")}</div>
    <p class="note" style="padding:0 2px">Gilt nur für dieses Handy.</p>

    <div class="section-title">Synchronisation</div>
    <div class="card">
      ${syncPill()}
      ${backupLine()}
      ${store.mode === "local" ? `<p class="note" style="padding:0">Die Daten liegen nur auf diesem Handy. Für den Sync mit dem zweiten Handy einmal Firebase einrichten (siehe Anleitung).</p>` : `
        <p class="note" style="padding:0">Haushalts-Code: <b style="color:var(--text)">${esc(store.household || "")}</b></p>
        <button type="button" class="btn full" data-act="shareInvite" data-val="${esc(invite)}">📨 Einladungslink teilen</button>`}
    </div>

    <div class="section-title">Backup</div>
    <div class="row2">
      <button type="button" class="btn" data-act="exportData">⬇️ Sichern</button>
      <button type="button" class="btn" data-act="importData">⬆️ Laden</button>
    </div>
    <input type="file" id="import-file" accept="application/json,.json,text/plain" hidden>
  `, {
    onSubmit(d) {
      store.add("settings", { ...settings(), nameA: d.nameA.trim() || n.a, nameB: d.nameB.trim() || n.b }, "main");
      safeLS.set("zuhause-ich", d.me);
      toast("Gespeichert ✓");
    }
  });
}

// ============================================================
//  Aktionen (Klicks)
// ============================================================
const actions = {
  closeSheet() { closeSheet(); },
  openSettings: settingsSheet,
  openGift,
  feuerwerk() { feuerwerk(); },
  setDesign(ds) {
    safeLS.set("zuhause-design", ds.val);
    document.querySelectorAll(".design-opt").forEach(b => { const on = b.dataset.val === ds.val; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    render();
  },
  // Haushalt
  async newHousehold() {
    await store.setHousehold(store.createHouseholdCode());
    // Was bisher nur auf diesem Handy lag, wandert in den neuen Haushalt
    const local = store.localBackup();
    if (local) { store.importJSON(local); safeLS.set("zuhause-ich", "a"); toast("Deine bisherigen Daten wurden übernommen ✓"); }
    render();
  },
  async joinHousehold() {
    const code = $("#hh-code").value.trim();
    if (code.length < 6) return toast("Bitte gültigen Code eingeben");
    safeLS.set("zuhause-ich", "b");
    await store.setHousehold(code); render();
  },
  shareInvite(ds) {
    if (navigator.share) navigator.share({ title: "Unser Zuhause", text: "Tritt unserem Haushalt bei 💕", url: ds.val }).catch(() => { });
    else navigator.clipboard?.writeText(ds.val).then(() => toast("Link kopiert ✓"));
  },
  exportData() {
    const blob = new Blob([store.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `zuhause-backup-${today()}.json`;
    a.click();
  },
  importData() {
    const input = $("#import-file");
    input.onchange = async () => {
      const f = input.files[0];
      if (!f) return;
      try {
        store.importJSON(await f.text());
        if (!safeLS.get("zuhause-ich")) safeLS.set("zuhause-ich", "a");
        toast("Backup geladen ✓"); closeSheet(); render();
      }
      catch { toast("Datei konnte nicht gelesen werden"); }
    };
    input.click();
  },
  // Geld
  addExpense: () => expenseSheet(),
  editExpense: ds => expenseSheet(store.get("expenses", ds.id)),
  deleteExpense(ds) { ask("Ausgabe löschen?", "Löschen", () => { store.remove("expenses", ds.id); toast("Gelöscht"); }); },
  settleUp() {
    const bal = balance();
    const debtor = bal > 0 ? "b" : "a";
    ask(`${esc(nameOf(debtor))} zahlt ${euro(Math.abs(bal))} an ${esc(nameOf(other(debtor)))}?`, "Ja, ausgleichen", () => {
      store.add("expenses", { title: "Ausgleich", amount: Math.round(Math.abs(bal) * 100) / 100, paidBy: debtor, split: "other", kind: "settle", date: today() });
      toast("Ausgeglichen 🤝");
    });
  },
  // Essen
  spin,
  editThemes: themesSheet,
  deleteTheme(ds) { store.remove("themes", ds.id); themesSheet.refresh && themesSheet.refresh(); },
  editTheme: ds => themeEditSheet(store.get("themes", ds.id)),
  toggleTheme(ds) { const t = store.get("themes", ds.id); store.update("themes", t.id, { active: t.active === false }); },
  themePreset(ds) { themes().forEach(t => store.update("themes", t.id, { active: ds.val === "all" || (t.group || "A") === ds.val })); },
  toggleSkip() { store.update("settings", "main", { wheelSkip: !wheelSkip() }); },
  wheelTarget(ds) { wheelTargetChoice = ds.val; render(); },
  spinAgain,
  pickTheme,
  wheelSound() { safeLS.set("zuhause-radton", wheelSoundOn() ? "aus" : "an"); render(); },
  undoWeek() {
    const last = store.list("weeks", "key").filter(w => w.counted !== false)[0];
    if (last) ask(`„${esc(last.theme)}“ (KW ${esc(last.key.split("-W")[1])}) löschen?`, "Löschen", () => store.remove("weeks", last.id));
  },
  resetHistory() {
    ask("Neue Runde starten? Alle Themen kommen wieder aufs Rad.", "Neue Runde", () =>
      store.list("weeks").forEach(w => store.update("weeks", w.id, { counted: false })));
  },
  toggleShop(ds) { const i = store.get("shopping", ds.id); store.update("shopping", ds.id, { done: !i.done }); },
  deleteShop: ds => store.remove("shopping", ds.id),
  clearShop() { store.list("shopping").filter(i => i.done).forEach(i => store.remove("shopping", i.id)); },
  recipeFilter(ds) { recipeFilter = ds.val; render(); },
  recipeView(ds) { recipeView = ds.val; render(); },
  bookSort(ds) { bookSort = ds.val; render(); },
  openBook: ds => bookSheet(ds.val),
  bookRecipe(ds) { closeSheet(); location.hash = `#/essen/rezept/${ds.id}`; },
  rateDish(ds) {
    const id = `${ds.key}__${me()}`, old = store.get("bewertungen", id), v = Number(ds.val);
    const val = old && old[ds.cat] === v ? 0 : v; // gleichen Stern nochmal antippen = zurücknehmen
    if (old) store.update("bewertungen", id, { [ds.cat]: val, dish: ds.dish });
    else store.add("bewertungen", { key: ds.key, dish: ds.dish, person: me(), [ds.cat]: val }, id);
    bookSheet(ds.key);
  },
  addRecipe: () => recipeSheet(),
  editRecipe: ds => recipeSheet(store.get("recipes", ds.id)),
  deleteRecipe(ds) { ask("Rezept löschen?", "Löschen", () => { store.remove("recipes", ds.id); location.hash = "#/essen/rezepte"; }); },
  recipeToShop(ds) {
    const r = store.get("recipes", ds.id);
    const list = r.shop?.length ? r.shop.map(fmtShop) : flatIngredients(r);
    list.forEach((text, i) => store.add("shopping", { text, done: false, from: r.title, cat: r.shop?.[i]?.[3] || "sonst" }));
    toast(`${list.length} Zutaten hinzugefügt 🛒`);
  },
  // Sport
  sportPerson(ds) { sportPerson = ds.val; render(); },
  planAuf(ds, el) { // nur umschalten statt neu zeichnen, damit das Aufklappen gleitet
    const auf = !planOffen.has(ds.val);
    planOffen[auf ? "add" : "delete"](ds.val);
    el.setAttribute("aria-expanded", auf);
    el.closest(".pl").classList.toggle("auf", auf);
  },
  napfTap() { napfVisit(); },
  catTap(ds, el) {
    const btn = el || document.querySelector(`.cat-btn[data-val="${ds.val}"]`);
    if (!btn) return;
    btn.classList.remove("show"); void btn.offsetWidth; btn.classList.add("show");
    clearTimeout(btn._t); btn._t = setTimeout(() => btn.classList.remove("show"), 1800);
    setTimeout(() => catWalk(+ds.val), 600);
  },
  addWorkout: () => workoutSheet(),
  addWorkoutFor(ds) {
    const p = sportPerson || me();
    const last = store.list("workouts", "date").filter(w => w.person === p && w.machine === ds.val).sort((x, y) => (y.date || "").localeCompare(x.date || ""))[0];
    workoutSheet({ machine: ds.val, person: p, weight: last?.weight, sets: last?.sets, reps: last?.reps });
  },
  machineHistory: ds => machineHistory(ds.val),
  addPlan: () => planSheet(),
  editPlan: ds => planSheet(store.get("sportplans", ds.id)),
  deletePlan(ds) { ask("Plan löschen?", "Löschen", () => store.remove("sportplans", ds.id)); },
  addPlanEx: ds => planExSheet(ds.id),
  editPlanEx: ds => planExSheet(ds.id, ds.val),
  deletePlanEx(ds) {
    const plan = store.get("sportplans", ds.id);
    store.update("sportplans", ds.id, { exercises: plan.exercises.filter(x => x.id !== ds.val) }); closeSheet();
  },
  deleteWorkout(ds) { ask("Eintrag löschen?", "Löschen", () => store.remove("workouts", ds.id)); },
  // Freizeit
  addTrip: () => tripSheet(),
  editTrip: ds => tripSheet(store.get("trips", ds.id)),
  deleteTrip(ds) { ask("Reise löschen?", "Löschen", () => { store.remove("trips", ds.id); location.hash = "#/freizeit/urlaub"; }); },
  addCost: ds => costSheet(ds.id),
  editCost: ds => costSheet(ds.id, (store.get("trips", ds.id).costs || []).find(c => c.id === ds.val)),
  addItin: ds => itinSheet(ds.id, null, ds.day),
  editItin: ds => itinSheet(ds.id, (store.get("trips", ds.id).itin || []).find(x => x.id === ds.val)),
  deleteItin(ds) {
    const t = store.get("trips", ds.id);
    store.update("trips", t.id, { itin: (t.itin || []).filter(x => x.id !== ds.val) });
  },
  deleteCost(ds) {
    const t = store.get("trips", ds.id);
    store.update("trips", t.id, { costs: (t.costs || []).filter(c => c.id !== ds.val) });
    closeSheet();
  },
  suggestPack(ds) {
    const t = store.get("trips", ds.id), have = new Set((t.packing || []).map(p => `${packWho(p)}|${p.cat || ""}|${p.text}`));
    const add = PACK_SUGGESTION.flatMap(([cat, scope, list]) => (scope === "shared" ? ["both"] : ["a", "b"])
      .flatMap(who => list.map(text => ({ id: newId(), text, cat, who, done: false })))).filter(p => !have.has(`${p.who}|${p.cat}|${p.text}`));
    store.update("trips", t.id, { packing: [...(t.packing || []), ...add] });
    toast(add.length ? `${add.length} Punkte eingefügt ✓` : "Alles schon drin ✓");
  },
  packQty(ds) {
    const t = store.get("trips", ds.id);
    store.update("trips", t.id, { packing: t.packing.map(p => p.id === ds.val ? { ...p, qty: Math.min(99, Math.max(1, (p.qty || 1) + Number(ds.d))) } : p) });
  },
  togglePack(ds) {
    const t = store.get("trips", ds.id);
    store.update("trips", t.id, { packing: t.packing.map(p => p.id === ds.val ? { ...p, done: !p.done } : p) });
  },
  deletePack(ds) {
    const t = store.get("trips", ds.id);
    store.update("trips", t.id, { packing: t.packing.filter(p => p.id !== ds.val) });
  },
  ideaFilter(ds) { ideaFilter = ds.val; render(); },
  addIdea: ideaSheet,
  toggleIdea(ds) { const i = store.get("ideas", ds.id); store.update("ideas", ds.id, { done: !i.done }); },
  deleteIdea: ds => store.remove("ideas", ds.id),
  randomIdea() {
    const open = store.list("ideas").filter(i => !i.done && (!ideaFilter || i.cat === ideaFilter));
    const pick = open[Math.floor(Math.random() * open.length)];
    openSheet("Wie wär's mit…", `
      <div class="theme-result"><div class="e">${esc(pick.cat)}</div><div class="n">${esc(pick.text)}</div></div>
      <div class="row2"><button type="button" class="btn" data-act="randomIdea">🎲 Nochmal</button><button class="btn primary">Super!</button></div>`, { onSubmit() { } });
  },
  addEvent: () => eventSheet(),
  editEvent: ds => eventSheet(store.get("events", ds.id)),
  // Wochenplan
  planWeek(ds) { planWeek = ds.val; render(); },
  goPlanNext() { closeSheet(); planWeek = "next"; location.hash = "#/essen/woche"; },
  goPlanThis() { closeSheet(); planWeek = "this"; location.hash = "#/essen/woche"; },
  editMeal: ds => mealSheet(Number(ds.val)),
  homeMeal: ds => { planWeek = ds.week; mealSheet(Number(ds.val)); },
  pickDish(ds) { setMeal(planKey().key, mealSheet.day, ds.val); closeSheet(); },
  clearMeal(ds) { setMeal(planKey().key, Number(ds.val), ""); closeSheet(); },
  cookMode: ds => cookSheet(store.get("recipes", ds.id), 0),
  cookStep: ds => cookSheet(store.get("recipes", ds.id), Number(ds.val)),
  cookTimer(ds) {
    try { if (!cook.audio) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) cook.audio = new AC(); } cook.audio && cook.audio.resume(); } catch { }
    const secs = Number(ds.val);
    cook.timers.push({ label: ds.label, end: Date.now() + secs * 1000, rang: false });
    cookKeepAwake();
    if (!cook.tick) cook.tick = setInterval(cookUpdate, 1000);
    cookUpdate(); toast(`Timer läuft: ${mmss(secs)}`);
  },
  addPflege: ds => pflegeSheet(ds.val ? { name: ds.val, emoji: ds.emoji, every: Number(ds.every) } : null),
  editPflege: ds => pflegeSheet(store.get("katzenpflege", ds.id)),
  deletePflege(ds) { closeSheet(); ask("Termin löschen?", "Löschen", () => store.remove("katzenpflege", ds.id)); },
  donePflege(ds) {
    const p = store.get("katzenpflege", ds.id); if (!p) return;
    if (!p.every) { store.remove("katzenpflege", p.id); toast(`${p.name} erledigt ✓`); return; }
    let next = p.next; do { next = addMonths(next, p.every); } while (daysUntil(next) <= 0);
    store.update("katzenpflege", p.id, { next, last: today() });
    toast(`Erledigt ✓ Nächstes Mal: ${fmtDate(next, { day: "numeric", month: "long" })}`);
  },
  addVorrat: ds => vorratSheet(ds.val ? { name: ds.val, emoji: ds.emoji, days: Number(ds.days) } : null),
  editVorrat: ds => vorratSheet(store.get("katzenvorrat", ds.id)),
  deleteVorrat(ds) { closeSheet(); ask("Vorrat löschen?", "Löschen", () => store.remove("katzenvorrat", ds.id)); },
  refillVorrat(ds) {
    const v = store.get("katzenvorrat", ds.id); if (!v) return;
    store.update("katzenvorrat", v.id, { since: today() });
    store.list("shopping").filter(i => !i.done && i.key === `katze|${v.name}`).forEach(i => store.update("shopping", i.id, { done: true }));
    toast(`${v.name} aufgefüllt ✓`);
  },
  cookTimerStop(ds) { cook.timers.splice(Number(ds.val), 1); cookUpdate(); },
  printFlyer() { try { window.print(); } catch { toast("Drucken ist hier nicht möglich"); } },
  // To-dos
  todoPerson(ds) { todoPerson = ds.val; render(); },
  todoShowAll() { todoShowAll = !todoShowAll; render(); },
  todoHomeAll() { todoHomeAll = !todoHomeAll; render(); },
  todoFilter(ds) { todoFilter = ds.val; todoDraft.cat = ""; todoShowAll = false; render(); },
  editTodo: ds => todoSheet(ds.id),
  clearSheetDate() { const i = document.querySelector('#sheet-form input[name="due"]'); if (i) i.value = ""; },
  addTodoCat: () => todoCatSheet(),
  deleteTodoCat(ds) {
    if (TODO_CATS.some(([id]) => id === ds.id)) store.update("settings", "main", { hiddenTodoCats: [...(settings().hiddenTodoCats || []), ds.id] });
    else store.remove("todoCats", ds.id);
    if (todoDraft.cat === ds.id) todoDraft.cat = "";
    if (todoFilter === ds.id) todoFilter = "";
    toast("Kategorie gelöscht"); todoCatSheet();
  },
  moveTodoCat(ds) {
    const ids = todoCats().map(c => c.id), i = ids.indexOf(ds.id), j = i + Number(ds.val);
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    store.update("settings", "main", { todoCatOrder: ids });
    todoCatSheet();
  },
  restoreTodoCats() { store.update("settings", "main", { hiddenTodoCats: [] }); toast("Standard-Kategorien wieder da ✓"); todoCatSheet(); },
  doneTodo(ds) { removeTodo(ds.id, "Erledigt ✓"); if (navigator.vibrate) navigator.vibrate(20); },
  deleteTodo(ds) { closeSheet(); removeTodo(ds.id, "Gelöscht"); },
  // Verträge
  vertragCode: () => codeSheet(),
  editVertrag: ds => vertragSheet(ds.val),
  addBonus: ds => bonusSheet(ds.val),
  editBonus: ds => bonusSheet(ds.val, ds.id),
  toggleBonus(ds) {
    const v = store.get("vertraege", ds.val);
    store.update("vertraege", ds.val, { boni: v.boni.map(b => b.id === ds.id ? { ...b, erhalten: !b.erhalten } : b) });
  },
  deleteBonus(ds) {
    ask("Bonus löschen?", "Löschen", () => store.update("vertraege", ds.val, { boni: store.get("vertraege", ds.val).boni.filter(b => b.id !== ds.id) }));
  },
  addStand: ds => standSheet(ds.val),
  deleteStand(ds) { ask("Zählerstand löschen?", "Löschen", () => store.remove("zaehler", ds.id)); },
  // Wohnung
  choreFilter(ds) { choreFilter = ds.val; render(); },
  addChore: () => choreSheet(),
  assignChore: ds => choreSheet(store.get("chores", ds.id)),
  deleteChore(ds) { ask("Aufgabe löschen?", "Löschen", () => store.remove("chores", ds.id)); },
  toggleChore(ds) {
    const c = store.get("chores", ds.id);
    const key = `${c.id}_${periodKey(c)}`;
    if (store.get("choreDone", key)) store.remove("choreDone", key);
    else { store.add("choreDone", { chore: c.id, period: periodKey(c), by: me() }, key); if (navigator.vibrate) navigator.vibrate(20); }
  },
  deleteEvent(ds) { ask("Termin löschen?", "Löschen", () => store.remove("events", ds.id)); }
};

document.addEventListener("click", e => {
  // Auswahl-Knöpfe in Formularen
  const segBtn = e.target.closest("[data-seg] button:not([data-act])");
  if (segBtn) {
    const wrap = segBtn.parentElement;
    wrap.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === segBtn));
    wrap.previousElementSibling.value = segBtn.dataset.val;
    return;
  }
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el.dataset, el); }
});

// Fälligkeitsdatum eines bestehenden To-dos ändern oder entfernen (leeres Feld = kein Datum)
document.addEventListener("change", e => {
  const el = e.target;
  if (el instanceof HTMLInputElement && el.dataset.due) store.update("todos", el.dataset.due, { due: el.value || null });
  // Entwurf im Eingabefeld merken (bleibt beim Neuzeichnen erhalten)
  if (el.closest("#todo-form") && el.name === "due") {
    todoDraft.due = el.value;
    el.parentElement.classList.toggle("set", !!el.value);
    el.parentElement.querySelector("span").textContent = el.value ? dueText(el.value) : "📅 Datum";
  }
  if (el.closest("#todo-form") && el.name === "cat") {
    todoDraft.cat = el.value;
    el.parentElement.querySelector(".td-dot").style.background = catColor(el.value);
  }
});

document.addEventListener("submit", e => {
  const f = e.target;
  if (f.id === "setup-form") {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    store.add("settings", { nameA: d.nameA.trim(), nameB: d.nameB.trim() }, "main");
    safeLS.set("zuhause-ich", "a");
    ensureThemes();
    render();
  } else if (f.id === "shop-form") {
    e.preventDefault();
    const v = f.text.value.trim();
    f.text.value = "";
    if (v) store.add("shopping", { text: v, done: false });
    setTimeout(() => $("#shop-input")?.focus(), 0);
  } else if (f.id === "todo-form") {
    e.preventDefault();
    const v = f.text.value.trim(), due = f.due.value, cat = f.cat.value;
    if (!v) { $("#todo-input").focus(); return; }
    f.text.value = "";
    todoDraft = { cat: "", due: "" };
    safeLS.set("zuhause-todo-kat", cat);
    store.add("todos", { text: v, cat, person: f.dataset.person, by: me(), done: false, ...(due ? { due } : {}) });
    render();
    setTimeout(() => $("#todo-input")?.focus(), 0);
  } else if (f.classList.contains("lern-form")) {
    e.preventDefault();
    const v = f.text.value.trim(), cat = f.dataset.cat || "";
    f.text.value = "";
    if (v) store.add("lernthemen", { text: v, done: false, person: me(), cat });
    setTimeout(() => document.getElementById(`lern-input-${cat || "x"}`)?.focus(), 0);
  } else if (f.id === "pack-form") {
    e.preventDefault();
    const v = f.text.value.trim();
    f.text.value = "";
    const t = store.get("trips", f.dataset.id);
    const qty = Math.min(99, Math.max(1, parseInt(f.qty?.value, 10) || 1));
    if (f.qty) f.qty.value = "1";
    if (v && t) store.update("trips", t.id, { packing: [...(t.packing || []), { id: newId(), text: v, who: f.who?.value || "both", cat: f.cat?.value || "", qty, done: false }] });
    setTimeout(() => $("#pack-input")?.focus(), 0);
  }
});


// ============================================================
//  AUSBILDUNG (nur bei Anna): Lernliste, Wochenziel 4 Einheiten, 2-Stunden-Timer
// ============================================================
const LERN_ZIEL = 4, LERN_MS = 2 * 60 * 60 * 1000;
const lernTimer = () => { try { return JSON.parse(safeLS.get("zuhause-lerntimer") || "null") || { running: false, startedAt: 0, elapsed: 0 }; } catch { return { running: false, startedAt: 0, elapsed: 0 }; } };
const saveLernTimer = t => safeLS.set("zuhause-lerntimer", JSON.stringify(t));
const lernElapsed = (t = lernTimer()) => t.elapsed + (t.running ? Date.now() - t.startedAt : 0);
const lernWeek = () => { const k = weekInfo().key; return store.list("lerneinheiten").filter(s => s.person === me() && s.date && weekInfo(parseDate(s.date)).key === k); };
const fmtClock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };

// Feste NotSan-Kategorien (einmal pro Person anlegen, lose Themen einsortieren)
const LERN_START_CATS = [
  { key: "ap", emoji: "🫀", name: "Anatomie & Physiologie", words: ["anatom", "physiolog", "herz", "kreislauf", "atmung", "nerv", "zelle", "organ"] },
  { key: "nf", emoji: "🚑", name: "Notfallmedizin", words: ["notfall", "trauma", "schock", "reanim", "acs", "schlaganfall", "intox", "kinder"] },
  { key: "ph", emoji: "💊", name: "Pharmakologie", words: ["pharma", "medikament", "arznei", "wirkstoff"] },
  { key: "ro", emoji: "⚖️", name: "Recht & Organisation", words: ["recht", "gesetz", "organisation", "hygiene", "dokument"] },
  { key: "pa", emoji: "🧰", name: "Praxis & Algorithmen", words: ["algorithm", "praxis", "abcde", "zugang", "beatmung", "ekg"] }
];
function ensureLernCats() {
  const s = settings(), who = me(), seeded = s.lernSeeded || {};
  if (!s.nameA || seeded[who] || !dataReady()) return;
  let cats = store.list("lernkategorien").filter(c => c.person === who);
  if (!cats.length) {
    const t0 = Date.now();
    LERN_START_CATS.forEach((c, i) => store.add("lernkategorien", { name: c.name, emoji: c.emoji, person: who, createdAt: t0 + i }));
    cats = store.list("lernkategorien").filter(c => c.person === who);
  }
  store.list("lernthemen").filter(x => x.person === who && (!x.cat || !cats.some(c => c.id === x.cat))).forEach(x => {
    const txt = (x.text || "").toLowerCase();
    const def = LERN_START_CATS.find(c => c.words.some(w => txt.includes(w)));
    const cat = def && cats.find(c => c.name === def.name);
    if (cat) store.update("lernthemen", x.id, { cat: cat.id });
  });
  store.add("settings", { ...settings(), lernSeeded: { ...seeded, [who]: true } }, "main");
}
const lernExam = () => (settings().lernPruefung || {})[me()] || "";
// Wiederholen: 1 Woche und 1 Monat nach dem Abhaken
const LERN_REVIEWS = [{ days: 7, label: "vor 1 Woche" }, { days: 30, label: "vor 1 Monat" }];
const lernDueReviews = () => store.list("lernthemen").filter(x => x.person === me() && x.done && x.doneAt).map(x => {
  const n = (x.reviews || []).length, step = LERN_REVIEWS[n];
  return step && addDays(x.doneAt, step.days) <= today() ? { x, step } : null;
}).filter(Boolean);

function viewAusbildung() {
  const t = lernTimer(), el = lernElapsed(t), done = lernWeek(), count = done.length;
  const mine = store.list("lernthemen").filter(x => x.person === me());
  const cats = store.list("lernkategorien").filter(c => c.person === me()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const groups = [...cats.map(c => ({ c, items: mine.filter(x => x.cat === c.id) }))];
  const loose = mine.filter(x => !x.cat || !cats.some(c => c.id === x.cat));
  if (loose.length) groups.push({ c: { id: "", name: "Ohne Kategorie", emoji: "📌" }, items: loose });
  const cur = t.topicId ? store.get("lernthemen", t.topicId) : null;
  const curCat = cur ? cats.find(c => c.id === cur.cat) : null;
  const pct = Math.min(100, (el / LERN_MS) * 100);
  const state = t.running ? "running" : el > 0 ? "paused" : "idle";
  const sortItems = a => a.sort((x, y) => (x.done - y.done) || ((x.createdAt || 0) - (y.createdAt || 0)));
  const exam = lernExam(), examDays = exam ? Math.round((parseDate(exam) - parseDate(today())) / 864e5) : null;
  const allDone = mine.filter(x => x.done).length, due = lernDueReviews();
  return `
    ${header("Ausbildung")}
    <div class="hero lern-hero" style="background:var(--ausbildung)">
      ${exam && examDays >= 0 ? `<button class="lern-exam" data-act="lernExam"><span class="label">Bis zur Prüfung</span><span class="big">${examDays === 0 ? "Heute!" : `${examDays} Tag${examDays === 1 ? "" : "e"}`}</span></button>`
        : `<button class="lern-exam-add" data-act="lernExam">🗓️ ${exam ? "Prüfung vorbei? Neues Datum eintragen" : "Prüfungsdatum eintragen"}</button>`}
      <div class="lern-week"><div class="lern-dots">${Array.from({ length: Math.max(LERN_ZIEL, count) }, (_, i) => `<span class="${i < count ? "on" : ""}"></span>`).join("")}</div>
      <div class="small">${count >= LERN_ZIEL ? "Wochenziel geschafft 🎉" : `${count} von ${LERN_ZIEL} Einheiten diese Woche`}</div></div>
      ${mine.length ? `<div class="progress lern-total"><div style="width:${(allDone / mine.length) * 100}%"></div></div><div class="small">${allDone} von ${mine.length} Themen geschafft</div>` : ""}
    </div>
    ${due.length ? `<div class="card lern-review"><h2>🔁 Wiederholen</h2>${due.map(({ x, step }) => {
      const c = cats.find(k => k.id === x.cat);
      return `<div class="lern-rev-item"><div class="main"><b>${esc(x.text)}</b><span>${c ? `${esc(c.emoji)} ${esc(c.name)} · ` : ""}gelernt ${step.label}</span></div><button class="btn small" data-act="lernReviewed" data-id="${x.id}">✓ Wiederholt</button></div>`;
    }).join("")}<p class="note" style="padding:0">Kurz auffrischen (Zusammenfassung lesen, Fragen durchgehen), damit's hängen bleibt. Zählt nicht als 2-Stunden-Einheit.</p></div>` : ""}
    <div class="card lern-timer">
      <h2>Heute lernen</h2>
      <button class="lern-topic" data-act="lernChoose">${cur ? `<span class="lern-topic-cat">${esc(curCat ? `${curCat.emoji} ${curCat.name}` : "Ohne Kategorie")}</span><b>${esc(cur.text)}</b><span class="lern-topic-change">ändern</span>` : `<b>Thema wählen</b><span class="lern-topic-change">aus deinen Kategorien</span>`}</button>
      <div class="lern-clock" id="lern-clock">${fmtClock(LERN_MS - el)}</div>
      <div class="progress"><div id="lern-bar" style="width:${pct}%;background:var(--ausbildung)"></div></div>
      <p class="note" style="padding:0">${state === "running" ? "Läuft. Nach 2 Stunden zählt die Einheit und das Thema wird abgehakt." : state === "paused" ? "Pausiert." : "Eine Lerneinheit dauert 2 Stunden, ein Thema pro Einheit."}</p>
      <div class="row2">
        ${state === "running" ? `<button class="btn primary" data-act="lernPause">Pausieren</button>` : `<button class="btn primary" data-act="lernStart">${state === "paused" ? "Weiterlernen" : "Lernen starten"}</button>`}
        <button class="btn" data-act="lernReset" ${state === "idle" ? "disabled" : ""}>Zurücksetzen</button>
      </div>
    </div>
    <div class="section-title">Lernkategorien <button data-act="addLernCat">＋ Kategorie</button></div>
    ${groups.length ? groups.map(({ c, items }) => {
      const d = items.filter(x => x.done).length;
      return `<div class="card lern-cat">
        <div class="lern-cat-head"><b>${esc(c.emoji || "📚")} ${esc(c.name)}</b><span class="chip">${d} / ${items.length}</span>
          ${c.id ? `<button class="del" data-act="deleteLernCat" data-id="${c.id}" aria-label="Kategorie ${esc(c.name)} löschen">✕</button>` : ""}</div>
        ${items.length ? `<div class="progress lern-cat-bar"><div style="width:${(d / items.length) * 100}%"></div></div>` : ""}
        ${items.length ? `<div class="list">${sortItems(items).map(x => `
          <div class="item ${x.done ? "done" : ""}">
            <button class="check ${x.done ? "on" : ""}" data-act="toggleLern" data-id="${x.id}" aria-label="${x.done ? "Nicht erledigt" : "Erledigt"}">${x.done ? "✓" : ""}</button>
            <div class="main" data-act="toggleLern" data-id="${x.id}"><div class="t">${esc(x.text)}</div>${t.topicId === x.id ? `<div class="s">Heute dran</div>` : ""}</div>
            ${x.done ? "" : `<button class="btn small" data-act="lernPick" data-id="${x.id}">Heute</button>`}
            <button class="del" data-act="deleteLern" data-id="${x.id}" aria-label="Löschen">✕</button>
          </div>`).join("")}</div>` : ""}
        <form class="addline lern-form" data-cat="${c.id}" style="margin:10px 0 0"><input class="input" id="lern-input-${c.id || "x"}" name="text" placeholder="Neues Thema für 2 Stunden" autocomplete="off"><button class="btn primary">＋</button></form>
      </div>`;
    }).join("") : `<div class="empty"><span class="e">📚</span>Leg zuerst eine Kategorie an, z. B. ein Fach.<br><button class="btn primary" style="margin-top:12px" data-act="addLernCat">＋ Kategorie anlegen</button></div>`}
    ${done.length ? `<div class="section-title">Geschafft diese Woche</div><div class="list">${done.sort((a, b) => a.date.localeCompare(b.date)).map(s => `
      <div class="item"><div class="ic">✅</div><div class="main"><div class="t">${s.topicText ? esc(s.topicText) : fmtDate(s.date, { weekday: "long", day: "numeric", month: "long" })}</div><div class="s">${fmtDate(s.date, { weekday: "long", day: "numeric", month: "long" })} · ${s.minutes} Minuten</div></div>
      <button class="del" data-act="deleteLernSession" data-id="${s.id}" aria-label="Einheit löschen">✕</button></div>`).join("")}</div>` : ""}`;
}
function finishLernUnit() {
  const t = lernTimer(), topic = t.topicId ? store.get("lernthemen", t.topicId) : null;
  saveLernTimer({ running: false, startedAt: 0, elapsed: 0 });
  store.add("lerneinheiten", { date: today(), minutes: LERN_MS / 60000, person: me(), topic: topic?.id || "", topicText: topic?.text || "" });
  if (topic) store.update("lernthemen", topic.id, { done: true, doneAt: today(), reviews: [] });
  toast("Lerneinheit geschafft 🎓");
}
// Läuft jede Sekunde: Anzeige aktualisieren, nach 2 Stunden Einheit zählen
setInterval(() => {
  const t = lernTimer();
  if (!t.running) return;
  const el = lernElapsed(t);
  if (el >= LERN_MS) { finishLernUnit(); return; }
  const c = document.getElementById("lern-clock"), b = document.getElementById("lern-bar");
  if (c) c.textContent = fmtClock(LERN_MS - el);
  if (b) b.style.width = `${(el / LERN_MS) * 100}%`;
}, 1000);
const lernActions = {
  lernStart() { const t = lernTimer(); saveLernTimer({ ...t, running: true, startedAt: Date.now() }); render(); },
  lernPause() { const t = lernTimer(); saveLernTimer({ ...t, running: false, startedAt: 0, elapsed: lernElapsed(t) }); render(); },
  lernReset() { ask("Timer zurücksetzen?", "Zurücksetzen", () => { saveLernTimer({ ...lernTimer(), running: false, startedAt: 0, elapsed: 0 }); render(); }); },
  lernPick(ds) { saveLernTimer({ ...lernTimer(), topicId: ds.id }); closeSheet(); render(); },
  lernChoose() {
    const cats = store.list("lernkategorien").filter(c => c.person === me()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const open = store.list("lernthemen").filter(x => x.person === me() && !x.done);
    const groups = [...cats.map(c => ({ c, items: open.filter(x => x.cat === c.id) })), { c: { name: "Ohne Kategorie", emoji: "📌" }, items: open.filter(x => !x.cat || !cats.some(c => c.id === x.cat)) }].filter(g => g.items.length);
    openSheet("Was lernst du heute?", groups.length ? groups.map(g => `<div class="grp-label">${esc(g.c.emoji || "📚")} ${esc(g.c.name)}</div><div class="list">${g.items.map(x => `<button type="button" class="item lern-pick" data-act="lernPick" data-id="${x.id}"><div class="main"><div class="t">${esc(x.text)}</div></div></button>`).join("")}</div>`).join("")
      : `<p class="note">Noch keine offenen Themen. Leg unter „Lernkategorien“ welche an.</p>`);
  },
  addLernCat() {
    openSheet("Neue Lernkategorie", `
      <div class="addline"><input class="input" name="emoji" value="📚" style="flex:0 0 64px;text-align:center">
      <input class="input" name="name" placeholder="z. B. Fach oder Lernfeld" required></div>
      <button class="btn primary full">Kategorie anlegen</button>`, {
      onSubmit(d) { if (d.name.trim()) store.add("lernkategorien", { name: d.name.trim(), emoji: (d.emoji || "📚").trim(), person: me() }); }
    });
  },
  deleteLernCat(ds) {
    const c = store.get("lernkategorien", ds.id);
    ask(`„${c ? c.name : "Kategorie"}“ löschen?`, "Löschen", () => {
      store.list("lernthemen").filter(x => x.cat === ds.id).forEach(x => store.remove("lernthemen", x.id));
      store.remove("lernkategorien", ds.id);
    });
  },
  toggleLern(ds) { const x = store.get("lernthemen", ds.id); if (x) store.update("lernthemen", x.id, x.done ? { done: false, doneAt: "", reviews: [] } : { done: true, doneAt: today(), reviews: [] }); },
  lernReviewed(ds) { const x = store.get("lernthemen", ds.id); if (x) { store.update("lernthemen", x.id, { reviews: [...(x.reviews || []), today()] }); toast("Aufgefrischt ✓"); } },
  lernExam() {
    openSheet("Prüfungsdatum", `
      <label class="field"><span>Wann ist deine Prüfung?</span><input class="input" type="date" name="date" value="${esc(lernExam())}"></label>
      <button class="btn primary full">Speichern</button>
      ${lernExam() ? `<button type="button" class="btn full" style="margin-top:8px" data-act="lernExamClear">Datum entfernen</button>` : ""}`, {
      onSubmit(d) { store.add("settings", { ...settings(), lernPruefung: { ...(settings().lernPruefung || {}), [me()]: d.date || "" } }, "main"); }
    });
  },
  lernExamClear() { store.add("settings", { ...settings(), lernPruefung: { ...(settings().lernPruefung || {}), [me()]: "" } }, "main"); closeSheet(); },
  deleteLern(ds) { store.remove("lernthemen", ds.id); },
  deleteLernSession(ds) { ask("Diese Einheit löschen?", "Löschen", () => store.remove("lerneinheiten", ds.id)); }
};
Object.assign(actions, lernActions);

// ============================================================
//  STUDIUM (nur beim Nicht-Anna-Nutzer): Semesterübersicht mit Prüfungen
//  Die eigenen Module kommen per Einfüge-Code in die (private) Datenbank, nicht in den Code.
// ============================================================
const STU_STATUS = [["offen", "Offen"], ["angemeldet", "Angemeldet"], ["geschrieben", "Geschrieben"], ["bestanden", "Bestanden"], ["anerkannt", "Anerkannt"]];
const stuOpen = m => m.status === "offen" || m.status === "angemeldet";
const stuStatusText = m => m.status === "geschrieben" ? "Geschrieben · Note fehlt"
  : m.status === "bestanden" ? `Bestanden${m.grade ? ` · ${m.grade}` : ""}`
  : (STU_STATUS.find(s => s[0] === m.status) || STU_STATUS[0])[1];
const studiumSem = () => Number(settings().studiumSem) || 1;
const stuModules = () => store.list("studium", "createdAt", false);
const stuDaysText = d => d === 0 ? "heute" : d === 1 ? "morgen" : d > 0 ? `noch ${d} Tage` : `vor ${-d} Tag${d === -1 ? "" : "en"}`;
function studiumUpcoming() {
  return stuModules().filter(m => m.date && stuOpen(m) && daysUntil(m.date) >= 0)
    .map(m => ({ title: m.name, emoji: "🎓", date: m.date, href: "#/studium" }));
}
function studiumSub() {
  const all = stuModules();
  if (!all.length) return "Semester eintragen";
  const next = studiumUpcoming().map(x => ({ ...x, days: daysUntil(x.date) })).sort((a, b) => a.days - b.days)[0];
  if (!next) return "Keine Prüfung geplant";
  return next.days === 0 ? `${next.title} heute` : `${next.title} in ${next.days} Tag${next.days === 1 ? "" : "en"}`;
}
// Einfüge-Code: JSON-Liste (oder {modules:[...]}); gleiche Module (Name + Semester) werden aktualisiert
function importStudium(text) {
  let raw = JSON.parse(String(text || "").trim());
  if (raw && !Array.isArray(raw)) raw = raw.modules;
  if (!Array.isArray(raw) || !raw.length || raw.some(m => !m || typeof m.name !== "string" || !m.name.trim())) throw new Error("ungültig");
  const t0 = Date.now();
  raw.forEach((m, i) => {
    const obj = { name: m.name.trim(), sem: Number(m.sem) || 1, ects: Number(m.ects) || 0, form: m.form || "",
      status: STU_STATUS.some(s => s[0] === m.status) ? m.status : "offen", grade: m.grade != null ? String(m.grade) : "", date: m.date || "" };
    const ex = stuModules().find(x => x.name === obj.name && Number(x.sem) === obj.sem);
    if (ex) store.update("studium", ex.id, obj); else store.add("studium", { ...obj, createdAt: t0 + i });
  });
  return raw.length;
}
function stuSort(list) {
  const rank = m => stuOpen(m) ? (m.date ? 0 : 1) : 2;
  return list.sort((a, b) => rank(a) - rank(b) || (a.date || "").localeCompare(b.date || "") || (a.createdAt || 0) - (b.createdAt || 0));
}
function stuRow(m) {
  const d = m.date ? daysUntil(m.date) : null;
  return `<div class="item stu-row stu-${esc(m.status)}" data-act="openModul" data-id="${m.id}">
    <div class="main"><div class="t">${esc(m.name)}</div>
      <div class="s">${esc(m.form || "Prüfung")}${m.ects ? ` · ${m.ects} ECTS` : ""}${m.date ? ` · ${fmtDate(m.date, { day: "numeric", month: "short", year: "numeric" })}` : ""}${m.date && stuOpen(m) ? ` · <b>${stuDaysText(d)}</b>` : ""}${stuKats(m.id).length ? ` · ${fortschrittText(stuKats(m.id))}` : ""}</div></div>
    <span class="stu-badge">${esc(stuStatusText(m))}</span></div>`;
}
function viewStudium(tab, id) {
  if (tab === "modul") return viewModul(id);
  const all = stuModules(), sem = studiumSem();
  const sems = [...new Set([sem, ...all.map(m => Number(m.sem) || 1)])].sort((a, b) => a - b);
  const cur = stuSort(all.filter(m => (Number(m.sem) || 1) === sem));
  const next = studiumUpcoming().map(x => ({ ...x, days: daysUntil(x.date) })).sort((a, b) => a.days - b.days)[0];
  const open = cur.filter(stuOpen).length;
  return `
    ${header("Studium")}
    <div class="hero stu-hero" style="background:var(--studium)">
      ${next ? `<div class="label">Nächste Prüfung</div><div class="big">${next.days === 0 ? "Heute!" : `${next.days} Tag${next.days === 1 ? "" : "e"}`}</div><div class="small">${esc(next.title)} · ${fmtDate(next.date, { weekday: "short", day: "numeric", month: "short" })}</div>`
        : `<div class="big">🎓</div><div class="small">${all.length ? "Gerade keine Prüfung geplant" : "Trag dein Semester ein, dann siehst du hier, was ansteht."}</div>`}
      ${all.length ? `<div class="small">${open ? `${open} offen in diesem Semester` : "In diesem Semester ist alles erledigt 🎉"}</div>` : ""}
    </div>
    <div class="section-title">
      <span class="stu-semnav"><button type="button" data-act="studiumSem" data-val="-1" ${sem <= 1 ? "disabled" : ""} aria-label="Semester zurück">‹</button> ${sem}. Semester <button type="button" data-act="studiumSem" data-val="1" aria-label="Semester vor">›</button></span>
      <button type="button" data-act="editStudium">＋ Modul</button></div>
    <div class="list stu-sem-current">${cur.length ? cur.map(stuRow).join("") : `<p class="note">Für dieses Semester ist noch nichts eingetragen.</p>`}</div>
    ${sems.filter(s => s !== sem).map(s => { const ms = stuSort(all.filter(m => (Number(m.sem) || 1) === s)), done = ms.filter(m => !stuOpen(m)).length;
      return `<details class="stu-other"><summary>${s}. Semester <span>${done} von ${ms.length} erledigt</span></summary><div class="list">${ms.map(stuRow).join("")}</div></details>`; }).join("")}
    <button type="button" class="btn full" style="margin-top:14px" data-act="studiumImport">Module einfügen</button>`;
}
function studiumSheet(m) {
  const isNew = !m; m = m || { name: "", sem: studiumSem(), ects: "", form: "Klausur", status: "offen", grade: "", date: "" };
  openSheet(isNew ? "Modul hinzufügen" : esc(m.name), `
    <label class="field"><span>Modul</span><input class="input" name="name" value="${esc(m.name)}" required></label>
    <div class="addline">
      <label class="field" style="flex:1"><span>Semester</span><input class="input" type="number" min="1" name="sem" value="${esc(m.sem)}"></label>
      <label class="field" style="flex:1"><span>ECTS</span><input class="input" type="number" min="0" name="ects" value="${esc(m.ects)}"></label></div>
    <label class="field"><span>Prüfungsart</span><input class="input" name="form" value="${esc(m.form)}" placeholder="z.B. Klausur"></label>
    <label class="field"><span>Datum (Prüfung oder Abgabe)</span><input class="input" type="date" name="date" value="${esc(m.date)}"></label>
    <label class="field"><span>Status</span><select class="input" name="status">${STU_STATUS.map(([k, l]) => `<option value="${k}" ${k === m.status ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="field stu-grade"><span>Note</span><input class="input" name="grade" value="${esc(m.grade)}" placeholder="z.B. 1,7" inputmode="decimal"></label>
    <button class="btn primary full">Speichern</button>
    ${isNew ? "" : `<button type="button" class="btn full" style="margin-top:8px" data-act="deleteStudium" data-id="${m.id}">Modul löschen</button>`}`, {
    onSubmit(d) {
      const obj = { name: d.name.trim(), sem: Number(d.sem) || 1, ects: Number(d.ects) || 0, form: d.form.trim(), date: d.date || "", status: d.status, grade: d.grade.trim() };
      if (!obj.name) return false;
      if (isNew) store.add("studium", obj); else store.update("studium", m.id, obj);
    }
  });
}
const studiumActions = {
  editStudium: ds => studiumSheet(ds.id ? store.get("studium", ds.id) : null),
  deleteStudium(ds) { closeSheet(); ask("Modul löschen? Die PDFs dazu werden auch gelöscht.", "Löschen", () => { store.remove("studium", ds.id); store.list("modulauswertungen").concat(store.list("modulauftraege")).filter(a => a.modulId === ds.id).forEach(a => store.remove(store.data.modulauswertungen[a.id] ? "modulauswertungen" : "modulauftraege", a.id)); stuKats(ds.id).forEach(k => store.remove("modulkategorien", k.id)); pdfsDesModulsLoeschen(ds.id).catch(() => { }); if (stuPdf.modulId === ds.id) stuPdf.list = []; location.hash = "#/studium"; }); },
  openModul(ds) { location.hash = `#/studium/modul/${ds.id}`; },
  studiumSem(ds) { const n = Math.max(1, studiumSem() + Number(ds.val)); store.add("settings", { ...settings(), studiumSem: n }, "main"); },
  studiumImport() {
    openSheet("Module einfügen", `
      <p class="note" style="margin-top:0">Füge hier den Code mit deinen Modulen ein. Schon vorhandene Module werden aktualisiert, nicht doppelt angelegt.</p>
      <textarea class="input" name="code" rows="6" style="font-family:monospace;font-size:12px" required></textarea>
      <button class="btn primary full" style="margin-top:10px">Einfügen</button>`, {
      onSubmit(d) {
        try { const n = importStudium(d.code); toast(`${n} Module übernommen 🎓`); }
        catch { toast("Code nicht lesbar"); return false; }
      }
    });
  }
};
Object.assign(actions, studiumActions);

// ============================================================
//  ERNÄHRUNG (nur Cedi). Der Plan liegt nur in den App-Daten, nie im Code (das Repository ist öffentlich).
// ============================================================
const ernPlan = () => store.get("ernaehrung", "plan");
const ernMakro = x => [x.kcal && `${x.kcal} kcal`, x.eiweiss && `${x.eiweiss} g Eiweiß`, x.fett && `${x.fett} g Fett`, x.kh && `${x.kh} g KH`].filter(Boolean).join(" · ");
const ernListe = l => (l || []).length ? `<div class="card"><ul class="ern-regeln">${l.map(r => `<li>${esc(r)}</li>`).join("")}</ul></div>` : "";
const ernKarte = (titel, rechts, ...zeilen) => `<div class="card ern-karte"><div class="ern-kopf"><b>${esc(titel)}</b>${rechts ? `<span>${esc(rechts)}</span>` : ""}</div>${zeilen.filter(Boolean).map(z => `<p>${esc(z)}</p>`).join("")}</div>`;
const ernTitel = t => `<div class="section-title"><span>${t}</span></div>`;

function ernFenster(p, now = new Date()) {
  const [von, bis] = p.fenster || [12, 20];
  const min = now.getHours() * 60 + now.getMinutes(), offen = min >= von * 60 && min < bis * 60;
  const rest = ((offen ? bis : von) * 60 - min + 1440) % 1440;
  return { offen, von, bis, rest: `${Math.floor(rest / 60)} h ${rest % 60} min` };
}

function ernHeute(p) {
  const f = ernFenster(p), z = p.ziel || {};
  return `
    <div class="hero" style="background:var(--essen)">
      <div class="label">${f.offen ? "Essensfenster offen" : "Fastenzeit"} · ${f.von} bis ${f.bis} Uhr</div>
      <div class="big">${f.offen ? "Noch" : "In"} ${f.rest}</div>
      <div class="small">${f.offen ? "bis das Fenster schließt" : "darfst du wieder essen"}</div>
    </div>
    <div class="ern-ziel">${[[z.kcal, "kcal"], [z.eiweiss, "g Eiweiß"], [z.fett, "g Fett"], [z.kh, "g KH"]].map(([v, l]) => `<div><b>${esc(v || "–")}</b><span>${l}</span></div>`).join("")}</div>
    ${p.zielNotiz ? `<p class="note">${esc(p.zielNotiz)}</p>` : ""}
    ${ernTitel("Dein Tag")}
    ${(p.aufteilung || []).map(a => ernKarte(`${a.zeit ? a.zeit + " · " : ""}${a.name}`, "", ernMakro(a), a.text)).join("")}
    ${p.werte ? ernKarte("Deine Werte", "", p.werte) : ""}
    ${p.ausschluesse ? `<p class="note warn">${esc(p.ausschluesse)}</p>` : ""}`;
}

// Frühstück: das Standardfrühstück offen oben, die Varianten darunter zum Aufklappen
function ernRezept(r) {
  const zutaten = String(r.zutaten || "").split(/,\s+/).filter(Boolean).map(z => {
    const m = /^([\d.,]+(?:\s*(?:g|ml)\b)?)\s+(.*)$/.exec(z);
    return `<li><span>${esc(m ? m[1] : "")}</span><span>${esc(m ? m[2] : z)}</span></li>`;
  }).join("");
  const schritte = String(r.zubereitung || "").split(/(?<=\.)\s+(?=[A-ZÄÖÜ])/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join("");
  return `<ul class="ern-zutaten">${zutaten}</ul>${schritte ? `<ol class="ern-schritte">${schritte}</ol>` : ""}`;
}
function ernFruehstueck(p) {
  const alle = p.fruehstuecke || [], std = alle.find(r => r.name === "Standardfrühstück") || alle[0];
  if (!std) return `<p class="note">In deinem Plan steht noch kein Frühstück.</p>`;
  const ziel = (p.aufteilung || []).find(a => a.name === "Frühstück")?.eiweiss;
  const fehlt = ziel ? ziel - std.eiweiss : 0;
  const rest = alle.filter(r => r !== std);
  return `
    <div class="card ern-std">
      <div class="ern-kopf"><b>${esc(std.name)}</b><span>${esc(std.kcal)} kcal</span></div>
      ${ziel ? `<div class="ern-balken"><i style="width:${Math.min(100, Math.round(std.eiweiss / ziel * 100))}%"></i></div>
      <p class="ern-ziel-text"><b>${esc(std.eiweiss)} g Eiweiß</b> von ${esc(ziel)} g${fehlt > 0 ? `, es fehlen ${fehlt} g` : ", Ziel erreicht"}</p>` : `<p class="ern-ziel-text"><b>${esc(std.eiweiss)} g Eiweiß</b></p>`}
      ${ernRezept(std)}
    </div>
    ${rest.length ? `${ernTitel("Zur Abwechslung")}<ul class="ern-supps ern-varianten">${rest.map(r => `<li><details><summary><span class="ern-name">${esc(r.name)}<small>${esc(r.kcal)} kcal, ${esc(r.eiweiss)} g Eiweiß</small></span></summary>${ernRezept(r)}</details></li>`).join("")}</ul>` : ""}
    ${p.fruehstueckTipp ? `<p class="note">${esc(p.fruehstueckTipp)}</p>` : ""}`;
}

function ernAbend(p) {
  const a = p.arbeit || {}, plan = mealPlan(weekInfo().key);
  const tage = DAY_NAMES.map((name, i) => {
    const m = plan[i];
    if (!m?.dish) return "";
    const r = recipeFor(m);
    return ernKarte(m.dish, i === todayIdx() ? "Heute" : name, r?.kcal ? `pro Portion: ${ernMakro({ kcal: r.kcal, eiweiss: r.protein, fett: r.fat })}` : "");
  }).join("");
  return `
    ${ernTitel("Zu Hause · diese Woche")}
    ${tage || `<p class="note">Für diese Woche steht noch kein Gericht im <a href="#/essen/woche" style="text-decoration:underline">Wochenplan</a>.</p>`}
    ${ernListe(p.zuhause?.regeln)}
    ${ernTitel("Auf der Arbeit")}
    ${ernListe(a.regeln)}
    ${(a.gerichte || []).length ? ernTitel("Zum Mitnehmen") : ""}
    ${a.notiz ? `<p class="note">${esc(a.notiz)}</p>` : ""}
    ${(a.gerichte || []).map(g => ernKarte(g.name, "", g.zutaten)).join("")}`;
}

// Supplements: erst täglich (nach Uhrzeit), dann wöchentlich (mit Tablettenbox-Leiste), dann optional
const ernTakt = s => s.optional ? "optional" : s.takt === "woche" || /pro Woche/i.test(s.menge || "") ? "woche" : "tag";
function ernSupp(s, links) {
  const kopf = `${links ? `<span class="ern-zeit">${esc(s.zeit || "")}</span>` : ""}<span class="ern-name">${esc(s.name)}${!links && s.zeit ? `<small>${esc(s.zeit)}</small>` : ""}</span><span class="ern-menge">${esc(s.menge || "")}</span>`;
  const box = ernTakt(s) === "woche" ? `<div class="ern-box">${DAY_NAMES.map((n, i) => `<span class="${i === (s.tag || 0) ? "voll" : ""}${i === todayIdx() ? " heute" : ""}">${n.slice(0, 2)}</span>`).join("")}</div>` : "";
  return `<li>${s.wofuer ? `<details><summary>${kopf}</summary><p>${esc(s.wofuer)}</p></details>` : `<div class="ern-zeile">${kopf}</div>`}${box}</li>`;
}
function ernSupps(p) {
  const von = z => Number((/\d+/.exec(z || "") || [99])[0]);
  const gruppe = (titel, takt) => {
    const l = (p.supplements || []).filter(s => ernTakt(s) === takt);
    if (takt === "tag") l.sort((a, b) => von(a.zeit) - von(b.zeit));
    return l.length ? `${ernTitel(titel)}<ul class="ern-supps ${takt}">${l.map(s => ernSupp(s, takt === "tag")).join("")}</ul>` : "";
  };
  return `${gruppe("Täglich", "tag")}${gruppe("Wöchentlich", "woche")}${gruppe("Optional", "optional")}
    ${p.weglassen ? `<p class="note"><b>Weglassen:</b> ${esc(p.weglassen)}</p>` : ""}
    ${p.blutwerte ? `<p class="note"><b>Blutwerte:</b> ${esc(p.blutwerte)}</p>` : ""}`;
}

function viewErnaehrung(tab) {
  const p = ernPlan();
  const einfuegen = `<button type="button" class="btn full" style="margin-top:14px" data-act="ernImport">${p ? "Plan ersetzen" : "Plan einfügen"}</button>`;
  if (!p) return `${header("Ernährung")}${empty("🥗", "Noch kein Plan da. Füge deinen Ernährungsplan einmal ein.")}${einfuegen}`;
  const t = ["fruehstueck", "abend", "supplements"].includes(tab) ? tab : "heute";
  const body = { heute: ernHeute, fruehstueck: ernFruehstueck, abend: ernAbend, supplements: ernSupps }[t](p);
  return `
    ${header("Ernährung")}
    ${tabs("#/ernaehrung", [["heute", "🕛 Heute"], ["fruehstueck", "🥣 Frühstück"], ["abend", "🍽️ Abend"], ["supplements", "💊 Supps"]], t)}
    ${body}
    ${t === "heute" ? einfuegen : ""}`;
}

function ernSub() {
  const p = ernPlan();
  if (!p) return "Plan einfügen";
  const f = ernFenster(p);
  return f.offen ? `Essen bis ${f.bis} Uhr` : `Fasten bis ${f.von} Uhr`;
}

Object.assign(actions, {
  ernImport() {
    openSheet("Plan einfügen", `
      <p class="note" style="margin-top:0">Füge hier den Code mit deinem Ernährungsplan ein. Ein vorhandener Plan wird ersetzt.</p>
      <textarea class="input" name="code" rows="6" style="font-family:monospace;font-size:12px" required></textarea>
      <button class="btn primary full" style="margin-top:10px">Einfügen</button>`, {
      onSubmit(d) {
        let p;
        try { p = JSON.parse(d.code.trim()); } catch { }
        if (!p || p.typ !== "ernaehrung" || !p.ziel) { toast("Code nicht lesbar"); return false; }
        store.add("ernaehrung", p, "plan");
        toast("Ernährungsplan übernommen 🥗");
      }
    });
  }
});


// ---------- Modulseite: PDFs, Sonderanweisungen, Lernen ----------
// Die PDFs bleiben auf diesem Gerät (IndexedDB, siehe lernen.js). In die Datenbank (Firebase) gehören nur
// Modulname, Prüfungsangaben und der Text der Sonderanweisungen.
const stuPdf = { modulId: "", list: [], loading: false, drag: false };
async function stuLoadPdfs(modulId) {
  if (stuPdf.loading) return;
  stuPdf.modulId = modulId; stuPdf.loading = true;
  try { stuPdf.list = await pdfsListe(modulId); } catch { stuPdf.list = []; stuPdf.error = true; }
  stuPdf.loading = false; render();
  if (cloudMoeglich(store) && !stuPdf.error) {
    try { const neu = await cloudRunter(store, modulId, stuPdf.list); if (neu.length && stuPdf.modulId === modulId) { stuPdf.list = [...stuPdf.list, ...neu].sort((a, b) => a.added - b.added); toast(`${neu.length} PDF${neu.length === 1 ? "" : "s"} von deinem anderen Gerät geholt ☁️`); render(); } }
    catch (e) { console.error(e); }
  }
}
async function stuCloudUp(rec) {
  if (!cloudMoeglich(store)) return;
  if (cloudZuGross(rec)) { toast("Über 15 MB: bleibt nur auf diesem Gerät"); return; }
  try { await cloudHoch(store, rec); } catch (e) { console.error(e); toast("Abgleich mit Firebase hat nicht geklappt, PDF liegt nur hier"); }
}
// Eine frisch hochgeladene Modulbeschreibung wird ohne Knopfdruck ausgelesen
function stuAutoInfo(modulId, name) {
  if (!stuIstBeschreibung(name)) return;
  const art = "Prüfungsinfo aus Modulbeschreibung";
  if (!store.list("modulauftraege").some(a => a.modulId === modulId && a.art === art)) store.add("modulauftraege", { modulId, art, status: "offen" });
}
async function stuAddFiles(modulId, files) {
  const pdfs = [...files].filter(istPdf), skipped = files.length - pdfs.length;
  if (!pdfs.length) { toast("Das waren keine PDFs"); return; }
  speicherDauerhaft();
  let ok = 0;
  for (const f of pdfs) {
    try { const rec = await pdfHinzu(modulId, f, newId()); if (stuPdf.modulId === modulId) stuPdf.list.push(rec); ok++; await stuCloudUp(rec); stuAutoInfo(modulId, rec.name); } catch { toast("Speichern hat nicht geklappt"); }
  }
  if (ok) toast(`${ok} PDF${ok === 1 ? "" : "s"} gespeichert 📄${skipped ? ` · ${skipped} übersprungen` : ""}`);
  render();
}
// Auftrag für Claude: Stoff, Prüfungsart und Sonderanweisungen in einem Text; mit „kat“ nur für diese Kategorie
function stuLernAuftrag(m, pdfs, kat) {
  const l = [`Ich lerne für das Modul „${m.name}“${m.form ? ` (Prüfung: ${m.form}` : ""}${m.form && m.date ? `, am ${fmtDate(m.date, { day: "numeric", month: "long", year: "numeric" })}` : m.form ? "" : ""}${m.form ? ")" : ""}.`];
  l.push(pdfs.length ? `Der Lernstoff steht in den angehängten PDFs: ${pdfs.map(p => p.name).join(", ")}.` : "Der Lernstoff kommt gleich als PDF dazu.");
  if ((m.pruefinfo || "").trim()) l.push(`Prüfung und Benotung laut Modulbeschreibung:\n${m.pruefinfo.trim()}`);
  if ((m.notes || "").trim()) l.push(`Sonderanweisungen, bitte genau beachten:\n${m.notes.trim()}`);
  if (kat) {
    const themen = (kat.themen || []).map(t => `- ${t.name}${t.datei || t.folien ? ` (${[t.datei, t.folien && `Folien ${t.folien}`].filter(Boolean).join(", ")})` : ""}, Wichtigkeit ${t.wichtig}`);
    l.push(`Heute nur die Kategorie „${kat.name}“. Frag nichts anderes ab.${themen.length ? `\nUnterthemen, die wichtigen zuerst und am gründlichsten:\n${themen.join("\n")}` : ""}`);
  }
  l.push("Lerne bitte mit mir auf Basis dieser PDFs: Gib mir zuerst einen kurzen Überblick, was für die Prüfung wichtig ist. Frag mich danach einzeln ab, wie in der Prüfung, warte auf meine Antwort, korrigiere ehrlich und erkläre, was fehlt. Komm auf meine Schwächen später noch einmal zurück. Nimm nur Stoff aus den PDFs. Gendere nicht, auch wenn die PDFs es tun.");
  return l.join("\n\n");
}
const stuAnfrageZeile = a => `<div class="s" style="margin-top:8px;color:var(--muted);font-size:13px">${stuLaeuft.has(a.id) ? `⏳ Claude liest gerade: ${esc(a.art)}` : stuFehler.has(a.id) ? `⚠️ ${esc(a.art)} hat nicht geklappt, Knopf nochmal drücken` : `⏳ ${esc(a.art)} angefragt, wird am Mac bearbeitet`} <button type="button" class="del" data-act="auftragWeg" data-id="${a.id}" aria-label="Anfrage zurückziehen">✕</button>${stuLaeuft.has(a.id) ? `<div id="stu-fort">${stuFortHtml()}</div>` : ""}</div>`;

// ---------- Kategorien aus den Skripten ----------
const stuKats = mid => store.list("modulkategorien", "sort", false).filter(k => k.modulId === mid);
const stuKatOffen = new Set();
const stuThemaZeile = (k, t) => `<button type="button" class="kat-thema" data-act="themaEdit" data-id="${k.id}" data-thema="${t.id}">
  <span class="kat-thema-kopf"><b>${esc(t.name)}</b>${t.neu ? `<span class="kat-neu">neu</span>` : ""}<span class="kat-wichtig ${t.wichtig}">${esc((KAT_WICHTIG.find(w => w[0] === t.wichtig) || KAT_WICHTIG[1])[1])}</span></span>
  <small>${esc([t.datei, t.folien && `Folien ${t.folien}`, t.grund].filter(Boolean).join(" · "))}</small></button>`;
function stuKategorie(k) {
  return `<div class="card kat">
    <details data-kat="${k.id}" ${stuKatOffen.has(k.id) ? "open" : ""}><summary><b>${esc(k.name)}</b>${k.neu || (k.themen || []).some(t => t.neu) ? `<span class="kat-neu">neu</span>` : ""}<span>${(k.themen || []).length} ${(k.themen || []).length === 1 ? "Thema" : "Themen"}</span></summary>
      ${(k.themen || []).map(t => stuThemaZeile(k, t)).join("")}
      <div class="row2" style="margin-top:8px"><button type="button" class="btn" data-act="themaEdit" data-id="${k.id}">＋ Unterthema</button><button type="button" class="btn" data-act="katEdit" data-id="${k.id}" data-modul="${k.modulId}">✎ Ändern</button></div>
    </details>
    <div class="kat-status">${KAT_STATUS.map(([s, l]) => `<button type="button" class="${k.status === s ? `on ${s}` : ""}" aria-pressed="${k.status === s}" data-act="katStatus" data-id="${k.id}" data-val="${s}">${l}</button>`).join("")}</div>
    <button type="button" class="btn full" data-act="gezieltLernen" data-id="${k.id}">Gezielt lernen</button>
  </div>`;
}
function stuKategorien(m) {
  const kats = stuKats(m.id);
  return `
    <div class="section-title">Kategorien <button type="button" data-act="katEdit" data-modul="${m.id}">＋ Kategorie</button></div>
    ${kats.length ? `<p class="kat-fort">${fortschrittText(kats)}</p>${kats.map(stuKategorie).join("")}` : `<p class="note">Noch keine Kategorien. Claude auf deinem Mac bildet sie aus den PDFs und beachtet dabei die Sonderanweisungen.</p>`}
    <button type="button" class="btn full" data-act="auswertungAnfragen" data-id="${m.id}" data-art="Kategorien">${kats.length ? "Kategorien aktualisieren" : "Kategorien erstellen"}</button>
    ${store.list("modulauftraege").filter(a => a.modulId === m.id && a.status === "offen" && a.art === "Kategorien").map(stuAnfrageZeile).join("")}`;
}
document.addEventListener("toggle", e => {
  const id = e.target.dataset?.kat;
  if (id) stuKatOffen[e.target.open ? "add" : "delete"](id);
}, true);
function katSheet(k, modulId) {
  openSheet(k ? "Kategorie ändern" : "Kategorie hinzufügen", `
    <label class="field"><span>Name</span><input class="input" name="name" value="${esc(k?.name || "")}" required></label>
    <button class="btn primary full">Speichern</button>
    ${k ? `<button type="button" class="btn full" style="margin-top:8px" data-act="katWeg" data-id="${k.id}">Kategorie löschen</button>` : ""}`, {
    onSubmit(d) {
      const name = d.name.trim(); if (!name) return false;
      if (k) store.update("modulkategorien", k.id, { name });
      else store.add("modulkategorien", { modulId, name, status: "offen", neu: false, sort: Math.max(0, ...stuKats(modulId).map(x => x.sort || 0)) + 1, themen: [] });
    }
  });
}
function themaSheet(k, t) {
  openSheet(t ? "Unterthema ändern" : "Unterthema hinzufügen", `
    <label class="field"><span>Name</span><input class="input" name="name" value="${esc(t?.name || "")}" required></label>
    <div class="addline">
      <label class="field" style="flex:2"><span>Skript</span><input class="input" name="datei" value="${esc(t?.datei || "")}"></label>
      <label class="field" style="flex:1"><span>Folien</span><input class="input" name="folien" value="${esc(t?.folien || "")}" placeholder="z. B. 3–8"></label></div>
    <label class="field"><span>Wichtigkeit</span><select class="input" name="wichtig">${KAT_WICHTIG.map(([v, l]) => `<option value="${v}" ${v === (t?.wichtig || "mittel") ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="field"><span>Grund</span><input class="input" name="grund" value="${esc(t?.grund || "")}"></label>
    <button class="btn primary full">Speichern</button>
    ${t ? `<button type="button" class="btn full" style="margin-top:8px" data-act="themaWeg" data-id="${k.id}" data-thema="${t.id}">Unterthema löschen</button>` : ""}`, {
    onSubmit(d) {
      if (!d.name.trim()) return false;
      const neu = themaNeu(d, t?.id || newId());
      const themen = t ? (k.themen || []).map(x => x.id === t.id ? neu : x) : [...(k.themen || []), neu];
      stuKatOffen.add(k.id);
      store.update("modulkategorien", k.id, { themen });
    }
  });
}
// Erstellen und Aktualisieren: nur noch nicht gelesene Skripte gehen an Claude, Vorhandenes bleibt
async function stuBearbeiteKategorien(a, m, pdfs) {
  const gelesen = new Set(stuKats(m.id).length ? m.katPdfs || [] : []);
  const offen = pdfs.filter(p => !gelesen.has(p.id));
  if (!offen.length) { store.remove("modulauftraege", a.id); toast("Keine neuen Skripte seit dem letzten Mal"); return; }
  const erstmals = !stuKats(m.id).length, teile = pakete(offen);
  for (const teil of teile) {
    const roh = await stuClaudeFragen(a, m, teil, { vorhanden: vorhandenText(stuKats(m.id)) });
    if (!store.get("modulauftraege", a.id)) return; // inzwischen zurückgezogen
    const antwort = antwortLesen(roh);
    const { dazu, geaendert } = einsortieren(stuKats(m.id), antwort, newId, !erstmals);
    if (erstmals && !dazu.length && !stuKats(m.id).length) throw new Error("Claude hat in den PDFs keine Kategorien gefunden.");
    dazu.forEach(({ id, ...k }) => store.add("modulkategorien", { ...k, modulId: m.id }, id));
    geaendert.forEach(g => store.update("modulkategorien", g.id, g.patch));
    teil.forEach(p => gelesen.add(p.id));
    store.update("studium", m.id, { katPdfs: [...gelesen] });
  }
  store.remove("modulauftraege", a.id);
  toast("Kategorien eingetragen ✓");
}
Object.assign(actions, {
  katStatus(ds) { store.update("modulkategorien", ds.id, { status: ds.val, neu: false, themen: (store.get("modulkategorien", ds.id)?.themen || []).map(t => ({ ...t, neu: false })) }); },
  katEdit(ds) { katSheet(ds.id ? store.get("modulkategorien", ds.id) : null, ds.modul); },
  katWeg(ds) { closeSheet(); ask("Kategorie mit allen Unterthemen löschen?", "Löschen", () => store.remove("modulkategorien", ds.id)); },
  themaEdit(ds) { const k = store.get("modulkategorien", ds.id); if (k) themaSheet(k, (k.themen || []).find(t => t.id === ds.thema)); },
  themaWeg(ds) {
    const k = store.get("modulkategorien", ds.id); closeSheet();
    if (k) ask("Unterthema löschen?", "Löschen", () => store.update("modulkategorien", k.id, { themen: k.themen.filter(t => t.id !== ds.thema) }));
  },
  gezieltLernen(ds) {
    const k = store.get("modulkategorien", ds.id), m = k && store.get("studium", k.modulId); if (!m) return;
    const namen = new Set((k.themen || []).map(t => t.datei).filter(Boolean));
    const passend = stuPdf.list.filter(p => namen.has(p.name));
    stuAnClaude(m, passend.length ? passend : stuPdf.list, k);
  }
});

const stuAuswertungen = mid => {
  const l = store.list("modulauswertungen").filter(a => a.modulId === mid);
  return l.length ? `<div class="list">${l.map(a => `<details class="item stu-aw"><summary><b>${esc(a.titel || "Auswertung")}</b> <span>${fmtDate(new Date(a.createdAt || Date.now()).toISOString().slice(0, 10), { day: "numeric", month: "short" })}</span></summary>
    <div class="stu-aw-text">${esc(a.text || "").replace(/\n/g, "<br>")}</div>
    <button type="button" class="del" data-act="auswertungWeg" data-id="${a.id}" aria-label="Auswertung löschen">✕</button></details>`).join("")}</div>` : `<p class="note">Noch keine Auswertung.</p>`;
};
function viewModul(id) {
  const m = store.get("studium", id);
  if (!m) return `${header("Modul", "#/studium")}${empty("🎓", "Dieses Modul gibt es nicht mehr.")}`;
  if (stuPdf.modulId !== id) { stuPdf.list = []; stuPdf.error = false; stuPdf.modulId = id; setTimeout(() => stuLoadPdfs(id), 0); }
  const d = m.date ? daysUntil(m.date) : null, list = stuPdf.list;
  return `
    ${header(esc(m.name), "#/studium", `<button type="button" class="icon-btn" data-act="editStudium" data-id="${m.id}" aria-label="Modul bearbeiten">✎</button>`)}
    <div class="hero stu-hero" style="background:var(--studium)">
      <div class="label">${esc(m.form || "Prüfung")}${m.ects ? ` · ${m.ects} ECTS` : ""}</div>
      ${m.date && stuOpen(m) ? `<div class="big">${d === 0 ? "Heute!" : d > 0 ? `${d} Tag${d === 1 ? "" : "e"}` : "Vorbei"}</div><div class="small">${fmtDate(m.date, { weekday: "short", day: "numeric", month: "long" })}</div>`
        : `<div class="big">🎓</div><div class="small">${esc(stuStatusText(m))}</div>`}
    </div>

    <div class="section-title">Prüfung und Benotung</div>
    <div class="card">
      <textarea class="input" id="stu-info" data-stuinfo="${m.id}" rows="3" placeholder="Steht in der Modulbeschreibung, z. B. Dauer, Anteil an der Note, Aufgabenarten. Claude trägt das aus der Beschreibung ein.">${esc(m.pruefinfo || "")}</textarea>
    </div>

    <div class="section-title">Sonderanweisungen</div>
    <div class="card">
      <textarea class="input" id="stu-notes" data-stunotes="${m.id}" rows="5" placeholder="z. B. Für die Klausur sind nur die Folien 1–40 relevant. Prüfungsart: Multiple Choice, 60 Minuten, ohne Hilfsmittel.">${esc(m.notes || "")}</textarea>
      <p class="note" style="padding:0;margin:8px 0 0">Das Lernen richtet sich danach: welche Folien zählen, wie geprüft wird, worauf der Dozent Wert legt.</p>
    </div>

    <div class="section-title">PDFs <span style="text-transform:none;letter-spacing:0;font-weight:500">${list.length ? `${list.length} Datei${list.length === 1 ? "" : "en"}` : ""}</span></div>
    <label class="stu-drop${stuPdf.drag ? " over" : ""}" data-drop="${m.id}">
      <input type="file" accept="application/pdf,.pdf" multiple hidden data-stufile="${m.id}">
      <span class="e">📄</span><b>PDFs hochladen</b><span>Tippen zum Auswählen oder Dateien hierher ziehen</span>
    </label>
    ${list.length ? `<div class="list" style="margin-top:12px">${list.map(p => `
      <div class="item stu-pdf"><div class="ic">📕</div>
        <div class="main" data-act="openPdf" data-id="${p.id}"><div class="t">${esc(p.name)}</div><div class="s">${groesseText(p.size)} · ${fmtDate(new Date(p.added).toISOString().slice(0, 10), { day: "numeric", month: "short" })}</div></div>
        <button type="button" class="del" data-act="deletePdf" data-id="${p.id}" aria-label="PDF löschen">✕</button></div>`).join("")}</div>`
      : `<p class="note">${stuPdf.loading ? "Lade…" : stuPdf.error ? "Auf diesem Gerät kann nichts gespeichert werden." : "Noch keine PDFs in diesem Modul."}</p>`}
    <p class="note" style="margin-top:8px">${cloudMoeglich(store) ? "☁️ Die PDFs werden über euer Firebase mit deinen anderen Geräten abgeglichen (bis 15 MB je Datei)." : "🔒 Ohne Verbindung zu Firebase bleiben die PDFs nur auf diesem Gerät."}</p>

    <div class="section-title">Auswertung von Claude <button type="button" data-act="auswertungEinfuegen" data-id="${m.id}">＋ Einfügen</button></div>
    ${stuAuswertungen(m.id)}
    <div class="card" style="margin-top:12px">
      <p class="note" style="padding:0;margin:0 0 10px">Ein Tipp genügt: Claude auf deinem Mac liest die PDFs und trägt das Ergebnis hier ein. Am Handy angefragt, passiert das, sobald das Dashboard am Mac die Home App geöffnet hat.</p>
      <div class="row2"><button type="button" class="btn" data-act="auswertungAnfragen" data-id="${m.id}" data-art="Zusammenfassung">Zusammenfassung</button><button type="button" class="btn" data-act="auswertungAnfragen" data-id="${m.id}" data-art="Prüfungsvorbereitung">Prüfungsvorbereitung</button></div>
      <button type="button" class="btn full" style="margin-top:8px" data-act="auswertungAnfragen" data-id="${m.id}" data-art="Prüfungsinfo aus Modulbeschreibung">Prüfungsinfo aus Modulbeschreibung</button>
      ${store.list("modulauftraege").filter(a => a.modulId === m.id && a.status === "offen" && a.art !== "Kategorien").map(stuAnfrageZeile).join("")}
    </div>

    ${stuKategorien(m)}

    <div class="section-title">Lernen</div>
    <div class="card">
      <p class="note" style="padding:0;margin:0 0 12px">Claude fragt dich auf Basis deiner PDFs ab und beachtet dabei deine Sonderanweisungen.</p>
      <button type="button" class="btn primary full" data-act="lernenMitClaude" data-id="${m.id}" ${list.length ? "" : "disabled"}>Mit Claude lernen</button>
      <button type="button" class="btn full" style="margin-top:8px" data-act="kopiereLernauftrag" data-id="${m.id}">Lernauftrag kopieren</button>
    </div>`;
}
// ---------- Automatisch auswerten: das Dashboard am Mac reicht die PDFs an das Claude auf dem Mac weiter ----------
const stuClaude = () => window.webkit?.messageHandlers?.claudeModul;
const stuIstBeschreibung = name => /^modul(beschreibung|handbuch)?(?![a-zäöü])/i.test(name || "");
const stuLaeuft = new Set(), stuFehler = new Set();
let stuArbeitet = false, stuTimer = null;
// Fortschritt der laufenden Anfrage: bis 40 % geschätzt (Vorbereiten, Lesen), danach meldet das Dashboard den echten Stand.
// Ältere Dashboard-Versionen melden nichts, dann bleibt es bei der Schätzung.
const stuFort = { pct: 0, gemeldet: 0, text: "", seit: 0, leseDauer: 30, ab: 0 };
function stuFortHtml() {
  const sek = Math.max(0, Math.round((Date.now() - stuFort.seit) / 1000));
  return `<div class="stu-fort-kopf"><span>${stuFort.text}</span><b>${stuFort.pct} %</b></div>
    <div class="stu-fort-balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stuFort.pct}"><i style="width:${stuFort.pct}%"></i></div>
    <div class="stu-fort-zeit">läuft seit ${Math.floor(sek / 60)}:${pad(sek % 60)} Min</div>`;
}
function stuFortZeigen(pct, text) {
  if (pct != null) stuFort.pct = Math.max(stuFort.pct, Math.min(100, Math.round(pct)));
  if (text) stuFort.text = text;
  const el = document.getElementById("stu-fort");
  if (el) el.innerHTML = stuFortHtml();
}
window.stuFortschritt = p => { stuFort.gemeldet = p; stuFortZeigen(p, p > 40 ? "Claude schreibt" : "Claude liest"); };
async function stuClaudeFragen(a, m, pdfs, extra = {}) {
  Object.assign(stuFort, { pct: 0, gemeldet: 0 });
  const dateien = [];
  for (const p of pdfs) {
    dateien.push({ name: p.name, b64: await b64(p.blob) });
    stuFortZeigen(10 * dateien.length / pdfs.length, "PDFs werden vorbereitet");
  }
  stuFort.ab = Date.now();
  stuFort.leseDauer = 15 + 3 * pdfs.reduce((n, p) => n + p.size, 0) / 1048576;
  stuFortZeigen(10, "Claude liest");
  // Schätzung nähert sich 39 %, ohne sie zu erreichen, solange noch keine echte Meldung da ist
  const takt = setInterval(() => stuFortZeigen(stuFort.gemeldet ? null : 10 + 29 * (1 - Math.exp(-(Date.now() - stuFort.ab) / 1000 / stuFort.leseDauer))), 1000);
  let text;
  try { text = await stuClaude().postMessage({ art: a.art, modul: m.name, hinweise: m.notes || "", pdfs: dateien, ...extra }); }
  finally { clearInterval(takt); }
  stuFortZeigen(100, "Fertig");
  return text;
}
async function stuBearbeite(a) {
  const m = store.get("studium", a.modulId); if (!m) return;
  let pdfs = await pdfsListe(m.id);
  if (cloudMoeglich(store)) pdfs = pdfs.concat(await cloudRunter(store, m.id, pdfs));
  const info = a.art.startsWith("Prüfungsinfo");
  if (info && pdfs.some(p => stuIstBeschreibung(p.name))) pdfs = pdfs.filter(p => stuIstBeschreibung(p.name));
  if (!info && pdfs.some(p => !stuIstBeschreibung(p.name))) pdfs = pdfs.filter(p => !stuIstBeschreibung(p.name));
  if (!pdfs.length) throw new Error("In diesem Modul liegt noch kein PDF.");
  if (a.art === "Kategorien") return stuBearbeiteKategorien(a, m, pdfs);
  const text = await stuClaudeFragen(a, m, pdfs);
  if (!store.get("modulauftraege", a.id)) return; // inzwischen zurückgezogen
  if (info) store.update("studium", m.id, { pruefinfo: text });
  else store.add("modulauswertungen", { modulId: m.id, titel: a.art, text });
  store.remove("modulauftraege", a.id);
  toast(`${a.art} eingetragen ✓`);
}
// Offene Anfragen nacheinander abarbeiten, auch solche, die am Handy angelegt wurden
async function stuPruefeAuftraege() {
  if (!stuClaude() || stuArbeitet || !store.allLoaded) return;
  const a = store.list("modulauftraege", "createdAt", false).find(x => x.status === "offen" && !stuFehler.has(x.id) && store.get("studium", x.modulId));
  if (!a) return;
  stuArbeitet = true; stuLaeuft.add(a.id);
  Object.assign(stuFort, { pct: 0, gemeldet: 0, text: "PDFs werden geholt", seit: Date.now() }); render();
  try { await stuBearbeite(a); }
  catch (e) { console.error(e); stuFehler.add(a.id); toast(String(e?.message || e)); }
  stuArbeitet = false; stuLaeuft.delete(a.id); render();
  stuSpaeterPruefen();
}
function stuSpaeterPruefen() { clearTimeout(stuTimer); stuTimer = setTimeout(stuPruefeAuftraege, 800); }
store.onChange(() => stuSpaeterPruefen());
setTimeout(stuPruefeAuftraege, 4000);

async function stuAnClaude(m, pdfs, kat) {
  const text = stuLernAuftrag(m, pdfs, kat);
  const files = pdfs.map(p => new File([p.blob], p.name, { type: "application/pdf" }));
  try {
    if (files.length && navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, text }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); } catch { }
  toast("Auftrag kopiert 📋 In Claude einfügen");
}
const modulActions = {
  auswertungAnfragen(ds) {
    if (stuPdf.modulId === ds.id && !stuPdf.loading && !stuPdf.list.length) { toast("Lade erst ein PDF hoch"); return; }
    const alt = store.list("modulauftraege").find(a => a.modulId === ds.id && a.art === ds.art && a.status === "offen");
    if (alt) { stuFehler.delete(alt.id); toast(stuClaude() ? "Claude versucht es noch einmal…" : "Ist schon angefragt"); stuSpaeterPruefen(); return; }
    store.add("modulauftraege", { modulId: ds.id, art: ds.art, status: "offen" });
    toast(stuClaude() ? "Claude liest die PDFs…" : "Angefragt. Wird am Mac im Dashboard bearbeitet ⏳");
  },
  auftragWeg(ds) { store.remove("modulauftraege", ds.id); },
  auswertungWeg(ds) { ask("Auswertung löschen?", "Löschen", () => store.remove("modulauswertungen", ds.id)); },
  auswertungEinfuegen(ds) {
    openSheet("Auswertung einfügen", `
      <label class="field"><span>Titel</span><input class="input" name="titel" placeholder="z. B. Zusammenfassung Kapitel 1–3" required></label>
      <textarea class="input" name="text" rows="8" placeholder="Text von Claude hier einfügen" required></textarea>
      <button class="btn primary full" style="margin-top:10px">Speichern</button>`, {
      onSubmit(d) { if (!d.titel.trim() || !d.text.trim()) return false; store.add("modulauswertungen", { modulId: ds.id, titel: d.titel.trim(), text: d.text.trim() }); toast("Gespeichert"); }
    });
  },
  openPdf(ds) {
    const p = stuPdf.list.find(x => x.id === ds.id); if (!p) return;
    const url = URL.createObjectURL(p.blob);
    if (!window.open(url, "_blank")) location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  },
  deletePdf(ds) {
    const p = stuPdf.list.find(x => x.id === ds.id); if (!p) return;
    ask(`„${esc(p.name)}“ löschen?`, "Löschen", async () => { try { await pdfLoeschen(p.id); if (cloudMoeglich(store)) cloudWeg(store, p.id).catch(console.error); stuPdf.list = stuPdf.list.filter(x => x.id !== p.id); } catch { toast("Löschen hat nicht geklappt"); } render(); });
  },
  async kopiereLernauftrag(ds) {
    const m = store.get("studium", ds.id); if (!m) return;
    try { await navigator.clipboard.writeText(stuLernAuftrag(m, stuPdf.list)); toast("Lernauftrag kopiert 📋"); } catch { toast("Kopieren nicht möglich"); }
  },
  // Teilen-Menü mit PDFs und Auftrag, dort „Claude“ wählen; sonst Auftrag kopieren
  lernenMitClaude(ds) {
    const m = store.get("studium", ds.id); if (m) return stuAnClaude(m, stuPdf.list);
  }
};
Object.assign(actions, modulActions);
// Upload per Auswahl-Dialog und per Drag-and-drop
document.addEventListener("change", e => {
  const el = e.target;
  if (el instanceof HTMLInputElement && el.dataset.stufile) { stuAddFiles(el.dataset.stufile, el.files); el.value = ""; }
  if (el instanceof HTMLTextAreaElement && el.dataset.stuinfo) {
    const m = store.get("studium", el.dataset.stuinfo);
    if (m && (m.pruefinfo || "") !== el.value.trim()) { store.update("studium", m.id, { pruefinfo: el.value.trim() }); toast("Prüfungsinfo gespeichert"); }
  }
  if (el instanceof HTMLTextAreaElement && el.dataset.stunotes) {
    const m = store.get("studium", el.dataset.stunotes);
    if (m && (m.notes || "") !== el.value) { store.update("studium", m.id, { notes: el.value.trim() }); toast("Sonderanweisungen gespeichert"); }
  }
});
["dragenter", "dragover"].forEach(t => document.addEventListener(t, e => {
  const z = e.target.closest?.("[data-drop]"); if (!z) return;
  e.preventDefault(); z.classList.add("over");
}));
document.addEventListener("dragleave", e => { const z = e.target.closest?.("[data-drop]"); if (z && !z.contains(e.relatedTarget)) z.classList.remove("over"); });
document.addEventListener("drop", e => {
  const z = e.target.closest?.("[data-drop]");
  if (!z) { if (e.dataTransfer?.types?.includes("Files") && (location.hash || "").startsWith("#/studium/modul/")) e.preventDefault(); return; }
  e.preventDefault(); z.classList.remove("over");
  stuAddFiles(z.dataset.drop, e.dataTransfer.files);
});

// ============================================================
//  Laufende Katzen: ab und zu läuft eine Katze über die Startseite
// ============================================================
function sideCat(o) {
  const f = o.fur, dark = !!o.bib, white = "#F6F3F0", paw = dark ? white : f;
  const edge = dark ? "" : ` stroke="${o.stroke || "#d9dbe3"}" stroke-width="1"`;
  const leg = (x, cls) => `<g class="leg ${cls}"><path d="M${x} 32 L${x} 49" stroke="${f}" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="${x + 1}" cy="50" rx="3.6" ry="2.2" fill="${paw}"/></g>`;
  return `<svg width="84" height="54" viewBox="0 0 90 58" aria-hidden="true">
    <path class="walk-tail" d="M22 27 C9 24 6 10 13 4" fill="none" stroke="${f}" stroke-width="5.5" stroke-linecap="round"/>
    ${leg(27, "leg-b hind")}${leg(59, "leg-a front")}
    <g class="sc-body"><ellipse cx="44" cy="29" rx="24" ry="11" fill="${f}"${edge}/></g>
    ${leg(33, "leg-a hind")}${leg(65, "leg-b front")}
    <g class="sc-head">
      ${dark ? `<ellipse cx="63" cy="33" rx="6.5" ry="7" fill="${white}"/>` : ""}
      <path d="M62 13 L62 1 L70 9 Z M73 10 L78 0 L81 12 Z" fill="${f}"${edge}/>
      <path d="M63.5 10 L63.8 4.5 L67.5 8.5 Z M74.5 9.5 L77.5 4 L79 10.5 Z" fill="${o.ear}"/>
      <circle cx="71" cy="19" r="11" fill="${f}"${edge}/>
      ${o.muzzle ? `<ellipse cx="77.5" cy="27.4" rx="3" ry="1.9" fill="${o.muzzle}"/>` : ""}
      <path class="sc-tongue" d="M78.5 26 Q80 31 82.5 27.5" fill="#F28AA0" stroke="#D9667E" stroke-width=".5"/>
      <g class="sc-eye"><ellipse cx="76" cy="17.5" rx="2.4" ry="2.8" fill="${o.eye}"/><ellipse cx="76.5" cy="17.5" rx="0.8" ry="2.2" fill="#111"/></g>
      <path d="M81 21 l1.8 1 -1.8 1 z" fill="${o.nose}"/>
      <path d="M78 23 l9 -1 M78 24.5 l9 1" stroke="${o.whisker}" stroke-width="0.6" stroke-linecap="round"/>
    </g>
  </svg>`;
}
let catWalkTimer = null;
function scheduleCatWalk(delay) { clearTimeout(catWalkTimer); catWalkTimer = setTimeout(catWalk, delay); }
function catWalk(which) {
  const onHome = !(location.hash || "#/").split("/")[1] && settings().nameA;
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (onHome && !document.hidden && !calm && !document.querySelector(".walk-cat")) {
    const i = Number.isInteger(which) ? which : Math.floor(Math.random() * OUR_CATS.length), c = OUR_CATS[i];
    const el = document.createElement("div");
    el.className = "walk-cat";
    el.innerHTML = `${sideCat(c)}<span class="walk-name">${esc(c.name)}</span>`;
    el.style.animationDuration = `${9 + Math.random() * 4}s`;
    document.body.appendChild(el);
    el.addEventListener("animationend", e => { if (e.target === el) el.remove(); });
  }
  if (!Number.isInteger(which)) scheduleCatWalk(25000 + Math.random() * 30000);
}
scheduleCatWalk(5000);

// ============================================================
//  Katzennapf (Annas Startseite): ab und zu springt eine Katze von der Wolke,
//  läuft zum Napf, frisst/trinkt und geht wieder zurück
// ============================================================
function napfSvg() {
  // zwei Ebenen: hinten Napfinneres (Futter/Wasser), vorne die Napfwand – dazwischen taucht die Katze mit dem Gesicht ein
  const kib = [[13, 13.5, 2.4, "#8A5A3B"], [18, 12.6, 2.4, "#9C6644"], [23, 13.6, 2.4, "#8A5A3B"], [27.5, 12.8, 2.2, "#9C6644"], [16, 15.2, 2, "#7A4E33"], [21.5, 15.4, 2, "#9C6644"], [10, 15, 1.8, "#9C6644"], [26, 15.3, 1.9, "#7A4E33"]];
  return `<button type="button" class="ph-napf" data-act="napfTap" aria-label="Katzennapf: eine Katze zum Essen schicken">
    <svg class="napf-back" width="78" height="34" viewBox="0 0 78 34" aria-hidden="true">
      <ellipse cx="39" cy="30" rx="37" ry="4" fill="#1F2A44" opacity=".12"/>
      <ellipse cx="20" cy="14" rx="16" ry="4" fill="#E5574F"/><ellipse cx="20" cy="14.4" rx="14.2" ry="3.3" fill="#A8322D"/>
      <g class="napf-food">${kib.map(([x, y, r, c]) => `<circle class="kib" cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("")}</g>
      <ellipse cx="58" cy="14" rx="16" ry="4" fill="#4F86C6"/><ellipse cx="58" cy="14.4" rx="14.2" ry="3.3" fill="#9FD3F5"/>
      <path d="M52 13.6 Q56 12.6 60 13.6" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>
      <ellipse class="napf-ripple r1" cx="61" cy="14.6" rx="4" ry="1.1" fill="none" stroke="#fff" stroke-width=".8"/>
      <ellipse class="napf-ripple r2" cx="61" cy="14.6" rx="4" ry="1.1" fill="none" stroke="#fff" stroke-width=".8"/>
    </svg>
    <svg class="napf-front" width="78" height="34" viewBox="0 0 78 34" aria-hidden="true">
      <path d="M4 14 A16 4 0 0 0 36 14 L32 29 Q31 31 28 31 H12 Q9 31 8 29 Z" fill="#E5574F"/>
      <path d="M5.8 14 A14.2 3.3 0 0 0 34.2 14" fill="none" stroke="#F27B73" stroke-width="1.2"/>
      <path d="M42 14 A16 4 0 0 0 74 14 L70 29 Q69 31 66 31 H50 Q47 31 46 29 Z" fill="#4F86C6"/>
      <path d="M43.8 14 A14.2 3.3 0 0 0 72.2 14" fill="none" stroke="#7AA6DA" stroke-width="1.2"/>
      <text x="20" y="26" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="8" fill="#fff">Mjam</text>
    </svg></button>`;
}
let napfTimer = null, napfBusy = false;
function scheduleNapf(delay) { clearTimeout(napfTimer); napfTimer = setTimeout(() => { napfVisit(); scheduleNapf(30000 + Math.random() * 30000); }, delay); }
function napfVisit(which) {
  const row = document.querySelector(".ph-catrow"), napf = row && row.querySelector(".ph-napf");
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!row || !napf || napfBusy || document.hidden || calm || !row.animate) return;
  const btns = [...row.querySelectorAll(".rc-btn")];
  const i = Number.isInteger(which) ? which : Math.floor(Math.random() * btns.length), btn = btns[i];
  if (!btn) return;
  napfBusy = true;
  const r0 = row.getBoundingClientRect(), rb = btn.getBoundingClientRect(), rn = napf.getBoundingClientRect();
  const W = 60, H = 39; // Größe der laufenden Katze
  const sx = rb.left - r0.left + rb.width / 2 - W / 2, sy = rb.bottom - r0.top - H;
  const gy = r0.height - H - 1;                       // Boden neben der Wolke
  const drink = Math.random() < .45;
  const ex = rn.left - r0.left + (drink ? 57 : 20) - W * .83; // Maul über Wasser oder Futter
  const ey = gy - 8;                                   // steht hinter dem Napf
  const el = document.createElement("div");
  el.className = "napf-cat";
  el.innerHTML = sideCat(OUR_CATS[i]);
  el.style.left = "0px"; el.style.top = "0px";
  btn.style.visibility = "hidden";
  row.appendChild(el);
  const pos = (x, y, flip) => `translate(${x}px, ${y}px) scaleX(${flip ? -1 : 1})`;
  const hop = 700, walk = Math.max(900, Math.abs(ex - sx) * 22), eat = (drink ? 5500 : 7000) + Math.random() * 2500;
  const total = hop * 2 + walk * 2 + eat, t = ms => ms / total;
  const midX = sx + Math.min(40, (ex - sx) / 2);
  const a = el.animate([
    { offset: 0, transform: pos(sx, sy, false), opacity: 0 },
    { offset: t(150), transform: pos(sx, sy, false), opacity: 1 },
    { offset: t(hop * .5), transform: pos((sx + midX) / 2, sy - 16, false) },
    { offset: t(hop), transform: pos(midX, gy, false) },
    { offset: t(hop + walk), transform: pos(ex, ey, false) },
    { offset: t(hop + walk + eat - 250), transform: pos(ex, ey, false) },
    { offset: t(hop + walk + eat), transform: pos(ex, ey, true) },
    { offset: t(hop + walk * 2 + eat), transform: pos(midX, gy, true) },
    { offset: t(hop * 1.5 + walk * 2 + eat), transform: pos((sx + midX) / 2, sy - 16, true) },
    { offset: t(total - 150), transform: pos(sx, sy, true), opacity: 1 },
    { offset: 1, transform: pos(sx, sy, true), opacity: 0 }
  ], { duration: total, easing: "linear", fill: "forwards" });
  // Am Napf: anhalten, schnuppern, hinkauern und fressen bzw. Wasser schlecken, danach Maul lecken
  const t0 = hop + walk, timers = [], at = (ms, fn) => timers.push(setTimeout(fn, t0 + ms));
  const state = st => { el.dataset.st = st; };
  at(0, () => state("stand"));
  at(350, () => state("sniff"));
  at(1200, () => { state(drink ? "drink" : "eat"); if (drink) napf.classList.add("drinking"); });
  if (!drink) {
    // ab und zu verschwindet ein Bröckchen; ist der Napf fast leer, wird beim nächsten Mal aufgefüllt
    const kibs = [...napf.querySelectorAll(".kib:not(.gone)")];
    if (kibs.length <= 2) napf.querySelectorAll(".kib").forEach(k => k.classList.remove("gone"));
    [1, 2].forEach(n => at(1200 + n * (eat - 2600) / 3, () => { const k = napf.querySelector(".kib:not(.gone)"); k && k.classList.add("gone"); }));
  }
  at(eat - 1400, () => { state("lick"); napf.classList.remove("drinking"); });
  at(eat - 600, () => state("stand"));
  at(eat - 200, () => { delete el.dataset.st; });
  const done = () => { timers.forEach(clearTimeout); napf.classList.remove("drinking"); el.remove(); btn.style.visibility = ""; napfBusy = false; };
  a.onfinish = done; a.oncancel = done;
  // Wird die Seite neu gezeichnet, ist die Reihe weg: dann einfach aufräumen
  const watch = setInterval(() => { if (!row.isConnected) { clearInterval(watch); a.cancel(); } else if (!el.isConnected) clearInterval(watch); }, 1000);
}
scheduleNapf(12000);

// ============================================================
//  Router & Rendern
// ============================================================
let pendingRender = false, rendering = false;
function render(nurWennNeu = false) {
  if (spinning) { pendingRender = true; return; }
  if (rendering) return; // Änderungen während des Zeichnens fließen schon mit ein
  rendering = true;
  try { renderNow(nurWennNeu === true); } finally { rendering = false; }
}
// Änderungen vom Server kommen oft in Schüben (beim Start eine pro Liste). Sie werden gesammelt und erst
// gezeichnet, wenn gerade niemand tippt, scrollt oder die Seite wechselt. Sonst ruckelt es oder ein Tipp geht verloren.
let baldTimer = 0, gescrollt = 0;
addEventListener("scroll", () => { gescrollt = performance.now(); }, { passive: true });
function renderBald() {
  if (baldTimer) return;
  const ab = performance.now();
  const versuch = () => {
    const jetzt = performance.now(), stoert = window.tippenAktiv?.() || jetzt - gescrollt < 150;
    if (stoert && jetzt - ab < 3000) { baldTimer = setTimeout(versuch, 60); return; }
    baldTimer = 0;
    render(true);
  };
  baldTimer = setTimeout(versuch, 50);
}
let letztesHtml = "";
function renderNow(nurWennNeu) {
  const app = $("#app");
  // Eingaben, die gerade getippt werden, beim Neuzeichnen behalten
  const active = document.activeElement;
  const keep = active && active.id && app.contains(active) ? { id: active.id, value: active.value } : null;

  applyTheme();
  const [, area = "", tab, id, sub] = (location.hash || "#/").split("/");
  if (settings().nameA && !store.needsHousehold()) cleanDuplicates();
  let html;
  if (store.needsHousehold()) html = viewHousehold();
  else if (store.mode === "cloud" && store.status === "verbinde…") html = `<div class="empty" style="padding-top:40vh"><span class="e">💞</span>Verbinde…</div>`;
  else if (!settings().nameA && cloudBackup.pending) html = `<div class="empty" style="padding-top:40vh"><span class="e">☁️</span>Lade eure Daten…</div>`;
  else if (!settings().nameA) html = viewSetup();

  else if (area === "geld") html = viewGeld();
  else if (area === "essen") html = viewEssen(tab, id);
  else if (area === "sport") html = viewSport(tab);
  else if (area === "freizeit") html = viewFreizeit(tab, id, sub);
  else if (area === "wohnung") html = tab === "vertraege" ? viewVertraege() : tab === "gas" || tab === "strom" ? viewEnergie(tab) : viewWohnung();
  else if (area === "ausbildung") { ensureLernCats(); html = viewAusbildung(); }
  else if (area === "katzen") html = viewKatzen();
  else if (area === "studium" && !isAnna()) html = viewStudium(tab, id);
  else if (area === "ernaehrung" && !isAnna()) html = viewErnaehrung(tab);
  else html = viewHome();
  // Nichts Sichtbares geändert: Seite stehen lassen (data-until ist nur die Uhr der Katzen)
  const vergleich = html.replace(/ data-until="\d+"/g, "");
  if (nurWennNeu && vergleich === letztesHtml) { if (themesSheet.refresh) themesSheet.refresh(); return; }
  letztesHtml = vergleich;
  const catScroll = app.querySelector(".td-cats")?.scrollLeft || 0; // Kategorie-Reihe nicht zurückspringen lassen
  app.innerHTML = html;
  const catRow = app.querySelector(".td-cats");
  if (catRow) catRow.scrollLeft = catScroll;

  if (keep) {
    const el = document.getElementById(keep.id);
    if (el) { el.value = keep.value; el.focus(); }
  }
  drawWheel();
  if (themesSheet.refresh) themesSheet.refresh();
  if (area === "geschenk" && settings().nameA) openGift();
}

// ============================================================
//  Automatische Sicherung auf dem Claude-Server (nur in der Vorschau)
//  Der ganze Datenstand liegt als ein Dokument im db des Artifacts,
//  damit nichts verloren geht, wenn der Browser-Speicher geleert wird.
// ============================================================
const cloudBackup = { db: null, ref: null, pending: false, status: "", at: 0, lastJson: "", busy: false, again: false, timer: null, applying: false };
const backupJson = () => JSON.stringify(store.data);
async function startCloudBackup() {
  if (store.mode !== "local" || !window.claude || typeof window.claude.use !== "function") return;
  cloudBackup.pending = true; render();
  const giveUp = setTimeout(() => { if (cloudBackup.pending) { cloudBackup.pending = false; render(); } }, 10000);
  let db = null;
  try { db = await window.claude.use("db"); } catch { }
  if (!db) { cloudBackup.pending = false; clearTimeout(giveUp); render(); return; }
  cloudBackup.db = db;
  cloudBackup.ref = db.doc("zuhause/daten");
  cloudBackup.ref.onSnapshot(snap => {
    clearTimeout(giveUp);
    const localAt = +(safeLS.get("zuhause-saved-at") || 0);
    const hasLocal = !!settings().nameA;
    if (snap.exists && !snap.metadata.hasPendingWrites) {
      const d = snap.data() || {};
      if (d.json && d.json !== backupJson() && (d.savedAt > localAt || !hasLocal)) {
        try {
          cloudBackup.applying = true;
          store.replaceAll(JSON.parse(d.json));
          safeLS.set("zuhause-saved-at", String(d.savedAt));
          cloudBackup.lastJson = d.json;
          if (!cloudBackup.status) toast("Eure Daten wurden aus der Sicherung geladen ☁️");
        } catch { } finally { cloudBackup.applying = false; }
      }
      cloudBackup.at = Math.max(cloudBackup.at, d.savedAt || 0);
    }
    const first = !cloudBackup.status;
    cloudBackup.status = "ok";
    if (cloudBackup.pending) { cloudBackup.pending = false; }
    if (first && hasLocal && (!snap.exists || localAt > cloudBackup.at)) scheduleBackup(0);
    render();
  }, () => { cloudBackup.status = "err"; cloudBackup.pending = false; clearTimeout(giveUp); render(); });
}
function scheduleBackup(delay = 1500) {
  if (!cloudBackup.ref || cloudBackup.status === "err") return;
  clearTimeout(cloudBackup.timer);
  cloudBackup.timer = setTimeout(runBackup, delay);
}
async function runBackup() {
  if (cloudBackup.busy) { cloudBackup.again = true; return; }
  const json = backupJson();
  if (json === cloudBackup.lastJson) return;
  cloudBackup.busy = true;
  try {
    const savedAt = Date.now();
    await cloudBackup.ref.set({ json, savedAt });
    cloudBackup.lastJson = json; cloudBackup.at = savedAt; cloudBackup.status = "ok";
  } catch (e) {
    cloudBackup.status = e && e.code === "invalid_argument" && json.length > 250000 ? "big" : "err";
    if (e && e.code === "unavailable") { cloudBackup.status = "ok"; setTimeout(() => scheduleBackup(0), 3000 + Math.random() * 2000); }
  } finally {
    cloudBackup.busy = false;
    if (cloudBackup.again) { cloudBackup.again = false; scheduleBackup(0); }
  }
}
function backupLine() {
  if (!cloudBackup.db) return "";
  if (cloudBackup.status === "err") return `<p class="note warn">Die automatische Sicherung ist gerade nicht erreichbar. Deine Einträge liegen trotzdem auf diesem Gerät.</p>`;
  if (cloudBackup.status === "big") return `<p class="note warn">Die Daten sind zu groß für die automatische Sicherung. Bitte zusätzlich „Sichern“ nutzen.</p>`;
  return `<p class="note" style="padding:0">☁️ Automatisch gesichert${cloudBackup.at ? ` · zuletzt ${new Date(cloudBackup.at).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}. Öffnest du die Vorschau auf einem anderen Gerät, werden die Daten von hier geladen.</p>`;
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const scrollStand = new Map(), hashVon = url => url.split("#")[1] || "/";
const tiefe = url => (url.split("#")[1] || "").split("/").filter(Boolean).length;
window.addEventListener("hashchange", e => {
  const richtung = Math.sign(tiefe(e.newURL) - tiefe(e.oldURL));
  scrollStand.set(hashVon(e.oldURL), window.scrollY);
  const zeichnen = () => {
    closeSheet(true); document.querySelectorAll(".sheet-weg").forEach(el => el.remove());
    render();
    window.scrollTo(0, richtung < 0 ? scrollStand.get(hashVon(e.newURL)) || 0 : 0); // zurück: dort weiter, wo man war
  };
  if (window.seitenwechsel) seitenwechsel(zeichnen, richtung);
  else zeichnen();
});
store.onChange(vonAussen => {
  if (!cloudBackup.applying && store.mode === "local") { safeLS.set("zuhause-saved-at", String(Date.now())); scheduleBackup(); }
  if (vonAussen) renderBald(); else render();
  if (pendingRender && !spinning) { pendingRender = false; }
});
// nach dem Drehen nachholen
setInterval(() => { if (pendingRender && !spinning) { pendingRender = false; render(); } }, 300);

(async () => {
  try { await store.init(); }
  catch (err) { console.error(err); toast("Sync konnte nicht starten"); }
  render();
  if (sessionStorage.getItem("pull-neu")) pullAngekommen();
  startCloudBackup();
  countdownStarten(render);
  if (silvester() && document.querySelector(".sv-count, .sv-kalender")) setTimeout(() => feuerwerk(5), 600);
  if ("serviceWorker" in navigator && location.protocol === "https:") setupUpdates();
})();

// ============================================================
//  Update-Knopf: erscheint, sobald eine neue Version bereitliegt
// ============================================================
function showUpdateButton(worker) {
  if (document.getElementById("update-bar")) return;
  const bar = document.createElement("div");
  bar.id = "update-bar";
  bar.setAttribute("role", "status");
  bar.innerHTML = `<span class="ub-text"><b>Neue Version da</b><span>Tippe, um sie zu laden</span></span>
    <button type="button" class="ub-btn">Jetzt aktualisieren</button>
    <button type="button" class="ub-close" aria-label="Später">✕</button>`;
  bar.querySelector(".ub-close").addEventListener("click", () => bar.remove()); // kommt beim nächsten Öffnen wieder
  bar.querySelector(".ub-btn").addEventListener("click", e => {
    e.currentTarget.disabled = true; e.currentTarget.textContent = "Lädt…";
    worker.postMessage("update-jetzt");
    setTimeout(() => location.reload(), 3000); // Notfall, falls der Wechsel nicht gemeldet wird
  });
  document.body.appendChild(bar);
}
async function setupUpdates() {
  let reg;
  try { reg = await navigator.serviceWorker.register("sw.js"); } catch { return; }
  const hadController = !!navigator.serviceWorker.controller; // beim allerersten Start kein Knopf
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
  const offer = w => { if (w && navigator.serviceWorker.controller) showUpdateButton(w); };
  offer(reg.waiting);
  reg.addEventListener("updatefound", () => {
    const w = reg.installing;
    w && w.addEventListener("statechange", () => { if (w.state === "installed") offer(w); });
  });
  // regelmäßig und beim Zurückkehren in die App nach einer neuen Version schauen
  const check = () => reg.update().then(() => offer(reg.waiting)).catch(() => { });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
  setInterval(check, 30 * 60 * 1000);
}

// ============================================================
//  Herunterziehen zum Aktualisieren (die installierte App hat das auf dem iPhone nicht von selbst)
// ============================================================
const PULL_AB = 80; // so weit (in Pixeln, gedämpft) muss man ziehen
let pull = null;
// Eine Katze wacht beim Ziehen auf, während sich der Ring um sie füllt
const PULL_KATZE = `<div class="pull-kreis">
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <circle class="pull-spur" cx="32" cy="32" r="28"/><circle class="pull-ring" cx="32" cy="32" r="28" pathLength="100"/>
    <g class="pull-katze">
      <path class="pull-fell" d="M17 30 L18 15 L27 21 Q32 19.5 37 21 L46 15 L47 30 Q48 46 32 47 Q16 46 17 30 Z"/>
      <path class="pull-ohr" d="M20.5 23 L21 19 L24.5 21.5 Z M43.5 23 L43 19 L39.5 21.5 Z"/>
      <g class="pull-augen"><ellipse cx="25.5" cy="31" rx="3.6" ry="4"/><ellipse cx="38.5" cy="31" rx="3.6" ry="4"/></g>
      <g class="pull-pupillen"><ellipse cx="25.5" cy="31" rx="1.2" ry="3"/><ellipse cx="38.5" cy="31" rx="1.2" ry="3"/></g>
      <path class="pull-nase" d="M30 36.5 h4 l-2 2.4 z"/>
      <path class="pull-mund" d="M32 39 q-1.5 2.6 -4.5 1.2 M32 39 q1.5 2.6 4.5 1.2"/>
    </g>
  </svg></div><span class="pull-text"></span>`;
function pullAnzeige() {
  let a = document.getElementById("pull");
  if (!a) {
    a = document.body.appendChild(Object.assign(document.createElement("div"), { id: "pull", innerHTML: PULL_KATZE }));
    a.setAttribute("role", "status");
  }
  a.classList.remove("zurueck");
  return a;
}
function pullZeigen(weg, text, zustand = "") {
  const a = pullAnzeige(), t = a.querySelector(".pull-text");
  a.style.setProperty("--p", Math.min(1, weg / PULL_AB).toFixed(3));
  a.style.setProperty("--y", `${weg}px`);
  if (t.textContent !== text) t.textContent = text;
  a.classList.toggle("reif", zustand === "reif");
  a.classList.toggle("laedt", zustand === "laedt");
}
// Zu früh losgelassen: die Katze gleitet wieder hoch
function pullWeg() {
  const a = document.getElementById("pull");
  if (!a || a.classList.contains("zurueck")) return;
  a.classList.add("zurueck");
  a.style.setProperty("--p", 0); a.style.setProperty("--y", "0px");
  setTimeout(() => { if (a.classList.contains("zurueck")) a.remove(); }, 250);
}
function pullErlaubt(el) {
  if (window.scrollY > 0 || spinning || giftOpen || $("#sheet-root").childElementCount) return false;
  if (el.closest("input, textarea, select, canvas, #sheet-root, #update-bar, .gift-flug, .wheel-wrap")) return false;
  for (let n = el; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return false;
  return true;
}
const warte = ms => new Promise(ok => setTimeout(ok, ms));
// Seite weich einblenden
function sanftHinein() {
  app.classList.remove("raus", "rein");
  void app.offsetWidth; // Animation neu starten
  app.classList.add("rein");
  app.addEventListener("animationend", e => { if (e.target === app) app.classList.remove("rein"); }, { once: true });
}
function pullFertig(text) {
  pullZeigen(PULL_AB, text, "reif");
  setTimeout(pullWeg, 700);
}
// Neu geladen wird nur bei einer neuen Version. Daten sind ohnehin live, dafür reicht neu zeichnen.
async function neuLaden() {
  const start = Date.now();
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.update();
      const w = reg.installing; // neue Version wird gerade geladen: kurz darauf warten
      if (w) await new Promise(ok => { w.addEventListener("statechange", () => w.state !== "installing" && ok()); setTimeout(ok, 6000); });
      if (reg.waiting) {
        app.classList.add("raus");
        await warte(250);
        sessionStorage.setItem("pull-neu", document.body.dataset.theme || "miami"); // nach dem Neuladen weiter anzeigen
        reg.waiting.postMessage("update-jetzt");
        setTimeout(() => location.reload(), 3000);
        return;
      }
    }
  } catch { /* ohne Internet: nur neu zeichnen */ }
  await warte(Math.max(0, 700 - (Date.now() - start)));
  render();
  sanftHinein();
  pullFertig("Alles aktuell");
}
// Nach dem Neuladen: Katze steht noch da, bis die Daten da sind
async function pullAngekommen() {
  sessionStorage.removeItem("pull-neu");
  for (let i = 0; i < 50 && store.status === "verbinde…"; i++) await warte(100);
  sanftHinein();
  pullFertig("Neue Version geladen");
}
if (sessionStorage.getItem("pull-neu")) pullZeigen(PULL_AB, "Aktualisiert…", "laedt");
document.addEventListener("touchstart", e => {
  pull = e.touches.length === 1 && pullErlaubt(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, weg: 0 } : null;
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!pull) return;
  const dx = e.touches[0].clientX - pull.x, dy = e.touches[0].clientY - pull.y;
  // seitliches Wischen (z.B. To-dos) und Hochscrollen sind kein Ziehen
  if (!pull.weg && (Math.abs(dx) > 10 && Math.abs(dx) > dy || dy < -10)) { pull = null; return; }
  if (dy < 10 || window.scrollY > 0) { pull.weg = 0; pullWeg(); return; }
  pull.weg = Math.min(120, (dy - 10) * 0.5);
  const reif = pull.weg >= PULL_AB;
  pullZeigen(pull.weg, reif ? "Loslassen" : "Zum Aktualisieren ziehen", reif ? "reif" : "");
}, { passive: true });
document.addEventListener("touchend", () => {
  const reif = pull && pull.weg >= PULL_AB;
  pull = null;
  if (!reif) return pullWeg();
  pullZeigen(PULL_AB, "Aktualisiert…", "laedt");
  neuLaden();
});
document.addEventListener("touchcancel", () => { pull = null; pullWeg(); });
