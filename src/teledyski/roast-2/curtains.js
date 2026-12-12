// Curtains of the Roast 2 club: red velvet legs on both sides of the stage, tied back with a gold rope and a tassel
// (gathered at the tie, bellied out towards the house, the hem pooling on the boards), deep irregular folds darkened
// in the valleys (vertex colours = cheap velvet), and a swagged valance across the top with a gold trim and fringe.
// Same place as the plain Roast curtains (outer edge just past x = ±9.3, z ≈ -3.3), so the stage keeps its frame.
import { rng } from './wspolne.js';

export const CURTAINS = {
  color: 0xb3162b,
  gold: 0xd9a93f,
  tie: 3.3, // tie-back height [m]
};

export function createCurtains(THREE, kit, { parent, P = CURTAINS }) {
  const { mk, toon } = kit;
  const R = rng(5);
  const group = new THREE.Group();
  parent.add(group);
  const velvet = new THREE.MeshToonMaterial({ color: P.color, gradientMap: kit.grad, vertexColors: true, side: THREE.DoubleSide });
  const gold = toon(P.gold);
  const goldDark = toon(new THREE.Color(P.gold).multiplyScalar(0.62));
  const sm = (x) => x * x * (3 - 2 * x);

  // ------------------------------------------------------------ legs, tied back
  const OUTER = 9.45; // outer edge |x|
  const W = 3.7; // full width of one leg
  const TOP = 10.85;
  const BOTTOM = 1.0; // stage boards
  const Z = -3.3;
  const H = TOP - BOTTOM;
  const tie = (P.tie - BOTTOM) / H;
  const widthAt = (v) => (v >= tie ? 0.28 + 0.72 * Math.pow(sm((v - tie) / (1 - tie)), 0.8) : 0.28 + 0.24 * sm((tie - v) / tie));
  const tassels = [];
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1, 1, 110, 80);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    // irregular folds: a few phases and widths per leg, so the two sides differ
    const ph = [R() * 6.28, R() * 6.28, R() * 6.28];
    const folds = 7 + R() * 1.5;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5; // 0 = outer edge, 1 = inner edge
      const v = p.getY(i) + 0.5; // 0 = hem
      const wv = widthAt(v);
      const gather = 1 - wv;
      const a = u * folds * Math.PI * 2;
      // sharper ridges and wide valleys + a slow second wave
      const pleat = Math.sin(a + ph[0]) * 0.75 + Math.sin(2 * a + ph[1] + v * 2.2) * 0.3 + Math.sin(0.5 * a + ph[2]) * 0.25;
      const amp = 0.07 + 0.17 * gather;
      let z = amp * pleat + 0.22 * gather * Math.sin(Math.PI * Math.min(1, u * 1.1)); // belly out where gathered
      let y = BOTTOM + v * H;
      // hem pooling: the last 6 % lies forward on the boards
      if (v < 0.06) {
        const k = 1 - v / 0.06;
        z += 0.32 * k * k;
        y = BOTTOM + 0.02 + (y - BOTTOM) * (1 - 0.7 * k);
      }
      p.setXYZ(i, s * (OUTER - u * W * wv), y, z);
      // velvet: valleys dark, ridges light, a little darker where gathered and up in the flies
      const n = Math.max(0, Math.min(1, (pleat + 1.3) / 2.6));
      const shade = (0.5 + 0.55 * n) * (1 - 0.18 * gather) * (0.82 + 0.18 * (1 - Math.max(0, v - 0.7) / 0.3));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = shade;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const leg = mk(geo, velvet, group, [0, 0, Z], 0);
    leg.castShadow = false;

    // gold rope round the gathered part, tassel hanging on the stage side
    const tieW = W * widthAt(tie);
    const cx = s * (OUTER - tieW / 2);
    const rope = mk(new THREE.TorusGeometry(tieW / 2 + 0.05, 0.035, 8, 36), gold, group, [cx, P.tie, Z + 0.2], 0.01);
    rope.rotation.x = Math.PI / 2;
    rope.scale.set(1, 0.5, 1);
    // the rope runs to a cleat on the wall behind
    mk(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), gold, group, [s * OUTER + s * 0.05, P.tie, Z - 0.3], 0).rotation.x = Math.PI / 2;
    const tassel = new THREE.Group();
    tassel.position.set(s * (OUTER - tieW - 0.02), P.tie - 0.02, Z + 0.32);
    group.add(tassel);
    mk(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6).translate(0, -0.13, 0), gold, tassel, null, 0);
    mk(new THREE.SphereGeometry(0.06, 14, 10), gold, tassel, [0, -0.29, 0], 0.012);
    mk(new THREE.CylinderGeometry(0.035, 0.1, 0.26, 16, 1, true), goldDark, tassel, [0, -0.46, 0], 0.012).material.side = THREE.DoubleSide;
    tassels.push(tassel);
  }

  // ------------------------------------------------------------ valance with swags, gold trim, fringe
  {
    const VW = 2 * OUTER + 0.4;
    const VH = 1.45;
    const swags = 5;
    const sw = (x) => Math.abs(Math.sin(((x + VW / 2) / VW) * swags * Math.PI));
    const hem = (x) => -VH / 2 - 0.3 * sw(x);
    const geo = new THREE.PlaneGeometry(VW, VH, 240, 14);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const v = (p.getY(i) + VH / 2) / VH; // 1 = top
      const ny = VH / 2 - (1 - v) * (VH / 2 - hem(x));
      const f = Math.sin(x * 9 + Math.sin(x * 1.7) * 2);
      const z = 0.06 * f * (1 - v) + 0.14 * sw(x) * (1 - v) * (1 - v);
      p.setXYZ(i, x, ny, z);
      const shade = (0.62 + 0.38 * (f * 0.5 + 0.5) * (1 - v * 0.4)) * (0.75 + 0.25 * sw(x));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = shade;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const yc = TOP + 0.1 - VH / 2;
    const zc = Z + 0.3;
    const val = mk(geo, velvet, group, [0, yc, zc], 0);
    val.castShadow = false;
    // pelmet board on top
    mk(new THREE.BoxGeometry(VW + 0.1, 0.16, 0.22), goldDark, group, [0, TOP + 0.1 + 0.06, zc - 0.02], 0.015);
    const edge = (x) => new THREE.Vector3(x, hem(x) + yc, zc + 0.14 * sw(x) + 0.02);
    const pts = [];
    for (let i = 0; i <= 200; i++) pts.push(edge(-VW / 2 + (i / 200) * VW));
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.03, 6), gold, group, null, 0);
    const n = 300;
    const fringe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.16, 0.008).translate(0, -0.08, 0), gold, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const e = edge(-VW / 2 + ((i + 0.5) / n) * VW);
      m4.makeTranslation(e.x, e.y - 0.02, e.z);
      fringe.setMatrixAt(i, m4);
    }
    fringe.castShadow = true;
    group.add(fringe);
  }

  return {
    group,
    update(t) {
      tassels.forEach((ts, i) => (ts.rotation.z = 0.05 * Math.sin(t * 1.1 + i * 2.3)));
    },
  };
}
