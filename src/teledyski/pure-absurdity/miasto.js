// Nocne miasto: grunt z przekrojem i znaleziskami, chodnik, budynki z oknami, latarnie.
// Gagi (drogowskaz, neon…) są osobno w src/teledyski/pure-absurdity/gagi/. Wszystko rejestrowane w zestawie stylu (kit.reg), więc zmienia wygląd razem ze stylem.

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bohater chodzi po chodniku na z ≈ 0.1, górna powierzchnia chodnika na y = 0, idzie w stronę +x. */
/**
 * finds – zakopane znaleziska w przekroju gruntu: [{ kind: 'bone' | 'key' | 'chest', x }]
 * clear – pozycje x, przy których nie stawiać latarni (miejsce na gagi przy krawężniku)
 * hosts – budynki z pierwszego rzędu pod gagi na dachu: [{ x, h }] → budynek wyśrodkowany ~x, wysokość h, pusty dach;
 *         gotowe w city.hosts[i] = { g, h (z gzymsem), w, d } – dodaj gag jako dziecko g, to kołysze się z dachem
 * shopsOff – numery budynków pierwszego rzędu (B1, B2… jak w numeracji) ze zgaszoną witryną
 * gap   – miejsce na przepaść { x0, x1 }: grunt ma tam pionową dziurę (ściany w głąb), a to, co ją zakrywa
 *         (płyty, krawężnik, jezdnia, korek ziemi), jest w city.gapPieces – gag przepaści zrzuca to w dół
 */
export const GROUND = { top: 0, soilTop: -0.25, depth: 40, front: 5, back: -13, wallZ: -1.6 };

export function createCity(THREE, kit, { seed = 47, x0 = -18, x1 = 90, finds: findSpec = [], clear = [], hosts: hostSpec = [], gap = null, shopsOff = [] } = {}) {
  const reg = kit.reg;
  const R = rng(seed);
  const rnd = (a, b) => a + (b - a) * R();
  const world = new THREE.Group();
  const X0 = x0;
  const X1 = x1;

  // grunt: głęboki blok z przekrojem z przodu (z = 5), chodnik z płyt, krawężnik, jezdnia.
  // Z przepaścią: blok jest z trzech części (lewa, prawa, tylna za przepaścią), dziura sięga w głąb.
  const G = GROUND;
  const gapPieces = { slabs: [], curb: null, road: null, dashes: [], plug: null };
  const g0 = gap?.x0 ?? Infinity;
  const g1 = gap?.x1 ?? Infinity;
  const box = (role, xa, xb, y0, y1, za, zb, { edges = true, cast = true, target = world } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, y1 - y0, zb - za), null);
    m.position.set((xa + xb) / 2, (y0 + y1) / 2, (za + zb) / 2);
    target.add(reg(m, role, { edges, cast }));
    return m;
  };
  const soilY0 = G.soilTop - G.depth;
  if (gap) {
    box('soil', X0, g0, soilY0, G.soilTop, G.back, G.front);
    box('soil', g1, X1, soilY0, G.soilTop, G.back, G.front);
    box('soil', g0, g1, soilY0, G.soilTop, G.back, G.wallZ);
    gapPieces.plug = box('soil', g0, g1, soilY0, G.soilTop, G.wallZ, G.front);
  } else box('soil', X0, X1, soilY0, G.soilTop, G.back, G.front);

  // płyty chodnika (płyta przecięta krawędzią przepaści dzieli się na dwie części)
  const SLAB = 1.5;
  const GAPW = 0.04;
  for (let a = X0; a < X1; a += SLAB) {
    const b = a + SLAB;
    const parts = [];
    if (b <= g0 || a >= g1) parts.push([a, b, false]);
    else {
      if (a < g0) parts.push([a, g0, false]);
      parts.push([Math.max(a, g0), Math.min(b, g1), true]);
      if (b > g1) parts.push([g1, b, false]);
    }
    for (const [pa, pb, inGap] of parts) {
      const m = box('slab', pa + GAPW / 2, pb - GAPW / 2, -0.25, 0, -1.5, 1.2, { cast: false });
      if (inGap) gapPieces.slabs.push(m);
    }
  }
  const segs = gap ? [[X0, g0, false], [g0, g1, true], [g1, X1, false]] : [[X0, X1, false]];
  for (const [a, b, inGap] of segs) {
    const c = box('curb', a, b, -0.25, 0.05, 1.195, 1.445);
    const r = box('road', a, b, -0.25, -0.15, 1.45, 4.95, { cast: false });
    if (inGap) {
      gapPieces.curb = c;
      gapPieces.road = r;
    }
  }
  // linie na jezdni
  const dashGeo = new THREE.BoxGeometry(1.2, 0.02, 0.1);
  for (let x = X0 + 1; x < X1; x += 3) {
    const d = new THREE.Mesh(dashGeo, null);
    d.position.set(x, -0.14, 3.3);
    world.add(reg(d, 'slab', { edges: false, cast: false }));
    if (x > g0 - 0.6 && x < g1 + 0.6) gapPieces.dashes.push(d);
  }

  // znaleziska wystające z przekroju gruntu (przednia ściana na z = 5)
  const finds = [];
  const ZF = 4.85;
  const makeFind = {
    bone() {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8), null);
      shaft.rotation.z = Math.PI / 2;
      g.add(reg(shaft, 'find'));
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.1, 0.1]) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), null);
        k.position.set(sx, sy, 0);
        g.add(reg(k, 'find', { edges: false }));
      }
      g.position.y = -1.3;
      g.rotation.z = 0.25;
      return g;
    },
    key() {
      const g = new THREE.Group();
      g.add(reg(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), null), 'gold', { edges: false }));
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.1), null);
      stem.position.x = 0.6;
      g.add(reg(stem, 'gold', { edges: false }));
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.1), null);
      bit.position.set(0.9, -0.12, 0);
      g.add(reg(bit, 'gold', { edges: false }));
      g.position.y = -2.1;
      g.rotation.z = -0.4;
      return g;
    },
    chest() {
      const g = new THREE.Group();
      g.add(reg(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.6), null), 'find'));
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 8, 1, false, 0, Math.PI), null);
      lid.rotation.set(0, 0, Math.PI / 2);
      lid.rotation.order = 'ZYX';
      lid.position.y = 0.27;
      g.add(reg(lid, 'find'));
      for (let i = 0; i < 5; i++) {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), null);
        coin.position.set(-0.35 + i * 0.17, 0.62 + (i % 2) * 0.06, 0.05);
        coin.rotation.x = Math.PI / 2;
        g.add(reg(coin, 'gold', { edges: false }));
      }
      g.position.y = -1.9;
      g.rotation.z = 0.12;
      return g;
    },
  };
  for (const f of findSpec) {
    const g = makeFind[f.kind]();
    g.position.set(f.x, g.position.y, ZF);
    world.add(g);
    finds.push({ g, y: g.position.y, ph: R() * 6 });
  }

  // budynki: blok + okna (instancje) + rekwizyty na dachu; pivot u podstawy, żeby się kołysały
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const winGeo = new THREE.PlaneGeometry(1, 1); // okno: skalowane w instancji
  // światłocień komiksu (role cel* – widoczne tylko w stylu z cel): cień we wnęce okna, światło z lewej u góry,
  // ścięte końce jak przy rysowanym cieniu
  const celWinGeo = new THREE.ShapeGeometry(
    new THREE.Shape([[-0.5, 0.5], [0.5, 0.5], [0.36, 0.36], [-0.34, 0.36], [-0.34, -0.36], [-0.5, -0.5]].map(([x, y]) => new THREE.Vector2(x, y))),
  );
  const CEL_LINE = 0.045; // grubość konturu brył [m]
  /** płaski cień na ścianie: pas [x0..x1] × [y0..y1] na płaszczyźnie z (przód) albo x (bok, side = ±1) */
  const celBand = (g, role, tint, { x0, x1, y0, y1, z, side = 0 }) => {
    const m = new THREE.Mesh(winGeo, null);
    m.scale.set(x1 - x0, y1 - y0, 1);
    if (side) {
      m.rotation.y = side * Math.PI / 2;
      m.position.set(z, (y0 + y1) / 2, (x0 + x1) / 2);
    } else m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    g.add(reg(m, role, { tint, edges: false, cast: false }));
  };
  /** gruby kontur prostopadłościanu: skorupa powiększona o t, rysowana od środka */
  const celShell = (g, w, h, d, y) => {
    const m = new THREE.Mesh(unitBox, null);
    m.scale.set(w + 2 * CEL_LINE, h + 2 * CEL_LINE, d + 2 * CEL_LINE);
    m.position.y = y - CEL_LINE;
    m.raycast = () => {};
    g.add(reg(m, 'celLine', { edges: false, cast: false }));
  };
  const buildings = [];
  const dummy = new THREE.Object3D();
  // detale fasad mają osobny los – układ i wymiary budynków (R) zostają takie jak były
  const R2 = rng(seed + 1013);
  const pick = (arr) => arr[Math.floor(R2() * arr.length)];

  // rysunek okna (linie w kolorze tuszu na przezroczystym tle): rama, szprosy, parapet
  const frameTex = (kind) => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 96;
    const g = c.getContext('2d');
    g.strokeStyle = 'white';
    g.lineWidth = 3;
    g.strokeRect(3, 3, 58, 84);
    if (kind === 'cross' || kind === 'split') {
      g.beginPath();
      g.moveTo(32, 3);
      g.lineTo(32, 87);
      if (kind === 'cross') {
        g.moveTo(3, 36);
        g.lineTo(61, 36);
      }
      g.stroke();
    }
    if (kind !== 'door') g.fillStyle = 'white', g.fillRect(0, 88, 64, 6); // parapet
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const FRAMES = Object.fromEntries(['cross', 'split', 'plain', 'door'].map((k) => [k, frameTex(k)]));
  // typy fasad: szerokość okna, wysokość okna jako część wysokości piętra, odstęp kolumn, rysunek, okna parami
  const FACADES = [
    { ww: 0.38, hk: 0.64, dx: 0.8, frame: 'cross' }, // kamienica
    { ww: 0.62, hk: 0.46, dx: 0.95, frame: 'split' }, // biurowiec
    { ww: 0.28, hk: 0.58, dx: 1.25, frame: 'plain', pairs: true }, // okna parami
    { ww: 0.42, hk: 0.52, dx: 0.85, frame: 'plain' }, // proste
  ];
  const GROUND_H = 1.5; // parter: do kreski gzymsu
  const FLOOR_H = 1.1; // przybliżona wysokość piętra – dokładną dobieramy tak, żeby piętra wypełniły ścianę
  const TOP = 0.22; // pas pod dachem (gzyms)

  function addWindows(g, w, h, d, litChance, tint, far, num) {
    // stara siatka losowała zapalenie dla każdego okna z R – zużywamy tyle samo losowań, żeby nie zmienić miasta
    const oldRows = Math.max(1, Math.floor((h - 1.0) / 1.1));
    const oldCols = Math.max(1, Math.floor((w - 0.5) / 0.8));
    for (let k = 0; k < oldCols * oldRows; k++) R();
    const F = far ? { ww: 0.38, hk: 0.5, dx: 0.8, frame: null } : pick(FACADES);
    const cols = Math.max(1, Math.floor((w - 0.5) / F.dx));
    const colX = (c) => (c - (cols - 1) / 2) * ((w - 0.5) / cols);
    const z = d / 2 + 0.02;
    const lit = [];
    const dark = [];
    const lines = {}; // rysunek → instancje
    const disco = []; // wszystkie okna bez drzwi – nakładka do migania (disko.js)
    const wins = []; // okna bez drzwi z informacją, czy świecą – życie w oknach (okna.js)
    const add = (list, x, y, sw, sh, frame) => {
      list.push([x, y, sw, sh]);
      let w = null;
      if (frame !== 'door') {
        disco.push([x, y, sw, sh]);
        w = { x, y, sw, sh, lit: list === lit, idx: wins.length };
        wins.push(w);
      }
      if (frame) (lines[frame] ??= []).push([x, y, sw, sh, w]);
    };
    const windowAt = (x, y, wh) => {
      const list = R2() < litChance ? lit : dark;
      if (F.pairs) for (const s of [-1, 1]) add(list, x + s * (F.ww / 2 + 0.06), y, F.ww, wh, F.frame);
      else add(list, x, y, F.ww, wh, F.frame);
    };
    // piętra: równo od parteru (albo od ziemi w dalszym rzędzie) do pasa pod dachem
    const ground = !far;
    const y0 = ground ? GROUND_H : 0.15;
    const n = Math.max(1, Math.round((h - TOP - y0) / FLOOR_H));
    const fh = (h - TOP - y0) / n;
    const wh = Math.min(fh * F.hk, 1.0);
    for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) windowAt(colX(c), y0 + (r + 0.55) * fh, wh);
    if (ground) {
      // parter: drzwi w jednej kolumnie, czasem witryna po drugiej stronie, w pozostałych kolumnach okna
      const doorCol = Math.floor(R2() * cols);
      const dx = colX(doorCol);
      const shopSide = w > 3 && R2() < 0.4 ? (dx > 0 ? -1 : 1) : 0;
      const shopCols = [];
      for (let c = 0; c < cols; c++) {
        if (c === doorCol) continue;
        if (shopSide && colX(c) * shopSide > 0.05) shopCols.push(colX(c));
        else windowAt(colX(c), GROUND_H * 0.55, GROUND_H * 0.46);
      }
      add(dark, dx, GROUND_H * 0.37, 0.5, GROUND_H * 0.74, 'door');
      if (shopCols.length) {
        // witryna: zapalona, na szerokość kolumn po stronie bez drzwi
        const xa = Math.min(...shopCols) - F.dx * 0.4;
        const xb = Math.max(...shopCols) + F.dx * 0.4;
        add(shopsOff.includes(num) ? dark : lit, (xa + xb) / 2, GROUND_H * 0.47, xb - xa, GROUND_H * 0.58, 'split');
      }
      // kreska gzymsu nad parterem
      const band = new THREE.Mesh(unitBox, null);
      band.scale.set(w + 0.06, 0.06, 0.08);
      band.position.set(0, GROUND_H, d / 2);
      g.add(reg(band, 'building', { tint }));
      celBand(g, 'celShade', tint, { x0: -w / 2, x1: w / 2, y0: GROUND_H - 0.13, y1: GROUND_H - 0.03, z: d / 2 + 0.004 });
    }
    const inst = (list, role, opts) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(winGeo, null, list.length);
      list.forEach(([x, y, sw, sh], i) => {
        dummy.position.set(x, y, z + (role === 'label' ? 0.006 : 0));
        dummy.scale.set(sw, sh, 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      g.add(reg(im, role, { edges: false, cast: false, ...opts }));
      return im;
    };
    inst(lit, 'windowLit', { tint: (tint * 7 + lit.length) % 5 });
    // stan okien dla framug rysowanych szkicem (zapalone okno → framuga ciemnym tuszem, pod światło):
    // blink – stan z migania / zaglądania (okna.js), over – nadpisanie dyskoteki (disko.js; −1 = brak)
    const blink = Uint8Array.from(wins, (w) => (w.lit ? 1 : 0));
    const over = new Int8Array(wins.length).fill(-1);
    let litAttr = null;
    let dirtyLit = false;
    g.userData.windows = {
      z, litTint: (tint * 7 + lit.length) % 5, list: wins, winGeo,
      setBlink(i, v) {
        if (blink[i] !== (v ? 1 : 0)) (blink[i] = v ? 1 : 0), (dirtyLit = true);
      },
      setOver(i, v) {
        const o = v == null ? -1 : v ? 1 : 0;
        if (over[i] !== o) (over[i] = o), (dirtyLit = true);
      },
      /** przepisuje stan okien do atrybutu linii framug (wywołać po gagach, przed renderem) */
      flush() {
        if (!dirtyLit || !litAttr) return;
        dirtyLit = false;
        for (const w of wins) {
          if (!w.lv) continue;
          const v = over[w.idx] >= 0 ? over[w.idx] : blink[w.idx];
          litAttr.array.fill(v, w.lv[0], w.lv[0] + w.lv[1]);
        }
        litAttr.needsUpdate = true;
      },
    };
    inst(dark, 'window');
    {
      const all = [...lit, ...dark];
      const im = new THREE.InstancedMesh(celWinGeo, null, all.length);
      all.forEach(([x, y, sw, sh], i) => {
        dummy.position.set(x, y, z + 0.0045);
        dummy.scale.set(sw, sh, 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      g.add(reg(im, 'celWindow', { edges: false, cast: false }));
    }
    const frameMeshes = Object.entries(lines).map(([k, list]) => inst(list, 'label', { map: FRAMES[k] }));
    // te same ramy jako linie – w rysunku technicznym rysowane odręcznie jak kontury budynków (styl.js, regLines)
    {
      const pts = [];
      const litV = []; // 1 na wierzchołek: okno zapalone (framuga ciemnym tuszem)
      const zl = z + 0.006;
      const seg = (x, y, sw, sh, u0, v0, u1, v1) => pts.push(x + u0 * sw, y + v0 * sh, zl, x + u1 * sw, y + v1 * sh, zl);
      for (const [k, list] of Object.entries(lines))
        for (const [x, y, sw, sh, w] of list) {
          const v0 = pts.length / 3;
          // jak na teksturze frameTex (64×96): rama, szprosy, parapet
          const L = -0.453, R = 0.453, T = 0.469, B = -0.406;
          seg(x, y, sw, sh, L, T, R, T);
          seg(x, y, sw, sh, R, T, R, B);
          seg(x, y, sw, sh, R, B, L, B);
          seg(x, y, sw, sh, L, B, L, T);
          if (k === 'cross' || k === 'split') seg(x, y, sw, sh, 0, T, 0, B);
          if (k === 'cross') seg(x, y, sw, sh, L, 0.125, R, 0.125);
          if (k !== 'door') {
            seg(x, y, sw, sh, -0.56, -0.43, 0.56, -0.43);
            seg(x, y, sw, sh, -0.5, -0.475, 0.5, -0.475);
          }
          const n = pts.length / 3 - v0;
          for (let i = 0; i < n; i++) litV.push(w?.lit ? 1 : 0);
          if (w) w.lv = [v0, n];
        }
      if (pts.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        litAttr = new THREE.Float32BufferAttribute(litV, 1);
        geo.setAttribute('aLit', litAttr);
        const ls = new THREE.LineSegments(geo, null);
        g.add(kit.regLines(ls, { alt: frameMeshes.filter(Boolean), kind: 'okna' })); // siła: STYLES.blueprint.sketch.okna
      }
    }
    // nakładka „dyskoteka”: na każdym oknie (nad szybą, pod ramą), kolor każdego okna osobno; domyślnie ukryta
    if (disco.length) {
      const im = new THREE.InstancedMesh(winGeo, null, disco.length);
      const white = new THREE.Color(1, 1, 1);
      disco.forEach(([x, y, sw, sh], i) => {
        dummy.position.set(x, y, z + 0.003);
        dummy.scale.set(sw, sh, 1);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, white);
      });
      im.visible = false;
      g.add(reg(im, 'disco', { edges: false, cast: false }));
      g.userData.disco = { im, items: disco.map(([x, y]) => ({ x, y })) };
    }
  }

  function addRoofProp(g, w, h, d) {
    const k = R();
    if (k < 0.3) {
      // zbiornik na wodę na nóżkach
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.8, 8), null);
      tank.position.set(rnd(-w / 4, w / 4), h + 0.9, rnd(-d / 4, 0));
      g.add(reg(tank, 'metal'));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.3, 8), null);
      cap.position.set(tank.position.x, h + 1.45, tank.position.z);
      g.add(reg(cap, 'metal'));
      for (const [lx, lz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), null);
        leg.position.set(tank.position.x + lx, h + 0.25, tank.position.z + lz);
        g.add(reg(leg, 'metal', { edges: false }));
      }
    } else if (k < 0.55) {
      // antena z lampką
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5), null);
      const ax = rnd(-w / 3, w / 3);
      ant.position.set(ax, h + 0.8, 0);
      g.add(reg(ant, 'metal', { edges: false }));
      const blink = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), null);
      blink.position.set(ax, h + 1.65, 0);
      g.add(reg(blink, 'bulb', { edges: false, cast: false }));
      g.userData.blink = blink;
    } else if (k < 0.75) {
      // nadbudówka
      const hut = new THREE.Mesh(unitBox, null);
      hut.scale.set(rnd(0.8, 1.4), 0.7, rnd(0.8, 1.2));
      hut.position.set(rnd(-w / 4, w / 4), h, rnd(-d / 4, 0));
      g.add(reg(hut, 'building', { tint: 1 }));
    }
  }

  const hostOut = [];
  let frontNum = 0;
  function buildRow({ zFront, hMin, hMax, wMin, wMax, dMin, dMax, far, lit }) {
    let x = X0 + rnd(0, 2);
    let i = 0;
    while (x < X1) {
      let w = rnd(wMin, wMax);
      let h = rnd(hMin, hMax);
      const d = rnd(dMin, dMax);
      const hi = far ? -1 : hostSpec.findIndex((hs, k) => !hostOut[k] && hs.x - x <= wMax);
      if (hi >= 0) {
        w = Math.max(4.8, (hostSpec[hi].x - x) * 2);
        h = hostSpec[hi].h;
      }
      const cx = x + w / 2;
      const g = new THREE.Group();
      g.position.set(cx, 0, zFront - d / 2);
      const box = new THREE.Mesh(unitBox, null);
      box.scale.set(w, h, d);
      const tint = Math.floor(R() * 6);
      g.add(reg(box, far ? 'far' : 'building', { tint }));
      // gzyms
      const cornice = new THREE.Mesh(unitBox, null);
      cornice.scale.set(w + 0.2, 0.18, d + 0.2);
      cornice.position.y = h;
      g.add(reg(cornice, far ? 'far' : 'building', { tint }));
      // światłocień komiksu: cień gzymsu na ścianach, kontur bryły i gzymsu
      const shadeRole = far ? 'celShadeFar' : 'celShade';
      const sh = far ? 0.2 : 0.28;
      celBand(g, shadeRole, tint, { x0: -w / 2, x1: w / 2, y0: h - sh, y1: h, z: d / 2 + 0.004 });
      for (const side of [-1, 1]) celBand(g, shadeRole, tint, { x0: -d / 2, x1: d / 2, y0: h - sh, y1: h, z: side * (w / 2 + 0.004), side });
      celShell(g, w, h, d, 0);
      celShell(g, w + 0.2, 0.18, d + 0.2, h);
      // numer jak w numeracji (B1, B2…): budynki pierwszego rzędu od x ≥ -1
      const num = !far && cx >= -1 ? ++frontNum : 0;
      addWindows(g, w, h, d, lit, tint, far, num);
      const nProps = g.children.length;
      if (!far && hi < 0) addRoofProp(g, w, h + 0.18, d);
      g.userData.roofProps = g.children.slice(nProps); // do zdjęcia, gdy dach zajmie gag (np. napisy)
      if (hi >= 0) hostOut[hi] = { g, h: h + 0.18, w, d };
      world.add(g);
      buildings.push({ g, i, far, ph: R(), w, h: h + 0.18, d });
      x += w + rnd(0.15, 0.8);
      i++;
    }
  }
  buildRow({ zFront: -1.55, hMin: 2.8, hMax: 6.5, wMin: 2.4, wMax: 4.6, dMin: 3, dMax: 5, far: false, lit: 0.4 });
  buildRow({ zFront: -9, hMin: 4.5, hMax: 7, wMin: 3.5, wMax: 7, dMin: 3, dMax: 5, far: true, lit: 0.18 });

  // latarnie co 6 jednostek
  const lamps = [];
  const postGeo = new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6).translate(0, 1.6, 0);
  const armGeo = new THREE.BoxGeometry(0.05, 0.05, 0.75).translate(0, 0, -0.375);
  const headGeo = new THREE.ConeGeometry(0.22, 0.22, 6);
  const bulbGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const poolGeo = new THREE.CircleGeometry(1.7, 32).rotateX(-Math.PI / 2);
  for (let x = 3; x < X1; x += 6) {
    if (clear.some((c) => Math.abs(c - x) < 1.2)) continue;
    if (x > g0 - 0.6 && x < g1 + 0.6) continue; // nad przepaścią nie ma latarni
    const g = new THREE.Group();
    g.position.set(x, 0, 0.95);
    g.add(reg(new THREE.Mesh(postGeo, null), 'metal'));
    const arm = new THREE.Mesh(armGeo, null);
    arm.position.y = 3.15;
    g.add(reg(arm, 'metal'));
    const head = new THREE.Mesh(headGeo, null);
    head.position.set(0, 3.12, -0.72);
    g.add(reg(head, 'metal'));
    const bulb = new THREE.Mesh(bulbGeo, null);
    bulb.position.set(0, 2.98, -0.72);
    g.add(reg(bulb, 'bulb', { edges: false, cast: false }));
    const pool = new THREE.Mesh(poolGeo, null);
    pool.position.set(x, 0.012, 0.2);
    world.add(reg(pool, 'pool', { edges: false, cast: false }));
    world.add(g);
    lamps.push({ g, x, pool });
  }

  return {
    group: world,
    lamps,
    hosts: hostOut,
    buildings,
    gapPieces,
    /** stan okien (miganie, zaglądanie, dyskoteka) → kolor framug w rysunku technicznym; po gagach, przed renderem */
    flushWindows() {
      for (const bd of buildings) bd.g.userData.windows?.flush();
    },
    /** zdejmuje rekwizyty z dachu budynku (zbiornik, antena, nadbudówka) – miejsce na gag */
    clearRoof(g) {
      (g.userData.roofProps ?? []).forEach((o) => (o.visible = false));
      delete g.userData.blink;
    },
    /** t – czas [s], b – wynik beat(t), G – siła kołysania, focusX – gdzie patrzy kamera (dla świateł latarni) */
    update(t, b, G, focusX) {
      const { pulse, sway } = b;
      for (const bd of buildings) {
        const dir = bd.i % 2 ? 1 : -1;
        bd.g.rotation.z = G * (bd.far ? 0.008 : 0.016) * sway * dir;
        bd.g.scale.y = 1 + G * 0.025 * pulse;
        const bl = bd.g.userData.blink;
        if (bl) bl.visible = Math.sin(t * 3 + bd.ph * 6) > 0;
      }
      // plama światła pod latarnią tylko w stylach "nocnych" (komiks = dzień: S.lampLight === false)
      const pools = kit.S.lampLight !== false;
      for (const l of lamps) {
        l.g.position.y = G * 0.12 * pulse;
        l.pool.visible = pools;
      }
      for (const f of finds) f.g.position.y = f.y + G * 0.06 * pulse;

      // 4 światła latarni na latarniach najbliższych kamerze
      let i0 = lamps.findIndex((l) => l.x > focusX - 8);
      if (i0 < 0) i0 = lamps.length - 4;
      kit.lights.lampLights.forEach((l, i) => {
        const lamp = lamps[THREE.MathUtils.clamp(i0 + i, 0, lamps.length - 1)];
        l.position.set(lamp.x, 2.85 + lamp.g.position.y, 0.23);
      });
    },
  };
}
