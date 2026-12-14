// Marble Run – the picture: the course from track.js (wooden channels, the vortex funnel, brass pins, gate, stops,
// posts), a table to stand on, studio light with soft shadows and glass marbles placed from the baked recording.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCourse, runVisual, funnelSurface, lathe, funnelShape, gateLift, sampleAt, runPoint, BALL_R, MARBLES } from './track.js';
import { N, createPlayback } from './playback.js';

export const LOOK = {
  wood: 0xe2c08d,
  funnel: 0x1f8f9a,
  pins: 0xd6a548,
  gate: 0xc8312b,
  table: 0x6b4a33,
  background: 0x2b2623,
  sun: 3.2,
  env: 0.55,
  marbleGloss: 0.06,
};

// ---------------------------------------------------------------- canvas textures
function woodTexture(THREE, { planks = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, c.width, c.height);
  let seed = planks ? 99 : 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // broad soft bands (growth rings seen from the side), then fine straight grain lines along u
  for (let i = 0; i < 26; i++) {
    const y = rnd() * c.height;
    const h = 6 + rnd() * 30;
    const grd = g.createLinearGradient(0, y - h, 0, y + h);
    const a = 0.05 + rnd() * 0.12;
    grd.addColorStop(0, 'rgba(120,90,60,0)');
    grd.addColorStop(0.5, `rgba(120,90,60,${a})`);
    grd.addColorStop(1, 'rgba(120,90,60,0)');
    g.fillStyle = grd;
    g.fillRect(0, y - h, c.width, 2 * h);
  }
  for (let i = 0; i < 420; i++) {
    const y0 = rnd() * c.height;
    const amp = 0.4 + rnd() * 1.6;
    const fr = 0.5 + rnd() * 2;
    const ph = rnd() * 6.28;
    g.strokeStyle = `rgba(110,80,50,${0.05 + rnd() * 0.16})`;
    g.lineWidth = 0.5 + rnd() * 1.4;
    g.beginPath();
    const x0 = rnd() * c.width * 0.3;
    const x1 = x0 + c.width * (0.4 + rnd() * 0.9);
    for (let x = x0; x <= x1; x += 16) {
      const y = y0 + Math.sin((x / c.width) * fr * 6.28 + ph) * amp;
      if (x > x0) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  }
  // a few small knots/pores
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(90,60,40,${0.1 + rnd() * 0.2})`;
    g.fillRect(rnd() * c.width, rnd() * c.height, 2 + rnd() * 6, 1);
  }
  if (planks) {
    // plank seams across v and staggered butt joints
    const n = planks;
    for (let k = 0; k < n; k++) {
      const y = (k / n) * c.height;
      g.fillStyle = 'rgba(30,18,10,0.55)';
      g.fillRect(0, y, c.width, 2);
      const x = rnd() * c.width;
      g.fillRect(x, y, 2, c.height / n);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** swirl marble: base colour with white and dark ribbons twisting round the ball (shows the rolling) */
function marbleTexture(THREE, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const base = new THREE.Color(color);
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, c.width, c.height);
  const ribbon = (col, width, phase, alpha) => {
    g.strokeStyle = col;
    g.globalAlpha = alpha;
    g.lineWidth = width;
    g.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      for (let x = 0; x <= c.width; x += 4) {
        const y = c.height / 2 + Math.sin((x / c.width) * Math.PI * 4 + phase) * c.height * 0.3 + k * c.width;
        if (x) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
  };
  ribbon('#ffffff', 26, 0, 0.85);
  ribbon('#ffffff', 8, 1.3, 0.9);
  ribbon(`#${base.clone().multiplyScalar(0.35).getHexString()}`, 18, 2.6, 0.6);
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function checkerTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) {
    g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4';
    g.fillRect(x * 32, y * 32, 32, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

// ---------------------------------------------------------------- scene
export function createMarbleScene(THREE, { scene, renderer, camera, settings }) {
  const P = { ...LOOK };
  const group = new THREE.Group();
  scene.add(group);
  const course = buildCourse();

  // light and environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const prevEnv = scene.environment;
  const prevBg = scene.background;
  scene.environment = envTex;
  scene.background = new THREE.Color(P.background);
  const prevShadow = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x3a2c22, 0.6);
  const sun = new THREE.DirectionalLight(0xfff1dd, P.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.002;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -0.9;
  sc.right = sc.top = 0.9;
  sc.near = 0.1;
  sc.far = 8;
  const SUN_DIR = new THREE.Vector3(-0.55, 1, 0.35).normalize();
  group.add(hemi, sun, sun.target);

  // materials
  const wood = woodTexture(THREE);
  const woodMat = new THREE.MeshStandardMaterial({ color: P.wood, map: wood, roughness: 0.55, metalness: 0 });
  const funnelMat = new THREE.MeshPhysicalMaterial({ color: P.funnel, roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  const pinMat = new THREE.MeshStandardMaterial({ color: P.pins, roughness: 0.28, metalness: 1 });
  const gateMat = new THREE.MeshStandardMaterial({ color: P.gate, roughness: 0.45 });
  const tableMat = new THREE.MeshStandardMaterial({ color: P.table, map: wood, roughness: 0.7 });
  wood.repeat.set(1, 1);

  const shadowy = (m) => ((m.castShadow = true), (m.receiveShadow = true), m);
  const geomFrom = ({ positions, uvs, indices }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeVertexNormals();
    return g;
  };

  // channels
  for (const run of Object.values(course.runs)) group.add(shadowy(new THREE.Mesh(geomFrom(runVisual(run)), woodMat)));

  // funnel: inner surface (both sides drawn), a rounded rim and a shell under it
  const F = course.funnel;
  const fy = funnelShape(F);
  group.add(shadowy(new THREE.Mesh(geomFrom(funnelSurface(F, { segments: 160, rings: 60 })), funnelMat)));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(F.R + 0.003, 0.004, 12, 160), funnelMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(F.center[0], F.center[1] + F.wall, F.center[2]);
  group.add(shadowy(rim));
  // the tube under the funnel: a slightly wider outer sleeve so it reads as solid
  const tubeBottom = fy(F.rh) - F.tube;
  const sleeve = lathe(F.center, [{ r: F.rh + 0.004, y: fy(F.rh) + 0.01 }, { r: F.rh + 0.004, y: tubeBottom }], 48, { outward: true });
  group.add(shadowy(new THREE.Mesh(geomFrom(sleeve), funnelMat)));

  // pins (brass) with a domed head
  const pinGeo = new THREE.CylinderGeometry(1, 1, 2, 20);
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, course.pins.length);
  const headGeo = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const heads = new THREE.InstancedMesh(headGeo, pinMat, course.pins.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sv = new THREE.Vector3();
  course.pins.forEach((p, i) => {
    q.set(...p.quat);
    m4.compose(v.set(...p.pos), q, sv.set(p.r, p.hh, p.r));
    pins.setMatrixAt(i, m4);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    m4.compose(v.set(...p.pos).addScaledVector(up, p.hh), q, sv.set(p.r * 1.5, p.r * 1.2, p.r * 1.5));
    heads.setMatrixAt(i, m4);
  });
  group.add(shadowy(pins), shadowy(heads));

  // boxes: caps and stop in wood, the gate painted red
  let gateMesh = null;
  let gateBox = null;
  for (const b of course.boxes) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.half[0] * 2, b.half[1] * 2, b.half[2] * 2), b.id === 'gate' ? gateMat : woodMat);
    m.position.set(...b.pos);
    m.quaternion.set(...b.quat);
    group.add(shadowy(m));
    if (b.id === 'gate') {
      gateMesh = m;
      gateBox = b;
    }
  }

  // finish line: checkered strip across run B
  const fq = sampleAt(course.runs.B, course.finish.s);
  const finish = new THREE.Mesh(new THREE.PlaneGeometry(0.016, fq.w), new THREE.MeshStandardMaterial({ map: checkerTexture(THREE), roughness: 0.6 }));
  finish.position.set(...runPoint(course.runs.B, course.finish.s, 0, 0.0006));
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(...fq.f), new THREE.Vector3(...fq.right).negate(), new THREE.Vector3(...fq.up));
  finish.quaternion.setFromRotationMatrix(basis);
  finish.receiveShadow = true;
  group.add(finish);

  // posts under the channels and the funnel (skipped where they would pierce a lower channel)
  const allRuns = Object.values(course.runs);
  const postGeo = new THREE.BoxGeometry(0.018, 1, 0.018);
  const posts = [];
  const clear = (x, z, yTop) =>
    allRuns.every((run) => run.every((s) => s.c[1] > yTop - 0.02 || Math.hypot(s.c[0] - x, s.c[2] - z) > s.w / 2 + 0.03)) &&
    (yTop < F.center[1] - 0.02 || Math.hypot(x - F.center[0], z - F.center[2]) > F.R + 0.03);
  for (const run of allRuns) {
    const L = run.at(-1).s;
    const n = Math.max(2, Math.round(L / 0.45));
    for (let i = 0; i <= n; i++) {
      const s = sampleAt(run, (L * i) / n);
      const top = s.c[1] - 0.01;
      if (!clear(s.c[0], s.c[2], top)) continue;
      posts.push([s.c[0], top, s.c[2]]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = F.center[0] + Math.cos(a) * (F.R + 0.012);
    const z = F.center[2] + Math.sin(a) * (F.R + 0.012);
    if (clear(x, z, F.center[1])) posts.push([x, F.center[1] + F.wall * 0.5, z]);
  }
  const postMesh = new THREE.InstancedMesh(postGeo, woodMat, posts.length);
  posts.forEach(([x, top, z], i) => {
    const h = top - course.floorY;
    m4.compose(v.set(x, course.floorY + h / 2, z), q.identity(), sv.set(1, h, 1));
    postMesh.setMatrixAt(i, m4);
  });
  group.add(shadowy(postMesh));

  // table
  const table = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), tableMat);
  table.rotation.x = -Math.PI / 2;
  table.position.set(F.center[0], course.floorY, F.center[2]);
  table.receiveShadow = true;
  tableMat.map = woodTexture(THREE, { planks: 6 });
  tableMat.map.repeat.set(4, 16);
  tableMat.map.rotation = Math.PI / 2;
  group.add(table);

  // marbles
  const play = createPlayback(THREE);
  const ballGeo = new THREE.SphereGeometry(BALL_R, 48, 32);
  const marbles = MARBLES.slice(0, N).map((m) => {
    const mat = new THREE.MeshPhysicalMaterial({ map: marbleTexture(THREE, m.color), roughness: P.marbleGloss, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, specularIntensity: 1 });
    const mesh = shadowy(new THREE.Mesh(ballGeo, mat));
    group.add(mesh);
    return mesh;
  });

  // ⚙
  const recolor = () => {
    woodMat.color.set(P.wood);
    tableMat.color.set(P.table);
    funnelMat.color.set(P.funnel);
    pinMat.color.set(P.pins);
    gateMat.color.set(P.gate);
    scene.background.set(P.background);
    sun.intensity = P.sun;
    scene.environmentIntensity = P.env;
    marbles.forEach((m) => (m.material.roughness = P.marbleGloss));
  };
  settings.folder('look', 'Look', P, {
    wood: { label: 'wood', kolor: true },
    funnel: { label: 'funnel', kolor: true },
    pins: { label: 'pins', kolor: true },
    gate: { label: 'gate', kolor: true },
    table: { label: 'table', kolor: true },
    background: { label: 'background', kolor: true },
    sun: { label: 'sun', min: 0, max: 8, step: 0.1 },
    env: { label: 'reflections', min: 0, max: 2, step: 0.05 },
    marbleGloss: { label: 'marble roughness', min: 0, max: 0.5, step: 0.01 },
  });
  recolor();

  const look = new THREE.Vector3();
  return {
    course,
    /** where the camera looks at (for the shadow box) */
    update(t, target) {
      recolor();
      marbles.forEach((m, i) => play.at(i, t, m.position, m.quaternion));
      if (gateMesh) {
        const l = gateLift(t);
        gateMesh.position.set(...gateBox.pos).addScaledVector(new THREE.Vector3(...gateBox.frame.up), l);
      }
      // the sun's shadow box follows the point the camera looks at (crisp shadows where it matters)
      look.copy(target ?? marbles[0].position);
      sun.target.position.copy(look);
      sun.position.copy(look).addScaledVector(SUN_DIR, 3);
    },
    render: () => renderer.render(scene, camera),
    dispose() {
      scene.remove(group);
      scene.environment = prevEnv;
      scene.background = prevBg;
      renderer.shadowMap.enabled = prevShadow;
      envTex.dispose();
      pmrem.dispose();
    },
  };
}
