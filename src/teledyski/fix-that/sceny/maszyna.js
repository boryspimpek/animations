// Scena pełnoekranowa „Maszyna do pisania” (zwrotka 2, wersy 13–16 – rozmowa z AI, czat z 1920 roku).
// Bez postaci: maszyna pisze sama. Taśma dwukolorowa: prośby człowieka na czerwono (kolor zostaje w czerni i bieli –
// ręczne podbarwianie, uKeep), odpowiedzi AI na czarno. Na kartce tylko dialog z tekstu (użytkownik: wstawki = chaos).
// Gagi bez czytania: „more human” = plama po kawie, „shorter” = górna część kartki odpada, „long” = pusty rulon;
// wers 16 pisze się już zwyczajnie (użytkownik odrzucił przewijanie, nożyczki i rozdarcie – za szybko, chaos).
// Ruch na dwójki (12 kl./s).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toonGradient } from '../diwa-rurki.js';
import { createPipeline } from '../obraz.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => {
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------ kartka (canvas) – geometria w pikselach
const PX = { w: 1536, h: 2760, margin: 80, top: 70, cw: 40, lh: 78, font: 66 }; // najdłuższy wiersz: 33 znaki
const COLS = 34;
const PAPER_W = 0.21; // m
const S = PAPER_W / PX.w; // m na piksel
const PAPER_H = PX.h * S;
const RED = '#d80c16';
const INK = '#1a1918';

const KEYROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM,.'];
const ALIAS = { '!': '1', '"': '2', "'": '7', '?': '.', '—': '0', '-': '0', ';': 'L', ':': 'L' };

export function createMaszyna(THREE, { renderer, LINES, wordTime }) {
  const W = (l, w) => wordTime(l, w);
  // ------------------------------------------------------------ oś czasu i treść
  const L13 = LINES[13];
  const L14 = LINES[14];
  const L15 = LINES[15];
  const L16 = LINES[16];
  const T = {
    start: L13.start - 0.35,
    end: LINES[17].start,
  };
  const glyphs = []; // { t, row, col, ch, red }
  let seed = 1;
  const R0 = 3; // pusta kartka nad tekstem
  const push = (t, row, col, ch, red) => glyphs.push({ t, row: row + R0, col, ch, red, seed: seed++ });
  /** tekst pisany równo od t0 do t1 */
  const span = (row, col, text, t0, t1, red = false) => {
    const n = text.length;
    [...text].forEach((ch, i) => ch !== ' ' && push(t0 + ((t1 - t0) * i) / Math.max(1, n - 1), row, col + i, ch, red));
    return col + n;
  };
  /** słowa z linijki – każde pisane w czasie, gdy pada (opcjonalnie podmienione, np. literówki) */
  const sung = (row, col, L, from, to, red, swap = {}) => {
    let c = col;
    for (let i = from; i <= to; i++) {
      const w = L.words[i];
      const txt = swap[w.word] ?? w.word;
      span(row, c, txt, w.start, Math.max(w.start + 0.05, w.end - 0.03), red);
      c += txt.length + 1;
    }
    return c;
  };
  const words = (L, a, b) => L.words.slice(a, b + 1).map((w) => w.word).join(' ');

  // Na kartce tylko dialog z tekstu piosenki (bez wstawek) – widz ma nadążyć czytać.
  // wers 13: prośba, „Done.”, „A little less intense.”
  sung(2, 0, L13, 0, 3, true);
  const done = L13.words[5];
  span(3, 0, 'Done.', done.start, done.end, false);
  sung(4, 0, L13, 6, 9, true);
  // wers 14: prośba + odpowiedź, plama po kawie na „human”
  sung(5, 0, L14, 0, 4, true);
  T.ring = W(14, 'human').end + 0.02;
  T.ringRow = 5;
  sung(6, 0, L14, 6, 9, false);
  // wers 15: shorter → górna część kartki odpada nad „Sure.”, long → pusty rulon wysuwa się w górę
  sung(7, 0, L15, 0, 3, true);
  const sure = L15.words[5];
  span(8, 0, 'Sure.', sure.start, sure.end, false);
  T.cut = sure.end + 0.02;
  T.cutRow = 8 + R0;
  sung(9, 0, L15, 6, 9, true);
  const LONG0 = W(15, 'long').end + 0.03;
  const LONG1 = LONG0 + 0.45;
  const FEED = 12; // pustych wierszy rulonu
  for (let i = 1; i <= FEED; i++) glyphs.push({ t: LONG0 + ((LONG1 - LONG0) * i) / FEED, row: 9 + i + R0, col: -1, ch: '', red: false, feed: true, seed: seed++ });
  // wers 16: zwyczajnie, dwa wiersze; pierwszy dogania śpiew (rulon zajął chwilę), drugi słowo w słowo
  span(10 + FEED, 0, words(L16, 0, 6), LONG1 + 0.04, W(16, 'back?').end, true);
  sung(11 + FEED, 1, L16, 7, 11, true);
  T.end = W(16, 'wrong!"').end + 0.45; // kadr chwilę po ostatnim słowie – żeby dało się przeczytać
  glyphs.sort((a, b) => a.t - b.t);
  const base = glyphs;

  // ------------------------------------------------------------ scena
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141312);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 10);
  scene.add(camera);
  const grad = toonGradient(THREE, [0.38, 0.72, 1]);
  const textures = [];
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  const mat = {
    body: M(0x58585c), // grafit – na czarnym kontur tuszem ginął
    knob: M(0x161616), // gałki wałka czarne – odcinają się od korpusu
    trim: M(0xc8c8c8),
    chrome: M(0xdedede),
    rubber: M(0x34343a), // wałek jaśniejszy od czarnych gałek
    rim: M(0x8a8a8a),
    wood: M(0x5a4a3c),
    ribbonInk: M(0x151515),
    ribbonRed: M(0xb0101a),
  };
  const noInk = [];
  const mesh = (geo, m, parent, cast = true) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    textures.push(t);
    return t;
  };

  // biurko i tło
  const desk = mesh(
    new THREE.PlaneGeometry(2, 1.2).rotateX(-Math.PI / 2),
    M(0xffffff, {
      map: canvasTex(512, 512, (g, w, h) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = `hsl(25, 22%, ${26 + (i % 3) * 3}%)`;
          g.fillRect(0, (i * h) / 8, w, h / 8);
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(0, (i * h) / 8, w, 2);
        }
      }),
    }),
    scene,
    false,
  );
  desk.position.set(0, 0, 0.1);
  const wallBack = mesh(new THREE.PlaneGeometry(3, 1.5), M(0x6e6860), scene, false); // jaśniejsza – sylwetka maszyny na tle
  wallBack.position.set(0, 0.6, -0.6);

  // ------------------------------------------------------------ maszyna (kreskówkowo krępa)
  const tw = new THREE.Group();
  scene.add(tw);
  const STRIKE = new THREE.Vector3(0, 0.135, 0.0); // tu czcionki uderzają w papier
  // korpus
  mesh(new RoundedBoxGeometry(0.32, 0.085, 0.2, 3, 0.02), mat.body, tw).position.set(0, 0.0425, -0.02);
  const deck = mesh(new RoundedBoxGeometry(0.3, 0.03, 0.1, 3, 0.012), mat.body, tw);
  deck.position.set(0, 0.025, 0.11);
  deck.rotation.x = 0.22;
  mesh(new RoundedBoxGeometry(0.33, 0.012, 0.21, 2, 0.005), mat.trim, tw).position.set(0, 0.006, -0.02);
  // tabliczka z nazwą
  const plate = mesh(
    new THREE.PlaneGeometry(0.09, 0.016),
    new THREE.MeshBasicMaterial({
      map: canvasTex(360, 64, (g, w, h) => {
        g.fillStyle = '#1c1c1c';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8e2d2';
        g.font = "bold 38px Georgia, 'Times New Roman', serif";
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('TOKEN  No. 5', w / 2, h / 2 + 2);
      }),
    }),
    tw,
    false,
  );
  plate.position.set(0, 0.07, 0.081);
  plate.rotation.x = -0.5;
  // (dźwignie czcionek celowo pominięte – użytkownik: za dużo ruchu, i tak wiadomo, że to maszyna)
  // osłona koszyka (półokrąg)
  const guard = mesh(new THREE.TorusGeometry(0.068, 0.004, 6, 30, Math.PI), mat.trim, tw);
  guard.rotation.x = -Math.PI / 2;
  guard.position.set(0, 0.072, 0.045);
  // klawisze: 4 rzędy okrągłych, z literami (atlas)
  const atlasChars = KEYROWS.join('');
  const atlas = canvasTex(1024, 128, (g, w, h) => {
    const n = atlasChars.length;
    for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5) * w) / n;
      g.fillStyle = '#f2efe6';
      g.fillRect((i * w) / n, 0, w / n, h);
      g.fillStyle = '#111';
      g.font = `bold ${Math.round(h * 0.55)}px 'Courier New', monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(atlasChars[i], cx, h / 2 + 4);
    }
  });
  const keys = [];
  const keyIndex = {};
  let ki = 0;
  KEYROWS.forEach((row, r) => {
    [...row].forEach((ch, i) => {
      const x = (i - (row.length - 1) / 2) * 0.021 + r * 0.004;
      const z = 0.165 - r * 0.021;
      const y = 0.03 + r * 0.0085;
      const key = new THREE.Group();
      key.position.set(x, y, z);
      tw.add(key);
      mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.02), mat.chrome, key, false).position.y = -0.008;
      const capGeo = new THREE.CircleGeometry(0.0082, 20).rotateX(-Math.PI / 2);
      const uv = capGeo.attributes.uv;
      const n = atlasChars.length;
      for (let v = 0; v < uv.count; v++) uv.setX(v, (ki + uv.getX(v)) / n);
      const cap = mesh(capGeo, M(0xffffff, { map: atlas }), key, false);
      cap.position.y = 0.0045;
      const ring = mesh(new THREE.CylinderGeometry(0.0092, 0.0092, 0.005, 20, 1, true), mat.rim, key, false);
      ring.position.y = 0.002;
      keys.push({ g: key, y });
      keyIndex[ch] = ki++;
    });
  });
  const space = mesh(new RoundedBoxGeometry(0.11, 0.006, 0.012, 2, 0.003), mat.chrome, tw);
  space.position.set(0.01, 0.022, 0.19);
  const keyOf = (ch) => {
    const c = ch.toUpperCase();
    return keyIndex[c] ?? keyIndex[ALIAS[c]] ?? null;
  };
  // taśma: dwie szpule i pasek przy punkcie uderzenia (góra czarna, dół czerwony)
  for (const s of [-1, 1]) {
    const sp = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24), mat.trim, tw);
    sp.position.set(s * 0.1, 0.09, -0.02);
    const hub = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 24), mat.ribbonInk, tw);
    hub.position.copy(sp.position).add(new THREE.Vector3(0, 0.002, 0));
  }
  const ribbon = new THREE.Group();
  ribbon.position.copy(STRIKE).add(new THREE.Vector3(0, -0.011, 0.006));
  tw.add(ribbon);
  mesh(new THREE.BoxGeometry(0.2, 0.0025, 0.001), mat.ribbonInk, ribbon, false).position.y = 0.00125;
  mesh(new THREE.BoxGeometry(0.2, 0.0025, 0.001), mat.ribbonRed, ribbon, false).position.y = -0.00125;
  // dzwonek
  const bell = mesh(new THREE.SphereGeometry(0.012, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.chrome, tw);
  bell.position.set(-0.13, 0.085, 0.03);

  // ------------------------------------------------------------ wózek: wałek, gałki, dźwignia, docisk, papier
  const carriage = new THREE.Group();
  tw.add(carriage);
  const platenR = 0.02;
  const platenC = STRIKE.clone().add(new THREE.Vector3(0, 0, -platenR));
  const platen = mesh(new THREE.CylinderGeometry(platenR, platenR, 0.27, 28).rotateZ(Math.PI / 2), mat.rubber, carriage);
  platen.position.copy(platenC);
  for (const s of [-1, 1]) {
    const knob = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 18).rotateZ(Math.PI / 2), mat.knob, carriage);
    knob.position.copy(platenC).add(new THREE.Vector3(s * 0.15, 0, 0));
    const cap = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 16).rotateZ(Math.PI / 2), mat.chrome, carriage);
    cap.position.copy(knob.position).add(new THREE.Vector3(s * 0.013, 0, 0));
    const rail = mesh(new THREE.BoxGeometry(0.008, 0.03, 0.06), mat.body, carriage);
    rail.position.copy(platenC).add(new THREE.Vector3(s * 0.13, -0.02, -0.02));
  }
  const lever = new THREE.Group();
  lever.position.copy(platenC).add(new THREE.Vector3(-0.15, 0.022, 0));
  carriage.add(lever);
  const lv = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.07).rotateX(Math.PI / 2).translate(0, 0, 0.035), mat.chrome, lever);
  lv.rotation.x = -0.6;
  // (dociskacz papieru celowo pominięty – przy tej odległości zawsze zasłaniał któryś wiersz dialogu)

  // papier: jedna tekstura, kawałki (cała kartka / górna i dolna część); poniżej linii uderzenia przycięte
  const pageC = document.createElement('canvas');
  pageC.width = PX.w;
  pageC.height = PX.h;
  const pg = pageC.getContext('2d');
  const pageTex = new THREE.CanvasTexture(pageC);
  pageTex.colorSpace = THREE.SRGBColorSpace;
  pageTex.anisotropy = 8;
  textures.push(pageTex);
  const paperBase = document.createElement('canvas');
  paperBase.width = PX.w;
  paperBase.height = PX.h;
  {
    const g = paperBase.getContext('2d');
    g.fillStyle = '#f3efe4';
    g.fillRect(0, 0, PX.w, PX.h);
    let s = 99;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(120,110,90,${0.03 + r() * 0.05})`;
      g.fillRect(r() * PX.w, r() * PX.h, 1 + r() * 14, 1);
    }
  }
  const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(STRIKE.y - 0.005));
  renderer.localClippingEnabled = true;
  const paperMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: pageTex, gradientMap: grad, side: THREE.DoubleSide, clippingPlanes: [clip] });
  // w przebiegu konturu kartka też przycięta (inaczej kontury rzeczy za nią przebijają przez papier)
  const paperNormal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, clippingPlanes: [clip] });
  const tilt = new THREE.Group(); // papier lekko odchylony do tyłu, oś w linii uderzenia
  tilt.position.copy(STRIKE).add(new THREE.Vector3(0, 0, 0.0016));
  tilt.rotation.x = -0.22;
  carriage.add(tilt);
  const sheet = new THREE.Group(); // przesuwa się w górę z wierszami
  tilt.add(sheet);
  /** prostokąt kartki od py0 do py1 (piksele od góry) jako osobny kawałek; pivot w lewym dolnym rogu */
  const piece = (py0, py1, px0 = 0, px1 = PX.w) => {
    const w = (px1 - px0) * S;
    const h = (py1 - py0) * S;
    const geo = new THREE.PlaneGeometry(w, h).translate(w / 2, h / 2, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px0 + uv.getX(i) * (px1 - px0)) / PX.w, 1 - (py0 + (1 - uv.getY(i)) * (py1 - py0)) / PX.h);
    const g = new THREE.Group();
    g.position.set(px0 * S - PAPER_W / 2, PAPER_H / 2 - py1 * S, 0); // lewy dolny róg w układzie kartki (środek = 0)
    sheet.add(g);
    const m = new THREE.Mesh(geo, paperMat);
    m.receiveShadow = true;
    m.userData.normalMat = paperNormal;
    g.add(m);
    return g;
  };
  const rowY = (r) => PX.top + (r + 1) * PX.lh; // linia bazowa wiersza (px od góry)
  const colX = (c) => PX.margin + c * PX.cw;
  const cutPx = rowY(T.cutRow) - PX.lh + 6;
  const whole = piece(0, PX.h);
  const upper = piece(0, cutPx);
  const lower = piece(cutPx, PX.h);
  // ------------------------------------------------------------ światło
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2a2a, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-0.5, 0.9, 0.6);
  key.target.position.set(0, 0.1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.2, near: 0.1, far: 3 });
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  // ------------------------------------------------------------ rysowanie kartki (w render, przyrostowo)
  const drawn = { b: -1, ring: false };
  const want = { b: 0, ring: false };
  const drawGlyph = (g, gl) => {
    let r = gl.seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    g.globalAlpha = 0.75 + rnd() * 0.25;
    g.fillStyle = gl.red ? RED : INK;
    g.fillText(gl.ch, colX(gl.col) + PX.cw / 2 + (rnd() - 0.5) * 2, rowY(gl.row) + (rnd() - 0.5) * 3);
  };
  const drawRing = (g) => {
    // plama po filiżance: niedomknięty pierścień + kilka kropli
    const cx = colX(27);
    const cy = rowY(T.ringRow + R0) - 6;
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(110,80,55,0.45)';
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 9 - i * 3;
      g.beginPath();
      g.arc(cx + i * 2, cy - i, 120 + i * 3, 0.3 + i * 0.4, Math.PI * 1.85 + i * 0.2);
      g.stroke();
    }
    g.fillStyle = 'rgba(110,80,55,0.35)';
    for (const [dx, dy, rr] of [
      [150, -50, 12],
      [165, 12, 7],
      [-140, 70, 8],
    ]) {
      g.beginPath();
      g.arc(cx + dx, cy + dy, rr, 0, Math.PI * 2);
      g.fill();
    }
  };
  function drawPage() {
    const g = pg;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'center';
    g.font = `bold ${PX.font}px 'Courier New', Courier, monospace`;
    const forward = drawn.b >= 0 && want.b >= drawn.b && want.ring === drawn.ring;
    if (forward && want.b === drawn.b) return;
    let fromB = drawn.b;
    if (!forward) {
      // pełne przerysowanie (skok osi czasu wstecz albo plama)
      g.globalAlpha = 1;
      g.drawImage(paperBase, 0, 0);
      if (want.ring) drawRing(g);
      fromB = 0;
    }
    for (let i = fromB; i < want.b; i++) drawGlyph(g, base[i]);
    g.globalAlpha = 1;
    Object.assign(drawn, want);
    pageTex.needsUpdate = true;
  }

  // ------------------------------------------------------------ czas
  const pipe = createPipeline(THREE, { renderer, scene, camera, noInk, bloom: { strength: 0.4, radius: 0.4, threshold: 1.3 } });
  pipe.film.uniforms.uBW.value = 1;
  pipe.film.uniforms.uKeep.value = 1;
  pipe.film.uniforms.uGrain.value = 1.8;
  pipe.film.uniforms.uVig.value = 0.8;
  pipe.ink.uniforms.uThick.value = 2.1; // grubszy kontur – maszyna nie zlewa się z tłem
  const lastBefore = (list, t) => {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (list[m].t <= t) lo = m + 1;
      else hi = m;
    }
    return lo; // liczba elementów z t <= czas
  };

  /** położenie kursora po znaku i (kolumna, wiersz); i = -1 – przed pierwszym */
  const posAfter = (i) => (i < 0 ? [0, 2 + R0] : [base[i].col + 1, base[i].row]);
  const TAU_COL = 0.3; // s – wygładzenie ruchu wózka (też powrót karetki)
  const TAU_ROW = 0.3; // s – wygładzenie przesuwu kartki w górę
  /** wygładzony kursor w chwili tt: każdy skok to odpowiedź wykładnicza – ciągłe i liczone z czasu (przewijanie działa) */
  const smoothCursor = (tt) => {
    const nb = lastBefore(base, tt);
    let [c, r] = posAfter(nb - 1);
    for (let i = nb - 1; i >= 0; i--) {
      const age = tt - base[i].t;
      if (age > 6 * Math.max(TAU_COL, TAU_ROW)) break;
      const [c1, r1] = posAfter(i);
      const [c0, r0] = posAfter(i - 1);
      c -= (c1 - c0) * Math.exp(-age / TAU_COL);
      r -= (r1 - r0) * Math.exp(-age / TAU_ROW);
    }
    return [c, r];
  };

  function update(tReal) {
    const t = Math.floor(tReal * 12) / 12;
    const nb = lastBefore(base, t);
    Object.assign(want, { b: nb, ring: t >= T.ring });
    const last = base[nb - 1];
    // wózek w lewo z każdym znakiem, kartka w górę z każdym wierszem – płynnie, w pełnym klatkażu (nie na dwójki)
    const [sc, sr] = smoothCursor(tReal);
    const xLocal = (PX.margin + sc * PX.cw + PX.cw / 2) * S - PAPER_W / 2;
    carriage.position.x = -xLocal;
    sheet.position.y = (PX.top + (sr + 1) * PX.lh - PX.h / 2) * S;
    platen.rotation.x = -sr * 0.3;
    lever.rotation.z = 0;
    // klawisze: uderzenia z ostatnich 0,12 s
    const strikeK = new Float32Array(keys.length);
    {
      const now = t;
      for (let i = nb - 1; i >= 0 && now - base[i].t < 0.12; i--) {
        const gl = base[i];
        if (gl.feed) continue;
        const k = keyOf(gl.ch);
        const a = 1 - (now - gl.t) / 0.12;
        if (k != null) strikeK[k] = Math.max(strikeK[k], a);
      }
      // dzwonek i dźwignia powrotu: przy zmianie wiersza
      const prev = base[nb - 2];
      if (last && prev && last.row !== prev.row && now - last.t < 0.2) {
        const a = 1 - (now - last.t) / 0.2;
        bell.rotation.z = Math.sin(now * 80) * 0.3 * a;
        lv.rotation.x = -0.6 - 0.5 * a;
      } else {
        bell.rotation.z = 0;
        lv.rotation.x = -0.6;
      }
      ribbon.position.y = STRIKE.y - 0.011 + (last && now - last.t < 0.06 ? 0.006 : 0); // podnosi się przy uderzeniu
    }
    keys.forEach((k, i) => (k.g.position.y = k.y - 0.006 * strikeK[i]));

    // kawałki papieru: górna część (nad „Sure.”) odpada do tyłu – obrót wokół dolnej krawędzi i w dół
    const cutK = t >= T.cut ? 1 : 0;
    const fall = t >= T.cut ? clamp01((t - T.cut) / 0.45) : 0;
    whole.visible = cutK < 1;
    upper.visible = lower.visible = cutK >= 1;
    upper.rotation.x = -fall * 1.9;
    upper.position.z = -fall * 0.02;
    upper.position.y = PAPER_H / 2 - cutPx * S - fall * fall * 0.08;
    // kamera: przy kartce, lekki najazd; przy rulonie odjazd w górę (widać pusty rulon), potem wraca do linii pisania
    // kamera w prawdziwym czasie (nie na dwójki) – inaczej przejazdy szły schodkami
    const longK = sstep(LONG0, LONG1 + 0.3, tReal) * (1 - sstep(LONG1 + 0.4, LONG1 + 1.2, tReal));
    // kamera częściowo za kartką (środek tekstu), żeby wiersze nie uciekały z kadru
    // kamera idzie za wózkiem słabiej (i za wygładzonym) – kadr nie drga przy każdej literze
    const camX = 0.5 * (carriage.position.x + (colX(COLS / 2) * S - PAPER_W / 2));
    camera.position.set(camX + 0.015, 0.35 + longK * 0.08, 0.27 - 0.025 * sstep(T.start, T.cut, tReal) + longK * 0.05);
    camera.lookAt(camX, 0.16 + longK * 0.07, -0.035);
    camera.fov = 32;
    camera.updateProjectionMatrix();
    // stary film; przesłona na początku i końcu
    pipe.film.uniforms.uWeave.value = 1;
    pipe.film.uniforms.uFlicker.value = 1.4;
    const open = sstep(T.start, T.start + 0.35, tReal);
    const close = 1 - sstep(T.end - 0.3, T.end, tReal);
    pipe.film.uniforms.uIris.value = 1.15 * Math.min(open, close);
    pipe.film.uniforms.uIrisC.value = [0.5, 0.55];
    pipe.setTime(tReal);
  }

  return {
    T,
    scene,
    camera,
    active: (t) => t >= T.start && t < T.end,
    film: pipe.film, // uniformy filmu (ziarno, migotanie…) – suwaki w warsztacie
    update,
    render() {
      drawPage();
      pipe.render();
    },
    resize(size) {
      camera.aspect = size.width / size.height;
      camera.updateProjectionMatrix();
      pipe.resize(size);
    },
    dispose() {
      pipe.dispose();
      textures.forEach((x) => x.dispose());
      grad.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
    },
  };
}
