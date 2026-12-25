// Weihnachtsschmuck für Annas Startseite: verschneiter Hügel mit Tannenbaum, darunter das Geschenk.
// Wird einmal gezeichnet; app.js blendet ihn nur in der Weihnachtszeit ein.
const rnd = (() => { let a = 2412; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
const z = n => +n.toFixed(1), MITTE = 90, GRUEN = ["#12402F", "#1B5A3F", "#2B7550", "#4C9468"];

// Zweige: vom Stamm nach außen hängend, mit einzelnen Nadeln; Etagen von unten nach oben
function zweige() {
  let aus = "";
  for (let e = 0; e < 9; e++) {
    const y = 186 - e * 18.5, breit = 74 * Math.pow(1 - e / 9.6, 0.92) + 3, pfade = ["", "", "", ""], n = 13 - e;
    for (let s = 0; s < 3; s++) for (let k = 0; k < n; k++) { // drei Lagen je Etage, vorn heller
      const w = (k + 0.5 + (rnd() - 0.5) * 0.5) / n * 2 - 1, l = breit * (1 - s * 0.2), ex = w * l, ey = 7 + 15 * (1 - w * w) + Math.abs(w) * 5 - s * 6 + rnd() * 3, x0 = w * 5, y0 = y - 13 - s * 3;
      for (let i = 1; i <= 12; i++) {
        const t = i / 12, x = MITTE + x0 + (ex - x0) * t, yy = y0 + (y + ey - y0) * (t * t * 0.75 + t * 0.25), r = Math.atan2(y + ey - y0, ex - x0), lang = 7.5 - t * 3;
        for (const q of [-0.75, 0.75]) { const a = r + q + (rnd() - 0.5) * 0.4; pfade[Math.min(3, s + (rnd() < 0.22 ? 1 : 0))] += `M${z(x)} ${z(yy)}l${z(Math.cos(a) * lang)} ${z(Math.sin(a) * lang)}`; }
      }
    }
    aus += `<path d="M${MITTE} ${z(y - 25)}Q${z(MITTE - breit * 0.45)} ${z(y - 8)} ${z(MITTE - breit * 0.9)} ${z(y + 9)}Q${MITTE} ${z(y + 26)} ${z(MITTE + breit * 0.9)} ${z(y + 9)}Q${z(MITTE + breit * 0.45)} ${z(y - 8)} ${MITTE} ${z(y - 25)}Z" fill="#0D3226"/>` + pfade.map((d, i) => `<path d="${d}" stroke="${GRUEN[i]}"/>`).join("");
  }
  return `<g fill="none" stroke-width="1.7" stroke-linecap="round">${aus}</g>`;
}

// Kugeln mit Katzenohren in den echten Fellfarben, dazu ein paar schlichte rote
const katzenKugel = (c, x, y) => { const auge = c.eye; return `<g><path d="M${x} ${y - 13}v-6" stroke="#E9C46A" stroke-width="1"/><path d="M${x - 8.5} ${y - 4}L${x - 8} ${y - 14}L${x - 1.5} ${y - 9}ZM${x + 8.5} ${y - 4}L${x + 8} ${y - 14}L${x + 1.5} ${y - 9}Z" fill="${c.fur}"/><circle cx="${x}" cy="${y}" r="10" fill="${c.fur}"/><path d="M${x + 9.4} ${y - 3.4}A10 10 0 0 1 ${x - 5} ${y + 8.7}A12 12 0 0 0 ${x + 9.4} ${y - 3.4}Z" fill="#1F2A44" opacity="${c.bib ? 0.5 : 0.16}"/><ellipse cx="${x - 3.6}" cy="${y - 0.5}" rx="1.9" ry="1.6" fill="${auge}"/><ellipse cx="${x + 3.6}" cy="${y - 0.5}" rx="1.9" ry="1.6" fill="${auge}"/><path d="M${x - 3.6} ${y - 1.9}v2.8M${x + 3.6} ${y - 1.9}v2.8" stroke="#111" stroke-width=".9"/><path d="M${x - 1.2} ${y + 2.6}h2.4l-1.2 1.4z" fill="#E88FA0"/>${c.bib ? `<path d="M${x - 3.5} ${y + 5.2}Q${x} ${y + 3.6} ${x + 3.5} ${y + 5.2}L${x} ${y + 9.6}Z" fill="#F6F3F0"/>` : ""}<ellipse cx="${x - 4}" cy="${y - 5.4}" rx="2.6" ry="1.4" fill="#fff" opacity=".75" transform="rotate(-28 ${x - 4} ${y - 5.4})"/></g>`; };
const kugel = (x, y, r = 6.2) => `<g><path d="M${x} ${y - r}v-4" stroke="#E9C46A" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#xm-rot)"/><ellipse cx="${x - r * 0.35}" cy="${y - r * 0.42}" rx="${z(r * 0.3)}" ry="${z(r * 0.2)}" fill="#fff" opacity=".8"/></g>`;

// Lichterkette: läuft in Bögen um den Baum, drei Gruppen funkeln versetzt
function kette() {
  const g = ["", "", ""]; let draht = "", k = 0;
  for (let e = 0; e < 6; e++) { const y = 176 - e * 26, b = 66 * Math.pow(1 - e / 6.9, 0.95), n = Math.max(2, 7 - e);
    draht += `M${z(MITTE - b)} ${y + 4}Q${MITTE} ${y + 24} ${z(MITTE + b)} ${y - 4}`;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = MITTE - b + 2 * b * t, yy = y + 4 - 8 * t + 32 * t * (1 - t) * 0.72; g[k++ % 3] += `<circle cx="${z(x)}" cy="${z(yy)}" r="8" fill="url(#xm-schein)"/><circle cx="${z(x)}" cy="${z(yy)}" r="1.9" fill="#FFF6D6"/>`; } }
  return { draht, lampen: `<g class="xm-licht">${g.map((s, i) => `<g style="animation-delay:-${i * 1.3}s">${s}</g>`).join("")}</g>` };
}
const LICHT = kette();
const stern = (() => { let d = ""; for (let i = 0; i < 10; i++) { const r = i % 2 ? 5.2 : 12.5, a = i * Math.PI / 5 - Math.PI / 2; d += `${i ? "L" : "M"}${z(MITTE + Math.cos(a) * r)} ${z(15 + Math.sin(a) * r)}`; } return `<path d="${d}Z" fill="#F7C948" stroke="#D99A1E" stroke-width=".8" stroke-linejoin="round"/>`; })();

const PAKET = `<svg class="xm-paket" width="96" height="88" viewBox="0 0 96 88" aria-hidden="true"><ellipse cx="49" cy="82" rx="42" ry="5" fill="#1F2A44" opacity=".16"/><path d="M12 38h72v40a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="#A81226"/><path d="M12 38h72v8H12z" fill="#7E0B1B"/><path d="M40 38h16v44H40z" fill="#F6EFE2"/><rect x="7" y="26" width="82" height="16" rx="3" fill="#C8172F"/><path d="M39 26h18v16H39z" fill="#FFFDF7"/><path d="M48 26C34 27 16 21 20 10 25-1 43 9 48 26Zm0 0c14 1 32-5 28-16C71-1 53 9 48 26Z" fill="#F6EFE2"/><path d="M48 26C38 24 26 19 27 13c3-5 15 2 21 13Zm0 0c10-2 22-7 21-13-3-5-15 2-21 13Z" fill="#D9CDB6"/><circle cx="48" cy="25" r="5.5" fill="#FFFDF7"/></svg>`;

let bild = "", an = true;
export const baumLichter = () => (an = !an);
export function weihnachtsSzene(katzen) {
  if (!bild) { // Baum als fertiges Bild (die vielen Nadeln bleiben so aus der Seite heraus), nur die Lichter liegen beweglich darüber
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 226" width="180" height="226"><defs><radialGradient id="xm-rot" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#F0485A"/><stop offset=".55" stop-color="#C8172F"/><stop offset="1" stop-color="#6E0817"/></radialGradient></defs>
    <ellipse cx="90" cy="214" rx="62" ry="8" fill="#1F2A44" opacity=".14"/><path d="M82 188h16l3 26H79z" fill="#5B3A26"/>${zweige()}<path d="${LICHT.draht}" fill="none" stroke="#0A2A20" stroke-width=".9"/>
    ${kugel(60, 172)}${kugel(118, 176)}${kugel(100, 128, 5.6)}${kugel(66, 112, 5.2)}${kugel(94, 62, 4.6)}
    ${[[36, 190], [142, 186], [74, 145], [112, 98]].map(([x, y], i) => katzenKugel(katzen[[0, 2, 3, 1][i]], x, y)).join("")}${stern}</svg>`;
    bild = `<img src="${URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))}" width="180" height="226" alt="" decoding="sync">
      <svg viewBox="0 0 180 226" width="180" height="226" aria-hidden="true"><defs><radialGradient id="xm-schein"><stop offset="0" stop-color="#FFD76A" stop-opacity=".85"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>${LICHT.lampen}</svg>`;
  }
  return `<section class="xm" aria-label="Weihnachtsbaum mit Geschenk">
    <svg class="xm-schnee" viewBox="0 0 358 96" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C54 10 118 12 176 26S300 40 358 14V96H0Z" class="xm-h1"/><path d="M0 62C70 40 150 46 214 56S320 58 358 46V96H0Z" class="xm-h2"/></svg>
    <button type="button" class="xm-geschenk" data-act="openGift">${PAKET}<b>Für dich</b><span>Tippe auf das Geschenk</span></button>
    <button type="button" class="xm-baum${an ? "" : " aus"}" data-act="baumLichter" aria-pressed="${an}" aria-label="Lichter am Baum">${bild}</button>
    <span class="xm-flocken" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 5) % 98}%;--g:${3 + (i * 7) % 4}px;animation-duration:${9 + (i * 5) % 7}s;animation-delay:-${(i * 3.7) % 15}s"></i>`).join("")}</span></section>`;
}
