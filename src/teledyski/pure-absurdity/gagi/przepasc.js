// Gag: przepaść jak przekrój techniczny.
// t0 ("Impossible?"): chodnik, krawężnik i jezdnia nad dziurą odpadają po kolei (od strony bohatera) i lecą w dół
// razem z korkiem ziemi – odsłania się głęboka szczelina. W środku: zwisające przecięte kable (jeden koralowy sypie
// iskrami w rytm), rura z wylewającą się wodą, miarka głębokości "−1 m, −10 m, −1 km, −???", "DEPTH: ∞ (APPROX.)".
import { BEAT_SEC } from '../muzyka.js';
import { makeTextTexture } from '../styl.js';
import { GROUND } from '../miasto.js';

const G = 9.8;

export const CHASM = { label: 'Przepaść' }; // okno: gag.window

export function createChasm(THREE, kit, { gap, pieces, t0 }) {
  const { x0, x1 } = gap;
  const W = x1 - x0;
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const inside = new THREE.Group(); // wszystko, co widać dopiero po otwarciu
  inside.visible = false;

  // ---------------------------------------------------------------- spadające kawałki
  // każdy kawałek odpada z opóźnieniem zależnym od odległości od krawędzi (fala od strony bohatera)
  const falling = [];
  const addFall = (m, { delay, spin = 1 }) => {
    if (!m) return;
    falling.push({ m, p0: m.position.clone(), delay, rx: (Math.sin(m.position.x * 7.1) * 0.8 + 0.3) * spin, rz: Math.cos(m.position.x * 3.3) * 0.9 * spin });
  };
  const waveDelay = (x) => 0.045 * Math.max(0, x - x0);
  pieces.slabs.forEach((m) => addFall(m, { delay: waveDelay(m.position.x) }));
  pieces.dashes.forEach((m) => addFall(m, { delay: waveDelay(m.position.x) + 0.05 }));
  addFall(pieces.curb, { delay: 0.12, spin: 0.3 });
  addFall(pieces.road, { delay: 0.2, spin: 0.2 });
  addFall(pieces.plug, { delay: 0.0, spin: 0 });

  // ---------------------------------------------------------------- ściany dziury: przekrój gruntu
  // Okładziny na trzech ścianach (rola chasmWall: bez światła, każda ściana w innym odcieniu – tint – żeby narożniki
  // się nie zlewały). Tekstura: warstwy gruntu z kamykami, ciemniejące w głąb (od ~2 m do czerni na ~11 m).
  const { soilTop, wallZ, front } = GROUND;
  const wallTex = makeStrataTexture(THREE);
  const TEX_W = 4; // m szerokości na powtórzenie tekstury
  const TEX_H = 12; // m głębokości w teksturze (niżej – ostatni, prawie czarny wiersz)
  const LINER_H = 40;
  const liner = (w, tint, place) => {
    const g = geo(new THREE.PlaneGeometry(w, LINER_H, 1, 1).translate(0, -LINER_H / 2, 0));
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / TEX_W, 1 + pos.getY(i) / TEX_H);
    const m = new THREE.Mesh(g, null);
    place(m);
    m.position.y = soilTop;
    inside.add(kit.reg(m, 'chasmWall', { tint, edges: false, cast: false, map: wallTex }));
  };
  const depthZ = front - wallZ;
  liner(depthZ, 2, (m) => { m.rotation.y = Math.PI / 2; m.position.set(x0 + 0.01, 0, (wallZ + front) / 2); }); // lewa – w cieniu
  liner(depthZ, 0, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(x1 - 0.01, 0, (wallZ + front) / 2); }); // prawa – w świetle
  liner(W, 1, (m) => m.position.set((x0 + x1) / 2, 0, wallZ + 0.01)); // tylna – pośrodku
  // narożniki i krawędzie wylotu tuszem (pionowe kreski, w głębi giną w ciemności)
  const edgeGeo = geo(new THREE.BoxGeometry(0.05, 8, 0.05).translate(0, -4, 0));
  for (const [x, z] of [[x0 + 0.025, wallZ + 0.025], [x1 - 0.025, wallZ + 0.025], [x0 + 0.025, front - 0.025], [x1 - 0.025, front - 0.025]]) {
    const e = new THREE.Mesh(edgeGeo, null);
    e.position.set(x, soilTop, z);
    inside.add(kit.reg(e, 'ink', { edges: false, cast: false }));
  }

  // ułamane rury wystające ze ścian (krótkie kikuty z poszarpanym końcem, w środku ciemno)
  const pipeSpec = [
    // [ściana: 'L' | 'R' | 'B', y, z (dla L/R) albo x (dla B), promień, długość, pochylenie w dół, rola: curb = PCV, gold = miedź]
    ['L', -1.9, 0.2, 0.16, 0.7, 0.25, 'curb'],
    ['L', -3.1, 2.3, 0.1, 0.5, -0.1, 'gold'],
    ['R', -1.55, 1.4, 0.19, 0.75, 0.2, 'curb'],
    ['R', -2.7, -0.7, 0.11, 0.55, 0.35, 'gold'],
    ['R', -3.5, 3.4, 0.14, 0.6, 0.05, 'metal'],
    ['B', -3.3, x0 + W * 0.2, 0.12, 0.55, 0.3, 'curb'],
  ];
  pipeSpec.forEach(([wall, y, s, r, len, tilt, role], k) => {
    const out = wall === 'L' ? new THREE.Vector3(1, 0, 0) : wall === 'R' ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const p = new THREE.Group();
    if (wall === 'B') p.position.set(s, y, wallZ);
    else p.position.set(wall === 'L' ? x0 : x1, y, s);
    const dir = out.clone().add(new THREE.Vector3(0, -tilt, 0)).normalize();
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    inside.add(p);
    // rura: walec bez denek, górny pierścień poszarpany (ząbki o różnej głębokości)
    const seg = 14;
    const body = new THREE.CylinderGeometry(r, r, len, seg, 1, true).translate(0, len / 2, 0);
    const bp = body.attributes.position;
    let maxJag = 0;
    for (let i = 0; i < bp.count; i++) {
      if (bp.getY(i) < len - 1e-4) continue;
      const a = Math.atan2(bp.getZ(i), bp.getX(i));
      const j = (Math.round((a / (2 * Math.PI)) * seg) + seg) % seg;
      const jag = (j % 2 ? 0.35 : 0.05 + 0.25 * Math.abs(Math.sin(j * 2.3 + k * 1.7))) * len * (0.6 + 0.4 * Math.abs(Math.sin(k + j)));
      maxJag = Math.max(maxJag, jag);
      bp.setY(i, len - jag);
    }
    body.computeVertexNormals();
    p.add(kit.reg(new THREE.Mesh(geo(body), null), role, { edges: false }));
    // ciemne wnętrze: krótszy walec, widać go w wylocie i w szczerbach
    const innerL = len - maxJag - 0.02;
    const inner = new THREE.Mesh(geo(new THREE.CylinderGeometry(r * 0.82, r * 0.82, innerL, seg).translate(0, innerL / 2, 0)), null);
    p.add(kit.reg(inner, 'heroDark', { edges: false, cast: false }));
    // kołnierz przy ścianie
    const collar = new THREE.Mesh(geo(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.07, seg).translate(0, 0.05, 0)), null);
    p.add(kit.reg(collar, role, { edges: false }));
  });

  // korzenie zwisające spod chodnika
  const rootSpec = [
    // [x, z, długość, grubość]
    [x0 + W * 0.15, wallZ + 0.03, 1.1, 0.025],
    [x0 + W * 0.55, wallZ + 0.03, 0.7, 0.02],
    [x0 + W * 0.9, wallZ + 0.03, 1.4, 0.03],
    [x0 + 0.03, 1.8, 0.8, 0.02],
    [x1 - 0.03, 0.6, 1.2, 0.025],
    [x1 - 0.03, 3.9, 0.6, 0.018],
  ];
  rootSpec.forEach(([x, z, L, th], k) => {
    const n = x <= x0 + 0.05 ? new THREE.Vector3(1, 0, 0) : x >= x1 - 0.05 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const side = new THREE.Vector3(-n.z, 0, n.x); // wzdłuż ściany
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const f = i / 6;
      pts.push(
        new THREE.Vector3(x, soilTop - f * L, z)
          .addScaledVector(side, 0.12 * Math.sin(f * 5 + k * 1.3) * f)
          .addScaledVector(n, 0.04 + 0.1 * f * f),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const t = new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 16, th, 5)), null);
    // cieńszy koniec: zwężenie promienia w dół
    const tp = t.geometry.attributes.position;
    const c = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) {
      const f = Math.min(1, (soilTop - tp.getY(i)) / L);
      const ring = Math.floor(i / 6);
      curve.getPointAt(Math.min(1, ring / 16), c);
      tp.setXYZ(i, c.x + (tp.getX(i) - c.x) * (1 - 0.7 * f), tp.getY(i), c.z + (tp.getZ(i) - c.z) * (1 - 0.7 * f));
    }
    inside.add(kit.reg(t, 'ink', { edges: false, cast: false }));
  });

  // skamieniałość w warstwie: gumowa kaczka (ta z instrukcji) – szkielet narysowany tuszem na tylnej ścianie
  const fossil = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.6, 1.3)), null);
  fossil.position.set(x0 + W * 0.7, -2.0, wallZ + 0.02);
  fossil.rotation.z = 0.12;
  inside.add(kit.reg(fossil, 'fossil', { edges: false, cast: false, map: makeDuckFossilTexture(THREE) }));

  // ---------------------------------------------------------------- kable
  const cables = [];
  const sparks = [];
  const cableSpec = [
    // [x przy ścianie, y, z, długość, kierunek (1 = z lewej ściany w prawo, -1 = z prawej w lewo, 0 = z tylnej ściany), koralowy?]
    [x0, -0.7, -0.6, 2.6, 1, false],
    [x0, -1.1, 0.9, 3.8, 1, true],
    [x0, -0.55, 3.2, 1.8, 1, false],
    [x1, -0.8, 0.2, 3.2, -1, false],
    [x1, -0.6, 2.6, 2.2, -1, false],
    [x0 + W * 0.62, -0.9, GROUND.wallZ, 3.0, 0, false],
    [x0 + W * 0.3, -0.5, GROUND.wallZ, 1.6, 0, false],
  ];
  for (const [x, y, z, L, dir, coral] of cableSpec) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    inside.add(pivot);
    const out = dir === 0 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(dir, 0, 0);
    const pts = [
      new THREE.Vector3(0, 0, 0),
      out.clone().multiplyScalar(0.3).add(new THREE.Vector3(0, -0.2, 0)),
      out.clone().multiplyScalar(0.42).add(new THREE.Vector3(0.05, -L * 0.5, 0.05)),
      out.clone().multiplyScalar(0.35).add(new THREE.Vector3(0, -L, 0.1)),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 20, coral ? 0.05 : 0.04, 6)), null);
    pivot.add(kit.reg(tube, coral ? 'accent' : 'ink', { edges: false, cast: false }));
    // przecięty koniec: miedziane druciki
    const tip = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.02, 0.035, 0.14, 6)), null);
    tip.position.copy(pts[3]).add(new THREE.Vector3(0, -0.07, 0));
    pivot.add(kit.reg(tip, 'gold', { edges: false, cast: false }));
    cables.push({ pivot, ph: x * 1.7 + y * 3 });
    if (coral) {
      // iskry: rozprysk + odpryski lecące na boki, nowe na każdy beat
      const burstShape = new THREE.Shape();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r = i % 2 ? 0.07 : 0.22;
        if (i === 0) burstShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else burstShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const burst = new THREE.Mesh(geo(new THREE.ShapeGeometry(burstShape)), null);
      burst.position.copy(tip.position).add(new THREE.Vector3(0, -0.1, 0.1));
      pivot.add(kit.reg(burst, 'moon', { edges: false, cast: false }));
      const bits = [];
      const bitGeo = geo(new THREE.BoxGeometry(0.1, 0.02, 0.02));
      for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(bitGeo, null);
        pivot.add(kit.reg(b, 'moon', { edges: false, cast: false }));
        bits.push(b);
      }
      sparks.push({ burst, bits, at: burst.position.clone() });
    }
  }

  // ---------------------------------------------------------------- rura z wodą (z tylnej ściany)
  const pipeX = x0 + W * 0.42;
  const pipeY = -1.25;
  const pipe = new THREE.Group();
  pipe.position.set(pipeX, pipeY, GROUND.wallZ);
  inside.add(pipe);
  const pipeBody = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 12).rotateX(Math.PI / 2).translate(0, 0, 0.45)), null);
  pipe.add(kit.reg(pipeBody, 'metal'));
  const flange = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 12).rotateX(Math.PI / 2).translate(0, 0, 0.55)), null);
  pipe.add(kit.reg(flange, 'metal'));
  // strumień: parabola z wylotu (v = 1.4 m/s w stronę kamery)
  const V0 = 1.4;
  const mouth = new THREE.Vector3(pipeX, pipeY - 0.05, GROUND.wallZ + 0.9);
  const streamAt = (s, out = new THREE.Vector3()) => out.set(mouth.x, mouth.y - 0.5 * G * s * s, mouth.z + V0 * s);
  const streamPts = [];
  for (let i = 0; i <= 24; i++) streamPts.push(streamAt((i / 24) * 1.7));
  const stream = new THREE.Mesh(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(streamPts), 48, 0.08, 8)), null);
  inside.add(kit.reg(stream, 'water', { edges: false, cast: false }));
  const dropGeo = geo(new THREE.SphereGeometry(0.06, 6, 4));
  const drops = [];
  for (let i = 0; i < 36; i++) {
    const d = new THREE.Mesh(dropGeo, null);
    inside.add(kit.reg(d, 'water', { edges: false, cast: false }));
    drops.push({ d, ph: (i * 0.618) % 1, sx: Math.sin(i * 12.7) * 0.18, sz: Math.cos(i * 4.1) * 0.15 });
  }

  // ---------------------------------------------------------------- miarka głębokości (na przedniej krawędzi lewej ściany)
  const gauge = new THREE.Group();
  gauge.position.set(x0 + 0.05, 0, GROUND.front + 0.02);
  inside.add(gauge);
  const ticks = [[-0.8, '−1 m'], [-2.0, '−10 m'], [-3.4, '−1 km'], [-5.0, '−???']];
  const tickGeo = geo(new THREE.BoxGeometry(0.35, 0.04, 0.02));
  const rail = new THREE.Mesh(geo(new THREE.BoxGeometry(0.04, 5.4, 0.02)), null);
  rail.position.set(0.02, -2.95, 0);
  gauge.add(kit.reg(rail, 'ink', { edges: false, cast: false }));
  for (const [y, text] of ticks) {
    const t = new THREE.Mesh(tickGeo, null);
    t.position.set(0.17, y, 0);
    gauge.add(kit.reg(t, 'ink', { edges: false, cast: false }));
    const l = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.1, 0.27)), null);
    l.position.set(0.95, y, 0);
    gauge.add(kit.reg(l, 'label', { edges: false, cast: false, map: makeTextTexture(THREE, text, { w: 512, h: 128 }) }));
  }
  const depthLabel = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.2, 0.36)), null);
  depthLabel.position.set(W / 2, -1.4, 0);
  gauge.add(kit.reg(depthLabel, 'label', { edges: false, cast: false, map: makeTextTexture(THREE, 'DEPTH: ∞ (APPROX.)', { w: 1024, h: 128 }) }));

  return {
    groups: [inside],
    window: [t0 - 3, t0 + 6],
    focus: new THREE.Vector3((x0 + x1) / 2, -1.5, 2),
    /** czy chodnik w punkcie x już odpadł */
    isOpen: (st, x) => st >= t0 + waveDelay(x) && x > x0 && x < x1,
    /** jak daleko spadł kawałek chodnika w punkcie x (do zrzucenia leżących na nim rzeczy) */
    dropAt(st, x) {
      const tau = st - t0 - waveDelay(x);
      return tau > 0 ? 0.5 * G * tau * tau : 0;
    },
    update(st, b, G2) {
      const open = st >= t0;
      inside.visible = open;
      for (const f of falling) {
        const tau = st - t0 - f.delay;
        if (tau <= 0) {
          f.m.position.copy(f.p0);
          f.m.rotation.set(0, 0, 0);
          f.m.visible = true;
          continue;
        }
        const drop = 0.5 * G * tau * tau;
        f.m.position.set(f.p0.x, f.p0.y - drop, f.p0.z);
        f.m.rotation.set(f.rx * tau, 0, f.rz * tau);
        f.m.visible = drop < 60;
      }
      if (!open) return;
      // kable kołyszą się
      for (const c of cables) {
        c.pivot.rotation.z = 0.12 * Math.sin(st * 1.3 + c.ph) + 0.05 * G2 * b.sway;
        c.pivot.rotation.x = 0.08 * Math.sin(st * 0.9 + c.ph * 2);
      }
      // iskry na każdy beat (deterministyczne od numeru beatu)
      for (const sp of sparks) {
        const age = b.frac * BEAT_SEC; // sekundy od ostatniego beatu
        const n = b.bi;
        const on = b.strength > 0.45;
        sp.burst.visible = on && age < 0.12;
        sp.burst.scale.setScalar(1 + age * 4);
        sp.burst.rotation.z = n * 1.3;
        sp.bits.forEach((bit, i) => {
          const a = n * 2.1 + i * 0.79;
          const v = 1.2 + 0.8 * Math.abs(Math.sin(n * 3.7 + i));
          bit.visible = on && age < 0.3;
          bit.position.set(sp.at.x + Math.cos(a) * v * age, sp.at.y + Math.sin(a) * v * age - 3 * age * age, sp.at.z + 0.1);
          bit.rotation.z = a;
        });
      }
      // krople wzdłuż strumienia
      for (const dr of drops) {
        const s = ((st * 0.9 + dr.ph) % 1) * 1.7;
        streamAt(s, dr.d.position);
        dr.d.position.x += dr.sx * s;
        dr.d.position.z += dr.sz * s;
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
    },
  };
}

/** Warstwy gruntu (szarości – kolor daje materiał): wąska ciemna warstwa pod chodnikiem, glina, żwir z kamykami,
 *  skała; granice falują (powtarzają się w poziomie), w głąb coraz ciemniej. 4 m × 12 m. */
function makeStrataTexture(THREE) {
  const Wpx = 512;
  const Hpx = 1536;
  const PX = Hpx / 12; // px na metr w pionie
  const c = document.createElement('canvas');
  c.width = Wpx;
  c.height = Hpx;
  const g = c.getContext('2d');
  const gray = (v) => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`;
  // [spód warstwy w m, jasność, kamyki?]
  const layers = [[0.35, 0.62, 0], [1.3, 1.0, 1], [2.1, 0.86, 0], [3.5, 0.95, 2], [5.2, 0.78, 1], [12, 0.7, 2]];
  const wave = (x, i) => 0.09 * Math.sin((x / Wpx) * Math.PI * 2 * (1 + (i % 3)) + i * 1.7) + 0.05 * Math.sin((x / Wpx) * Math.PI * 2 * (3 + (i % 2)) + i);
  const edgeY = (x, i) => (i < 0 ? 0 : (layers[i][0] + wave(x, i)) * PX);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = layers.length - 1; i >= 0; i--) {
    // warstwa i: od góry ekranu do jej falującego spodu (następne – wyżej – zamalują górę)
    g.fillStyle = gray(layers[i][1]);
    g.beginPath();
    g.moveTo(0, 0);
    for (let x = 0; x <= Wpx; x += 8) g.lineTo(x, edgeY(x, i));
    g.lineTo(Wpx, 0);
    g.fill();
  }
  // kamyki (z zawinięciem w poziomie, żeby tekstura się powtarzała bez szwu)
  layers.forEach(([bot, , pebbles], i) => {
    if (!pebbles) return;
    const top = i ? layers[i - 1][0] : 0;
    const n = Math.round((bot - top) * (pebbles === 2 ? 14 : 8));
    for (let k = 0; k < n; k++) {
      const x = rnd() * Wpx;
      const y = (top + 0.18 + rnd() * (bot - top - 0.36)) * PX;
      const rx = (pebbles === 2 ? 10 : 6) + rnd() * 14;
      const ry = rx * (0.5 + rnd() * 0.3);
      const rot = (rnd() - 0.5) * 0.8;
      for (const ox of [-Wpx, 0, Wpx]) {
        g.beginPath();
        g.ellipse(x + ox, y, rx, ry, rot, 0, Math.PI * 2);
        g.fillStyle = gray(layers[i][1] * 0.72);
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = gray(0.3);
        g.stroke();
      }
    }
  });
  // granice warstw – kreska tuszem
  g.lineWidth = 4;
  g.strokeStyle = gray(0.28);
  layers.slice(0, -1).forEach((_, i) => {
    g.beginPath();
    for (let x = 0; x <= Wpx; x += 8) (x ? g.lineTo : g.moveTo).call(g, x, edgeY(x, i));
    g.stroke();
  });
  // ciemność w głębi
  const grd = g.createLinearGradient(0, 1.8 * PX, 0, 11 * PX);
  grd.addColorStop(0, 'rgba(0,0,0,0)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.6)');
  grd.addColorStop(1, 'rgba(0,0,0,0.93)');
  g.fillStyle = grd;
  g.fillRect(0, 1.8 * PX, Wpx, Hpx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Szkielet gumowej kaczki: biały rysunek na przezroczystym tle (kolor tuszu z materiału). */
function makeDuckFossilTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 420;
  const g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 9;
  // czaszka + dziób + oko
  g.beginPath();
  g.arc(340, 120, 62, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(398, 105);
  g.quadraticCurveTo(470, 112, 478, 138);
  g.quadraticCurveTo(440, 152, 396, 142);
  g.stroke();
  g.beginPath();
  g.arc(352, 108, 13, 0, Math.PI * 2);
  g.fill();
  // kręgosłup: szyja i grzbiet do kupra
  g.beginPath();
  g.moveTo(300, 172);
  g.bezierCurveTo(250, 230, 160, 215, 75, 180);
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = 290 - t * 205;
    const y = 190 + Math.sin(t * Math.PI) * 25 - t * 10;
    g.beginPath();
    g.arc(x, y, 7, 0, Math.PI * 2);
    g.fill();
  }
  // żebra
  g.lineWidth = 7;
  for (let i = 0; i < 6; i++) {
    const x = 250 - i * 28;
    const y = 214 - i * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - 30, y + 70 - i * 4, x - 8, y + 118 - i * 10);
    g.stroke();
  }
  // ogonek i łapki
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(75, 180);
  g.lineTo(38, 150);
  g.moveTo(75, 180);
  g.lineTo(32, 178);
  g.stroke();
  for (const fx of [205, 140]) {
    g.beginPath();
    g.moveTo(fx, 330);
    g.lineTo(fx - 6, 380);
    g.moveTo(fx - 6, 380);
    g.lineTo(fx - 34, 398);
    g.moveTo(fx - 6, 380);
    g.lineTo(fx - 4, 404);
    g.moveTo(fx - 6, 380);
    g.lineTo(fx + 24, 396);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
