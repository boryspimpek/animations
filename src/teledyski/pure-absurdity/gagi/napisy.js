// Kinetyczna typografia wpleciona w świat: część wersów pojawia się jako napisy w mieście.
// Każdy napis to osobny gag (osobno w warsztacie, w teledysku wszystkie). Czasy biorą się ze śpiewanych słów,
// miejsca – z ARRANGE.napisy w klip.js.
//   L0  LOGIC – litery z belek stoją na chodniku; na "day off" przewracają się do tyłu jak domino.
//   L1  WEIRD STUFF HAPPENS / IN THE MIDDLE OF THE DAY – malowane na jezdni (MIDDLE leży na środkowej linii).
//   L6  kartki ze słowami na sznurku między fasadami; na "thread" sznurek się zwiesza.
//   L8  wstawka: strona instrukcji wylatuje z rąk przed kamerę, pisze się READIN' OFF THE, na "wrong" przewraca się (WRONG PAGE).
//   L9  C·H·A·O·S na płytach chodnika (co beat); płyty spadają z literami w przepaść.
//   L11 RIGHT BETWEEN THE LINES – na tylnej ścianie przepaści, dosłownie między dwiema liniami (linie rysują się na "Readin'…").
//   L12 puzzel w przekroju gruntu: MISSING PIECE → na "fits" wskakuje na miejsce → FITS SO NEAT ✓.
//   L13 PURE ABSURDITY – litery z belek na dachach: wstają, tańczą, slam na "heavy", fala na "beat".
import { LINES, wordTime, beatPos, beatTime } from '../muzyka.js';
import { GROUND } from '../miasto.js';
import { FONTS, clamp01, smooth, easeOutBack, lyric, hash01, wordTexture, createWordRow, createLetterRow, createBarWord } from '../napisy.js';
import { PAGE, drawManualPage, drawStamp } from '../strona-instrukcji.js';
import { momentValues } from '../../../core/sceny.js';

// momenty (pas „⏱ momenty” na osi czasu; tu domyślne sekundy). LOGIC wstaje z bohaterem (moment bohatera „Logic”),
// sznurek siada przy cięciu nitki neonu, litery na dachach idą za tańcem kota („heavy”, „beat”) – te podaje klip.js.
export const MOMENTY = {
  logicPada: { t: 13.16, label: 'LOGIC falls' }, // „day” (L0: „took a day off”)
  instrukcja: { t: 40.031, label: 'manual flies out' }, // strona wylatuje z rąk (tuż przed „readin’”)
  instrukcjaPelna: { t: 40.361, label: 'manual in front of the camera' },
  instrukcjaObrot: { t: 41.06, label: 'manual: flip' }, // tuż przed „wrong”
  instrukcjaPowrot: { t: 42.2, label: 'manual goes back' }, // po „page”
  chaos: { t: 42.3209, label: 'CHAOS' }, // pierwsza litera (beat na „Funny”, L9); kolejne co beat
  chaosWyskok: { t: 44.063, label: 'CHAOS pops up' }, // tuż przed „steals”
  linie: { t: 48.24, label: 'lines' }, // linie rysują się tuż przed „Readin' all the nonsense” (L11)
  puzzel: { t: 51.89, label: 'puzzle' }, // „Nothing” (L12)
  puzzelPasuje: { t: 53.75, label: 'puzzle fits' }, // „fits”
  puzzelNeat: { t: 54.425, label: 'puzzle: neat' }, // „neat”
  dachyTaniec: { t: 56.74, label: 'letters dance' }, // „dancin’” (L13)
};

export const TYPO = {
  napisLogic: { label: 'Lettering L0: LOGIC tips over (sidewalk)' },
  napisJezdnia: { label: 'Lettering L1: MIDDLE OF THE DAY (street)' },
  napisSznurek: { label: 'Lettering L6: cards on a string (facades)' },
  napisInstrukcja: { label: 'Lettering L8: manual in front of the camera (READIN’ OFF THE WRONG PAGE)' },
  napisChaos: { label: 'Lettering L9: CHAOS on the slabs' },
  napisLinie: { label: 'Lettering L11: between the lines (chasm)' },
  napisPuzzel: { label: 'Lettering L12: puzzle in the ground' },
  napisDachy: { label: 'Lettering L13: PURE ABSURDITY (roofs)' },
};

const words = (line, from, to) => LINES[line].words.slice(from, to);
/** postęp odsłaniania słowa: start tuż przed słowem, trwa tyle co słowo (0,12…0,3 s) */
const wipe = (st, w) => (st - w.start + 0.04) / Math.min(0.3, Math.max(0.12, w.end - w.start));

/**
 * A – ARRANGE.napisy; city; heroX; view – kamery (wstawka z instrukcją); gap { x0, x1 } i chasmT0 – przepaść.
 */
/** momenty: MOMENTY + logic (wstaje), ciecie (nitka neonu), ciezki, beat (taniec kota) – obecne wartości z osi */
export function createTypography(THREE, kit, { A, city, gap, chasmT0, heroX, view, momenty = {} }) {
  const MM = { ...momentValues(MOMENTY, momenty), logic: momenty.logic ?? 12.2, ciecie: momenty.ciecie ?? 37.0, ciezki: momenty.ciezki ?? 57.741, beat: momenty.beat ?? 58.16 };
  const T_CUT = MM.ciecie;
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const front = city.buildings.filter((bd) => !bd.far && bd.g.position.x >= -1); // B1, B2… jak w numeracji
  const B = (n) => front[n - 1];
  const out = {};

  // rozbryzg farby (jezdnia, CHAOS): kropki na pierścieniu, środek pusty – tam leży litera
  const splatTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = 'white';
    for (let i = 0; i < 11; i++) {
      const a = hash01(i * 3.1) * Math.PI * 2;
      const r = 88 + hash01(i * 5.7) * 36;
      const s = 3 + hash01(i * 9.3) * 6 * (1 - (r - 88) / 50);
      x.beginPath();
      x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const splatGeo = geo(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // ================================================================ L0 LOGIC (chodnik)
  {
    const C = A.logic;
    const size = 0.95;
    const depth = 0.2;
    const word = createBarWord(THREE, kit, 'LOGIC', { size, depth, face: 'typo' });
    geos.push(...word.geos);
    const g = word.group;
    g.position.set(C.x + word.width / 2, 0, C.z);
    // pivot na tylnej dolnej krawędzi – litera przewraca się do tyłu i leży licem do góry
    word.letters.forEach((L) => L.pivot.children.forEach((o) => (o.position.z = depth / 2)));
    const tRise = MM.logic; // „Logic” (L0)
    const tFall = MM.logicPada; // „day” (L0: „took a day off”)
    const FALL = 0.36;
    out.napisLogic = {
      groups: [g],
      focus: new THREE.Vector3(C.x + word.width / 2, 0.5, C.z),
      update(st) {
        g.visible = true;
        word.letters.forEach((L, i) => {
          const ru = (st - (tRise + i * 0.08)) / 0.25;
          L.pivot.visible = ru > 0;
          L.pivot.scale.y = Math.max(0.001, easeOutBack(ru));
          // fala L→C; po upadku jedno odbicie
          const tau = st - (tFall + i * 0.09);
          let th = 0;
          if (tau > 0) {
            const u = tau / FALL;
            th = u < 1 ? (Math.PI / 2) * u * u : Math.PI / 2 - 0.22 * Math.exp(-(tau - FALL) * 7) * Math.abs(Math.sin((tau - FALL) * 14));
          }
          L.pivot.rotation.x = -th;
        });
      },
    };
  }

  // ================================================================ L1 jezdnia
  {
    // Litery spadają z nieba pionowo (przodem do kamery, pod spodem rośnie ich cień), uderzają w jezdnię
    // i przewracają się płasko licem do góry – plask: rozpłaszczenie + rozbryzg farby.
    // WEIRD jest dziwne: krzywe litery różnej wielkości, chwieją się.
    const C = A.jezdnia;
    const ROAD_Y = -0.124;
    const mk = (ws) =>
      createLetterRow(THREE, kit, ws.map((w) => ({ text: lyric(w.word), role: /day/i.test(w.word) ? 'typoAccent' : 'typo' })), {
        height: 1.0, condense: 0.62, gap: 0.35, flat: true, maxWidth: 12,
      });
    const rows = [
      { ws: words(1, 0, 3), z: 2.15 },
      { ws: words(1, 3, 9), z: 3.3 }, // na środkowej linii jezdni
    ].map((r) => ({ ...r, row: mk(r.ws) }));
    const g = new THREE.Group();
    const all = [];
    const FALL = 0.16; // spadanie (pionowo)
    const TIP = 0.1; // przewrócenie płasko na jezdnię
    const DROP = 1.3;
    rows.forEach((r, ri) => {
      const R = r.row;
      // pivot liter na dole glifu; wiersz przesunięty tak, żeby środek liter wypadł na r.z
      R.group.position.set(C.x, ROAD_Y, r.z + R.capH / 2);
      g.add(R.group);
      for (const L of R.letters) {
        const w = r.ws[L.wi];
        const dur = Math.max(0.12, w.end - w.start);
        const weird = ri === 0 && L.wi === 0;
        const h = (k) => hash01(ri * 100 + L.wi * 17 + L.li + k);
        Object.assign(L, {
          t: w.start - FALL - TIP + 0.04 + L.li * Math.min(0.06, dur / L.n), // plask mniej więcej na śpiewaną sylabę
          weird,
          spin: (h(0.1) - 0.5) * 0.7, // obrót w locie (wokół pionu)
          roll: (h(0.2) - 0.5) * 0.5, // przechył w locie
          rz: weird ? (h(0.3) - 0.5) * 0.5 : (h(0.3) - 0.5) * 0.06, // stały skos po wylądowaniu
          sc: weird ? 0.8 + h(0.4) * 0.45 : 1,
        });
        // cień ma leżeć na asfalcie, nie lecieć z literą: wyjęty z pivota, przesuwany osobno
        L.shadow.removeFromParent();
        L.shadowHolder = new THREE.Group();
        L.shadowHolder.position.copy(L.pivot.position);
        L.shadowHolder.add(L.shadow);
        R.group.add(L.shadowHolder);
        const sp = new THREE.Mesh(splatGeo, null);
        kit.reg(sp, /day/i.test(w.word) ? 'typoAccent' : 'typo', { edges: false, map: splatTex });
        sp.position.set(L.x, 0.001, -R.capH / 2);
        sp.rotation.y = h(0.5) * 6.28;
        R.group.add(sp);
        L.splat = sp;
        all.push({ L, R });
      }
    });
    out.napisJezdnia = {
      groups: [g],
      focus: new THREE.Vector3(C.x, 0, 2.7),
      update(st) {
        g.visible = true;
        for (const { L, R } of all) {
          const tau = st - L.t;
          const P = L.pivot;
          P.visible = tau > 0;
          L.shadowHolder.visible = tau > 0 && tau < FALL + TIP;
          L.splat.visible = tau >= FALL + TIP;
          if (tau <= 0) continue;
          // chwianie WEIRD (także w locie)
          const wob = L.weird ? 0.12 * Math.sin(st * 4.3 + L.li * 1.7) : 0;
          if (tau < FALL + TIP) {
            // lot: stoi pionowo (obrót o 90° wokół dolnej krawędzi), spada z przyspieszeniem, potem przewraca się płasko (licem do góry)
            const u = clamp01(tau / FALL);
            const v = clamp01((tau - FALL) / TIP);
            const e = 1 - u * u;
            P.position.y = DROP * e + 0.002;
            P.rotation.set((Math.PI / 2) * (1 - v * v), L.spin * e + L.rz + wob, L.roll * e);
            P.scale.setScalar(L.sc);
            // cień na asfalcie: rośnie, gdy litera się zbliża
            const s = L.sc * (0.35 + 0.65 * Math.max(u, v));
            L.shadowHolder.scale.set(s, 1, s * (0.25 + 0.75 * v));
            L.shadowHolder.rotation.y = L.rz;
            L.shadowHolder.position.y = 0.0005;
          } else {
            // plask: rozpłaszczenie w płaszczyźnie jezdni, gaśnie sprężyście
            const a = tau - FALL - TIP;
            const sq = 1 + 0.32 * Math.exp(-a * 13) * Math.cos(a * 34);
            P.position.y = 0.002;
            P.rotation.set(0, L.rz + wob, 0);
            P.scale.set(L.sc * sq, 1, L.sc * (2 - sq));
            // rozbryzg wystrzeliwuje i zostaje
            L.splat.scale.setScalar(L.sc * R.capH * 1.45 * (0.55 + 0.45 * easeOutBack(a / 0.18)));
          }
        }
      },
    };
  }

  // ================================================================ L6 sznurek z kartkami
  {
    const C = A.sznurek;
    const hooks = [C.od, C.do].map((h) => {
      const bd = B(h.b);
      return { bd, local: new THREE.Vector3(h.x - bd.g.position.x, h.y, bd.d / 2 + 0.55), w: new THREE.Vector3() };
    });
    const g = new THREE.Group();
    // haki: wysięgniki z fasad
    const armGeo = geo(new THREE.BoxGeometry(0.06, 0.06, 0.55).translate(0, 0, -0.275));
    const arms = hooks.map(() => {
      const a = new THREE.Mesh(armGeo, null);
      g.add(kit.reg(a, 'metal'));
      return a;
    });
    // sznurek: krótkie odcinki ustawiane co klatkę
    const NSEG = 28;
    const segGeo = geo(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).rotateZ(Math.PI / 2));
    const segs = [];
    for (let i = 0; i < NSEG; i++) {
      const s = new THREE.Mesh(segGeo, null);
      g.add(kit.reg(s, 'ink', { edges: false }));
      segs.push(s);
    }
    // kartki: słowa linijki 6, "by" + "a" na jednej kartce
    const ws = LINES[6].words;
    const cardSpec = [
      { text: lyric(ws[0].word), w: ws[0] },
      { text: lyric(ws[1].word), w: ws[1] },
      { text: `${lyric(ws[2].word)} ${lyric(ws[3].word)}`, w: ws[2] },
      { text: lyric(ws[4].word), w: ws[4], outline: true },
      { text: lyric(ws[5].word), w: ws[5], role: 'typoAccent' },
    ];
    const TH = 0.42; // wysokość liter
    const CH = 0.66; // wysokość kartki
    const pegGeo = geo(new THREE.BoxGeometry(0.06, 0.16, 0.05));
    const cards = cardSpec.map((c) => {
      const { tex, aspect } = wordTexture(THREE, c.text, { font: FONTS.mono, weight: 'bold', outline: c.outline });
      const cw = aspect * TH * 0.85 + 0.25;
      const pivot = new THREE.Group();
      const card = new THREE.Mesh(geo(new THREE.PlaneGeometry(cw, CH)), null);
      card.position.y = -CH / 2 - 0.02;
      pivot.add(kit.reg(card, 'paper'));
      const txt = new THREE.Mesh(geo(new THREE.PlaneGeometry(aspect * TH * 0.85, TH)), null);
      txt.position.set(0, card.position.y, 0.01);
      pivot.add(kit.reg(txt, c.role ?? 'typoInk', { edges: false, map: tex }));
      for (const sx of [-0.3, 0.3]) {
        const peg = new THREE.Mesh(pegGeo, null);
        peg.position.set(sx * cw, -0.02, 0.02);
        pivot.add(kit.reg(peg, 'metal', { edges: false }));
      }
      g.add(pivot);
      return { ...c, pivot, cw };
    });
    const pt = (s, sag, o) => o.lerpVectors(hooks[0].w, hooks[1].w, s).add(new THREE.Vector3(0, -4 * sag * s * (1 - s), 0.15 * Math.sin(Math.PI * s)));
    const P0 = new THREE.Vector3();
    const P1 = new THREE.Vector3();
    out.napisSznurek = {
      groups: [g],
      focus: new THREE.Vector3((C.od.x + C.do.x) / 2, 2.6, -0.8),
      update(st, b, G) {
        g.visible = true;
        hooks.forEach((h, i) => {
          h.bd.g.updateWorldMatrix(true, false);
          h.w.copy(h.local).applyMatrix4(h.bd.g.matrixWorld);
          arms[i].position.copy(h.w);
        });
        // zwis: gdy samolot tnie nitkę neonu (T_CUT), sznurek siada niżej i podskakuje
        const tt = st - T_CUT;
        const sag = 0.42 + 0.03 * G * b.pulse + (tt > 0 ? 0.45 * (1 - Math.exp(-tt * 7)) + 0.12 * Math.exp(-tt * 3) * Math.sin(tt * 16) : 0);
        for (let i = 0; i < NSEG; i++) {
          pt(i / NSEG, sag, P0);
          pt((i + 1) / NSEG, sag, P1);
          const s = segs[i];
          s.position.lerpVectors(P0, P1, 0.5);
          s.scale.x = P0.distanceTo(P1) + 0.01;
          s.rotation.set(0, -Math.atan2(P1.z - P0.z, P1.x - P0.x), Math.atan2(P1.y - P0.y, Math.hypot(P1.x - P0.x, P1.z - P0.z)));
        }
        // kartki: przyjeżdżają po sznurku od prawego haka na swoje miejsce (kolejność czytania od lewej)
        const span = hooks[1].w.x - hooks[0].w.x;
        const total = cards.reduce((s, c) => s + c.cw, 0) + 0.2 * (cards.length - 1);
        let x = (span - total) / 2;
        cards.forEach((c, i) => {
          const slot = (x + c.cw / 2) / span;
          x += c.cw + 0.2;
          const u = (st - (c.w.start - 0.3)) / 0.4;
          c.pivot.visible = u > 0;
          if (u <= 0) return;
          const e = smooth(u);
          const s = 1 + (slot - 1) * (1 - (1 - e) * (1 - e));
          pt(Math.min(0.995, s), sag, c.pivot.position);
          const age = st - (c.w.start + 0.1);
          const swing = u < 1 ? 0.35 * (1 - e) : 0.3 * Math.exp(-age * 3.5) * Math.sin(age * 11);
          const snap = tt > 0 ? 0.25 * Math.exp(-tt * 3) * Math.sin(tt * 13 + i) : 0;
          c.pivot.rotation.z = swing + snap + 0.04 * G * b.sway * (i % 2 ? 1 : -1);
          c.pivot.rotation.x = 0.08 * Math.sin(st * 1.9 + i * 1.3);
        });
      },
    };
  }

  // ================================================================ L8 instrukcja na pierwszym planie (wstawka)
  // Na "readin’" strona wylatuje z rąk bohatera i staje przed kamerą (przypięta do kamery – niezależna od ujęcia),
  // scena za nią trwa, przyciemniona. Słowa piszą się na stronie; na "wrong" strona przewraca się na odwrót
  // (WRONG / PAGE, "PAGE 47 / 12"); po "page" wraca do rąk bohatera, który zgniata ją w kulkę.
  {
    const C = A.instrukcja;
    const ws = LINES[8].words;
    const wR = wordTime(8, 'readin’');
    const wOff = wordTime(8, 'off');
    const wThe = ws[ws.findIndex((w) => w === wOff) + 1];
    const wWrong = wordTime(8, 'wrong');
    const wPage = wordTime(8, 'page');
    const T_IN = MM.instrukcja; // strona wylatuje z rąk (tuż przed „readin’”)
    const T_FULL = MM.instrukcjaPelna; // strona przed kamerą
    const T_FLIP = MM.instrukcjaObrot; // przewraca się (tuż przed „wrong”)
    const FLIP = 0.3;
    const T_OUT = MM.instrukcjaPowrot; // wraca do rąk (po „page”)
    const OUT = 0.35;
    const PW = 0.76; // strona: wysokość 1, szerokość PW
    const page = new THREE.Group(); // pozycja: od dłoni do kamery
    const flip = new THREE.Group(); // przewracanie strony
    page.add(flip);
    // kartka z zagiętym prawym górnym rogiem (wycięcie + klapka leżąca na stronie)
    const CR = PAGE.corner;
    const outline = new THREE.Shape();
    outline.moveTo(-PW / 2, -0.5);
    outline.lineTo(PW / 2, -0.5);
    outline.lineTo(PW / 2, 0.5 - CR);
    outline.lineTo(PW / 2 - CR, 0.5);
    outline.lineTo(-PW / 2, 0.5);
    outline.closePath();
    const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(outline)), null);
    flip.add(kit.reg(sheet, 'paper'));
    const flapGeo = geo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(PW / 2 - CR, 0.5, 0), new THREE.Vector3(PW / 2 - CR, 0.5 - CR, 0), new THREE.Vector3(PW / 2, 0.5 - CR, 0),
    ]));
    flapGeo.computeVertexNormals();
    const flap = new THREE.Mesh(flapGeo, null);
    flap.position.z = 0.007;
    flip.add(kit.reg(flap, 'paper'));
    // cień pod kartką (nie obraca się z nią – przy przewracaniu zwęża się)
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, fog: false });
    const shadow = new THREE.Mesh(sheet.geometry, shadowMat);
    shadow.position.set(0.022, -0.028, -0.03);
    page.add(shadow);
    const sides = []; // [przód, odwrót] – widoczna tylko ta, która patrzy do kamery
    const stamps = []; // { mesh, t, scale }
    const side = (back) => {
      const s = new THREE.Group();
      s.position.z = back ? -0.004 : 0.004;
      if (back) s.rotation.y = Math.PI;
      flip.add(s);
      sides.push(s);
      // rysunek strony: ramka, siatka, nagłówek, rysunki, stopka (kolor tuszu)
      const art = new THREE.Mesh(geo(new THREE.PlaneGeometry(PW, 1)), null);
      s.add(kit.reg(art, 'typoInk', { edges: false, map: drawManualPage(THREE, { PW, back }) }));
      // pieczątka: przód NOT INCL. na pudełku LOGIC (na "off"), odwrót NOT YOUR MANUAL (na "page")
      const S = back ? PAGE.stampBack : PAGE.stampFront;
      const st = drawStamp(THREE, back ? 'NOT YOUR MANUAL' : 'NOT INCL.');
      const stamp = new THREE.Mesh(geo(new THREE.PlaneGeometry(S.h * st.aspect, S.h)), null);
      stamp.position.set(S.x, S.y, 0.002);
      stamp.rotation.z = S.rot;
      stamp.renderOrder = 2;
      s.add(kit.reg(stamp, 'typoCoral', { edges: false, map: st.tex }));
      stamps.push({ mesh: stamp, t: back ? wPage.start : wOff.start });
      const big = (list, y) => {
        const r = createWordRow(THREE, kit, list.map(([w, role]) => ({ text: lyric(w.word), role })), { height: PAGE.rowHeight, gap: 0.3, maxWidth: PW - 0.24 });
        r.group.position.set(0.02, y, 0.001);
        r.group.renderOrder = 1;
        s.add(r.group);
        return { r, ws: list.map(([w]) => w) };
      };
      const [y1, y2] = PAGE.rows;
      return back
        ? [big([[wWrong, 'typoCoral']], y1), big([[wPage, 'typoAccent']], y2)]
        : [big([[wR, 'typoInk']], y1), big([[wOff, 'typoInk'], [wThe, 'typoInk']], y2)];
    };
    const rows = [...side(false), ...side(true)];
    // przyciemnienie sceny za stroną
    const dimMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, toneMapped: false, fog: false });
    const dim = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), dimMat);
    const D = 1.3; // odległość strony od kamery
    const hand = new THREE.Vector3();
    const handLocal = new THREE.Vector3();
    const qHand = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0.3, 0.1));
    const qFull = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const pinTo = (cam) => {
      if (page.parent !== cam) {
        cam.add(page);
        cam.add(dim);
      }
    };
    out.napisInstrukcja = {
      groups: [],
      focus: new THREE.Vector3(heroX(wR.start) + 0.3, 1.3, 0.3),
      update(st, b) {
        const vis = st >= T_IN && st < T_OUT + OUT;
        page.visible = dim.visible = vis;
        if (!vis) return;
        const cam = view.cam;
        pinTo(cam);
        // wielkość kadru w odległości D
        const half = cam.isOrthographicCamera ? (cam.top - cam.bottom) / 2 / cam.zoom : D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        const aspect = view.aspect;
        const fullH = 2 * half * C.wielkosc;
        // od dłoni bohatera (w układzie kamery) do pozycji przed kamerą
        hand.set(heroX(st) + 0.32, 1.22, 0.35);
        cam.updateMatrixWorld();
        handLocal.copy(hand);
        cam.worldToLocal(handLocal);
        const e = st < T_OUT ? smooth((st - T_IN) / (T_FULL - T_IN)) : 1 - smooth((st - T_OUT) / OUT);
        page.position.set(0, 0, -D).lerp(handLocal, 1 - e);
        page.position.y += 0.012 * half * Math.sin(st * 2.1) * e;
        eul.set(0.05 * Math.sin(st * 1.3), -0.08 + 0.04 * Math.sin(st * 0.9), 0.03 + 0.02 * Math.sin(st * 1.7));
        qFull.setFromEuler(eul);
        page.quaternion.slerpQuaternions(qHand, qFull, e);
        // wylot: strona się mnie (zgniatanie w dłoniach)
        const crumple = st >= T_OUT ? smooth((st - T_OUT) / OUT) : 0;
        page.scale.setScalar(Math.max(0.001, (0.5 + (fullH - 0.5) * e) * (1 + 0.025 * b.pulse * e)));
        page.scale.x *= 1 - 0.5 * crumple;
        page.rotation.z += crumple * 2.5;
        // przewracanie strony na "wrong"
        flip.rotation.y = Math.PI * smooth((st - T_FLIP) / FLIP);
        sides[0].visible = flap.visible = flip.rotation.y < Math.PI / 2;
        sides[1].visible = !sides[0].visible;
        shadow.scale.x = Math.max(0.05, Math.abs(Math.cos(flip.rotation.y)));
        shadow.position.z = -0.03 - 0.42 * Math.abs(Math.sin(flip.rotation.y)); // za odchyloną połową kartki
        // pieczątki: spadają z rozmachu (duże → na miejsce) i zostają
        for (const sp of stamps) {
          const u = st - sp.t;
          sp.mesh.visible = u >= 0;
          sp.mesh.scale.setScalar(u < 0.12 ? 2.2 - (u / 0.12) * 1.2 : 1);
        }
        flip.rotation.x = 0.25 * Math.sin(Math.PI * clamp01((st - T_FLIP) / FLIP));
        for (const { r, ws: list } of rows) r.items.forEach((it, i) => r.reveal(it, wipe(st, list[i])));
        // przyciemnienie: kawałek dalej niż strona, na cały kadr
        dim.position.set(0, 0, -D - 0.2);
        const hd = (cam.isOrthographicCamera ? half : (D + 0.2) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) * 2.2;
        dim.scale.set(hd * aspect, hd, 1);
        dimMat.color.set(kit.S.bg);
        dimMat.opacity = C.przyciemnienie * e;
      },
      dispose() {
        page.removeFromParent();
        dim.removeFromParent();
        dimMat.dispose();
        shadowMat.dispose();
      },
    };
  }

  // ================================================================ L9 CHAOS na płytach
  {
    const slabs = city.gapPieces.slabs
      .filter((s) => s.geometry.parameters.width > 1.3)
      .sort((p, q) => p.position.x - q.position.x)
      .slice(0, 5);
    // 1) co beat jedna litera przybija się do płyty jak pieczątka – chaotycznie: krzywo, różnej wielkości, z rozbryzgiem;
    //    przybite trzęsą się na beat;
    // 2) na "steals (the stage)" litery odrywają się od płyt i wyskakują pionowo jak wycinanki z książeczki pop-up
    //    (cień = grubość tektury) – kradną scenę… a scena (płyty) właśnie zapada się w przepaść;
    // 3) lecą z płytami w dół, wymachując się w panice.
    const T_CHAOS = MM.chaos; // pierwsza litera (beat na „Funny”, L9); kolejne co beat
    const bp0 = beatPos(T_CHAOS);
    const tPop = MM.chaosWyskok; // wyskakują (tuż przed „steals”)
    const letters = slabs.map((slab, i) => {
      const R = createLetterRow(THREE, kit, [{ text: 'CHAOS'[i], role: 'typoCoral' }], { height: 1.75, condense: 0.72, flat: true });
      const L = R.letters[0];
      // cień pod licem (w płycie, niewidoczny) – po wyskoczeniu staje się grubością wycinanki
      L.shadow.position.y -= 0.035;
      L.shadow.position.x += 0.045;
      const h = (k) => hash01(i * 13 + k);
      const holder = new THREE.Group(); // środek litery na płycie: obrót i skala pieczątki
      holder.position.set((h(1) - 0.5) * 0.18, slab.geometry.parameters.height / 2 + 0.004, (h(2) - 0.5) * 0.14);
      R.group.position.z = R.capH / 2; // pivot (dół glifu) tak, żeby środek litery wypadł w środku płyty
      holder.add(R.group);
      const sp = new THREE.Mesh(splatGeo, null);
      kit.reg(sp, 'typoCoral', { edges: false, map: splatTex });
      sp.position.y = -0.002;
      sp.rotation.y = h(3) * 6.28;
      holder.add(sp);
      slab.add(holder);
      return {
        holder, L, sp, capH: R.capH, i,
        t: beatTime(bp0 + i),
        rz: (h(4) - 0.5) * 0.7, // krzywo przybita
        sc: 0.85 + h(5) * 0.35, // różnej wielkości
        pop: tPop + i * 0.035,
        ph: h(6) * 6.28,
      };
    });
    out.napisChaos = {
      groups: [],
      focus: new THREE.Vector3(slabs.length ? (slabs[0].position.x + slabs.at(-1).position.x) / 2 : gap.x0, 0, 0),
      update(st, b) {
        for (const C of letters) {
          const a = st - C.t;
          C.holder.visible = a > 0;
          if (a <= 0) continue;
          // pieczątka: wpada duża, obrócona, i "przybija się" do płyty ze sprężystym drgnięciem
          const k = a < 0.16 ? 1.8 - 0.8 * smooth(a / 0.16) : 1 + 0.14 * Math.exp(-(a - 0.16) * 10) * Math.sin((a - 0.16) * 40);
          const beatK = 1 + 0.06 * b.pulse;
          C.holder.scale.set(C.sc * k * beatK, 1, C.sc * k * beatK);
          const shake = 0.09 * b.pulse * (C.i % 2 ? 1 : -1); // przybite trzęsą się na beat, na przemian
          C.holder.rotation.y = C.rz + (a < 0.16 ? 0.6 * (C.i % 2 ? 1 : -1) * (1 - a / 0.16) : shake);
          C.sp.visible = a > 0.12;
          C.sp.scale.setScalar(C.capH * 1.4 * (0.55 + 0.45 * easeOutBack((a - 0.12) / 0.18)));
          // pop-up: obrót o 90° wokół dolnej krawędzi (z przestrzeleniem), potem panika w locie
          const P = C.L.pivot;
          const p = st - C.pop;
          if (p <= 0) {
            P.rotation.set(0, 0, 0);
            P.scale.set(1, 1, 1);
            continue;
          }
          const up = easeOutBack(p / 0.2);
          const flail = smooth(p / 0.3);
          P.rotation.set(
            (Math.PI / 2) * up + 0.25 * flail * Math.sin(p * 17 + C.ph),
            0,
            0.45 * flail * Math.sin(p * 13 + C.ph * 2),
          );
          // rozciągnięcie przy wyskoku
          const s = 1 + 0.25 * Math.exp(-p * 9) * Math.sin(p * 26);
          P.scale.set(2 - s, 1, s);
        }
      },
      dispose() {
        letters.forEach((C) => C.holder.removeFromParent());
      },
    };
  }

  // ================================================================ L11 między liniami (tylna ściana przepaści)
  {
    const { x0, x1 } = gap;
    const cx = (x0 + x1) / 2;
    const Y1 = -2.05;
    const Y2 = -3.75;
    const g = new THREE.Group();
    g.position.set(0, 0, GROUND.wallZ + 0.03);
    const len = x1 - x0 - 0.7;
    const lineGeo = geo(new THREE.BoxGeometry(1, 0.05, 0.02).translate(0.5, 0, 0));
    const tickGeo = geo(new THREE.BoxGeometry(0.05, 0.34, 0.02));
    const lines = [Y1, Y2].map((y) => {
      const ln = new THREE.Mesh(lineGeo, null);
      ln.position.set(x0 + 0.35, y, 0);
      g.add(kit.reg(ln, 'ink', { edges: false }));
      const ticks = [0, 1].map((e) => {
        const tk = new THREE.Mesh(tickGeo, null);
        tk.position.set(x0 + 0.35 + e * len, y, 0);
        g.add(kit.reg(tk, 'ink', { edges: false }));
        return tk;
      });
      return { ln, ticks };
    });
    // Litery (wysokie, wąskie, z cieniem) wyskakują od dolnej linii jedna po drugiej. Na "lines" obie linie
    // zaciskają się na napisie i go zgniatają – dosłownie „między liniami” – potem ściskają go jeszcze na każdy beat.
    const tLines = MM.linie; // linie rysują się tuż przed "Readin' all the nonsense" (L11)
    const big = words(11, 4, 8);
    const LH = 0.025; // pół grubości linii
    const rowB = createLetterRow(THREE, kit, big.map((w) => ({ text: lyric(w.word), role: /lines/i.test(w.word) ? 'typoAccent' : 'typo' })), {
      height: 1.95, condense: 0.6, gap: 0.3, maxWidth: len - 0.6,
    });
    g.add(rowB.group);
    rowB.group.position.set(cx, 0, 0.01);
    const tSqueeze = big.at(-1).start; // "lines"
    const GAP0 = Y1 - Y2 - 2 * LH; // wolne miejsce między liniami
    const cap = rowB.capH;
    // cień przesunięty w prawo-dół, tuż za literą
    for (const L of rowB.letters) {
      L.shadow.position.x += 0.06;
      L.shadow.position.y -= 0.06;
      L.shadow.position.z = -0.004;
      const w = big[L.wi];
      L.t = w.start - 0.04 + L.li * Math.min(0.05, Math.max(0.12, w.end - w.start) / L.n);
    }
    out.napisLinie = {
      groups: [g],
      focus: new THREE.Vector3(cx, -2.6, 1),
      update(st, b, G) {
        g.visible = st >= chasmT0;
        if (!g.visible) return;
        // zacisk: linie dojeżdżają do liter i lekko je zgniatają (sprężyście), potem pompują na beat
        const ts = st - tSqueeze;
        let gap = GAP0;
        if (ts > 0) {
          const tight = cap * 0.86;
          const e = smooth(ts / 0.12);
          const spring = 0.14 * Math.exp(-ts * 9) * Math.sin(ts * 30) * e;
          gap = GAP0 + (tight - GAP0) * e - spring * cap - 0.07 * cap * G * b.pulse * e;
        }
        const shift = (GAP0 - gap) / 2; // o ile każda linia wjechała do środka
        const yBot = Y2 + LH + shift;
        lines.forEach((L, i) => {
          const p = smooth((st - tLines - i * 0.15) / 0.5);
          L.ln.visible = p > 0;
          L.ln.scale.x = Math.max(1e-3, len * p);
          L.ticks[0].visible = p > 0;
          L.ticks[1].visible = p >= 1;
          const y = (i === 0 ? Y1 - shift : Y2 + shift);
          L.ln.position.y = y;
          L.ticks.forEach((tk) => (tk.position.y = y));
        });
        const squash = Math.min(1, gap / cap);
        for (const L of rowB.letters) {
          const u = (st - L.t) / 0.24;
          L.pivot.visible = u > 0;
          if (u <= 0) continue;
          // wyskok od linii z przestrzeleniem, ale nigdy ponad górną linię
          const sy = Math.max(0.001, Math.min(easeOutBack(u), squash));
          L.pivot.position.y = yBot;
          // zgniecione litery rozjeżdżają się na boki (zachowana „objętość”) i przekrzywiają na przemian
          L.pivot.scale.set(1 / Math.sqrt(Math.max(0.5, sy)), sy, 1);
          L.pivot.rotation.z = 0.2 * (L.li % 2 ? 1 : -1) * (1 - squash);
        }
      },
    };
  }

  // ================================================================ L12 puzzel w przekroju gruntu
  {
    const C = A.puzzel;
    const S = 0.7;
    const h = S / 2;
    const r = S * 0.16;
    const shape = new THREE.Shape();
    shape.moveTo(-h, -h);
    shape.lineTo(h, -h);
    shape.lineTo(h, -0.5 * r);
    shape.absarc(h + 0.75 * r, 0, r, (-5 * Math.PI) / 6, (5 * Math.PI) / 6, false);
    shape.lineTo(h, h);
    shape.lineTo(0.5 * r, h);
    shape.absarc(0, h + 0.75 * r, r, -Math.PI / 3, (4 * Math.PI) / 3, false);
    shape.lineTo(-h, h);
    shape.lineTo(-h, -h);
    const Z = GROUND.front;
    const g = new THREE.Group();
    g.position.set(C.x, C.y, Z);
    const hole = new THREE.Mesh(geo(new THREE.ShapeGeometry(shape, 12)), null);
    hole.position.z = 0.015;
    hole.scale.setScalar(1.06);
    g.add(kit.reg(hole, 'sign'));
    const piece = new THREE.Group();
    const body = new THREE.Mesh(geo(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 12 })), null);
    piece.add(kit.reg(body, 'gold'));
    const qTex = wordTexture(THREE, '?', { font: FONTS.szablon, px: 160 });
    const q = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3 * qTex.aspect, 0.4)), null);
    q.position.z = 0.15;
    piece.add(kit.reg(q, 'typoCoral', { edges: false, map: qTex.tex }));
    g.add(piece);
    // podpis z odnośnikiem
    const lab = (text, role) => {
      const { tex, aspect } = wordTexture(THREE, text, { font: FONTS.mono, weight: 'bold' });
      const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.34 * aspect, 0.34).translate((0.34 * aspect) / 2, 0, 0)), null);
      m.position.set(1.05, 0.3, 0.02);
      g.add(kit.reg(m, role, { edges: false, map: tex }));
      return m;
    };
    const labMissing = lab('MISSING PIECE (?)', 'typo');
    const labNeat = lab('FITS SO NEAT ✓', 'typoAccent');
    const dashGeo = geo(new THREE.PlaneGeometry(0.14, 0.03));
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(dashGeo, null);
      d.position.set(0.45 + i * 0.2, 0.12 + i * 0.07, 0.02);
      d.rotation.z = 0.34;
      g.add(kit.reg(d, 'ink', { edges: false }));
    }
    const tA = MM.puzzel; // „Nothing” (L12)
    const tFit = MM.puzzelPasuje; // „fits”
    const tNeat = MM.puzzelNeat; // „neat”
    const START = new THREE.Vector3(-1.9, -2.6, 0.6);
    const HOVER = new THREE.Vector3(-1.0, 0.75, 0.45);
    const HOME = new THREE.Vector3(0, 0, -0.1);
    out.napisPuzzel = {
      groups: [g],
      focus: new THREE.Vector3(C.x, C.y, Z),
      /** bohater (dalej idzie): na "fits" zerka na puzzel i kiwa głową z uznaniem, na "neat" kciuk w górę */
      hero(st) {
        const look = smooth((st - tFit + 0.3) / 0.3) * (1 - smooth((st - tNeat - 1.2) / 0.4));
        const a = st - tFit - 0.25;
        const nod = a > 0 && a < 0.5 ? 0.55 * Math.sin((a / 0.5) * Math.PI) : 0;
        const up = st - tNeat + 0.08;
        const thumb = up > 0 ? easeOutBack(up / 0.25) * (1 - smooth((up - 1.3) / 0.35)) : 0;
        return { turn: -0.55 * look, look: -0.2 * look, nod, thumb };
      },
      update(st, b) {
        g.visible = true;
        piece.visible = st >= tA;
        if (st < tFit) {
          // wylatuje z głębi, krąży niezdecydowany obok dziury, podskakuje na beat
          const u = smooth((st - tA) / 1.0);
          piece.position.lerpVectors(START, HOVER, u);
          piece.position.y += 0.12 * b.pulse * u + 0.06 * Math.sin(st * 5);
          piece.rotation.set(0.3 * Math.sin(st * 2.1) * u, 0.4 * Math.sin(st * 1.3) * u, 2.6 * (1 - u) + 0.5 * Math.sin(st * 2.7));
          piece.scale.setScalar(1);
        } else {
          // "fits": wskakuje na miejsce, klik i drgnięcie
          const u = clamp01((st - tFit) / 0.28);
          const e = u * u;
          piece.position.lerpVectors(HOVER, HOME, e);
          const rz = 0.5 * Math.sin(tFit * 2.7);
          piece.rotation.set(0, 0, rz * (1 - e));
          const a = st - tFit - 0.28;
          piece.scale.setScalar(a > 0 ? 1 + 0.12 * Math.exp(-a * 8) * Math.sin(a * 35) : 1);
          if (st > tNeat) piece.scale.multiplyScalar(1 + 0.08 * b.pulse);
        }
        q.visible = st < tFit + 0.28;
        labMissing.visible = st < tNeat;
        labNeat.visible = st >= tNeat;
        labNeat.scale.setScalar(Math.max(0.001, easeOutBack((st - tNeat) / 0.25)));
      },
    };
  }

  // ================================================================ L13 PURE ABSURDITY na dachach
  {
    const size = A.dachy.rozmiar ?? 1.25;
    const depth = 0.3;
    const SP = 0.18;
    const letters = [];
    const used = new Set();
    for (const spec of A.dachy.slowa) {
      const word = createBarWord(THREE, kit, spec.text, { size: size * (spec.skala ?? 1), depth, spacing: SP, face: spec.akcent ? 'typoCoral' : 'typo' });
      geos.push(...word.geos);
      if (spec.upchnij) {
        // całe słowo na jednym dachu: litery stłoczone na zakładkę (na przemian z przodu i z tyłu, przekrzywione),
        // skrajne mogą wystawać poza krawędź dachu i przechylają się na zewnątrz
        const bd = B(spec.b);
        const gap = 0.03 * size;
        const natural = word.letters.reduce((s, L) => s + L.w, 0) + gap * (word.letters.length - 1);
        const room = bd.w + 2 * (spec.wystaje ?? 0.35);
        const k = Math.min(1, room / natural); // ściśnięcie odstępów (litery zachodzą na siebie)
        const n = word.letters.length;
        let x = (-natural * k) / 2;
        word.letters.forEach((L, i) => {
          const cx = x + (L.w * k) / 2;
          x += (L.w + gap) * k;
          const odd = i % 2 === 1;
          const zOff = (odd ? 0.3 : -0.3) * (k < 1 ? 1 : 0.3);
          L.pivot.position.set(cx, bd.h, bd.d / 2 - 0.55 + zOff);
          const over = Math.abs(cx) + L.w / 2 - bd.w / 2; // ile wystaje poza dach
          const edge = i === 0 || i === n - 1;
          L.rz0 = (odd ? -0.07 : 0.09) + (edge && over > 0 ? -Math.sign(cx) * Math.min(0.32, 0.12 + over * 0.6) : 0);
          L.y0 = bd.h + (odd ? 0.16 * size : 0) + (edge && over > 0 ? 0.04 : 0);
          bd.g.add(L.pivot);
        });
        used.add(bd);
      } else {
      // rozkład liter na kolejne dachy: litera, która się nie mieści, przechodzi na następny budynek
      let n = spec.b;
      let chunk = [];
      const flush = () => {
        if (!chunk.length) return;
        const bd = B(n);
        const wsum = chunk.reduce((s, L) => s + L.w, 0) + SP * size * (chunk.length - 1);
        let x = -wsum / 2;
        for (const L of chunk) {
          L.pivot.position.set(x + L.w / 2, bd.h, bd.d / 2 - 0.45);
          L.y0 = bd.h;
          x += L.w + SP * size;
          bd.g.add(L.pivot);
        }
        used.add(bd);
        chunk = [];
      };
      let room = B(n).w - 0.3;
      for (const L of word.letters) {
        const need = (chunk.length ? SP * size : 0) + L.w;
        if (need > room && chunk.length) {
          flush();
          n++;
          room = B(n).w - 0.3;
        }
        room -= chunk.length ? SP * size + L.w : L.w;
        chunk.push(L);
      }
      flush();
      }
      // czasy wstawania: litery rozłożone od spec.od do spec.do [s]
      const dur = Math.max(0.28, spec.do - spec.od);
      word.letters.forEach((L, i) => letters.push({ ...L, tUp: spec.od + (i / word.letters.length) * dur }));
    }
    used.forEach((bd) => city.clearRoof(bd.g));
    letters.forEach((L, i) => (L.k = i));
    const T_DANCE = MM.dachyTaniec; // „dancin’” (L13)
    const T_HEAVY = MM.ciezki; // „heavy” (taniec kota)
    const T_BEAT = MM.beat; // „beat” (taniec kota)
    const focus = new THREE.Vector3();
    {
      const xs = [...used].map((bd) => bd.g.position.x);
      focus.set((Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...[...used].map((bd) => bd.h)) + 0.6, -2);
    }
    out.napisDachy = {
      groups: [],
      focus,
      update(st, b, G) {
        for (const L of letters) {
          const ru = (st - L.tUp) / 0.24;
          L.pivot.visible = ru > 0;
          if (ru <= 0) continue;
          let y = 0;
          let sy = Math.max(0.001, easeOutBack(ru));
          let sx = 1;
          let rz = 0;
          // taniec: na zmianę co beat, z przechyłem
          if (st >= T_DANCE && st < T_HEAVY - 0.22) {
            y += (b.bi % 2 === L.k % 2 ? 0.45 : 0.08) * size * b.pulse;
            rz = 0.14 * b.sway * (L.k % 2 ? 1 : -1);
          }
          // HEAVY: zamach w górę i uderzenie (zgniecenie)
          const th = st - T_HEAVY;
          if (th > -0.22 && th < 0) y += 0.8 * size * smooth((th + 0.22) / 0.2);
          if (th >= 0) {
            const e = Math.exp(-th * 7);
            sy *= 1 - 0.45 * e * Math.cos(th * 22);
            sx *= 1 + 0.3 * e;
          }
          // BEAT: fala podskoków od lewej
          const tb = st - (T_BEAT + L.k * 0.04);
          if (tb > 0 && tb < 0.32) y += 0.55 * size * 4 * (tb / 0.32) * (1 - tb / 0.32);
          // potem: lekki groove do końca
          if (st > T_BEAT + 0.8) y += 0.05 * G * b.pulse * size;
          L.pivot.position.y = L.y0 + y;
          L.pivot.scale.set(sx, sy, 1);
          L.pivot.rotation.z = (L.rz0 ?? 0) + rz;
        }
      },
      dispose() {
        letters.forEach((L) => L.pivot.removeFromParent());
      },
    };
  }

  // sprzątanie: każdy gag ma dispose; wspólne geometrie zwalnia pierwszy z nich
  for (const g of Object.values(out)) g.dispose ??= () => {};
  const d0 = out.napisLogic.dispose;
  out.napisLogic.dispose = () => {
    d0();
    geos.forEach((g) => g.dispose());
  };
  return out;
}
