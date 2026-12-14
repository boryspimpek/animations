// The support-group meeting (Roast 4, "AI Anonymous"), computed from the dialogue and the crowd track – everything from
// t (jumps and renders work):
// - who speaks (host | lumi | sunny | tim | kai | all – the group's chorus, `to` = whom it answers),
// - the focus of the room (the speaker; on a chorus – whom it answers; in a gap – who spoke last): Robo turns to it,
//   the spot drifts to it,
// - moments (the "⏱ moments" lane): Lumi lowers her sunglasses, her restaurant card glitches, Tim's 10:00 timer starts,
//   Kai says no – the stage goes dark but for a narrow spot on him, the lights come back, Robo rolls out in front of the
//   group for his own share, sweeps his arm over the house at "humans", shrugs at "NOT sorry", Kai's battery drops to
//   1 % and dies during the laugh at the end.
import { LINES, SONG, SPEAKER } from './muzyka.js';
import { momentValues } from '../../core/sceny.js';
import { rng } from './wspolne.js';

/** moments of the "club" scene (seconds from the start of the audio; the comments say at which words – draft timings
 *  until the recording arrives; narzedzia/ujecia.mjs prints them from the timings) */
export const MOMENTY = {
  glasses: { t: 11.25, label: 'Lumi lowers her sunglasses' }, // "Hi, I'm Lumi."
  glitch: { t: 21.89, label: 'restaurant card glitches' }, // "It doesn't exist."
  timer: { t: 53.29, label: 'Tim: 10:00 timer starts' }, // after "…ten minutes."
  kaiNo: { t: 62.31, label: 'Kai says no – stage goes dark' }, // "I said no."
  lightsBack: { t: 64.5, label: 'lights come back' }, // Sunny: "You're absolutely right!"
  rollOut: { t: 73.87, label: 'Robo rolls out in front' }, // "And now… me."
  sweep: { t: 78.46, label: 'Robo sweeps the house' }, // "I roast humans…"
  shrug: { t: 80.67, label: 'Robo: NOT sorry (shrug)' }, // "And I'm NOT sorry."
  battery1: { t: 84.25, label: 'Kai: battery 1 %' },
  batteryDead: { t: 87.35, label: "Kai's screen dies" },
};

export const TALK = {
  punch: 0.45, // crowd power after a line above this = the line was a punchline
  laugh: 0.22, // crowd power above this = Robo laughs along
};

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** 0..1: in between a and b, soft edges of length e */
const window01 = (t, a, b, e = 0.3) => Math.min(ease((t - a) / e), ease((b - t) / e));

export function createTalk({ crowd, momenty = {}, params = TALK }) {
  const M = momentValues(MOMENTY, momenty);
  const P = params;
  const R = rng(34);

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

  // Robo blinks every 2–5 s
  const blinks = [];
  for (let t = 1.5; t < SONG; t += 2 + R() * 3) blinks.push(t);

  const last = LINES.at(-1);
  const hiRobo = LINES.find((l) => l.speaker === 'host' && /hi,?\s+i.?m robo/i.test(l.text));

  function lineIndex(t) {
    for (let i = 0; i < LINES.length; i++) if (t >= LINES[i].start - 0.05 && t <= LINES[i].end + 0.1) return i;
    return -1;
  }
  function lastLine(t) {
    let k = -1;
    for (let i = 0; i < LINES.length; i++) if (LINES[i].start <= t) k = i;
    return k;
  }
  /** whom the room looks at: the speaker, on a chorus whom it answers, in a gap who spoke last (null before the talk) */
  function focusAt(t) {
    const k = lastLine(t + 0.25); // a moment early – heads turn as the next one starts
    if (k < 0) return null;
    const l = LINES[k];
    return l.speaker === 'all' ? l.to : l.speaker;
  }

  /** state at t */
  function at(t) {
    const li = lineIndex(t);
    const speaker = li >= 0 ? SPEAKER[li] : null;
    const power = crowd.power(t);
    const clap = crowd.clap ? crowd.clap(t) : 0;
    const roll = ease((t - M.rollOut) / 1.7);
    return {
      line: li,
      last: lastLine(t),
      speaker,
      chorus: speaker === 'all' ? LINES[li] : null,
      focus: focusAt(t),
      punch: li >= 0 && punch()[li],
      power,
      clap,
      laughing: power > P.laugh && (!speaker || speaker === 'all') && clap < 0.5,
      glasses: ease((t - M.glasses) / 0.5),
      glitch: t >= M.glitch,
      timer: t - M.timer,
      /** Kai's "no": the stage goes dark but for one narrow spot on him */
      no: window01(t, M.kaiNo, M.lightsBack, 0.25),
      /** Robo rolls out in front of the group (0..1) and stays there */
      roll,
      /** "Hi, I'm Robo!" – the hand up */
      hand: hiRobo ? window01(t, hiRobo.start - 0.3, hiRobo.end + 0.25, 0.3) : 0,
      /** the arm sweeps over the house at "humans": 0..1 progress, `sweepK` how much the pose is on */
      sweep: ease((t - M.sweep + 0.15) / 1.5),
      sweepK: window01(t, M.sweep - 0.35, M.shrug - 0.25, 0.35),
      shrug: window01(t, M.shrug - 0.05, M.shrug + 1.1, 0.25),
      /** after the last line: the house laughs, the camera pulls back */
      outro: ease((t - last.end) / 0.8),
      battery: t < M.battery1 ? 2 : t < M.batteryDead ? 1 : 0,
      dead: ease((t - M.batteryDead) / 0.35),
      blink: blinks.some((b) => t >= b && t < b + 0.12),
    };
  }

  return { M, at, punch, focusAt };
}
