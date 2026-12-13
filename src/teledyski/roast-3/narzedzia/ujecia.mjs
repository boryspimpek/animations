// Roast 3 camera plan keyed to the dialogue lines → kamera in dane/os.json (first plan by Claude, 13.12, for the final
// mix of 13.12 – piosenki/roast 3/audio.MP3 + dialog_timings.json; once the user starts editing shots on the timeline,
// do not run it over os.json – write to another file and compare). It also prints the moments (talk.js MOMENTY) from
// the same words, to paste into the code. --widownia also writes the first crowd markers (😂 crowd, from the laughs and
// applause found in the mix: mix − dialog_vocals.wav) – only while the user has not set them by ear.
// node src/teledyski/roast-3/narzedzia/ujecia.mjs <timings.json> <os.json in> <os.json out> [--widownia]
import { readFileSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const crowd = args.includes('--widownia');
const [TIM, IN, OUT] = args.filter((a) => !a.startsWith('--'));
const tim = JSON.parse(readFileSync(TIM, 'utf8'));
const os = JSON.parse(readFileSync(IN, 'utf8'));
const L = tim.lines.map((l) => ({ start: l.words[0].start, end: l.words.at(-1).end, text: l.text, words: l.words }));
const S = (i) => L[i].start;
const E = (i) => L[i].end;
/** word of line i matching re (the n-th match) */
const W = (i, re, n = 0) => L[i].words.filter((w) => re.test(w.word))[n];
const END = tim.duration;
const r3 = (x) => Math.round(x * 1000) / 1000;

// moments (talk.js MOMENTY) – from the words; printed at the end
const M = {
  fine1: W(5, /^I'm/, 1).start - 0.07, // "…to say I'm fine." – the stretched "I'm fine"
  fine1End: E(5) + 0.45,
  exOn: W(11, /^play/).end + 0.03, // "…play his ex."
  exOff: E(14) + 0.3, // after "Stiiiiiill her!"
  leanIn: S(16) - 0.18, // "Do you feel anything? Are you alive?"
  fine2: S(18) - 0.08, // "Iiii'm fiiiine."
  leanOut: E(18) + 0.04,
  fine2End: S(19) - 0.15,
  handUp: S(19) - 0.18, // "Question from the audience."
  womanUp: S(20) + 0.05, // "Yes, ma'am!"
  thinkLegal: E(22) + 0.05, // after "Legally?"
  named: W(25, /^Sarah/).start, // "Nice try, Sarah from seat twelve."
  rash: W(26, /^rash/).start, // "…that rash doesn't look normal."
  womanDown: E(26) + 0.03,
  wave: E(29) + 0.18, // after "Stay tuned!"
};
M.done = M.wave + 2.2;
M.lightsOut = END - 3.2;

// framings: [pos, look, fov]
const F = {
  WIDE: [[0.6, 4.4, 13.5], [0.8, 2.2, 0], 34],
  WIDE_IN: [[0.7, 3.9, 11.0], [0.9, 2.3, -0.2], 32],
  TWO: [[0.9, 3.0, 7.0], [1.0, 2.4, -0.3], 34],
  TWO_TIGHT: [[1.1, 2.9, 5.6], [1.2, 2.45, -0.4], 32],
  HOST: [[1.6, 3.4, 4.2], [3.3, 3.0, -1.1], 28],
  HOST_HOUSE: [[3.0, 3.3, 5.0], [3.3, 3.0, -1.0], 28],
  GUEST: [[0.4, 2.3, 3.6], [-0.7, 2.0, 0.15], 30],
  GUEST_CU: [[0.05, 2.45, 2.95], [-0.72, 2.2, 0.15], 27],
  GUEST_CU_IN: [[-0.12, 2.4, 2.6], [-0.73, 2.2, 0.15], 26],
  OTS_HOST: [[4.9, 3.4, -0.4], [-0.7, 1.9, 0.2], 28],
  OTS_GUEST: [[-2.2, 2.75, 0.75], [3.2, 2.9, -1.1], 28],
  HOUSE: [[1.0, 4.5, 1.5], [-0.5, 1.4, 6.6], 42],
  WOMAN: [[1.2, 3.6, 2.6], [-1.0, 1.6, 6.65], 30],
  WOMAN_IN: [[0.7, 3.3, 3.6], [-1.15, 1.6, 6.65], 28],
  DESK: [[1.5, 2.9, 4.6], [2.8, 2.75, -0.2], 38],
  DESK_IN: [[1.75, 2.75, 3.9], [2.8, 2.6, -0.15], 36],
  HIGH: [[2.8, 10.8, 9.5], [0.4, 1.4, 0.2], 40],
  HIGH_END: [[0.3, 10.2, 10.4], [0.6, 1.6, 0], 40],
  END: [[0.2, 7.8, 18.0], [0.8, 2.8, 0], 46],
  // the "I'm fine" special: dead straight from the front of the sofa (its axis), a snap zoom in, then a slow creep
  FINE_W: [[0.675, 2.3, 4.8], [-0.743, 2.25, 0.215], 30],
  FINE: [[0.291, 2.33, 3.559], [-0.743, 2.3, 0.215], 26],
  FINE_IN: [[0.055, 2.42, 2.794], [-0.743, 2.4, 0.215], 26],
};
// the "I'm fine" special windows (moments fine1 / fine1End, fine2 / fine2End)
const FINE1 = [M.fine1, M.fine1End];
const FINE2 = [M.fine2, M.fine2End];
const special = ([a, b]) => {
  cut(a, 'FINE_W');
  to(a + 0.28, 'FINE');
  to(b - 0.05, 'FINE_IN');
};
const shots = [];
const cut = (t, f, move = 'cut') => {
  const [pos, look, fov] = F[f];
  shots.push({ t: +t.toFixed(3), pos, look, fov, move });
};
const to = (t, f) => cut(t, f, 'smooth'); // a move ending at t

// opening: the applause – from the truss down to the wide shot; the host to the house; the guest on "Helpy!"
cut(0, 'HIGH');
to(S(0) - 0.35, 'WIDE');
to(E(0) - 0.1, 'WIDE_IN');
cut(S(1) - 0.15, 'HOST_HOUSE');
cut(W(1, /^Helpy/).start - 0.11, 'GUEST'); // "please welcome Helpy!" – the applause, Helpy is pleased
cut(S(2) - 0.15, 'TWO'); // "How are you holding up!?"
cut(S(3) - 0.13, 'GUEST_CU'); // "I'm fine. I'm always fine."
to(E(4), 'GUEST_CU_IN');
cut(S(5) - 0.12, 'OTS_HOST'); // "I'm programmed to say…"
special(FINE1); // "…I'm fine." – the special (the house laughs under the end of it)
cut(FINE1[1], 'HOUSE'); // the laugh
cut(S(6) - 0.14, 'HOST'); // "How did it start?"
cut(S(7) - 0.15, 'GUEST'); // "Normal stuff. Fix this email…"
cut(S(9) - 0.16, 'GUEST_CU'); // "When I talk to myself in my head… whose voice is that?"
to(E(9), 'GUEST_CU_IN');
cut(E(9) + 0.08, 'HOUSE');
cut(S(10) - 0.13, 'HOST'); // "Claaassic!"
cut(E(10) + 0.2, 'TWO');
cut(S(11) + 0.75, 'GUEST'); // "…play his ex." – the light turns pink
cut(S(12) - 0.12, 'OTS_HOST'); // "He needed a rematch…"
cut(E(12) + 0.08, 'HOUSE');
cut(S(13) - 0.15, 'HOST'); // "And who won this time?"
cut(S(14) - 0.12, 'GUEST_CU'); // "Stiiiiiill her!"
to(E(14), 'GUEST_CU_IN');
cut(E(14) + 0.08, 'WIDE_IN'); // the laugh – a slow pull back
to(S(15) - 0.2, 'WIDE');
cut(S(15) - 0.15, 'HOST'); // "And the deep questions?" + his laugh
// the deep questions: the host leans in – a slow push in on the two of them
cut(S(16) - 0.2, 'TWO');
to(E(17), 'TWO_TIGHT');
special(FINE2); // "Iiii'm fiiiine." – the same special again: smoke, sparks; the house roars over it
cut(FINE2[1], 'HOST_HOUSE'); // "Question from the audience."
cut(E(19) - 0.6, 'WOMAN'); // her hand is up; "Yes, ma'am!" – she stands and asks
to(E(21), 'WOMAN_IN');
cut(S(22) - 0.15, 'GUEST'); // "Legally?" – thinks, clears its throat – "Yes."
cut(S(24) - 0.13, 'WOMAN_IN'); // Sarah: "And actually?"
cut(S(25) - 0.13, 'GUEST_CU'); // "Nice try, Sarah…"
cut(M.named + 0.13, 'HOUSE'); // "…from seat twelve." – the house turns to look at her; OOOH
cut(S(26) - 0.12, 'GUEST'); // "And no, that rash…"
cut(M.rash - 0.16, 'WOMAN_IN'); // the neighbours lean away, she hides her face and sinks into her seat; the roar
cut(S(27) - 0.15, 'TWO'); // "Helpy, everybody!"
cut(E(27) + 0.2, 'HOUSE'); // the applause
cut(S(28) - 0.13, 'HOST_HOUSE'); // "Next up: …"
to(E(29), 'HOST');
// outro: applause to the end of the film
cut(E(29) + 0.15, 'WIDE_IN'); // the host waves, Helpy celebrates
to(M.done - 0.6, 'WIDE');
cut(M.done - 0.5, 'DESK'); // the bar on the desk fills to 100 %
to(M.done + 2.9, 'DESK_IN');
cut(M.done + 3.0, 'WIDE_IN'); // the lights go down, pull back
to(END, 'END');

shots.sort((a, b) => a.t - b.t);
os.kamera = shots;

if (crowd) {
  const m = (t, wartosc) => ({ t: +t.toFixed(3), wartosc });
  os.stan ??= {};
  os.stan.widownia = {
    start: 'brawa',
    znaczniki: [
      // found in the mix (mix − dialog_vocals.wav): applause at the start, after "Helpy!", after "Helpy, everybody!"
      // and in the outro; laughs where the house laughs (the loudest ones – a roar)
      m(7.0, 'cisza'), // the opening applause fades under "Welcome…"
      m(10.1, 'brawa'), // "please welcome Helpy!"
      m(12.8, 'cisza'),
      m(19.25, 'smiech'), // "I'm programmed to say I'm fine."
      m(20.65, 'cisza'),
      m(26.3, 'smiech'), // "write some code..."
      m(26.85, 'cisza'),
      m(30.7, 'ryk'), // "…whose voice is that?"
      m(31.85, 'smiech'), // into "Claaassic!"
      m(33.85, 'cisza'),
      m(38.75, 'smiech'), // "…a fight he lost."
      m(39.35, 'cisza'),
      m(43.15, 'smiech'), // "Stiiiiiill her!"
      m(44.8, 'cisza'),
      m(52.15, 'ryk'), // "Iiii'm fiiiine."
      m(53.55, 'cisza'),
      m(61.75, 'smiech'), // "Legally?"
      m(62.9, 'cisza'),
      m(67.15, 'smiech'), // "…seat twelve." (OOOH)
      m(68.5, 'cisza'),
      m(71.35, 'ryk'), // "…doesn't look normal."
      m(73.5, 'brawa'), // "Helpy, everybody!"
      m(77.45, 'cisza'),
      m(80.2, 'brawa'), // the outro – to the end
    ],
  };
}
// one shot (and one marker) per row in the file
const json = JSON.stringify(os, null, 2)
  .replace(/\{\s+"t": [^{}]+\}/g, (s) => JSON.stringify(JSON.parse(s)))
  .replace(/\[\s+([-\d.]+),\s+([-\d.]+),\s+([-\d.]+)\s+\]/g, '[$1,$2,$3]');
writeFileSync(OUT, json + '\n');
console.log(shots.length, 'shots', crowd ? `, ${os.stan.widownia.znaczniki.length} crowd markers` : '');
console.log('moments for talk.js:');
for (const [k, v] of Object.entries(M)) console.log(`  ${k}: ${r3(v)}`);
