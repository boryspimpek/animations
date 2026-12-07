// Numeracja sceny do rozmów o miejscach: płyty chodnika (1, 2, 3… od startu bohatera), budynki z pierwszego
// rzędu (B1, B2… od startu) i latarnie (L1, L2… w siatce co 4 płyty). Włączana w GUI, nie jest częścią klipu.

export const SLAB = 1.5; // szerokość płyty chodnika [m]
/** środek płyty o numerze n (płyta 1 zaczyna się na x = 0, gdzie startuje bohater) */
export const slabX = (n) => (n - 1) * SLAB + SLAB / 2;
/** pozycja latarni Ln (siatka miejskich latarni: co 6 m od x = 3) */
export const lampX = (n) => 3 + 6 * (n - 1);

export function createNumbering(THREE, { buildings, lampXs, x1 = 90 }) {
  const group = new THREE.Group();
  const mats = [];
  const sprite = (text, { color = '#ffd166', bg = 'rgba(11,26,51,0.85)', h = 0.42 } = {}) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(6, 14, 244, 100, 30);
    g.fill();
    g.stroke();
    g.fillStyle = color;
    g.font = 'bold 72px "Courier New", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false, fog: false });
    mats.push(m);
    const s = new THREE.Sprite(m);
    s.scale.set(h * 2, h, 1);
    s.renderOrder = 999;
    return s;
  };

  // płyty: numer na krawężniku
  for (let n = 1; slabX(n) < x1; n++) {
    const s = sprite(String(n), { color: '#cfe3ff', h: 0.32 });
    s.position.set(slabX(n), 0.35, 1.5);
    group.add(s);
  }
  // budynki z pierwszego rzędu od startu
  let b = 0;
  for (const bd of buildings) {
    if (bd.far || bd.g.position.x < -1) continue;
    const s = sprite(`B${++b}`, { color: '#ff4f6d', h: 0.5 });
    s.position.set(bd.g.position.x, bd.h + 0.6, bd.g.position.z + bd.d / 2);
    group.add(s);
  }
  // latarnie
  for (const x of lampXs) {
    const n = Math.round((x - 3) / 6) + 1;
    const s = sprite(`L${n}`, { color: '#ffd166', h: 0.45 });
    s.position.set(x, 3.75, 0.95);
    group.add(s);
  }
  group.visible = false;
  return {
    group,
    dispose() {
      mats.forEach((m) => {
        m.map.dispose();
        m.dispose();
      });
    },
  };
}
