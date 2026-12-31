// Kategorien aus Skripten: reine Logik ohne Oberfläche und ohne Datenbank.

// Standardwerte, leicht änderbar
export const KAT_STATUS = [["offen", "Offen"], ["unsicher", "Unsicher"], ["sitzt", "Sitzt"]];
export const KAT_WICHTIG = [["hoch", "Hoch"], ["mittel", "Mittel"], ["niedrig", "Niedrig"]];

// Claude bekommt die PDFs in Päckchen, die unter der Grenze des Dashboards bleiben
export const KAT_PAKET_BYTES = 28 * 1048576;

const text = v => (typeof v === "string" ? v.trim() : "");
const gleich = name => text(name).toLowerCase().replace(/[^a-z0-9äöüß]+/g, "");

export function themaNeu(t, id, neu = false) {
  return { id, name: text(t.name), datei: text(t.datei), folien: text(t.folien),
    wichtig: KAT_WICHTIG.some(w => w[0] === t.wichtig) ? t.wichtig : "mittel", grund: text(t.grund), neu };
}

// Antwort von Claude: {kategorien: [{id, name, themen: [{name, datei, folien, wichtig, grund}]}]}
export function antwortLesen(roh) {
  let o;
  try { o = JSON.parse(roh); } catch { throw new Error("Claudes Antwort war nicht lesbar."); }
  if (!o || !Array.isArray(o.kategorien)) throw new Error("Claudes Antwort war nicht lesbar.");
  return o.kategorien.filter(k => k && text(k.name)).map(k => ({
    id: text(k.id), name: text(k.name),
    themen: (Array.isArray(k.themen) ? k.themen : []).filter(t => t && text(t.name))
  }));
}

// Liste der vorhandenen Kategorien für den Auftrag „aktualisieren“
export const vorhandenText = kats => kats.length
  ? JSON.stringify(kats.map(k => ({ id: k.id, name: k.name, themen: (k.themen || []).map(t => t.name) })))
  : "";

// Nur ergänzen: nichts wird gelöscht oder umbenannt. Gibt neue Kategorien und Änderungen an vorhandenen zurück.
// markieren = false beim ersten Erstellen (dann ist nicht alles „neu“).
export function einsortieren(vorhanden, antwort, newId, markieren = true) {
  const stand = vorhanden.map(k => ({ ...k, themen: [...(k.themen || [])] }));
  const bekannt = new Set(stand.flatMap(k => k.themen.map(t => gleich(t.name))));
  const dazu = [], geaendert = new Map();
  let sort = Math.max(0, ...stand.map(k => k.sort || 0));
  for (const a of antwort) {
    const themen = a.themen.filter(t => {
      const n = gleich(t.name);
      if (bekannt.has(n)) return false;
      bekannt.add(n);
      return true;
    }).map(t => themaNeu(t, newId(), markieren));
    let ziel = stand.find(k => a.id && k.id === a.id) || stand.find(k => gleich(k.name) === gleich(a.name));
    if (!ziel) {
      if (!themen.length) continue;
      ziel = { id: newId(), name: a.name, status: "offen", neu: markieren, sort: ++sort, themen };
      stand.push(ziel); dazu.push(ziel);
    } else if (themen.length) {
      ziel.themen.push(...themen);
      if (dazu.includes(ziel)) continue;
      const patch = { themen: ziel.themen };
      if (ziel.status === "sitzt") patch.status = ziel.status = "unsicher";
      geaendert.set(ziel.id, { ...geaendert.get(ziel.id), ...patch });
    }
  }
  return { dazu, geaendert: [...geaendert].map(([id, patch]) => ({ id, patch })) };
}

export function pakete(pdfs, max = KAT_PAKET_BYTES) {
  const out = [];
  let groesse = 0;
  for (const p of pdfs) {
    if (!out.length || groesse + p.size > max) { out.push([]); groesse = 0; }
    out[out.length - 1].push(p);
    groesse += p.size;
  }
  return out;
}

export function fortschrittText(kats) {
  if (!kats.length) return "";
  const zahl = s => kats.filter(k => k.status === s).length;
  return `${zahl("sitzt")} von ${kats.length} sitzen${zahl("unsicher") ? ` · ${zahl("unsicher")} unsicher` : ""}`;
}
