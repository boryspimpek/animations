// Panel „Kolory”: kwadraciki z paletą dla najważniejszych kolorów bieżącego stylu.
// Zmiana od razu przemalowuje scenę; „zapisz kolory” wpisuje je do dane/kolory.json (POST /__dane/pure-absurdity/kolory.json,
// plugin w vite.config.js), skąd styl.js wczytuje je przy starcie.
import { STYLES, DEFAULT_COLORS, palColor, setStyleColor } from './styl.js';
import saved from './dane/kolory.json';
import { AUTOR } from '../../core/tryb.js';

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
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

/**
 * @param gui – lil-gui
 * @param styleKey() – klucz bieżącego stylu
 * @param onChange() – przemalowanie sceny (kit.refresh + apply)
 */
/** after() – element panelu, za którym ma stać folder kolorów (przebudowa dokłada go na koniec, więc go przestawiamy) */
export function createColorPanel(gui, { styleKey, onChange, after = null }) {
  const store = structuredClone(saved ?? {}); // to, co jest w pliku (wszystkie style)
  let folder = null;
  let saveBtn = null;

  function build() {
    folder?.destroy();
    const key = styleKey();
    const S = STYLES[key];
    folder = gui.addFolder(`Kolory – ${S.label}`);
    folder.close();
    after?.()?.after(folder.domElement);
    const vals = {};
    for (const [role, label] of ROLES) {
      const v = role === 'edges' ? S.edges?.color : palColor(S.pal[role]);
      if (v == null) continue;
      vals[role] = v;
      folder
        .addColor(vals, role)
        .name(label)
        .onChange((c) => {
          setStyleColor(key, role, c);
          onChange();
          dirty();
        });
    }
    const actions = {
      zapisz: () => save(key, vals),
      domyslne: () => {
        for (const role of Object.keys(vals)) {
          vals[role] = DEFAULT_COLORS[key][role];
          setStyleColor(key, role, vals[role]);
        }
        folder.controllersRecursive().forEach((c) => c.updateDisplay());
        onChange();
        dirty();
      },
    };
    if (AUTOR) saveBtn = folder.add(actions, 'zapisz').name('💾 zapisz kolory'); // na stronie widz nic nie zapisuje
    folder.add(actions, 'domyslne').name('↺ przywróć domyślne');
  }

  function dirty() {
    saveBtn?.name('💾 zapisz kolory (niezapisane zmiany)');
  }

  async function save(key, vals) {
    store[key] = Object.fromEntries(Object.entries(vals).map(([r, v]) => [r, hex(v)]));
    const lines = Object.entries(store).map(
      ([k, c]) => `  "${k}": {\n` + Object.entries(c).map(([r, v]) => `    "${r}": "${v}"`).join(',\n') + '\n  }',
    );
    const body = `{\n${lines.join(',\n')}\n}\n`;
    try {
      const r = await fetch('/__dane/pure-absurdity/kolory.json', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
      saveBtn.name(r.ok ? '💾 zapisano w pliku ✓' : '💾 błąd zapisu – spróbuj jeszcze raz');
    } catch {
      saveBtn.name('💾 brak serwera – nie zapisano');
    }
  }

  build();
  return { rebuild: build, dispose: () => folder?.destroy() };
}
