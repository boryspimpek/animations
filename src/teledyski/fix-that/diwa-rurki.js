// Diwa AI w stylu „gumowych rurek” (kreskówki z lat 20./30.): ręce i nogi to giętkie węże bez kolan i łokci,
// wielkie rękawiczki z mankietami, płaskie cieniowanie (MeshToonMaterial), kontur dorysowuje przebieg obrysu w kadrze.
// apply(P, Q, t) z pozami z ruchy.js (Q = poza chwilę wcześniej → bezwładność frędzli, pereł, pióra i ciężkiej głowy).
// Szkielet z grup (biodra → tułów → szyja → głowa, ręce, nogi), ale kończyn nie rysujemy segmentami – rurka idzie krzywą
// bark → (łokieć) → nadgarstek; nogi zaczepione przy rąbku sukienki, więc nigdy nie przebijają materiału.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { screenGeometry } from './ekran.js';
import { PALETA } from './paleta.js';

/** proporcje chibi (mnożniki): monitor-głowa, nogi, tułów, ręce */
export const PROP_DEF = { glowa: 1, nogi: 1, tulow: 1, rece: 1 };

export function toonGradient(THREE, steps = [0.28, 0.62, 1]) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => data.set([v * 255, v * 255, v * 255, 255], i * 4));
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** rurka o stałej liczbie wierzchołków, przeliczana co klatkę wzdłuż krzywej Béziera (2. stopnia) */
export function makeHose(THREE, segs = 24, radial = 12) {
  const n = (segs + 1) * (radial + 1);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const idx = [];
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  /** p0 → p2 przez punkt mid (krzywa przechodzi przez mid w połowie), promień r(u) */
  const update = (p0, mid, p2, r) => {
    C.copy(mid).multiplyScalar(2).sub(tmp.copy(p0).add(p2).multiplyScalar(0.5));
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const v = 1 - u;
      P.set(0, 0, 0).addScaledVector(p0, v * v).addScaledVector(C, 2 * u * v).addScaledVector(p2, u * u);
      T.copy(C).sub(p0).multiplyScalar(2 * v).addScaledVector(tmp.copy(p2).sub(C), 2 * u);
      if (T.lengthSq() < 1e-10) T.set(0, -1, 0);
      T.normalize();
      // rama bez skręcania: poprzednia normalna rzutowana na płaszczyznę prostopadłą do stycznej
      if (i === 0) N.set(0, 0, 1).cross(T).lengthSq() > 1e-6 ? N.set(0, 0, 1).cross(T).normalize() : N.set(1, 0, 0);
      else N.addScaledVector(T, -T.dot(N)).normalize();
      B.copy(T).cross(N);
      const rr = r(u);
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const k = (i * (radial + 1) + j) * 3;
        const nx = N.x * ca + B.x * sa;
        const ny = N.y * ca + B.y * sa;
        const nz = N.z * ca + B.z * sa;
        nor[k] = nx;
        nor[k + 1] = ny;
        nor[k + 2] = nz;
        pos[k] = P.x + nx * rr;
        pos[k + 1] = P.y + ny * rr;
        pos[k + 2] = P.z + nz * rr;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
  };
  return { geo, update };
}

export function dimsHose(p) {
  const d = {
    hem: 0.1, // rąbek sukienki pod biodrami – stąd wychodzą nogi
    thigh: 0.105 * p.nogi,
    shin: 0.1 * p.nogi,
    ankle: 0.03,
    torso: 0.23 * p.tulow,
    neck: 0.05,
    headW: 0.44 * p.glowa,
    headH: 0.37 * p.glowa,
    headD: 0.3 * p.glowa,
    upper: 0.13 * p.rece,
    fore: 0.12 * p.rece,
    shoulder: 0.085,
    hipW: 0.045,
  };
  d.leg = d.thigh + d.shin;
  d.hipY = d.hem + d.leg + d.ankle;
  d.screenY = d.hipY + d.torso + d.neck + d.headH * 0.6;
  d.micY = d.hipY + d.torso + d.neck + d.headH * 0.12;
  d.height = d.hipY + d.torso + d.neck + d.headH;
  return d;
}

export function buildDivaHose(THREE, { prop = PROP_DEF, screen }) {
  const d = dimsHose(prop);
  const grad = toonGradient(THREE);
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  const kol = PALETA.diwa; // kolory ról (paleta.js, ⚙ → Kolory)
  const mats = {
    skin: M(kol.skin),
    stock: M(kol.stock),
    dress: M(kol.dress),
    fringe: M(kol.fringe),
    glove: M(kol.glove),
    shoe: M(kol.shoe),
    case: M(kol.case),
    bezel: M(kol.bezel),
    knob: M(kol.knob),
    band: M(kol.band),
    jewel: M(kol.jewel),
    feather: M(kol.feather, { side: THREE.DoubleSide }),
    pearl: M(kol.pearl),
  };
  const mesh = (geo, mat, parent, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const hang = (geo, len) => geo.translate(0, -len / 2, 0);
  const G = () => new THREE.Group();

  const root = G();
  const pelvis = G();
  root.add(pelvis);
  const torso = G();
  torso.rotation.order = 'YXZ';
  pelvis.add(torso);
  const neck = G();
  neck.position.y = d.torso;
  torso.add(neck);
  const head = G();
  head.rotation.order = 'YXZ';
  head.position.y = d.neck;
  neck.add(head);

  // ------------------------------------------------------------ głowa: monitor (prostszy, bardziej „pękaty”)
  const W = d.headW;
  const H = d.headH;
  const D = d.headD;
  const neckHose = makeHose(THREE, 6, 10);
  mesh(neckHose.geo, mats.skin, root);
  mesh(new RoundedBoxGeometry(W, H, D, 6, Math.min(W, H) * 0.22), mats.case, head).position.y = H / 2;
  mesh(new THREE.CylinderGeometry(W * 0.14, W * 0.2, 0.03, 24), mats.case, head).position.y = 0.008;
  const sw = W * 0.72;
  const sh = H * 0.55;
  const sy = H * 0.6;
  mesh(new RoundedBoxGeometry(sw * 1.12, sh * 1.14, 0.012, 3, 0.03), mats.bezel, head, false).position.set(0, sy, D / 2 - 0.003);
  const scr = new THREE.Mesh(screenGeometry(THREE, sw, sh, 0.014 * prop.glowa), screen.material);
  scr.position.set(0, sy, D / 2 + 0.004);
  head.add(scr);
  // maskownica: trzy grube szczeliny, dwa pokrętła
  for (let i = 0; i < 3; i++) {
    const slot = mesh(new RoundedBoxGeometry(W * 0.36, 0.011, 0.01, 2, 0.005), mats.bezel, head, false);
    slot.position.set(0, H * 0.1 + i * 0.022, D / 2 - 0.002);
  }
  for (const s of [-1, 1]) {
    const k = mesh(new THREE.CylinderGeometry(0.026 * prop.glowa, 0.026 * prop.glowa, 0.024, 24), mats.knob, head);
    k.rotation.x = Math.PI / 2;
    k.position.set(s * W * 0.33, H * 0.14, D / 2 + 0.004);
  }
  // opaska, klejnot, pióro (płaskie, wyraźny kształt)
  mesh(new RoundedBoxGeometry(W + 0.008, 0.036, D + 0.008, 3, Math.min(W, H) * 0.22), mats.band, head).position.y = H * 0.84;
  const jewel = mesh(new THREE.OctahedronGeometry(0.03 * prop.glowa), mats.jewel, head);
  jewel.position.set(W * 0.27, H * 0.84, D / 2 + 0.014);
  jewel.scale.set(1, 1.25, 0.55);
  const feather = G();
  feather.position.set(W * 0.29, H * 0.86, D / 2 - 0.03);
  feather.scale.setScalar(prop.glowa);
  head.add(feather);
  {
    // pióro jako krzywy liść (płaski kształt z łuków)
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.07, 0.06, 0.07, 0.2, 0.0, 0.3);
    s.bezierCurveTo(-0.03, 0.2, -0.04, 0.08, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -0.003);
    const f = mesh(g, mats.feather, feather);
    f.rotation.z = -0.1;
  }

  // ------------------------------------------------------------ sukienka: góra na tułowiu, dzwonek na biodrach
  const T = d.torso;
  const bodice = [
    [0.0, 0],
    [0.08, 0],
    [0.086, 0.3 * T],
    [0.082, 0.68 * T],
    [0.068, 0.9 * T],
    [0.04, T],
    [0.0, T],
  ];
  mesh(new THREE.LatheGeometry(bodice.map(([r, y]) => new THREE.Vector2(r, y)), 32), mats.dress, torso).scale.z = 0.8;
  const skirt = [
    [0.0, 0.02],
    [0.08, 0.02],
    [0.086, 0],
    [0.108, -0.055],
    [0.15, -d.hem],
    [0.0, -d.hem],
  ];
  const skirtMesh = mesh(new THREE.LatheGeometry(skirt.map(([r, y]) => new THREE.Vector2(r, y)), 40), mats.dress, pelvis);
  skirtMesh.scale.z = 0.85;

  // grube frędzle: dwa rzędy „języczków”
  const tabs = [];
  for (const [y, r, n, len] of [
    [-0.042, 0.106, 22, 0.05],
    [-d.hem + 0.012, 0.15, 28, 0.045],
  ]) {
    for (let i = 0; i < n; i++)
      tabs.push({ a: ((i + (tabs.length % 2) * 0.5) / n) * Math.PI * 2, y, r: r + 0.004, len, tier: y < -0.06 ? 1 : 0, j: Math.sin(i * 7.31 + y * 100) });
  }
  const tabIm = new THREE.InstancedMesh(hang(new RoundedBoxGeometry(0.02, 1, 0.006, 1, 0.003), 1), mats.fringe, tabs.length);
  tabIm.castShadow = true;
  pelvis.add(tabIm);

  // perły: kilkanaście dużych korali; sznur zaczepiony u podstawy szyi (po bokach szyi, nie na barkach), zwisa łukiem
  // w dół na przód sukienki i leży na jej powierzchni (promień z profilu stanika); perły rozłożone równo po długości
  const pearlN = 15;
  const pearlIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 14, 10), mats.pearl, pearlN);
  pearlIm.castShadow = true;
  torso.add(pearlIm);
  const PEARL = { od: 0.98 * T, drop: 0.36 * T, kat: 1.55 }; // zaczep (wysokość), zwis z przodu, zasięg wokół szyi [rad]
  const bodiceR = (y) => {
    for (let i = 1; i < bodice.length - 1; i++) {
      const [r0, y0] = bodice[i - 1];
      const [r1, y1] = bodice[i];
      if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
    }
    return bodice[bodice.length - 2][0];
  };
  const kEnd = Math.pow((1 + Math.cos(PEARL.kat)) / 2, 1.3);
  const strand = (u) => {
    const phi = (u - 0.5) * 2 * PEARL.kat;
    const k = (Math.pow((1 + Math.cos(phi)) / 2, 1.3) - kEnd) / (1 - kEnd); // 0 przy szyi, 1 na środku z przodu
    const y = PEARL.od - PEARL.drop * k;
    const r = bodiceR(y) + 0.009;
    return { k, v: new THREE.Vector3(r * Math.sin(phi), y, r * 0.8 * Math.cos(phi) + 0.004) };
  };
  const pearlBase = [];
  {
    const S = 240;
    const pts = Array.from({ length: S + 1 }, (_, i) => strand(i / S));
    const acc = [0];
    for (let i = 1; i <= S; i++) acc.push(acc[i - 1] + pts[i].v.distanceTo(pts[i - 1].v));
    for (let n = 0, j = 0; n < pearlN; n++) {
      const want = (n / (pearlN - 1)) * acc[S];
      while (j < S && acc[j + 1] < want) j++;
      pearlBase.push(pts[Math.min(j + (want - acc[j] > (acc[Math.min(S, j + 1)] - acc[j]) / 2 ? 1 : 0), S)]);
    }
  }

  // ------------------------------------------------------------ ręce: szkielet (niewidoczny) + rurka + rękawiczka
  const arms = {};
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const shG = G();
    shG.rotation.order = 'XZY';
    shG.position.set(s * d.shoulder, T * 0.84, 0);
    torso.add(shG);
    const el = G();
    el.position.y = -d.upper;
    shG.add(el);
    const wr = G();
    wr.position.y = -d.fore;
    wr.rotation.order = 'YXZ';
    el.add(wr);
    // rękawiczka: rozkloszowany mankiet, pulchna dłoń, trzy palce i kciuk
    const cuff = mesh(new THREE.CylinderGeometry(0.034, 0.02, 0.034, 20, 1, true), mats.glove, wr);
    cuff.material = mats.glove.clone();
    cuff.material.side = THREE.DoubleSide;
    mats['cuff' + S] = cuff.material;
    cuff.position.y = 0.002;
    const palm = mesh(new THREE.SphereGeometry(1, 18, 14), mats.glove, wr);
    palm.scale.set(0.031, 0.033, 0.017);
    palm.position.y = -0.032;
    const fingers = [];
    for (let i = 0; i < 3; i++) {
      const f = G();
      f.position.set(s * (0.016 - i * 0.016), -0.055, 0);
      wr.add(f);
      mesh(hang(new THREE.CapsuleGeometry(0.0095, 0.024, 4, 10), 0.038), mats.glove, f);
      fingers.push(f);
    }
    const thumb = G();
    thumb.position.set(s * 0.026, -0.025, 0.004);
    wr.add(thumb);
    mesh(hang(new THREE.CapsuleGeometry(0.0095, 0.016, 4, 10), 0.03), mats.glove, thumb);
    const hose = makeHose(THREE);
    mesh(hose.geo, mats.skin, root);
    arms[S] = { s, sh: shG, el, wr, fingers, thumb, hose };
  }

  // ------------------------------------------------------------ nogi: zaczepione pod sukienką, wielkie buciki
  const legs = {};
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const hip = G();
    hip.rotation.order = 'XZY';
    hip.position.set(s * d.hipW, -d.hem, 0);
    pelvis.add(hip);
    const knee = G();
    knee.position.y = -d.thigh;
    hip.add(knee);
    const ankle = G();
    ankle.position.y = -d.shin;
    knee.add(ankle);
    const shoe = mesh(new THREE.SphereGeometry(1, 20, 14), mats.shoe, ankle);
    shoe.scale.set(0.034, 0.024, 0.056);
    shoe.position.set(0, -d.ankle + 0.022, 0.024);
    const sole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20), mats.shoe, ankle);
    sole.scale.set(1.1, 1, 1.85);
    sole.position.set(0, -d.ankle + 0.006, 0.022);
    // pasek bucika
    const strap = mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 16, Math.PI), mats.shoe, ankle);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(0, -d.ankle + 0.03, 0.03);
    const hose = makeHose(THREE);
    mesh(hose.geo, mats.stock, root);
    legs[S] = { s, hip, knee, ankle, hose };
  }

  // ------------------------------------------------------------ poza
  const _q = new THREE.Quaternion();
  const _qi = new THREE.Quaternion();
  const _v = new THREE.Vector3();
  const _g = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _top = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _s = new THREE.Vector3(1, 1, 1);
  const a0 = new THREE.Vector3();
  const a1 = new THREE.Vector3();
  const a2 = new THREE.Vector3();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const localDown = (obj, out) => {
    obj.getWorldQuaternion(_qi).invert();
    return out.set(0, -1, 0).applyQuaternion(_qi);
  };
  const local = (obj, out, x = 0, y = 0, z = 0) => root.worldToLocal(obj.localToWorld(out.set(x, y, z)));

  function apply(P, Q, t) {
    const c = clamp(P.crouch, 0, d.leg * 0.6);
    const a = Math.acos((d.leg - c) / d.leg);
    root.position.set(P.x, d.hipY - c + P.lift, P.z);
    root.rotation.y = P.face;
    pelvis.position.set(P.hipX, 0, 0);
    pelvis.rotation.set(0, P.hipTwist, P.hipTilt);
    torso.rotation.set(P.lean, P.twist - P.hipTwist, P.leanSide - P.hipTilt * 0.7);
    const lagNod = clamp((Q.lean - P.lean) * 0.9 + (P.crouch - Q.crouch) * 4, -0.5, 0.5);
    const lagTilt = clamp((Q.leanSide + Q.hipTilt - P.leanSide - P.hipTilt) * 0.8 + (Q.hipX - P.hipX) * 3, -0.4, 0.4);
    head.rotation.set(P.nod + lagNod, P.turn, P.tilt + lagTilt);

    for (const S of ['L', 'R']) {
      const A = arms[S];
      const s = A.s;
      A.sh.rotation.set(-P['fwd' + S], -s * P['armTwist' + S], s * (P['raise' + S] + 0.12));
      A.el.rotation.set(-P['bend' + S], 0, s * P['bendUp' + S]);
      A.wr.rotation.set(-P['flex' + S], P['shake' + S] * 0.6 * Math.sin(t * Math.PI * 2 * 6.5 + (s > 0 ? 0 : 1.3)), 0);
      const spread = P['spread' + S];
      const curl = P['curl' + S];
      const point = P['point' + S];
      A.fingers.forEach((f, i) => {
        f.rotation.z = s * (1 - i) * 0.28 * spread;
        const cu = i === 0 ? curl * (1 - point) : Math.max(curl, point);
        f.rotation.x = -cu * 1.6;
      });
      A.thumb.rotation.set(-curl * 0.7, 0, s * (0.55 + 0.45 * spread));

      const L = legs[S];
      const thigh = P['thigh' + S] - a;
      const knee = P['knee' + S] + 2 * a;
      L.hip.rotation.set(thigh, s * P['legTwist' + S] - P.hipTwist, s * P['side' + S] - P.hipTilt - P.hipX / d.leg);
      L.knee.rotation.x = knee;
      L.ankle.rotation.x = -(thigh + knee) + P['foot' + S];
    }

    root.updateMatrixWorld(true);

    // rurki: bark → łokieć → nadgarstek, biodro → kolano → kostka (krzywa zamiast przegubu)
    for (const S of ['L', 'R']) {
      const A = arms[S];
      local(A.sh, a0, 0, 0.01, 0);
      local(A.el, a1);
      local(A.wr, a2, 0, 0.012, 0);
      A.hose.update(a0, a1, a2, (u) => 0.0175 - 0.003 * u);
      const L = legs[S];
      local(L.hip, a0, 0, 0.03, 0);
      local(L.knee, a1);
      local(L.ankle, a2, 0, -0.012, 0);
      L.hose.update(a0, a1, a2, (u) => 0.021 - 0.006 * u);
    }
    local(neck, a0, 0, -0.03, 0);
    local(head, a2, 0, 0.012, 0);
    a1.copy(a0).add(a2).multiplyScalar(0.5);
    neckHose.update(a0, a1, a2, () => 0.02);

    const vx = (Q.x + Q.hipX - P.x - P.hipX) * 9;
    const vz = (Q.z - P.z) * 9 + (Q.lean - P.lean) * 0.3;
    const vy = (P.crouch - Q.crouch) * 10 - (P.lift - Q.lift) * 10;
    // obrót całej postaci (face) liczony z zawinięciem kąta – piruet kończy się na 2π ≡ 0 bez szarpnięcia frędzli
    const dFace = Math.atan2(Math.sin(P.face - Q.face), Math.cos(P.face - Q.face));
    const omega = clamp((P.hipTwist + P.twist * 0.4 - Q.hipTwist - Q.twist * 0.4 + dFace) * 6, -2, 2);

    // frędzle
    localDown(pelvis, _g);
    _v.set(vx, 0, vz);
    pelvis.getWorldQuaternion(_q).invert();
    _v.applyQuaternion(_q);
    const flare = 0.1 + Math.abs(omega) * 0.4 + clamp(-vy, 0, 1.5) * 0.45;
    tabs.forEach((st, i) => {
      const sa = Math.sin(st.a);
      const ca = Math.cos(st.a);
      const k = 1 + st.tier * 0.3;
      const jit = 0.05 * Math.sin(t * 6 + st.j * 30) * (0.3 + Math.abs(omega));
      _dir
        .set(
          _g.x + (_v.x * 0.6 - ca * omega * 0.5 + sa * flare + ca * jit) * k,
          Math.min(-0.25, _g.y),
          _g.z + (_v.z * 0.6 + sa * omega * 0.5 + ca * flare - sa * jit) * k,
        )
        .normalize();
      // języczek zwrócony płasko na zewnątrz (obrót wokół osi Y o kąt na obwodzie), potem odchylony
      _q.setFromUnitVectors(DOWN, _dir);
      _qi.setFromAxisAngle(DOWN, -st.a);
      _q.multiply(_qi);
      _s.set(1, st.len, 1);
      _m.compose(_top.set(st.r * sa, st.y, st.r * 0.85 * ca), _q, _s);
      tabIm.setMatrixAt(i, _m);
    });
    tabIm.instanceMatrix.needsUpdate = true;

    // perły
    localDown(torso, _g);
    const sx = clamp(_g.x + vx * 0.25 + (Q.leanSide - P.leanSide) * 0.6, -0.8, 0.8);
    const sz = clamp(Math.max(0, _g.z) * 1.4 + Math.max(0, vz * 0.15), 0, 1.2);
    const syy = Math.max(0, _g.z) * 0.5;
    const drop = 0.5 * T;
    pearlBase.forEach(({ k, v }, i) => {
      const w = Math.pow(k, 1.2) * drop; // przy zaczepie na szyi nie kołysze się wcale, najmocniej na dole łuku
      _m.makeTranslation(v.x + sx * w, v.y + syy * w * 0.6, v.z + sz * w);
      pearlIm.setMatrixAt(i, _m);
    });
    pearlIm.instanceMatrix.needsUpdate = true;

    feather.rotation.z = -0.3 + clamp((Q.tilt + Q.leanSide - P.tilt - P.leanSide) * 2 + (Q.hipX - P.hipX) * 8, -0.7, 0.7);
    feather.rotation.x = clamp((Q.nod + Q.lean - P.nod - P.lean) * 1.8 + vy * 0.1, -0.6, 0.6) + 0.05 * Math.sin(t * 9);
  }

  function dispose() {
    root.traverse((o) => o.geometry?.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    grad.dispose();
    root.removeFromParent();
  }

  return { root, head, d, apply, dispose };
}
