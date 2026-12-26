// Die vier Katzen springen ins Paket: Netz mit Knochen (medien/katze.bin), Fell aus Schichten, Bewegung aus Formeln statt Bildfolgen.
import * as THREE from "./three.module.min.js";

const { sin, cos, PI, min, max, hypot, atan2, acos, abs } = Math;
const klemm = (x, a = 0, b = 1) => min(b, max(a, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); }, misch = (a, b, t) => a + (b - a) * t;

// Ruhestellung in der Seitenansicht (x nach vorn, y nach oben); dieselben Maße wie beim Berechnen des Netzes
const VORN = [[0.165, 0.385], [0.10, 0.235], [0.135, 0.055]], HINTEN = [[-0.29, 0.40], [-0.185, 0.265], [-0.345, 0.135]], PFOTE_V = [0.16, 0.026], PFOTE_H = [-0.285, 0.028];
const SCHWANZ = [[-0.375, 0.475]]; [0.25, 0.3, 0.35, 0.4].forEach(w => { const [x, y] = SCHWANZ[SCHWANZ.length - 1]; SCHWANZ.push([x - 0.112 * cos(w), y + 0.112 * sin(w)]); });
const KOPF = [0.375, 0.645];
const KNOCHEN = [[-1, -0.24, 0.42, 0], [0, -0.05, 0.42, 0], [1, 0.2, 0.46, 0], [2, 0.31, 0.585, 0], ...SCHWANZ.map(([x, y], i) => [i ? 3 + i : 0, x, y, 0]),
  ...[[VORN, 1, 0.072], [VORN, 1, -0.072], [HINTEN, 0, 0.082], [HINTEN, 0, -0.082]].flatMap(([l, an, z], b) => l.map(([x, y], i) => [i ? 8 + b * 3 + i : an, x, y, z]))];
const SCHICHTEN = 7;

// Jede Katze: Farbsatz im Netz, Augen, Weg im Raum des Pakets (von wo, über welche Kante), Beginn, Rast auf dem Rand
const KATZEN = [
  { fell: 0, augen: 0xb5c46a, von: [4.6, 0.5], rand: [1, 0.12], ab: 0, gross: 1.2 },
  { fell: 1, augen: 0xaeb06a, pupille: [0.36, 0.62], proeppi: true, von: [-1.1, 4.7], rand: [-0.1, 1], ab: 0.8, gross: 1.22 },
  { fell: 0, augen: 0x8fb9a8, von: [4.6, 1.1], rand: [1, 0.05], ab: 1.55, gross: 1.12 },
  { fell: 2, augen: 0xb2b85c, pupille: [0.5, 0.54], alma: true, von: [4.6, 0.9], rand: [0.97, 0.3], ab: 2.35, gross: 1.2, rast: 1.45 },
];
const LAUF = 0.62, DUCKEN = 0.2, FLUG = 0.8, AUFSPRUNG = 0.5, HINEIN = 0.62;
export const KATZENZEIT = 5.0, KATZEN_AB = 2.3; // so viel später geht die Fahrt los; Beginn nach dem Lösen
// Geräusche dazu: [Sekunden nach dem Lösen, Name, Tonhöhe]
export const KATZENTON = KATZEN.flatMap((k, i) => { const s = KATZEN_AB + k.ab + LAUF + DUCKEN, h = [1.12, 0.95, 1.25, 1][i]; return [[s, "absprung", h], ...(k.rast ? [[s + AUFSPRUNG, "pfoten", h], [s + AUFSPRUNG + 0.55, "miau", h], [s + AUFSPRUNG + k.rast, "absprung", h]] : [[s + FLUG * 0.3, "gurr", h]])]; });

// d: Netz der drei anderen, da: Almas eigenes Netz
export function baueKatzen(d, da, RAND) {
  const lies = d => { const [n, m] = new Uint32Array(d, 0, 2); let o = 8; const nimm = (T, k) => { const a = new T(d.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
  const p = Float32Array.from(nimm(Int16Array, n * 3), v => v / 20000), idx = nimm(Uint16Array, m), nor = nimm(Int8Array, n * 3), ki = nimm(Uint8Array, n * 4), kg = nimm(Uint8Array, n * 4), lang = nimm(Uint8Array, n), ao = nimm(Uint8Array, n), farben = [0, 1, 2].map(() => nimm(Uint8Array, n * 3));
  const viel = (a, k, T) => { const r = new T(a.length * k); for (let i = 0; i < k; i++) r.set(a, a.length * i); return r; };
  const huelle = k => { // k Schichten in einem Netz, damit jede Katze mit einem Aufruf gezeichnet wird
    const g = new THREE.BufferGeometry(), I = new Uint32Array(m * k), s = new Uint8Array(n * k); for (let i = 0; i < k; i++) { s.fill(k > 1 ? Math.round(i / (k - 1) * 255) : 0, n * i, n * (i + 1)); for (let j = 0; j < m; j++) I[i * m + j] = idx[j] + i * n; }
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute("position", new THREE.BufferAttribute(viel(p, k, Float32Array), 3)); g.setAttribute("normal", new THREE.BufferAttribute(viel(nor, k, Int8Array), 3, true)); g.setAttribute("skinIndex", new THREE.BufferAttribute(viel(ki, k, Uint8Array), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(viel(kg, k, Uint8Array), 4, true));
    g.setAttribute("schale", new THREE.BufferAttribute(s, 1, true)); g.setAttribute("lang", new THREE.BufferAttribute(viel(lang, k, Uint8Array), 1, true)); g.setAttribute("ecke", new THREE.BufferAttribute(viel(ao, k, Uint8Array), 1, true)); return g;
  };
  const grund = huelle(SCHICHTEN); const pelze = farben.map(f => { const g = grund.clone(); g.setAttribute("color", new THREE.BufferAttribute(viel(f, SCHICHTEN, Uint8Array), 3, true)); return g; });
    const I = grund.index.array, wenig = new Uint32Array(m * 4); [0, 2, 4, 6].forEach((q, i) => wenig.set(I.subarray(q * m, (q + 1) * m), i * m)); const sparIndex = new THREE.BufferAttribute(wenig, 1); // vier der sieben Schichten für den Auftritt im Leichenschauhaus
    return { nackt: huelle(1), pelze, spar: pelze.map(g => { const k = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) k.setAttribute(n, a); return k.setIndex(sparIndex); }) }; }, netz = lies(d), almaNetz = lies(da);
  const pelz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.62 });
  const eigenlicht = { value: new THREE.Color(0, 0, 0) }, pelzHalle = pelz.clone(); pelzHalle.envMapIntensity = 1.5;
  pelz.onBeforeCompile = pelzHalle.onBeforeCompile = s => {
    s.uniforms.eigenlicht = eigenlicht;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float schale,lang,ecke;varying float vS,vL,vE;varying vec3 vR;").replace("#include <begin_vertex>", "vec3 transformed=position+normal*schale*lang*.017+vec3(-.02,-.008,0.)*schale*schale*lang;vS=schale;vL=lang;vE=ecke;vR=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vS,vL,vE;varying vec3 vR;uniform vec3 eigenlicht;float zufall(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}")
      .replace("#include <color_fragment>", `vec3 fk=vR*vec3(125.,185.,240.),fz=floor(fk); // schmale Strähnen statt Würfel
        vec3 fw=fwidth(fk);float nah=1.-smoothstep(.3,.85,min(max(fw.x,fw.y),max(fw.y,fw.z))),haar=zufall(fz);if(vS>.01&&(vL<.12||length(fract(fk)-.5)>.78*(1.-vS*.72)||haar<vS*.8))discard;haar=mix(.5,haar,.25+.75*nah); // sind die Strähnen kleiner als ein Bildpunkt, würde ihr Muster nur rauschen und flimmern
        vec3 vf=max(vColor.rgb,vec3(0.));float bunt=max(vf.r,max(vf.g,vf.b))-min(vf.r,min(vf.g,vf.b)); // die Farben liegen nur an den Netzpunkten: Grenze zwischen Schwarz und Weiß hier scharf ziehen, Haar für Haar
        vf=mix(mix(vec3(.155,.15,.17),vec3(.97,.963,.97),smoothstep(.47,.6,vf.g+(haar-.5)*.26)),vf,smoothstep(.05,.14,bunt));
        vec3 fell=pow(vf,vec3(2.2))*mix(.55+1.1*haar,1.,smoothstep(.2,.6,vf.g)); // am Dreiecksrand kann die Farbe knapp unter null liegen; pow wird dann ungültig, und der Lichtschein verteilt das als schwarze Blöcke im Bild
        diffuseColor.rgb*=fell*mix(mix(mix(.68,.52,nah),mix(1.,1.06,nah),smoothstep(0.,.6,vS)),1.,1.-vL)*(.76+.46*haar)*vE;`)
      .replace("#include <opaque_fragment>", "float kante=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=(diffuseColor.rgb*.5+.035)*kante*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+.25);outgoingLight+=(diffuseColor.rgb+.012)*eigenlicht*(.45+.55*clamp(dot(normal,normalize(vec3(.25,.75,.6))),0.,1.));\n#include <opaque_fragment>\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(30.));");
  };
  const augeGeo = new THREE.SphereGeometry(0.0285, 20, 14), augeMat = (farbe, pupille = [0.3, 0.74]) => new THREE.ShaderMaterial({ uniforms: { iris: { value: new THREE.Color(farbe) }, pupille: { value: new THREE.Vector2(...pupille) }, hell: { value: 1 } }, vertexShader: "varying vec3 r;void main(){r=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform vec3 iris;uniform float hell;uniform vec2 pupille;varying vec3 r;void main(){vec2 q=r.zy;float w=length(q);float a=atan(q.y,q.x);vec3 c=mix(iris*1.35,iris*.5,smoothstep(.25,.8,w))*(.86+.2*sin(a*31.+sin(a*7.)*2.)*smoothstep(.2,.5,w)+.1*sin(a*53.));c=mix(vec3(.004),c,smoothstep(.95,1.06,length(q/pupille)));c=mix(c,vec3(.006),smoothstep(.76,.82,w));c*=hell;c+=vec3(1.)*(smoothstep(.2,.1,length(q-vec2(.26,.34)))+.35*smoothstep(.12,.05,length(q+vec2(.25,.3))))*hell;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  // Mütze: gebogener Filzkegel, Pelzrand, Bommel
  const filz = new THREE.MeshStandardMaterial({ color: 0xc21325, roughness: 0.9, envMapIntensity: 0.7 }), wolle = new THREE.MeshStandardMaterial({ color: 0xf6f1ea, roughness: 1 });
  const kegel = new THREE.CylinderGeometry(0.012, 0.088, 0.24, 22, 12, true); { const a = kegel.attributes.position; for (let i = 0; i < a.count; i++) { const h = a.getY(i) / 0.24 + 0.5, k = h * h; a.setXYZ(i, a.getX(i) - 0.075 * k, h * 0.2 - 0.11 * k * h, a.getZ(i) + 0.1 * k); } kegel.computeVertexNormals(); }
  const rand = new THREE.TorusGeometry(0.086, 0.021, 10, 26), bommel = new THREE.SphereGeometry(0.031, 14, 10); { const w = g => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.02 * sin(x * 190) * sin(y * 170 + z * 210); a.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); }; w(rand); w(bommel); }
  // Schnurrhaare; Alma und Pröppi haben auffallend lange weiße, auch über den Augen
  const haare = (viele, brauen = viele > 3) => { const q = [], g = new THREE.BufferGeometry(), haar = (a, m, e) => { const bei = t => a.map((v, k) => v * (1 - t) * (1 - t) + 2 * m[k] * t * (1 - t) + e[k] * t * t); for (let k = 0; k < 6; k++) q.push(...bei(k / 6), ...bei((k + 1) / 6)); };
    [1, -1].forEach(z => { for (let i = 0; i < viele; i++) { const h = i / (viele - 1) * 2 - 1, lang = viele > 3, L = lang ? 1.12 + 0.16 * sin(i * 2.4) : 1; haar([0.132, -0.045 + h * 0.013, z * 0.036], [0.15, -0.03 + h * 0.02, z * 0.13 * L], [0.1 - i * 0.004, -0.05 + h * 0.05 - (lang ? 0.03 : 0), z * 0.19 * L]); }
      if (brauen) [0, 1, 2].forEach(i => haar([0.112, 0.045, z * (0.046 + i * 0.006)], [0.14 - i * 0.01, 0.09 + i * 0.008, z * (0.05 + i * 0.022)], [0.1 - i * 0.02, 0.105 + i * 0.004, z * (0.085 + i * 0.035)])); });
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(q), 3)); return g; }, bart = haare(3), bartLang = haare(8), bartFern = haare(5, false); // von weit weg wirken dichte Haare wie Striche
  // Nase mit Nasenlöchern und Mundlinie als eigenes kleines Netz: gemalt wären sie so grob wie das Fellnetz
  const mundTeile = (nase, dunkel) => { const pos = [], nor = [], col = [], nimm = (g, f) => { g = g.toNonIndexed(); g.computeVertexNormals(); const a = g.attributes.position, b = g.attributes.normal, c = new THREE.Color(f); for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(b.getX(i), b.getY(i), b.getZ(i)); col.push(c.r, c.g, c.b); } };
    const n = new THREE.SphereGeometry(1, 20, 14), a = n.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, 0.1535 + x * 0.0085 - y * 0.003, -0.027 + y * 0.0105, z * 0.0175 * (0.68 + 0.42 * y)); } nimm(n, nase); // oben breit, unten spitz
    [1, -1].forEach(z => { const l = new THREE.SphereGeometry(1, 8, 6); l.scale(0.0022, 0.0022, 0.0036); l.rotateX(z * 0.5); l.translate(0.1613, -0.0285, z * 0.0072); nimm(l, dunkel);
      nimm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.1545, -0.036, 0], [0.156, -0.05, z * 0.0006], [0.1575, -0.0585, z * 0.009], [0.1545, -0.0615, z * 0.02], [0.146, -0.0565, z * 0.032]].map(v => new THREE.Vector3(...v))), 14, 0.0013, 5), dunkel); });
    const g = new THREE.BufferGeometry(); [["position", pos], ["normal", nor], ["color", col]].forEach(([k, v]) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3))); return g; }, mundHell = mundTeile(0xd9808c, 0x6b3a40), mundDunkel = mundTeile(0x4a3d40, 0x060505), mundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, envMapIntensity: 0.8 });
  const gruppe = new THREE.Group();

  const macheTier = (kz, gruppe, fell = pelz, netzart = "pelze") => {
    const g = new THREE.Group(), innen = new THREE.Group(), ks = KNOCHEN.map(() => new THREE.Bone()); g.add(innen); innen.add(ks[0]); g.visible = false; gruppe.add(g);
    KNOCHEN.forEach(([an, x, y, z], i) => { const e = KNOCHEN[an]; ks[i].position.set(x - (e ? e[1] : 0), y - (e ? e[2] : 0), z - (e ? e[3] : 0)); if (e) ks[an].add(ks[i]); });
    g.updateMatrixWorld(true); const skelett = new THREE.Skeleton(ks), koerper = new THREE.SkinnedMesh((kz.alma ? almaNetz : netz)[netzart][kz.fell], fell), schatten = new THREE.SkinnedMesh((kz.alma ? almaNetz : netz).nackt, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    [koerper, schatten].forEach(x => { innen.add(x); x.bind(skelett, new THREE.Matrix4()); x.frustumCulled = false; }); schatten.castShadow = true; koerper.receiveShadow = true; g.scale.setScalar(kz.gross);
    const k3 = KNOCHEN[3], am = (o, x, y, z) => { o.position.set(KOPF[0] + x - k3[1], KOPF[1] + y - k3[2], z); ks[3].add(o); return o; }, mat = augeMat(kz.augen, kz.pupille);
    [1, -1].forEach(z => { am(new THREE.Mesh(augeGeo, mat), 0.106, 0.014, z * 0.05).rotation.y = -z * 0.36; });
    if (kz.alma) ks[3].children.forEach(a => a.scale.setScalar(1.12)); // große runde Augen
    if (kz.proeppi) ks[3].scale.set(1.03, 1, 1.13); // breiter Katerkopf
    am(new THREE.Mesh(kz.fell ? mundDunkel : mundHell, mundMat), 0, 0, 0);
    const hut = am(new THREE.Group(), -0.03, 0.108, 0), hk = new THREE.Mesh(kegel, filz), hr = new THREE.Mesh(rand, wolle), hb = new THREE.Mesh(bommel, wolle); hr.rotation.x = PI / 2; hb.position.set(-0.078, 0.088, 0.108); hut.add(hk, hr, hb); hut.rotation.set(0.12, 0, 0.16); if (kz.alma) { hut.scale.setScalar(0.74); hut.position.y += 0.012; } // ihre großen Ohren bleiben frei
    if (kz.proeppi) hut.scale.setScalar(0.82);
    [hk, hr, hb].forEach(x => { x.castShadow = true; });
    am(new THREE.LineSegments(kz.fell ? fell === pelz ? bartLang : bartFern : bart, new THREE.LineBasicMaterial({ color: kz.fell ? 0xe5e7eb : 0xb9bcc6, transparent: true, opacity: fell !== pelz ? 0.32 : kz.fell ? 0.85 : 0.5 })), 0, 0, 0);
    return { ...kz, g, innen, ks, mat };
  }, tiere = KATZEN.map(kz => macheTier(kz, gruppe));

  // Bein auf eine Pfotenstelle stellen: zwei Glieder nach Kosinussatz, das dritte folgt dem Fußwinkel
  const winkel = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
  function bein(ks, nr, ziel, fuss, eltern) {
    const hint = nr > 1, L = hint ? HINTEN : VORN, pf = hint ? PFOTE_H : PFOTE_V, [px, py, pw] = eltern, e = KNOCHEN[hint ? 0 : 1], rx = L[0][0] - e[1], ry = L[0][1] - e[2], hx = px + rx * cos(pw) - ry * sin(pw), hy = py + rx * sin(pw) + ry * cos(pw);
    const mx = L[2][0] - pf[0], my = L[2][1] - pf[1], kx = ziel[0] + mx * cos(fuss) - my * sin(fuss), ky = ziel[1] + mx * sin(fuss) + my * cos(fuss);
    const la = hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]), lb = hypot(L[2][0] - L[1][0], L[2][1] - L[1][1]), D = klemm(hypot(kx - hx, ky - hy), 0.09, (la + lb) * 0.995), r = atan2(ky - hy, kx - hx);
    const a = acos(klemm((la * la + D * D - lb * lb) / (2 * la * D), -1, 1)), s = hint ? 1 : -1, wa = r + s * a, ex = hx + la * cos(wa), ey = hy + la * sin(wa), wb = atan2(hy + D * sin(r) - ey, hx + D * cos(r) - ex), i = 9 + nr * 3;
    const da = wa - winkel(L[0], L[1]), db = wb - winkel(L[1], L[2]); ks[i].rotation.z = da - pw; ks[i + 1].rotation.z = db - da; ks[i + 2].rotation.z = fuss - db;
  }
  // h: nick, becken (Höhe), bieg (Rücken rund > 0), hals, kopf [nick, dreh], schwanz [heben, seit], pf: vier Pfoten [x, y, Winkel] im Raum der Katze
  function stelle(t, h) {
    const { ks } = t, w0 = h.nick, w1 = h.nick - h.bieg, b = ks[0]; b.position.set(KNOCHEN[0][1] + (h.vor || 0), KNOCHEN[0][2] + h.becken, 0); b.rotation.z = w0; ks[1].rotation.z = w1 - w0;
    const lx = KNOCHEN[1][1] - KNOCHEN[0][1], px = b.position.x + lx * cos(w0), py = b.position.y + lx * sin(w0);
    ks[2].rotation.set(0, h.kopf[1] * 0.45, h.hals - w1 * 0.55); ks[3].rotation.set((h.schief || 0), h.kopf[1] * 0.55, h.kopf[0] - w1 * 0.4);
    for (let i = 0; i < 5; i++) ks[4 + i].rotation.set(0, h.schwanz[1] * (0.4 + i * 0.25), -h.schwanz[0] * (i ? 0.3 : 0.55));
    h.pf.forEach((q, i) => bein(ks, i, q, q[2] || 0, i > 1 ? [b.position.x, b.position.y, w0] : [px, py, w1]));
  }
  const V = PFOTE_V, R = PFOTE_H, mix = (a, b, t) => { const m = (x, y) => Array.isArray(x) ? x.map((v, i) => m(v, y[i] ?? 0)) : misch(x, y ?? 0, t), r = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) r[k] = m(a[k] ?? 0, b[k] ?? 0); return r; };
  const pf = (vx, vy, vw, hx, hy, hw) => [[V[0] + vx, V[1] + vy, vw], [V[0] + vx - 0.02, V[1] + vy, vw], [R[0] + hx, R[1] + hy, hw], [R[0] + hx + 0.02, R[1] + hy, hw]];
  const GEDUCKT = { nick: 0.16, becken: -0.17, bieg: 0.12, hals: 0.2, kopf: [0.25, 0], schwanz: [-0.2, 0], pf: pf(-0.03, 0, 0, 0.09, 0, 0) };
  const ABSTOSS = { nick: 0.1, becken: 0.03, bieg: -0.16, hals: 0.05, kopf: [-0.05, 0], schwanz: [-0.35, 0], pf: pf(0.2, 0.2, 0.5, -0.2, -0.02, -1.0) };
  const GEZOGEN = { nick: 0, becken: 0, bieg: 0.22, hals: -0.05, kopf: [-0.1, 0], schwanz: [0.3, 0], pf: pf(0.14, 0.13, -0.35, 0.1, 0.13, -0.5) };
  const TAUCHT = { nick: -0.05, becken: 0, bieg: -0.02, hals: -0.12, kopf: [0.05, 0], schwanz: [0.7, 0], pf: pf(0.16, 0.05, -0.7, -0.16, 0.08, -1.25) };
  const AUFRAND = { nick: 0.2, becken: -0.1, bieg: 0.42, hals: 0.42, kopf: [0.12, 0], schwanz: [0.75, 0.15], pf: pf(-0.12, 0, 0, 0.13, 0, 0) };
  const SITZT = { nick: 0.66, becken: -0.25, bieg: -0.1, hals: 0.08, kopf: [0, 0], schwanz: [0.6, 0.7], pf: [[-0.03, 0.026, 0], [-0.045, 0.026, 0], [-0.2, 0.028, 0], [-0.19, 0.028, 0]] };
  function rennt(ph) { // Galopp: hinten stößt ab, vorn fängt auf
    const fuss = (q, x, w) => { q = ((q % 1) + 1) % 1; if (q < 0.4) { const s = q / 0.4; return [x + 0.17 - 0.34 * s, 0.026, 0]; } const s = (q - 0.4) / 0.6; return [x - 0.17 + 0.34 * weich(s), 0.026 + 0.11 * sin(s * PI), w * sin(s * PI)]; };
    const s = sin(ph * 2 * PI), c = cos(ph * 2 * PI); return { nick: 0.07 * c, becken: 0.015 + 0.03 * s, bieg: 0.03 + 0.17 * s, hals: -0.12, kopf: [0.02 - 0.05 * c, 0], schwanz: [-0.05 + 0.18 * c, 0.1 * s], pf: [fuss(ph + 0.45, V[0], -0.9), fuss(ph + 0.53, V[0], -0.9), fuss(ph, R[0], -0.7), fuss(ph + 0.07, R[0], -0.7)] };
  }
  const kette = (t, l) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; return mix(l[i - 1][1], l[i][1], weich((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); };

  function zeichne(t, licht = 1) {
    tiere.forEach(k => {
      let s = t - k.ab; const [vx, vz] = k.von, [ax, az] = k.rand, gesamt = LAUF + DUCKEN + (k.rast ? AUFSPRUNG + k.rast + HINEIN : FLUG); k.g.visible = s > 0 && s < gesamt; if (!k.g.visible) return;
      k.mat.uniforms.hell.value = licht; const L = hypot(vx - ax, vz - az), rx = (vx - ax) / L, rz = (vz - az) / L, AB = 0.92; // Absprung so weit vor der Wand
      let w = 0, y = 0, neig = 0, dreh = 0, h; // w: Abstand von der Kante nach außen
      if (s < LAUF + DUCKEN) { const q = klemm(s / (LAUF + DUCKEN * 0.7)), v = q < 0.75 ? q * 1.143 : 1 - (1 - q) * (1 - q) * 2.286; w = misch(L, AB, v); h = mix(rennt(s * 2.9 + k.ab), GEDUCKT, weich((s - LAUF + 0.06) / (DUCKEN + 0.02))); }
      else if (!k.rast) {
        const q = (s - LAUF - DUCKEN) / FLUG, OB = RAND + 0.42, T = 0.42; w = misch(AB, -0.95, 1 - Math.pow(1 - q, 1.35)); y = q < T ? OB * (1 - (1 - q / T) ** 2) : OB - 5.6 * (q - T) ** 2 / (1 - T) ** 2 * 0.62;
        neig = misch(0.95, -1.15, weich(q * 1.02)); h = kette(q, [[0, GEDUCKT], [0.13, ABSTOSS], [0.42, GEZOGEN], [0.75, TAUCHT], [1, TAUCHT]]);
      } else {
        s -= LAUF + DUCKEN; const oben = -0.02;
        if (s < AUFSPRUNG) { const q = s / AUFSPRUNG, T = 0.74, OB = RAND + 0.26; w = misch(AB, oben, 1 - Math.pow(1 - q, 1.5)); y = q < T ? OB * (1 - (1 - q / T) ** 2) : misch(OB, RAND, ((q - T) / (1 - T)) ** 2); neig = misch(0.95, 0, weich(q * 1.15)); h = kette(q, [[0, GEDUCKT], [0.18, ABSTOSS], [0.62, GEZOGEN], [1, AUFRAND]]); }
        else if (s < AUFSPRUNG + k.rast) { // auf dem Rand: zum Betrachter drehen, Kopf schief legen, wieder umdrehen
          const q = s - AUFSPRUNG, um = weich((q - 0.12) / 0.4) * (1 - weich((q - k.rast + 0.42) / 0.36)), fed = Math.exp(-q * 8) * sin(q * 22) * 0.05; w = oben; y = RAND; dreh = um * 1.42;
          h = mix(AUFRAND, GEDUCKT, weich((q - k.rast + 0.24) / 0.24)); h = { ...h, pf: AUFRAND.pf, becken: h.becken - fed, kopf: [h.kopf[0] - 0.12 * um, 0.66 * um], schief: 0.3 * weich((q - 0.55) / 0.22) * um, schwanz: [h.schwanz[0], h.schwanz[1] + sin(q * 5.5) * 0.35] };
        } else { const q = (s - AUFSPRUNG - k.rast) / HINEIN; w = misch(oben, -0.95, 1 - (1 - q) ** 1.6); y = RAND + 1.35 * q - 4.6 * q * q; neig = misch(0, -1.2, weich(q * 1.5)); h = kette(q, [[0, { ...GEDUCKT, pf: AUFRAND.pf }], [0.2, ABSTOSS], [0.6, TAUCHT], [1, TAUCHT]]); }
      }
      k.g.position.set(ax + rx * w, y, az + rz * w); k.g.rotation.set(0, atan2(rz, -rx) + dreh, 0); const c = 0.42; k.innen.rotation.z = neig; k.innen.position.set(c * sin(neig), c * (1 - cos(neig)), 0); // kippt um die Körpermitte
      stelle(k, h);
    });
  }
  // Zweiter Auftritt: Bei der Übergabe sitzen sie der Gestalt zu Füßen und schauen dem Ticket nach; Alma kommt als Letzte angetrabt
  function besuch() {
    const g2 = new THREE.Group(), PLATZ = [[0.5, 0.02, 0.14], [0.27, -0.22, 0.05], [-0.53, 0, -0.14], [-0.26, -0.24, -0.05]], MASS = 0.62; // x, z zur Gestalt, Drehung
    const c = document.createElement("canvas"); c.width = c.height = 64; { const x = c.getContext("2d"), v = x.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, "rgba(0,0,0,.8)"); v.addColorStop(0.55, "rgba(0,0,0,.45)"); v.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = v; x.fillRect(0, 0, 64, 64); }
    const fleck = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }), fg = new THREE.PlaneGeometry(0.42, 0.62);
    const t2 = KATZEN.map((kz, i) => { const t = macheTier({ ...kz, gross: MASS * (kz.gross / 1.2) }, g2, pelzHalle, "spar"), f = new THREE.Mesh(fg, fleck); t.g.visible = true; f.rotation.x = -PI / 2; g2.add(f); return { ...t, f, platz: PLATZ[i], i }; });
    g2.visible = false;
    // s: Sekunden seit dem Wegziehen, kommt: Beginn von Almas Weg, auf: 0 Ticket in der Hand, 1 Ticket schwebt vor der Kamera
    return { gruppe: g2, zeichne(z0, s, zeit, kommt, auf, licht, ruhe) {
      eigenlicht.value.setRGB(0.42, 0.47, 0.45).multiplyScalar(licht);
      t2.forEach(k => {
        const [x, z, w] = k.platz, still = ruhe ? 0 : 1, u = k.alma && still ? klemm((s - kommt) / 1.25) : 1, geht = 1 - weich((u - 0.72) / 0.28), weg = 1 - (u < 0.7 ? u * 1.18 : 1 - (1 - u) ** 2 * 1.94), a = zeit * 0.9 + k.i * 1.9;
        const zurMitte = klemm(x * 1.5, -0.6, 0.6), blick = 0.5 + 0.5 * sin(a * 0.37 + k.i), dreh = zurMitte * misch(0.75, 0.35, blick) * still, hoch = misch(0.42, 0.24, auf) + 0.05 * sin(a * 0.6) * still;
        let h = { ...SITZT, kopf: [hoch, dreh], schief: 0.16 * sin(a * 0.23 + k.i * 2) * still, schwanz: [SITZT.schwanz[0], (k.i % 2 ? -1 : 1) * 0.75 + 0.2 * sin(a * 1.3) * still] }; if (geht > 0 && u < 1) h = mix(h, rennt(zeit * 2.1), geht);
        k.g.position.set(x - 1.15 * weg, 0, z0 + z + 0.15 * weg); k.g.rotation.y = PI / 2 + w - 1.45 * geht * (u < 1 ? 1 : 0); k.innen.position.set(0, 0, 0); k.g.visible = k.f.visible = u > 0; stelle(k, h);
        k.f.position.set(k.g.position.x, 0.012, k.g.position.z + 0.08); k.f.rotation.z = -k.g.rotation.y + PI / 2; k.mat.uniforms.hell.value = 0.35 + 0.5 * licht;
      }); } };
  }
  return { gruppe, zeichne, tiere, stelle, SITZT, besuch };
}
