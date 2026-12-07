// Teledysk „Fix That”: klub THE TOKEN CLUB, diwa na scenie, muzyka, napisy, sceny pełnoekranowe.
// Kamera reżyserowana: ujęcia z panelu 🎬 „Reżyser kamery” (src/core/rezyser.js), plik dane/kamera.json.
// Parametry w adresie (do zrzutów): #21-fixthat-teledysk?diwa=0&muzyka=0&ruch=jazz&napisy=0
import { createScreen } from '../teledyski/fix-that/ekran.js';
import { createPipeline } from '../teledyski/fix-that/obraz.js';
import { buildDivaHose, dimsHose, PROP_DEF, toonGradient } from '../teledyski/fix-that/diwa-rurki.js';
import { createMic, toonify } from '../teledyski/fix-that/scena.js';
import { createClub, KLUB } from '../teledyski/fix-that/klub.js';
import { MOVES, poseAt, screenAt } from '../teledyski/fix-that/ruchy.js';
import { SONG, BEATS, LINES, PIANO_NOTES, BRASS, beatPos, markers, vocal, wordAt, wordTime, createAudioSync } from '../teledyski/fix-that/muzyka.js';
import { buildCues, createTitles } from '../teledyski/fix-that/napisy.js';
import { createZapalniczka } from '../teledyski/fix-that/sceny/zapalniczka.js';
import { createMaszyna } from '../teledyski/fix-that/sceny/maszyna.js';
import { createDirector } from '../core/rezyser.js';
import { createBrassTrack } from '../teledyski/fix-that/dety-panel.js';
import { createChoreoTrack } from '../teledyski/fix-that/choreografia-panel.js';
import savedShots from '../teledyski/fix-that/dane/kamera.json';

export const meta = {
  title: 'Fix That · teledysk',
  opis: 'Diwa AI w jazzowym klubie z lat 20. bez litości roastuje ludzi.',
  order: 21,
  background: 0x060403,
  frame: { width: 1920, height: 1080 },
  duration: SONG,
  markers: markers(),
  audio: '/assets/fix-that/fix-that.mp3',
};

const D = KLUB.diva;
const SH = KLUB.stageH;

// ------------------------------------------------------------ intro: przejazd kamery 0–12 s (w propozycji ujęć)
// Pianino gra solo do ok. 5,5 s (wtedy wchodzi zespół), śpiew od 12,0 s.
// pl: true – punkt we współrzędnych pianoli.
const INTRO = [
  { t: 0, pl: true, pos: [0.3, 1.15, 1.45], look: [0.02, 0.92, 0.25], fov: 32 },
  { t: 5.4, pl: true, pos: [0.85, 1.22, 1.75], look: [0, 0.88, 0.2], fov: 36 },
  { t: 7.6, pos: [-2.9, 2.2, 5.3], look: [0.4, 0.8, 1.6], fov: 42 },
  { t: 9.3, pos: [0.25, 1.85, 5.2], look: [0, 1.15, -1], fov: 36 },
  { t: 12.0, pos: [0.45, 1.3, 2.5], look: [0, SH + 0.62, D.z], fov: 33 },
];
const nearBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
const LIGHTS_ON = nearBeat(9.3); // reflektory trafiają w scenę
// propozycja ujęć: po intro na każdą linijkę cięcie na kolejny kadr z tej listy (do poprawienia w panelu)
const PROPOSE_CYCLE = [
  { pos: [0.35, SH + 0.85, D.z + 1.25], look: [0, SH + 0.75, D.z], fov: 32 }, // diwa
  { pos: [0.4, 2.7, 9.0], look: [0, 1.5, -1], fov: 40 }, // sala
  { pos: [1.7, 0.95, 3.4], look: [0, 1.05, D.z], fov: 36 }, // stolik
  { pos: [0.5, 1.35, 2.4], look: [0, SH + 0.55, D.z], fov: 34 }, // scena
  { pos: [5.2, 2.1, 1.4], look: [0, 1.1, 0.2], fov: 38 }, // bok
];

export default function setup(ctx) {
  const { THREE, scene, camera, controls, gui, renderer } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const num = (k, d) => (url.has(k) && !isNaN(+url.get(k)) ? +url.get(k) : d);
  const zapalniczkaGrainDefault = 1.8;
  const maszynaGrainDefault = 1.8;
  const params = {
    diwa: url.get('diwa') !== '0',
    // domyślnie ruchy z choreografii (panel „Choreografia diwy”, dane/choreografia.json); ?ruch=… – jeden ruch w pętli
    ruch: MOVES[url.get('ruch')] || url.get('ruch') === 'pokaz' ? url.get('ruch') : 'choreo',
    choreoPanel: url.get('choreo') === '1', // panel choreografii (M wstawia ruch)
    muzyka: url.get('muzyka') !== '0',
    napisy: url.get('napisy') !== '0',
    sceny: url.get('sceny') !== '0',
    detyPanel: url.get('dety') === '1', // panel znaczników mocy dęciaków
    reflektory: 120,
    plama: 30,
    smugi: 0.04,
    snop: 0.07,
    mgla: 0.035,
    kontur: 1.6,
    ziarno: 1,
    migotanie: 1,
    winieta: 1,
    bloom: 0.55,
    ziarnoZapalniczka: num('ziarnoZap', zapalniczkaGrainDefault),
    ziarnoMaszyna: num('ziarnoMasz', maszynaGrainDefault),
  };

  const club = createClub(THREE, { scene, renderer, pianoNotes: PIANO_NOTES, beatPos, brass: BRASS, beats: BEATS });
  // moc dęciaków ze znaczników (panel „Dęciaki – moc”, dane/dety-moc.json)
  const brassTrack = createBrassTrack(ctx, { onChange: (list) => club.dety.setMarks(list) });
  club.dety.setMarks(brassTrack.list);
  brassTrack.visible = params.detyPanel;
  const choreo = createChoreoTrack(ctx);
  choreo.visible = params.choreoPanel;
  const moveMode = () => (params.ruch === 'choreo' ? choreo.track : params.ruch);
  const screen = createScreen(THREE);
  const AMBER = screen.uniforms.uTint.value.getHex();
  const toonGrad = toonGradient(THREE, [0.45, 0.75, 1]);

  // diwa na scenie (kotwica = miejsce na deskach)
  const anchor = new THREE.Group();
  anchor.position.set(D.x, SH, D.z);
  scene.add(anchor);
  const diva = buildDivaHose(THREE, { prop: PROP_DEF, screen });
  anchor.add(diva.root);
  const mic = createMic(THREE, dimsHose(PROP_DEF).micY);
  mic.group.position.set(0, 0, 0.36);
  anchor.add(mic.group);
  toonify(THREE, mic.group, toonGrad);

  const titles = createTitles(THREE, { club, KLUB, camera, scene, LINES, cues: buildCues({ LINES, wordTime, BEATS }) });
  club.noInk.push(...titles.noInk);
  // sceny pełnoekranowe (poza klubem): w swoim oknie czasu renderują się zamiast klubu
  const zapalniczka = createZapalniczka(THREE, { renderer, LINES, wordTime, BEATS });
  const maszyna = createMaszyna(THREE, { renderer, LINES, wordTime });
  const cutaways = [zapalniczka, maszyna];
  let cut = null;
  const pipe = createPipeline(THREE, { renderer, scene, camera, noInk: club.noInk, bloom: { strength: params.bloom, radius: 0.55, threshold: 1.4 } });

  // punkty ujęć (pianola – z jej współrzędnych na świat)
  club.pianola.group.updateMatrixWorld(true);
  const W = (c, k) => {
    const v = new THREE.Vector3(...c[k]);
    return c.pl ? club.pianola.group.localToWorld(v) : v;
  };
  // ------------------------------------------------------------ reżyser kamery (panel jak w Pure Absurdity)
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const shotOf = (c, t, move) => ({ t: r3(t), pos: W(c, 'pos').toArray().map(r3), look: W(c, 'look').toArray().map(r3), fov: c.fov, move });
  /** propozycja: przejazd intro, potem na każdą linijkę cięcie na kolejny kadr z PROPOSE_CYCLE */
  function proposeShots() {
    const shots = INTRO.map((k, i) => shotOf(k, k.t, i === 0 ? 'stop' : 'smooth'));
    LINES.forEach((l, i) => {
      if (l.start < INTRO[INTRO.length - 1].t + 1) return; // pierwsze wersy – zostaje ujęcie końca intro
      shots.push(shotOf(PROPOSE_CYCLE[i % PROPOSE_CYCLE.length], Math.max(0, l.start - 0.1), 'cut'));
    });
    return shots;
  }
  const director = createDirector(ctx, {
    saved: savedShots,
    saveUrl: '/__fixthat-kamera',
    lsKey: 'kamera-fixthat',
    direct(pos, look, fov) {
      camera.position.copy(pos);
      controls.target.copy(look);
      camera.lookAt(look);
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
    propose: proposeShots,
  });
  director.visible = false; // otwierany przyciskiem 🎬 Reżyseruj (directing)
  director.update(0);

  const audio = createAudioSync({ clock: ctx.clock });
  audio.enabled = params.muzyka;

  // ------------------------------------------------------------ GUI
  const fD = gui.addFolder('Diwa');
  fD.add(params, 'diwa').name('na scenie').onChange((v) => (anchor.visible = v));
  const moveOpts = { 'choreografia (panel)': 'choreo', 'pokaz (wszystko po kolei)': 'pokaz', ...Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [m.label, k])) };
  fD.add(params, 'ruch', moveOpts).name('ruch');
  fD.add(params, 'choreoPanel').name('panel choreografii (M)').onChange((v) => (choreo.visible = v));
  fD.add(params, 'napisy').name('napisy').onChange((v) => !v && titles.update(-1));
  fD.add(params, 'sceny').name('sceny pełnoekranowe');
  const fC = gui.addFolder('Sceny pełnoekranowe');
  const setGrain = () => {
    zapalniczka.film.uniforms.uGrain.value = params.ziarnoZapalniczka;
    maszyna.film.uniforms.uGrain.value = params.ziarnoMaszyna;
  };
  setGrain();
  fC.add(params, 'ziarnoZapalniczka', 0, 4, 0.05).name('ziarno – zapalniczka').onChange(setGrain);
  fC.add(params, 'ziarnoMaszyna', 0, 4, 0.05).name('ziarno – maszyna').onChange(setGrain);
  const fB = gui.addFolder('Sekcja dęta');
  fB.add(club.dety.params, 'bujanie', 0, 2, 0.05).name('bujanie');
  fB.add(club.dety.params, 'dmuchanie', 0, 3, 0.05).name('dmuchanie – siła');
  fB.add(club.dety.params, 'czestosc', { 'tylko ataki z nagrania': 0, 'co 2 beaty': 0.5, 'co beat': 1, 'co pół beatu': 2 })
    .name('czary – częstość')
    .onChange(() => club.dety.setMarks());
  fB.add(club.dety.params, 'nutki').name('nutki');
  fB.add(club.dety.group, 'visible').name('widoczna');
  fB.add(params, 'detyPanel').name('panel mocy (1/2/3)').onChange((v) => (brassTrack.visible = v));
  if (!params.detyPanel) fB.close();
  const fS = gui.addFolder('Światło i dym');
  fS.add(params, 'reflektory', 0, 400, 1).name('reflektory prowadzące').onChange((v) => club.follow.forEach((s) => (s.intensity = v)));
  fS.add(params, 'plama', 0, 120, 1).name('światło sceny').onChange((v) => (club.wash.intensity = v));
  fS.add(params, 'smugi', 0, 0.3, 0.005).name('smugi reflektorów').onChange((v) => club.followBeams.forEach((b) => (b.material.uniforms.uOpacity.value = v)));
  fS.add(params, 'snop', 0, 0.3, 0.005).name('snop rzutnika').onChange((v) => (club.beams[club.beams.length - 1].material.uniforms.uOpacity.value = v));
  fS.add(params, 'mgla', 0, 0.1, 0.001).name('mgła (dym w głąb)').onChange((v) => (scene.fog.density = v));
  const fO = gui.addFolder('Obraz');
  fO.add(params, 'kontur', 0, 4, 0.05).name('kontur [px]').onChange((v) => (pipe.ink.uniforms.uThick.value = v));
  fO.add(params, 'bloom', 0, 2, 0.01).name('poświata').onChange((v) => (pipe.bloom.strength = v));
  fO.add(params, 'ziarno', 0, 3, 0.01).name('ziarno');
  fO.add(params, 'migotanie', 0, 3, 0.01).name('migotanie / rysy');
  fO.add(params, 'winieta', 0, 1.5, 0.01).name('winieta');
  fO.close();

  // ------------------------------------------------------------ czas
  const LAG = 0.11;
  const head = new THREE.Vector3();
  function update(t) {
    cut = params.sceny ? cutaways.find((c) => c.active(t)) ?? null : null;
    cut?.update(t);
    brassTrack.update(t);
    choreo.update(t);
    club.update(t);
    director.update(t);
    // wejście świateł w intro: reflektory prowadzące gasną do LIGHTS_ON, potem trzask i pełne światło
    const lightK = THREE.MathUtils.clamp((t - LIGHTS_ON) / 0.08, 0, 1);
    club.follow.forEach((s) => (s.intensity = params.reflektory * lightK));
    club.followBeams.forEach((bm) => (bm.material.uniforms.uOpacity.value = params.smugi * lightK));
    club.wash.intensity = params.plama * (0.25 + 0.75 * lightK);
    const tv = params.napisy ? titles.update(t) : null;
    if (params.diwa) {
      const b = beatPos(t);
      const mm = moveMode();
      diva.apply(poseAt(mm, b), poseAt(mm, beatPos(t - LAG)), t);
      const amp = Math.pow(vocal(t), 1.8);
      const s = screenAt(mm, b);
      const mode = tv?.mode ?? ((wordAt(t) || amp > 0.12) && !s.off ? 'fala' : s.mode);
      screen.draw({ mode, u: s.u, b, t, look: s.look, amp, text: tv?.text, t0: tv?.t0 });
      screen.uniforms.uTint.value.set(tv?.tint ?? AMBER); // napis może mieć własny kolor fosforu (np. zielone AI)
      // ekran diwy świeci od początku klipu (Clawd w ciemnej sali) – bez włączania z intro
      screen.off = s.off ?? 0;
      screen.uniforms.uTime.value = t;
      // reflektory prowadzące trzymają diwę (punkt w okolicy tułowia)
      diva.root.getWorldPosition(head);
      club.aim(head.setY(SH + 0.6));
    }
    pipe.setTime(t);
    pipe.film.uniforms.uGrain.value = params.ziarno;
    pipe.film.uniforms.uFlicker.value = params.migotanie;
    pipe.film.uniforms.uVig.value = params.winieta;
  }

  return {
    audio,
    get directing() {
      return director.visible;
    },
    set directing(v) {
      director.visible = !!v;
    },
    marks: () => director.shots,
    update(t) {
      audio.update(t);
      update(t);
    },
    resize: (size) => {
      pipe.resize(size);
      cutaways.forEach((c) => c.resize(size));
    },
    render: () => (cut ? cut.render() : pipe.render()),
    dispose() {
      audio.dispose();
      director.dispose();
      brassTrack.dispose();
      choreo.dispose();
      pipe.dispose();
      cutaways.forEach((c) => c.dispose());
      titles.dispose();
      club.dispose();
      screen.dispose();
      mic.dispose();
      diva.dispose();
      toonGrad.dispose();
    },
  };
}
