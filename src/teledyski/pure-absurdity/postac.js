// Bohater teledysku (Ludzik: bez nosa, cały biały, czapka z daszkiem) + system póz.
// Postać patrzy w stronę +x, stoi na y = 0. Strona +1 (z > 0) to bok bliżej kamery.
//
//   const hero = createHero(THREE, kit);
//   scene.add(hero.group);
//   hero.pose({ walk: 1, phase, look: 0.5, read: 0, ... });   // co klatkę
import { makeTextTexture } from './styl.js';

/** wymiary i wygląd bohatera */
const V = {
  thigh: 0.46, shin: 0.44, legR: 0.065, shinR: 0.06, hipW: 0.09,
  footSize: [0.22, 0.07, 0.1], // stopa: klocek
  torsoR: 0.1, torsoLen: 0.5, // tułów: kapsuła
  neckY: 0.64, headR: 0.2, headCy: 0.24, capRole: 'heroCap',
  // daszek w promieniach głowy: wysunięcie przed czoło, szerokość u nasady, pochylenie [rad] (− = w dół)
  visorLen: 0.8, visorW: 1.9, visorTilt: -0.14,
  // znak na bokach czapki ('' = bez), jego wielkość (w promieniach głowy), grubość obrysu czapki
  capLogo: '?', capLogoSize: 0.85, capRim: 0.012,
  upper: 0.31, fore: 0.29, armR: 0.05, shoulderY: 0.55, shoulderW: 0.14,
};

// ------------------------------------------------------------------ pomocnicze
const mix = (a, b, w) => a + (b - a) * w;
const smooth = (u) => u * u * (3 - 2 * u);
/** Klatki kluczowe: kf(p, [[0, a], [0.5, b], [1, c]]) z wygładzeniem między nimi. */
export function kf(p, keys) {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (p <= t1) {
      const [t0, v0] = keys[i - 1];
      return mix(v0, v1, smooth((p - t0) / (t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}

// figury taneczne (dla tańczącego cienia): [far, near] = strona -1, strona +1
const DANCE = [
  { hop: 0.06, spineX: 0.14, spineZ: 0.0, neckZ: 0.25, thigh: [1.1, -0.1], knee: [-1.5, -0.1], shZ: [0.2, 0.2], shX: [2.4, 2.4], elb: [0.8, 0.8] },
  { hop: 0.02, spineX: -0.14, spineZ: -0.18, neckZ: -0.1, thigh: [-0.15, 0.95], knee: [-0.2, -1.4], shZ: [-0.5, 2.9], shX: [0.5, 0.3], elb: [0.3, 0.5] },
];

/** opts.role – wszystkie części w jednej roli (np. 'shade' dla cienia), bez obrysów i rekwizytów */
/** Kulka ze zgniecionej kartki (promień ~1): dwudziestościan z losowymi wgnieceniami. */
export function paperBallGeometry(THREE) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // ten sam szum dla wspólnych wierzchołków, żeby bryła się nie rozpadła
    const n = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5;
    v.multiplyScalar(0.8 + 0.3 * (n - Math.floor(n)));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Lot rzuconej kulki z odbiciami i toczeniem: tau – czas od wyrzutu [s]; y0 – wysokość wyrzutu;
 * vx, vy – prędkość początkowa; r – promień. Zwraca { x (przesunięcie), y, roll (kąt toczenia), done }.
 */
export function ballFlight(tau, { y0 = 1.8, vx = 3.2, vy = 2.2, r = 0.13, g = 9.8, bounce = 0.45, friction = 0.75, rollDecel = 2.2 } = {}) {
  let x = 0;
  let y = y0;
  let t = tau;
  let ux = vx;
  let uy = vy;
  for (let k = 0; k < 4; k++) {
    // czas do zetknięcia z ziemią: y + uy·t − g/2·t² = r
    const a = -g / 2;
    const disc = uy * uy - 4 * a * (y - r);
    const tl = (-uy - Math.sqrt(disc)) / (2 * a);
    if (t < tl) return { x: x + ux * t, y: y + uy * t + a * t * t, roll: -(x + ux * t) / r, done: false };
    x += ux * tl;
    t -= tl;
    const vImpact = uy - g * tl;
    uy = -vImpact * bounce;
    ux *= friction;
    y = r;
    if (uy < 0.6) break;
  }
  // toczenie z hamowaniem
  const tStop = ux / rollDecel;
  const tt = Math.min(t, tStop);
  const xr = x + ux * tt - (rollDecel / 2) * tt * tt;
  return { x: xr, y: r, roll: -xr / r, done: t >= tStop };
}

export function createHero(THREE, kit, { role: forceRole = null } = {}) {
  const footDrop = V.footSize[1];
  const hipY = V.thigh + V.shin + footDrop;
  const geos = [];

  const root = new THREE.Group();
  const mk = (geo, role, parent, { outline = true, cast = true } = {}) => {
    geos.push(geo);
    const m = new THREE.Mesh(geo, null);
    kit.reg(m, forceRole ?? role, { edges: false, cast: forceRole ? false : cast });
    if (outline && !forceRole) kit.outline(m);
    parent.add(m);
    return m;
  };
  const limb = (len, r) => new THREE.CapsuleGeometry(r, len, 4, 10).translate(0, -len / 2, 0);

  // ---------------------------------------------------------------- szkielet
  const hips = new THREE.Group();
  hips.position.y = hipY;
  root.add(hips);
  const spine = new THREE.Group();
  hips.add(spine);
  mk(new THREE.CapsuleGeometry(V.torsoR, V.torsoLen, 4, 12).translate(0, V.torsoLen / 2 + V.torsoR - 0.05, 0), 'hero', spine);

  const neck = new THREE.Group();
  neck.position.y = V.neckY;
  spine.add(neck);
  const headR = V.headR;
  const head = mk(new THREE.SphereGeometry(headR, 24, 18), 'hero', neck);
  head.position.y = V.headCy;
  const hy = V.headCy;
  {
    // czapka z daszkiem (bejsbolówka): kopuła na czubku głowy, guziczek, daszek do przodu (+x) lekko w dół
    const role = V.capRole ?? 'heroCap';
    const R = headR * 1.07;
    const crown = mk(new THREE.SphereGeometry(R, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), role, neck);
    crown.position.y = hy + headR * 0.04;
    crown.scale.set(1, 0.9, 1);
    const button = mk(new THREE.SphereGeometry(headR * 0.1, 10, 6), 'heroCapLine', neck); // guzik w kolorze linii
    button.position.y = hy + headR * 0.04 + R * 0.9;
    button.scale.y = 0.5;
    // daszek: przednia połówka spłaszczonej elipsy o środku w osi głowy (tylna część chowa się w czapce).
    // Wymiary w promieniach głowy (headR): visorLen – ile wystaje przed czoło, visorW – szerokość u nasady.
    const yv = hy + headR * 0.22; // wysokość daszka (dolna krawędź czapki)
    const rIn = Math.sqrt(R * R - ((yv - crown.position.y) / 0.9) ** 2); // promień czapki na tej wysokości
    const len = V.visorLen ?? 0.8;
    const half = Math.min(V.visorW ?? 1.9, (rIn / headR) * 1.9) / 2; // nie szerzej niż czapka – rogi w środku
    // kąt 0…π w CylinderGeometry = połówka od strony +x
    const visorGeo = new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, 0, Math.PI).scale(rIn + len * headR, 0.022, half * headR);
    const visor = mk(visorGeo, role, neck);
    visor.position.set(0, yv, 0);
    visor.rotation.z = V.visorTilt ?? -0.14;

    // --- detale kreskówkowe (kolor: rola heroCapLine) – pomijane, gdy cała postać ma jedną rolę (cień)
    if (!forceRole) {
      const det = (geo, r, parent) => mk(geo, r, parent, { outline: false, cast: false });
      const RIM = V.capRim ?? 0.012; // grubość obrysu czapki
      // obrys: odwrócone, nieco większe skorupy kopuły i daszka
      const crownRim = det(new THREE.SphereGeometry(R + RIM, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), 'heroCapRim', neck);
      crownRim.position.copy(crown.position);
      crownRim.scale.copy(crown.scale);
      det(new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, 0, Math.PI).scale(rIn + len * headR + RIM, 0.022 + 2 * RIM, half * headR + RIM), 'heroCapRim', visor);
      // szwy: 6 klinów kopuły (przód, tył, co 60°); w SphereGeometry phi = π to przód (+x)
      for (let k = 0; k < 6; k++) {
        const w = 0.035; // szerokość szwu [rad]
        const s = det(new THREE.SphereGeometry(R * 1.004, 1, 8, Math.PI + (k * Math.PI) / 3 - w / 2, w, 0, Math.PI * 0.44), 'heroCapLine', neck);
        s.position.copy(crown.position);
        s.scale.copy(crown.scale);
      }
      // linia między czapką a daszkiem: łuk wzdłuż krawędzi kopuły nad daszkiem (dziecko daszka – pochyla się z nim)
      const a = rIn + len * headR;
      const bz = half * headR;
      const A = Math.asin(Math.min(1, Math.sqrt((1 / rIn ** 2 - 1 / a ** 2) / (1 / bz ** 2 - 1 / a ** 2))));
      const seam = det(new THREE.TorusGeometry(rIn, 0.009, 6, 24, 2 * A).rotateZ(-A).rotateX(Math.PI / 2), 'heroCapLine', visor);
      seam.position.y = 0.011;
      // znak po obu bokach kopuły (widać go z kamery z boku), np. '?' – V.capLogo; '' = bez znaku
      const logo = V.capLogo ?? '?';
      if (logo) {
        const el = 0.55; // wysokość znaku na kopule (kąt elewacji [rad])
        const ly = crown.position.y + R * 0.9 * Math.sin(el);
        const lr = R * Math.cos(el) + 0.014;
        const size = headR * (V.capLogoSize ?? 0.85);
        const tex = makeTextTexture(THREE, logo, { w: 128, h: 128, size: 0.9, font: '"Arial Black", Impact, sans-serif', weight: '900' });
        for (const side of [1, -1]) {
          const g = new THREE.Group();
          g.rotation.y = side === 1 ? 0 : Math.PI;
          neck.add(g);
          const geo = new THREE.PlaneGeometry(size, size);
          geos.push(geo);
          const m = new THREE.Mesh(geo, null);
          m.name = 'capLogo';
          m.position.set(0, ly, lr);
          m.rotation.x = -el * 0.8;
          g.add(kit.reg(m, 'heroCapLogo', { edges: false, cast: false, map: tex }));
        }
      }
    }
  }

  const legs = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const thigh = new THREE.Group();
    thigh.position.set(0, 0, side * V.hipW);
    hips.add(thigh);
    mk(limb(V.thigh, V.legR), 'hero', thigh);
    const knee = new THREE.Group();
    knee.position.y = -V.thigh;
    thigh.add(knee);
    mk(limb(V.shin, V.shinR), 'hero', knee);
    const [fx, fy, fz] = V.footSize;
    const foot = mk(new THREE.BoxGeometry(fx, fy, fz), 'hero', knee, { outline: false });
    foot.position.set(0.06, -V.shin - fy / 2 + 0.01, 0);
    legs.push({ thigh, knee, side });

    const shoulder = new THREE.Group();
    shoulder.position.set(0, V.shoulderY, side * V.shoulderW);
    spine.add(shoulder);
    mk(limb(V.upper, V.armR), 'hero', shoulder);
    const elbow = new THREE.Group();
    elbow.position.y = -V.upper;
    shoulder.add(elbow);
    mk(limb(V.fore, V.armR * 0.92), 'hero', elbow);
    const hand = new THREE.Group();
    hand.position.y = -V.fore - V.armR;
    elbow.add(hand);
    arms.push({ shoulder, elbow, hand, side });
  }
  // kciuk w górę (bliższa ręka): pięść + kciuk, widoczne tylko przy p.thumb > 0
  const thumbUp = new THREE.Group();
  {
    const fistR = V.armR * 1.45;
    const fist = mk(new THREE.SphereGeometry(fistR, 12, 10), 'hero', thumbUp);
    fist.scale.set(1, 1.15, 0.9);
    const tw = new THREE.Group(); // kciuk: obracany tak, żeby zawsze celował w niebo
    tw.position.set(0, fistR * 0.2, 0);
    thumbUp.add(tw);
    const tl = fistR * 1.5;
    const th = mk(new THREE.CapsuleGeometry(fistR * 0.42, tl, 4, 8).translate(0, tl / 2 + fistR * 0.6, 0), 'hero', tw);
    thumbUp.userData.tw = tw;
    thumbUp.userData.th = th;
    thumbUp.visible = false;
    arms[1].hand.add(thumbUp);
  }

  // ---------------------------------------------------------------- instrukcja w rękach
  const paper = new THREE.Group();
  {
    const sheetGeo = new THREE.PlaneGeometry(0.42, 0.55);
    geos.push(sheetGeo);
    const sheet = new THREE.Mesh(sheetGeo, null);
    kit.reg(sheet, forceRole ?? 'paper', { edges: !forceRole, cast: false });
    sheet.rotation.y = -Math.PI / 2;
    paper.add(sheet);
    // "rysunki" na kartce, po obu stronach
    for (const off of [-0.004, 0.004]) {
      for (let i = 0; i < 3; i++) {
        const ln = mk(new THREE.PlaneGeometry(0.24 - i * 0.05, 0.025), 'ink', paper, { outline: false, cast: false });
        ln.rotation.y = -Math.PI / 2;
        ln.position.set(off, 0.16 - i * 0.07, 0);
      }
      const box = mk(new THREE.PlaneGeometry(0.13, 0.13), 'ink', paper, { outline: false, cast: false });
      box.rotation.y = -Math.PI / 2;
      box.position.set(off, -0.1, 0.06);
    }
    paper.visible = false; // pozycję liczy pose() z położenia dłoni
    spine.add(paper);
  }

  // ---------------------------------------------------------------- kulka ze zgniecionej kartki
  const ballGeo = paperBallGeometry(THREE);
  geos.push(ballGeo);
  const ball = new THREE.Mesh(ballGeo, null);
  kit.reg(ball, forceRole ?? 'paper', { edges: !forceRole, cast: false });
  ball.visible = false;
  spine.add(ball);
  const BALL_R = 0.13;

  // ---------------------------------------------------------------- pozy
  const J = { thigh: [0, 0], knee: [0, 0], shZ: [0, 0], shX: [0, 0], elb: [0, 0] };
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const PAPER_TILT = -0.5; // górą lekko od twarzy, przodem do oczu

  /**
   * p.walk 0..1, p.phase – faza chodu (π na krok), p.look -1..1 (w górę +), p.nod 0..1 (kiwnięcie w dół),
   * p.lean – pochylenie, p.read 0..1 (trzyma kartkę), p.throwP 0..1 (rzut przez ramię, poza zakresem = brak),
   * p.reach 0..1 (ręka w górę-przód), p.dance 0..1 + p.danceBeat (ciągły licznik), p.hop,
   * p.paper (true/false – kartka w rękach; domyślnie gdy read > 0.05),
   * p.crumple 0..1 – zgniata kartkę w kulkę (kartka maleje, w dłoniach rośnie kulka),
   * p.throwFwd 0..1 – rzut kulką przed siebie (zamach do tyłu, wyrzut ~0.55; poza zakresem = brak),
   * p.turn – obrót głowy w bok (ujemny = przez bliższe ramię do tyłu),
   * p.thumb 0..1 – kciuk w górę bliższą ręką (z pięścią; nogi idą dalej),
   * p.swag 0..1+ – "luzacki" chód: ugięte kolana, przysiad na każdy beat, kołysanie barków i głowy
   */
  // ---------------------------------------------------------------- chód: stopy stawiane na chodniku
  // Faza: π na krok (σ = phase/π kroków). Stopa 0 ląduje w σ = 0.5, 2.5, …, stopa 1 w σ = 1.5, 3.5, …
  // (przy 2 beatach na krok – dokładnie na beat). Stopa stoi w miejscu przez 1 krok (podpór), potem
  // w 1 kroku przelatuje łukiem 2 długości kroku dalej. Kąty nóg z odwrotnej kinematyki (udo + łydka),
  // biodra obniżają się, gdy noga inaczej by nie sięgnęła.
  const LEG = V.thigh + V.shin;
  const LEG_MAX = LEG * 0.995;
  const smoothStep = (q) => q * q * (3 - 2 * q);
  /** położenie kostki stopy k względem bioder (x do przodu, y od ziemi) */
  function footAt(k, sigma, stride, out) {
    const u = sigma - (0.5 + k);
    const n = Math.floor(u / 2);
    const r = u - 2 * n;
    const plant = (1 + k + 2 * n) * stride; // miejsce postawienia w cyklu n (w drodze bohatera)
    const hip = sigma * stride;
    if (r < 1) return out.set(plant - hip, footDrop, 1); // podpór
    let q = r - 1;
    let from = plant;
    if (sigma < 0.5 && k === 0) {
      // pierwszy krok z miejsca: stopa startuje spod bioder
      q = sigma / 0.5;
      from = 0;
    }
    const to = plant + 2 * stride;
    const e = smoothStep(q);
    const x = from + (to - from) * e - hip;
    return out.set(x, footDrop + 0.13 * Math.sin(Math.PI * q) * (1 - 0.25 * q), 0);
  }
  const foot = [new THREE.Vector3(), new THREE.Vector3()]; // z = 1: stopa na ziemi
  function walkLegs(P, w) {
    const sigma = P.phase / Math.PI;
    const stride = P.stride ?? 0.78; // długość kroku – musi się zgadzać z tym, jak szybko bohater idzie
    for (let k = 0; k < 2; k++) footAt(k, sigma, stride, foot[k]);
    // biodra nie wyżej niż pozwala noga na ziemi
    for (const f of foot) if (f.z) J.hipY = Math.min(J.hipY, f.y + Math.sqrt(Math.max(0, LEG_MAX * LEG_MAX - f.x * f.x)));
    for (let k = 0; k < 2; k++) {
      const dx = foot[k].x;
      const dy = foot[k].y - J.hipY;
      const D = Math.min(LEG_MAX, Math.hypot(dx, dy));
      const cosK = (V.thigh * V.thigh + V.shin * V.shin - D * D) / (2 * V.thigh * V.shin);
      const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosK)));
      const cosA = (V.thigh * V.thigh + D * D - V.shin * V.shin) / (2 * V.thigh * D);
      const phi = Math.atan2(dx, -dy);
      const th = phi + Math.acos(Math.max(-1, Math.min(1, cosA)));
      J.thigh[k] = w * th;
      J.knee[k] = -w * bend;
    }
  }

  function pose(p = {}) {
    const P = { walk: 0, phase: 0, look: 0, nod: 0, lean: 0, read: 0, throwP: -1, reach: 0, dance: 0, danceBeat: 0, hop: 0, swag: 0, turn: 0, crumple: 0, throwFwd: -1, thumb: 0, ...p };
    const w = P.walk;
    J.hipY = hipY + w * 0.035 * Math.cos(2 * P.phase) - w * 0.03 + P.hop;
    J.spineZ = -(0.06 * w + P.lean);
    J.spineX = 0;
    J.spineY = 0;
    J.neckZ = 0.05 + P.look * 0.6 - P.nod * 0.55;
    J.neckX = 0;
    J.hipsX = 0;
    for (let k = 0; k < 2; k++) {
      const s = Math.sin(P.phase + (k ? Math.PI : 0));
      J.thigh[k] = 0;
      J.knee[k] = 0;
      J.shZ[k] = -w * 0.4 * s;
      J.shX[k] = 0.08;
      J.elb[k] = 0.15 + 0.25 * w;
    }
    // luz: beat wypada co pół kroku (faza = k·π/2), wtedy przysiad i kiwnięcie głową
    const sw = P.swag * w;
    if (sw > 0) {
      const dip = 0.5 + 0.5 * Math.cos(4 * P.phase);
      const side = Math.sin(P.phase);
      J.hipY -= sw * (0.05 + 0.05 * dip);
      J.spineZ += sw * 0.07; // lekko odchylony do tyłu
      J.spineX = sw * 0.09 * side; // barki kołyszą się na boki z każdym krokiem
      J.spineY = sw * 0.14 * side;
      J.hipsX = -sw * 0.06 * side; // biodra w drugą stronę
      J.neckZ -= sw * 0.14 * dip;
      J.neckX = -sw * 0.12 * side;
      for (let k = 0; k < 2; k++) {
        J.shZ[k] *= 1 + 0.4 * sw;
        J.shX[k] += 0.12 * sw;
        J.elb[k] += sw * (0.15 + 0.1 * dip);
      }
    }
    if (w > 0) walkLegs(P, w);
    // czytanie: obie ręce trzymają kartkę przed sobą, głowa w dół
    if (P.read > 0) {
      for (let k = 0; k < 2; k++) {
        J.shZ[k] = mix(J.shZ[k], 0.95, P.read);
        J.elb[k] = mix(J.elb[k], 1.35, P.read);
        J.shX[k] = mix(J.shX[k], -0.12, P.read);
      }
      J.neckZ -= 0.5 * P.read;
    }
    // łapanie: bliższa ręka wyciąga się w górę i do przodu
    if (P.reach > 0) {
      J.shZ[1] = mix(J.shZ[1], 2.3, P.reach);
      J.elb[1] = mix(J.elb[1], 0.2, P.reach);
      J.shX[1] = mix(J.shX[1], 0.25, P.reach);
      J.neckZ += 0.35 * P.reach;
    }
    // rzut przez ramię: z pozycji czytania ręka idzie w górę i za głowę, potem wraca do chodu
    if (P.throwP >= 0 && P.throwP <= 1) {
      const t = P.throwP;
      J.shZ[1] = kf(t, [[0, 0.95], [0.3, 2.2], [0.5, 3.6], [0.7, 3.3], [1, J.shZ[1]]]);
      J.elb[1] = kf(t, [[0, 1.35], [0.3, 0.9], [0.5, 0.15], [0.7, 0.3], [1, J.elb[1]]]);
      J.shX[1] = kf(t, [[0, -0.12], [0.4, 0.2], [1, J.shX[1]]]);
      J.spineY = kf(t, [[0, 0], [0.45, -0.35], [1, 0]]);
      J.neckZ += kf(t, [[0, -0.5], [0.4, 0.15], [1, 0]]);
    }
    // zgniatanie: dłonie schodzą się przed piersią i miętoszą kartkę
    if (P.crumple > 0) {
      const c = Math.min(1, P.crumple * 4) * (P.throwFwd >= 0 ? 0 : 1);
      const squeeze = Math.sin(P.crumple * 38) * 0.18;
      for (let k = 0; k < 2; k++) {
        J.shZ[k] = mix(J.shZ[k], 0.75 + (k ? squeeze : -squeeze) * 0.5, c);
        J.elb[k] = mix(J.elb[k], 1.55 + (k ? -squeeze : squeeze), c);
        J.shX[k] = mix(J.shX[k], -0.3, c);
      }
      J.neckZ -= 0.45 * c;
      J.spineZ -= 0.05 * c;
    }
    // rzut przed siebie: zamach do tyłu, wymach do przodu i w górę (wyrzut ~0.55), dokończenie ruchu
    if (P.throwFwd >= 0 && P.throwFwd <= 1) {
      const t = P.throwFwd;
      J.shZ[1] = kf(t, [[0, 0.75], [0.3, -1.2], [0.55, 2.0], [0.75, 1.6], [1, J.shZ[1]]]);
      J.elb[1] = kf(t, [[0, 1.55], [0.3, 0.7], [0.55, 0.15], [0.75, 0.3], [1, J.elb[1]]]);
      J.shX[1] = kf(t, [[0, -0.3], [0.3, 0.15], [1, J.shX[1]]]);
      J.shZ[0] = kf(t, [[0, 0.75], [0.3, 0.6], [0.55, -0.4], [1, J.shZ[0]]]); // druga ręka dla równowagi
      J.elb[0] = kf(t, [[0, 1.55], [0.4, 0.5], [1, J.elb[0]]]);
      J.spineY = kf(t, [[0, 0], [0.3, -0.35], [0.6, 0.25], [1, 0]]);
      J.spineZ += kf(t, [[0, 0], [0.3, 0.12], [0.6, -0.18], [1, 0]]);
      J.neckZ += kf(t, [[0, -0.4], [0.3, 0.1], [0.6, 0.2], [1, 0]]);
    }
    // taniec: dwie figury na przemian, przejście w pierwszej części beatu
    if (P.dance > 0) {
      const n = Math.floor(P.danceBeat);
      const u = smooth(Math.min(1, (P.danceBeat - n) / 0.3));
      const B = DANCE[((n % 2) + 2) % 2];
      const A = DANCE[((n % 2) + 3) % 2];
      const d = P.dance;
      const m2 = (a, b) => mix(a, b, u);
      J.hipY = mix(J.hipY, hipY + m2(A.hop, B.hop) * Math.sin(Math.PI * Math.min(1, (P.danceBeat - n) / 0.6)) + 0.0, d);
      J.spineX = mix(J.spineX, m2(A.spineX, B.spineX), d);
      J.spineZ = mix(J.spineZ, m2(A.spineZ, B.spineZ), d);
      J.neckZ = mix(J.neckZ, m2(A.neckZ, B.neckZ), d);
      for (const key of ['thigh', 'knee', 'shZ', 'shX', 'elb'])
        for (let k = 0; k < 2; k++) J[key][k] = mix(J[key][k], m2(A[key][k], B[key][k]), d);
    }

    // kciuk w górę: bliższa ręka zgięta, pięść przed sobą na wysokości piersi (nogi idą dalej swoim rytmem)
    if (P.thumb > 0) {
      const t = Math.min(1, P.thumb);
      J.shZ[1] = mix(J.shZ[1], 0.45, t);
      J.elb[1] = mix(J.elb[1], 1.55, t);
      J.shX[1] = mix(J.shX[1], 0.45, t);
    }
    thumbUp.visible = P.thumb > 0.05;
    if (thumbUp.visible) {
      // pięść i kciuk rosną przy wyprostowaniu kciuka; kciuk celuje w górę (kompensacja obrotów ramienia)
      const t = Math.min(1, P.thumb);
      thumbUp.scale.setScalar(Math.min(1, t * 1.6));
      thumbUp.userData.tw.rotation.z = -(J.spineZ + J.shZ[1] + J.elb[1]);
      thumbUp.userData.th.scale.setScalar(Math.max(0.01, (t - 0.35) / 0.65));
    }

    hips.position.y = J.hipY;
    hips.rotation.x = J.hipsX;
    spine.rotation.set(J.spineX, J.spineY, J.spineZ);
    neck.rotation.set(J.neckX, P.turn, J.neckZ);
    for (let k = 0; k < 2; k++) {
      legs[k].thigh.rotation.z = J.thigh[k];
      legs[k].knee.rotation.z = J.knee[k];
      arms[k].shoulder.rotation.set(-arms[k].side * J.shX[k], 0, J.shZ[k]);
      arms[k].elbow.rotation.z = J.elb[k];
    }
    paper.visible = P.paper ?? (P.read > 0.05 || (P.crumple > 0 && P.crumple < 0.85 && P.throwFwd < 0));
    const ballScale = P.throwFwd >= 0 ? (P.throwFwd < 0.55 ? 1 : 0) : Math.max(0, (P.crumple - 0.35) / 0.5);
    ball.visible = ballScale > 0.01;
    if (paper.visible || ball.visible) {
      // kartka w dłoniach: między obiema dłońmi, a przy rzucie / łapaniu – w bliższej ręce
      root.updateMatrixWorld(true);
      spine.worldToLocal(arms[0].hand.getWorldPosition(_a));
      spine.worldToLocal(arms[1].hand.getWorldPosition(_b));
      const oneHand = (P.throwP >= 0 && P.throwP <= 1) || P.reach > 0.3;
      const tilt = oneHand ? PAPER_TILT + (J.shZ[1] - 0.95) : PAPER_TILT;
      if (oneHand) paper.position.copy(_b);
      else paper.position.copy(_a).add(_b).multiplyScalar(0.5);
      // dłonie trzymają dolną część kartki: środek kartki trochę wyżej wzdłuż jej osi
      paper.position.x += Math.sin(-tilt) * 0.14 + 0.02;
      paper.position.y += Math.cos(tilt) * 0.14;
      paper.rotation.set(0, 0, tilt);
      // zgniatanie: kartka kurczy się i marszczy
      const cr = P.throwFwd >= 0 ? 1 : P.crumple;
      const ps = 1 - 0.8 * Math.min(1, cr / 0.85);
      paper.scale.set(1, ps, ps * (1 - 0.3 * Math.sin(cr * 30)));
      paper.rotation.x = cr * 2.5;
      // kulka: między dłońmi, przy rzucie w bliższej dłoni
      if (P.throwFwd >= 0) ball.position.copy(_b);
      else ball.position.copy(_a).add(_b).multiplyScalar(0.5);
      ball.position.x += 0.04;
      ball.scale.setScalar(BALL_R * Math.min(1, ballScale));
      ball.rotation.set(P.crumple * 9, P.crumple * 5, 0);
    }
  }
  pose();

  return {
    group: root,
    hipY,
    paper,
    pose,
    dispose() {
      kit.unregister(root);
      root.removeFromParent();
      geos.forEach((g) => g.dispose());
    },
  };
}
