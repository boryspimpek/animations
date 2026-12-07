// Style wizualne teledysku. Obiekty rejestrujemy z "rolą" (np. 'building', 'hero'),
// a styl decyduje o materiale, konturach, świetle i tle. Wybrany styl teledysku: rysunek techniczny (blueprint).
// Kolory zmienione w panelu „Kolory” (kolory.js) są zapisane w dane/kolory.json i nadpisują te poniżej.
import savedColors from './dane/kolory.json';

const HERO = {
  // wspólne role postaci – nadpisywane w stylach, gdzie trzeba
  hero: 0xfaf6ee, heroDark: 0x2b2a3a, heroCap: 0xff4f6d, heroCapLine: 0xffffff, paper: 0xfffdf6, ink: 0x2b2a3a,
  water: 0x7fc8ff,
  // komiksowe efekty uderzeń (komiks.js)
  comicFill: 0xffffff, comicInk: 0x14121f, comicText: 0xe63946, comicStar: 0xffd166,
  // kinetyczna typografia w świecie (napisy.js, gagi/napisy.js): zwykłe litery, wyróżnienia (żółte), koral
  typo: 0xffffff, typoAccent: 0xffd166, typoCoral: 0xff4f6d, typoShadow: 0x14121f,
  // czarny kot na dachach (gagi/kot.js): sierść, świecące oczy, obrys sylwetki
  cat: 0x14121f, catEye: 0xffd166, catRim: 0x0d0b1a,
  // hydrant przy krawężniku (hydrant.js)
  hydrant: 0xe63946,
};

export const STYLES = {
  blueprint: {
    label: 'Rysunek techniczny',
    bg: 0x0b1a33, kind: 'basic', tone: 'none', glow: 1,
    edges: { color: 0xcfe3ff, opacity: 0.85 }, grid: true, hatch: true, stars: false, outline: 0x0b1a33,
    // odręczne kontury budynków (szkic architekta): linie za narożnik, przesunięte, przekrzywione, drżące.
    // Wartości w metrach w świecie; drżenie = losowanie od nowa `fps` razy na sekundę (liczone z czasu).
    sketch: { on: true, ext: 0.12, off: 0.025, skew: 0.02, boil: false, fps: 8, ulica: true,
      // ramy okien (miasto.js): sila – mnożnik przesunięcia i przekrzywienia, narozniki – mnożnik wystawania za narożnik
      okna: { sila: 0.35, narozniki: 0.15 } },
    poolOpacity: 0.22, blobOpacity: 0.55,
    lights: null, bloom: null, fog: null,
    pal: {
      ...HERO,
      hero: 0xcfe3ff, typo: 0xcfe3ff, typoShadow: 0x050d1c, windowFrameLit: 0x0b1a33, heroDark: 0x0b1a33, heroCap: 0xffd166, heroCapLine: 0xcfe3ff, paper: 0x10264a, ink: 0xcfe3ff,
      default: 0x0e2142, building: [0x0e2142], far: [0x0c1d3b], slab: 0x10264a, curb: 0x10264a,
      road: 0x0b1a33, soil: 0x0b1a33, window: 0x16305a, windowLit: 0xffd166, bulb: 0xffd166,
      moon: 0xffd166, crater: 0xd9a441, metal: 0x0e2142, sign: 0x091630, pool: 0xffd166,
      cat: 0x040a16, catRim: 0xcfe3ff, hydrant: 0xff4f6d,
      blob: 0x050d1c, neon: 0xff5c8a, find: 0x14305c, gold: 0xffd166, accent: 0xff4f6d,
    },
  },
  papier: {
    label: 'Papierowa makieta',
    bg: 0x1d2140, kind: 'lambert', tone: 'aces', exposure: 1.1, glow: 1.6,
    edges: { color: 0x2a2236, opacity: 0.22 }, grid: false, stars: true,
    poolOpacity: 0.18, blobOpacity: 0,
    lights: { hemi: [0x8fa3ff, 0x40304a, 1.1], moon: [0xc8d4ff, 1.6], lamp: [0xffc36b, 18, 7], shadows: true },
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 }, fog: null,
    pal: {
      ...HERO,
      default: 0xd9cfc0,
      building: [0xe6d6c1, 0xc7b195, 0xa9bccf, 0xd8a48f, 0xbac7a6, 0xe3c28d],
      far: [0x7d86ad, 0x6d7699, 0x8a8fb3],
      slab: 0xd8cfbf, curb: 0xbdb3a3, road: 0x55596e, soil: 0x9a7756, window: 0x4a4f6e,
      windowLit: 0xffd98a, bulb: 0xfff0c0, moon: 0xfff2c8, crater: 0xe6d49a, metal: 0x4b4f63, sign: 0xf1e6d2,
      cat: 0x24202c, catRim: 0x24202c, hydrant: 0xc8323c,
      pool: 0xffc36b, blob: 0x000000, neon: 0xffd166, find: 0xe8dcc6, gold: 0xffc94d, accent: 0xff4f6d,
    },
  },
  neon: {
    label: 'Neonowa noc',
    bg: 0x05060d, kind: 'standard', tone: 'aces', exposure: 1.0, glow: 2.2,
    edges: null, grid: false, stars: true,
    poolOpacity: 0.1, blobOpacity: 0.5,
    lights: { hemi: [0x5560a0, 0x0a0a14, 1.0], moon: [0x8a9aff, 1.2], lamp: [0xffb85c, 30, 8], shadows: false },
    bloom: { strength: 0.75, radius: 0.4, threshold: 0.9 }, fog: [0x0a0c1c, 0.012],
    pal: {
      ...HERO,
      hero: 0xdfe4ff,
      default: 0x15161f,
      building: [0x2a2c48, 0x302b40, 0x24304a], far: [0x1a1c30],
      slab: 0x24242e, curb: 0x2e2e38, road: 0x0d0d12, soil: 0x120e10, window: 0x0b0c14,
      windowLit: [0xffd166, 0xff4f6d, 0x6fd3ff, 0xffd166, 0xffe2a8], bulb: 0xffd8a0, moon: 0xfff0d0, crater: 0xd8c090,
      metal: 0x2a2b36, sign: 0x2f3040, pool: 0xffb85c, blob: 0x000000, cat: 0x08080e, catRim: 0x3a3c60, catEye: 0xc8ff5c,
      neon: 0xff4f9a, find: 0x2a2630, gold: 0xffc94d, accent: 0xff4f6d,
    },
  },
  komiks: {
    label: 'Komiks (toon)',
    bg: 0x2c2a6b, kind: 'toon', tone: 'none', glow: 1,
    edges: { color: 0x0d0b1a, opacity: 1 }, grid: false, stars: true, outline: 0x0d0b1a,
    poolOpacity: 0.25, blobOpacity: 0.35,
    // światłocień budynków (tylko komiks): cienie pod gzymsami i w oknach + gruby kontur brył (miasto.js, role cel*)
    cel: { on: true, shade: 0.6, color: 0x2c1f6b, okna: 0.6 },
    // tabliczka rysunkowa w rogu kadru (kamera.js): kremowa kartka, ciemny tusz, twardy cień jak kadr komiksu
    tabliczka: { tlo: 'paper', tloKrycie: 1, krycie: 1, cien: 'comicInk' },
    lampLight: false, // komiks = dzień: latarnie nie rzucają plamy światła ani cienia bohatera (kółko pod nogami, drzwi i cień z L3 zostają)
    lights: { hemi: [0xffffff, 0x404070, 0.9], moon: [0xffffff, 2.2], lamp: [0xffd36b, 10, 6], shadows: false },
    bloom: null, fog: null,
    pal: {
      ...HERO,
      hero: 0xffffff, heroDark: 0x0d0b1a,
      default: 0xffffff,
      building: [0xff8a5b, 0xffd166, 0x4ecdc4, 0x8f7bff, 0xff6f91, 0x7bd389],
      far: [0x5b4fa8, 0x4b4596, 0x6a5cb8],
      slab: 0xf0e9dc, curb: 0xc9c0b0, road: 0x3c3f58, soil: 0xb0643a, window: 0x2b2a55,
      windowLit: 0xfff3b0, bulb: 0xfff6c8, moon: 0xffe066, crater: 0xe0b000, metal: 0x3a3a5a, sign: 0xffffff,
      pool: 0xffd36b, blob: 0x0d0b1a, neon: 0xff4f6d, find: 0xf3ead8, gold: 0xffd166, accent: 0xff4f6d,
    },
  },
};

/**
 * Tekstura z napisem (biały tekst na przezroczystym tle – kolor nadaje materiał w stylu).
 * opts: { w, h, font, size, align }
 */
export function makeTextTexture(THREE, text, { w = 512, h = 128, font = '"Courier New", monospace', weight = 'bold', size = 0.62 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'white';
  let px = Math.floor(h * size);
  g.font = `${weight} ${px}px ${font}`;
  while (g.measureText(text).width > w * 0.92 && px > 8) g.font = `${weight} ${(px -= 2)}px ${font}`;
  g.fillText(text, w / 2, h / 2 + px * 0.05);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Napis jak neonowa rurka: jasny kontur znaku + miękka poświata (kolor nadaje materiał roli 'neon').
 * Pusty środek znaku – przez niego widać ciemną tabliczkę pod spodem.
 */
export function makeNeonTexture(THREE, text, { w = 256, h = 300, size = 0.72 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const font = (px) => `900 ${px}px "Arial Black", Impact, sans-serif`;
  let px = Math.floor(h * size);
  g.font = font(px);
  while (g.measureText(text).width > w * 0.78 && px > 8) g.font = font((px -= 2));
  const y = h / 2 + px * 0.05;
  // poświata
  g.shadowColor = 'rgba(255,255,255,1)';
  g.shadowBlur = px * 0.16;
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = px * 0.12;
  g.strokeText(text, w / 2, y);
  // rurka
  g.shadowBlur = px * 0.04;
  g.strokeStyle = 'white';
  g.lineWidth = px * 0.055;
  g.strokeText(text, w / 2, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- kolory z pliku (panel „Kolory”)
/** kolor z palety jako liczba (tablica → pierwszy element) */
export const palColor = (v) => (Array.isArray(v) ? v[0] : v);
/** domyślne kolory z kodu (przed nadpisaniem z pliku) – do „przywróć domyślne” */
export const DEFAULT_COLORS = {};
for (const [key, S] of Object.entries(STYLES))
  DEFAULT_COLORS[key] = { ...Object.fromEntries(Object.entries(S.pal).map(([k, v]) => [k, palColor(v)])), edges: S.edges?.color };
/** ustawia kolor roli w stylu (edges = linie rysunku); tablice kolorów zastępuje jednym kolorem */
export function setStyleColor(styleKey, role, color) {
  const S = STYLES[styleKey];
  if (role === 'edges') {
    if (S.edges) S.edges.color = color;
  } else S.pal[role] = color;
}
for (const [key, colors] of Object.entries(savedColors ?? {}))
  if (STYLES[key]) for (const [role, hex] of Object.entries(colors)) setStyleColor(key, role, parseInt(String(hex).replace('#', ''), 16));

export const STYLE_OPTIONS = Object.fromEntries(Object.entries(STYLES).map(([k, s]) => [s.label, k]));

/**
 * Zestaw stylu dla jednej sceny: rejestr obiektów, materiały, kontury, światła.
 *   kit.reg(mesh, 'building', { tint, edges, cast })
 *   kit.apply('papier')
 */
export function createStyleKit(THREE, { scene, renderer }) {
  renderer.shadowMap.enabled = true;

  // ---------------------------------------------------------------- tekstury
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const textures = {
    pool: canvasTex(256, 256, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.45)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }),
    neon: canvasTex(1024, 300, (g, w, h) => {
      g.font = 'bold 210px Impact, "Arial Black", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'white';
      g.shadowBlur = 24;
      g.fillStyle = 'white';
      g.fillText('2 + 2 = 5', w / 2, h / 2 + 8);
      g.shadowBlur = 0;
      g.fillText('2 + 2 = 5', w / 2, h / 2 + 8);
    }),
    toonRamp: (() => {
      const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.needsUpdate = true;
      return t;
    })(),
  };

  // ---------------------------------------------------------------- rejestr
  let parts = []; // { mesh, role, tint, map }
  const ownedTextures = new Set();
  const outlines = [];
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true });
  const edgeGeoCache = new Map();
  const matCache = new Map();
  let current = null;

  // ---------------------------------------------------------------- szkicowe kontury (rysunek techniczny)
  // Ten sam rodzaj linii co edgeMat, ale każdy odcinek w shaderze: wydłużony za narożnik, przesunięty w bok
  // (w płaszczyźnie ekranu), każdy koniec osobno przekrzywiony. Losowość stała dla krawędzi (aEdge + ziarno obiektu),
  // przy drżeniu losowana od nowa co klatkę „rysunku” (floor(czas · fps)).
  const sketchU = {
    uExt: { value: 0 }, uOff: { value: 0 }, uSkew: { value: 0 }, uFrame: { value: 0 }, uSeed: { value: 0 }, uAmp: { value: 1 }, uAmpExt: { value: 1 }, uLitInk: { value: new THREE.Color(0x0b1a33) },
  };
  // ShaderMaterial (shader linii z ShaderLib.basic), a nie LineBasicMaterial: tylko dla ShaderMaterial three.js wysyła
  // uniformy przy każdym obiekcie (uniformsNeedUpdate) – inaczej ziarno i siła szkicu (uSeed, uAmp) byłyby wspólne
  // dla wszystkich obiektów rysowanych tym materiałem po kolei.
  const sketchMat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.ShaderLib.basic.uniforms), ...sketchU },
    // framugi zapalonych okien (atrybut aLit, miasto.js) – ciemnym tuszem, jak szprosy pod światło
    fragmentShader: THREE.ShaderLib.basic.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uLitInk;
varying float vLit;`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( diffuse, uLitInk, vLit ), opacity );'),
    transparent: true,
    clipping: true,
    fog: false,
  });
  sketchMat.color = sketchMat.uniforms.diffuse.value; // jak w LineBasicMaterial: color.set(...)
  sketchMat.defaultAttributeValues.aLit = [0]; // kontury budynków nie mają aLit – zawsze kolor linii
  Object.defineProperty(sketchMat, 'opacity', {
    get: () => sketchMat.uniforms.opacity.value,
    set: (v) => (sketchMat.uniforms.opacity.value = v),
  });
  {
    sketchMat.vertexShader = THREE.ShaderLib.basic.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        attribute vec3 aOther;
        attribute float aEdge;
        attribute float aEnd;
        attribute float aLit;
        varying float vLit;
        uniform float uExt, uOff, uSkew, uFrame, uSeed, uAmp, uAmpExt; // siła szkicu obiektu: uAmp – przesunięcia, uAmpExt – wystawanie
        float hsh(float n) { return fract(sin(n) * 43758.5453123); }
        float rnd(float a, float b) { return hsh(a * 12.9898 + b * 78.233 + uSeed * 37.719 + uFrame * 4.1414); }`,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vLit = aLit;
        vec3 wA = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vec3 wB = (modelMatrix * vec4(aOther, 1.0)).xyz;
        vec3 d = wA - wB;
        float L = length(d);
        vec3 dir = d / max(L, 1e-5);
        // za narożnik: każdy koniec osobno, ale nie więcej niż ~1/3 długości (małe bryły nie eksplodują)
        float ext = uAmpExt * uExt * (0.35 + 1.3 * rnd(aEdge, 1.0 + aEnd));
        wA += dir * min(ext, L * 0.33);
        // w bok, w płaszczyźnie ekranu: wspólne przesunięcie odcinka + osobne dla końca (przekrzywienie)
        vec3 side = cross(dir, normalize(cameraPosition - wA));
        float sl = length(side);
        side = sl > 1e-3 ? side / sl : vec3(0.0);
        float lim = L * 0.15;
        wA += side * uAmp * (clamp(uOff * (rnd(aEdge, 7.0) * 2.0 - 1.0), -lim, lim) + clamp(uSkew * (rnd(aEdge, 11.0 + aEnd) * 2.0 - 1.0), -lim, lim));
        vec4 mvPosition = viewMatrix * vec4(wA, 1.0);
        // lekko w stronę kamery (nie zmienia miejsca na ekranie): przesunięta linia nie chowa się w ścianie
        mvPosition.xyz -= normalize(mvPosition.xyz) * (uOff + uSkew + 0.03) * 1.5;
        gl_Position = projectionMatrix * mvPosition;`,
      );
  }
  const SKETCH_ROLES = new Set(['building', 'far']);
  const SKETCH_ROLES_STREET = new Set(['slab', 'curb', 'road', 'soil']);
  /** atrybuty dla shadera szkicu: drugi koniec odcinka, numer krawędzi, który to koniec */
  function addSketchAttrs(eg) {
    const p = eg.attributes.position;
    const other = new Float32Array(p.count * 3);
    const edge = new Float32Array(p.count);
    const end = new Float32Array(p.count);
    for (let i = 0; i < p.count; i += 2) {
      for (let k = 0; k < 3; k++) {
        other[i * 3 + k] = p.array[(i + 1) * 3 + k];
        other[(i + 1) * 3 + k] = p.array[i * 3 + k];
      }
      edge[i] = edge[i + 1] = i / 2;
      end[i + 1] = 1;
    }
    eg.setAttribute('aOther', new THREE.BufferAttribute(other, 3));
    eg.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
    eg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  }
  let sketchSeed = 0;
  /** ziarno obiektu: każdy budynek ma inne „pociągnięcia”, choć wszystkie mają tę samą geometrię krawędzi */
  function sketchBeforeRender() {
    if (this.material !== sketchMat) return;
    sketchU.uSeed.value = this.userData.sketchSeed;
    // siła szkicu: z ustawień stylu (np. sketch.okna), jeśli obiekt jest takiego rodzaju; inaczej pełna
    const o = this.userData.sketchKind ? current?.sketch?.[this.userData.sketchKind] : null;
    sketchU.uAmp.value = o?.sila ?? 1;
    sketchU.uAmpExt.value = o?.narozniki ?? sketchU.uAmp.value;
    sketchMat.uniformsNeedUpdate = true;
  }
  let sketchTime = 0;
  function syncSketch() {
    const K = current?.sketch;
    if (!K) return;
    sketchU.uExt.value = K.ext;
    sketchU.uOff.value = K.off;
    sketchU.uSkew.value = K.skew;
    sketchU.uFrame.value = K.boil ? Math.floor(sketchTime * K.fps) % 997 : 0;
  }
  const usesSketch = (role) => {
    const K = current?.sketch;
    return !!(K?.on && current.edges && (SKETCH_ROLES.has(role) || (K.ulica && SKETCH_ROLES_STREET.has(role))));
  };

  // obrys (odwrócona skorupa) dla gładkich brył w stylach z konturem
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0d0b1a, side: THREE.BackSide });
  outlineMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;');
  };

  /** opts.map – tekstura dla ról 'label' (napis w kolorze tuszu) i 'neon' (świecący napis) */
  function reg(mesh, role, { tint = 0, edges = true, cast = true, map = null } = {}) {
    parts.push({ mesh, role, tint, map });
    if (map) ownedTextures.add(map);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    if (edges && mesh.geometry) {
      let eg = edgeGeoCache.get(mesh.geometry);
      if (!eg) {
        edgeGeoCache.set(mesh.geometry, (eg = new THREE.EdgesGeometry(mesh.geometry, 24)));
        addSketchAttrs(eg);
      }
      const l = new THREE.LineSegments(eg, edgeMat);
      l.raycast = () => {};
      l.userData.sketchSeed = ((sketchSeed++ * 0.6180339887) % 1) * 97;
      l.onBeforeRender = sketchBeforeRender;
      mesh.add(l);
      mesh.userData.edgeLines = l;
    }
    if (current) applyPart(parts[parts.length - 1]);
    return mesh;
  }

  /**
   * Linie rysunku (LineSegments, odcinki parami) rysowane szkicem w rysunku technicznym – np. ramy okien.
   * Widoczne tylko wtedy, gdy szkic obejmuje budynki; wtedy chowa `alt` (ten sam rysunek z tekstury), inaczej odwrotnie.
   * kind – rodzaj linii: siła szkicu z ustawień stylu (STYLES.*.sketch[kind] = { sila, narozniki }), brak = jak budynki.
   */
  const lineParts = [];
  function applyLines(lp) {
    const on = !!current && usesSketch('building');
    lp.lines.visible = on;
    lp.alt.forEach((m) => (m.visible = !on));
  }
  function regLines(lines, { alt = [], kind = null } = {}) {
    addSketchAttrs(lines.geometry);
    lines.material = sketchMat;
    lines.raycast = () => {};
    lines.userData.sketchSeed = ((sketchSeed++ * 0.6180339887) % 1) * 97;
    lines.userData.sketchKind = kind;
    lines.onBeforeRender = sketchBeforeRender;
    const lp = { lines, alt };
    lineParts.push(lp);
    applyLines(lp);
    return lines;
  }

  /** Obrys komiksowy dla gładkiej bryły (widoczny tylko w stylach z outline). */
  function outline(mesh) {
    const o = new THREE.Mesh(mesh.geometry, outlineMat);
    o.raycast = () => {};
    o.visible = current?.outline != null;
    mesh.add(o);
    outlines.push(o);
    return mesh;
  }

  /** Usuwa z rejestru wszystko pod danym obiektem (np. przy przebudowie postaci). */
  function unregister(root) {
    const set = new Set();
    root.traverse((o) => set.add(o));
    parts = parts.filter((p) => !set.has(p.mesh));
    for (let i = outlines.length - 1; i >= 0; i--) if (set.has(outlines[i])) outlines.splice(i, 1);
  }

  // kreskowanie przekroju; dir – kierunek kresek w świecie (x, z: składowe poziome), k – jasność kresek
  const hatchMat = (S, { dir = [1, 0], k = 1 } = {}) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uBg: { value: new THREE.Color(S.bg) }, uLine: { value: new THREE.Color(0x2a4d80).multiplyScalar(k) },
        uDir: { value: new THREE.Vector2(...dir) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uBg, uLine; uniform vec2 uDir; varying vec3 vW;
        void main() {
          float d = abs(fract((dot(vW.xz, uDir) + vW.y) * 2.2) - 0.5);
          float l = 1.0 - smoothstep(0.06, 0.12, d);
          gl_FragColor = vec4(mix(uBg, uLine, l * 0.9), 1.0);
          #include <colorspace_fragment>
        }`,
    });

  function makeMat(S, role, tint, map) {
    let c = S.pal[role] ?? S.pal.default;
    if (Array.isArray(c)) c = c[tint % c.length];
    const col = new THREE.Color(c);
    switch (role) {
      case 'pool':
      case 'poolAccent':
        return new THREE.MeshBasicMaterial({
          map: textures.pool, color: role === 'poolAccent' ? new THREE.Color(S.pal.accent) : col,
          transparent: true, opacity: S.poolOpacity * (role === 'poolAccent' ? 2.2 : 1),
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
        });
      case 'beam': // snop światła (reflektor)
        return new THREE.MeshBasicMaterial({
          color: new THREE.Color(S.pal.accent), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        });
      case 'water':
        return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
      case 'beamWarm': // ciepłe światło z drzwi
        return new THREE.MeshBasicMaterial({
          color: new THREE.Color(S.pal.windowLit instanceof Array ? S.pal.windowLit[0] : S.pal.windowLit), transparent: true,
          opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        });
      case 'shade': // cień bohatera rzucony na ziemię (krycie zmieniane co klatkę)
      case 'shadeSolid': // cień, który odkleił się i tańczy
        return new THREE.MeshBasicMaterial({
          color: new THREE.Color(S.pal.blob), transparent: true, opacity: S.kind === 'basic' ? 0.85 : 0.5,
          depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        });
      case 'blob':
        return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: S.blobOpacity, depthWrite: false });
      case 'neon':
        return new THREE.MeshBasicMaterial({
          map: map ?? textures.neon, color: col.multiplyScalar(S.glow), transparent: true, depthWrite: false,
          toneMapped: false, side: THREE.DoubleSide, fog: false,
        });
      case 'label':
        return new THREE.MeshBasicMaterial({
          map, color: new THREE.Color(S.pal.ink), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
        });
      case 'disco': // okna w dyskotece (disko.js): kolor każdego okna z instanceColor
        return new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      case 'catRim': // obrys kota: odwrócona, lekko nadmuchana skorupa
        return (() => {
          const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide });
          m.onBeforeCompile = (sh) => {
            sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.011;');
          };
          m.customProgramCacheKey = () => 'catRim';
          return m;
        })();
      case 'windowLit':
      case 'catEye':
      case 'bulb':
      case 'moon':
      case 'crater':
      case 'gold':
        return new THREE.MeshBasicMaterial({
          color: col.multiplyScalar(role === 'gold' ? 1 : S.glow), toneMapped: S.glow <= 1, fog: role !== 'moon' && role !== 'crater',
        });
      case 'ink':
      case 'heroCapLine': // szwy i guzik czapki bohatera
        return new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      case 'comicFill':
      case 'comicInk':
      case 'comicText':
      case 'comicStar': // komiksowe efekty: płaskie kolory, litery z tekstury (alphaTest – ostre brzegi bez sortowania)
        return new THREE.MeshBasicMaterial({ color: col, map, alphaTest: map ? 0.5 : 0, side: THREE.DoubleSide, toneMapped: false, fog: false });
      case 'typo':
      case 'typoAccent':
      case 'typoCoral':
      case 'typoShadow':
      case 'typoInk': // napisy: litery z tekstury (płaskie) albo pełny kolor (lico liter 3D); typoInk – kolorem tuszu (na papierze)
        return new THREE.MeshBasicMaterial({
          color: role === 'typoInk' ? new THREE.Color(S.pal.ink) : col, map, transparent: !!map, depthWrite: !map, side: THREE.DoubleSide, toneMapped: false, fog: false,
          polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        });
      case 'heroCapRim': // obrys czapki (odwrócona skorupa) w kolorze linii czapki
        return new THREE.MeshBasicMaterial({ color: new THREE.Color(S.pal.heroCapLine), side: THREE.BackSide });
      case 'heroCapLogo': // znak na czapce (tekstura) w kolorze linii czapki
        return new THREE.MeshBasicMaterial({
          map, color: new THREE.Color(S.pal.heroCapLine), transparent: true, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -2,
        });
      case 'celShade': // cień pod gzymsem: kolor budynku przyciemniony w stronę fioletu
      case 'celShadeFar': {
        if (!S.cel?.on) return new THREE.MeshBasicMaterial({ visible: false });
        let b = S.pal[role === 'celShade' ? 'building' : 'far'];
        if (Array.isArray(b)) b = b[tint % b.length];
        return new THREE.MeshBasicMaterial({
          color: new THREE.Color(b).lerp(new THREE.Color(S.cel.color), S.cel.shade), toneMapped: false,
          polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        });
      }
      case 'celWindow': // cień we wnęce okna (góra + lewa krawędź)
        if (!S.cel?.on) return new THREE.MeshBasicMaterial({ visible: false });
        return new THREE.MeshBasicMaterial({
          color: new THREE.Color(S.cel.color), transparent: true, opacity: S.cel.okna, depthWrite: false, toneMapped: false,
        });
      case 'celLine': // gruby kontur bryły: powiększona skorupa od środka
        if (!S.cel?.on || S.outline == null) return new THREE.MeshBasicMaterial({ visible: false });
        return new THREE.MeshBasicMaterial({ color: new THREE.Color(S.outline), side: THREE.BackSide });
      case 'paper':
        return S.kind === 'basic'
          ? new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
          : new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
      case 'soil':
        if (S.hatch) return hatchMat(S);
        break;
      case 'fossil': // skamieniałość w ścianie przepaści: jasna kość (rysunek z tekstury)
        return new THREE.MeshBasicMaterial({
          map, color: new THREE.Color(palColor(S.hatch ? S.pal.ink : S.pal.find ?? S.pal.ink)), transparent: true, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -2,
        });
      case 'chasmWall': { // ściany przepaści (przepasc.js): bez światła, odcień ściany z tint, warstwy gruntu z tekstury
        // w rysunku: kreskowanie w innym kierunku i jasności na każdej ścianie (0 prawa, 1 tylna, 2 lewa)
        if (S.hatch) return hatchMat(S, [{ dir: [0, -1], k: 1.35 }, { dir: [1, 0], k: 1 }, { dir: [0, 1], k: 0.7 }][tint % 3]);
        const shade = [1, 0.8, 0.6][tint % 3];
        return new THREE.MeshBasicMaterial({
          map, color: new THREE.Color(S.pal.soil).multiplyScalar(shade), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        });
      }
    }
    switch (S.kind) {
      case 'basic':
        return new THREE.MeshBasicMaterial({ color: col });
      case 'lambert':
        return new THREE.MeshLambertMaterial({ color: col });
      case 'toon':
        return new THREE.MeshToonMaterial({ color: col, gradientMap: textures.toonRamp });
      default:
        return new THREE.MeshStandardMaterial({
          color: col, roughness: role === 'road' || role === 'slab' ? 0.35 : 0.8, metalness: role === 'metal' ? 0.6 : 0,
        });
    }
  }
  const getMat = (key, role, tint, map) => {
    const k = `${key}|${role}|${tint}|${map?.uuid ?? ''}`;
    if (!matCache.has(k)) matCache.set(k, makeMat(STYLES[key], role, tint, map));
    return matCache.get(k);
  };

  // ---------------------------------------------------------------- światła
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const moonLight = new THREE.DirectionalLight(0xffffff, 1);
  moonLight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonLight.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.02;
  const lampLights = [];
  for (let i = 0; i < 4; i++) lampLights.push(new THREE.PointLight(0xffffff, 1, 7, 2));
  scene.add(hemi, moonLight, moonLight.target, ...lampLights);

  /** Światło księżyca (i jego cień) podąża za punktem uwagi. */
  function followLights(target) {
    moonLight.position.set(target.x - 8, target.y + 14, target.z + 14);
    moonLight.target.position.copy(target);
  }

  // ---------------------------------------------------------------- przełączanie stylu
  function applyPart(p) {
    p.mesh.material = getMat(current.key, p.role, p.tint, p.map);
    const el = p.mesh.userData.edgeLines;
    if (el) {
      el.visible = !!current.edges;
      el.material = usesSketch(p.role) ? sketchMat : edgeMat;
    }
  }

  function apply(key) {
    const S = { ...STYLES[key], key };
    current = S;
    scene.background = new THREE.Color(S.bg);
    scene.fog = S.fog ? new THREE.FogExp2(S.fog[0], S.fog[1]) : null;
    renderer.toneMapping = S.tone === 'aces' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = S.exposure ?? 1;
    parts.forEach(applyPart);
    lineParts.forEach(applyLines);
    if (S.edges) {
      edgeMat.color.set(S.edges.color);
      edgeMat.opacity = S.edges.opacity;
      sketchMat.color.set(S.edges.color);
      sketchU.uLitInk.value.set(palColor(S.pal.windowFrameLit ?? S.bg));
      sketchMat.opacity = S.edges.opacity;
      sketchMat.clippingPlanes = edgeMat.clippingPlanes;
    }
    syncSketch();
    outlines.forEach((o) => (o.visible = S.outline != null));
    if (S.outline != null) outlineMat.color.set(S.outline);
    const L = S.lights;
    hemi.visible = moonLight.visible = !!L;
    lampLights.forEach((l) => (l.visible = !!L));
    if (L) {
      hemi.color.set(L.hemi[0]);
      hemi.groundColor.set(L.hemi[1]);
      hemi.intensity = L.hemi[2];
      moonLight.color.set(L.moon[0]);
      moonLight.intensity = L.moon[1];
      moonLight.castShadow = !!L.shadows;
      lampLights.forEach((l) => {
        l.color.set(L.lamp[0]);
        l.intensity = L.lamp[1];
        l.distance = L.lamp[2];
      });
    }
  }

  return {
    reg,
    regLines,
    outline,
    unregister,
    apply,
    followLights,
    textures,
    edgeMat,
    sketchMat,
    outlineMat,
    /** czas animacji – drżenie szkicowych konturów (wywołuj co klatkę) */
    tick(t) {
      sketchTime = t;
      syncSketch();
    },
    /** po zmianie ustawień szkicu (STYLES.*.sketch): przypisz materiały konturów od nowa */
    refreshSketch() {
      parts.forEach(applyPart);
      lineParts.forEach(applyLines);
      syncSketch();
    },
    /** po zmianie kolorów w STYLES: materiały bieżącego stylu do przebudowy (potem apply) */
    refresh(key = current.key) {
      for (const [k, m] of matCache)
        if (k.startsWith(`${key}|`)) {
          m.dispose();
          matCache.delete(k);
        }
    },
    /** aktualny materiał danej roli (np. żeby przyciąć postać płaszczyzną) */
    matFor: (role, tint = 0) => getMat(current.key, role, tint),
    lights: { hemi, moonLight, lampLights },
    /** aktualny styl (obiekt z STYLES + key) */
    get S() {
      return current;
    },
    dispose() {
      for (const m of matCache.values()) m.dispose();
      edgeMat.dispose();
      sketchMat.dispose();
      outlineMat.dispose();
      edgeGeoCache.forEach((g) => g.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      ownedTextures.forEach((t) => t.dispose());
    },
  };
}
