// Kolory ról w ⚙: folder „Kolory – <styl>” (kwadraciki z paletą) dla każdego stylu, widoczny folder bieżącego stylu.
// Zapis przez ustawienia teledysku (src/core/ustawienia.js) do dane/ustawienia.json, sekcje kolory.<styl>
// (tylko kolory różne od kodu). Zmiana od razu przemalowuje scenę.
import { STYLES, codeColor, setStyleColor } from './styl.js';

/** role w panelu: [rola w palecie, nazwa w panelu] */
const ROLES = [
  ['neon', 'neon (tubes, bridge planks)'],
  ['sign', 'neon and bridge signs'],
  ['windowLit', 'lit windows'],
  ['window', 'dark windows'],
  ['building', 'buildings'],
  ['far', 'far buildings'],
  ['metal', 'metal (scaffolding)'],
  ['bulb', 'street lamp bulbs'],
  ['pool', 'lamp light on the sidewalk'],
  ['accent', 'accents (HOME arrow…)'],
  ['moon', 'moon'],
  ['hero', 'hero'],
  ['heroCap', 'hero cap'],
  ['heroCapLine', 'cap: outline, seams, logo'],
  ['comicText', 'comic: letters (BONK!)'],
  ['comicFill', 'comic: burst and clouds'],
  ['comicInk', 'comic: outlines'],
  ['comicStar', 'comic: stars over the head'],
  ['typo', 'lettering'],
  ['typoAccent', 'lettering: highlights'],
  ['typoCoral', 'lettering: coral (CHAOS, ABSURDITY)'],
  ['typoShadow', 'lettering: letter shadow'],
  ['windowFrameLit', 'lit window frame (blueprint)'],
  ['cat', 'cat'],
  ['catEye', 'cat: eyes'],
  ['catRim', 'cat: outline'],
  ['hydrant', 'hydrant'],
  ['edges', 'drawing lines'],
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
    folders[key] = settings.folder(`kolory.${key}`, `Colors – ${S.label}`, vals, defs, {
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
