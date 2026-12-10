// Teledysk „__TYTUL__” (szablon z scripts/nowy.mjs): rdzeń gotowy – oś czasu (🎬 Reżyseruj: sceny, ujęcia kamery K,
// momenty, ścieżki stanu), ustawienia w ⚙ z zapisem do dane/ustawienia.json, muzyka.
// Sceny: lista w createScenes (pierwsza = startowa); nowa scena = plik w src/teledyski/__UTWOR__/sceny/ + defineScene.
// Parametry w adresie (do zrzutów): #__ID__?muzyka=0&sceny=0
import { SONG, BEATS, LINES, nearestBeat, beatIndex, markers, createAudioSync } from '../teledyski/__UTWOR__/muzyka.js';
import { createStart, MOMENTY as M_START } from '../teledyski/__UTWOR__/sceny/start.js';
import { createTimeline } from '../core/os.js';
import { createScenes, defineScene, momentsOf } from '../core/sceny.js';
import { createDirector } from '../core/rezyser.js';
import { createSettings } from '../core/ustawienia.js';
import os from '../teledyski/__UTWOR__/dane/os.json';
import osOryginal from '../teledyski/__UTWOR__/dane/oryginal/os.json';
import ustawienia from '../teledyski/__UTWOR__/dane/ustawienia.json';
import ustawieniaOryginal from '../teledyski/__UTWOR__/dane/oryginal/ustawienia.json';
import { asset } from '../core/tryb.js';

export const meta = {
  title: '__TYTUL__ · music video',
  opis: '__OPIS__',
  order: __NR__,
  background: 0x101014,
  frame: { width: 1920, height: 1080 },
  duration: SONG,
  markers: markers(),
  audio: asset('assets/__UTWOR__/__UTWOR__.mp3'),
};

export default function setup(ctx) {
  const { THREE, scene, camera, controls, renderer } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const params = {
    muzyka: url.get('muzyka') !== '0',
    sceny: url.get('sceny') !== '0',
  };

  // ------------------------------------------------------------ ustawienia (⚙) i oś czasu (🎬)
  const settings = createSettings(ctx, { utwor: '__UTWOR__', dane: ustawienia, oryginal: ustawieniaOryginal });
  const timeline = createTimeline(ctx, { utwor: '__UTWOR__', dane: os, oryginal: osOryginal, song: { BEATS, LINES, nearestBeat, beatIndex }, duration: SONG });
  // momenty (pas „⏱ momenty”; przesunięcie przebudowuje teledysk w tej samej chwili): { 'scena.nazwa': sekundy }
  const M = timeline.moments([...momentsOf('start', M_START)]);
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
      defineScene({ id: 'start', label: 'start', stala: true, build: () => createStart(THREE, { scene, renderer, camera, settings, momenty: sceneMoments('start') }) }),
    ],
  });

  // ------------------------------------------------------------ reżyser kamery (pas „kamera”: K zapisuje ujęcie)
  camera.position.set(0, 6, 10); // zanim powstanie pierwsze ujęcie
  controls.target.set(0, 0.8, 0);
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
