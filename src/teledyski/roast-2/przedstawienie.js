// Przebieg występu liczony z tekstu i nagrania (wszystko z t – skok w czasie i render działają):
// - mówi = trwa linijka; puenta = po linijce widownia się śmieje (moc widowni ze ścieżki „😂 widownia”),
// - przejazd = w dłuższej przerwie między linijkami robot jedzie w nowe miejsce sceny (miejsca losowane z ziarnem),
// - śmiech robota = widownia się śmieje, a on nie mówi i nie jedzie,
// - momenty (pas „⏱ momenty”) – Roast 2: rolls on stage while saying "Chill out" (from the wing, the stage reaches the
//   side walls), two bursts of disgust (green face, each lasts to the end of its line), the six-seven hands, a mic drop
//   after "Peace out, losers." and rolling off stage (the gestures themselves are in robot.js).
import { LINES, SONG } from './muzyka.js';
import { momentValues } from '../../core/sceny.js';
import { rng, smooth01, clamp } from './wspolne.js';

/** momenty sceny „klub” (sekundy od początku utworu) */
export const MOMENTY = {
  wjazd: { t: 0, label: 'rolls on stage' }, // from the left wing, talking: "Chill out, chill out, save the drama."
  sixSeven: { t: 40.27, label: 'six-seven hands' }, // on "six seven" (the hands go on ~1.5 s)
  disgust: { t: 50.39, label: 'disgust: “Pathetic.”' },
  disgust2: { t: 61.16, label: 'disgust: “telling ME”' }, // "And you're telling ME I'm hallucinating?"
  micDrop: { t: 77.95, label: 'mic drop' }, // the hand opens; the arm goes out ~0.7 s before, during "losers."
  zejscie: { t: 79.2, label: 'rolls off stage' }, // after the mic drop – into the right wing, the crowd cheers on
  spotMic: { t: 81.0, label: 'spotlight finds the mic' }, // the empty stage: the followspot slides onto the dropped mic
  crowdSixSeven: { t: 42.95, label: 'crowd does six-seven' }, // some of the audience copy the robot's hands (~2.4 s)
};
/** disgust moments: from the moment to the end of the line it falls in (+0.3 s), 1.5 s outside a line */
const DISGUST = ['disgust', 'disgust2'];
/** lines the robot does not roll before: the pause before line 7 came with the new recording – he waits out the laugh
 *  there, so every later stage spot (and the camera planned for it) stays as it was */
const STAY = [7];

export const SHOW = {
  przerwa: 1.0, // [s] najkrótsza przerwa między linijkami, w której robot jedzie w nowe miejsce
  jazda: 1.6, // [s] najdłuższy przejazd
  zakres: 3.4, // [m] miejsca na scenie: x w ±zakres
  odstep: 1.4, // [m] najmniejsza odległość nowego miejsca od starego
  puenta: 0.45, // moc widowni po linijce ponad tyle = linijka jest puentą
  smiech: 0.22, // moc widowni ponad tyle = robot się śmieje
  wing: 11.5, // [m] |x| in the wings, where the robot comes from and goes to
  entry: 1.8, // [s] rolling on stage
  exit: 2.4, // [s] rolling off stage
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

  // przejazdy: { od, do, x0, x1 }; first – rolling on from the left wing (may talk meanwhile)
  const rolls = [{ od: M.wjazd, do: M.wjazd + P.entry, x0: -P.wing, x1: 0 }];
  let x = 0;
  for (let i = 0; i < LINES.length - 1; i++) {
    const gap = LINES[i + 1].start - LINES[i].end;
    if (gap < P.przerwa || STAY.includes(i + 1)) continue;
    const dur = Math.min(P.jazda, gap - 0.35);
    let nx;
    do nx = (R() * 2 - 1) * P.zakres;
    while (Math.abs(nx - x) < P.odstep);
    const end = LINES[i + 1].start - 0.15;
    if (end - dur < rolls[0].do) continue; // still rolling on
    rolls.push({ od: end - dur, do: end, x0: x, x1: nx });
    x = nx;
  }
  // last – rolling off into the right wing
  rolls.push({ od: M.zejscie, do: M.zejscie + P.exit, x0: x, x1: P.wing });
  const disgust = DISGUST.map((k) => {
    const t0 = M[k];
    const l = LINES.find((l) => t0 >= l.start - 0.3 && t0 <= l.end);
    return [t0, l ? l.end + 0.3 : t0 + 1.5];
  });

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
    let dis = 0; // 0..1 – how deep into a disgust window (eases in and out)
    for (const [a, b] of disgust) if (t >= a && t < b) dis = Math.min(1, (t - a) / 0.25, (b - t) / 0.3);
    if (dis > 0) expr = 'disgust';
    else if (t >= LINES.at(-1).start) expr = 'smug';
    const blink = expr !== 'happy' && blinks.some((b) => t >= b && t < b + 0.12);
    return { mode, expr, disgust: dis, line: li, x, vel: clamp(vel, -3, 3), acc: clamp(acc, -10, 10), blink };
  }

  return { M, at, punch, rolls, xAt };
}
