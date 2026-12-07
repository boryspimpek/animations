// Warsztat postaci do teledysku jazzowego: diwa AI (chibi, monitor zamiast głowy) na scenie kabaretu z lat 20.
// Parametry w adresie (do zrzutów): #21-fixthat-postac?ruch=jazz&ekran=oczy&kam=portret&glowa=1.2&muzyka=0
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createScreen, SCREEN_MODES } from '../teledyski/fix-that/ekran.js';
import { FilmShader, InkShader } from '../teledyski/fix-that/obraz.js';
import { SONG, beatPos, markers, vocal, wordAt, createAudioSync } from '../teledyski/fix-that/muzyka.js';
import { buildDivaHose, dimsHose, toonGradient, PROP_DEF } from '../teledyski/fix-that/diwa-rurki.js';
import { createStage, createMic, toonify, disposeToon } from '../teledyski/fix-that/scena.js';
import { MOVES, poseAt, screenAt } from '../teledyski/fix-that/ruchy.js';

export const meta = {
  title: 'Fix That · warsztat postaci (diwa AI)',
  order: 21,
  background: 0x040404,
  frame: { width: 1920, height: 1080 },
  duration: SONG,
  markers: markers(),
  audio: '/assets/fix-that/fix-that.mp3',
};



const CAMS = {
  scena: { pos: [0.45, 0.82, 2.9], look: [0, 0.5, 0], fov: 30 },
  portret: { pos: [0.28, 0.82, 1.55], look: [0, 0.68, 0], fov: 30 },
  bok: { pos: [2.5, 0.75, 0.9], look: [0, 0.52, 0], fov: 30 },
  dol: { pos: [0.15, 0.2, 2.1], look: [0, 0.62, 0], fov: 32 },
  szeroko: { pos: [1.2, 1.5, 5.2], look: [0, 0.8, 0], fov: 32 },
};

export default function setup(ctx) {
  const { THREE, scene, camera, renderer, controls, gui } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const num = (k, def) => (url.has(k) ? +url.get(k) : def);

  const params = {
    kontur: 1.6,
    ruch: url.get('ruch') === 'pokaz' || MOVES[url.get('ruch')] ? url.get('ruch') : 'pokaz',
    ekran: SCREEN_MODES[url.get('ekran')] ? url.get('ekran') : 'auto',
    muzyka: url.get('muzyka') !== '0',
    kam: CAMS[url.get('kam')] ? url.get('kam') : 'scena',
    kolor: '#ffa733',
    jasnosc: 2.4,
    ziarno: 1,
    migotanie: 1,
    winieta: 1,
    bloom: 0.5,
    reflektor: 42,
    smuga: 0.1,
  };
  const prop = { ...PROP_DEF };
  for (const k of Object.keys(prop)) prop[k] = num(k, prop[k]);

  const stage = createStage(THREE, scene, renderer);
  const toonGrad = toonGradient(THREE, [0.45, 0.75, 1]);
  const screen = createScreen(THREE);

  let diva = null;
  let mic = null;
  const rebuild = () => {
    diva?.dispose();
    mic?.group.removeFromParent();
    mic?.group.traverse((o) => o.userData.toon?.dispose());
    mic?.group.traverse((o) => o.geometry?.dispose());
    mic?.dispose();
    diva = buildDivaHose(THREE, { prop, screen });
    scene.add(diva.root);
    mic = createMic(THREE, dimsHose(prop).micY);
    mic.group.position.set(0, 0, 0.36);
    scene.add(mic.group);
    toonify(THREE, stage.group, toonGrad);
    toonify(THREE, mic.group, toonGrad);
    update(ctx.clock.time);
  };

  // ------------------------------------------------------------ kamera
  const setCam = () => {
    const c = CAMS[params.kam];
    camera.position.set(...c.pos);
    controls.target.set(...c.look);
    camera.fov = c.fov;
    camera.updateProjectionMatrix();
    controls.update();
  };
  setCam();

  // ------------------------------------------------------------ postprocessing
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // kontur: najpierw normalne + głębia sceny do osobnego bufora
  const normalRT = new THREE.WebGLRenderTarget(16, 16, { depthTexture: new THREE.DepthTexture(16, 16) });
  const normalMat = new THREE.MeshNormalMaterial();
  const ink = new ShaderPass(InkShader);
  ink.uniforms.tNormal.value = normalRT.texture;
  ink.uniforms.tDepth.value = normalRT.depthTexture;
  composer.addPass(ink);
  const renderNormals = () => {
    const bg = scene.background;
    stage.cone.visible = false;
    scene.background = null;
    scene.overrideMaterial = normalMat;
    renderer.setRenderTarget(normalRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    scene.background = bg;
    stage.cone.visible = true;
    ink.uniforms.uNear.value = camera.near;
    ink.uniforms.uFar.value = camera.far;
  };
  const bloom = new UnrealBloomPass(new THREE.Vector2(1920, 1080), params.bloom, 0.5, 1.5); // próg 1,5: w kreskówce świeci tylko ekran
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  composer.addPass(film);

  // ------------------------------------------------------------ GUI
  const fP = gui.addFolder('Postać');
  fP.add(params, 'kontur', 0, 4, 0.05).name('kontur [px]').onChange((v) => (ink.uniforms.uThick.value = v));
  fP.add(prop, 'glowa', 0.6, 1.6, 0.01).name('głowa (monitor)').onFinishChange(rebuild);
  fP.add(prop, 'nogi', 0.6, 1.8, 0.01).name('nogi').onFinishChange(rebuild);
  fP.add(prop, 'tulow', 0.7, 1.5, 0.01).name('tułów').onFinishChange(rebuild);
  fP.add(prop, 'rece', 0.7, 1.5, 0.01).name('ręce').onFinishChange(rebuild);

  const fR = gui.addFolder('Ruch i ekran');
  const moveOpts = { 'pokaz (wszystko po kolei)': 'pokaz', ...Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [m.label, k])) };
  fR.add(params, 'ruch', moveOpts).name('ruch');
  const scrOpts = { 'auto (do ruchu)': 'auto', ...Object.fromEntries(Object.entries(SCREEN_MODES).map(([k, l]) => [l, k])) };
  fR.add(params, 'ekran', scrOpts).name('ekran');
  fR.add(params, 'muzyka').name('♪ muzyka').onChange((v) => (audio.enabled = v));

  const fE = gui.addFolder('Ekran – wygląd');
  fE.addColor(params, 'kolor').name('kolor fosforu').onChange((v) => screen.uniforms.uTint.value.set(v));
  fE.add(params, 'jasnosc', 0.5, 5, 0.05).name('jasność').onChange((v) => (screen.uniforms.uBright.value = v));
  fE.add(screen.uniforms.uScan, 'value', 0, 0.6, 0.01).name('linie skanowania');

  const fK = gui.addFolder('Kamera i film');
  fK.add(params, 'kam', Object.keys(CAMS)).name('ujęcie').onChange(setCam);
  fK.add(params, 'ziarno', 0, 3, 0.01).name('ziarno');
  fK.add(params, 'migotanie', 0, 3, 0.01).name('migotanie / rysy');
  fK.add(params, 'winieta', 0, 1.5, 0.01).name('winieta');
  fK.add(params, 'bloom', 0, 2, 0.01).name('poświata').onChange((v) => (bloom.strength = v));
  fK.add(params, 'reflektor', 0, 250, 1).name('reflektor').onChange((v) => (stage.spot.intensity = v));
  fK.add(params, 'smuga', 0, 0.4, 0.005).name('smuga światła').onChange((v) => (stage.cone.material.uniforms.uOpacity.value = v));
  fK.close();

  // ------------------------------------------------------------ czas
  const LAG = 0.11; // s – bezwładność frędzli, pereł, głowy
  const audio = createAudioSync({ clock: ctx.clock });
  audio.enabled = params.muzyka;
  function update(t) {
    if (!diva) return;
    const b = beatPos(t); // prawdziwe beaty piosenki (co ok. 0,403 s)
    const P = poseAt(params.ruch, b);
    const Q = poseAt(params.ruch, beatPos(t - LAG));
    diva.apply(P, Q, t);

    // ekran: gdy śpiewa – fala z nagrania wokalu; w przerwach – symbol z bieżącego ruchu
    const amp = Math.pow(vocal(t), 1.8);
    const sings = !!wordAt(t) || amp > 0.12;
    const s = screenAt(params.ruch, b);
    const auto = params.ekran === 'auto';
    const mode = auto ? (sings && !s.off ? 'fala' : s.mode) : params.ekran;
    screen.draw({ mode, u: auto ? s.u : b, b, t, look: s.look, amp });
    screen.off = auto ? s.off ?? 0 : 0;
    screen.uniforms.uTime.value = t;
    film.uniforms.uTime.value = t;
  }
  rebuild();

  return {
    update(t) {
      audio.update(t);
      update(t);
      film.uniforms.uGrain.value = params.ziarno;
      film.uniforms.uFlicker.value = params.migotanie;
      film.uniforms.uVig.value = params.winieta;
    },
    resize(size) {
      composer.setSize(size.width, size.height);
      bloom.resolution.set(size.width, size.height);
      film.uniforms.uRes.value = [size.width, size.height];
      normalRT.setSize(size.width, size.height);
      ink.uniforms.uRes.value = [size.width, size.height];
    },
    render() {
      if (ink.enabled) renderNormals();
      composer.render();
    },
    dispose() {
      audio.dispose();
      composer.dispose();
      normalRT.dispose();
      normalMat.dispose();
      toonGrad.dispose();
      disposeToon(stage.group);
      diva?.dispose();
      mic?.dispose();
      screen.dispose();
      stage.dispose();
    },
  };
}

