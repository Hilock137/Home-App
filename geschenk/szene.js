// 3D-Szene für das Geschenk: Paket mit Stoffschleife und das Ticket; Fahrt und Leichenschauhaus liegen in fahrt.js und halle.js (three.js, liegt lokal daneben).
import * as THREE from "./three.module.min.js";
import { baueFahrt } from "./fahrt.js?v=88";
import { ladeMedien } from "./medien.js?v=88";
import { baueKatzen, KATZENZEIT, KATZEN_AB, KATZENTON } from "./katzen.js?v=88";
export { KATZENZEIT, KATZENTON };

const { sin, cos, PI, min, max, hypot, abs } = Math;
const klemm = (x, a = 0, b = 1) => min(b, max(a, x));
export const weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
const raus = x => 1 - Math.pow(1 - klemm(x), 3);
const misch = (a, b, t) => a + (b - a) * t;
const wuerfel = a => (() => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });
const rnd = wuerfel(91377), wurf = wuerfel(14133); // eigene Folge für die Verpackung, damit die Fahrt gleich bleibt

const ROT = 0x2c040b, BODEN = 0x7a0818, NACHT = 0x04111c, LICHT = 0x58c7ff;
const B = 1, H = 1.45, LB = 1.07, LH = 0.42, OBEN = H + 0.06; // halbe Breite, Höhe, Deckel

// Fingerabdruck als Funktion: > 0 ist Rille, -1 liegt außerhalb
function rille(x, y) {
  const rand = hypot(x / 0.72, y);
  if (rand > 1) return -1;
  const dy = y - 0.12, ex = x * 1.25 + 0.05 * sin(3 * y + 1), ey = dy * (dy < 0 ? 0.62 : 0.95);
  const phase = 2 * PI * 15 * hypot(ex, ey) + Math.atan2(ey, ex) + 0.9 * sin(4 * x + 2.3 * y) + 0.7 * sin(5.1 * y - 3 * x);
  const luecke = sin(x * 23 + 5 * sin(y * 9)) * sin(y * 19 + 4 * sin(x * 11));
  return sin(phase) - (luecke > 0.72 ? 1.2 : 0) - max(0, rand - 0.86) * 5;
}
function abdruckBild(px, farbe) {
  const c = document.createElement("canvas"); c.width = Math.round(px * 0.74); c.height = px;
  const g = c.getContext("2d"), d = g.createImageData(c.width, c.height), [r, gg, b] = farbe;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const v = rille((i / c.width * 2 - 1) * 0.74, 1 - j / c.height * 2), k = (j * c.width + i) * 4;
    d.data[k] = r; d.data[k + 1] = gg; d.data[k + 2] = b; d.data[k + 3] = klemm(v * 2.2) * 255;
  }
  g.putImageData(d, 0, 0); return c;
}

// Band aus Punkten und Breitenrichtung; wird bei Bewegung neu gelegt
function band(n, mat) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 9), uv = new Float32Array((n + 1) * 6), idx = [];
  for (let i = 0; i <= n; i++) {
    for (let k = 0; k < 3; k++) { uv[i * 6 + k * 2] = k / 2; uv[i * 6 + k * 2 + 1] = i / n; }
    if (i < n) for (let k = 0; k < 2; k++) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.legen = fn => { // fn(s) → [x,y,z, bx,by,bz] (b = halbe Breite als Vektor)
    for (let i = 0; i <= n; i++) {
      const [x, y, z, bx, by, bz] = fn(i / n);
      pos.set([x - bx, y - by, z - bz, x, y, z, x + bx, y + by, z + bz], i * 9);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

function rundRechteck(b, r, P = THREE.Shape) {
  const s = new P(); s.moveTo(-b + r, -b); s.lineTo(b - r, -b); s.absarc(b - r, -b + r, r, -PI / 2, 0); s.lineTo(b, b - r); s.absarc(b - r, b - r, r, 0, PI / 2);
  s.lineTo(-b + r, b); s.absarc(-b + r, b - r, r, PI / 2, PI); s.lineTo(-b, -b + r); s.absarc(-b + r, -b + r, r, PI, PI * 1.5); return s;
}
function ring(b, dicke, hoehe) {
  const s = rundRechteck(b - 0.015, 0.05); s.holes.push(rundRechteck(b - dicke, 0.03, THREE.Path));
  const g = new THREE.ExtrudeGeometry(s, { depth: hoehe - 0.03, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, 0.015); g.rotateX(-PI / 2); return g;
}
function platte(b, dicke) {
  const g = new THREE.ExtrudeGeometry(rundRechteck(b - 0.02, 0.05), { depth: dicke - 0.04, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 5 });
  g.translate(0, 0, 0.02); g.rotateX(-PI / 2); return g;
}

export function baueSzene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const szene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const hintergrund = szene.background = new THREE.Color(ROT); szene.fog = new THREE.Fog(ROT, 10, 30);

  // Studiolicht als Umgebung: große weiche Flächen geben dem Satin seine Glanzkanten
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x5a1a1a);
  [[0, 6, 1, 7, 4, 5], [-6, 2.5, 3, 2.2, 6, 5], [6, 2, 0, 1.4, 6, 3], [0, 1, 8, 6, 1, 1.6]].forEach(([x, y, z, b, h, i]) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.9).multiplyScalar(i), side: THREE.DoubleSide }));
    f.position.set(x, y, z); f.lookAt(0, 0, 0); studio.add(f);
  });
  const pm = new THREE.PMREMGenerator(renderer); szene.environment = pm.fromScene(studio, 0.03).texture; pm.dispose();

  const sonne = new THREE.DirectionalLight(0xfff0e0, 2.6); sonne.position.set(-4, 8, 5); sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.radius = 7; sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.03;
  Object.assign(sonne.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  const glut = new THREE.PointLight(LICHT, 0, 9, 1.6); glut.position.set(0, 0.7, 0);
  szene.add(sonne, glut);

  const bodenMat = new THREE.MeshStandardMaterial({ color: BODEN, roughness: 1, envMapIntensity: 0.12, transparent: true, depthWrite: false, fog: false });
  { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), v = g.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, "#fff"], [0.2, "rgba(225,225,225,1)"], [0.42, "rgba(150,150,150,.8)"], [0.7, "rgba(90,90,90,.3)"], [1, "rgba(60,60,60,0)"]].forEach(([p, f]) => v.addColorStop(p, f)); g.fillStyle = v; g.fillRect(0, 0, 512, 512); bodenMat.map = new THREE.CanvasTexture(c); bodenMat.map.colorSpace = THREE.SRGBColorSpace; } // Lichtinsel unter dem Paket
  const boden = new THREE.Mesh(new THREE.CircleGeometry(13, 64), bodenMat); boden.rotation.x = -PI / 2; boden.receiveShadow = true;

  // Papier: tannengrün, darauf geprägte Goldfolie mit Zweigen, Beeren und Sternen
  const PX = 1024, leinwand = (f, px = PX) => { const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.fillStyle = f; g.fillRect(0, 0, px, px); return [c, g]; };
  const [mc, mg] = leinwand("#000"), motive = [];
  mg.fillStyle = mg.strokeStyle = "#fff"; mg.lineCap = "round";
  const lege = (x, y, r, w, malen, i) => { motive.push([x, y, r]); for (const a of [-PX, 0, PX]) for (const b of [-PX, 0, PX]) { if (x + a < -r * 1.4 || x + a > PX + r * 1.4 || y + b < -r * 1.4 || y + b > PX + r * 1.4) continue; mg.save(); mg.translate(x + a, y + b); mg.rotate(w); malen(r, i); mg.restore(); } };
  const setze = (n, r, malen) => { const nah = (a, b) => { const d = abs(a - b); return min(d, PX - d); }; for (let i = 0, v = 0; i < n && v < 900; v++) { const x = wurf() * PX, y = wurf() * PX; if (motive.some(m => hypot(nah(x, m[0]), nah(y, m[1])) < r + m[2])) continue; lege(x, y, r, wurf() * 2 * PI, malen, ++i); } };
  const strich = (x, y, X, Y, d) => { mg.lineWidth = d; mg.beginPath(); mg.moveTo(x, y); mg.lineTo(X, Y); mg.stroke(); }, punkt = (x, y, r) => { mg.beginPath(); mg.arc(x, y, r, 0, 2 * PI); mg.fill(); };
  const zweig = r => { const bei = t => [(t * 2 - 1) * r, 0.22 * r * sin(t * PI) - 0.1 * r]; for (let i = 0; i < 24; i++) { const [a, b] = bei(i / 24), [c, d] = bei((i + 1) / 24); strich(a, b, c, d, 4.2 - i * 0.09); if (i > 1) for (const k of [-1, 1]) { const l = r * (0.44 - 0.3 * i / 24) * (0.9 + 0.1 * sin(i * 5)), w = k * 0.82 + 0.25 * cos(i / 24 * PI); strich(c, d, c + cos(w) * l, d + sin(w) * l, 3); } } };
  const blattzweig = r => { for (let i = 0; i < 9; i++) { const x = (i / 8 * 2 - 1) * r, y = 0.2 * r * sin(i * 0.4), k = i % 2 ? 1 : -1, l = r * (0.4 - i * 0.022); if (i < 8) strich(x, y, ((i + 1) / 8 * 2 - 1) * r, 0.2 * r * sin((i + 1) * 0.4), 3.4); mg.save(); mg.translate(x, y); mg.rotate(k * 0.95); mg.beginPath(); mg.moveTo(0, 0); mg.quadraticCurveTo(l * 0.5, -l * 0.36, l, 0); mg.quadraticCurveTo(l * 0.5, l * 0.36, 0, 0); mg.fill(); mg.globalCompositeOperation = "destination-out"; strich(l * 0.12, 0, l * 0.82, 0, 2.4); mg.restore(); } };
  const beeren = r => { [[0, -0.55], [-0.5, 0.05], [0.45, 0.1], [0.02, 0.62]].forEach(([x, y]) => { strich(0, r * 0.95, x * r, y * r, 2.6); punkt(x * r, y * r, r * 0.23); }); };
  const stern = r => { mg.beginPath(); for (let i = 0; i < 16; i++) { const R = i % 2 ? r * 0.17 : i % 4 ? r * 0.48 : r, a = i * PI / 8; mg.lineTo(sin(a) * R, -cos(a) * R); } mg.fill(); };
  // Katzen als Folie, Gesicht und Umrisse ausgespart: sitzend mit Mütze, laufend, eingerollt; dazu Pfotenabdrücke
  const katze = (b, h, malen) => (r, i) => { const m = 2 * r / max(b, h); mg.scale(i % 2 ? m : -m, m); mg.translate(-b / 2, -h / 2); malen((d, dick) => { const w = new Path2D(d); if (dick) { mg.lineWidth = dick; mg.lineJoin = "round"; mg.stroke(w); } else mg.fill(w); }, fn => { mg.globalCompositeOperation = "destination-out"; fn(); mg.globalCompositeOperation = "source-over"; }); };
  const sitzt = katze(60, 82, (f, aus) => { f("M44 74C60 76 62 58 52 52", 5.5); f("M18 76C6 77 7 62 14 54C17 43 20 36 23 31L37 31C40 36 43 43 46 54C53 62 54 77 42 76Z"); aus(() => { f("M21 34C25 38 35 38 39 34", 2.2); f("M25 54V75M35 54V75", 1.6); }); f("M17 22L18 5L28 13L32 13L42 5L43 22C43 29 37 34 30 34S17 29 17 22Z");
    aus(() => { f("M25 20.4C27.4 20.4 27.4 26 25 26S22.6 20.4 25 20.4ZM35 20.4C37.4 20.4 37.4 26 35 26S32.6 20.4 35 20.4Z"); f("M28.4 27.2H31.6L30 29.2Z"); f("M23 28.5L12 27M23 30L13 32M37 28.5L48 27M37 30L47 32", 1); f("M17 15.5C24 19 36 19 43 13", 2); }); f("M20 13C20 3 28 -3 35 -1C42 1 45 5 48 9L41 12C35 15 26 16 20 13Z"); aus(() => f("M19 13.6C26 17 36 16 42 12", 1.7)); f("M50 8A3.4 3.4 0 1 1 49.9 8Z"); });
  const laeuft = katze(100, 72, (f, aus) => { f("M22 34C10 30 2 22 8 8", 5.5); f("M28 37C40 34 52 38 64 34L74 26", 18); f("M25 42L18 64L22 66M34 44L38 65L42 66M58 44L54 65L58 66M66 42L74 62L78 63", 6); f("M67 24L67 7L75 13L80 13L88 7L89 24C89 31 84 35 78 35S67 31 67 24Z"); aus(() => { f("M69 32C73 37 82 38 86 33", 1.8); f("M74 20.5C76 20.5 76 25.5 74 25.5S72 20.5 74 20.5ZM83 20.5C85 20.5 85 25.5 83 25.5S81 20.5 83 20.5Z"); f("M77 27H80L78.5 29Z"); f("M71 28L62 27M71 30L63 32M86 28L95 27M86 30L94 32", 1); }); });
  const schlaeft = katze(88, 56, (f, aus) => { f("M10 38C8 18 28 8 48 8C70 8 84 22 82 36C80 48 66 51 44 51C24 51 11 49 10 38Z"); aus(() => { f("M80 40C70 50 52 46 40 45", 2); f("M56 16C66 19 72 27 71 36", 1.6); f("M12 24L11 10L22 17L30 17L39 11L39 28C40 40 34 47 25 47S11 40 12 28Z", 4); }); f("M12 24L11 10L22 17L30 17L39 11L39 28C40 40 34 47 25 47S11 40 12 28Z"); aus(() => { f("M16 30C17 33 21 33 22 30M29 30C30 33 34 33 35 30", 1.7); f("M23.8 34.5H27.2L25.5 36.6Z"); f("M18 37L8 36M18 39L9 42M33 37L43 36M33 39L42 42", 1); }); });
  const pfote = r => { mg.beginPath(); mg.ellipse(0, r * 0.35, r * 0.5, r * 0.4, 0, 0, 2 * PI); mg.fill(); [[-0.62, -0.05], [-0.23, -0.5], [0.23, -0.5], [0.62, -0.05]].forEach(([x, y]) => { mg.beginPath(); mg.ellipse(x * r, y * r, r * 0.17, r * 0.25, x * 0.5, 0, 2 * PI); mg.fill(); }); };
  // jede Katze sitzt mitten in einem Feld zwischen Band und Kante, auf keiner Seite wird eine zerschnitten
  lege(896, 126, 142, -0.04, laeuft, 1); lege(435, 112, 138, 0.04, sitzt, 1); lege(435, 640, 144, 0.05, schlaeft, 0); lege(896, 632, 142, -0.05, sitzt, 0); setze(3, 100, zweig); setze(5, 74, blattzweig); setze(7, 36, stern); setze(9, 32, beeren); setze(12, 25, pfote); setze(16, 18, stern); setze(90, 7, () => punkt(0, 0, 3.6));
  const bilder = (() => { const [pc, pg] = leinwand("#0b3a2a"), [ac, ag] = leinwand("#007c00"), [hc, hg] = leinwand("#000", 512), ton = (f, g) => { const [c, x] = leinwand("#000"); x.clearRect(0, 0, PX, PX); x.drawImage(maske, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = f; x.fillRect(0, 0, PX, PX); g.drawImage(c, 0, 0); };
    const maske = document.createElement("canvas"); maske.width = maske.height = PX; { const x = maske.getContext("2d"), d = mg.getImageData(0, 0, PX, PX); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i + 3] ? d.data[i] : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; } x.putImageData(d, 0, 0); }
    for (let i = 0; i < 2600; i++) { pg.fillStyle = `rgba(${wurf() < 0.5 ? "0,20,12" : "70,140,104"},.05)`; pg.fillRect(wurf() * PX, wurf() * PX, 40 + wurf() * 160, 1.5); } // feine Papierfaser
    ton("#e3b04e", pg); ton("#0062c4", ag); hg.drawImage(maske, 0, 0, 512, 512); return [pc, ac, hc].map((c, i) => { const t = new THREE.CanvasTexture(c); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); t.anisotropy = 8; return t; }); })();
  const papier = new THREE.MeshPhysicalMaterial({ map: bilder[0], roughnessMap: bilder[1], metalnessMap: bilder[1], bumpMap: bilder[2], bumpScale: 1.6, roughness: 1, metalness: 1, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 1.05 });
  // Muster steht auf jeder Seite aufrecht; innen ist die Schachtel mit hellem Seidenpapier gefüttert
  const bekleben = (g, versatz, hoch, futter, seite = 0) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, f = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const [x, y, z, a, b, c] = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)]; abs(b) > 0.7 ? u.setXY(i, x + versatz, hoch - z) : abs(a) > abs(c) ? u.setXY(i, -z * Math.sign(a) + versatz, y + hoch + seite) : u.setXY(i, x * Math.sign(c) + versatz, y + hoch); f[i] = futter && abs(b) > 0.7 ? (Math.sign(b) === futter ? 1 : 0) : a * x + c * z < -0.01 ? 1 : 0; } g.setAttribute("futter", new THREE.BufferAttribute(f, 1)); return g; };

  // Satin: feine Webung längs, Glanz quer
  const sc = document.createElement("canvas"); sc.width = 512; sc.height = 4; const sg = sc.getContext("2d");
  for (let i = 0; i < 512; i++) { const v = i < 14 || i > 497 ? 70 + 40 * sin(i) : 185 + rnd() * 40; sg.fillStyle = `rgb(${v},${v},${v})`; sg.fillRect(i, 0, 1, 4); }
  const webung = new THREE.CanvasTexture(sc); webung.wrapT = THREE.RepeatWrapping;
  const kante = (rot, gold, farbig) => { const c = document.createElement("canvas"); c.width = 256; c.height = 4; const g = c.getContext("2d"); g.fillStyle = rot; g.fillRect(0, 0, 256, 4); g.fillStyle = gold; [[7, 13], [236, 13]].forEach(([x, b]) => g.fillRect(x, 0, b, 4)); const t = new THREE.CanvasTexture(c); if (farbig) t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }; // eingewebte Goldkante
  const satin = new THREE.MeshPhysicalMaterial({ map: kante("#a80a1c", "#f0bd58", true), metalnessMap: kante("#000", "#00f"), metalness: 0.95, roughness: 0.36, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xff6b6b), bumpMap: webung, bumpScale: 0.28, side: THREE.DoubleSide, envMapIntensity: 1.1 });

  // Goldenes Licht, das vom Boden durch die Bänder bis in die Schleife läuft
  const gold = { value: -9 }, goldKraft = { value: 0 };
  satin.onBeforeCompile = s => { Object.assign(s.uniforms, { gold, goldKraft }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float bandHoehe;").replace("#include <project_vertex>", "#include <project_vertex>\nbandHoehe=(modelMatrix*vec4(transformed,1.)).y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float bandHoehe;uniform float gold,goldKraft;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{float g=(bandHoehe-gold)*(bandHoehe>gold?5.:1.7);totalEmissiveRadiance+=vec3(1.,.5,.1)*goldKraft*exp(-g*g);}"); };

  const paket = new THREE.Group(), deckel = new THREE.Group();
  const koerper = new THREE.Mesh(bekleben(ring(B, 0.06, H), 0.3, 0.02, 0, 1), papier), grund = new THREE.Mesh(bekleben(platte(B - 0.05, 0.06), 0, 0, 1), papier);
  const kranz = new THREE.Mesh(bekleben(ring(LB, 0.06, LH), 0.3, 1.05), papier), decke = new THREE.Mesh(bekleben(platte(LB, 0.08), 0.3, 1.34, -1), papier);
  kranz.position.y = -LH; decke.position.y = -0.06; deckel.add(kranz, decke); deckel.position.y = OBEN;
  [koerper, grund, kranz, decke].forEach(m => { m.castShadow = m.receiveShadow = true; });
  const folie = new THREE.MeshPhysicalMaterial({ color: 0xe6b04a, metalness: 1, roughness: 0.24, envMapIntensity: 1.25 }), borte = (b, h, y, an) => { const m = new THREE.Mesh(ring(b, 0.05, h), folie); m.position.y = y; m.castShadow = m.receiveShadow = true; an.add(m); };
  borte(LB + 0.006, 0.05, -LH - 0.004, deckel); borte(B + 0.006, 0.06, 0, paket); // Goldborte unten an Deckel und Schachtel
  paket.add(koerper, grund, deckel); szene.add(boden, paket);
  // Kontaktschatten aus Blender und roter Widerschein des Bodens unten am Papier
  let kontakt = null; const kontaktAn = t => { kontakt = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, fog: false })); kontakt.rotation.x = -PI / 2; kontakt.position.y = 0.004; kontakt.renderOrder = 1; paket.add(kontakt); };
  new THREE.TextureLoader().load(new URL(`medien/paket_schatten.webp${new URL(import.meta.url).search}`, import.meta.url).href, kontaktAn, undefined, () => {});
  const nachtglanz = { value: 0 }; // im Dunkeln bleibt das Papier erkennbar
  papier.onBeforeCompile = s => { s.uniforms.nachtglanz = nachtglanz; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float futter;varying float hoehe,vFutter;").replace("#include <project_vertex>", "#include <project_vertex>\nvFutter=futter;hoehe=(modelMatrix*vec4(transformed,1.)).y;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float hoehe,vFutter;uniform float nachtglanz;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*nachtglanz*(1.-vFutter);").replace("#include <map_fragment>", "#include <map_fragment>\nfloat nah=exp(-max(hoehe,0.)*3.2);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-nah*.35)+vec3(.09,.004,.008)*nah,vec3(.86,.74,.55),vFutter);").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.7,vFutter);").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor*=1.-vFutter;"); };
  const TOP = OBEN + 0.03;

  // Gesteck unter der Schleife: verschneite Tannenzweige, Beeren, Schellen; es fliegt mit dem Deckel davon
  { const P = [], F = [], nadel = (a, r, l, d) => { const s = achse0.set(r.y, -r.x, 0.3).cross(r).normalize().multiplyScalar(d), t = s.clone().applyAxisAngle(r, 2.1), u = s.clone().applyAxisAngle(r, 4.2), e = a.clone().addScaledVector(r, l), g = 0.75 + wurf() * 0.5, schnee = r.y > 0.05 && wurf() < 0.55 ? 1 : 0.12;
      for (const [x, y] of [[s, t], [t, u], [u, s]]) { P.push(a.x + x.x, a.y + x.y, a.z + x.z, a.x + y.x, a.y + y.y, a.z + y.z, e.x, e.y, e.z); F.push(0.016 * g, 0.085 * g, 0.04 * g, 0.016 * g, 0.085 * g, 0.04 * g, misch(0.05, 0.8, schnee), misch(0.2, 0.86, schnee), misch(0.1, 0.9, schnee)); } }, achse0 = new THREE.Vector3();
    const ast = (x, z, w, l, y = 0.05) => { const v = new THREE.Vector3(), N = Math.round(l * 46); for (let i = 0; i < N; i++) { const t = i / N, bw = w + 0.3 * t * t, a = new THREE.Vector3(x + cos(w + 0.12 * t) * l * t, y + 0.12 * sin(t * PI * 0.8), z + sin(w + 0.12 * t) * l * t); if (i % 2 === 0) nadel(a, v.set(cos(bw), 0.05, sin(bw)).normalize().clone(), l / N * 2.6, 0.011);
        for (let k = 0; k < 4; k++) { const q = (k / 4 + (i % 2) / 8) * 2 * PI + wurf() * 0.5, sp = 0.75, h = sin(q) * 0.55 * sp; nadel(a, v.set(cos(bw) * 0.72 - sin(bw) * cos(q) * sp, max(-0.12, h), sin(bw) * 0.72 + cos(bw) * cos(q) * sp).normalize().clone(), (0.17 - 0.07 * t) * (0.85 + wurf() * 0.3), 0.0075); } } };
    [[0.72, 1.3], [0.98, 1.08], [0.45, 1.0], [2.42, 1.18], [2.72, 0.95], [-0.86, 1.18], [-0.6, 0.95], [-2.3, 1.1]].forEach(([w, l]) => ast(0, 0, w, l)); [[0.72, 0.5], [2.42, 0.5], [-0.86, 0.5]].forEach(([w, r]) => { ast(cos(w) * r, sin(w) * r, w + 0.55, 0.55, 0.1); ast(cos(w) * r, sin(w) * r, w - 0.6, 0.5, 0.1); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(F), 3)); g.computeVertexNormals();
    const nadeln = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })), gesteck = new THREE.Group(); gesteck.position.y = 0.03; gesteck.add(nadeln);
    const beere = new THREE.SphereGeometry(0.052, 18, 14), rotMat = new THREE.MeshPhysicalMaterial({ color: 0xb20618, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }), schelle = new THREE.SphereGeometry(0.115, 28, 20); { const p = schelle.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.115, k = 1 + 0.07 * Math.exp(-((y / 0.1) ** 2)); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } schelle.computeVertexNormals(); }
    const lege = (geo, mat, w, r, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(cos(w) * r, y, sin(w) * r); m.rotation.set(wurf(), wurf() * 6, wurf()); gesteck.add(m); };
    [[0.72, 1.02], [2.42, 0.98], [-0.86, 0.98]].forEach(([w, r], i) => { [[-0.075, -0.05, 0.12], [0.05, -0.1, 0.13], [0, 0.05, 0.16]].forEach(([dw, dr, y]) => lege(beere, rotMat, w + dw, r + dr, y)); if (i < 2) { lege(schelle, folie, w + 0.27, r - 0.06, 0.15); lege(schelle, folie, w - 0.24, r - 0.02, 0.15); } });
    gesteck.children.forEach(m => { m.castShadow = m.receiveShadow = true; }); deckel.add(gesteck); }

  // Vier Bahnen ums Paket; beim Lösen klappen sie auf wie eine Blüte
  const L = LB + LH + H - 0.3, BR = 0.17;
  const bahnen = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dz], i) => {
    const m = band(72, satin), e = 0.012 + (i % 2) * 0.006; paket.add(m);
    return (f, schmal = 0) => m.legen(s => {
      const br = BR * (dz > 0 ? 1 - schmal : 1), l = s * L, w = [-dz * br, 0, dx * br]; let r, y;
      if (l < LB) { r = l; y = TOP + e; } else if (l < LB + LH) { r = LB + e; y = TOP - (l - LB); } else { r = B + e + 0.05 * klemm(1 - (l - LB - LH) * 8); y = TOP - (l - LB); }
      y = max(0.012, y);
      if (f > 0) {
        const h = L - l, a = weich(f * 1.6 - 0.6 * (1 - h / L)) * PI / 2, k = weich(f * 3.2), bogen = sin(f * PI) * 0.25 * sin(h * 2.2);
        r = misch(r, B + 0.04 + sin(a) * h + bogen * cos(a), k); y = max(0.012 + e, misch(y, cos(a) * h + bogen * sin(a), k));
      }
      return [dx * r, y, dz * r, ...w];
    });
  });

  // Schleife: Schlaufen laufen beim Ziehen durch den Knoten, die Enden werden länger
  const schleife = new THREE.Group(); schleife.position.y = TOP; schleife.rotation.y = -0.5; paket.add(schleife);
  // Rosette aus zwei Lagen: unten fünf große, oben vier kleinere Schlaufen
  const ROSETTE = [...Array.from({ length: 5 }, (_, i) => [i * 2 * PI / 5 + 0.35, 1.08, 0.24, 0.27]), ...Array.from({ length: 4 }, (_, i) => [i * PI / 2 + 0.75, 0.74, 0.86, 0.24])];
  const schlaufen = ROSETTE.map(([w, lang, steil, breit], i) => {
    const m = band(44, satin); schleife.add(m); const cw = cos(w), sw = sin(w), hebt = 0.06 + (i > 4 ? 0.07 : 0) + (i % 2) * 0.012;
    return u => {
      const g = max(0.001, 1 - raus(klemm(u * 1.08 - (i > 4 ? 0 : 0.06)))), a = lang * misch(0.25, 1, g) * g; m.visible = g > 0.03;
      m.legen(s => { // Tropfenform: hinaus unten, zurück oben, vom Boden weg gekippt
        const t = s * 2 * PI, q = sin(s * PI), r = a * Math.pow(q, 0.8) * (0.97 + 0.03 * cos(t)), bauch = -a * 0.26 * sin(t) * Math.pow(q, 0.45), c = cos(steil), k = sin(steil);
        const R = r * c - bauch * k, y = hebt + r * k + bauch * c + a * 0.16 * q, br = breit * (0.22 + 0.78 * Math.pow(q, 0.6)) * misch(0.6, 1, g);
        return [cw * R, max(0.03, y), sw * R, -sw * br, 0, cw * br];
      });
    };
  });
  const enden = [[1.02, 1], [2.2, -1]].map(([w, seite]) => {
    const m = band(48, satin); schleife.add(m);
    return (u, f, zug, schmal = 0) => {
      const lang = 1.0 + u * (seite > 0 ? 0 : 0.35), n = seite > 0 && zug ? weich(hypot(zug.x, zug.y, zug.z) / 0.45) : 0; let weg = null;
      if (n) { // gezogenes Band: vom Knoten straff über den Deckel, um die Kante herum und weiter bis zum Finger, nie durch das Paket
        const wt = w + 0.22 * sin(2.4), T = [cos(wt) + zug.x, 0.05 + zug.y, sin(wt) + zug.z], fern = max(0.001, hypot(T[0], T[2])), cx = T[0] / fern, cz = T[2] / fern, pw = Math.atan2(cz, cx) + 0.5, R = LB / max(abs(cos(pw)), abs(sin(pw))) + 0.05;
        const rt = max(fern, (R + 0.16) * weich((0.35 - T[1]) / 0.3)), ye = max(0.05, T[1] * R / max(rt, R)), auss = rt > R, l1 = hypot(auss ? R : rt, (auss ? ye : T[1]) - 0.08), l2 = auss ? hypot(rt - R, T[1] - ye) : 0, ecke = l1 / (l1 + l2);
        const bei = q => q < ecke || !l2 ? [misch(0, auss ? R : rt, q / ecke), misch(0.08, auss ? ye : T[1], q / ecke)] : [misch(R, rt, (q - ecke) / (1 - ecke)), misch(ye, T[1], (q - ecke) / (1 - ecke))];
        weg = q => { const a = bei(max(0, q - 0.03)), b = bei(min(1, q + 0.03)), m = bei(q), e = sin(q * PI) * 0.03; return [cx * ((a[0] + b[0]) / 2 * 0.5 + m[0] * 0.5), (a[1] + b[1]) / 4 + m[1] / 2 + e, cz * ((a[0] + b[0]) / 2 * 0.5 + m[0] * 0.5), cx, cz]; };
      }
      m.legen(s => {
        const d = s * lang; let r = d, y = 0.045 + 0.1 * sin(d * 3) ** 2 * (1 - s * 0.5);
        const bieg = seite * 0.22 * sin(s * 2.4), pw = w + bieg + 0.5, kante = LB / max(abs(cos(pw)), abs(sin(pw))) + 0.02;
        if (r > kante) { y = 0.03 - (r - kante) * 0.95; r = kante + 0.03 + (r - kante) * 0.22; }
        let x = cos(w + bieg) * r, z = sin(w + bieg) * r;
        let qx = -sin(w), qz = cos(w), kipp = 0.02; if (weg) { const p = weg(s); x = misch(x, p[0], n); y = misch(y, p[1], n); z = misch(z, p[2], n); qx = misch(qx, -p[4], n); qz = misch(qz, p[3], n); }
        if (f > 0) { const k = raus(f * 1.4 - 0.4 * (1 - s)), R = LB * 0.85 + d * (seite > 0 ? 2.3 : 1.7), wl = w + seite * -0.35 + 0.1 * sin(d * 3.5), bx = cos(wl) * R, bz = sin(wl) * R; /* liegt danach unter dem Paket hervor */ x = misch(x, bx, k); z = misch(z, bz, k); y = misch(y, 0.04 - TOP + 0.05 * abs(sin(d * 5)), k * k); qx = misch(qx, -sin(wl), k); qz = misch(qz, cos(wl), k); kipp = 0.02 * (1 - k); }
        const br = misch(0.09, 0.16, klemm(s * 5)) * (1 - schmal); return [x, y, z, qx * br, kipp, qz * br];
      });
    };
  });
  const kgeo = new THREE.SphereGeometry(1, 64, 40); { const p = kgeo.attributes.position; for (let i = 0; i < p.count; i++) { // gewickeltes Band: seitlich eingeschnürt, mit Längsfalten
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = hypot(y, z), w = Math.atan2(z, y), eng = 1 - 0.3 * abs(x) ** 3, falte = 1 + (0.055 * sin(x * 9 + sin(w) * 1.2) + 0.03 * sin(x * 21 + w)) * r; p.setXYZ(i, Math.sign(x) * abs(x) ** 0.8 * 0.2, (y > 0 ? Math.pow(y, 0.8) : y) * 0.17 * eng * falte, z * 0.19 * eng * falte); } kgeo.computeVertexNormals(); }
  const knoten = new THREE.Mesh(kgeo, satin); knoten.castShadow = true; knoten.position.y = 0.13; schleife.add(knoten);
  const griff = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); griff.position.y = 0.25; schleife.add(griff);

  // Unscharfe Lichter im Hintergrund, wie eine Lichterkette in der Ferne
  const bc = document.createElement("canvas"); bc.width = bc.height = 128; { const g = bc.getContext("2d"), v = g.createRadialGradient(64, 64, 0, 64, 64, 62); [[0, 0.5], [0.72, 0.6], [0.9, 0.95], [1, 0]].forEach(([p, a]) => v.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = v; g.fillRect(0, 0, 128, 128); }
  const btex = new THREE.CanvasTexture(bc), ferne = Array.from({ length: 34 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: btex, color: [0xffb95e, 0xffd59a, 0xff6a4a][i % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })), z = -5 - rnd() * 6; o.position.set((rnd() - 0.5) * 9, 0.6 + rnd() * 5.4, z); o.scale.setScalar(0.25 + rnd() * 0.65); o.userData = [0.1 + rnd() * 0.25, rnd() * 6]; szene.add(o); return o; });

  // Lichtkegel und Staub aus der offenen Schachtel
  const kegelMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
    vertexShader: "varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform float k;varying float h;varying vec3 n,v;void main(){float r=pow(abs(dot(n,v)),2.2);gl_FragColor=vec4(vec3(.2,.62,1.)*k*r*pow(1.-h,1.7)*.55,1.);}" });
  const kegel = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 0.86, 5, 48, 1, true), kegelMat); kegel.position.y = 3.6; szene.add(kegel);
  const STAUB = 260, sp = new Float32Array(STAUB * 3), ss = Array.from({ length: STAUB }, () => [rnd() * 2 * PI, Math.sqrt(rnd()), rnd(), 0.05 + rnd() * 0.09]);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const fc = document.createElement("canvas"); fc.width = fc.height = 32; const fg = fc.getContext("2d"), fv = fg.createRadialGradient(16, 16, 0, 16, 16, 16);
  fv.addColorStop(0, "#fff"); fv.addColorStop(0.35, "rgba(255,255,255,.7)"); fv.addColorStop(1, "rgba(255,255,255,0)"); fg.fillStyle = fv; fg.fillRect(0, 0, 32, 32);
  const smat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(fc), color: 0xbfe8ff, size: 0.055, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const staub = new THREE.Points(sgeo, smat); staub.frustumCulled = false; szene.add(staub);

  // Licht, das unter dem wackelnden Deckel hervorquillt
  const spaltMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: "varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float k;varying float h;void main(){gl_FragColor=vec4(vec3(.62,.88,1.)*k*(pow(h,5.)*.3+pow(h,22.)*1.1),1.);}" });
  const spalt = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(B * 2, 0.62), spaltMat); m.rotation.y = i * PI / 2; m.position.set(sin(i * PI / 2) * (B + 0.008), 0, cos(i * PI / 2) * (B + 0.008)); m.visible = false; paket.add(m); return m; });

  // Übergang in die Fahrt: Der Boden der Schachtel ist ein Fenster. Zuerst wird die Fahrt gezeichnet, dann das Paket darüber; das Fenster hält den Blick frei.
  const fenster = new THREE.Mesh(new THREE.PlaneGeometry(1.89, 1.89), new THREE.MeshBasicMaterial({ colorWrite: false })); fenster.rotation.x = -PI / 2; fenster.position.y = 0.1; fenster.renderOrder = -100; fenster.visible = false;
  const schimmer = new THREE.Mesh(new THREE.PlaneGeometry(1.89, 1.89), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.15, 1.35), transparent: true, opacity: 0, depthWrite: false, fog: false })); schimmer.rotation.x = -PI / 2; schimmer.position.y = 0.105; schimmer.visible = false; paket.add(fenster, schimmer);
  const kulisse = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { farbe: { value: new THREE.Color() } }, vertexShader: "void main(){gl_Position=vec4(position.xy,.99999,1.);}", fragmentShader: "uniform vec3 farbe;void main(){gl_FragColor=vec4(farbe,1.);\n#include <colorspace_fragment>\n}" })); kulisse.frustumCulled = false; kulisse.renderOrder = -50; kulisse.visible = false; szene.add(kulisse); // Hintergrund, der das Fenster ausspart
  // Zwei Bänder kriechen vom Boden über den Rand in die Schachtel und gehen dort in die Schienen über
  const WEG = [[7.5, 0.03], [B + 0.07, 0.03], [B + 0.07, H + 0.04], [B - 0.1, H + 0.04], [B - 0.075, 0.11]], wegL = [0]; for (let i = 1; i < WEG.length; i++) wegL.push(wegL[i - 1] + hypot(WEG[i][0] - WEG[i - 1][0], WEG[i][1] - WEG[i - 1][1]));
  const wegBei = l => { l = klemm(l, 0, wegL[4]); let i = 1; while (i < 4 && l > wegL[i]) i++; const k = (l - wegL[i - 1]) / (wegL[i] - wegL[i - 1]); return [misch(WEG[i - 1][0], WEG[i][0], k), misch(WEG[i - 1][1], WEG[i][1], k)]; };
  const gleisMat = satin.clone(); gleisMat.onBeforeCompile = satin.onBeforeCompile; gleisMat.roughness = 0.62; gleisMat.emissive.set(0xb00c1c); gleisMat.emissiveIntensity = 0;
  const gleise = [-1, 1].map(k => { const m = band(130, gleisMat); m.visible = false; m.ende = [k * 0.2, 0.05]; paket.add(m); m.wachse = (g, zeit) => m.legen(s => { const l = s * g * wegL[4], a = wegBei(l - 0.05), b = wegBei(l), c = wegBei(l + 0.05), n = weich((l - wegL[1] + 3.2) / (wegL[4] - wegL[1] + 3.2)), frei = (1 - n) * sin(l * 1.7 + k + zeit) * 0.05;
    return [misch(k * 0.3, m.ende[0], n) + frei, (a[1] + b[1] + c[1]) / 3, (a[0] + b[0] + c[0]) / 3, misch(0.11, m.ende[1], n), 0, 0]; }); return m; });

  let katzen = null; const katzenDa = Promise.all(["katze", "alma"].map(async n => { const r = await fetch(new URL(`medien/${n}.bin${new URL(import.meta.url).search}`, import.meta.url)); if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })).then(d => { katzen = baueKatzen(...d, H); }).catch(e => console.warn("Katzen fehlen", e));

  // ---------- Ticket ----------
  const KANTE = 1255 / 1836, TB = 1.5, TH = 2.55, ticket = new THREE.Group(); ticket.visible = false; // kommt später in den Raum aus halle.js
  const form = (() => {
    const s = new THREE.Shape(), b = TB / 2, h = TH / 2, r = 0.07, k = 0.075, ky = -h + TH * (1 - KANTE);
    s.moveTo(-b + r, -h); s.lineTo(b - r, -h); s.absarc(b - r, -h + r, r, -PI / 2, 0); s.lineTo(b, ky - k); s.absarc(b, ky, k, -PI / 2, PI / 2, true); s.lineTo(b, h - r); s.absarc(b - r, h - r, r, 0, PI / 2);
    s.lineTo(-b + r, h); s.absarc(-b + r, h - r, r, PI / 2, PI); s.lineTo(-b, ky + k); s.absarc(-b, ky, k, PI / 2, -PI / 2, true); s.lineTo(-b, -h + r); s.absarc(-b + r, -h + r, r, PI, PI * 1.5); return s;
  })();
  const tgeo = new THREE.ShapeGeometry(form, 16), tp = tgeo.attributes.position, tuv = tgeo.attributes.uv;
  for (let i = 0; i < tp.count; i++) tuv.setXY(i, tp.getX(i) / TB + 0.5, tp.getY(i) / TH + 0.5);
  const tmat = () => new THREE.MeshStandardMaterial({ roughness: 0.34, envMapIntensity: 0.5, emissive: 0xffffff, emissiveIntensity: 0.85, fog: false, transparent: true, depthTest: false, depthWrite: false });
  const vorn = new THREE.Mesh(tgeo, tmat()), hinten = new THREE.Mesh(tgeo, tmat()); hinten.rotation.y = PI; hinten.position.z = -0.006; vorn.renderOrder = hinten.renderOrder = 11; ticket.add(vorn, hinten);
  async function ticketBild(g) {
    let plakat = null; if (g.bild) { plakat = new Image(); plakat.src = g.bild; try { await plakat.decode(); } catch { plakat = null; } }
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1836; const x = c.getContext("2d"), KY = 1836 * KANTE;
    const schrift = (px, w, st) => { x.font = `${w} ${st} ${px}px Archivo, "Arial Narrow", sans-serif`; };
    const passend = (t, b, w, st, start = 900) => { let p = start; do { schrift(p, w, st); p -= 4; } while (x.measureText(t).width > b); return p; };
    x.fillStyle = "#062338"; x.fillRect(0, 0, 1080, 1836);
    if (plakat) x.drawImage(plakat, 0, 0, 1080, KY); else {
    const gl = x.createRadialGradient(700, 420, 40, 700, 420, 900); gl.addColorStop(0, "#0f6ea6"); gl.addColorStop(1, "rgba(6,35,56,0)"); x.fillStyle = gl; x.fillRect(0, 0, 1080, KY);
    x.save(); x.beginPath(); x.rect(0, 0, 1080, KY); x.clip(); x.translate(690, 470); x.rotate(0.22); x.globalAlpha = 0.95; x.drawImage(abdruckBild(1250, [104, 208, 255]), -462, -625); x.restore();
    const sch = x.createLinearGradient(0, KY - 700, 0, KY); sch.addColorStop(0, "rgba(4,22,36,0)"); sch.addColorStop(0.62, "rgba(4,22,36,.93)"); x.fillStyle = sch; x.fillRect(0, KY - 700, 1080, 700);
    x.fillStyle = "#f2f6f8"; x.textBaseline = "alphabetic"; const w = g.titel.split(" ");
    let y = KY - 60; [...w].reverse().forEach(t => { const p = passend(t, 944, 900, "extra-condensed", 300); x.fillText(t, 66, y); y -= p * 0.84; }); }
    x.fillStyle = "#eaf0f3"; x.fillRect(0, KY, 1080, 1836 - KY);
    x.strokeStyle = "#062338"; x.lineWidth = 5; x.setLineDash([4, 20]); x.lineCap = "round"; x.beginPath(); x.moveTo(84, KY); x.lineTo(1000, KY); x.stroke();
    x.fillStyle = "#062338"; let y = KY + 112; passend(g.datumLang, 944, 800, "condensed", 92); x.fillText(g.datumLang, 66, y);
    [[g.person, 700], [g.ort, 500], [g.uhrzeit, 500]].forEach(([t, ge], i) => { passend(t, 944, ge, "normal", 58); x.fillText(t, 66, y + 104 + i * 76); });
    x.fillStyle = "#c40d22"; schrift(46, 700, "normal"); x.fillText(g.hinweis, 66, 1836 - 62);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; vorn.material.map = vorn.material.emissiveMap = t; vorn.material.needsUpdate = true;
    const r = document.createElement("canvas"); r.width = 540; r.height = 918; const q = r.getContext("2d"); q.fillStyle = "#c40d22"; q.fillRect(0, 0, 540, 918); q.globalAlpha = 0.5; q.drawImage(abdruckBild(700, [255, 190, 190]), 11, 109);
    const rt = new THREE.CanvasTexture(r); rt.colorSpace = THREE.SRGBColorSpace; hinten.material.map = hinten.material.emissiveMap = rt; hinten.material.needsUpdate = true;
    await fahrt?.ticketProbe(W, HO);
  }

  let fahrt = null, medien = null; const laedt = ladeMedien().then(m => { medien = m; }, e => console.warn("Scans fehlen, die Fahrt läuft einfacher", e));

  let W = 1, HO = 1, abstand = 14; const blick = new THREE.Vector3(0, 1.05, 0), richtung = new THREE.Vector3(0, 0.36, 1).normalize();
  function groesse(w, h, dpr) {
    W = w; HO = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    abstand = max(2.05 / (0.268 * cam.aspect), 3.3 / 0.268); szene.fog.near = abstand + 1; szene.fog.far = abstand + 17;
  }
  const vRot = new THREE.Color(ROT), vNacht = new THREE.Color(NACHT), vHell = new THREE.Color(0xf4e6d2), farbe = new THREE.Color(), q = new THREE.Quaternion(), achse = new THREE.Vector3(), ziel = new THREE.Vector3();

  // z: u = Zug 0..1, zug = Vektor im Raum, auf = Sekunden seit dem Lösen (-1 = zu), kipp = [x, y], zeit,
  // tauch = 0 vor dem Paket, 1 = Kamera steckt im Paket
  function paketBild(z) {
    // Ablauf nach dem Lösen: Bänder fallen, Deckel zittert (0,35 bis 1,15), schwebt auf, Licht aus, Sturz ins Paket
    const a = z.auf < 0 ? 0 : z.auf, f = klemm(a / 1.6), b = z.ruhe ? a : a - KATZENZEIT, nacht = weich((b - 1.6) / 1.3), d = weich((a - 1.05) / 2), rein = z.sturz || 0;
    const ausrichten = weich((b - 1.9) / 1.1); // Kante zeigt nach vorn, damit die Bänder gerade hineinlaufen
    paket.rotation.y = misch(-0.5 + z.kipp[0] * 0.5 + (z.ruhe ? 0 : sin(z.zeit * 0.6) * 0.07 * (1 - klemm(a))), 0, ausrichten);
    const spannt = z.ruhe ? 0 : z.auf < 0 ? z.u * z.u * 0.022 : 0.022 * cos(a * 17) * Math.exp(-a * 5); paket.rotation.z = -spannt; paket.rotation.x = spannt * 0.6; // Paket gibt dem Zug nach und federt zurück
    gold.value = z.gold ?? -9; goldKraft.value = z.goldKraft || 0;
    let zug = null; const selbst = weich(z.u) * (1 - klemm(hypot(...(z.zug || [0, 0])))), zx = (z.zug?.[0] || 0) + 0.9 * selbst, zy = (z.zug?.[1] || 0) - 0.8 * selbst; // ohne Finger zieht sich das Band von allein
    if (zx || zy) zug = achse.set(zx, zy, 0.6 * hypot(zx, zy)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -(paket.rotation.y + schleife.rotation.y)).clone();
    schlaufen.forEach(s => s(z.u)); const teilt = z.ruhe ? 0 : weich((b - 1.95) / 0.7); enden.forEach(e => e(z.u, f, zug, teilt)); bahnen.forEach(b => b(f, teilt)); gleisMat.emissiveIntensity = nacht * 0.5;
    knoten.scale.set(1, 1, 1).multiplyScalar(max(0.001, 1 - weich((z.u - 0.6) * 2.6))); knoten.visible = z.u < 0.99;
    const e = weich(d); const unruhe = weich((a - 0.35) / 0.55) * (1 - weich((a - 1.05) / 0.5)), wackel = z.ruhe ? 0 : unruhe;
    // Der Deckel schwebt im Bogen neben das Paket und legt sich flach auf den Boden; dort bleibt er liegen, auch wenn sich das Paket dreht
    const fest = (paket.rotation.y + 0.5) * e, dx = -3.15 * e, dz = -1.45 * e, neigt = sin(d * PI) * (1 - 0.35 * d), tief = weich(d * 1.35 - 0.35);
    deckel.position.set(dx * cos(fest) - dz * sin(fest) + sin(a * 47) * 0.006 * wackel, misch(OBEN, LH + 0.02, tief) + sin(min(1, d * 1.02) * PI) * 1.75 + unruhe * 0.045 + abs(sin(a * 29)) * 0.03 * wackel, dx * sin(fest) + dz * cos(fest));
    deckel.rotation.set(-0.35 * neigt + sin(a * 37) * 0.016 * wackel, 0.75 * e - fest, 0.62 * neigt + sin(a * 31 + 1) * 0.02 * wackel);
    const quillt = weich((a - 0.35) / 0.6) * (1 - weich((a - 1.35) / 0.55)); spaltMat.uniforms.k.value = quillt * (1 + 0.35 * sin(a * 29) * wackel) * 1.5; spalt.forEach(m => { m.visible = quillt > 0; m.position.y = min(H, deckel.position.y - LH) - 0.31; });
    nachtglanz.value = nacht * 0.3; farbe.copy(vRot).lerp(vNacht, nacht); hintergrund.copy(farbe); szene.fog.color.copy(farbe); bodenMat.color.set(BODEN).lerp(vNacht, nacht * 0.7);
    sonne.intensity = misch(2.6, 0.12, nacht); szene.environmentIntensity = misch(1, 0.13, nacht);
    ferne.forEach(o => { o.material.opacity = o.userData[0] * (0.75 + 0.25 * sin(z.zeit * 0.9 + o.userData[1])) * (1 - nacht); o.visible = nacht < 1; });
    const puls = 1 + 0.06 * sin(z.zeit * 2.1); glut.color.set(LICHT).lerp(vHell, misch(z.ruhe ? 0 : 0.6, 0.85, weich((b - 1.9) / 1.2))); // sonst werden die Goldsterne im blauen Licht grün
    glut.intensity = weich((a - 0.5) / 1.6) * misch(z.ruhe ? 11 : 4.5, 7, weich((b - 1.9) / 1.2)) * puls; glut.position.y = 0.7 + weich((b - 2.3) / 2) * 0.5;
    kegelMat.uniforms.k.value = weich((b - 1.4) / 1.2) * puls * (1 - weich(z.tauch * 2)); kegel.visible = staub.visible = b > 1.3;
    smat.opacity = weich((b - 1.7) / 1) * 0.8 * (1 - weich(z.tauch * 1.3));
    ss.forEach(([w, r, t0, v], i) => { const t = (t0 + z.zeit * v) % 1, R = r * misch(0.8, 1.9, t); sp.set([cos(w + t * 2) * R, 0.6 + t * 4.4, sin(w + t * 2) * R], i * 3); }); sgeo.attributes.position.needsUpdate = true;
    cam.position.copy(blick).addScaledVector(richtung, abstand); cam.up.set(0, 1, 0); cam.lookAt(blick);
    const fov = misch(30, 78, weich(z.tauch * 1.2 - 0.2)); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (z.tauch > 0) { // Bogen über die Öffnung, dann senkrecht hinein
      const t = z.tauch, r = 1 - t, p = cam.position;
      p.set(0, r * r * p.y + 2 * r * t * 8.5 + t * t * 0.35, r * r * p.z + 2 * r * t * 1.6 + 0.04);
      cam.lookAt(0, misch(blick.y, -1.5, weich(t * 1.1)), 0); cam.updateMatrixWorld();
    }
    katzen?.zeichne(z.ruhe ? -1 : a - KATZEN_AB, misch(1, 0.45, nacht));
    // Bänder laufen in die Schachtel; ihr Ende trifft im Bild genau auf die Schienen
    schimmer.visible = b > 1.5; schimmer.material.opacity = weich((b - 1.5) / 0.8) * (1 - weich((rein - 0.12) / 0.42));
    const g = weich((b - 2.05) / 1.25), offen = rein > 0 && !!fahrt; gleise.forEach(m => { m.visible = g > 0 && !z.ruhe; });
    if (offen) { fahrt.zeichne(z.fahrtT, W, HO, false, [0, 0], 1 - weich(rein)); cam.updateMatrixWorld(); paket.updateMatrixWorld();
      const p0 = ziel.set(0, 0.11, B - 0.075).applyMatrix4(paket.matrixWorld).project(cam), x0 = p0.x, y0 = p0.y, vorn = p0.z < 1, breit = ziel.set(1, 0.11, B - 0.075).applyMatrix4(paket.matrixWorld).project(cam).x - x0;
      const s = vorn && y0 > -1.15 && fahrt.schienenBei(y0, z.fahrtT); if (s) gleise.forEach((m, i) => { m.ende = [klemm((s[i][0] - x0) / breit, -0.85, 0.85), klemm(s[i][1] / breit, 0.015, 0.12)]; }); }
    if (g > 0) gleise.forEach(m => m.wachse(g, z.zeit * (1 - g)));
    fenster.visible = kulisse.visible = offen; kulisse.material.uniforms.farbe.value.copy(farbe); szene.background = offen ? null : hintergrund; renderer.autoClear = !offen; if (offen) renderer.clearDepth();
    if (!geprobt) { geprobt = true; const alle = [fenster, schimmer, kulisse, ...spalt, ...gleise, ...(katzen?.tiere.map(k => k.g) || [])], w = alle.map(m => m.visible); alle.forEach(m => { m.visible = true; }); gleise.forEach(m => m.wachse(1, 0)); renderer.render(szene, cam); alle.forEach((m, i) => { m.visible = w[i]; }); const v = [kegel.visible, staub.visible]; kegel.visible = staub.visible = true; renderer.render(szene, cam); [kegel.visible, staub.visible] = v; } // Lichtkegel und Staub schon jetzt übersetzen
    renderer.render(szene, cam); renderer.autoClear = true;
  }
  let geprobt = false, tot = false;
  const naechstesBild = () => new Promise((f, nein) => requestAnimationFrame(() => tot ? nein(new Error("geschlossen")) : f()));
  let bereit = null; // Fahrt und Halle bauen und vorrechnen, sobald die Dateien da sind; läuft schon, während der Code getippt wird
  const vorbereiten = () => bereit ||= (async () => {
    await Promise.race([Promise.all([laedt, katzenDa]), new Promise(f => setTimeout(f, 15000))]); await naechstesBild();
    if (katzen) { paket.add(katzen.gruppe); geprobt = false; await naechstesBild(); } // das nächste Bild übersetzt das Fell mit; erst jetzt, damit der Schriftzug nicht hängt
    if (medien && katzen) medien.katzen = katzen;
    fahrt = baueFahrt(renderer, rnd, abdruckBild, medien, ticket); await naechstesBild();
    try { await fahrt.vorbereiten(W, HO, naechstesBild); } catch (e) { if (!tot) console.warn("Vorbereitung unvollständig", e); }
    return fahrt;
  })();

  const strahl = new THREE.Raycaster();
  return {
    groesse, paketBild, ticketBild,
    vorbereiten, fahrtZeigen: (t, ruhe, kipp) => fahrt.zeichne(t, W, HO, ruhe, kipp), imBild: (x, y) => [x / W * 2 - 1, 1 - y / HO * 2],
    trifftSchleife(x, y) { strahl.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / HO * 2), cam); return strahl.intersectObject(griff).length > 0; },
    meterProPixel: () => 2 * abstand * 0.268 / HO,
    weg() { tot = true; const raeume = () => { fahrt?.weg(); laedt.then(() => medien?.weg()); [szene, fahrt?.szene, fahrt?.halle.szene].filter(Boolean).forEach(s => s.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); })); renderer.dispose(); renderer.forceContextLoss(); }; bereit ? bereit.then(raeume, raeume) : raeume(); }, // läuft die Vorbereitung noch, erst danach aufräumen
  };
}
