// Scena „klub”: klub komediowy z prototypu (piosenki/roast/robot-standup.html) – ceglana ściana z neonami „Stand-up”
// i „ROBO”, scena z desek, czerwone kurtyny i lambrekin, statyw, stołek ze szklanką, rampa, tabliczki EXIT,
// reflektor ze snopem i kurzem idący za robotem, widownia. Robot mówi tekst z timingów, widownia śmieje się według
// ścieżki „😂 widownia” na osi czasu (crowd z publicznosc.js – tworzy go teledysk).
// Kadr: kamera teledysku (ujęcia reżysera, K). Stan liczony z t.
import { createKit, FONT, rng } from '../wspolne.js';
import { createShow, SHOW } from '../przedstawienie.js';
import { createRobot, ROBOT } from '../robot.js';
import { createAudience } from '../widownia.js';
import { createBubbles, DYMKI } from '../dymki.js';
import { createPipeline, OBRAZ } from '../obraz.js';
import { SONG } from '../muzyka.js';
import { WIDOWNIA } from '../publicznosc.js';

export { MOMENTY } from '../przedstawienie.js';

export const KLUB = {
  widownia: 0.3, // jasność widowni (światło z sali)
  kontury: true,
  neon: 0xff2fa0, // „Stand-up”
  neon2: 0x3de0ff, // „ROBO”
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
  const { mk, toon, canvasTex } = kit;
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
  }, { onChange: () => apply() });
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
    gniew: { label: 'angry face', kolor: true },
  });
  settings.folder('wystep', 'Performance', SHOW, {
    przerwa: { label: 'roll after a pause of [s]', min: 0.5, max: 4, step: 0.05, przebuduj: true },
    jazda: { label: 'longest roll [s]', min: 0.5, max: 3, step: 0.05, przebuduj: true },
    zakres: { label: 'stage range [m]', min: 0, max: 6, step: 0.1, przebuduj: true },
    puenta: { label: 'punchline from laugh level', min: 0, max: 1, step: 0.01, przebuduj: true },
    smiech: { label: 'robot laughs from', min: 0, max: 1, step: 0.01 },
  });

  // ------------------------------------------------------------ tło, cienie
  const prev = { bg: scene.background, fog: scene.fog, shadows: renderer.shadowMap.enabled, type: renderer.shadowMap.type };
  scene.background = new THREE.Color(0x07060c);
  scene.fog = new THREE.Fog(0x07060c, 16, 34);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // ------------------------------------------------------------ sala
  const brick = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#1a0d0a';
      g.fillRect(0, 0, w, h);
      const bh = 64,
        bw = 128;
      for (let r = 0; r < h / bh; r++) {
        const off = ((r % 2) * bw) / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          const s = 0.8 + R() * 0.35;
          g.fillStyle = `rgb(${(150 * s) | 0},${(60 * s) | 0},${(44 * s) | 0})`;
          g.fillRect(x + off + 5, r * bh + 5, bw - 10, bh - 10);
          g.fillStyle = 'rgba(255,255,255,.09)';
          g.fillRect(x + off + 14, r * bh + 11, bw - 46, 6);
        }
      }
    },
    [4, 2],
  );
  mk(new THREE.PlaneGeometry(26, 12), toon(0xffffff, brick), group, [0, 6, -4], 0).castShadow = false;

  const planks = canvasTex(
    512,
    512,
    (g, w) => {
      for (let i = 0; i < 8; i++) {
        const s = 0.8 + R() * 0.3;
        g.fillStyle = `rgb(${(120 * s) | 0},${(74 * s) | 0},${(42 * s) | 0})`;
        g.fillRect(0, i * 64, w, 64);
        g.fillStyle = '#1b0f08';
        g.fillRect(0, i * 64, w, 4);
        g.fillRect((R() * w) | 0, i * 64, 4, 64);
      }
    },
    [3, 1],
  );
  const dark = toon(0x2a1712);
  mk(new THREE.BoxGeometry(17, 1, 7.2), [dark, dark, toon(0xffffff, planks), dark, dark, dark], group, [0, 0.5, -0.4], 0).castShadow = false;

  function curtain(w, h, segs, amp) {
    const g = new THREE.PlaneGeometry(w, h, segs, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6.5) * amp);
    g.computeVertexNormals();
    return g;
  }
  const red = toon(0xb3162b);
  for (const s of [-1, 1]) mk(curtain(3.4, 10, 60, 0.18), red, group, [s * 7.6, 5.5, -3.3], 0).castShadow = false;
  mk(curtain(18, 1.8, 120, 0.12), red, group, [0, 9.8, -3.0], 0).castShadow = false;

  // statyw bez mikrofonu (mikrofon trzyma robot) + stołek ze szklanką
  const metal = toon(0x3a3d4a);
  mk(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 24), metal, group, [-4.6, 1.03, 0.6], 0);
  mk(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 8), metal, group, [-4.6, 1.9, 0.6], 0);
  mk(new THREE.SphereGeometry(0.06, 12, 8), metal, group, [-4.6, 2.76, 0.6], 0);
  const stool = new THREE.Group();
  stool.position.set(4.4, 1, -0.6);
  group.add(stool);
  mk(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), toon(0x222230), stool, [0, 1.3, 0], 0.02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094,
      l = mk(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), metal, stool, [Math.cos(a) * 0.25, 0.65, Math.sin(a) * 0.25], 0);
    l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
  }
  mk(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 16), toon(0x8fd6ff), stool, [0.1, 1.46, 0], 0.012);

  // rampa świateł
  const foot = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(2.2) });
  for (let x = -7.5; x <= 7.5; x += 1) mk(new THREE.SphereGeometry(0.07, 10, 8), foot, group, [x, 1.03, 3.17], 0).castShadow = false;

  // tabliczki wyjścia
  const exitTex = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#0d7a3a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8ffe8';
    g.font = 'bold 58px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('EXIT', w / 2, h / 2 + 3);
  });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: exitTex, color: new THREE.Color(1.4, 1.4, 1.4) }));
    m.position.set(s * 10.5, 4.6, 5);
    m.rotation.y = -s * 1.1;
    group.add(m);
  }

  // neony
  function tube(g, text, x, y, col, core) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.shadowColor = col;
    g.shadowBlur = 36;
    g.strokeStyle = col;
    g.lineWidth = 14;
    g.strokeText(text, x, y);
    g.shadowBlur = 14;
    g.lineWidth = 7;
    g.strokeText(text, x, y);
    g.shadowBlur = 8;
    g.fillStyle = core;
    g.fillText(text, x, y);
  }
  const css = (hex) => '#' + new THREE.Color(hex).getHexString();
  const core = (hex) => '#' + new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.82).getHexString();
  const standTex = canvasTex(1024, 340, (g, w, h) => {
    g.font = `150px ${FONT.neon}`;
    tube(g, 'Stand-up', w / 2, h / 2 + 4, css(P.neon), core(P.neon));
  });
  const roboTex = canvasTex(512, 200, (g, w, h) => {
    g.font = `124px ${FONT.komiks}`;
    tube(g, 'ROBO', w / 2, h / 2 + 6, css(P.neon2), core(P.neon2));
  });
  const neonMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.8, 1.8, 1.8) });
  const standSign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 2.46), neonMat(standTex));
  standSign.position.set(0.3, 6.6, -3.93);
  const roboSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.17), neonMat(roboTex));
  roboSign.position.set(3.3, 8.05, -3.92);
  roboSign.rotation.z = -0.1;
  const neonPink = new THREE.PointLight(P.neon, 2.4, 7.5, 1.2);
  neonPink.position.set(0.3, 6.6, -3.1);
  const neonCyan = new THREE.PointLight(P.neon2, 1.6, 5, 1.2);
  neonCyan.position.set(3.3, 8.0, -3.2);
  group.add(standSign, roboSign, neonPink, neonCyan);
  // ROBO czasem mruga: okna mrugania co kilka–kilkanaście s
  const flicks = [];
  for (let t = 3 + R() * 6; t < SONG; t += 5 + R() * 12) flicks.push([t, t + 0.35 + R() * 0.5]);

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
  for (const [c, x, tx] of [
    [0xff3d7f, -7, 2.5],
    [0x3dd6ff, 7, -2.8],
  ]) {
    const s = new THREE.SpotLight(c, 1.6, 0, 0.22, 0.7, 0);
    s.position.set(x, 9, 5);
    s.target.position.set(tx, 5, -4);
    group.add(s, s.target);
  }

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
  const show = createShow({ crowd, momenty });
  const robot = createRobot(THREE, kit, { parent: group, show });
  const audience = createAudience(THREE, kit, { parent: group, crowd });
  const bubbles = createBubbles(THREE, { camera, robot, audience, show, crowd });
  const pipe = createPipeline(THREE, { renderer, scene, camera });
  pipe.resize(size);
  bubbles.resize(size);
  dustMat.uniforms.uPx.value = size.height / 2;
  ready = true;
  apply();

  const aim = new THREE.Vector3();
  const camV = new THREE.Vector3();
  const du = dustMat.uniforms;
  return {
    update(t) {
      robot.update(t);
      audience.update(t);
      // reflektor za robotem (z lekkim opóźnieniem – średnia z ostatnich chwil)
      let ax = 0;
      for (let i = 0; i < 6; i++) ax += show.xAt(t - i * 0.06);
      aim.set(ax / 6, 1, ROBOT.z);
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
      const fl = flicks.some(([a, b]) => t >= a && t < b);
      const on = fl && ((Math.floor(t * 30) * 2654435761) >>> 0) / 4294967296 < 0.55 ? 0.12 : 1;
      roboSign.material.color.setScalar(1.4 * on);
      neonCyan.intensity = 1.6 * on;
      standSign.material.color.setScalar(1.78 + Math.sin(t * 47) * 0.03);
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
      beam.material.uniforms.k.value = P.snop * inside;
      du.uAlpha.value = P.kurzJasnosc * inside;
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
