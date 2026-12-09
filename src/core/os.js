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
// Zamrożona wersja (dane/oryginal/os.json): „przywróć zamrożoną” (z cofnięciem), „zamroź obecną” (tylko autor).
import { AUTOR } from './tryb.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NEAR = 0.05; // s – znacznik „w tym samym miejscu”
// stan osi na czas przebudowy teledysku (ta sama strona): dane, historia cofania, zamrożona wersja – klucz: utwór
const pamiec = new Map();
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
    let timer = 0;
    addTrack({
      id: 'momenty',
      label: '⏱ momenty',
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
        m.t = def[m.key];
      },
      text: (m) => `${m.label}${m.t !== def[m.key] ? ` (w kodzie ${def[m.key]})` : ''}`,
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
    if (tr.fixed) tr.reset(m); // stały zestaw (momenty): ✕ = wartość domyślna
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
      ui?.status('zapisano ✓');
    } catch (e) {
      ui?.status(`błąd zapisu: ${e.message}`);
    }
  }
  function save() {
    pamiec.set(utwor, { dane: fileData(), history, frozen }); // przetrwa przebudowę teledysku
    if (!AUTOR) return; // strona: widz – nic się nie zapisuje
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 250);
  }
  function restoreFrozen() {
    if (!frozen) return;
    if (!confirm('Przywrócić zamrożoną wersję osi (ujęcia, style, znaczniki)? Można cofnąć.')) return;
    remember();
    for (const tr of tracks) tr.set(tr.kind === 'kamera' ? frozen.kamera ?? [] : (tr.root ? frozen[tr.root] : frozen.stan?.[tr.id]) ?? { znaczniki: [] });
    selected = null;
    changedAll();
  }
  async function freeze() {
    if (!confirm('Zamrozić obecną wersję osi? Nadpisze poprzednią zamrożoną (dane/oryginal/os.json).')) return;
    const d = fileData();
    try {
      await post('oryginal/os.json', serialize(d));
      frozen = JSON.parse(JSON.stringify(d));
      pamiec.set(utwor, { dane: fileData(), history, frozen });
      ui?.status('zamrożono obecną wersję ✓');
    } catch (e) {
      ui?.status(`błąd: ${e.message}`);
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
        <label title="wstawianie i przeciąganie dociąga do najbliższego beatu (przeciąganie z Shiftem – bez dociągania)"><input type="checkbox" data-o="snap"> na beat</label>
        <button data-a="undo" title="cofnij (Ctrl+Z)">↶ cofnij</button>
        <span class="os-choices"></span>
        <span class="os-extra"></span>
        <span class="os-spacer"></span>
        <span class="os-status"></span>
        <button data-a="restore" title="wstaw zamrożoną wersję osi (można cofnąć)">przywróć zamrożoną</button>
        ${AUTOR ? '<button data-a="freeze" title="zapisz obecną oś jako zamrożoną wersję (dane/oryginal/os.json)">zamroź obecną</button>' : ''}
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
    el.querySelector('[data-a=restore]').disabled = !frozen;
    const pct = (t) => `${(Math.max(0, Math.min(duration, t)) / duration) * 100}%`;

    // linijki tekstu i beaty (stałe)
    const textLane = document.createElement('div');
    textLane.className = 'os-lane os-text';
    textLane.innerHTML = `<span class="os-label">tekst</span>${LINES.map(
      (l) => `<i style="left:${pct(l.start)};width:calc(${pct(l.end)} - ${pct(l.start)})" title="${esc(fmt(l.start))} · ${esc(l.text)}">${esc(l.text)}</i>`,
    ).join('')}`;
    const beatLane = document.createElement('div');
    beatLane.className = 'os-lane os-beats';
    beatLane.innerHTML = `<span class="os-label">beaty</span>${BEATS.filter((b) => b <= duration)
      .map((b, i) => `<i class="${i % 4 === 0 ? 'bar' : ''}" style="left:${pct(b)}"></i>`)
      .join('')}`;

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
      let html = `<span class="os-label">${esc(tr.label)}${hint ? ` <kbd>${esc(hint)}</kbd>` : ''}</span>`;
      const ms = tr.marks;
      if (tr.kind === 'stan') {
        const s0 = tr.startLabel();
        if (s0 != null && (!ms.length || ms[0].t > 0))
          html += `<b class="os-seg start" style="left:0;width:${pct(ms[0]?.t ?? duration)};--c:${tr.startColor()}">${esc(s0)}</b>`;
        ms.forEach((m, i) => {
          const t1 = ms[i + 1]?.t ?? duration;
          const sel = selected?.m === m ? ' sel' : '';
          const edge = tr.edges ? `<u class="os-edge" data-i="${i}" title="przeciągnij sam początek"></u>` : '';
          html += `<b class="os-seg${sel}" data-i="${i}" style="left:${pct(m.t)};width:calc(${pct(t1)} - ${pct(m.t)});--c:${tr.colorOf(m.wartosc)}" title="${fmt(m.t)} · ${esc(tr.text(m))}">${edge}${esc(tr.text(m))}</b>`;
        });
      } else if (tr.kind === 'moment') {
        // dwa rzędy na zmianę; opis kończy się przed następnym momentem w swoim rzędzie (pełna nazwa w podpowiedzi)
        const order = ms.map((m, i) => i).sort((p, q) => ms[p].t - ms[q].t);
        order.forEach((i, k) => {
          const m = ms[i];
          const sel = selected?.m === m ? ' sel' : '';
          const row = k % 2;
          const t2 = k + 2 < order.length ? ms[order[k + 2]].t : duration;
          const tip = `${fmt(m.t)} · ${esc(tr.text(m))}`;
          html += `<i class="os-mom-l r${row}" style="left:${pct(m.t)};width:calc(${pct(t2)} - ${pct(m.t)} - 4px)">${esc(m.label)}</i>`;
          html += `<b class="os-mom r${row}${sel}" data-i="${i}" style="left:${pct(m.t)}" title="${tip}"></b>`;
        });
      } else {
        ms.forEach((m, i) => {
          const sel = selected?.m === m ? ' sel' : '';
          const c = tr.markColor?.(m);
          html += `<b class="os-key ${m.move ?? ''}${sel}${c ? ' alt' : ''}" data-i="${i}" style="left:${pct(m.t)}${c ? `;--c:${c}` : ''}" title="${fmt(m.t)} · ${esc(tr.text?.(m) ?? '')}"></b>`;
        });
      }
      lane.innerHTML = html;
    }

    function renderInspector() {
      if (!selected || !selected.tr.marks.includes(selected.m)) {
        selected = null;
        insEl.innerHTML = `<span class="os-hint">Kliknij znacznik, żeby go edytować · przeciągnij, żeby przesunąć (Shift – bez dociągania) · klawisze ścieżek wstawiają znacznik w bieżącej chwili</span>`;
        return;
      }
      const { tr, m } = selected;
      const sel = (f) =>
        `<select data-f="${f.key}">${f.empty != null ? `<option value="">${esc(f.empty)}</option>` : ''}${Object.entries(f.options)
          .map(([k, l]) => `<option value="${k}"${String(m[f.key] ?? '') === k ? ' selected' : ''}>${esc(l)}</option>`)
          .join('')}</select>`;
      insEl.innerHTML = `<b>${esc(tr.label)}</b>
        <label title="czas znacznika [s] – wpisz albo ↑/↓ (0,01 s), z Shiftem 0,1 s"><input type="number" data-f="t" step="0.01" min="0" value="${m.t.toFixed(3)}"> s</label>
        ${(tr.fields ?? []).map((f) => `<label>${esc(f.label)} ${sel(f)}</label>`).join('')}
        ${(tr.actions ?? []).map((a, i) => `<button data-act="${i}" title="${esc(a.title ?? '')}">${esc(a.label)}</button>`).join('')}
        <button data-a="prev" title="o beat wcześniej">◀ beat</button>
        <button data-a="next" title="o beat później">beat ▶</button>
        <button data-a="del" title="${tr.fixed ? 'wartość z kodu (Delete)' : 'usuń (Delete)'}">${tr.fixed ? '↺ domyślny' : '✕ usuń'}</button>`;
    }

    // ---------------------------------------------------------------- myszka na ścieżkach
    const tAtX = (x) => {
      const r = lanesEl.getBoundingClientRect();
      return (Math.min(r.width, Math.max(0, x - r.left)) / r.width) * duration;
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
      else if (b.dataset.a === 'restore') restoreFrozen();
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
