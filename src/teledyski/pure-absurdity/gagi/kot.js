// Czarny kot: szkielet z pozami (createCatRig) + gag z intro (createCat).
// Intro: na początku klipu kot wskakuje zza dachu budynku B3, idzie po krawędzi dachu w lewo (w stronę B2),
// przeskakuje na B2, B1 i dalsze, wcześniejsze budynki pierwszego rzędu, a na ostatnim dachu siada i patrzy w kamerę.
// Wszystko w rytmie: krok kota = 1 beat, przy krawędzi przyczaja się, odbija na beacie i ląduje na beacie.
// Plan trasy liczy się z beatów (bez narastającego stanu), więc przewijanie osi czasu działa.
// Ten sam kot wraca w zakończeniu (gagi/kot-taniec.js): tańczy na chodniku i wskakuje do drzwi.
import { BEATS, BEAT_SEC, beatPos } from '../muzyka.js';

export const CAT = { label: 'Czarny kot na dachach', window: [0, 16] }; // dokładne okno: gag.window (zależy od miasta)

const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
/** czas [s] dla pozycji w beatach (odwrotność beatPos) */
export function timeAt(bp) {
  const n = BEATS.length - 1;
  if (bp <= 0) return BEATS[0] + bp * BEAT_SEC;
  if (bp >= n) return BEATS[n] + (bp - n) * BEAT_SEC;
  const i = Math.floor(bp);
  return BEATS[i] + (bp - i) * (BEATS[i + 1] - BEATS[i]);
}

/**
 * Kot z prostych brył (patrzy w +x, łapy na y = 0). root – położenie i kierunek (rotation.y), cat – skala.
 * Każda bryła ma obrys (odwrócona skorupa 'catRim'): w rysunku technicznym jasna kreska wokół czarnej sylwetki.
 */
export function createCatRig(THREE, kit) {
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const part = (g, role = 'cat') => {
    const m = kit.reg(new THREE.Mesh(g, null), role, { edges: false });
    if (role === 'cat') m.add(kit.reg(new THREE.Mesh(g, null), 'catRim', { edges: false, cast: false }));
    return m;
  };
  const ellipsoid = (rx, ry, rz, seg = 14) => geo(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)).scale(rx, ry, rz));
  const limbGeo = (r0, r1, len) => geo(new THREE.CylinderGeometry(r0, r1, len, 7).translate(0, -len / 2, 0));

  const root = new THREE.Group();
  const cat = new THREE.Group();
  root.add(cat);
  // biodra: obrót przy siadaniu, staniu na tylnych łapach i przyczajeniu; dzieci: tułów, głowa, przednie łapy, ogon
  const HIP_Y = 0.27;
  const hips = new THREE.Group();
  hips.position.set(-0.19, HIP_Y, 0);
  cat.add(hips);
  const torso = part(ellipsoid(0.29, 0.125, 0.115));
  torso.position.set(0.2, 0.05, 0);
  hips.add(torso);
  const haunch = part(ellipsoid(0.12, 0.12, 0.125)); // zad (udo tylnych łap)
  haunch.position.set(0.02, 0.0, 0);
  hips.add(haunch);
  const neck = part(ellipsoid(0.08, 0.1, 0.085));
  neck.position.set(0.4, 0.11, 0);
  hips.add(neck);

  // głowa
  const head = new THREE.Group();
  head.position.set(0.47, 0.18, 0);
  hips.add(head);
  head.add(part(ellipsoid(0.1, 0.09, 0.1)));
  const muzzle = part(ellipsoid(0.05, 0.04, 0.055, 10));
  muzzle.position.set(0.075, -0.03, 0);
  head.add(muzzle);
  const earGeo = geo(new THREE.ConeGeometry(0.042, 0.1, 4).translate(0, 0.05, 0));
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = part(earGeo);
    ear.position.set(-0.005, 0.065, s * 0.05);
    ear.rotation.set(s * -0.28, 0, -0.12);
    head.add(ear);
    ears.push(ear);
  }
  const eyeGeo = geo(new THREE.SphereGeometry(0.022, 10, 8).scale(0.8, 1, 1));
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = part(eyeGeo, 'catEye');
    eye.position.set(0.075, 0.018, s * 0.05);
    head.add(eye);
    eyes.push(eye);
  }

  // łapy: zawias w biodrze/barku, noga zwisa w dół (obrót +z = do przodu)
  const LEG_F = 0.255;
  const LEG_B = 0.27;
  const pawGeo = geo(new THREE.SphereGeometry(0.03, 8, 6).scale(1.4, 0.8, 1));
  const makeLeg = (parent, x, y, z, len, r0) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const leg = part(limbGeo(r0, 0.022, len));
    pivot.add(leg);
    const paw = part(pawGeo);
    paw.position.set(0.012, -len + 0.01, 0);
    leg.add(paw);
    parent.add(pivot);
    return { pivot, leg };
  };
  // przednie (fl, fr) na biodrach – przy staniu na tylnych łapach są „rękami”
  const legs = {
    fl: makeLeg(hips, 0.38, -0.01, 0.06, LEG_F, 0.03),
    fr: makeLeg(hips, 0.38, -0.01, -0.06, LEG_F, 0.03),
    bl: makeLeg(cat, -0.17, HIP_Y - 0.02, 0.065, LEG_B, 0.036),
    br: makeLeg(cat, -0.17, HIP_Y - 0.02, -0.065, LEG_B, 0.036),
  };

  // ogon: łańcuch segmentów, każdy obraca się względem poprzedniego (krzywa jak znak zapytania)
  const TAIL_N = 9;
  const TAIL_SEG = 0.058;
  const tail = [];
  let tailParent = hips;
  for (let i = 0; i < TAIL_N; i++) {
    const j = new THREE.Group();
    if (i === 0) j.position.set(-0.07, 0.07, 0);
    else j.position.y = TAIL_SEG;
    const r = 0.026 - i * 0.0012;
    j.add(part(geo(new THREE.CylinderGeometry(r - 0.0012, r, TAIL_SEG + 0.012, 6).translate(0, TAIL_SEG / 2, 0))));
    tailParent.add(j);
    tail.push(j);
    tailParent = j;
  }

  /**
   * Poza kota (wszystko 0…1, chyba że napisano inaczej):
   * walk – idzie, phase – faza kroku [rad], crouch – przyczajenie przed skokiem,
   * air – w locie, airU – postęp lotu, pitch – pochylenie ciała w locie [rad] (nos w górę +), land – ugięcie po lądowaniu,
   * sit – siedzi, look – głowa w bok [rad/1.1] (+ = w lewo kota), t – czas (ogon, mruganie).
   * Taniec: up – stoi na tylnych łapach, roll – przechył na boki [rad], armL/armR – przednia łapa w górę,
   * stepL/stepR – tylna łapa podniesiona (przytupywanie), dip – ugięcie nóg na beacie, nod – kiwnięcie głową,
   * tailSwing – ogon jak metronom (−1…1)
   * Strach: puff – nastroszony (sztywne wyprostowane łapy, sierść dęba, ogon jak szczotka, uszy po sobie)
   */
  function pose({
    walk = 0, phase = 0, crouch = 0, air = 0, airU = 0, pitch = 0, land = 0, sit = 0, look = 0, t = 0,
    up = 0, roll = 0, armL = 0, armR = 0, stepL = 0, stepR = 0, dip = 0, nod = 0, tailSwing = 0, puff = 0,
  }) {
    const swing = (off) => Math.sin(phase + off);
    const lift = (off) => Math.max(0, Math.cos(phase + off)); // łapa w powietrzu przy wymachu do przodu
    const stand = 1 - air;
    // chód: pary po przekątnej (lewa przednia z prawą tylną)
    const A = 0.42 * walk * stand;
    // lot: przednie wyciągnięte do przodu, tylne do tyłu, przy lądowaniu przednie sięgają w dół
    const stretch = air * Math.sin(Math.PI * Math.min(1, airU * 1.15));
    const reachF = air * (0.5 + 0.7 * stretch);
    const reachB = air * -(0.4 + 0.9 * stretch);
    const sq = Math.max(crouch, land);
    // obrót bioder z póz (siad, stanie) – przednie łapy i głowa go kompensują
    const hipPose = 0.65 * sit + 1.35 * up;
    for (const [k, off, front] of [['fl', 0, true], ['br', 0, false], ['fr', Math.PI, true], ['bl', Math.PI, false]]) {
      const L = legs[k];
      let a = A * swing(off) + (front ? reachF : reachB);
      let sy = 1 - 0.22 * walk * stand * lift(off) - 0.25 * sq + 0.18 * puff;
      if (front) {
        a -= hipPose; // przy siadaniu pionowo; na tylnych łapach zwisają jak ręce
        sy += 0.3 * sit;
        a += up * (0.25 + 2.3 * (k === 'fl' ? armL : armR)); // łapa w górę
      } else {
        a += 1.35 * sit; // podwinięte pod zad
        sy -= 0.35 * sit;
        sy -= dip + 0.32 * (k === 'bl' ? stepL : stepR); // ugięcie na beacie, przytupywanie
      }
      L.pivot.rotation.z = a;
      // przednia łapa uniesiona w tańcu rozchyla się na bok (sylwetka czytelna także przodem do kamery)
      L.pivot.rotation.x = front ? (k === 'fl' ? -1 : 1) * 0.75 * up * (k === 'fl' ? armL : armR) : 0;
      L.leg.scale.y = Math.max(0.3, sy);
    }
    // ciało: kołysanie w chodzie, przyczajenie (zad w górę), siadanie, stanie, pochylenie w locie
    hips.rotation.z = hipPose + pitch * air - 0.12 * crouch + 0.05 * land;
    hips.position.y = HIP_Y + 0.012 * walk * Math.abs(Math.sin(phase)) * stand - 0.06 * sq - 0.15 * sit + 0.05 * puff;
    // nastroszona sierść: grzbiet wyżej i grubszy
    torso.scale.set(1, 1 + 0.3 * puff, 1 + 0.12 * puff);
    torso.position.y = 0.05 + 0.03 * puff;
    haunch.scale.setScalar(1 + 0.15 * puff);
    ears.forEach((e) => (e.rotation.z = -0.12 - 0.9 * puff)); // uszy po sobie
    cat.position.y = -dip * LEG_B; // ugięte tylne łapy: całe ciało niżej
    cat.rotation.x = roll;
    head.rotation.z = -0.6 * sit - 1.25 * up - 0.5 * pitch * air + 0.06 * Math.sin(phase * 2) * walk + 0.15 * crouch - 0.3 * nod - 0.2 * puff;
    head.rotation.y = 1.1 * look;
    head.rotation.x = -1.1 * roll; // głowa przechyla się przeciwnie do ciała
    // ogon: falowanie (szybciej, gdy przyczajony); w locie wyprostowany do tyłu, przy siedzeniu opuszczony
    const wave = (i) => Math.sin(t * (2.2 + 6 * crouch) - i * 0.55);
    tail.forEach((j, i) => {
      if (i === 0) j.rotation.z = 1.0 + 0.5 * air + 0.9 * sit - 0.5 * up + 0.15 * Math.sin(t * 1.7);
      else j.rotation.z = (-0.16 + 0.1 * sit) * (1 - air * 0.8) + (0.07 + 0.1 * crouch) * wave(i) * (1 - air);
      j.rotation.x = i === 0 ? 0.7 * tailSwing : 0.05 * Math.sin(t * 1.3 - i * 0.4) + 0.08 * tailSwing;
      // strach: ogon pionowo w górę, prosty i gruby jak szczotka
      j.rotation.z += ((i === 0 ? 0.15 : 0.015 * Math.sin(t * 30 + i)) - j.rotation.z) * puff;
      j.children[0].scale.set(1 + 1.3 * puff, 1, 1 + 1.3 * puff);
    });
    // mruganie co ok. 3,5 s
    const bl = (t % 3.5) / 3.5;
    eyes.forEach((e) => (e.scale.y = bl > 0.96 ? 0.15 : 1));
  }

  return {
    root,
    cat,
    pose,
    /** materiały kota (do przycinania płaszczyzną) */
    roles: ['cat', 'catRim', 'catEye'],
    dispose() {
      geos.forEach((g) => g.dispose());
    },
  };
}

/**
 * Gag z intro. buildings – city.buildings; opts (klip.js, ARRANGE.kot):
 *   b – numer budynku startowego (B jak w numeracji), start – kiedy wskakuje na dach [s],
 *   wskok – gdzie na dachu startowym ląduje (0 = lewy koniec, 1 = prawy),
 *   krok – ile metrów kot przechodzi w 1 beat, skala – wielkość kota, dachy – ile dachów (null = do końca rzędu),
 *   koniec – od tej chwili [s] kota z intro już nie ma (ten sam kot pojawia się w innym miejscu),
 *   strach – chwila [s], w której coś kota straszy (wybuch hydrantu): jeśli wtedy idzie po dachu – podskakuje
 *   nastroszony, patrzy w stronę kamery (na strumień) i ucieka biegiem do krawędzi
 */
export function createCat(THREE, kit, { buildings, b = 3, start = 0.2, wskok = 0.5, krok = 0.42, skala = 1.3, dachy = null, koniec = Infinity, strach = null }) {
  const params = { start, wskok, krok, skala, dachy };
  const rig = createCatRig(THREE, kit);
  const { root, cat, pose } = rig;

  // ---------------------------------------------------------------- trasa (w beatach)
  const front = buildings.filter((bd) => !bd.far).sort((a, c) => a.g.position.x - c.g.position.x);
  const numbered = front.filter((bd) => bd.g.position.x >= -1); // B1, B2… jak w numeracji
  const EDGE = 0.1; // gzyms wystaje poza ścianę
  const SCARE_BACK = 0.3; // odskok do tyłu przy strachu
  const zOn = (bd) => bd.d / 2 - 0.12; // kot idzie przy przedniej krawędzi dachu
  let segs = [];
  let win = [...CAT.window];

  function plan() {
    segs = [];
    const P = params;
    let k = front.indexOf(numbered[Math.max(0, b - 1)] ?? numbered[0]);
    let bp = Math.round(beatPos(P.start));
    // wejście: skok zza dachu (z tyłu budynku) na przednią krawędź
    let bd = front[k];
    let x = (P.wskok - 0.5) * (bd.w - 1.2);
    segs.push({ kind: 'enter', bd, x, bp0: bp, bp1: bp + 2 });
    bp += 2;
    let roofs = 1;
    let turn = true;
    for (;;) {
      bd = front[k];
      const xEdge = -(bd.w / 2 + EDGE) + 0.32;
      const nb = Math.max(0.5, (x - xEdge) / P.krok);
      const bpS = strach != null ? beatPos(strach) : -Infinity;
      if (bpS > bp + 0.3 && bpS < bp + nb - 0.3) {
        // strach w trakcie spaceru: do chwili strachu, podskok w miejscu (1,8 beatu), potem ucieczka biegiem
        const xs = x - (bpS - bp) * P.krok;
        segs.push({ kind: 'walk', bd, x0: x, x1: xs, bp0: bp, bp1: bpS, turn, landed: true });
        segs.push({ kind: 'scare', bd, x: xs, bp0: bpS, bp1: bpS + 1.8 });
        const FAST = 2.4;
        const xr = xs + SCARE_BACK;
        const nf = Math.max(0.5, (xr - xEdge) / (P.krok * FAST));
        segs.push({ kind: 'walk', bd, x0: xr, x1: xEdge, bp0: bpS + 1.8, bp1: bpS + 1.8 + nf, fast: FAST });
        bp = bpS + 1.8 + nf;
      } else {
        segs.push({ kind: 'walk', bd, x0: x, x1: xEdge, bp0: bp, bp1: bp + nb, turn, landed: true });
        bp += nb;
      }
      turn = false;
      const next = front[k - 1];
      if (!next || (P.dachy && roofs >= P.dachy)) {
        segs.push({ kind: 'sit', bd, x: xEdge, bp0: bp, bp1: beatPos(koniec) });
        break;
      }
      // przyczajenie przy krawędzi do najbliższego beatu (co najmniej pół beatu; w ucieczce krócej), odbicie na beacie
      const tk = Math.ceil(bp + (segs[segs.length - 1].fast ? 0.15 : 0.5));
      segs.push({ kind: 'wait', bd, x: xEdge, bp0: bp, bp1: tk });
      const dh = next.h - bd.h;
      const air = Math.abs(dh) > 2.5 ? 3 : Math.abs(dh) > 1.2 ? 2 : 1;
      const xL = next.w / 2 + EDGE - 0.35;
      segs.push({ kind: 'jump', a: bd, xa: xEdge, bd: next, xb: xL, bp0: tk, bp1: tk + air, dh });
      bp = tk + air;
      x = xL;
      k--;
      roofs++;
    }
    const sitAt = segs[segs.length - 1].bp0;
    win = [Math.max(0, timeAt(segs[0].bp0) - 0.8), timeAt(sitAt) + 3];
  }
  plan();

  // punkt na dachu: lokalnie w budynku (kołysze się z nim), wynik w układzie miasta
  const roofPoint = (bd, lx, out, lz = zOn(bd), dy = 0) => {
    bd.g.updateMatrix();
    return out.set(lx, bd.h + dy, lz).applyMatrix4(bd.g.matrix);
  };
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const pN = new THREE.Vector3();
  /** położenie w locie: x/z z wygładzeniem (przy skoku w górę najpierw w górę, potem nad dach), y po łuku */
  const flight = (u, dh, out) => {
    const p = dh > 0 ? 1 + dh * 0.45 : 1 / (1 + -dh * 0.25);
    const ux = Math.pow(clamp01(u), p);
    const arc = 0.3 + Math.max(0, dh) * 0.6;
    out.lerpVectors(pA, pB, ux);
    out.y = pA.y + (pB.y - pA.y) * u + arc * 4 * u * (1 - u);
    return out;
  };

  const focus = new THREE.Vector3();
  return {
    groups: [root],
    focus,
    params,
    rig,
    get window() {
      return win;
    },
    /** przelicz trasę po zmianie parametrów */
    replan: plan,
    update(st) {
      const bp = beatPos(st);
      const seg = segs.find((s) => bp >= s.bp0 && bp < s.bp1);
      root.visible = !!seg;
      if (!seg) return;
      cat.scale.setScalar(params.skala);
      const P = { t: st };
      let yaw = Math.PI; // w lewo (−x)
      const u = (bp - seg.bp0) / (seg.bp1 - seg.bp0);
      if (seg.kind === 'enter') {
        // zza tylnej ściany: najpierw w górę (y szybko), potem do przodu (z wolno na początku)
        const bd = seg.bd;
        roofPoint(bd, seg.x + 0.25, pA, -bd.d / 2 - 0.55, -0.75);
        roofPoint(bd, seg.x, pB);
        const y = pA.y + (pB.y - pA.y) * (1 - Math.pow(1 - u, 3)) + 0.45 * Math.sin(Math.PI * u);
        root.position.lerpVectors(pA, pB, u * u);
        root.position.y = y;
        yaw = -Math.PI / 2; // przodem do kamery
        Object.assign(P, { air: 1, airU: u, pitch: 0.7 * (1 - 2 * u) });
      } else if (seg.kind === 'walk') {
        const s = Math.min(1, u);
        roofPoint(seg.bd, seg.x0 + (seg.x1 - seg.x0) * s, root.position);
        const walked = bp - seg.bp0;
        if (seg.turn) yaw = -Math.PI / 2 - (Math.PI / 2) * smooth(walked / 0.75);
        const f = seg.fast ?? 1;
        Object.assign(P, {
          walk: seg.fast ? 1 : smooth(walked * 3),
          phase: 2 * Math.PI * walked * (f > 1 ? f * 0.75 : 1),
          land: seg.landed ? Math.max(0, 1 - walked / 0.5) : 0,
          crouch: seg.fast ? 0.3 : 0, // ucieczka: nisko przy dachu
          puff: seg.fast ? 0.6 * (1 - smooth(walked / 1.2)) : 0,
        });
      } else if (seg.kind === 'scare') {
        // podskok w miejscu ze strachu (odskok do tyłu), nastroszony, patrzy na strumień
        const w = bp - seg.bp0;
        const h = clamp01(w / 0.7);
        roofPoint(seg.bd, seg.x + SCARE_BACK * smooth(h), root.position);
        root.position.y += 0.4 * 4 * h * (1 - h);
        Object.assign(P, {
          puff: smooth(w / 0.12) * (1 - 0.4 * smooth((w - 1.4) / 0.4)),
          look: 0.9 * smooth((w - 0.1) / 0.3) * (1 - smooth((w - 1.4) / 0.4)),
          crouch: 0.4 * smooth((w - 1.3) / 0.5), // przyczaja się do ucieczki
        });
      } else if (seg.kind === 'wait') {
        roofPoint(seg.bd, seg.x, root.position);
        const w = bp - seg.bp0;
        // przyczajenie narasta, ogon drga coraz szybciej
        Object.assign(P, { crouch: smooth(w / 0.35) });
      } else if (seg.kind === 'jump') {
        roofPoint(seg.a, seg.xa, pA);
        roofPoint(seg.bd, seg.xb, pB);
        flight(u, seg.dh, root.position);
        flight(Math.min(1, u + 0.02), seg.dh, pN);
        // pochylenie z kierunku lotu (kot patrzy w −x: do przodu = −Δx)
        const fwd = Math.max(0.02, Math.abs(pN.x - root.position.x));
        const pitch = u < 0.99 ? Math.atan2(pN.y - root.position.y, fwd) : -0.3;
        Object.assign(P, { air: 1, airU: u, pitch: THREE.MathUtils.clamp(pitch, -0.9, 0.9) });
      } else {
        // siedzi na ostatnim dachu i patrzy w kamerę
        roofPoint(seg.bd, seg.x, root.position);
        const w = bp - seg.bp0;
        Object.assign(P, { sit: smooth(w / 1.5), look: smooth((w - 1) / 1.2), land: Math.max(0, 1 - w / 0.5) });
      }
      root.rotation.set(0, yaw, 0);
      pose(P);
      focus.copy(root.position).y += 0.4;
    },
    dispose: rig.dispose,
  };
}
