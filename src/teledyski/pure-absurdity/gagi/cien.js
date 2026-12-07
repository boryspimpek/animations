// Cień bohatera i gag L8 "The other half": cień odkleja się i tańczy pod koralową latarnią.
//
// createHeroShadow – cień rzucany przez najbliższą latarnię przez cały klip (rzut płaski z punktu światła na
//   chodnik): pochyla się zależnie od odległości od lampy i zanika między latarniami.
// createShadowDance – gag (czas startu t0 i latarnia lampX podawane z klipu; dalej liczone w beatach):
//   t0: latarnia mruga i zapala się na koralowo, przechyla się, pada koralowy snop światła.
//   +1 beat: cień odkleja się od bohatera i biegnie po ziemi do latarni.
//   +2 beaty: pod latarnią cień wstaje, rośnie i tańczy w snopie światła (dwie figury na zmianę, w rytm);
//   bohater mija latarnię i niczego nie zauważa.
//   po tańcu: cień kładzie się i biegnie z powrotem do bohatera, latarnia wraca do żółtego.
import { BEAT_SEC } from '../muzyka.js';
import { createHero, kf } from '../postac.js';

const BEAT = BEAT_SEC;

export const SHADOW_DANCE = { label: 'Tańczący cień' }; // okno czasowe: gag.window (zależy od t0)

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};

/** Cień bohatera na chodniku – kopia postaci spłaszczona rzutem z punktu światła na płaszczyznę y = 0.015. */
export function createHeroShadow(THREE, kit) {
  const shadow = createHero(THREE, kit, { role: 'shade' });
  const root = shadow.group;
  root.matrixAutoUpdate = false;
  const M = new THREE.Matrix4();
  const T = new THREE.Matrix4();
  const D = -0.015; // płaszczyzna y = 0.015
  return {
    group: root,
    /** pose – te same parametry co bohater; light – pozycja lampy; alpha – krycie 0..1 */
    update(heroGroup, pose, light, alpha) {
      root.visible = alpha > 0.01;
      if (!root.visible) return;
      shadow.pose(pose);
      const { x: lx, y: ly, z: lz } = light;
      const dot = ly + D;
      // macierz cienia płaskiego: M = (n·L + d)·I − L·nᵀ, n = (0, 1, 0, d)
      M.set(dot, -lx, 0, -lx * D, 0, dot - ly, 0, -ly * D, 0, -lz, dot, -lz * D, 0, -1, 0, dot - D);
      heroGroup.updateMatrix();
      T.copy(heroGroup.matrix);
      root.matrix.multiplyMatrices(M, T);
      root.matrixWorldNeedsUpdate = true;
      root.traverse((o) => {
        if (o.isMesh && o.material) o.material.opacity = (kit.S.kind === 'basic' ? 0.8 : 0.45) * alpha;
      });
    },
    dispose: () => shadow.dispose(),
  };
}

/**
 * heroX – pozycja bohatera w czasie; lampX – gdzie stoi szalona latarnia; t0 – kiedy robi się koralowa;
 * danceBeats – ile beatów tańczy cień.
 */
export function createShadowDance(THREE, kit, { heroX, lampX, t0, danceBeats = 8 }) {
  const T_CORAL = t0;
  const T_DETACH = t0 + BEAT;
  const T_STAND = t0 + 2 * BEAT;
  const T_LIE = T_STAND + danceBeats * BEAT;
  const T_BACK = T_LIE + 2.4 * BEAT;
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const LX = lampX;
  const LZ = 0.95;
  const BULB = new THREE.Vector3(0, 2.98, -0.72); // względem podstawy latarni

  // ---------------------------------------------------------------- latarnia (zawsze stoi, koralowa tylko w gagu)
  const lamp = new THREE.Group();
  lamp.position.set(LX, 0, LZ);
  lamp.add(kit.reg(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6).translate(0, 1.6, 0)), null), 'metal'));
  const arm = new THREE.Mesh(geo(new THREE.BoxGeometry(0.05, 0.05, 0.75).translate(0, 0, -0.375)), null);
  arm.position.y = 3.15;
  lamp.add(kit.reg(arm, 'metal'));
  const head = new THREE.Mesh(geo(new THREE.ConeGeometry(0.22, 0.22, 6)), null);
  head.position.set(0, 3.12, -0.72);
  lamp.add(kit.reg(head, 'metal'));
  const bulbGeo = geo(new THREE.SphereGeometry(0.09, 10, 8));
  const bulbY = new THREE.Mesh(bulbGeo, null);
  const bulbC = new THREE.Mesh(bulbGeo, null);
  for (const [b, role] of [[bulbY, 'bulb'], [bulbC, 'accent']]) {
    b.position.copy(BULB);
    lamp.add(kit.reg(b, role, { edges: false, cast: false }));
  }
  // snop światła: stożek od żarówki do chodnika
  const beamH = 2.95;
  const beam = new THREE.Mesh(geo(new THREE.ConeGeometry(1.3, beamH, 24, 1, true).translate(0, -beamH / 2, 0)), null);
  beam.position.copy(BULB);
  lamp.add(kit.reg(beam, 'beam', { edges: false, cast: false }));
  const poolGeo = geo(new THREE.CircleGeometry(1.7, 32).rotateX(-Math.PI / 2));
  const poolY = new THREE.Mesh(poolGeo, null);
  const poolC = new THREE.Mesh(poolGeo, null);
  for (const [p, role] of [[poolY, 'pool'], [poolC, 'poolAccent']]) {
    p.position.set(LX, 0.012, 0.2);
    kit.reg(p, role, { edges: false, cast: false });
  }

  // ---------------------------------------------------------------- tańczący cień (płaska sylwetka)
  const dancer = createHero(THREE, kit, { role: 'shadeSolid' });
  const flat = new THREE.Group(); // pivot w stopach; leży (obrót x) albo stoi
  flat.add(dancer.group);
  dancer.group.scale.set(1, 1, 0.04);

  const coralAmount = (st) => {
    // mrugnięcia przy zapalaniu i gaśnięciu
    const a = st - T_CORAL;
    const z = st - T_BACK;
    if (a < 0 || z > 0.4) return 0;
    if (a < 0.45) return Math.sin(a * 55) > 0 ? 1 : 0;
    if (z > 0) return Math.sin(z * 50) > 0 ? 0 : 1;
    return 1;
  };

  const dancePos = new THREE.Vector3(LX - 0.1, 0.015, -0.75); // za ścieżką bohatera, pod ścianą

  return {
    groups: [lamp, poolY, poolC, flat],
    lampX: LX,
    window: [T_CORAL - 1.5, T_BACK + 1.5],
    focus: new THREE.Vector3(LX, 1.4, 0.4),
    /** żarówka tej latarni w świecie (do cienia bohatera) */
    bulbWorld(target) {
      return target.copy(BULB).applyEuler(lamp.rotation).add(lamp.position);
    },
    /** cień przyklejony do bohatera? 1 = tak, 0 = odklejony */
    attached(st) {
      return st < T_DETACH || st >= T_BACK ? 1 : 0;
    },
    hero(st) {
      // bohater zerka przez ramię, gdy cień wraca
      return { turn: kf(st, [[T_LIE - 0.1, 0], [T_LIE + 0.3, -0.9], [T_BACK - 0.2, -0.9], [T_BACK + 0.2, 0]]) };
    },
    update(st, b, G) {
      const c = coralAmount(st);
      bulbY.visible = c < 0.5;
      bulbC.visible = poolC.visible = beam.visible = c >= 0.5;
      poolY.visible = !poolC.visible;
      const dancing = smooth((st - T_STAND - 0.3) / 0.4) * (1 - smooth((st - T_LIE) / 0.25));
      // przechył latarni: wychyla się nad tancerza i kołysze z nim
      const tilt = smooth((st - T_CORAL) / 0.6) * (1 - smooth((st - T_BACK) / 0.6));
      lamp.rotation.x = 0.12 * tilt;
      lamp.rotation.z = -0.14 * tilt + 0.09 * dancing * Math.sin(b.bp * Math.PI * 0.5) + G * 0.015 * b.sway;
      lamp.position.y = G * 0.12 * b.pulse;

      // --- tańczący cień
      flat.visible = st >= T_DETACH && st < T_BACK;
      if (!flat.visible) return;
      const hx = heroX(st);
      let x;
      let stand;
      if (st < T_STAND) {
        // biegnie po ziemi od stóp bohatera do latarni
        const u = smooth((st - T_DETACH) / (T_STAND - T_DETACH));
        x = hx + (dancePos.x - hx) * u;
        stand = 0;
      } else if (st < T_LIE) {
        x = dancePos.x;
        stand = smooth((st - T_STAND) / 0.4);
      } else {
        // kładzie się i biegnie z powrotem do bohatera (który jest już przed latarnią)
        const u = smooth((st - T_LIE - 0.2) / (T_BACK - T_LIE - 0.2));
        x = dancePos.x + (hx - dancePos.x) * u;
        stand = 1 - smooth((st - T_LIE) / 0.25);
      }
      const z = 0.1 + (dancePos.z - 0.1) * stand;
      flat.position.set(x, 0.015, z);
      flat.rotation.x = -(Math.PI / 2) * (1 - stand);
      // cień-olbrzym: rośnie, gdy bohater wchodzi głębiej w stożek światła, maleje symetrycznie, gdy wychodzi
      const CONE_EDGE = 1.5; // od tej odległości od latarni zaczyna rosnąć
      const CONE_CORE = 0.4; // od tej jest w pełni duży
      const prox = smooth((CONE_EDGE - Math.abs(hx - LX)) / (CONE_EDGE - CONE_CORE));
      const grow = 1 + 1.25 * stand * prox;
      flat.scale.setScalar(grow);
      const running = 1 - dancing;
      dancer.pose({
        walk: running,
        phase: st * 15, // bieg
        dance: dancing,
        danceBeat: b.bp / 2,
        swag: 0.3,
      });
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      dancer.dispose();
    },
  };
}
