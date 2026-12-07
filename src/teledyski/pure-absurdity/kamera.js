// Kamery (izometria / z boku / makieta / swobodna), niebo przypięte do kamery i poświata (bloom).
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { palColor } from './styl.js';

export const CAMS = {
  iso: 'Izometria (instrukcja)',
  bok: 'Z boku (film)',
  makieta: 'Makieta (z góry)',
  free: 'Swobodna (myszka)',
  rez: 'Reżyserowana (ujęcia)',
};
/** arkusz rysunku w zakończeniu (gagi/arkusz.js): odstęp ramy od brzegu kadru jako część połowy wysokości kadru */
export const SHEET_INSET = 0.075;
export const CAM_OPTIONS = Object.fromEntries(Object.entries(CAMS).map(([k, l]) => [l, k]));

const PRESETS = {
  iso: { offset: [30, 21, 52], halfH: 5.2 },
  bok: { offset: [0, 2.4, 22], fov: 28, lookDy: 0.6, lookDz: -1 },
  makieta: { offset: [-4, 17, 26], fov: 22 },
};

export function createView({ THREE, scene, camera, renderer, controls, size }, kit, { seed = 7 } = {}) {
  let r = seed;
  const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);

  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 400);
  const persp = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  camera.far = 400;
  camera.updateProjectionMatrix();
  scene.add(ortho, persp, camera);
  let cam = ortho;
  let mode = 'iso';
  /** mnożnik kadru: <1 przybliża, >1 oddala (dla izometrii: połowa wysokości kadru w jednostkach) */
  let zoom = 1;
  /** 0…1 – tabliczka przechodzi z rogu ekranu w róg ramy arkusza (zakończenie) */
  let sheetP = 0;

  // ---------------------------------------------------------------- niebo
  const sky = new THREE.Group();
  const gridMat = new THREE.ShaderMaterial({
    uniforms: { uOff: { value: 0 }, uAspect: { value: 16 / 9 } },
    depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uOff, uAspect; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 22.0 + vec2(uOff, 0.0);
        vec2 g1 = abs(fract(p) - 0.5) / fwidth(p);
        float thin = 1.0 - min(min(g1.x, g1.y), 1.0);
        vec2 p5 = p / 5.0;
        vec2 g5 = abs(fract(p5) - 0.5) / fwidth(p5);
        float thick = 1.0 - min(min(g5.x, g5.y) * 0.5, 1.0);
        vec3 bg = vec3(0.043, 0.102, 0.2);
        vec3 col = mix(bg, vec3(0.114, 0.227, 0.4), max(thin * 0.5, thick));
        float v = smoothstep(1.1, 0.3, length((vUv - 0.5) * vec2(1.2, 1.6)));
        gl_FragColor = vec4(col * mix(0.55, 1.0, v), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat);
  grid.position.z = -240;
  grid.renderOrder = -10;
  sky.add(grid);
  const starPos = [];
  for (let i = 0; i < 260; i++) starPos.push((R() - 0.5) * 2, R() * 1.1 - 0.1, 0);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xdfe6ff, size: 2, sizeAttenuation: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.position.z = -230;
  sky.add(stars);
  // kotwica księżyca: w jej układzie promień księżyca = 1 (gagi na niebie rysują się względem niej)
  const moonAnchor = new THREE.Group();
  sky.add(moonAnchor);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), null);
  kit.reg(moon, 'moon', { edges: false, cast: false });
  moonAnchor.add(moon);

  // ---------------------------------------------------------------- tabliczka rysunkowa (róg kadru)
  // jak na arkuszu rysunku technicznego; przypięta do kamery, zawsze w prawym dolnym rogu (trafia też do nagrań)
  const titleCanvas = document.createElement('canvas');
  titleCanvas.width = 640;
  titleCanvas.height = 160;
  {
    const g = titleCanvas.getContext('2d');
    const W = 640;
    const H = 160;
    // tylko linie i napisy (kolor tuszu z materiału); tło to osobny prostokąt (platePlane), kolor papieru stylu
    g.strokeStyle = 'white';
    g.fillStyle = 'white';
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(2, 92);
    g.lineTo(W - 2, 92); // pod tytułem
    g.moveTo(470, 2);
    g.lineTo(470, 92); // tytuł | arkusz
    g.moveTo(250, 92);
    g.lineTo(250, H - 2);
    g.moveTo(470, 92);
    g.lineTo(470, H - 2);
    g.stroke();
    g.textBaseline = 'middle';
    const t = (s, x, y, px, bold = false) => {
      g.font = `${bold ? 'bold ' : ''}${px}px "Courier New", monospace`;
      g.fillText(s, x, y);
    };
    t('PROJECT', 16, 22, 16);
    t('PURE ABSURDITY', 16, 60, 40, true);
    t('SHEET', 486, 22, 16);
    t('1 / 1', 486, 60, 34, true);
    t('SCALE', 16, 110, 16);
    t('4:20 (APPROX.)', 16, 138, 24, true);
    t('CHECKED BY', 266, 110, 16);
    t('NOBODY', 266, 138, 24, true);
    t('REV.', 486, 110, 16);
    t('0', 486, 138, 24, true);
  }
  const titleTex = new THREE.CanvasTexture(titleCanvas);
  titleTex.colorSpace = THREE.SRGBColorSpace;
  titleTex.anisotropy = 4;
  const titleMat = new THREE.MeshBasicMaterial({
    map: titleTex, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  });
  const titleGeo = new THREE.PlaneGeometry(1, 160 / 640);
  const titleBlock = new THREE.Mesh(titleGeo, titleMat);
  titleBlock.renderOrder = 1002;
  sky.add(titleBlock);
  // tło tabliczki i twardy cień (komiks) – dzieci tabliczki, więc skalują się razem z nią
  const hudMat = () => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const plateMat = hudMat();
  const plate = new THREE.Mesh(titleGeo, plateMat);
  plate.renderOrder = 1001;
  const plateShadowMat = hudMat();
  const plateShadow = new THREE.Mesh(titleGeo, plateShadowMat);
  plateShadow.renderOrder = 1000;
  titleBlock.add(plate, plateShadow);

  // ---------------------------------------------------------------- postprocessing
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, cam);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1, 0.5, 0.6);
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let bloomGain = 1;

  const target = new THREE.Vector3();
  const prevTarget = new THREE.Vector3();
  let freeInit = false;

  function setMode(m) {
    mode = m;
    controls.enabled = m === 'free' || m === 'rez';
    cam = m === 'iso' ? ortho : m === 'free' || m === 'rez' ? camera : persp;
    if (m === 'free') freeInit = false;
    renderPass.camera = cam;
    cam.add(sky);
    resize(size);
  }

  function resize(sz) {
    const aspect = sz.width / Math.max(1, sz.height);
    const halfH = PRESETS.iso.halfH * zoom;
    Object.assign(ortho, { left: -halfH * aspect, right: halfH * aspect, top: halfH, bottom: -halfH });
    ortho.updateProjectionMatrix();
    persp.aspect = aspect;
    persp.updateProjectionMatrix();
    composer.setSize(sz.width, sz.height);
    composer.setPixelRatio(renderer.getPixelRatio());
    gridMat.uniforms.uAspect.value = aspect;
  }

  function placeSky() {
    const aspect = size.width / Math.max(1, size.height);
    const halfAt = (d) => (cam.isOrthographicCamera ? cam.top / cam.zoom : d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    const hg = halfAt(240) * 1.05;
    grid.scale.set(hg * aspect, hg, 1);
    const hs = halfAt(230);
    stars.scale.set(hs * aspect, hs, 1);
    const hm = halfAt(220);
    moonAnchor.scale.setScalar(hm * 0.14);
    moonAnchor.position.set(-hm * aspect * 0.6, hm * 0.72, -220); // po lewej górnej stronie kadru
    gridMat.uniforms.uOff.value = target.x * 0.35;
    // tabliczka: 2 jednostki przed kamerą, ~22% szerokości kadru, z marginesem od prawego dolnego rogu
    // w zakończeniu (sheetP → 1) tabliczka rośnie i dosuwa się do rogu ramy arkusza
    const ht = halfAt(2);
    const sp = sheetP * sheetP * (3 - 2 * sheetP);
    const tw = 2 * ht * aspect * (0.22 + 0.06 * sp);
    const m = ht * (0.05 + (SHEET_INSET - 0.05) * sp);
    titleBlock.scale.setScalar(tw);
    titleBlock.position.set(ht * aspect - m - tw / 2, -ht + m + (tw * 160) / 640 / 2, -2);
  }

  /**
   * Ustawia kamerę na punkt uwagi.
   * opts.breathe – "oddech" kadru na uderzenie (np. 0.012 * pulse); opts.offset – nadpisanie przesunięcia kamery
   */
  function follow(tgt, { breathe = 0, offset = null } = {}) {
    target.copy(tgt);
    if (cam === camera) {
      if (!freeInit) {
        camera.position.copy(target).add(new THREE.Vector3(5, 3, 12).multiplyScalar(zoom));
        controls.target.copy(target);
        prevTarget.copy(target);
        freeInit = true;
      }
      const d = target.clone().sub(prevTarget);
      camera.position.add(d);
      controls.target.add(d);
      prevTarget.copy(target);
    } else {
      const P = PRESETS[mode];
      const off = new THREE.Vector3(...(offset ?? P.offset));
      cam.position.copy(target).add(off);
      cam.lookAt(target.x, target.y + (P.lookDy ?? 0), target.z + (P.lookDz ?? 0));
      if (cam.isOrthographicCamera) {
        cam.zoom = (1 + breathe) / 1;
      } else {
        cam.fov = (P.fov * zoom) / (1 + breathe);
      }
      cam.updateProjectionMatrix();
    }
    placeSky();
    kit.followLights(target);
  }

  /** Kamera reżyserowana: pozycja, punkt patrzenia i obiektyw podane wprost (ujęcia z rezyser.js). */
  function direct(pos, look, fov, { breathe = 0 } = {}) {
    target.copy(look);
    camera.position.copy(pos);
    controls.target.copy(look);
    camera.lookAt(look);
    camera.fov = fov / (1 + breathe);
    camera.updateProjectionMatrix();
    placeSky();
    kit.followLights(target);
  }

  function applyStyle() {
    const S = kit.S;
    // tabliczka: { tlo, tloKrycie, krycie, cien } – kolory jako liczba albo nazwa roli z palety stylu
    const TB = { tlo: 0x000000, tloKrycie: 0.38, krycie: 0.85, cien: null, ...S.tabliczka };
    const col = (c) => palColor(typeof c === 'string' ? S.pal[c] : c);
    titleMat.color.set(S.pal.ink);
    titleMat.opacity = TB.krycie;
    plateMat.color.set(col(TB.tlo));
    plateMat.opacity = TB.tloKrycie;
    plateShadow.visible = TB.cien != null;
    if (TB.cien != null) plateShadowMat.color.set(col(TB.cien));
    plateShadow.position.set(0.014, -0.014, 0);
    grid.visible = !!S.grid;
    stars.visible = !!S.stars;
    if (S.bloom) {
      bloom.strength = S.bloom.strength * bloomGain;
      bloom.radius = S.bloom.radius;
      bloom.threshold = S.bloom.threshold;
    }
  }

  setMode('iso');

  return {
    setMode,
    follow,
    direct,
    resize,
    applyStyle,
    get cam() {
      return cam;
    },
    moon,
    moonAnchor,
    /** tabliczka rysunkowa (dzieci dodane przez arkusz ruszają się razem z nią) */
    titleBlock,
    set sheetP(p) {
      sheetP = Math.min(1, Math.max(0, p));
      placeSky();
    },
    /** połowa szerokości kadru w jednostkach kotwicy księżyca (do gagów na niebie) */
    get skyHalfWidth() {
      return size.width / Math.max(1, size.height) / 0.14;
    },
    get mode() {
      return mode;
    },
    get aspect() {
      return size.width / Math.max(1, size.height);
    },
    set zoom(z) {
      zoom = z;
      resize(size);
    },
    get zoom() {
      return zoom;
    },
    set bloomGain(g) {
      bloomGain = g;
      applyStyle();
    },
    get bloomGain() {
      return bloomGain;
    },
    render() {
      if (kit.S?.bloom && bloomGain > 0) composer.render();
      else renderer.render(scene, cam);
    },
    dispose() {
      composer.dispose();
      bloom.dispose();
      gridMat.dispose();
      titleMat.dispose();
      titleTex.dispose();
      titleGeo.dispose();
      plateMat.dispose();
      plateShadowMat.dispose();
      starMat.dispose();
    },
  };
}
