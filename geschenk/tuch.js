// Laken als echte Stoffsimulation (Verlet): liegt über Körperformen und dem Tisch und lässt sich wegziehen.
import * as THREE from "./three.module.min.js";
const { min, max, abs, hypot, sqrt } = Math;

// koerper: Kapseln [ax,ay,az, bx,by,bz, r]; tisch: { x, z, y } halbe Maße und Oberkante, Boden bei 0
export function baueTuch(material, koerper, tisch, breite = 2.62, tiefe = 1.72, NX = 66, NZ = 42) {
  const n = NX * NZ, pos = new Float32Array(n * 3), alt = new Float32Array(n * 3), fest = new Uint8Array(n), uv = new Float32Array(n * 2), idx = [], ia = [], ib = [], len = [], kraft = [];
  const dx = breite / (NX - 1), dz = tiefe / (NZ - 1), D = 0.012;
  const kante = (a, b, l, k) => { ia.push(a); ib.push(b); len.push(l); kraft.push(k); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i; uv[k * 2] = i * dx; uv[k * 2 + 1] = j * dz;
    if (i < NX - 1) kante(k, k + 1, dx, 1); if (j < NZ - 1) kante(k, k + NX, dz, 1);
    if (i < NX - 1 && j < NZ - 1) { const d = hypot(dx, dz); kante(k, k + NX + 1, d, 0.35); kante(k + 1, k + NX, d, 0.35); idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
    if (i < NX - 2) kante(k, k + 2, dx * 2, 0.12); if (j < NZ - 2) kante(k, k + NX * 2, dz * 2, 0.12);
  }
  const m = ia.length, A = Uint32Array.from(ia, v => v * 3), B = Uint32Array.from(ib, v => v * 3), L = Float32Array.from(len), K = Float32Array.from(kraft);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  let form = 1, atem = 0;

  function stoss() {
    for (let p = 0; p < n * 3; p += 3) {
      if (fest[p / 3]) continue; let x = pos[p], y = pos[p + 1], z = pos[p + 2], hit = false;
      if (form > 0.02 && y < tisch.y + 0.45 && abs(z) < 0.5) for (let c = 0; c < koerper.length; c++) {
        const k = koerper[c], ax = k[0], ay = tisch.y + k[1] * form, az = k[2], ux = k[3] - ax, uy = tisch.y + k[4] * form - ay, uz = k[5] - az, q = ux * ux + uy * uy + uz * uz, r = (k[6] + (k[7] ? atem : 0)) * form + D;
        const t = q ? max(0, min(1, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / q)) : 0, ex = x - ax - ux * t, ey = y - ay - uy * t, ez = z - az - uz * t, d = ex * ex + ey * ey + ez * ez;
        if (d < r * r && d > 1e-9) { const s = r / sqrt(d) - 1; x += ex * s; y += ey * s; z += ez * s; hit = true; }
      }
      const tx = tisch.x + D - abs(x), tz = tisch.z + D - abs(z), ty = tisch.y + D - y;
      if (tx > 0 && tz > 0 && ty > 0) { hit = true; if (ty <= tx && ty <= tz || ty < 0.06) y += ty; else if (tx < tz) x += x < 0 ? -tx : tx; else z += z < 0 ? -tz : tz; }
      if (y < D) { y = D; hit = true; }
      pos[p] = x; pos[p + 1] = y; pos[p + 2] = z;
      if (hit) { alt[p] += (x - alt[p]) * reibung; alt[p + 1] += (y - alt[p + 1]) * reibung; alt[p + 2] += (z - alt[p + 2]) * reibung; }
    }
  }
  let reibung = 0.5;
  function schritt() { // 1/60 s
    for (let p = 0; p < n * 3; p += 3) { if (fest[p / 3]) { alt[p] = pos[p]; alt[p + 1] = pos[p + 1]; alt[p + 2] = pos[p + 2]; continue; } for (let k = 0; k < 3; k++) { const v = (pos[p + k] - alt[p + k]) * 0.985; alt[p + k] = pos[p + k]; pos[p + k] += max(-0.12, min(0.12, v)) - (k === 1 ? 0.0024 : 0); } }
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < m; c++) { const a = A[c], b = B[c], ex = pos[b] - pos[a], ey = pos[b + 1] - pos[a + 1], ez = pos[b + 2] - pos[a + 2], d = sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, fa = fest[a / 3], fb = fest[b / 3]; if (fa && fb) continue;
        const s = (d - L[c]) / d * K[c] * (fa || fb ? 1 : 0.5); if (!fa) { pos[a] += ex * s; pos[a + 1] += ey * s; pos[a + 2] += ez * s; } if (!fb) { pos[b] -= ex * s; pos[b + 1] -= ey * s; pos[b + 2] -= ez * s; } }
      if (r % 2 === 0) stoss();
    }
  }
  const zeigen = () => { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  // Einmal aufs Leben fallen lassen und den Zustand merken
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; pos[k] = alt[k] = (i / (NX - 1) - 0.5) * breite; pos[k + 1] = alt[k + 1] = tisch.y + 0.3 + Math.sin(i * 0.9 + j * 0.4) * 0.006; pos[k + 2] = alt[k + 2] = (j / (NZ - 1) - 0.5) * tiefe; }
  for (let k = 0; k < 170; k++) schritt(); const ruhe = pos.slice(); zeigen();

  let griff = [], off = [];
  return {
    mesh, pos,
    neu() { pos.set(ruhe); alt.set(ruhe); fest.fill(0); griff = []; form = 1; atem = 0; reibung = 0.5; mesh.visible = true; zeigen(); },
    fassen(p, radius = 0.2) { this.los(); for (let k = 0; k < n; k++) { const d = hypot(pos[k * 3] - p.x, pos[k * 3 + 1] - p.y, pos[k * 3 + 2] - p.z); if (d < radius) { griff.push(k); fest[k] = 1; off.push([pos[k * 3] - p.x, pos[k * 3 + 1] - p.y, pos[k * 3 + 2] - p.z]); } } return griff.length > 0; },
    fuehren(p, enge = 1) { griff.forEach((k, i) => { pos[k * 3] = p.x + off[i][0] * enge; pos[k * 3 + 1] = max(D, p.y + off[i][1] * enge); pos[k * 3 + 2] = p.z + off[i][2] * enge; }); },
    los() { griff.forEach(k => { fest[k] = 0; }); griff = []; off = []; },
    form(v) { form = v; }, atem(v) { atem = v; }, glatt(v) { reibung = v; },
    rechne(schritte) { for (let k = 0; k < schritte; k++) schritt(); if (schritte) zeigen(); },
  };
}
