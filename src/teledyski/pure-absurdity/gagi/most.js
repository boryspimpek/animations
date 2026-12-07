// Gag: most z neonu "2 + 2 = 5" – deski wlatują pojedynczo.
// Każdy znak napisu z dachu odrywa się osobno, leci łukiem z obrotem i ląduje jako deska tuż przed stopą bohatera
// ("w ostatniej chwili", na beat). Pierwsza deska ("2") ląduje pod stopą na "Impossible?", gdy zapada się chodnik,
// kolejne ("+", "2", "=", "5") – zawsze na ostatnim beacie przed chwilą, w której bohater zszedłby w przepaść.
import { BEATS } from '../muzyka.js';
import { makeNeonTexture } from '../styl.js';

const CHARS = ['2', '+', '2', '=', '5'];
const FLY = 1.15; // czas lotu jednej deski [s]

export const BRIDGE = { label: 'Most z neonu' }; // okno: gag.window

const smooth = (v) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};

/** Chwila, w której bohater dochodzi do x (odwrotność heroX – szukanie połówkowe). */
function timeAtX(heroX, x, lo = 0, hi = 80) {
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (heroX(m) < x) lo = m;
    else hi = m;
  }
  return hi;
}
/** Ostatni beat nie później niż t. */
function beatBefore(t) {
  let b = BEATS[0];
  for (const x of BEATS) if (x <= t) b = x;
  return b;
}

/** gap – przepaść { x0, x1 }; neon – gag neonu (skąd odlatują znaki); heroX; t0 – lądowanie pierwszej deski */
export function createBridge(THREE, kit, { gap, neon, heroX, t0 }) {
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const N = CHARS.length;
  const L = (gap.x1 - gap.x0) / N; // długość deski
  const H = 0.12; // grubość
  const WZ = 1.15; // szerokość kładki
  const Z = 0.1; // oś ścieżki bohatera

  // kiedy ląduje deska k: pierwsza na t0, kolejne na ostatnim beacie przed dojściem bohatera do jej początku
  const T_LAND = CHARS.map((_, k) => (k === 0 ? t0 : beatBefore(timeAtX(heroX, gap.x0 + k * L) - 0.12)));
  const T_START = T_LAND.map((t) => t - FLY);

  const plankGeo = geo(new THREE.BoxGeometry(L - 0.04, H, WZ));
  const charGeo = geo(new THREE.PlaneGeometry(L * 0.55, WZ * 0.8).rotateX(-Math.PI / 2));
  const texs = CHARS.map((c) => makeNeonTexture(THREE, c, { w: 256, h: 256 }));

  // deska: środek w początku układu, wierzch na y = H/2, świecący znak na wierzchu
  const planks = CHARS.map((_, k) => {
    const g = new THREE.Group();
    g.add(kit.reg(new THREE.Mesh(plankGeo, null), 'sign'));
    const ch = new THREE.Mesh(charGeo, null);
    ch.position.y = H / 2 + 0.006;
    g.add(kit.reg(ch, 'neon', { edges: false, cast: false, map: texs[k] }));
    g.visible = false;
    return { g, land: new THREE.Vector3(gap.x0 + (k + 0.5) * L, -H / 2, Z), start: new THREE.Vector3() };
  });

  const qUpright = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2); // wierzchem do kamery
  const qSpin = new THREE.Quaternion();
  const qFrom = new THREE.Quaternion();
  const qFlat = new THREE.Quaternion();
  const Z_AXIS = new THREE.Vector3(0, 0, 1);

  return {
    groups: planks.map((p) => p.g),
    window: [T_START[0] - 1.0, T_LAND[N - 1] + 1.5],
    focus: new THREE.Vector3((gap.x0 + gap.x1) / 2, 0.5, Z),
    /** czy w punkcie x jest już deska (do cienia bohatera) */
    covers(st, x) {
      if (x < gap.x0 || x > gap.x1) return false;
      const k = Math.min(N - 1, Math.floor((x - gap.x0) / L));
      return st >= T_LAND[k];
    },
    update(st, b, G) {
      // znaki znikają z dachu, gdy odlatują; nitki tabliczki zostają
      neon.letters.forEach((o, k) => (o.visible = st < T_START[k]));

      planks.forEach((p, k) => {
        const u = (st - T_START[k]) / FLY;
        p.g.visible = u >= 0;
        if (u < 0) return;
        if (u < 1) {
          neon.letterWorld(k, p.start); // start tam, gdzie znak jest na dachu (dach się kołysze)
          const v = 1 - u;
          const cx = (p.start.x + p.land.x) / 2;
          const peak = Math.max(p.start.y, 2) + 3.5;
          p.g.position.set(
            v * v * p.start.x + 2 * u * v * cx + u * u * p.land.x,
            v * v * p.start.y + 2 * u * v * peak + u * u * p.land.y,
            v * v * p.start.z + 2 * u * v * 1.6 + u * u * p.land.z,
          );
          // w locie: obrót (1,5 obrotu), na końcu kładzie się płasko wierzchem do góry
          qSpin.setFromAxisAngle(Z_AXIS, -Math.PI * 3 * smooth(u / 0.75));
          qFrom.multiplyQuaternions(qSpin, qUpright);
          p.g.quaternion.slerpQuaternions(qFrom, qFlat, smooth((u - 0.55) / 0.45));
          p.g.scale.setScalar(0.55 + 0.45 * smooth(u / 0.8));
        } else {
          // wylądowała: podskok przy uderzeniu, potem leży i lekko faluje w rytm
          const tl = st - T_LAND[k];
          p.g.position.copy(p.land);
          p.g.position.y += -0.1 * Math.exp(-tl * 9) * Math.sin(tl * 30);
          p.g.quaternion.identity();
          p.g.rotation.x = 0.015 * G * Math.sin(b.bp * Math.PI + k);
          p.g.scale.setScalar(1);
        }
      });
    },
    dispose() {
      geos.forEach((g) => g.dispose());
    },
  };
}
