// Przejścia stylu w teledysku (absurd: świat zmienia styl, np. rysunek techniczny ↔ komiks).
// Lista { t, styl } – od chwili t obowiązuje styl; przed pierwszym przejściem styl startowy. Styl wynika z czasu,
// więc przewijanie, pauza i zrzuty pokazują właściwy styl.
// Panel jak reżyser kamery: T – przejście w bieżącej chwili (też w trakcie odtwarzania), dociąganie do beatu,
// ◀ ▶ – przesunięcie o beat. Plik: dane/style.json (POST /__style, plugin w vite.config.js).
// Efekt przejścia (fx): cut – cięcie, flicker – mrugnięcie jak zepsuty neon, page – przewrócenie strony
// (przejscie-fx.js). Efekt zaczyna się w chwili t i trwa FX_DUR[fx] (albo dur z pliku).
import saved from './dane/style.json';
import { BEATS } from './muzyka.js';
import { STYLES } from './styl.js';
import { AUTOR } from '../../core/tryb.js';

const SAVE_URL = '/__style';
const LS_KEY = 'style-teledysk';
const PAIR = ['blueprint', 'komiks']; // T przełącza między tymi dwoma
const r3 = (v) => Math.round(v * 1000) / 1000;
export const FX = { cut: 'cięcie', flicker: 'mrugnięcie', page: 'strona' };
const FX_DUR = { cut: 0, flicker: 0.3, page: 0.6 };
const nearestBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
const beatIndex = (t) => BEATS.indexOf(nearestBeat(t));

/**
 * @param ctx – kontekst animacji (clock, container)
 * @param defaultStyle – styl startowy, gdy plik jest pusty
 */
export function createStyleTrack(ctx, { defaultStyle = 'blueprint' } = {}) {
  const { clock } = ctx;
  const local = loadLocal();
  const src = saved?.switches ? saved : local ?? {};
  let start = STYLES[src.start] ? src.start : defaultStyle;
  let list = (src.switches ?? []).filter((s) => STYLES[s.styl]);
  const opts = { follow: true, snap: true, fx: 'cut' };
  const history = [];
  let lastSt = 0;
  sortList();

  /**
   * Stan w chwili st: { styl, prev, fx, p } – p (0…1) tylko w trakcie efektu przejścia, prev = styl sprzed przejścia.
   * null, gdy lista wyłączona – wtedy decyduje ręczny wybór w GUI.
   */
  function stateAt(st) {
    lastSt = st;
    if (!opts.follow) return null;
    let s = start;
    let prev = start;
    let idx = -1;
    list.forEach((sw, i) => {
      if (sw.t <= st) {
        prev = s;
        s = sw.styl;
        idx = i;
      }
    });
    panel.highlight(idx);
    const sw = list[idx];
    const fx = sw?.fx ?? 'cut';
    const dur = sw ? (sw.dur ?? FX_DUR[fx] ?? 0) : 0;
    const p = sw && dur > 0 && st < sw.t + dur ? (st - sw.t) / dur : null;
    return { styl: s, prev, fx, p };
  }

  // ---------------------------------------------------------------- edycja
  function sortList() {
    list.sort((a, b) => a.t - b.t);
  }
  function remember() {
    history.push(JSON.stringify({ start, list }));
    if (history.length > 60) history.shift();
  }
  function prevStyle(t) {
    let s = start;
    for (const sw of list) if (sw.t < t) s = sw.styl;
    return s;
  }
  /** przejście w bieżącej chwili: na styl "drugi z pary" względem tego, który właśnie obowiązuje */
  function add() {
    const t = r3(opts.snap ? nearestBeat(lastSt) : lastSt);
    remember();
    const near = list.findIndex((s) => Math.abs(s.t - t) < 0.05);
    const before = prevStyle(t);
    const styl = before === PAIR[0] ? PAIR[1] : PAIR[0];
    if (near >= 0) list.splice(near, 1); // drugie T w tym samym miejscu = usunięcie przejścia
    else list.push(opts.fx === 'cut' ? { t, styl } : { t, styl, fx: opts.fx });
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
    ({ start, list } = JSON.parse(prev));
    changed();
  }
  function changed() {
    sortList();
    panel.render();
    save();
    clock.seek(clock.time);
  }

  // ---------------------------------------------------------------- zapis
  let saveTimer = 0;
  function serialize() {
    const lines = list.map((s) => '    ' + JSON.stringify(s));
    return `{\n  "start": ${JSON.stringify(start)},\n  "switches": [\n${lines.join(',\n')}\n  ]\n}\n`;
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
        panel.status(r.ok ? `zapisano w pliku ✓ (${list.length} przejść)` : 'błąd zapisu do pliku – kopia w przeglądarce');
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
    el.className = 'rez-panel styl-panel';
    el.innerHTML = `
      <div class="rez-head"><b>🎨 Przejścia stylu</b><button data-a="fold" title="zwiń">–</button></div>
      <div class="rez-body">
        <div class="rez-row">
          <button data-a="add" class="rez-main" title="przejście w bieżącej chwili (klawisz T, też w trakcie odtwarzania)">＋ przejście <kbd>T</kbd></button>
          <button data-a="undo" title="cofnij">↶ cofnij</button>
        </div>
        <div class="rez-row styl-opts">
          <label><input type="checkbox" data-o="follow"> styl wg listy</label>
          <label><input type="checkbox" data-o="snap"> na beat</label>
          <label>start <select data-a="start"></select></label>
          <label title="efekt dla nowych przejść (klawisz T)">efekt <select data-o="fx"></select></label>
        </div>
        <div class="rez-hint">Graj z muzyką i wciskaj T w momentach zmiany (drugie T w tym samym miejscu usuwa).</div>
        <div class="rez-list"></div>
        <div class="rez-status"></div>
      </div>`;
    (ctx.container ?? document.body).appendChild(el);
    const list_ = el.querySelector('.rez-list');
    const startSel = el.querySelector('[data-a=start]');
    const statusEl = el.querySelector('.rez-status');
    el.querySelectorAll('[data-o]').forEach((c) => (c.checked = opts[c.dataset.o]));
    let current = -2;

    const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
    const styleOpts = (sel) =>
      Object.entries(STYLES)
        .map(([k, s]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${s.label}</option>`)
        .join('');

    const fxOpts = (sel) => Object.entries(FX).map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${l}</option>`).join('');
    el.querySelector('[data-o=fx]').innerHTML = fxOpts(opts.fx);
    function render() {
      startSel.innerHTML = styleOpts(start);
      list_.innerHTML = list
        .map(
          (s, i) => `<div class="rez-shot styl-row${i === current ? ' on' : ''}" data-i="${i}">
            <button data-a="go" title="skocz do przejścia (${fmt(s.t)})">${i + 1}.</button>
            <input type="number" data-a="t" value="${s.t.toFixed(2)}" step="0.01" min="0" title="czas [s] – wpisz albo ↑/↓ (0,01 s), Shift+↑/↓ (0,1 s)">
            <select data-a="styl" title="styl od tej chwili">${styleOpts(s.styl)}</select>
            <select data-a="fx" title="efekt przejścia">${fxOpts(s.fx ?? 'cut')}</select>
            <button data-a="prev" title="o beat wcześniej">◀</button>
            <button data-a="next" title="o beat później">▶</button>
            <button data-a="del" title="usuń">✕</button>
          </div>`,
        )
        .join('');
      current = -2;
    }
    function highlight(i) {
      if (i === current) return;
      current = i;
      list_.querySelectorAll('.rez-shot').forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
      const row = list_.querySelector('.rez-shot.on');
      if (row && !el.matches(':hover')) row.scrollIntoView({ block: 'nearest' });
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.closest('.rez-shot')?.dataset.i;
      switch (b.dataset.a) {
        case 'fold': el.classList.toggle('folded'); break;
        case 'add': add(); break;
        case 'undo': undo(); break;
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
    // czas przejścia: podczas strzałek/wpisywania tylko podgląd (bez przebudowy listy), po zatwierdzeniu – zapis
    const timeOf = (inp) => Math.max(0, r3(+inp.value || 0));
    el.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.dataset?.a !== 't' || !e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      t.value = Math.max(0, +t.value + (e.key === 'ArrowUp' ? 0.1 : -0.1)).toFixed(2);
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    let editing = null; // { i, before } – przejście edytowane w polu czasu
    el.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.a !== 't') return;
      const i = +t.closest('.rez-shot').dataset.i;
      if (!editing || editing.i !== i) editing = { i, before: JSON.stringify({ start, list }) };
      list[i].t = timeOf(t);
      clock.paused = true;
      clock.seek(list[i].t + 0.001); // kadr tuż po przejściu
    });
    el.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.a === 't') {
        const i = +t.closest('.rez-shot').dataset.i;
        if (editing?.i === i) history.push(editing.before);
        else remember();
        editing = null;
        const sw = list[i];
        sw.t = timeOf(t);
        const keep = document.activeElement === t;
        changed();
        // po przebudowie listy kursor zostaje w polu tego samego przejścia (dalsze ↑/↓ działają)
        if (keep) list_.querySelector(`.rez-shot[data-i="${list.indexOf(sw)}"] input[data-a=t]`)?.focus();
        return;
      }
      if (t.dataset.o === 'fx') opts.fx = t.value;
      else if (t.dataset.o) {
        opts[t.dataset.o] = t.checked;
        clock.seek(clock.time);
      } else if (t.dataset.a === 'start') {
        remember();
        start = t.value;
        changed();
      } else if (t.dataset.a === 'fx') {
        remember();
        const sw = list[+t.closest('.rez-shot').dataset.i];
        if (t.value === 'cut') delete sw.fx;
        else sw.fx = t.value;
        changed();
      } else if (t.dataset.a === 'styl') {
        remember();
        list[+t.closest('.rez-shot').dataset.i].styl = t.value;
        changed();
      }
      t.blur();
    });

    render();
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

  return {
    stateAt,
    add,
    get visible() {
      return panel.el.style.display !== 'none';
    },
    set visible(v) {
      panel.visible = v;
    },
    dispose() {
      clearTimeout(saveTimer);
      panel.el.remove();
    },
  };
}
