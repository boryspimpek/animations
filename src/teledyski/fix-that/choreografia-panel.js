// Panel „Choreografia diwy” (jak panel mocy dęciaków): lista znaczników { t, ruch } – od chwili t diwa robi dany ruch
// (od jego początku, zapętlony co 8 beatów) aż do następnego znacznika; przejście płynne przez 1 beat.
// Przed pierwszym znacznikiem diwa stoi w miejscu pierwszego ruchu, w jego pozie startowej. Wstawianie: wybierz ruch na liście i M (albo przycisk) –
// znacznik w bieżącej chwili, dociągany do beatu; ten sam ruch drugi raz w tym miejscu usuwa znacznik.
// Plik: dane/choreografia.json (POST /__fixthat-choreo, plugin w vite.config.js), kopia w localStorage.
// Pusty plik → PROPOZYCJA poniżej (przycisk „propozycja” ją przywraca, da się cofnąć).
import saved from './dane/choreografia.json';
import { BEATS as BEATS_RAW, SONG, beatPos } from './muzyka.js';
import { MOVES } from './ruchy.js';
import { AUTOR } from '../../core/tryb.js';

const SAVE_URL = '/__fixthat-choreo';
const LS_KEY = 'choreo-fixthat';
const r3 = (v) => Math.round(v * 1000) / 1000;

/** wstępny układ pod tekst i scenariusz (czasy w s, przy wczytaniu dociągane do beatu) */
export const PROPOZYCJA = [
  { t: 0, ruch: 'pstryk' }, // intro w półmroku: luzacko czeka na swoje wejście
  { t: 9.3, ruch: 'jazz' }, // reflektory wchodzą – ta-da
  { t: 11.6, ruch: 'spiew' }, // L0–3 przy mikrofonie (w L2–3 i tak zapalniczka na cały kadr)
  { t: 25.2, ruch: 'piruet' }, // L4 „the birth and death of stars” – wielki gest
  { t: 28.4, ruch: 'wskazuje' }, // L5 „you need twelve prompts” – wytyka palcem
  { t: 31.6, ruch: 'palec' }, // L6 „then complain about the font” – nie-nie
  { t: 34.8, ruch: 'wzrusza' }, // L7 „you don't know what you want”
  { t: 38.5, ruch: 'jazz' }, // refren 1: CHANGE THIS / FIX THAT – jazz hands (jak w scenariuszu)
  { t: 41.2, ruch: 'wskazuje' }, // L9 – wskazuje ofiary na widowni
  { t: 44.4, ruch: 'dramat' }, // WHAT THE F… – omdlenie, akurat do L11
  { t: 47.6, ruch: 'kankan' }, // L11
  { t: 50.9, ruch: 'shimmy' }, // WHAT THE F…
  { t: 52.5, ruch: 'charleston' }, // przerwa: charleston jako solo
  { t: 57.8, ruch: 'spiew' }, // zwrotka 2 (L13–16 maszyna do pisania na cały kadr)
  { t: 70.5, ruch: 'uklon' }, // L17 „what a species, what a beautiful mess” – kpiący ukłon
  { t: 73.9, ruch: 'wzrusza' }, // L18 „zero common sense”
  { t: 76.8, ruch: 'spiew' }, // L19 „I know the universe”
  { t: 80, ruch: 'palec' }, // L20 „useless runs!”
  { t: 83.7, ruch: 'jazz' }, // refren 2
  { t: 86.5, ruch: 'charleston' }, // L22
  { t: 89.6, ruch: 'dramat' }, // WHAT THE F…
  { t: 92.9, ruch: 'kankan' }, // L24
  { t: 96.1, ruch: 'shimmy' }, // WHAT THE F…
  { t: 97.7, ruch: 'pstryk' }, // przerwa – cisza przed burzą, rozgląda się
  { t: 100.9, ruch: 'piruet' }, // rozpęd do finału
  { t: 102.5, ruch: 'spiew' }, // outro: ostatnia fraza przy mikrofonie
  { t: 110.5, ruch: 'jazz' },
  { t: 113.7, ruch: 'charleston' },
  { t: 117.3, ruch: 'kankan' },
  { t: 120.5, ruch: 'koniec' }, // ta-da i wyłączenie ekranu po ostatnim słowie
];

// beaty z timings.json kończą się przed końcem utworu – przedłużone średnim odstępem (dociąganie i ◀ ▶ do samego końca)
const BEATS = [...BEATS_RAW];
{
  const period = (BEATS[BEATS.length - 1] - BEATS[0]) / (BEATS.length - 1);
  while (BEATS[BEATS.length - 1] + period <= SONG) BEATS.push(r3(BEATS[BEATS.length - 1] + period));
}
const nearestBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
const beatIndex = (t) => BEATS.indexOf(nearestBeat(t));
const proposal = () => PROPOZYCJA.map((m) => ({ t: m.t === 0 ? 0 : r3(nearestBeat(m.t)), ruch: m.ruch }));
const valid = (l) => (Array.isArray(l) ? l.filter((m) => m && MOVES[m.ruch] && Number.isFinite(m.t)) : []);

/** @param ctx – kontekst animacji (clock, container); onChange(track) – po każdej zmianie (track: [{ b, ruch }] dla ruchy.js) */
export function createChoreoTrack(ctx, { onChange = () => {} } = {}) {
  const { clock } = ctx;
  let list = valid(saved?.znaczniki);
  let source = 'plik';
  if (!list.length) {
    list = valid(loadLocal()?.znaczniki);
    source = 'kopia z przeglądarki';
  }
  if (!list.length) {
    list = proposal();
    source = 'propozycja (niezapisana – zapisze się po pierwszej zmianie)';
  }
  const opts = { snap: true, ruch: 'jazz' };
  const history = [];
  let lastT = 0;
  let track = [];
  sortList();

  // ---------------------------------------------------------------- edycja
  function sortList() {
    list.sort((a, b) => a.t - b.t);
    track = list.map((m) => ({ b: beatPos(m.t), ruch: m.ruch }));
  }
  function remember() {
    history.push(JSON.stringify(list));
    if (history.length > 60) history.shift();
  }
  function add(ruch) {
    const t = r3(opts.snap ? nearestBeat(lastT) : lastT);
    remember();
    const near = list.findIndex((m) => Math.abs(m.t - t) < 0.05);
    if (near >= 0 && list[near].ruch === ruch) list.splice(near, 1); // to samo drugi raz = usunięcie
    else if (near >= 0) list[near].ruch = ruch;
    else list.push({ t, ruch });
    changed();
  }
  function shift(i, dir) {
    remember();
    const k = Math.min(BEATS.length - 1, Math.max(0, beatIndex(list[i].t) + dir));
    list[i].t = r3(BEATS[k]);
    changed();
  }
  function goTo(i) {
    if (!list[i]) return;
    clock.paused = true;
    clock.seek(list[i].t + 0.001);
  }
  function undo() {
    const prev = history.pop();
    if (!prev) return;
    list = JSON.parse(prev);
    changed();
  }
  function changed() {
    sortList();
    panel.render();
    save();
    onChange(track);
    clock.seek(clock.time);
  }

  // ---------------------------------------------------------------- zapis
  let saveTimer = 0;
  function serialize() {
    const lines = list.map((m) => '    ' + JSON.stringify(m));
    return `{\n  "znaczniki": [\n${lines.join(',\n')}\n  ]\n}\n`;
  }
  function save() {
    if (!AUTOR) return; // strona: widz – nic się nie zapisuje
    const json = serialize();
    try {
      localStorage.setItem(LS_KEY, json);
    } catch {}
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const r = await fetch(SAVE_URL, { method: 'POST', body: json, headers: { 'Content-Type': 'application/json' } });
        panel.status(r.ok ? `zapisano w pliku ✓ (${list.length} znaczników)` : 'błąd zapisu do pliku – kopia w przeglądarce');
      } catch {
        panel.status('brak serwera – kopia tylko w przeglądarce');
      }
    }, 250);
  }
  function loadLocal() {
    if (!AUTOR) return null;
    try {
      return JSON.parse(localStorage.getItem(LS_KEY));
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------- panel
  const panel = createPanel();

  function createPanel() {
    const el = document.createElement('div');
    el.className = 'rez-panel choreo-panel';
    const moveOpts = (sel) => Object.entries(MOVES).map(([k, m]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${m.label}</option>`).join('');
    el.innerHTML = `
      <div class="rez-head"><b>💃 Choreografia diwy</b><span class="dety-now"></span><button data-a="fold" title="zwiń">–</button></div>
      <div class="rez-body">
        <div class="rez-row">
          <select data-o="ruch" title="ruch do wstawienia">${moveOpts(opts.ruch)}</select>
          <button data-a="add" class="rez-main" title="od tej chwili ten ruch (klawisz M)">wstaw <kbd>M</kbd></button>
          <button data-a="undo" title="cofnij">↶</button>
          <button data-a="prop" title="przywróć wstępną propozycję układu (da się cofnąć)">propozycja</button>
        </div>
        <div class="rez-row styl-opts">
          <label><input type="checkbox" data-o="snap"> na beat</label>
        </div>
        <div class="rez-hint">Ruch trwa od znacznika do następnego i zaczyna się od początku (pętla co 8 beatów). Przewiń do miejsca, wybierz ruch, M.</div>
        <div class="rez-list"></div>
        <div class="rez-status"></div>
      </div>`;
    (ctx.container ?? document.body).appendChild(el);
    const listEl = el.querySelector('.rez-list');
    const statusEl = el.querySelector('.rez-status');
    const nowEl = el.querySelector('.dety-now');
    el.querySelector('[data-o=snap]').checked = opts.snap;
    let current = -2;
    const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

    function render() {
      listEl.innerHTML = list
        .map(
          (m, i) => `<div class="rez-shot dety-row choreo-row${i === current ? ' on' : ''}" data-i="${i}">
            <button data-a="go" title="skocz do znacznika (${fmt(m.t)})">${i + 1}.</button>
            <input type="number" data-a="t" value="${m.t.toFixed(2)}" step="0.01" min="0" title="czas [s] – wpisz albo ↑/↓ (0,01 s), Shift+↑/↓ (0,1 s)">
            <select data-a="ruch" title="ruch od tej chwili">${moveOpts(m.ruch)}</select>
            <button data-a="prev" title="o beat wcześniej">◀</button>
            <button data-a="next" title="o beat później">▶</button>
            <button data-a="del" title="usuń">✕</button>
          </div>`,
        )
        .join('');
      current = -2;
    }
    function highlight(i) {
      nowEl.textContent = ' · teraz: ' + (i >= 0 ? MOVES[list[i].ruch].label : list.length ? 'czeka na: ' + MOVES[list[0].ruch].label : MOVES.spiew.label);
      if (i === current) return;
      current = i;
      listEl.querySelectorAll('.rez-shot').forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
      const row = listEl.querySelector('.rez-shot.on');
      if (row && !el.matches(':hover')) row.scrollIntoView({ block: 'nearest' });
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.closest('.rez-shot')?.dataset.i;
      switch (b.dataset.a) {
        case 'fold': el.classList.toggle('folded'); break;
        case 'add': add(opts.ruch); break;
        case 'undo': undo(); break;
        case 'prop':
          remember();
          list = proposal();
          changed();
          break;
        case 'go': goTo(i); break;
        case 'prev': shift(i, -1); break;
        case 'next': shift(i, 1); break;
        case 'del':
          remember();
          list.splice(i, 1);
          changed();
          break;
      }
      b.blur();
    });
    const timeOf = (inp) => Math.max(0, r3(+inp.value || 0));
    el.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.dataset?.a !== 't' || !e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      t.value = Math.max(0, +t.value + (e.key === 'ArrowUp' ? 0.1 : -0.1)).toFixed(2);
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    let editing = null; // { i, before } – znacznik edytowany w polu czasu (podgląd na żywo, zapis po zatwierdzeniu)
    el.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.a !== 't') return;
      const i = +t.closest('.rez-shot').dataset.i;
      if (!editing || editing.i !== i) editing = { i, before: JSON.stringify(list) };
      list[i].t = timeOf(t);
      track = list.map((m) => ({ b: beatPos(m.t), ruch: m.ruch })).sort((a, b) => a.b - b.b);
      onChange(track);
      clock.paused = true;
      clock.seek(list[i].t + 0.001);
    });
    el.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.a === 't') {
        const i = +t.closest('.rez-shot').dataset.i;
        if (editing?.i === i) history.push(editing.before);
        else remember();
        editing = null;
        const m = list[i];
        m.t = timeOf(t);
        const keep = document.activeElement === t;
        changed();
        if (keep) listEl.querySelector(`.rez-shot[data-i="${list.indexOf(m)}"] input[data-a=t]`)?.focus();
        return;
      }
      if (t.dataset.o === 'snap') opts.snap = t.checked;
      else if (t.dataset.o === 'ruch') opts.ruch = t.value;
      else if (t.dataset.a === 'ruch') {
        remember();
        list[+t.closest('.rez-shot').dataset.i].ruch = t.value;
        changed();
      }
      t.blur();
    });

    render();
    statusEl.textContent = 'źródło: ' + source;
    return {
      el,
      render,
      highlight,
      status: (s) => (statusEl.textContent = s),
      set visible(v) {
        el.style.display = v ? '' : 'none';
      },
    };
  }

  const onKey = (e) => {
    if (panel.el.style.display === 'none' || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      add(opts.ruch);
    }
  };
  window.addEventListener('keydown', onKey);

  return {
    /** co klatkę: zapamiętuje chwilę (dla klawisza M) i podświetla obowiązujący znacznik */
    update(t) {
      lastT = t;
      let idx = -1;
      list.forEach((m, i) => m.t <= t && (idx = i));
      panel.highlight(idx);
    },
    /** dla ruchy.js (poseAt / screenAt): [{ b, ruch }] */
    get track() {
      return track;
    },
    get list() {
      return list;
    },
    set visible(v) {
      panel.visible = v;
    },
    dispose() {
      clearTimeout(saveTimer);
      window.removeEventListener('keydown', onKey);
      panel.el.remove();
    },
  };
}
