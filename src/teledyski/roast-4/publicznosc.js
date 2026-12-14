// Roast 3: a fourth level, applause (key 4).
// Moc widowni – jak dęciaki w Fix That: KIEDY i jak mocno sala się śmieje, ustawia tylko ścieżka stanu „😂 widownia”
// na osi czasu (znaczniki { t, wartosc: cisza | smiech | ryk } w dane/os.json; poziom trwa do następnego znacznika,
// przed pierwszym cisza; klawisze 1/2/3). Między poziomami moc narasta i opada płynnie (⚙ „Widownia”).
// Pierwszą wersję znaczników ustawił scripts/smiech.py z nagrania samych śmiechów (lol.mp3) – teledysk go nie używa.

export const MOC = { cisza: 'quiet', smiech: 'laugh', ryk: 'roar', brawa: 'applause' }; // klucze zapisują się w os.json, podpisy – na osi
export const MOC_KOLORY = { cisza: '#55556a', smiech: '#c9963c', ryk: '#ff6a2a', brawa: '#5aa0e0' };

/** siła poziomów i przejścia (⚙ „Widownia”); „HA!” od śmiechu, przy ryku więcej, większe, część sali wstaje */
export const WIDOWNIA = {
  cisza: 0, // tylko spokojne kołysanie
  smiech: 1,
  ryk: 1.6,
  brawa: 0.35, // Roast 3: applause – everyone claps, a little motion, no "HA!"
  narasta: 0.25, // [s] wejście w mocniejszy poziom
  opada: 0.8, // [s] uspokajanie się
};

export function createCrowd({ start = 'cisza', P = WIDOWNIA } = {}) {
  let marks = [];
  let version = 0;
  const val = (lvl) => P[lvl] ?? 0;
  /** poziom w chwili t i indeks znacznika, od którego obowiązuje (-1 = przed pierwszym) */
  function find(t) {
    let i = -1;
    while (i + 1 < marks.length && marks[i + 1].t <= t) i++;
    return i;
  }
  const level = (t) => {
    const i = find(t);
    return i < 0 ? start : marks[i].moc;
  };
  /** moc w chwili t: wartość poziomu, po znaczniku płynne przejście od mocy sprzed niego */
  function power(t, depth = 0) {
    const i = find(t);
    if (i < 0) return val(start);
    const m = marks[i];
    const to = val(m.moc);
    if (depth > 3) return to;
    const from = power(m.t - 1e-4, depth + 1);
    const dur = to > from ? P.narasta : P.opada;
    const k = dur > 0 ? Math.min(1, (t - m.t) / dur) : 1;
    const e = k * k * (3 - 2 * k);
    return from + (to - from) * e;
  }
  return {
    /** list: [{ t, moc }] (z osi czasu) */
    setMarks(list = []) {
      marks = list.filter((m) => m.moc in MOC).sort((a, b) => a.t - b.t);
      version++;
    },
    /** numer wersji – moduły z pamięcią podręczną liczą od nowa po zmianie znaczników albo ⚙ */
    get version() {
      return version;
    },
    touch() {
      version++;
    },
    level,
    /** moc 0..~1,6 */
    power: (t) => power(t),
    /** Roast 3: how much the house applauds 0..1 (smooth in and out like the power) */
    clap(t) {
      const i = find(t);
      if (i < 0) return 0;
      const on = marks[i].moc === 'brawa';
      const prevOn = i > 0 && marks[i - 1].moc === 'brawa';
      const k = Math.min(1, (t - marks[i].t) / (on ? P.narasta : P.opada));
      const e = k * k * (3 - 2 * k);
      return on ? (prevOn ? 1 : e) : prevOn ? 1 - e : 0;
    },
  };
}
