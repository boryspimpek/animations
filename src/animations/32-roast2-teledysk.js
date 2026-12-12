// "Roast 2": the robot comic's second set – a separate video copied from 31-roast-teledysk (which stays untouched),
// same club but richer (stage, curtains, speakers, neons, audience). New text (12.12): voice + laughs mixed into
// assets/roast-2/roast-2.mp3 (muzyka.js), 1:31 – longer than 1:30 on purpose (YouTube: a video, not a short).
// Oś czasu (🎬): sceny, ujęcia kamery (K), momenty występu; ⚙ – klub, obraz, dymki, robot, występ.
// Sceny: lista w createScenes (pierwsza = startowa); nowa scena = plik w src/teledyski/roast-2/sceny/ + defineScene.
// Parametry w adresie (do zrzutów): #32-roast2-teledysk?muzyka=0&sceny=0
import { SONG, BEATS, LINES, nearestBeat, beatIndex, markers, createAudioSync } from '../teledyski/roast-2/muzyka.js';
import { createKlub, MOMENTY as M_KLUB } from '../teledyski/roast-2/sceny/klub.js';
import { createCrowd, MOC, MOC_KOLORY } from '../teledyski/roast-2/publicznosc.js';
import { createTimeline } from '../core/os.js';
import { createScenes, defineScene, momentsOf } from '../core/sceny.js';
import { createDirector } from '../core/rezyser.js';
import { createSettings } from '../core/ustawienia.js';
import os from '../teledyski/roast-2/dane/os.json';
import osOryginal from '../teledyski/roast-2/dane/oryginal/os.json';
import ustawienia from '../teledyski/roast-2/dane/ustawienia.json';
import ustawieniaOryginal from '../teledyski/roast-2/dane/oryginal/ustawienia.json';
import { asset } from '../core/tryb.js';

export const meta = {
  title: 'Roast 2 · music video',
  opis: 'The robot comic is back on stage: a new set in a better club.',
  order: 32,
  background: 0x07060c,
  frame: { width: 1920, height: 1080 },
  duration: SONG,
  markers: markers(),
  audio: asset('assets/roast-2/roast-2.mp3'),
};

export default function setup(ctx) {
  const { THREE, scene, camera, controls, renderer } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const params = {
    muzyka: url.get('muzyka') !== '0',
    sceny: url.get('sceny') !== '0',
  };

  // ------------------------------------------------------------ ustawienia (⚙) i oś czasu (🎬)
  const settings = createSettings(ctx, { utwor: 'roast-2', dane: ustawienia, oryginal: ustawieniaOryginal });
  const timeline = createTimeline(ctx, { utwor: 'roast-2', dane: os, oryginal: osOryginal, song: { BEATS, LINES, nearestBeat, beatIndex }, duration: SONG });
  // momenty (pas „⏱ momenty”; przesunięcie przebudowuje teledysk w tej samej chwili): { 'scena.nazwa': sekundy }
  const M = timeline.moments([...momentsOf('klub', M_KLUB)]);
  // moc widowni (jak dęciaki w Fix That): od znacznika do następnego, przed pierwszym – cisza; 1 / 2 / 3 wstawia
  const crowd = createCrowd();
  const crowdMarks = (tr) => crowd.setMarks(tr.marks.map((m) => ({ t: m.t, moc: m.wartosc })));
  const crowdTrack = timeline.stateTrack({
    id: 'widownia', label: '😂 crowd', values: MOC, start: 'cisza',
    keys: { Digit1: 'cisza', Digit2: 'smiech', Digit3: 'ryk', Numpad1: 'cisza', Numpad2: 'smiech', Numpad3: 'ryk' },
    colors: MOC_KOLORY,
    onChange: crowdMarks,
  });
  crowdMarks(crowdTrack);
  const sceneMoments = (id) => Object.fromEntries(Object.keys(M).filter((k) => k.startsWith(`${id}.`)).map((k) => [k.slice(id.length + 1), M[k]]));

  // ------------------------------------------------------------ sceny (pas „🎞 sceny”)
  const scenes = createScenes(ctx, {
    timeline,
    duration: SONG,
    wylacz: () => !params.sceny,
    shots: () => director.shots,
    momenty: () => timeline.track('momenty')?.marks ?? [],
    sceny: [
      // stała scena w głównej scenie three.js (kamera teledysku); sceny pełnoekranowe – własna scena i kamera, zob. Fix That
      defineScene({ id: 'klub', label: 'club', stala: true, build: () => createKlub(THREE, { scene, renderer, camera, settings, crowd, momenty: sceneMoments('klub'), size: ctx.size }) }),
    ],
  });

  // ------------------------------------------------------------ reżyser kamery (pas „kamera”: K zapisuje ujęcie)
  camera.position.set(0, 3.5, 12); // zanim powstanie pierwsze ujęcie: z widowni, nad głowami pierwszych rzędów
  camera.fov = 42;
  camera.updateProjectionMatrix();
  controls.target.set(0, 2.6, 0);
  camera.lookAt(controls.target);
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
  let freeCam = false; // 🎥 wolna kamera (przycisk w górnym pasku, klawisz C)

  const audio = createAudioSync({ clock: ctx.clock });
  audio.enabled = params.muzyka;
  settings.fileFolder();

  return {
    audio,
    get freeCam() {
      return freeCam;
    },
    set freeCam(v) {
      freeCam = !!v;
      if (!freeCam) ctx.clock.seek(ctx.clock.time);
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
      scenes.update(t);
      if (!freeCam) director.update(t);
      scenes.view(camera.position, controls.target, camera.fov, t);
    },
    resize: (size) => scenes.resize(size),
    render: () => scenes.render(),
    dispose() {
      audio.dispose();
      timeline.dispose();
      settings.dispose();
      scenes.dispose();
    },
  };
}
