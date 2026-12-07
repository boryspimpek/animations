// Scena kabaretu z lat 20.: deski, aksamitna kurtyna, reflektor ze smugą w powietrzu, plama światła na kurtynie,
// rampa z żarówkami i mikrofon węglowy (pierścień na sprężynkach) na statywie. Wszystko w szarościach – stary film.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function planksTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  const rows = 14;
  const h = 1024 / rows;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 400;
    while (x < 1024) {
      const w = 260 + rnd() * 380;
      const v = 58 + rnd() * 26;
      g.fillStyle = `hsl(30, 6%, ${v * 0.5}%)`;
      g.fillRect(x, r * h, w, h);
      // słoje
      g.strokeStyle = `rgba(0,0,0,${0.08 + rnd() * 0.08})`;
      g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const y = r * h + 6 + rnd() * (h - 12);
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + w * 0.3, y + rnd() * 8 - 4, x + w * 0.7, y + rnd() * 8 - 4, x + w, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(x, r * h, 3, h);
      x += w;
    }
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(0, r * h, 1024, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.3);
  tex.anisotropy = 8;
  return tex;
}

const coneVS = /* glsl */ `
  uniform float uLen;
  varying float vY;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vY = -position.y / uLen;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const coneFS = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying float vY;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
    float a = uOpacity * f * smoothstep(0.0, 0.25, vY) * (1.0 - smoothstep(0.35, 0.95, vY));
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

/** płaskie cieniowanie (kreskówka) zamiast PBR – oryginalny materiał odłożony w userData.std (zwalnia disposeToon) */
export function toonify(THREE, root, gradientMap) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) return;
    const ud = o.userData;
    ud.std = o.material;
    ud.toon ??= new THREE.MeshToonMaterial({ color: o.material.color, map: o.material.map, side: o.material.side, gradientMap });
    o.material = ud.toon;
  });
}

/** zwalnia materiały odłożone przez toonify (nieobecne w scenie) */
export function disposeToon(root) {
  root.traverse((o) => {
    const { std, toon } = o.userData;
    if (std && o.material !== std) std.dispose();
    if (toon && o.material !== toon) toon.dispose();
  });
}

export function createMic(THREE, ringY) {
  const g = new THREE.Group();
  const chrome = new THREE.MeshStandardMaterial({ color: 0x9c9c9c, metalness: 1, roughness: 0.32 });
  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
  const add = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const R = 0.06;
  add(new THREE.CylinderGeometry(0.085, 0.1, 0.018, 32), black).position.y = 0.009;
  const poleH = ringY - R - 0.025;
  add(new THREE.CylinderGeometry(0.008, 0.009, poleH, 12), chrome).position.y = poleH / 2;
  // widełki pod pierścieniem
  const fork = add(new THREE.TorusGeometry(R + 0.014, 0.0045, 8, 28, Math.PI), chrome);
  fork.rotation.z = Math.PI;
  fork.position.y = ringY;
  const ring = add(new THREE.TorusGeometry(R, 0.008, 12, 48), chrome);
  ring.position.y = ringY;
  // kapsuła węglowa w środku
  const cap = add(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 28), chrome);
  cap.rotation.x = Math.PI / 2;
  cap.position.y = ringY;
  const face = add(new THREE.CircleGeometry(0.028, 28), black);
  face.position.set(0, ringY, 0.0155);
  // sprężynki
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const len = R - 0.034;
    const s = add(new THREE.CylinderGeometry(0.0022, 0.0022, len, 6), chrome);
    s.position.set(Math.cos(a) * (0.034 + len / 2), ringY + Math.sin(a) * (0.034 + len / 2), 0);
    s.rotation.z = a - Math.PI / 2;
  }
  return { group: g, dispose: () => (chrome.dispose(), black.dispose()) };
}

export function createStage(THREE, scene, renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const group = new THREE.Group();
  scene.add(group);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.12;

  // deski sceny (podest z krawędzią od strony widowni)
  const floorMat = new THREE.MeshStandardMaterial({ map: planksTexture(THREE), roughness: 0.55 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 4.6), floorMat);
  floor.position.set(0, -0.3, -0.5);
  floor.receiveShadow = true;
  group.add(floor);

  // kurtyna z fałdami
  const cg = new THREE.PlaneGeometry(10, 5, 260, 1);
  const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, 0.09 * Math.sin(x * 8.5) + 0.035 * Math.sin(x * 21 + 1) + 0.02 * Math.sin(x * 47));
  }
  cg.computeVertexNormals();
  const curtain = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x4a4444, roughness: 0.92 }));
  curtain.position.set(0, 2.5, -1.9);
  curtain.receiveShadow = true;
  group.add(curtain);
  // lambrekin u góry
  const vg = new THREE.PlaneGeometry(10, 0.7, 260, 6);
  const vp = vg.attributes.position;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const y = vp.getY(i);
    vp.setZ(i, 0.06 * Math.sin(x * 5));
    vp.setY(i, y - (y < 0 ? 0.12 * Math.abs(Math.sin(x * 1.6)) : 0)); // falbany
  }
  vg.computeVertexNormals();
  const valance = new THREE.Mesh(vg, curtain.material);
  valance.position.set(0, 2.35, -1.55);
  group.add(valance);

  // światła
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.12);
  group.add(hemi);

  const spot = new THREE.SpotLight(0xfff1dc, 42, 0, 0.3, 0.55, 2);
  spot.position.set(0.8, 4.4, 2.8);
  spot.target.position.set(0, 0.35, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.01;
  spot.shadow.radius = 4;
  group.add(spot, spot.target);

  // plama na kurtynie za postacią
  const wash = new THREE.SpotLight(0xffeedd, 25, 0, 0.17, 0.7, 2);
  wash.position.set(-0.3, 1.6, 3.5);
  wash.target.position.set(0, 1.25, -1.9);
  group.add(wash, wash.target);

  // kontra z tyłu – świetlisty kontur sylwetki
  const rim = new THREE.SpotLight(0xffffff, 12, 0, 0.35, 0.6, 2);
  rim.position.set(-0.6, 2.6, -1.5);
  rim.target.position.set(0, 0.6, 0);
  group.add(rim, rim.target);

  // rampa: światło z dołu, od widowni
  const foot = new THREE.SpotLight(0xffe2b8, 6, 0, 0.7, 0.9, 2);
  foot.position.set(0, 0.06, 1.75);
  foot.target.position.set(0, 0.9, 0);
  group.add(foot, foot.target);
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(3) });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.5 });
  for (let i = -6; i <= 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), bulbMat);
    b.position.set(i * 0.38, 0.03, 1.72);
    group.add(b);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.05, 16, 1, true), shadeMat);
    sh.position.set(i * 0.38, 0.025, 1.76);
    sh.rotation.x = 0.6;
    group.add(sh);
  }

  // smuga reflektora
  const from = spot.position.clone();
  const to = new THREE.Vector3(0, 0, 0);
  const dir = to.clone().sub(from);
  const L = dir.length() * 1.02;
  const coneGeo = new THREE.ConeGeometry(Math.tan(0.3) * L, L, 48, 1, true).translate(0, -L / 2, 0);
  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uLen: { value: L }, uOpacity: { value: 0.1 }, uColor: { value: new THREE.Color(0xfff1dc) } },
    vertexShader: coneVS,
    fragmentShader: coneFS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.copy(from);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  group.add(cone);

  return {
    group,
    spot,
    wash,
    rim,
    foot,
    cone,
    dispose() {
      env.dispose();
      scene.environment = null;
    },
  };
}
