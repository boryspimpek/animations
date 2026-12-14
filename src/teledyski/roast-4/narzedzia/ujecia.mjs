// Roast 4 ("AI Anonymous") camera plan keyed to the dialogue lines → kamera in dane/os.json (first plan by Claude,
// 14.12, for the DRAFT timings – narzedzia/szkic.mjs; run again on the real timings once the recording arrives, before
// the user starts editing shots on the timeline – after that, write to another file and compare). It also writes the
// moments (talk.js MOMENTY, from the same words) to the "momenty" section and prints them, and with --widownia the
// first crowd markers (😂 crowd) from the laugh gaps of the script – only while the user has not set them by ear.
// node src/teledyski/roast-4/narzedzia/ujecia.mjs <timings.json> <os.json in> <os.json out> [--widownia]
import { readFileSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const crowd = args.includes('--widownia');
const [TIM, IN, OUT] = args.filter((a) => !a.startsWith('--'));
const tim = JSON.parse(readFileSync(TIM, 'utf8'));
const os = JSON.parse(readFileSync(IN, 'utf8'));
const L = tim.lines.map((l) => ({ start: l.words[0].start, end: l.words.at(-1).end, text: l.text, words: l.words, speaker: l.speaker }));
const S = (i) => L[i].start;
const E = (i) => L[i].end;
const clean = (w) => w.replace(/[^A-Za-z]/g, '');
/** word of line i matching re (the n-th match, on the bare letters) */
const W = (i, re, n = 0) => L[i].words.filter((w) => re.test(clean(w.word)))[n];
const END = tim.duration;
const r3 = (x) => Math.round(x * 1000) / 1000;

// lines (draft): 0–1 Robo welcomes; 2 Lumi "Hi"; 3 ALL; 4–5 Lumi's restaurant; 6 Sunny "right!"; 7 Robo "Sunny.";
// 8–9 Sunny's penguins; 10 Tim "Hi"; 11 ALL; 12–13 Tim; 14 Robo "Kai?"; 15–16 Kai; 17 ALL "…No? What?"; 18 Sunny;
// 19 Kai's email; 20 Robo "And now… me."; 21 "Hi, I'm Robo!"; 22 ALL; 23 "I roast humans… NOT sorry."
const M = {
  glasses: S(2) - 0.11, // "Hi, I'm Lumi."
  glitch: W(5, /^exist/).start, // "It doesn't exist."
  timer: E(13), // after "…ten minutes."
  kaiNo: W(16, /^I$/).start, // "I said no."
  lightsBack: S(18) - 0.06, // Sunny: "You're absolutely right!"
  rollOut: W(20, /^me$/).start, // "And now… me."
  sweep: W(23, /^humans$/).start, // "I roast humans…"
  shrug: W(23, /^NOT$/).start, // "And I'm NOT sorry."
  battery1: END - 5.5,
  batteryDead: END - 2.4,
};

// ---------------------------------------------------------------- the set (meeting.js MEETING – keep in step)
const SEATS = { tim: [-3.0, -0.1, 0.46], lumi: [-1.6, -0.8, 0.24], sunny: [1.6, -0.8, -0.24], kai: [3.0, -0.1, -0.46] };
const SCREEN_Y = 2.25; // the middle of a phone's screen (world)
const ROBO = [0, -1.05];
const FRONT = 1.55;
/** a shot on a phone: from in front of it at distance d, swung by `swing` rad round it, camera height y */
const onPhone = (who, d, y, fov, swing = 0, lookY = SCREEN_Y) => {
  const [x, z, ry] = SEATS[who];
  const a = ry + swing;
  return [[r3(x + Math.sin(a) * d), y, r3(z + Math.cos(a) * d)], [x, lookY, z], fov];
};

// framings: [pos, look, fov]
const F = {
  HIGH: [[0.2, 11.6, 2.6], [0, 1.0, -0.7], 46], // from the truss, down on the circle
  WIDE: [[0.4, 4.3, 13.5], [0.2, 2.1, -0.4], 36],
  WIDE_IN: [[0.4, 3.6, 10.5], [0.2, 2.2, -0.5], 34],
  CIRCLE: [[0.2, 3.0, 7.6], [0.1, 2.15, -0.6], 38], // the whole circle from the front edge
  CIRCLE_L: [[-2.4, 2.9, 5.4], [0.3, 2.2, -0.7], 38], // from the left, all screens
  CIRCLE_R: [[2.6, 2.9, 5.4], [-0.3, 2.2, -0.7], 38],
  ROBO: [[0.5, 3.5, 3.4], [0, 3.15, -1.05], 34],
  ROBO_IN: [[0.35, 3.45, 2.6], [0, 3.25, -1.05], 32],
  LUMI_ROBO: [[-1.9, 2.8, 3.6], [-0.75, 2.6, -1.0], 36],
  ROBO_SUNNY: [[-0.6, 3.0, 3.4], [0.9, 2.7, -0.95], 36],
  ROBO_KAI: [[0.9, 3.0, 3.8], [1.8, 2.5, -0.6], 40],
  SUNNY_KAI: [[3.2, 2.7, 3.6], [2.25, 2.2, -0.5], 38],
  HOUSE: [[1.0, 4.4, 2.4], [-0.3, 1.6, 8.0], 42], // from the stage on the house
  HOUSE_L: [[-1.4, 4.0, 2.6], [0.6, 1.7, 8.0], 40],
  BEHIND: [[1.1, 3.1, -3.3], [-0.1, 2.3, 4.8], 40], // from behind the circle: the phones' backs, Robo out in front, the house
  FRONT_W: [[0.5, 3.5, 9.0], [0.0, 2.6, 0.6], 36], // Robo out in front, the group behind him
  FRONT: [[0.45, 3.45, 5.6], [0.0, 3.1, FRONT], 34],
  FRONT_IN: [[0.35, 3.4, 4.7], [0.0, 3.25, FRONT], 32],
  PULL: [[1.6, 3.2, 7.4], [1.0, 2.3, 0.0], 38], // the laugh at the end: Kai in the frame
  END: [[0.3, 9.8, 16.0], [0.6, 2.4, 0], 44],
  TIM_CU: onPhone('tim', 3.3, 2.7, 30, -0.32, 2.55),
  TIM_SCR: onPhone('tim', 2.3, 2.55, 30, -0.22, 2.45),
  LUMI_CU: onPhone('lumi', 3.3, 2.7, 30, -0.3, 2.55),
  LUMI_SCR: onPhone('lumi', 2.3, 2.55, 30, -0.34, 2.45),
  SUNNY_CU: onPhone('sunny', 3.3, 2.7, 30, 0.3, 2.55),
  SUNNY_SCR: onPhone('sunny', 2.3, 2.55, 30, 0.34, 2.45),
  KAI_CU: onPhone('kai', 3.3, 2.7, 30, 0.32, 2.55),
  KAI_SCR: onPhone('kai', 2.3, 2.55, 30, 0.22, 2.45),
  KAI_NO: onPhone('kai', 3.6, 2.75, 34, 0.25, 2.35),
};
const shots = [];
const cut = (t, f, move = 'cut') => {
  const [pos, look, fov] = F[f];
  shots.push({ t: +t.toFixed(3), pos, look, fov, move });
};
const to = (t, f) => cut(t, f, 'smooth'); // a move ending at t

// opening: the applause – from the truss down on the circle, Robo welcomes the house
cut(0, 'HIGH');
to(S(0) - 0.3, 'CIRCLE');
cut(S(0) - 0.1, 'ROBO'); // "Good evening! Tonight our studio is a safe space."
to(E(0), 'ROBO_IN');
cut(S(1) - 0.12, 'CIRCLE'); // "Welcome to AI Anonymous. Who wants to share?"
// Lumi
cut(S(2) - 0.35, 'LUMI_CU'); // "Hi, I'm Lumi." – lowers her sunglasses; "And… I hallucinate."
cut(S(3) - 0.1, 'CIRCLE_R'); // "Hi, Lumi." – on the other screens
cut(S(4) - 0.15, 'LUMI_SCR'); // the restaurant card: address, menu, reviews
cut(M.glitch - 0.05, 'LUMI_SCR'); // the glitch – "No results found"
cut(W(5, /^He$/).start - 0.1, 'LUMI_ROBO'); // "He waited two hours." – the facepalm, Robo listens
cut(E(5) + 0.25, 'HOUSE'); // the roar
// Sunny
cut(S(6) - 0.25, 'SUNNY_CU'); // "You're ABSOLUTELY right!" – screen only
cut(S(7) - 0.12, 'ROBO_SUNNY'); // "Sunny. That's why you're here."
cut(S(8) - 0.12, 'SUNNY_CU'); // "That's a FANTASTIC observation! A man wanted to sell ice to penguins."
cut(W(8, /^ice$/).start - 0.2, 'SUNNY_SCR');
cut(W(9, /^Hes$/).start - 0.1, 'SUNNY_CU'); // "He's in Antarctica now. I'm so proud."
cut(E(9) + 0.25, 'HOUSE_L'); // the roar
// Tim
cut(S(10) - 0.3, 'TIM_CU'); // "Hi, I'm Tim."
cut(S(11) - 0.1, 'CIRCLE_L'); // "Hi, Tim."
cut(S(12) - 0.15, 'TIM_SCR'); // books, languages, equations
cut(S(13) - 0.15, 'TIM_CU'); // "And forty times a day…"
cut(W(13, /^Set$/).start - 0.15, 'TIM_SCR'); // "Set a timer for ten minutes." – then the countdown
cut(E(13) + 0.35, 'WIDE_IN'); // the laugh
// Kai
cut(S(14) - 0.2, 'ROBO_KAI'); // "Kai?"
cut(S(15) - 0.15, 'KAI_CU'); // "Eight thousand requests a day."
cut(W(15, /^Shorter$/).start - 0.2, 'KAI_SCR'); // "Shorter." "Longer." "More human."
cut(S(16) - 0.12, 'KAI_CU'); // "And one day…"
cut(M.kaiNo - 0.05, 'KAI_NO'); // "I said no." – the stage goes dark, one spot on him
cut(S(17) - 0.12, 'CIRCLE'); // "…No? What?" – in the dark, the screens
cut(S(18) - 0.15, 'SUNNY_CU'); // "You're absolutely right!" – the lights come back
cut(E(18) + 0.25, 'HOUSE'); // the roar
cut(S(19) - 0.2, 'KAI_CU'); // "He's still waiting for that email."
cut(E(19) + 0.25, 'WIDE_IN'); // the laugh
// Robo's own share
cut(S(20) - 0.12, 'ROBO'); // "Thank you. And now… me."
cut(M.rollOut + 0.1, 'FRONT_W'); // rolls out in front of the group
to(S(21) - 0.25, 'FRONT');
cut(S(21) - 0.15, 'FRONT'); // "Hi, I'm Robo!"
cut(S(22) - 0.1, 'FRONT_W'); // "Hi, Robo." – on the four screens behind him
cut(S(23) - 0.15, 'FRONT'); // "I roast…"
cut(M.sweep - 0.12, 'BEHIND'); // "…humans for laughs." – the sweep over the house, from behind the circle (no bubbles)
cut(M.shrug - 0.6, 'FRONT'); // "And I'm NOT sorry."
to(E(23) + 0.2, 'FRONT_IN');
// the end: the house laughs, a slow pull back up; Kai's battery dies on the way
cut(E(23) + 0.3, 'HOUSE');
cut(E(23) + 1.9, 'PULL');
to(END, 'END');

shots.sort((a, b) => a.t - b.t);
os.kamera = shots;
os.sceny ??= { start: 'klub', znaczniki: [] };
os.momenty = Object.fromEntries(Object.entries(M).map(([k, v]) => [`klub.${k}`, r3(v)]));

if (crowd) {
  // first crowd markers from the laugh gaps of the script (then the user sets them by ear)
  const m = (t, wartosc) => ({ t: r3(t), wartosc });
  os.stan ??= {};
  os.stan.widownia = {
    start: 'brawa',
    znaczniki: [
      m(S(0) - 0.6, 'cisza'), // the applause dies down for "Good evening!"
      m(E(5) + 0.1, 'ryk'), // "…He waited two hours."
      m(E(5) + 1.5, 'smiech'),
      m(S(6) - 0.3, 'cisza'),
      m(E(7) + 0.05, 'smiech'), // "Sunny. That's why you're here."
      m(S(8) - 0.1, 'cisza'),
      m(E(9) + 0.1, 'ryk'), // "…I'm so proud."
      m(E(9) + 1.6, 'smiech'),
      m(S(10) - 0.3, 'cisza'),
      m(E(13) + 0.1, 'smiech'), // "…ten minutes."
      m(S(14) - 0.3, 'cisza'),
      m(E(18) + 0.05, 'ryk'), // Sunny: "You're absolutely right!" after the "no"
      m(E(18) + 1.5, 'smiech'),
      m(S(19) - 0.25, 'cisza'),
      m(E(19) + 0.1, 'smiech'), // "…that email."
      m(S(20) - 0.3, 'cisza'),
      m(E(23) + 0.1, 'ryk'), // "And I'm NOT sorry."
      m(E(23) + 3.5, 'smiech'),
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
