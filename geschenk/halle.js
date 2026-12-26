// Das Leichenschauhaus am Ende der Fahrt: eigener Raum mit Kühlfächern, Leichentisch, Laken und Ticket.
// Ursprung liegt auf dem Boden in der Tür, der Raum erstreckt sich nach -z.
import * as THREE from "./three.module.min.js";
import { baueTuch } from "./tuch.js?v=89";

const { sin, cos, PI, min, max, abs, floor, hypot } = Math;
const klemm = (x, a = 0, b = 1) => min(b, max(a, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); }, misch = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LANG = 21, BREIT = 3.5, HOCH = 3.3, TISCH = { x: 1.08, z: 0.4, y: 0.92 }, TZ = -17, AUGE = 1.72, TUER_H = 2.75;
// Kapseln unter dem Laken: Kopf links, Füße rechts; letzte Zahl 1 = Brustkorb
const KOERPER = [[-0.83, 0.16, 0, -0.76, 0.17, 0, 0.115], [-0.78, 0.29, 0, -0.76, 0.26, 0, 0.034], [-0.66, 0.09, 0, -0.55, 0.09, 0, 0.055], [-0.47, 0.13, -0.2, -0.47, 0.13, 0.2, 0.095], [-0.42, 0.17, -0.08, -0.14, 0.15, -0.07, 0.14, 1], [-0.42, 0.17, 0.08, -0.14, 0.15, 0.07, 0.14, 1],
  [0.06, 0.1, -0.09, 0.06, 0.1, 0.09, 0.11], [0.1, 0.1, -0.12, 0.44, 0.13, -0.13, 0.08], [0.1, 0.1, 0.12, 0.44, 0.13, 0.13, 0.08], [0.44, 0.13, -0.13, 0.82, 0.06, -0.11, 0.052], [0.44, 0.13, 0.13, 0.82, 0.06, 0.11, 0.052], [0.88, 0.06, -0.11, 0.93, 0.27, -0.15, 0.045], [0.88, 0.06, 0.11, 0.93, 0.27, 0.15, 0.045],
  [-0.44, 0.1, -0.29, -0.14, 0.06, -0.32, 0.045], [-0.44, 0.1, 0.29, -0.14, 0.06, 0.32, 0.045], [-0.14, 0.06, 0.32, -0.02, 0.24, 0.06, 0.04], [-0.14, 0.06, -0.32, -0.02, 0.24, -0.06, 0.04]];

export function baueHalle({ renderer, rnd, medien, stoff, kiste, ticket }) {
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x020405); szene.fog = new THREE.FogExp2(0x03080a, 0.035);
  const cam = new THREE.PerspectiveCamera(80, 1, 0.05, 60), wirft = o => { o.castShadow = o.receiveShadow = true; return o; };
  const dazu = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; szene.add(m); return m; };
  const fliese = stoff("fliesen", 1.5, 0x9fb0ad, medien ? { color: 0xa9b8b2, roughness: 0.55 } : {}), kachel = stoff("kacheln", 2, 0x3b4644, medien ? { color: 0x8d9a98, roughness: 0.42 } : {}), putz = stoff("beton", 3, 0x50595a, medien ? { color: 0x6d7a78 } : {});
  const stahl = new THREE.MeshStandardMaterial({ color: 0xa9b4b8, metalness: 0.92, roughness: 0.36, ...(medien ? { roughnessMap: medien.t.rost_a } : {}) }), dunkel = new THREE.MeshStandardMaterial({ color: 0x0a0d0e, roughness: 0.9 });

  // In Blender vorausberechnetes Licht (R = Röhren 1 und 3, G = Röhre 2, B = Tischlampe und Rückwand); ersetzt das diffuse Licht auf festen Flächen
  const raum = { lmR: { value: new THREE.Color() }, lmG: { value: new THREE.Color() }, lmB: { value: new THREE.Color() }, lmRot: { value: 0 }, lmOrt: { value: V(0, 1.4, TZ) }, lmTl: { value: 0 } }; // lmTl = 1: nur die Taschenlampe leuchtet
  const LMUV = { boden: "vec2(w.x/7.+.5,-w.z/21.)", decke: "vec2(.5-w.x/7.,-w.z/21.)", links: "vec2(-w.z/21.,w.y/3.3)", rechts: "vec2(w.z/21.+1.,w.y/3.3)", stirn: "vec2(w.x/7.+.5,w.y/3.3)" };
  const gebacken = (mat, name) => {
    if (!medien) return mat; const m = mat.clone(), k = medien.t["raum_" + name]; k.wrapS = k.wrapT = THREE.ClampToEdgeWrapping; k.needsUpdate = true;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, raum, { lmKarte: { value: k } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 lmUv;varying vec3 lmP;").replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        w=instanceMatrix*w;
        #endif
        w=modelMatrix*w;lmP=w.xyz;lmUv=${LMUV[name]};}`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 lmUv;varying vec3 lmP;uniform sampler2D lmKarte;uniform vec3 lmR,lmG,lmB;uniform float lmRot,lmTl;uniform vec3 lmOrt;").replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        { vec3 k=texture2D(lmKarte,lmUv).rgb;k*=k;vec3 e=k.r*lmR+k.g*lmG+k.b*lmB,r=lmP-lmOrt;e+=vec3(1.,.09,.12)*lmRot/(.6+dot(r,r));
        reflectedLight.directDiffuse*=lmTl;reflectedLight.indirectDiffuse=e*diffuseColor.rgb;float o=clamp(dot(e,vec3(.33))*2.2,.12,1.3);o=mix(o,1.,lmTl);reflectedLight.indirectSpecular*=o;reflectedLight.directSpecular*=min(1.,o*1.5);}`); };
    m.customProgramCacheKey = () => "raum_" + name; return m;
  };
  // Raum
  dazu(kiste(BREIT * 2, 0.2, LANG), gebacken(kachel, "boden"), 0, -0.1, -LANG / 2); dazu(kiste(BREIT * 2, 0.2, LANG), gebacken(putz, "decke"), 0, HOCH + 0.1, -LANG / 2);
  [-1, 1].forEach(k => dazu(kiste(0.2, HOCH, LANG), gebacken(fliese, k < 0 ? "links" : "rechts"), k * (BREIT + 0.1), HOCH / 2, -LANG / 2)); dazu(kiste(BREIT * 2, HOCH, 0.2), gebacken(fliese, "stirn"), 0, HOCH / 2, -LANG - 0.1);

  // Kühlfächer an beiden Seiten und an der Stirnwand; zwei stehen offen
  const faecher = [], griffe = [], schilder = [], q0 = new THREE.Quaternion(), hoch = V(0, 1, 0), eins = V(1, 1, 1);
  const fach = (x, y, z, w, offen) => { const q = new THREE.Quaternion().setFromAxisAngle(hoch, w), M = p => p.applyQuaternion(q).add(V(x, y, z));
    if (offen) { const loch = dazu(new THREE.PlaneGeometry(0.76, 0.66), new THREE.MeshBasicMaterial({ color: 0 }), 0, 0, 0); loch.position.copy(M(V(0, 0, 0.012))); loch.quaternion.copy(q); const t = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(hoch, -offen)); faecher.push([V(-0.4, 0, 0.03).add(V(0.4, 0, 0).applyAxisAngle(hoch, -offen)).applyQuaternion(q).add(V(x, y, z)), t, eins]); return; }
    faecher.push([V(x, y, z).add(V(0, 0, 0.03).applyQuaternion(q)), q, eins]); griffe.push([M(V(0.3, 0, 0.09)), q, eins]); schilder.push([M(V(-0.18, 0.2, 0.066)), q, eins]); };
  for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) [-1, 1].forEach(k => fach(k * BREIT, 0.5 + j * 0.76, -1.5 - i * 0.92, -k * PI / 2, k < 0 && i === 11 && j === 1 ? 1.2 : k > 0 && i === 6 && j === 0 ? 0.5 : 0));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) fach((i - 3) * 0.92, 0.5 + j * 0.76, -LANG, 0, i === 5 && j === 1 ? 1.75 : 0);
  const viele = (geo, mat, l) => { const m = new THREE.InstancedMesh(geo, mat, l.length), M = new THREE.Matrix4(); l.forEach(([p, q, s], i) => { m.setMatrixAt(i, M.compose(p, q, s)); m.setColorAt(i, new THREE.Color().setScalar(0.7 + rnd() * 0.3)); }); m.receiveShadow = true; m.frustumCulled = false; szene.add(m); return m; };
  const lack = new THREE.MeshStandardMaterial({ color: 0x9fb0b0, metalness: 0.45, roughness: 0.42, ...(medien ? { roughnessMap: medien.t.rost_a, normalMap: medien.t.rost_n, normalScale: new THREE.Vector2(0.35, 0.35) } : {}) }), papier = new THREE.MeshStandardMaterial({ color: 0xcfc9b6, roughness: 0.9 });
  const tafel = new THREE.BoxGeometry(0.84, 0.7, 0.06, 1, 1, 1), buegel = new THREE.CapsuleGeometry(0.018, 0.2, 4, 10);
  [["links", p => p.x < -3.2], ["rechts", p => p.x > 3.2], ["stirn", p => abs(p.x) <= 3.2]].forEach(([n, da]) => { const f = l => l.filter(e => da(e[0])); viele(tafel, gebacken(lack, n), f(faecher)); viele(buegel, gebacken(stahl, n), f(griffe)); viele(new THREE.PlaneGeometry(0.16, 0.09), gebacken(papier, n), f(schilder)); });

  // Leichentisch: Stahlwanne mit Rand auf einem Sockel
  const tisch = new THREE.Group(); tisch.position.z = TZ; szene.add(tisch);
  const teil = (b, h, t, x, y, z, mat = stahl) => { const m = wirft(new THREE.Mesh(new THREE.BoxGeometry(b, h, t), mat)); m.position.set(x, y, z); tisch.add(m); };
  teil(TISCH.x * 2, 0.05, TISCH.z * 2, 0, TISCH.y - 0.025, 0); teil(TISCH.x * 2, 0.1, 0.02, 0, TISCH.y - 0.06, TISCH.z); teil(TISCH.x * 2, 0.1, 0.02, 0, TISCH.y - 0.06, -TISCH.z); teil(0.02, 0.1, TISCH.z * 2, TISCH.x, TISCH.y - 0.06, 0); teil(0.02, 0.1, TISCH.z * 2, -TISCH.x, TISCH.y - 0.06, 0);
  teil(0.5, 0.8, 0.36, 0, 0.42, 0); teil(0.9, 0.05, 0.6, 0, 0.025, 0);

  // Laken
  const stoffMat = stoff("leinen", 0.7, 0xd9dcd6, { side: THREE.DoubleSide, color: 0xb9beb8, roughness: 0.95 }); stoffMat.map = null; // nur die Webstruktur, Farbe bleibt weiß
  const tuch = baueTuch(stoffMat, KOERPER, { x: TISCH.x + 0.025, z: TISCH.z + 0.025, y: TISCH.y + 0.012 }); tisch.add(tuch.mesh);

  const flaeche = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.5, 1.3), new THREE.MeshBasicMaterial({ visible: false })); flaeche.position.y = 0.8; tisch.add(flaeche); // großzügige Trefferfläche für den Finger

  // Einrichtung
  const moebel = [], modell = (name, x, y, z, w = 0, s = 1) => { if (!medien) return; const g = medien.geo[name], k = medien.karten(name), m = wirft(new THREE.Mesh(g.haupt, new THREE.MeshStandardMaterial({ ...k, metalness: name === "uhr" ? 0 : 0.3 }))); m.position.set(x, y, z); m.rotation.y = w; m.scale.setScalar(s); szene.add(m); moebel.push(m); return m; };
  modell("rollstuhl", -1.75, 0, TZ - 1.7, 0.7); modell("wagen", 1.95, 0, TZ - 1.5, -0.35); modell("uhr", 0, 2.88, -LANG + 0.02, 0, 1.7); const ampel = modell("haengelampe", 0, HOCH, TZ, 0, 0.92); if (ampel) ampel.castShadow = false;
  const birne = dazu(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 3.6), fog: false }), 0, HOCH - 1.17, TZ);

  // Licht: flackernde Röhren, Strahler über dem Tisch, Glut unter dem Laken
  const roehre = new THREE.BoxGeometry(0.09, 0.05, 1.5), roehren = [-3, -8, -13].map(z => { const m = new THREE.Mesh(roehre, new THREE.MeshBasicMaterial({ fog: false })), l = new THREE.PointLight(0xd3f2e6, 0, 11, 1.5); m.position.set(0, HOCH - 0.06, z); l.position.set(0, HOCH - 0.35, z); szene.add(m, l); return { m, l }; });
  const strahler = new THREE.SpotLight(0xf1fbff, 7, 9, 1.05, 0.7, 1.4); strahler.position.set(-1.7, 2.15, TZ - 0.75); strahler.target.position.set(0.1, 0.8, TZ); strahler.castShadow = true; strahler.shadow.mapSize.set(1024, 1024); strahler.shadow.camera.near = 0.2; strahler.shadow.camera.far = 6; strahler.shadow.bias = -0.002; strahler.shadow.normalBias = 0.02; strahler.shadow.radius = 4;
  const glut = new THREE.PointLight(0xff3040, 0, 5, 1.2); glut.position.set(0, TISCH.y + 0.5, TZ + 0.1); const grund = new THREE.HemisphereLight(0x9fc4c0, 0x101615, 0.22); szene.add(strahler, strahler.target, glut, grund);
  const hinten = new THREE.PointLight(0x9fd8d0, 1.6, 8, 1.6); hinten.position.set(0, 2.5, -LANG + 1.6); szene.add(hinten);

  // Pendeltür mit Bullaugen
  const fluegel = [-1, 1].map(k => { const g = new THREE.Group(), b = 1.3, blatt = new THREE.Mesh(kiste(b, TUER_H, 0.06), stahl), glas = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.8, 0.72), side: THREE.DoubleSide })); blatt.position.set(-k * b / 2, TUER_H / 2, 0); glas.position.set(-k * b / 2, 1.75, 0.035); g.add(blatt, glas); g.position.set(k * b, 0, 0); szene.add(g); return g; });

  // Spiegelungen im Stahl kommen aus dem Raum selbst
  roehren.forEach(r => { r.m.material.color.setRGB(5, 6, 5.6); r.l.intensity = 9; }); const pm = new THREE.PMREMGenerator(renderer), umwelt = pm.fromScene(szene, 0.03, 0.1, 40, { position: V(0, 1.6, TZ + 4) }); pm.dispose(); szene.environment = umwelt.texture; szene.environmentIntensity = 0.55;
  if (ticket) { szene.add(ticket); ticket.visible = false; ticket.children.forEach(c => { c.material.color.setScalar(0.12); c.material.emissiveIntensity = 0.62; c.material.envMapIntensity = 0.35; }); }

  // Unter dem Laken liegt nur ein Fußzettel, von Hand beschriftet. Die Schrift entsteht aus einzelnen, leicht zittrigen Strichen.
  const zettel = medien && new THREE.Group(); if (zettel) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 640; const g = c.getContext("2d"); let q = 77; const z = () => (q = q * 16807 % 2147483647) / 2147483647 - 0.5;
    g.fillStyle = "#d8c49a"; g.fillRect(0, 0, 1024, 640); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? "rgba(90,60,20,.05)" : "rgba(255,245,215,.06)"; g.fillRect((z() + 0.5) * 1024, (z() + 0.5) * 640, 3 + (z() + 0.5) * 26, 1.5); }
    [[930, 90, 190], [210, 600, 240], [40, 60, 150]].forEach(([x, y, w]) => { const v = g.createRadialGradient(x, y, w * 0.2, x, y, w); v.addColorStop(0, "rgba(110,70,25,.16)"); v.addColorStop(0.85, "rgba(110,70,25,.2)"); v.addColorStop(1, "rgba(110,70,25,0)"); g.fillStyle = v; g.fillRect(0, 0, 1024, 640); });
    g.strokeStyle = "rgba(60,40,20,.45)"; g.lineWidth = 3; g.strokeRect(26, 26, 972, 588); g.lineWidth = 2; [205, 392, 578].forEach(y => { g.beginPath(); g.moveTo(180, y); g.lineTo(960, y); g.stroke(); });
    g.fillStyle = "#3a2a18"; g.beginPath(); g.arc(92, 320, 40, 0, 7); g.fill(); g.fillStyle = "#17120d"; g.beginPath(); g.arc(92, 320, 21, 0, 7); g.fill();
    const Z = { D: [[0, 0, 0, 1], [0, 0, 0.75, 0.2, 0.85, 0.55, 0.6, 0.9, -0.05, 1]], R: [[0, 0, 0.02, 1], [0, 0, 0.8, 0.08, 0.7, 0.45, 0, 0.52], [0.25, 0.5, 0.85, 1.03]], E: [[0, 0, 0.02, 1], [0, 0, 0.75, -0.03], [0, 0.48, 0.6, 0.45], [0, 1, 0.8, 0.96]], H: [[0, 0, 0.03, 1], [0.75, -0.03, 0.72, 1.02], [0, 0.5, 0.76, 0.46]], I: [[0.2, 0, 0.22, 1]], C: [[0.8, 0.1, 0.35, -0.03, 0, 0.45, 0.2, 0.95, 0.8, 0.9]], U: [[0, 0, 0.02, 0.75, 0.4, 1.02, 0.75, 0.75, 0.76, -0.02]], M: [[0, 1, 0.08, 0], [0.08, 0, 0.45, 0.6], [0.45, 0.6, 0.85, -0.03], [0.85, -0.03, 0.95, 1.02]] };
    g.lineCap = g.lineJoin = "round"; const schreib = (wort, x, y, h) => { for (const b of wort) { if (b === " ") { x += h * 0.45; continue; } const dy = z() * 14; for (const s of Z[b]) for (let zug = 0; zug < 3; zug++) { g.strokeStyle = zug ? "rgba(120,8,14,.55)" : "rgba(92,4,10,.95)"; g.lineWidth = zug ? 4 : 13 + z() * 5; g.beginPath(); // mehrmals nachgezogen
          const P = []; for (let i = 0; i < s.length; i += 2) P.push([x + s[i] * h * 0.66 + z() * 9, y + dy + s[i + 1] * h + z() * 9]); g.moveTo(...P[0]); if (P.length < 3) g.quadraticCurveTo((P[0][0] + P[1][0]) / 2 + z() * 8, (P[0][1] + P[1][1]) / 2 + z() * 8, ...P[1]); else { for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[P.length - 1]); } g.stroke(); } x += h * (b === "I" ? 0.42 : 0.86); } };
    schreib("DREH", 270, 96, 190); schreib("DICH UM", 172, 368, 152);
    const karte = new THREE.CanvasTexture(c); karte.colorSpace = THREE.SRGBColorSpace; karte.anisotropy = 8;
    const form = new THREE.Shape(); form.moveTo(-0.3, -0.12); form.lineTo(-0.22, -0.19); form.lineTo(0.3, -0.19); form.lineTo(0.3, 0.19); form.lineTo(-0.22, 0.19); form.lineTo(-0.3, 0.12); const geo = new THREE.ShapeGeometry(form), a = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / 0.6 + 0.5, a.getY(i) / 0.38 + 0.5);
    const blatt = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: karte, roughness: 0.95, envMapIntensity: 0.3 })); blatt.rotation.x = -PI / 2; blatt.receiveShadow = true;
    const schnur = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.246, 0, 0], [-0.3, 0.012, 0.01], [-0.37, 0.004, 0.06], [-0.44, 0.004, 0.02], [-0.42, 0.004, -0.06], [-0.34, 0.006, -0.05], [-0.246, 0.002, 0]].map(v => V(...v))), 40, 0.0035, 5), new THREE.MeshStandardMaterial({ color: 0xb9a888, roughness: 1 })); schnur.castShadow = true;
    zettel.add(blatt, schnur); zettel.visible = false; zettel.position.set(0.03, TISCH.y + 0.006, 0.02); zettel.rotation.y = 0.07; tisch.add(zettel);
  }

  // Übergabe: Die Kamera fährt an den Zettel und wieder zurück, an der Rückwand wächst ein Schatten von hinten, Schritte kommen näher, der Blick dreht sich ruhig um.
  // Dort steht die Gestalt aus dem Tunnel und hält das Ticket hin. Zeiten in Sekunden nach dem Wegziehen.
  const UEBERGABE = medien ? { lesen: 0.3, zurueck: 2.35, schatten: 2.75, schritte: 3.2, dreh: 4.7, drehzeit: 1.15, ende: 5.55, dauer: 6.45 } : { schatten: 99, schritte: 99, dreh: 99, drehzeit: 1, ende: 99, dauer: 0 };
  const schatten = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } },
    vertexShader: "varying vec2 q;void main(){q=position.xy+vec2(0.,1.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float k;varying vec2 q;void main(){float g=.75+.35*k,m=.55+1.22*k;vec2 p=(q-vec2(.42-.2*k,m))/g,r=p/vec2(.3,.4);float kopf=1.-smoothstep(.78,1.12,length(r)+.3*max(0.,r.y)*abs(r.x));
      float b=.16+.5*sqrt(clamp((-.24-p.y)/.42,0.,1.))+.05*max(0.,-p.y-.6),leib=(1.-smoothstep(b-.07,b+.07,abs(p.x)))*smoothstep(-.2,-.34,p.y);gl_FragColor=vec4(0.,.004,.005,.9*max(kopf,leib)*smoothstep(0.,.3,k));}` })); schatten.position.set(0, 1.5, -LANG + 0.14); schatten.visible = false; szene.add(schatten);
  // Die Gestalt mit dem Ticket (Blender, 1,2 x 2,1 m, Blick aus 2,3 m): Körper und Daumen sind Bilder, die sich in der Höhe biegen, der Kopf ist ein echtes Netz und dreht sich stufenlos
  const NAH = 2.3, biegung = { value: new THREE.Vector2() }, biegt = h => [biegung.value.x * h * h, -biegung.value.y * h * h], geber = [0, 1].map(n => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1, 1, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !n, uniforms: { bild: { value: medien?.t.geber || null }, teil: { value: n }, farbe: { value: new THREE.Color() }, a: { value: 1 }, biegung },
    vertexShader: "uniform vec2 biegung;varying vec2 u;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);float h=position.y+1.05;w.x+=biegung.x*h*h;w.z-=biegung.y*h*h;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `uniform sampler2D bild;uniform float teil,a;uniform vec3 farbe;varying vec2 u;
      void main(){vec4 c=texture2D(bild,vec2((clamp(u.x,.004,.996)+teil)/2.,u.y));gl_FragColor=vec4(c.rgb*farbe,c.a*a*smoothstep(0.,.22,u.y));}` })); m.frustumCulled = false; m.rotation.y = PI; m.renderOrder = n ? 12 : 1; m.visible = false; szene.add(m); return m; });
  const kopf = medien ? new THREE.Mesh(medien.geo.geber_kopf, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { farbe: geber[0].material.uniforms.farbe, a: geber[0].material.uniforms.a },
    vertexShader: "attribute vec3 farbton;varying vec3 c;void main(){c=farbton*(farbton*(farbton*.305306+.682171)+.012523);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", // Farbton ist sRGB
    fragmentShader: "uniform vec3 farbe;uniform float a;varying vec3 c;void main(){gl_FragColor=vec4(c*farbe,a);}" })) : null; if (kopf) { kopf.renderOrder = 3; kopf.frustumCulled = false; kopf.visible = false; szene.add(kopf); }

  const besuch = medien?.katzen?.besuch(); if (besuch) szene.add(besuch.gruppe); // die vier Katzen sitzen dabei

  // Stromausfall kurz vor dem Tisch: Der Strahler wird zur Taschenlampe am Finger, bis ihr Licht den Tisch gefunden hat
  const AUSFALL = 2.7, DREH0 = 1.35, DREHMAX = 2, lampeOrt = strahler.position.clone(), lampeZiel = strahler.target.position.clone(), zielt = [0, 0], finger = [0, 0]; let fund = -1, trifft = 0, dreh = DREH0, leuchtet = false;

  // ---------- Ablauf ----------
  const FAHRZEIT = 3.6; let gefasst = -9, los = -1, tk = 0, rest = 0, vorher = 0, zug = null, start = null, seite = 1, abstand = 3.4, W = 1, H = 1; const strahl = new THREE.Raycaster(), ebene = new THREE.Plane(), hand = V(0, 0, 0), blick = V(0, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), rot90 = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2), vor = V(0, 0, 1), quer = V(1, 0, 0), rot180 = new THREE.Quaternion().setFromAxisAngle(hoch, PI), xm = V(0, 0, 0);
  const lokal = (nx, ny) => { strahl.setFromCamera(new THREE.Vector2(nx, ny), cam); };
  const halle = {
    szene, cam, FAHRZEIT, UEBERGABE,
    AUSFALL,
    neu() { fund = -1; trifft = 0; dreh = DREH0; leuchtet = false; zielt.fill(0); finger.fill(0); gefasst = -9; los = -1; tk = 0; rest = 0; vorher = 0; zug = null; tuch.neu(); if (ticket) ticket.visible = false; },
    get tk() { return tk; }, get los() { return los; }, get geloest() { return los >= 0; }, get fund() { return fund; },
    leuchte(nx, ny) { leuchtet = nx !== null; if (leuchtet) { finger[0] = klemm(nx, -1, 1); finger[1] = klemm(ny, -1, 1); } }, // Finger im Bild, null = losgelassen
    finde() { if (fund < 0) fund = 0; },
    greif(nx, ny) { // Finger auf dem Laken?
      if (los >= 0) return false; lokal(nx, ny); tuch.mesh.geometry.computeBoundingSphere(); const t = strahl.intersectObject(tuch.mesh)[0] || strahl.intersectObject(flaeche)[0]; if (!t) return false;
      let d = 9, a = V(0, 0, 0); start = V(0, 0, 0); tisch.worldToLocal(t.point); for (let k = 0; k < tuch.pos.length; k += 3) { a.fromArray(tuch.pos, k); const e = a.distanceTo(t.point); if (e < d) { d = e; start.copy(a); } } const naechster = start.clone(); start.add(tisch.position); hand.copy(start); ebene.setFromNormalAndCoplanarPoint(cam.getWorldDirection(blick).negate(), start); zug = tuch.fassen(naechster, 0.17); return zug;
    },
    ziehe(nx, ny) { if (!zug) return; lokal(nx, ny); const p = strahl.ray.intersectPlane(ebene, V(0, 0, 0)); if (p) hand.copy(p); if (hand.distanceTo(start) > 0.5) halle.loesen(); },
    lassLos() { if (los >= 0 || !zug) return; zug = null; tuch.los(); },
    loesen() { if (los >= 0) return; seite = zug && hand.x < start.x - 0.12 ? -1 : 1; if (!zug) { start = V(seite * 1.0, TISCH.y + 0.1, TZ + 0.3); hand.copy(start); } zug = null; los = 0; tuch.los(); tuch.fassen(V(seite * 1.18, TISCH.y - 0.1, 0.2), 0.62); tuch.glatt(0.06); xm.set(seite * 1.18, TISCH.y - 0.1, 0.2); },
    // t = Sekunden seit der Tür
    zeichne(optik, t, w, h, ruhe, kipp, stufe) {
      W = w; H = h; const dt = klemm(t - vorher, 0, 4), a = w / h; vorher = t; cam.aspect = a; const fahrt = klemm(t / FAHRZEIT), weg = 1 - Math.pow(1 - fahrt, 3), da = weich((fahrt - 0.35) / 0.65);
      cam.fov = misch(94, 60, weich(fahrt * 1.1)); abstand = klemm(1.22 / (0.577 * a), 2.35, 4.3); const zEnde = TZ + abstand; cam.setViewOffset(w, h, 0, h * 0.06, w, h);
      if (los >= 0) los += dt; const nach = los < 0 ? -1 : los - UEBERGABE.dauer; tk = max(0, nach - 0.55); // nach = Zeit seit der Übergabe
      cam.position.set(kipp[0] * 0.16 * da + (ruhe ? 0 : sin(t * 0.7) * 0.012), AUGE + (ruhe ? 0 : sin(t * 1.1) * 0.012 + sin(t * 34) * 0.012 * (1 - da)) + 0.5 * da, misch(0.9, zEnde, weg)); cam.up.set(0, 1, 0);
      cam.lookAt(kipp[0] * 0.1 * da, misch(1.6, 0.9, da) - kipp[1] * 0.08 * da, TZ); 
      if (zettel && los >= 0) { // heran an den Zettel, lesen, zurück zur Rückwand; bei reduzierter Bewegung ein Schnitt
        const nah = ruhe ? +(los > 0.7 && los < UEBERGABE.zurueck + 0.6) : weich((los - UEBERGABE.lesen) / 1.15) * (1 - weich((los - UEBERGABE.zurueck) / 1.35));
        if (nah) { const breit = 0.36 / (0.577 * min(a, 1.1)), p = cam.position; p.set(p.x * (1 - nah), misch(p.y, TISCH.y + breit * 0.86, nah), misch(p.z, TZ + 0.04 + breit * 0.52, nah)); cam.lookAt(0.02 * nah, misch(0.9, TISCH.y, nah), TZ + 0.02 * nah); } }
      // nach dem Wegziehen fährt der Blick herum zur Gestalt (bei reduzierter Bewegung im Dunkeln)
      const mit = UEBERGABE.dauer > 0, wieWeit = klemm((los - UEBERGABE.dreh) / UEBERGABE.drehzeit), hinterDir = los > UEBERGABE.dreh, um180 = ruhe ? (hinterDir ? 1 : 0) : weich(wieWeit), zF = zEnde + NAH - 0.16 * weich((los - UEBERGABE.ende) / 2); // beim Hinhalten kommt die Gestalt langsam näher
      if (um180 > 0) { cam.position.y += (1.75 - AUGE - 0.5) * um180; const w = PI * um180; /* steigt das Ticket auf, senkt sich der Blick zu den Katzen */ cam.lookAt(cam.position.x + sin(w) * NAH - kipp[0] * 0.2 * um180, cam.position.y + misch((0.9 - AUGE - 0.5) / abstand, -0.19 - kipp[1] * 0.04 - (besuch ? 0.075 * weich((tk - 0.4) / 2) : 0), um180) * NAH, cam.position.z - cos(w) * NAH); }
      const dunkel = t > AUSFALL && fund < 0.35, sucht = t > FAHRZEIT - 0.1 && fund < 0.35;
      if (fund >= 0) fund += dt; else if (sucht) {
        for (let k = 0; k < 2; k++) zielt[k] += (finger[k] - zielt[k]) * min(1, dt * 11);
        if (leuchtet) dreh = klemm(dreh - Math.sign(finger[0]) * klemm((abs(finger[0]) - 0.18) / 0.6) * (trifft > 0 ? 0.25 : 1.3) * dt, -DREHMAX, DREHMAX); // am Bildrand dreht sich der Blick mit, auf dem Tisch bleibt er fast stehen
      }
      const wende = t < AUSFALL ? 0 : dreh * weich((t - AUSFALL) / 0.8) * (1 - weich((fund - 0.1) / 1.1)); if (wende) cam.quaternion.premultiply(qb.setFromAxisAngle(hoch, wende));
      if (mit) { glut.position.set(0, 1.35, zF - 0.8); raum.lmOrt.value.copy(glut.position); }
      cam.updateMatrixWorld();
      fluegel.forEach((g, i) => { const k = i ? 1 : -1, w2 = t <= 0 ? 0 : 1.75 * (1 - Math.exp(-t * 9)) * (0.86 + 0.14 * cos(t * 3) * Math.exp(-t * 0.6)); g.rotation.y = k * w2; });

      // Licht
      const an2 = los >= 0 ? 1 : dunkel ? 0 : fund >= 0 ? (ruhe ? weich((fund - 0.35) / 0.8) : fund < 1 ? (sin(fund * 47) * sin(fund * 19) > 0 ? 0.75 : 0.06) : 1) : ruhe || t < AUSFALL - 0.45 ? 1 : sin(t * 53) > 0 ? 0.9 : 0.15; // Strom weg und wieder da
      const hell = (1 - 0.72 * weich((tk - 0.3) / 1.2)) * an2;
      roehren.forEach(({ m, l }, i) => { const s = t * 11 + i * 17, f = i === 1 ? (sin(s) * sin(s * 2.7 + 1) * sin(s * 0.31) > 0.12 ? 0.12 : 1) : i === 2 && t > 4 ? (sin(t * 1.3) > 0.93 ? 0.3 : 1) : 1, v = (ruhe || hinterDir && UEBERGABE.dauer ? 1 : f) * klemm(t * 4 - i * 0.7) * hell; m.material.color.setRGB(5 * v, 6 * v, 5.6 * v); l.intensity = 8 * v; });
      const an = roehren.map(({ l }) => l.intensity / 8); raum.lmR.value.setRGB(0.86, 1.04, 0.95).multiplyScalar(1.45 * (an[0] + an[2]) / 2); raum.lmG.value.setRGB(0.86, 1.04, 0.95).multiplyScalar(1.45 * an[1]); raum.lmRot.value = glut.intensity * 0.28;
      const zucken = ruhe ? 1 : los >= 0 && mit ? 1 - 0.2 * weich(los / 1.2) : 1 - 0.35 * max(0, sin(t * 23)) * (sin(t * 0.9) > 0.9 ? 1 : 0); strahler.intensity = 7 * zucken * hell; raum.lmB.value.setRGB(1, 1.04, 1).multiplyScalar(1.6 * zucken * hell); birne.material.color.setRGB(4 * hell * zucken, 4 * hell * zucken, 3.6 * hell * zucken);
      glut.intensity = nach < 0 ? 0 : 2.6 * weich(nach / 0.5) * (1 - weich((tk - 1.6) / 1.4) * 0.7);

      raum.lmTl.value = dunkel ? 1 : 0; grund.intensity = 0.03 + 0.19 * an2; szene.environmentIntensity = 0.55 * max(0.03, an2);
      if (dunkel) { // Taschenlampe in der rechten Hand, der Kegel folgt dem Finger
        lokal(zielt[0], zielt[1]); const r = strahl.ray, w = ruhe ? 0 : 0.012; blick.set(0.2, -0.24, 0).applyQuaternion(cam.quaternion);
        strahler.position.copy(cam.position).add(blick); strahler.target.position.copy(r.origin).addScaledVector(r.direction, 5); strahler.target.position.x += sin(t * 2.3) * w * 3; strahler.target.position.y += sin(t * 3.1) * w * 3;
        strahler.angle = 0.27; strahler.penumbra = 0.75; strahler.distance = 16; strahler.intensity = !sucht ? 0 : 18 * (fund >= 0 ? 1 - weich(fund / 0.3) : t < FAHRZEIT + 0.25 && !ruhe && sin(t * 60) > 0.3 ? 0.2 : 1);
        if (sucht && fund < 0 && !optik.probe) { trifft = strahl.intersectObject(flaeche)[0] ? trifft + dt : max(0, trifft - dt * 2); if (trifft > (abs(dreh) < 0.32 ? 0.5 : 2)) fund = 0; }
      } else { strahler.position.copy(lampeOrt); strahler.target.position.copy(lampeZiel); strahler.angle = 1.05; strahler.penumbra = 0.7; strahler.distance = 9; }

      hinten.intensity = los < 0 ? 1.6 * an2 : 0.35; // sonst spiegelt sich das Licht grell im leeren Tisch

      biegung.value.set(ruhe ? 0 : sin(t * 1.05) * 0.009, 0.022 * weich((los - UEBERGABE.ende) / 2.4) + (ruhe ? 0 : sin(t * 1.7) * 0.0015));
      const vorne = um180 < 1; tisch.visible = birne.visible = vorne; moebel.forEach(m => { m.visible = vorne; }); // hinter der Kamera nichts zeichnen

      if (zettel) zettel.visible = los >= 0;
      // Laken: einmal hebt sich die Brust, beim Wegziehen sinkt die Gestalt in sich zusammen
      const zieh = zug ? klemm(hand.distanceTo(start) / 0.5) : 0, luft = ruhe || los >= 0 ? 0 : t - FAHRZEIT - 1.2; tuch.atem(luft > 0 && luft % 7 < 2.6 ? sin(luft % 7 / 2.6 * PI) * 0.02 : 0); tuch.form(los >= 0 ? klemm(0.55 - los * 2.6) : 1 - 0.45 * zieh);
      if (zug) gefasst = t; if (zug) tuch.fuehren(tisch.worldToLocal(hand.clone()));
      rest += optik.probe ? 0 : dt * 60; if (stufe > 1 && strahler.shadow.intensity) { strahler.shadow.autoUpdate = false; strahler.shadow.intensity = 0; } else strahler.shadow.autoUpdate = strahler.shadow.intensity > 0 && los < 2; const n = min(240, floor(rest)); // liegt die Decke am Boden, ruht auch die Schattenkarte
       rest -= n;
      if (los >= 0 && n) for (let k = 1; k <= n; k++) { const s = los - dt + dt * k / n; if (s < 1.15) { const g = Math.pow(klemm(s / 1.05), 1.6); xm.set(seite * (1.18 + g * 3.0), max(0.12, TISCH.y - 0.1 + sin(min(1, g * 1.5) * PI) * 0.34 - g * g * 0.8), 0.2 + g * 0.5); tuch.fuehren(xm, 1 - 0.5 * g); } else tuch.los(); if (s < 1.9) tuch.rechne(k === n ? 1 : 1); }
      else if (los < 0 && n && t > 0.2 && (zug || luft < 1 || luft % 7 < 3.6 || t - gefasst < 4)) tuch.rechne(n); // liegt das Laken still, wird nicht gerechnet

      // Ticket: liegt mit der roten Rückseite nach oben, steigt auf und dreht sich um
      if (ticket) {
        ticket.visible = mit ? hinterDir : nach > 0.12; if (ticket.visible) {
          const D = 2.1, vh = 2 * D * Math.tan(cam.fov * PI / 360), gross = min(0.8 * vh * a / 1.5, (besuch ? 0.52 : 0.58) * vh / 2.55), k = weich((tk - 0.35) / 1.7), um = weich((tk - 1.35) / 1.35), frei = weich((tk - 2.6) / 0.8), sw = ruhe ? 0 : 1;
          cam.getWorldDirection(blick); const ziel = cam.position.clone().addScaledVector(blick, D).addScaledVector(V(0, 1, 0).applyQuaternion(cam.quaternion), vh * (besuch ? 0.05 : 0.045));
          if (mit) { const [bx, bz] = biegt(1.306); ticket.position.set(bx, 1.306 + (ruhe ? 0 : sin(t * 1.7) * 0.003), zF - 0.02 + bz); } else ticket.position.set(0, TISCH.y + 0.012, TZ); ticket.position.lerp(ziel, k); ticket.position.y += sin(k * PI) * (mit ? -0.05 : 0.22); ticket.scale.setScalar(misch(mit ? 0.2 : 0.27, gross, k));
          qa.copy(mit ? rot180 : rot90).slerp(cam.quaternion, weich(k * 1.25)); ticket.quaternion.copy(qa).multiply(qb.setFromEuler(new THREE.Euler((kipp[1] * 0.5 + sin(t * 0.8) * 0.03 * sw) * frei, PI * (1 - um) + (kipp[0] * 0.55 + sin(t * 0.55) * 0.09 * sw) * frei, 0)));
          ticket.children.forEach(c => { c.material.depthTest = !mit && k < 0.25; /* der Kopf ragt nach vorn, das Ticket liegt trotzdem immer davor */ c.material.opacity = 1; });
        }
      }
      schatten.visible = los > UEBERGABE.schatten && um180 < 1; if (schatten.visible) { const x = klemm((los - UEBERGABE.schatten) / 2.3); schatten.material.uniforms.k.value = misch(weich(x), sin(x * PI / 2), 0.35); } // wächst in einem Zug und kommt bis zum Umdrehen nicht zum Stehen
      // Übergabe: Kopf hebt und neigt sich, sobald das Ticket weg ist, versinkt die Gestalt im Dunkeln
      if (kopf) { kopf.visible = mit && hinterDir && tk < 4; if (kopf.visible) { const l = ruhe ? 0 : 1, hebt = weich((los - UEBERGABE.ende + 0.15) / 2.3), neigt = weich((los - UEBERGABE.ende - 0.5) / 2.6), [bx, bz] = biegt(1.61);
        kopf.position.set(bx, 1.61 + (ruhe ? 0 : sin(t * 1.7) * 0.003), zF + bz); kopf.quaternion.setFromAxisAngle(vor, (neigt * 13 + sin(t * 0.9) * 1.6 * l) * PI / 180).multiply(qb.setFromAxisAngle(quer, -(20 - 17 * hebt + sin(t * 1.25 + 1) * 1.2 * l) * PI / 180)); } }
      geber.forEach((m, i) => { m.visible = mit && hinterDir && (i ? tk < 0.8 : tk < 4); if (!m.visible) return; m.position.set(0, 1.05 + (ruhe ? 0 : sin(t * 1.7) * 0.003), i ? zF - 0.03 : zF); const u = m.material.uniforms, d = 1 - 0.93 * weich((tk - 0.7) / 1.5);
        u.a.value = i ? 1 - weich((tk - 0.35) / 0.25) : 1 - 0.9 * weich((tk - 1) / 1.5); u.farbe.value.setRGB(1.5, 1.5, 1.5).multiplyScalar(d); u.farbe.value.r += glut.intensity * 0.18 * d; });
      if (besuch) { besuch.gruppe.visible = mit && hinterDir; if (besuch.gruppe.visible) besuch.zeichne(zF, los, t, UEBERGABE.ende - 0.1, weich((tk - 0.35) / 1.7), 1 - 0.3 * weich((tk - 0.7) / 1.5), ruhe); }
      optik.zeichne(renderer, szene, cam, { tempo: ruhe ? 0 : um180 > 0 ? 0.55 * sin(wieWeit * PI) : (1 - weg) * 0.75, zeit: t, stufe: tk > 3.6 ? min(stufe, 1) : stufe }); // scharf stellen erst, wenn das Ticket steht: ein Wechsel der Auflösung ruckelt
 },
    // Vorbereitung: Raum, Tischlicht und Ticket einmal rechnen, dann alles zurücksetzen
    probe(optik, w, h, stufe) { for (const [t, l] of [[0.4, UEBERGABE.dreh + 0.15], [FAHRZEIT, 1.4], [FAHRZEIT, UEBERGABE.dreh - 0.65], [FAHRZEIT, UEBERGABE.dreh + 0.35], [FAHRZEIT + 1, -1], [FAHRZEIT, UEBERGABE.dauer + 1.2]]) { vorher = t; los = l; fund = l < 0 ? -1 : 9; halle.zeichne(optik, t, w, h, false, [0, 0], stufe); } halle.neu(); },
    weg() { umwelt.dispose(); },
  };
  return halle;
}
