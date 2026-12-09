import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

/**
 * Tworzy świeże środowisko dla jednej animacji: renderer, scenę, kamerę,
 * OrbitControls, panel GUI i pętlę renderowania. Zwraca funkcję dispose().
 *
 * Moduł animacji eksportuje:
 *   export const meta = { title: 'Nazwa', order?: number, background?: 0x000000, frame?: { width, height } }
 *
 * meta.frame – stały kadr: renderowanie zawsze w tej rozdzielczości (np. 1920×1080), obraz wpisany w okno
 * z pasami po bokach/u góry. Podgląd = nagranie WebM = zrzut PNG (te same proporcje i grubości linii).
 *   export default function setup(ctx) { ...; return { update(t, dt) {}, dispose() {} } }
 *
 * ctx = { THREE, scene, camera, renderer, controls, gui, container, size, clock, rebuild }
 *
 * Opcjonalnie instancja (to, co zwraca setup) podaje odtwarzaczowi (src/core/odtwarzacz.js):
 *   audio      – obiekt z `enabled` (createAudioSync) – przycisk 🔊
 *   directing  – setter/getter: panele reżysera widoczne (przycisk 🎬)
 *   freeCam    – setter/getter: wolna kamera – myszka zamiast ujęć reżysera (przycisk 🎥, klawisz C)
 *   marks()    – [{ t }] znaczniki na osi czasu (ujęcia kamery)
 *
 * opts.guiContainer – element, do którego trafia panel ustawień (lil-gui); bez niego – w prawym górnym rogu.
 * Animacja z meta.duration (teledysk) startuje zatrzymana w t = 0 (▶ w odtwarzaczu; muzyka rusza po kliknięciu).
 */
export function mountAnimation(container, mod, opts = {}) {
  const meta = mod.meta ?? {};

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  // stały kadr: rozdzielczość z meta.frame (zrzuty z scripts/snap.mjs biorą szerokość z --size, proporcje zostają)
  const snapW = window.__snapFrame?.width;
  const frame = meta.frame && {
    width: snapW ?? meta.frame.width,
    height: Math.round(((snapW ?? meta.frame.width) * meta.frame.height) / meta.frame.width),
  };
  renderer.setPixelRatio(frame ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(meta.background ?? 0x0b0b10);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 2, 8);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const gui = new GUI({ title: 'Ustawienia', container: opts.guiContainer });

  const size = { width: 1, height: 1 };
  let time = 0;
  let paused = !!window.__snapMode || !!meta.duration; // snap i teledysk startują zatrzymane w t=0
  // Przewijanie: animacja z meta.duration musi wyglądać tak samo dla danego t niezależnie od historii
  // (stan liczony z t, nie narastająco), bo skok to po prostu update(t, 0).
  const seek = (t) => {
    time = Math.max(0, t);
    instance.update?.(time, 0);
  };
  /** dostęp animacji do czasu: odczyt, skok, pauza (np. panel reżysera kamery) */
  const clock = {
    get time() {
      return time;
    },
    seek: (t) => seek(t),
    get paused() {
      return paused;
    },
    set paused(v) {
      paused = !!v;
    },
    /** delikatna korekta czasu bez przeliczania klatki (np. dogonienie muzyki) */
    nudge(d) {
      time = Math.max(0, time + d);
    },
  };
  // rebuild() – przebudowa animacji w tej samej chwili (main.js; np. po przesunięciu momentu na osi czasu)
  const ctx = { THREE, scene, camera, renderer, controls, gui, container, size, clock, rebuild: () => setTimeout(() => opts.rebuild?.(), 0) };

  const canvas = renderer.domElement;
  container.classList.toggle('framed', !!frame);
  const fitFrame = () => {
    // obraz w stałych proporcjach, wpisany w miejsce na scenie (canvas ma rozdzielczość kadru, CSS go skaluje)
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const k = Math.min(cw / frame.width, ch / frame.height);
    const w = Math.round(frame.width * k);
    const h = Math.round(frame.height * k);
    Object.assign(canvas.style, { position: 'absolute', width: `${w}px`, height: `${h}px`,
      left: `${Math.round((cw - w) / 2)}px`, top: `${Math.round((ch - h) / 2)}px` });
  };
  const resize = () => {
    if (frame) {
      fitFrame();
      if (size.width === frame.width && size.height === frame.height) return; // rozdzielczość się nie zmienia
    }
    size.width = frame?.width ?? container.clientWidth;
    size.height = frame?.height ?? container.clientHeight;
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    instance?.resize?.(size);
  };

  let instance = null;
  instance = mod.default(ctx) ?? {};
  instance.update?.(0, 0); // pierwsza klatka ma już stan z t=0
  // Animacja może podmienić renderowanie (np. EffectComposer) przez instance.render()
  const render = instance.render ?? (() => renderer.render(scene, camera));

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const timer = new THREE.Timer();
  timer.connect(document); // zamraża delta, gdy karta jest w tle
  renderer.setAnimationLoop((timestamp) => {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.1);
    if (!paused) {
      time += dt;
      instance.update?.(time, dt);
    }
    controls.update();
    render();
  });

  // Deterministyczne przewijanie dla scripts/snap.mjs: pauzuje i symuluje krokami 1/60 s do czasu t.
  const advanceTo = (t, step = 1 / 60) => {
    paused = true;
    while (time + step / 2 < t) {
      time += step;
      instance.update?.(time, step);
    }
    controls.update();
    render();
    return time;
  };

  return {
    renderer,
    advanceTo,
    seek,
    getTime: () => time,
    togglePause: () => (paused = !paused),
    get paused() {
      return paused;
    },
    set paused(v) {
      paused = !!v;
    },
    meta,
    gui,
    instance,
    dispose() {
      renderer.setAnimationLoop(null);
      timer.dispose();
      ro.disconnect();
      instance.dispose?.();
      controls.dispose();
      gui.destroy();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v?.isTexture && v.dispose());
          m.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
      container.classList.remove('framed');
    },
  };
}
