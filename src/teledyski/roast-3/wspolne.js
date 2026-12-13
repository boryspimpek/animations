// Wspólne klocki Roast: materiały toon z twardymi progami, kontur jako odwrócona skorupa, tekstury z canvasu,
// losowanie z ziarnem (ten sam wynik przy każdym uruchomieniu – zrzuty i render są powtarzalne).

/** Generator liczb 0..1 z ziarnem (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Skrót liczby całkowitej do 0..1 (bez stanu – do decyzji liczonych z czasu). */
export function hash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth01 = (x) => {
  const k = clamp(x, 0, 1);
  return k * k * k * (k * (k * 6 - 15) + 10);
};

export function createKit(THREE) {
  const grad = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const toon = (c, map) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, map: map || null });

  const outlines = [];
  const olMats = {};
  function olMat(th) {
    if (!olMats[th]) {
      olMats[th] = new THREE.ShaderMaterial({
        uniforms: { th: { value: th }, col: { value: new THREE.Color(0x07070c) } },
        vertexShader: /* glsl */ `uniform float th;
void main(){ vec4 p = vec4(position + normal * th, 1.0);
#ifdef USE_INSTANCING
p = instanceMatrix * p;
#endif
gl_Position = projectionMatrix * modelViewMatrix * p; }`,
        fragmentShader: /* glsl */ `uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }`,
        side: THREE.BackSide,
      });
      outlines.push(olMats[th]);
    }
    return olMats[th];
  }

  /** Siatka z cieniem i konturem (ol = grubość konturu, 0 = bez). */
  function mk(geo, mat, parent, pos, ol = 0.02) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    m.castShadow = m.receiveShadow = true;
    if (ol) {
      const o = new THREE.Mesh(geo, olMat(ol));
      o.castShadow = false;
      m.add(o);
    }
    parent.add(m);
    return m;
  }

  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
    }
    return t;
  }

  return {
    grad,
    toon,
    olMat,
    mk,
    canvasTex,
    /** kontury włącz / wyłącz */
    set outlines(v) {
      outlines.forEach((m) => (m.visible = v));
    },
  };
}

/** Kroje: w prototypie Bangers / Comic Neue / Pacifico z Google Fonts – tu systemowe zamienniki. */
export const FONT = {
  komiks: 'Bangers, Impact, "Arial Black", sans-serif',
  dymek: '"Comic Neue", "Comic Sans MS", "Chalkboard SE", sans-serif',
  neon: 'Pacifico, "Segoe Script", "Brush Script MT", cursive',
  chat: '"Segoe UI", "Helvetica Neue", Arial, sans-serif', // Roast 3: the guest's chat bubbles
};
