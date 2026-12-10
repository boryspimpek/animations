// Efekty przejścia – wspólne dla przejść stylu (Pure Absurdity) i przejść między scenami (src/core/sceny.js).
// fx: cut (cięcie), flicker (mrugnięcie: obraz przeskakuje kilka razy w nierównym rytmie jak zepsuty neon),
// page (przewrócenie strony – tylko styl w Pure Absurdity, pure-absurdity/przejscie-fx.js). Czas trwania: FX_DUR.

export const FX = { cut: 'cut', flicker: 'flicker', page: 'page turn' }; // podpisy (klucze zapisują się w os.json)
export const FX_DUR = { cut: 0, flicker: 0.3, page: 0.6 };

/** mrugnięcie: [chwila 0…1, nowy obraz?] – nierówny rytm, kończy na nowym */
const FLICKER = [[0, 1], [0.14, 0], [0.26, 1], [0.36, 0], [0.47, 1], [0.6, 0], [0.68, 1]];
export function flickerOn(p) {
  let v = 1;
  for (const [t, on] of FLICKER) if (p >= t) v = on;
  return v === 1;
}
