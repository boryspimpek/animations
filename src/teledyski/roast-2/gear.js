// Stage gear of the Roast 2 club: PA stacks at the front corners (sub + pole + top cabinet, cones pump with the
// voice), two wedge monitors, cables taped down and dropping off the front edge, spike marks where the robot stops,
// a set list taped to the boards, the mic stand, the stool with a glass and a water bottle, and a lighting truss over
// the front rows with PAR cans (gels, faint haze beams); the two coloured wash lights of Roast hang in its outer cans.
// Everything from t (cones from vocal(t)).
import { rng, FONT } from './wspolne.js';
import { vocal } from './muzyka.js';

export const GEAR = {
  wash: 1.6, // coloured wash lights (outer PAR cans)
  beams: 0.35, // haze beams of the PAR cans
  beamsInside: 0.15, // a beam with the camera in it or right by it (0 = gone, 1 = as seen from outside)
  pump: 1, // how much the speaker cones move with the voice
};

const BEAM_VS = /* glsl */ `varying float vz; varying vec3 vN; varying vec3 vV;
void main(){ vz = position.z; vec4 mv = modelViewMatrix * vec4(position,1.0);
vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BEAM_FS = /* glsl */ `uniform vec3 col; uniform float k; varying float vz; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
float a = f * k * (1.0 - smoothstep(0.55, 1.0, vz)) * smoothstep(0.0, 0.08, vz);
gl_FragColor = vec4(col * a, 1.0); }`;

export function createGear(THREE, kit, { parent, marks = [], robotZ = 0.4, P = GEAR }) {
  const { mk, toon, canvasTex } = kit;
  const R = rng(23);
  const gear = new THREE.Group();
  parent.add(gear);
  const STAGE = 1; // boards height
  const FRONT = 3.2;
  const black = toon(0x1b1b21);
  const baffle = toon(0x0f0f13);
  const coneMat = toon(0x2c2c33);
  const capMat = toon(0x41414a);
  const metal = toon(0x3a3d4a);
  const cableMat = toon(0x101015);
  const tapeMat = toon(0x55565c);
  const cones = []; // { mesh, base, k, sub }

  /** Woofer: surround ring, cone and dust cap; faces +z of `parent`. */
  function woofer(par, x, y, z, r, sub) {
    mk(new THREE.TorusGeometry(r, r * 0.09, 8, 32), coneMat, par, [x, y, z + 0.01], 0);
    const cone = new THREE.Group();
    cone.position.set(x, y, z);
    par.add(cone);
    const c = mk(new THREE.ConeGeometry(r * 0.92, r * 0.35, 32, 1, true), coneMat, cone, [0, 0, -r * 0.17], 0);
    c.rotation.x = -Math.PI / 2;
    c.material.side = THREE.DoubleSide;
    mk(new THREE.SphereGeometry(r * 0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), capMat, cone, [0, 0, -r * 0.2], 0).rotation.x = Math.PI / 2;
    cones.push({ g: cone, base: z, k: r * 0.16, sub });
  }

  // ------------------------------------------------------------ PA stacks at the front corners
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4dd2ff).multiplyScalar(1.6) });
  for (const s of [-1, 1]) {
    const pa = new THREE.Group();
    pa.position.set(s * 7.75, STAGE, 2.3);
    pa.rotation.y = -s * 0.3;
    gear.add(pa);
    // sub
    mk(new THREE.BoxGeometry(0.95, 0.72, 0.8), black, pa, [0, 0.36, 0], 0.02);
    mk(new THREE.PlaneGeometry(0.85, 0.62), baffle, pa, [0, 0.36, 0.401], 0);
    woofer(pa, 0, 0.36, 0.41, 0.27, true);
    for (const cx of [-1, 1]) for (const cy of [0, 1]) mk(new THREE.BoxGeometry(0.07, 0.07, 0.07), metal, pa, [cx * 0.46, cy * 0.72, 0.38], 0);
    // pole and top cabinet, tilted slightly down at the house
    mk(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 8), metal, pa, [0, 0.72 + 0.6, 0], 0.008);
    const top = new THREE.Group();
    top.position.set(0, 0.72 + 1.2 + 0.47, 0);
    top.rotation.x = 0.1;
    pa.add(top);
    mk(new THREE.BoxGeometry(0.62, 0.94, 0.52), black, top, [0, 0, 0], 0.02);
    mk(new THREE.PlaneGeometry(0.54, 0.86), baffle, top, [0, 0, 0.261], 0);
    woofer(top, 0, -0.16, 0.27, 0.2, false);
    const horn = mk(new THREE.CylinderGeometry(0.2, 0.05, 0.1, 4, 1, true), coneMat, top, [0, 0.27, 0.22], 0);
    horn.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    horn.scale.set(1.25, 1, 0.55);
    horn.material.side = THREE.DoubleSide;
    mk(new THREE.SphereGeometry(0.012, 8, 6), led, top, [0.24, -0.4, 0.265], 0);
    mk(new THREE.BoxGeometry(0.16, 0.035, 0.01), toon(0xc9ccd6), top, [-0.17, -0.41, 0.265], 0);
  }

  // ------------------------------------------------------------ wedge monitors at the front edge, facing the performer
  const grilleTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#16161b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#060608';
    for (let y = 6; y < h; y += 12) for (let x = (y / 12) % 2 ? 12 : 6; x < w; x += 12) g.fillRect(x - 2.5, y - 2.5, 5, 5);
  });
  const wedgeShape = new THREE.Shape();
  [
    [0.26, 0],
    [0.26, 0.4],
    [0.12, 0.4],
    [-0.28, 0.1],
    [-0.28, 0],
  ].forEach(([x, y], i) => (i ? wedgeShape.lineTo(x, y) : wedgeShape.moveTo(x, y)));
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.64, bevelEnabled: false });
  wedgeGeo.rotateY(-Math.PI / 2); // shape x → world z (front = +z), extrusion → world -x
  wedgeGeo.translate(0.32, 0, 0);
  const slopeN = new THREE.Vector3(0, 0.8, -0.6);
  for (const x of [-2.7, 2.7]) {
    const w = new THREE.Group();
    w.position.set(x, STAGE, FRONT - 0.42);
    w.rotation.y = -x * 0.04;
    gear.add(w);
    mk(wedgeGeo, black, w, null, 0.015);
    const grille = mk(new THREE.PlaneGeometry(0.58, 0.46), toon(0xffffff, grilleTex), w, [0, 0.25 + slopeN.y * 0.004, -0.08 + slopeN.z * 0.004], 0);
    grille.rotation.x = Math.atan2(-0.8, -0.6);
  }

  // ------------------------------------------------------------ cables (taped down, over the front edge to the floor)
  const cable = (pts, r = 0.016) => {
    const m = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 12, r, 6), cableMat, gear, null, 0);
    m.castShadow = false;
    return m;
  };
  const yb = STAGE + 0.014;
  const MIC = [-4.6, -0.6];
  cable([
    [MIC[0], yb, MIC[1]],
    [-4.95, yb, 0.25],
    [-5.7, yb, 1.1],
    [-5.35, yb, 2.2],
    [-5.8, yb, 3.08],
    [-5.82, STAGE - 0.05, 3.27],
    [-5.86, 0.3, 3.3],
    [-6.0, 0.014, 3.62],
    [-6.7, 0.014, 4.15],
  ]);
  for (const s of [-1, 1]) {
    // wedge → front edge → floor
    cable([
      [s * 2.7, yb, FRONT - 0.42 + 0.2],
      [s * 3.2, yb, FRONT - 0.12],
      [s * 3.45, STAGE - 0.04, FRONT + 0.06],
      [s * 3.48, 0.35, FRONT + 0.09],
      [s * 3.7, 0.014, FRONT + 0.45],
      [s * 4.4, 0.014, FRONT + 0.9],
    ]);
    // PA → floor
    cable([
      [s * 7.55, yb, 2.75],
      [s * 7.2, yb, 3.06],
      [s * 7.12, STAGE - 0.04, FRONT + 0.05],
      [s * 7.1, 0.35, FRONT + 0.08],
      [s * 6.9, 0.014, FRONT + 0.5],
    ]);
  }
  // gaffer tape across the cables
  for (const [x, z, ry] of [
    [-5.57, 1.2, 0.7],
    [-5.42, 2.45, -0.2],
    [-3.22, 3.06, 0.5],
    [3.22, 3.06, -0.5],
  ]) {
    const t = mk(new THREE.BoxGeometry(0.075, 0.006, 0.22), tapeMat, gear, [x, STAGE + 0.02, z], 0);
    t.rotation.y = ry;
    t.castShadow = false;
  }

  // ------------------------------------------------------------ spike marks: where the robot stops (tape crosses)
  const spikeCols = [0xd9c27a, 0xcfcabb, 0xd9c27a, 0x7fbfc4];
  marks.forEach((x, i) => {
    const m = toon(spikeCols[i % spikeCols.length]);
    const a = (R() - 0.5) * 0.5;
    for (const r of [a + Math.PI / 4, a - Math.PI / 4]) {
      const t = mk(new THREE.BoxGeometry(0.18, 0.004, 0.032), m, gear, [x + (R() - 0.5) * 0.08, STAGE + 0.003, robotZ + 0.58 + (R() - 0.5) * 0.1], 0);
      t.rotation.y = r;
      t.castShadow = false;
    }
  });

  // ------------------------------------------------------------ set list taped down by the left wedge
  {
    const tex = canvasTex(210, 300, (g, w, h) => {
      g.fillStyle = '#f2eee2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d2330';
      g.font = `34px ${FONT.komiks}`;
      g.fillText('SET', 16, 42);
      g.strokeStyle = '#1d2330';
      g.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const y = 72 + i * 24;
        g.beginPath();
        g.moveTo(16, y);
        let x = 16;
        while (x < 60 + R() * 120) {
          x += 6 + R() * 10;
          g.lineTo(x, y + (R() - 0.5) * 7);
        }
        g.stroke();
        if (R() < 0.3) {
          g.strokeStyle = '#c0182b';
          g.beginPath();
          g.moveTo(10, y);
          g.lineTo(x + 8, y - 2);
          g.stroke();
          g.strokeStyle = '#1d2330';
        }
      }
    });
    const sheet = mk(new THREE.PlaneGeometry(0.21, 0.3), toon(0xffffff, tex), gear, [-1.5, STAGE + 0.004, FRONT - 0.42], 0);
    sheet.rotation.set(-Math.PI / 2, 0, 0.25);
    sheet.castShadow = false;
    for (const dz of [-0.15, 0.15]) {
      const t = mk(new THREE.BoxGeometry(0.12, 0.003, 0.035), toon(0xd8d2c0), gear, [-1.5 - dz * 0.25, STAGE + 0.006, FRONT - 0.42 + dz], 0);
      t.rotation.y = 0.25;
      t.castShadow = false;
    }
  }

  // ------------------------------------------------------------ mic stand (the robot holds the mic), stool, glass, bottle
  mk(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 24), metal, gear, [MIC[0], STAGE + 0.03, MIC[1]], 0);
  mk(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 8), metal, gear, [MIC[0], STAGE + 0.9, MIC[1]], 0);
  mk(new THREE.SphereGeometry(0.06, 12, 8), metal, gear, [MIC[0], STAGE + 1.76, MIC[1]], 0);
  mk(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI * 1.4), metal, gear, [MIC[0], STAGE + 1.86, MIC[1]], 0); // empty clip
  const stool = new THREE.Group();
  stool.position.set(4.4, STAGE, -0.6);
  gear.add(stool);
  mk(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), toon(0x222230), stool, [0, 1.3, 0], 0.02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    const l = mk(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), metal, stool, [Math.cos(a) * 0.25, 0.65, Math.sin(a) * 0.25], 0);
    l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
  }
  mk(new THREE.TorusGeometry(0.24, 0.015, 6, 24), metal, stool, [0, 0.45, 0], 0).rotation.x = Math.PI / 2;
  mk(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 16), toon(0x8fd6ff), stool, [0.1, 1.46, 0], 0.012);
  const bottle = new THREE.Group();
  bottle.position.set(4.95, STAGE, -0.15);
  gear.add(bottle);
  mk(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14), toon(0xbfe6ff), bottle, [0, 0.12, 0], 0.01);
  mk(new THREE.CylinderGeometry(0.056, 0.056, 0.07, 14), toon(0x2d7fd0), bottle, [0, 0.13, 0], 0);
  mk(new THREE.CylinderGeometry(0.022, 0.05, 0.06, 12), toon(0xbfe6ff), bottle, [0, 0.27, 0], 0);
  mk(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), toon(0x2d7fd0), bottle, [0, 0.31, 0], 0);

  // ------------------------------------------------------------ lighting truss over the front rows with PAR cans
  const TY = 8.9;
  const TZ = 5.2;
  const TW = 19;
  const S = 0.3; // truss square
  const truss = new THREE.Group();
  truss.position.set(0, TY, TZ);
  gear.add(truss);
  const alu = toon(0x9aa0aa);
  for (const [y, z] of [
    [S / 2, S / 2],
    [S / 2, -S / 2],
    [-S / 2, S / 2],
    [-S / 2, -S / 2],
  ]) {
    const c = mk(new THREE.CylinderGeometry(0.025, 0.025, TW, 8), alu, truss, [0, y, z], 0.008);
    c.rotation.z = Math.PI / 2;
  }
  {
    const segs = Math.floor(TW / S);
    const L = Math.hypot(S, S);
    const lace = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.011, 0.011, L, 5), alu, segs * 4);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const one = new THREE.Vector3(1, 1, 1);
    const pos = new THREE.Vector3();
    let k = 0;
    for (let i = 0; i < segs; i++) {
      const x = -TW / 2 + (i + 0.5) * S;
      const sgn = i % 2 ? 1 : -1;
      // four faces: front, back (vertical faces, diagonal in x–y) and top, bottom (diagonal in x–z)
      for (const [face, off] of [
        ['v', S / 2],
        ['v', -S / 2],
        ['h', S / 2],
        ['h', -S / 2],
      ]) {
        if (face === 'v') {
          e.set(0, 0, sgn * Math.PI / 4);
          pos.set(x, 0, off);
        } else {
          e.set(Math.PI / 2, 0, sgn * Math.PI / 4);
          pos.set(x, off, 0);
        }
        q.setFromEuler(e);
        lace.setMatrixAt(k++, m4.compose(pos, q, one));
      }
    }
    truss.add(lace);
  }
  // hanging from the ceiling
  for (const x of [-6.5, 6.5]) mk(new THREE.CylinderGeometry(0.012, 0.012, 12 - TY, 5), metal, truss, [x, (12 - TY) / 2 + S / 2, 0], 0);

  const beamGeo = new THREE.ConeGeometry(1, 1, 32, 1, true);
  beamGeo.translate(0, -0.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beams = [];
  const washes = [];
  const cans = [
    { x: -7, col: 0xff3d7f, aim: [2.5, 5, -4], wash: true },
    { x: -4.2, col: 0xffb347, aim: [-2.2, STAGE, 0.2] },
    { x: -1.4, col: 0xfff1d6, aim: [-0.8, STAGE, 0.6] },
    { x: 1.4, col: 0xfff1d6, aim: [0.8, STAGE, 0.6] },
    { x: 4.2, col: 0xffb347, aim: [2.2, STAGE, 0.2] },
    { x: 7, col: 0x3dd6ff, aim: [-2.8, 5, -4], wash: true },
  ];
  const v = new THREE.Vector3();
  for (const c of cans) {
    const at = new THREE.Vector3(c.x, TY - S / 2 - 0.3, TZ);
    const aim = new THREE.Vector3(...c.aim);
    v.copy(aim).sub(at);
    const yoke = new THREE.Group();
    yoke.position.copy(at);
    yoke.rotation.y = Math.atan2(v.x, v.z);
    gear.add(yoke);
    mk(new THREE.BoxGeometry(0.08, 0.1, 0.08), metal, yoke, [0, 0.27, 0], 0); // clamp
    mk(new THREE.BoxGeometry(0.34, 0.03, 0.05), black, yoke, [0, 0.2, 0], 0.008);
    for (const sx of [-1, 1]) mk(new THREE.BoxGeometry(0.03, 0.22, 0.05), black, yoke, [sx * 0.16, 0.1, 0], 0.008);
    const can = new THREE.Group();
    can.rotation.x = -Math.atan2(v.y, Math.hypot(v.x, v.z));
    yoke.add(can);
    const body = mk(new THREE.CylinderGeometry(0.13, 0.12, 0.36, 18), black, can, [0, 0, 0], 0.015);
    body.rotation.x = Math.PI / 2;
    mk(new THREE.TorusGeometry(0.13, 0.018, 6, 20), metal, can, [0, 0, 0.18], 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.115, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.col).multiplyScalar(2) }));
    lens.position.z = 0.181;
    can.add(lens);
    // haze beam
    const D = at.distanceTo(aim);
    const beam = new THREE.Mesh(
      beamGeo,
      new THREE.ShaderMaterial({
        uniforms: { col: { value: new THREE.Color(c.col) }, k: { value: 0 } },
        vertexShader: BEAM_VS,
        fragmentShader: BEAM_FS,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    beam.position.copy(at);
    beam.lookAt(aim);
    const BR = D * (c.wash ? 0.22 : 0.17);
    beam.scale.set(BR, BR, D);
    gear.add(beam);
    beams.push({ beam, k: c.wash ? 0.05 : 0.035, fade: 1, apex: at.clone(), axis: v.clone().normalize(), tan: BR / D, len: D });
    if (c.wash) {
      const s = new THREE.SpotLight(c.col, P.wash, 0, 0.22, 0.7, 0);
      s.position.copy(at);
      s.target.position.copy(aim);
      gear.add(s, s.target);
      washes.push(s);
    }
  }

  // the sub follows a slower envelope of the voice (average of the last 0.12 s)
  const slow = (t) => (vocal(t) + vocal(t - 0.04) + vocal(t - 0.08) + vocal(t - 0.12)) / 4;
  const camL = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const smooth = (x) => {
    const c = Math.min(1, Math.max(0, x));
    return c * c * (3 - 2 * c);
  };
  return {
    gear,
    /** after the director has placed the camera: a beam the camera stands in (or right by) fades – seen from inside it
     *  was a flat grey wall over the house; beams seen from the side stay */
    fade(camera) {
      gear.updateWorldMatrix(true, false);
      gear.worldToLocal(camL.copy(camera.position));
      // looking out at the house (+z): beams running between the camera and the seats veil the whole frame even from
      // just beside them, so there they fade with distance too (up to ~4 beam radii); shots towards the stage keep them
      camera.getWorldDirection(camDir);
      const face = smooth((camDir.z - 0.1) / 0.4);
      for (const b of beams) {
        camL.sub(b.apex);
        const along = camL.dot(b.axis);
        let x = 1;
        if (along > 0) {
          const r = Math.sqrt(Math.max(0, camL.lengthSq() - along * along));
          x = smooth((r / (along * b.tan) - 0.9) / 0.8);
        }
        if (face > 0) {
          const a = Math.min(b.len, Math.max(0.3, along));
          const d = Math.sqrt(Math.max(0, camL.lengthSq() - 2 * a * along + a * a)); // to the nearest point of the axis
          const near = smooth((d / (a * b.tan) - 1.2) / 3);
          x = Math.min(x, 1 - face * (1 - near));
        }
        const k = P.beamsInside + (1 - P.beamsInside) * x;
        camL.add(b.apex);
        b.fade = k;
        b.beam.material.uniforms.k.value = b.k * P.beams * 2 * k;
      }
    },
    update(t) {
      const vNow = vocal(t);
      const vSlow = slow(t);
      for (const c of cones) {
        const a = (c.sub ? vSlow * 1.2 : vNow) * P.pump;
        // in and out a few times per second while the voice is loud (from t, no state)
        c.g.position.z = c.base + c.k * a * Math.sin(t * (c.sub ? 31 : 53));
      }
      for (const b of beams) b.beam.material.uniforms.k.value = b.k * P.beams * 2 * b.fade;
      for (const s of washes) s.intensity = P.wash;
    },
  };
}
