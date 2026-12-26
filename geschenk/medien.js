// Lädt die gescannten Oberflächen und Modelle für die Fahrt (Poly Haven, CC0).
import * as THREE from "./three.module.min.js";

const OBERFLAECHEN = ["laub", "rinde", "fels", "beton", "holz", "rost", "asphalt", "sand", "fliesen", "kacheln", "leinen"];

const FASSUNG = new URL(import.meta.url).search; // gleiche ?v=NN wie dieses Modul: sonst mischt der Browser alte Bilder mit neuem Programm

// Alle Bilder und Netze, die ladeMedien braucht (für das Vorladen auf der Startseite)
export async function dateien() {
  const { MODELLE } = await import("./modelle.js?v=84");
  return [...[...OBERFLAECHEN, ...Object.keys(MODELLE)].flatMap(n => [n + "_d", n + "_n", n + "_a"]), "raum_boden", "raum_decke", "raum_links", "raum_rechts", "raum_stirn", "gestalt", "geber", "tannen", "tannen_n", "himmel"].map(n => `medien/${n}.webp`).concat("medien/geber_kopf.bin");
}

export async function ladeMedien() {
  const { MODELLE } = await import("./modelle.js?v=84"), lader = new THREE.TextureLoader(), t = {}, weg = [];
  const geo = {};
  // Netz aus Blender: Anzahl Punkte und Indizes, Punkte in 1/20000 m, Dreiecke, Farben mit eingerechnetem Licht
  const netz = async name => {
    const r = await fetch(new URL(`medien/${name}.bin${FASSUNG}`, import.meta.url)); if (!r.ok) throw new Error(name); const d = await r.arrayBuffer(), [n, m] = new Uint32Array(d, 0, 2), g = new THREE.BufferGeometry(), f = new Uint8Array(d, 8 + n * 6 + m * 2, n * 3);
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(new Int16Array(d, 8, n * 3), v => v / 20000), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(d.slice(8 + n * 6, 8 + n * 6 + m * 2)), 1)); g.setAttribute("farbton", new THREE.BufferAttribute(f, 3, true)); weg.push(g); geo[name] = g;
  };
  const hole = async (name, farbig, gltf) => {
    const x = await lader.loadAsync(new URL(`medien/${name}.webp${FASSUNG}`, import.meta.url).href); weg.push(x);
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (farbig) x.colorSpace = THREE.SRGBColorSpace; if (gltf) x.flipY = false; t[name] = x;
  };
  await Promise.all([...OBERFLAECHEN.map(n => [n, false]), ...Object.keys(MODELLE).map(n => [n, true])].flatMap(([n, g]) => [hole(n + "_d", true, g), hole(n + "_n", false, g), hole(n + "_a", false, g)])
    .concat(["boden", "decke", "links", "rechts", "stirn"].map(n => hole("raum_" + n, false)), hole("gestalt", true), hole("geber", true), netz("geber_kopf"), hole("tannen", true), hole("tannen_n", false), hole("himmel", true)));
  for (const [name, teile] of Object.entries(MODELLE)) { geo[name] = {}; for (const [teil, m] of Object.entries(teile)) {
    const b = Uint8Array.from(atob(m.b), c => c.charCodeAt(0)).buffer, g = new THREE.BufferGeometry(); let o = 0;
    const p = Float32Array.from(new Int16Array(b, o, m.nv * 3), v => v / 32767 * m.s); o += m.nv * 6;
    const i = b.slice(o, o + m.ni * 2); o += m.ni * 2; const u = b.slice(o, o + m.nv * 8); o += m.nv * 8;
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(u), 2));
    g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(new Int8Array(b, o, m.nv * 3), v => v / 127), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(i), 1)); geo[name][teil] = g;
  } }
  const karten = n => ({ map: t[n + "_d"], normalMap: t[n + "_n"], roughnessMap: t[n + "_a"], aoMap: t[n + "_a"] });
  return { t, geo, karten, weg: () => weg.forEach(x => x.dispose()) };
}
