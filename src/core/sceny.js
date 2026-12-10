// Sceny teledysku: teledysk = ciąg scen na osi czasu. Scena to świat zbudowany w kodzie (klub, miasto, zapalniczka,
// maszyna…), a blok na ścieżce „sceny” (src/core/os.js, sekcja "sceny" w dane/os.json) mówi, kiedy ją widać:
// znacznik { t, wartosc: id sceny, wejscie? } – od t do następnego znacznika (przed pierwszym – scena startowa).
// Ten sam świat może mieć kilka bloków.
//
// Kamera: reżyser (src/core/rezyser.js) liczy ujęcia tylko tej sceny, którą właśnie widać (ujęcie ma pole `scena`,
// bez pola = scena startowa), i ustawia kamerę teledysku; scena z własną kamerą przejmuje ją w view(pos, look, fov, t)
// (może dodać swój drobny ruch, np. podskok kadru albo jazdę za wózkiem maszyny).
// Przeciągnięcie bloku przesuwa jego ujęcia i momenty (uchwyt na lewej krawędzi bloku – sam początek, bez nich).
// Wejście w blok (wejscie): cięcie (domyślnie) albo mrugnięcie (src/core/przejscia.js).
// Sceny budują się chwilę przed swoim blokiem i są zwalniane po nim (stala: true – zbudowana od razu, na stałe).
// „🔁 zapętl scenę” na pasku osi – odtwarzanie w kółko bieżącego bloku (do strojenia).

import { FX, FX_DUR, flickerOn } from './przejscia.js';

const PRE = 1.5; // s – budowa przed blokiem (bez szarpnięcia przy wejściu)
const POST = 0.5; // s – zwolnienie po bloku (mrugnięcie na wejściu następnego jeszcze ją pokazuje)
const COLORS = ['#7a5a2a', '#3f7a8a', '#8a4a6a', '#4a7a4a', '#6a5a9a', '#8a6a3a'];

/**
 * Definicja sceny: { id, label, stala?, build() → { update(t, blok)?, render(), resize(size)?, view(pos, look, fov, t)?,
 *   dispose()? } } – blok = { id, od, do }.
 */
export const defineScene = (def) => def;

/**
 * Momenty sceny do osi czasu (timeline.moments): obj = { nazwa: { t, label } } → [{ key: 'scena.nazwa', label, t, scena }].
 * scena = null – moment bez przypisania do sceny (nie jedzie z blokiem).
 */
/** obecne wartości momentów modułu: defs = { nazwa: { t, label } }, over = { nazwa: sekundy } → { nazwa: sekundy } */
export const momentValues = (defs, over = {}) => Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, over[k] ?? v.t]));

export const momentsOf = (id, obj, scena = id) =>
  Object.entries(obj).map(([k, v]) => ({ key: `${id}.${k}`, label: v.label, t: v.t, ...(scena ? { scena } : {}) }));

/**
 * @param timeline – createTimeline; sceny – lista definicji (pierwsza = startowa); dane – zawartość dane/os.json
 * @param shots() – ujęcia reżysera, momenty() – znaczniki momentów ({ t, scena }) – przesuwane razem z blokiem; wylacz() – true: zawsze scena startowa (np. ?sceny=0)
 * @param duration – długość utworu [s]
 */
export function createScenes(ctx, { timeline, sceny, shots = () => [], momenty = () => [], wylacz = () => false, duration }) {
  const { clock } = ctx;
  const defs = Object.fromEntries(sceny.map((d) => [d.id, d]));
  const main = sceny[0].id;
  const live = new Map(); // id → zbudowana scena
  let size = null;
  let shown = main; // scena widoczna w bieżącej klatce
  let loop = false;

  const colorOf = (id) => COLORS[sceny.findIndex((d) => d.id === id) % COLORS.length];
  const track = timeline.stateTrack({
    id: 'sceny',
    root: 'sceny',
    label: '🎞 scenes',
    values: Object.fromEntries(sceny.map((d) => [d.id, d.label])),
    start: main,
    colors: Object.fromEntries(sceny.map((d) => [d.id, colorOf(d.id)])),
    extra: [{ key: 'wejscie', label: 'entrance', options: { flicker: FX.flicker }, empty: FX.cut }],
    edges: true,
    drag: {
      // cały blok: jego początek, koniec (początek następnego) i ujęcia jego sceny w środku; edge – sam początek
      begin(m, edge) {
        const ms = track.marks;
        const i = ms.indexOf(m);
        const next = ms[i + 1] ?? null;
        const end = next?.t ?? duration;
        const inBlock = (s) => (s.scena ?? main) === m.wartosc && s.t >= m.t && s.t < end;
        const own = edge ? [] : [...shots(), ...momenty()].filter(inBlock);
        return { m, t0: m.t, next: edge ? null : next, n0: next?.t, own: own.map((s) => [s, s.t]), lo: ms[i - 1]?.t ?? 0, hi: (edge ? next?.t : ms[i + 2]?.t) ?? duration };
      },
      move(st, t) {
        let d = t - st.t0;
        d = Math.max(d, st.lo + 0.05 - st.t0); // nie przeskakuje sąsiednich bloków
        d = Math.min(d, st.hi - 0.05 - (st.next ? st.n0 : st.t0));
        const r3 = (v) => Math.round(v * 1000) / 1000;
        st.m.t = r3(st.t0 + d);
        if (st.next) st.next.t = r3(st.n0 + d);
        for (const [s, s0] of st.own) s.t = r3(s0 + d);
      },
    },
    tools: (el) => {
      const lab = document.createElement('label');
      lab.title = 'play the current scene block over and over';
      lab.innerHTML = '<input type="checkbox"> 🔁 loop scene';
      const box = lab.querySelector('input');
      box.onchange = () => {
        loop = box.checked;
        loopBlock = loop ? blockAt(clock.time) : null;
        box.blur();
      };
      el.appendChild(lab);
    },
  });

  /** bloki: [{ id, od, do, wejscie }] */
  function blocks() {
    const ms = track.marks;
    const out = [];
    if (!ms.length || ms[0].t > 0) out.push({ id: track.start ?? main, od: 0, do: ms[0]?.t ?? duration, wejscie: null });
    ms.forEach((m, i) => out.push({ id: m.wartosc, od: m.t, do: ms[i + 1]?.t ?? duration, wejscie: m.wejscie ?? null }));
    return out;
  }
  function blockAt(t) {
    const bs = blocks();
    let k = 0;
    while (k < bs.length - 1 && bs[k + 1].od <= t) k++;
    return { ...bs[k], prev: bs[k - 1] ?? null };
  }
  let loopBlock = null;

  function get(id) {
    let s = live.get(id);
    if (!s) {
      s = defs[id].build();
      if (size) s.resize?.(size);
      live.set(id, s);
    }
    return s;
  }
  for (const d of sceny) if (d.stala) get(d.id);

  /** cykl życia scen (budowa przed blokiem, zwolnienie po nim) i scena widoczna w chwili t */
  function update(t) {
    const off = wylacz();
    const bs = off ? [] : blocks();
    for (const d of sceny) {
      if (d.stala) continue;
      const need = bs.some((b) => b.id === d.id && t >= b.od - PRE && t < b.do + POST);
      if (need) get(d.id);
      else if (live.has(d.id)) {
        live.get(d.id).dispose?.();
        live.delete(d.id);
      }
    }
    const b = off ? { id: main, od: 0, do: duration } : blockAt(t);
    shown = b.id;
    let blok = b;
    const fx = b.wejscie;
    const dur = FX_DUR[fx] ?? 0;
    if (fx === 'flicker' && b.prev && t < b.od + dur && !flickerOn((t - b.od) / dur)) {
      shown = b.prev.id;
      blok = b.prev;
    }
    get(shown).update?.(t, blok);
  }

  // zapętlenie: po końcu bloku wraca na jego początek
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!loop || clock.paused) return;
    const b = loopBlock ?? (loopBlock = blockAt(clock.time));
    if (clock.time >= b.do || clock.time < b.od - 0.05) clock.seek(b.od);
  };
  raf = requestAnimationFrame(tick);

  return {
    track,
    blocks,
    blockAt,
    update,
    /** id sceny widocznej w bieżącej klatce (reżyser liczy jej ujęcia) */
    get shown() {
      return shown;
    },
    main,
    colorOf,
    labelOf: (id) => defs[id]?.label ?? id,
    /** kamera teledysku → kamera widocznej sceny (jeśli ma własną) */
    view: (pos, look, fov, t) => live.get(shown)?.view?.(pos, look, fov, t),
    render: () => get(shown).render(),
    resize(s) {
      size = s;
      live.forEach((x) => x.resize?.(s));
    },
    /** zbudowana scena (albo undefined) – np. do suwaków w ⚙ */
    live: (id) => live.get(id),
    dispose() {
      cancelAnimationFrame(raf);
      live.forEach((x) => x.dispose?.());
      live.clear();
    },
  };
}
