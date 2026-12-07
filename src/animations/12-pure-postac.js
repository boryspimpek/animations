// Warsztat postaci: bohater (Ludzik) na kawałku chodnika, każda akcja z teledysku w pętli.
// Parametry w adresie (do zrzutów): #12-pure-postac?akcja=rzut&styl=papier
import { SONG, beat, markers, createAudioSync, BEAT_SEC } from '../teledyski/pure-absurdity/muzyka.js';
import { STYLES, STYLE_OPTIONS, createStyleKit } from '../teledyski/pure-absurdity/styl.js';
import { createView } from '../teledyski/pure-absurdity/kamera.js';
import { createHero, kf, ballFlight, paperBallGeometry } from '../teledyski/pure-absurdity/postac.js';

export const meta = { title: 'Pure Absurdity · warsztat postaci', order: 12, background: 0x0b1a33, duration: SONG, markers: markers() };

const STEP = 0.78;
const LOOP = 8; // długość pętli akcji w beatach (8 beatów ≈ 3,2 s)

// Akcje z teledysku. u = postęp w pętli 0..1, b = beat(t). Zwracają parametry pozy (+ zdarzenia rekwizytów).
const ACTIONS = {
  chod: { label: 'Chód', fn: () => ({}) },
  gora: {
    label: 'Patrzy w górę (neon)',
    fn: (u) => ({ look: kf(u, [[0, 0], [0.15, 1], [0.65, 1], [0.8, 0]]) }),
  },
  bonk: {
    label: 'Oberwanie samolotem',
    fn: (u) => {
      const d = u - 0.3;
      const nod = d > 0 ? Math.exp(-d * 9) * Math.sin(Math.min(1, d * 12) * Math.PI * 0.5) : 0;
      return { nod: nod * 1.3, lean: -nod * 0.12, plane: u };
    },
  },
  czyta: {
    label: 'Czyta instrukcję',
    fn: (u) => ({ read: kf(u, [[0, 0], [0.15, 1], [0.8, 1], [0.95, 0]]) }),
  },
  rzut: {
    label: 'Rzut instrukcją przez ramię',
    fn: (u) => ({
      read: kf(u, [[0, 1], [0.3, 1], [0.32, 0]]),
      throwP: u >= 0.3 && u <= 0.7 ? (u - 0.3) / 0.4 : -1,
      paper: u < 0.5,
      flyBack: u,
    }),
  },
  lapie: {
    label: 'Łapie kartkę (wraca z wiatrem)',
    fn: (u) => ({
      reach: kf(u, [[0, 0], [0.22, 0], [0.36, 1], [0.44, 0.5], [0.52, 0]]),
      read: kf(u, [[0.38, 0], [0.52, 1], [0.85, 1], [0.97, 0]]),
      paper: u > 0.39 && u < 0.97,
      look: kf(u, [[0.1, 0], [0.25, 0.35], [0.4, 0]]),
      flyIn: u,
    }),
  },
  kulka: {
    label: 'Zgniata instrukcję w kulkę i rzuca przed siebie',
    fn: (u) => ({
      read: kf(u, [[0, 0], [0.1, 1], [0.2, 1], [0.24, 0]]), // zerka do instrukcji
      crumple: u >= 0.2 && u < 0.62 ? (u - 0.2) / 0.3 : 0,
      throwFwd: u >= 0.5 && u <= 0.75 ? (u - 0.5) / 0.25 : -1,
      ballOut: u, // wyrzut przy u = 0.5 + 0.25·0.55
    }),
  },
  taniec: { label: 'Taniec (cień)', stand: true, fn: (u, b) => ({ dance: 1, danceBeat: b.bp / 2 }) },
  spiew: { label: 'Śpiewa (stoi, do kamery)', stand: true, face: true, fn: () => ({ look: 0.15 }) },
};

export default function setup(ctx) {
  const { THREE, scene, gui, controls } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const params = {
    styl: STYLES[url.get('styl')] ? url.get('styl') : 'blueprint',
    luz: 1,
    akcja: ACTIONS[url.get('akcja')] ? url.get('akcja') : 'chod',
    idzie: url.get('idzie') !== '0',
    obrot: false,
    muzyka: false,
  };

  const kit = createStyleKit(THREE, ctx);
  const view = createView(ctx, kit);
  ctx.camera.fov = 35;
  view.zoom = +(url.get('zoom') ?? 0.78); // ?zoom=0.25 – zbliżenie
  view.setMode('free');

  // ------------------------------------------------------------ kawałek chodnika (diorama)
  const stand = new THREE.Group();
  scene.add(stand);
  const W = 10;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, 4.2), null);
  soil.position.set(0, -0.95, 0.4);
  stand.add(kit.reg(soil, 'soil'));
  const slabs = new THREE.Group();
  stand.add(slabs);
  const slabGeo = new THREE.BoxGeometry(1.46, 0.25, 2.7);
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(slabGeo, null);
    s.position.set(-W / 2 + 0.75 + i * 1.5, -0.125, -0.15);
    slabs.add(kit.reg(s, 'slab', { cast: false }));
  }
  const curb = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, 0.25), null);
  curb.position.set(0, -0.1, 1.32);
  stand.add(kit.reg(curb, 'curb'));
  const road = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 1.0), null);
  road.position.set(0, -0.2, 1.95);
  stand.add(kit.reg(road, 'road', { cast: false }));
  // ścianka z tyłu, żeby było widać cienie
  const wall = new THREE.Mesh(new THREE.BoxGeometry(W, 3.2, 0.3), null);
  wall.position.set(0, 1.6, -1.65);
  stand.add(kit.reg(wall, 'building', { tint: 0 }));
  // przycinanie płyt chodnika do szerokości dioramy
  const clipL = new THREE.Plane(new THREE.Vector3(1, 0, 0), W / 2);
  const clipR = new THREE.Plane(new THREE.Vector3(-1, 0, 0), W / 2);
  ctx.renderer.localClippingEnabled = true;
  const clipSlabs = () => {
    slabs.children.forEach((s) => (s.material.clippingPlanes = [clipL, clipR]));
    kit.edgeMat.clippingPlanes = [clipL, clipR];
  };

  // ------------------------------------------------------------ bohaterowie
  const hero = (() => {
    const h = createHero(THREE, kit);
    scene.add(h.group);
    // kartka do rzucania / łapania
    const fly = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55), null);
    kit.reg(fly, 'paper', { edges: true });
    fly.visible = false;
    scene.add(fly);
    // papierowy samolocik
    const plane = new THREE.Group();
    const wingGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(-0.25, 0.02, 0.2), new THREE.Vector3(-0.25, 0, 0),
      new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(-0.25, 0, 0), new THREE.Vector3(-0.25, 0.02, -0.2),
      new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(-0.25, 0, 0), new THREE.Vector3(-0.25, -0.1, 0),
    ]);
    wingGeo.computeVertexNormals();
    plane.add(kit.reg(new THREE.Mesh(wingGeo, null), 'paper', { edges: false }));
    plane.visible = false;
    scene.add(plane);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2), null);
    blob.position.y = 0.015;
    blob.scale.set(1.3, 1, 0.6);
    h.group.add(kit.reg(blob, 'blob', { edges: false, cast: false }));
    // rzucona kulka
    const ball = new THREE.Mesh(paperBallGeometry(THREE), null);
    kit.reg(ball, 'paper', { edges: true });
    ball.visible = false;
    scene.add(ball);
    return { h, fly, plane, blob, ball };
  })();

  // ------------------------------------------------------------ GUI
  const audio = createAudioSync({ clock: ctx.clock });
  const applyStyle = () => {
    kit.apply(params.styl);
    view.applyStyle();
    clipSlabs();
    hero.blob.visible = kit.S.blobOpacity > 0;
    // dwie "latarnie" nad dioramą, pozostałe światła latarni poza sceną
    const L = kit.lights.lampLights;
    L[0].position.set(-2.8, 3.2, 1.3);
    L[1].position.set(2.8, 3.2, 1.3);
    L[2].position.set(0, -80, 0);
    L[3].position.set(0, -80, 0);
    L.forEach((l) => (l.intensity *= 0.6));
  };
  applyStyle();

  const actOpts = Object.fromEntries(Object.entries(ACTIONS).map(([k, a]) => [a.label, k]));
  gui.add(params, 'akcja', actOpts).name('akcja');
  gui.add(params, 'idzie').name('idzie (bieżnia)');
  gui.add(params, 'luz', 0, 1.5, 0.01).name('luz w chodzie');
  gui.add(params, 'styl', STYLE_OPTIONS).name('styl').onChange(applyStyle);
  gui.add(params, 'obrot').name('kamera krąży').onChange((v) => (controls.autoRotate = v));
  gui.add(params, 'muzyka').name('♪ muzyka').onChange((v) => (audio.enabled = v));
  controls.autoRotateSpeed = 1.2;

  const target = new THREE.Vector3(0, 1.0, 0);

  return {
    update(t) {
      audio.update(t);
      const st = t % SONG;
      const b = beat(st);
      const A = ACTIONS[params.akcja];
      const walking = params.idzie && !A.stand && b.bp > 0 ? 1 : 0;
      const u = b.bp > 0 ? ((b.bp % LOOP) + LOOP) % LOOP / LOOP : 0;
      const loopSec = LOOP * BEAT_SEC;
      const speed = walking ? STEP / (2 * BEAT_SEC) : 0; // jednostki/s przy kroku co drugi beat
      const extra = A.fn(u, b);

      // bieżnia: płyty jadą pod nogami
      const dist = walking ? b.steps * STEP : 0;
      slabs.position.x = -(dist % 1.5);

      {
        const { h, fly, plane, ball } = hero;
        const x = 0;
        h.group.position.set(x, 0, 0.1);
        h.group.rotation.y = A.face ? -0.9 : 0;
        h.pose({
          walk: walking,
          phase: Math.PI * b.steps,
          swag: params.luz,
          ...extra,
        });

        // kartka wyrzucona do tyłu: łuk, koziołki, ląduje płasko i odjeżdża z chodnikiem
        fly.visible = false;
        if (extra.flyBack !== undefined && extra.flyBack > 0.5) {
          const tau = (extra.flyBack - 0.5) * loopSec;
          const tLand = 0.62;
          const tt = Math.min(tau, tLand);
          const y = Math.max(0.02, 2.05 + 2.4 * tt - 6.4 * tt * tt);
          fly.position.set(x - 0.1 - 1.3 * tt - speed * tau, y, 0.15 + 0.4 * tt);
          if (tau < tLand) fly.rotation.set(tau * 5, 0, tau * 11);
          else fly.rotation.set(-Math.PI / 2, 0, 0.3);
          fly.visible = true;
        }
        // kartka przylatuje zza lewej, trzepocząc, prosto do ręki
        if (extra.flyIn !== undefined && extra.flyIn < 0.39) {
          const p = extra.flyIn / 0.39;
          fly.position.set(x - 4.5 + 4.95 * p, 1.0 + 1.1 * Math.sin(p * Math.PI * 0.9) + 0.15 * Math.sin(p * 20), 0.45 - 0.2 * p);
          fly.rotation.set(Math.sin(p * 17) * 0.9, p * 3, Math.cos(p * 13) * 0.7);
          fly.visible = true;
        }
        // kulka: leci łukiem przed siebie, odbija się, toczy (na bieżni odjeżdża razem z chodnikiem)
        ball.visible = false;
        const REL = 0.5 + 0.25 * 0.55;
        if (extra.ballOut !== undefined && extra.ballOut >= REL) {
          const tau = (extra.ballOut - REL) * loopSec;
          const f = ballFlight(tau, { y0: h.hipY + 0.95, vx: 3.4, vy: 2.6 });
          ball.position.set(x + 0.35 + f.x - speed * tau, f.y, 0.3);
          ball.rotation.set(0, 0, f.roll);
          ball.scale.setScalar(0.13);
          ball.visible = ball.position.x < W / 2 + 0.5 && ball.position.x > -W / 2 - 0.5;
        }
        // samolocik: wlatuje z prawej z pętlą, uderza w głowę (u = 0.3), odbija się w górę
        plane.visible = false;
        if (extra.plane !== undefined) {
          const p = extra.plane;
          const headY = h.hipY + 1.0;
          if (p < 0.3) {
            const q = p / 0.3;
            const loopA = q * Math.PI * 2;
            plane.position.set(x + 4.5 * (1 - q) + 0.25, headY + 0.6 * (1 - q) + 0.5 * Math.sin(loopA) * (1 - q), 0.15 + Math.cos(loopA) * 0.3 * (1 - q));
            plane.rotation.set(0, Math.PI, Math.sin(loopA) * 0.6 * (1 - q) - 0.1);
            plane.visible = true;
          } else if (p < 0.75) {
            const q = (p - 0.3) / 0.45;
            plane.position.set(x + 0.4 + 1.2 * q, headY + 3.2 * q, 0.15 - 1.5 * q);
            plane.rotation.set(q * 6, Math.PI * 0.8, 1.0);
            plane.scale.setScalar(1 - 0.6 * q);
            plane.visible = true;
          }
          if (p < 0.3) plane.scale.setScalar(1);
        }
      }

      view.follow(target);
    },
    resize: (s) => view.resize(s),
    render: () => view.render(),
    dispose() {
      audio.dispose();
      view.dispose();
      kit.dispose();
      controls.autoRotate = false;
    },
  };
}
