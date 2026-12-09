// Gag L0–L1: drogowskaz "DIRECTIONS (APPROX.)" stoi tuż przed bohaterem od początku klipu.
// Gdy wyrzucona instrukcja spada na chodnik ("away"), strzałki zaczynają się kręcić wokół słupa,
// każda w inną stronę, coraz szybciej; tablica drży.
// L1 "happens": THIS WAY odrywa się i leci łukiem nad głową bohatera (2 obroty), HOME gubi śrubkę i zwisa,
// reszta zwalnia. L1 "day": strzałka wbija się w chodnik i wskazuje w dół na zakopany skarb –
// tuż przed "Two" (L2), kiedy zapala się neon.
import { kf } from '../postac.js';
import { makeTextTexture } from '../styl.js';
import { momentValues } from '../../../core/sceny.js';

// momenty (pas „⏱ momenty” na osi czasu; tu domyślne sekundy)
export const MOMENTY = {
  obrot: { t: 15.496, label: 'strzałki ruszają' }, // „away” (L0) – instrukcja właśnie wylądowała (lot kartki w klip.js kończy się w tej chwili)
  odrywa: { t: 17.208, label: 'THIS WAY się odrywa' }, // „happens” (L1)
  wbija: { t: 18.87, label: 'strzałka się wbija' }, // „day” (L1)
};

const LABELS = ['THIS WAY', 'HOME', 'LOGIC', 'THAT WAY'];
const HEIGHTS = [2.45, 2.1, 1.75, 1.4];
const BASE = [0.15, Math.PI - 0.25, 0.45, Math.PI + 0.3]; // kąt startowy (0 = w prawo, wzdłuż ulicy)
const SPEED = [1.0, -1.35, 0.75, -1.8]; // mnożnik obrotu każdej strzałki (znak = kierunek)
const ACC = 5; // przyspieszenie kręcenia [rad/s²]
const DECAY = 1.6; // jak szybko zwalniają po oderwaniu THIS WAY

/** Skumulowany obrót: 0 do "middle", potem przyspiesza do "Same", potem wygasa. */
function spinAt(t, T_SPIN, T_DETACH) {
  if (t <= T_SPIN) return 0;
  const tc = Math.min(t, T_DETACH) - T_SPIN;
  let s = 0.5 * ACC * tc * tc;
  if (t > T_DETACH) {
    const v = ACC * (T_DETACH - T_SPIN);
    s += (v * (1 - Math.exp(-DECAY * (t - T_DETACH)))) / DECAY;
  }
  return s;
}

export const SIGNPOST = { label: 'Drogowskaz' };

/** x – gdzie stoi słup (domyślnie: bohater mija go, gdy strzałki ruszają); momenty – { obrot, odrywa, wbija } [s] */
export function createSignpost(THREE, kit, { heroX, x, momenty = {} }) {
  const { obrot: T_SPIN, odrywa: T_DETACH, wbija: T_LAND } = momentValues(MOMENTY, momenty);
  const spin = (t) => spinAt(t, T_SPIN, T_DETACH);
  x ??= heroX(T_SPIN) + 0.3;
  const landX = heroX(T_LAND) + 1.7; // strzałka wbija się przed bohaterem
  const z = 0.95;
  const geos = [];
  const geo = (g) => (geos.push(g), g);

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const post = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.05, 0.06, 3.0, 6).translate(0, 1.5, 0)), null);
  group.add(kit.reg(post, 'metal'));

  // tablica na szczycie
  const plate = new THREE.Group();
  plate.position.y = 3.05;
  group.add(plate);
  const board = new THREE.Mesh(geo(new THREE.BoxGeometry(1.5, 0.42, 0.05)), null);
  plate.add(kit.reg(board, 'sign'));
  const plateTex = makeTextTexture(THREE, 'DIRECTIONS (APPROX.)', { w: 1024, h: 160 });
  for (const s of [1, -1]) {
    const l = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.4, 0.22)), null);
    l.position.z = s * 0.03;
    if (s < 0) l.rotation.y = Math.PI;
    plate.add(kit.reg(l, 'label', { edges: false, map: plateTex }));
  }

  // strzałka: kształt od ogona (x = -0.12) do grota (x = 0.98)
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.13);
  shape.lineTo(0.82, -0.13);
  shape.lineTo(0.82, -0.2);
  shape.lineTo(1.1, 0);
  shape.lineTo(0.82, 0.2);
  shape.lineTo(0.82, 0.13);
  shape.lineTo(0, 0.13);
  shape.closePath();
  const arrowGeo = geo(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }).translate(-0.12, 0, -0.025));
  const labelGeo = geo(new THREE.PlaneGeometry(0.78, 0.2));
  const makeArrow = (i) => {
    const g = new THREE.Group();
    g.add(kit.reg(new THREE.Mesh(arrowGeo, null), i === 1 ? 'accent' : 'sign'));
    const tex = makeTextTexture(THREE, LABELS[i], { w: 512, h: 128 });
    for (const s of [1, -1]) {
      const l = new THREE.Mesh(labelGeo, null);
      l.position.set(0.3, 0, s * 0.03);
      if (s < 0) l.rotation.y = Math.PI;
      g.add(kit.reg(l, 'label', { edges: false, map: tex }));
    }
    return g;
  };
  const arrows = HEIGHTS.map((y, i) => {
    const yaw = new THREE.Group(); // obrót wokół słupa
    yaw.position.y = y;
    const hinge = new THREE.Group(); // zawias przy słupie (HOME zwisa)
    yaw.add(hinge);
    const a = makeArrow(i);
    hinge.add(a);
    group.add(yaw);
    return { yaw, hinge, a };
  });

  // strzałka THIS WAY w locie: osobny obiekt w świecie, obraca się wokół swojego środka
  const flyer = new THREE.Group();
  const flyArrow = makeArrow(0);
  flyArrow.position.x = -0.43;
  flyer.add(flyArrow);
  flyer.visible = false;

  const yaw0 = (() => {
    const a = BASE[0] + SPEED[0] * spin(T_DETACH);
    return a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  })();
  const P0 = new THREE.Vector3(x + 0.43, HEIGHTS[0], z);
  const P2 = new THREE.Vector3(landX, 0.43, 0.75); // środek strzałki, grot 0.12 w chodniku
  const P1 = new THREE.Vector3((x + landX) / 2 - 0.6, 4.8, 0.45);
  const tmp = new THREE.Vector3();
  const FINAL_Z = -(Math.PI / 2 + Math.PI * 4); // 2 pełne obroty i grotem w dół

  return {
    groups: [group, flyer],
    /** gdzie zakopać skarb i gdzie nie stawiać latarni */
    landX,
    x,
    focus: new THREE.Vector3((x + landX) / 2, 1.8, z),
    update(st, b, G) {
      const S = spin(st);
      const shake = kf(st, [[T_SPIN, 0], [T_DETACH, 0.07], [T_DETACH + 1.5, 0]]);
      plate.rotation.z = shake * Math.sin(st * 47) + G * 0.04 * b.sway;
      plate.position.y = 3.05 + shake * 0.3 * Math.sin(st * 61);
      group.rotation.z = G * 0.02 * b.sway;
      group.position.y = G * 0.08 * b.pulse;

      arrows.forEach(({ yaw, hinge, a }, i) => {
        const s = i === 1 ? Math.min(S, spin(T_DETACH)) : S; // HOME przestaje się kręcić, gdy zwisa
        yaw.rotation.y = BASE[i] + SPEED[i] * s + G * 0.12 * Math.sin(b.bp * Math.PI + i);
        hinge.rotation.x = shake * 2 * Math.sin(st * 39 + i * 2);
        if (i === 1) {
          const tau = st - T_DETACH;
          hinge.rotation.z = tau > 0 ? -Math.PI / 2 + (Math.PI / 2) * Math.cos(3.2 * tau) * Math.exp(-0.7 * tau) : 0;
        }
        if (i === 0) a.visible = st < T_DETACH;
      });

      flyer.visible = st >= T_DETACH;
      if (flyer.visible) {
        const u = Math.min(1, (st - T_DETACH) / (T_LAND - T_DETACH));
        // krzywa Béziera: od słupa, wysoko nad głową bohatera, do chodnika przed nim
        const v = 1 - u;
        tmp.copy(P0).multiplyScalar(v * v).addScaledVector(P1, 2 * u * v).addScaledVector(P2, u * u);
        flyer.position.copy(tmp);
        const sm = u * u * (3 - 2 * u);
        flyer.rotation.set(0, yaw0 * (1 - Math.min(1, u * 2)), FINAL_Z * sm);
        if (u >= 1) {
          const tau = st - T_LAND;
          // drżenie po wbiciu
          flyer.rotation.z = FINAL_Z + 0.22 * Math.sin(tau * 34) * Math.exp(-tau * 5);
          flyer.rotation.x = 0.1 * Math.sin(tau * 27) * Math.exp(-tau * 4);
        }
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
    },
  };
}
