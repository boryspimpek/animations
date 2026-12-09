// Reżyser kamery: ujęcia kluczowe (czas + pozycja kamery + punkt patrzenia + obiektyw) połączone płynnym ruchem.
//
// Ujęcie = { t, pos, look, fov, move, scena? } – pozycja kamery i punkt patrzenia w świecie sceny `scena` (bez pola –
// scena startowa; src/core/sceny.js). Krzywa idzie tylko przez ujęcia sceny, którą właśnie widać, więc każdy świat
// ma własny przejazd, a bloki innych scen go nie przerywają. Ujęcia są ścieżką „kamera” osi czasu
// (src/core/os.js, plik dane/os.json): K zapisuje bieżący widok jako ujęcie, edycja i cofanie jak na innych ścieżkach.
// Pusta lista ujęć → ujęcia z zamrożonej wersji (dane/oryginal/os.json).
//
// Ruch między ujęciami: monotoniczna krzywa Hermite'a (PCHIP) dla każdej współrzędnej – przechodzi dokładnie
// przez ujęcia, prędkość jest ciągła, a kamera nie "przestrzeliwuje". Rodzaj wejścia w ujęcie (move):
//   smooth – płynny przejazd (domyślnie), stop – kamera wyhamowuje w ujęciu, cut – ostre cięcie (skok).
// Na pasie osi (język filmowy): UJĘCIE = blok od cięcia do cięcia, KADRY = romby w środku (zapisane „ujęcia” z pliku),
// odcinek między kadrami = co kamera robi (przejazd / hamuje), po ostatnim kadrze do cięcia – stoi.
//
// Wspólny dla teledysków. Wywołania: pure-absurdity/klip.js, animations/21-fixthat-teledysk.js.

export const MOVES = { smooth: 'przejazd', stop: 'przejazd, hamuje', cut: 'nowe ujęcie (cięcie)' };
/** rodzaj nowych kadrów (wybór „K dodaje” na pasku osi; przeżywa przebudowę teledysku) */
const wybor = { move: 'smooth' };

/** Monotoniczna styczna PCHIP w punkcie k (0 na końcach, przy zmianie kierunku i przy "stop"). */
function slope(ts, vs, k, flat) {
  if (flat[k] || k === 0 || k === ts.length - 1) return 0;
  const h0 = ts[k] - ts[k - 1];
  const h1 = ts[k + 1] - ts[k];
  const d0 = (vs[k] - vs[k - 1]) / h0;
  const d1 = (vs[k + 1] - vs[k]) / h1;
  if (d0 * d1 <= 0) return 0;
  const w1 = 2 * h1 + h0;
  const w2 = h1 + 2 * h0;
  return (w1 + w2) / (w1 / d0 + w2 / d1);
}

/**
 * @param ctx – kontekst animacji (THREE, camera, controls, clock)
 * @param timeline – createTimeline (src/core/os.js); shots – ujęcia z dane/os.json (pusta lista → fallback)
 * @param direct(pos, look, fov, { breathe }) – ustawia kamerę
 * @param scenes – createScenes (sceny.js) albo null: widoczna scena (shown), startowa (main), kolor i nazwa sceny
 */
export function createDirector(ctx, { timeline, shots: saved = [], fallback = [], direct, scenes = null }) {
  const { THREE, camera, controls, clock } = ctx;
  const V = () => new THREE.Vector3();

  const r3 = (v) => Math.round(v * 1000) / 1000;
  const copy = (s) => ({ t: s.t, pos: [...s.pos], look: [...s.look], fov: s.fov, move: s.move ?? 'smooth', ...(s.scena ? { scena: s.scena } : {}) });
  const sceneOf = (s) => s.scena ?? scenes?.main;
  let all = (saved.length ? saved : fallback).map(copy).sort((a, b) => a.t - b.t);
  let baseFov = all[0]?.fov ?? 35;

  // ---------------------------------------------------------------- ewaluacja
  const tmpPos = V();
  const tmpLook = V();
  const outPos = V();
  const outLook = V();

  function resolve(shot, st, pos, look) {
    pos.set(...shot.pos);
    look.set(...shot.look);
  }

  /** Pozycja, punkt patrzenia i obiektyw kamery w chwili st (w świecie widocznej sceny). */
  function evaluate(st) {
    const shots = all.filter((s) => sceneOf(s) === scenes?.shown);
    const n = shots.length;
    if (!n) return null;
    let i = 0;
    while (i < n - 1 && shots[i + 1].t <= st) i++;
    // przed pierwszym / po ostatnim ujęciu albo tuż przed cięciem – kamera stoi w ujęciu i
    if (n === 1 || st <= shots[0].t || i === n - 1 || shots[i + 1].move === 'cut') {
      const k = st <= shots[0].t ? 0 : i;
      resolve(shots[k], st, outPos, outLook);
      return { pos: outPos, look: outLook, fov: shots[k].fov, index: k };
    }
    // fragment osi między cięciami – krzywa liczona tylko z ujęć tego fragmentu
    let a = i;
    while (a > 0 && shots[a].move !== 'cut') a--;
    let z = i + 1;
    while (z < n - 1 && shots[z + 1].move !== 'cut') z++;
    const lo = Math.max(a, i - 1);
    const hi = Math.min(z, i + 2);
    const ts = [];
    const cols = Array.from({ length: 7 }, () => []);
    const flat = [];
    for (let k = lo; k <= hi; k++) {
      const s = shots[k];
      resolve(s, st, tmpPos, tmpLook);
      ts.push(s.t);
      [tmpPos.x, tmpPos.y, tmpPos.z, tmpLook.x, tmpLook.y, tmpLook.z, s.fov].forEach((v, c) => cols[c].push(v));
      flat.push(s.move === 'stop'); // krańce fragmentu (cięcia) i tak są końcami krzywej: styczna 0
    }
    const j = i - lo;
    const h = ts[j + 1] - ts[j];
    const u = (st - ts[j]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    const out = cols.map((vs) => {
      const m0 = slope(ts, vs, j, flat);
      const m1 = slope(ts, vs, j + 1, flat);
      return h00 * vs[j] + h10 * h * m0 + h01 * vs[j + 1] + h11 * h * m1;
    });
    outPos.set(out[0], out[1], out[2]);
    outLook.set(out[3], out[4], out[5]);
    return { pos: outPos, look: outLook, fov: out[6], index: i };
  }

  function update(st, { breathe = 0 } = {}) {
    const e = evaluate(st);
    if (!e) return false;
    baseFov = e.fov;
    direct(e.pos, e.look, e.fov, { breathe });
    return true;
  }

  // ---------------------------------------------------------------- ścieżka „kamera” na osi czasu
  /** ujęcie z bieżącego widoku kamery w chwili t */
  const fromView = (t, move = 'smooth') => ({
    t: r3(t),
    pos: camera.position.toArray().map(r3),
    look: controls.target.toArray().map(r3),
    fov: r3(baseFov),
    move,
    ...(scenes && scenes.shown !== scenes.main ? { scena: scenes.shown } : {}),
  });
  timeline.addTrack({
    id: 'kamera',
    label: '🎥 kamera',
    kind: 'kamera',
    keys: { KeyK: 'widok' },
    get marks() {
      return all;
    },
    get: () => all.map(copy),
    set(d) {
      all = (d ?? []).map(copy);
    },
    insert(t) {
      const i = all.findIndex((s) => Math.abs(s.t - t) < 0.05 && sceneOf(s) === scenes?.shown);
      if (i >= 0) return (all[i] = fromView(t, all[i].move));
      const s = fromView(t, wybor.move);
      all.push(s);
      return s;
    },
    markColor: (m) => (m.scena && scenes ? scenes.colorOf(m.scena) : null),
    /** kadr m zaczyna nowe ujęcie (blok na pasie): cięcie albo inna scena niż poprzedni kadr */
    startsShot: (m, prev) => m.move === 'cut' || sceneOf(m) !== sceneOf(prev),
    /** podpis odcinka przed kadrem m (od poprzedniego kadru) */
    segText: (m) => (m.move === 'stop' ? 'przejazd, hamuje' : 'przejazd'),
    /** podpis ujęcia z jednym kadrem */
    holdText: (m) => `stoi · ${Math.round(m.fov)}°${m.scena && scenes ? ` · ${scenes.labelOf(m.scena)}` : ''}`,
    fields: [{ key: 'move', label: 'kadr', options: MOVES }],
    choice: {
      label: 'K dodaje',
      options: MOVES,
      get value() {
        return wybor.move;
      },
      set value(v) {
        wybor.move = v;
      },
    },
    actions: [
      {
        label: '⟲ nadpisz widokiem',
        title: 'bieżący widok kamery zamiast tego kadru (gdy stoisz w innej chwili – kadr przenosi się na nią)',
        run(m) {
          const v = fromView(Math.abs(clock.time - m.t) < 0.05 ? m.t : clock.time, m.move);
          delete m.scena;
          Object.assign(m, v);
        },
      },
    ],
    text: (m) => `kadr · ${MOVES[m.move] ?? ''} · ${Math.round(m.fov)}°${m.scena && scenes ? ` · ${scenes.labelOf(m.scena)}` : ''}`,
    tools(el) {
      const lab = document.createElement('label');
      lab.title = 'obiektyw bieżącego widoku (zapisuje się w kadrze przy K)';
      lab.innerHTML = 'obiektyw <input type="range" min="12" max="75" step="0.5"><span></span>';
      const inp = lab.querySelector('input');
      const out = lab.querySelector('span');
      const show = () => {
        inp.value = baseFov;
        out.textContent = `${Math.round(baseFov)}°`;
      };
      inp.addEventListener('input', () => {
        baseFov = +inp.value;
        out.textContent = `${Math.round(baseFov)}°`;
        camera.fov = baseFov;
        camera.updateProjectionMatrix();
      });
      inp.addEventListener('pointerenter', show);
      show();
      el.appendChild(lab);
    },
  });

  return {
    update,
    evaluate,
    get shots() {
      return all;
    },
  };
}
