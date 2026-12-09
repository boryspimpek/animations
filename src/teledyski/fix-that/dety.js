// Sekcja dęta, która gra sama: trąbka, saksofon i puzon – złote, lewitują nad sceną (kreskówka lat 20./30.).
// Kiedy grają: znaczniki mocy z panelu (dety-panel.js, dane/dety-moc.json: normal / mocno / bardzo mocno, każdy do
// następnego) – setMarks(); szczegóły z dane/dety.json ze scripts/dety.py (demucs → ścieżka „reszta” → rejestry:
// puzon nisko, saks środek, trąbka wysoko; głośność 30/s i ataki). Grający instrument podnosi czarę i „dmucha” (czara rozdyma się na atakach),
// wciska wentyle / klapy, suwak puzonu jeździ, z czary wylatują nutki. W ciszy tylko wiszą i bujają się na beat.
// Układ lokalny grupy: y = 0 to deski sceny, instrumenty w rzędzie wzdłuż x, czary w stronę +z (widowni).

import { drawNote } from './pianola.js';
import { PALETA } from './paleta.js';

// miejsca instrumentów względem grupy (y – nad deskami): zwarta grupa w jednej płaszczyźnie – trąbka tuż obok
// saksofonu (z lewej, niżej), saks stoi z prawej, puzon nad nimi
export const DETY = {
  trabka: [0.42, 0.72, 0.25],
  saks: [0.42, 0.1, 0.00],
  puzon: [0.42, 0.72, -0.25],
};

const fr = (x) => x - Math.floor(x);
const hash = (x) => fr(Math.sin(x * 127.1 + 311.7) * 43758.5453);

/**
 * @param data { fps, act: { puzon, saks, trabka }, ataki: { … } } – dane/dety.json
 * @param opts { grad – gradient toon, beatPos(t), beats – czasy beatów (dodatkowe nutki przy długich dźwiękach) }
 */
export function createBrass(THREE, { data, grad, beatPos = (t) => t / 0.4, beats: beatList = [] } = {}) {
  // lista beatów z timings.json kończy się przed końcem utworu (ok. 117 s ze 123 s) – przedłużona średnim odstępem
  // do końca danych dęciaków, inaczej pod koniec nie byłoby pompowania czar ani nutek
  const beats = [...beatList];
  if (beats.length > 1) {
    const period = (beats[beats.length - 1] - beats[0]) / (beats.length - 1);
    const end = (data?.act?.trabka?.length ?? 0) / (data?.fps ?? 30);
    while (beats[beats.length - 1] + period <= end) beats.push(beats[beats.length - 1] + period);
  }
  const group = new THREE.Group(); // ustawiana przez klub (pozycja na scenie, obrót)
  const noInk = [];
  const textures = [];
  const geos = [];
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  const kol = PALETA.dety; // kolory ról (paleta.js, ⚙ → Kolory)
  const mat = {
    gold: M(kol.gold, { side: THREE.DoubleSide }),
    goldDark: M(kol.goldDark, { side: THREE.DoubleSide }),
    inside: M(kol.inside, { side: THREE.BackSide }),
    pearl: M(kol.pearl),
    black: M(kol.black),
  };
  // w przebiegu konturu (obraz.js) zwykły MeshNormalMaterial rysuje tylko przednie ściany – wnętrze czar (cienka
  // powierzchnia) znikało i kontury rzeczy za instrumentem prześwitywały; dwustronny materiał normalnych zasłania je
  const normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const mesh = (geo, m, parent) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    o.receiveShadow = true;
    o.userData.normalMat = normalMat;
    parent.add(o);
    return o;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);

  /** rura wzdłuż krzywej, promień zmienny: rad(u), u = 0..1 */
  function tube(points, rad, parent, m = mat.gold, segs = 64, radial = 12) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const p = geo.attributes.position;
    const c = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      curve.getPointAt(i / segs, c);
      const r = typeof rad === 'function' ? rad(i / segs) : rad;
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    geo.computeBoundingSphere();
    mesh(geo, m, parent);
    return curve;
  }
  /** czara: profil obrotowy od r0 do r1 na długości len, ustawiona w punkcie p w kierunku dir; zwraca grupę (do „dmuchania”) */
  function bell(p, dir, len, r0, r1, parent, pow = 3.2) {
    const pts = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push(new THREE.Vector2(r0 + (r1 - r0) * Math.pow(u, pow), u * len));
    }
    pts.push(new THREE.Vector2(r1 + 0.008, len + 0.004)); // wywinięty brzeg
    const g = new THREE.Group();
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    parent.add(g);
    const geo = new THREE.LatheGeometry(pts, 28);
    mesh(geo, mat.gold, g);
    const inner = mesh(geo, mat.inside, g); // ciemne wnętrze czary
    inner.scale.setScalar(0.97);
    const mouth = new THREE.Object3D(); // wylot (nutki)
    mouth.position.set(0, len, 0);
    g.add(mouth);
    return { g, mouth, len };
  }
  const cyl = (r, h, m, parent, x, y, z, rt = r) => {
    const o = mesh(new THREE.CylinderGeometry(rt, r, h, 16), m, parent);
    o.position.set(x, y, z);
    return o;
  };

  // ------------------------------------------------------------ trąbka: rura wiodąca, pętla pod spodem, 3 wentyle, czara do przodu
  function buildTrumpet() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const r = 0.012;
    tube([V(0, 0, -0.34), V(0, 0, -0.2), V(0, 0, 0.02), V(0, -0.045, 0.075), V(0, -0.088, 0.02), V(0, -0.088, -0.16), V(0, -0.04, -0.215), V(0, 0.045, -0.16), V(0, 0.045, 0.06), V(0, 0.045, 0.1)], r, body);
    const b = bell(V(0, 0.045, 0.098), V(0, 0, 1), 0.24, r, 0.085, body);
    // ustnik
    cyl(0.006, 0.05, mat.gold, body, 0, 0, -0.36, 0.016).rotation.x = Math.PI / 2;
    // wentyle z tłoczkami (perłowe guziki)
    const pistons = [];
    for (const z of [-0.075, -0.03, 0.015]) {
      cyl(0.017, 0.14, mat.gold, body, 0, -0.03, z);
      const pis = new THREE.Group();
      pis.position.set(0, 0.045, z);
      body.add(pis);
      cyl(0.004, 0.05, mat.goldDark, pis, 0, 0.025, 0);
      cyl(0.016, 0.012, mat.pearl, pis, 0, 0.055, 0);
      pistons.push(pis);
    }
    return { root, body, bells: [b], pistons, axis: 'z' };
  }

  // ------------------------------------------------------------ saksofon: szyjka z ustnikiem, stożkowy korpus w „J”, czara w górę i do przodu, klapy
  function buildSax() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const path = [V(0, 0.6, -0.03), V(0, 0.4, -0.02), V(0, 0.18, -0.01), V(0, 0.07, 0.02), V(0, 0.05, 0.08), V(0, 0.1, 0.14), V(0, 0.2, 0.16)];
    const curve = tube(path, (u) => 0.018 + 0.03 * Math.pow(u, 1.1), body, mat.gold, 80, 16);
    const end = curve.getPointAt(1);
    const dir = curve.getTangentAt(1).multiplyScalar(0.6).add(V(0, 0, 0.8));
    const b = bell(end, dir, 0.12, 0.048, 0.075, body, 2.2);
    // szyjka i ustnik
    tube([V(0, 0.6, -0.03), V(0, 0.68, -0.04), V(0, 0.72, -0.1), V(0, 0.71, -0.17)], 0.011, body);
    const mp = cyl(0.007, 0.06, mat.black, body, 0, 0.705, -0.2, 0.012);
    mp.rotation.x = Math.PI / 2 + 0.15;
    // klapy na przodzie korpusu
    const keys = [];
    for (let i = 0; i < 7; i++) {
      const u = 0.12 + i * 0.075;
      const p = curve.getPointAt(u);
      const rr = 0.018 + 0.03 * Math.pow(u, 1.1);
      const k = new THREE.Group();
      k.position.set(p.x, p.y, p.z + rr + 0.004);
      body.add(k);
      const d = cyl(0.013, 0.008, mat.pearl, k, 0, 0, 0.006);
      d.rotation.x = Math.PI / 2;
      const s = cyl(0.016, 0.004, mat.gold, k, 0, 0, 0);
      s.rotation.x = Math.PI / 2;
      keys.push(k);
    }
    return { root, body, bells: [b], pistons: keys, axis: 'y' };
  }

  // ------------------------------------------------------------ puzon: sekcja czary (rura do tyłu i w dół), suwak z kabłąkiem do przodu
  function buildTrombone() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const r = 0.012;
    // sekcja czary: czara z przodu na górze, rura do tyłu, łuk w dół, do przodu w dolną rurę suwaka
    tube([V(0, 0.07, 0.02), V(0, 0.07, -0.3), V(0, 0.06, -0.42), V(0, 0.0, -0.47), V(0, -0.06, -0.42), V(0, -0.07, -0.3), V(0, -0.07, -0.18)], r, body);
    const b = bell(V(0, 0.07, 0.018), V(0, 0, 1), 0.34, r, 0.1, body, 3.4);
    // stałe rury suwaka
    const inner = (y) => {
      const o = cyl(0.009, 0.42, mat.gold, body, 0, y, 0.0);
      o.rotation.x = Math.PI / 2;
    };
    inner(-0.02);
    inner(-0.07);
    cyl(0.006, 0.05, mat.gold, body, 0, -0.02, -0.235, 0.015).rotation.x = Math.PI / 2; // ustnik
    // poprzeczka
    cyl(0.005, 0.05, mat.goldDark, body, 0, -0.045, -0.15);
    // ruchomy suwak: zewnętrzne rury + kabłąk
    const slide = new THREE.Group();
    body.add(slide);
    for (const y of [-0.02, -0.07]) {
      const o = cyl(0.012, 0.44, mat.gold, slide, 0, y, 0.2);
      o.rotation.x = Math.PI / 2;
    }
    tube([V(0, -0.02, 0.42), V(0, -0.02, 0.44), V(0, -0.045, 0.465), V(0, -0.07, 0.44), V(0, -0.07, 0.42)], 0.012, slide, mat.gold, 24, 10);
    cyl(0.005, 0.05, mat.goldDark, slide, 0, -0.045, 0.1); // uchwyt suwaka
    return { root, body, bells: [b], slide, pistons: [], axis: 'z' };
  }

  const KINDS = [
    // bokiem do widowni (profil najczytelniejszy), czary w stronę diwy i trochę do przodu
    { key: 'trabka', build: buildTrumpet, rot: [0, -1.42, 0], scale: 1.45 },
    { key: 'saks', build: buildSax, rot: [0, -1.4, 0.1], scale: 1.4 },
    { key: 'puzon', build: buildTrombone, rot: [0, -1.45, 0], scale: 1.3 },
  ];
  const inst = KINDS.map((K, i) => {
    const o = K.build();
    o.key = K.key;
    o.base = V(...DETY[K.key]);
    o.rot0 = K.rot;
    o.root.scale.setScalar(K.scale);
    o.phase = i * 1.7;
    group.add(o.root);
    const act = data?.act?.[K.key] ?? [];
    o.act = (t) => {
      const f = t * (data?.fps ?? 30);
      const k = Math.floor(f);
      if (k < 0 || k >= act.length - 1) return 0;
      return act[k] + (act[k + 1] - act[k]) * (f - k);
    };
    return o;
  });

  // ------------------------------------------------------------ moc grania ze znaczników (panel dety-panel.js)
  // marks: [{ t, moc: 'normal' | 'mocno' | 'bardzo' }] – moc obowiązuje do następnego znacznika, przed pierwszym normal.
  // Poziom 0 / 1 / 2: przy wzroście dojście w 0,06 s (pełna moc dokładnie w chwili znacznika), przy spadku wygasanie 0,3 s.
  const LVL = { normal: 0, mocno: 1, bardzo: 2 };
  // czestosc – jak często czary „pompują” poza atakami z nagrania: 0 = tylko ataki, 0.5 = co 2 beaty, 1 = co beat,
  // 2 = co pół beatu (tylko gdy sekcja gra: mocno / bardzo mocno)
  const P = { bujanie: 1, dmuchanie: 1, czestosc: 1, nutki: true };
  let marks = [];
  let rawMarks = [];
  const levelAt = (t) => {
    let L = 0;
    for (const m of marks) if (m.t <= t) L = m.lvl;
    return L;
  };
  const gate = (t) => {
    let g = 0;
    let prev = 0;
    for (const m of marks) {
      const up = m.lvl > prev;
      const r0 = up ? m.t - 0.06 : m.t;
      const r1 = up ? m.t : m.t + 0.3;
      if (t >= r1) g = m.lvl;
      else {
        if (t > r0) g = prev + (m.lvl - prev) * ((t - r0) / (r1 - r0));
        break;
      }
      prev = m.lvl;
    }
    return g;
  };
  /** nowa lista znaczników → ataki i nutki każdego instrumentu przeliczone od nowa */
  function setMarks(list = rawMarks) {
    rawMarks = list;
    marks = list
      .filter((m) => m.moc in LVL)
      .map((m) => ({ t: m.t, lvl: LVL[m.moc] }))
      .sort((a, b) => a.t - b.t);
    // wzrosty mocy = wspólne „dmuchnięcie” całej sekcji
    const rises = [];
    let prev = 0;
    for (const m of marks) {
      if (m.lvl > prev) rises.push(m.t);
      prev = m.lvl;
    }
    for (const o of inst) {
      o.gate = gate;
      // ataki: automatyczne tylko tam, gdzie sekcja gra (mocno / bardzo mocno), plus wzrosty mocy
      const hs = (data?.ataki?.[o.key] ?? []).filter((h) => levelAt(h + 0.05) > 0);
      for (const r of rises) if (!hs.some((h) => Math.abs(h - r) < 0.12)) hs.push(r);
      hs.sort((a, b) => a - b);
      o.hits = hs;
      // nutki: ataki + beaty (przy „bardzo mocno” każdy beat, przy „mocno” gdy rejestr gra głośno)
      const em = [...hs];
      for (const b of beats) {
        if (hs.some((h) => Math.abs(h - b) < 0.2)) continue;
        const L = levelAt(b);
        if (L >= 2 || (L >= 1 && o.act(b) > 0.45)) em.push(b);
      }
      em.sort((a, b) => a - b);
      o.emit = em.filter((x, j) => j === 0 || x - em[j - 1] > 0.18);
      // pompowanie czar: ataki z nagrania (pełna siła) + siatka beatów wg `czestosc` (siła wg mocy sekcji)
      const pf = hs.map((h) => [h, 1]);
      const n = P.czestosc;
      if (n > 0) {
        for (let k = 0; k < beats.length - 1; k++) {
          if (n < 1 && k % Math.round(1 / n)) continue;
          const steps = Math.max(1, Math.round(n));
          for (let q = 0; q < steps; q++) {
            const tb = beats[k] + ((beats[k + 1] - beats[k]) * q) / steps;
            const L = levelAt(tb);
            if (L > 0 && !hs.some((h) => Math.abs(h - tb) < 0.08)) pf.push([tb, (q ? 0.4 : 0.55) * L]);
          }
        }
      }
      pf.sort((x, y) => x[0] - y[0]);
      o.puffT = pf.map((x) => x[0]);
      o.puffW = pf.map((x) => x[1]);
    }
  }
  setMarks([]);

  // ------------------------------------------------------------ nutki
  const noteTex = [1, 2].map((kind) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    drawNote(c.getContext('2d'), 128, 128, kind);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    textures.push(tx);
    return tx;
  });
  const NFLY = 8;
  const LIFE = 1.5;
  for (const o of inst) {
    o.fly = [];
    for (let i = 0; i < NFLY; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex[i % 2], color: new THREE.Color(0xffd27a).multiplyScalar(1.15), transparent: true, depthWrite: false }));
      sp.visible = false;
      group.add(sp);
      noInk.push(sp);
      o.fly.push(sp);
    }
  }

  /** ostatni atak przed t (indeks) */
  const lastIdx = (arr, t) => {
    let lo = 0;
    let hi = arr.length - 1;
    let j = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] <= t) {
        j = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return j;
  };

  const tmp = new THREE.Vector3();
  const tmpD = new THREE.Vector3();
  function update(t) {
    const b = beatPos(t);
    for (const o of inst) {
      // siła grania: poziom sekcji (0 poza, 1 mocno, 2 bardzo mocno) × głośność rejestru z nagrania
      const g = o.gate(t);
      const a = g * (0.55 + 0.45 * Math.min(1, o.act(t) * 1.2));
      const j = lastIdx(o.hits, t);
      const since = j >= 0 ? t - o.hits[j] : 99;
      const kick = Math.exp(-since * 7) * (since < 99 ? 1 : 0) * Math.max(1, g * 0.8); // świeży atak → 0
      // lewitowanie; poza sekcjami lekki podskok do beatu (ląduje na beacie), w sekcjach bujanie na beat,
      // czara w górę („dmucha”) i odrzut na ataku
      const sw = Math.sin(Math.PI * b + o.phase);
      const quiet = 1 - Math.min(1, g);
      const fb = b - Math.floor(b);
      const hop = 1 - (2 * fb - 1) * (2 * fb - 1); // 0 na beacie, szczyt między beatami
      o.root.position.copy(o.base);
      o.root.position.y += 0.02 * Math.sin(t * 1.3 + o.phase) + (0.03 * hop * quiet + 0.02 * a * Math.abs(sw)) * P.bujanie;
      o.root.position.z += -0.02 * kick * P.dmuchanie;
      o.root.rotation.set(o.rot0[0] - (0.13 * a + 0.06 * kick) * P.dmuchanie, o.rot0[1] + 0.04 * Math.sin(t * 0.7 + o.phase), o.rot0[2] + (0.02 * quiet * Math.sin(Math.PI * b) + 0.05 * a * sw) * P.bujanie);
      if (o.key === 'saks') o.root.rotation.x = o.rot0[0] + (0.08 * a + 0.05 * kick) * P.dmuchanie; // saks odchyla się do tyłu (czara wyżej)
      // czara: rozdyma się na atakach (kreskówkowe „dmuchnięcie”)
      const jp = lastIdx(o.puffT, t);
      const sp = jp >= 0 ? t - o.puffT[jp] : 99;
      const puff = sp < 0.5 ? Math.min(1.2, o.puffW[jp]) * Math.exp(-sp * 7) * Math.cos(sp * 18) : 0;
      for (const bl of o.bells) {
        const s = 1 + Math.min(0.6, 0.3 * puff + 0.05 * a) * P.dmuchanie;
        bl.g.scale.set(s, 1 + (s - 1) * 0.5, s);
      }
      // wentyle / klapy: wzór z numeru ataku, wciśnięte przez chwilę po ataku
      o.pistons.forEach((p, i) => {
        const on = j >= 0 && hash(j * 3.1 + i + o.phase) > 0.45 && since < 0.35 && a > 0.15;
        const d = on ? Math.min(1, since / 0.03) : 0;
        if (o.axis === 'z') p.position.y = 0.045 - 0.022 * d;
        else p.scale.setScalar(1 - 0.35 * d);
      });
      // suwak puzonu: każda nuta (atak) to inna pozycja, przejazd szybki, potem trzyma
      if (o.slide) {
        const pos = (k) => (k < 0 ? 0 : 0.05 + 0.25 * hash(k * 7.3));
        const prev = pos(j - 1);
        const cur = a > 0.1 ? pos(j) : 0;
        const u = Math.min(1, since / 0.12);
        o.slide.position.z = prev + (cur - prev) * (u * u * (3 - 2 * u));
      }
    }
    group.updateMatrixWorld(true);
    // nutki z czar
    for (const o of inst) {
      let n = 0;
      if (P.nutki) {
        const bl = o.bells[0];
        let i = lastIdx(o.emit, t);
        for (; i >= 0 && n < NFLY; i--) {
          const t0 = o.emit[i];
          const age = t - t0;
          if (age > LIFE) break;
          const sp = o.fly[n++];
          const h1 = hash(t0 + o.phase);
          const h2 = hash(t0 * 1.7 + 3.3);
          // wylot i kierunek czary w układzie grupy
          group.worldToLocal(bl.mouth.getWorldPosition(tmp));
          group.worldToLocal(bl.g.getWorldPosition(tmpD));
          tmpD.subVectors(tmp, tmpD).normalize();
          const out = 0.25 * (1 - Math.exp(-age * 3));
          sp.position.set(
            tmp.x + tmpD.x * out + (h1 - 0.5) * 0.25 * age + Math.sin(age * 5 + h2 * 6) * 0.04,
            tmp.y + tmpD.y * out + age * 0.45,
            tmp.z + tmpD.z * out * 0.6 + h2 * 0.1,
          );
          const pop = Math.min(1, age / 0.12);
          const sc = (0.1 + 0.04 * h2) * (pop < 1 ? pop * 1.3 : 1 + 0.08 * Math.sin(age * 12));
          sp.scale.set(sc, sc, 1);
          sp.material.rotation = Math.sin(age * 6 + h1 * 9) * 0.35;
          sp.material.opacity = Math.min(1, (LIFE - age) / 0.5);
          sp.visible = true;
        }
      }
      for (; n < NFLY; n++) o.fly[n].visible = false;
    }
  }

  function dispose() {
    textures.forEach((x) => x.dispose());
    geos.forEach((g) => g.dispose());
    normalMat.dispose();
  }

  // level(t) – moc sekcji 0..2 (płynnie, jak w samym graniu), np. dla żarówek wachlarza nad sceną
  return { group, noInk, update, dispose, setMarks, params: P, level: gate };
}
