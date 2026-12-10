// Oś czasu teledysku: ścieżki nad odtwarzaczem (widoczne po włączeniu 🎬 Reżyseruj), wspólne narzędzia i zapis
// do dane/os.json (POST /__dane/<utwor>/os.json; u widza na stronie nic się nie zapisuje – działa do odświeżenia).
//
// Ścieżka = lista znaczników { t, … } (t – sekundy od początku utworu, zawsze w pliku). Rodzaje:
//   stan   – „od chwili t obowiązuje wartość” (styl, moc dęciaków, ruch diwy); przed pierwszym znacznikiem – start;
//   kamera – ujęcia reżysera (pozycja, punkt patrzenia, obiektyw, ruch) – src/core/rezyser.js;
//   sceny  – ścieżka stanu w osobnej sekcji pliku (src/core/sceny.js): blok sceny = od znacznika do następnego;
//   momenty – nazwane chwile gagów i scen (stały zestaw z kodu: { klucz: domyślne sekundy }), sekcja "momenty" w pliku;
//            przesunięcie momentu przebudowuje teledysk w tej samej chwili (ctx.rebuild) – oś zachowuje stan i historię.
// Wspólne narzędzia: wstaw w bieżącej chwili (klawisz ścieżki; dociąganie do beatu przy wstawianiu), przeciągnij
// (dociąga do beatu, z Shiftem bez dociągania), ◀ ▶ o beat, ✕ / Delete usuń, Ctrl+Z cofnij (jedna historia dla całej
// osi), kliknięcie znacznika = skok do niego. Pod ścieżkami podgląd tekstu (linijki) i siatka beatów.
// Dwie warstwy (tylko autor): bieżąca (zapis od razu) i zamrożona – kopia zapasowa (dane/oryginal/os.json): „przywróć
// zamrożoną”, „zamroź obecną”. „↺ początek sesji” – oś z chwili uruchomienia npm run dev (serwer, GET /__sesja/…).
// Oba przywrócenia można cofnąć (Ctrl+Z). Widz na stronie: „↺ wróć do oryginału” w ⚙ (wczytanie strony od nowa).
import { AUTOR } from './tryb.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NEAR = 0.05; // s – znacznik „w tym samym miejscu”
// stan osi na czas przebudowy teledysku (ta sama strona): dane, historia cofania, zamrożona wersja – klucz: utwór
const pamiec = new Map();
// oś z początku sesji (npm run dev; widz – z wczytania strony) – na razie tylko momenty: ✕ / Delete wraca do nich.
// klucz: utwór; autor – z serwera (GET /__sesja/…), do odpowiedzi – plik wczytany ze stroną
const sesje = new Map();
function sessionData(utwor, plik) {
  if (!sesje.has(utwor)) {
    const s = { momenty: { ...(plik.momenty ?? {}) } };
    sesje.set(utwor, s);
    if (AUTOR)
      fetch(`/__sesja/${utwor}/os.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && (s.momenty = d.momenty ?? {}))
        .catch(() => {});
  }
  return sesje.get(utwor);
}
// widok osi (powiększenie kółkiem myszy): { v0, span } w sekundach – klucz: utwór, przeżywa przebudowę
const widoki = new Map();
const MIN_SPAN = 2; // s – największe przybliżenie
// kolory momentów wg gagu / sceny (początek klucza przed kropką)
const MOM_COLORS = ['#b8e986', '#ffd166', '#8cbeff', '#ff8fa3', '#c3a6ff', '#7fe0d0', '#ffb37a', '#e8e8e8', '#f4a6ff', '#a6d1ff'];
const PALETTE = ['#4a6aa0', '#c9963c', '#ff6a2a', '#5fa86a', '#9a6ad0', '#d05a8a', '#3fa0a8', '#a8a040', '#7a7a90'];

/**
 * @param ctx – kontekst animacji (clock)
 * @param utwor – folder teledysku w src/teledyski (adres zapisu)
 * @param dane – zawartość dane/os.json; oryginal – dane/oryginal/os.json (zamrożona wersja)
 * @param song – { BEATS, LINES, nearestBeat, beatIndex } z muzyka.js; duration – długość utworu [s]
 */
export function createTimeline(ctx, { utwor, dane: plik = {}, oryginal = null, song, duration }) {
  const { clock } = ctx;
  const { BEATS, LINES = [], nearestBeat, beatIndex } = song;
  const tracks = [];
  const kept = pamiec.get(utwor); // po przebudowie: obecny stan osi zamiast pliku wczytanego przy starcie strony
  const dane = kept?.dane ?? plik;
  const history = kept?.history ?? [];
  const opts = { snap: true };
  let frozen = kept?.frozen ?? oryginal;
  let selected = null; // { tr, m }
  let visible = false;

  // ---------------------------------------------------------------- ścieżki
  /**
   * Ścieżka ogólna. def: { id, label, keys: { kod klawisza: wartość }, get() → dane do pliku, set(dane),
   *   marks (tablica znaczników – ta sama, którą trzyma def), insert(t, wartość), fields: [{ key, label, options }],
   *   actions: [{ label, title, run(m) }], draw(lane), onChange(), tools(el),
   *   root – klucz w pliku zamiast stan.<id> (np. 'sceny'), markColor(m) – kolor obwódki znacznika,
   *   drag: { begin(m, edge) → stan, move(stan, t) } – własne przeciąganie (np. blok sceny razem z ujęciami) }
   */
  function addTrack(def) {
    const tr = def; // bez kopiowania – getter marks musi zostać żywy
    tr.lane = null;
    tracks.push(tr);
    if (ui) ui.build();
    return tr;
  }

  /**
   * Ścieżka stanu: znaczniki { t, wartosc, …extra }. values: { klucz: etykieta }, start – wartość przed pierwszym
   * znacznikiem (null = brak), keys – { kod: wartość } (wstawienie), extra – dodatkowe pola w inspektorze
   * ([{ key, label, options, empty, insert() }], wartość '' = brak pola), choice – { label, value } wybór wartości do wstawienia
   * (np. ruch na M, klawisz insertKey), tools(el) – własne kontrolki na pasku osi.
   * onChange(track) – po każdej zmianie. root – sekcja pliku zamiast stan.<id>, drag – jak w addTrack,
   * edges – segmenty mają uchwyt na lewej krawędzi (przeciąga sam początek, a nie cały segment).
   * Zwraca { at(t) → { value, prev, mark, i }, marks, start }.
   */
  function stateTrack({ id, label, values, start = null, keys = {}, extra = [], colors = {}, choice = null, insertKey = null, tools = null, onChange = () => {}, root = null, drag = null, edges = false }) {
    const src = (root ? dane[root] : dane.stan?.[id]) ?? {};
    const st = {
      marks: (src.znaczniki ?? []).filter((m) => m && values[m.wartosc] != null && Number.isFinite(m.t)).map((m) => ({ ...m })),
      start: src.start != null && values[src.start] != null ? src.start : start,
      choiceValue: choice?.value ?? Object.keys(values)[0],
    };
    const keys2 = { ...keys };
    if (insertKey) keys2[insertKey] = () => st.choiceValue;
    const colorOf = (v) => colors[v] ?? PALETTE[Object.keys(values).indexOf(v) % PALETTE.length];
    const tr = addTrack({
      id,
      label,
      kind: 'stan',
      root,
      drag,
      edges,
      keys: keys2,
      get marks() {
        return st.marks;
      },
      get: () => ({ ...(st.start != null ? { start: st.start } : {}), znaczniki: st.marks.map((m) => ({ ...m })) }),
      set(d) {
        st.marks = (d?.znaczniki ?? []).map((m) => ({ ...m }));
        if (d?.start != null) st.start = d.start;
      },
      insert(t, v) {
        const i = st.marks.findIndex((m) => Math.abs(m.t - t) < NEAR);
        if (i >= 0 && st.marks[i].wartosc === v) st.marks.splice(i, 1); // to samo drugi raz w tym miejscu = usunięcie
        else if (i >= 0) st.marks[i].wartosc = v;
        else {
          const m = { t, wartosc: v };
          for (const f of extra) if (f.insert != null && f.insert() !== '') m[f.key] = f.insert();
          st.marks.push(m);
          return m;
        }
        return null;
      },
      fields: [{ key: 'wartosc', label: '', options: values }, ...extra],
      text: (m) => values[m.wartosc] ?? m.wartosc,
      colorOf,
      startLabel: () => (st.start != null ? values[st.start] : null),
      startColor: () => colorOf(st.start),
      choice: choice && {
        label: choice.label,
        options: values,
        get value() {
          return st.choiceValue;
        },
        set value(v) {
          st.choiceValue = v;
        },
      },
      tools,
      onChange: () => onChange(api),
    });
    const api = {
      get marks() {
        return st.marks;
      },
      get start() {
        return st.start;
      },
      /** stan w chwili t: wartość, poprzednia wartość, znacznik, od którego obowiązuje (albo null) */
      at(t) {
        let i = -1;
        for (let k = 0; k < st.marks.length && st.marks[k].t <= t; k++) i = k;
        const mark = st.marks[i] ?? null;
        return { value: mark ? mark.wartosc : st.start, prev: i > 0 ? st.marks[i - 1].wartosc : st.start, mark, i };
      },
      track: tr,
    };
    return api;
  }

  /**
   * Momenty: defs = [{ key, label, t (domyślne sekundy), scena? }] – stały zestaw (nie wstawia się ani nie usuwa;
   * ✕ / Delete = wartość domyślna). Zwraca { klucz: sekundy } (obecne wartości). Zmiana po puszczeniu znacznika →
   * ctx.rebuild() (przebudowa teledysku w tej samej chwili).
   */
  function moments(defs) {
    const src = dane.momenty ?? {};
    const values = {};
    const marks = defs.map((d) => ({ t: Number.isFinite(src[d.key]) ? src[d.key] : d.t, key: d.key, label: d.label, ...(d.scena ? { scena: d.scena } : {}) }));
    const sync = () => marks.forEach((m) => (values[m.key] = m.t));
    sync();
    const applied = { ...values };
    const def = Object.fromEntries(defs.map((d) => [d.key, d.t]));
    const sesja = sessionData(utwor, plik);
    /** czas momentu z początku sesji (gdy go wtedy nie było w pliku – z kodu) */
    const start = (k) => (Number.isFinite(sesja.momenty[k]) ? sesja.momenty[k] : def[k]);
    let timer = 0;
    addTrack({
      id: 'momenty',
      label: '⏱ moments',
      kind: 'moment',
      root: 'momenty',
      lazy: true, // przeciąganie bez przebudowy – dopiero po puszczeniu
      fixed: true,
      marks,
      get: () => Object.fromEntries([...marks].sort((a, b) => a.t - b.t).map((m) => [m.key, m.t])),
      set(d) {
        for (const m of marks) m.t = Number.isFinite(d?.[m.key]) ? d[m.key] : def[m.key];
      },
      reset(m) {
        m.t = start(m.key);
      },
      text: (m) => `${m.label}${m.t !== start(m.key) ? ` (at session start ${start(m.key)})` : ''}`,
      onChange() {
        sync();
        if (Object.keys(values).every((k) => values[k] === applied[k])) return;
        clearTimeout(timer);
        timer = setTimeout(() => ctx.rebuild?.(), 60);
      },
    });
    return values;
  }

  // ---------------------------------------------------------------- edycja (wspólna)
  const snapT = (t, free = false) => r3(opts.snap && !free ? nearestBeat(t) : t);
  const snapshot = () => JSON.stringify(tracks.map((tr) => tr.get()));
  function remember() {
    history.push(snapshot());
    if (history.length > 100) history.shift();
  }
  function restore(json) {
    const all = JSON.parse(json);
    tracks.forEach((tr, i) => tr.set(all[i]));
    selected = null;
    changedAll();
  }
  function undo() {
    const prev = history.pop();
    if (prev) restore(prev);
  }
  function sortTrack(tr) {
    tr.marks.sort((a, b) => a.t - b.t);
  }
  function changed(tr, { reseek = true } = {}) {
    sortTrack(tr);
    tr.onChange?.();
    ui?.renderLane(tr);
    ui?.renderInspector();
    save();
    if (reseek) clock.seek(clock.time);
  }
  function changedAll() {
    for (const tr of tracks) {
      sortTrack(tr);
      tr.onChange?.();
      ui?.renderLane(tr);
    }
    ui?.renderInspector();
    save();
    clock.seek(clock.time);
  }
  function insertAt(tr, value, t = clock.time) {
    remember();
    const m = tr.insert(snapT(t), value);
    selected = m ? { tr, m } : null;
    changed(tr);
  }
  function remove(tr, m) {
    remember();
    if (tr.fixed) tr.reset(m); // stały zestaw (momenty): ✕ = czas z początku sesji
    else {
      tr.marks.splice(tr.marks.indexOf(m), 1);
      if (selected?.m === m) selected = null;
    }
    changed(tr);
  }
  function shiftBeat(tr, m, dir) {
    remember();
    const k = Math.min(BEATS.length - 1, Math.max(0, beatIndex(m.t) + dir));
    m.t = r3(BEATS[k]);
    changed(tr);
    clock.seek(m.t + 0.001);
  }
  function goTo(m) {
    clock.paused = true;
    clock.seek(m.t + 0.001);
  }

  // ---------------------------------------------------------------- zapis
  function fileData() {
    const out = {};
    for (const tr of tracks) {
      if (tr.kind === 'kamera') out.kamera = tr.get();
      else if (tr.root) out[tr.root] = tr.get();
      else (out.stan ??= {})[tr.id] = tr.get();
    }
    return out;
  }
  /** JSON z jednym znacznikiem w linii (czytelne różnice w gicie) */
  function serialize(d) {
    const list = (arr, ind) => (arr.length ? `[\n${arr.map((m) => `${ind}  ${JSON.stringify(m)}`).join(',\n')}\n${ind}]` : '[]');
    const map = (o, ind) => `{\n${Object.entries(o).map(([k, v]) => `${ind}  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n${ind}}`;
    const parts = [];
    const head = (s) => (s.start != null ? `"start": ${JSON.stringify(s.start)}, ` : '');
    if (d.sceny) parts.push(`  "sceny": { ${head(d.sceny)}"znaczniki": ${list(d.sceny.znaczniki, '  ')} }`);
    if (d.momenty) parts.push(`  "momenty": ${map(d.momenty, '  ')}`);
    if (d.kamera) parts.push(`  "kamera": ${list(d.kamera, '  ')}`);
    if (d.stan) {
      const st = Object.entries(d.stan).map(([id, s]) => `    ${JSON.stringify(id)}: { ${head(s)}"znaczniki": ${list(s.znaczniki, '    ')} }`);
      parts.push(`  "stan": {\n${st.join(',\n')}\n  }`);
    }
    return `{\n${parts.join(',\n')}\n}\n`;
  }
  async function post(file, json) {
    const r = await fetch(`/__dane/${utwor}/${file}`, { method: 'POST', body: json, headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) throw new Error(await r.text());
  }
  let saveTimer = 0;
  async function writeNow() {
    saveTimer = 0;
    try {
      await post('os.json', serialize(fileData()));
      ui?.status('saved ✓');
    } catch (e) {
      ui?.status(`save error: ${e.message}`);
    }
  }
  function save() {
    pamiec.set(utwor, { dane: fileData(), history, frozen }); // przetrwa przebudowę teledysku
    if (!AUTOR) return; // strona: widz – nic się nie zapisuje
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 250);
  }
  /** cała oś z danych d (zawartość os.json) – z cofnięciem */
  function applyData(d) {
    remember();
    for (const tr of tracks) tr.set(tr.kind === 'kamera' ? d.kamera ?? [] : (tr.root ? d[tr.root] : d.stan?.[tr.id]) ?? { znaczniki: [] });
    selected = null;
    changedAll();
  }
  function restoreFrozen() {
    if (!frozen) return;
    if (!confirm('Restore the frozen version of the timeline (shots, styles, markers)? You can undo this.')) return;
    applyData(frozen);
  }
  async function restoreSession() {
    if (!confirm('Go back to the timeline from the session start (when npm run dev was launched)? You can undo this.')) return;
    try {
      const r = await fetch(`/__sesja/${utwor}/os.json`);
      if (!r.ok) throw new Error(await r.text());
      applyData(await r.json());
      ui?.status('session start ✓');
    } catch (e) {
      ui?.status(`error: ${e.message}`);
    }
  }
  async function freeze() {
    if (!confirm('Freeze the current timeline? It replaces the previous frozen version (dane/oryginal/os.json).')) return;
    const d = fileData();
    try {
      await post('oryginal/os.json', serialize(d));
      frozen = JSON.parse(JSON.stringify(d));
      pamiec.set(utwor, { dane: fileData(), history, frozen });
      ui?.status('current version frozen ✓');
    } catch (e) {
      ui?.status(`error: ${e.message}`);
    }
  }

  // ---------------------------------------------------------------- widok
  const host = document.getElementById('player');
  const ui = host && duration ? createUI() : null;

  function createUI() {
    const el = document.createElement('div');
    el.id = 'os';
    el.innerHTML = `
      <div class="os-tools">
        <label title="inserting and dragging snap to the nearest beat (drag with Shift – no snapping)"><input type="checkbox" data-o="snap"> snap to beat</label>
        <button data-a="undo" title="undo (Ctrl+Z)">↶ undo</button>
        <button data-a="fit" title="whole song (mouse wheel over the tracks – zoom, Shift + wheel – scroll)">↔ fit all</button>
        <span class="os-zoom"></span>
        <span class="os-choices"></span>
        <span class="os-extra"></span>
        <span class="os-spacer"></span>
        <span class="os-status"></span>
        ${AUTOR ? `<button data-a="session" title="timeline from when npm run dev was launched – reverts everything from this session (can be undone)">↺ session start</button>
        <button data-a="restore" title="bring back the frozen version of the timeline – the backup copy (can be undone)">restore frozen</button>
        <button data-a="freeze" title="save the current timeline as the frozen version – the backup copy (dane/oryginal/os.json)">freeze current</button>` : ''}
      </div>
      <div class="os-inspector"></div>
      <div class="os-lanes"><div class="os-head"></div></div>`;
    host.insertBefore(el, host.firstChild);
    const lanesEl = el.querySelector('.os-lanes');
    const headEl = el.querySelector('.os-head');
    const insEl = el.querySelector('.os-inspector');
    const statusEl = el.querySelector('.os-status');
    const choicesEl = el.querySelector('.os-choices');
    const extraEl = el.querySelector('.os-extra');
    el.querySelector('[data-o=snap]').checked = opts.snap;
    const rb = el.querySelector('[data-a=restore]');
    if (rb) rb.disabled = !frozen;
    const zoomEl = el.querySelector('.os-zoom');
    // widok: okno [v0, v0 + span] s; pct – punkt (poza widokiem wypada za krawędź), pctC – kraniec bloku przycięty do
    // widoku (napis bloku zaczętego przed widokiem zostaje w kadrze)
    let { v0, span } = widoki.get(utwor) ?? { v0: 0, span: duration };
    const pct = (t) => `${((t - v0) / span) * 100}%`;
    const pctC = (t) => pct(Math.max(v0, Math.min(v0 + span, t)));
    const inView = (a, b = a) => b >= v0 && a <= v0 + span;

    // linijki tekstu i beaty
    const textLane = document.createElement('div');
    textLane.className = 'os-lane os-text';
    const beatLane = document.createElement('div');
    beatLane.className = 'os-lane os-beats';
    function renderFixed() {
      textLane.innerHTML = `<span class="os-label">lyrics</span><div class="os-in">${LINES.filter((l) => inView(l.start, l.end))
        .map((l) => `<i style="left:${pctC(l.start)};width:calc(${pctC(l.end)} - ${pctC(l.start)})" title="${esc(fmt(l.start))} · ${esc(l.text)}">${esc(l.text)}</i>`)
        .join('')}</div>`;
      beatLane.innerHTML = `<span class="os-label">beats</span>${BEATS.map((b, i) => (b <= duration && inView(b) ? `<i class="${i % 4 === 0 ? 'bar' : ''}" style="left:${pct(b)}"></i>` : ''))
        .join('')}`;
    }
    function renderAll() {
      renderFixed();
      tracks.forEach((x) => renderLane(x));
      headEl.style.left = pct(clock.time);
      const zoomed = span < duration - 1e-6;
      zoomEl.textContent = zoomed ? `view ${fmt(v0)}–${fmt(v0 + span)}` : '';
      el.querySelector('[data-a=fit]').disabled = !zoomed;
    }
    /** nowy widok (przycięty do piosenki) */
    function setView(a, s) {
      s = Math.min(duration, Math.max(MIN_SPAN, s));
      a = Math.min(duration - s, Math.max(0, a));
      if (Math.abs(a - v0) < 1e-6 && Math.abs(s - span) < 1e-6) return;
      v0 = a;
      span = s;
      widoki.set(utwor, { v0, span });
      renderAll();
    }
    // kółko nad ścieżkami: powiększenie wokół kursora; Shift + kółko (albo przewijanie w bok) – przesuwanie widoku
    lanesEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const r = lanesEl.getBoundingClientRect();
        const horiz = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
        if (horiz) return setView(v0 + (e.shiftKey ? e.deltaY : e.deltaX) * 0.001 * span, span);
        const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const tc = v0 + fx * span;
        const s = Math.min(duration, Math.max(MIN_SPAN, span * Math.exp(e.deltaY * 0.0015)));
        setView(tc - fx * s, s);
      },
      { passive: false },
    );
    // napisy momentów zależą od szerokości w pikselach (też pierwsze pokazanie osi)
    const ro = new ResizeObserver(() => renderAll());
    ro.observe(lanesEl);

    function build() {
      lanesEl.querySelectorAll('.os-lane').forEach((l) => l.remove());
      const rank = (tr) => (tr.root === 'sceny' ? 0 : tr.kind === 'kamera' ? 1 : tr.kind === 'moment' ? 2 : 3);
      for (const tr of [...tracks].sort((p, q) => rank(p) - rank(q))) {
        tr.lane = document.createElement('div');
        tr.lane.className = `os-lane os-${tr.kind}`;
        tr.lane.dataset.id = tr.id;
        lanesEl.insertBefore(tr.lane, headEl);
        renderLane(tr);
      }
      renderFixed();
      lanesEl.insertBefore(textLane, headEl);
      lanesEl.insertBefore(beatLane, headEl);
      // wybór wartości do wstawienia (np. ruch diwy na M) i narzędzia ścieżek (np. obiektyw kamery)
      choicesEl.innerHTML = '';
      extraEl.innerHTML = '';
      for (const tr of tracks) {
        if (tr.choice) {
          const lab = document.createElement('label');
          lab.innerHTML = `${esc(tr.choice.label)} <select>${Object.entries(tr.choice.options)
            .map(([k, l]) => `<option value="${k}">${esc(l)}</option>`)
            .join('')}</select>`;
          const sel = lab.querySelector('select');
          sel.value = tr.choice.value;
          sel.onchange = () => {
            tr.choice.value = sel.value;
            sel.blur();
          };
          choicesEl.appendChild(lab);
        }
        tr.tools?.(extraEl);
      }
    }

    function keyHint(tr) {
      const codes = Object.keys(tr.keys ?? {}).filter((c) => !c.startsWith('Numpad')).map((c) => c.replace(/^(Key|Digit)/, ''));
      return [...new Set(codes)].join(' ');
    }
    function renderLane(tr) {
      const lane = tr.lane;
      if (!lane) return;
      const hint = keyHint(tr);
      // dwa rzędy: nagłówek ścieżki, pod nim bloki / znaczniki (.os-in)
      let html = `<span class="os-label">${esc(tr.label)}${hint ? ` <kbd>${esc(hint)}</kbd>` : ''}</span><div class="os-in">`;
      const ms = tr.marks;
      if (tr.kind === 'stan') {
        const s0 = tr.startLabel();
        if (s0 != null && (!ms.length || ms[0].t > 0))
          if (inView(0, ms[0]?.t ?? duration))
            html += `<b class="os-seg start" style="left:${pctC(0)};width:calc(${pctC(ms[0]?.t ?? duration)} - ${pctC(0)});--c:${tr.startColor()}">${esc(s0)}</b>`;
        ms.forEach((m, i) => {
          const t1 = ms[i + 1]?.t ?? duration;
          if (!inView(m.t, t1)) return;
          const sel = selected?.m === m ? ' sel' : '';
          const edge = tr.edges && m.t >= v0 ? `<u class="os-edge" data-i="${i}" title="drag just the start"></u>` : '';
          html += `<b class="os-seg${sel}" data-i="${i}" style="left:${pctC(m.t)};width:calc(${pctC(t1)} - ${pctC(m.t)});--c:${tr.colorOf(m.wartosc)}" title="${fmt(m.t)} · ${esc(tr.text(m))}">${edge}${esc(tr.text(m))}</b>`;
        });
      } else if (tr.kind === 'moment') {
        // jeden rząd; napis tylko tam, gdzie mieści się do następnego momentu (zaznaczony – zawsze w całości,
        // pełna nazwa też w podpowiedzi); kolor wg gagu / sceny (początek klucza)
        const order = ms.map((m, i) => i).sort((p, q) => ms[p].t - ms[q].t);
        const groups = new Map();
        for (const m of ms) {
          const g = m.key.split('.')[0];
          if (!groups.has(g)) groups.set(g, MOM_COLORS[groups.size % MOM_COLORS.length]);
        }
        const W = lanesEl.clientWidth;
        order.forEach((i, k) => {
          const m = ms[i];
          if (!inView(m.t)) return;
          const sel = selected?.m === m ? ' sel' : '';
          const c = groups.get(m.key.split('.')[0]);
          const tN = Math.min(v0 + span, k + 1 < order.length ? ms[order[k + 1]].t : duration);
          const room = ((tN - m.t) / span) * W - 8;
          if (sel || room >= 34)
            html += `<i class="os-mom-l${sel}" style="left:${pct(m.t)};${sel ? '' : `max-width:${Math.floor(room)}px;`}--c:${c}">${esc(m.label)}</i>`;
          html += `<b class="os-mom${sel}" data-i="${i}" style="left:${pct(m.t)};--c:${c}" title="${fmt(m.t)} · ${esc(tr.text(m))}"></b>`;
        });
      } else if (tr.kind === 'kamera') {
        // ujęcie (w sensie filmowym) = blok od cięcia do cięcia; w środku kadry kamery jako romby, między nimi odcinek
        // z tym, co kamera wtedy robi (przejazd / hamuje), po ostatnim kadrze do cięcia – stoi. Dolny pasek w kolorze
        // sceny, gdy ujęcie należy do innej sceny niż startowa. Klikane i przeciągane są romby (kadry).
        const W = lanesEl.clientWidth;
        const fits = (t0, t1, txt) => ((Math.min(t1, v0 + span) - Math.max(t0, v0)) / span) * W >= txt.length * 6 + 14;
        const seg = (t0, t1, cls, txt) =>
          inView(t0, t1)
            ? `<i class="os-jazda ${cls}" style="left:${pctC(t0)};width:calc(${pctC(t1)} - ${pctC(t0)})">${fits(t0, t1, txt) ? `<span>${esc(txt)}</span>` : ''}</i>`
            : '';
        let a = 0;
        while (a < ms.length) {
          let z = a;
          while (z + 1 < ms.length && !tr.startsShot(ms[z + 1], ms[z])) z++;
          const t1 = ms[z + 1]?.t ?? duration;
          const c = tr.markColor?.(ms[a]);
          if (inView(ms[a].t, t1)) {
            html += `<b class="os-seg os-ujecie${ms[a].t >= v0 ? '' : ' cont'}${c ? ' alt' : ''}" style="left:${pctC(ms[a].t)};width:calc(${pctC(t1)} - ${pctC(ms[a].t)})${c ? `;--s:${c}` : ''}"></b>`;
            for (let k = a; k < z; k++) html += seg(ms[k].t, ms[k + 1].t, ms[k + 1].move ?? 'smooth', tr.segText(ms[k + 1]));
            html += seg(ms[z].t, t1, 'hold', a === z ? tr.holdText(ms[z]) : 'holds');
          }
          for (let k = a; k <= z; k++) {
            const m = ms[k];
            if (!inView(m.t)) continue;
            const sel = selected?.m === m ? ' sel' : '';
            html += `<b class="os-kadr ${k === a ? 'first' : m.move ?? 'smooth'}${sel}" data-i="${k}" style="left:${pct(m.t)}" title="${fmt(m.t)} · ${esc(tr.text?.(m) ?? '')}"></b>`;
          }
          a = z + 1;
        }
      } else {
        ms.forEach((m, i) => {
          const sel = selected?.m === m ? ' sel' : '';
          const c = tr.markColor?.(m);
          html += `<b class="os-key ${m.move ?? ''}${sel}${c ? ' alt' : ''}" data-i="${i}" style="left:${pct(m.t)}${c ? `;--c:${c}` : ''}" title="${fmt(m.t)} · ${esc(tr.text?.(m) ?? '')}"></b>`;
        });
      }
      lane.innerHTML = html + '</div>';
    }

    function renderInspector() {
      if (!selected || !selected.tr.marks.includes(selected.m)) {
        selected = null;
        insEl.innerHTML = `<span class="os-hint">Click a marker to edit it · drag to move it (Shift – no snapping) · track keys insert a marker at the current moment · wheel – zoom, Shift + wheel – scroll</span>`;
        return;
      }
      const { tr, m } = selected;
      const sel = (f) =>
        `<select data-f="${f.key}">${f.empty != null ? `<option value="">${esc(f.empty)}</option>` : ''}${Object.entries(f.options)
          .map(([k, l]) => `<option value="${k}"${String(m[f.key] ?? '') === k ? ' selected' : ''}>${esc(l)}</option>`)
          .join('')}</select>`;
      insEl.innerHTML = `<b>${esc(tr.label)}</b>
        <label title="marker time [s] – type it or use ↑/↓ (0.01 s), with Shift 0.1 s"><input type="number" data-f="t" step="0.01" min="0" value="${m.t.toFixed(3)}"> s</label>
        ${(tr.fields ?? []).map((f) => `<label>${esc(f.label)} ${sel(f)}</label>`).join('')}
        ${(tr.actions ?? []).map((a, i) => `<button data-act="${i}" title="${esc(a.title ?? '')}">${esc(a.label)}</button>`).join('')}
        <button data-a="prev" title="one beat earlier">◀ beat</button>
        <button data-a="next" title="one beat later">beat ▶</button>
        <button data-a="del" title="${tr.fixed ? 'time from the session start – when npm run dev was launched (Delete)' : 'delete (Delete)'}">${tr.fixed ? '↺ session start' : '✕ delete'}</button>`;
    }

    // ---------------------------------------------------------------- myszka na ścieżkach
    const tAtX = (x) => {
      const r = lanesEl.getBoundingClientRect();
      return v0 + (Math.min(r.width, Math.max(0, x - r.left)) / r.width) * span;
    };
    let drag = null; // { tr, m, moved, before }
    lanesEl.addEventListener('pointerdown', (e) => {
      const laneEl = e.target.closest('.os-lane');
      const tr = tracks.find((x) => x.lane === laneEl);
      const mi = e.target.closest('[data-i]')?.dataset.i;
      if (tr && mi != null) {
        const m = tr.marks[+mi];
        selected = { tr, m };
        drag = { tr, m, moved: false, before: snapshot(), x0: e.clientX };
        if (tr.drag) drag.state = tr.drag.begin(m, !!e.target.closest('.os-edge'));
        lanesEl.setPointerCapture(e.pointerId);
        tracks.forEach((x) => renderLane(x));
        renderInspector();
        goTo(m);
        return;
      }
      // puste miejsce: przewiń tam
      selected = null;
      tracks.forEach((x) => renderLane(x));
      renderInspector();
      clock.seek(tAtX(e.clientX));
      drag = { seek: true };
      lanesEl.setPointerCapture(e.pointerId);
    });
    lanesEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (drag.seek) return clock.seek(tAtX(e.clientX));
      if (!drag.moved && Math.abs(e.clientX - drag.x0) < 3) return;
      drag.moved = true;
      const t = snapT(tAtX(e.clientX), e.shiftKey);
      if (drag.state) {
        // własne przeciąganie (blok sceny z ujęciami) – może ruszać kilka ścieżek
        drag.tr.drag.move(drag.state, t);
        for (const x of tracks) {
          sortTrack(x);
          x.onChange?.();
          renderLane(x);
        }
      } else {
        drag.m.t = t;
        sortTrack(drag.tr);
        if (!drag.tr.lazy) drag.tr.onChange?.();
        renderLane(drag.tr);
      }
      clock.seek(drag.m.t + 0.001);
    });
    const endDrag = () => {
      if (drag?.moved) {
        history.push(drag.before);
        if (drag.state) changedAll();
        else changed(drag.tr, { reseek: false });
      }
      drag = null;
    };
    lanesEl.addEventListener('pointerup', endDrag);
    lanesEl.addEventListener('pointercancel', endDrag);

    // ---------------------------------------------------------------- przyciski i pola
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.a === 'undo') undo();
      else if (b.dataset.a === 'fit') setView(0, duration);
      else if (b.dataset.a === 'restore') restoreFrozen();
      else if (b.dataset.a === 'session') restoreSession();
      else if (b.dataset.a === 'freeze') freeze();
      else if (selected) {
        const { tr, m } = selected;
        if (b.dataset.a === 'prev') shiftBeat(tr, m, -1);
        else if (b.dataset.a === 'next') shiftBeat(tr, m, 1);
        else if (b.dataset.a === 'del') remove(tr, m);
        else if (b.dataset.act != null) {
          remember();
          tr.actions[+b.dataset.act].run(m);
          changed(tr);
        }
      }
      b.blur();
    });
    el.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.o) return void (opts[t.dataset.o] = t.checked);
      if (!selected || !t.dataset.f) return;
      const { tr, m } = selected;
      remember();
      if (t.dataset.f === 't') {
        m.t = Math.max(0, r3(+t.value || 0));
        changed(tr, { reseek: false });
        clock.seek(m.t + 0.001);
        return;
      }
      if (t.value === '') delete m[t.dataset.f];
      else m[t.dataset.f] = t.value;
      changed(tr);
      t.blur();
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.dataset?.f !== 't' || !e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      t.value = Math.max(0, +t.value + (e.key === 'ArrowUp' ? 0.1 : -0.1)).toFixed(3);
      t.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // ---------------------------------------------------------------- linia „teraz”
    const head = headEl;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      // widok idzie za czasem: gdy „teraz” wyjdzie poza widok (granie, przewijanie), widok przeskakuje (teraz na 10%)
      if (!drag && (clock.time < v0 || clock.time > v0 + span)) setView(clock.time - 0.1 * span, span);
      head.style.left = pct(clock.time);
    };
    raf = requestAnimationFrame(tick);

    build();
    renderInspector();
    return {
      el,
      build,
      renderLane,
      renderInspector,
      status: (s) => (statusEl.textContent = s),
      dispose() {
        cancelAnimationFrame(raf);
        ro.disconnect();
        el.remove();
      },
    };
  }

  // ---------------------------------------------------------------- klawisze
  const onKey = (e) => {
    if (!visible || e.target.closest?.('input, textarea, select')) return;
    if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      return undo();
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if ((e.code === 'Delete' || e.code === 'Backspace') && selected) {
      e.preventDefault();
      return remove(selected.tr, selected.m);
    }
    for (const tr of tracks) {
      const v = tr.keys?.[e.code];
      if (v == null) continue;
      e.preventDefault();
      e.stopImmediatePropagation();
      return insertAt(tr, typeof v === 'function' ? v() : v);
    }
  };
  window.addEventListener('keydown', onKey, true);

  return {
    addTrack,
    stateTrack,
    moments,
    /** ścieżka o danym id (np. 'momenty') albo undefined */
    track: (id) => tracks.find((tr) => tr.id === id),
    /** dane osi (plik albo – po przebudowie – obecny stan) */
    dane,
    insertAt,
    remember,
    changed,
    snapT,
    get visible() {
      return visible;
    },
    set visible(v) {
      visible = !!v;
      document.body.classList.toggle('os-on', visible);
    },
    dispose() {
      // zapis czekający na opóźnienie idzie od razu (przebudowa po momencie zamyka oś przed upływem 250 ms)
      if (saveTimer) {
        clearTimeout(saveTimer);
        writeNow();
      }
      window.removeEventListener('keydown', onKey, true);
      document.body.classList.remove('os-on');
      ui?.dispose();
    },
  };
}
