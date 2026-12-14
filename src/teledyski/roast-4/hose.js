// Rubber-hose limb (copied from Fix That, diwa-rurki.js makeHose): a tube along a quadratic curve p0 → mid → p2
// (the curve passes through mid halfway), radius r(u), recomputed every frame, no twisting.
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
  const update = (p0, mid, p2, r) => {
    C.copy(mid).multiplyScalar(2).sub(tmp.copy(p0).add(p2).multiplyScalar(0.5));
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const v = 1 - u;
      P.set(0, 0, 0).addScaledVector(p0, v * v).addScaledVector(C, 2 * u * v).addScaledVector(p2, u * u);
      T.copy(C).sub(p0).multiplyScalar(2 * v).addScaledVector(tmp.copy(p2).sub(C), 2 * u);
      if (T.lengthSq() < 1e-10) T.set(0, -1, 0);
      T.normalize();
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
