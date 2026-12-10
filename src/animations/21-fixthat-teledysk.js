// Teledysk „Fix That”: klub THE TOKEN CLUB, diwa na scenie, muzyka, napisy, sceny pełnoekranowe.
// Oś czasu (🎬 Reżyseruj, src/core/os.js, plik dane/os.json): sceny (klub, zapalniczka, maszyna – src/core/sceny.js),
// ujęcia kamery (src/core/rezyser.js), moc dęciaków, ruchy diwy.
// Parametry w adresie (do zrzutów): #21-fixthat-teledysk?diwa=0&muzyka=0&ruch=jazz&napisy=0
import { createScreen } from '../teledyski/fix-that/ekran.js';
import { createPipeline, setLook, lookValues, WYGLADY } from '../teledyski/fix-that/obraz.js';
import { buildDivaHose, dimsHose, PROP_DEF, toonGradient } from '../teledyski/fix-that/diwa-rurki.js';
import { createMic, toonify } from '../teledyski/fix-that/scena.js';
import { createClub, KLUB } from '../teledyski/fix-that/klub.js';
import { MOVES, poseAt, screenAt } from '../teledyski/fix-that/ruchy.js';
import { SONG, BEATS, LINES, PIANO_NOTES, BRASS, beatPos, nearestBeat, beatIndex, markers, vocal, wordAt, wordTime, createAudioSync } from '../teledyski/fix-that/muzyka.js';
import { buildCues, createTitles } from '../teledyski/fix-that/napisy.js';
import { createZapalniczka, WYGLAD as WYGLAD_ZAP, MOMENTY as M_ZAP } from '../teledyski/fix-that/sceny/zapalniczka.js';
import { createMaszyna, WYGLAD as WYGLAD_MASZ, MOMENTY as M_MASZ } from '../teledyski/fix-that/sceny/maszyna.js';
import { createDirector } from '../core/rezyser.js';
import { createTimeline } from '../core/os.js';
import { createScenes, defineScene, momentsOf } from '../core/sceny.js';
import { createSettings } from '../core/ustawienia.js';
import { applyPalette, paletteFolders } from '../teledyski/fix-that/paleta.js';
import os from '../teledyski/fix-that/dane/os.json';
import osOryginal from '../teledyski/fix-that/dane/oryginal/os.json';
import ustawienia from '../teledyski/fix-that/dane/ustawienia.json';
import ustawieniaOryginal from '../teledyski/fix-that/dane/oryginal/ustawienia.json';
import { asset } from '../core/tryb.js';

export const meta = {
  title: 'Fix That · music video',
  opis: 'An AI diva in a 1920s jazz club roasts humans without mercy.',
  order: 21,
  background: 0x060403,
  frame: { width: 1920, height: 1080 },
  duration: SONG,
  markers: markers(),
  audio: asset('assets/fix-that/fix-that.mp3'),
};

const D = KLUB.diva;
const SH = KLUB.stageH;

// Intro: pianino gra solo do ok. 5,5 s (wtedy wchodzi zespół), śpiew od 12,0 s. Przejazd kamery jest w ujęciach reżysera.
// Momenty klubu (pas „⏱ momenty” na osi czasu; tu domyślne sekundy)
const M_KLUB = {
  swiatla: { t: 9.288, label: 'lights' }, // reflektory trafiają w scenę (na beacie)
};
const MOC = { normal: 'normal', mocno: 'loud', bardzo: 'very loud' }; // klucze zapisują się w os.json, podpisy – na osi

export default function setup(ctx) {
  const { THREE, scene, camera, controls, gui, renderer } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const num = (k, d) => (url.has(k) && !isNaN(+url.get(k)) ? +url.get(k) : d);
  const params = {
    diwa: url.get('diwa') !== '0',
    // domyślnie ruchy ze ścieżki „diwa” na osi czasu (M wstawia ruch); ?ruch=… – jeden ruch w pętli
    ruch: MOVES[url.get('ruch')] || url.get('ruch') === 'pokaz' ? url.get('ruch') : 'choreo',
    muzyka: url.get('muzyka') !== '0',
    napisy: url.get('napisy') !== '0',
    sceny: url.get('sceny') !== '0',
    reflektory: 120,
    plama: 60,
    smugi: 0.04,
    snop: 0.07,
    mgla: 0.035,
  };
  // wygląd obrazu każdej sceny (⚙ → Obraz – zestaw z obraz.js + poprawki); ?ziarnoZap=…&ziarnoMasz=… – ziarno z adresu
  const obraz = { klub: lookValues('klub'), zapalniczka: lookValues(WYGLAD_ZAP), maszyna: lookValues(WYGLAD_MASZ) };
  const urlGrain = { zapalniczka: num('ziarnoZap', null), maszyna: num('ziarnoMasz', null) };
  const lookOf = (id) => ({ ...obraz[id], ...(urlGrain[id] != null ? { ziarno: urlGrain[id] } : {}) });

  // ustawienia (⚙ → dane/ustawienia.json, tylko wartości różne od kodu); kolory ról przed budową sceny
  const settings = createSettings(ctx, { utwor: 'fix-that', dane: ustawienia, oryginal: ustawieniaOryginal });
  applyPalette(settings);
  const club = createClub(THREE, { scene, renderer, pianoNotes: PIANO_NOTES, beatPos, brass: BRASS, beats: BEATS });
  // ------------------------------------------------------------ oś czasu (🎬): kamera, moc dęciaków, ruchy diwy
  const timeline = createTimeline(ctx, { utwor: 'fix-that', dane: os, oryginal: osOryginal, song: { BEATS, LINES, nearestBeat, beatIndex }, duration: SONG });
  // momenty: klub i sceny pełnoekranowe (przesunięcie momentu przebudowuje teledysk w tej samej chwili)
  const M = timeline.moments([...momentsOf('klub', M_KLUB, null), ...momentsOf('zapalniczka', M_ZAP), ...momentsOf('maszyna', M_MASZ)]);
  const LIGHTS_ON = M['klub.swiatla'];
  const sceneMoments = (id) => Object.fromEntries(Object.keys(M).filter((k) => k.startsWith(`${id}.`)).map((k) => [k.slice(id.length + 1), M[k]]));
  // moc dęciaków: od znacznika do następnego (przed pierwszym normal); 1 / 2 / 3 wstawia
  const brassMarks = (tr) => club.dety.setMarks(tr.marks.map((m) => ({ t: m.t, moc: m.wartosc })));
  const brass = timeline.stateTrack({
    id: 'dety', label: '🎺 brass', values: MOC, start: 'normal',
    keys: { Digit1: 'normal', Digit2: 'mocno', Digit3: 'bardzo', Numpad1: 'normal', Numpad2: 'mocno', Numpad3: 'bardzo' },
    colors: { normal: '#55556a', mocno: '#c9963c', bardzo: '#ff6a2a' },
    onChange: brassMarks,
  });
  brassMarks(brass);
  // ruchy diwy: od znacznika (od początku ruchu) do następnego; M wstawia ruch wybrany na pasku osi
  let choreoTrack = [];
  const choreoMarks = (tr) => (choreoTrack = tr.marks.map((m) => ({ b: beatPos(m.t), ruch: m.wartosc })));
  const choreo = timeline.stateTrack({
    id: 'diwa', label: '💃 diva', values: Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, m.label])),
    insertKey: 'KeyM', choice: { label: 'move (M)', value: 'jazz' },
    onChange: choreoMarks,
  });
  choreoMarks(choreo);
  const moveMode = () => (params.ruch === 'choreo' ? choreoTrack : params.ruch);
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
  const pipe = createPipeline(THREE, { renderer, scene, camera, noInk: club.noInk, bloom: { strength: obraz.klub.poswiata, radius: 0.55, threshold: 1.4 } });

  // ------------------------------------------------------------ sceny: klub (stały) i sceny pełnoekranowe w swoich blokach
  const withLook = (id, s) => {
    setLook(s.pipe, lookOf(id));
    return s;
  };
  const scenes = createScenes(ctx, {
    timeline,
    duration: SONG,
    wylacz: () => !params.sceny,
    shots: () => director.shots,
    momenty: () => timeline.track('momenty')?.marks ?? [],
    sceny: [
      defineScene({ id: 'klub', label: 'club', stala: true, build: () => ({ render: () => pipe.render() }) }),
      defineScene({ id: 'zapalniczka', label: 'lighter', build: () => withLook('zapalniczka', createZapalniczka(THREE, { renderer, LINES, wordTime, BEATS, momenty: sceneMoments('zapalniczka') })) }),
      defineScene({ id: 'maszyna', label: 'typewriter', build: () => withLook('maszyna', createMaszyna(THREE, { renderer, LINES, wordTime, momenty: sceneMoments('maszyna') })) }),
    ],
  });

  // ------------------------------------------------------------ reżyser kamery (ścieżka „kamera” na osi czasu)
  const director = createDirector(ctx, {
    timeline,
    scenes,
    shots: timeline.dane.kamera ?? [],
    fallback: osOryginal.kamera ?? [],
    direct(pos, look, fov) {
      camera.position.copy(pos);
      controls.target.copy(look);
      camera.lookAt(look);
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
  });
  director.update(0);
  let freeCam = false; // 🎥 wolna kamera (przycisk w górnym pasku, klawisz C)

  const audio = createAudioSync({ clock: ctx.clock });
  audio.enabled = params.muzyka;

  // ------------------------------------------------------------ GUI
  const fD = gui.addFolder('Diva');
  fD.add(params, 'diwa').name('on stage').onChange((v) => (anchor.visible = v));
  const moveOpts = { 'choreography (timeline)': 'choreo', 'showcase (all moves in turn)': 'pokaz', ...Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [m.label, k])) };
  fD.add(params, 'ruch', moveOpts).name('move');
  fD.add(params, 'napisy').name('lyrics cards').onChange((v) => !v && titles.update(-1));
  fD.add(params, 'sceny').name('full-screen scenes');
  // ustawienia (⚙ → zapis do dane/ustawienia.json, tylko wartości różne od kodu)
  settings.folder('dety', 'Brass section', club.dety, {
    'params.bujanie': { label: 'bobbing', min: 0, max: 2, step: 0.05 },
    'params.dmuchanie': { label: 'blowing – strength', min: 0, max: 3, step: 0.05 },
    'params.czestosc': {
      label: 'bells – pulse rate',
      options: { 'only attacks from the recording': 0, 'every 2 beats': 0.5, 'every beat': 1, 'every half beat': 2 },
      onChange: () => club.dety.setMarks(),
    },
    'params.nutki': { label: 'music notes' },
    'group.visible': { label: 'visible' },
  });
  settings.folder('swiatlo', 'Light and smoke', { params, rampa: club.rampa }, {
    'params.reflektory': { label: 'follow spots', min: 0, max: 400, step: 1, onChange: (v) => club.follow.forEach((s) => (s.intensity = v)) },
    'params.plama': { label: 'stage wash', min: 0, max: 120, step: 1, onChange: (v) => (club.wash.intensity = v) },
    'params.smugi': { label: 'spotlight beams', min: 0, max: 0.3, step: 0.005, onChange: (v) => club.followBeams.forEach((b) => (b.material.uniforms.uOpacity.value = v)) },
    'params.snop': { label: 'projector beam', min: 0, max: 0.3, step: 0.005, onChange: (v) => (club.beams[club.beams.length - 1].material.uniforms.uOpacity.value = v) },
    'params.mgla': { label: 'fog (smoke in depth)', min: 0, max: 0.1, step: 0.001, onChange: (v) => (scene.fog.density = v) },
    'rampa.szansa': { label: 'footlights – bulbs flashing per beat', min: 0, max: 1, step: 0.05 },
    'rampa.blysk': { label: 'footlights – flash strength', min: 0, max: 2, step: 0.05 },
    'rampa.tlo': { label: 'footlights – glow between flashes', min: 0, max: 1, step: 0.05 },
  });
  // obraz: folder na scenę, „wygląd” wstawia zestaw z obraz.js (WYGLADY), suwaki go poprawiają
  const fObraz = gui.addFolder('Picture');
  const LOOK_DEFS = {
    kontur: { label: 'outline [px]', min: 0, max: 4, step: 0.05 },
    poswiata: { label: 'glow', min: 0, max: 2, step: 0.01 },
    ziarno: { label: 'grain', min: 0, max: 4, step: 0.01 },
    migotanie: { label: 'flicker / scratches', min: 0, max: 3, step: 0.01 },
    winieta: { label: 'vignette', min: 0, max: 1.5, step: 0.01 },
    czb: { label: 'black and white', min: 0, max: 1, step: 0.01 },
    podbarwianie: { label: 'color keep (strong colors stay)', min: 0, max: 1, step: 0.01 },
    drganie: { label: 'gate weave', min: 0, max: 2, step: 0.01 },
  };
  const lookOptions = { '— custom —': '', ...Object.fromEntries(Object.entries(WYGLADY).map(([k, w]) => [w.label, k])) };
  for (const id of ['klub', 'zapalniczka', 'maszyna']) {
    const pick = { wyglad: '' };
    let pickCtl = null;
    const match = () => {
      pick.wyglad = Object.keys(WYGLADY).find((k) => Object.entries(lookValues(k)).every(([f, v]) => Math.abs(obraz[id][f] - v) < 1e-9)) ?? '';
      pickCtl?.updateDisplay();
    };
    const apply = () => {
      const live = id === 'klub' ? pipe : scenes.live(id)?.pipe;
      if (live) setLook(live, lookOf(id));
      match();
    };
    const el = settings.folder(`obraz.${id}`, { klub: 'club', zapalniczka: 'lighter', maszyna: 'typewriter' }[id], obraz[id], LOOK_DEFS, { parent: fObraz, onChange: apply });
    pickCtl = el.add(pick, 'wyglad', lookOptions).name('look').onChange((k) => {
      if (k) for (const [f, v] of Object.entries(lookValues(k))) settings.set(`obraz.${id}`, f, v);
    });
    el.$children.prepend(pickCtl.domElement); // wybór zestawu na górze folderu
    match();
  }
  setLook(pipe, lookOf('klub'));
  paletteFolders(settings, gui);
  settings.fileFolder();

  // ------------------------------------------------------------ czas
  const LAG = 0.11;
  const head = new THREE.Vector3();
  function update(t) {
    scenes.update(t); // scena widoczna w chwili t (sceny pełnoekranowe liczą tu swój stan)
    club.update(t);
    if (!freeCam) director.update(t); // 🎥 wolna kamera: myszka zamiast ujęć
    scenes.view(camera.position, controls.target, camera.fov, t); // scena z własną kamerą przejmuje widok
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
  }

  return {
    audio,
    get freeCam() {
      return freeCam;
    },
    set freeCam(v) {
      freeCam = !!v;
      if (!freeCam) ctx.clock.seek(ctx.clock.time); // od razu wróć do ujęcia (też na pauzie)
    },
    get directing() {
      return timeline.visible;
    },
    set directing(v) {
      timeline.visible = v;
    },
    marks: () => director.shots,
    update(t) {
      audio.update(t);
      update(t);
    },
    resize: (size) => {
      pipe.resize(size);
      scenes.resize(size);
    },
    render: () => scenes.render(),
    dispose() {
      audio.dispose();
      timeline.dispose();
      settings.dispose();
      pipe.dispose();
      scenes.dispose();
      titles.dispose();
      club.dispose();
      screen.dispose();
      mic.dispose();
      diva.dispose();
      toonGrad.dispose();
    },
  };
}
