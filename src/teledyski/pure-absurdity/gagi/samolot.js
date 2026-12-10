// Gag L5–L7: papierowy samolocik i "4 → 5".
// L5 "Stuff": samolocik wlatuje z prawej z pętlą, ciągnie za sobą przerywany tor.
// L5 "speak": trafia bohatera w głowę ("BONK!"), bohater tylko kiwa głową i idzie dalej.
// Samolot odbija się w górę, okrąża neon i w 35 s (po napisach na sznurku L6) przecina prawą nitkę tabliczki (iskra), potem odlatuje.
// Tabliczka opada i na L7 (T_HALF) obraca się na "5" – to robi neon.js; bohater ogląda się wtedy za siebie.
import { kf } from '../postac.js';
import { createComicBurst, createDizzyStars } from '../komiks.js';
import { momentValues } from '../../../core/sceny.js';

// momenty (pas „⏱ momenty” na osi czasu; tu domyślne sekundy); przecięcie nitki i „5” – momenty neonu (neon.times)
export const MOMENTY = {
  wlot: { t: 28.79, label: 'paper plane flies in' }, // „Stuff” (L5)
  trafia: { t: 31.536, label: 'paper plane: BONK' }, // „speak”
};

export const PLANE = {
  label: 'Paper plane and “4 → 5”',
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function createPlane(THREE, kit, { heroX, neon, momenty = {} }) {
  const { wlot: T_IN, trafia: T_HIT } = momentValues(MOMENTY, momenty);
  const { nitka: T_THREAD, piatka: T_HALF } = neon.times;
  const T_GONE = T_THREAD + 1.4;
  const LOOK = [[T_HALF - 0.1, 0], [T_HALF + 0.4, 0.55], [T_HALF + 2.2, 0.55], [T_HALF + 2.7, 0]];
  const TURN = [[T_HALF - 0.1, 0], [T_HALF + 0.4, -1.2], [T_HALF + 2.2, -1.2], [T_HALF + 2.7, 0]];
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- samolocik
  const plane = new THREE.Group();
  const body = new THREE.Group(); // przechył
  plane.add(body);
  const wing = geo(new THREE.BufferGeometry().setFromPoints([
    V(0.35, 0, 0), V(-0.25, 0.03, 0.22), V(-0.25, 0, 0),
    V(0.35, 0, 0), V(-0.25, 0, 0), V(-0.25, 0.03, -0.22),
    V(0.35, 0, 0), V(-0.25, 0, 0), V(-0.25, -0.1, 0),
  ]));
  wing.computeVertexNormals();
  body.add(kit.reg(new THREE.Mesh(wing, null), 'paper', { edges: true }));
  body.scale.setScalar(2.1);

  // przerywany tor lotu: kreski za samolotem
  const dashGeo = geo(new THREE.BoxGeometry(0.2, 0.035, 0.035));
  const dashes = [];
  for (let i = 0; i < 12; i++) {
    const d = new THREE.Mesh(dashGeo, null);
    kit.reg(d, 'ink', { edges: false });
    dashes.push(d);
  }

  // komiksowe uderzenia: "BONK!" w głowę (+ gwiazdki nad głową) i "SNAP!" przy przecięciu nitki neonu
  const FX = {
    glowa: { text: 'BONK!', size: 1.3, dur: 0.85, seed: 7, tilt: 0.14 },
    gwiazdki: { n: 3, dur: 1.8, r: 0.42, size: 2 },
    nitka: { text: 'SNAP!', size: 1.0, dur: 0.6, seed: 21, tilt: -0.12 },
  };
  const bonk = createComicBurst(THREE, kit, FX.glowa);
  const dizzy = createDizzyStars(THREE, kit, FX.gwiazdki);
  const snap = createComicBurst(THREE, kit, FX.nitka);

  // ---------------------------------------------------------------- trasa
  const hit = V(heroX(T_HIT) + 0.12, 1.9, 0.25); // głowa bohatera w chwili "speak"
  const cut = neon.cutPoint(new THREE.Vector3());
  const C = V(hit.x + 6, 3.0, 1.2);
  const loop = [];
  for (let k = 0; k <= 8; k++) {
    const a = -Math.PI / 2 - (k * Math.PI) / 4; // pętla zgodnie z ruchem wskazówek (leci w lewo)
    loop.push(V(C.x + 0.9 * Math.cos(a), C.y + 0.9 + 0.9 * Math.sin(a), C.z));
  }
  const pathIn = new THREE.CatmullRomCurve3([V(hit.x + 14, 3.6, 1.6), V(C.x + 3, 3.0, 1.3), ...loop, V(C.x - 3, 2.5, 0.8), hit]);
  const pathAround = new THREE.CatmullRomCurve3([
    hit, hit.clone().add(V(1.0, 1.8, 0.9)), cut.clone().add(V(3.2, 0.6, 1.8)), cut.clone().add(V(1.5, 2.6, -1.0)),
    cut.clone().add(V(-2.4, 2.0, -0.4)), cut.clone().add(V(-2.6, 0.2, 1.6)), cut.clone().add(V(-0.9, -0.2, 1.0)), cut,
  ]);
  const pathOut = new THREE.CatmullRomCurve3([cut, cut.clone().add(V(1.0, 0.4, 0.3)), cut.clone().add(V(3.5, 2.6, -1.5)), cut.clone().add(V(8, 6.5, -5))]);
  const segs = [
    { curve: pathIn, t0: T_IN, t1: T_HIT },
    { curve: pathAround, t0: T_HIT, t1: T_THREAD },
    { curve: pathOut, t0: T_THREAD, t1: T_GONE },
  ];

  const X = V(1, 0, 0);
  const tan = new THREE.Vector3();
  const roll = new THREE.Quaternion();
  const place = (obj, curve, u) => {
    curve.getPointAt(u, obj.position);
    curve.getTangentAt(u, tan);
    obj.quaternion.setFromUnitVectors(X, tan);
  };

  bonk.group.position.copy(hit).add(V(0.6, 1.3, 1.3)); // nad głową i bliżej kamery (przed samolotem)
  snap.group.position.copy(cut).add(V(0.3, 0.45, 1.0)); // przed neonem i samolotem
  const head = new THREE.Vector3();
  const groups = [plane, bonk.group, snap.group, dizzy.group, ...dashes];
  return {
    groups,
    focus: V((hit.x + cut.x) / 2, 3.4, 0),
    /** reakcje bohatera: kiwnięcie po uderzeniu, na "Half" ogląda się za siebie na neon */
    hero(st) {
      const d = st - T_HIT;
      const nod = d > 0 ? 1.3 * Math.sin(Math.min(1, d * 12) * Math.PI * 0.5) * Math.exp(-d * 5) : 0;
      return { nod, look: kf(st, LOOK), turn: kf(st, TURN), lean: -0.1 * nod };
    },
    update(st) {
      const seg = segs.find((s) => st >= s.t0 && st < s.t1);
      plane.visible = !!seg;
      dashes.forEach((d) => (d.visible = false));
      if (seg) {
        const u = clamp01((st - seg.t0) / (seg.t1 - seg.t0));
        place(plane, seg.curve, u);
        // przechył w zakrętach + lekkie kołysanie skrzydeł
        roll.setFromAxisAngle(X, 0.35 * Math.sin(st * 5));
        body.quaternion.copy(roll);
        const out = seg.curve === pathOut;
        plane.scale.setScalar(out ? 1 - 0.85 * u : 1);
        // kreski toru za samolotem (co ~0.45 jednostki)
        const step = 0.45 / seg.curve.getLength();
        dashes.forEach((dsh, i) => {
          const ui = u - (i + 1) * step;
          if (ui < 0) return;
          place(dsh, seg.curve, ui);
          dsh.scale.setScalar(1 - i / dashes.length);
          dsh.visible = true;
        });
      }

      // BONK! w głowę, potem gwiazdki krążą nad czapką (idą razem z bohaterem)
      bonk.update(st - T_HIT);
      dizzy.update(st - T_HIT - 0.15, head.set(heroX(st) + 0.05, 2.3, 0.1));
      // SNAP! przy przecięciu nitki
      snap.update(st - T_THREAD);
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      [bonk, snap, dizzy].forEach((f) => f.dispose());
    },
  };
}
