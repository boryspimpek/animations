// Komiksowe efekty uderzeń: "wybuch" z napisem (jak BOOM! w komiksie) i gwiazdki krążące nad głową.
// Kolory z palety stylu (panel „Kolory”): comicFill – wypełnienie gwiazdy i chmurek, comicInk – kontury,
// comicText – litery, comicStar – gwiazdki nad głową.
//
//   const boom = createComicBurst(THREE, kit, { text: 'BONK!', size: 0.8 });
//   parent.add(boom.group);  boom.group.position.copy(punkt);
//   boom.update(st - T_HIT);  // co klatkę: wiek efektu [s]; poza 0…dur niewidoczny
//
// Wybuch zawsze stoi przodem do kamery. Kontury "gotują się" (podmiana kształtu ~12×/s) jak w rysowanej animacji.

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Napis z krzywymi, podskakującymi literami. Dwie tekstury (białe – kolor nadaje materiał):
 * sil – sylwetka: gruby kontur + cień przesunięty w prawo-dół, fill – same litery.
 */
function letterTextures(THREE, text, rnd) {
  const W = 1024;
  const H = 400;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };
  const sil = mk();
  const fill = mk();
  const font = (px) => `900 ${px}px "Arial Black", Impact, sans-serif`;
  // litery: rozmiar, obrót i podskok losowe
  const g0 = sil.getContext('2d');
  const base = H * 0.62;
  const L = [...text].map((ch, i) => ({
    ch,
    px: base * (0.88 + 0.28 * rnd()) * (ch === '!' ? 1.05 : 1),
    rot: (rnd() - 0.5) * 0.4,
    dy: (i % 2 ? 1 : -1) * H * 0.04 + (rnd() - 0.5) * H * 0.04,
  }));
  let total = 0;
  for (const l of L) {
    g0.font = font(l.px);
    l.w = g0.measureText(l.ch).width * 0.97;
    total += l.w;
  }
  const k = Math.min(1, (W * 0.84) / total); // zmieść w szerokości
  let x = (W - total * k) / 2;
  for (const l of L) {
    l.px *= k;
    l.w *= k;
    l.x = x + l.w / 2;
    x += l.w;
  }
  const draw = (cv, mode) => {
    const g = cv.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.fillStyle = g.strokeStyle = 'white';
    for (const pass of mode === 'sil' ? ['shadow', 'main'] : ['main']) {
      for (const l of L) {
        g.save();
        const off = pass === 'shadow' ? l.px * 0.07 : 0;
        g.translate(l.x + off, H / 2 + l.dy + off);
        g.rotate(l.rot);
        g.font = font(l.px);
        if (mode === 'sil') {
          g.lineWidth = l.px * 0.2;
          g.strokeText(l.ch, 0, 0);
        }
        g.fillText(l.ch, 0, 0);
        g.restore();
      }
    }
  };
  draw(sil, 'sil');
  draw(fill, 'fill');
  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { sil: tex(sil), fill: tex(fill), aspect: W / H };
}

/** postrzępiona gwiazda wybuchu (spłaszczona elipsa), zwraca [wypełnienie, kontur] jako Shape */
function burstShapes(THREE, rnd, { spikes = 13, rx = 1.3, ink = 0.07 } = {}) {
  const pts = [];
  const a0 = rnd() * Math.PI;
  for (let i = 0; i < spikes * 2; i++) {
    const a = a0 + (i * Math.PI) / spikes + (rnd() - 0.5) * 0.12;
    const r = i % 2 ? 0.5 + 0.1 * rnd() : 0.8 + 0.35 * rnd();
    pts.push([Math.cos(a), Math.sin(a), r]);
  }
  const shape = (extra) => {
    const s = new THREE.Shape();
    pts.forEach(([c, sn, r], i) => {
      const R = r + extra * (i % 2 ? 0.6 : 1.6); // ostre wierzchołki potrzebują grubszego konturu
      const x = c * R * rx;
      const y = sn * R;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
    return s;
  };
  return [shape(0), shape(ink)];
}

/**
 * opts: text – napis ('' = sama gwiazda), size – skala całości (gwiazda ma ok. 2.6 × 2 przy size 1),
 *       dur – czas życia [s], seed – inny kształt, tilt – przechył napisu [rad], clouds – chmurki dymu
 */
export function createComicBurst(THREE, kit, { text = 'BONK!', size = 1, dur = 0.8, seed = 7, tilt = 0.12, clouds = true } = {}) {
  const rnd = rng(seed);
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const group = new THREE.Group(); // ustawiany przez gag (pozycja)
  const face = new THREE.Group(); // obrót do kamery + pulsowanie
  group.add(face);
  const meshes = [];
  const add = (parent, g, role, z, map = null) => {
    const m = new THREE.Mesh(g, null); // geometria rejestrowana do zwolnienia przez geo() przy tworzeniu
    m.position.z = z;
    m.frustumCulled = false; // obrót do kamery liczony dopiero przed rysowaniem
    kit.reg(m, role, { edges: false, cast: false, map });
    m.onBeforeRender = faceCamera;
    parent.add(m);
    meshes.push(m);
    return m;
  };

  // --- przodem do kamery (wyliczane tuż przed rysowaniem, więc działa przy każdej kamerze)
  const qp = new THREE.Quaternion();
  const qt = new THREE.Quaternion();
  const qs = new THREE.Quaternion();
  const Z = new THREE.Vector3(0, 0, 1);
  let spin = 0;
  function faceCamera(r, s, cam) {
    group.getWorldQuaternion(qp).invert();
    cam.getWorldQuaternion(qt);
    face.quaternion.copy(qp.multiply(qt)).multiply(qs.setFromAxisAngle(Z, spin));
    face.updateMatrixWorld(true);
  }

  // --- warstwy od tyłu: chmurki (kontur, wypełnienie), kreski, gwiazda (kontur, wypełnienie), napis (sylwetka, litery)
  const puffs = [];
  if (clouds) {
    const dirs = [0.65, 2.45, 3.85, 5.55].map((a) => a + (rnd() - 0.5) * 0.3);
    for (const a of dirs) {
      const p = new THREE.Group();
      face.add(p);
      const base = new THREE.Vector3(Math.cos(a) * 1.25, Math.sin(a) * 0.95, 0);
      p.position.copy(base);
      const circ = geo(new THREE.CircleGeometry(1, 20));
      for (let i = 0; i < 6; i++) {
        const r = 0.13 + 0.09 * rnd();
        const ang = (i / 6) * Math.PI * 2 + rnd() * 0.5;
        const d = i === 0 ? 0 : 0.17 + 0.05 * rnd();
        for (const [role, z, rr] of [['comicInk', 0, r + 0.045], ['comicFill', 0.01, r]]) {
          const m = add(p, circ, role, z);
          m.scale.setScalar(rr);
          m.position.set(Math.cos(ang) * d, Math.sin(ang) * d, z);
        }
      }
      // kreski uderzenia od chmurki w stronę środka
      const lineGeo = geo(new THREE.PlaneGeometry(1, 0.035));
      for (let j = -1; j <= 1; j++) {
        const l = add(face, lineGeo, 'comicInk', 0.02);
        const len = 0.45 + 0.15 * rnd();
        const mid = base.clone().multiplyScalar(0.62);
        const n = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(j * 0.11);
        l.position.set(mid.x + n.x, mid.y + n.y, 0.02);
        l.rotation.z = Math.atan2(base.y, base.x);
        l.scale.x = len;
      }
      puffs.push({ p, base });
    }
  }

  // gwiazda: 3 warianty kształtu podmieniane w kółko ("gotowanie się" konturu)
  const boil = [];
  for (let v = 0; v < 3; v++) {
    const [fill, ink] = burstShapes(THREE, rnd);
    const g = new THREE.Group();
    face.add(g);
    add(g, geo(new THREE.ShapeGeometry(ink)), 'comicInk', 0.04);
    add(g, geo(new THREE.ShapeGeometry(fill)), 'comicFill', 0.05);
    boil.push(g);
  }

  // napis
  const word = new THREE.Group();
  word.position.z = 0.08;
  face.add(word);
  if (text) {
    const tx = letterTextures(THREE, text, rnd);
    const tw = 2.5;
    const plane = geo(new THREE.PlaneGeometry(tw, tw / tx.aspect));
    add(word, plane, 'comicInk', 0, tx.sil);
    add(word, plane, 'comicText', 0.01, tx.fill);
    word.rotation.z = tilt;
  }

  group.visible = false;
  return {
    group,
    dur,
    /** age – czas od uderzenia [s] */
    update(age) {
      group.visible = age >= 0 && age < dur;
      if (!group.visible) return;
      // wyskok z przestrzeleniem i sprężynowaniem, na końcu szybkie zwinięcie
      let s = age < 0.07 ? (1.3 * age) / 0.07 : 1 + 0.3 * Math.exp(-(age - 0.07) * 9) * Math.cos((age - 0.07) * 30);
      const end = dur - age;
      if (end < 0.12) s *= end / 0.12;
      face.scale.setScalar(Math.max(0.001, s * size));
      spin = 0.05 * Math.sin(age * 23) * Math.exp(-age * 3);
      // napis wyskakuje chwilę później i trzęsie się
      const ta = Math.max(0, age - 0.04);
      word.scale.setScalar(Math.max(0.001, Math.min(1, ta / 0.06) * (1 + 0.18 * Math.exp(-ta * 7) * Math.sin(ta * 45))));
      word.rotation.z = tilt + 0.07 * Math.sin(ta * 33) * Math.exp(-ta * 5);
      const fi = Math.floor(age * 12) % boil.length;
      boil.forEach((g, i) => (g.visible = i === fi));
      // chmurki rozchodzą się i rosną
      const k = age / dur;
      for (const { p, base } of puffs) {
        p.position.copy(base).multiplyScalar(1 + 0.3 * k);
        p.scale.setScalar(0.75 + 0.45 * Math.sqrt(k));
      }
    },
    dispose: () => geos.forEach((g) => g.dispose()),
  };
}

/**
 * Gwiazdki krążące nad głową po uderzeniu (jak w kreskówce). update(age, headPos) – headPos: czubek głowy.
 * opts: n – liczba gwiazdek, dur – czas [s], r – promień orbity, size – wielkość gwiazdek
 */
export function createDizzyStars(THREE, kit, { n = 3, dur = 1.6, r = 0.32, size = 1 } = {}) {
  const geos = [];
  const shape = (R) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? R * 0.45 : R;
      if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    return s;
  };
  const inkG = new THREE.ShapeGeometry(shape(0.1 * size));
  const fillG = new THREE.ShapeGeometry(shape(0.072 * size));
  geos.push(inkG, fillG);
  const group = new THREE.Group();
  const stars = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const ink = new THREE.Mesh(inkG, null);
    const fill = new THREE.Mesh(fillG, null);
    fill.position.z = 0.005;
    s.add(kit.reg(ink, 'comicInk', { edges: false, cast: false }), kit.reg(fill, 'comicStar', { edges: false, cast: false }));
    group.add(s);
    stars.push(s);
  }
  group.visible = false;
  return {
    group,
    update(age, head) {
      group.visible = age >= 0 && age < dur;
      if (!group.visible) return;
      group.position.copy(head);
      const grow = Math.min(1, age / 0.15) * Math.min(1, (dur - age) / 0.3);
      stars.forEach((s, i) => {
        const a = age * 7 + (i / n) * Math.PI * 2;
        s.position.set(Math.cos(a) * r, 0.04 * Math.sin(a * 2), Math.sin(a) * r * 0.75);
        s.rotation.z = age * 6 + i;
        s.scale.setScalar(Math.max(0.001, grow * (0.85 + 0.2 * Math.sin(a))));
      });
    },
    dispose: () => geos.forEach((g) => g.dispose()),
  };
}
