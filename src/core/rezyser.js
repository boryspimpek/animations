// Reżyser kamery: ujęcia kluczowe (czas + pozycja kamery + punkt patrzenia + obiektyw) połączone płynnym ruchem.
//
// Ujęcie = { t, pos, look, fov, move } – pozycja kamery i punkt patrzenia w świecie.
// (Propozycja z klip.js może podać ujęcia względem bohatera/gagu – przeliczamy je od razu na pozycje w świecie.)
//
// Ruch między ujęciami: monotoniczna krzywa Hermite'a (PCHIP) dla każdej współrzędnej – przechodzi dokładnie
// przez ujęcia, prędkość jest ciągła, a kamera nie "przestrzeliwuje". Rodzaj wejścia w ujęcie (move):
//   smooth – płynny przejazd (domyślnie), stop – kamera wyhamowuje w ujęciu, cut – ostre cięcie (skok).
//
// Wspólny dla teledysków: każdy podaje swój plik ujęć (dane/kamera.json), adres zapisu (plugin w vite.config.js)
// i klucz kopii w localStorage. Wywołania: pure-absurdity/rezyser.js, animations/21-fixthat-teledysk.js.

export const MOVES = { smooth: 'płynnie', stop: 'zatrzymaj', cut: 'cięcie' };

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
 * @param ctx – kontekst animacji (THREE, camera, controls, clock, container)
 * @param saved – zawartość dane/kamera.json ({ shots: [...] })
 * @param saveUrl – adres zapisu (POST, plugin w vite.config.js); lsKey – klucz kopii w localStorage
 * @param direct(pos, look, fov, { breathe }) – ustawia kamerę
 * @param anchorAt(klucz, st, out) – punkt odniesienia dla ujęć propozycji (bohater, gag); ujęcia bez kotwicy są w świecie
 * @param propose() – propozycja ujęć (gdy plik jest pusty albo po kliknięciu „propozycja”)
 */
export function createDirector(ctx, { saved, saveUrl: SAVE_URL, lsKey: LS_KEY, direct, anchorAt = () => {}, propose: proposeRaw }) {
  const { THREE, camera, controls, clock } = ctx;
  const V = () => new THREE.Vector3();

  const r3 = (v) => Math.round(v * 1000) / 1000;
  const pa = V();
  /** ujęcie względem kotwicy → ujęcie w świecie (pozycja kotwicy w chwili ujęcia) */
  function bake(s) {
    if (!s.anchor || s.anchor === 'swiat') return { t: s.t, pos: s.pos, look: s.look, fov: s.fov, move: s.move ?? 'smooth' };
    anchorAt(s.anchor, s.t, pa);
    const add = (v) => v.map((x, i) => r3(x + pa.getComponent(i)));
    return { t: s.t, pos: add(s.pos), look: add(s.look), fov: s.fov, move: s.move ?? 'smooth' };
  }
  const propose = () => proposeRaw().map(bake);
  let shots = ((saved?.shots?.length ? saved.shots : null) ?? loadLocal() ?? proposeRaw()).map(bake);
  sortShots();
  const history = [];
  let lastSt = 0;
  let baseFov = shots[0]?.fov ?? 35;

  // ---------------------------------------------------------------- ewaluacja
  const tmpPos = V();
  const tmpLook = V();
  const outPos = V();
  const outLook = V();

  function resolve(shot, st, pos, look) {
    pos.set(...shot.pos);
    look.set(...shot.look);
  }

  /** Pozycja, punkt patrzenia i obiektyw kamery w chwili st. */
  function evaluate(st) {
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
    lastSt = st;
    const e = evaluate(st);
    if (!e) return false;
    baseFov = e.fov;
    direct(e.pos, e.look, e.fov, { breathe });
    panel.highlight(e.index);
    return true;
  }

  // ---------------------------------------------------------------- edycja
  function sortShots() {
    shots.sort((a, b) => a.t - b.t);
  }
  function remember() {
    history.push(JSON.stringify(shots));
    if (history.length > 60) history.shift();
  }

  /** ujęcie z bieżącego widoku kamery w chwili st */
  function shotFromView(st, move = 'smooth') {
    const pos = camera.position.toArray().map(r3);
    const look = controls.target.toArray().map(r3);
    return { t: r3(st), pos, look, fov: r3(baseFov), move };
  }

  function addShot() {
    const st = lastSt;
    remember();
    const near = shots.findIndex((s) => Math.abs(s.t - st) < 0.05);
    if (near >= 0) shots[near] = shotFromView(st, shots[near].move);
    else shots.push(shotFromView(st));
    changed();
  }

  function overwrite(i) {
    remember();
    const s = shots[i];
    // bieżący widok; gdy stoimy w innym czasie niż ujęcie, ujęcie przenosi się na bieżący czas
    shots[i] = shotFromView(Math.abs(lastSt - s.t) < 0.05 ? s.t : lastSt, s.move);
    changed();
  }

  function goTo(i) {
    clock.paused = true;
    clock.seek(shots[i].t);
  }

  function changed({ reseek = true } = {}) {
    sortShots();
    panel.render();
    save();
    if (reseek) clock.seek(clock.time);
  }

  // ---------------------------------------------------------------- zapis
  let saveTimer = 0;
  function save() {
    const json = serialize();
    try {
      localStorage.setItem(LS_KEY, json);
    } catch {}
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const r = await fetch(SAVE_URL, { method: 'POST', body: json, headers: { 'Content-Type': 'application/json' } });
        panel.status(r.ok ? `zapisano w pliku ✓ (${shots.length} ujęć)` : 'błąd zapisu do pliku – kopia w przeglądarce');
      } catch {
        panel.status('brak serwera – kopia tylko w przeglądarce');
      }
    }, 250);
  }
  function serialize() {
    const lines = shots.map((s) => '    ' + JSON.stringify(s));
    return `{\n  "shots": [\n${lines.join(',\n')}\n  ]\n}\n`;
  }
  function loadLocal() {
    try {
      const d = JSON.parse(localStorage.getItem(LS_KEY));
      return d?.shots?.length ? d.shots : null;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------- panel
  const panel = createPanel();

  function createPanel() {
    const el = document.createElement('div');
    el.className = 'rez-panel';
    el.innerHTML = `
      <div class="rez-head"><b>🎬 Reżyser kamery</b><button data-a="fold" title="zwiń">–</button></div>
      <div class="rez-body">
        <div class="rez-row">
          <button data-a="add" class="rez-main" title="zapisz bieżący widok jako ujęcie (klawisz K)">＋ zapisz ujęcie <kbd>K</kbd></button>
          <button data-a="undo" title="cofnij (Ctrl+Z)">↶ cofnij</button>
          <button data-a="propose" title="zastąp wszystkie ujęcia propozycją Claude'a">propozycja</button>
        </div>
        <label class="rez-fov">obiektyw <input type="range" min="12" max="75" step="0.5" data-a="fov"><span></span></label>
        <div class="rez-hint">Pauza (spacja) → ustaw kamerę myszką (lewy: obrót, prawy: przesuw, kółko: przybliżenie) → K.</div>
        <div class="rez-list"></div>
        <div class="rez-status"></div>
      </div>`;
    (ctx.container ?? document.body).appendChild(el);
    const list = el.querySelector('.rez-list');
    const fovIn = el.querySelector('[data-a=fov]');
    const fovOut = el.querySelector('.rez-fov span');
    const statusEl = el.querySelector('.rez-status');
    let current = -1;

    const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
    const opts = (dict, sel) =>
      Object.entries(dict)
        .map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${l}</option>`)
        .join('');

    function render() {
      list.innerHTML = shots
        .map(
          (s, i) => `<div class="rez-shot${i === current ? ' on' : ''}" data-i="${i}">
            <button data-a="go" title="skocz do ujęcia (${fmt(s.t)})">${i + 1}.</button>
            <label class="rez-t" title="czas ujęcia w sekundach – wpisz albo strzałki (▲▼: 0,05 s, z Shiftem: 0,5 s)"><input type="number" data-a="t" min="0" step="0.05" value="${s.t.toFixed(2)}">s</label>
            <select data-a="move" title="jak kamera wchodzi w to ujęcie">${opts(MOVES, s.move ?? 'smooth')}</select>
            <button data-a="over" title="nadpisz bieżącym widokiem">⟲</button>
            <button data-a="del" title="usuń">✕</button>
          </div>`,
        )
        .join('');
    }
    function highlight(i) {
      if (i === current) return;
      current = i;
      list.querySelectorAll('.rez-shot').forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
      const row = list.querySelector('.rez-shot.on');
      if (row && !el.matches(':hover')) row.scrollIntoView({ block: 'nearest' });
      fovIn.value = baseFov;
      fovOut.textContent = `${Math.round(baseFov)}°`;
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.closest('.rez-shot')?.dataset.i;
      switch (b.dataset.a) {
        case 'fold': el.classList.toggle('folded'); break;
        case 'add': addShot(); break;
        case 'undo': undo(); break;
        case 'propose':
          if (confirm('Zastąpić wszystkie ujęcia propozycją? (można cofnąć)')) {
            remember();
            shots = propose();
            changed();
          }
          break;
        case 'go': goTo(i); break;
        case 'over': overwrite(i); break;
        case 'del':
          remember();
          shots.splice(i, 1);
          changed();
          break;
      }
      b.blur();
    });
    // czas ujęcia: wpisanie (Enter / wyjście z pola) albo strzałki
    function setTime(input) {
      const i = +input.closest('.rez-shot').dataset.i;
      const v = Math.max(0, r3(+input.value));
      if (!Number.isFinite(v) || input.value === '' || v === shots[i].t) return void (input.value = shots[i].t.toFixed(2));
      remember();
      const shot = shots[i];
      shot.t = v;
      sortShots();
      const j = shots.indexOf(shot);
      if (j === i) {
        // kolejność bez zmian – bez przebudowy listy, żeby pole nie traciło fokusu (strzałki można klikać seriami)
        input.closest('.rez-shot').querySelector('[data-a=go]').title = `skocz do ujęcia (${fmt(v)})`;
        save();
        clock.seek(clock.time);
      } else changed();
    }
    el.addEventListener('keydown', (e) => {
      const input = e.target.closest('input[data-a=t]');
      if (!input) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const d = (e.shiftKey ? 0.5 : 0.05) * (e.key === 'ArrowUp' ? 1 : -1);
        input.value = Math.max(0, +input.value + d).toFixed(2);
        setTime(input);
      } else if (e.key === 'Enter') input.blur();
      else if (e.key === 'Escape') {
        input.value = shots[+input.closest('.rez-shot').dataset.i].t.toFixed(2);
        input.blur();
      }
    });
    el.addEventListener('change', (e) => {
      const input = e.target.closest('input[data-a=t]');
      if (input) return setTime(input);
      const s = e.target.closest('select');
      if (!s) return;
      const i = +s.closest('.rez-shot').dataset.i;
      remember();
      shots[i].move = s.value;
      changed();
      s.blur();
    });
    fovIn.addEventListener('input', () => {
      baseFov = +fovIn.value;
      fovOut.textContent = `${Math.round(baseFov)}°`;
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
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

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    shots = JSON.parse(prev);
    changed();
  }

  const onKey = (e) => {
    if (panel.el.style.display === 'none' || e.target.closest('input, textarea, select')) return;
    if (e.code === 'KeyK') addShot();
    else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      undo();
    }
  };
  window.addEventListener('keydown', onKey);

  return {
    update,
    evaluate,
    get shots() {
      return shots;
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
