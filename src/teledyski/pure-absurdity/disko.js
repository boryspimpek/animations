// Dyskoteka w oknach: od "Impossible?" okna całego miasta migają rytmicznie i zmieniają kolory.
// Każde okno (zapalone i ciemne, bez drzwi) ma nakładkę z miasto.js (bd.g.userData.disco) – tu ustawiamy jej kolor:
// kolor z palety = okno świeci, kolor ciemnego okna = zgaszone (także okna, które normalnie się świecą).
// Start: całe miasto błyska na biało. Potem co 8 beatów zmienia się wzór:
//   iskry  – losowe okna w losowych kolorach, nowe na każdy beat,
//   fala   – co 4. budynek świeci, fala przesuwa się o budynek na beat (dalszy rząd w przeciwną stronę),
//   piętra – świeci co 3. piętro, piętra przeskakują w górę jak winda,
//   błysk  – wszystkie okna błyskają jednym kolorem na każdy beat i gasną.
// Stan liczony z czasu (beatPos) – przewijanie działa.
import { beatPos } from './muzyka.js';
import { palColor } from './styl.js';

export const DISCO = { label: 'Okna: dyskoteka od „Impossible?”' }; // okno: gag.window

const hash = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const DISCO_PATTERNS = ['iskry', 'fala', 'piętra', 'błysk'];

/**
 * buildings – city.buildings; t0 – start [s]; t1 – koniec [s] (Infinity = do końca);
 * kolory – paleta (hex), dlugosc – ile beatów trwa jeden wzór; focus – punkt dla kamery warsztatu
 */
export function createWindowDisco(THREE, kit, { buildings, t0, t1 = Infinity, kolory, dlugosc = 8, focus }) {
  const sets = buildings
    .filter((bd) => bd.g.userData.disco)
    .map((bd) => ({ ...bd.g.userData.disco, bi: bd.i, far: bd.far, seed: bd.ph * 1000, W: bd.g.userData.windows }));
  // framugi w rysunku technicznym: ciemne w oknach, które świecą (W.setOver), po dyskotece – z powrotem stan okien
  const release = () => sets.forEach((s) => s.items.forEach((it, j) => s.W?.setOver(j, null)));
  const params = { dlugosc };
  let pal = [];
  const setPalette = (list) => (pal = list.map((h) => new THREE.Color(h)));
  setPalette(kolory);
  const off = new THREE.Color();
  const c = new THREE.Color();
  const WHITE = new THREE.Color(1, 1, 1);
  const bp0 = Math.round(beatPos(t0)); // start na najbliższym beacie – zmiany wzorów wypadają na uderzenia
  const FLOOR = 1.1;

  return {
    groups: [],
    focus,
    params,
    setPalette,
    window: [t0 - 1, Math.min(t1, t0 + 14)],
    idle() {
      sets.forEach((s) => (s.im.visible = false));
      release();
    },
    update(st) {
      const bp = beatPos(st);
      const on = bp >= bp0 && st < t1;
      for (const s of sets) s.im.visible = on;
      if (!on) return release();
      const k = Math.floor(bp + 1e-6) - bp0; // beat od startu
      const frac = bp - Math.floor(bp);
      const n = pal.length;
      off.set(palColor(kit.S.pal.window));
      const hit = Math.exp(-frac * 4); // rozbłysk na beacie, gaśnie do następnego
      // pierwsze 2 beaty: całe miasto błyska na biało; potem wzory po kolei
      const intro = k < 2;
      const pattern = DISCO_PATTERNS[Math.floor((k - 2) / params.dlugosc) % DISCO_PATTERNS.length];
      for (const s of sets) {
        const dir = s.far ? -1 : 1;
        s.items.forEach((it, j) => {
          let level = 0;
          let col = WHITE;
          if (intro) level = hit;
          else if (pattern === 'iskry') {
            level = hash(s.seed + j, k) < 0.45 ? 1 : 0;
            col = pal[Math.floor(hash(s.seed + j, k + 0.5) * n)];
          } else if (pattern === 'fala') {
            level = (((s.bi * dir + k) % 4) + 4) % 4 === 0 ? 1 : 0.0;
            col = pal[(((s.bi + Math.floor(k / 2)) % n) + n) % n];
          } else if (pattern === 'piętra') {
            const row = Math.floor(it.y / FLOOR);
            level = (((row - k) % 3) + 3) % 3 === 0 ? 1 : 0;
            col = pal[(k + s.bi) % n];
          } else {
            level = hit;
            col = pal[k % n];
          }
          c.copy(off).lerp(col, level);
          s.W?.setOver(j, level > 0.5);
          s.im.setColorAt(j, c);
        });
        s.im.instanceColor.needsUpdate = true;
      }
    },
    dispose() {},
  };
}
