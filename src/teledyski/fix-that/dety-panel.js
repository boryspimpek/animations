// Panel „Dęciaki – moc” (jak przejścia stylu w Pure Absurdity): lista znaczników { t, moc } – od chwili t sekcja dęta
// gra z mocą normal / mocno / bardzo (do następnego znacznika; przed pierwszym normal). Klawisze 1 / 2 / 3 wstawiają
// znacznik w bieżącej chwili (też w trakcie odtwarzania, opcjonalnie dociągany do beatu); drugie naciśnięcie tej samej
// mocy w tym samym miejscu usuwa znacznik. Plik: dane/dety-moc.json (POST /__fixthat-dety, plugin w vite.config.js),
// kopia w localStorage. Każda zmiana od razu trafia do sekcji (onChange → dety.setMarks).
import saved from './dane/dety-moc.json';
import { BEATS as BEATS_RAW, SONG } from './muzyka.js';
import { AUTOR } from '../../core/tryb.js';

const SAVE_URL = '/__fixthat-dety';
const LS_KEY = 'dety-moc-fixthat';
export const MOC = { normal: 'normal', mocno: 'mocno', bardzo: 'bardzo mocno' };
const KEYS = { Digit1: 'normal', Digit2: 'mocno', Digit3: 'bardzo', Numpad1: 'normal', Numpad2: 'mocno', Numpad3: 'bardzo' };
const r3 = (v) => Math.round(v * 1000) / 1000;
// beaty z timings.json kończą się przed końcem utworu – przedłużone średnim odstępem (dociąganie i ◀ ▶ do samego końca)
const BEATS = [...BEATS_RAW];
{
  const period = (BEATS[BEATS.length - 1] - BEATS[0]) / (BEATS.length - 1);
  while (BEATS[BEATS.length - 1] + period <= SONG) BEATS.push(r3(BEATS[BEATS.length - 1] + period));
}
const nearestBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
const beatIndex = (t) => BEATS.indexOf(nearestBeat(t));

/** @param ctx – kontekst animacji (clock, container); onChange(list) – po każdej zmianie listy */
export function createBrassTrack(ctx, { onChange = () => {} } = {}) {
  const { clock } = ctx;
  const src = saved?.znaczniki ? saved : loadLocal() ?? {};
  let list = (src.znaczniki ?? []).filter((m) => m.moc in MOC);
  const opts = { snap: true };
  const history = [];
  let lastT = 0;
  sortList();

  // ---------------------------------------------------------------- edycja
  function sortList() {
    list.sort((a, b) => a.t - b.t);
  }
  function remember() {
    history.push(JSON.stringify(list));
    if (history.length > 60) history.shift();
  }
  function add(moc) {
    const t = r3(opts.snap ? nearestBeat(lastT) : lastT);
    remember();
    const near = list.findIndex((m) => Math.abs(m.t - t) < 0.05);
    if (near >= 0 && list[near].moc === moc) list.splice(near, 1); // to samo drugi raz = usunięcie
    else if (near >= 0) list[near].moc = moc;
    else list.push({ t, moc });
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
    onChange(list);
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
    el.className = 'rez-panel dety-panel';
    el.innerHTML = `
      <div class="rez-head"><b>🎺 Dęciaki – moc</b><span class="dety-now"></span><button data-a="fold" title="zwiń">–</button></div>
      <div class="rez-body">
        <div class="rez-row">
          <button data-a="add" data-moc="normal" title="od tej chwili normal (klawisz 1)">normal <kbd>1</kbd></button>
          <button data-a="add" data-moc="mocno" class="rez-main" title="od tej chwili mocno (klawisz 2)">mocno <kbd>2</kbd></button>
          <button data-a="add" data-moc="bardzo" class="rez-main dety-max" title="od tej chwili bardzo mocno (klawisz 3)">bardzo mocno <kbd>3</kbd></button>
          <button data-a="undo" title="cofnij">↶</button>
        </div>
        <div class="rez-row styl-opts">
          <label><input type="checkbox" data-o="snap"> na beat</label>
        </div>
        <div class="rez-hint">Graj z muzyką i wciskaj 1 / 2 / 3, gdy zmienia się moc dęciaków – obowiązuje do następnego znacznika.</div>
        <div class="rez-list"></div>
        <div class="rez-status"></div>
      </div>`;
    (ctx.container ?? document.body).appendChild(el);
    const listEl = el.querySelector('.rez-list');
    const statusEl = el.querySelector('.rez-status');
    const nowEl = el.querySelector('.dety-now');
    el.querySelectorAll('[data-o]').forEach((c) => (c.checked = opts[c.dataset.o]));
    let current = -2;

    const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
    const mocOpts = (sel) => Object.entries(MOC).map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${l}</option>`).join('');

    function render() {
      listEl.innerHTML = list
        .map(
          (m, i) => `<div class="rez-shot dety-row moc-${m.moc}${i === current ? ' on' : ''}" data-i="${i}">
            <button data-a="go" title="skocz do znacznika (${fmt(m.t)})">${i + 1}.</button>
            <input type="number" data-a="t" value="${m.t.toFixed(2)}" step="0.01" min="0" title="czas [s] – wpisz albo ↑/↓ (0,01 s), Shift+↑/↓ (0,1 s)">
            <select data-a="moc" title="moc od tej chwili">${mocOpts(m.moc)}</select>
            <button data-a="prev" title="o beat wcześniej">◀</button>
            <button data-a="next" title="o beat później">▶</button>
            <button data-a="del" title="usuń">✕</button>
          </div>`,
        )
        .join('');
      current = -2;
    }
    function highlight(i) {
      nowEl.textContent = ' · teraz: ' + MOC[i >= 0 ? list[i].moc : 'normal'];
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
        case 'add': add(b.dataset.moc); break;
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
      onChange(list);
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
      if (t.dataset.o) opts[t.dataset.o] = t.checked;
      else if (t.dataset.a === 'moc') {
        remember();
        list[+t.closest('.rez-shot').dataset.i].moc = t.value;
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

  const onKey = (e) => {
    if (panel.el.style.display === 'none' || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    const moc = KEYS[e.code];
    if (moc) {
      e.preventDefault();
      add(moc);
    }
  };
  window.addEventListener('keydown', onKey);

  return {
    /** co klatkę: zapamiętuje chwilę (dla klawiszy) i podświetla obowiązujący znacznik */
    update(t) {
      lastT = t;
      let idx = -1;
      list.forEach((m, i) => m.t <= t && (idx = i));
      panel.highlight(idx);
    },
    get list() {
      return list;
    },
    get visible() {
      return panel.el.style.display !== 'none';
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
