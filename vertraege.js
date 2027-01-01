// Rechnen für Wohnung → Verträge (Miete, Gas, Strom). Ohne Oberfläche, darum einzeln testbar.
export const ART = {
  miete: { name: "Mietvertrag", emoji: "🏠" },
  gas: { name: "Gas", emoji: "🔥", einheit: "m³" },
  strom: { name: "Strom", emoji: "⚡", einheit: "kWh" }
};
export const GAS_ZUSTANDSZAHL = 0.95, GAS_BRENNWERT = 11.3;

// Monatliche Kosten eines Vertrags: Miete = Kalt + Nebenkosten + Sonstiges, Gas/Strom = Abschlag
export const monatlich = (art, v) => !v ? 0 : art === "miete" ? (v.kalt || 0) + (v.neben || 0) + (v.sonst || 0) : (v.abschlag || 0);

const tag = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };

export const inKwh = (art, v, menge) => art === "gas" ? menge * (v?.zustandszahl || GAS_ZUSTANDSZAHL) * (v?.brennwert || GAS_BRENNWERT) : menge;

// Zählerstände → Abschnitte (neueste zuerst) und Hochrechnung aufs Jahr
export function verbrauch(art, v, staende) {
  const s = [...staende].sort((a, b) => a.date.localeCompare(b.date));
  const abschnitte = s.slice(1).map((z, i) => {
    const tage = tag(z.date) - tag(s[i].date), menge = z.wert - s[i].wert;
    return { von: s[i].date, bis: z.date, tage, menge, kwh: inKwh(art, v, menge), proTag: menge / tage };
  }).reverse();
  if (!abschnitte.length) return { abschnitte, gesamt: null };
  const tage = tag(s.at(-1).date) - tag(s[0].date), menge = s.at(-1).wert - s[0].wert;
  const kwh = inKwh(art, v, menge), jahrKwh = kwh / tage * 365;
  const kosten = v?.arbeitspreis ? jahrKwh * v.arbeitspreis / 100 + (v.grundpreis || 0) * 12 : null;
  return { abschnitte, gesamt: { tage, menge, kwh, jahrKwh, kosten, differenz: kosten != null && v.abschlag ? v.abschlag * 12 - kosten : null } };
}

// Ein neuer Stand muss zwischen den Ständen davor und danach liegen
export function standPasst(staende, date, wert) {
  return staende.every(z => z.date === date || (z.date < date ? z.wert <= wert : z.wert >= wert));
}

// Alle Boni aus Gas und Strom, nach Auszahlungsdatum
export const boniListe = vertraege => ["gas", "strom"]
  .flatMap(art => (vertraege[art]?.boni || []).map(b => ({ ...b, art })))
  .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));

// Einfügecode: {"art":"gas", "abschlag":…, "boni":[{"name":…,"amount":…,"date":"JJJJ-MM-TT"}]}
export function vertragAusCode(text) {
  let o;
  // iPhones ersetzen beim Einfügen manchmal gerade durch „schöne“ Anführungszeichen
  try { o = JSON.parse(String(text).replace(/[“”„]/g, '"').trim()); } catch { return null; }
  if (!o || !ART[o.art]) return null;
  const zahlen = ["kalt", "neben", "sonst", "kaution", "abschlag", "grundpreis", "arbeitspreis", "zustandszahl", "brennwert", "jahresverbrauch"];
  const texte = ["anbieter", "tarif", "beginn", "ende", "zaehlernr", "notiz"];
  const neu = { art: o.art };
  for (const k of zahlen) if (Number.isFinite(o[k])) neu[k] = o[k];
  for (const k of texte) if (typeof o[k] === "string" && o[k].trim()) neu[k] = o[k].trim();
  if (Array.isArray(o.boni)) neu.boni = o.boni.filter(b => b && Number.isFinite(b.amount)).map((b, i) => ({
    id: `${o.art}-code-${i}`, name: String(b.name || "Bonus"), amount: b.amount,
    date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : "", erhalten: !!b.erhalten
  }));
  return neu;
}
