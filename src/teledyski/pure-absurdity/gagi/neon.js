// Neon "2 + 2 =" z tabliczką "4" na dwóch nitkach, na dachu budynku z pierwszego rzędu.
// Każdy znak to ciemna tabliczka ze świecącą rurką (przy moście tabliczki odlatują i stają się deskami).
// L2 "Two": zapala się z migotaniem. "five": tabliczka szarpie się, jakby chciała się obrócić.
// 35 s, po L6 (samolocik przecina prawą nitkę): tabliczka opada na lewym zawiasie i kołysze się.
// L7, ok. 0,85 s później: wraca do poziomu, obraca się i pokazuje "5"; neon odtąd mruga nierówno.
import { makeNeonTexture } from '../styl.js';
import { momentValues } from '../../../core/sceny.js';

// momenty (pas „⏱ momenty” na osi czasu; tu domyślne sekundy)
// samolocik przecina nitkę dopiero po napisach na sznurku (L6), żeby oba gagi nie walczyły o uwagę;
// obrót na "5" ok. 0,85 s po przecięciu, żeby tabliczka zdążyła opaść i się pokołysać
export const MOMENTY = {
  zapal: { t: 19.6, label: 'neon się zapala' }, // start migotania („Two” jest w 19,19 s)
  szarpie: { t: 20.49, label: 'tabliczka szarpie' }, // „five”
  nitka: { t: 37.0, label: 'nitka przecięta' }, // samolocik przecina prawą nitkę – tabliczka opada
  piatka: { t: 37.845, label: 'tabliczka → 5' },
};
const T_PLACE = 19.192; // „Two” (L2) – miejsce budynku z neonem: bohater ma go w kadrze z boku (to „gdzie”, nie moment)

export const NEON = {
  label: 'Neon „2 + 2 = 4”',
};

// migotanie przy zapalaniu: [czas od startu, świeci?]
const FLICKER = [[0, 1], [0.06, 0], [0.14, 1], [0.2, 0], [0.34, 1], [0.38, 0], [0.42, 1], [0.6, 0.6], [0.66, 1]];
function lit(st, t0, T_HALF) {
  const tau = st - t0;
  if (tau < 0) return 0.06; // zgaszony: ledwo widać rurki
  let v = 1;
  for (const [t, on] of FLICKER) if (tau >= t) v = on;
  // później: rzadkie, krótkie przygaśnięcia
  if (tau > 1 && Math.sin(st * 41.3) * Math.sin(st * 17.9) > 0.93) v = 0.35;
  // po zmianie na "5": najpierw seria mrugnięć, potem świeci nierówno
  const th = st - T_HALF;
  if (th > 0 && th < 0.5) v = Math.sin(th * 60) > 0 ? 1 : 0.15;
  else if (th >= 0.5) v *= 0.75 + 0.25 * Math.sin(st * 23.1) * Math.sin(st * 7.7) + (Math.sin(st * 13.7) > 0.96 ? -0.5 : 0);
  return Math.max(0.06, v);
}

/** Gdzie postawić budynek z neonem: w kadrze "z boku" po prawej, gdy pada "Two". */
export const neonHostX = (heroX) => heroX(T_PLACE) + 10; // w kadrze od "Two" do "Half"
export const NEON_HOST_H = 4.2;

/** host – budynek z city.hosts: { g, h, w, d }; neon jest dzieckiem budynku, więc kołysze się z dachem. */
/** momenty – { zapal, szarpie, nitka, piatka } [s] (obecne wartości z osi; reszta domyślna) */
export function createNeon(THREE, kit, { host, momenty = {} }) {
  const { zapal: lightAt, szarpie: T_FIVE, nitka: T_THREAD, piatka: T_HALF } = momentValues(MOMENTY, momenty);
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const SCALE = 0.55;

  const roof = new THREE.Group();
  roof.position.set(0, host.h, host.d / 2 - 0.7);
  roof.scale.setScalar(SCALE);
  host.g.add(roof);
  const beam = (w, h, x, y, rz = 0) => {
    const m = new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, 0.12)), null);
    m.position.set(x, y, -0.15); // kratownica za napisem
    m.rotation.z = rz;
    roof.add(kit.reg(m, 'metal'));
  };
  const TOP = 2.7;
  beam(0.14, TOP, -3.9, TOP / 2);
  beam(0.14, TOP, 3.9, TOP / 2);
  beam(8.0, 0.12, 0, TOP);
  beam(8.0, 0.12, 0, 0.25);
  for (let i = 0; i < 6; i++) {
    const x0 = -3.9 + i * 1.3;
    const len = Math.hypot(1.3, TOP - 0.25);
    beam(0.06, len, x0 + 0.65, (TOP + 0.25) / 2, (i % 2 ? 1 : -1) * Math.atan2(1.3, TOP - 0.25));
  }

  // napis "2 + 2 =" z osobnych tabliczek (przy moście odlatują pojedynczo)
  const tileGeo = geo(new THREE.BoxGeometry(1.22, 1.9, 0.1));
  const letterGeo = geo(new THREE.PlaneGeometry(1.22, 1.9));
  const tubes = []; // świecące rurki (jasność = stan neonu)
  const letters = ['2', '+', '2', '='].map((c, i) => {
    const g = new THREE.Group();
    g.position.set(-1.0 + (i - 1.5) * 1.3, 1.45, 0.15);
    g.add(kit.reg(new THREE.Mesh(tileGeo, null), 'sign'));
    const m = new THREE.Mesh(letterGeo, null);
    m.position.z = 0.056;
    g.add(kit.reg(m, 'neon', { edges: false, map: makeNeonTexture(THREE, c) }));
    tubes.push(m);
    roof.add(g);
    return g;
  });

  // tabliczka na dwóch nitkach; zawias w lewym górnym rogu (na L6 pęknie prawa nitka)
  const TW = 1.5;
  const TH = 1.7;
  const hangY = TOP - 0.5;
  const tablet = new THREE.Group(); // zawias w lewym górnym rogu
  tablet.position.set(2.0, hangY, 0.15);
  roof.add(tablet);
  const flipper = new THREE.Group(); // oś obrotu przez środek tabliczki (4 → 5)
  flipper.position.x = TW / 2;
  tablet.add(flipper);
  const board = new THREE.Mesh(geo(new THREE.BoxGeometry(TW, TH, 0.06)), null);
  board.position.set(0, -TH / 2, 0);
  flipper.add(kit.reg(board, 'sign'));
  const digitGeo = geo(new THREE.PlaneGeometry(TW * 0.9, TH * 0.9));
  const digits = [];
  for (const [d, s] of [['4', 1], ['5', -1]]) {
    const tex = makeNeonTexture(THREE, d);
    const m = new THREE.Mesh(digitGeo, null);
    m.position.set(0, -TH / 2, s * 0.04);
    if (s < 0) m.rotation.y = Math.PI;
    flipper.add(kit.reg(m, 'neon', { edges: false, map: tex }));
    digits.push(m);
  }
  // nitki zawieszone u góry (skalowanie y skraca je od dołu – kikut po przecięciu)
  const threadGeo = geo(new THREE.BoxGeometry(0.03, TOP - hangY, 0.03).translate(0, -(TOP - hangY) / 2, 0));
  const threads = [0, TW].map((tx) => {
    const m = new THREE.Mesh(threadGeo, null);
    m.position.set(2.0 + tx, TOP, 0.15);
    roof.add(kit.reg(m, 'ink', { edges: false }));
    return m;
  });

  return {
    groups: [],
    /** do późniejszych gagów (L6–L10) */
    tablet,
    threads,
    roof,
    /** części napisu (znikają z dachu, gdy neon odlatuje jako most) */
    sign: [...letters, tablet, ...threads],
    /** znaki napisu w kolejności "2", "+", "2", "=", "5" (piąty to tabliczka) */
    letters: [...letters, tablet],
    /** położenie znaku k w świecie */
    letterWorld(k, target) {
      const o = k < 4 ? letters[k] : digits[1];
      o.updateWorldMatrix(true, false);
      return o.localToWorld(target.set(0, 0, 0));
    },
    focus: host.g.position.clone().add(new THREE.Vector3(0, host.h + 0.8, host.d / 2)),
    /** punkt przecięcia prawej nitki (w układzie świata) */
    cutPoint(target) {
      threads[1].updateWorldMatrix(true, false);
      return threads[1].localToWorld(target.set(0, -(TOP - hangY) * 0.45, 0));
    },
    /** chwila zapalenia (można zmieniać w trakcie – suwak w GUI) */
    lightAt,
    /** chwile tabliczki dla samolociku: przecięcie nitki i obrót na „5” */
    times: { nitka: T_THREAD, piatka: T_HALF },
    update(st, b, G) {
      const v = lit(st, this.lightAt, T_HALF);
      tubes.forEach((l) => (l.material.opacity = v));
      digits.forEach((d) => (d.material.opacity = v));
      // "five": tabliczka szarpie się, jakby chciała się obrócić, i wraca
      const tf = st - T_FIVE;
      let spin = tf > 0 ? -0.55 * Math.sin(tf * 26) * Math.exp(-tf * 4.5) : 0;
      // "thread": prawa nitka pęka, tabliczka opada na lewym zawiasie i kołysze się
      const tt = st - T_THREAD;
      let swing = tt > 0 ? -Math.PI / 2 + (Math.PI / 2) * Math.cos(4.2 * tt) * Math.exp(-1.1 * tt) : 0;
      // "Half": wraca do poziomu (nitka magicznie cała) i obraca się – 1,5 obrotu, kończy na "5"
      const th = st - T_HALF;
      if (th > 0) {
        const w = Math.min(1, th / 0.35);
        swing *= 1 - w * w * (3 - 2 * w);
        const u = Math.min(1, th / 1.1);
        spin = Math.PI * 3 * (1 - (1 - u) ** 3);
      }
      threads[1].scale.y = tt > 0 && th < 0.3 ? 0.35 : 1;
      tablet.rotation.z = swing + G * 0.03 * b.sway;
      flipper.rotation.y = spin;
    },
    dispose() {
      geos.forEach((g) => g.dispose());
    },
  };
}
