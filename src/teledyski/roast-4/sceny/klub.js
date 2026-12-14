// Roast 4 club scene ("AI Anonymous"): the Roast 2 club with a support-group meeting on the stage – a semicircle of
// folding chairs, a refreshment table, a flip chart, a banner (meeting.js), Robo on his ball in the middle (robot.js),
// the four phones on the chairs (phone.js, their screens – screens.js); the meeting from talk.js. Room – room.js;
// curtains – curtains.js; PA, wedges, cables, PAR truss – gear.js; neons – neons.js; audience – widownia.js. Here:
// lights (a warm wash over the circle, the spot drifting to whoever the room looks at, Kai's "no" – the stage goes
// dark but for one narrow spot on him; Robo's own share – the stand-up spot on him out in front), the beam and its
// dust, speech bubbles, picture chain, ⚙. Kadr: kamera teledysku (ujęcia reżysera, K). Stan liczony z t.
import { createKit, rng } from '../wspolne.js';
import { createRoom } from '../room.js';
import { createCurtains, CURTAINS } from '../curtains.js';
import { createGear, GEAR } from '../gear.js';
import { createNeons } from '../neons.js';
import { createTalk, TALK } from '../talk.js';
import { createMeeting, MEETING } from '../meeting.js';
import { createRobot, ROBOT } from '../robot.js';
import { createPhones, PHONE, PHONES_P } from '../phone.js';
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
  setLight: 0.9, // soft warm wash on the circle of chairs
  noSpot: 3.4, // Kai's "no": the narrow cold spot on him
  noDark: 0.85, // how far the rest of the stage goes dark then
  frontSpot: 1.0, // Robo's own share: the stand-up spot out in front (× spotlight)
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
    noSpot: { label: 'Kai’s “no”: spot on him', min: 0, max: 8, step: 0.05 },
    noDark: { label: 'Kai’s “no”: rest goes dark', min: 0, max: 1, step: 0.01 },
    frontSpot: { label: 'Robo out in front: spot', min: 0, max: 2, step: 0.05 },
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
  const fPhones = settings.folder('phones', 'Phones', PHONES_P, {
    screenLight: { label: 'light from the screens', min: 0, max: 2, step: 0.01 },
    size: { label: 'size (the camera plan is set for 1.2)', min: 0.8, max: 1.6, step: 0.01 },
    limbs: { label: 'arms and legs', kolor: true, przebuduj: true },
    gloves: { label: 'gloves', kolor: true, przebuduj: true },
    shoes: { label: 'shoes', kolor: true, przebuduj: true },
  });
  for (const [who, C] of Object.entries(PHONE))
    settings.folder(`phone_${who}`, `Phone: ${C.name}`, C, {
      body: { label: who === 'sunny' || who === 'kai' ? 'case' : 'frame', kolor: true, przebuduj: true },
      back: { label: 'back', kolor: true, przebuduj: true },
      led: { label: 'LED', kolor: true, przebuduj: true },
      soles: { label: 'soles', kolor: true, przebuduj: true },
      dim: { label: 'idle screen brightness', min: 0, max: 1, step: 0.01 },
      bright: { label: 'screen brightness', min: 0.3, max: 2, step: 0.01 },
    }, { parent: fPhones });
  settings.folder('meeting', 'Meeting set', MEETING, {
    chair: { label: 'chair frames', kolor: true, przebuduj: true },
    chairSeat: { label: 'chair seats', kolor: true, przebuduj: true },
    banner: { label: 'banner', kolor: true, przebuduj: true },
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
  const stage = createMeeting(THREE, kit, { parent: group });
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
  const spot = new THREE.SpotLight(0xfff0d0, P.reflektor, 0, 0.27, 0.35, 0);
  spot.position.set(0, 12, 7);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  spot.shadow.camera.near = 4;
  spot.shadow.camera.far = 25;
  group.add(spot, spot.target);
  // a soft warm wash on the circle of chairs (no shadows) – the parish-hall light of the meeting
  const washes = [];
  for (const [x, z] of [
    [-2.2, -0.4],
    [2.2, -0.4],
  ]) {
    const w = new THREE.SpotLight(0xffe2c4, P.setLight, 0, 0.36, 0.8, 0);
    w.position.set(x * 0.6, 7.5, 8.5);
    w.target.position.set(x, 1.6, z);
    group.add(w, w.target);
    washes.push(w);
  }
  // Kai's "no": one narrow cold spot from above on him (the rest goes dark)
  const noSpot = new THREE.SpotLight(0xdce8ff, 0, 0, 0.095, 0.45, 0);
  noSpot.castShadow = true;
  noSpot.shadow.mapSize.set(1024, 1024);
  noSpot.shadow.bias = -0.0005;
  noSpot.visible = false;
  group.add(noSpot, noSpot.target);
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
  // where each one is (world): the phones' screens, Robo's head
  const FOCUS = new THREE.Vector3();
  let phones = null;
  let robot = null;
  const focusPos = (who, out = FOCUS) => {
    if (phones && phones.phones[who]) return phones.phones[who].body.getWorldPosition(out);
    if (robot) return robot.head.getWorldPosition(out);
    return stage.hostAnchor.getWorldPosition(out).setY(3);
  };
  const frontDist = stage.frontAnchor.position.z - stage.hostAnchor.position.z;
  robot = createRobot(THREE, kit, { anchor: stage.hostAnchor, talk, focusPos, front: frontDist });
  phones = createPhones(THREE, kit, { seats: stage.seats, talk, focusPos });
  const audience = createAudience(THREE, kit, { parent: group, crowd, talk });
  const bubbles = createBubbles(THREE, { camera, robot, phones, audience, talk, crowd });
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
  const frontAt = stage.frontAnchor.getWorldPosition(new THREE.Vector3());
  group.worldToLocal(hostAt);
  group.worldToLocal(frontAt);
  const kaiAt = phones.phones.kai.root.getWorldPosition(new THREE.Vector3());
  group.worldToLocal(kaiAt);
  // the special spot: high above the front of the stage, on Kai's screen
  noSpot.target.position.copy(kaiAt).add(new THREE.Vector3(0, 0.75, 0));
  noSpot.position.copy(kaiAt).add(new THREE.Vector3(-0.4, 8.5, 3.4));
  const SPOT_WIDE = 0.27; // over the whole circle
  const SPOT_ONE = 0.16; // on one speaker
  const SPOT_FRONT = 0.13; // Robo out in front (stand-up)
  const fpos = new THREE.Vector3();
  /** where the spot aims at t (group frame) and how narrow: the one the room looks at, the circle before the talk */
  const aimAt = (t, out) => {
    const st = talk.at(t);
    if (st.roll > 0.01) {
      out.copy(hostAt).lerp(frontAt, st.roll);
      out.y = 1;
      return SPOT_ONE + (SPOT_FRONT - SPOT_ONE) * st.roll;
    }
    if (!st.focus || st.focus === 'host' || st.outro > 0) {
      out.copy(hostAt);
      out.y = 1;
      out.z += 0.5;
      return SPOT_WIDE;
    }
    focusPos(st.focus, fpos);
    group.worldToLocal(fpos);
    out.copy(fpos);
    out.y = 1;
    // a phone: wide enough for its neighbour (Robo) not to fall in the dark
    return SPOT_ONE;
  };
  const aimTmp = new THREE.Vector3();
  return {
    update(t) {
      robot.update(t);
      phones.update(t);
      audience.update(t);
      // the spot drifts to whoever the room looks at (average of the last moments – no jumps)
      aim.set(0, 0, 0);
      let ang = 0;
      const n = 14;
      for (let i = 0; i < n; i++) {
        ang += aimAt(t - i * 0.07, aimTmp);
        aim.add(aimTmp);
      }
      aim.multiplyScalar(1 / n);
      ang /= n;
      const st = talk.at(t);
      // Kai's "no": all but one narrow spot on him; Robo's share: the stand-up spot
      const dark = 1 - P.noDark * st.no;
      spotK = dark * (1 + (P.frontSpot - 1) * st.roll);
      spot.angle = ang;
      hemi.intensity = (0.08 + P.widownia * 0.75) * (1 - 0.75 * P.noDark * st.no);
      for (const w of washes) w.intensity = P.setLight * dark * (1 - 0.45 * st.roll);
      gear.setDim(dark);
      noSpot.visible = st.no > 0;
      noSpot.intensity = P.noSpot * st.no;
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
