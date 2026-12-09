// Przebieg występu liczony z tekstu i nagrania (wszystko z t – skok w czasie i render działają):
// - mówi = trwa linijka; puenta = po linijce widownia się śmieje (moc widowni ze ścieżki „😂 widownia”),
// - przejazd = w dłuższej przerwie między linijkami robot jedzie w nowe miejsce sceny (miejsca losowane z ziarnem),
// - śmiech robota = widownia się śmieje, a on nie mówi i nie jedzie,
// - momenty (pas „⏱ momenty”): wjazd na scenę, gniew („[angry]”), „I'm kidding”, chichot („[chuckling]”).
import { LINES, SONG } from './muzyka.js';
import { momentValues } from '../../core/sceny.js';
import { rng, smooth01, clamp } from './wspolne.js';

/** momenty sceny „klub” (sekundy od początku utworu) */
export const MOMENTY = {
  wjazd: { t: 0.2, label: 'wjazd na scenę' }, // robot wyjeżdża zza kurtyny, staje przed „Alright, meatbags”
  gniew: { t: 81.95, label: 'gniew [angry]' }, // „it's not gonna be enough...”
  zart: { t: 84.2, label: "I'm kidding" },
  chichot: { t: 84.9, label: 'chichot [chuckling]' }, // po „I'm kidding”, do „Maybe...”
};

export const SHOW = {
  przerwa: 1.0, // [s] najkrótsza przerwa między linijkami, w której robot jedzie w nowe miejsce
  jazda: 1.6, // [s] najdłuższy przejazd
  zakres: 3.4, // [m] miejsca na scenie: x w ±zakres
  odstep: 1.4, // [m] najmniejsza odległość nowego miejsca od starego
  puenta: 0.45, // moc widowni po linijce ponad tyle = linijka jest puentą
  smiech: 0.22, // moc widowni ponad tyle = robot się śmieje
};

export function createShow({ crowd, momenty = {}, params = SHOW }) {
  const M = momentValues(MOMENTY, momenty);
  const P = params;
  const R = rng(31);

  // puenty: największy śmiech po linijce – do 2 s, ale nie dalej niż chwilę po początku następnej
  // (inaczej łapie śmiech z kolejnej puenty)
  // (liczone od nowa po zmianie znaczników mocy widowni albo progu)
  let punchVer = -1;
  let punchProg = -1;
  let punchList = [];
  const punch = () => {
    if (punchVer === crowd.version && punchProg === P.puenta) return punchList;
    punchVer = crowd.version;
    punchProg = P.puenta;
    punchList = LINES.map((l, i) => {
      const until = Math.min(l.end + 2, (LINES[i + 1]?.start ?? Infinity) + 0.3);
      let mx = 0;
      for (let t = l.end; t < until; t += 0.05) mx = Math.max(mx, crowd.power(t));
      return mx > P.puenta;
    });
    return punchList;
  };

  // przejazdy: { od, do, x0, x1 }; przed pierwszym – wjazd zza lewej kurtyny
  const rolls = [{ od: M.wjazd, do: Math.min(M.wjazd + 1.5, LINES[0].start - 0.15), x0: -9.5, x1: 0 }];
  let x = 0;
  for (let i = 0; i < LINES.length - 1; i++) {
    const gap = LINES[i + 1].start - LINES[i].end;
    if (gap < P.przerwa) continue;
    const dur = Math.min(P.jazda, gap - 0.35);
    let nx;
    do nx = (R() * 2 - 1) * P.zakres;
    while (Math.abs(nx - x) < P.odstep);
    const end = LINES[i + 1].start - 0.15;
    rolls.push({ od: end - dur, do: end, x0: x, x1: nx });
    x = nx;
  }

  // mrugnięcia: co 2–5 s
  const blinks = [];
  for (let t = 1.5; t < SONG; t += 2 + R() * 3) blinks.push(t);

  function xAt(t) {
    if (t < rolls[0].od) return rolls[0].x0;
    let v = rolls[0].x0;
    for (const r of rolls) {
      if (t < r.od) break;
      v = t >= r.do ? r.x1 : r.x0 + (r.x1 - r.x0) * smooth01((t - r.od) / (r.do - r.od));
    }
    return v;
  }

  function lineIndex(t) {
    for (let i = 0; i < LINES.length; i++) if (t >= LINES[i].start - 0.05 && t <= LINES[i].end + 0.1) return i;
    return -1;
  }

  /** Stan w chwili t: { mode: talk | punch | roll | laugh | pause, expr, line, x, vel, acc } */
  function at(t) {
    const h = 1 / 60;
    const x = xAt(t);
    const vel = (xAt(t + h) - xAt(t - h)) / (2 * h);
    const acc = (xAt(t + h) - 2 * x + xAt(t - h)) / (h * h);
    const li = lineIndex(t);
    const rolling = rolls.some((r) => t >= r.od && t < r.do);
    let mode;
    if (li >= 0) mode = punch()[li] ? 'punch' : 'talk';
    else if (rolling) mode = 'roll';
    else if (crowd.power(t) > P.smiech) mode = 'laugh';
    else mode = 'pause';

    let expr = mode === 'laugh' ? 'happy' : mode === 'pause' ? 'smug' : 'neutral';
    if (t >= M.gniew && t < M.zart) expr = 'angry';
    else if (t >= M.zart && t < M.chichot) expr = 'neutral';
    else if (t >= M.chichot && t < LINES.at(-1).start) {
      expr = 'happy';
      if (mode !== 'talk' && mode !== 'punch') mode = 'laugh';
    } else if (t >= LINES.at(-1).start) expr = 'smug';
    const blink = expr !== 'happy' && blinks.some((b) => t >= b && t < b + 0.12);
    return { mode, expr, angry: expr === 'angry', line: li, x, vel: clamp(vel, -3, 3), acc: clamp(acc, -10, 10), blink };
  }

  return { M, at, punch, rolls, xAt };
}
