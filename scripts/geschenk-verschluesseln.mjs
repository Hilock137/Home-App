// Verschlüsselt den Geschenk-Inhalt mit dem Code und schreibt geschenk/daten.js.
// Aufruf: node scripts/geschenk-verschluesseln.mjs <inhalt.json> <CODE>
// inhalt.json und Code gehören NICHT ins Repo.
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as c, pbkdf2Sync, createCipheriv } from "node:crypto";

const [datei, code] = process.argv.slice(2);
if (!datei || !code) { console.error("Aufruf: node scripts/geschenk-verschluesseln.mjs <inhalt.json> <CODE>"); process.exit(1); }
const norm = code.replace(/\s+/g, "").toUpperCase(), runden = 600000;
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const cipher = createCipheriv("aes-256-gcm", pbkdf2Sync(norm, salt, runden, 32, "sha256"), iv);
const data = Buffer.concat([cipher.update(readFileSync(datei)), cipher.final(), cipher.getAuthTag()]);
const b = x => Buffer.from(x).toString("base64");
writeFileSync(new URL("../geschenk/daten.js", import.meta.url),
  `export const GESCHENK_DATEN = ${JSON.stringify({ runden, salt: b(salt), iv: b(iv), data: b(data), stellen: /^\d{4,6}$/.test(norm) ? norm.length : 0 })};\n`);
