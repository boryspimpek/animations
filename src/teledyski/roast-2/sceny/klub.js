// Roast 2 club scene: the Roast club, richer. Room (walls, stage, bar, posters) – room.js; curtains – curtains.js;
// PA, wedges, cables, spike marks, set list, mic stand, stool, PAR truss – gear.js; neons and the LAUGH sign –
// neons.js; audience with faces, arms, phones and drinks – widownia.js. Here: lights, the followspot with its beam
// and dust, robot, speech bubbles, picture chain, ⚙ folders.
// (Roast:) reflektor ze snopem i kurzem idący za robotem. Robot mówi tekst z timingów, widownia śmieje się według
// ścieżki „😂 widownia” na osi czasu (crowd z publicznosc.js – tworzy go teledysk).
// Kadr: kamera teledysku (ujęcia reżysera, K). Stan liczony z t.
import { createKit, rng } from '../wspolne.js';
import { createRoom } from '../room.js';
import { createCurtains, CURTAINS } from '../curtains.js';
import { createGear, GEAR } from '../gear.js';
import { createNeons } from '../neons.js';
import { createShow, SHOW } from '../przedstawienie.js';
import { createRobot, ROBOT } from '../robot.js';
import { createAudience } from '../widownia.js';
import { createBubbles, DYMKI } from '../dymki.js';
import { createPipeline, OBRAZ } from '../obraz.js';
import { WIDOWNIA } from '../publicznosc.js';

export { MOMENTY } from '../przedstawienie.js';

export const KLUB = {
  widownia: 0.3, // jasność widowni (światło z sali)
  kontury: true,
  neon: 0xff2fa0, // „Stand-up”
  neon2: 0x3de0ff, // „ROBO”
  neonMic: 0xffb43d, // neon microphone (Roast 2)
  neonFace: 0xc6ff3d, // neon laughing face (Roast 2)
  laughSign: true, // LAUGH light box lights up while the house laughs
  reflektor: 2.3,
  snop: 0.32,
  snopWnetrze: 0.15, // snop i kurz, gdy kamera stoi w stożku (0 = znika, 1 = jak z zewnątrz)
  kurz: 0.35, // ilość drobinek (0 = bez kurzu, 1 = gęsto)
  kurzWielkosc: 1,
  kurzJasnosc: 1,
};

export function createKlub(THREE, { scene, renderer, camera, settings, crowd, momenty = {}, size }) {
  const group = new THREE.Group();
  scene.add(group);
  const kit = createKit(THREE);
  const { mk } = kit;
  const R = rng(3);

  // ------------------------------------------------------------ ⚙
  const P = KLUB;
  let ready = false; // ustawienia z pliku wołają onChange przy deklaracji – zanim powstaną światła
  const apply = () => {
    if (!ready) return;
    hemi.intensity = 0.08 + P.widownia * 0.75;
    rim.intensity = P.widownia * 1.5;
    kit.outlines = P.kontury;
    spot.intensity = P.reflektor;
    beam.material.uniforms.k.value = P.snop;
  };
  settings.folder('klub', 'Club', P, {
    widownia: { label: 'audience brightness', min: 0, max: 1, step: 0.01 },
    reflektor: { label: 'spotlight', min: 0, max: 5, step: 0.05 },
    snop: { label: 'light beam', min: 0, max: 1, step: 0.01 },
    snopWnetrze: { label: 'beam from inside', min: 0, max: 1, step: 0.01 },
    kurz: { label: 'dust: amount', min: 0, max: 1, step: 0.01 },
    kurzWielkosc: { label: 'dust: size', min: 0.2, max: 4, step: 0.05 },
    kurzJasnosc: { label: 'dust: brightness', min: 0, max: 3, step: 0.05 },
    kontury: { label: 'outlines' },
    neon: { label: 'neon “Stand-up”', kolor: true, przebuduj: true },
    neon2: { label: 'neon “ROBO”', kolor: true, przebuduj: true },
    neonMic: { label: 'neon microphone', kolor: true, przebuduj: true },
    neonFace: { label: 'neon laughing face', kolor: true, przebuduj: true },
    laughSign: { label: 'LAUGH sign' },
  }, { onChange: () => apply() });
  settings.folder('stageGear', 'Stage gear and curtains', GEAR, {
    wash: { label: 'coloured wash lights', min: 0, max: 4, step: 0.05 },
    beams: { label: 'PAR beams in the haze', min: 0, max: 1, step: 0.01 },
    beamsInside: { label: 'PAR beams from inside', min: 0, max: 1, step: 0.01 },
    pump: { label: 'speaker cones move', min: 0, max: 3, step: 0.05 },
  });
  settings.folder('curtains', 'Curtains', CURTAINS, {
    color: { label: 'velvet', kolor: true, przebuduj: true },
    gold: { label: 'gold (rope, trim)', kolor: true, przebuduj: true },
    tie: { label: 'tie-back height [m]', min: 1.6, max: 6, step: 0.05, przebuduj: true },
  });
  settings.folder('widownia', 'Crowd', WIDOWNIA, {
    cisza: { label: 'power: quiet', min: 0, max: 1, step: 0.01 },
    smiech: { label: 'power: laugh', min: 0, max: 2, step: 0.01 },
    ryk: { label: 'power: roar', min: 0, max: 2.5, step: 0.01 },
    narasta: { label: 'build-up [s]', min: 0, max: 2, step: 0.05 },
    opada: { label: 'calm-down [s]', min: 0, max: 3, step: 0.05 },
  }, { onChange: () => crowd.touch() });
  settings.folder('obraz', 'Picture', OBRAZ, {
    poswiata: { label: 'glow', min: 0, max: 2, step: 0.01 },
    raster: { label: 'halftone', min: 0, max: 1, step: 0.01 },
    oczko: { label: 'halftone dot [px]', min: 2, max: 14, step: 0.5 },
  });
  settings.folder('dymki', 'Speech bubbles and laughter', DYMKI, {
    dymki: { label: 'speech bubble' },
    rozmiar: { label: 'bubble size', min: 0.5, max: 1.6, step: 0.01 },
    ha: { label: '“HA!” over the crowd' },
    gestosc: { label: 'how many “HA!”', min: 0, max: 1, step: 0.01 },
  });
  settings.folder('robot', 'Robot', ROBOT, {
    gesty: { label: 'gesture strength', min: 0, max: 1.5, step: 0.01 },
    twarz: { label: 'face', kolor: true },
    disgust: { label: 'disgusted face', kolor: true },
  });
  settings.folder('wystep', 'Performance', SHOW, {
    przerwa: { label: 'roll after a pause of [s]', min: 0.5, max: 4, step: 0.05, przebuduj: true },
    jazda: { label: 'longest roll [s]', min: 0.5, max: 3, step: 0.05, przebuduj: true },
    zakres: { label: 'stage range [m]', min: 0, max: 6, step: 0.1, przebuduj: true },
    entry: { label: 'rolling on [s]', min: 0.5, max: 4, step: 0.05, przebuduj: true },
    exit: { label: 'rolling off [s]', min: 0.5, max: 5, step: 0.05, przebuduj: true },
    puenta: { label: 'punchline from laugh level', min: 0, max: 1, step: 0.01, przebuduj: true },
    smiech: { label: 'robot laughs from', min: 0, max: 1, step: 0.01 },
  });

  // ------------------------------------------------------------ tło, cienie
  const prev = { bg: scene.background, fog: scene.fog, shadows: renderer.shadowMap.enabled, type: renderer.shadowMap.type };
  scene.background = new THREE.Color(0x07060c);
  scene.fog = new THREE.Fog(0x07060c, 16, 34);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // ------------------------------------------------------------ sala: ściany, scena, kurtyny, sprzęt, neony (osobne moduły)
  const show = createShow({ crowd, momenty });
  const { glowMat } = createRoom(THREE, kit, { parent: group });
  const curtains = createCurtains(THREE, kit, { parent: group });
  // znaczniki na deskach (spike marks): 4 miejsca, w których robot staje najczęściej
  const used = {};
  for (const r of show.rolls) used[Math.round(r.x1 * 10) / 10] = (used[Math.round(r.x1 * 10) / 10] ?? 0) + 1;
  const stops = Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x]) => +x);
  const gear = createGear(THREE, kit, { parent: group, marks: stops, robotZ: ROBOT.z });
  const neons = createNeons(THREE, kit, { parent: group, P, crowd, crowdLevels: WIDOWNIA, glowMat });

  // rampa świateł
  const foot = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(2.2) });
  for (let x = -7.5; x <= 7.5; x += 1) mk(new THREE.SphereGeometry(0.07, 10, 8), foot, group, [x, 1.03, 3.17], 0).castShadow = false;

  // ------------------------------------------------------------ światło
  group.add(new THREE.AmbientLight(0x404060, 0.35));
  const hemi = new THREE.HemisphereLight(0x7a74b8, 0x120a14, 0.4);
  const rim = new THREE.DirectionalLight(0xffd9a8, 0.6);
  rim.position.set(0, 8, 0);
  rim.target.position.set(0, 0, 14);
  group.add(hemi, rim, rim.target);
  const SPOT_ANGLE = 0.27; // on the robot
  const SPOT_MIC = 0.1; // narrowed onto the dropped mic
  const spot = new THREE.SpotLight(0xfff0d0, P.reflektor, 0, SPOT_ANGLE, 0.35, 0);
  spot.position.set(0, 12, 7);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  spot.shadow.camera.near = 4;
  spot.shadow.camera.far = 25;
  group.add(spot, spot.target);
  // kolorowe światła (różowe, błękitne) wiszą teraz w puszkach PAR na kratownicy – gear.js

  // snop światła + kurz
  const beamGeo = new THREE.ConeGeometry(1, 1, 48, 1, true);
  beamGeo.translate(0, -0.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(
    beamGeo,
    new THREE.ShaderMaterial({
      uniforms: { col: { value: new THREE.Color(0xffe2a8) }, k: { value: P.snop } },
      vertexShader: /* glsl */ `varying float vz; varying vec3 vN; varying vec3 vV;
void main(){ vz = position.z; vec4 mv = modelViewMatrix * vec4(position,1.0);
vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `uniform vec3 col; uniform float k; varying float vz; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
float a = f * k * (1.0 - smoothstep(0.75, 1.05, vz)) * smoothstep(0.0, 0.1, vz);
gl_FragColor = vec4(col * a, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  group.add(beam);
  // kurz: drobinki stoją w całej sali i powoli się unoszą (liczone z t w shaderze); widać tylko te w snopie –
  // snop idzie za robotem, a kurz zostaje (oświetla inne drobinki)
  const DUST_MAX = 12000;
  const DB = { x: [-9, 9], y: [1, 12.5], z: [-3.6, 7.5] }; // pudło sali, w którym jest kurz
  const dustPos = new Float32Array(DUST_MAX * 3);
  const dustSeed = new Float32Array(DUST_MAX);
  for (let i = 0; i < DUST_MAX; i++) {
    dustPos.set([DB.x[0] + R() * (DB.x[1] - DB.x[0]), DB.y[0] + R() * (DB.y[1] - DB.y[0]), DB.z[0] + R() * (DB.z[1] - DB.z[0])], i * 3);
    dustSeed[i] = R();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('seed', new THREE.BufferAttribute(dustSeed, 1));
  dustGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 2), 20);
  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uApex: { value: new THREE.Vector3() },
      uAxis: { value: new THREE.Vector3(0, -1, 0) },
      uLen: { value: 10 },
      uTan: { value: 0.25 },
      uSize: { value: 1 },
      uAlpha: { value: 1 },
      uPx: { value: 540 },
      uLo: { value: DB.y[0] },
      uHi: { value: DB.y[1] },
      uCol: { value: new THREE.Color(0xffe6b8) },
    },
    vertexShader: /* glsl */ `attribute float seed;
uniform float uTime, uLen, uTan, uSize, uPx, uLo, uHi; uniform vec3 uApex, uAxis;
varying float vK;
void main(){
  vec3 p = position;
  float ph = seed * 6.2831;
  // powolne unoszenie (zawija się w pudle) i kołysanie
  p.y = uLo + mod(p.y - uLo + uTime * (0.04 + 0.06 * seed), uHi - uLo);
  p.x += sin(uTime * (0.21 + 0.2 * seed) + ph) * 0.35;
  p.z += cos(uTime * (0.17 + 0.15 * seed) + ph * 1.7) * 0.35;
  // czy w snopie: odległość od osi stożka względem jego promienia w tym miejscu
  vec3 v = p - uApex;
  float along = dot(v, uAxis);
  float r = length(v - uAxis * along);
  float rc = max(1e-3, along * uTan);
  float u = along / uLen;
  vK = (1.0 - smoothstep(0.7, 1.0, r / rc)) * smoothstep(0.05, 0.2, u) * (1.0 - smoothstep(0.85, 1.05, u));
  vK *= 0.55 + 0.45 * sin(uTime * (1.3 + seed) + ph * 3.0); // migotanie drobinki
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = vK > 0.0 ? uSize * 0.018 * projectionMatrix[1][1] * uPx / -mv.z : 0.0;
}`,
    fragmentShader: /* glsl */ `uniform vec3 uCol; uniform float uAlpha; varying float vK;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.25, 0.5, d)) * vK * uAlpha * 0.55;
  if (a <= 0.002) discard;
  gl_FragColor = vec4(uCol * a, 1.0);
}`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  group.add(dust);

  // ------------------------------------------------------------ występ
  const robot = createRobot(THREE, kit, { parent: group, show });
  const audience = createAudience(THREE, kit, { parent: group, crowd, sixSeven: show.M.crowdSixSeven });
  const bubbles = createBubbles(THREE, { camera, robot, audience, show, crowd });
  const pipe = createPipeline(THREE, { renderer, scene, camera });
  pipe.resize(size);
  bubbles.resize(size);
  dustMat.uniforms.uPx.value = size.height / 2;
  ready = true;
  apply();

  const aim = new THREE.Vector3();
  let spotK = 1; // followspot strength (dims while the robot is in the wings)
  const camV = new THREE.Vector3();
  const du = dustMat.uniforms;
  return {
    update(t) {
      robot.update(t);
      audience.update(t);
      // reflektor za robotem (z lekkim opóźnieniem – średnia z ostatnich chwil)
      let ax = 0;
      for (let i = 0; i < 6; i++) ax += show.xAt(t - i * 0.06);
      // Roast 2: the spot stops at the edge of the stage and dims while the robot is in the wings
      const rx = ax / 6;
      const off = Math.min(1, Math.max(0, (Math.abs(rx) - 7.5) / 3));
      spotK = 1 - 0.65 * off * off * (3 - 2 * off);
      aim.set(Math.max(-7.5, Math.min(7.5, rx)), 1, ROBOT.z);
      // the empty stage at the end: the spot slides onto the dropped mic, narrows and comes back to full strength
      const m = Math.min(1, Math.max(0, (t - show.M.spotMic) / 2.2));
      const k = m * m * (3 - 2 * m);
      if (k > 0) {
        aim.lerp(robot.micRest, k);
        spotK += (1 - spotK) * k;
      }
      spot.angle = SPOT_ANGLE + (SPOT_MIC - SPOT_ANGLE) * k;
      spot.intensity = P.reflektor * spotK;
      spot.target.position.copy(aim);
      beam.position.copy(spot.position);
      beam.lookAt(aim);
      const D = spot.position.distanceTo(aim),
        BR = D * Math.tan(spot.angle) * 0.92;
      beam.scale.set(BR, BR, D);
      du.uTime.value = t;
      du.uApex.value.copy(spot.position);
      du.uAxis.value.copy(aim).sub(spot.position).normalize();
      du.uLen.value = D;
      du.uTan.value = Math.tan(spot.angle) * 0.92;
      du.uSize.value = P.kurzWielkosc;
      dustGeo.setDrawRange(0, Math.round(DUST_MAX * P.kurz));
      dust.visible = P.kurz > 0;
      curtains.update(t);
      gear.update(t);
      neons.update(t);
      bubbles.update(t);
    },
    render() {
      // kamera w stożku światła widzi całą jego „ścianę” – smuga i kurz przygasają płynnie, gdy w niego wchodzi
      // (tu, a nie w update: reżyser ustawia kamerę po update sceny – przy cięciu byłoby jedno mignięcie)
      const ax = du.uAxis.value;
      camV.copy(camera.position).sub(spot.position);
      const along = camV.dot(ax);
      let inside = 1;
      if (along > 0) {
        const r = Math.sqrt(Math.max(0, camV.lengthSq() - along * along));
        const x = Math.min(1, Math.max(0, (r / (along * du.uTan.value) - 0.85) / 0.5));
        inside = P.snopWnetrze + (1 - P.snopWnetrze) * x * x * (3 - 2 * x);
      }
      beam.material.uniforms.k.value = P.snop * inside * spotK;
      du.uAlpha.value = P.kurzJasnosc * inside * spotK;
      gear.fade(camera);
      pipe.render();
      bubbles.render(renderer);
    },
    resize(s) {
      dustMat.uniforms.uPx.value = s.height / 2;
      pipe.resize(s);
      bubbles.resize(s);
    },
    dispose() {
      scene.remove(group);
      scene.background = prev.bg;
      scene.fog = prev.fog;
      renderer.shadowMap.enabled = prev.shadows;
      renderer.shadowMap.type = prev.type;
      pipe.dispose();
      bubbles.dispose();
    },
  };
}
