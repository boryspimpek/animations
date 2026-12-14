// Marble Run: six glass marbles race down a wooden course (hairpins, a pegboard, a vortex funnel, S-bends).
// The race is real physics (Rapier) baked once by src/teledyski/marble-run/narzedzia/bake.mjs together with the
// sound of the marbles; this module only plays it back, so scrubbing and rendering always show the same race.
// Camera: automatic follow (⚙ Camera) or shots on the timeline (🎬, K) when "auto follow" is off.
// Vertical frame 1080×1920 – a YouTube Short. URL params: #41-marble-run?zvuk=0&auto=0
import { SONG, BEATS, LINES, nearestBeat, beatIndex, createAudioSync } from '../teledyski/marble-run/muzyka.js';
import { createMarbleScene } from '../teledyski/marble-run/scene.js';
import { createAutoCam } from '../teledyski/marble-run/autocam.js';
import { FINISH, SIM } from '../teledyski/marble-run/playback.js';
import { MARBLES } from '../teledyski/marble-run/track.js';
import { createTimeline } from '../core/os.js';
import { createScenes, defineScene } from '../core/sceny.js';
import { createDirector } from '../core/rezyser.js';
import { createSettings } from '../core/ustawienia.js';
import os from '../teledyski/marble-run/dane/os.json';
import osOryginal from '../teledyski/marble-run/dane/oryginal/os.json';
import ustawienia from '../teledyski/marble-run/dane/ustawienia.json';
import ustawieniaOryginal from '../teledyski/marble-run/dane/oryginal/ustawienia.json';
import { asset } from '../core/tryb.js';

const first = FINISH.find((f) => f.t != null);
const last = [...FINISH].reverse().find((f) => f.t != null);
export const meta = {
  title: 'Marble Run',
  opis: 'Six glass marbles, one wooden track: real physics, real clacks.',
  order: 41,
  background: 0x2b2623,
  frame: { width: 1080, height: 1920 },
  duration: SONG,
  markers: {
    'Start (0:00)': 0,
    'Gate opens': Math.max(0, SIM.gate.open - 0.5),
    ...(first ? { [`Winner: ${MARBLES[first.ball].name}`]: Math.max(0, first.t - 2) } : {}),
    ...(last ? { 'Last one home': Math.max(0, last.t - 1.5) } : {}),
  },
  audio: asset('assets/marble-run/marble-run.mp3'),
};

export default function setup(ctx) {
  const { THREE, scene, camera, controls } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const settings = createSettings(ctx, { utwor: 'marble-run', dane: ustawienia, oryginal: ustawieniaOryginal });
  const timeline = createTimeline(ctx, { utwor: 'marble-run', dane: os, oryginal: osOryginal, song: { BEATS, LINES, nearestBeat, beatIndex }, duration: SONG });

  const near = camera.near;
  camera.near = 0.01;
  camera.updateProjectionMatrix();

  // ⚙ Camera
  const CAM = { auto: url.get('auto') !== '0', dist: 0.3, spread: 1.2, maxDist: 0.9, elevation: 42, funnelElevation: 64, azimuth: 155, orbit: 0, focus: 0.4, turn: 1.0, smooth: 0.28, fov: 40 };
  settings.folder('camera', 'Camera', CAM, {
    auto: { label: 'auto follow (off = timeline shots)' },
    dist: { label: 'distance [m]', min: 0.1, max: 1.5, step: 0.01 },
    spread: { label: 'back off with the pack spread', min: 0, max: 4, step: 0.05 },
    maxDist: { label: 'max distance [m]', min: 0.3, max: 4, step: 0.05 },
    elevation: { label: 'elevation [°]', min: -10, max: 85, step: 1 },
    funnelElevation: { label: 'elevation over the funnel [°]', min: 0, max: 89, step: 1 },
    azimuth: { label: 'side (0 = ahead, 180 = behind) [°]', min: -180, max: 180, step: 1 },
    orbit: { label: 'orbit [°/s]', min: -10, max: 10, step: 0.1 },
    focus: { label: 'leading group: within [m] of the leader', min: 0.05, max: 5, step: 0.05 },
    turn: { label: 'turn smoothing [s]', min: 0.2, max: 4, step: 0.05 },
    smooth: { label: 'smoothing [s]', min: 0.1, max: 2, step: 0.05 },
    fov: { label: 'lens (fov) [°]', min: 15, max: 80, step: 1 },
  });

  let world = null;
  const scenes = createScenes(ctx, {
    timeline,
    duration: SONG,
    shots: () => director.shots,
    momenty: () => timeline.track('momenty')?.marks ?? [],
    sceny: [defineScene({ id: 'tor', label: 'track', stala: true, build: () => (world = createMarbleScene(THREE, { scene, renderer: ctx.renderer, camera, settings })) })],
  });

  const autoCam = createAutoCam(THREE, CAM);
  const direct = (pos, look, fov) => {
    camera.position.copy(pos);
    controls.target.copy(look);
    camera.lookAt(look);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  const director = createDirector(ctx, { timeline, scenes, shots: timeline.dane.kamera ?? [], fallback: osOryginal.kamera ?? [], direct });
  let freeCam = false;

  const audio = createAudioSync({ clock: ctx.clock });
  audio.enabled = url.get('zvuk') !== '0';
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
      if (!freeCam) {
        if (CAM.auto || !director.update(t)) {
          const c = autoCam.at(t);
          direct(c.pos, c.look, CAM.fov);
        }
      }
      world?.update(t, controls.target);
    },
    resize: (size) => scenes.resize(size),
    render: () => scenes.render(),
    dispose() {
      camera.near = near;
      camera.updateProjectionMatrix();
      audio.dispose();
      timeline.dispose();
      settings.dispose();
      scenes.dispose();
    },
  };
}
