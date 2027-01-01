// Datenspeicher: lokal (nur dieses Handy) oder Firebase (Sync zwischen beiden Handys).
// Jeder Eintrag ist ein eigenes Dokument, damit gleichzeitiges Bearbeiten nichts überschreibt.

export const COLLECTIONS = ["settings", "expenses", "shopping", "recipes", "themes", "weeks",
  "workouts", "trips", "ideas", "events", "chores", "choreDone", "todos", "todoCats", "meals", "sportplans", "lernthemen", "lerneinheiten", "lernkategorien", "katzenpflege", "katzenvorrat", "studium", "vertraege", "zaehler", "bewertungen", "modulauswertungen", "modulauftraege", "modulkategorien", "ernaehrung"];

const LOCAL_KEY = "zuhause-daten";
const HH_KEY = "zuhause-haushalt";
const FB_VERSION = "10.12.2";

const safeLS = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* z.B. privater Modus */ } },
  del(k) { try { localStorage.removeItem(k); } catch { } }
};
export { safeLS };

// Firestore kann keine verschachtelten Listen speichern (z.B. Rezept-Schritte),
// darum liegt jeder Eintrag als JSON-Text im Feld "j".
const toFs = item => { const { id: _drop, ...rest } = item; return { j: JSON.stringify(rest), t: Date.now() }; };
const fromFs = d => { if (d && typeof d.j === "string") { try { return JSON.parse(d.j); } catch { } } return d || {}; };

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

class Store {
  constructor() {
    this.data = Object.fromEntries(COLLECTIONS.map(c => [c, {}]));
    this.listeners = new Set();
    this.mode = "local";
    this.household = null;
    this.status = "lokal"; this.allLoaded = true;
  }

  onChange(fn) { this.listeners.add(fn); }
  // vonAussen: Änderung kommt vom Server, nicht von einem Tipp auf diesem Handy
  emit(vonAussen = false) { this.listeners.forEach(fn => fn(vonAussen)); }

  list(col, sortKey = "createdAt", desc = true) {
    const arr = Object.values(this.data[col] || {});
    arr.sort((a, b) => {
      const x = a[sortKey] ?? 0, y = b[sortKey] ?? 0;
      return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1);
    });
    return arr;
  }
  get(col, id) { return this.data[col]?.[id]; }

  // ---------- Start ----------
  get cloudConfigured() { return !!(window.APP_CONFIG && window.APP_CONFIG.firebase); }

  async init() {
    if (!this.cloudConfigured) {
      this.mode = "local";
      const raw = safeLS.get(LOCAL_KEY);
      if (raw) {
        try { Object.assign(this.data, JSON.parse(raw)); } catch { }
      }
      this.status = "lokal"; this.allLoaded = true;
      return;
    }
    // Einladungslink ?haushalt=CODE übernehmen
    const params = new URLSearchParams(location.search);
    const join = params.get("haushalt");
    if (join) {
      safeLS.set(HH_KEY, join.trim());
      safeLS.set("zuhause-ich", "b"); // wer per Einladung kommt, ist Person 2
      history.replaceState(null, "", location.pathname + location.hash);
    }
    this.household = safeLS.get(HH_KEY);
    this.mode = "cloud";
    if (this.household) await this.connect();
  }

  needsHousehold() { return this.mode === "cloud" && !this.household; }

  async setHousehold(code) {
    this.household = code.trim();
    safeLS.set(HH_KEY, this.household);
    await this.connect();
  }
  createHouseholdCode() {
    const abc = "abcdefghjkmnpqrstuvwxyz23456789";
    let s = "";
    const rnd = crypto.getRandomValues(new Uint8Array(20));
    rnd.forEach(n => s += abc[n % abc.length]);
    return s;
  }

  async connect() {
    this.allLoaded = false;
    this.status = "verbinde…";
    this.emit();
    try { await this._connect(); }
    catch (err) { console.error(err); this.status = "Sync-Fehler"; this.emit(); }
  }
  async _connect() {
    const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
    const [{ initializeApp }, auth, fs] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    const app = initializeApp(window.APP_CONFIG.firebase);
    const a = auth.getAuth(app);
    await auth.signInAnonymously(a);
    let db;
    try {
      db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
    } catch {
      db = fs.getFirestore(app);
    }
    this.fs = fs;
    this.db = db;
    const loaded = new Set();
    COLLECTIONS.forEach(col => {
      fs.onSnapshot(fs.collection(db, "haushalte", this.household, col), snap => {
        const obj = {};
        snap.forEach(d => obj[d.id] = { ...fromFs(d.data()), id: d.id });
        this.data[col] = obj;
        loaded.add(col);
        // erst wenn ALLE Listen einmal geladen sind, dürfen Standard-Einträge angelegt werden
        this.allLoaded = loaded.size === COLLECTIONS.length;
        // erst "fertig", wenn die Einstellungen da sind (sonst blitzt die Einrichtung auf)
        this.status = loaded.has("settings") ? "synchronisiert" : "verbinde…";
        this.emit(true);
      }, err => {
        console.error(err);
        this.status = "Sync-Fehler";
        this.emit();
      });
    });
  }

  // ---------- Schreiben ----------
  saveLocal() { safeLS.set(LOCAL_KEY, JSON.stringify(this.data)); }

  add(col, obj, id = newId()) {
    const item = { ...obj, id, createdAt: obj.createdAt ?? Date.now() };
    this.data[col][id] = item;
    if (this.mode === "cloud" && this.db) {
      this.fs.setDoc(this.fs.doc(this.db, "haushalte", this.household, col, id), toFs(item)).catch(e => this.writeError(e));
    } else this.saveLocal();
    this.emit();
    return id;
  }
  update(col, id, patch) {
    if (!this.data[col][id]) return;
    Object.assign(this.data[col][id], patch);
    if (this.mode === "cloud" && this.db) {
      this.fs.setDoc(this.fs.doc(this.db, "haushalte", this.household, col, id), toFs(this.data[col][id])).catch(e => this.writeError(e));
    } else this.saveLocal();
    this.emit();
  }
  remove(col, id) {
    delete this.data[col][id];
    if (this.mode === "cloud" && this.db) {
      this.fs.deleteDoc(this.fs.doc(this.db, "haushalte", this.household, col, id)).catch(e => this.writeError(e));
    } else this.saveLocal();
    this.emit();
  }

  writeError(e) { console.error(e); this.status = "Sync-Fehler"; this.emit(); }
  // Daten, die vor dem Sync nur auf diesem Handy lagen
  localBackup() { const raw = safeLS.get(LOCAL_KEY); try { const o = raw && JSON.parse(raw); return o && o.settings && o.settings.main ? raw : null; } catch { return null; } }

  // Ganzen Datenstand ersetzen (z.B. aus der automatischen Sicherung)
  replaceAll(obj) {
    COLLECTIONS.forEach(c => { this.data[c] = (obj && obj[c]) || {}; });
    this.saveLocal();
    this.emit();
  }

  // ---------- Backup ----------
  exportJSON() { return JSON.stringify(this.data, null, 2); }
  importJSON(text) {
    let obj = JSON.parse(text);
    // Auch das Format der automatischen Sicherung ({ json: "...", savedAt }) annehmen
    if (obj && typeof obj.json === "string") obj = JSON.parse(obj.json);
    if (!obj || typeof obj !== "object" || !obj.settings) throw new Error("kein Backup");
    COLLECTIONS.forEach(col => {
      Object.values(obj[col] || {}).forEach(item => this.add(col, item, item.id || newId()));
    });
  }
}

export const store = new Store();
