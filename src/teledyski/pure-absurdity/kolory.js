// Kolory ról w ⚙: folder „Kolory – <styl>” (kwadraciki z paletą) dla każdego stylu, widoczny folder bieżącego stylu.
// Zapis przez ustawienia teledysku (src/core/ustawienia.js) do dane/ustawienia.json, sekcje kolory.<styl>
// (tylko kolory różne od kodu). Zmiana od razu przemalowuje scenę.
import { STYLES, codeColor, setStyleColor } from './styl.js';

/** role w panelu: [rola w palecie, nazwa w panelu] */
const ROLES = [
  ['neon', 'neon (rurki, deski mostu)'],
  ['sign', 'tabliczki neonu i mostu'],
  ['windowLit', 'zapalone okna'],
  ['window', 'ciemne okna'],
  ['building', 'budynki'],
  ['far', 'dalsze budynki'],
  ['metal', 'metal (rusztowania)'],
  ['bulb', 'żarówki latarni'],
  ['pool', 'światło latarni na chodniku'],
  ['accent', 'akcenty (strzałka HOME…)'],
  ['moon', 'księżyc'],
  ['hero', 'bohater'],
  ['heroCap', 'czapka bohatera'],
  ['heroCapLine', 'czapka: obrys, szwy, znak'],
  ['comicText', 'komiks: litery (BONK!)'],
  ['comicFill', 'komiks: wybuch i chmurki'],
  ['comicInk', 'komiks: kontury'],
  ['comicStar', 'komiks: gwiazdki nad głową'],
  ['typo', 'napisy'],
  ['typoAccent', 'napisy: wyróżnienia'],
  ['typoCoral', 'napisy: koral (CHAOS, ABSURDITY)'],
  ['typoShadow', 'napisy: cień liter'],
  ['windowFrameLit', 'framuga zapalonego okna (rysunek)'],
  ['cat', 'kot'],
  ['catEye', 'kot: oczy'],
  ['catRim', 'kot: obrys'],
  ['hydrant', 'hydrant'],
  ['edges', 'linie rysunku'],
];

/** kolory z pliku → palety stylów (przed budową sceny; STYLES przeżywa przebudowę, więc najpierw wszystko z kodu) */
export function applySavedColors(settings) {
  for (const key of Object.keys(STYLES)) {
    for (const [role] of ROLES) setStyleColor(key, role, null);
    for (const [role, hex] of Object.entries(settings.saved(`kolory.${key}`) ?? {}))
      setStyleColor(key, role, parseInt(String(hex).replace('#', ''), 16));
  }
}

/**
 * @param settings – createSettings teledysku
 * @param styleKey() – klucz bieżącego stylu
 * @param onChange() – przemalowanie sceny (kit.refresh + apply)
 * @param after() – element panelu, za którym stoją foldery kolorów
 */
export function createColorPanel(settings, { styleKey, onChange, after = null }) {
  const folders = {};
  for (const [key, S] of Object.entries(STYLES)) {
    const vals = {};
    const defs = {};
    for (const [role, label] of ROLES) {
      const v = codeColor(key, role);
      if (v == null) continue;
      vals[role] = v;
      defs[role] = { label, kolor: true };
    }
    folders[key] = settings.folder(`kolory.${key}`, `Kolory – ${S.label}`, vals, defs, {
      zastosowane: true, // applySavedColors zrobił to przed budową sceny
      onChange: (role, c) => {
        setStyleColor(key, role, c);
        onChange();
      },
    });
  }
  // za wyborem stylu, w kolejności stylów
  let at = after?.();
  for (const f of Object.values(folders)) if (at) at.after(f.domElement), (at = f.domElement);
  function show() {
    for (const [key, f] of Object.entries(folders)) f.show(key === styleKey());
  }
  show();
  return { rebuild: show };
}
