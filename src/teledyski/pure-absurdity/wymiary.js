// Oznaczenia z rysunku technicznego na budynkach: wymiar wysokości (z kreseczkami architektonicznymi),
// wymiar szerokości leżący na chodniku (jak na rzucie) oraz koty (▼ +4.38 na dachu, ▼ ±0.00 na chodniku).
// Wymiary stoją obok budynku i bujają się jak on, ale z opóźnieniem LAG – lekkie "niechlujstwo" rysunku.
// Budynki wybiera ARRANGE.wymiary (numery B).
import { makeTextTexture } from './styl.js';
import { beat } from './muzyka.js';

const LAG = 0.15; // [s] opóźnienie bujania wymiarów względem budynku
const fmt = (v) => v.toFixed(2);

/**
 * buildings – city.buildings
 * ids – budynki: numer B (jak w numeracji: pierwszy rząd od x ≥ -1; sam numer = h + w + kota) albo
 *       { b, h, w, kota, zero } – rysowane tylko podane oznaczenia: h – wymiar wysokości, w – szerokość,
 *       kota – kota na dachu, zero – kota na chodniku; true / null = prawdziwa wartość, napis = własny tekst
 */
export function createDimensions(THREE, kit, { buildings, ids = [] }) {
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const LW = 0.022; // grubość kreski
  const line = geo(new THREE.BoxGeometry(1, 1, 0.01)); // skalowana: kreska
  const items = []; // { dim, dir }

  const front = buildings.filter((b) => !b.far && b.g.position.x >= -1);
  const ink = (m) => kit.reg(m, 'ink', { edges: false, cast: false });
  const text = (str, h = 0.2) => {
    const w = h * (str.length * 0.62 + 0.6);
    const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), null);
    const tex = makeTextTexture(THREE, str, { w: Math.round(64 * (w / h)), h: 64, size: 0.8 });
    return kit.reg(m, 'label', { edges: false, cast: false, map: tex });
  };
  const seg = (parent, x0, y0, x1, y1, z) => {
    const m = ink(new THREE.Mesh(line, null));
    const len = Math.hypot(x1 - x0, y1 - y0);
    m.scale.set(len, LW, 1);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    parent.add(m);
  };
  /**
   * kota wysokościowa (styl polski): trójkąt prostokątny pod półką, wierzchołek na poziomie y w punkcie x,
   * pionowa kreska od wierzchołka ponad półkę; znak (+ − ±) nad półką po lewej, liczba po prawej
   */
  const level = (parent, x, y, z, label) => {
    const A = 0.22; // szerokość trójkąta (w lewo od kreski)
    const B = 0.24; // wysokość trójkąta = wysokość półki nad poziomem
    const TH = 0.24; // wysokość napisu
    const m = /^([+\-−±])\s*(.*)$/.exec(label);
    const sign = m ? m[1] : '';
    const num = m ? m[2] : label;
    const l = text(num, TH);
    const lw = l.geometry.parameters.width;
    const ys = y + B; // półka
    seg(parent, x - A, ys, x + 0.06 + lw + 0.05, ys, z); // półka (pod liczbą)
    seg(parent, x - A, ys, x, y, z); // przeciwprostokątna
    seg(parent, x, y, x, ys + TH * 1.05, z); // pionowa kreska
    l.position.set(x + 0.06 + lw / 2, ys + TH * 0.55, z);
    parent.add(l);
    if (sign) {
      const sg = text(sign, TH);
      sg.position.set(x - A / 2 - 0.03, ys + TH * 0.55, z);
      parent.add(sg);
    }
  };

  // wartość oznaczenia: brak / false = nie rysuj; true / null = prawdziwa liczba; napis = własny tekst
  const has = (o, key) => key in o && o[key] !== false;
  const lab = (o, key, real) => (typeof o[key] === 'string' ? o[key] : real);

  ids.forEach((spec) => {
    const o = typeof spec === 'number' ? { b: spec, h: true, w: true, kota: true } : spec;
    const bd = front[o.b - 1];
    if (!bd) return;
    const { g, w, h, d } = bd;
    const z = d / 2 + 0.12; // tuż przed fasadą
    const xl = -w / 2 - 0.22; // linia wymiarowa przy lewej krawędzi
    // osobna grupa obok budynku (nie jego dziecko) – bujanie liczone w update() z opóźnieniem
    const dim = new THREE.Group();
    dim.position.copy(g.position);
    g.parent.add(dim);
    items.push({ dim, dir: bd.i % 2 ? 1 : -1 });

    // wysokość: linia wymiarowa, linie pomocnicze, kreseczki 45°, opis pionowo
    if (has(o, 'h')) {
      seg(dim, xl, 0, xl, h, z);
      for (const y of [0, h]) {
        seg(dim, xl - 0.12, y, -w / 2 + 0.08, y, z);
        seg(dim, xl - 0.09, y - 0.09, xl + 0.09, y + 0.09, z);
      }
      const lh = text(lab(o, 'h', fmt(h)), 0.26);
      lh.rotation.z = Math.PI / 2;
      lh.position.set(xl - 0.19, h / 2, z);
      dim.add(lh);
    }

    // szerokość: leży płasko na chodniku przed fasadą (lokalne y = w głąb, ku budynkowi)
    if (has(o, 'w')) {
      const flat = new THREE.Group();
      flat.position.set(0, 0.012, d / 2 + 0.5);
      flat.rotation.x = -Math.PI / 2;
      dim.add(flat);
      seg(flat, -w / 2, 0, w / 2, 0, 0);
      for (const x of [-w / 2, w / 2]) {
        seg(flat, x, -0.12, x, 0.45, 0); // pomocnicza do fasady
        seg(flat, x - 0.09, -0.09, x + 0.09, 0.09, 0);
      }
      const lw = text(lab(o, 'w', fmt(w)), 0.26);
      lw.position.set(0, -0.2, 0);
      flat.add(lw);
    }

    // koty: na dachu i na chodniku (przed lewym narożnikiem budynku)
if (has(o, 'kota')) level(dim, -w / 2 + 0.55, h + 0.02, d / 2 - 0.8, lab(o, 'kota', `+${fmt(h)}`));    if (has(o, 'zero')) level(dim, xl - 0.75, 0.02, d / 2 + 1.5, lab(o, 'zero', '±0.00'));
  });

  return {
    /** bujanie jak budynki w miasto.js, ale z opóźnieniem LAG */
    update(st, G) {
      const b = beat(st - LAG);
      for (const { dim, dir } of items) {
        dim.rotation.z = G * 0.016 * b.sway * dir;
        dim.scale.y = 1 + G * 0.025 * b.pulse;
      }
    },
    dispose: () => geos.forEach((g) => g.dispose()),
  };
}
