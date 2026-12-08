// 3D-Katzen für die Startseite (Test). Braucht window.THREE (three.js r128).
// mountCats3D(element, { walk: true|false, w: Breite der Bühne in Metern })
window.mountCats3D = function (el, opt) {
  opt = opt || {};
  const T = window.THREE; if (!T || !el) return null;
  const canvas = document.createElement("canvas"); canvas.className = "cats3d"; el.appendChild(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(opt.fov || 24, 1, 0.1, 50);
  scene.add(new T.HemisphereLight(0xffd6f2, opt.groundLight || 0x3a1060, 0.85));
  const key = new T.DirectionalLight(0xffffff, 0.75); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new T.DirectionalLight(opt.rim || 0xff8a5c, 0.9); rim.position.set(0, 3, -6); scene.add(rim);
  const cy = new T.DirectionalLight(0x2de2e6, opt.cyan == null ? 0.35 : opt.cyan); cy.position.set(5, 2, 2); scene.add(cy);
  const sc = document.createElement("canvas"); sc.width = sc.height = 64;
  const g2 = sc.getContext("2d"), rg = g2.createRadialGradient(32, 32, 2, 32, 32, 32);
  rg.addColorStop(0, opt.shadow || "rgba(10,0,20,.5)"); rg.addColorStop(1, "rgba(10,0,20,0)"); g2.fillStyle = rg; g2.fillRect(0, 0, 64, 64);
  const shadowTex = new T.CanvasTexture(sc);
  const W = opt.w || 3.4, D = opt.d || 0.5;
  const CATS = [
    { name: "Mogli", fur: 0xefecf1, ear: 0xf6a3b6, eye: 0xb5c46a, nose: 0xf08ca2, size: 1.08, x: -W * 0.36, z: 0 },
    { name: "Milky", fur: 0xfaf8fb, ear: 0xf6a3b6, eye: 0x8fc9b0, nose: 0xf08ca2, size: 0.94, x: -W * 0.12, z: 0.15 },
    { name: "Pröppi", fur: 0x24212a, ear: 0x4a3540, eye: 0xc9c85a, nose: 0x3a3238, size: 1.05, x: W * 0.12, z: 0, bib: "v", paws: 0xfbfbfd },
    { name: "Alma", fur: 0x1e1c22, ear: 0x4a3540, eye: 0xe6cb3c, nose: 0x3a3238, size: 0.97, x: W * 0.36, z: 0.15, bib: "big", chin: true, paws: 0xfbfbfd }
  ];
const grad = new T.DataTexture(new Uint8Array([70, 160, 255]), 3, 1, T.LuminanceFormat);
grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
const mats = {};
const mat = c => mats[c] || (mats[c] = new T.MeshToonMaterial({ color: c, gradientMap: grad }));
const basic = c => new T.MeshBasicMaterial({ color: c });
const geo = { s: new T.SphereGeometry(1, 18, 14), sl: new T.SphereGeometry(1, 10, 8), cyl: new T.CylinderGeometry(1, 0.85, 1, 10), cone: new T.ConeGeometry(1, 1, 10) };
const ball = (r, c, sx = 1, sy = 1, sz = 1, lo) => { const m = new T.Mesh(lo ? geo.sl : geo.s, typeof c === "number" ? mat(c) : c); m.scale.set(r * sx, r * sy, r * sz); return m; };

const L = 0.3;

function leg(parent, x, y, z, fur, paw, r) {
  const piv = new T.Group(); piv.position.set(x, y, z); parent.add(piv);
  const shaft = new T.Mesh(geo.cyl, mat(fur)); shaft.scale.set(r, L, r); shaft.position.y = -L / 2; piv.add(shaft);
  const p = ball(0.062, paw, 1, 0.6, 1.3, true); p.position.set(0, -L, 0.025); piv.add(p);
  return { piv, shaft, paw: p };
}

function makeCat(o) {
  const root = new T.Group(); root.position.set(o.x, 0, o.z); root.scale.setScalar(o.size); o.yaw = 0; scene.add(root);
  const sh = new T.Mesh(new T.PlaneGeometry(1.1, 1.3), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.01, 0.15); root.add(sh);
  const hip = new T.Group(); hip.position.z = -0.25; root.add(hip);
  const torso = new T.Group(); hip.add(torso);
  const body = ball(0.2, o.fur, 1, 0.95, 1.9); body.position.set(0, 0.02, 0.28); torso.add(body);
  if (o.bib === "v") { const b = ball(0.13, 0xfbfbfd, 0.55, 1.05, 0.5); b.position.set(0, -0.01, 0.62); b.rotation.x = 0.3; torso.add(b); }
  if (o.bib === "big") { const b = ball(0.15, 0xfbfbfd, 0.85, 1.15, 0.55); b.position.set(0, -0.02, 0.6); b.rotation.x = 0.25; torso.add(b); }
  const paw = o.paws || o.fur;
  const fl = leg(torso, 0.1, -0.03, 0.56, o.fur, paw, 0.052), fr = leg(torso, -0.1, -0.03, 0.56, o.fur, paw, 0.052);
  const hl = leg(hip, 0.11, -0.02, 0.02, o.fur, paw, 0.058), hr = leg(hip, -0.11, -0.02, 0.02, o.fur, paw, 0.058);
  [1, -1].forEach(s => { const h = ball(0.13, o.fur, 0.7, 1, 1.15); h.position.set(0.1 * s, 0.03, 0.06); hip.add(h); });
  // Kopf
  const neck = new T.Group(); neck.position.set(0, 0.1, 0.6); torso.add(neck);
  const head = new T.Group(); head.scale.setScalar(1.3); neck.add(head);
  const skull = ball(0.17, o.fur, 1.08, 0.95, 0.95); skull.position.set(0, 0.11, 0.07); head.add(skull);
  [1, -1].forEach(s => {
    const e = new T.Mesh(geo.cone, mat(o.fur)); e.scale.set(0.07, 0.14, 0.05); e.position.set(0.1 * s, 0.27, 0.05); e.rotation.z = -0.32 * s; head.add(e);
    const ei = new T.Mesh(geo.cone, mat(o.ear)); ei.scale.set(0.045, 0.1, 0.02); ei.position.set(0.098 * s, 0.262, 0.08); ei.rotation.z = -0.32 * s; head.add(ei);
    const ch = ball(0.058, o.fur, 1.1, 0.85, 0.9); ch.position.set(0.042 * s, 0.045, 0.19); head.add(ch);
  });
  if (o.chin) { const c = ball(0.034, 0xfbfbfd, 1.1, 0.8, 0.9, true); c.position.set(0, 0.0, 0.205); head.add(c); }
  const nose = ball(0.022, o.nose, 1.2, 0.8, 0.8, true); nose.position.set(0, 0.085, 0.235); head.add(nose);
  const eyes = new T.Group(); eyes.position.set(0, 0.13, 0.17); head.add(eyes);
  [1, -1].forEach(s => {
    const e = ball(0.04, basic(o.eye), 1, 1.1, 0.6, true); e.position.set(0.068 * s, 0, 0.01); eyes.add(e);
    const p = ball(0.02, basic(0x111111), 0.4, 1, 0.5, true); p.position.set(0.068 * s, 0, 0.035); eyes.add(p);
    const gl = ball(0.008, basic(0xffffff), 1, 1, 1, true); gl.position.set(0.075 * s, 0.015, 0.04); eyes.add(gl);
  });
  const wpos = [];
  [1, -1].forEach(s => [-0.012, 0.004, 0.02].forEach((dy, k) => wpos.push(0.06 * s, 0.06 + dy, 0.22, 0.22 * s, 0.07 + dy * 2.2 - (k - 1) * 0.012, 0.2)));
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wpos, 3));
  head.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: o.fur > 0x888888 ? 0xb8bcc8 : 0xe5e7eb })));
  // Schwanz aus Gliedern
  const tail = []; let par = new T.Group(); par.position.set(0, 0.06, -0.1); torso.add(par); const tailBase = par;
  for (let i = 0; i < 8; i++) {
    const seg = ball(0.05 - i * 0.0035, o.fur, 1, 1, 1.5, true); seg.position.z = -0.035; par.add(seg);
    const nx = new T.Group(); nx.position.z = -0.07; par.add(nx); tail.push(par); par = nx;
  }
  const pick = []; root.traverse(m => { if (m.isMesh && m !== sh) { m.userData.cat = o; pick.push(m); } });
  return Object.assign(o, { root, hip, torso, body, fl, fr, hl, hr, neck, head, eyes, tail, tailBase, pick,
    p: { ...POSES.stand }, state: "sit", until: 0, phase: Math.random() * 6, blinkAt: 1 + Math.random() * 4, look: 0, lookAt: 0, yaw: Math.random() - 0.5 });
}

// Haltungen: Hüfthöhe, Körperneigung, Beinwinkel/-länge, Kopf, Schwanz
const POSES = {
  stand:   { hipY: 0.33, pitch: 0, fAng: 0, fLen: 1, hAng: 0, hLen: 1, headP: -0.08, headY: 0, tailLift: 0.9, curl: 0.16, wrap: 0, wave: 0.25, squash: 1, paw: 0 },
  sit:     { hipY: 0.14, pitch: -0.62, fAng: 0.04, fLen: 1.27, hAng: -1.38, hLen: 0.92, headP: 0.02, headY: 0, tailLift: -0.28, curl: 0, wrap: 0.32, wave: 0.06, squash: 1, paw: 0 },
  lie:     { hipY: 0.115, pitch: 0.03, fAng: -1.5, fLen: 0.7, hAng: -1.4, hLen: 0.75, headP: 0.22, headY: 0, tailLift: -0.08, curl: 0, wrap: 0.3, wave: 0.05, squash: 0.82, paw: 0 },
  stretch: { hipY: 0.35, pitch: 0.4, fAng: -1.22, fLen: 1.08, hAng: 0.12, hLen: 1.05, headP: -0.38, headY: 0, tailLift: 1.25, curl: 0.05, wrap: 0, wave: 0.06, squash: 1, paw: 0 },
  groom:   { hipY: 0.14, pitch: -0.62, fAng: 0.04, fLen: 1.27, hAng: -1.38, hLen: 0.92, headP: 0.42, headY: 0.42, tailLift: -0.28, curl: 0, wrap: 0.32, wave: 0.08, squash: 1, paw: 1 }
};
const NAMES = { walk: "läuft", sit: "sitzt", lie: "döst", stretch: "streckt sich", groom: "putzt sich" };
POSES.walk = POSES.stand;


  const cats = CATS.map(makeCat);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function freeSpot(c) {
    for (let i = 0; i < 30; i++) {
      const x = rnd(-W * 0.42, W * 0.42), z = rnd(-D / 2, D / 2);
      if (cats.every(o => o === c || Math.abs((o.goal ? o.goal.x : o.root.position.x) - x) > 0.62)) return { x, z };
    }
    return { x: c.root.position.x, z: c.root.position.z };
  }
  function setState(c, s, now) {
    c.state = s; c.goal = null;
    if (s === "walk") c.goal = freeSpot(c);
    c.until = now + (s === "sit" ? rnd(4, 9) : s === "lie" ? rnd(8, 16) : s === "groom" ? rnd(4, 6.5) : s === "stretch" ? rnd(2.6, 3.6) : 99);
  }
  function nextAuto(c, now) {
    const opts = [["walk", opt.walk === false || calm ? 0 : 2.5], ["sit", 3], ["lie", 2], ["groom", 2], ["stretch", 1.2]].filter(([s, w]) => w && s !== c.state);
    let r = Math.random() * opts.reduce((a, [, w]) => a + w, 0);
    for (const [s, w] of opts) if ((r -= w) < 0) return setState(c, s, now);
    setState(c, "sit", now);
  }
  const tmp = new T.Vector3();
function update(c, t, dt) {
  // Verhalten
  if (t > c.until && c.state !== "walk") nextAuto(c, t);
  
  let moving = false;
  if (c.state === "walk" && c.goal) {
    const dx = c.goal.x - c.root.position.x, dz = c.goal.z - c.root.position.z, d = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz); let diff = want - c.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    c.root.rotation.y += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.6);
    if (d < 0.05) { c.goal = null; c.yaw = rnd(-0.5, 0.5); nextAuto(c, t); }
    else if (Math.abs(diff) < 1.2) { const sp = Math.min(d, dt * 0.55 * c.size); c.root.position.x += Math.sin(c.root.rotation.y) * sp; c.root.position.z += Math.cos(c.root.rotation.y) * sp; moving = true; }
  } else {
    let diff = c.yaw - c.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); c.root.rotation.y += diff * Math.min(1, dt * 1.5);
  }
  // Haltung weich überblenden
  const tgt = POSES[c.state] || POSES.sit, k = Math.min(1, dt * (c.state === "stretch" ? 2.4 : 3.2));
  for (const key in tgt) c.p[key] += (tgt[key] - c.p[key]) * k;
  const p = c.p;
  c.phase += dt * (moving ? 7.5 : 0);
  const sw = moving ? Math.sin(c.phase) * 0.5 : 0, bob = moving ? Math.abs(Math.cos(c.phase)) * 0.018 : 0;
  const breathe = Math.sin(t * 2.2 + c.x) * 0.012;
  c.hip.position.y = p.hipY + bob;
  c.torso.rotation.x = p.pitch + (moving ? Math.sin(c.phase * 2) * 0.02 : 0);
  c.body.scale.set(0.2 * (1 + breathe), 0.19 * p.squash * (1 + breathe), 0.35);
  const legSet = (lg, ang, len) => { lg.piv.rotation.x = ang; lg.shaft.scale.y = L * len; lg.shaft.position.y = -L * len / 2; lg.paw.position.y = -L * len; };
  const groomLift = p.paw * (-2.1 + Math.sin(t * 7) * 0.25);
  legSet(c.fl, -p.pitch + p.fAng + sw + groomLift, p.fLen * (1 - p.paw * 0.25));
  legSet(c.fr, -p.pitch + p.fAng - sw, p.fLen);
  legSet(c.hl, p.hAng - sw, p.hLen); legSet(c.hr, p.hAng + sw, p.hLen);
  // Kopf: umschauen, beim Putzen lecken
  if (t > c.lookAt) { c.look = calm ? 0 : rnd(-0.5, 0.5); c.lookAt = t + rnd(1.5, 4); }
  const lick = p.paw * Math.sin(t * 7) * 0.12;
  c.head.rotation.x = -p.pitch + p.headP + lick + (moving ? Math.sin(c.phase * 2) * 0.04 : 0);
  c.head.rotation.y += ((p.headY > 0.1 ? p.headY : c.look * (c.state === "walk" ? 0.3 : 1)) - c.head.rotation.y) * Math.min(1, dt * 3);
  c.head.rotation.z = p.paw * 0.25;
  // Blinzeln, im Liegen Augen fast zu
  if (t > c.blinkAt) c.blinkAt = t + rnd(2.5, 6);
  const blink = c.blinkAt - t < 0.12 ? 0.1 : 1, sleepy = c.state === "lie" ? 0.18 : c.state === "stretch" || c.state === "groom" ? 0.35 : 1;
  c.eyes.scale.y += (Math.min(blink, sleepy) - c.eyes.scale.y) * Math.min(1, dt * 14);
  // Schwanz
  c.tailBase.rotation.x = p.tailLift - p.pitch;
  c.tail.forEach((s, i) => {
    if (i) s.rotation.x = p.curl * (i > 4 ? 2 : 1) + (moving ? Math.sin(c.phase + i) * 0.04 : 0);
    s.rotation.y = p.wrap + Math.sin(t * 1.6 + i * 0.5 + c.x) * p.wave * (i / 4);
  });
}

  const clock = new T.Clock();
  cats.forEach((c, i) => setState(c, ["sit", "groom", "sit", "lie"][i], 1.5 + i * 2));
  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const dist = (W * 0.62) / Math.tan((cam.fov * Math.PI / 360)) / cam.aspect;
    const elev = opt.elev == null ? 0.22 : opt.elev;
    cam.position.set(0, (opt.camY || 0.35) + Math.sin(elev) * dist, Math.cos(elev) * dist);
    cam.lookAt(0, opt.lookY == null ? 0.35 : opt.lookY, 0); cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(el); resize();
  // Antippen: diese Katze macht etwas Neues
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  canvas.addEventListener("click", e => {
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam); const hit = ray.intersectObjects(cats.flatMap(c => c.pick))[0];
    if (hit) { nextAuto(hit.object.userData.cat, clock.getElapsedTime()); if (opt.onTap) opt.onTap(hit.object.userData.cat.name); }
  });
  let alive = true;
  function frame() {
    if (!alive) return;
    if (!el.isConnected) { alive = false; ro.disconnect(); renderer.dispose(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsedTime();
    if (!document.hidden) { cats.forEach(c => update(c, t, dt)); renderer.render(scene, cam); }
    requestAnimationFrame(frame);
  }
  frame();
  return { stop() { alive = false; } };
};
