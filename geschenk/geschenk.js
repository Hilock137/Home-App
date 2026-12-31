// Geschenk zum Öffnen: Code eingeben, Schleife aufziehen, Trailer, Laken wegziehen, dann das Ticket.
// Der Inhalt liegt nur verschlüsselt in daten.js; erst der richtige Code entschlüsselt ihn (PBKDF2 + AES-GCM).
// Aufruf: const { openGeschenk } = await import("./geschenk/geschenk.js"); openGeschenk({ name, onClose });
import { GESCHENK_DATEN } from "./daten.js?v=90";
import { baueSzene, weich, KATZENZEIT, KATZENTON } from "./szene.js?v=90";
import { dateien } from "./medien.js?v=90";

const normCode = c => String(c || "").replace(/\s+/g, "").toUpperCase();
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
async function entschluesseln(code) {
  const { salt, iv, data, runden } = GESCHENK_DATEN;
  const basis = await crypto.subtle.importKey("raw", new TextEncoder().encode(normCode(code)), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: bytes(salt), iterations: runden, hash: "SHA-256" }, basis, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(iv) }, key, bytes(data))));
}
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), misch = (a, b, t) => a + (b - a) * t;

const CSS = `
@font-face{font-family:"Mea Culpa";src:url(${new URL("mea-culpa.woff2", import.meta.url)}) format("woff2")}
@font-face{font-family:Archivo;src:url(${new URL("archivo.woff2", import.meta.url)}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
.gk{position:fixed;inset:0;z-index:9999;overflow:hidden;background:#2c040b;color:#f6f1ea;font:500 17px/1.4 Archivo,system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  --l:max(24px,env(safe-area-inset-left));--u:max(28px,calc(env(safe-area-inset-bottom) + 14px));--o:max(22px,calc(env(safe-area-inset-top) + 10px))}
/* Von der Startseite: darunter liegt schon das fliegende Paket, die 3D-Szene blendet sich darüber */
.gk.kommt{background:none}.gk.kommt canvas{opacity:0}.gk.kommt.da canvas{opacity:1;transition:opacity .4s}
.gk.kommt .gk-code,.gk.kommt .gk-zu{animation:gk-kommt .5s .3s both}@keyframes gk-kommt{from{opacity:0}}
.gk canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gk button,.gk input{font:inherit;color:inherit;margin:0}
.gk button:focus-visible,.gk input:focus-visible{outline:3px solid #fff;outline-offset:3px}
.gk-zu{position:absolute;top:var(--o);right:20px;width:44px;height:44px;border:0;border-radius:50%;background:none;display:grid;place-items:center;z-index:5}
.gk-zu svg{width:24px;height:24px;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.gk-kopf{position:absolute;left:0;right:0;top:calc(var(--o) + 34px);transition:opacity .5s;pointer-events:none;text-align:center}
.gk-kopf h1{display:inline-block;margin:0;padding:.22em .72em .3em .4em;font:400 min(16vw,15vh,150px)/1 "Mea Culpa",cursive;white-space:nowrap;color:transparent;background:linear-gradient(100deg,#b9812b 4%,#f6dc97 22%,#d9a648 38%,#fff3cf 52%,#cf9738 66%,#f3d48a 82%,#a8701f 98%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 2px 1px rgba(20,0,4,.55))}
/* Fingerabdruck: blasse Linien, darüber dieselben in Gold, die der Scan von unten freigibt */
.gk-scan{text-align:center;font-size:18px}
.gk button.gk-finger{position:relative;display:block;width:124px;height:158px;margin:0 auto 12px;padding:0;border:0;border-radius:62px;background:rgba(20,0,5,.5);box-shadow:inset 0 0 0 1.5px rgba(232,190,110,.45);touch-action:none;-webkit-touch-callout:none;overflow:hidden;--s:0}
.gk-finger svg{position:absolute;inset:14px 14px;width:96px;height:130px;fill:none;stroke:#e8be6e;stroke-width:2.6;stroke-linecap:round;opacity:.38;pointer-events:none}
.gk-finger svg+svg{stroke:#ffe9b0;opacity:1;clip-path:inset(calc((1 - var(--s))*100%) 0 0 0)}
.gk-finger i{position:absolute;left:0;right:0;top:0;height:3px;background:#fff3cf;box-shadow:0 0 18px 5px rgba(255,214,130,.75);transform:translateY(calc(144px - var(--s)*130px));opacity:0;transition:opacity .2s;pointer-events:none}
.gk-finger.an i{opacity:1}
.gk-finger.fertig{box-shadow:inset 0 0 0 3px #ffe9b0,0 0 34px rgba(255,205,110,.55)}
/* Lichtstreifen vom Abdruck hinauf zum Paket; Hinweise lösen sich nacheinander ab */
.gk-fuss:not(.aus){transition-delay:.38s}
.gk-funke{position:absolute;left:50%;top:-6px;width:10px;height:74px;margin-left:-5px;border-radius:5px;background:linear-gradient(#fff6d8,rgba(255,205,110,.75) 30%,rgba(255,190,90,0));filter:blur(2px);opacity:0;pointer-events:none}
.gk-scan.fertig .gk-funke{animation:gk-funke .62s cubic-bezier(.5,0,.75,.6) .08s}
@keyframes gk-funke{0%{opacity:0;transform:translateY(120px) scaleY(.4)}25%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translateY(-74px) scaleY(1.2)}}
/* Aufdecken nur über Verschiebungen: läuft auch dann weiter, wenn die Seite gerade rechnet */
.gk-kopf span{display:inline-block;overflow:hidden;transform:translateX(-101%);will-change:transform}
.gk-kopf h1{transform:translateX(101%);will-change:transform}
.gk-kopf.da span,.gk-kopf.da h1{transform:none;transition:transform 1.5s cubic-bezier(.45,.1,.3,1)}
@media(prefers-reduced-motion:reduce){.gk-kopf.da span,.gk-kopf.da h1{transition:none}}
.gk-herz{display:inline-block;width:.52em;height:.478em;margin-left:.24em;vertical-align:.02em;transform:rotate(9deg);overflow:visible}
.gk-fuss{position:absolute;left:var(--l);right:var(--l);bottom:var(--u);max-width:420px;margin:auto;transition:opacity .45s,transform .45s}
.gk [hidden]{display:none!important}
.gk .aus{opacity:0;pointer-events:none;transform:translateY(10px)}
.gk-code{bottom:calc(var(--u) + var(--tast,0px));text-align:center}
.gk-code label{display:block;margin-bottom:14px;font-size:18px}
.gk-code .gk-ziffern{position:relative;display:flex;justify-content:center;gap:12px}
.gk-ziffern i{width:58px;height:68px;border-radius:10px;background:rgba(20,0,5,.5);box-shadow:inset 0 0 0 1.5px rgba(232,190,110,.45);display:grid;place-items:center;font:650 32px/1 Archivo,sans-serif;font-style:normal;color:#f8e2ac;transition:box-shadow .2s}
.gk-ziffern:focus-within i.dran{box-shadow:inset 0 0 0 2.5px #f3d48a}
.gk .gk-ziffern input{position:absolute;inset:0;width:100%;height:100%;opacity:0;padding:0;font-size:22px}
.gk .gk-ziffern button{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%)}
.gk-code div{display:flex;gap:8px}
.gk-code input{flex:1;min-width:0;height:56px;padding:0 18px;border:0;border-radius:12px;background:#6f0813;font-size:22px;font-weight:650;-webkit-user-select:text;user-select:text;text-transform:uppercase}
.gk-code input::placeholder{color:#e2a9ab;text-transform:none;font-weight:500}
.gk button.gk-k{height:56px;padding:0 22px;border:0;border-radius:12px;background:#f6f1ea;color:#7b0a16;font-weight:700}
.gk button.gk-k:active{transform:scale(.97)}
.gk-code p{margin:10px 0 0;min-height:24px;font-weight:600}
.gk-code.nein div{animation:gk-nein .4s}
@keyframes gk-nein{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
.gk button.gk-zieh{display:block;width:100%;border:0;background:none;padding:18px 0;font-size:21px;font-weight:600;text-align:center;color:#f8e2ac}
.gk-da{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.gk-da p{flex:1 0 100%;margin:0 0 4px;text-align:center;font-size:19px;font-weight:650;color:#cfe9fa}
.gk-da button{flex:1}
.gk .gk-da button.gk-k{background:#58c7ff;color:#04111c}
.gk .gk-da button.gk-n{height:56px;border:0;border-radius:12px;background:#0d2a40;font-weight:650}
.gk-warte{padding:18px 0;font-size:19px;font-weight:650;text-align:center}
.gk-film{position:absolute;left:var(--l);right:var(--l);bottom:calc(var(--u) + 64px);max-width:640px;pointer-events:none;z-index:1}
.gk-film:before{content:"";position:absolute;z-index:-1;inset:-30px -100vw -140px;background:linear-gradient(rgba(4,17,28,0),rgba(4,17,28,.88) 45%)}
.gk-film strong{display:block;font-weight:850;line-height:.84;letter-spacing:-.02em;word-spacing:.1em;transform-origin:0 100%;white-space:nowrap}
.gk-film b{display:block;margin-top:14px;font-size:25px;line-height:1.1;font-weight:700;font-stretch:88%}
.gk-film b:empty,.gk-film span:empty{display:none}
.gk-film span{display:block;margin-top:6px;max-width:30ch;font-size:20px;line-height:1.32;color:#a9cde2;text-wrap:balance}
/* Überspringen: Finger lange halten, ein Ring füllt sich. Der Knopf ist nur für Tastatur und Vorlesehilfen da. */
.gk button.gk-weiter{position:absolute;z-index:2;left:var(--l);bottom:var(--u);height:44px;padding:0 12px;border:0;background:rgba(4,17,28,.7);color:#a9cde2;font-size:16px}
.gk button.gk-weiter:not(:focus-visible){width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
.gk-ring{position:absolute;z-index:2;left:0;top:0;width:132px;height:132px;margin:-66px 0 0 -66px;pointer-events:none;opacity:0;transform:rotate(-90deg)}
.gk-ring circle{fill:none;stroke:rgba(200,232,250,.22);stroke-width:5}.gk-ring circle+circle{stroke:#d9f0ff;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100}
.gk-blende{position:absolute;inset:0;background:#c9ecff;opacity:0;pointer-events:none}
.gk-pause{position:absolute;inset:0;z-index:4;display:grid;place-content:center;gap:18px;background:rgba(20,0,5,.86);text-align:center;font-size:21px;font-weight:600}.gk-pause p{margin:0}
.gk-notfall{position:absolute;inset:18% var(--l) auto;padding:26px;border-radius:14px;background:#eaf0f3;color:#062338}
.gk-notfall h2{margin:0 0 14px;font-size:44px;line-height:.9;font-weight:900;font-stretch:70%}
.gk-notfall p{margin:4px 0}
`;

// Linien eines Fingerabdrucks: Schlaufen um einen Kern, die nach unten auslaufen, mit kleinen Unterbrechungen
function abdruck() {
  const linien = []; let z = 11; const zufall = () => (z = z * 16807 % 2147483647) / 2147483647;
  for (let r = 3.4; r < 56; r += 5.6) { let teil = [], bis = 18 + zufall() * 70; const fertig = () => { if (teil.length > 3) linien.push(teil); teil = []; };
    for (let l = -90; l <= Math.PI * r + 90; l += 1.6) { // linker Schenkel hoch, Bogen, rechter Schenkel hinunter
      const w = klemm(l / r, 0, Math.PI), tief = l < 0 ? -l : Math.max(0, l - Math.PI * r); let x = 48 - Math.cos(w) * r * 0.9, y = 54 - Math.sin(w) * r * 1.08 + tief;
      x += tief * tief * 0.0042 * (1 - r / 90) + Math.sin(y * 0.09 + r * 0.2) * 1.1; bis -= 1.6; if (bis < 0) { fertig(); if (bis < -5) bis = 24 + zufall() * 80; continue; }
      if (((x - 48) / 46.5) ** 2 + ((y - 65) / 63.5) ** 2 < 1) teil.push(`${x.toFixed(1)} ${y.toFixed(1)}`); else fertig(); }
    fertig(); }
  return `<svg viewBox="0 0 96 130" aria-hidden="true"><path d="${linien.map(l => "M" + l.join("L")).join("")}"/></svg>`;
}

// Musik: eigene Stücke in medien/musik_*.mp3. Schleifen haben vorn und hinten je eine Sekunde Rand, damit der Übergang nicht knackt.
const STUECKE = { box: { von: 1, bis: 20.2, laut: 0.55 }, fahrt: { laut: 0.95 }, halle: { von: 1, bis: 27, laut: 0.9 }, schluss: { laut: 0.95 }, hinter: { laut: 0.9 } };
const holeMusik = () => Object.fromEntries(Object.keys(STUECKE).map(n => [n, fetch(new URL(`medien/musik_${n}.mp3${new URL(import.meta.url).search}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]));

// Geräusche entstehen im Browser, die Musik kommt aus den Dateien
function klang(dateien) {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* ältere Browser */ } // iPhone: auch bei Stummschalter hörbar
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  const c = new C(), aus = c.createGain(); aus.gain.value = 0.8; const grenze = c.createDynamicsCompressor(); grenze.threshold.value = -8; grenze.ratio.value = 12; grenze.knee.value = 6; grenze.attack.value = 0.003; grenze.release.value = 0.2; aus.connect(grenze).connect(c.destination);
  const stuecke = {}; let spielt = null;
  for (const [n, d] of Object.entries(dateien)) d.then(b => b && c.decodeAudioData(b.slice(0))).then(b => { if (b) stuecke[n] = b; }).catch(e => console.warn("Musik fehlt", n, e));
  const ruheGeben = weich => { if (!spielt) return; const { q, g } = spielt, t = c.currentTime; spielt = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, weich / 3); q.stop(t + weich * 2); };
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const huelle = (v, an, ab) => { const g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + an + ab); g.connect(aus); return g; };
  const ton = (f, bis, v, an, ab, art = "sine") => { const o = c.createOscillator(); o.type = art; o.frequency.setValueAtTime(f, c.currentTime); if (bis) o.frequency.exponentialRampToValueAtTime(bis, c.currentTime + an + ab); o.connect(huelle(v, an, ab)); o.start(); o.stop(c.currentTime + an + ab + 0.05); };
  const rausch = (f, v, an, ab) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = buf; s.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = 0.8; s.connect(b).connect(huelle(v, an, ab)); s.start(); s.stop(c.currentTime + an + ab + 0.05); };
  // Katzenstimme: Sägezahn durch zwei wandernde Formanten, der Mund geht auf und wieder zu
  const stimme = (kurve, dauer, v, triller) => { const t = c.currentTime, o = c.createOscillator(), z = c.createOscillator(), zg = c.createGain(), g = c.createGain(); o.type = "sawtooth"; kurve.forEach(([s, f], i) => i ? o.frequency.linearRampToValueAtTime(f, t + s) : o.frequency.setValueAtTime(f, t)); z.frequency.value = triller; zg.gain.value = 14; z.connect(zg).connect(o.frequency);
    [[700, 1250, 620, 5, 1], [2100, 2700, 1700, 7, 0.55]].forEach(([a, b, d, q, l]) => { const f = c.createBiquadFilter(), k = c.createGain(); f.type = "bandpass"; f.Q.value = q; k.gain.value = l; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + dauer * 0.4); f.frequency.linearRampToValueAtTime(d, t + dauer); o.connect(f).connect(k).connect(g); });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 2.4, t + dauer * 0.2); g.gain.setValueAtTime(v * 2.4, t + dauer * 0.55); g.gain.linearRampToValueAtTime(0.0001, t + dauer); g.connect(aus); [o, z].forEach(x => { x.start(t); x.stop(t + dauer + 0.05); }); };
  let flaeche = null;
  return {
    wach: () => c.resume(), pause: () => c.suspend(), stille: (weich = 1) => ruheGeben(weich),
    // Stück spielen und am Film halten: ab = Stelle in Sekunden (nur bei Stücken ohne Schleife), weich = Überblendung
    musik(n, ab, weich = 0.05) {
      const b = stuecke[n], s = STUECKE[n], t = c.currentTime; if (!b || c.state !== "running") return;
      if (spielt?.n === n && (s.bis || t - spielt.seit < 2 || Math.abs(t - spielt.null - ab) < 0.3)) return;
      if (!s.bis && ab >= b.duration - 0.1) return;
      if (spielt?.n === n) weich = 0.15; ruheGeben(Math.max(weich, 0.15)); if (flaeche) flaeche.g.gain.setTargetAtTime(0, t, 0.4);
      const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; if (s.bis) { q.loop = true; q.loopStart = s.von; q.loopEnd = s.bis; }
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(s.laut, t + weich); q.connect(g).connect(aus); q.start(t, s.bis ? s.von : ab); spielt = { n, q, g, null: t - ab, seit: t };
    },
    leiern: d => spielt && spielt.q.playbackRate.setTargetAtTime(0.45, c.currentTime, d / 2), // Spieluhr läuft aus
    laeuft: () => spielt && { n: spielt.n, stelle: c.currentTime - spielt.null },
    stoff: () => rausch(2600, 0.16, 0.08, 0.9),
    auf: () => { rausch(700, 0.2, 0.05, 0.5); [220, 330, 440, 660].forEach((f, i) => ton(f, 0, 0.07, 1.2 + i * 0.25, 3.2)); },
    zittern: () => { [0, 90, 170, 290, 370, 430, 520, 580, 650, 700].forEach((ms, i) => setTimeout(() => c.state === "running" && (rausch(900 + (i % 3) * 420, 0.05 + i * 0.012, 0.003, 0.06), ton(150 + (i % 2) * 40, 90, 0.05 + i * 0.01, 0.002, 0.05)), ms)); ton(70, 190, 0.1, 0.8, 0.4); },
    absprung: h => { rausch(1500, 0.1, 0.01, 0.16); ton(190 * h, 95, 0.09, 0.004, 0.09); },
    pfoten: () => [0, 55].forEach(ms => setTimeout(() => c.state === "running" && (ton(150, 70, 0.16, 0.003, 0.08), rausch(1100, 0.07, 0.003, 0.05)), ms)),
    gurr: h => stimme([[0, 420 * h], [0.1, 560 * h], [0.24, 690 * h]], 0.26, 0.07, 26),
    miau: h => stimme([[0, 560 * h], [0.14, 800 * h], [0.34, 760 * h], [0.62, 480 * h]], 0.64, 0.12, 6),
    tauchen: () => { rausch(480, 0.3, 1.3, 0.7); ton(60, 210, 0.16, 1.2, 0.6); },
    schlag: () => { ton(105, 34, 0.75, 0.01, 1.5); rausch(180, 0.22, 0.01, 0.5); },
    sturz: () => { ton(520, 90, 0.05, 0.2, 2.2, "sawtooth"); rausch(1500, 0.22, 0.5, 1.8); },
    donner: () => { rausch(90, 0.9, 0.03, 2.4); rausch(300, 0.25, 0.01, 0.7); },
    geist: () => { ton(900, 140, 0.12, 0.05, 1.1, "sawtooth"); rausch(1200, 0.4, 0.12, 0.8); },
    tuer: () => { ton(130, 40, 0.8, 0.005, 0.7); ton(420, 380, 0.12, 0.005, 1.6, "square"); rausch(900, 0.5, 0.005, 0.35); setTimeout(() => c.state === "running" && ton(210, 160, 0.1, 0.1, 0.9, "sawtooth"), 420); },
    scan: () => { ton(320, 760, 0.05, 0.5, 1); rausch(3200, 0.05, 0.3, 1.1); },
    erkannt: () => { ton(880, 0, 0.12, 0.01, 0.35); setTimeout(() => c.state === "running" && ton(1320, 0, 0.12, 0.01, 0.7), 130); },
    ausfall: () => { ton(120, 28, 0.8, 0.005, 1.4); rausch(1800, 0.35, 0.003, 0.25); ton(100, 40, 0.14, 0.01, 1.8, "sawtooth"); },
    klick: () => { rausch(3000, 0.4, 0.002, 0.04); ton(1500, 700, 0.12, 0.002, 0.04, "square"); },
    strom: () => { [0, 130, 300, 420].forEach(ms => setTimeout(() => c.state === "running" && (ton(100, 0, 0.12, 0.004, 0.12, "square"), rausch(4200, 0.16, 0.002, 0.07)), ms)); setTimeout(() => c.state === "running" && ton(105, 36, 0.5, 0.01, 0.9), 480); },
    laken: () => { rausch(2300, 0.3, 0.25, 0.9); rausch(700, 0.2, 0.4, 0.7); },
    flaecheAn() {
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 260; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(0.12, c.currentTime + 3); f.connect(g).connect(aus);
      const o = [55, 58.3, 82.4, 116.5].map(h => { const x = c.createOscillator(); x.type = "sawtooth"; x.frequency.value = h; x.connect(f); x.start(); return x; }); // enge Halbtöne: unbehaglich
      const w = c.createBufferSource(), wf = c.createBiquadFilter(), wg = c.createGain(); w.buffer = buf; w.loop = true; wf.type = "bandpass"; wf.Q.value = 0.6; wg.gain.value = 0; w.connect(wf).connect(wg).connect(aus); w.start(); flaeche = { g, o: [...o, w], wf, wg, takt: 0, herz: 0 };
    },
    fahrt(v, lift, stollen, dt) { // Fahrtwind, Kettenklacken, Herzschlag
      if (!flaeche) return; const k = klemm((v - 8) / 15), t = c.currentTime; flaeche.wg.gain.setTargetAtTime(v ? 0.05 + k * 0.34 : 0, t, 0.15); flaeche.wf.frequency.setTargetAtTime(260 + k * 900, t, 0.15);
      if (v && lift && (flaeche.takt += dt) > 0.21) { flaeche.takt = 0; rausch(2100, 0.2, 0.002, 0.05); ton(170, 90, 0.16, 0.002, 0.06, "square"); }
      if (stollen && (flaeche.herz += dt) > 0.72) { flaeche.herz = 0; ton(68, 38, 0.7, 0.01, 0.2); setTimeout(() => c.state === "running" && ton(60, 34, 0.5, 0.01, 0.22), 190); }
    },
    flaecheAus() { if (!flaeche) return; const { g, o, wg } = flaeche, t = c.currentTime; flaeche = null; [g, wg].forEach(x => { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(0, t, 0.5); }); o.forEach(x => x.stop(t + 2.5)); },
    ende: () => { c.close(); try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch { /* egal */ } },
  };
}

// Dateien schon holen, solange die Startseite offen ist; sie landen nur im Zwischenspeicher des Browsers
export async function vorladen() {
  if (navigator.connection?.saveData) return; const f = new URL(import.meta.url).search, liste = [...await dateien(), ...Object.keys(STUECKE).map(n => `medien/musik_${n}.mp3`), "medien/paket_schatten.webp", "medien/katze.bin", "medien/alma.bin", "archivo.woff2", "mea-culpa.woff2"].map(n => n.endsWith("woff2") ? n : n + f);
  await Promise.all([0, 1, 2].map(async () => { while (liste.length) { const n = liste.shift(); try { await (await fetch(new URL(n, import.meta.url), { priority: "low" })).arrayBuffer(); } catch { return; } } }));
}

const STURZ = 2.1; // Dauer des Sturzes ins Paket; die Fahrt läuft dabei schon

export function openGeschenk({ name = "", onClose = () => {}, manuell = false, flug = null, weiterMit = null, onInhalt = () => {} } = {}) {
  const stellen = GESCHENK_DATEN.stellen || 0, css = document.createElement("style"); css.textContent = CSS;
  const el = document.createElement("div"); el.className = flug ? "gk kommt" : "gk"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Geschenk");
  el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="gk-blende"></div>
    <div class="gk-kopf"><span><h1></h1></span></div>
    <form class="gk-fuss gk-code"><label for="gk-feld">${stellen ? "Gib deinen Code ein" : "Mit deinem Code geht das Geschenk auf."}</label>
      <div${stellen ? ' class="gk-ziffern"' : ""}>${"<i></i>".repeat(stellen)}<input id="gk-feld" ${stellen ? `inputmode="numeric" maxlength="${stellen + 3}"` : ""} autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Code"><button class="gk-k">Aufschließen</button></div><p role="status"></p></form>
    <div class="gk-fuss gk-warte aus" role="status">Dein Geschenk wird vorbereitet …</div>
    <div class="gk-fuss gk-scan aus" data-teil="finger"><button class="gk-finger" type="button" aria-label="Finger auflegen">${abdruck().repeat(2)}<i></i></button><div class="gk-funke"></div><span role="status">Leg deinen Finger auf</span></div>
    <div class="gk-fuss aus" data-teil="zieh"><button class="gk-zieh" type="button">Zieh an der Schleife</button></div>
    <div class="gk-fuss aus" data-teil="suche"><button class="gk-zieh" type="button">Leuchte mit dem Finger</button></div>
    <div class="gk-fuss aus" data-teil="decke"><button class="gk-zieh" type="button">Zieh die Decke weg</button></div>
    <div class="gk-fuss gk-da aus" data-teil="da"><p></p><button class="gk-k" type="button">Trailer noch mal</button><button class="gk-n" type="button">Schließen</button></div>
    <div class="gk-film" hidden><strong></strong><b></b><span></span></div><button class="gk-weiter" type="button" hidden>Überspringen</button><svg class="gk-ring" viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="60"/><circle cx="66" cy="66" r="60" pathLength="100"/></svg>
    <button class="gk-zu" type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
  document.head.append(css); document.body.append(el);
  const $ = s => el.querySelector(s), form = $("form"), feld = $("input"), zieh = $("[data-teil=zieh]"), da = $("[data-teil=da]"), decke = $("[data-teil=decke]"), scan = $("[data-teil=finger]"), abdruckFeld = $(".gk-finger"), suche = $("[data-teil=suche]"), film = $(".gk-film"), warte = $(".gk-warte"), weiter = $(".gk-weiter"), ring = $(".gk-ring"), blende = $(".gk-blende");
  $("h1").textContent = name ? `Für ${name}` : "Für dich";
  $("h1").insertAdjacentHTML("beforeend", `<svg class="gk-herz" viewBox="0 0 100 92" aria-hidden="true"><defs><radialGradient id="gk-h1" cx=".3" cy=".22" r=".95"><stop offset="0" stop-color="#ff5a62"/><stop offset=".45" stop-color="#d3142c"/><stop offset="1" stop-color="#6d0214"/></radialGradient><linearGradient id="gk-h2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset=".4" stop-color="#d9a648"/><stop offset=".65" stop-color="#f6dc97"/><stop offset="1" stop-color="#a8701f"/></linearGradient></defs><path d="M47 86C30 68 6 54 6 29C6 13 18 5 29 6C40 7 47 15 49 25C53 13 63 4 76 5C88 6 95 16 94 29C92 54 64 66 47 86Z" fill="url(#gk-h1)" stroke="url(#gk-h2)" stroke-width="5" stroke-linejoin="round"/><path d="M17 31C17 22 22 16 29 15" fill="none" stroke="#ffd9d2" stroke-width="4.5" stroke-linecap="round" opacity=".75"/></svg>`);

  // Kästchen für die Ziffern; nach der letzten wird sofort geprüft
  const kaesten = [...el.querySelectorAll(".gk-ziffern i")], ziffern = () => { if (!stellen) return; const v = feld.value.replace(/\D/g, "").slice(0, stellen); if (feld.value !== v) feld.value = v; kaesten.forEach((k, i) => { k.textContent = v[i] || ""; k.classList.toggle("dran", i === Math.min(v.length, stellen - 1)); }); return v.length === stellen; };
  ziffern(); feld.addEventListener("input", () => { form.querySelector("p").textContent = ""; if (ziffern()) form.requestSubmit(); });
  const tastatur = () => { const v = window.visualViewport; el.style.setProperty("--tast", `${v ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0}px`); }; window.visualViewport?.addEventListener("resize", tastatur); window.visualViewport?.addEventListener("scroll", tastatur); // Eingabe bleibt über der Handytastatur

  const ruhe = matchMedia("(prefers-reduced-motion: reduce)").matches, musik = holeMusik(), STURZ_AB = 2.75 + (ruhe ? 0 : KATZENZEIT); // Sekunden nach dem Lösen; vorher springen die Katzen hinein
  let S = null, ton = null, inhalt = null, phase = "zu", zeit = 0, u = 0, auf = -1, plan = null, griff = null, zug = [0, 0], los = false, filmT = -1, vonVorn = true, goldT = -1, sprung = 9, haelt = false, zuletzt = -1, dtZuletzt = 0, raf = 0, vorher = 0, weg = false;
  const kipp = [0, 0], kippZiel = [0, 0], gemacht = {};
  const einmal = (k, fn) => { if (!gemacht[k]) { gemacht[k] = 1; fn(); } };
  try { S = baueSzene($("canvas")); } catch (e) { console.warn("3D nicht verfügbar", e); }
  const messen = () => S?.groesse(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio || 1, 2));
  messen(); addEventListener("resize", messen);

  // Schriftzug erst schreiben, wenn das erste 3D-Bild steht; die schwere Vorbereitung wartet, bis er fertig ist
  const pause = ms => new Promise(f => setTimeout(f, ms)), bild = () => Promise.race([new Promise(f => requestAnimationFrame(f)), pause(300)]);
  const geschrieben = (async () => { await Promise.race([document.fonts.load('80px "Mea Culpa"', "Für"), pause(1500)]).catch(() => {}); for (let k = 0; k < 3; k++) await bild(); if (flug) { await flug.da; el.classList.add("da"); await pause(ruhe ? 200 : 420); if (!weg) { flug.weg(); el.classList.remove("kommt", "da"); } } $(".gk-kopf").classList.add("da"); if (!ruhe) await pause(1600); })();

  let prueft = false;
  form.addEventListener("submit", async e => {
    e.preventDefault(); if (!(weiterMit || normCode(feld.value)) || phase !== "zu" || prueft) return; prueft = true;
    const p = form.querySelector("p"); ton = ton || klang(musik); ton?.wach();
    try { inhalt = weiterMit || await entschluesseln(feld.value); }
    catch { p.textContent = "Der Code passt nicht. Schau noch mal genau hin."; form.classList.remove("nein"); void form.offsetWidth; form.classList.add("nein"); feld.value = ""; ziffern(); feld.focus(); prueft = false; return; }
    feld.blur(); form.classList.add("aus"); form.inert = true;
    onInhalt(inhalt);
    const [j, m, t] = inhalt.g.datum.split("-").map(Number), h = new Date(), tage = Math.round((new Date(j, m - 1, t) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5);
    da.querySelector("p").textContent = tage > 1 ? `Noch ${tage} Tage` : tage === 1 ? "Morgen ist es so weit" : tage === 0 ? "Heute ist es so weit" : "";
    if (!S) return notfall();
    try { await Promise.all(["900 80px Archivo", "700 40px Archivo"].map(f => document.fonts.load(f))); } catch { /* Ersatzschrift */ }
    p.textContent = ""; warte.classList.remove("aus"); await geschrieben; if (weg) return; const f = await S.vorbereiten().catch(() => null); if (weg || !f) return; await S.ticketBild(inhalt.g); if (weg) return; plan = f; warte.classList.add("aus");
    phase = "finger"; scan.classList.remove("aus");
  });
  function notfall() {
    const k = document.createElement("div"); k.className = "gk-notfall"; const g = inhalt.g;
    const h = document.createElement("h2"); h.textContent = g.titel; k.append(h, ...[g.person, g.datumLang, g.ort, g.uhrzeit, g.hinweis].map(t => { const p = document.createElement("p"); p.textContent = t; return p; })); el.append(k); phase = "ticket";
  }

  // Finger auflegen und halten; beim Loslassen läuft der Scan zurück. Tastatur und Bedienungshilfen lösen ihn mit einem Klick aus.
  let gescannt = 0, liegt = false, vonSelbst = false, suchzeit = 0, leuchtet = false;
  const auflegen = () => { if (phase !== "finger" || liegt || gescannt >= 1) return; liegt = true; abdruckFeld.classList.add("an"); scan.querySelector("span").textContent = "Halten …"; ton?.scan(); };
  const abheben = () => { if (!liegt || vonSelbst || gescannt >= 1) return; liegt = false; abdruckFeld.classList.remove("an"); scan.querySelector("span").textContent = "Leg deinen Finger auf und halte ihn"; };
  abdruckFeld.addEventListener("pointerdown", e => { e.preventDefault(); abdruckFeld.setPointerCapture(e.pointerId); auflegen(); });
  ["pointerup", "pointercancel"].forEach(n => abdruckFeld.addEventListener(n, abheben)); abdruckFeld.addEventListener("contextmenu", e => e.preventDefault());
  abdruckFeld.addEventListener("click", e => { if (e.detail === 0) { vonSelbst = true; auflegen(); } });
  function scannen(dt) {
    if (gescannt < 1) { gescannt = klemm(gescannt + (liegt ? dt / 1.5 : -dt * 1.4)); abdruckFeld.style.setProperty("--s", gescannt.toFixed(3)); if (gescannt < 1) return; abdruckFeld.classList.remove("an"); abdruckFeld.classList.add("fertig"); scan.classList.add("fertig"); scan.querySelector("span").textContent = "Abdruck erkannt"; ton?.erkannt(); return; }
    if ((gescannt += dt) > 1.9) { phase = "offen"; scan.classList.add("aus"); scan.inert = true; zieh.classList.remove("aus"); }
  }
  suche.querySelector("button").addEventListener("click", () => phase === "suche" && suchzeit > 14 && plan.halle.finde()); // Notausgang, falls der Tisch nicht gefunden wird

  const loesen = () => { if (phase !== "offen") return; los = true; griff = null; zieh.classList.add("aus"); ton?.stoff(); };
  zieh.querySelector("button").addEventListener("click", loesen);
  el.addEventListener("pointerdown", e => {
    if (phase === "suche" && !(suchzeit > 14 && e.target.closest("button")) && !e.target.closest(".gk-zu")) { leuchtet = true; el.setPointerCapture(e.pointerId); return plan.halle.leuchte(...S.imBild(e.clientX, e.clientY)); }
    if (e.target.closest("button,form")) return;
    if (phase === "film") { halten = [e.clientX, e.clientY]; gehalten = 0; ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`; el.setPointerCapture(e.pointerId); return; }
    if (phase === "decke" && plan.halle.greif(...S.imBild(e.clientX, e.clientY))) { haelt = true; el.setPointerCapture(e.pointerId); ton?.stoff(); }
    else if (phase === "offen" && !los && S.trifftSchleife(e.clientX, e.clientY)) { griff = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); ton?.stoff(); }
    else if (phase === "zu" && S?.trifftSchleife(e.clientX, e.clientY)) feld.focus();
  });
  el.addEventListener("pointermove", e => {
    if (phase === "suche" && (leuchtet || e.pointerType === "mouse")) return plan.halle.leuchte(...S.imBild(e.clientX, e.clientY));
    if (halten && Math.hypot(e.clientX - halten[0], e.clientY - halten[1]) > 36) halten = null; // wer wischt, schaut sich um
    if (haelt) return plan.halle.ziehe(...S.imBild(e.clientX, e.clientY));
    if (griff) { const m = S.meterProPixel(); zug = [(e.clientX - griff[0]) * m, -(e.clientY - griff[1]) * m]; return; }
    if (e.pointerType === "mouse" || e.buttons) { kippZiel[0] = klemm(e.clientX / el.clientWidth * 2 - 1, -1, 1); kippZiel[1] = klemm(e.clientY / el.clientHeight * 2 - 1, -1, 1); }
  });
  const ende = () => { halten = null; if (leuchtet) { leuchtet = false; plan.halle.leuchte(null); } if (haelt) { haelt = false; plan.halle.lassLos(); } if (!griff) return; griff = null; if (u > 0.45) loesen(); };
  el.addEventListener("pointerup", ende); el.addEventListener("pointercancel", ende);

  decke.querySelector("button").addEventListener("click", () => phase === "decke" && plan.halle.loesen());

  // ---------- Trailer ----------
  const starten = (ab = 0) => { ["stille", "sturz", "geist", "tuer", "dunkel", "klick", "strom", "halle", "tisch", "gezogen", "loesung", "schluss", "da", "gurrt", ...plan.blitze.map((_, k) => "donner" + k)].forEach(k => { gemacht[k] = 0; }); plan.halle.neu(); filmT = ab; vonVorn = !ab; suchzeit = 0; suche.querySelector("button").textContent = "Leuchte mit dem Finger"; zuletzt = -1; phase = "film"; da.hidden = true; da.classList.add("aus"); film.hidden = weiter.hidden = false; ton?.flaecheAn(); };
  const vorspulen = () => { if (phase !== "film" || filmT >= plan.tuer) return; filmT = plan.tuer + 1.2; sprung = 0; halten = null; }; // direkt ins Leichenschauhaus
  // Während der Fahrt lange gedrückt halten überspringt sie; ein kurzes Tippen oder Wischen tut nichts
  let halten = null, gehalten = 0; const HALTEZEIT = 1.3;
  function haltSchritt(dt) {
    if (halten && phase === "film" && filmT < plan.tuer) { gehalten += dt; if (gehalten >= HALTEZEIT) vorspulen(); } else { halten = null; gehalten = Math.max(0, gehalten - dt * 5); }
    const k = klemm((gehalten - 0.2) / (HALTEZEIT - 0.2)); ring.style.opacity = klemm(k * 8); ring.lastChild.style.strokeDashoffset = 100 - k * 100;
  }
  function filmSchritt() {
    haltSchritt(dtZuletzt);
    const liste = inhalt.t, ab = [vonVorn ? 0.9 : STURZ + 0.4, ...plan.starts.map(x => x + 0.5)], H = plan.halle, drin = filmT >= plan.tuer; sprung += dtZuletzt;
    let i = 0; while (i < 4 && filmT >= plan.starts[i]) i++;
    const s = liste[i], t = filmT - ab[i], rest = i < 4 ? plan.starts[i] - filmT : plan.tuer - filmT - 0.4;
    const st = film.querySelector("strong"), b = film.querySelector("b"), sp = film.querySelector("span");
    if (zuletzt !== i) { zuletzt = i; st.textContent = s.gross; b.textContent = s.zeile || ""; sp.textContent = s.satz || ""; gemacht.schlag = 0; }
    if (t > 0 && !drin) einmal("schlag", () => ton?.schlag());
    const rein = 1 - Math.pow(1 - klemm(t / 0.6), 4), raus = klemm(Math.min(rest, 5.5 - t) / 0.35);
    film.style.opacity = rein * raus; st.style.fontStretch = `${misch(125, 68, rein)}%`; st.style.fontSize = `min(${s.lang ? 16.5 : 31}vw,${s.lang ? 110 : 180}px)`; st.style.color = s.rot ? "#ff4557" : "#f2f8fc";
    b.style.opacity = klemm((t - 0.15) / 0.4); sp.style.opacity = klemm((t - 0.3) / 0.4);
    if (!H.geloest) drin ? ton?.musik("halle", 0, 2.5) : ton?.musik("fahrt", filmT); else { // Decke weg: Stille, Schritte von hinten, dann die Auflösung
      const X = H.UEBERGABE, nach = H.los - X.dauer; if (X.dauer) einmal("stille", () => ton?.stille(0.5)); if (nach >= 0 && nach < 4) ton?.musik("schluss", nach); else if (H.los >= X.schritte && nach < 0) ton?.musik("hinter", H.los - X.schritte); }
    ton?.fahrt(plan.tempo(filmT), filmT < plan.lift, filmT > plan.starts[3] + 1.5 && !H.geloest, dtZuletzt);
    if (filmT > plan.sturz - 0.4) einmal("sturz", () => ton?.sturz());
    plan.blitze.forEach((x, k) => { if (filmT > x + 0.25 && filmT < x + 1) einmal("donner" + k, () => ton?.donner()); });
    if (filmT > plan.geist - 0.25) einmal("geist", () => !drin && ton?.geist());
    if (drin) { einmal("tuer", () => ton?.tuer()); film.hidden = weiter.hidden = true; const dr = filmT - plan.tuer; if (dr > H.AUSFALL) einmal("dunkel", () => ton?.ausfall()); if (dr > H.FAHRZEIT - 0.1) einmal("klick", () => ton?.klick());
      if (filmT > plan.DAUER) einmal("halle", () => { phase = "suche"; suche.classList.remove("aus"); });
      if (phase === "suche" && (suchzeit += dtZuletzt) > 14 && H.fund < 0) suche.querySelector("button").textContent = "Licht einschalten";
      if (H.fund >= 0) einmal("strom", () => { suche.classList.add("aus"); H.leuchte(null); leuchtet = false; phase = "licht"; ton?.strom(); });
      if (H.fund > 1.2) einmal("tisch", () => { phase = "decke"; decke.classList.remove("aus"); }); }
    if (H.geloest) { einmal("gezogen", () => { haelt = false; decke.classList.add("aus"); phase = "gezogen"; ton?.laken(); }); if (H.UEBERGABE.dauer && H.los > H.UEBERGABE.dauer + 0.35) einmal("gurrt", () => ton?.gurr(1)); if (H.tk > 0.5) einmal("loesung", () => ton?.laeuft()?.n !== "schluss" && ton?.auf()); if (H.tk > 2) einmal("schluss", () => ton?.schlag()); if (H.tk > 3.1) einmal("da", () => { phase = "ticket"; da.hidden = false; void da.offsetWidth; da.classList.remove("aus"); ton?.flaecheAus(); }); }
    blende.style.opacity = Math.max(vonVorn ? 1 - weich(filmT / 1.1) : 0, 1 - weich(sprung / 0.7)); S.fahrtZeigen(filmT, ruhe, kipp);
  }

  function schritt(dt) {
    dtZuletzt = dt;
    zeit += dt;
    for (let k = 0; k < 2; k++) kipp[k] += (kippZiel[k] - kipp[k]) * Math.min(1, dt * 5);
    if (!S) return;
    if (filmT >= 0) { filmT += dt; return filmSchritt(); }
    if (phase === "finger" || phase === "offen") ton?.musik("box", 0, 1.5);
    if (phase === "finger") scannen(dt);
    if (los) u = Math.min(1, u + dt * (0.7 + u * 1.5)); // gibt erst zäh nach, dann rasch
    else if (griff) { u += (klemm(Math.hypot(...zug) / 2.1) - u) * Math.min(1, dt * 16); if (u > 0.93) loesen(); }
    else { u += (0 - u) * Math.min(1, dt * 7); zug = zug.map(v => v * Math.max(0, 1 - dt * 7)); }
    if (los && u >= 1 && auf < 0) { auf = 0; phase = "auf"; $(".gk-kopf").classList.add("aus"); }
    let tauch = 0, sturz = 0;
    if (gescannt >= 1 && !los) goldT = Math.max(0, goldT) + dt;
    const welle = goldT < 0 || los ? -1 : goldT < 3.6 ? goldT - 0.45 : (goldT - 3.6) % 3.4;
    if (auf >= 0) { auf += dt; if (auf > 0.35) einmal("zittern", () => ton?.zittern()); if (auf > 1.1) einmal("auf", () => ton?.auf()); if (auf > 2.95) einmal("deckel", () => ton?.pfoten()); if (!ruhe) KATZENTON.forEach(([s, n, h], i) => auf > s && einmal("katze" + i, () => ton?.[n](h)));
      // Deckel offen, Licht an: Sturz ins Paket, darin läuft die Fahrt schon; die Spieluhr leiert aus, während deren Musik aufzieht
      if (auf > STURZ_AB) einmal("tauchen", () => { ton?.tauchen(); ton?.leiern(1.6); });
      if (ruhe) blende.style.opacity = weich((auf - 3.65) / 0.3); else if (auf > STURZ_AB) { sturz = klemm((auf - STURZ_AB) / STURZ); tauch = Math.pow(sturz, 1.7); if (auf > STURZ_AB + 0.35) ton?.musik("fahrt", auf - STURZ_AB, 1.6); }
      if (auf > STURZ_AB + (ruhe ? 1.25 : STURZ)) return starten(ruhe ? 0 : auf - STURZ_AB); }
    S.paketBild({ u, zug, auf, tauch, sturz, fahrtT: auf - STURZ_AB, gold: welle * 2.4, goldKraft: welle < 0 || ruhe ? 0 : goldT < 3.6 ? 1.15 : 0.45, kipp, zeit, ruhe });
  }
  let takt = 0; // Bildabstand ohne Last, Vergleichswert für die Fahrt
  const lauf = t => { if (weg) return; if (filmT >= 0) plan.halle.geloest || plan.wache(t - vorher, takt || undefined); else if ((phase === "offen" || phase === "finger") && t - vorher < 60) takt += ((t - vorher) - takt) * (takt ? 0.1 : 1); schritt(Math.min(0.05, (t - vorher) / 1000)); vorher = t; raf = requestAnimationFrame(lauf); };
  if (manuell) schritt(0); else { vorher = performance.now(); raf = requestAnimationFrame(lauf); }

  if (weiterMit) form.requestSubmit(); // nach einer Unterbrechung ist der Code schon geprüft
  geschrieben.then(() => weg || S?.vorbereiten().catch(() => {}));
  // Bildschirm bleibt an: Fahrt und Übergabe laufen lange ohne Berührung, das iPhone würde sonst nach 30 Sekunden abdunkeln
  let wachSperre = null; const wachhalten = async () => { try { if (weg || document.hidden || wachSperre || !navigator.wakeLock) return; const w = await navigator.wakeLock.request("screen"); if (weg) return w.release(); wachSperre = w; w.addEventListener("release", () => { wachSperre = null; }); } catch { /* Stromsparmodus oder altes Gerät */ } };
  wachhalten(); el.addEventListener("pointerup", () => { wachhalten(); ton?.wach(); }); // ein Anruf hält auch den Ton an, die nächste Berührung holt ihn zurück
  // Das iPhone kann der 3D-Szene im Hintergrund den Speicher wegnehmen; dann bleibt das Bild schwarz. Neu aufbauen, ohne nochmal nach dem Code zu fragen.
  $("canvas").addEventListener("webglcontextlost", e => {
    if (weg) return; e.preventDefault(); cancelAnimationFrame(raf); ton?.pause(); const k = document.createElement("div"); k.className = "gk-pause"; k.innerHTML = `<p>Kurz unterbrochen</p><button class="gk-k" type="button">Weitermachen</button>`; el.append(k);
    k.querySelector("button").addEventListener("click", () => { const mit = inhalt; onClose = (alt => { let neu = false; return () => { if (!neu) { neu = true; openGeschenk({ name, onClose: alt, weiterMit: mit }); } }; })(onClose); zu(); });
  });
  const zu = () => { if (weg) return; weg = true; wachSperre?.release().catch(() => {}); cancelAnimationFrame(raf); removeEventListener("resize", messen); removeEventListener("keydown", taste); window.visualViewport?.removeEventListener("resize", tastatur); window.visualViewport?.removeEventListener("scroll", tastatur); document.removeEventListener("visibilitychange", sicht); ton?.flaecheAus(); ton?.ende(); S?.weg(); el.remove(); css.remove(); onClose(); };
  const sicht = () => { if (document.hidden) ton?.pause(); else { ton?.wach(); wachhalten(); } }; document.addEventListener("visibilitychange", sicht);
  const taste = e => { if (e.key === "Escape") phase === "film" ? vorspulen() : zu(); };
  el.addEventListener("contextmenu", e => e.target === feld || e.preventDefault()); // kein Menü beim langen Halten
  addEventListener("keydown", taste);
  $(".gk-zu").addEventListener("click", zu); $(".gk-n").addEventListener("click", zu); da.querySelector(".gk-k").addEventListener("click", () => S && starten()); weiter.addEventListener("click", vorspulen);
  return { zu, schritt, film: () => filmT, klang: () => ton?.laeuft(), plan: () => plan && { dauer: plan.DAUER, starts: plan.starts, lift: plan.lift, sturz: plan.sturz, tuer: plan.tuer, geist: plan.geist } };
}
