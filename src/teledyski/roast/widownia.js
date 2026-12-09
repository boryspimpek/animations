// Widownia: 7 rzędów na schodkach, czerwone fotele, ludzie z kapsuły i kuli (InstancedMesh) z konturem.
// Ruch z mocy widowni (crowd.power – ścieżka „😂 widownia”): podskakują, odchylają się i drgają, każdy
// w swoim rytmie; przy ryku część sali wstaje (z opóźnieniem i płynnie).
import { rng, clamp } from './wspolne.js';
import { WIDOWNIA } from './publicznosc.js';

export function createAudience(THREE, kit, { parent, crowd }) {
  const { mk, toon, olMat } = kit;
  const R = rng(7);
  const people = [];
  const seats = [];
  for (let r = 0; r < 7; r++) {
    const z = 5.3 + r * 1.35,
      y0 = r * 0.32,
      n = 17 + (r % 2);
    if (y0 > 0) mk(new THREE.BoxGeometry(24, y0, 1.35), toon(0x120c14), parent, [0, y0 / 2, z], 0);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.95;
      seats.push([x, y0, z]);
      if (R() < 0.12) continue;
      people.push({
        x: x + (R() - 0.5) * 0.1,
        y0,
        z,
        s: 0.85 + R() * 0.3,
        ph: R() * 6.28,
        f: 7 + R() * 5,
        amp: 0.4 + R() * 0.9,
        lean: (R() - 0.5) * 0.16,
        late: R() * 0.25, // spóźnienie reakcji [s]
        wstaje: R() < 0.35, // przy ryku wstaje
        fala: 0.9 + R() * 1.4, // [rad/s] śmiech przychodzi falami
      });
    }
  }
  mk(new THREE.PlaneGeometry(40, 30), toon(0x0d0910), parent, [0, 0.001, 17], 0).rotation.x = -Math.PI / 2;

  const M4 = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    S3 = new THREE.Vector3(),
    P = new THREE.Vector3(),
    H = new THREE.Vector3();
  const seatMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.82, 0.95, 0.12), toon(0x4a1220), seats.length);
  seats.forEach(([x, y, z], k) => {
    M4.makeTranslation(x, y + 0.75, z + 0.38);
    seatMesh.setMatrixAt(k, M4);
  });
  parent.add(seatMesh);

  const palette = [0x5b6c8f, 0x8f5b6c, 0x6c8f5b, 0x7a6a9a, 0x9a8a6a, 0x4f7f8f, 0x8a4f4f];
  const skins = [0xe0b090, 0xc08a68, 0x8a5a3c, 0xf0c8a8];
  const hair = [0x2a1c14, 0x4a3020, 0x8a7050, 0x15110f];
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.27, 0.45, 4, 12), toon(0xffffff), people.length);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 16, 12), toon(0xffffff), people.length);
  const c = new THREE.Color();
  people.forEach((o, k) => {
    bodies.setColorAt(k, c.set(palette[k % palette.length]));
    heads.setColorAt(k, c.set(R() < 0.55 ? hair[k % 4] : skins[k % 4]));
  });
  for (const im of [bodies, heads]) {
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    parent.add(im);
    const o = new THREE.InstancedMesh(im.geometry, olMat(0.03), people.length);
    o.instanceMatrix = im.instanceMatrix;
    o.frustumCulled = false;
    parent.add(o);
  }

  return {
    people,
    /** pozycja nad głową widza k (do „HA!”) */
    headTop(k, out) {
      const o = people[k];
      return out.set(o.x, o.y0 + 2.1, o.z);
    },
    update(t) {
      people.forEach((o, k) => {
        const pw = crowd.power(t - o.late);
        // każdy śmieje się falami we własnym rytmie (nie równo jak maszyna)
        const L = Math.min(2, pw) * (0.7 + 0.3 * Math.sin(t * o.fala + o.ph * 3));
        // wstawanie: płynnie, gdy moc rośnie od śmiechu do ryku
        const up = o.wstaje ? clamp((pw - WIDOWNIA.smiech) / Math.max(0.05, WIDOWNIA.ryk - WIDOWNIA.smiech), 0, 1) : 0;
        // drgawki: szybkie trzęsienie przy mocnym śmiechu
        const shake = Math.max(0, L - 0.6) * 0.05;
        const bob = L * o.amp * Math.abs(Math.sin(t * o.f + o.ph)) * 0.12 + Math.sin(t * 0.7 + o.ph) * 0.01;
        const back = L * o.amp * 0.22 * (0.6 + 0.4 * Math.sin(t * o.f * 0.5 + o.ph));
        P.set(o.x + Math.sin(t * 31 + o.ph * 7) * shake * 0.6, o.y0 + 0.95 + bob + up * 0.45 * o.s, o.z);
        E.set(back * 0.6, 0, o.lean + Math.sin(t * 27 + o.ph) * shake);
        Q.setFromEuler(E);
        S3.set(o.s * 1.15, o.s, o.s * 0.9);
        M4.compose(P, Q, S3);
        bodies.setMatrixAt(k, M4);
        H.set(0, 0.6 * o.s, 0).applyQuaternion(Q).add(P);
        E.set(back * 1.4 - 0.05, Math.sin(t * 0.3 + o.ph) * 0.2, o.lean * 1.5 + Math.sin(t * 23 + o.ph * 5) * shake * 2);
        Q.setFromEuler(E);
        S3.setScalar(o.s);
        M4.compose(H, Q, S3);
        heads.setMatrixAt(k, M4);
      });
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
    },
  };
}
