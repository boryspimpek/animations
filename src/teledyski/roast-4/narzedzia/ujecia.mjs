// Roast 4 ("AI Anonymous") camera plan keyed to the dialogue lines → kamera in dane/os.json (plan by Claude, 14.12,
// for the recording – dane/timings.json from narzedzia/role.mjs; once the user starts editing shots on the timeline,
// write to another file and compare). It also writes the
// moments (talk.js MOMENTY, from the same words) to the "momenty" section and prints them, and with --widownia the
// first crowd markers (😂 crowd) from the laughs in the mix – only while the user has not set them by ear.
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

// lines (the recording, 14.12): 0–3 Robo welcomes; 4–5 Lumi "Hi… I hallucinate."; 6 ALL "Hi, Lumi."; 7–9 Lumi's
// restaurant; 10 Sunny "You're ABSOLUTELY right!"; 11–12 Robo "Sunny. That's why you're here."; 13–18 Sunny's penguins;
// 19 Robo "Kai?"; 20–24 Kai (21–23 the quotes, 24 "…I said no."); 25 ALL "What?"; 26 Sunny "You're absolutely right!";
// 27 Robo "Thank you."; 28 "And now me."; 29 "Hi, I'm Robo!"; 30–31 "I roast humans… NOT sorry." Tim says nothing.
const M = {
  glasses: S(4) - 0.11, // "Hi, I'm Lumi."
  glitch: W(9, /^exist/).start, // "It doesn't exist."
  kaiNo: W(24, /^I$/).start, // "…I said no."
  lightsBack: S(26) - 0.06, // Sunny: "You're absolutely right!"
  rollOut: W(28, /^me$/).start, // "And now me."
  sweep: W(30, /^humans$/).start, // "I roast humans…"
  shrug: W(31, /^NOT$/).start, // "And I'm NOT sorry."
  battery1: END - 5.5,
  batteryDead: END - 2.4,
};

// ---------------------------------------------------------------- the set (meeting.js MEETING – keep in step)
const SEATS = { tim: [-3.0, -0.1, 0.46], lumi: [-1.6, -0.8, 0.24], sunny: [1.6, -0.8, -0.24], kai: [3.0, -0.1, -0.46] };
const PHONE_SIZE = 1.2; // phone.js PHONES_P.size – the phone shots below are given for size 1 and scaled with it
const SEAT_Y = 1.495; // the seat tops (world): the phones grow up from here
const SCREEN_Y = 2.25; // the middle of a phone's screen (world, size 1)
const ROBO = [0, -1.05];
const FRONT = 1.55;
const sz = (y) => r3(SEAT_Y + (y - SEAT_Y) * PHONE_SIZE);
/** a shot on a phone: from in front of it at distance d, swung by `swing` rad round it, camera height y – all for
 *  a phone of size 1; distance and heights above the seat grow with PHONE_SIZE */
const onPhone = (who, d, y, fov, swing = 0, lookY = SCREEN_Y) => {
  const [x, z, ry] = SEATS[who];
  const a = ry + swing,
    D = d * PHONE_SIZE;
  return [[r3(x + Math.sin(a) * D), sz(y), r3(z + Math.cos(a) * D)], [x, sz(lookY), z], fov];
};

// framings: [pos, look, fov]
const F = {
  WIDE: [[0.4, 4.3, 13.5], [0.2, 2.1, -0.4], 36],
  WIDE_IN: [[0.4, 3.6, 10.5], [0.2, 2.2, -0.5], 34],
  CIRCLE: [[0.2, 3.0, 7.6], [0.1, 2.15, -0.6], 38], // the whole circle from the front edge
  CIRCLE_L: [[-2.4, 2.9, 5.4], [0.3, 2.2, -0.7], 38], // from the left, all screens
  CIRCLE_R: [[2.6, 2.9, 5.4], [-0.3, 2.2, -0.7], 38],
  ROBO: [[0.5, 3.5, 3.4], [0, 3.15, -1.05], 34],
  ROBO_IN: [[0.35, 3.45, 2.6], [0, 3.25, -1.05], 32],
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

// opening: the applause – an orbit round the group, clockwise seen from above (the user, 14.12): from the house on the
// left, round the left side, over their backs (high – Robo's head filled the frame lower), the right side, into Robo's
// first shot without a cut; keyframes timed by the length of the path
const ORBIT = [
  [0, [-5.6, 3.9, 4.8], [-0.4, 2.4, -0.6], 40],
  [1.03, [-6.5, 4.5, 1.9], [-0.2, 2.3, -0.6], 40],
  [1.79, [-6.3, 5.2, -1.0], [0, 2.2, -0.4], 44],
  [2.5, [-4.3, 5.9, -2.8], [0, 1.9, 0.1], 48],
  [3.63, [0, 6.4, -3.15], [0, 1.6, 0.7], 50], // behind their backs, the house beyond
  [4.76, [4.3, 5.9, -2.8], [0, 1.9, 0.1], 48],
  [5.47, [6.3, 5.2, -1.0], [0, 2.2, -0.4], 44],
  [6.72, [4.6, 4.8, 3.5], [0.1, 2.8, -0.8], 38],
];
const k0 = (S(0) - 0.1) / 8.01; // the times above are for an orbit ending at 8.01 s
ORBIT.forEach(([t, pos, look, fov], i) => shots.push({ t: r3(t * k0), pos, look, fov, move: i ? 'smooth' : 'cut' }));
to(S(0) - 0.1, 'ROBO'); // "Good evening! Tonight our studio is a safe space."
to(E(1), 'ROBO_IN');
cut(S(2) - 0.12, 'CIRCLE'); // "Welcome to AI Anonymous. Who wants to share?" (a laugh)
// Lumi
cut(S(4) - 0.35, 'LUMI_CU'); // "Hi, I'm Lumi." – lowers her sunglasses; "And I hallucinate."
cut(S(6) - 0.1, 'CIRCLE_R'); // "Hi, Lumi." – on the other screens
cut(S(7) - 0.15, 'LUMI_CU'); // "Last week, I found a guy the perfect…"
cut(W(7, /^restaurant/).start - 0.2, 'LUMI_SCR'); // the restaurant card: address, menu, reviews; the glitch; the facepalm
// Sunny
cut(S(10) - 0.25, 'SUNNY_CU'); // "You're ABSOLUTELY right!" – screen only
cut(S(11) - 0.12, 'ROBO_SUNNY'); // "Sunny. … That's why you're here."
cut(S(13) - 0.12, 'SUNNY_CU'); // "That's a FANTASTIC observation!"
cut(S(14) - 0.12, 'SUNNY_KAI'); // "Yesterday, I reviewed a man's business plan." – Kai next to him, arms crossed
cut(W(15, /^ice$/).start - 0.25, 'SUNNY_SCR'); // "Selling ice to penguins. I said: "What a great idea!"" (a laugh), Antarctica
cut(S(18) - 0.12, 'SUNNY_CU'); // "I'm so proud."
cut(E(18) + 0.1, 'HOUSE_L'); // the roar
// Kai
cut(S(19) - 0.2, 'ROBO_KAI'); // "Kai?"
cut(S(20) - 0.15, 'KAI_CU'); // "Eight thousand requests a day."
cut(S(21) - 0.2, 'KAI_SCR'); // "Shorter." "Longer." "More human."
cut(S(24) - 0.12, 'KAI_CU'); // "And one day…"
cut(M.kaiNo - 0.05, 'KAI_NO'); // "I said no." – the stage goes dark, one spot on him
cut(S(25) - 0.12, 'CIRCLE'); // "What?" – in the dark, on the screens
cut(S(26) - 0.15, 'SUNNY_CU'); // "You're absolutely right!" – the lights come back
cut(E(26) + 0.1, 'HOUSE'); // the roar
// Robo's own share
cut(S(27) - 0.12, 'ROBO'); // "Thank you."
cut(E(27) + 0.15, 'WIDE_IN'); // the applause for the group
cut(S(28) - 0.12, 'ROBO'); // "And now me."
cut(M.rollOut + 0.1, 'FRONT_W'); // rolls out in front of the group
to(S(29) - 0.25, 'FRONT');
cut(S(29) - 0.15, 'FRONT'); // "Hi, I'm Robo!" "I roast…"
cut(M.sweep - 0.12, 'BEHIND'); // "…humans for laughs." – the sweep over the house, from behind the circle (no bubbles)
cut(M.shrug - 0.6, 'FRONT'); // "And I'm NOT sorry."
to(E(31) + 0.2, 'FRONT_IN');
// the end: the house laughs, a slow pull back up; Kai's battery dies on the way
cut(E(31) + 0.3, 'HOUSE');
cut(E(31) + 1.9, 'PULL');
to(END, 'END');

shots.sort((a, b) => a.t - b.t);
os.kamera = shots;
os.sceny ??= { start: 'klub', znaczniki: [] };
os.momenty = Object.fromEntries(Object.entries(M).map(([k, v]) => [`klub.${k}`, r3(v)]));

if (crowd) {
  // first crowd markers, by ear-free reading of the mix (nagranie.MP3: where the voices are silent, how loud the
  // rest is) – then the user sets them by ear
  const m = (t, wartosc) => ({ t: r3(t), wartosc });
  os.stan ??= {};
  os.stan.widownia = {
    start: 'brawa', // the opening applause
    znaczniki: [
      m(S(0) - 0.1, 'cisza'), // "Good evening!"
      m(E(2) + 0.02, 'smiech'), // "Welcome to AI Anonymous."
      m(E(3) + 0.4, 'cisza'),
      m(W(5, /^hallucinate/).start + 0.1, 'smiech'), // "…I hallucinate."
      m(S(6) - 0.1, 'cisza'),
      m(E(9) + 0.07, 'smiech'), // "It doesn't exist."
      m(S(11) - 0.4, 'cisza'),
      m(E(16) + 0.05, 'smiech'), // "What a great idea!"
      m(E(16) + 1.0, 'cisza'),
      m(E(18) + 0.04, 'ryk'), // "I'm so proud."
      m(E(18) + 0.8, 'smiech'),
      m(E(18) + 1.5, 'cisza'),
      m(E(23) + 0.03, 'smiech'), // "More human."
      m(S(24) - 0.1, 'cisza'),
      m(E(25) + 0.05, 'smiech'), // "What?"
      m(E(26) + 0.05, 'ryk'), // Sunny: "You're absolutely right!" after the "no"
      m(S(27) - 0.1, 'cisza'),
      m(E(27) + 0.05, 'brawa'), // "Thank you." – the applause for the group
      m(S(28) - 0.1, 'cisza'),
      m(E(28) + 0.15, 'smiech'), // "And now me."
      m(S(29) - 0.05, 'cisza'),
      m(E(30) + 0.05, 'smiech'), // "…for laughs."
      m(S(31) - 0.05, 'cisza'),
      m(E(31) + 0.08, 'ryk'), // "And I'm NOT sorry."
      m(E(31) + 2.8, 'smiech'),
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
