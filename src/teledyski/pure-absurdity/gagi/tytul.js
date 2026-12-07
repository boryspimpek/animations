// Napis tytułowy na wstępie: "PURE ABSURD" + "MUSIC VIDEO", przypięty do kamery (nad wszystkim, lekko przezroczysty).
// Tym samym grubym krojem co pieczątka CERTIFIED ABSURD na końcu – klamra teledysku.
// Wejście na beatach: dwie linie pomocnicze rozjeżdżają się od środka (jak na rysunku), litery spadają z góry
// i przybijają się jak pieczątki co ¼ beatu, podtytuł wystukuje maszyna do pisania. Napis chwilę kiwa się w rytm,
// a potem litery w przypadkowej kolejności odpadają i lecą w dół, linie się zwijają.
// Stan liczony z czasu – przewijanie działa.
import { BEATS, beat, beatPos } from '../muzyka.js';

export const TITLE = { label: 'Napis tytułowy na wstępie', window: [0, 7] };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const nearestBeat = (t) => BEATS.reduce((a, b, i) => (Math.abs(b - t) < Math.abs(BEATS[a] - t) ? i : a), 0);
const hash = (n) => {
  const x = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

const HEAVY = 'Impact, "Arial Black", "Helvetica Neue", sans-serif';
const MONO = '"Courier New", monospace';
const OUTLINE = '#0d0b1a';

/**
 * view – kamera teledysku (view.cam, view.aspect); tekst / pod – napis i podtytuł;
 * od / do – kiedy wchodzi i kiedy zaczyna się rozpadać [s] (dociągane do beatu);
 * y – wysokość środka napisu (−1 dół ekranu … 1 góra), szer – szerokość napisu jako część ekranu;
 * kolory – { tekst, akcent, pod } (akcent = drugie słowo); focus – punkt dla kamery warsztatu
 */
export function createTitle(THREE, { view, tekst = 'PURE ABSURD', pod = 'MUSIC VIDEO', od = 0.9, do: koniec = 4.6, y = 0.5, szer = 0.66, kolory = {}, focus }) {
  const col = { tekst: '#fff6e0', akcent: '#ff4f6d', pod: '#fff6e0', ...kolory };
  const params = { y, szer, krycie: 0.92 };
  const disposables = [];
  const overlay = new THREE.Group();
  overlay.renderOrder = 995;
  const quad = new THREE.PlaneGeometry(1, 1);
  disposables.push(quad);

  // ---------------------------------------------------------------- litery (każda osobny kwadrat z własną teksturą)
  const measure = document.createElement('canvas').getContext('2d');
  function makeLetter(ch, font, px, fill, outline) {
    measure.font = font;
    const adv = measure.measureText(ch).width;
    const pad = Math.ceil(px * 0.22);
    const w = Math.ceil(adv + pad * 2);
    const h = Math.ceil(px * 1.5);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    // cień przesunięty w dół-prawo (jak odbite przesunięte klisze), obrys, wypełnienie
    g.fillStyle = 'rgba(13, 11, 26, 0.45)';
    g.strokeStyle = 'rgba(13, 11, 26, 0.45)';
    g.lineWidth = outline;
    g.strokeText(ch, w / 2 + px * 0.05, h / 2 + px * 0.06);
    g.fillText(ch, w / 2 + px * 0.05, h / 2 + px * 0.06);
    g.strokeStyle = OUTLINE;
    g.strokeText(ch, w / 2, h / 2);
    g.fillStyle = fill;
    g.fillText(ch, w / 2, h / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    disposables.push(tex, mat);
    const mesh = new THREE.Mesh(quad, mat);
    mesh.renderOrder = 996;
    mesh.scale.set(w, h, 1);
    overlay.add(mesh);
    return { mesh, mat, adv, w, h };
  }

  const PX = 200; // wielkość liter głównego napisu w pikselach tekstury = jednostki układu
  const letters = [];
  let mainWidth = 0;
  // główny napis
  {
    const font = `${PX}px ${HEAVY}`;
    const gap = PX * 0.05;
    const words = tekst.split(' ');
    const row = [];
    let x = 0;
    words.forEach((wd, wi) => {
      if (wi > 0) x += PX * 0.32;
      for (const ch of wd) {
        const L = makeLetter(ch, font, PX, wi === 0 ? col.tekst : col.akcent, PX * 0.13);
        row.push({ ...L, x: x + L.adv / 2 });
        x += L.adv + gap;
      }
    });
    const width = x - gap;
    row.forEach((L) => (L.x -= width / 2));
    row.forEach((L, k) => letters.push({ ...L, y: 0, main: true, k }));
    mainWidth = width;
  }
  // podtytuł – maszyna do pisania, szeroko rozstrzelony
  const PX2 = 72;
  const SUB_Y = -PX * 0.62 - PX2 * 0.55;
  {
    const font = `bold ${PX2}px ${MONO}`;
    const gap = PX2 * 0.42;
    const row = [];
    let x = 0;
    for (const ch of pod) {
      if (ch === ' ') {
        x += PX2 * 0.6 + gap;
        continue;
      }
      const L = makeLetter(ch, font, PX2, col.pod, PX2 * 0.16);
      row.push({ ...L, x: x + L.adv / 2 });
      x += L.adv + gap;
    }
    const width = x - gap;
    row.forEach((L, k) => letters.push({ ...L, x: L.x - width / 2, y: SUB_Y, main: false, k }));
  }

  // linie pomocnicze nad i pod głównym napisem (wysokość wersalików Impact ≈ 0,8 wielkości)
  const lineMat = new THREE.MeshBasicMaterial({ color: col.pod, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  disposables.push(lineMat);
  const LINE_Y = [PX * 0.47, -PX * 0.47];
  const LINE_W = mainWidth * 1.12;
  const lines = LINE_Y.map((ly) => {
    const m = new THREE.Mesh(quad, lineMat);
    m.renderOrder = 995;
    m.position.y = ly;
    overlay.add(m);
    return m;
  });
  // kreski na końcach linii (jak wymiar na rysunku)
  const ticks = [];
  for (const ly of LINE_Y) {
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(quad, lineMat);
      m.renderOrder = 995;
      m.position.y = ly;
      m.userData.side = s;
      overlay.add(m);
      ticks.push(m);
    }
  }

  // ---------------------------------------------------------------- oś czasu (w beatach)
  const B_IN = nearestBeat(od);
  const B_OUT = nearestBeat(koniec);
  const mainN = letters.filter((L) => L.main).length;
  const SUB_START = B_IN + 1 + mainN * 0.25 + 0.25; // po ostatniej literze napisu
  letters.forEach((L, i) => {
    L.land = L.main ? B_IN + 1 + L.k * 0.25 : SUB_START + L.k * 0.125;
    L.rot = (hash(i) - 0.5) * 0.12; // ręcznie poprzybijane – każda trochę krzywo
    L.dy = (hash(i + 50) - 0.5) * PX * 0.05;
    L.order = hash(i + 100); // kolejność odpadania
    L.spin = (hash(i + 150) - 0.5) * 9;
    L.vx = (hash(i + 200) - 0.5) * PX * 1.2;
  });
  [...letters].sort((a, b) => a.order - b.order).forEach((L, j) => (L.fall = B_OUT + j * 0.1));
  const B_LINES_OUT = B_OUT + 0.5;
  const tAt = (bp) => {
    const i = Math.floor(bp);
    const f = bp - i;
    const a = BEATS[Math.min(i, BEATS.length - 1)];
    const b = BEATS[Math.min(i + 1, BEATS.length - 1)];
    return a + (b - a) * f;
  };
  letters.forEach((L) => {
    L.tLand = tAt(L.land);
    L.tFall = tAt(L.fall);
  });
  const T_END = Math.max(...letters.map((L) => L.tFall)) + 1.6;
  const win = [Math.max(0, tAt(B_IN) - 0.5), T_END];

  return {
    groups: [],
    focus,
    params,
    window: win,
    idle() {
      overlay.visible = false;
    },
    update(st) {
      const cam = view.cam;
      const bp = beatPos(st);
      overlay.visible = bp >= B_IN && st < T_END;
      if (!overlay.visible) return;
      if (overlay.parent !== cam) cam.add(overlay);
      const D = 2.5;
      const halfH = cam.isOrthographicCamera ? cam.top / cam.zoom : D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const aspect = view.aspect ?? 16 / 9;
      const k = (params.szer * 2 * halfH * aspect) / LINE_W;
      overlay.position.set(0, params.y * halfH, -D);
      overlay.scale.setScalar(k);
      const { pulse } = beat(st);
      const A = params.krycie;

      // linie: rozjeżdżają się od środka przez 1 beat, zwijają się po rozpadzie
      const grow = 1 - Math.pow(1 - clamp01(bp - B_IN), 3);
      const shrink = smooth((bp - B_LINES_OUT) / 1.5);
      const len = LINE_W * grow * (1 - shrink);
      lines.forEach((m) => m.scale.set(Math.max(1e-4, len), PX * 0.018, 1));
      ticks.forEach((m) => {
        m.position.x = (m.userData.side * len) / 2;
        m.scale.set(PX * 0.018, PX * 0.12 * grow * (1 - shrink), 1);
      });
      lineMat.opacity = 0.7 * A * (1 - shrink);

      for (const L of letters) {
        const { mesh, mat } = L;
        const u = (bp - (L.land - 0.25)) / 0.25; // 0..1 w ćwierci beatu przed przybiciem
        if (u < 0) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        let x = L.x;
        let yy = L.y + L.dy;
        let s = 1;
        let rot = L.rot;
        let op = A;
        if (u < 1) {
          // spada z góry i rośnie odwrotnie – przybicie z rozmachem
          const e = u * u;
          yy += (1 - e) * (L.main ? PX * 0.9 : PX2 * 0.6);
          s = L.main ? 1.7 - 0.7 * e : 1;
          op = A * clamp01(u * 3);
          rot = L.rot * (1 + 3 * (1 - u));
        } else {
          // po przybiciu: spłaszczenie i odbicie, potem kiwanie w rytm
          const tau = st - L.tLand;
          const squash = Math.exp(-tau * 14) * Math.cos(tau * 30) * 0.18;
          mesh.scale.set(L.w * (1 + squash), L.h * (1 - squash), 1);
          s = 1 + 0.05 * pulse * (L.main ? 1 : 0.5);
          rot += 0.05 * Math.sin(Math.PI * bp + L.k * 0.9) * smooth(tau / 0.5);
        }
        // rozpad: wyskok, obrót i spadanie w dół, znikanie
        const tf = st - L.tFall;
        if (tf > 0) {
          const g = PX * 22;
          x += L.vx * tf;
          yy += PX * 2.2 * tf - 0.5 * g * tf * tf;
          rot += L.spin * tf;
          op *= 1 - smooth((tf - 0.55) / 0.5);
        }
        if (u >= 1) mesh.scale.multiplyScalar(s);
        else mesh.scale.set(L.w * s, L.h * s, 1);
        mesh.position.set(x, yy, 0);
        mesh.rotation.z = rot;
        mat.opacity = op;
      }
    },
    dispose() {
      overlay.removeFromParent();
      disposables.forEach((d) => d.dispose());
    },
  };
}
