// Wspólny moduł piosenki dla każdego teledysku: beaty, linijki i słowa z pliku timingów (src/teledyski/<utwor>/dane/
// timings.json), opcjonalna obwiednia wokalu (dane/wokal.json ze scripts/obwiednia.py) i odtwarzacz zsynchronizowany
// z czasem animacji. Teledysk robi u siebie: export const { SONG, beat, ... } = createSong(timings, { url, wokal }).

export function createSong(timings, { url, wokal = null } = {}) {
  const SONG = timings.duration;
  const STRENGTH = timings.beat_strength ?? [];
  const B0 = timings.beats[0];
  const PERIOD = (timings.beats.at(-1) - B0) / (timings.beats.length - 1);
  // beaty z timings.json kończą się przed końcem utworu – przedłużone średnim odstępem do samego końca
  const BEATS = [...timings.beats];
  while (BEATS.at(-1) + PERIOD <= SONG) BEATS.push(BEATS.at(-1) + PERIOD);

  /** Linijki tekstu: { i, text, start, end, words: [{ word, start, end }] } */
  const LINES = timings.lines.map((l, i) => ({
    i,
    text: l.text,
    words: l.words.map((w) => ({ word: w.word, start: w.start, end: w.end })),
    start: l.words[0].start,
    end: l.words[l.words.length - 1].end,
  }));

  /** Ciągły indeks beatu (beaty z mapą tempa). Ujemny przed pierwszym beatem. */
  function beatPos(t) {
    if (t <= B0) return (t - B0) / PERIOD;
    let lo = 0;
    let hi = BEATS.length - 1;
    if (t >= BEATS[hi]) return hi + (t - BEATS[hi]) / PERIOD;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (BEATS[m] <= t) lo = m;
      else hi = m;
    }
    return lo + (t - BEATS[lo]) / (BEATS[lo + 1] - BEATS[lo]);
  }

  /** Czas [s] dla pozycji w beatach (odwrotność beatPos; przed pierwszym i za ostatnim – średni odstęp). */
  function beatTime(bp) {
    const n = BEATS.length - 1;
    if (bp <= 0) return B0 + bp * PERIOD;
    if (bp >= n) return BEATS[n] + (bp - n) * PERIOD;
    const i = Math.floor(bp);
    return BEATS[i] + (bp - i) * (BEATS[i + 1] - BEATS[i]);
  }

  /** Beat najbliższy chwili t (czas beatu w s). */
  const nearestBeat = (t) => BEATS[beatIndex(t)];
  /** Numer beatu najbliższego chwili t. */
  function beatIndex(t) {
    let best = 0;
    for (let i = 1; i < BEATS.length; i++) if (Math.abs(BEATS[i] - t) < Math.abs(BEATS[best] - t)) best = i;
    return best;
  }

  /** bp – pozycja w beatach, pulse – uderzenie (1 na beacie, gaśnie), sway – kołysanie ±1 co beat, steps – co 2 beaty */
  function beat(t) {
    const bp = beatPos(t);
    const bi = Math.max(0, Math.floor(bp));
    const frac = bp - Math.floor(bp);
    const strength = 0.35 + 0.65 * (STRENGTH[bi] ?? 0.5);
    const on = bp >= 0;
    return {
      bp,
      bi,
      frac,
      strength,
      pulse: on ? Math.exp(-frac * 5) * strength : 0,
      sway: on ? Math.sin(Math.PI * bp) : 0,
      steps: Math.max(0, bp / 2),
    };
  }

  /** Czas słowa: wordTime(0, 'threw') → { word, start, end } (bez interpunkcji i wielkości liter). */
  function wordTime(line, text, nth = 0) {
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9?]/g, '');
    const hits = LINES[line].words.filter((w) => norm(w.word) === norm(text));
    if (!hits[nth]) throw new Error(`Brak słowa "${text}" w linijce ${line}`);
    return hits[nth];
  }

  /** Słowo śpiewane w chwili t (albo null). */
  function wordAt(t) {
    for (const l of LINES) {
      if (t < l.start - 0.05 || t > l.end + 0.05) continue;
      for (const w of l.words) if (t >= w.start && t <= w.end) return w;
    }
    return null;
  }

  /** Linijka śpiewana (albo najbliższa poprzednia) w chwili t: { line, k } – k = postęp w linijce 0..1, -1 = przed */
  function lineAt(t) {
    let last = null;
    for (const l of LINES) {
      if (t < l.start) break;
      last = l;
    }
    if (!last) return { line: null, k: -1 };
    return { line: last, k: Math.min(1, (t - last.start) / Math.max(0.01, last.end - last.start)) };
  }

  /** Otwarcie ust 0..1 – „śpiewa”, gdy trwa słowo (miękkie wejście i wyjście). */
  function mouthOpen(t) {
    const w = wordAt(t);
    if (!w) return 0;
    const a = Math.min(1, (t - w.start) / 0.06, (w.end - t) / 0.06);
    const wobble = 0.75 + 0.25 * Math.sin((t - w.start) * 30);
    return Math.max(0, a) * wobble;
  }

  /** Głośność wokalu 0..1 z obwiedni (dane/wokal.json); bez obwiedni – z ust. */
  function vocal(t) {
    if (!wokal) return mouthOpen(t);
    const x = t * wokal.fps;
    const i = Math.floor(x);
    if (i < 0 || i >= wokal.data.length - 1) return 0;
    const f = x - i;
    return ((wokal.data[i] * (1 - f) + wokal.data[i + 1] * f) / 255) * 1;
  }

  /** Znaczniki do suwaka czasu: { 'L0 I write clean code…': 11.4, ... } */
  function markers() {
    const m = { 'Intro (0:00)': 0 };
    for (const l of LINES) {
      const short = l.text.length > 28 ? l.text.slice(0, 26) + '…' : l.text;
      m[`L${l.i} ${short}`] = Math.max(0, +(l.start - 0.6).toFixed(2));
    }
    m['Outro'] = +(LINES[LINES.length - 1].end + 0.2).toFixed(2);
    return m;
  }

  /**
   * Muzyka zsynchronizowana z animacją. Dźwięk gra zawsze z normalną prędkością (zmiana playbackRate trzeszczy),
   * to obraz dogania dźwięk: clock.nudge() delikatnie przesuwa czas animacji. clock – ctx.clock ze stage.js.
   */
  function createAudioSync({ clock = null, url: u = url } = {}) {
    const audio = new Audio(u);
    audio.preload = 'auto';
    let enabled = false;
    let lastUpdate = 0;
    // brak update() przez chwilę = pauza animacji → pauza muzyki
    const watchdog = setInterval(() => {
      if (!audio.paused && performance.now() - lastUpdate > 200) audio.pause();
    }, 100);
    return {
      audio,
      get enabled() {
        return enabled;
      },
      set enabled(v) {
        enabled = v;
      },
      update(t) {
        lastUpdate = performance.now();
        const st = t % SONG;
        if (enabled && !window.__snapMode) {
          if (audio.paused) {
            audio.currentTime = st;
            audio.play().catch(() => {});
          } else {
            const diff = audio.currentTime - st;
            if (Math.abs(diff) > 0.25) audio.currentTime = st;
            else if (clock && Math.abs(diff) > 0.005) clock.nudge(diff * 0.3);
          }
        } else if (!audio.paused) audio.pause();
      },
      dispose() {
        clearInterval(watchdog);
        audio.pause();
        audio.src = '';
      },
    };
  }

  return {
    SONG,
    BEATS,
    STRENGTH,
    BEAT_SEC: PERIOD,
    LINES,
    beatPos,
    beat,
    beatTime,
    nearestBeat,
    beatIndex,
    wordTime,
    wordAt,
    lineAt,
    vocal,
    markers,
    createAudioSync,
  };
}
