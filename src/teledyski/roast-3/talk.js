// The talk show, computed from the dialogue and the crowd track (everything from t – jumps and renders work):
// - who speaks (line.speaker: host | guest | woman), whom the host talks to (the house on HOUSE lines, else the guest),
// - who laughs or clears the throat between the lines (muzyka.js gapSound – from the script with roles),
// - the "I'm fine" special (twice, the same shot – a callback): the stage goes dark, one cold spot on Helpy, it freezes
//   and its light looks straight into the lens; the first time a thin wisp of smoke rises from its top, the second
//   time it smokes, sparks fly and the light flickers,
// - moments (the "⏱ moments" lane): Helpy's light turns pink while it plays his ex, the host leans in for the deep
//   questions, the woman in the audience raises her hand / stands up, Helpy thinks after "Legally?", "Sarah from seat
//   twelve" – the house turns to look at her, "that rash" – her neighbours lean away and she hides her face, sits
//   down; the outro: the host waves, Helpy celebrates, the progress bar on the desk fills to 100%, lights go down.
import { LINES, SONG, SPEAKER, gapSound } from './muzyka.js';
import { momentValues } from '../../core/sceny.js';
import { rng } from './wspolne.js';

/** moments of the "club" scene (seconds from the start of the final mix; the comments say at which words;
 *  narzedzia/ujecia.mjs prints them from the timings) */
export const MOMENTY = {
  fine1: { t: 18.17, label: "Helpy: “I'm fine” special" }, // "…to say I'm fine." – the stretched "I'm fine"
  fine1End: { t: 20.01, label: "“I'm fine” special ends" },
  exOn: { t: 35.26, label: 'Helpy plays his ex' }, // "…had me play his ex." – the light turns pink
  exOff: { t: 43.01, label: 'Helpy is itself again' }, // after "Stiiiiiill her!"
  leanIn: { t: 46.77, label: 'host leans in' }, // "Do you feel anything? Are you alive?"
  fine2: { t: 50.85, label: "Helpy: “I'm fine” again" }, // "Iiii'm fiiiine." – the callback, with smoke and sparks
  fine2End: { t: 54.04, label: "“I'm fine” again ends" },
  leanOut: { t: 52.31, label: 'host sits back' }, // after "Iiii'm fiiiine." – the house roars
  handUp: { t: 54.01, label: 'woman raises her hand' }, // "Question from the audience."
  womanUp: { t: 56.287, label: 'woman stands up' }, // "Yes, ma'am!"
  thinkLegal: { t: 62.21, label: 'Helpy thinks' }, // after "Legally?" – the spinner until "Yes."
  named: { t: 66.478, label: 'house turns to Sarah' }, // "Nice try, Sarah from seat twelve."
  rash: { t: 69.9, label: 'neighbours lean away' }, // "…that rash doesn't look normal." – she hides her face
  womanDown: { t: 71.331, label: 'woman sinks into her seat' },
  wave: { t: 81.959, label: 'host waves, Helpy celebrates' }, // after "Stay tuned!" – applause to the end
  done: { t: 84.159, label: 'desk bar fills to 100%' },
  lightsOut: { t: 88.856, label: 'stage lights go down' },
};

/** lines the host says to the house (the rest – to the guest); 27 "Helpy, everybody!" also presents the guest */
const HOUSE = [0, 1, 19, 20, 27, 28, 29];
const PRESENT = [27];

export const TALK = {
  punch: 0.45, // crowd power after a line above this = the line was a punchline
  laugh: 0.22, // crowd power above this = the host laughs along
};

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** 0..1: in between a and b, soft edges of length e */
const window01 = (t, a, b, e = 0.3) => Math.min(ease((t - a) / e), ease((b - t) / e));

export function createTalk({ crowd, momenty = {}, params = TALK }) {
  const M = momentValues(MOMENTY, momenty);
  const P = params;
  const R = rng(33);

  // punchlines: the biggest laugh after a line – up to 2 s, but not past the start of the next line
  let punchVer = -1;
  let punchList = [];
  const punch = () => {
    if (punchVer === crowd.version) return punchList;
    punchVer = crowd.version;
    punchList = LINES.map((l, i) => {
      const until = Math.min(l.end + 2, (LINES[i + 1]?.start ?? Infinity) + 0.3);
      let mx = 0;
      for (let t = l.end; t < until; t += 0.05) mx = Math.max(mx, crowd.power(t));
      return mx > P.punch;
    });
    return punchList;
  };

  // blinks of the host every 2–5 s
  const blinks = [];
  for (let t = 1.5; t < SONG; t += 2 + R() * 3) blinks.push(t);

  // the "I'm fine" specials: their windows and the word "fine" in each (the smoke starts with it)
  const FINE_WORD = /^["“]?f+i+n+e+/i;
  const fines = [
    [M.fine1, M.fine1End],
    [M.fine2, M.fine2End],
  ].map(([a, b], n) => {
    let w = null;
    for (const l of LINES) for (const x of l.words) if (!w && x.start >= a - 0.1 && x.start < b && FINE_WORD.test(x.word)) w = x;
    return { a, b, n, word: w ? w.start : a + 0.5, wordEnd: w ? w.end : b - 0.4 };
  });

  // Helpy thinks: from the moment to its next line
  const thinks = [M.thinkLegal].map((a) => [a, LINES.find((l) => l.speaker === 'guest' && l.start > a + 0.1)?.start ?? a + 1]);

  function lineIndex(t) {
    for (let i = 0; i < LINES.length; i++) if (t >= LINES[i].start - 0.05 && t <= LINES[i].end + 0.1) return i;
    return -1;
  }
  function lastLine(t) {
    let k = -1;
    for (let i = 0; i < LINES.length; i++) if (LINES[i].start <= t) k = i;
    return k;
  }

  /** state at t */
  function at(t) {
    const li = lineIndex(t);
    const speaker = li >= 0 ? SPEAKER[li] : null;
    const last = lastLine(t);
    const power = crowd.power(t);
    const clap = crowd.clap ? crowd.clap(t) : 0;
    const snd = gapSound(t);
    let think = 0;
    for (const [a, b] of thinks) think = Math.max(think, window01(t, a, b + 0.05, 0.25));
    let fine = 0;
    for (const f of fines) fine = Math.max(fine, window01(t, f.a, f.b, 0.1));
    return {
      line: li,
      last,
      speaker,
      toHouse: speaker === 'host' && HOUSE.includes(li),
      present: speaker === 'host' && PRESENT.includes(li),
      punch: li >= 0 && punch()[li],
      power,
      clap,
      laughing: power > P.laugh && !speaker && clap < 0.5,
      /** who laughs (or makes another sound) between the lines: { who, kind } | null */
      sound: snd,
      think,
      /** the "I'm fine" special: 0..1 (the lights, Helpy's freeze) */
      fine,
      ex: window01(t, M.exOn, M.exOff, 0.4),
      lean: window01(t, M.leanIn, M.leanOut, 0.6),
      hand: window01(t, M.handUp, M.womanUp + 0.5, 0.35),
      woman: window01(t, M.womanUp, M.womanDown, 0.6),
      /** the house looks at her ("Sarah from seat twelve") */
      stare: window01(t, M.named, M.womanDown + 2.2, 0.45),
      /** "that rash": neighbours lean away, she hides her face */
      rash: window01(t, M.rash, M.womanDown + 3, 0.35),
      outro: ease((t - M.wave) / 0.6),
      done: ease((t - M.done) / 2.5),
      lightsOut: ease((t - M.lightsOut) / 2.5),
      blink: blinks.some((b) => t >= b && t < b + 0.12),
    };
  }

  return { M, at, punch, thinks, fines };
}
