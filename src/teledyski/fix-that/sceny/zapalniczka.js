// Scena pełnoekranowa „Zapalniczka” (zwrotka 1, wersy 3–4: „I do the heavy training… why the f… fire's hot”).
// Niemy film, czarno-biały: gość przy kawiarnianym stoliku pstryka zapalniczką (iskry na beat), płomień wyskakuje,
// tabliczka HOT wyjaśnia sprawę, gość kiwa głową… i i tak wyciąga gumowy palec. Na „fire's” wystrzał w górę,
// na „hot” lądowanie, dmuchanie na palec, przesłona się zamyka. Pod spodem napis jak w kinie niemym.
// Osobna scena i kamera, własny łańcuch obrazu (kontur + film w czerni i bieli). Ruch „na dwójki” – 12 kl./s.
// Gość w stylu gumowych rurek: ręce i nogi to rurki (makeHose) między punktami, dłoń może sięgnąć dowolnie daleko.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeHose, toonGradient } from '../diwa-rurki.js';
import { createPipeline } from '../obraz.js';
import { SERIF, cenzura } from '../napisy.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => {
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const lerp = (a, b, k) => a + (b - a) * k;
/** sprężynka: 0 → 1 z przestrzeleniem */
const spring = (x, f = 18, d = 6) => (x <= 0 ? 0 : 1 - Math.exp(-x * d) * Math.cos(x * f));

export function createZapalniczka(THREE, { renderer, LINES, wordTime, BEATS, li = 2 }) {
  const W = (l, w) => wordTime(l, w).start;
  const L2 = LINES[li];
  const L3 = LINES[li + 1];
  // ------------------------------------------------------------ oś czasu (ze słów)
  const T = {};
  T.start = L2.start - 0.1;
  T.flicks = BEATS.filter((b) => b > W(li, 'heavy') - 0.1 && b < W(li, 'cosmic') - 0.2);
  T.flame = BEATS.find((b) => b > W(li, 'cosmic') - 0.12);
  T.light = T.flame + 0.35; // płomień dotyka cygara – żarzy się
  T.putDown = T.flame + 0.7;
  T.sign = W(li + 1, 'yet');
  // ================= AKCJA – czasy w sekundach, jak w odtwarzaczu =================
  // Dla porównania: tabliczka HOT wyskakuje 21,97 · beaty: 22,18 / 22,57 / 22,96 / 23,38 / 23,80 / 24,24 · „hot” 24,94
  const AKCJA = {
    dotyk: 22.96, // palec w płomieniu (dociągane do najbliższego beatu); wcześniej niż ~22,9 nie zdąży kiwnąć nad tabliczką
  };
  // od dotyku akcja idzie po beatach: sięga beat wcześniej, wyskok i lądowanie zaraz po dotyku, potem macha do końca sceny
  const nearestBeat = (x) => BEATS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  T.touch = nearestBeat(AKCJA.dotyk);
  T.reach = BEATS.filter((b) => b < T.touch - 0.3).pop();
  T.read = Math.max(T.sign + 0.2, Math.min(W(li + 1, 'explaining'), T.reach - 0.35)); // kiwa głową nad tabliczką, zanim sięgnie
  T.land = BEATS.find((b) => b > T.touch + 0.75);
  T.launch = T.land - 0.5;
  T.end = W(li + 1, 'hot') + 0.75; // kadr trzymany chwilę po końcu wersu
  T.wave = T.land + 0.25; // łapka w górze – macha nią, żeby ostygła (do końca sceny)
  if (T.reach < T.sign + 0.45) console.warn('zapalniczka – AKCJA.dotyk za wcześnie: nie zdąży przeczytać tabliczki', T);
  // ================= KAMERA – czasy w sekundach, jak w odtwarzaczu (muszą iść po kolei) =================
  // Dla porównania: scena od 18,65 s · pstryknięcia 19,34 / 19,76 / 20,13 / 20,57 · płomień 20,97 ·
  // tabliczka HOT 21,97 · dotyk (AKCJA) 22,96 · „hot” 24,94 · koniec sceny ok. 25,7
  const KAMERA = {
    odjazdStart: 19.85, // do tej chwili zbliżenie na zapalniczkę (pierwsze pstryknięcia), potem odjazd
    odjazdKoniec: 20.95, // kamera w planie ogólnym – tuż przed płomieniem
  };
  if (!(T.start < KAMERA.odjazdStart && KAMERA.odjazdStart < KAMERA.odjazdKoniec)) console.warn('zapalniczka – KAMERA: czasy nie idą po kolei', KAMERA);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101010);
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 40);
  scene.add(camera);
  const grad = toonGradient(THREE, [0.35, 0.7, 1]);
  const textures = [];
  const M = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  const mat = {
    skin: M(0xe8ded2),
    suit: M(0x232325),
    shirt: M(0xf4f4f2),
    black: M(0x141414),
    glove: M(0xfafafa),
    wood: M(0x5e4a3a),
    cloth: M(0xefefec),
    metal: M(0xb8b8b8),
    eye: M(0xffffff),
    cigar: M(0x4a3a30),
  };
  const noInk = [];
  const mesh = (geo, m, parent, { cast = true } = {}) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const tex = (w, h, draw, rep) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...rep);
    }
    textures.push(t);
    return t;
  };

  // ------------------------------------------------------------ dekoracja: kawiarnia
  const set = new THREE.Group();
  scene.add(set);
  const wall = mesh(
    new THREE.PlaneGeometry(5, 3),
    M(0xffffff, {
      map: tex(512, 512, (g, w, h) => {
        // spokojna tapeta: ciemniejsza, pasy i kropki o małym kontraście – tło dla plamy światła i cienia
        g.fillStyle = '#7c7871';
        g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 64) {
          g.fillStyle = '#747069';
          g.fillRect(x, 0, 22, h);
        }
        g.fillStyle = '#858179';
        for (let y = 32; y < h; y += 64)
          for (let x = 43; x < w; x += 64) {
            g.beginPath();
            g.ellipse(x, y + ((x / 64) % 2) * 32, 6, 10, 0, 0, Math.PI * 2);
            g.fill();
          }
      }, [4, 2.4]),
    }),
    set,
    { cast: false },
  );
  wall.position.set(0, 1.5, -0.7);
  const wains = mesh(new THREE.BoxGeometry(5, 0.55, 0.04), M(0xa8a298), set); // jasna – ciemny frak ma się od niej odcinać
  wains.position.set(0, 0.275, -0.68);
  mesh(new THREE.BoxGeometry(5, 0.04, 0.07), M(0x2e2620), set).position.set(0, 0.56, -0.66);
  // obrazek na ścianie
  const frame = mesh(new RoundedBoxGeometry(0.42, 0.32, 0.03, 2, 0.01), M(0x2a2420), set);
  frame.position.set(-0.55, 1.2, -0.67);
  const pic = mesh(
    new THREE.PlaneGeometry(0.34, 0.24),
    M(0xffffff, {
      map: tex(256, 180, (g, w, h) => {
        g.fillStyle = '#d8d3ca';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#5a5550';
        g.beginPath(); // góry i księżyc
        g.moveTo(0, h);
        g.lineTo(70, 80);
        g.lineTo(120, 130);
        g.lineTo(180, 60);
        g.lineTo(w, h);
        g.fill();
        g.beginPath();
        g.arc(200, 40, 16, 0, Math.PI * 2);
        g.fill();
      }),
    }),
    set,
    { cast: false },
  );
  pic.position.set(-0.55, 1.2, -0.65);
  // podłoga w szachownicę
  const floor = mesh(
    new THREE.PlaneGeometry(5, 4).rotateX(-Math.PI / 2),
    M(0xffffff, {
      map: tex(256, 256, (g, w, h) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            g.fillStyle = (i + j) % 2 ? '#2a2a2a' : '#c8c4bc';
            g.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4);
          }
      }, [8, 6.4]),
    }),
    set,
    { cast: false },
  );
  floor.position.set(0, 0, 1.2);
  // krzesło (gięte)
  const chair = new THREE.Group();
  set.add(chair);
  mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), mat.wood, chair).position.set(0, 0.3, -0.02);
  for (const [x, z] of [
    [0.1, 0.08],
    [-0.1, 0.08],
    [0.1, -0.12],
    [-0.1, -0.12],
  ])
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3), mat.wood, chair).position.set(x, 0.15, z);
  const hoop = mesh(new THREE.TorusGeometry(0.12, 0.014, 8, 24, Math.PI), mat.wood, chair);
  hoop.position.set(0, 0.5, -0.16);
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.2), mat.wood, chair).position.set(s * 0.12, 0.4, -0.16);
  // stolik
  const table = new THREE.Group();
  table.position.set(0.04, 0, 0.36);
  set.add(table);
  mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 32), mat.wood, table).position.y = 0.45;
  const cloth = mesh(new THREE.CylinderGeometry(0.285, 0.31, 0.09, 32, 1, true), M(0xefefec, { side: THREE.DoubleSide }), table);
  cloth.position.y = 0.42;
  mesh(new THREE.CircleGeometry(0.285, 32).rotateX(-Math.PI / 2), mat.cloth, table).position.y = 0.462;
  mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42), mat.black, table).position.y = 0.21;
  mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.02, 20), mat.black, table).position.y = 0.01;
  const TABLE_Y = 0.463;
  // popielniczka
  const ash = mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.02, 16), mat.metal, table);
  ash.position.set(-0.15, TABLE_Y + 0.01, 0.05);

  // ------------------------------------------------------------ zapalniczka (płomień, iskry)
  const lighter = new THREE.Group();
  set.add(lighter);
  mesh(new RoundedBoxGeometry(0.036, 0.05, 0.02, 2, 0.005), mat.metal, lighter).position.y = 0.025; // jasna – w zbliżeniu z góry tło to czarny frak
  const lid = new THREE.Group();
  lid.position.set(0.018, 0.05, 0);
  lighter.add(lid);
  mesh(new RoundedBoxGeometry(0.036, 0.02, 0.02, 2, 0.005), mat.metal, lid).position.set(-0.018, 0.01, 0);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10).rotateX(Math.PI / 2), mat.black, lighter).position.set(-0.006, 0.056, 0);
  const flameGeo = new THREE.LatheGeometry(
    [...Array(14)].map((_, i) => {
      const u = i / 13;
      return new THREE.Vector2(Math.sin(Math.PI * Math.pow(u, 0.7)) * 0.5 * (1 - u * 0.55), u * 1.6);
    }),
    16,
  );
  const flame = new THREE.Group();
  flame.position.set(0, 0.058, 0);
  lighter.add(flame);
  // płomień żółty (nasycony – przechodzi przez filtr cz.-b.), środek jasny
  const fOut = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.36, 0.0) }));
  fOut.scale.setScalar(0.055);
  flame.add(fOut);
  const fIn = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.04) }));
  fIn.scale.setScalar(0.026);
  fIn.position.set(0, -0.002, 0.012);
  flame.add(fIn);
  // płomień = główne światło po zapaleniu: ciepły bursztyn (zostaje w cz.-b.) na twarzy od dołu, obrusie i ścianie.
  // Bez spadku 1/d² (decay 0) – przy 1/d² rzeczy tuż obok płomienia (palec, cygaro) przepalały kadr
  const FLAME_COLOR = 0xff8a00;
  const flameLight = new THREE.PointLight(FLAME_COLOR, 0, 2.0, 0);
  flameLight.position.y = 0.1;
  lighter.add(flameLight);
  const sparks = [];
  for (let i = 0; i < 10; i++) {
    // pomarańczowo-żółte (nasycone – zostają w cz.-b.) i jasne ponad próg poświaty
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.1, 0.05) }));
    sp.visible = false;
    lighter.add(sp);
    noInk.push(sp);
    sparks.push(sp);
  }

  // ------------------------------------------------------------ tabliczka HOT (wyskakuje ze stolika)
  const sign = new THREE.Group();
  sign.position.set(0.31, TABLE_Y, 0.27); // za zapalniczką, z dala od dłoni
  sign.rotation.y = -0.35;
  set.add(sign);
  const signStick = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.19), mat.wood, sign);
  signStick.position.set(0, 0.095, -0.012); // za kartą – nie wchodzi na napis
  mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.012, 16), mat.black, sign).position.set(0, 0.006, -0.012);
  const signCard = mesh(
    new RoundedBoxGeometry(0.2, 0.11, 0.01, 2, 0.006),
    [
      mat.cloth,
      mat.cloth,
      mat.cloth,
      mat.cloth,
      M(0xffffff, {
        map: tex(256, 140, (g, w, h) => {
          g.fillStyle = '#f2efe8';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = '#111';
          g.lineWidth = 7;
          g.strokeRect(8, 8, w - 16, h - 16);
          // czerwony napis i strzałka (zostają w kolorze), dopasowane do tabliczki
          const RED = '#d4161a';
          g.fillStyle = RED;
          g.beginPath(); // strzałka w lewo – na płomień
          g.moveTo(24, h / 2);
          g.lineTo(58, h / 2 - 22);
          g.lineTo(58, h / 2 + 22);
          g.fill();
          let px = 80;
          g.font = `bold ${px}px ${SERIF}`;
          const maxW = w - 66 - 26;
          while (g.measureText('HOT!').width > maxW) g.font = `bold ${(px -= 2)}px ${SERIF}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('HOT!', 66 + maxW / 2, h * 0.54);
        }),
      }),
      mat.cloth,
    ],
    sign,
  );
  signCard.position.y = 0.2;

  // ------------------------------------------------------------ gość (gumowe rurki)
  const guy = new THREE.Group();
  scene.add(guy);
  const torso = new THREE.Group(); // pivot w miednicy (na siedzisku)
  guy.add(torso);
  const body = mesh(new THREE.SphereGeometry(1, 28, 20), mat.suit, torso);
  body.scale.set(0.14, 0.17, 0.12);
  body.position.y = 0.15;
  const shirt = mesh(new THREE.CircleGeometry(1, 3), mat.shirt, torso);
  shirt.scale.set(0.055, 0.08, 1);
  shirt.rotation.z = Math.PI / 2 + Math.PI / 6;
  shirt.rotation.z = -Math.PI / 2;
  shirt.position.set(0, 0.255, 0.112);
  shirt.rotation.x = -0.35;
  const bow = new THREE.Group();
  bow.position.set(0, 0.29, 0.1);
  torso.add(bow);
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.ConeGeometry(0.022, 0.04, 4), mat.black, bow);
    w.rotation.z = (s * Math.PI) / 2;
    w.position.x = s * 0.018;
  }
  mesh(new THREE.SphereGeometry(0.01, 8, 6), mat.black, bow);
  for (const s of [-1, 1]) {
    const b = mesh(new THREE.SphereGeometry(0.008, 8, 6), mat.black, torso);
    b.position.set(0, 0.17 - s * 0.05 + 0.05, 0.12);
  }
  // głowa
  const head = new THREE.Group();
  head.position.y = 0.42;
  torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.17, 30, 22), mat.skin, head);
  skull.scale.set(1, 0.95, 0.92);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.035, 12, 8), mat.skin, head);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(s * 0.168, 0, -0.01);
  }
  const nose = mesh(new THREE.SphereGeometry(0.04, 16, 12), mat.skin, head);
  nose.position.set(0, -0.03, 0.16);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(s * 0.058, 0.04, 0.135);
    e.rotation.y = s * 0.3;
    head.add(e);
    const white = mesh(new THREE.SphereGeometry(1, 16, 12), mat.eye, e, { cast: false });
    white.scale.set(0.04, 0.058, 0.025);
    const pup = mesh(new THREE.SphereGeometry(1, 12, 8), mat.black, e, { cast: false });
    pup.scale.set(0.016, 0.026, 0.01);
    pup.position.z = 0.02;
    const brow = mesh(new THREE.CapsuleGeometry(0.008, 0.045, 4, 8).rotateZ(Math.PI / 2), mat.black, head, { cast: false });
    eyes.push({ s, e, white, pup, brow });
  }
  // wąs (szczoteczka) i cygaro
  const stache = mesh(new THREE.CapsuleGeometry(0.016, 0.07, 4, 10).rotateZ(Math.PI / 2), mat.black, head, { cast: false });
  stache.position.set(0, -0.075, 0.148);
  stache.scale.z = 0.6;
  const cigar = new THREE.Group();
  cigar.position.set(0.04, -0.1, 0.13);
  head.add(cigar);
  const cig = mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.13, 12).rotateX(Math.PI / 2).translate(0, 0, 0.065), mat.cigar, cigar);
  const cigTip = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 12).rotateX(Math.PI / 2), mat.black, cigar);
  cigTip.position.z = 0.13;
  void cig;
  const ember = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.04, 0.02) }); // głęboka czerwień – zostaje w kolorze
  const disposables = [ember];
  // melonik (osobno – umie odlecieć)
  const hat = new THREE.Group();
  guy.add(hat);
  const crown = mesh(new THREE.SphereGeometry(0.135, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.black, hat);
  crown.scale.set(1, 0.95, 1);
  const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 28), mat.black, hat);
  brim.scale.z = 0.9;
  const band = mesh(new THREE.CylinderGeometry(0.137, 0.137, 0.025, 24, 1, true), M(0x5a5a5a, { side: THREE.DoubleSide }), hat);
  band.position.y = 0.014;
  const HAT_ON = new THREE.Vector3(0, 0.13, -0.005); // w układzie głowy

  // dłoń schematyczna: mankiet + łapka (bez palców); „palec” = łapka wydłuża się, gdy sięga
  const makeHand = () => {
    const g = new THREE.Group();
    guy.add(g);
    const cuff = mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.03, 14), mat.glove, g);
    cuff.position.y = -0.005;
    const idx = new THREE.Group();
    idx.position.y = -0.02;
    g.add(idx);
    const mitt = mesh(new THREE.SphereGeometry(1, 16, 12), mat.glove, idx);
    mitt.scale.set(0.034, 0.05, 0.024);
    mitt.position.y = -0.045;
    return { g, idx };
  };
  const arms = { L: { s: 1, hand: makeHand(), hose: makeHose(THREE, 24, 10) }, R: { s: -1, hand: makeHand(), hose: makeHose(THREE, 24, 10) } };
  Object.values(arms).forEach((a) => mesh(a.hose.geo, mat.suit, guy));
  const legs = {};
  for (const [S, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const shoe = new THREE.Group();
    guy.add(shoe);
    const sh = mesh(new THREE.SphereGeometry(1, 16, 12), mat.black, shoe);
    sh.scale.set(0.04, 0.03, 0.07);
    sh.position.set(0, 0.03, 0.03);
    const spat = mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.04, 12), mat.shirt, shoe); // getry
    spat.position.y = 0.05;
    const hose = makeHose(THREE, 20, 10);
    mesh(hose.geo, mat.suit, guy);
    legs[S] = { s, shoe, hose };
  }

  // dym: cygaro i przypalony palec
  const puffTex = tex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const puffs = [...Array(10)].map(() => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, color: 0xdddddd }));
    sp.visible = false;
    scene.add(sp);
    noInk.push(sp);
    return sp;
  });

  // ------------------------------------------------------------ światło: półmrok + reflektor jak w teatrzyku
  // okrągła plama na ścianie za gościem (z jego dużym cieniem), reszta kawiarni w mroku; po zapaleniu reflektor
  // przygasa i kadr prowadzi płomień (flameLight)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x303030, 0.22));
  const SPOT = 2.6;
  const key = new THREE.SpotLight(0xfff6ea, SPOT, 0, 0.24, 0.45, 0);
  key.position.set(-0.8, 1.6, 2.6);
  key.target.position.set(0.05, 0.72, -0.7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 8;
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);

  // ------------------------------------------------------------ napis na dole (kino nieme)
  const subC = document.createElement('canvas');
  subC.width = 1920;
  subC.height = 150;
  const subG = subC.getContext('2d');
  const subTex = new THREE.CanvasTexture(subC);
  subTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(subTex);
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthTest: false, depthWrite: false }));
  sub.renderOrder = 999;
  camera.add(sub);
  // w przebiegu konturu pole napisu zasłania to, co za nim (inaczej kontur stolika przekreślał litery); poza polem – nic
  const subNormal = new THREE.ShaderMaterial({
    uniforms: { map: { value: subTex } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }',
    depthFunc: THREE.AlwaysDepth, // test głębi włączony, ale zawsze przechodzi – przy depthTest: false WebGL nie zapisuje głębi
  });
  disposables.push(subNormal);
  sub.userData.normalMat = subNormal;
  // napis jak plansza niemego kina (ten sam język co karty w klubie): czarne pole, podwójna ramka, wachlarze w rogach,
  // prosta szeryfowa czcionka; słowa pojawiają się, gdy padają. Pole ma stałą szerokość (najdłuższy z dwóch wersów).
  const SUB_PX = 50;
  const subWords = (L) => L.words.map((x) => cenzura(x.word)).join(' ');
  subG.font = `${SUB_PX}px ${SERIF}`;
  const SUB_W = Math.min(subC.width - 40, Math.max(subG.measureText(subWords(L2)).width, subG.measureText(subWords(L3)).width) + 130);
  function drawBand(g, w, h) {
    const x0 = (w - SUB_W) / 2;
    const y0 = 10;
    const bw = SUB_W;
    const bh = h - 20;
    g.fillStyle = 'rgba(11,9,7,0.94)';
    g.fillRect(x0, y0, bw, bh);
    g.strokeStyle = '#efe6d2';
    const m = 10;
    g.lineWidth = 3;
    g.strokeRect(x0 + m, y0 + m, bw - 2 * m, bh - 2 * m);
    g.lineWidth = 1.5;
    g.strokeRect(x0 + m * 1.6, y0 + m * 1.6, bw - 3.2 * m, bh - 3.2 * m);
    // wachlarze w rogach (Art Deco)
    const R = 26;
    for (const [cx, cy, a0] of [
      [x0 + m, y0 + m, 0],
      [x0 + bw - m, y0 + m, Math.PI / 2],
      [x0 + bw - m, y0 + bh - m, Math.PI],
      [x0 + m, y0 + bh - m, (3 * Math.PI) / 2],
    ]) {
      for (let k = 1; k <= 3; k++) {
        g.beginPath();
        g.arc(cx, cy, (R * k) / 3, a0, a0 + Math.PI / 2);
        g.stroke();
      }
      for (let k = 1; k < 4; k++) {
        const a = a0 + (k / 4) * (Math.PI / 2);
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        g.stroke();
      }
    }
  }
  function drawSub(t) {
    const g = subG;
    const w = subC.width;
    const h = subC.height;
    g.clearRect(0, 0, w, h);
    const line = t < L3.start - 0.15 ? L2 : L3;
    const words = line.words.map((x) => ({ text: cenzura(x.word), k: clamp01((t - x.start + 0.05) / 0.12) }));
    drawBand(g, w, h);
    g.font = `${SUB_PX}px ${SERIF}`;
    g.textBaseline = 'middle';
    const total = g.measureText(words.map((x) => x.text).join(' ')).width;
    let x = (w - total) / 2;
    for (const wd of words) {
      const ww = g.measureText(wd.text + ' ').width;
      if (wd.k > 0) {
        g.globalAlpha = wd.k;
        g.fillStyle = '#f3ead6';
        g.fillText(wd.text, x, h / 2 + 3 + (1 - wd.k) * 8);
      }
      x += ww;
    }
    g.globalAlpha = 1;
    subTex.needsUpdate = true;
  }
  const fitSub = () => {
    const d = 0.2;
    const fh = 2 * d * Math.tan((camera.fov * Math.PI) / 360);
    const fw = fh * camera.aspect;
    sub.scale.set(fw, (fw * subC.height) / subC.width, 1);
    sub.position.set(0, -fh / 2 + sub.scale.y / 2 + fh * 0.02, -d);
  };

  // ------------------------------------------------------------ poza w chwili t
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const SEAT = 0.34;
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _m = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const tableTop = (x, z) => v3(table.position.x + x, TABLE_Y, table.position.z + z);
  const LIGHTER_TABLE = tableTop(0.1, 0.03);
  const REST_L = tableTop(0.19, 0.1).add(v3(0, 0.035, 0)); // lewa dłoń odpoczywa na stoliku

  function pose(t) {
    // stan wyjściowy
    const P = {
      lift: 0,
      sq: 1, // skala ciała w pionie (zgniecenie / rozciągnięcie)
      lean: 0.05,
      twist: 0,
      headYaw: 0,
      headTilt: 0,
      look: v3(0.15, 0.62, 0.6),
      eyeScale: 1,
      pupil: 1,
      brow: 0, // + uniesione, - zmarszczone
      L: { hand: v3(0.14, 0.58, 0.3), mid: null, finger: 0, holdsLighter: true },
      R: { hand: v3(-0.13, TABLE_Y + 0.04, 0.24), mid: null, finger: 0 },
      feetUp: 0,
      spread: 0,
      hat: null,
      cigarUp: 0,
      shake: 0,
    };
    const b = BEATS.reduce((acc, x, i) => (x <= t ? i : acc), 0);
    P.lean += 0.02 * Math.sin(t * 2.2);
    // 1) pstrykanie: na każdym beacie podrzut i coraz bardziej zmarszczone brwi
    let lastFlick = -1;
    T.flicks.forEach((f, i) => {
      if (t >= f) lastFlick = i;
    });
    if (lastFlick >= 0 && t < T.flame) {
      const f = T.flicks[lastFlick];
      const k = Math.exp(-(t - f) * 14);
      P.lift += 0.02 * k;
      P.sq += 0.04 * k;
      P.brow = -0.3 - 0.25 * lastFlick;
      P.L.hand.y += 0.02 * k;
    }
    P.look = P.L.hand.clone().add(v3(0, 0.06, 0));
    // 2) płomień: odskok, wielkie oczy, zahipnotyzowany pochyla się
    if (t >= T.flame) {
      const k = t - T.flame;
      P.lean = lerp(-0.25, 0.08, sstep(0.05, 0.3, k)) - 0.06 * sstep(T.light - T.flame, T.putDown - T.flame, k);
      P.eyeScale = 1 + 0.35 * spring(k, 14, 5) * (1 - sstep(T.light - T.flame, T.putDown - T.flame, k));
      P.pupil = 0.8;
      P.brow = t < T.light ? 0.6 : lerp(0.6, -0.1, sstep(T.light, T.putDown, t)); // zadowolony po zapaleniu
      P.look = (t < T.putDown ? P.L.hand : LIGHTER_TABLE).clone().add(v3(Math.sin(t * 9) * 0.02, 0.12, 0));
      P.lightCigar = sstep(T.flame + 0.08, T.light, t) * (1 - sstep(T.putDown - 0.15, T.putDown + 0.05, t));
    }
    // odłożenie zapalniczki na stolik
    const pd = sstep(T.putDown, T.putDown + 0.3, t);
    P.L.holdsLighter = pd < 1;
    P.L.hand.lerp(LIGHTER_TABLE.clone().add(v3(0.03, 0.06, -0.01)), pd);
    if (pd >= 1) P.L.hand.lerp(REST_L, sstep(T.putDown + 0.3, T.putDown + 0.6, t));
    // 3) tabliczka: patrzy, czyta, kiwa głową ze zrozumieniem
    if (t >= T.sign + 0.15) {
      P.look = sign.position.clone().add(v3(0, 0.2, 0));
      P.headYaw = 0.35;
      P.brow = 0.2;
      P.eyeScale = 1;
      P.lean = 0.15;
    }
    if (t >= T.read) {
      const n = t - T.read;
      const nod = Math.min(0.8, T.reach - T.read - 0.05);
      P.headTilt = n < nod ? 0.16 * Math.max(0, Math.sin((n / nod) * 0.8 * Math.PI * 2.5)) : 0;
      P.brow = 0.35;
    }
    // 4) i tak sięga: lewa (bliższa) ręka jak gumowa rurka łukiem w bok i w górę, palec wysunięty
    const flameTop = LIGHTER_TABLE.clone().add(v3(0, 0.1, 0));
    const restL = REST_L.clone();
    if (t >= T.reach) {
      const r = sstep(T.reach, T.touch, t);
      P.L.hand = restL.clone().lerp(flameTop.clone().add(v3(0.02, 0.06, 0.01)), r);
      P.L.mid = v3(0.3, 0.6, 0.3).lerp(v3(0.16, 1.0, 0.5), r); // łuk wysoko i z przodu – nie zasłania tabliczki
      P.L.finger = Math.min(1, r * 3);
      P.look = flameTop.clone();
      P.headYaw = lerp(0.35, 0.15, r);
      P.headTilt = 0.1 * r;
      P.lean = lerp(0.15, 0.25, r);
      P.brow = 0.1;
      P.pupil = 1;
    }
    // 5) dotyk: zamarcie, oczy rosną, źrenice w kropki, kapelusz drży
    if (t >= T.touch) {
      const k = sstep(T.touch + 0.05, T.launch, t);
      P.eyeScale = 1 + 0.5 * k;
      P.pupil = lerp(1, 0.45, k);
      P.brow = 0.2 + 0.8 * k;
      P.shake = k;
      P.look = v3(0, 0.6, 2); // w kamerę
      P.headYaw = 0;
    }
    // 6) wystrzał w górę, gwiazda w powietrzu, lądowanie na „hot”
    if (t >= T.launch) {
      const up = T.launch + (T.land - T.launch) * 0.42;
      const u = t < up ? sstep(T.launch, up, t) : 1 - Math.pow(clamp01((t - up) / (T.land - up)), 2);
      const air = t < T.land ? 1 : 0;
      P.lift = 0.55 * (t < up ? 1 - Math.pow(1 - clamp01((t - T.launch) / (up - T.launch)), 2) : u) * air;
      P.sq = air ? lerp(1.35, 1.1, clamp01((t - T.launch) / 0.15)) : 1 - 0.3 * Math.exp(-(t - T.land) * 9) * Math.cos((t - T.land) * 30);
      P.spread = air;
      P.feetUp = air;
      P.lean = air ? -0.1 : 0.05;
      P.L.finger = 1;
      P.cigarUp = air;
      P.shake = 0;
      if (air) {
        const base = v3(0, SEAT + P.lift, 0);
        P.L.hand = base.clone().add(v3(0.34, 0.62, 0.1));
        P.R.hand = base.clone().add(v3(-0.34, 0.62, 0.1));
        P.L.mid = null;
        P.R.mid = null;
        P.eyeScale = 1.6;
        P.pupil = 0.4;
        P.brow = 1;
      } else {
        // macha poparzoną łapką w górze obok głowy (nie zasłania HOT); na dwójki: 4 klatki na machnięcie
        const k = sstep(T.land + 0.05, T.wave, t);
        const w = Math.sin((t - T.wave) * Math.PI * 2 * 3) * sstep(T.wave - 0.1, T.wave + 0.05, t);
        P.L.hand = restL.clone().lerp(v3(0.245 + 0.065 * w, 0.84 - 0.02 * Math.abs(w), 0.38), k);
        P.L.mid = v3(0.17, 0.6, 0.42); // ramię przy ciele – nie przecina tabliczki
        P.L.finger = 1;
        P.R.hand = v3(-0.13, TABLE_Y + 0.04, 0.24);
        P.eyeScale = lerp(1.4, 0.75, k); // zaciśnięte – „ał, ał”
        P.pupil = 1;
        P.brow = lerp(0.8, 0.4, k); // smutne, cierpiętnicze
        P.look = P.L.hand.clone().add(v3(0, 0.1, 0));
        P.headYaw = 0.28 * k;
        P.headTilt = -0.1 * k + 0.03 * w; // głowa w górę, do łapki, lekko za nią
        P.lean += 0.03 * w;
      }
      // melonik leci wyżej i wraca na głowę
      const hUp = T.launch + 0.05;
      const hBack = T.land + 0.3;
      if (t < hBack) {
        const u2 = clamp01((t - hUp) / (hBack - hUp));
        P.hat = { y: 0.75 * Math.sin(Math.PI * u2) * (t > hUp ? 1 : 0), spin: u2 * Math.PI * 2 };
      }
    }
    void b;
    return P;
  }

  // ------------------------------------------------------------ zastosowanie pozy
  const head0 = head.position.clone();
  function apply(P, t) {
    guy.position.set(0, 0, 0);
    const shake = P.shake ? Math.sin(t * 90) * 0.004 * P.shake : 0;
    torso.position.set(shake, SEAT + P.lift, 0);
    torso.rotation.set(P.lean, P.twist, 0);
    torso.scale.set(1 / Math.sqrt(P.sq), P.sq, 1 / Math.sqrt(P.sq));
    head.position.copy(head0);
    head.rotation.set(P.headTilt, P.headYaw, 0);
    guy.updateMatrixWorld(true);
    // oczy: rozmiar, źrenice patrzą na punkt
    head.updateMatrixWorld(true);
    for (const e of eyes) {
      e.e.scale.setScalar(P.eyeScale);
      e.e.scale.y = P.eyeScale * (P.eyeScale > 1.2 ? 1.1 : 1);
      const lp = e.e.worldToLocal(_a.copy(P.look));
      lp.normalize();
      e.pup.position.set(THREE.MathUtils.clamp(lp.x * 0.03, -0.018, 0.018), THREE.MathUtils.clamp(lp.y * 0.03, -0.022, 0.022), 0.02);
      e.pup.scale.set(0.016 * P.pupil, 0.026 * P.pupil, 0.01);
      e.brow.position.set(e.s * 0.06, 0.04 + 0.075 * P.eyeScale + 0.02 * P.brow, 0.14);
      e.brow.rotation.set(0, e.s * 0.3, -e.s * 0.25 * P.brow);
    }
    cigar.rotation.set(-0.15 - 0.9 * P.cigarUp, 0.35, 0);
    // melonik
    if (P.hat) {
      const on = head.localToWorld(_a.copy(HAT_ON));
      hat.position.copy(on).add(_b.set(0, P.hat.y, 0));
      hat.rotation.set(0.25 * Math.sin(P.hat.spin), P.hat.spin, 0.3 * Math.sin(P.hat.spin * 0.5));
    } else {
      hat.position.copy(head.localToWorld(_a.copy(HAT_ON)));
      hat.position.y += P.shake ? Math.abs(Math.sin(t * 60)) * 0.01 : 0;
      head.getWorldQuaternion(hat.quaternion);
      hat.rotateZ(-0.12);
    }
    // ręce
    for (const [S, a] of Object.entries(arms)) {
      const C = P[S];
      const sh = torso.localToWorld(_a.set(a.s * 0.12, 0.25, 0));
      const hand = C.hand;
      const mid = C.mid ? _m.copy(C.mid) : _m.copy(sh).lerp(hand, 0.5).add(_b.set(a.s * 0.06, -0.06, -0.02));
      const wrist = hand.clone();
      a.hose.update(sh, mid, wrist, () => 0.024);
      a.hand.g.position.copy(wrist);
      const dir = _b.copy(wrist).sub(mid).normalize();
      _q.setFromUnitVectors(DOWN, dir);
      a.hand.g.quaternion.copy(_q);
      // łapka: wyciągnięta (1) – dłuższa i węższa
      a.hand.idx.scale.set(1 - C.finger * 0.15, 1 + C.finger * 0.3, 1 - C.finger * 0.15);
    }
    // nogi
    for (const lg of Object.values(legs)) {
      const hip = torso.localToWorld(_a.set(lg.s * 0.07, 0.02, 0.04));
      const footSit = v3(lg.s * 0.1, 0, 0.27);
      const footAir = v3(lg.s * 0.22, SEAT + P.lift - 0.42, 0.12);
      const foot = footSit.clone().lerp(footAir, P.feetUp);
      const knee = P.feetUp > 0.5 ? hip.clone().lerp(foot, 0.5).add(_b.set(lg.s * 0.05, 0, 0.02)) : v3(lg.s * 0.09, SEAT + 0.04, 0.26);
      lg.shoe.position.copy(foot);
      lg.shoe.rotation.set(P.feetUp * 0.5, 0, 0);
      lg.hose.update(hip, knee, foot.clone().add(_b.set(0, 0.06, 0)), () => 0.03);
    }
  }

  // ------------------------------------------------------------ czas
  const pipe = createPipeline(THREE, { renderer, scene, camera, noInk, bloom: { strength: 0.6, radius: 0.5, threshold: 1.25 } });
  pipe.film.uniforms.uBW.value = 1;
  pipe.film.uniforms.uKeep.value = 1;
  pipe.film.uniforms.uWeave.value = 1;
  pipe.film.uniforms.uGrain.value = 0; // nadpisuje suwak „ziarno” w ⚙ → Sceny pełnoekranowe
  pipe.film.uniforms.uFlicker.value = 1.6;
  pipe.film.uniforms.uVig.value = 0.8;
  pipe.ink.uniforms.uThick.value = 1.8;

  const CAM = {
    close: { pos: v3(0.15, 0.84, 0.95), look: v3(0.08, 0.72, 0.33) }, // lekko z góry – od dołu oczy zasłaniały brwi // otwarcie: ciemna zapalniczka na tle białej twarzy z coraz bardziej zmarszczonymi brwiami
    pos: v3(0.18, 0.86, 2.05), // plan ogólny – kawiarnia
    look: v3(0.04, 0.68, 0.2),
    fov: 33,
  };
  function update(tReal) {
    const t = Math.floor(tReal * 12) / 12; // ruch „na dwójki”
    // kamera (w prawdziwym czasie – przejazdy na dwójki szły schodkami): zbliżenie na zapalniczkę → odjazd do planu
    // ogólnego (płomień wyskakuje już w nim) → lekki najazd do dotyku; przy wystrzale podskok kadru
    const ease2 = (k) => k * k * (3 - 2 * k);
    const out = ease2(sstep(KAMERA.odjazdStart, KAMERA.odjazdKoniec, tReal));
    const wide = CAM.pos.clone().lerp(v3(0.12, 0.84, 1.75), sstep(KAMERA.odjazdKoniec, T.touch, tReal));
    camera.position.copy(CAM.close.pos).lerp(wide, out);
    const lookY = CAM.look.y + (t > T.launch && t < T.land ? 0.15 * Math.sin(((t - T.launch) / (T.land - T.launch)) * Math.PI) : 0);
    camera.lookAt(_m.copy(CAM.close.look).lerp(_b.set(CAM.look.x, lookY, CAM.look.z), out));
    camera.fov = CAM.fov;
    camera.updateProjectionMatrix();
    const P = pose(t);
    apply(P, t);
    if (P.lightCigar > 0) {
      // płomień do końca cygara: dłoń tak, by czubek płomienia (dłoń + ~0,16 w górę) był przy żarze; oczy w zeza
      const tip = cigar.localToWorld(_m.set(0, 0, 0.13));
      P.L.hand.lerp(_a.copy(tip).add(_b.set(0, -0.15, -0.03)), P.lightCigar);
      P.look = tip.clone();
      apply(P, t);
    }
    const lit = t >= T.light;
    cigTip.material = lit ? ember : mat.black;
    ember.color.setRGB(0.95, 0.04 + 0.04 * Math.sin(tReal * 11), 0.02);
    // zapalniczka: w dłoni albo na stoliku
    if (P.L.holdsLighter) {
      lighter.position.copy(P.L.hand).add(_a.set(0, 0.03, 0.03));
      lighter.rotation.set(0, -0.3, 0);
    } else {
      lighter.position.copy(LIGHTER_TABLE);
      lighter.rotation.set(0, -0.3, 0);
    }
    lid.rotation.z = t >= T.flicks[0] - 0.2 ? -2.2 : 0;
    // iskry na pstryknięciach
    let fk = -1;
    T.flicks.forEach((f, i) => t >= f && t < f + 0.2 && (fk = i));
    sparks.forEach((sp, i) => {
      sp.visible = fk >= 0;
      if (fk < 0) return;
      const age = tReal - T.flicks[fk];
      const a = i * 2.4 + fk;
      sp.position.set(Math.cos(a) * age * 0.5, 0.06 + age * 0.4 - age * age * 2, Math.sin(a) * age * 0.3);
    });
    // płomień: wyskakuje (sprężyna), kołysze się
    const fl = t >= T.flame ? spring(t - T.flame, 16, 5) : 0;
    flame.visible = fl > 0.01;
    flame.scale.set(fl * (1 + 0.08 * Math.sin(tReal * 23)), fl * (1.1 + 0.15 * Math.sin(tReal * 17)), fl);
    flame.rotation.z = 0.15 * Math.sin(tReal * 7) + (t >= T.touch && t < T.launch ? 0.4 : 0);
    // światło: błysk przy każdym pstryknięciu, potem płomień przejmuje kadr, reflektor przygasa
    let flash = 0;
    if (t < T.flame) for (const f of T.flicks) if (tReal >= f) flash = Math.max(flash, Math.exp(-(tReal - f) * 16));
    const flameK = sstep(T.flame, T.flame + 0.25, tReal);
    flameLight.intensity = 1.6 * fl * (1 + 0.06 * Math.sin(tReal * 23)) + 1.4 * flash;
    key.intensity = SPOT * (1 - 0.6 * flameK);
    // tabliczka: wyskakuje ze stolika, chwieje się przy „explaining”
    const sg = t >= T.sign ? spring(t - T.sign, 20, 6) : 0;
    sign.visible = sg > 0.01;
    sign.scale.set(1, Math.max(0.01, sg), 1);
    sign.rotation.z = t >= T.read ? 0.12 * Math.sin((t - T.read) * 14) * Math.exp(-(t - T.read) * 2) : 0;
    // dym: z cygara od zapalenia; po dotyku z palca
    puffs.forEach((sp, i) => {
      const fromFinger = i >= 5 && t >= T.touch;
      const ph = ((tReal * 0.7 + i * 0.2) % 1);
      sp.visible = (i < 5 && lit) || fromFinger;
      if (!sp.visible) return;
      const src = fromFinger ? arms.L.hand.g.localToWorld(_a.set(0, -0.11, 0)) : cigar.localToWorld(_a.set(0, 0, 0.13));
      sp.position.copy(src).add(_b.set(Math.sin(ph * 6 + i) * 0.03, ph * 0.3, 0));
      const s = 0.03 + ph * 0.08;
      sp.scale.set(s, s, 1);
      sp.material.opacity = (1 - ph) * (fromFinger ? 0.8 : 0.35);
    });
    drawSub(tReal);
    fitSub();
    // przesłona: otwiera się na starcie, zamyka na końcu (środek na gościu)
    const open = sstep(T.start, T.start + 0.35, tReal);
    const close = 1 - sstep(T.end - 0.32, T.end, tReal);
    pipe.film.uniforms.uIris.value = 1.15 * Math.min(open, close);
    pipe.film.uniforms.uIrisC.value = [0.5, 0.56];
    pipe.setTime(tReal);
  }

  return {
    T,
    scene,
    camera,
    active: (t) => t >= T.start && t < T.end,
    film: pipe.film, // uniformy filmu (ziarno, migotanie…) – suwaki w warsztacie
    update,
    render: () => pipe.render(),
    resize(size) {
      camera.aspect = size.width / size.height;
      camera.updateProjectionMatrix();
      pipe.resize(size);
    },
    dispose() {
      pipe.dispose();
      textures.forEach((x) => x.dispose());
      disposables.forEach((x) => x.dispose());
      grad.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
    },
  };
}
