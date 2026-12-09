// Wspólne dla klubu (Fix That): płaskie cieniowanie (toonify) i mikrofon węglowy (pierścień na sprężynkach) na statywie.
import { PALETA } from './paleta.js';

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
  const kol = PALETA.mikrofon; // kolory ról (paleta.js, ⚙ → Kolory)
  const chrome = new THREE.MeshStandardMaterial({ color: kol.chrome, metalness: 1, roughness: 0.32 });
  const black = new THREE.MeshStandardMaterial({ color: kol.black, roughness: 0.4 });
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
