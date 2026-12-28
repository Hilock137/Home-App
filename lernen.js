// PDF-Ablage fürs Studium: liegt nur auf diesem Gerät (IndexedDB), nie in Firebase oder sonst online.
// Pro Modul gibt es beliebig viele PDFs; Metadaten und Datei liegen zusammen in einem Eintrag.

const DB_NAME = "zuhause-pdfs", STORE = "pdfs";

function openDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error("kein IndexedDB")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: "id" });
      s.createIndex("modul", "modulId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const done = tx => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = tx.onabort = () => reject(tx.error); });
const result = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

export const istPdf = f => f && (f.type === "application/pdf" || /\.pdf$/i.test(f.name || ""));

export async function pdfsListe(modulId) {
  const db = await openDb();
  const rows = await result(db.transaction(STORE).objectStore(STORE).index("modul").getAll(modulId));
  return rows.sort((a, b) => (a.added || 0) - (b.added || 0));
}

export async function pdfHinzu(modulId, file, id) {
  const db = await openDb();
  const rec = { id, modulId, name: file.name || "Dokument.pdf", size: file.size, added: Date.now(), blob: file.slice(0, file.size, "application/pdf") };
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).put(rec);
  await done(tx);
  return rec;
}

export async function pdfLoeschen(id) {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).delete(id);
  await done(tx);
}

export async function pdfsDesModulsLoeschen(modulId) {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const idx = tx.objectStore(STORE).index("modul");
  const keys = await result(idx.getAllKeys(modulId));
  keys.forEach(k => tx.objectStore(STORE).delete(k));
  await done(tx);
}

// Speicher dauerhaft anfordern, damit iOS die PDFs nicht bei Platzmangel wegräumt
export function speicherDauerhaft() {
  try { navigator.storage?.persist?.(); } catch { /* nicht überall erlaubt */ }
}

export const groesseText = b => b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
