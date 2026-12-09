// Wspólny obraz teledysku Fix That: kontur tuszem (InkShader), stary film (FilmShader) i cały łańcuch postprocessingu.
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * Zestawy wyglądu łańcucha obrazu (⚙ → Obraz – <scena>: „wygląd” wstawia zestaw, suwaki go poprawiają; zapis
 * w dane/ustawienia.json). kontur [px], poświata (bloom), ziarno, migotanie / rysy, winieta, czb – czerń i biel,
 * podbarwianie – mocne kolory zostają w cz.-b. (uKeep), drganie klatki w okienku projektora (uWeave).
 */
export const WYGLADY = {
  klub: { label: 'klub (kolor)', kontur: 1.6, poswiata: 0.55, ziarno: 0, migotanie: 3, winieta: 1, czb: 0, podbarwianie: 0, drganie: 0 },
  niemy: { label: 'niemy film (cz.-b.)', kontur: 1.8, poswiata: 0.6, ziarno: 0, migotanie: 1.6, winieta: 0.8, czb: 1, podbarwianie: 1, drganie: 1 },
  noir: { label: 'noir (cz.-b., gruby tusz)', kontur: 2.1, poswiata: 0.4, ziarno: 0, migotanie: 1.4, winieta: 0.8, czb: 1, podbarwianie: 1, drganie: 1 },
};
/** pola zestawu (bez nazwy) */
export const lookValues = (key) => {
  const { label: _, ...v } = WYGLADY[key];
  return v;
};
/** wygląd w łańcuch obrazu */
export function setLook(pipe, w) {
  pipe.ink.uniforms.uThick.value = w.kontur;
  pipe.bloom.strength = w.poswiata;
  const u = pipe.film.uniforms;
  u.uGrain.value = w.ziarno;
  u.uFlicker.value = w.migotanie;
  u.uVig.value = w.winieta;
  u.uBW.value = w.czb;
  u.uKeep.value = w.podbarwianie;
  u.uWeave.value = w.drganie;
}

export const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 1 },
    uFlicker: { value: 1 },
    uVig: { value: 1 },
    uRes: { value: [1920, 1080] },
    uBW: { value: 0 }, // 1 = czarno-biały niemy film (kontrastowy)
    uKeep: { value: 0 }, // 1 = mocno nasycone kolory zostają (ręczne podbarwianie: żółty płomień, czerwony napis)
    uIris: { value: 9 }, // promień przesłony (iris) w wysokościach kadru; 0 = zamknięta
    uIrisC: { value: [0.5, 0.5] }, // środek przesłony
    uWeave: { value: 0 }, // drganie klatki w okienku projektora
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uFlicker, uVig, uBW, uKeep, uIris, uWeave;
    uniform vec2 uRes, uIrisC;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      float fr = floor(uTime * 24.0);                       // ziarno i migotanie w rytmie 24 kl/s
      vec2 wv = (vec2(hash(vec2(fr, 1.7)), hash(vec2(fr, 8.3))) - 0.5) * uWeave * vec2(0.0015, 0.004);
      vec3 c = texture2D(tDiffuse, vUv + wv).rgb;
      if (uBW > 0.0) {
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        l = smoothstep(0.03, 0.92, l);
        float mx = max(c.r, max(c.g, c.b));
        float sat = (mx - min(c.r, min(c.g, c.b))) / max(mx, 1e-4);
        float keep = uKeep * smoothstep(0.5, 0.75, sat) * smoothstep(0.12, 0.3, mx); // mocny i dość jasny kolor
        c = mix(c, vec3(l) * vec3(1.0, 0.985, 0.95), uBW * (1.0 - keep));
      }
      c *= 1.0 + uFlicker * (hash(vec2(fr, 3.1)) - 0.5) * 0.09;
      float n = hash(floor(vUv * uRes / 1.5) + fr * vec2(17.0, 31.0)) - 0.5;
      c += n * uGrain * 0.09 * (0.4 + 0.6 * (1.0 - dot(c, vec3(0.33))));
      // rysa na taśmie co jakiś czas
      float sx = hash(vec2(fr, 9.0));
      if (hash(vec2(fr, 5.0)) > 0.86) c *= 1.0 - uFlicker * 0.35 * exp(-abs(vUv.x - sx) * uRes.x * 0.7);
      vec2 q = vUv - 0.5;
      q.x *= uRes.x / uRes.y;
      c *= mix(1.0, smoothstep(1.05, 0.25, length(q)), uVig);
      vec2 qi = vUv - uIrisC;
      qi.x *= uRes.x / uRes.y;
      c *= smoothstep(uIris, uIris - 0.012, length(qi));
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};

// Kontur tuszem: krawędzie z różnic normalnych i głębi (osobny przebieg z MeshNormalMaterial), stała grubość w pikselach.
export const InkShader = {
  uniforms: {
    tDiffuse: { value: null },
    tNormal: { value: null },
    tDepth: { value: null },
    uRes: { value: [1920, 1080] },
    uNear: { value: 0.1 },
    uFar: { value: 1000 },
    uThick: { value: 1.6 },
    uStrength: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, tNormal, tDepth;
    uniform vec2 uRes;
    uniform float uNear, uFar, uThick, uStrength;
    varying vec2 vUv;
    float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    float edge(vec2 o, vec3 n0, float d0) {
      vec2 uv = vUv + o * uThick * (uRes.y / 1080.0) / uRes; // grubość liczona dla 1080p
      vec3 n = texture2D(tNormal, uv).rgb * 2.0 - 1.0;
      float d = lin(texture2D(tDepth, uv).r);
      float en = (1.0 - dot(n0, n)) * 1.6;
      float ed = abs(d - d0) / min(d, d0) * 14.0;
      return max(en, ed);
    }
    void main() {
      vec3 n0 = texture2D(tNormal, vUv).rgb * 2.0 - 1.0;
      float d0 = lin(texture2D(tDepth, vUv).r);
      float e = 0.0;
      e = max(e, edge(vec2(1.0, 0.0), n0, d0));
      e = max(e, edge(vec2(-1.0, 0.0), n0, d0));
      e = max(e, edge(vec2(0.0, 1.0), n0, d0));
      e = max(e, edge(vec2(0.0, -1.0), n0, d0));
      e = max(e, edge(vec2(0.7, 0.7), n0, d0));
      e = max(e, edge(vec2(-0.7, 0.7), n0, d0));
      float ink = smoothstep(0.3, 0.65, e) * uStrength;
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      gl_FragColor = vec4(c * (1.0 - ink), 1.0);
    }
  `,
};

/**
 * Łańcuch obrazu: render → kontur tuszem → poświata (świeci tylko to, co jaśniejsze niż threshold) → tone mapping → film.
 * noInk – obiekty pomijane przy liczeniu konturu (smugi światła, dym, sprite'y).
 */
export function createPipeline(THREE, { renderer, scene, camera, noInk = [], bloom = {} }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const normalRT = new THREE.WebGLRenderTarget(16, 16, { depthTexture: new THREE.DepthTexture(16, 16) });
  const normalMat = new THREE.MeshNormalMaterial();
  const ink = new ShaderPass(InkShader);
  ink.uniforms.tNormal.value = normalRT.texture;
  ink.uniforms.tDepth.value = normalRT.depthTexture;
  composer.addPass(ink);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1920, 1080), bloom.strength ?? 0.5, bloom.radius ?? 0.5, bloom.threshold ?? 1.5);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  composer.addPass(film);

  // przebieg normalnych: zamiast scene.overrideMaterial podmieniamy materiały siatek – obiekt może mieć własny
  // (userData.normalMat, np. z płaszczyzną przycięcia); obiekty z noInk i nie-siatki (sprite'y, linie) są ukryte
  const swapped = [];
  const hiddenNow = [];
  const renderNormals = () => {
    for (const o of noInk) if (o.visible) (o.visible = false), hiddenNow.push(o);
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        swapped.push(o, o.material);
        o.material = o.userData.normalMat ?? normalMat;
      } else if (o.isSprite || o.isLine || o.isPoints) hiddenNow.push(o);
    });
    for (const o of hiddenNow) o.visible = false;
    const bg = scene.background;
    const fog = scene.fog;
    scene.background = null;
    scene.fog = null;
    renderer.setRenderTarget(normalRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
    swapped.length = 0;
    scene.background = bg;
    scene.fog = fog;
    for (const o of hiddenNow) o.visible = true;
    hiddenNow.length = 0;
    ink.uniforms.uNear.value = camera.near;
    ink.uniforms.uFar.value = camera.far;
  };

  return {
    composer,
    ink,
    bloom: bloomPass,
    film,
    noInk,
    setTime(t) {
      film.uniforms.uTime.value = t;
    },
    resize(size) {
      composer.setSize(size.width, size.height);
      bloomPass.resolution.set(size.width, size.height);
      film.uniforms.uRes.value = [size.width, size.height];
      normalRT.setSize(size.width, size.height);
      ink.uniforms.uRes.value = [size.width, size.height];
    },
    render() {
      if (ink.enabled) renderNormals();
      composer.render();
    },
    dispose() {
      composer.dispose();
      normalRT.dispose();
      normalMat.dispose();
    },
  };
}
