// Roast 3 club scene ("Talk in Progress"): the Roast 2 club with a talk-show set on the stage – desk and sofa
// (set.js), the robot host behind the desk (robot.js), the guest Helpy on the sofa (guest.js); the conversation from
// talk.js. Room – room.js; curtains – curtains.js; PA, wedges, cables, mic stand, PAR truss – gear.js; neons –
// neons.js; audience – widownia.js. Here: lights, the spot with its beam and dust, speech bubbles, picture chain, ⚙.
// (Roast:) reflektor ze snopem i kurzem idący za robotem. Robot mówi tekst z timingów, widownia śmieje się według
// ścieżki „😂 widownia” na osi czasu (crowd z publicznosc.js – tworzy go teledysk).
// Kadr: kamera teledysku (ujęcia reżysera, K). Stan liczony z t.
import { createKit, rng } from '../wspolne.js';
import { createRoom } from '../room.js';
import { createCurtains, CURTAINS } from '../curtains.js';
import { createGear, GEAR } from '../gear.js';
import { createNeons } from '../neons.js';
import { createTalk, TALK } from '../talk.js';
import { createSet, SET } from '../set.js';
import { createRobot, ROBOT } from '../robot.js';
import { createGuest, GUEST } from '../guest.js';
import { createAudience } from '../widownia.js';
import { createBubbles, DYMKI } from '../dymki.js';
import { createPipeline, OBRAZ } from '../obraz.js';
import { WIDOWNIA } from '../publicznosc.js';

export { MOMENTY } from '../talk.js';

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
  setLight: 0.9, // Roast 3: soft wash on the desk and the sofa
  fineSpot: 3.2, // Roast 3: the cold spot on Helpy in the "I'm fine" special
  fineDark: 0.82, // how far the rest of the stage goes dark then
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
    for (const w of washes) w.intensity = P.setLight;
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
    setLight: { label: 'soft light on the set', min: 0, max: 3, step: 0.05 },
    fineSpot: { label: "“I'm fine”: spot on Helpy", min: 0, max: 8, step: 0.05 },
    fineDark: { label: "“I'm fine”: rest goes dark", min: 0, max: 1, step: 0.01 },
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
  settings.folder('robot', 'Host (robot)', ROBOT, {
    gesty: { label: 'gesture strength', min: 0, max: 1.5, step: 0.01 },
    twarz: { label: 'face', kolor: true },
  });
  settings.folder('guest', 'Guest (Helpy)', GUEST, {
    glowK: { label: 'light through the fabric', min: 0, max: 3, step: 0.01 },
    swing: { label: 'leg swing', min: 0, max: 2, step: 0.01 },
    smoke: { label: "“I'm fine”: smoke and sparks", min: 0, max: 2, step: 0.01 },
    smokeCol: { label: 'smoke', kolor: true },
    glow: { label: 'light', kolor: true },
    ex: { label: 'light while playing his ex', kolor: true },
    fabric: { label: 'fabric', kolor: true, przebuduj: true },
    cap: { label: 'top cap', kolor: true, przebuduj: true },
    legs: { label: 'legs', kolor: true, przebuduj: true },
    shoes: { label: 'shoes', kolor: true, przebuduj: true },
    soles: { label: 'soles', kolor: true, przebuduj: true },
    cord: { label: 'power cord', kolor: true, przebuduj: true },
  });
  settings.folder('set', 'Desk and sofa', SET, {
    wood: { label: 'desk wood', kolor: true, przebuduj: true },
    panel: { label: 'desk front', kolor: true, przebuduj: true },
    logo: { label: 'logo light', kolor: true, przebuduj: true },
    velvet: { label: 'sofa velvet', kolor: true, przebuduj: true },
    rug: { label: 'rug', kolor: true, przebuduj: true },
  });
  settings.folder('talk', 'Talk', TALK, {
    punch: { label: 'punchline from laugh level', min: 0, max: 1, step: 0.01 },
    laugh: { label: 'host laughs from', min: 0, max: 1, step: 0.01 },
  });

  // ------------------------------------------------------------ tło, cienie
  const prev = { bg: scene.background, fog: scene.fog, shadows: renderer.shadowMap.enabled, type: renderer.shadowMap.type };
  scene.background = new THREE.Color(0x07060c);
  scene.fog = new THREE.Fog(0x07060c, 16, 34);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // ------------------------------------------------------------ sala: ściany, scena, kurtyny, sprzęt, neony (osobne moduły)
  const talk = createTalk({ crowd, momenty });
  const { glowMat } = createRoom(THREE, kit, { parent: group });
  const curtains = createCurtains(THREE, kit, { parent: group });
  const gear = createGear(THREE, kit, { parent: group });
  const stage = createSet(THREE, kit, { parent: group });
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
  const SPOT_ANGLE = 0.29; // over the whole set (desk and sofa)
  const SPOT_LEAN = 0.16; // narrowed on the two of them for the serious question
  const spot = new THREE.SpotLight(0xfff0d0, P.reflektor, 0, SPOT_ANGLE, 0.35, 0);
  spot.position.set(0, 12, 7);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  spot.shadow.camera.near = 4;
  spot.shadow.camera.far = 25;
  group.add(spot, spot.target);
  // Roast 3: soft warm wash on the set (no shadows) – the sofa sat in the spot's falloff
  const washes = [];
  for (const [x, z] of [
    [-1.2, 0.4],
    [3.2, -0.8],
  ]) {
    const w = new THREE.SpotLight(0xffe2c4, P.setLight, 0, 0.32, 0.8, 0);
    w.position.set(x * 0.4 + 0.4, 7.5, 9);
    w.target.position.set(x, 1.6, z);
    group.add(w, w.target);
    washes.push(w);
  }
  // Roast 3: the "I'm fine" special – one narrow cold spot from above on Helpy (the rest goes dark)
  const fineSpot = new THREE.SpotLight(0xdce8ff, 0, 0, 0.085, 0.45, 0);
  fineSpot.castShadow = true;
  fineSpot.shadow.mapSize.set(1024, 1024);
  fineSpot.shadow.bias = -0.0005;
  fineSpot.visible = false;
  group.add(fineSpot, fineSpot.target);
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
  const robot = createRobot(THREE, kit, { anchor: stage.hostAnchor, talk, guestAnchor: stage.guestAnchor });
  const guest = createGuest(THREE, kit, { anchor: stage.guestAnchor, talk, hostAnchor: stage.hostAnchor });
  const audience = createAudience(THREE, kit, { parent: group, crowd, talk });
  const bubbles = createBubbles(THREE, { camera, robot, guest, audience, talk, crowd });
  const pipe = createPipeline(THREE, { renderer, scene, camera });
  pipe.resize(size);
  bubbles.resize(size);
  dustMat.uniforms.uPx.value = size.height / 2;
  ready = true;
  apply();

  const aim = new THREE.Vector3();
  let spotK = 1;
  const camV = new THREE.Vector3();
  const du = dustMat.uniforms;
  const hostAt = stage.hostAnchor.getWorldPosition(new THREE.Vector3());
  const guestAt = stage.guestAnchor.getWorldPosition(new THREE.Vector3());
  group.worldToLocal(hostAt);
  group.worldToLocal(guestAt);
  // the special spot: high above the front of the stage, on Helpy's middle
  fineSpot.target.position.copy(guestAt).add(new THREE.Vector3(0, 0.45, 0));
  fineSpot.position.copy(guestAt).add(new THREE.Vector3(0.6, 8.5, 3.2));
  const sideOf = (t) => {
    const s = talk.at(t).speaker;
    return s === 'host' ? 1 : s === 'guest' ? -1 : 0;
  };
  return {
    update(t) {
      robot.update(t);
      guest.update(t);
      audience.update(t);
      // the spot covers the set, drifting a little towards whoever speaks (average of the last moments – no jumps)
      let side = 0;
      for (let i = 0; i < 12; i++) side += sideOf(t - i * 0.08);
      side /= 12;
      aim.copy(hostAt).add(guestAt).multiplyScalar(0.5);
      aim.y = 1;
      aim.x += side * 0.5;
      const st = talk.at(t);
      const k = st.lean;
      // the end of the show: the stage lights go down (the neons stay); the "I'm fine" special: all but one spot
      const dark = 1 - P.fineDark * st.fine;
      const out = (1 - 0.85 * st.lightsOut) * dark;
      spotK = out;
      spot.angle = SPOT_ANGLE + (SPOT_LEAN - SPOT_ANGLE) * k;
      hemi.intensity = (0.08 + P.widownia * 0.75) * (1 - 0.5 * k) * (1 - 0.6 * st.lightsOut) * (1 - 0.7 * P.fineDark * st.fine);
      for (const w of washes) w.intensity = P.setLight * (1 - 0.6 * k) * out;
      gear.setDim(dark);
      fineSpot.visible = st.fine > 0;
      fineSpot.intensity = P.fineSpot * st.fine;
      spot.intensity = P.reflektor * spotK;
      stage.progress(st.done);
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
