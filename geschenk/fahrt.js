// Die Reise als nächtliche Achterbahnfahrt aus der Ich-Perspektive.
// Lift → Wald → Welle → Hochhausschlucht → Stollen → Leichenschauhaus (halle.js). Oberflächen und Modelle sind Scans aus medien.js; ohne sie läuft die Fahrt mit einfachen Farben.
import * as THREE from "./three.module.min.js";
import { baueOptik } from "./optik.js?v=80";
import { baueHalle } from "./halle.js?v=80";

const { sin, cos, PI, min, max, hypot, abs, floor, sqrt } = Math;
const klemm = (x, a = 0, b = 1) => min(b, max(a, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); }, misch = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const PUNKTE = [[0, 2, 24], [0, 2, 2], [0, 13, -20], [0, 29, -46], [0, 36.5, -61], [1, 36, -72], [3, 26, -86], [4, 9, -102], [0, 3, -118], [-12, 3.5, -138], [-14, 6, -158], [0, 3.5, -178], [13, 6, -198], [10, 14, -217],
  [2, 26, -236], [0, 30, -250], [-4, 24, -264], [-8, 8, -281], [-6, 3.5, -300], [0, 3, -322], [8, 3, -346], [9, 5, -370], [5, 13, -392], [0, 19, -410], [-1, 20, -430], [1, 21, -450],
  [7, 24, -470], [2, 13, -492], [-12, 8, -512], [-10, 12, -534], [5, 19, -553], [9, 14, -573], [4, 5, -593], [0, 1.5, -611], [0, -3, -632], [0, -4, -662], [0, -4, -694], [0, -4, -722], [0, -4, -750]];
const HALTE = [-108, -268, -446, -612]; // z der vier Stationen
const TUER = -724, N = 1840, NEBEL = 0.0165, NACHT = 0x050f18;

export function baueFahrt(renderer, rnd, abdruckBild, medien, ticket) {
  const szene = new THREE.Scene(); szene.background = new THREE.Color(NACHT); szene.fog = new THREE.FogExp2(NACHT, NEBEL);
  const cam = new THREE.PerspectiveCamera(82, 1, 0.1, 400); szene.add(cam);

  // ---------- Strecke: Punkte, Richtung, Neigung ----------
  const kurve = new THREE.CatmullRomCurve3(PUNKTE.map(p => V(...p)), false, "centripetal"); kurve.arcLengthDivisions = 3000;
  const LANG = kurve.getLength(), P = kurve.getSpacedPoints(N), T = P.map((p, i) => P[min(N, i + 1)].clone().sub(P[max(0, i - 1)]).normalize());
  const zuS = z => { let i = 0; while (i < N && P[i].z > z) i++; return i / N * LANG; };
  let neig = T.map((t, i) => { const a = T[max(0, i - 12)], b = T[min(N, i + 12)]; return klemm((a.x * b.z - a.z * b.x) * -2.6, -1, 1); });
  for (let k = 0; k < 3; k++) neig = neig.map((_, i) => { let s = 0, n = 0; for (let j = max(0, i - 22); j <= min(N, i + 22); j++) { s += neig[j]; n++; } return s / n; });
  const r0 = zuS(-404), r1 = zuS(-444), RE = [], HO = [];
  P.forEach((p, i) => {
    const re = V(0, 1, 0).cross(T[i]).negate().normalize(), ho = re.clone().cross(T[i]).normalize(), w = neig[i] + 2 * PI * weich((i / N * LANG - r0) / (r1 - r0)); // eine Schraube nach der Welle
    RE.push(re.clone().multiplyScalar(cos(w)).addScaledVector(ho, sin(w))); HO.push(ho.clone().multiplyScalar(cos(w)).addScaledVector(re, -sin(w)));
  });
  const an = (s, r = 0, h = 0) => { const i = klemm(floor(s / LANG * N), 0, N); return P[i].clone().addScaledVector(RE[i], r).addScaledVector(HO[i], h); };

  // Fahrplan: Kettenlift konstant, danach Tempo aus dem Gefälle, am Ende bremst der Zug
  const sLift = zuS(-66), sEnde = zuS(TUER + 0.9), sBrems = zuS(-655), zeitS = [0], tempo = [];
  { const ds = LANG / N; let v = 11; for (let i = 0; i <= N; i++) { const s = i * ds; const soll = s < sLift ? 11 : s > sBrems ? 13 : sqrt(150 + 9.8 * 1.7 * max(0, 37 - P[i].y)); v += (soll - v) * min(1, ds / 5); tempo.push(v); if (i) zeitS.push(zeitS[i - 1] + ds / v); } }
  const nT = floor(zuS(TUER) / LANG * N), wannS = s => zeitS[klemm(Math.round(s / LANG * N), 0, N)], tTuer = wannS(sEnde), starts = HALTE.map(z => wannS(zuS(z)));
  const woT = t => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (zeitS[m] <= t) a = m; else b = m; } return a + klemm((t - zeitS[a]) / (zeitS[b] - zeitS[a])); };

  // ---------- Bauteile ----------
  // Oberfläche aus einem Scan; m = Kantenlänge der Kachel in Metern, passend zu UVs in Metern
  const kopien = [], stoff = (name, m, ersatz, mehr = {}) => {
    if (!medien) return new THREE.MeshStandardMaterial({ color: ersatz, roughness: 0.9, ...mehr });
    const k = Object.fromEntries(Object.entries(medien.karten(name)).map(([a, t]) => { const c = t.clone(); c.repeat.set(1 / m, 1 / m); kopien.push(c); return [a, c]; }));
    return new THREE.MeshStandardMaterial({ ...k, roughness: 1, ...mehr });
  };
  function kiste(b, h, t, laengs = "y") { // Quader mit UVs in Metern, Maserung entlang der langen Seite
    const g = new THREE.BoxGeometry(b, h, t), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = abs(n.getX(i)) > 0.5, ny = abs(n.getY(i)) > 0.5; let a = nx ? [z, y] : ny ? [x, z] : [x, y]; if (laengs === "x" && !nx) a = [a[1], a[0]]; u.setXY(i, ...a); }
    return g;
  }
  function band(prof, mat, von = 0, bis = nT, schritt = 1, rauh = 0) { // Profil entlang der Strecke ziehen, rauh = Buckel in Metern
    const pos = [], uv = [], idx = [], n = prof.length, m = n + 1, um = [0]; for (let k = 0; k < n; k++) um.push(um[k] + hypot(prof[k][0] - prof[(k + 1) % n][0], prof[k][1] - prof[(k + 1) % n][1])); let r = 0;
    for (let i = von; i <= bis; i += schritt, r++) for (let k = 0; k < m; k++) {
      const q = prof[k % n], w = rauh ? 1 + rauh * (sin(k % n * 2.1 + i * 0.23) + sin(k % n * 4.7 - i * 0.41) * 0.6 + (rnd() - 0.5) * (k % n ? 0.5 : 0)) : 1, x = q[0] * w, y = q[1] * w, p = P[i], a = RE[i], b = HO[i];
      pos.push(p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y); uv.push(um[k], i / N * LANG); }
    for (let i = 0; i < r - 1; i++) for (let k = 0; k < n; k++) { const a = i * m + k; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.frustumCulled = false; szene.add(o); return o;
  }
  const rohr = (x, y, r, n = 6) => Array.from({ length: n }, (_, k) => [x + cos(k / n * 2 * PI) * r, y + sin(k / n * 2 * PI) * r]);
  const stahl = stoff("rost", 1.6, 0x8e0b17, { color: 0xb8202c, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide, emissive: 0x140003 }), dunkel = stoff("rost", 2, 0x2c3a44, { color: 0x3a4149, metalness: 0.3, side: THREE.DoubleSide }), holz = stoff("holz", 1.6, 0x4d4038);
  band(rohr(-0.6, 0, 0.09), stahl); band(rohr(0.6, 0, 0.09), stahl); band(rohr(0, -0.55, 0.13), dunkel, 0, nT, 2);
  function viele(geo, mat, liste) { // liste: [Vektor, Quaternion, Skalierung]
    const m = new THREE.InstancedMesh(geo, mat, liste.length), M = new THREE.Matrix4(); liste.forEach(([p, q, s], i) => m.setMatrixAt(i, M.compose(p, q, s))); m.frustumCulled = false; szene.add(m); return m;
  }
  const wirft = (o, nimmt = true) => { o.castShadow = true; o.receiveShadow = nimmt; return o; };
  const lage = i => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(RE[i], HO[i], RE[i].clone().cross(HO[i]))), eins = V(1, 1, 1), dreh = w => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), w);
  const schwellen = [], stuetzen = [];
  for (let i = 0; i < nT; i += 4) schwellen.push([an(i / N * LANG, 0, -0.14), lage(i), eins]);
  for (let i = 0; i < N; i += 26) { const p = P[i]; if (HO[i].y > 0.75 && p.y > 1.5) [-1, 1].forEach(k => { const f = V(p.x + k * (1 + p.y * 0.12), -0.6, p.z), o = an(i / N * LANG, 0, -0.6), d = o.clone().sub(f); stuetzen.push([f.clone().add(o).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, d.length(), 1)]); }); }
  viele(kiste(1.7, 0.12, 0.26, "x"), holz, schwellen); viele(new THREE.CylinderGeometry(0.13, 0.17, 1, 6), dunkel, stuetzen);

  // Gelände: Laub, Sand, Asphalt; neben der Strecke leicht hügelig
  const mitte = z => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].z >= z) a = m; else b = m; } return P[a].x; };
  const gelaende = (x, z) => { const a = weich((abs(x - mitte(z)) - 2.5) / 14); return -0.6 + a * (1.1 + sin(x * 0.19 + z * 0.07) * 0.9 + sin(x * 0.07 - z * 0.13) * 1.1) + (sin(x * 1.3 + z * 0.7) + sin(z * 1.7 - x * 0.5)) * 0.045; };
  const boeden = [[40, -252, "laub", 3.2, 0x0c1a22, 0x9a8f86], [-252, -436, "sand", 5, 0x16242c, 0xa9adb0], [-436, -604.5, "asphalt", 4.5, 0x0c1218, 0x8d959c]].map(([z0, z1, name, m, ersatz, farbe]) => {
    const g = new THREE.PlaneGeometry(200, z0 - z1, 90, floor((z0 - z1) / 1.6)); g.rotateX(-PI / 2); g.translate(0, 0, (z0 + z1) / 2); const p = g.attributes.position, u = g.attributes.uv, eben = name === "asphalt";
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, eben ? -0.6 : gelaende(x, z)); u.setXY(i, x, z); } g.computeVertexNormals();
    const o = new THREE.Mesh(g, stoff(name, m, ersatz, medien ? { color: farbe, roughness: eben ? 0.55 : 1 } : {})); o.receiveShadow = true; szene.add(o); return o;
  });
  const hemi = new THREE.HemisphereLight(0x4f86ad, 0x05080b, 0.35); szene.add(hemi); const mond = new THREE.DirectionalLight(0x9fcdf0, 0.9); mond.position.set(-3, 5, -7); szene.add(mond);
  const lampe = new THREE.SpotLight(0xffeedb, 60, 110, 0.62, 0.85, 0.75); lampe.position.set(0.55, -0.75, -1.4); lampe.target.position.set(0, -0.9, -12); cam.add(lampe, lampe.target);
  lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.camera.near = 1; lampe.shadow.camera.far = 60; lampe.shadow.bias = -0.0015; lampe.shadow.normalBias = 0.03; lampe.shadow.radius = 3;
  let dom = null, umwelt = null;
  if (medien) { // Wolkenhimmel mit Mond, geht am Horizont in den Nebel über
    dom = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { bild: { value: medien.t.himmel }, nacht: { value: new THREE.Color(NACHT) }, hell: { value: 1 } },
      vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D bild;uniform vec3 nacht;uniform float hell;varying vec3 d;void main(){vec3 n=normalize(d);vec2 u=vec2(fract(atan(n.x,-n.z)/6.28318+.6),asin(clamp(n.y,0.,1.))/1.5708);
        vec3 c=texture2D(bild,vec2(u.x,clamp(u.y,.02,.98))).rgb;c=pow(c,vec3(1.7))*vec3(.32,.5,.62)*.62;gl_FragColor=vec4(mix(nacht,c,smoothstep(.0,.3,n.y))*hell,1.);}` })); dom.frustumCulled = false; dom.renderOrder = -10;
    const s = new THREE.Scene(); s.add(dom); const pm = new THREE.PMREMGenerator(renderer); umwelt = pm.fromScene(s, 0.02, 0.1, 500); pm.dispose(); szene.environment = umwelt.texture; szene.add(dom);
  }
  const blitz = new THREE.HemisphereLight(0xcfe8ff, 0x31506a, 0); szene.add(blitz);

  function verschmelzen(teile) { const l = { position: [], normal: [], uv: [] }; teile.forEach(g => { g = g.toNonIndexed(); for (const k in l) for (const v of g.attributes[k].array) l[k].push(v); }); const g = new THREE.BufferGeometry(); for (const k in l) g.setAttribute(k, new THREE.Float32BufferAttribute(l[k], k === "uv" ? 2 : 3)); return g; }
  let lauf = 0; const ast = (von, nach, a, b, n = 5) => { const d = nach.clone().sub(von), L = d.length(), g = new THREE.CylinderGeometry(b, a, L, n, 1, true), u = g.attributes.uv, k = max(1, Math.round(2 * PI * a / 1.2)) * 1.2; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * L + lauf); lauf += L; g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); const m = von.clone().add(nach).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return g; };
  // Gescanntes Modell mehrfach aufstellen
  const glas = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1 });
  function modell(name, liste, mehr = {}, leuchtet = 0) { if (!medien) return; const mat = new THREE.MeshStandardMaterial({ ...medien.karten(name), ...mehr }); wirft(viele(medien.geo[name].haupt, mat, liste)); if (medien.geo[name].glas) viele(medien.geo[name].glas, Object.assign(glas.clone(), { emissive: new THREE.Color(leuchtet), emissiveIntensity: 6 }), liste); }
  const streu = (n, von, bis, nah, weit, gr0, gr1) => Array.from({ length: n }, () => { const p = an(misch(zuS(von), zuS(bis), rnd())), x = p.x + (rnd() < 0.5 ? -1 : 1) * misch(nah, weit, rnd() ** 1.5); return [V(x, gelaende(x, p.z) - 0.03, p.z), dreh(rnd() * 6.3), V(1, 1, 1).multiplyScalar(misch(gr0, gr1, rnd()))]; });

  // 1 | Wald: kahle Bäume, Augen, Anhänger ohne Namen
  const baum = () => { const t = []; let p = V(0, -0.6, 0), r = 0.42; const st = []; for (let k = 0; k < 6; k++) { const q = p.clone().add(V((rnd() - 0.5) * 1.5, 2.3, (rnd() - 0.5) * 1.5)); t.push(ast(p, q, r, r * 0.76, 10)); p = q; r *= 0.76; st.push([q, r]); }
    st.slice(1).forEach(([q, d]) => { for (let k = 0; k < 3; k++) { const w = rnd() * 2 * PI, l = 1.8 + rnd() * 2.6, m = q.clone().add(V(cos(w) * l, 0.4 + rnd() * 1.5, sin(w) * l)); t.push(ast(q, m, d * 0.6, d * 0.3, 4)); for (let j = 0; j < 2; j++) t.push(ast(m, m.clone().add(V(cos(w + (rnd() - 0.5) * 2) * 1.5, rnd() * 1.4 - 0.5, sin(w + (rnd() - 0.5) * 2) * 1.5)), d * 0.3, 0.012, 3)); } }); return verschmelzen(t); };
  const rinde = stoff("rinde", 1.2, 0x55626a, medien ? { color: 0xb4b4ae } : {}), licht = []; // licht: x,y,z, r,g,b, Größe, Art(0 Lampe,1 Auge,2 Fenster), Saat
  for (let v = 0; v < 3; v++) wirft(viele(baum(), rinde, Array.from({ length: medien ? 34 : 62 }, () => { const s = misch(zuS(-92), zuS(-232), rnd()), seite = rnd() < 0.5 ? -1 : 1, p = an(s), a = 4.8 + Math.pow(rnd(), 1.6) * 24; return [V(p.x + seite * a, gelaende(p.x + seite * a, p.z) + 0.3, p.z), dreh(rnd() * 6), V(1, 0.9 + rnd() * 0.8, 1).multiplyScalar(0.8 + rnd() * 0.5)]; })));
  for (let k = 0; k < 80; k++) { const p = an(misch(zuS(-104), zuS(-226), rnd())), x = p.x + (rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 7), y = 0.8 + rnd() * 5, s = rnd(); [-0.2, 0.2].forEach(d => licht.push([x + d, y, p.z, 1, 0.22, 0.1, 0.24, 1, s])); }
  const tannen = []; // Fotokarten echter Tannen, drehen sich um die Hochachse zur Kamera
  if (medien) {
    for (let v = 0; v < 3; v++) {
      const g = new THREE.PlaneGeometry(4.13, 8.26); g.translate(0, 4.05, 0); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (v + misch(0.004, 0.996, u.getX(i))) / 3);
      const orte = Array.from({ length: 66 }, (_, k) => { const p = an(k < 12 ? misch(0, zuS(-90), rnd()) : misch(zuS(-90), zuS(-246), rnd())), x = p.x + (rnd() < 0.5 ? -1 : 1) * (6.5 + rnd() ** 1.3 * 32), s = 1 + rnd() * 1.1; return [V(x, gelaende(x, p.z) - 0.1, p.z), new THREE.Quaternion(), V(s * (rnd() < 0.5 ? -1 : 1), s * (0.95 + rnd() * 0.3), s)]; });
      const m = wirft(viele(g, new THREE.MeshStandardMaterial({ map: medien.t.tannen, normalMap: medien.t.tannen_n, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.5 }), orte), false); m.userData.orte = orte; tannen.push(m);
    }
    modell("farn", streu(130, -84, -244, 1.8, 11, 0.8, 1.7), { alphaTest: 0.4, side: THREE.DoubleSide }); modell("stumpf", streu(16, -84, -236, 3, 9, 0.8, 1.6)); modell("stamm", streu(12, -84, -236, 3.4, 10, 1.4, 2.6)); modell("felsen", [...streu(12, -70, -240, 7, 15, 0.6, 1.1), ...streu(9, -262, -300, 6, 14, 0.6, 1.2)]);
  }
  const schild = t => { const c = document.createElement("canvas"); c.width = 160; c.height = 288; const g = c.getContext("2d"); g.fillStyle = "#d9d2c0"; g.beginPath(); g.moveTo(36, 4); g.lineTo(124, 4); g.lineTo(156, 44); g.lineTo(156, 284); g.lineTo(4, 284); g.lineTo(4, 44); g.fill(); g.fillStyle = "#050f18"; g.beginPath(); g.arc(80, 34, 11, 0, 7); g.fill();
    g.font = "700 25px Archivo, sans-serif"; g.fillText("Name", 20, 98); g.font = "900 66px Archivo, sans-serif"; g.fillStyle = "#a80f1d"; g.fillText("?", 20, 164); g.fillStyle = "#050f18"; g.font = "700 25px Archivo, sans-serif"; g.fillText("Nr. " + t, 20, 262); g.fillRect(20, 176, 120, 3); g.fillRect(20, 222, 120, 3); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: x, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, roughness: 0.9 }); };
  const smats = [7, 112, 48, 231].map(schild), sgeo = new THREE.PlaneGeometry(0.62, 1.1), faden = new THREE.CylinderGeometry(0.008, 0.008, 9, 3); sgeo.translate(0, -0.55, 0); faden.translate(0, 4.4, 0);
  const schilder = Array.from({ length: 30 }, (_, k) => { const s = misch(zuS(-112), zuS(-218), (k + rnd() * 0.5) / 30), g = new THREE.Group(), p = an(s, (k % 2 ? -1 : 1) * (1.5 + rnd() * 1.5), 2.6 + rnd() * 1.4); g.position.copy(p); g.add(wirft(new THREE.Mesh(sgeo, smats[k % 4])), new THREE.Mesh(faden, dunkel)); szene.add(g); return g; });

  // 2 | Welle: Palmen, dann mitten durch die Röhre
  const palme = (() => { const t = []; let p = V(0, -0.6, 0); for (let k = 0; k < 7; k++) { const q = p.clone().add(V(0.12 + k * 0.1, 1.5, 0)); t.push(ast(p, q, 0.24 - k * 0.018, 0.22 - k * 0.018, 6)); p = q; } for (let k = 0; k < 9; k++) { const w = k / 9 * 2 * PI; let a = p.clone(); for (let j = 1; j < 5; j++) { const b = p.clone().add(V(cos(w) * j * 0.95, 0.7 * j - 0.24 * j * j, sin(w) * j * 0.95)), g = ast(a, b, 0.34 - j * 0.05, 0.26 - j * 0.05, 3); t.push(g); a = b; } } return verschmelzen(t); })();
  wirft(viele(palme, stoff("rinde", 1.2, 0x3d5a5e, medien ? { color: 0x8d9a86, side: THREE.DoubleSide } : {}), Array.from({ length: 34 }, () => { const p = an(misch(zuS(-266), zuS(-306), rnd())); return [V(p.x + (rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 16), 0, p.z), dreh(rnd() * 6), V(1, 1, 1).multiplyScalar(0.8 + rnd() * 0.5)]; })));
  const wA = floor(zuS(-300) / LANG * N), wB = floor(zuS(-398) / LANG * N), WM = 60, WW = 44, wp = [], wu = [], wt = [], wi = []; let wr = 0;
  for (let i = wA; i <= wB; i += 3, wr++) for (let k = 0; k <= WM; k++) { // k bis WW: Wand mit Auslauf nach unten, danach die Wasserfläche unter den Schienen zurück zum Anfang
    const u = (i - wA) / (wB - wA), p = P[i], unten = max(0, p.y - 3.2) - 1.4 * (1 - weich(u * 7)) - 5 * weich((u - 0.88) / 0.12);
    const wand = w => { const th = misch(-0.55, 3.75, klemm((w - 0.08) / 0.84)), R = misch(16, 5.6, weich(u * 5)) + 0.7 * sin(u * 26 + w * WW * 0.3), a = max(0, 1 - w / 0.08, (w - 0.92) / 0.08), y = max(unten, p.y + 1.6 + sin(th) * R); return [p.x + cos(th) * R * 1.05 + (w < 0.5 ? 1 : -1) * 0.7 * a * a, misch(y, unten, a)]; };
    const f = (k - WW) / (WM - WW), [x, y] = f <= 0 ? wand(k / WW) : [misch(wand(1)[0], wand(0)[0], f), unten + 0.16 * sin(u * 70 + k * 1.3) * sin(f * PI)];
    wp.push(x, y, p.z); wt.push(y - gelaende(x, p.z)); /* Wassertiefe, für den Schaum am Ufer */ wu.push(u, f <= 0 ? k / WW : 1 - f); }
  for (let i = 0; i < wr - 1; i++) for (let k = 0; k < WM; k++) { const a = i * (WM + 1) + k; wi.push(a, a + WM + 1, a + 1, a + 1, a + WM + 1, a + WM + 2); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(wu, 2)); wg.setAttribute("tiefe", new THREE.Float32BufferAttribute(wt, 1)); wg.setIndex(wi);
  const wellenMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { zeit: { value: 0 }, nacht: { value: new THREE.Color(NACHT) } },
    vertexShader: "attribute float tiefe;varying float tf;varying vec2 q;varying float d;void main(){tf=tiefe;q=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=length(p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader: `uniform float zeit;uniform vec3 nacht;varying vec2 q;varying float d,tf;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float ufer=n(vec2(q.x*90.,q.y*46.)+zeit*.6)*.6+n(vec2(q.x*260.,q.y*130.)-zeit)*.3;if(tf<ufer*.45)discard;vec2 p=vec2(q.x*26.+q.y*5.,q.y*30.-zeit*3.2);float a=n(p)+.5*n(p*2.3+7.)+.25*n(p*5.1);float l=smoothstep(.82,1.,1.-abs(a-.9)*1.7);float s=smoothstep(.8,1.,q.y+n(vec2(q.x*70.,zeit*2.))*.16);s=max(s,.8*smoothstep(.13,.0,q.y+n(vec2(q.x*70.,zeit*2.+9.))*.1));s=max(s,1.25*smoothstep(1.,.1,tf-ufer*.7));
      vec2 e=vec2(.22,.3);float b=n(p+e)+.5*n((p+e)*2.3+7.)+.25*n((p+e)*5.1),hang=clamp((b-a)*1.6,-1.,1.);float fein=n(p*9.)*.6+n(p*21.)*.4,nah=1./(1.+d*d*.006);
      vec3 c=mix(vec3(.004,.028,.04),vec3(.012,.12,.15),smoothstep(.3,1.3,a))*(1.+hang*.9);c+=vec3(.10,.30,.36)*pow(max(0.,hang),2.)*1.1*(.4+nah);c+=vec3(.7,.85,.9)*pow(max(0.,hang*.75+fein*.45),7.)*(.25+1.6*nah);c+=vec3(.2,.42,.46)*l*.16;
      c=mix(c,vec3(.42,.52,.56)*(.35+.65*fein)*(.45+.6*n(p*2.7)+.4*hang),clamp(s*(.55+.7*n(p*3.1)),0.,1.));gl_FragColor=vec4(mix(nacht,c,exp(-pow(d*${(NEBEL * 0.9).toFixed(4)},2.))),1.);
      }` });
  const welle = new THREE.Mesh(wg, wellenMat); welle.frustumCulled = false; szene.add(welle);

  // 3 | Hochhausschlucht: Fenster mit Räumen dahinter erlöschen, sobald der Zug näher kommt. In manchen steht jemand.
  const haus = [], hz = [zuS(-440), zuS(-590)];
  for (let k = 0; k < 64; k++) { const s = misch(hz[0], hz[1], floor(k / 2) / 32), p = an(s), seite = k % 2 ? 1 : -1, b = 7 + rnd() * 4, h = 24 + rnd() * 42, x = p.x + seite * (6 + rnd() * 3 + b / 2), g = kiste(b, h, 4.6); g.translate(x, h / 2 - 0.6, p.z); haus.push(g); }
  const fassade = stoff("beton", 4, 0x1b2a36, medien ? { color: 0x8b949b } : {});
  fassade.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 hP,hN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nhP=position;hN=normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 hP,hN;float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.55);}`).replace("#include <map_fragment>", `#include <map_fragment>
      vec3 hE=vec3(0.);float hF=0.;if(abs(hN.y)<.5){vec3 n=normalize(hN),t=vec3(n.z,0.,-n.x);vec2 q=vec2(dot(hP,t)+400.,hP.y+.6),G=vec2(2.6,3.1),z=floor(q/G),f=fract(q/G);vec3 id=vec3(z,floor(dot(hP,n)/2.)+n.x*3.);
        float r=hh(id),r2=hh(id+7.);vec2 e=smoothstep(vec2(.13,.2),vec2(.15,.215),f)*(1.-smoothstep(vec2(.85,.84),vec2(.87,.855),f));hF=e.x*e.y*step(1.,z.y);float steg=(1.-smoothstep(.012,.02,abs(f.x-.5)))*hF;
        diffuseColor.rgb*=.75+.25*smoothstep(.0,.06,min(f.y,1.-f.y));float schmutz=smoothstep(.2,.0,f.y)*step(.13,f.x)*step(f.x,.87);diffuseColor.rgb*=1.-.35*schmutz;
        if(hF>.0){vec3 d=normalize(hP-cameraPosition);vec3 k=vec3(dot(d,t),d.y,max(.05,-dot(d,n))),p=vec3(f*G,0.),B=vec3(G,3.6);vec3 a=vec3(k.x>0.?B.x-p.x:-p.x,k.y>0.?B.y-p.y:-p.y,B.z)/k;float w=min(a.x,min(a.y,a.z));vec3 h=p+k*w;
          vec3 wand=a.y<=w?(k.y>0.?vec3(.7,.68,.62):vec3(.25,.18,.13)):mix(vec3(.62,.55,.44),vec3(.4,.5,.5),step(.6,r2));if(a.z<=w)wand*=.8+.2*step(.5,fract(h.x*1.3));
          float an=step(.58,r)*smoothstep(15.+r2*24.,21.+r2*24.,distance(hP,cameraPosition));float schein=1.5/(.5+dot(h-vec3(B.x*.5,B.y,1.6),h-vec3(B.x*.5,B.y,1.6)));
          vec3 li=mix(vec3(1.,.62,.3),vec3(.75,.9,1.),step(.78,r2));hE=wand*li*schein*an*1.5;
          vec2 m=p.xy+k.xy*(1.1/k.z);float dun=1.;if(fract(r*37.)<.16){m-=vec2(B.x*(.35+.3*r2),0.);dun=min(smoothstep(.13,.17,length((m-vec2(0.,1.72))*vec2(1.,.8))),1.-(1.-smoothstep(.22,.26,abs(m.x)+max(0.,m.y-1.3)*.35))*step(m.y,1.52));}
          hE*=dun;float vor=step(.45,fract(r*13.))*smoothstep(.27,.25,f.x>.5?1.-f.x:f.x);hE=mix(hE,li*vec3(.3,.2,.16)*an*(.6+.4*sin(f.x*90.)),vor);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.02),hF);hE*=hF;hE*=1.-steg;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05),steg);} }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,hF);").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hE;");
  };
  { const o = new THREE.Mesh(verschmelzen(haus), fassade); o.receiveShadow = true; o.frustumCulled = false; szene.add(o); }
  if (medien) { // Straße: abgedeckte Autos und alte Laternen
    const autos = [], lat = []; for (let k = 0; k < 22; k++) { const s = misch(zuS(-446), zuS(-598), (k + rnd() * 0.4) / 22), p = an(s), i = floor(s / LANG * N), w = Math.atan2(T[i].x, T[i].z), seite = k % 2 ? 1 : -1; autos.push([V(p.x + seite * (3 + rnd() * 0.5), -0.6, p.z), dreh(w + (rnd() - 0.5) * 0.12), eins]); if (k % 2) { const x = p.x + seite * 4.9; lat.push([V(x, -0.6, p.z - 3), dreh(w), V(1, 1, 1).multiplyScalar(1.5)]); licht.push([x, 4.7, p.z - 3, 1, 0.62, 0.3, 1.1, 0, 2]); } }
    modell("auto", autos); modell("strassenlampe", lat, {}, 0xff9a45);
  }

  // 4 | Stollen: Streben, rote Lampen, am Ende wartet jemand
  const tA = floor(zuS(-603) / LANG * N), gang = Array.from({ length: 22 }, (_, k) => { const w = misch(-0.5, PI + 0.5, k / 21); return [cos(w) * 3.45, 1 + sin(w) * 3.3]; }); { const o = band(gang, stoff("fels", 3.2, 0x39322e, { side: THREE.DoubleSide, ...(medien ? { color: 0xb9b4ae } : {}) }), tA, nT, 2, 0.035); o.receiveShadow = true; }
  const pfosten = [], balken = [], laternen = [];
  for (let i = tA; i < nT; i += 9) {
    const s = i / N * LANG, q = lage(i); [-1, 1].forEach(k => pfosten.push([an(s, k * 2.45, 1.05), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), k * 0.07 + (rnd() - 0.5) * 0.05)), eins])); balken.push([an(s, 0, 3.12), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (rnd() - 0.5) * 0.06)), eins]);
    if ((i - tA) % 27 === 0) { laternen.push([an(s, 0.9, 2.18), q, V(2.4, 2.4, 2.4)]); const p = an(s, 0.9, 2.5); licht.push([p.x, p.y, p.z, 1, 0.16, 0.08, 0.5, 0, 2]); }
  }
  wirft(viele(kiste(0.32, 4.1, 0.32), holz, pfosten)); wirft(viele(kiste(5.5, 0.36, 0.34, "x"), holz, balken)); modell("laterne", laternen, {}, 0xff2a14);
  { // Portal: Betonwand, Öffnung etwas enger als der Stollen und gleich ausgerichtet, damit ringsum keine Lücke bleibt
    const f = new THREE.Shape([[-60, -6], [60, -6], [60, 46], [-60, 46]].map(q => new THREE.Vector2(...q))), loch = new THREE.Path(), o = new THREE.Mesh(undefined, stoff("beton", 5, 0x1b2a36, medien ? { color: 0x6d747a, side: THREE.DoubleSide } : {})); loch.setFromPoints(Array.from({ length: 41 }, (_, k) => { const w = misch(-0.5, PI + 0.5, k / 40); return new THREE.Vector2(cos(w) * 3.05, 1 + sin(w) * 3.05); })); f.holes.push(loch);
    o.geometry = new THREE.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: false, curveSegments: 24 }); o.position.copy(P[tA]); o.quaternion.copy(lage(tA)); o.translateZ(-0.2); o.receiveShadow = true; szene.add(o);
  }
  const rotlicht = new THREE.PointLight(0xff3a22, 0, 24, 1.3); szene.add(rotlicht);
  const fc = document.createElement("canvas"); fc.width = 512; fc.height = 1024; { const g = fc.getContext("2d"); g.fillStyle = "#02060a"; g.beginPath(); g.ellipse(256, 128, 58, 74, 0, 0, 7); g.fill(); g.fillRect(228, 180, 56, 60);
    g.beginPath(); g.moveTo(226, 216); g.bezierCurveTo(150, 236, 118, 250, 106, 320); g.lineTo(78, 560); g.lineTo(112, 572); g.lineTo(142, 400); g.lineTo(128, 760); g.lineTo(178, 768); g.lineTo(186, 1010); g.lineTo(244, 1010); g.lineTo(256, 772); g.lineTo(268, 1010); g.lineTo(326, 1010); g.lineTo(334, 768); g.lineTo(384, 760); g.lineTo(370, 400); g.lineTo(400, 572); g.lineTo(434, 560); g.lineTo(406, 320); g.bezierCurveTo(394, 250, 362, 236, 286, 216); g.fill(); }
  // Gestalt im Kapuzenmantel, in Blender gerendert: 6 Kopfhaltungen, oben nur Gegenlicht, unten nur Scheinwerfer
  const gestalt = new THREE.Group(), figur = medien
    ? new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.44), new THREE.ShaderMaterial({ transparent: true, uniforms: { bild: { value: medien.t.gestalt }, n: { value: 0 }, hinten: { value: 1 }, vorn: { value: 0 }, opacity: { value: 1 } }, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D bild;uniform float n,hinten,vorn,opacity;varying vec2 q;vec4 b(float i,float r){return texture2D(bild,vec2((clamp(q.x,.004,.996)+i)/6.,(clamp(q.y,.003,.997)+r)*.5));}
        void main(){float i=min(floor(n),4.),f=smoothstep(.25,.75,n-i);vec4 h=mix(b(i,1.),b(i+1.,1.),f),v=mix(b(i,0.),b(i+1.,0.),f);gl_FragColor=vec4(h.rgb*hinten+v.rgb*vorn,h.a*opacity);if(gl_FragColor.a<.01)discard;}` }))
    : new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, fog: false })); figur.position.y = 1.12;
  const sc = document.createElement("canvas"); sc.width = sc.height = 256; { const g = sc.getContext("2d"), v = g.createRadialGradient(128, 128, 4, 128, 128, 128); v.addColorStop(0, "#fff"); v.addColorStop(0.3, "rgba(190,230,255,.75)"); v.addColorStop(1, "rgba(60,140,200,0)"); g.fillStyle = v; g.fillRect(0, 0, 256, 256); }
  const schein = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshBasicMaterial({ color: 0x9fc6dc, map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); schein.position.set(0, 1.5, -0.6); gestalt.add(schein, figur); gestalt.position.copy(P[floor(zuS(-700) / LANG * N)]); szene.add(gestalt);
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), stoff("rost", 1.4, 0x3c4648, { color: 0x59656a, metalness: 0.5 })); o.position.copy(P[nT]); o.position.z -= 0.05; szene.add(o); // geschlossene Pendeltür am Stollenende
    [-0.65, 0.65].forEach(x => { const g = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1.6, 1.45), fog: false })); g.position.copy(P[nT]).add(V(x, 1.6, 0)); szene.add(g); }); const spalt = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 2.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1.6, 1.45) })); spalt.position.copy(P[nT]).add(V(0, 1.3, 0)); szene.add(spalt); }
  const halle = baueHalle({ renderer, rnd, medien, stoff, kiste, ticket }), DAUER = tTuer + halle.FAHRZEIT;

  // Fingerabdruck am Himmel über dem Lift
  const himmel = new THREE.Mesh(new THREE.PlaneGeometry(37, 50), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(abdruckBild(900, [120, 205, 255])), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); himmel.position.set(0, 58, -128); szene.add(himmel);

  // Alle kleinen Lichter in einem Rutsch
  for (let i = 0; i < N; i += 9) if (i < tA) [-0.85, 0.85].forEach(x => { const p = an(i / N * LANG, x, -0.1); licht.push([p.x, p.y, p.z, 0.3, 0.75, 1, 0.16, 0, (i * 0.031) % 1]); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(licht.flatMap(l => l.slice(0, 3)), 3)); lg.setAttribute("farbe", new THREE.Float32BufferAttribute(licht.flatMap(l => l.slice(3, 6)), 3)); lg.setAttribute("art", new THREE.Float32BufferAttribute(licht.flatMap(l => l.slice(6)), 3));
  const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { zeit: { value: 0 }, px: { value: 500 } },
    vertexShader: `attribute vec3 farbe,art;uniform float zeit,px;varying vec3 f;varying float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=length(p.xyz),a=1.;k=art.y;
      if(k>1.5)a=smoothstep(16.+art.z*26.,20.+art.z*26.,d)*.8;else if(k>.5)a=step(.12,fract(zeit*.33+art.z))*smoothstep(4.,9.,d);else a=art.z>1.5?1.:.45+.55*step(.5,fract(zeit*1.4-art.z*3.));
      f=farbe*a*(k<.5&&art.z<1.5?.7*smoothstep(1.,14.,d)+.12:1.8)*exp(-pow(d*.0125,2.));gl_Position=projectionMatrix*p;gl_PointSize=a<.01?0.:min(90.,art.x*px/max(.1,-p.z)*(k>1.5?1.:2.6));}`,
    fragmentShader: "varying vec3 f;varying float k;void main(){vec2 c=gl_PointCoord-.5;float a=k>1.5?step(abs(c.x),.3)*step(abs(c.y),.46):smoothstep(.5,.05,length(c));gl_FragColor=vec4(f*a,1.);}" });
  const lichter = new THREE.Points(lg, lm); lichter.frustumCulled = false; szene.add(lichter);

  // Staub und feiner Niesel, der durch den Scheinwerfer zieht; dazu Nebelschwaden im Wald
  const FL = 700, fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: FL * 3 }, () => rnd()), 3));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { zeit: { value: 0 }, px: { value: 500 } },
    vertexShader: `uniform float zeit,px;varying float a;void main(){vec3 B=vec3(18.,12.,34.),w=position*B+vec3(sin(zeit*.6+position.y*40.)*.5,-zeit*1.1,0.);w=mod(w-cameraPosition,B)-B*.5+cameraPosition;vec4 p=viewMatrix*vec4(w,1.);float d=-p.z;vec2 k=(p.xy+vec2(-.5,.8+d*.05))/max(d,.1);
      a=smoothstep(.75,.1,length(k))*smoothstep(.7,2.5,d)*smoothstep(17.,7.,d)*.55;gl_Position=projectionMatrix*p;gl_PointSize=a<.01?0.:clamp(px*.022/d,1.,9.);}`,
    fragmentShader: "varying float a;void main(){gl_FragColor=vec4(vec3(1.,.93,.82)*a*smoothstep(.5,.0,length(gl_PointCoord-.5)),1.);}" }); const flocken = new THREE.Points(fg, fm); flocken.frustumCulled = false; szene.add(flocken);
  const nc = document.createElement("canvas"); nc.width = nc.height = 128; { const g = nc.getContext("2d"); for (let k = 0; k < 40; k++) { const x = 64 + (rnd() - 0.5) * 66, y = 64 + (rnd() - 0.5) * 40, r = 10 + rnd() * 22, v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, "rgba(255,255,255,.12)"); v.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = v; g.fillRect(0, 0, 128, 128); } }
  const ntex = new THREE.CanvasTexture(nc), schwaden = Array.from({ length: 26 }, () => { const p = an(misch(zuS(-88), zuS(-300), rnd())), o = new THREE.Sprite(new THREE.SpriteMaterial({ map: ntex, transparent: true, depthWrite: false, color: 0x4f7488, opacity: 0, fog: false, rotation: rnd() * 0.6 - 0.3 })); o.scale.set(17, 7, 1); o.position.set(p.x + (rnd() - 0.5) * 22, 1 + rnd() * 1.6, p.z); szene.add(o); return o; });

  const optik = baueOptik(); let stufe = 0, schnitt = 16, zaehler = 0; const setze = s => { stufe = s; zaehler = 0; schnitt = 16; if (stufe > 1) { lampe.shadow.autoUpdate = false; lampe.shadow.intensity = 0; } }; // Schatten nur ausblenden: castShadow umzuschalten würde alle Shader neu übersetzen
  const blitze = [wannS(sLift) - 1.6, starts[0] + 1.2, starts[0] + 4.6, starts[1] - 1.2, starts[2] - 0.3], q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), ziel = V(), oben = V();
  return {
    szene, cam, halle, DAUER, tuer: tTuer, geist: wannS(zuS(-697)), starts, blitze, sturz: wannS(zuS(-74)), lift: wannS(sLift), tempo: t => t < tTuer ? tempo[floor(woT(max(0, t)))] : 13 * Math.pow(1 - klemm((t - tTuer) / halle.FAHRZEIT), 2),
    // Bildzeit in ms: schafft das Gerät die Fahrt nicht flüssig, sinkt die Qualität stufenweise
    // takt = Bildabstand, den das Gerät ohne Last schafft (im Stromsparmodus 33 statt 16 ms)
    wache(ms, takt = 16.7) { if (ms > 250) return; schnitt += (ms - schnitt) * 0.08; if (++zaehler > 30 && schnitt > max(20.5, takt * 1.3) && stufe < 3) setze(stufe + 1); },
    // Alles einmal unsichtbar rechnen, damit während der Fahrt nichts mehr nachgeladen wird; danach die Geschwindigkeit messen
    async vorbereiten(w, h, naechstesBild) {
      await Promise.all([optik.uebersetze(renderer, szene, cam), optik.uebersetze(renderer, halle.szene, halle.cam)]);
      const zeige = async t => { optik.probe = true; try { this.zeichne(t, w, h, false); } finally { optik.probe = false; } await naechstesBild(); };
      if (medien) { let k = 0; for (const t of Object.values(medien.t)) { renderer.initTexture(t); if (++k % 4 === 0) await naechstesBild(); } }
      for (const t of [0.5, 3, 6, 9.5, ...starts.flatMap(s => [s, s + 2, s + 4, s + 6]).filter(t => t < tTuer)]) await zeige(t);
      await this.ticketProbe(w, h); let ms = 99;
      for (let k = 0; k < 4; k++) { const t0 = performance.now(); optik.probe = true; try { this.zeichne(starts[2] + 2 + k * 0.1, w, h, false); optik.stoppe(renderer); } finally { optik.probe = false; } ms = min(ms, performance.now() - t0); await naechstesBild(); }
      if (ms > 28) setze(2); else if (ms > 14) setze(1); return ms;
    },
    // Wo liegen die beiden Schienen auf Bildhöhe y (-1 unten bis 1 oben)? → [[x, halbe Breite], …], damit das Geschenkband genau dort weiterläuft
    schienenBei(y, t) {
      const f = floor(woT(max(0, t))), a = V(), b = V(), aus = []; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      for (const k of [-0.6, 0.6]) { let vorher = null, treffer = null;
        for (let i = max(0, f - 12); i < f + 150 && !treffer; i++) { a.copy(P[i]).addScaledVector(RE[i], k); b.copy(a).addScaledVector(RE[i], 0.09); a.project(cam); b.project(cam); if (a.z > 1 || a.z < -1) { vorher = null; continue; } if (vorher && (vorher[1] - y) * (a.y - y) <= 0) { const q = (y - vorher[1]) / (a.y - vorher[1] || 1); treffer = [misch(vorher[0], a.x, q), abs(b.x - a.x)]; } vorher = [a.x, a.y]; }
        aus.push(treffer); }
      return aus[0] && aus[1] ? aus : null;
    },
    async ticketProbe(w, h) { optik.probe = true; try { halle.probe(optik, w, h, stufe); } finally { optik.probe = false; } },
    weg() { optik.weg(); halle.weg(); umwelt?.dispose(); kopien.forEach(t => t.dispose()); ntex.dispose(); }, stufe: () => stufe,
    // hoch = 1: Blick von oben auf die Schienen (Sturz ins Paket), 0: Platz im Wagen
    zeichne(t, w, h, ruhe, kipp = [0, 0], hoch = 0) {
      if (t >= tTuer) return halle.zeichne(optik, t - tTuer, w, h, ruhe, kipp, stufe);
      const f = woT(max(0, t)), i = min(N - 1, floor(f)), r = f - i, v = tempo[i], vor = min(N, i + Math.round((ruhe ? 9 : 6) / LANG * N));
      const p = P[i].clone().lerp(P[i + 1], r); oben.copy(HO[i]).lerp(HO[i + 1], r); if (ruhe) oben.set(0, 1, 0); oben.normalize();
      cam.position.copy(p).addScaledVector(oben, 1.55); ziel.copy(P[vor]).lerp(P[min(N, vor + 1)], r).addScaledVector(HO[vor], 1.1);
      M.lookAt(cam.position, ziel, oben); q1.setFromRotationMatrix(M); cam.quaternion.copy(q1); if (hoch) { cam.position.y += 13 * hoch; cam.position.z += 2.5 * hoch; cam.rotateX(-1.2 * hoch); }
      if (!ruhe) { const e = klemm((v - 11) / 16) * 0.011 + 0.0015; cam.rotateZ(sin(t * 31) * e); cam.rotateX(sin(t * 43 + 1) * e); cam.position.y += t < this.lift ? abs(sin(t * 9)) * 0.03 : 0; }
      cam.aspect = w / h; cam.fov = misch(78, ruhe ? 80 : 98, klemm((v - 12) / 15)); cam.setViewOffset(w, h, 0, h * 0.1, w, h);
      const zuck = blitze.reduce((a, b) => { const d = t - b; return a + (d > 0 && d < 0.7 ? Math.exp(-d * 7) * (d > 0.12 && d < 0.17 ? 0.1 : 1) : 0); }, 0) * (ruhe ? 0.3 : 1);
      blitz.intensity = zuck * 2.6; szene.background.set(NACHT).lerp(farbeBlitz, klemm(zuck * 0.3)); szene.fog.color.copy(szene.background); if (dom) { dom.position.copy(cam.position); dom.material.uniforms.nacht.value.copy(szene.background); dom.material.uniforms.hell.value = 1 + zuck * 2; dom.visible = cam.position.z > -609; }
      wellenMat.uniforms.zeit.value = lm.uniforms.zeit.value = t; lm.uniforms.px.value = h * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360));
      schilder.forEach((g, k) => { g.rotation.set(sin(t * 1.7 + k) * 0.22, sin(t * 0.9 + k * 2) * 0.8, sin(t * 1.3 + k * 3) * 0.16); });
      boeden.forEach(b => { b.visible = cam.position.z > -609; }); himmel.material.opacity = klemm(t / 1.5) * klemm((cam.position.z + 100) / 26); himmel.visible = cam.position.z > -100;
      tannen.forEach(m => { m.visible = cam.position.z > -262; if (!m.visible) return; m.userData.orte.forEach(([p, q, s], k) => { q.setFromAxisAngle(HOCH, Math.atan2(cam.position.x - p.x, cam.position.z - p.z)); m.setMatrixAt(k, M.compose(p, q, s)); }); m.instanceMatrix.needsUpdate = true; });
      schwaden.forEach((o, k) => { const d = cam.position.distanceTo(o.position); o.visible = d < 60; o.material.opacity = 0.34 * weich((d - 5) / 10) * weich((60 - d) / 25); o.material.rotation = sin(t * 0.2 + k) * 0.15; });
      fm.uniforms.zeit.value = t; fm.uniforms.px.value = lm.uniforms.px.value;
      const drin = weich((-592 - cam.position.z) / 18), stadt = weich((-428 - cam.position.z) / 20); hemi.intensity = misch(misch(0.35, 1.5, stadt), 0.03, drin); lampe.angle = misch(0.62, 0.92, klemm((w / h - 0.6) / 1.1)); mond.intensity = misch(0.9, 0, drin); szene.environmentIntensity = misch(0.55, 0.015, drin); lampe.intensity = misch(60, 26, drin);
      const n1 = tA + Math.ceil(max(0, i + 6 - tA) / 27) * 27; rotlicht.intensity = drin > 0 && n1 < nT ? drin * 15 * (0.72 + 0.28 * sin(t * 7.5) * sin(t * 3.1)) : 0; if (drin > 0) rotlicht.position.copy(an(min(n1, N) / N * LANG, 0.9, 2.3));
      gestalt.visible = cam.position.z < -600; if (gestalt.visible) { gestalt.lookAt(cam.position.x, gestalt.position.y, cam.position.z); const d = cam.position.z - gestalt.position.z, n = weich((60 - d) / 45), aus = klemm((d - 0.6) / 5); schein.material.opacity = misch(0.25, 0.55, n) * klemm((d - 5) / 16); schein.scale.setScalar(misch(0.6, 1, n)); if (medien) { const u = figur.material.uniforms; u.opacity.value = klemm(d / 1.2); u.n.value = 5 * weich((34 - d) / 26); u.hinten.value = 1.5 * aus; u.vorn.value = 0.9 * klemm(1.15 - d / 30) ** 2; } else figur.material.opacity = klemm(d / 1.5); gestalt.visible = d > 0.1; }
      optik.zeichne(renderer, szene, cam, { tempo: ruhe ? 0 : klemm((v - 9) / 18), zeit: t, stufe });
    },
  };
}
const HOCH = V(0, 1, 0), farbeBlitz = new THREE.Color(0x7fa9c4);
