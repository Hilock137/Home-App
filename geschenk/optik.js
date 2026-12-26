// Filmlook für die Fahrt: Lichtschein, Unschärfe zum Rand hin, Farbsaum, Korn und dunkle Ecken.
import * as THREE from "./three.module.min.js";
import { UnrealBloomPass } from "./three.bloom.min.js";

export function baueOptik() {
  const ziel = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), schein = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.55, 0.9);
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { bild: { value: ziel.texture }, tempo: { value: 0 }, zeit: { value: 0 }, mitte: { value: new THREE.Vector2(0.5, 0.56) } },
    vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D bild;uniform float tempo,zeit;uniform vec2 mitte;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=q-mitte;float r=dot(d,d),z=h(gl_FragCoord.xy+fract(zeit)*61.);vec3 c=vec3(0.);float w=tempo*smoothstep(.03,.42,r)*.17;
      if(tempo<.001)c=8.*vec3(texture2D(bild,q+d*r*.010).r,texture2D(bild,q).g,texture2D(bild,q-d*r*.010).b); // steht die Kamera, genügt eine Probe
      else for(int i=0;i<8;i++){float k=(float(i)+z)/8.;vec2 p=q-d*w*k;c+=vec3(texture2D(bild,p+d*r*.010).r,texture2D(bild,p).g,texture2D(bild,p-d*r*.010).b);}
      c=max(c/8.,vec3(0.));
      float ruhig=1.-smoothstep(0.,.25,tempo);if(ruhig>0.){vec2 e=1./vec2(textureSize(bild,0));float m=max(texture2D(bild,q).g,0.),n=.25*(max(texture2D(bild,q+vec2(e.x,0.)).g,0.)+max(texture2D(bild,q-vec2(e.x,0.)).g,0.)+max(texture2D(bild,q+vec2(0.,e.y)).g,0.)+max(texture2D(bild,q-vec2(0.,e.y)).g,0.));
      c*=clamp(1.+ruhig*.6*(m-n)/(max(m,n)+.02),.7,1.35);} // steht das Bild, Kanten nachschärfen (auf dem Handy wird es kleiner gerechnet)
      float l=dot(c,vec3(.2,.7,.1));c=mix(c,c*vec3(.86,1.02,1.12),1.-smoothstep(.0,.35,l));c*=1.-smoothstep(.12,.62,r)*.62;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h(gl_FragCoord.xy*1.13+fract(zeit*7.)*97.)-.5)*.045;}` });
  const szene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), flaeche = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); flaeche.frustumCulled = false; szene.add(flaeche);
  let gb = 0, gh = 0; const handy = matchMedia("(pointer: coarse)").matches, punkt = new Uint16Array(4);
  return {
    // probe: Bild nur rechnen, nicht zeigen (Vorbereitung); stoppe: wartet, bis die Grafikkarte wirklich fertig ist
    probe: false, stoppe: renderer => renderer.readRenderTargetPixels(ziel, 0, 0, 1, 1, punkt),
    // Shader so übersetzen, wie sie später gebraucht werden (gleiches Ziel wie bei der Fahrt)
    uebersetze(renderer, sz, kamera) { renderer.setRenderTarget(ziel); const p = renderer.compileAsync(sz, kamera); renderer.setRenderTarget(null); renderer.compile(szene, cam); return p; },
    zeichne(renderer, sz, kamera, { tempo, zeit, stufe }) {
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar([1, 0.8, 0.66, 0.5][stufe]); if (handy) s.multiplyScalar(Math.min(1, Math.sqrt(1e6 / (s.x * s.y)))); s.floor(); // auf dem Handy höchstens 1 Million Bildpunkte
      if (s.x !== gb || s.y !== gh) { gb = s.x; gh = s.y; ziel.setSize(gb, gh); schein.setSize(gb, gh); }
      renderer.setRenderTarget(ziel); renderer.render(sz, kamera); if (stufe < 3) schein.render(renderer, null, ziel, 0, false); if (this.probe) return renderer.setRenderTarget(null);
      mat.uniforms.tempo.value = tempo; mat.uniforms.zeit.value = zeit; renderer.setRenderTarget(null); renderer.render(szene, cam);
    },
    weg() { ziel.dispose(); schein.dispose(); mat.dispose(); flaeche.geometry.dispose(); },
  };
}
