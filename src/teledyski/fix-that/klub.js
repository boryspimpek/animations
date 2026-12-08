// THE TOKEN CLUB – zadymiony klub z lat 20. w stylu kreskówki (płaskie cieniowanie + kontur z obraz.js).
// Paleta: czerń, złoto, ciepłe światło, czerwona kurtyna. Na razie pusty (bez gości).
// Układ (jednostki ≈ metry w skali chibi; diwa ma ok. 1):
//   scena: podest x ±2.8, z od -2.8 do 0, wysokość 0.5; front podestu (pod napisy) w płaszczyźnie z = 0;
//   rama sceny przy z ≈ -0.25, otwór 4.6 × 3.1; ekran rzutnika na tylnej ścianie sceny; sala z od 0 do 10, x ±6, sufit 4.6;
//   rzutnik na tylnej ścianie sali – jego snop idzie nad stolikami na ekran.
import { toonGradient } from './diwa-rurki.js';
import { createPianola } from './pianola.js';
import { createBrass } from './dety.js';

export const KLUB = {
  stageH: 0.5,
  stageW: 5.6,
  stageD: 2.8,
  openW: 4.6,
  openH: 3.1,
  hallW: 12,
  hallD: 10,
  hallH: 4.6,
  frameZ: -0.25,
  screen: { w: 2.5, h: 1.4, y: 2.22, z: -2.62 },
  diva: { x: 0, z: -1.05 }, // miejsce diwy na scenie (środek, trochę za kurtyną)
  projector: { x: 0, y: 3.75, z: 9.6 },
  pianola: { pos: [-4.4, 0, 1.0], rotY: 0.55 },
  dety: { pos: [1.45, 0, -1.5], rotY: 70 }, // sekcja dęta (dety.js): prawa strona sceny, środek rzędu instrumentów
  // licznik tokenów nad sceną przez cały klip (bębenki jak w kasie, liczba rośnie wykładniczo od 0 do `max` na końcu piosenki)
  licznik: { od: 0, do: 123, max: 999999999, k: 6, limit: 10 }, // limit – najszybsze kręcenie bębenka jedności (cyfr/s)
  tables: [
    [-2.7, 1.9],
    [-0.95, 1.6],
    [0.95, 1.6],
    [2.7, 1.9],
    [-3.6, 3.7],
    [-1.8, 3.4],
    [0, 3.6],
    [1.8, 3.4],
    [3.6, 3.7],
    [-2.6, 5.5],
    [-0.8, 5.4],
    [1.0, 5.5],
    [2.8, 5.6],
  ],
};

const C = {
  gold: 0xd2a645,
  goldDark: 0x8a6424,
  red: 0xa0171b,
  redDark: 0x5a0a0e,
  black: 0x100d0c,
  wall: 0x2a1c18,
  wood: 0x4a2e1e,
  cloth: 0xeadfc8,
  warm: 0xffc47a,
};

// ------------------------------------------------------------ tekstury z canvasu
function canvasTex(THREE, w, h, draw, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const planks = (g, w, h) => {
  const r = rng(11);
  const rows = 12;
  const rh = h / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * 300;
    while (x < w) {
      const pw = 240 + r() * 360;
      const l = 22 + r() * 9;
      g.fillStyle = `hsl(24, 38%, ${l}%)`;
      g.fillRect(x, i * rh, pw, rh);
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      g.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const y = i * rh + 8 + r() * (rh - 16);
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + pw * 0.3, y + 6, x + pw * 0.7, y - 6, x + pw, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x, i * rh, 4, rh);
      x += pw;
    }
    g.fillStyle = 'rgba(0,0,0,0.7)';
    g.fillRect(0, i * rh, w, 4);
  }
};

// dywan w wachlarze Art Deco: złote łuki na ciemnym burgundzie
const carpet = (g, w, h) => {
  g.fillStyle = '#3c1416';
  g.fillRect(0, 0, w, h);
  const s = w / 4;
  g.strokeStyle = '#a77d32';
  g.lineWidth = 5;
  for (let iy = -1; iy < 5; iy++)
    for (let ix = -1; ix < 5; ix++) {
      const cx = ix * s + (iy % 2 ? s / 2 : 0);
      const cy = iy * s * 0.5;
      for (let k = 1; k <= 3; k++) {
        g.beginPath();
        g.arc(cx, cy, (s / 2) * (k / 3), 0, Math.PI);
        g.stroke();
      }
    }
  g.fillStyle = 'rgba(0,0,0,0.15)';
  for (let i = 0; i < 4000; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
};

// boazeria ściany: ciemne płyciny ze złotymi listwami w pionie
const wallPanels = (g, w, h) => {
  g.fillStyle = '#4a2c1c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2215';
  g.fillRect(24, 24, w - 48, h * 0.62);
  g.fillRect(24, h * 0.7, w - 48, h * 0.26);
  g.fillStyle = '#9a7432';
  g.fillRect(0, 0, 8, h);
  g.fillRect(w - 8, 0, 8, h);
  g.fillRect(0, h * 0.665, w, 6);
  // jodełka Art Deco na górze płyciny
  g.strokeStyle = '#6f5226';
  g.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(w / 2 - 60 + i * 0, 40 + i * 16);
    g.lineTo(w / 2, 20 + i * 16);
    g.lineTo(w / 2 + 60, 40 + i * 16);
    g.stroke();
  }
};

const smokeSprite = (g, w, h) => {
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = w * (0.25 + r() * 0.5);
    const y = h * (0.25 + r() * 0.5);
    const rad = w * (0.12 + r() * 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }
};

// ------------------------------------------------------------ smugi światła (dym w snopie)
const beamVS = /* glsl */ `
  attribute float aT;
  varying float vT;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vW;
  void main() {
    vT = aT;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vec4 mv = viewMatrix * w;
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const beamFS = /* glsl */ `
  uniform float uOpacity, uTime, uSmoke, uFadeIn;
  uniform vec3 uColor;
  varying float vT;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vW;
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
    vec3 p = vW * 1.3 + vec3(uTime * 0.12, uTime * 0.05, -uTime * 0.08);
    float smoke = 0.55 * n3(p) + 0.3 * n3(p * 2.3) + 0.15 * n3(p * 5.1);
    float a = uOpacity * f * smoothstep(0.0, uFadeIn, vT) * (1.0 - smoothstep(0.75, 1.0, vT));
    a *= mix(1.0, 0.25 + 1.5 * smoke, uSmoke);
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

export function createClub(THREE, { scene, renderer, pianoNotes = [], beatPos = undefined, brass = null, beats = [] }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const K = KLUB;
  const group = new THREE.Group();
  scene.add(group);
  const grad = toonGradient(THREE, [0.4, 0.72, 1]);
  const textures = [];
  const T = (...a) => {
    const t = canvasTex(THREE, ...a);
    textures.push(t);
    return t;
  };
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  let sign = null; // tekstura licznika tokenów nad sceną (bębenki)
  let signShown = '';
  let crank = null; // korbka kasy przy liczniku
  const fanBulbs = []; // materiały żarówek na łuku wachlarza
  const beatAt = beatPos ?? ((t) => t / 0.4);
  const mat = {
    gold: M(C.gold),
    goldDark: M(C.goldDark),
    red: M(C.red, { side: THREE.DoubleSide }),
    redDark: M(C.redDark),
    black: M(C.black),
    wood: M(C.wood),
    cloth: M(C.cloth),
    stageFloor: M(0xffffff, { map: T(1024, 1024, planks, [2.4, 1.3]) }),
    hallFloor: M(0xffffff, { map: T(1024, 1024, carpet, [3, 3]) }),
    wall: M(0xffffff, { map: T(256, 512, wallPanels, [1, 1]) }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(C.warm).multiplyScalar(4) }),
    lampShade: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb460).multiplyScalar(1.6), side: THREE.DoubleSide }),
    sconce: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc070).multiplyScalar(2.2), side: THREE.DoubleSide }),
    glass: M(0xd9e4e0, { transparent: true, opacity: 0.55 }),
  };
  const mesh = (geo, m, parent = group, { cast = true, receive = true } = {}) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = cast;
    o.receiveShadow = receive;
    parent.add(o);
    return o;
  };
  const box = (w, h, d, m, x, y, z, parent) => {
    const o = mesh(new THREE.BoxGeometry(w, h, d), m, parent);
    o.position.set(x, y, z);
    return o;
  };
  const noInk = []; // smugi, dym – bez konturu

  // ------------------------------------------------------------ sala
  const hallZ0 = 0;
  const floor = mesh(new THREE.PlaneGeometry(K.hallW, K.hallD + 0.5).rotateX(-Math.PI / 2), mat.hallFloor, group, { cast: false });
  floor.position.set(0, 0, hallZ0 + K.hallD / 2 - 0.25);
  const wallTexL = mat.wall.map.clone();
  wallTexL.repeat.set(K.hallD / 2.4, 1);
  textures.push(wallTexL);
  const sideWallMat = M(0xffffff, { map: wallTexL });
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.PlaneGeometry(K.hallD + 3, K.hallH), sideWallMat, group, { cast: false });
    w.rotation.y = -s * Math.PI / 2;
    w.position.set(s * K.hallW / 2, K.hallH / 2, K.hallD / 2 - 1.5);
  }
  const backTex = mat.wall.map.clone();
  backTex.repeat.set(K.hallW / 2.4, 1);
  textures.push(backTex);
  const back = mesh(new THREE.PlaneGeometry(K.hallW, K.hallH), M(0xffffff, { map: backTex }), group, { cast: false });
  back.rotation.y = Math.PI;
  back.position.set(0, K.hallH / 2, K.hallD);
  const ceil = mesh(new THREE.PlaneGeometry(K.hallW, K.hallD + 3).rotateX(Math.PI / 2), mat.black, group, { cast: false });
  ceil.position.set(0, K.hallH, K.hallD / 2 - 1.5);
  // belki sufitu ze złotą krawędzią
  for (let z = 1.5; z < K.hallD; z += 2.5) {
    box(K.hallW, 0.18, 0.22, mat.wood, 0, K.hallH - 0.09, z);
    box(K.hallW, 0.02, 0.23, mat.goldDark, 0, K.hallH - 0.19, z);
  }
  // listwa przypodłogowa
  for (const s of [-1, 1]) box(0.04, 0.14, K.hallD + 0.2, mat.goldDark, s * (K.hallW / 2 - 0.02), 0.07, K.hallD / 2);

  // ------------------------------------------------------------ scena (podest)
  const stage = new THREE.Group();
  group.add(stage);
  const SH = K.stageH;
  const top = mesh(new THREE.BoxGeometry(K.stageW, 0.06, K.stageD).translate(0, -0.03, 0), mat.stageFloor, stage);
  top.position.set(0, SH, -K.stageD / 2);
  box(K.stageW, SH - 0.06, K.stageD - 0.04, mat.black, 0, (SH - 0.06) / 2, -K.stageD / 2 - 0.02, stage);
  // front podestu: płyta pod napisy (ciemna czerwień ze złotą ramą)
  const apron = box(K.stageW, SH - 0.06, 0.04, mat.redDark, 0, (SH - 0.06) / 2, -0.02, stage);
  apron.name = 'front-podestu';
  box(K.stageW + 0.02, 0.035, 0.06, mat.gold, 0, SH - 0.075, 0.0, stage);
  box(K.stageW + 0.02, 0.035, 0.06, mat.gold, 0, 0.018, 0.0, stage);
  for (const x of [-K.stageW / 2, K.stageW / 2]) box(0.05, SH - 0.06, 0.06, mat.gold, x, (SH - 0.06) / 2, 0.0, stage);
  // stopnie z boku sceny
  for (let i = 0; i < 3; i++) box(0.5, (SH / 3) * (i + 1), 0.28, mat.wood, K.stageW / 2 + 0.25, (SH / 6) * (i + 1), -0.4 - (2 - i) * 0.28, stage);

  // rampa: osłonki i żarówki na krawędzi sceny; każda żarówka ma swój materiał – pulsują na beat, losowo (update)
  // półwalec od strony widowni (+z): wycinek -90°..90° (dawniej 0..180° – osłonka stała bokiem); niska, żarówki wystają nad nią
  const footShell = new THREE.CylinderGeometry(0.05, 0.065, 0.05, 16, 1, true, -Math.PI / 2, Math.PI);
  const footBulbGeo = new THREE.SphereGeometry(0.024, 10, 8);
  const footBulbs = [];
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.36;
    const sh = mesh(footShell, mat.goldDark, stage, { cast: false });
    sh.position.set(x, SH + 0.025, -0.06);
    const m = mat.bulb.clone();
    footBulbs.push(m);
    const b = mesh(footBulbGeo, m, stage, { cast: false });
    b.position.set(x, SH + 0.04, -0.075);
  }
  // pulsowanie rampy: na każdym beacie rozbłyskuje losowa grupka (szansa), przy dęciakach więcej; gaśnie przez ok. beat
  const rampa = { szansa: 0.3, blysk: 1, tlo: 0.6 };

  // tylna ściana sceny (czarna) i kulisy
  {
    const bw = K.stageW + 1;
    const bh = K.openH + 1.2;
    const g = new THREE.PlaneGeometry(bw, bh, 200, 1);
    const pp = g.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, 0.05 * Math.sin(pp.getX(i) * 11) + 0.02 * Math.sin(pp.getX(i) * 27 + 1));
    g.computeVertexNormals();
    const bc = mesh(g, M(0x1a1310), stage, { cast: false });
    bc.position.set(0, bh / 2 + SH, -K.stageD + 0.02);
  }
  for (const s of [-1, 1]) box(0.1, K.openH + 1, K.stageD, mat.black, s * (K.stageW / 2 + 0.3), (K.openH + 1) / 2 + SH, -K.stageD / 2 - 0.3, stage);

  // ------------------------------------------------------------ ekran rzutnika na tylnej ścianie sceny
  const S = K.screen;
  const screenTex = T(512, 288, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62);
    gr.addColorStop(0, '#fff6e2');
    gr.addColorStop(1, '#b89c76');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, color: new THREE.Color(1, 1, 1).multiplyScalar(0.95) });
  const screen = mesh(new THREE.PlaneGeometry(S.w, S.h), screenMat, stage, { cast: false });
  screen.position.set(0, S.y, S.z);
  screen.name = 'ekran-rzutnika';
  // czarna ramka ekranu ze złotym rantem
  for (const [w, h, x, y] of [
    [S.w + 0.24, 0.12, 0, S.y + S.h / 2 + 0.06],
    [S.w + 0.24, 0.12, 0, S.y - S.h / 2 - 0.06],
    [0.12, S.h, -S.w / 2 - 0.06, S.y],
    [0.12, S.h, S.w / 2 + 0.06, S.y],
  ])
    box(w, h, 0.07, mat.black, x, y, S.z + 0.03, stage);
  box(S.w + 0.3, 0.035, 0.08, mat.gold, 0, S.y + S.h / 2 + 0.13, S.z + 0.04, stage);
  box(S.w + 0.3, 0.035, 0.08, mat.gold, 0, S.y - S.h / 2 - 0.13, S.z + 0.04, stage);

  // ------------------------------------------------------------ rama sceny (proscenium) w stylu Art Deco
  const FZ = K.frameZ;
  const OW = K.openW;
  const topY = SH + K.openH;
  const sideW = (K.hallW - OW) / 2;
  // ściana wokół otworu
  for (const s of [-1, 1]) box(sideW, K.hallH, 0.2, mat.black, s * (OW / 2 + sideW / 2), K.hallH / 2, FZ - 0.1);
  box(OW, K.hallH - topY, 0.2, mat.black, 0, topY + (K.hallH - topY) / 2, FZ - 0.1);
  // kolumny ze schodkowymi kapitelami i żłobieniami
  for (const s of [-1, 1]) {
    const x = s * (OW / 2 + 0.2);
    box(0.4, topY, 0.24, mat.goldDark, x, topY / 2, FZ + 0.04);
    for (const dx of [-0.11, 0, 0.11]) box(0.035, topY - 0.5, 0.02, mat.gold, x + dx, topY / 2, FZ + 0.17);
    box(0.52, 0.12, 0.3, mat.gold, x, topY - 0.06, FZ + 0.05);
    box(0.62, 0.08, 0.34, mat.goldDark, x, topY + 0.04, FZ + 0.05);
    box(0.52, 0.1, 0.3, mat.gold, x, 0.05, FZ + 0.05);
  }
  // nadproże i wachlarz (sunburst)
  box(OW + 1.2, 0.36, 0.26, mat.goldDark, 0, topY + 0.26, FZ + 0.05);
  box(OW + 1.2, 0.05, 0.28, mat.gold, 0, topY + 0.1, FZ + 0.06);
  box(OW + 1.2, 0.05, 0.28, mat.gold, 0, topY + 0.42, FZ + 0.06);
  const FAN_SY = 0.58; // spłaszczenie wachlarza (i łuku żarówek) w pionie
  {
    const rays = 15;
    const R = 0.72;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI;
      const a1 = ((i + 1) / rays) * Math.PI;
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
      sh.lineTo(Math.cos(a1) * R, Math.sin(a1) * R);
      sh.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: i % 2 ? 0.03 : 0.05, bevelEnabled: false });
      const m = mesh(g, i % 2 ? mat.goldDark : mat.gold);
      m.position.set(0, topY + 0.44, FZ + 0.04);
      m.scale.y = FAN_SY; // spłaszczony półowal – pełny półkole wchodziło w sufit sali
    }
    const hub = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24, 1, false, 0, Math.PI), mat.gold);
    hub.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
    hub.position.set(0, topY + 0.44, FZ + 0.08);
    // napis klubu na nadprożu
    // licznik tokenów na nadprożu (w miejscu napisu klubu); zawartość rysuje drawCounter co klatkę
    sign = T(2048, 192, (g, w, h) => {
      g.fillStyle = '#2b1a0c';
      g.fillRect(0, 0, w, h);
    });
    const plate = mesh(new THREE.PlaneGeometry(2.4, 0.22), new THREE.MeshBasicMaterial({ map: sign, color: new THREE.Color(1, 1, 1).multiplyScalar(1.25) }), group, { cast: false });
    plate.position.set(0, topY + 0.26, FZ + 0.185);

    // obudowa kasy rejestrującej wokół licznika: mosiężna ramka wystająca z nadproża, zaokrąglone boki, nity,
    // z prawej korbka (kręci się w rytm – patrz update)
    const CY = topY + 0.26;
    const CW = 2.5;
    const CH = 0.325;
    const BAR = 0.05;
    const CZ0 = FZ + 0.18; // przód nadproża
    const CD = 0.09;
    box(CW, BAR, CD, mat.gold, 0, CY + CH / 2 - BAR / 2, CZ0 + CD / 2);
    box(CW, BAR, CD, mat.gold, 0, CY - CH / 2 + BAR / 2, CZ0 + CD / 2);
    for (const s of [-1, 1]) box(BAR, CH, CD, mat.gold, s * (CW / 2 - BAR / 2), CY, CZ0 + CD / 2);
    // wewnętrzna ciemna listwa – głębia okienka
    box(CW - 2 * BAR, 0.012, 0.02, mat.goldDark, 0, CY + CH / 2 - BAR - 0.006, CZ0 + CD - 0.01);
    box(CW - 2 * BAR, 0.012, 0.02, mat.goldDark, 0, CY - CH / 2 + BAR + 0.006, CZ0 + CD - 0.01);
    for (const s of [-1, 1]) {
      const cap = mesh(new THREE.CylinderGeometry(CH / 2, CH / 2, CD, 24, 1, false, s > 0 ? 0 : Math.PI, Math.PI), mat.goldDark);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(s * (CW / 2), CY, CZ0 + CD / 2);
      // rozeta na zaokrągleniu
      const ros = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), mat.gold, group, { cast: false });
      ros.rotation.x = Math.PI / 2;
      ros.position.set(s * (CW / 2 + CH * 0.2), CY, CZ0 + CD + 0.01);
    }
    const rivetGeo = new THREE.SphereGeometry(0.011, 8, 6);
    for (let x = -CW / 2 + 0.12; x <= CW / 2 - 0.1; x += 0.2) {
      for (const y of [CY + CH / 2 - BAR / 2, CY - CH / 2 + BAR / 2]) {
        const r = mesh(rivetGeo, mat.goldDark, group, { cast: false });
        r.position.set(x, y, CZ0 + CD + 0.004);
      }
    }
    // korbka kasy po prawej: oś, ramię, gałka (obrót wokół osi x)
    crank = new THREE.Group();
    crank.position.set(CW / 2 + CH / 2, CY, CZ0 + CD / 2);
    group.add(crank);
    const axle = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 12), mat.goldDark, crank);
    axle.rotation.z = Math.PI / 2;
    axle.position.x = 0.045;
    box(0.022, 0.17, 0.032, mat.gold, 0.09, -0.07, 0, crank);
    const knob = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 12), mat.black, crank);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.13, -0.15, 0);
  }

  // żarówki na łuku wachlarza: biegną w kółko jak w neonie, przy dęciakach szybciej, przy „bardzo” błyskają na beat
  {
    const FC = new THREE.Vector3(0, topY + 0.44, FZ + 0.04);
    const RB = 0.8;
    const rim = mesh(new THREE.TorusGeometry(RB, 0.02, 8, 48, Math.PI), mat.gold, group, { cast: false });
    rim.position.copy(FC).add(new THREE.Vector3(0, 0, 0.03));
    rim.scale.y = FAN_SY;
    const bulbGeo = new THREE.SphereGeometry(0.03, 12, 8);
    const socketGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12);
    const n = 17;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1 - (i + 0.5) / n); // od lewej do prawej
      const p = new THREE.Vector3(Math.cos(a) * RB, Math.sin(a) * RB * FAN_SY, 0).add(FC);
      const so = mesh(socketGeo, mat.goldDark, group, { cast: false });
      so.rotation.x = Math.PI / 2;
      so.position.copy(p).add(new THREE.Vector3(0, 0, 0.045));
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.warm) });
      const b = mesh(bulbGeo, m, group, { cast: false });
      b.position.copy(p).add(new THREE.Vector3(0, 0, 0.075));
      fanBulbs.push(m);
    }
  }

  // ------------------------------------------------------------ kurtyny: rozsunięte i podwiązane, lambrekin z frędzlami
  const curtains = new THREE.Group();
  group.add(curtains);
  const CZ = FZ - 0.3;
  const drapeH = K.openH + 0.1;
  const drape = (s) => {
    const W = OW / 2 + 0.15; // pełna szerokość połowy kurtyny
    const tie = 1.25 / drapeH; // wysokość podwiązania (ułamek)
    const geo = new THREE.PlaneGeometry(1, 1, 64, 48);
    const p = geo.attributes.position;
    const sm = (x) => x * x * (3 - 2 * x);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5; // 0 = zewnętrzna krawędź
      const v = p.getY(i) + 0.5;
      let wv;
      if (v >= tie) wv = 0.27 + 0.73 * Math.pow(sm((v - tie) / (1 - tie)), 0.75);
      else wv = 0.27 + 0.28 * sm((tie - v) / tie);
      const width = W * wv;
      const gather = 1 - wv;
      const x = s * (OW / 2 + 0.15 - u * width);
      const z = (0.035 + 0.09 * gather) * Math.sin(u * 9 * Math.PI * 2 * (0.6 + 0.4 * wv)) + 0.12 * gather;
      p.setXYZ(i, x, v * drapeH + SH, z);
    }
    geo.computeVertexNormals();
    const m = mesh(geo, mat.red, curtains);
    m.position.z = CZ;
    // złoty sznur z chwostem w miejscu podwiązania
    const tieY = SH + tie * drapeH;
    const tx = s * (OW / 2 + 0.15 - W * 0.27 * 0.5);
    const rope = mesh(new THREE.TorusGeometry(W * 0.15, 0.022, 8, 28), mat.gold, curtains);
    rope.scale.set(1, 0.35, 1.4);
    rope.position.set(tx, tieY, CZ + 0.12);
    rope.rotation.x = Math.PI / 2;
    const tassel = new THREE.Group();
    tassel.position.set(tx - s * W * 0.12, tieY - 0.02, CZ + 0.24);
    curtains.add(tassel);
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6).translate(0, -0.09, 0), mat.gold, tassel);
    mesh(new THREE.SphereGeometry(0.035, 12, 10), mat.gold, tassel).position.y = -0.2;
    mesh(new THREE.ConeGeometry(0.06, 0.16, 14, 1, true), mat.goldDark, tassel).position.y = -0.3;
    return tassel;
  };
  const tassels = [drape(-1), drape(1)];

  // lambrekin z łukami (swagami) i złotymi frędzlami
  {
    const VW = OW + 0.5;
    const VH = 0.55;
    const swags = 3;
    const geo = new THREE.PlaneGeometry(VW, VH, 120, 10);
    const p = geo.attributes.position;
    const hem = (x) => -VH / 2 - 0.16 * Math.abs(Math.sin(((x + VW / 2) / VW) * swags * Math.PI));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const v = (y + VH / 2) / VH; // 1 = góra
      const ny = VH / 2 - (1 - v) * (VH / 2 - hem(x));
      const z = 0.05 * Math.sin(x * 14) * (1 - v) + 0.08 * Math.abs(Math.sin(((x + VW / 2) / VW) * swags * Math.PI)) * (1 - v);
      p.setXYZ(i, x, ny, z);
    }
    geo.computeVertexNormals();
    const val = mesh(geo, mat.red, curtains);
    val.position.set(0, topY - VH / 2 + 0.06, FZ - 0.15);
    // złota lamówka wzdłuż dolnej krawędzi i frędzle
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const x = -VW / 2 + (i / 90) * VW;
      pts.push(new THREE.Vector3(x, hem(x) + topY - VH / 2 + 0.06 + VH / 2 - VH / 2, FZ - 0.08 + 0.08 * Math.abs(Math.sin(((x + VW / 2) / VW) * swags * Math.PI))));
    }
    // poprawka: krawędź = hem(x) w układzie lambrekinu przesuniętym o position.y
    pts.forEach((pt) => (pt.y = hem(pt.x) + val.position.y));
    const trim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.018, 6), mat.gold, curtains);
    trim.name = 'lamowka';
    const n = 120;
    const fringe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.1, 0.005).translate(0, -0.05, 0), mat.gold, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const x = -VW / 2 + ((i + 0.5) / n) * VW;
      m4.makeTranslation(x, hem(x) + val.position.y - 0.01, FZ - 0.08 + 0.08 * Math.abs(Math.sin(((x + VW / 2) / VW) * swags * Math.PI)));
      fringe.setMatrixAt(i, m4);
    }
    fringe.castShadow = true;
    curtains.add(fringe);
  }

  // ------------------------------------------------------------ stoliki z lampkami
  const tables = new THREE.Group();
  group.add(tables);
  const glowTex = T(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,190,110,0.9)');
    gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const chairGeo = {
    seat: new THREE.CylinderGeometry(0.15, 0.15, 0.035, 20),
    leg: new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6),
    // oparcie gięte (jak krzesła z lat 20.): słupki wychodzą z tylnej krawędzi siedziska (x ±0,1 – tu okrągłe siedzisko
    // jest jeszcze dość szerokie), łuk u góry, lekko odchylone do tyłu; dawny półokrąg był szerszy i wisiał obok siedziska
    back: new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [-0.1, 0.29, -0.105],
          [-0.106, 0.4, -0.125],
          [-0.09, 0.49, -0.14],
          [0, 0.54, -0.15],
          [0.09, 0.49, -0.14],
          [0.106, 0.4, -0.125],
          [0.1, 0.29, -0.105],
        ].map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      ),
      48,
      0.015,
      6,
      false,
    ),
  };
  const lampShades = [];
  K.tables.forEach(([x, z], i) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.rotation.y = (i * 1.7) % (Math.PI * 2);
    tables.add(tg);
    mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.04, 20), mat.black, tg).position.y = 0.02;
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 10), mat.goldDark, tg).position.y = 0.24;
    // obrus z fałdkami
    const cloth = mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.2, 40, 1, true), M(C.cloth, { side: THREE.DoubleSide }), tg);
    cloth.position.y = 0.38;
    const cp = cloth.geometry.attributes.position;
    for (let k = 0; k < cp.count; k++) {
      const a = Math.atan2(cp.getZ(k), cp.getX(k));
      const r = Math.hypot(cp.getX(k), cp.getZ(k)) * (1 + (cp.getY(k) < 0 ? 0.04 * Math.sin(a * 10) : 0));
      cp.setXYZ(k, Math.cos(a) * r, cp.getY(k), Math.sin(a) * r);
    }
    cloth.geometry.computeVertexNormals();
    mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 40), M(C.cloth), tg).position.y = 0.48;
    // plama ciepłego światła na obrusie
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32).rotateX(-Math.PI / 2), glowMat);
    pool.position.y = 0.492;
    tg.add(pool);
    noInk.push(pool);
    // lampka z abażurem w frędzle
    mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.02, 14), mat.gold, tg).position.set(0.12, 0.5, -0.08);
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), mat.gold, tg).position.set(0.12, 0.6, -0.08);
    const shade = mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.09, 18, 1, true), mat.lampShade, tg, { cast: false });
    shade.position.set(0.12, 0.7, -0.08);
    lampShades.push(shade);
    const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.09, 0.025, 18, 1, true), mat.gold);
    fr.position.set(0.12, 0.645, -0.08);
    tg.add(fr);
    // kieliszki
    for (const [gx, gz] of [
      [-0.15, 0.1],
      [0.05, 0.2],
    ]) {
      const prof = [
        [0.0, 0],
        [0.035, 0],
        [0.004, 0.01],
        [0.004, 0.08],
        [0.04, 0.1],
        [0.045, 0.12],
      ].map(([r, y]) => new THREE.Vector2(r, y));
      const gl = mesh(new THREE.LatheGeometry(prof, 16), mat.glass, tg, { cast: false });
      gl.position.set(gx, 0.49, gz);
    }
    // krzesła dookoła
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + 0.5;
      const ch = new THREE.Group();
      ch.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6);
      ch.rotation.y = -a - Math.PI / 2;
      tg.add(ch);
      mesh(chairGeo.seat, mat.wood, ch).position.y = 0.29;
      for (const [lx, lz] of [
        [0.1, 0.1],
        [-0.1, 0.1],
        [0.1, -0.1],
        [-0.1, -0.1],
      ])
        mesh(chairGeo.leg, mat.goldDark, ch).position.set(lx, 0.14, lz);
      mesh(chairGeo.back, mat.wood, ch);
    }
  });

  // ------------------------------------------------------------ pianola (gra sama) przy scenie – pianola.js
  const pianola = createPianola(THREE, { notes: pianoNotes, grad, beatPos });
  pianola.group.position.set(...K.pianola.pos);
  pianola.group.rotation.y = K.pianola.rotY;
  group.add(pianola.group);
  noInk.push(...pianola.noInk);
  // ------------------------------------------------------------ sekcja dęta (gra sama) na prawej części sceny – dety.js
  const dety = createBrass(THREE, { data: brass, grad, beatPos, beats });
  dety.group.position.set(K.dety.pos[0], K.stageH + K.dety.pos[1], K.dety.pos[2]);
  dety.group.rotation.y = K.dety.rotY;
  group.add(dety.group);
  noInk.push(...dety.noInk);
  // ciepły reflektor nad pianolą (ujęcie otwierające)
  const pianoSpot = new THREE.SpotLight(0xffc27a, 55, 0, 0.4, 0.6, 2);
  pianoSpot.position.set(K.pianola.pos[0] + 1.2, 3.9, K.pianola.pos[2] + 1.6);
  pianoSpot.target.position.set(K.pianola.pos[0] + 0.2, 0.9, K.pianola.pos[2] + 0.3);
  pianoSpot.castShadow = true;
  pianoSpot.shadow.mapSize.set(1024, 1024);
  pianoSpot.shadow.bias = -0.0004;
  group.add(pianoSpot, pianoSpot.target);

  // ------------------------------------------------------------ kinkiety (wachlarze) na ścianach
  for (const s of [-1, 1])
    for (let z = 1.2; z < K.hallD - 0.5; z += 2.5) {
      const sc = new THREE.Group();
      sc.position.set(s * (K.hallW / 2 - 0.02), 2.3, z);
      sc.rotation.y = -s * Math.PI / 2;
      group.add(sc);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24, 0, Math.PI), mat.sconce);
      fan.position.z = 0.02;
      sc.add(fan);
      const rim = mesh(new THREE.TorusGeometry(0.26, 0.015, 6, 24, Math.PI), mat.gold, sc, { cast: false });
      rim.position.z = 0.03;
      for (let r = 1; r < 6; r++) {
        const a = (r / 6) * Math.PI;
        const ray = mesh(new THREE.BoxGeometry(0.008, 0.26, 0.01).translate(0, 0.13, 0), mat.goldDark, sc, { cast: false });
        ray.rotation.z = a - Math.PI / 2;
        ray.position.z = 0.035;
      }
    }

  // ------------------------------------------------------------ drzwi speakeasy z okienkiem (tył sali)
  {
    const d = new THREE.Group();
    d.position.set(-3.6, 0, K.hallD - 0.03);
    d.rotation.y = Math.PI;
    group.add(d);
    box(1.0, 2.2, 0.06, mat.wood, 0, 1.1, 0, d);
    box(1.16, 0.1, 0.1, mat.goldDark, 0, 2.25, 0, d);
    for (const x of [-0.55, 0.55]) box(0.08, 2.25, 0.1, mat.goldDark, x, 1.12, 0, d);
    box(0.28, 0.08, 0.02, mat.black, 0, 1.62, 0.04, d).name = 'okienko';
    mesh(new THREE.SphereGeometry(0.035, 12, 8), mat.gold, d).position.set(0.36, 1.05, 0.06);
  }

  // ------------------------------------------------------------ rzutnik na końcu sali + snop na ekran
  const P = K.projector;
  const proj = new THREE.Group();
  proj.position.set(P.x, P.y, P.z);
  group.add(proj);
  box(1.6, 0.06, 0.8, mat.wood, 0, -0.33, 0.1, proj); // półka
  box(0.38, 0.36, 0.55, mat.black, 0, -0.12, 0.1, proj);
  const lens = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 18), mat.goldDark, proj);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.08, -0.25);
  const reels = [];
  for (const dz of [-0.12, 0.3]) {
    const r = new THREE.Group();
    r.position.set(0, 0.24, dz);
    proj.add(r);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), mat.goldDark, r).rotation.z = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const h = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), mat.black, r);
      h.rotation.z = Math.PI / 2;
      const a = (k / 3) * Math.PI * 2;
      h.position.set(0, Math.cos(a) * 0.11, Math.sin(a) * 0.11);
    }
    reels.push(r);
  }

  const beamMat = (color, opacity, smoke = 1, fadeIn = 0.1) =>
    new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: opacity }, uTime: { value: 0 }, uSmoke: { value: smoke }, uFadeIn: { value: fadeIn }, uColor: { value: new THREE.Color(color) } },
      vertexShader: beamVS,
      fragmentShader: beamFS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  const beams = [];
  // stożek od reflektora do celu (otwarty, aT = 0 przy reflektorze, 1 przy celu)
  const coneBeam = (from, to, radius, color, opacity) => {
    const dir = to.clone().sub(from);
    const L = dir.length();
    const geo = new THREE.ConeGeometry(radius, L, 40, 8, true).translate(0, -L / 2, 0);
    const pp = geo.attributes.position;
    const aT = new Float32Array(pp.count);
    for (let i = 0; i < pp.count; i++) aT[i] = -pp.getY(i) / L;
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
    const m = new THREE.Mesh(geo, beamMat(color, opacity, 1, 0.55));
    m.position.copy(from);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    group.add(m);
    noInk.push(m);
    beams.push(m);
    return m;
  };
  // snop rzutnika: ostrosłup od obiektywu do rogów ekranu
  {
    const apex = new THREE.Vector3(P.x, P.y - 0.08, P.z - 0.33);
    const z = S.z + 0.02;
    const cs = [
      [-S.w / 2, S.y - S.h / 2],
      [S.w / 2, S.y - S.h / 2],
      [S.w / 2, S.y + S.h / 2],
      [-S.w / 2, S.y + S.h / 2],
    ].map(([x, y]) => new THREE.Vector3(x, y, z));
    const pos = [];
    const at = [];
    const seg = 10;
    for (let k = 0; k < 4; k++) {
      const a = cs[k];
      const b = cs[(k + 1) % 4];
      for (let i = 0; i < seg; i++)
        for (let j = 0; j < 4; j++) {
          // pasy wzdłuż snopu (żeby dym w shaderze miał wierzchołki pośrodku)
          const t0 = i / seg;
          const t1 = (i + 1) / seg;
          const pA0 = apex.clone().lerp(a, t0);
          const pB0 = apex.clone().lerp(b, t0);
          const pA1 = apex.clone().lerp(a, t1);
          const pB1 = apex.clone().lerp(b, t1);
          const l0 = j / 4;
          const l1 = (j + 1) / 4;
          const q00 = pA0.clone().lerp(pB0, l0);
          const q01 = pA0.clone().lerp(pB0, l1);
          const q10 = pA1.clone().lerp(pB1, l0);
          const q11 = pA1.clone().lerp(pB1, l1);
          pos.push(...q00.toArray(), ...q10.toArray(), ...q11.toArray(), ...q00.toArray(), ...q11.toArray(), ...q01.toArray());
          at.push(t0, t1, t1, t0, t1, t0);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1));
    geo.computeVertexNormals();
    const pm = new THREE.Mesh(geo, beamMat(0xfff0d0, 0.09));
    pm.material.uniforms.uOpacity.value = 0.07;
    group.add(pm);
    noInk.push(pm);
    beams.push(pm);
  }

  // ------------------------------------------------------------ światła
  const hemi = new THREE.HemisphereLight(0xffd8a8, 0x120806, 0.18);
  group.add(hemi);
  const target = new THREE.Vector3(K.diva.x, SH + 0.65, K.diva.z); // głowa/tułów diwy
  const follow = [];
  for (const s of [-1, 1]) {
    const sp = new THREE.SpotLight(0xfff0d8, 120, 0, 0.085, 0.35, 2);
    sp.position.set(s * 2.6, 4.25, 8.2);
    sp.target.position.copy(target);
    sp.castShadow = s < 0;
    sp.shadow.mapSize.set(2048, 2048);
    sp.shadow.bias = -0.0003;
    sp.shadow.normalBias = 0.01;
    group.add(sp, sp.target);
    follow.push(sp);
  }
  const followBeams = follow.map((sp) => coneBeam(sp.position, sp.target.position.clone().setY(SH), Math.tan(0.085) * 9.6, 0xfff0d8, 0.04));
  // ciepła plama na scenie z góry, kontra, rampa, poświata ekranu
  const wash = new THREE.SpotLight(0xffb860, 30, 0, 0.55, 0.8, 2);
  wash.position.set(0, 4.2, 0.6);
  wash.target.position.set(0, SH, -1.3);
  wash.castShadow = true;
  wash.shadow.mapSize.set(1024, 1024);
  group.add(wash, wash.target);
  const rim = new THREE.SpotLight(0xffd59a, 14, 0, 0.4, 0.7, 2);
  rim.position.set(0.4, 3.6, -2.5);
  rim.target.position.copy(target);
  group.add(rim, rim.target);
  const foot = new THREE.SpotLight(0xffc888, 5, 0, 0.9, 0.9, 2);
  foot.position.set(0, SH + 0.05, -0.1);
  foot.target.position.set(0, SH + 1.3, -1.2);
  group.add(foot, foot.target);
  const archLight = new THREE.SpotLight(0xffd08a, 26, 0, 0.42, 0.6, 2);
  archLight.position.set(0, 4.4, 4.2);
  archLight.target.position.set(0, topY + 0.3, FZ);
  group.add(archLight, archLight.target);
  const screenGlow = new THREE.PointLight(0xfff0d8, 1.2, 4, 2);
  screenGlow.position.set(0, S.y, S.z + 0.6);
  group.add(screenGlow);
  // światło lampek przy stolikach (kilka wspólnych źródeł zamiast jednego na stolik)
  for (const [x, z] of [
    [-1.8, 1.8],
    [1.8, 1.8],
    [-1.8, 4.2],
    [1.8, 4.2],
    [0, 5.6],
  ]) {
    const pl = new THREE.PointLight(0xffb060, 1.6, 3.2, 2);
    pl.position.set(x, 0.9, z);
    group.add(pl);
  }
  for (const s of [-1, 1]) {
    const wl = new THREE.PointLight(0xffb868, 1.4, 4, 2);
    wl.position.set(s * (K.hallW / 2 - 0.6), 2.4, 4.9);
    group.add(wl);
  }

  // ------------------------------------------------------------ dym: mgła w głąb + kłęby przy suficie i lampach
  scene.fog = new THREE.FogExp2(0x120a07, 0.035);
  const smokeTex = T(256, 256, smokeSprite);
  const puffs = [];
  const r = rng(77);
  for (let i = 0; i < 46; i++) {
    const m = new THREE.SpriteMaterial({ map: smokeTex, color: 0xb59a80, transparent: true, opacity: 0.05 + r() * 0.06, depthWrite: false });
    const sp = new THREE.Sprite(m);
    const base = new THREE.Vector3((r() - 0.5) * (K.hallW - 1.5), 1.6 + r() * 2.8, -1 + r() * (K.hallD - 0.5));
    const sc = 1.6 + r() * 2.6;
    sp.scale.set(sc, sc * 0.7, 1);
    group.add(sp);
    noInk.push(sp);
    puffs.push({ sp, base, ph: r() * 10, sp0: 0.03 + r() * 0.05 });
  }

  // ------------------------------------------------------------ czas
  /** licznik tokenów: 9 bębenków jak w kasie; cyfra i przewija się, gdy niższe są na 9 (jak drogomierz) */
  function drawCounter(g, w, h, t) {
    const L = K.licznik;
    const dur = L.do - L.od;
    const u = Math.min(1, Math.max(0, (t - L.od) / dur));
    const ek = Math.exp(L.k) - 1;
    const N = u >= 1 ? L.max : (L.max * (Math.exp(L.k * u) - 1)) / ek;
    const rate = u < 1 ? (L.max * L.k * Math.exp(L.k * u)) / ek / dur : 0; // tokenów na sekundę
    g.fillStyle = '#2b1a0c';
    g.fillRect(0, 0, w, h);
    // etykieta
    g.font = `bold ${Math.round(h * 0.52)}px Georgia, 'Times New Roman', serif`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#e8c068';
    g.fillText('TOKENS', w * 0.035, h / 2 + h * 0.03);
    // bębenki
    const n = 9;
    const cw = h * 0.68;
    const ch = h * 0.8;
    const sep = h * 0.22;
    const total = n * cw + 2 * sep;
    let x = w * 0.965 - total;
    const y0 = (h - ch) / 2;
    g.font = `bold ${Math.round(ch * 0.78)}px 'Courier New', monospace`;
    g.textAlign = 'center';
    for (let j = 0; j < n; j++) {
      const i = n - 1 - j; // miejsce dziesiętne (10^i)
      const pv = Math.pow(10, i);
      const low = N % pv;
      let pos = i === 0 ? N : Math.floor(N / pv) + Math.min(1, Math.max(0, low - (pv - 1)));
      const spin = rate / pv; // cyfr na sekundę (prawdziwe)
      // bęben nie kręci się szybciej niż `cap` (jedności najszybciej, każdy wyższy rząd wolniej): ponad limitem
      // pokazuje cyfry „w biegu” z tą prędkością – cyfra stoi, potem szybko przeskakuje, więc każdy rząd widać
      const cap = L.limit / (1 + 0.45 * i);
      if (spin > cap) {
        const q = cap * t + i * 3.7;
        const f = q - Math.floor(q);
        const roll = 0.4; // ułamek czasu cyfry na przeskok
        const e = f < 1 - roll ? 0 : (f - (1 - roll)) / roll;
        pos = Math.floor(q) + e * e * (3 - 2 * e);
      }
      // bęben: ciemny walec z połyskiem
      const gr = g.createLinearGradient(0, y0, 0, y0 + ch);
      gr.addColorStop(0, '#050302');
      gr.addColorStop(0.5, '#2a2119');
      gr.addColorStop(1, '#050302');
      g.fillStyle = gr;
      g.fillRect(x, y0, cw, ch);
      g.save();
      g.beginPath();
      g.rect(x, y0, cw, ch);
      g.clip();
      g.fillStyle = '#f3e2b0';
      {
        const p = pos;
        const d = Math.floor(p);
        const f = p - d;
        const cy = y0 + ch / 2 + ch * 0.05;
        g.fillText(String(((d % 10) + 10) % 10), x + cw / 2, cy - f * ch);
        g.fillText(String((d + 1) % 10), x + cw / 2, cy + (1 - f) * ch);
      }
      g.restore();
      // cień walca i złota ramka
      const sh = g.createLinearGradient(0, y0, 0, y0 + ch);
      sh.addColorStop(0, 'rgba(0,0,0,0.75)');
      sh.addColorStop(0.3, 'rgba(0,0,0,0)');
      sh.addColorStop(0.7, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(0,0,0,0.75)');
      g.fillStyle = sh;
      g.fillRect(x, y0, cw, ch);
      g.strokeStyle = '#c9963c';
      g.lineWidth = h * 0.03;
      g.strokeRect(x, y0, cw, ch);
      x += cw;
      if (i === 6 || i === 3) {
        // przecinek tysięcy
        g.fillStyle = '#e8c068';
        g.beginPath();
        g.arc(x + sep / 2, y0 + ch * 0.86, h * 0.045, 0, Math.PI * 2);
        g.fill();
        x += sep;
      }
    }
    // okienko kasy: cień ramki u góry i ukośny odblask szybki
    const top = g.createLinearGradient(0, 0, 0, h * 0.3);
    top.addColorStop(0, 'rgba(0,0,0,0.55)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = top;
    g.fillRect(0, 0, w, h * 0.3);
    g.fillStyle = 'rgba(255,240,210,0.08)';
    for (const [x0, bw] of [[0.3, 0.06], [0.39, 0.02], [0.72, 0.04]]) {
      g.beginPath();
      g.moveTo(w * x0, 0);
      g.lineTo(w * (x0 + bw), 0);
      g.lineTo(w * (x0 + bw) - h * 0.6, h);
      g.lineTo(w * x0 - h * 0.6, h);
      g.fill();
    }
  }

  /** licznik nad sceną: rysowany co klatkę, po dojściu do `max` już stoi (bez przerysowywania) */
  function updateSign(t) {
    const done = t >= K.licznik.do;
    if (done && signShown === 'koniec') return;
    const c = sign.image;
    drawCounter(c.getContext('2d'), c.width, c.height, t);
    sign.needsUpdate = true;
    signShown = done ? 'koniec' : 'licznik';
  }

  function update(t) {
    updateSign(t);
    {
      const b = beatAt(t);
      const lvl = dety.level?.(t) ?? 0;
      // korbka: pół obrotu co 2 beaty – szarpnięcie i stop, jak przy nabijaniu sprzedaży
      const q = b / 2;
      const f = q - Math.floor(q);
      const e = Math.min(1, f / 0.35);
      crank.rotation.x = -Math.PI * (Math.floor(q) + e * e * (3 - 2 * e));
      // żarówki: co trzecia świeci, wzór przesuwa się co pół beatu (przy dęciakach co ćwierć)
      const step = Math.floor(b * (lvl > 0.5 ? 4 : 2));
      const flash = lvl > 1.5 && b - Math.floor(b) < 0.15; // „bardzo mocno”: wszystkie błyskają na beat
      fanBulbs.forEach((m, i) => {
        const on = flash || (((i - step) % 3) + 3) % 3 === 0;
        m.color.set(C.warm).multiplyScalar(on ? 4 : 0.35);
      });
    }
    {
      // rampa: żarówka i na beacie m błyska, jeśli hash(m, i) < szansa (liczone z czasu – przewijanie i nagrywanie działają)
      const b = beatAt(t);
      const n = Math.floor(b);
      const lvl = dety.level?.(t) ?? 0;
      const chance = Math.min(0.9, rampa.szansa * (1 + 0.6 * lvl));
      const hash = (m, i) => {
        const x = Math.sin(m * 12.9898 + i * 78.233) * 43758.5453;
        return x - Math.floor(x);
      };
      footBulbs.forEach((m, i) => {
        let k = 0;
        for (let d = 0; d < 3; d++) if (hash(n - d, i) < chance) k = Math.max(k, Math.exp(-(b - (n - d)) * 2.6));
        m.color.set(C.warm).multiplyScalar(4 * (rampa.tlo + (1.5 - rampa.tlo) * k * rampa.blysk)); // tło ↔ szczyt błysku (×1,5 dawnej jasności)
      });
    }
    reels.forEach((rr, i) => (rr.rotation.x = -t * (i ? 2.1 : 3.0)));
    pianola.update(t);
    dety.update(t);
    beams.forEach((b) => (b.material.uniforms.uTime.value = t));
    // projektor migocze (24 kl./s)
    const fl = 1 + 0.05 * Math.sin(Math.floor(t * 24) * 12.9898);
    screenMat.color.setScalar(0.95 * fl);
    puffs.forEach(({ sp, base, ph, sp0 }) => {
      sp.position.set(base.x + Math.sin(t * sp0 + ph) * 0.8, base.y + Math.sin(t * sp0 * 0.7 + ph * 2) * 0.25, base.z + Math.cos(t * sp0 * 0.8 + ph) * 0.6);
      sp.material.rotation = ph + t * 0.02;
    });
    tassels.forEach((ts, i) => (ts.rotation.z = 0.04 * Math.sin(t * 1.3 + i * 2)));
  }

  /** reflektory prowadzące śledzą punkt (np. diwę) */
  function aim(p) {
    follow.forEach((sp, i) => {
      sp.target.position.copy(p);
      const fb = followBeams[i];
      const dir = p.clone().setY(SH).sub(sp.position);
      fb.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    });
    rim.target.position.copy(p);
  }

  function dispose() {
    textures.forEach((t) => t.dispose());
    pianola.dispose();
    dety.dispose();
    grad.dispose(); // geometrie i materiały w scenie zwalnia stage.js
    scene.fog = null;
  }

  return { group, noInk, follow, wash, beams, followBeams, pianola, dety, rampa, update, aim, dispose };
}
