// Gag: księżyc rysowany cyrklem + spadająca gwiazda (start t0 podawany z klipu, dalej w beatach).
// t0: z góry zjeżdża cyrkiel i wbija nóżkę w niebo; +1 beat: kreśli okrąg (3 beaty).
// Potem okrąg wypełnia się światłem (z kraterami), cyrkiel odjeżdża, pojawia się podpis "MOON (APPROX.)".
// +8 beatów: przez niebo przelatuje wirująca gwiazdka ze smugą.
// Wszystko w układzie kotwicy księżyca (view.moonAnchor): promień księżyca = 1, niebo przypięte do kamery.
import { BEAT_SEC } from '../muzyka.js';
import { kf } from '../postac.js';
import { makeTextTexture } from '../styl.js';

const BEAT = BEAT_SEC;
const STAR_LEN = 1.3;
const START_ANGLE = Math.PI * 0.35;

export const MOON = { label: 'Księżyc z cyrkla i spadająca gwiazda' }; // okno czasowe: gag.window (zależy od t0)

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOutBack = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;

export function createMoon(THREE, kit, { view, t0 }) {
  const T_IN = t0;
  const T_DRAW0 = t0 + BEAT;
  const T_DRAW1 = T_DRAW0 + 3 * BEAT;
  const T_FILL = T_DRAW1 + 0.08;
  const T_OUT = T_FILL + 0.35;
  const T_LABEL = T_FILL + 0.3;
  const T_LABEL_END = t0 + 13 * BEAT;
  const T_STAR = t0 + 8 * BEAT;
  const anchor = view.moonAnchor;
  const moon = view.moon;
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const own = []; // obiekty do usunięcia z kotwicy przy dispose

  const add = (obj, parent = anchor) => {
    parent.add(obj);
    if (parent === anchor) own.push(obj);
    return obj;
  };

  // ---------------------------------------------------------------- cyrkiel
  const compass = add(new THREE.Group()); // przesuw wjazd/wyjazd
  const spin = new THREE.Group(); // obrót wokół nóżki z igłą
  compass.add(spin);
  const up = new THREE.Vector3(0, 1, 0);
  const stick = (A, B, r, role) => {
    const len = A.distanceTo(B);
    const m = new THREE.Mesh(geo(new THREE.CylinderGeometry(r, r, len, 8)), null);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize());
    spin.add(kit.reg(m, role));
    return m;
  };
  const R0 = 1.04; // promień rysowanego okręgu
  const H = new THREE.Vector3(R0 / 2, 0.8, 1.1); // zawias (wysunięty do kamery, żeby było widać literę "Λ")
  const needle = new THREE.Vector3(0, 0, 0.05);
  const pencil = new THREE.Vector3(R0, 0, 0.05);
  stick(H, needle.clone().lerp(H, 0.12), 0.075, 'metal');
  stick(H, pencil.clone().lerp(H, 0.3), 0.075, 'metal');
  stick(pencil.clone().lerp(H, 0.3), pencil.clone().lerp(H, 0.08), 0.1, 'accent'); // oprawka ołówka
  const tipN = new THREE.Mesh(geo(new THREE.ConeGeometry(0.05, 0.16, 6)), null);
  tipN.position.copy(needle.clone().lerp(H, 0.05));
  tipN.quaternion.setFromUnitVectors(up, needle.clone().sub(H).normalize());
  spin.add(kit.reg(tipN, 'metal'));
  const tipP = new THREE.Mesh(geo(new THREE.ConeGeometry(0.08, 0.14, 6)), null);
  tipP.position.copy(pencil.clone().lerp(H, 0.04));
  tipP.quaternion.setFromUnitVectors(up, pencil.clone().sub(H).normalize());
  spin.add(kit.reg(tipP, 'ink', { edges: false }));
  const hinge = new THREE.Mesh(geo(new THREE.SphereGeometry(0.14, 12, 8)), null);
  hinge.position.copy(H);
  spin.add(kit.reg(hinge, 'metal', { edges: false }));
  stick(H, H.clone().add(new THREE.Vector3(0, 0.25, 0.35)), 0.04, 'metal'); // rączka

  // ---------------------------------------------------------------- rysowany okrąg
  const ring = add(new THREE.Mesh(geo(new THREE.RingGeometry(R0 - 0.035, R0 + 0.035, 4, 1, 0, 0.01)), null));
  kit.reg(ring, 'ink', { edges: false, cast: false });
  let lastP = -1;
  const setRing = (p) => {
    if (Math.abs(p - lastP) < 0.002) return;
    lastP = p;
    ring.geometry.dispose();
    ring.geometry = new THREE.RingGeometry(R0 - 0.035, R0 + 0.035, Math.max(4, Math.ceil(96 * p)), 1, START_ANGLE, Math.max(0.001, p * Math.PI * 2));
  };

  // ---------------------------------------------------------------- kratery (na kuli księżyca)
  const craters = [];
  for (const [x, y, r] of [[-0.35, 0.25, 0.22], [0.3, -0.3, 0.16], [0.15, 0.45, 0.1], [-0.2, -0.5, 0.12]]) {
    const c = new THREE.Mesh(geo(new THREE.RingGeometry(r * 0.72, r, 20)), null);
    c.position.set(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 0.01);
    c.lookAt(c.position.clone().multiplyScalar(2));
    moon.add(kit.reg(c, 'crater', { edges: false, cast: false }));
    craters.push(c);
  }

  // ---------------------------------------------------------------- podpis z odnośnikiem
  const label = add(new THREE.Group());
  label.position.set(1.95, 0.1, 0);
  const labelTex = makeTextTexture(THREE, 'MOON (APPROX.)', { w: 1024, h: 160 });
  const text = new THREE.Mesh(geo(new THREE.PlaneGeometry(4.4, 0.66)), null);
  text.position.x = 2.2;
  label.add(kit.reg(text, 'label', { edges: false, cast: false, map: labelTex }));
  const dashes = add(new THREE.Group());
  const dashGeo = geo(new THREE.PlaneGeometry(0.16, 0.035));
  const L0 = new THREE.Vector2(1.12, 0.3);
  const L1 = new THREE.Vector2(1.9, 0.12);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(dashGeo, null);
    const u = (i + 0.5) / 3;
    d.position.set(L0.x + (L1.x - L0.x) * u, L0.y + (L1.y - L0.y) * u, 0);
    d.rotation.z = Math.atan2(L1.y - L0.y, L1.x - L0.x);
    dashes.add(kit.reg(d, 'ink', { edges: false, cast: false }));
  }

  // ---------------------------------------------------------------- spadająca gwiazda
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.16 : 0.4;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const star = add(new THREE.Mesh(geo(new THREE.ShapeGeometry(starShape)), null));
  kit.reg(star, 'moon', { edges: false, cast: false });
  // smuga: trójkąt od gwiazdy do tyłu, zanikający (własny materiał – kolor z palety stylu)
  const trailGeo = geo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.22, 0, 0, -0.22, 0, -1, 0, 0], 3));
  trailGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 0, 0, 0], 3));
  const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const trail = add(new THREE.Mesh(trailGeo, trailMat));

  const starPos = (u) => {
    // od prawej górnej części kadru w lewo w dół (współrzędne ekranu → kotwica)
    const HW = view.skyHalfWidth;
    const sx = 1.15 - 1.0 * u;
    const sy = 0.9 - 0.5 * u - 0.15 * u * u;
    return new THREE.Vector2(0.6 * HW + sx * HW, -0.72 / 0.14 + sy / 0.14);
  };

  const LOOK = [
    [T_DRAW0 - 0.2, 0], [T_DRAW0 + 0.3, 0.6], [T_FILL + 0.6, 0.6], [T_FILL + 1.0, 0],
    [T_STAR - 0.1, 0], [T_STAR + 0.25, 0.55], [T_STAR + STAR_LEN, 0.45], [T_STAR + STAR_LEN + 0.4, 0],
  ];
  const skyParts = [compass, ring, label, dashes, star, trail];

  return {
    groups: [],
    focus: null,
    window: [T_IN - 1.5, T_STAR + STAR_LEN + 1.0],
    times: { draw0: T_DRAW0 },
    /** bohater zerka w górę na księżyc i na gwiazdę */
    hero: (st) => ({ look: kf(st, LOOK) }),
    /** gag wyłączony: zwykły księżyc, bez cyrkla i gwiazdy */
    idle() {
      skyParts.forEach((o) => (o.visible = false));
      moon.visible = true;
      moon.scale.setScalar(1);
    },
    update(st, b, G) {
      // księżyc: niewidoczny do wypełnienia, potem "wskakuje" i lekko pulsuje na beat
      const fu = clamp01((st - T_FILL) / 0.35);
      moon.visible = st >= T_FILL;
      moon.scale.setScalar(Math.max(0.001, easeOutBack(fu)) * (1 + 0.04 * G * b.pulse));

      // okrąg
      const p = clamp01((st - T_DRAW0) / (T_DRAW1 - T_DRAW0));
      const pe = p * p * (3 - 2 * p);
      ring.visible = st >= T_DRAW0;
      if (ring.visible) setRing(pe);

      // cyrkiel: zjeżdża, kreśli, odjeżdża
      compass.visible = st > T_IN - 0.1 && st < T_OUT + 0.8;
      compass.position.y = kf(st, [[T_IN, 7], [T_DRAW0 - 0.05, 0], [T_OUT, 0], [T_OUT + 0.7, 9]]);
      compass.position.x = kf(st, [[T_OUT, 0], [T_OUT + 0.7, 1.5]]);
      spin.rotation.z = START_ANGLE + pe * Math.PI * 2;
      compass.rotation.z = kf(st, [[T_IN, 0.4], [T_DRAW0, 0], [T_OUT, 0], [T_OUT + 0.7, -0.5]]);

      // podpis: wysuwa się zza odnośnika, znika w połowie L5
      const lu = clamp01((st - T_LABEL) / 0.3);
      const lv = st >= T_LABEL && st < T_LABEL_END;
      label.visible = dashes.visible = lv;
      label.scale.set(Math.max(0.001, lu), 1, 1);
      dashes.scale.setScalar(Math.max(0.001, clamp01((st - T_LABEL + 0.15) / 0.2)));

      // spadająca gwiazda
      const su = (st - T_STAR) / STAR_LEN;
      star.visible = trail.visible = su >= 0 && su <= 1;
      if (star.visible) {
        const P = starPos(su);
        const Q = starPos(Math.max(0, su - 0.02));
        star.position.set(P.x, P.y, 0.5);
        star.rotation.z = -su * 14;
        star.scale.setScalar(1.1 + 0.3 * Math.sin(su * 30));
        trail.position.copy(star.position);
        trail.rotation.z = Math.atan2(P.y - Q.y, P.x - Q.x);
        trail.scale.set(3.5 * Math.min(1, su * 5) * (1 - 0.6 * su), 1, 1);
        trailMat.color.set(kit.S.pal.moon).multiplyScalar(1 - Math.max(0, su - 0.7) / 0.3);
      }
    },
    dispose() {
      own.forEach((o) => o.removeFromParent());
      craters.forEach((c) => c.removeFromParent());
      ring.geometry.dispose();
      trailMat.dispose();
      geos.forEach((g) => g.dispose());
      moon.visible = true;
      moon.scale.setScalar(1);
    },
  };
}
