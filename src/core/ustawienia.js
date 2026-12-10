// Ustawienia teledysku: „gdzie / ile / jaki kolor” – foldery w ⚙ (lil-gui) z zapisem do dane/ustawienia.json
// (POST /__dane/<utwor>/ustawienia.json; u widza na stronie nic się nie zapisuje – działa do odświeżenia).
//
// Teledysk deklaruje folder: settings.folder(id, nazwa, cel, defs, opcje) – cel to obiekt z wartościami (jak w lil-gui),
// defs = { klucz: { label, min, max, step, options, kolor, przebuduj, onChange } }; klucz może być ścieżką 'okna.sila'.
// Wartości domyślne = to, co jest w celu przy deklaracji (kod). W pliku są tylko wartości różne od kodu:
//   { "<id folderu>": { "<klucz>": wartość } }; przy starcie nadpisują cel i wywołują onChange.
// przebuduj: true – zmiana przebudowuje teledysk w tej samej chwili (ctx.rebuild; np. kolory materiałów budowanych raz),
// z panelu dopiero po puszczeniu suwaka / zamknięciu próbnika koloru.
// Dwie warstwy dla użytkownika: bieżąca (zapis od razu) i zamrożona (kopia zapasowa, dane/oryginal/ustawienia.json).
// Folder „Plik ustawień” (na końcu ⚙, tylko autor): ↺ początek sesji (stan pliku przy starcie npm run dev – z serwera,
// GET /__sesja/…), przywróć zamrożone, zamroź obecne. Wartości z kodu zostają tylko w środku (plik trzyma różnice od nich);
// przycisków „z kodu” nie ma – użytkownik ich nie chce (stara propozycja, nieaktualna).
import { AUTOR } from './tryb.js';

// stan na czas przebudowy teledysku (ta sama strona): klucz – utwór. Trzyma też wartości z kodu z pierwszej deklaracji
// (cel bywa obiektem modułu, który po przebudowie ma już wartość z pliku, a nie z kodu).
const pamiec = new Map();

const getPath = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
function setPath(o, path, v) {
  const ks = path.split('.');
  const last = ks.pop();
  ks.reduce((x, k) => x[k], o)[last] = v;
}
const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b);
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
/** wartość do pliku (kolory jako #rrggbb) i z powrotem */
const toFile = (v, kolor) => (kolor && typeof v === 'number' ? hex(v) : v);
const fromFile = (v, kolor) => (kolor && typeof v === 'string' ? parseInt(v.replace('#', ''), 16) : v);

/**
 * @param ctx – kontekst animacji (gui, rebuild)
 * @param utwor – folder teledysku w src/teledyski; dane – dane/ustawienia.json, oryginal – dane/oryginal/ustawienia.json
 */
export function createSettings(ctx, { utwor, dane = {}, oryginal = null }) {
  const { gui } = ctx;
  const kept = pamiec.get(utwor);
  let values = structuredClone(kept?.values ?? dane ?? {}); // { id: { klucz: wartość z pliku } }
  let frozen = kept?.frozen ?? oryginal;
  const code = kept?.code ?? {}; // { id: { klucz: wartość z kodu } }
  const folders = []; // { id, target, defs, def: { klucz: domyślna }, ctrls, onChange }
  let rebuildTimer = 0;

  function remember() {
    pamiec.set(utwor, { values: structuredClone(values), frozen, code });
  }
  function fileText(v) {
    const ids = Object.keys(v).filter((id) => Object.keys(v[id]).length);
    const body = ids.map((id) => `  ${JSON.stringify(id)}: {\n${Object.entries(v[id]).map(([k, x]) => `    ${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n  }`);
    return body.length ? `{\n${body.join(',\n')}\n}\n` : '{\n}\n';
  }
  async function post(file, text) {
    const r = await fetch(`/__dane/${utwor}/${file}`, { method: 'POST', body: text, headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) throw new Error(await r.text());
  }
  let saveTimer = 0;
  async function writeNow() {
    saveTimer = 0;
    try {
      await post('ustawienia.json', fileText(values));
      status('saved ✓');
    } catch (e) {
      status(`save error: ${e.message}`);
    }
  }
  function save() {
    remember();
    if (!AUTOR) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 300);
  }

  function rebuildSoon() {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => ctx.rebuild?.(), 80);
  }

  /** zmiana wartości klucza (z panelu albo z przywracania): zapis różnicy, efekt w scenie */
  function changed(f, key, v, { fromUi = true } = {}) {
    const d = f.defs[key];
    if (same(v, f.def[key])) delete values[f.id]?.[key];
    else (values[f.id] ??= {})[key] = toFile(v, d.kolor);
    if (!fromUi) {
      setPath(f.target, key, v);
      f.ctrls[key]?.updateDisplay();
    }
    save();
    if (d.przebuduj) {
      if (!fromUi) rebuildSoon(); // z panelu – po puszczeniu (onFinishChange), nie w trakcie przeciągania koloru
      return;
    }
    d.onChange?.(v);
    f.onChange?.(key, v);
  }

  /**
   * Folder ustawień. id – klucz w pliku; nazwa – tytuł folderu w ⚙; cel – obiekt z wartościami; defs – opis kluczy;
   * opcje: { parent (folder lil-gui), onChange(klucz, v) – po każdej zmianie,
   * zastosowane – teledysk sam wstawił wartości z pliku przed budową (saved(id)), bez onChange przy starcie }.
   * Zwraca folder lil-gui.
   */
  function folder(id, nazwa, target, defs, { parent = gui, onChange = null, zastosowane = false } = {}) {
    const f = { id, target, defs, def: (code[id] ??= {}), ctrls: {}, onChange };
    const el = parent.addFolder(nazwa); // zwinięty (main.js zwija wszystkie)
    for (const [key, d] of Object.entries(defs)) {
      if (!(key in f.def)) f.def[key] = getPath(target, key);
      const saved = values[id]?.[key];
      if (saved !== undefined) setPath(target, key, fromFile(saved, d.kolor));
      const ks = key.split('.');
      const obj = ks.length > 1 ? getPath(target, ks.slice(0, -1).join('.')) : target;
      const prop = ks.at(-1);
      let c;
      if (d.kolor) c = el.addColor(obj, prop);
      else if (d.options) c = el.add(obj, prop, d.options);
      else if (typeof obj[prop] === 'number' && d.min != null) c = el.add(obj, prop, d.min, d.max, d.step);
      else c = el.add(obj, prop);
      c.name(d.label ?? key).onChange((v) => changed(f, key, v));
      if (d.przebuduj) c.onFinishChange(rebuildSoon);
      f.ctrls[key] = c;
    }
    folders.push(f);
    remember();
    // wartości z pliku działają od razu (efekt w scenie)
    if (!zastosowane) for (const key of Object.keys(defs)) if (values[id]?.[key] !== undefined && !defs[key].przebuduj) {
      defs[key].onChange?.(getPath(target, key));
      onChange?.(key, getPath(target, key));
    }
    return el;
  }

  /** wszystkie wartości z danych d (zawartość pliku: { id: { klucz } }; brak klucza = wartość z kodu) */
  function applyAll(d) {
    for (const f of folders)
      for (const [key, def] of Object.entries(f.defs)) {
        const want = d?.[f.id]?.[key] !== undefined ? fromFile(d[f.id][key], def.kolor) : f.def[key];
        if (!same(getPath(f.target, key), want)) changed(f, key, want, { fromUi: false }); // przebuduj – zmiana sama przebudowuje
      }
    values = structuredClone(d ?? {});
    save();
  }

  // ---------------------------------------------------------------- plik ustawień (na końcu ⚙)
  let statusCtl = null;
  const st = { stan: '' };
  function status(s) {
    st.stan = s;
    statusCtl?.updateDisplay();
  }
  function fileFolder() {
    if (!AUTOR) return null; // widz: „↺ wróć do oryginału” (main.js) – wczytanie strony od nowa
    const el = gui.addFolder('Settings file').close();
    const a = {
      sesja: async () => {
        if (!confirm('Go back to the settings from the session start (when npm run dev was launched)?')) return;
        try {
          const r = await fetch(`/__sesja/${utwor}/ustawienia.json`);
          if (!r.ok) throw new Error(await r.text());
          applyAll(await r.json());
          status('session start ✓');
        } catch (e) {
          status(`error: ${e.message}`);
        }
      },
      przywroc: () => frozen && confirm('Restore the frozen settings?') && applyAll(structuredClone(frozen)),
      zamroz: async () => {
        if (!confirm('Freeze the current settings? This replaces the previous frozen version (dane/oryginal/ustawienia.json).')) return;
        try {
          await post('oryginal/ustawienia.json', fileText(values));
          frozen = structuredClone(values);
          remember();
          status('frozen ✓');
        } catch (e) {
          status(`error: ${e.message}`);
        }
      },
    };
    el.add(a, 'sesja').name('↺ session start');
    el.add(a, 'przywroc').name('restore frozen');
    el.add(a, 'zamroz').name('freeze current');
    statusCtl = el.add(st, 'stan').name('status').disable();
    return el;
  }

  return {
    folder,
    fileFolder,
    /** zmiana wartości z kodu teledysku (jak z panelu: zapis, efekt w scenie; np. zestaw wyglądu) */
    set(id, key, v) {
      const f = folders.find((x) => x.id === id);
      if (f && !same(getPath(f.target, key), v)) changed(f, key, v, { fromUi: false });
    },
    /** wartość z pliku (albo undefined; bez klucza – cały folder) – dla ustawień potrzebnych przed zbudowaniem folderu */
    saved: (id, key) => (key === undefined ? values[id] : values[id]?.[key]),
    dispose() {
      clearTimeout(rebuildTimer);
      if (saveTimer) {
        clearTimeout(saveTimer);
        writeNow();
      }
    },
  };
}
