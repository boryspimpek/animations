// Kolory ról teledysku Fix That: ⚙ → „Kolory” (podfolder na grupę), zapis w dane/ustawienia.json (sekcje kolory.<grupa>,
// tylko kolory różne od kodu). Materiały budują się raz, więc zmiana koloru przebudowuje teledysk w tej samej chwili;
// moduły (klub, diwa, pianola, dęciaki, mikrofon) czytają PALETA przy budowie.
// Sceny pełnoekranowe (zapalniczka, maszyna) mają na razie kolory w swoich plikach.

/** grupa: { label, role: { rola: [kolor z kodu, nazwa w panelu] } } */
const KOLORY = {
  klub: {
    label: 'klub',
    role: {
      gold: [0xd2a645, 'złoto (rama, wachlarz, sznury)'],
      goldDark: [0x8a6424, 'ciemne złoto'],
      red: [0xa0171b, 'czerwień (kurtyny)'],
      redDark: [0x5a0a0e, 'ciemna czerwień'],
      black: [0x100d0c, 'czerń'],
      wood: [0x4a2e1e, 'drewno'],
      cloth: [0xeadfc8, 'obrusy'],
      warm: [0xffc47a, 'żarówki (ciepłe światło)'],
    },
  },
  diwa: {
    label: 'diwa',
    role: {
      skin: [0xd8d2ca, 'ręce i nogi'],
      stock: [0xbfb8b0, 'pończochy'],
      dress: [0x303030, 'sukienka'],
      fringe: [0xc9c4bc, 'frędzle'],
      glove: [0xdedede, 'rękawiczki'],
      shoe: [0x121212, 'buty'],
      case: [0x4a403a, 'obudowa monitora'],
      bezel: [0x0a0a0a, 'ramka ekranu'],
      knob: [0xc8c2ba, 'gałki'],
      band: [0x141414, 'opaska'],
      jewel: [0xcfcfcf, 'klejnot opaski'],
      feather: [0x9e9e9e, 'pióro'],
      pearl: [0xe4e0da, 'perły'],
    },
  },
  pianola: {
    label: 'pianola',
    role: {
      wood: [0x3d2414, 'drewno'],
      woodDark: [0x2a140b, 'ciemne drewno'],
      gold: [0xd2a645, 'złoto'],
      goldDark: [0x8a6424, 'ciemne złoto'],
      white: [0xf3ead6, 'białe klawisze'],
      black: [0x161111, 'czarne klawisze'],
      felt: [0x7a1015, 'filc'],
    },
  },
  dety: {
    label: 'sekcja dęta',
    role: {
      gold: [0xd8ac48, 'złoto instrumentów'],
      goldDark: [0x8a6424, 'ciemne złoto'],
      inside: [0x4a3010, 'wnętrze czar'],
      pearl: [0xf3ead6, 'perłowe klawisze'],
      black: [0x161111, 'czerń'],
    },
  },
  mikrofon: {
    label: 'mikrofon',
    role: {
      chrome: [0x9c9c9c, 'chrom'],
      black: [0x141414, 'czerń'],
    },
  },
};

/** obecne kolory: { grupa: { rola: kolor } } (z kodu, dopóki teledysk nie wstawi pliku – applyPalette) */
export const PALETA = Object.fromEntries(Object.entries(KOLORY).map(([g, { role }]) => [g, Object.fromEntries(Object.entries(role).map(([r, [c]]) => [r, c]))]));

/** kolory z kodu, potem z pliku (PALETA przeżywa przebudowę teledysku, więc za każdym razem od nowa) – przed budową sceny */
export function applyPalette(settings) {
  for (const [g, { role }] of Object.entries(KOLORY)) {
    for (const [r, [c]] of Object.entries(role)) PALETA[g][r] = c;
    for (const [r, hex] of Object.entries(settings.saved(`kolory.${g}`) ?? {}))
      if (r in role) PALETA[g][r] = parseInt(String(hex).replace('#', ''), 16);
  }
}

/** folder „Kolory” w ⚙ z podfolderem na grupę */
export function paletteFolders(settings, gui) {
  const parent = gui.addFolder('Kolory');
  for (const [g, { label, role }] of Object.entries(KOLORY)) {
    // wartości z kodu w panelu (folder sam wstawia te z pliku; applyPalette zrobił to już w PALETA)
    const vals = Object.fromEntries(Object.entries(role).map(([r, [c]]) => [r, c]));
    const defs = Object.fromEntries(Object.entries(role).map(([r, [, name]]) => [r, { label: name, kolor: true, przebuduj: true }]));
    settings.folder(`kolory.${g}`, label, vals, defs, { parent, zastosowane: true });
  }
  return parent;
}
