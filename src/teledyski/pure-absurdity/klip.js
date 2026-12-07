// Teledysk "Pure Absurdity": miasto + bohater + gagi na jednej osi czasu (czas piosenki).
// Używany przez 11-pure-teledysk (całość) i 13-pure-gagi (pętla wybranego gagu, kamera wokół niego).
import { SONG, BEATS, beat, beatPos, wordTime, createAudioSync } from './muzyka.js';
import { STYLES, STYLE_OPTIONS, createStyleKit } from './styl.js';
import { CAMS, CAM_OPTIONS, createView } from './kamera.js';
import { createHero, kf, ballFlight, paperBallGeometry } from './postac.js';
import { createCity } from './miasto.js';
import { createNumbering, slabX, lampX } from './numeracja.js';
import { SIGNPOST, createSignpost } from './gagi/drogowskaz.js';
import { NEON, NEON_HOST_H, createNeon, neonHostX } from './gagi/neon.js';
import { MOON, createMoon } from './gagi/ksiezyc.js';
import { PLANE, createPlane } from './gagi/samolot.js';
import { SHADOW_DANCE, createHeroShadow, createShadowDance } from './gagi/cien.js';
import { CHASM, createChasm } from './gagi/przepasc.js';
import { BRIDGE, createBridge } from './gagi/most.js';
import { DOOR, createDoor } from './gagi/drzwi.js';
import { TITLE, createTitle } from './gagi/tytul.js';
import { TYPO, createTypography } from './gagi/napisy.js';
import { CAT, createCat } from './gagi/kot.js';
import { CAT_DANCE, createCatDance } from './gagi/kot-taniec.js';
import { createDirector } from './rezyser.js';
import { createStyleTrack } from './przejscia.js';
import { flickerOn, createPageFlip } from './przejscie-fx.js';
import { createColorPanel } from './kolory.js';
import { createDimensions } from './wymiary.js';
import { HYDRANT, createHydrant } from './hydrant.js';
import { DISCO, createWindowDisco } from './disko.js';
import { WINDOW_LIFE, createWindowLife } from './okna.js';
import { SHEET, createSheet } from './gagi/arkusz.js';

export const STEP = 0.78; // długość kroku

// ---------------------------------------------------------------- oś czasu bohatera
// Intro: stoi i czyta. "Logic": rusza (na najbliższym beacie). "threw": rzuca instrukcję przez ramię.
const T_LOGIC = wordTime(0, 'Logic').start;
// stopa ląduje 1 beat po starcie, potem co 2 beaty – na beatach o parzystości LAND_BEAT (mocne uderzenia:
// beat 31 = kick na "day of", ręczne znaczniki co 4 beaty: 31, 35, …). Start: pierwszy taki beat po "Logic".
const LAND_BEAT = 31;
let bpStart = Math.ceil(beatPos(T_LOGIC));
if ((bpStart + 1 - LAND_BEAT) % 2 !== 0) bpStart++;
const BP_START = bpStart;
const T_THROW = wordTime(0, 'threw').start - 0.25;
const THROW_LEN = 0.7;
const T_RELEASE = T_THROW + THROW_LEN * 0.5;
const { detach: T_DETACH, land: T_LAND, spin: T_SPIN } = SIGNPOST.times;
// lot wyrzuconej instrukcji: łuk przez ramię (z ręki na wys. y0, wznosi się o h) i lądowanie na chodniku
// dokładnie wtedy, gdy ruszają strzałki drogowskazu (FLY_LAND po wyrzucie)
const FLY_LAND = T_SPIN - T_RELEASE;
const FLY = (() => {
  const y0 = 2.05;
  const yL = 0.02; // leży na płycie chodnika
  const h = 0.3;
  const s = (Math.sqrt(h) + Math.sqrt(h + y0 - yL)) / FLY_LAND; // y0 + vy·T − a·T² = yL, wierzchołek łuku h nad y0
  return { y0, yL, a: s * s, vy: 2 * s * Math.sqrt(h), vx: -1.4, vz: 0.4 };
})();
const T_TWO = wordTime(2, 'Two').start;
const T_RIGHT = wordTime(2, 'right').end;

/** Liczba kroków i pozycja bohatera w chwili t (czas piosenki). */
export const heroSteps = (t) => Math.max(0, (beatPos(t) - BP_START) / 2);
export const heroX = (t) => heroSteps(t) * STEP;

// gdzie patrzy bohater: -1 w dół … 1 w górę (reakcje na gagi)
const LOOK = [
  [T_LOGIC, 0], [T_LOGIC + 0.4, 0.35], [T_LOGIC + 1.6, 0],
  [T_DETACH + 0.15, 0], [T_DETACH + 0.5, 0.7], [T_LAND - 0.3, 0.2], [T_LAND + 0.05, -0.45], // strzałka nad głową, potem w dół
  [T_TWO + 0.05, -0.35], [T_TWO + 0.4, 0.75], [T_RIGHT, 0.75], [T_RIGHT + 0.5, 0], // neon
];
// ---------------------------------------------------------------- UKŁAD GAGÓW (czas i miejsce)
// Tu ustawiamy, kiedy i gdzie dzieją się gagi, które da się przestawiać.
/** pozycja latarni w siatce miejskich latarni (co 6 od x = 3) najbliższej podanemu x */
const lampGrid = (x) => 3 + 6 * Math.round((x - 3) / 6);
/** beat najbliższy chwili t */
const nearestBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
const T_IMPOSSIBLE = wordTime(10, 'Impossible?').start;
// Miejsca: płyty chodnika (slabX(n) – środek płyty n), budynki B1…, latarnie L1… – włącz „numeracja” w GUI.
const ARRANGE = {
  // czarny kot: na początku wskakuje na dach B3 i idzie w lewo po dachach (B2, B1, dalsze), skoki na beatach.
  //   start [s] – kiedy wskakuje, wskok – gdzie na dachu B3 (0 = lewy koniec, 1 = prawy), krok – metry na 1 beat, skala – wielkość, dachy – po ilu dachach siada (null = do końca rzędu)
  kot: { b: 3, start: 0.2, wskok: 0.5, krok: 0.42, skala: 1.3, dachy: null },
  // ten sam kot w zakończeniu: od chwili „pojawia” [s] czeka na płycie chodnika (za drzwiami), siedzi i kiwa się w rytm,
  // na „Pure” (L13) tańczy na tylnych łapach, na „heavy beat” podskok z obrotem; gdy wyrastają drzwi – biegnie
  // i wskakuje do środka beat przed bohaterem. dx – przesunięcie na płycie [m] (na lewej krawędzi płyty 35 stoi latarnia),
  // z – odległość od budynków (bohater idzie po z = 0.1, krawężnik ok. 1.2), kierunek – obrót przodem do kamery [rad]
  kotTaniec: { plyta: 35, dx: 0.45, z: 0.75, pojawia: 45, kierunek: -2.3 },
  // hydrant przy krawężniku przed budynkiem b (numer B jak w numeracji; −1 = pierwszy na lewo od B1, −2 = następny…),
  // dx – przesunięcie od środka budynku [m], z – odległość od budynków (krawężnik ok. 1.2, latarnie 0.95)
  // przeciek [s]: kapie – pierwsze krople, cieknie – ciurkanie, pryska – pryska spod zakrętek na beaty,
  // wybuch – kopułka wylatuje i bije fontanna (na najbliższym beacie); kot idący wtedy po dachu się płoszy
  hydrant: { b: -1, dx: 0, z: 0.85, kapie: 3, cieknie: 8, pryska: 10, wybuch: 11.5 },
  // dyskoteka w oknach: od [s] (domyślnie słowo "Impossible?") do [s] (null = do końca), dlugosc – ile beatów trwa
  // jeden wzór (iskry → fala → piętra → błysk), kolory – paleta świecących okien
  disko: { od: T_IMPOSSIBLE, do: null, dlugosc: 8, kolory: ['#ff4f6d', '#ffd166', '#6fd3ff', '#a5ff5c', '#b48cff'] },
  // życie w oknach (okna.js): pojedyncze okna zapalają się / gasną na beat – szansa, że okno w danej serii jest
  // przełączone, seria = [min, max] beatów; od [s]. Zaglądania zza firanki: t [s] (dociągane do beatu),
  // dx – o ile [m] przed bohaterem szukać okna (budynek pierwszego rzędu), kto: 'ktos' albo 'kot', pietro: 1 (domyślnie) albo 2
  okna: {
    szansa: 0.05, seria: [2, 8], od: 0,
    zagladania: [
      { t: 9.4, dx: 1.2, kto: 'ktos' },
      { t: 23.6, dx: 1, kto: 'ktos' },
      { t: 30.4, dx: 1.5, kto: 'kot' },
      { t: 36.8, dx: 2, kto: 'ktos', pietro: 2 }, // pierwsze piętro zasłaniają kartki na sznurku
      { t: 56.6, dx: 1.5, kto: 'ktos' },
    ],
  },
  // zakończenie: miasto okazuje się rysunkiem na arkuszu – rama arkusza rysuje się wokół kadru, strefy (A–D, 1–8),
  // tabliczka z rogu wjeżdża w róg ramy, NOBODY przekreślone, odcisk łapki kota; potem pieczątka (drzwi.pieczatka)
  // od – beat startu (liczony od beatu, na którym bohater staje przed drzwiami: drzwi.stopBeat + od)
  arkusz: { od: 9 },
  // drogowskaz: płyta 4 (strzałki ruszają, gdy wyrzucona instrukcja spada)
  drogowskaz: { x: slabX(4) },
  // neon: zapala się (start migotania) – most i reszta gagu bez zmian
  neon: { zapal: 19.6 }, // [s] – "Two" jest w 19,19 s
  // budynki (numery B jak w numeracji), w których witryna sklepu jest zgaszona
  witrynyZgaszone: [2, 5, 8],
  // usunięte latarnie: numery w miejskiej siatce latarni (co 6 od x = 3; przed zmianami = L1, L2… z numeracji)
  latarnieUsuniete: [1],
  // oznaczenia na budynkach: b – numer budynku (B jak w numeracji), dalej TYLKO te oznaczenia, które mają być:
  //   h – wymiar wysokości, w – szerokość na chodniku, kota – kota na dachu, zero – kota ±0.00 na chodniku
  //   wartość: true = prawdziwa liczba, napis = własny tekst, np. { b: 3, kota: true }, { b: 7, h: '12.00 (APPROX.)', w: true }
  //   sam numer (np. 5) = wysokość + szerokość + kota na dachu
  wymiary: [{ b: 1, h: false, kota: false, w: false, zero: true },
    { b: 5, h: '4.20 m', kota: false, w: false, zero: false },
    { b: 8, h: false, kota: '4.20', w: false, zero: false },
  ],
  // szalona latarnia z tańczącym cieniem: latarnia przy budynku z neonem (bohater mija ją ok. 0:27)
  cien: { lampX: () => lampGrid(neonHostX(heroX) - 2.4), t0: wordTime(4, 'No').start, danceBeats: 8 },
  // księżyc rysowany cyrklem + spadająca gwiazda (+8 beatów)
  ksiezyc: { t0: wordTime(3, 'Same').start },
  // instrukcja wraca z wiatrem, bohater łapie ją, czyta, zgniata w kulkę i rzuca przed siebie (wyrzut w release)
  // złapanie przed "readin’": na "half’s" (0:39,1) – na "readin’" (0:40,4) bohater już czyta (najazd kamery na kartkę);
  // wyrzut kulki bez zmian: 2,8 s po "readin’" (0:43,2)
  kulka: { catch: wordTime(8, 'half’s').start, release: wordTime(8, 'readin’').start + 2.8, stopSlab: 24 },
  // przepaść: od połowy płyty 22, szerokość 6 płyt, otwiera się na beacie ok. 1 s przed "Impossible?"
  przepasc: { x0: slabX(22), width: 6 * 1.5, t0: nearestBeat(T_IMPOSSIBLE - 1.0) },
  // most: pierwsza deska ląduje pod stopą na "Impossible?", kolejne tuż przed stopą
  most: { t0: T_IMPOSSIBLE },
  // zakończenie: bohater staje przed drzwiami na beacie 153 (0:62,7); drzwi wyrastają 4 kroki wcześniej
  // pieczątka CERTIFIED ABSURD: na beacie najbliższym podanej chwili [s] (68,35 = beat 167, znacznik co 4 beaty)
  drzwi: { stopBeat: 153, pieczatka: 68.35 },
  // napis tytułowy przypięty do kamery: wchodzi od (na beat), od do zaczyna się rozpadać; y – wysokość (−1 dół … 1 góra ekranu)
  tytul: { tekst: 'PURE ABSURD', pod: 'MUSIC VIDEO', od: 0.9, do: 4.6, y: 0.5, szer: 0.66 },
  // kinetyczna typografia (gagi/napisy.js) – miejsca napisów; czasy biorą się ze śpiewanych słów
  napisy: {
    logic: { x: 1.1, z: -0.55 }, // L0 LOGIC: lewy koniec napisu, tylna krawędź liter (padają do tyłu, licem do góry)
    jezdnia: { x: 6.5 }, // L1: środek napisów na jezdni
    // L6: sznurek z kartkami – haki na fasadach (b = budynek B z numeracji, x, y = wysokość haka)
    sznurek: { od: { b: 5, x: 16.6, y: 3.5 }, do: { b: 8, x: 28.6, y: 3.4 } },
    // L8: wstawka – strona instrukcji przed kamerą; wielkosc = część wysokości kadru, przyciemnienie sceny 0…1 (1 = osobna scena)
    instrukcja: { wielkosc: 0.78, przyciemnienie: 0.55 },
    puzzel: { x: 42.4, y: -0.85 }, // L12: puzzel w przekroju gruntu za przepaścią
    // L13: litery na dachach (od budynku b; co się nie mieści, przechodzi na następny dach);
    //   upchnij – całe słowo na jednym dachu, litery na zakładkę, wystaje – ile [m] mogą wyjść poza dach z każdej strony, skala – wielkość liter względem rozmiaru
    dachy: {
      rozmiar: 1.1,
      slowa: [
        { text: 'PURE', b: 11, slowo: 'Pure' },
        { text: 'ABSURD', b: 12, slowo: 'absurdity', akcent: true, upchnij: true, wystaje: 0.6, skala: 0.85 },
      ],
    },
  },
  // automat suwaków: [czas, luz w chodzie, kołysanie miasta]; między punktami płynne przejście
  // od startu rośnie stopniowo (rozpędza się), na "Impossible?" osiąga pełny groove i trzyma go do końca
  groove: [
    [0, 0.2, 0.5],
    [T_IMPOSSIBLE, 1, 3],
  ],
  // krzywa narastania między punktami (ease-in, funkcja potęgowa u^k): 1 = równo (liniowo),
  // 2 = kwadratowo, 3 = sześciennie… – im większa, tym dłużej prawie stoi i tym ostrzej przyspiesza pod koniec
  grooveKrzywa: { luz: 1, kolysanie: 3.5 },
};
const GROOVE_LUZ = ARRANGE.groove.map(([t, l]) => [t, l]);
const GROOVE_CITY = ARRANGE.groove.map(([t, , g]) => [t, g]);
/** jak kf, ale między punktami narasta potęgowo (ease-in): v0 + (v1 − v0) · u^k */
function rampIn(t, keys, k) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      return v0 + (v1 - v0) * Math.pow((t - t0) / (t1 - t0), k);
    }
  }
  return keys[keys.length - 1][1];
}
const K = ARRANGE.kulka;
const T_FLYIN = K.catch - 1.2; // kartka wlatuje zza lewej krawędzi
const T_CRUMPLE = K.release - 1.6; // początek zgniatania (trwa 1 s, potem kulka w dłoniach)
const FWD_LEN = 0.7; // rzut przed siebie; wyrzut w 0.55 długości
const T_FWD = K.release - FWD_LEN * 0.55;

// reakcje na późniejsze gagi dokłada każdy gag sam (gag.hero(st) → { look, nod, turn, lean, thumb }), sumują się

const THROW = { label: 'Rzut instrukcją przez ramię', window: [T_LOGIC - 1.0, T_RELEASE + 2.0] };
const BALL = { label: 'Instrukcja wraca → zgniata → rzuca kulkę', window: [T_FLYIN - 1.0, K.release + 3.0] };
export const GAGS = {
  tytul: TITLE, rzut: THROW, kot: CAT, kotTaniec: CAT_DANCE, hydrant: HYDRANT, disko: DISCO, drogowskaz: SIGNPOST, neon: NEON, ksiezyc: MOON, cien: SHADOW_DANCE, samolot: PLANE, kulka: BALL,
  przepasc: CHASM,
  most: BRIDGE,
  drzwi: DOOR,
  okna: WINDOW_LIFE,
  arkusz: SHEET,
  ...TYPO,
};
/** Gagi włączone do teledysku. Pozostałe są tylko w warsztacie (czekają na swoje miejsce w klipie). */
export const IN_CLIP = ['tytul', 'kot', 'kotTaniec', 'hydrant', 'disko', 'drogowskaz', 'neon', 'ksiezyc', 'cien', 'samolot', 'przepasc', 'most', 'drzwi', 'okna', 'arkusz', ...Object.keys(TYPO)];
export const GAG_OPTIONS = Object.fromEntries(Object.entries(GAGS).map(([k, g]) => [g.label, k]));

export function createClip(ctx, { workshop = false } = {}) {
  const { THREE, scene, gui } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const pick = (key, dict, def) => (dict[url.get(key)] ? url.get(key) : def);
  const params = {
    gag: pick('gag', GAGS, 'drogowskaz'),
    styl: pick('styl', STYLES, 'blueprint'),
    kamera: pick('kam', CAMS, workshop ? 'free' : 'rez'),
    automat: true,
    krzywaLuz: ARRANGE.grooveKrzywa.luz,
    krzywaGroove: ARRANGE.grooveKrzywa.kolysanie,
    luz: 0.5,
    groove: 1,
    muzyka: false,
    numeracja: url.get('num') === '1',
    // przesunięcie kroków względem beatu [s]: + kroki później, − wcześniej (pozycja bohatera się nie zmienia)
    krokiPrzes: +(url.get('kroki') ?? 0),
    hydrantGlowa: 1.9, // obrót głowy na wybuch hydrantu [rad] (kreskówkowo – ponad 90°)
  };

  ctx.camera.fov = 35; // kamera swobodna: węższy obiektyw, mniej zniekształceń na brzegach
  const kit = createStyleKit(THREE, ctx);
  const view = createView(ctx, kit);

  // gagi (pozycje wynikają z tego, gdzie bohater będzie w danym momencie piosenki)
  const signpost = createSignpost(THREE, kit, { heroX, x: ARRANGE.drogowskaz.x });
  const A = ARRANGE.cien;
  const dance = createShadowDance(THREE, kit, { heroX, lampX: A.lampX(), t0: A.t0, danceBeats: A.danceBeats });

  const city = createCity(THREE, kit, {
    finds: [
      { kind: 'bone', x: 6 },
      { kind: 'key', x: 22 },
      { kind: 'chest', x: signpost.landX }, // strzałka wskaże skarb
    ],
    clear: [signpost.x, signpost.landX, dance.lampX, ...ARRANGE.latarnieUsuniete.map(lampX)],
    shopsOff: ARRANGE.witrynyZgaszone,
    hosts: [{ x: neonHostX(heroX), h: NEON_HOST_H }],
    gap: { x0: ARRANGE.przepasc.x0, x1: ARRANGE.przepasc.x0 + ARRANGE.przepasc.width },
  });
  const P = ARRANGE.przepasc;
  const chasm = createChasm(THREE, kit, { gap: { x0: P.x0, x1: P.x0 + P.width }, pieces: city.gapPieces, t0: P.t0 });
  scene.add(city.group);
  const neon = createNeon(THREE, kit, { host: city.hosts[0], lightAt: ARRANGE.neon.zapal });
  const numbering = createNumbering(THREE, {
    buildings: city.buildings,
    lampXs: [...city.lamps.map((l) => l.x), dance.lampX].sort((a, b) => a - b),
  });
  city.group.add(numbering.group);
  // hydrant: budynek b liczony od B1 (ujemne – na lewo od B1); woda spada też na dachy pobliskich budynków
  const H = ARRANGE.hydrant;
  const T_BURST = nearestBeat(H.wybuch);
  // bohater na wybuch hydrantu odwraca głowę przez bliższe ramię (hydrant jest z tyłu, przy krawężniku),
  // wodzi wzrokiem za kopułką w górę, a tuż przed ruszeniem płynnie wraca głową do przodu
  const T_WALK0 = BEATS[BP_START];
  const BURST_TURN = [[T_BURST - 0.04, 0], [T_BURST + 0.2, 1], [T_LOGIC - 0.2, 1], [T_WALK0 + 0.05, 0]];
  const BURST_LOOK = [[T_BURST + 0.05, 0], [T_BURST + 0.45, 0.55], [T_BURST + 0.9, 0.3], [T_LOGIC - 0.2, 0.25], [T_WALK0 + 0.05, 0]];
  const hydrant = (() => {
    const row = city.buildings.filter((bd) => !bd.far).sort((p, q) => p.g.position.x - q.g.position.x);
    const i1 = row.findIndex((bd) => bd.g.position.x >= -1);
    const bd = row[Math.max(0, Math.min(row.length - 1, i1 + (H.b < 0 ? H.b : H.b - 1)))];
    const hx = bd.g.position.x + H.dx;
    const roofs = row
      .filter((r) => Math.abs(r.g.position.x - hx) < 8)
      .map((r) => ({ x0: r.g.position.x - r.w / 2 - 0.1, x1: r.g.position.x + r.w / 2 + 0.1, z0: r.g.position.z - r.d / 2 - 0.1, z1: r.g.position.z + r.d / 2 + 0.1, h: r.h }));
    return createHydrant(THREE, kit, { x: hx, z: H.z, times: { kapie: H.kapie, cieknie: H.cieknie, pryska: H.pryska, wybuch: T_BURST }, roofs });
  })();
  const DK = ARRANGE.disko;
  const disco = createWindowDisco(THREE, kit, {
    buildings: city.buildings, t0: DK.od, t1: DK.do ?? Infinity, kolory: DK.kolory, dlugosc: DK.dlugosc,
    focus: new THREE.Vector3(heroX(DK.od) + 3, 3, -2),
  });
  const windowLife = createWindowLife(THREE, kit, { buildings: city.buildings, heroX, A: ARRANGE.okna });
  const dims = createDimensions(THREE, kit, { buildings: city.buildings, ids: ARRANGE.wymiary });
  const planeGag = createPlane(THREE, kit, { heroX, neon });
  const moon = createMoon(THREE, kit, { view, t0: ARRANGE.ksiezyc.t0 });
  // most z neonu: deski wlatują pojedynczo – pierwsza pod stopę w chwili otwarcia przepaści, kolejne tuż przed stopą
  const bridge = createBridge(THREE, kit, { gap: { x0: P.x0, x1: P.x0 + P.width }, neon, heroX, t0: ARRANGE.most.t0 });
  const title = createTitle(THREE, { view, ...ARRANGE.tytul, focus: new THREE.Vector3(heroX(0), 1.6, 0) });
  const door = createDoor(THREE, kit, { stopBeat: ARRANGE.drzwi.stopBeat, stampAt: ARRANGE.drzwi.pieczatka, heroX, heroSteps, STEP, view });
  ctx.renderer.localClippingEnabled = true; // bohater znika w progu drzwi
  const sheet = createSheet(THREE, kit, { view, t0: BEATS[ARRANGE.drzwi.stopBeat + ARRANGE.arkusz.od], stampAt: door.times.stamp });
  const KT = ARRANGE.kotTaniec;
  const cat = createCat(THREE, kit, { buildings: city.buildings, ...ARRANGE.kot, koniec: KT.pojawia, strach: T_BURST + 0.12 });
  const catDance = createCatDance(THREE, kit, {
    x: slabX(KT.plyta) + KT.dx, z: KT.z, pojawia: KT.pojawia, kierunek: KT.kierunek, skala: ARRANGE.kot.skala, door, stopBeat: ARRANGE.drzwi.stopBeat,
  });
  const typo = createTypography(THREE, kit, {
    A: ARRANGE.napisy, city, gap: { x0: P.x0, x1: P.x0 + P.width }, chasmT0: P.t0, heroX, view,
  });
  const gagObj = { tytul: title, kot: cat, kotTaniec: catDance, hydrant, disko: disco, drogowskaz: signpost, neon, samolot: planeGag, cien: dance, ksiezyc: moon, przepasc: chasm, most: bridge, drzwi: door, okna: windowLife, arkusz: sheet, ...typo };
  const gags = Object.values(gagObj);
  gags.forEach((g) => g.groups.forEach((o) => city.group.add(o)));
  // w teledysku: gagi z IN_CLIP; w warsztacie dodatkowo wybrany gag
  const isActive = (key) => IN_CLIP.includes(key) || (workshop && params.gag === key);

  const hero = createHero(THREE, kit);
  hero.group.position.z = 0.1;
  city.group.add(hero.group);
  // cień od najbliższej latarni (przez cały klip; w L8 odkleja się i tańczy)
  const heroShadow = createHeroShadow(THREE, kit);
  city.group.add(heroShadow.group);
  const lampBulbs = city.lamps.map((l) => ({ x: l.x, l }));
  const light = new THREE.Vector3();
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2), null);
  blob.position.y = 0.015;
  blob.scale.set(1.3, 1, 0.6);
  city.group.add(kit.reg(blob, 'blob', { edges: false, cast: false }));

  // wyrzucona instrukcja
  const manual = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55), null);
  kit.reg(manual, 'paper', { edges: true });
  city.group.add(manual);
  const manualX0 = heroX(T_RELEASE) - 0.1;
  // kulka ze zgniecionej instrukcji
  const ball = new THREE.Mesh(paperBallGeometry(THREE), null);
  kit.reg(ball, 'paper', { edges: true });
  ball.scale.setScalar(0.13);
  city.group.add(ball);
  const ballX0 = heroX(K.release) + 0.35;
  // siła rzutu dobrana tak, żeby kulka zatrzymała się na środku płyty K.stopSlab
  const ballOpts = { y0: hero.hipY + 0.95, vx: 3, vy: 2.6 };
  {
    const want = slabX(K.stopSlab) - ballX0;
    let lo = 0.3;
    let hi = 9;
    for (let i = 0; i < 40; i++) {
      ballOpts.vx = (lo + hi) / 2;
      if (ballFlight(60, ballOpts).x < want) lo = ballOpts.vx;
      else hi = ballOpts.vx;
    }
  }

  const audio = createAudioSync({ clock: ctx.clock });
  const applyStyle = () => {
    kit.apply(params.styl);
    view.applyStyle();
    for (const r of ['hero', 'heroCap', 'heroCapLine', 'heroCapRim']) kit.matFor(r).clippingPlanes = [door.clip];
    hero.group.traverse((o) => o.name === 'capLogo' && (o.material.clippingPlanes = [door.clip])); // znak ma własną teksturę
    kit.outlineMat.clippingPlanes = [door.clip];
    for (const r of catDance.rig.roles) kit.matFor(r).clippingPlanes = [catDance.clip]; // kot znika w progu drzwi
    blob.visible = kit.S.blobOpacity > 0;
  };
  applyStyle();
  view.setMode(params.kamera === 'rez' && workshop ? 'free' : params.kamera);
  /** zmiana stylu bez przebudowy panelu (w trakcie efektu przejścia) */
  const setStyleQuiet = (key) => {
    params.styl = key;
    applyStyle();
  };
  let guiStyle = params.styl;
  let pageFx = null; // { from, to, p } – trwa przewrócenie strony
  const pageFlip = createPageFlip(THREE, ctx.renderer);

  // ---------------------------------------------------------------- GUI
  if (workshop)
    gui.add(params, 'gag', GAG_OPTIONS).name('gag (w pętli)').onChange(() => view.setMode(params.kamera));
  const camOptions = workshop ? Object.fromEntries(Object.entries(CAM_OPTIONS).filter(([, k]) => k !== 'rez')) : CAM_OPTIONS;
  if (workshop && params.kamera === 'rez') params.kamera = 'free';
  gui.add(params, 'kamera', camOptions).name('kamera').onChange((m) => {
    view.setMode(m);
    if (director) director.visible = m === 'rez';
    ctx.clock.seek(ctx.clock.time); // od razu pokaż kadr nowej kamery (także na pauzie)
  });
  const styleCtl = gui.add(params, 'styl', STYLE_OPTIONS).name('styl').onChange(() => {
    applyStyle();
    colors.rebuild();
    guiStyle = params.styl;
  });
  // przełącznik rysunek techniczny ↔ komiks: w teledysku T dodaje przejście w panelu „Przejścia stylu” (przejscia.js),
  // w warsztacie po prostu przełącza styl
  const STYLE_PAIR = ['blueprint', 'komiks'];
  const onStyleKey = (e) => {
    if (e.target.closest('input, textarea, select') || e.repeat || e.code !== 'KeyT') return;
    if (styleTrack) styleTrack.add();
    else styleCtl.setValue(params.styl === STYLE_PAIR[0] ? STYLE_PAIR[1] : STYLE_PAIR[0]);
  };
  window.addEventListener('keydown', onStyleKey);
  // rozgrzewka: materiały obu stylów skompilowane z góry, żeby przełączenie w trakcie nie przycięło obrazu
  for (const k of STYLE_PAIR) {
    kit.apply(k);
    ctx.renderer.compile(scene, view.cam);
  }
  applyStyle();
  gui.add(params, 'automat').name('automat luzu i kołysania');
  const reseek = () => ctx.clock.seek(ctx.clock.time);
  gui.add(params, 'krzywaLuz', 0.5, 6, 0.1).name('automat: krzywa luzu').onChange(reseek);
  gui.add(params, 'krzywaGroove', 0.5, 6, 0.1).name('automat: krzywa kołysania').onChange(reseek);
  gui.add(params, 'luz', 0, 1.5, 0.01).name('luz w chodzie').listen();
  gui.add(params, 'krokiPrzes', -0.2, 0.2, 0.005).name('kroki: przesunięcie [s]').onChange(() => ctx.clock.seek(ctx.clock.time));
  gui.add(params, 'hydrantGlowa', 0, 2.8, 0.05).name('hydrant: obrót głowy').onChange(() => ctx.clock.seek(ctx.clock.time));
  gui.add(neon, 'lightAt', ARRANGE.neon.zapal - 1, ARRANGE.neon.zapal + 6, 0.01).name('neon: zapalenie [s]').onChange(() => ctx.clock.seek(ctx.clock.time));
  gui.add(params, 'groove', 0, 2.5, 0.01).name('kołysanie miasta').listen();
  gui.add(params, 'muzyka').name('♪ muzyka').onChange((v) => (audio.enabled = v));
  const catGui = gui.addFolder('Kot na dachach').close();
  const replanCat = () => {
    cat.replan();
    reseek();
  };
  catGui.add(cat.params, 'start', 0, 12, 0.05).name('wskakuje [s]').onChange(replanCat);
  catGui.add(cat.params, 'krok', 0.15, 0.6, 0.01).name('krok [m / beat]').onChange(replanCat);
  catGui.add(cat.params, 'skala', 0.5, 2.5, 0.05).name('wielkość').onChange((v) => {
    catDance.params.skala = v;
    reseek();
  });
  catGui.add(catDance.params, 'kierunek', -Math.PI, 0, 0.01).name('taniec: obrót do kamery').onChange(reseek);
  gui.add(params, 'numeracja').name('numeracja (płyty, B, L)').onChange((v) => (numbering.group.visible = v));
  numbering.group.visible = params.numeracja;
  // kwadraciki z paletą: zmiana od razu przemalowuje scenę, „zapisz kolory” → dane/kolory.json
  const colors = createColorPanel(gui, {
    styleKey: () => params.styl,
    onChange: () => {
      kit.refresh();
      applyStyle();
      ctx.clock.seek(ctx.clock.time); // przelicz klatkę (też na pauzie)
    },
  });

  // światłocień budynków w komiksie (cienie pod gzymsami, we wnękach okien, gruby kontur)
  const cel = STYLES.komiks.cel;
  const celGui = gui.addFolder('Światłocień komiksu').close();
  const celChange = () => {
    kit.refresh('komiks');
    applyStyle();
    ctx.clock.seek(ctx.clock.time);
  };
  celGui.add(cel, 'on').name('włączony').onChange(celChange);
  celGui.add(cel, 'shade', 0, 1, 0.01).name('cień gzymsu').onChange(celChange);
  celGui.add(cel, 'okna', 0, 1, 0.01).name('cień w oknach').onChange(celChange);
  celGui.addColor(cel, 'color').name('kolor cienia').onChange(celChange);

  // odręczne kontury budynków w rysunku technicznym (styl.js, sketchMat); adres ?szkic=0 wyłącza
  const SK = STYLES.blueprint.sketch;
  if (url.get('szkic') != null) SK.on = url.get('szkic') !== '0';
  if (url.get('drzenie') != null) SK.boil = url.get('drzenie') !== '0';
  const skChange = () => {
    kit.refreshSketch();
    ctx.clock.seek(ctx.clock.time);
  };
  const skGui = gui.addFolder('Szkic konturów (rysunek)').close();
  skGui.add(SK, 'on').name('włączony').onChange(skChange);
  skGui.add(SK, 'ext', 0, 0.5, 0.005).name('za narożnik [m]').onChange(skChange);
  skGui.add(SK, 'off', 0, 0.15, 0.001).name('przesunięcie [m]').onChange(skChange);
  skGui.add(SK, 'skew', 0, 0.15, 0.001).name('przekrzywienie [m]').onChange(skChange);
  skGui.add(SK, 'boil').name('drżenie').onChange(skChange);
  skGui.add(SK, 'fps', 1, 24, 1).name('drżenie: rysunki / s').onChange(skChange);
  skGui.add(SK, 'ulica').name('też chodnik i ulica').onChange(skChange);
  skGui.add(SK.okna, 'narozniki', 0, 1, 0.01).name('okna: za narożnik (×)').onChange(skChange);
  skGui.add(SK.okna, 'sila', 0, 1, 0.01).name('okna: przesunięcia (×)').onChange(skChange);
  kit.refreshSketch();

  const target = new THREE.Vector3();
  const gagFocus = {
    rzut: () => target.set(heroX(T_THROW), 1.4, 0.1),
    drogowskaz: () => target.copy(signpost.focus),
    neon: () => target.copy(neon.focus),
    samolot: () => target.copy(planeGag.focus),
    cien: () => target.copy(dance.focus),
    przepasc: () => target.copy(chasm.focus),
    most: () => target.copy(bridge.focus),
    drzwi: () => target.copy(door.focus),
    ksiezyc: () => target.set(heroX(moon.times.draw0) + 2.2, 2.0, 0),
    kulka: () => target.set(heroX(K.catch) + 2.5, 1.4, 0.1),
  };

  // ---------------------------------------------------------------- reżyser kamery (tylko teledysk)
  // gdzie stoi bohater w chwili st (z zakończeniem przy drzwiach)
  const heroAt = (st) => (isActive('drzwi') && door.heroMotion(st)?.x) || heroX(st);
  const director = workshop ? null : createDirector(ctx, view, directorSetup());
  if (director) director.visible = params.kamera === 'rez';
  const styleTrack = workshop ? null : createStyleTrack(ctx, { defaultStyle: params.styl });

  function directorSetup() {
    const win = (k) => gagObj[k].window ?? GAGS[k].window;
    const gagKeys = IN_CLIP.filter((k) => gagObj[k]?.focus);
    // propozycja podaje ujęcia względem bohatera / punktu uwagi gagu – reżyser przelicza je na pozycje w świecie
    const anchorAt = (key, st, o) => (key === 'bohater' ? o.set(heroAt(st), 0, 0) : o.copy(gagObj[key].focus));

    // ---- propozycja: kamera podjeżdża do każdego gagu i powoli przesuwa się wzdłuż niego (paralaksa),
    // między gagami jedzie za bohaterem; na końcu odjazd do szerokiego planu.
    const propose = () => {
      const shot = (t, anchor, pos, look, fov = 30, move = 'smooth') => ({ t: +t.toFixed(2), anchor, pos, look, fov, move });
      // kadry względem punktu uwagi gagu: [kamera na wejściu, kamera na wyjściu, punkt patrzenia, obiektyw]
      const FRAMES = {
        drogowskaz: [[-3, 1.2, 10], [2.5, 0.8, 9], [0, -0.2, 0], 32],
        neon: [[-2.5, -1.5, 13], [2, -1, 12], [0, -0.4, 0], 30],
        cien: [[-2.5, 1.0, 8.5], [2.5, 0.8, 8], [0, -0.2, 0], 32],
        samolot: [[-3, -1.0, 14], [3, -0.6, 13], [0, -0.4, 0], 30],
        przepasc: [[-3.5, 4, 12], [3, 4.5, 9.5], [-1, 2, -2], 32],
        most: [[-3, 2.5, 10], [3, 2, 9], [0, 0.4, -0.5], 32],
        drzwi: [[-3, 0.8, 9], [2, 0.6, 8], [0, 0.1, 0], 32],
      };
      const HERO = [[2.5, 2.2, 12], [2.2, 1.5, 0], 30];
      // intro: bliski plan czytającego bohatera, powoli się oddala aż do "Logic"
      const out = [shot(0, 'bohater', [0.9, 1.5, 6.5], [0.3, 1.25, 0], 30), shot(T_LOGIC - 2.5, 'bohater', [1.8, 1.8, 8.5], [0.8, 1.3, 0], 30)];
      // księżyc jest na niebie (przypięty do kadru) – w jego czasie szeroki plan za bohaterem, lekko w górę
      const items = [...gagKeys.filter((k) => FRAMES[k]), ...(isActive('ksiezyc') ? ['ksiezyc'] : [])]
        .map((k) => ({ k, w: win(k) }))
        .sort((a, b) => a.w[0] - b.w[0]);
      let prevEnd = T_LOGIC - 1.5;
      for (const { k, w } of items) {
        const tIn = Math.max(w[0] + 0.3, prevEnd + 1.2);
        const tOut = Math.min(w[1] - 0.2, SONG - 4);
        if (tIn - prevEnd > 5) out.push(shot((prevEnd + tIn) / 2, 'bohater', HERO[0], HERO[1], HERO[2]));
        if (k === 'ksiezyc') {
          out.push(shot(tIn, 'bohater', [0.5, 1.2, 15], [2.5, 2.6, 0], 34));
          if (tOut - tIn > 2) out.push(shot(tOut, 'bohater', [3, 1.4, 15], [2.5, 2.8, 0], 34));
        } else {
          const [p0, p1, look, fov] = FRAMES[k];
          out.push(shot(tIn, k, p0, look, fov));
          if (tOut - tIn > 1.5) out.push(shot(tOut, k, p1, look, fov));
        }
        prevEnd = Math.max(tIn, tOut);
      }
      // finał: odjazd do szerokiego planu (od przepaści po drzwi), kamera wyhamowuje
      const mid = (P.x0 + door.x) / 2;
      out.push(shot(SONG - 0.5, 'swiat', [mid, 7, 34], [mid, 0.2, 0], 34, 'stop'));
      return out.filter((s, i, a) => i === 0 || s.t > a[i - 1].t + 0.3);
    };
    return { anchorAt, propose };
  }

  return {
    update(t) {
      // czas piosenki: w warsztacie pętla okna wybranego gagu
      let st;
      if (workshop) {
        const [a, b] = gagObj[params.gag]?.window ?? GAGS[params.gag].window;
        st = a + (t % (b - a));
      } else st = t % SONG;
      audio.update(st);
      kit.tick(st);
      // styl z listy przejść (teledysk) + efekt przejścia: mrugnięcie (tu) albo przewrócenie strony (w render)
      const tr = styleTrack?.stateAt(st);
      pageFx = null;
      if (tr) {
        let show = tr.styl;
        if (tr.p != null && tr.fx === 'flicker') show = flickerOn(tr.p) ? tr.styl : tr.prev;
        if (tr.p != null && tr.fx === 'page' && tr.prev !== tr.styl) pageFx = { from: tr.prev, to: tr.styl, p: tr.p };
        if (show !== params.styl) setStyleQuiet(show);
        // panel (lista stylów, kolory) odświeżany dopiero po efekcie
        if (tr.p == null && guiStyle !== params.styl) {
          styleCtl.updateDisplay();
          colors.rebuild();
          guiStyle = params.styl;
        }
      }
      const b = beat(st);
      if (params.automat) {
        params.luz = rampIn(st, GROOVE_LUZ, params.krzywaLuz);
        params.groove = rampIn(st, GROOVE_CITY, params.krzywaGroove);
      }
      const G = params.groove;

      // --- bohater
      const steps = heroSteps(st);
      const walking = st >= T_LOGIC ? 1 : 0;
      let hx = steps * STEP;
      // zakończenie: zatrzymanie, skręt do drzwi, wejście w głąb i zniknięcie w progu
      const hm = isActive('drzwi') ? door.heroMotion(st) : null;
      if (hm) hx = hm.x;
      hero.group.position.set(hx, 0, hm ? hm.z : 0.1);
      hero.group.rotation.y = hm ? hm.rotY : 0;
      hero.group.visible = !(hm && hm.gone);
      door.clip.constant = hm && hm.inside ? 0.6 : 100;
      const throwP = (st - T_THROW) / THROW_LEN;
      const react = { look: kf(st, LOOK), nod: 0, turn: 0, lean: 0, thumb: 0 };
      if (isActive('hydrant')) {
        react.turn -= params.hydrantGlowa * kf(st, BURST_TURN);
        react.look += kf(st, BURST_LOOK);
      }
      for (const [key, g] of Object.entries(gagObj)) {
        if (!g.hero || !isActive(key)) continue;
        const r = g.hero(st);
        for (const k in r) react[k] += r[k];
      }
      const pose = {
        walk: walking,
        phase: Math.PI * heroSteps(st - params.krokiPrzes),
        stride: STEP,
        nod: 0.18 * b.pulse * G * walking + react.nod,
        turn: react.turn,
        lean: react.lean,
        thumb: react.thumb,
        swag: params.luz,
        read:
          st < T_THROW
            ? kf(st, [[T_LOGIC, 1], [T_LOGIC + 0.4, 0.45]])
            : kf(st, [[K.catch + 0.1, 0], [K.catch + 0.35, 1], [T_CRUMPLE, 1], [T_CRUMPLE + 0.15, 0]]),
        reach: kf(st, [[K.catch - 0.6, 0], [K.catch - 0.1, 1], [K.catch + 0.15, 0.5], [K.catch + 0.35, 0]]),
        crumple: st >= T_CRUMPLE && st < T_FWD + FWD_LEN ? Math.min(1, (st - T_CRUMPLE) / 1.0) : 0,
        throwFwd: st >= T_FWD && st <= T_FWD + FWD_LEN ? (st - T_FWD) / FWD_LEN : -1,
        look: react.look,
        throwP: throwP >= 0 && throwP <= 1 ? throwP : -1,
        // kartka w ręku: na początku do rzutu; po złapaniu do zgniatania (dalej decyduje postać)
        paper: st < T_RELEASE ? true : st >= K.catch && st < T_CRUMPLE ? true : st >= K.catch ? undefined : false,
      };
      hero.pose(pose);

      // cień: najbliższa latarnia (miejska albo latarnia gagu), zanika między latarniami
      let best = null;
      for (const lb of lampBulbs) if (!best || Math.abs(lb.x - hx) < Math.abs(best.x - hx)) best = lb;
      if (Math.abs(dance.lampX - hx) < Math.abs(best.x - hx)) dance.bulbWorld(light);
      else light.set(best.x, 2.98 + best.l.g.position.y, 0.23);
      // nad przepaścią cień nie ma na czym leżeć (chyba że na desce mostu)
      const overVoid = isActive('przepasc') && chasm.isOpen(st, hx) && !(isActive('most') && bridge.covers(st, hx)) ? 0 : 1;
      const attached = (isActive('cien') ? dance.attached(st) : 1) * overVoid;
      const near = Math.max(0, 1 - Math.abs(light.x - hx) / 3.2);
      const inDoor = hm ? (hm.gone ? 0 : hm.inside ? 0.4 : 1) : 1;
      // komiks = dzień: latarnie nie rzucają cienia bohatera (kółko pod nogami zostaje; tańczący cień z L3 to osobny gag)
      const lampLight = kit.S.lampLight !== false ? 1 : 0;
      heroShadow.update(hero.group, pose, light, Math.pow(near, 0.7) * attached * inDoor * lampLight);
      blob.position.x = hx;
      blob.position.z = hero.group.position.z;
      blob.scale.set(1.3 * attached * inDoor + 0.001, 1, 0.6);

      // --- wyrzucona instrukcja: łuk do tyłu z koziołkami, potem leży na chodniku
      manual.visible = st >= T_RELEASE && st < K.catch;
      if (manual.visible && st >= T_FLYIN) {
        // wraca z wiatrem zza lewej krawędzi kadru, trzepocząc, prosto do ręki bohatera
        const p = (st - T_FLYIN) / (K.catch - T_FLYIN);
        const hc = heroX(K.catch);
        manual.position.set(hc - 9.5 + 9.95 * p, 1.0 + 1.3 * Math.sin(p * Math.PI * 0.9) + 0.15 * Math.sin(p * 20), 0.5 - 0.25 * p);
        manual.rotation.set(Math.sin(p * 17) * 0.9, p * 3, Math.cos(p * 13) * 0.7);
      } else if (manual.visible) {
        const tau = st - T_RELEASE;
        if (tau < FLY_LAND) {
          // łuk; koziołki zwalniają (r²) i kartka kładzie się płasko dokładnie przy lądowaniu
          const r = 1 - tau / FLY_LAND;
          manual.position.set(manualX0 + FLY.vx * tau, FLY.y0 + FLY.vy * tau - FLY.a * tau * tau, 0.15 + FLY.vz * tau);
          // przy wyrzucie (r = 1) obrót 0 – jak kartka w ręku; 1¼ i niecały 1 obrót do pozycji leżącej
          manual.rotation.set(-Math.PI / 2 + 2.5 * Math.PI * r * r, 0, 0.3 + (2 * Math.PI - 0.3) * r * r);
        } else {
          // na chodniku: jeszcze chwilę ślizga się i obraca, potem leży
          const d = 1 - Math.exp(-(tau - FLY_LAND) * 9);
          manual.position.set(manualX0 + FLY.vx * FLY_LAND - 0.15 * d, FLY.yL, 0.15 + FLY.vz * FLY_LAND + 0.04 * d);
          manual.rotation.set(-Math.PI / 2, 0, 0.3 + 0.25 * d);
        }
      }

      // --- kulka: lot łukiem, odbicia, toczy się i zostaje na chodniku
      ball.visible = st >= K.release;
      if (ball.visible) {
        const f = ballFlight(st - K.release, ballOpts);
        const bx = ballX0 + f.x;
        // gdy chodnik pod kulką odpadnie – leci w dół razem z nim
        ball.position.set(bx, f.y - (isActive('przepasc') ? chasm.dropAt(st, bx) : 0), 0.3);
        ball.visible = ball.position.y > -60;
        ball.rotation.set(0, 0, f.roll);
      }

      // --- świat i gagi (miasto najpierw: gagi przypięte do budynków czytają ich bieżące kołysanie)
      city.update(st, b, G, hx + 2.2);
      for (const [key, g] of Object.entries(gagObj)) {
        if (isActive(key)) g.update(st, b, G);
        else if (g.idle) g.idle();
        else g.groups.forEach((o) => (o.visible = false));
      }
      dims.update(st, G);
      city.flushWindows(); // stan okien z migania / dyskoteki → kolor framug (rysunek techniczny)

      // --- kamera: reżyserowana (ujęcia), w warsztacie swobodna wokół gagu, inaczej jedzie za bohaterem
      if (director && view.mode === 'rez' && director.update(st, { breathe: 0.012 * G * b.pulse })) return;
      if (workshop && view.mode === 'free') (gagFocus[params.gag] ?? (() => target.copy(gagObj[params.gag].focus)))();
      else target.set(hx + 2.2, 2.0, 0);
      // zakończenie: odjazd do szerokiego planu – od krawędzi przepaści po miejsce po drzwiach
      const pb = isActive('drzwi') && view.mode === 'bok' ? door.pullback(st) : 0;
      if (pb > 0) {
        target.x += ((P.x0 + door.x) / 2 - target.x) * pb;
        target.y += (0.2 - target.y) * pb;
        view.follow(target, { breathe: 0.012 * G * b.pulse, offset: [0, 2.4 + 5 * pb, 22 + 26 * pb] });
      } else view.follow(target, { breathe: 0.012 * G * b.pulse });
    },
    resize: (s) => view.resize(s),
    render() {
      if (!pageFx) return view.render();
      // przewrócenie strony: stary styl do bufora, nowy na ekran, na wierzch zagięcie kartki
      const { from, to, p } = pageFx;
      pageFlip.render({
        p,
        paper: 0xf1ede2, // odwrót kartki
        ink: 0x14121f,
        drawOld: () => {
          setStyleQuiet(from);
          ctx.renderer.render(scene, view.cam);
        },
        drawNew: () => {
          setStyleQuiet(to);
          view.render();
        },
      });
    },
    dispose() {
      window.removeEventListener('keydown', onStyleKey);
      audio.dispose();
      director?.dispose();
      styleTrack?.dispose();
      pageFlip.dispose();
      colors.dispose();
      dims.dispose();
      view.dispose();
      gags.forEach((g) => g.dispose());
      heroShadow.dispose();
      numbering.dispose();
      kit.dispose();
    },
  };
}
