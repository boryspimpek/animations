// Teledysk "Pure Absurdity": miasto + bohater + gagi na jednej osi czasu (czas piosenki).
// Używany przez 11-pure-teledysk. Oś czasu (🎬 Reżyseruj, src/core/os.js, dane/os.json): ujęcia kamery i przejścia stylu.
import { SONG, BEATS, LINES, beat, beatPos, nearestBeat, beatIndex, createAudioSync } from './muzyka.js';
import { STYLES, STYLE_OPTIONS, createStyleKit } from './styl.js';
import { createView } from './kamera.js';
import { createHero, kf, ballFlight, paperBallGeometry } from './postac.js';
import { createCity } from './miasto.js';
import { createNumbering, slabX, lampX } from './numeracja.js';
import { createSignpost, MOMENTY as M_DROGOWSKAZ } from './gagi/drogowskaz.js';
import { NEON_HOST_H, createNeon, neonHostX, MOMENTY as M_NEON } from './gagi/neon.js';
import { createMoon } from './gagi/ksiezyc.js';
import { createPlane, MOMENTY as M_SAMOLOT } from './gagi/samolot.js';
import { createHeroShadow, createShadowDance } from './gagi/cien.js';
import { createChasm } from './gagi/przepasc.js';
import { createBridge } from './gagi/most.js';
import { createDoor } from './gagi/drzwi.js';
import { createTitle } from './gagi/tytul.js';
import { createTypography, MOMENTY as M_NAPISY } from './gagi/napisy.js';
import { createCat } from './gagi/kot.js';
import { createCatDance, MOMENTY as M_KOT_TANIEC } from './gagi/kot-taniec.js';
import { createDirector } from '../../core/rezyser.js';
import { createTimeline } from '../../core/os.js';
import { createScenes, defineScene, momentsOf } from '../../core/sceny.js';
import os from './dane/os.json';
import osOryginal from './dane/oryginal/os.json';
import { createPageFlip } from './przejscie-fx.js';
import { FX, FX_DUR, flickerOn } from '../../core/przejscia.js';
import { createColorPanel, applySavedColors } from './kolory.js';
import { createSettings } from '../../core/ustawienia.js';
import ustawienia from './dane/ustawienia.json';
import ustawieniaOryginal from './dane/oryginal/ustawienia.json';
import { createDimensions } from './wymiary.js';
import { createHydrant } from './hydrant.js';
import { createWindowDisco } from './disko.js';
import { createWindowLife } from './okna.js';
import { createSheet } from './gagi/arkusz.js';

export const STEP = 0.78; // długość kroku

// ---------------------------------------------------------------- oś czasu bohatera (momenty: sekundy od początku utworu)
// Intro: stoi i czyta. "Logic": przestaje czytać, rusza. "threw": rzuca instrukcję przez ramię.
const M_BOHATER = {
  logic: { t: 12.2, label: 'bohater: Logic' }, // „Logic” (L0) – podnosi wzrok znad kartki (wstaje też napis LOGIC)
  // start marszu: stopa ląduje 1 beat później, potem co 2 beaty (12,6715 s = beat 30 → lądowania na beatach
  // nieparzystych, mocnych: kick na "day of" = beat 31, ręczne znaczniki co 4 beaty: 31, 35, …)
  rusza: { t: 12.6715, label: 'bohater rusza' },
  rzut: { t: 14.11, label: 'bohater rzuca instrukcję' }, // tuż przed „threw” (L0)
  neon: { t: 19.192, label: 'bohater patrzy na neon' }, // „Two” (L2)
  neonKoniec: { t: 22.418, label: 'bohater: koniec neonu' }, // koniec „right”
};
const THROW_LEN = 0.7;

/** oś czasu bohatera z momentów (M – { klucz: sekundy } z osi czasu) */
function heroTimeline(M) {
  const T_LOGIC = M['bohater.logic'];
  const T_WALK = M['bohater.rusza'];
  const BP_START = beatPos(T_WALK);
  const T_THROW = M['bohater.rzut'];
  const T_RELEASE = T_THROW + THROW_LEN * 0.5;
  const T_SPIN = M['drogowskaz.obrot'];
  const T_DETACH = M['drogowskaz.odrywa'];
  const T_LAND = M['drogowskaz.wbija'];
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
  const T_TWO = M['bohater.neon'];
  const T_RIGHT = M['bohater.neonKoniec'];
  /** Liczba kroków i pozycja bohatera w chwili t (czas piosenki). */
  const heroSteps = (t) => Math.max(0, (beatPos(t) - BP_START) / 2);
  const heroX = (t) => heroSteps(t) * STEP;
  // gdzie patrzy bohater: -1 w dół … 1 w górę (reakcje na gagi)
  const LOOK = [
    [T_LOGIC, 0], [T_LOGIC + 0.4, 0.35], [T_LOGIC + 1.6, 0],
    [T_DETACH + 0.15, 0], [T_DETACH + 0.5, 0.7], [T_LAND - 0.3, 0.2], [T_LAND + 0.05, -0.45], // strzałka nad głową, potem w dół
    [T_TWO + 0.05, -0.35], [T_TWO + 0.4, 0.75], [T_RIGHT, 0.75], [T_RIGHT + 0.5, 0], // neon
  ];
  return { T_LOGIC, T_WALK, T_THROW, T_RELEASE, FLY_LAND, FLY, heroSteps, heroX, LOOK };
}
// ---------------------------------------------------------------- UKŁAD GAGÓW (czas i miejsce)
// Tu ustawiamy, kiedy i gdzie dzieją się gagi, które da się przestawiać.
/** pozycja latarni w siatce miejskich latarni (co 6 od x = 3) najbliższej podanemu x */
const lampGrid = (x) => 3 + 6 * Math.round((x - 3) / 6);
const T_IMPOSSIBLE = 45.212; // „Impossible?” (L10)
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
  // wybuch – kopułka wylatuje i bije fontanna (11,4505 = beat); kot idący wtedy po dachu się płoszy
  hydrant: { b: -1, dx: 0, z: 0.85, kapie: 3, cieknie: 8, pryska: 10, wybuch: 11.4505 },
  // dyskoteka w oknach: od [s] (45,1443 = beat tuż przed „Impossible?”) do [s] (null = do końca), dlugosc – ile beatów trwa
  // jeden wzór (iskry → fala → piętra → błysk), kolory – paleta świecących okien
  disko: { od: 45.1443, do: null, dlugosc: 8, kolory: ['#ff4f6d', '#ffd166', '#6fd3ff', '#a5ff5c', '#b48cff'] },
  // życie w oknach (okna.js): pojedyncze okna zapalają się / gasną na beat – szansa, że okno w danej serii jest
  // przełączone, seria = [min, max] beatów; od [s]. Zaglądania zza firanki: t [s] (na beatach),
  // dx – o ile [m] przed bohaterem szukać okna (budynek pierwszego rzędu), kto: 'ktos' albo 'kot', pietro: 1 (domyślnie) albo 2
  okna: {
    szansa: 0.05, seria: [2, 8], od: 0,
    zagladania: [
      { t: 9.4695, dx: 1.2, kto: 'ktos' },
      { t: 23.6533, dx: 1, kto: 'ktos' },
      { t: 30.5565, dx: 1.5, kto: 'kot' },
      { t: 36.6463, dx: 2, kto: 'ktos', pietro: 2 }, // pierwsze piętro zasłaniają kartki na sznurku
      { t: 56.5079, dx: 1.5, kto: 'ktos' },
    ],
  },
  // zakończenie: miasto okazuje się rysunkiem na arkuszu – rama arkusza rysuje się wokół kadru, strefy (A–D, 1–8),
  // tabliczka z rogu wjeżdża w róg ramy, NOBODY przekreślone, odcisk łapki kota; potem pieczątka (drzwi.pieczatka)
  // od – start [s] (66,3113 = beat, 9 beatów po zatrzymaniu przed drzwiami)
  arkusz: { od: 66.3113 },
  // drogowskaz: płyta 4 (strzałki ruszają, gdy wyrzucona instrukcja spada)
  drogowskaz: { x: slabX(4) },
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
  cien: { lampX: (heroX) => lampGrid(neonHostX(heroX) - 2.4), t0: 25.54 /* „No” (L4) */, danceBeats: 8 },
  // księżyc rysowany cyrklem + spadająca gwiazda (+8 beatów)
  ksiezyc: { t0: 22.92 }, // „Same” (L3)
  // instrukcja wraca z wiatrem, bohater łapie ją, czyta, zgniata w kulkę i rzuca przed siebie (wyrzut w release)
  // złapanie przed "readin’": na "half’s" (39,135) – na "readin’" (40,381) bohater już czyta (najazd kamery na kartkę);
  // wyrzut kulki 2,8 s po "readin’"
  kulka: { catch: 39.135, release: 43.181, stopSlab: 24 },
  // przepaść: od połowy płyty 22, szerokość 6 płyt, otwiera się na beacie ok. 1 s przed "Impossible?"
  przepasc: { x0: slabX(22), width: 6 * 1.5, t0: 44.3295 },
  // most: pierwsza deska ląduje pod stopą na "Impossible?", kolejne tuż przed stopą
  most: { t0: T_IMPOSSIBLE },
  // zakończenie: bohater staje przed drzwiami [s] (62,6345 = beat, krok główny); drzwi wyrastają 4 kroki wcześniej
  // pieczątka CERTIFIED ABSURD [s] (68,3549 = beat, znacznik co 4 beaty)
  drzwi: { stop: 62.6345, pieczatka: 68.3549 },
  // napis tytułowy przypięty do kamery: wchodzi od [s], od do [s] zaczyna się rozpadać (oba na beatach);
  // y – wysokość (−1 dół … 1 góra ekranu)
  tytul: { tekst: 'PURE ABSURD', pod: 'MUSIC VIDEO', od: 0.9231, do: 4.6045, y: 0.5, szer: 0.66 },
  // kinetyczna typografia (gagi/napisy.js) – miejsca napisów; litery odsłaniają się w rytm śpiewanych słów
  napisy: {
    logic: { x: 1.1, z: -0.55 }, // L0 LOGIC: lewy koniec napisu, tylna krawędź liter (padają do tyłu, licem do góry)
    jezdnia: { x: 6.5 }, // L1: środek napisów na jezdni
    // L6: sznurek z kartkami – haki na fasadach (b = budynek B z numeracji, x, y = wysokość haka)
    sznurek: { od: { b: 5, x: 16.6, y: 3.5 }, do: { b: 8, x: 28.6, y: 3.4 } },
    // L8: wstawka – strona instrukcji przed kamerą; wielkosc = część wysokości kadru, przyciemnienie sceny 0…1 (1 = osobna scena)
    instrukcja: { wielkosc: 0.78, przyciemnienie: 0.55 },
    puzzel: { x: 42.4, y: -0.85 }, // L12: puzzel w przekroju gruntu za przepaścią
    // L13: litery na dachach (od budynku b; co się nie mieści, przechodzi na następny dach); od–do [s] – litery wstają
    //   po kolei (słowa „Pure” i „absurdity”); upchnij – całe słowo na jednym dachu, litery na zakładkę, wystaje – ile [m] mogą wyjść poza dach z każdej strony, skala – wielkość liter względem rozmiaru
    dachy: {
      rozmiar: 1.1,
      slowa: [
        { text: 'PURE', b: 11, od: 55.46, do: 55.733 },
        { text: 'ABSURD', b: 12, od: 55.894, do: 56.71, akcent: true, upchnij: true, wystaje: 0.6, skala: 0.85 },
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

// momenty z ARRANGE (pas „⏱ momenty” na osi czasu): [klucz, etykieta, ścieżka w ARRANGE]; domyślne sekundy – w ARRANGE
const ARRANGE_MOMENTY = [
  ['tytul.od', 'tytuł', ['tytul', 'od']],
  ['tytul.do', 'tytuł się rozpada', ['tytul', 'do']],
  ['kot.start', 'kot wskakuje', ['kot', 'start']],
  ['hydrant.kapie', 'hydrant kapie', ['hydrant', 'kapie']],
  ['hydrant.cieknie', 'hydrant cieknie', ['hydrant', 'cieknie']],
  ['hydrant.pryska', 'hydrant pryska', ['hydrant', 'pryska']],
  ['hydrant.wybuch', 'hydrant wybucha', ['hydrant', 'wybuch']],
  ['ksiezyc.t0', 'księżyc', ['ksiezyc', 't0']],
  ['cien.t0', 'tańczący cień', ['cien', 't0']],
  ...ARRANGE.okna.zagladania.map((z, i) => [`okna.zagladanie${i + 1}`, `okno: ${z.kto === 'kot' ? 'kot' : 'ktoś'}`, ['okna', 'zagladania', i, 't']]),
  ['kulka.catch', 'łapie instrukcję', ['kulka', 'catch']],
  ['kulka.release', 'rzuca kulką', ['kulka', 'release']],
  ['przepasc.t0', 'przepaść', ['przepasc', 't0']],
  ['disko.od', 'dyskoteka', ['disko', 'od']],
  ['most.t0', 'most (Impossible?)', ['most', 't0']],
  ['kotTaniec.pojawia', 'kot czeka', ['kotTaniec', 'pojawia']],
  ...ARRANGE.napisy.dachy.slowa.flatMap((w, i) => [
    [`napisy.dachy${i + 1}.od`, `${w.text} wstaje`, ['napisy', 'dachy', 'slowa', i, 'od']],
    [`napisy.dachy${i + 1}.do`, `${w.text} stoi`, ['napisy', 'dachy', 'slowa', i, 'do']],
  ]),
  ['drzwi.stop', 'staje przed drzwiami', ['drzwi', 'stop']],
  ['arkusz.od', 'arkusz', ['arkusz', 'od']],
  ['drzwi.pieczatka', 'pieczątka', ['drzwi', 'pieczatka']],
];
const getPath = (o, path) => path.reduce((x, k) => x[k], o);
/** ARRANGE z momentami z osi czasu (kopie tylko na ścieżkach momentów; reszta wspólna) */
function arrangeAt(M) {
  const A = { ...ARRANGE };
  for (const [key, , path] of ARRANGE_MOMENTY) {
    let o = A;
    for (const k of path.slice(0, -1)) {
      o[k] = Array.isArray(o[k]) ? [...o[k]] : { ...o[k] };
      o = o[k];
    }
    o[path.at(-1)] = M[key];
  }
  return A;
}
/** wszystkie momenty Pure Absurdity (kolejność = kolejność w historii osi) */
const MOMENT_DEFS = [
  ...momentsOf('bohater', M_BOHATER, null),
  ...momentsOf('drogowskaz', M_DROGOWSKAZ, null),
  ...momentsOf('neon', M_NEON, null),
  ...momentsOf('samolot', M_SAMOLOT, null),
  ...momentsOf('napisy', M_NAPISY, null),
  ...momentsOf('kotTaniec', M_KOT_TANIEC, null),
  ...ARRANGE_MOMENTY.map(([key, label, path]) => ({ key, label, t: getPath(ARRANGE, path) })),
];
/** momenty jednego gagu: { nazwa: sekundy } (klucze 'gag.nazwa') */
const sub = (M, id) => Object.fromEntries(Object.keys(M).filter((k) => k.startsWith(`${id}.`)).map((k) => [k.slice(id.length + 1), M[k]]));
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
const FWD_LEN = 0.7; // rzut przed siebie; wyrzut w 0.55 długości

// reakcje na późniejsze gagi dokłada każdy gag sam (gag.hero(st) → { look, nod, turn, lean, thumb }), sumują się

export function createClip(ctx) {
  const { THREE, scene, gui } = ctx;
  const url = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const pick = (key, dict, def) => (dict[url.get(key)] ? url.get(key) : def);
  const params = {
    styl: pick('styl', STYLES, 'blueprint'),
    automat: true,
    krzywaLuz: ARRANGE.grooveKrzywa.luz,
    krzywaGroove: ARRANGE.grooveKrzywa.kolysanie,
    luz: 0.5,
    groove: 1,
    muzyka: url.get('muzyka') !== '0',
    numeracja: url.get('num') === '1',
    hydrantGlowa: 1.9, // obrót głowy na wybuch hydrantu [rad] (kreskówkowo – ponad 90°)
  };

  // ustawienia (⚙ → dane/ustawienia.json, tylko wartości różne od kodu); kolory ról przed budową sceny
  const settings = createSettings(ctx, { utwor: 'pure-absurdity', dane: ustawienia, oryginal: ustawieniaOryginal });
  applySavedColors(settings);
  const kit = createStyleKit(THREE, ctx);
  const view = createView(ctx, kit);

  // ---------------------------------------------------------------- oś czasu (🎬): momenty, potem gagi z nich
  const timeline = createTimeline(ctx, { utwor: 'pure-absurdity', dane: os, oryginal: osOryginal, song: { BEATS, LINES, nearestBeat, beatIndex }, duration: SONG });
  const M = timeline.moments(MOMENT_DEFS); // przesunięcie momentu na osi → przebudowa teledysku w tej samej chwili
  const AR = arrangeAt(M);
  const { T_LOGIC, T_WALK, T_THROW, T_RELEASE, FLY_LAND, FLY, heroSteps, heroX, LOOK } = heroTimeline(M);
  const K = AR.kulka;
  const T_FLYIN = K.catch - 1.2; // kartka wlatuje zza lewej krawędzi
  const T_CRUMPLE = K.release - 1.6; // początek zgniatania (trwa 1 s, potem kulka w dłoniach)
  const T_FWD = K.release - FWD_LEN * 0.55;

  // gagi (pozycje wynikają z tego, gdzie bohater będzie w danym momencie piosenki)
  const signpost = createSignpost(THREE, kit, { heroX, x: AR.drogowskaz.x, momenty: sub(M, 'drogowskaz') });
  const A = AR.cien;
  const dance = createShadowDance(THREE, kit, { heroX, lampX: A.lampX(heroX), t0: A.t0, danceBeats: A.danceBeats });

  const city = createCity(THREE, kit, {
    finds: [
      { kind: 'bone', x: 6 },
      { kind: 'key', x: 22 },
      { kind: 'chest', x: signpost.landX }, // strzałka wskaże skarb
    ],
    clear: [signpost.x, signpost.landX, dance.lampX, ...AR.latarnieUsuniete.map(lampX)],
    shopsOff: AR.witrynyZgaszone,
    hosts: [{ x: neonHostX(heroX), h: NEON_HOST_H }],
    gap: { x0: AR.przepasc.x0, x1: AR.przepasc.x0 + AR.przepasc.width },
  });
  const P = AR.przepasc;
  const chasm = createChasm(THREE, kit, { gap: { x0: P.x0, x1: P.x0 + P.width }, pieces: city.gapPieces, t0: P.t0 });
  scene.add(city.group);
  const neon = createNeon(THREE, kit, { host: city.hosts[0], momenty: sub(M, 'neon') });
  const numbering = createNumbering(THREE, {
    buildings: city.buildings,
    lampXs: [...city.lamps.map((l) => l.x), dance.lampX].sort((a, b) => a - b),
  });
  city.group.add(numbering.group);
  // hydrant: budynek b liczony od B1 (ujemne – na lewo od B1); woda spada też na dachy pobliskich budynków
  const H = AR.hydrant;
  const T_BURST = H.wybuch;
  // bohater na wybuch hydrantu odwraca głowę przez bliższe ramię (hydrant jest z tyłu, przy krawężniku),
  // wodzi wzrokiem za kopułką w górę, a tuż przed ruszeniem płynnie wraca głową do przodu
  const BURST_TURN = [[T_BURST - 0.04, 0], [T_BURST + 0.2, 1], [T_LOGIC - 0.2, 1], [T_WALK + 0.05, 0]];
  const BURST_LOOK = [[T_BURST + 0.05, 0], [T_BURST + 0.45, 0.55], [T_BURST + 0.9, 0.3], [T_LOGIC - 0.2, 0.25], [T_WALK + 0.05, 0]];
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
  const DK = AR.disko;
  const disco = createWindowDisco(THREE, kit, {
    buildings: city.buildings, t0: DK.od, t1: DK.do ?? Infinity, kolory: DK.kolory, dlugosc: DK.dlugosc,
    focus: new THREE.Vector3(heroX(DK.od) + 3, 3, -2),
  });
  const windowLife = createWindowLife(THREE, kit, { buildings: city.buildings, heroX, A: AR.okna });
  const dims = createDimensions(THREE, kit, { buildings: city.buildings, ids: AR.wymiary });
  const planeGag = createPlane(THREE, kit, { heroX, neon, momenty: sub(M, 'samolot') });
  const moon = createMoon(THREE, kit, { view, t0: AR.ksiezyc.t0 });
  // most z neonu: deski wlatują pojedynczo – pierwsza pod stopę w chwili otwarcia przepaści, kolejne tuż przed stopą
  const bridge = createBridge(THREE, kit, { gap: { x0: P.x0, x1: P.x0 + P.width }, neon, heroX, t0: AR.most.t0 });
  const title = createTitle(THREE, { view, ...AR.tytul, focus: new THREE.Vector3(heroX(0), 1.6, 0) });
  const door = createDoor(THREE, kit, { stop: AR.drzwi.stop, stampAt: AR.drzwi.pieczatka, heroX, heroSteps, STEP, view });
  ctx.renderer.localClippingEnabled = true; // bohater znika w progu drzwi
  const sheet = createSheet(THREE, kit, { view, t0: AR.arkusz.od, stampAt: door.times.stamp });
  const KT = AR.kotTaniec;
  const cat = createCat(THREE, kit, { buildings: city.buildings, ...AR.kot, koniec: KT.pojawia, strach: T_BURST + 0.12 });
  const catDance = createCatDance(THREE, kit, {
    x: slabX(KT.plyta) + KT.dx, z: KT.z, pojawia: KT.pojawia, kierunek: KT.kierunek, skala: AR.kot.skala, door, stop: AR.drzwi.stop,
    momenty: sub(M, 'kotTaniec'),
  });
  const typo = createTypography(THREE, kit, {
    A: AR.napisy, city, gap: { x0: P.x0, x1: P.x0 + P.width }, chasmT0: P.t0, heroX, view,
    momenty: { ...sub(M, 'napisy'), logic: T_LOGIC, ciecie: neon.times.nitka, ciezki: M['kotTaniec.obrot'], beat: M['kotTaniec.tada'] },
  });
  const gagObj = { tytul: title, kot: cat, kotTaniec: catDance, hydrant, disko: disco, drogowskaz: signpost, neon, samolot: planeGag, cien: dance, ksiezyc: moon, przepasc: chasm, most: bridge, drzwi: door, okna: windowLife, arkusz: sheet, ...typo };
  const gags = Object.values(gagObj);
  gags.forEach((g) => g.groups.forEach((o) => city.group.add(o)));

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
  city.group.add(kit.reg(blob, 'blob', { edges: false }));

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
  audio.enabled = params.muzyka;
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
  /** zmiana stylu bez przebudowy panelu (w trakcie efektu przejścia) */
  const setStyleQuiet = (key) => {
    params.styl = key;
    applyStyle();
  };
  let guiStyle = params.styl;
  let pageFx = null; // { from, to, p } – trwa przewrócenie strony
  const pageFlip = createPageFlip(THREE, ctx.renderer);

  // ---------------------------------------------------------------- GUI (⚙ Ustawienia)
  // 🎬 Reżyseruj (przycisk w górnym pasku → directing) – oś czasu: ujęcia kamery i przejścia stylu (T)
  const styleCtl = gui.add(params, 'styl', STYLE_OPTIONS).name('styl').onChange(() => {
    applyStyle();
    colors.rebuild();
    guiStyle = params.styl;
  });
  const STYLE_PAIR = ['blueprint', 'komiks'];
  // rozgrzewka: materiały obu stylów skompilowane z góry, żeby przełączenie w trakcie nie przycięło obrazu
  for (const k of STYLE_PAIR) {
    kit.apply(k);
    ctx.renderer.compile(scene, view.cam);
  }
  applyStyle();
  const reseek = () => ctx.clock.seek(ctx.clock.time);
  // kwadraciki z paletą (foldery „Kolory – styl”, widoczny bieżącego stylu, tuż pod wyborem stylu);
  // zmiana od razu przemalowuje scenę, zapis w dane/ustawienia.json
  const colors = createColorPanel(settings, {
    styleKey: () => params.styl,
    after: () => styleCtl.domElement,
    onChange: () => {
      kit.refresh();
      applyStyle();
      reseek(); // przelicz klatkę (też na pauzie)
    },
  });
  const moveGui = settings.folder('ruch', 'Ruch: bohater i miasto', params, {
    automat: { label: 'automat luzu i kołysania' },
    krzywaLuz: { label: 'automat: krzywa luzu', min: 0.5, max: 6, step: 0.1, onChange: reseek },
    krzywaGroove: { label: 'automat: krzywa kołysania', min: 0.5, max: 6, step: 0.1, onChange: reseek },
  });
  // luz i kołysanie liczy automat (podgląd); bez automatu – ręcznie, bez zapisu
  moveGui.add(params, 'luz', 0, 1.5, 0.01).name('luz w chodzie').listen();
  moveGui.add(params, 'groove', 0, 2.5, 0.01).name('kołysanie miasta').listen();
  const gagGui = settings.folder('gagi', 'Gagi', params, {
    hydrantGlowa: { label: 'hydrant: obrót głowy', min: 0, max: 2.8, step: 0.05, onChange: reseek },
  });
  const replanCat = () => {
    cat.replan();
    reseek();
  };
  settings.folder('kot', 'Kot na dachach', { kot: cat.params, taniec: catDance.params }, {
    'kot.krok': { label: 'krok [m / beat]', min: 0.15, max: 0.6, step: 0.01, onChange: replanCat },
    'kot.skala': {
      label: 'wielkość', min: 0.5, max: 2.5, step: 0.05,
      onChange: (v) => {
        catDance.params.skala = v;
        reseek();
      },
    },
    'taniec.kierunek': { label: 'taniec: obrót do kamery', min: -Math.PI, max: 0, step: 0.01, onChange: reseek },
  }, { parent: gagGui });
  // numeracja płyt / budynków / latarni – tylko z adresu (?num=1), wspólny język miejsc autora z Claude'em
  numbering.group.visible = params.numeracja;

  // światłocień budynków w komiksie (cienie pod gzymsami, we wnękach okien, gruby kontur)
  const cel = STYLES.komiks.cel;
  const celChange = () => {
    kit.refresh('komiks');
    applyStyle();
    ctx.clock.seek(ctx.clock.time);
  };
  settings.folder('swiatlocien', 'Światłocień komiksu', cel, {
    on: { label: 'włączony' },
    shade: { label: 'cień gzymsu', min: 0, max: 1, step: 0.01 },
    okna: { label: 'cień w oknach', min: 0, max: 1, step: 0.01 },
    color: { label: 'kolor cienia', kolor: true },
  }, { onChange: celChange });

  // odręczne kontury budynków w rysunku technicznym (styl.js, sketchMat); adres ?szkic=0 wyłącza
  const SK = STYLES.blueprint.sketch;
  const skChange = () => {
    kit.refreshSketch();
    ctx.clock.seek(ctx.clock.time);
  };
  settings.folder('szkic', 'Szkic konturów (rysunek)', SK, {
    on: { label: 'włączony' },
    ext: { label: 'za narożnik [m]', min: 0, max: 0.5, step: 0.005 },
    off: { label: 'przesunięcie [m]', min: 0, max: 0.15, step: 0.001 },
    skew: { label: 'przekrzywienie [m]', min: 0, max: 0.15, step: 0.001 },
    boil: { label: 'drżenie' },
    fps: { label: 'drżenie: rysunki / s', min: 1, max: 24, step: 1 },
    ulica: { label: 'też chodnik i ulica' },
    'okna.narozniki': { label: 'okna: za narożnik (×)', min: 0, max: 1, step: 0.01 },
    'okna.sila': { label: 'okna: przesunięcia (×)', min: 0, max: 1, step: 0.01 },
  }, { onChange: skChange });
  // adres wygrywa z plikiem (zrzuty), bez zapisu
  if (url.get('szkic') != null) SK.on = url.get('szkic') !== '0';
  if (url.get('drzenie') != null) SK.boil = url.get('drzenie') !== '0';
  kit.refreshSketch();
  settings.fileFolder();

  const target = new THREE.Vector3();

  // ---------------------------------------------------------------- oś czasu: sceny, kamera i przejścia stylu
  // sceny: całe Pure Absurdity to jedna długa scena „miasto” (pas „sceny” na osi – miejsce na wstawki)
  const scenes = createScenes(ctx, {
    timeline,
    duration: SONG,
    shots: () => director.shots,
    sceny: [defineScene({ id: 'miasto', label: 'miasto', stala: true, build: () => ({ render: renderCity }) })],
  });
  const director = createDirector(ctx, {
    timeline,
    scenes,
    shots: timeline.dane.kamera ?? [],
    fallback: osOryginal.kamera ?? [],
    direct: (pos, look, fov, o) => view.direct(pos, look, fov, o),
  });
  let freeCam = false; // 🎥 wolna kamera (przycisk w górnym pasku, klawisz C)
  // przejścia stylu: od znacznika obowiązuje styl; efekt przejścia (fx) zaczyna się w chwili t i trwa FX_DUR[fx] (albo dur).
  // T – przejście w bieżącej chwili na drugi styl z pary (rysunek ↔ komiks), drugie T w tym samym miejscu usuwa.
  const fxNew = { fx: '' }; // efekt dla nowo wstawianych przejść (pasek osi)
  const styleTrack = timeline.stateTrack({
    id: 'styl', label: '✏️ styl', values: Object.fromEntries(STYLE_PAIR.map((k) => [k, STYLES[k].label])), start: params.styl,
    keys: { KeyT: () => (styleTrack.at(ctx.clock.time - 0.06).value === STYLE_PAIR[0] ? STYLE_PAIR[1] : STYLE_PAIR[0]) },
    colors: { blueprint: '#3b5f9a', komiks: '#d0704a' },
    extra: [{ key: 'fx', label: 'efekt', options: { flicker: FX.flicker, page: FX.page }, empty: FX.cut, insert: () => fxNew.fx }],
    tools: (el) => {
    const lab = document.createElement('label');
    lab.title = 'efekt nowych przejść stylu (T)';
    lab.innerHTML = `efekt (T) <select><option value="">${FX.cut}</option><option value="flicker">${FX.flicker}</option><option value="page">${FX.page}</option></select>`;
    const sel = lab.querySelector('select');
    sel.onchange = () => {
      fxNew.fx = sel.value;
      sel.blur();
    };
    el.appendChild(lab);
    },
  });
  /** styl w chwili st: { styl, prev, fx, p } – p (0…1) tylko w trakcie efektu przejścia */
  const styleAt = (st) => {
    const { value, prev, mark } = styleTrack.at(st);
    const fx = mark?.fx ?? 'cut';
    const dur = mark ? (mark.dur ?? FX_DUR[fx] ?? 0) : 0;
    const p = mark && dur > 0 && st < mark.t + dur ? (st - mark.t) / dur : null;
    return { styl: value, prev, fx, p };
  };
  /** obraz miasta; w trakcie przewrócenia strony: stary styl do bufora, nowy na ekran, na wierzch zagięcie kartki */
  function renderCity() {
    if (!pageFx) return view.render();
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
  }

  return {
    audio,
    get freeCam() {
      return freeCam;
    },
    set freeCam(v) {
      freeCam = !!v;
      if (!freeCam) ctx.clock.seek(ctx.clock.time); // od razu wróć do ujęcia (też na pauzie)
    },
    get directing() {
      return timeline.visible;
    },
    set directing(v) {
      timeline.visible = v;
    },
    marks: () => director.shots,
    update(t) {
      const st = t % SONG;
      audio.update(st);
      scenes.update(st);
      kit.tick(st);
      // styl z listy przejść (teledysk) + efekt przejścia: mrugnięcie (tu) albo przewrócenie strony (w render)
      const tr = styleAt(st);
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
      const hm = door.heroMotion(st);
      if (hm) hx = hm.x;
      hero.group.position.set(hx, 0, hm ? hm.z : 0.1);
      hero.group.rotation.y = hm ? hm.rotY : 0;
      hero.group.visible = !(hm && hm.gone);
      door.clip.constant = hm && hm.inside ? 0.6 : 100;
      const throwP = (st - T_THROW) / THROW_LEN;
      const react = { look: kf(st, LOOK), nod: 0, turn: 0, lean: 0, thumb: 0 };
      react.turn -= params.hydrantGlowa * kf(st, BURST_TURN);
      react.look += kf(st, BURST_LOOK);
      for (const g of gags) {
        if (!g.hero) continue;
        const r = g.hero(st);
        for (const k in r) react[k] += r[k];
      }
      const pose = {
        walk: walking,
        phase: Math.PI * heroSteps(st),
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
      const overVoid = chasm.isOpen(st, hx) && !bridge.covers(st, hx) ? 0 : 1;
      const attached = dance.attached(st) * overVoid;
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
        ball.position.set(bx, f.y - chasm.dropAt(st, bx), 0.3);
        ball.visible = ball.position.y > -60;
        ball.rotation.set(0, 0, f.roll);
      }

      // --- świat i gagi (miasto najpierw: gagi przypięte do budynków czytają ich bieżące kołysanie)
      city.update(st, b, G, hx + 2.2);
      for (const g of gags) g.update(st, b, G);
      dims.update(st, G);
      city.flushWindows(); // stan okien z migania / dyskoteki → kolor framug (rysunek techniczny)

      // --- kamera: reżyserowana (ujęcia); bez ujęć jedzie za bohaterem
      if (freeCam) return view.free(); // 🎥 wolna kamera: myszka zamiast ujęć
      if (director.update(st, { breathe: 0.012 * G * b.pulse })) return;
      view.follow(target.set(hx + 2.2, 2.0, 0));
    },
    resize: (s) => view.resize(s),
    render: () => scenes.render(),
    dispose() {
      audio.dispose();
      scenes.dispose();
      timeline.dispose();
      pageFlip.dispose();
      settings.dispose();
      dims.dispose();
      view.dispose();
      gags.forEach((g) => g.dispose());
      heroShadow.dispose();
      numbering.dispose();
      kit.dispose();
    },
  };
}
