// Zakończenie: miasto okazuje się rysunkiem na arkuszu.
// Po złożeniu drzwi wokół kadru rysuje się rama arkusza rysunku technicznego (gruba linia ramy + cienka linia
// obcięcia, margines w kolorze papieru), na marginesach wyskakują oznaczenia stref (1–8, A–D) i znaczniki środka.
// Tabliczka rysunkowa z rogu ekranu rośnie i dosuwa się w róg ramy (kamera.js, view.sheetP), NOBODY w polu
// CHECKED BY zostaje przekreślone, a obok ląduje odcisk łapki kota (to kot sprawdzał). Na koniec – pieczątka
// CERTIFIED ABSURD (drzwi.js). Wszystko przypięte do kamery (jak tabliczka), liczone z czasu.
import { BEATS, SONG, BEAT_SEC } from '../muzyka.js';
import { makeTextTexture, palColor } from '../styl.js';
import { SHEET_INSET } from '../kamera.js';

export const SHEET = { label: 'Zakończenie: arkusz rysunku' }; // okno: gag.window

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const easeOutBack = (v) => {
  const u = clamp01(v);
  return 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2;
};
const nextBeat = (t) => BEATS.find((b) => b >= t - 0.02) ?? t;

/** t0 – start (beat); stampAt – chwila pieczątki CERTIFIED ABSURD (żeby zdążyć przed nią) */
export function createSheet(THREE, kit, { view, t0, stampAt }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const D = 2; // tak daleko przed kamerą jak tabliczka
  const plane = new THREE.PlaneGeometry(1, 1);
  geos.push(plane);
  const hud = (order, opts = {}) => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...opts });
    mats.push(m);
    const mesh = new THREE.Mesh(plane, m);
    mesh.renderOrder = order;
    return mesh;
  };
  const overlay = new THREE.Group();
  overlay.visible = false;

  // ---------------------------------------------------------------- margines (papier) i linie ramy
  const paperMat = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, transparent: true });
  const inkMat = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, transparent: true, side: THREE.DoubleSide });
  mats.push(paperMat, inkMat);
  const margins = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(plane, paperMat);
    m.renderOrder = 990;
    overlay.add(m);
    return m;
  });
  const line = () => {
    const m = new THREE.Mesh(plane, inkMat);
    m.renderOrder = 992;
    overlay.add(m);
    return m;
  };
  const frame = [0, 1, 2, 3].map(line); // gruba rama: góra, prawa, dół, lewa (rysowane po kolei zgodnie z zegarem)
  const trim = [0, 1, 2, 3].map(line); // cienka linia obcięcia arkusza
  const ticks = []; // podziałka stref na marginesach + znaczniki środka
  const labels = []; // 1–8 u góry i u dołu, A–D z lewej i prawej
  const ZX = 8;
  const ZY = 4;
  const labelTex = new Map();
  const labelMesh = (text) => {
    if (!labelTex.has(text)) {
      const t = makeTextTexture(THREE, text, { w: 64, h: 64, size: 0.7 });
      labelTex.set(text, t);
      texs.push(t);
    }
    const m = new THREE.Mesh(plane, null);
    const mat = new THREE.MeshBasicMaterial({ map: labelTex.get(text), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    mats.push(mat);
    m.material = mat;
    m.renderOrder = 993;
    overlay.add(m);
    return m;
  };
  for (const side of ['top', 'bottom']) {
    for (let i = 0; i < ZX; i++) labels.push({ side, i, n: ZX, m: labelMesh(String(side === 'top' ? i + 1 : ZX - i)) });
    for (let i = 1; i < ZX; i++) ticks.push({ side, i, n: ZX, m: line() });
  }
  for (const side of ['left', 'right']) {
    for (let i = 0; i < ZY; i++) labels.push({ side, i, n: ZY, m: labelMesh('ABCD'[i]) });
    for (let i = 1; i < ZY; i++) ticks.push({ side, i, n: ZY, m: line() });
  }
  // znaczniki środka (trójkąty wskazujące do środka arkusza)
  const triGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, 0, 0), new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(0, -1, 0)]);
  geos.push(triGeo);
  const centers = ['top', 'right', 'bottom', 'left'].map((side) => {
    const m = new THREE.Mesh(triGeo, inkMat);
    m.renderOrder = 993;
    overlay.add(m);
    return { side, m };
  });

  // ---------------------------------------------------------------- na tabliczce: przekreślenie i łapka
  // współrzędne tabliczki: szerokość 1, wysokość 0,25 (canvas 640×160 w kamera.js → 1 px = 1/640)
  const px = (x, y) => [x / 640 - 0.5, 0.125 - y / 640];
  const strike = hud(1004);
  const [sx0, sy] = px(258, 137);
  const [sx1] = px(362, 137);
  strike.userData = { x0: sx0, x1: sx1, y: sy };
  const pawTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'white';
    g.beginPath();
    g.ellipse(64, 84, 30, 25, 0, 0, Math.PI * 2); // poduszka
    g.fill();
    for (const [x, y, r] of [[28, 50, 12], [50, 30, 13], [78, 30, 13], [100, 50, 12]]) {
      g.beginPath();
      g.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  texs.push(pawTex);
  const paw = hud(1004, { map: pawTex });
  const [pawX, pawY] = px(410, 128);
  const tbChildren = [strike, paw];
  tbChildren.forEach((m) => {
    m.visible = false;
    view.titleBlock.add(m);
  });

  // ---------------------------------------------------------------- oś czasu
  const B = BEAT_SEC;
  const T_DRAW = t0; // rama rysuje się przez 2 beaty
  const DRAW = 2 * B;
  const T_ZONES = t0 + B; // strefy wyskakują przez 2 beaty
  const T_MOVE = nextBeat(t0 + 2 * B); // tabliczka do rogu ramy
  const T_STRIKE = nextBeat(T_MOVE + 0.55);
  const T_PAW = Math.min(nextBeat(T_STRIKE + 0.3), (stampAt ?? SONG) - 0.3);

  const hideAll = () => {
    overlay.visible = false;
    tbChildren.forEach((m) => (m.visible = false));
    view.sheetP = 0;
  };

  return {
    groups: [],
    window: [t0 - 1, SONG],
    focus: new THREE.Vector3(),
    idle: hideAll,
    update(st) {
      if (st < t0) return hideAll();
      const cam = view.cam;
      if (overlay.parent !== cam) cam.add(overlay);
      overlay.visible = true;
      overlay.position.set(0, 0, -D);
      const ht = cam.isOrthographicCamera ? cam.top / cam.zoom : D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const W = ht * (view.aspect ?? 16 / 9);
      const pal = kit.S.pal;
      paperMat.color.set(palColor(pal.paper));
      inkMat.color.set(palColor(pal.ink));
      for (const m of mats) if (m.map && m !== paperMat) m.color.set(palColor(pal.ink));

      const F = ht * SHEET_INSET; // rama
      const FT = F * 0.42; // linia obcięcia
      const LW = ht * 0.009; // grubość ramy
      const TW = ht * 0.0035; // grubość cienkich linii

      // margines: wsuwa się od brzegów kadru
      const mg = smooth((st - T_DRAW) / (DRAW * 0.8));
      const th = F * mg;
      const [mt, mr, mb, ml] = margins;
      mt.scale.set(2 * W, th, 1);
      mt.position.set(0, ht - th / 2, 0);
      mb.scale.set(2 * W, th, 1);
      mb.position.set(0, -ht + th / 2, 0);
      ml.scale.set(th, 2 * ht, 1);
      ml.position.set(-W + th / 2, 0, 0);
      mr.scale.set(th, 2 * ht, 1);
      mr.position.set(W - th / 2, 0, 0);

      // linie: rysowane jak piórem – każdy bok po kolei, od narożnika
      const drawRect = (lines, inset, w, t, dur) => {
        const x = W - inset;
        const y = ht - inset;
        const sides = [
          [[-x, y], [x, y]],
          [[x, y], [x, -y]],
          [[x, -y], [-x, -y]],
          [[-x, -y], [-x, y]],
        ];
        sides.forEach(([[ax, ay], [bx, by]], i) => {
          const p = smooth((st - t - (i * dur) / 4) / (dur / 4));
          const m = lines[i];
          m.visible = p > 0;
          const ex = ax + (bx - ax) * p;
          const ey = ay + (by - ay) * p;
          const len = Math.hypot(ex - ax, ey - ay) + w;
          m.position.set((ax + ex) / 2, (ay + ey) / 2, 0);
          m.scale.set(ay === by ? len : w, ay === by ? w : len, 1);
        });
      };
      drawRect(frame, F, LW, T_DRAW, DRAW);
      drawRect(trim, FT, TW, T_DRAW + 0.1, DRAW * 0.7);

      // podziałka stref i opisy (w marginesie, między linią obcięcia a ramą)
      const zoneP = (k, n) => easeOutBack((st - T_ZONES - (k / n) * 2 * B) / 0.2);
      const mid = (F + FT) / 2;
      for (const tk of ticks) {
        const horiz = tk.side === 'top' || tk.side === 'bottom';
        const p = smooth((st - T_ZONES - (tk.i / tk.n) * 2 * B) / 0.15);
        tk.m.visible = p > 0;
        const pos = horiz ? -W + F + ((2 * W - 2 * F) * tk.i) / tk.n : ht - F - ((2 * ht - 2 * F) * tk.i) / tk.n;
        const len = (F - FT) * p;
        if (horiz) {
          const yy = tk.side === 'top' ? ht - F + len / 2 : -ht + F - len / 2;
          tk.m.position.set(pos, yy, 0);
          tk.m.scale.set(TW, len, 1);
        } else {
          const xx = tk.side === 'right' ? W - F + len / 2 : -W + F - len / 2;
          tk.m.position.set(xx, pos, 0);
          tk.m.scale.set(len, TW, 1);
        }
      }
      for (const L of labels) {
        const horiz = L.side === 'top' || L.side === 'bottom';
        const s = Math.max(0.001, zoneP(L.i + 0.5, L.n));
        L.m.visible = st > T_ZONES;
        const size = (F - FT) * 0.8 * s;
        L.m.scale.set(size, size, 1);
        if (horiz) L.m.position.set(-W + F + ((2 * W - 2 * F) * (L.i + 0.5)) / L.n, L.side === 'top' ? ht - mid : -ht + mid, 0);
        else L.m.position.set(L.side === 'left' ? -W + mid : W - mid, ht - F - ((2 * ht - 2 * F) * (L.i + 0.5)) / L.n, 0);
      }
      centers.forEach((c, i) => {
        const p = easeOutBack((st - T_ZONES - 0.15 - i * 0.05) / 0.2);
        c.m.visible = st > T_ZONES;
        const s = (F - FT) * 0.75 * Math.max(0.001, p);
        c.m.scale.set(s, s, 1);
        // trójkąt: wierzchołek na ramie, wskazuje do środka arkusza
        if (c.side === 'top') c.m.position.set(0, ht - F + s * 0.05, 0), (c.m.rotation.z = 0);
        if (c.side === 'bottom') c.m.position.set(0, -ht + F - s * 0.05, 0), (c.m.rotation.z = Math.PI);
        if (c.side === 'left') c.m.position.set(-W + F - s * 0.05, 0, 0), (c.m.rotation.z = Math.PI / 2);
        if (c.side === 'right') c.m.position.set(W - F + s * 0.05, 0, 0), (c.m.rotation.z = -Math.PI / 2);
      });

      // tabliczka: do rogu ramy (z lekkim „dociśnięciem” na koniec)
      view.sheetP = smooth((st - T_MOVE) / 0.5);

      // przekreślenie NOBODY – kreska jak długopisem, lekko krzywo
      const sp = smooth((st - T_STRIKE) / 0.18);
      strike.visible = sp > 0;
      strike.material.color.set(palColor(pal.accent ?? pal.ink));
      const { x0, x1, y } = strike.userData;
      const sl = (x1 - x0) * sp;
      strike.scale.set(Math.max(1e-4, sl), 0.0055, 1);
      strike.position.set(x0 + sl / 2, y, 0.001);
      strike.rotation.z = 0.04;

      // łapka: odcisk jak pieczątka (wpada duża i przybija się)
      const pa = st - T_PAW;
      paw.visible = pa > 0;
      if (pa > 0) {
        const k = pa < 0.1 ? 2.2 - 1.2 * (pa / 0.1) : 1 + 0.08 * Math.exp(-(pa - 0.1) * 12) * Math.sin((pa - 0.1) * 40);
        paw.scale.setScalar(0.072 * k);
        paw.position.set(pawX, pawY, 0.002);
        paw.rotation.z = -0.35;
        paw.material.opacity = Math.min(1, pa / 0.05);
        paw.material.color.set(palColor(pal.ink));
      }
    },
    dispose() {
      hideAll();
      overlay.removeFromParent();
      tbChildren.forEach((m) => m.removeFromParent());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
