// Kolory ról teledysku Fix That: ⚙ → „Kolory” (podfolder na grupę), zapis w dane/ustawienia.json (sekcje kolory.<grupa>,
// tylko kolory różne od kodu). Materiały budują się raz, więc zmiana koloru przebudowuje teledysk w tej samej chwili;
// moduły (klub, diwa, pianola, dęciaki, mikrofon) czytają PALETA przy budowie.
// Sceny pełnoekranowe (zapalniczka, maszyna) mają na razie kolory w swoich plikach.

/** grupa: { label, role: { rola: [kolor z kodu, nazwa w panelu] } } */
const KOLORY = {
  klub: {
    label: 'club',
    role: {
      gold: [0xd2a645, 'gold (frame, fan, ropes)'],
      goldDark: [0x8a6424, 'dark gold'],
      red: [0xa0171b, 'red (curtains)'],
      redDark: [0x5a0a0e, 'dark red'],
      black: [0x100d0c, 'black'],
      wood: [0x4a2e1e, 'wood'],
      cloth: [0xeadfc8, 'tablecloths'],
      warm: [0xffc47a, 'bulbs (warm light)'],
    },
  },
  diwa: {
    label: 'diva',
    role: {
      skin: [0xd8d2ca, 'arms and legs'],
      stock: [0xbfb8b0, 'stockings'],
      dress: [0x303030, 'dress'],
      fringe: [0xc9c4bc, 'fringe'],
      glove: [0xdedede, 'gloves'],
      shoe: [0x121212, 'shoes'],
      case: [0x4a403a, 'monitor casing'],
      bezel: [0x0a0a0a, 'screen bezel'],
      knob: [0xc8c2ba, 'knobs'],
      band: [0x141414, 'headband'],
      jewel: [0xcfcfcf, 'headband jewel'],
      feather: [0x9e9e9e, 'feather'],
      pearl: [0xe4e0da, 'pearls'],
    },
  },
  pianola: {
    label: 'player piano',
    role: {
      wood: [0x3d2414, 'wood'],
      woodDark: [0x2a140b, 'dark wood'],
      gold: [0xd2a645, 'gold'],
      goldDark: [0x8a6424, 'dark gold'],
      white: [0xf3ead6, 'white keys'],
      black: [0x161111, 'black keys'],
      felt: [0x7a1015, 'felt'],
    },
  },
  dety: {
    label: 'brass section',
    role: {
      gold: [0xd8ac48, 'instrument gold'],
      goldDark: [0x8a6424, 'dark gold'],
      inside: [0x4a3010, 'inside of the bells'],
      pearl: [0xf3ead6, 'pearl keys'],
      black: [0x161111, 'black'],
    },
  },
  mikrofon: {
    label: 'microphone',
    role: {
      chrome: [0x9c9c9c, 'chrome'],
      black: [0x141414, 'black'],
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
  const parent = gui.addFolder('Colors');
  for (const [g, { label, role }] of Object.entries(KOLORY)) {
    // wartości z kodu w panelu (folder sam wstawia te z pliku; applyPalette zrobił to już w PALETA)
    const vals = Object.fromEntries(Object.entries(role).map(([r, [c]]) => [r, c]));
    const defs = Object.fromEntries(Object.entries(role).map(([r, [, name]]) => [r, { label: name, kolor: true, przebuduj: true }]));
    settings.folder(`kolory.${g}`, label, vals, defs, { parent, zastosowane: true });
  }
  return parent;
}
