// Kinetyczna typografia wpleciona w świat – wspólne klocki dla gagi/napisy.js.
//  - wordTexture / createWordRow: płaskie słowa (tekstura z canvasa) – na jezdni, kartkach, ścianie przepaści.
//    Każde słowo osobno, z odsłanianiem od lewej (reveal), więc pojawiają się dokładnie na śpiewane słowa.
//  - createBarWord: litery 3D "skręcone z belek" (jak części z instrukcji montażu) – na chodniku i na dachach.
//    Bryła belek w roli 'sign' (kontury rysunku), lico w kolorze napisu. Każda litera ma własny pivot u podstawy.
// Kolory: role 'typo' (zwykłe), 'typoAccent' (wyróżnienia), 'typoCoral' – w panelu „Kolory”.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const FONTS = {
  szablon: 'Impact, "Arial Black", sans-serif', // malowane przez szablon (jezdnia, płyty, przepaść)
  mono: '"Courier New", monospace', // kartki, podpisy rysunku
};

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
export const easeOutBack = (v) => {
  const u = clamp01(v);
  return 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2;
};
/** tekst słowa z piosenki do napisu: wielkie litery, apostrof prosty, bez przecinków */
export const lyric = (w) => w.replace(/[,]/g, '').replace(/’/g, "'").toUpperCase();

/**
 * Tekstura z jednym słowem: białe litery na przezroczystym tle (kolor nadaje materiał roli).
 * outline – tylko kontur liter (np. PAPER-THIN). Zwraca { tex, aspect } (szerokość / wysokość).
 */
export function wordTexture(THREE, text, { font = FONTS.szablon, weight = '', px = 150, outline = false } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const f = `${weight} ${px}px ${font}`.trim();
  g.font = f;
  const w = Math.ceil(g.measureText(text).width + px * 0.24);
  const h = Math.ceil(px * 1.3);
  c.width = w;
  c.height = h;
  g.font = f;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const y = h / 2 + px * 0.05;
  if (outline) {
    g.strokeStyle = 'white';
    g.lineJoin = 'round';
    g.lineWidth = px * 0.06;
    g.strokeText(text, w / 2, y);
  } else {
    g.fillStyle = 'white';
    g.fillText(text, w / 2, y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, aspect: w / h };
}

/**
 * Rząd słów: words = [{ text, role?, outline? }].
 * height – wysokość liter (w jednostkach świata), gap – odstęp między słowami (w wysokościach),
 * condense – ściśnięcie w poziomie (napisy na jezdni są wydłużone), maxWidth – zmniejsza całość, żeby się zmieściła,
 * flat – leży na ziemi (góra liter w stronę −z, czytelne od strony ulicy).
 * Rząd jest wyśrodkowany w 0. reveal(item, p): 0 = niewidoczne, 1 = całe słowo (odsłanianie od lewej, bez rozciągania).
 */
export function createWordRow(THREE, kit, words, { height = 1, gap = 0.3, font = FONTS.szablon, weight = '', condense = 1, maxWidth = Infinity, flat = false } = {}) {
  const group = new THREE.Group();
  const items = words.map((w) => ({ ...w, ...wordTexture(THREE, w.text, { font, weight, outline: w.outline }) }));
  const raw = items.reduce((s, it) => s + it.aspect * height * condense, 0) + gap * height * (items.length - 1);
  const k = raw > maxWidth ? maxWidth / raw : 1;
  const H = height * k;
  const geo = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
  if (flat) geo.rotateX(-Math.PI / 2);
  let x = (-raw * k) / 2;
  for (const it of items) {
    it.w = it.aspect * H * condense;
    it.h = H;
    const m = new THREE.Mesh(geo, null);
    m.position.x = x;
    m.scale.set(it.w, flat ? 1 : H, flat ? H : 1);
    kit.reg(m, it.role ?? 'typo', { edges: false, cast: false, map: it.tex });
    group.add(m);
    it.mesh = m;
    it.x = x; // lewa krawędź słowa
    x += it.w + gap * H;
  }
  return {
    group,
    items,
    width: raw * k,
    height: H,
    reveal(it, p) {
      const u = clamp01(p);
      it.mesh.visible = u > 0;
      it.mesh.scale.x = Math.max(1e-4, it.w * u);
      it.tex.repeat.x = Math.max(1e-4, u);
    },
  };
}

/** deterministyczna „losowość” z liczby (0…1) */
export const hash01 = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Rząd liter: jak createWordRow, ale każda litera to osobny obiekt (pivot) – do animacji litera po literze.
 * words = [{ text, role? }]. Każda litera ma lico (rola słowa) i opcjonalnie cień (rola 'typoShadow', ten sam kształt).
 * Pivot litery: środek szerokości, wysokość na dole litery (baseline glifu), więc skalowanie w pionie „rośnie od linii”.
 * flat – leży na ziemi (pivot w płaszczyźnie xz, góra liter w stronę −z).
 * Zwraca { group, letters: [{ ch, wi, li, n, pivot, face, shadow, x, w }], words: [{ letters, x0, x1 }], height, capH, width }.
 */
export function createLetterRow(THREE, kit, words, { height = 1, gap = 0.3, font = FONTS.szablon, weight = '', condense = 1, maxWidth = Infinity, flat = false, shadow = true } = {}) {
  const PX = 150;
  const g = document.createElement('canvas').getContext('2d');
  const f = `${weight} ${PX}px ${font}`.trim();
  g.font = f;
  g.textBaseline = 'middle';
  const em = (s) => g.measureText(s).width / (1.3 * PX); // szerokość w wysokościach kwadu (kwad = 1,3 em)
  // dół i góra glifu względem środka kwadu (w ułamkach wysokości kwadu) – z pomiaru wielkiej litery
  const mt = g.measureText('HMWE');
  const bottom = (-0.05 * PX - mt.actualBoundingBoxDescent) / (1.3 * PX);
  const top = (-0.05 * PX + mt.actualBoundingBoxAscent) / (1.3 * PX);
  const raw = words.reduce((s, w) => s + em(w.text) * height * condense, 0) + gap * height * (words.length - 1);
  const k = raw > maxWidth ? maxWidth / raw : 1;
  const H = height * k;
  const geo = new THREE.PlaneGeometry(1, 1);
  if (flat) geo.rotateX(-Math.PI / 2);
  const group = new THREE.Group();
  const letters = [];
  const outWords = [];
  const texCache = new Map();
  let x = (-raw * k) / 2;
  words.forEach((w, wi) => {
    const chars = [...w.text];
    const wl = [];
    chars.forEach((ch, li) => {
      if (ch === ' ') return;
      const adv = em(ch) * H * condense;
      const cx = x + em(w.text.slice(0, li)) * H * condense + adv / 2;
      if (!texCache.has(ch)) texCache.set(ch, wordTexture(THREE, ch, { font, weight, px: PX }));
      const { tex, aspect } = texCache.get(ch);
      const pivot = new THREE.Group();
      pivot.position.x = cx;
      const mk = (role) => {
        const m = new THREE.Mesh(geo, null);
        m.scale.set(aspect * H * condense, flat ? 1 : H, flat ? H : 1);
        // kwad przesunięty tak, żeby pivot był na dole glifu
        if (flat) m.position.z = bottom * H;
        else m.position.y = -bottom * H;
        kit.reg(m, role, { edges: false, cast: false, map: tex });
        pivot.add(m);
        return m;
      };
      const sh = shadow ? mk('typoShadow') : null;
      const face = mk(w.role ?? 'typo');
      if (sh) sh.renderOrder = -1;
      group.add(pivot);
      const L = { ch, wi, li, pivot, face, shadow: sh, x: cx, w: adv };
      letters.push(L);
      wl.push(L);
    });
    wl.forEach((L) => (L.n = wl.length));
    const ww = em(w.text) * H * condense;
    outWords.push({ letters: wl, x0: x, x1: x + ww });
    x += ww + gap * H;
  });
  return { group, letters, words: outWords, height: H, capH: (top - bottom) * H, width: raw * k };
}

// ---------------------------------------------------------------- litery z belek
// Odcinki [x1, y1, x2, y2] na osiach belek, w wysokościach litery (0…1); szerokość litery W.
const T = 0.2; // grubość belki
const l = 0.1;
const r = 0.5;
const b = 0.1;
const t = 0.9;
const m = 0.5;
const GLYPHS = {
  A: [0.6, [[l, b, l, t], [r, b, r, t], [l, t, r, t], [l, m, r, m]]],
  B: [0.6, [[l, b, l, t], [l, t, 0.4, t], [0.4, m, 0.4, t], [l, m, r, m], [r, b, r, m], [l, b, r, b]]],
  C: [0.6, [[l, b, l, t], [l, t, r, t], [l, b, r, b]]],
  D: [0.6, [[l, b, l, t], [l, t, 0.34, t], [l, b, 0.34, b], [0.34, t, r, 0.68], [0.34, b, r, 0.32], [r, 0.32, r, 0.68]]],
  E: [0.6, [[l, b, l, t], [l, t, r, t], [l, m, 0.42, m], [l, b, r, b]]],
  G: [0.6, [[l, b, l, t], [l, t, r, t], [l, b, r, b], [r, b, r, m], [0.32, m, r, m]]],
  I: [0.2, [[0.1, b, 0.1, t]]],
  L: [0.6, [[l, b, l, t], [l, b, r, b]]],
  O: [0.6, [[l, b, l, t], [r, b, r, t], [l, t, r, t], [l, b, r, b]]],
  P: [0.6, [[l, b, l, t], [l, t, r, t], [l, m, r, m], [r, m, r, t]]],
  R: [0.6, [[l, b, l, t], [l, t, r, t], [l, m, r, m], [r, m, r, t], [0.28, m, r, b]]],
  S: [0.6, [[l, t, r, t], [l, m, l, t], [l, m, r, m], [r, b, r, m], [l, b, r, b]]],
  T: [0.6, [[l, t, r, t], [0.3, b, 0.3, t]]],
  U: [0.6, [[l, b, l, t], [r, b, r, t], [l, b, r, b]]],
  Y: [0.6, [[l, t, 0.3, m], [r, t, 0.3, m], [0.3, b, 0.3, m]]],
};

function buildGlyph(THREE, ch, size, depth) {
  const [W, segs] = GLYPHS[ch];
  const th = T * size;
  const bodies = [];
  const faces = [];
  for (const [x1, y1, x2, y2] of segs) {
    const dx = (x2 - x1) * size;
    const dy = (y2 - y1) * size;
    const axis = Math.abs(dx) < 1e-6 || Math.abs(dy) < 1e-6;
    const L = Math.hypot(dx, dy) + (axis ? th : th * 0.35);
    const ang = Math.atan2(dy, dx);
    const cx = ((x1 + x2) / 2 - W / 2) * size;
    const cy = ((y1 + y2) / 2) * size;
    bodies.push(new THREE.BoxGeometry(L, th, depth).rotateZ(ang).translate(cx, cy, 0));
    faces.push(new THREE.PlaneGeometry(L, th).rotateZ(ang).translate(cx, cy, depth / 2 + 0.006));
  }
  const body = mergeGeometries(bodies);
  const face = mergeGeometries(faces);
  bodies.forEach((g) => g.dispose());
  faces.forEach((g) => g.dispose());
  return { body, face, w: W * size };
}

/**
 * Słowo z liter 3D. Każda litera: pivot (Group) u podstawy, na środku szerokości; bryła z = −depth/2…depth/2.
 * Zwraca { group, letters: [{ ch, pivot, x, w }], width } – słowo wyśrodkowane w 0 (x liter względem środka).
 * face – rola lica (kolor napisu), body – rola bryły (kontury rysunku).
 */
export function createBarWord(THREE, kit, text, { size = 1, depth = 0.25, spacing = 0.2, face = 'typo', body = 'sign' } = {}) {
  const group = new THREE.Group();
  const cache = new Map();
  const letters = [];
  let x = 0;
  for (const ch of text) {
    if (!GLYPHS[ch]) {
      x += 0.5 * size;
      continue;
    }
    if (!cache.has(ch)) cache.set(ch, buildGlyph(THREE, ch, size, depth));
    const gl = cache.get(ch);
    const pivot = new THREE.Group();
    pivot.add(kit.reg(new THREE.Mesh(gl.body, null), body, { cast: false }));
    pivot.add(kit.reg(new THREE.Mesh(gl.face, null), face, { edges: false, cast: false }));
    pivot.position.x = x + gl.w / 2;
    group.add(pivot);
    letters.push({ ch, pivot, x: pivot.position.x, w: gl.w });
    x += gl.w + spacing * size;
  }
  const width = x - spacing * size;
  for (const L of letters) {
    L.x -= width / 2;
    L.pivot.position.x = L.x;
  }
  return { group, letters, width, geos: [...cache.values()].flatMap((g) => [g.body, g.face]) };
}
