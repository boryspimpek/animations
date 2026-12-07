// Zakończenie: drzwi "HOUSE NOT INCL.", wejście bohatera, pieczątka "CERTIFIED ABSURD", wygaszenie.
// Cztery kroki przed końcem marszu z chodnika wyrastają same drzwi (nr 4:20) z podpisem. Krok przed nimi otwierają
// się i pada z nich żółte światło. Bohater zatrzymuje się, skręca i wchodzi – znika w progu (za drzwiami nic nie
// ma). Beat po zniknięciu drzwi trzaskają, kolejny beat – przysiadają, podskakują i nurkują pionowo w chodnik.
// Pieczątka na beacie najbliższym stampAt (domyślnie ostatni beat), w ostatnich 0,75 s wygaszenie do czerni.
import { BEATS, SONG } from '../muzyka.js';
import { makeTextTexture } from '../styl.js';

export const DOOR = { label: 'Drzwi i koniec' }; // okno: gag.window

const smooth = (v) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};

/**
 * stopBeat – numer beatu (w BEATS), na którym bohater staje przed drzwiami (krok główny: co drugi beat od startu);
 * heroX, heroSteps – pozycja i liczba kroków bohatera w czasie; STEP – długość kroku.
 * stampAt – kiedy przybić pieczątkę CERTIFIED ABSURD [s] (dociągane do najbliższego beatu; null = ostatni beat)
 */
export function createDoor(THREE, kit, { stopBeat, heroX, heroSteps, STEP, view, stampAt = null }) {
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const T_RISE = BEATS[stopBeat - 8]; // 4 kroki wcześniej
  const T_OPEN = BEATS[stopBeat - 2]; // ostatni krok przed drzwiami
  const T_STOP = BEATS[stopBeat];
  const T_TURN = 0.35;
  const T_SLAM = BEATS[stopBeat + 6];
  const T_FOLD = BEATS[stopBeat + 8]; // drzwi znikają: przysiad, podskok, nurek w chodnik
  const EXIT_SQUAT = 0.12;
  const EXIT_HOP = 0.22;
  const EXIT_DIVE = 0.3;
  const T_STAMP = stampAt == null ? BEATS[BEATS.length - 1] : BEATS.reduce((a, b) => (Math.abs(b - stampAt) < Math.abs(a - stampAt) ? b : a));
  const T_FADE = SONG - 0.75;
  const X = heroX(T_STOP);
  const ZD = -0.6; // płaszczyzna drzwi (bohater idzie od z = 0.1 w głąb)
  const DW = 1.0;
  const DH = 2.2;
  const stepsStop = heroSteps(T_STOP);
  const stepsIn = heroSteps(T_STOP + T_TURN);

  // ---------------------------------------------------------------- drzwi
  const door = new THREE.Group(); // pivot u podstawy (wyrastanie, przysiad, nurek w chodnik)
  door.position.set(X, 0, ZD);
  const frameParts = [
    [-DW / 2 - 0.06, DH / 2, 0.12, DH + 0.06],
    [DW / 2 + 0.06, DH / 2, 0.12, DH + 0.06],
    [0, DH + 0.06, DW + 0.24, 0.12],
  ];
  for (const [x, y, w, h] of frameParts) {
    const m = new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, 0.16)), null);
    m.position.set(x, y, 0);
    door.add(kit.reg(m, 'sign'));
  }
  // światło w środku (widać, gdy skrzydło otwarte)
  const glow = new THREE.Mesh(geo(new THREE.PlaneGeometry(DW, DH)), null);
  glow.position.set(0, DH / 2, -0.03);
  door.add(kit.reg(glow, 'bulb', { edges: false, cast: false }));
  // skrzydło na zawiasie po lewej
  const hinge = new THREE.Group();
  hinge.position.set(-DW / 2, 0, 0.02);
  door.add(hinge);
  const leaf = new THREE.Mesh(geo(new THREE.BoxGeometry(DW - 0.02, DH - 0.02, 0.06)), null);
  leaf.position.set(DW / 2, DH / 2, 0);
  hinge.add(kit.reg(leaf, 'sign'));
  const num = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.56, 0.26)), null); // numer na drzwiach
  num.position.set(DW / 2, DH * 0.72, 0.035);
  hinge.add(kit.reg(num, 'label', { edges: false, cast: false, map: makeTextTexture(THREE, '4:20', { w: 344, h: 160 }) }));
  for (const [y, h] of [[DH * 0.42, 0.55], [DH * 0.22, 0.25]]) {
    const panel = new THREE.Mesh(geo(new THREE.BoxGeometry(DW * 0.6, h, 0.02)), null);
    panel.position.set(DW / 2, y, 0.035);
    hinge.add(kit.reg(panel, 'sign'));
  }
  const knob = new THREE.Mesh(geo(new THREE.SphereGeometry(0.05, 10, 8)), null);
  knob.position.set(DW * 0.85, DH * 0.47, 0.07);
  hinge.add(kit.reg(knob, 'gold', { edges: false, cast: false }));

  // światło na chodniku przed drzwiami + snop
  const pool = new THREE.Mesh(geo(new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2)), null);
  pool.position.set(X, 0.013, ZD + 1.0);
  pool.scale.set(0.8, 1, 1.2);
  kit.reg(pool, 'pool', { edges: false, cast: false });
  const shaft = new THREE.Mesh(geo(new THREE.BoxGeometry(DW, DH, 1.6).translate(0, DH / 2, 0.8)), null);
  shaft.position.set(X, 0, ZD);
  kit.reg(shaft, 'beamWarm', { edges: false, cast: false });

  // podpis "DOOR (HOUSE NOT INCL.)" z odnośnikiem
  const label = new THREE.Group();
  label.position.set(X + DW / 2 + 0.35, DH + 0.35, ZD + 0.1);
  const text = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.0, 0.32)), null);
  text.position.x = 1.55;
  label.add(kit.reg(text, 'label', { edges: false, cast: false, map: makeTextTexture(THREE, 'DOOR (HOUSE NOT INCL.)', { w: 1024, h: 110 }) }));
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(geo(new THREE.BoxGeometry(0.12, 0.025, 0.02)), null);
    d.position.set(-0.1 - i * 0.16, -0.12 - i * 0.12, 0);
    d.rotation.z = 0.65;
    label.add(kit.reg(d, 'ink', { edges: false, cast: false }));
  }

  // ---------------------------------------------------------------- pieczątka i wygaszenie (przed kamerą)
  const overlay = new THREE.Group();
  const stampC = document.createElement('canvas');
  const SW = 1024;
  const SH = 470;
  stampC.width = SW;
  stampC.height = SH;
  {
    const INK = '#ff4f6d';
    const HEAVY = 'Impact, "Arial Black", "Helvetica Neue", sans-serif';
    // tusz rysowany na osobnej warstwie: przetarcia wycinają tusz, a nie jasne tło pod nim
    const inkC = document.createElement('canvas');
    inkC.width = SW;
    inkC.height = SH;
    const g = inkC.getContext('2d');
    g.strokeStyle = INK;
    g.fillStyle = INK;
    g.lineJoin = 'round';
    // gruba podwójna ramka
    g.lineWidth = 24;
    g.beginPath();
    g.roundRect(18, 18, SW - 36, SH - 36, 44);
    g.stroke();
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(52, 52, SW - 104, SH - 104, 26);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // tekst dopasowany do szerokości; obrys tym samym tuszem pogrubia litery
    // (letterSpacing dokleja odstęp także za ostatnią literą – przesunięcie o połowę go wyrównuje)
    const fit = (text, px, maxW, font, y, bold, ls) => {
      g.letterSpacing = `${ls}px`;
      do g.font = font(px);
      while (g.measureText(text).width + bold > maxW && (px -= 2) > 10);
      const x = SW / 2 + ls / 2;
      g.lineWidth = bold;
      g.strokeText(text, x, y);
      g.fillText(text, x, y);
    };
    // CERTIFIED (z gwiazdkami) / ABSURD / kreska / stopka
    fit('★ CERTIFIED ★', 92, 740, (px) => `${px}px ${HEAVY}`, 112, 4, 14);
    fit('ABSURD', 200, 860, (px) => `${px}px ${HEAVY}`, 262, 8, 10);
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(96, 366);
    g.lineTo(SW - 96, 366);
    g.stroke();
    fit('INSPECTED BY NOBODY · 100% PURE', 40, 800, (px) => `bold ${px}px "Courier New", monospace`, 396, 1.5, 3);
    g.letterSpacing = '0px';
    // przetarcia tuszu (stały los – zawsze ta sama pieczątka)
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 600; i++) {
      const r = 0.8 + rnd() ** 4 * 6;
      g.globalAlpha = 0.5 + rnd() * 0.5;
      g.beginPath();
      g.ellipse(rnd() * SW, rnd() * SH, r * (1 + rnd()), r, rnd() * Math.PI, 0, 2 * Math.PI);
      g.fill();
    }
    // kilka jaśniejszych smug – tusz nie dobił równo
    for (let i = 0; i < 4; i++) {
      g.globalAlpha = 0.22;
      g.lineWidth = 10 + rnd() * 16;
      g.beginPath();
      const y = 60 + rnd() * (SH - 120);
      g.moveTo(rnd() * SW * 0.4, y);
      g.lineTo(SW * (0.6 + rnd() * 0.4), y + (rnd() - 0.5) * 50);
      g.stroke();
    }
    // jasne, półprzezroczyste tło (czytelność na kolorowym mieście), na nim tusz
    const s = stampC.getContext('2d');
    s.fillStyle = 'rgba(255, 253, 246, 0.72)';
    s.beginPath();
    s.roundRect(16, 16, SW - 32, SH - 32, 46);
    s.fill();
    s.drawImage(inkC, 0, 0);
  }
  const stampTex = new THREE.CanvasTexture(stampC);
  stampTex.colorSpace = THREE.SRGBColorSpace;
  stampTex.anisotropy = 4;
  const stampMat = new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const stamp = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, SH / SW)), stampMat);
  stamp.renderOrder = 1005; // nad tabliczką i arkuszem
  overlay.add(stamp);
  const fadeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthTest: false, depthWrite: false, fog: false });
  const fade = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), fadeMat);
  fade.renderOrder = 1010; // wygaszenie nad wszystkim
  overlay.add(fade);

  // przycinanie bohatera płaszczyzną drzwi: widać tylko część przed drzwiami (z > ZD)
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, 1), 100);

  return {
    groups: [door, pool, shaft, label],
    window: [T_RISE - 1.5, SONG],
    focus: new THREE.Vector3(X, 1.2, ZD + 0.5),
    x: X,
    ZD,
    times: { rise: T_RISE, stop: T_STOP, fold: T_FOLD, stamp: T_STAMP },
    clip,
    /** ruch bohatera w zakończeniu: x zatrzymany, skręt w lewo i wejście w głąb (z), znika za progiem */
    heroMotion(st) {
      if (st < T_STOP) return null;
      const turn = smooth((st - T_STOP) / T_TURN);
      const z = 0.1 - Math.max(0, heroSteps(st) - stepsIn) * STEP;
      return { x: stepsStop * STEP, z, rotY: (Math.PI / 2) * turn, gone: z < ZD - 0.45, inside: st > T_STOP + T_TURN };
    },
    /** kamera w zakończeniu: odjazd do szerokiego planu (0 → 1) */
    pullback: (st) => smooth((st - T_FOLD) / 3.6),
    update(st, b, G) {
      // wyrasta z chodnika (z odbiciem); na koniec odwrotnie: przysiad, podskok i nurek pionowo w chodnik
      // (zostaje w swojej płaszczyźnie – nie przewraca się w stronę budynków)
      const r = (st - T_RISE) / 0.6;
      const rise = r <= 0 ? 0 : r >= 1 ? 1 : 1 - (1 - r) ** 3 + Math.sin(r * Math.PI) * 0.12;
      const tf = st - T_FOLD;
      let exitY = 0;
      let sx = 1;
      let sy = 1;
      if (tf > 0) {
        if (tf < EXIT_SQUAT) {
          const k = Math.sin((tf / EXIT_SQUAT) * Math.PI); // przysiad
          sy = 1 - 0.14 * k;
          sx = 1 + 0.08 * k;
        } else if (tf < EXIT_SQUAT + EXIT_HOP) {
          const k = Math.sin(((tf - EXIT_SQUAT) / EXIT_HOP) * Math.PI); // podskok
          exitY = 0.28 * k;
          sy = 1 + 0.08 * k;
          sx = 1 - 0.05 * k;
        } else {
          const u = Math.min(1, (tf - EXIT_SQUAT - EXIT_HOP) / EXIT_DIVE); // nurek: przyspiesza, wyciągnięte
          exitY = -(DH + 0.4) * u * u;
          sy = 1.1;
          sx = 0.92;
        }
      }
      door.position.y = -(DH + 0.2) * (1 - rise) + exitY;
      door.scale.set(sx, sy, 1);
      door.rotation.x = 0;
      door.visible = st > T_RISE && tf < EXIT_SQUAT + EXIT_HOP + EXIT_DIVE;
      // skrzydło: otwiera się do kamery, trzaska z odbiciem
      const op = smooth((st - T_OPEN) / 0.4);
      const ts = st - T_SLAM;
      let ang = -1.75 * op;
      if (ts > 0) ang = -1.75 * (1 - smooth(ts / 0.12)) - 0.22 * Math.exp(-ts * 7) * Math.abs(Math.sin(ts * 22)) * (ts > 0.12 ? 1 : 0);
      hinge.rotation.y = ang;
      const light = st > T_OPEN && st < T_SLAM + 0.05 ? Math.min(1, op * 1.5) : 0;
      glow.visible = light > 0;
      pool.visible = shaft.visible = light > 0 && door.visible;
      pool.scale.set(0.8 * light, 1, 1.2 * light);
      label.visible = st > T_RISE + 0.5 && st < T_FOLD;
      label.scale.set(smooth((st - T_RISE - 0.5) / 0.3), 1, 1);
      door.rotation.z = st < T_FOLD ? G * 0.015 * b.sway : 0;

      // pieczątka i wygaszenie – przypięte przed aktywną kamerą
      const cam = view.cam;
      if (overlay.parent !== cam) cam.add(overlay);
      const D = 3;
      const halfH = cam.isOrthographicCamera ? cam.top / cam.zoom : D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const aspect = view.aspect ?? 16 / 9;
      overlay.position.set(0, 0, -D);
      const sp = st - T_STAMP;
      stamp.visible = sp >= 0;
      if (stamp.visible) {
        const slam = sp < 0.12 ? 1.8 - (sp / 0.12) * 0.8 : 1;
        stamp.scale.setScalar(halfH * aspect * 1.1 * slam);
        stamp.rotation.z = -0.12;
        stampMat.opacity = Math.min(1, sp / 0.06);
        stamp.position.y = -halfH * 0.05;
      }
      fade.scale.set(halfH * aspect * 2.2, halfH * 2.2, 1);
      fadeMat.opacity = smooth((st - T_FADE) / 0.75);
      fade.visible = fadeMat.opacity > 0;
    },
    dispose() {
      overlay.removeFromParent();
      geos.forEach((g) => g.dispose());
      stampTex.dispose();
      stampMat.dispose();
      fadeMat.dispose();
    },
  };
}
