// Pianola, która gra sama – kreskówkowo przerysowana (lata 20./30.): klawisze wciskają się wg nut z muzyki
// (dane/pianino.json ze scripts/nuty.py), skrzynia podskakuje i zgniata się na uderzeniach (bas → przechył w lewo,
// góra → w prawo), klapa kłapie na akordach, rolka papieru z dziurkami (te same nuty) przesuwa się nad listwą,
// pedały pompują same, metronom chodzi w rytm, z wnętrza wylatują nutki. Wszystko liczone z czasu t.
// Układ lokalny: podłoga y = 0, przód pianoli w stronę +z, szerokość ok. 1.4.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETA } from './paleta.js';

const LO = 36; // C2
const HI = 96; // C7 – 61 klawiszy; nuty spoza zakresu przenoszone o oktawy
const BLACK = [1, 3, 6, 8, 10];
const isBlack = (m) => BLACK.includes(((m % 12) + 12) % 12);
const fold = (m) => {
  while (m < LO) m += 12;
  while (m > HI) m -= 12;
  return m;
};

/** Ołówkowy rysunek nutki na canvasie (bez fontów): 1 = ósemka, 2 = dwie ósemki z belką */
export function drawNote(g, w, h, kind) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.lineWidth = w * 0.07;
  g.lineCap = 'round';
  const head = (x, y) => {
    g.save();
    g.translate(x, y);
    g.rotate(-0.45);
    g.beginPath();
    g.ellipse(0, 0, w * 0.13, w * 0.095, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  if (kind === 1) {
    head(w * 0.38, h * 0.76);
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.74);
    g.lineTo(w * 0.5, h * 0.14);
    g.quadraticCurveTo(w * 0.78, h * 0.3, w * 0.74, h * 0.52);
    g.stroke();
  } else {
    head(w * 0.22, h * 0.8);
    head(w * 0.7, h * 0.72);
    g.beginPath();
    g.moveTo(w * 0.34, h * 0.78);
    g.lineTo(w * 0.34, h * 0.24);
    g.moveTo(w * 0.82, h * 0.7);
    g.lineTo(w * 0.82, h * 0.16);
    g.stroke();
    g.lineWidth = w * 0.1;
    g.beginPath();
    g.moveTo(w * 0.32, h * 0.24);
    g.lineTo(w * 0.84, h * 0.16);
    g.stroke();
  }
}

/**
 * @param notes [[t, midi, v, dur], ...]
 * @param opts { grad – gradient toon, beatPos(t) – opcjonalnie (metronom, pedały) }
 */
export function createPianola(THREE, { notes = [], grad, beatPos = (t) => t / 0.4 } = {}) {
  const group = new THREE.Group(); // ustawiana przez klub
  const body = new THREE.Group(); // podskakuje i zgniata się (pivot na podłodze)
  group.add(body);
  const noInk = [];
  const textures = [];
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  const kol = PALETA.pianola; // kolory ról (paleta.js, ⚙ → Kolory)
  const mat = {
    wood: M(kol.wood),
    woodDark: M(kol.woodDark),
    gold: M(kol.gold),
    goldDark: M(kol.goldDark),
    white: M(kol.white),
    black: M(kol.black),
    felt: M(kol.felt),
    shade: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb460).multiplyScalar(1.7), side: THREE.DoubleSide }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd090).multiplyScalar(3) }),
  };
  const mesh = (geo, m, parent = body) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const rbox = (w, h, d, m, x, y, z, parent = body, r = 0.02) => {
    const o = mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, parent);
    o.position.set(x, y, z);
    return o;
  };

  // ------------------------------------------------------------ skrzynia
  const W = 1.4;
  rbox(W, 0.6, 0.5, mat.wood, 0, 0.38, 0, body, 0.03); // dół
  rbox(W + 0.04, 0.7, 0.42, mat.wood, 0, 1.06, -0.05, body, 0.04); // góra
  rbox(W + 0.1, 0.06, 0.5, mat.woodDark, 0, 1.43, -0.05, body, 0.025); // gzyms
  rbox(W + 0.02, 0.04, 0.47, mat.gold, 0, 1.39, -0.05, body, 0.01);
  // płycina dolna z wachlarzem Art Deco (złote promienie)
  rbox(0.9, 0.38, 0.02, mat.woodDark, 0, 0.36, 0.255, body, 0.01);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.12 + (0.76 * i) / 6);
    const ray = rbox(0.018, 0.2, 0.01, mat.gold, Math.cos(a) * 0.1, 0.22 + Math.sin(a) * 0.1, 0.27, body, 0.004);
    ray.rotation.z = a - Math.PI / 2;
  }
  const fan = mesh(new THREE.CircleGeometry(0.07, 20, 0, Math.PI), mat.gold);
  fan.position.set(0, 0.2, 0.268);
  // nogi przednie – pękate tralki (przerysowane)
  const legGeo = new THREE.LatheGeometry(
    [
      [0.0, 0.0],
      [0.06, 0.0],
      [0.065, 0.04],
      [0.045, 0.1],
      [0.085, 0.25],
      [0.09, 0.33],
      [0.05, 0.47],
      [0.06, 0.56],
      [0.0, 0.57],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  for (const s of [-1, 1]) {
    const leg = mesh(legGeo, mat.woodDark);
    leg.position.set(s * 0.66, 0.08, 0.44);
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 18).rotateX(Math.PI / 2), mat.gold);
    ring.position.set(s * 0.66, 0.4, 0.44);
  }
  // kółeczka
  for (const [x, z] of [
    [-0.62, -0.18],
    [0.62, -0.18],
    [-0.66, 0.44],
    [0.66, 0.44],
  ]) {
    const w = mesh(new THREE.SphereGeometry(0.045, 12, 8), mat.goldDark);
    w.position.set(x, 0.045, z);
  }
  // łoże klawiatury, policzki, listwa
  rbox(W + 0.06, 0.07, 0.32, mat.wood, 0, 0.685, 0.36, body, 0.015);
  rbox(W + 0.06, 0.03, 0.02, mat.gold, 0, 0.67, 0.52, body, 0.006);
  for (const s of [-1, 1]) rbox(0.07, 0.11, 0.34, mat.woodDark, s * 0.69, 0.76, 0.36, body, 0.02);
  rbox(W - 0.08, 0.05, 0.04, mat.felt, 0, 0.745, 0.205, body, 0.01); // filc za klawiszami

  // ------------------------------------------------------------ klawisze
  const keyTop = 0.72;
  const zBack = 0.22;
  const span = W - 0.17;
  const nWhite = [...Array(HI - LO + 1)].filter((_, i) => !isBlack(LO + i)).length;
  const kw = span / nWhite;
  const whiteGeo = new THREE.BoxGeometry(kw * 0.9, 0.03, 0.27).translate(0, 0.015, 0.135);
  const blackGeo = new THREE.BoxGeometry(kw * 0.56, 0.035, 0.16).translate(0, 0.045, 0.08);
  const keys = []; // index = midi - LO: { pivot, black, notes: [[t0, t1, v]] }
  let wi = 0;
  for (let m = LO; m <= HI; m++) {
    const black = isBlack(m);
    const pivot = new THREE.Group();
    const x = black ? -span / 2 + wi * kw : -span / 2 + (wi + 0.5) * kw;
    pivot.position.set(x, keyTop, zBack);
    body.add(pivot);
    const k = mesh(black ? blackGeo : whiteGeo, black ? mat.black : mat.white, pivot);
    k.castShadow = false;
    keys.push({ pivot, black, notes: [] });
    if (!black) wi++;
  }
  for (const [t, m, v, d] of notes) keys[fold(m) - LO].notes.push([t, t + d, v]);
  keys.forEach((k) => k.notes.sort((a, b) => a[0] - b[0]));

  // uderzenia (nuty z tej samej chwili razem): [t, siła, środek wysokości]
  const hits = [];
  for (const [t, m, v] of notes) {
    const last = hits[hits.length - 1];
    if (last && Math.abs(last[0] - t) < 0.02) {
      last[1] += v;
      last[3] += m * v;
    } else hits.push([t, v, 0, m * v]);
  }
  hits.forEach((h) => (h[2] = h[3] / h[1]));
  const firstHit = (t) => {
    let lo = 0;
    let hi = hits.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (hits[mid][0] < t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  // ------------------------------------------------------------ okienko z rolką papieru
  const RW = 0.74;
  const RH = 0.34;
  const rollC = document.createElement('canvas');
  rollC.width = 256;
  rollC.height = 128;
  const rollG = rollC.getContext('2d');
  const rollTex = new THREE.CanvasTexture(rollC);
  rollTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(rollTex);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH), new THREE.MeshBasicMaterial({ map: rollTex, color: 0xd8c8a8 }));
  paper.position.set(0, 1.06, 0.164);
  body.add(paper);
  rbox(RW + 0.1, RH + 0.1, 0.02, mat.woodDark, 0, 1.06, 0.15, body, 0.01);
  for (const [w, h, x, y] of [
    [RW + 0.08, 0.025, 0, RH / 2 + 0.03],
    [RW + 0.08, 0.025, 0, -RH / 2 - 0.03],
    [0.025, RH + 0.08, RW / 2 + 0.03, 0],
    [0.025, RH + 0.08, -RW / 2 - 0.03, 0],
  ])
    rbox(w, h, 0.03, mat.gold, x, 1.06 + y, 0.17, body, 0.008);
  // szpule i listwa odczytu
  const spools = [];
  for (const y of [RH / 2 - 0.02, -RH / 2 + 0.035]) {
    const sp = mesh(new THREE.CylinderGeometry(0.03, 0.03, RW - 0.04, 16).rotateZ(Math.PI / 2), mat.white);
    sp.position.set(0, 1.06 + y, 0.18);
    spools.push(sp);
  }
  const bar = rbox(RW - 0.02, 0.022, 0.025, mat.goldDark, 0, 1.06 - RH / 2 + 0.085, 0.185, body, 0.006);
  bar.castShadow = false;
  const SPEED = 55; // px rolki na sekundę
  const BAR_Y = 128 - 34; // listwa na rysunku (px od góry)
  const keyX = (m) => {
    const i = fold(m) - LO;
    return 10 + (i / (HI - LO)) * 236;
  };
  function drawRoll(t) {
    const g = rollG;
    g.fillStyle = '#efe3c6';
    g.fillRect(0, 0, 256, 128);
    // włókna papieru i znaki co takt (przesuwają się z rolką)
    g.strokeStyle = 'rgba(120,90,50,0.25)';
    g.lineWidth = 1;
    const off = (t * SPEED) % 32;
    for (let y = -32 + off; y < 128; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    g.fillStyle = '#1b1210';
    const tMin = t - (128 - BAR_Y) / SPEED;
    const tMax = t + BAR_Y / SPEED;
    keys.forEach((k, ki) => {
      for (const [t0, t1] of k.notes) {
        if (t1 < tMin || t0 > tMax) continue;
        const y1 = BAR_Y - (t0 - t) * SPEED;
        const y0 = BAR_Y - (t1 - t) * SPEED;
        const x = keyX(LO + ki);
        g.fillRect(x - 1.6, y0, 3.2, Math.max(3, y1 - y0));
      }
    });
    // listwa odczytu
    g.fillStyle = 'rgba(60,40,20,0.35)';
    g.fillRect(0, BAR_Y - 1, 256, 3);
    rollTex.needsUpdate = true;
  }

  // ------------------------------------------------------------ klapa (kłapie na akordach)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.465, -0.27);
  body.add(lidPivot);
  rbox(W + 0.08, 0.035, 0.46, mat.wood, 0, 0.0175, 0.23, lidPivot, 0.012);
  rbox(W + 0.08, 0.012, 0.02, mat.gold, 0, 0.02, 0.46, lidPivot, 0.004);

  // ------------------------------------------------------------ metronom i lampka na klapie
  const metro = new THREE.Group();
  metro.position.set(0.42, 0.035, 0.18);
  lidPivot.add(metro);
  const pyr = mesh(new THREE.ConeGeometry(0.075, 0.22, 4).rotateY(Math.PI / 4), mat.woodDark, metro);
  pyr.position.y = 0.11;
  pyr.scale.z = 0.7;
  const pend = new THREE.Group();
  pend.position.set(0, 0.03, 0.03);
  metro.add(pend);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2), mat.gold, pend).position.y = 0.1;
  mesh(new THREE.BoxGeometry(0.03, 0.025, 0.012), mat.gold, pend).position.y = 0.14;
  const lamp = new THREE.Group();
  lamp.position.set(-0.45, 0.035, 0.15);
  lidPivot.add(lamp);
  mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.03, 16), mat.gold, lamp).position.y = 0.015;
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18), mat.gold, lamp).position.y = 0.11;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.09, 20, 1, true), mat.shade);
  shade.position.y = 0.21;
  lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), mat.bulb);
  bulb.position.y = 0.19;
  lamp.add(bulb);
  const lampLight = new THREE.PointLight(0xffb468, 2.4, 2.6, 2);
  lampLight.position.set(0, 0.2, 0.05);
  lamp.add(lampLight);

  // ------------------------------------------------------------ pedały (pianola – pompowane… przez nikogo)
  const pedals = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.14, 0.12, 0.25);
    body.add(p);
    rbox(0.09, 0.03, 0.16, mat.gold, 0, 0, 0.08, p, 0.012);
    pedals.push(p);
  }

  // ------------------------------------------------------------ nutki wylatujące spod klapy
  const noteTex = [1, 2].map((kind) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    drawNote(c.getContext('2d'), 128, 128, kind);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    textures.push(tx);
    return tx;
  });
  const flyHits = hits.filter((h, i) => h[1] > 1.6 && (i === 0 || h[0] - hits[i - 1][0] > 0.05));
  const NFLY = 14;
  const fly = [];
  for (let i = 0; i < NFLY; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex[i % 2], color: new THREE.Color(0xffd27a).multiplyScalar(1.15), transparent: true, depthWrite: false }));
    sp.visible = false;
    group.add(sp);
    noInk.push(sp);
    fly.push(sp);
  }
  const hash = (x) => {
    const s = Math.sin(x * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const LIFE = 1.6;

  // ------------------------------------------------------------ czas
  const P = { skok: 1, klapa: 1, nutki: true };
  function update(t) {
    // klawisze
    for (const k of keys) {
      let d = 0;
      const ns = k.notes;
      // ostatnia nuta, która już się zaczęła
      let j = -1;
      let lo = 0;
      let hi = ns.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (ns[mid][0] <= t) {
          j = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      if (j >= 0) {
        const [t0, t1, v] = ns[j];
        if (t < t1) d = Math.min(1, (t - t0) / 0.025) * (0.7 + 0.3 * v);
        else {
          const r = t - t1;
          d = Math.exp(-r * 14) * Math.cos(r * 30); // puszczony: odbija się ponad spoczynek (ujemne)
          d = Math.max(-0.7, d);
        }
      }
      k.pivot.rotation.x = d * (k.black ? 0.16 : 0.12);
    }
    // uderzenia → zgniecenie, podskok, przechył, klapa
    let sq = 0;
    let tilt = 0;
    let lid = 0;
    for (let i = firstHit(t - 0.8); i < hits.length && hits[i][0] <= t; i++) {
      const [t0, a, mid] = hits[i];
      const dt = t - t0;
      const amp = Math.min(1, a / 3);
      const r = amp * Math.exp(-dt * 8) * Math.cos(dt * 22);
      sq += r;
      tilt += r * THREE.MathUtils.clamp((mid - 64) / 18, -1, 1);
      lid += amp * Math.exp(-dt * 7) * Math.sin(Math.min(Math.PI / 2, dt * 30));
    }
    sq *= P.skok;
    const s = 0.07 * THREE.MathUtils.clamp(sq, -1.4, 1.4);
    body.scale.set(1 + s * 0.7, 1 - s, 1 + s * 0.5);
    body.position.y = Math.max(0, -s) * 1.3;
    body.rotation.z = -0.06 * THREE.MathUtils.clamp(tilt * P.skok, -1.2, 1.2);
    body.position.y += Math.abs(body.rotation.z) * 0.7; // przechył na krawędzi, nie pod podłogę
    body.updateMatrix();
    lidPivot.rotation.x = -(0.03 + 0.42 * Math.min(1, lid * 0.6) * P.klapa);
    // metronom i pedały na beat
    const b = beatPos(t);
    pend.rotation.z = 0.55 * Math.sin(Math.PI * b);
    pedals.forEach((p, i) => (p.rotation.x = 0.22 * Math.max(0, Math.sin(Math.PI * (b + i)))));
    spools.forEach((sp, i) => (sp.rotation.x = t * (i ? -2.2 : -1.6)));
    drawRoll(t);
    // nutki: z ostatnich mocnych uderzeń, każda z własnym torem (hash z czasu uderzenia)
    let n = 0;
    if (P.nutki) {
      let i = flyHits.length - 1;
      while (i >= 0 && flyHits[i][0] > t) i--;
      for (; i >= 0 && n < NFLY; i--) {
        const [t0, a, mid] = flyHits[i];
        const age = t - t0;
        if (age > LIFE) break;
        const sp = fly[n++];
        const h1 = hash(t0);
        const h2 = hash(t0 + 7.7);
        const side = THREE.MathUtils.clamp((mid - 64) / 24, -1, 1) * 0.35 + (h1 - 0.5) * 0.6;
        sp.position.set(side + Math.sin(age * 5 + h2 * 6) * 0.06 + side * age * 0.35, 1.5 + age * 0.55 + Math.sin(age * 9) * 0.02, 0.05 + h2 * 0.2);
        sp.position.applyMatrix4(body.matrix);
        const pop = Math.min(1, age / 0.12);
        const sc = (0.13 + 0.05 * h2) * (pop < 1 ? pop * 1.3 : 1 + 0.08 * Math.sin(age * 12));
        sp.scale.set(sc, sc, 1);
        sp.material.rotation = Math.sin(age * 6 + h1 * 9) * 0.35;
        sp.material.opacity = Math.min(1, (LIFE - age) / 0.5) * Math.min(1, a / 2.2);
        sp.visible = true;
      }
    }
    for (; n < NFLY; n++) fly[n].visible = false;
  }

  function dispose() {
    textures.forEach((x) => x.dispose());
  }

  return { group, body, noInk, update, dispose, params: P, lampLight };
}
