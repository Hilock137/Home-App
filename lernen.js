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

// ---------- Abgleich über Firebase (nur wenn die App mit dem Haushalt verbunden ist) ----------
// Metadaten: haushalte/<code>/pdfdateien/<id>, Inhalt in Stücken: haushalte/<code>/pdfteile/<id>_<n> (Base64).
// Diese beiden Sammlungen hängen bewusst nicht am normalen Datenstand, damit nicht jedes Gerät alle PDFs dauernd lädt.
const TEIL = 600000, MAX_CLOUD = 15 * 1048576;
export const cloudMoeglich = st => st.mode === "cloud" && !!st.db && !!st.household;
export const cloudZuGross = f => f.size > MAX_CLOUD;
export const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
const ref = (st, ...pfad) => st.fs.doc(st.db, "haushalte", st.household, ...pfad);

export async function cloudHoch(st, rec) {
  const { setDoc } = st.fs, teile = [];
  const text = await b64(rec.blob);
  for (let i = 0; i * TEIL < text.length; i++) teile.push(text.slice(i * TEIL, (i + 1) * TEIL));
  for (let i = 0; i < teile.length; i++) await setDoc(ref(st, "pdfteile", `${rec.id}_${i}`), { d: teile[i] });
  await setDoc(ref(st, "pdfdateien", rec.id), { modulId: rec.modulId, name: rec.name, size: rec.size, added: rec.added, teile: teile.length });
}
export async function cloudWeg(st, id) {
  const { getDoc, deleteDoc } = st.fs;
  const snap = await getDoc(ref(st, "pdfdateien", id));
  const n = snap.exists() ? snap.data().teile || 0 : 0;
  for (let i = 0; i < n; i++) await deleteDoc(ref(st, "pdfteile", `${id}_${i}`));
  await deleteDoc(ref(st, "pdfdateien", id));
}
// Holt PDFs des Moduls, die auf diesem Gerät noch fehlen
export async function cloudRunter(st, modulId, lokal) {
  const { getDocs, getDoc, query, collection, where } = st.fs;
  const snap = await getDocs(query(collection(st.db, "haushalte", st.household, "pdfdateien"), where("modulId", "==", modulId)));
  const neu = [];
  for (const d of snap.docs) {
    if (lokal.some(x => x.id === d.id)) continue;
    const m = d.data(); let text = "";
    for (let i = 0; i < (m.teile || 0); i++) text += (await getDoc(ref(st, "pdfteile", `${d.id}_${i}`))).data().d;
    const bin = atob(text), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const rec = { id: d.id, modulId, name: m.name, size: m.size, added: m.added, blob: new Blob([bytes], { type: "application/pdf" }) };
    const db = await openDb(), tx = db.transaction(STORE, "readwrite"); tx.objectStore(STORE).put(rec); await done(tx);
    neu.push(rec);
  }
  return neu;
}
