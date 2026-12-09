// Scena startowa teledysku „__TYTUL__” (szablon z scripts/nowy.mjs) – do podmiany na prawdziwy świat.
// Pokazuje, że wszystko gra: kostka skacze na każdy beat, słupki zapalają się po kolei, od momentu „śpiew”
// (pierwsze słowo; pas „⏱ momenty” na osi czasu) w kolorze akcentu. Stan liczony z t (skok w czasie działa).
import { beat } from '../muzyka.js';
import { momentValues } from '../../../core/sceny.js';

/** momenty sceny: domyślne sekundy od początku utworu (przesuwane na osi czasu) */
export const MOMENTY = {
  spiew: { t: __PIERWSZE__, label: 'śpiew' }, // pierwsze słowo
};

export function createStart(THREE, { scene, renderer, camera, settings, momenty = {} }) {
  const M = momentValues(MOMENTY, momenty);
  const group = new THREE.Group();
  scene.add(group);
  const P = { akcent: 0xffb347, skok: 0.6 };
  settings.folder('start', 'Scena startowa', P, {
    akcent: { label: 'kolor akcentu', kolor: true },
    skok: { label: 'skok kostki [m]', min: 0, max: 2, step: 0.05 },
  });

  group.add(new THREE.HemisphereLight(0xdde6ff, 0x303028, 2.5));
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.position.set(4, 8, 5);
  group.add(sun, new THREE.GridHelper(20, 20, 0x444450, 0x2a2a30));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 64), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  group.add(floor);

  const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 }));
  group.add(cube);
  const N = 8;
  const off = new THREE.Color(0x4a4a56);
  const pillars = Array.from({ length: N }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 0.5), new THREE.MeshStandardMaterial({ color: 0x303038, emissive: 0x000000 }));
    const a = (i / N) * Math.PI * 2;
    m.position.set(Math.sin(a) * 4, 1, Math.cos(a) * 4);
    group.add(m);
    return m;
  });

  const lit = new THREE.Color();
  return {
    update(t) {
      const b = beat(t);
      // kostka: skok co beat (ląduje na beacie), zgniecenie przy lądowaniu
      const h = 4 * b.frac * (1 - b.frac);
      cube.position.y = 0.5 + P.skok * h;
      const sq = 1 - 0.25 * Math.exp(-b.frac * 12) * (b.bp >= 0 ? 1 : 0);
      cube.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      cube.rotation.y = b.bp * 0.25;
      // słupki: zapala się ten z numerem beatu, gaśnie do następnego
      lit.set(t >= M.spiew ? P.akcent : 0xffffff);
      pillars.forEach((m, i) => {
        const k = b.bp >= 0 && ((b.bi % N) + N) % N === i ? Math.exp(-b.frac * 3) : 0;
        m.material.emissive.copy(lit).multiplyScalar(1.5 * k);
        m.material.color.copy(off);
      });
    },
    render: () => renderer.render(scene, camera),
    dispose() {
      scene.remove(group);
    },
  };
}
