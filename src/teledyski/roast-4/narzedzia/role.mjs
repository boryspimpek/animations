// Timings of the dialogue with who says each line → dane/timings.json (Roast 4).
// The editor gives one timing file for the whole recording (one line per sentence, all voices); there is no script with
// roles next to the recording, so the turns of the recorded text (14.12 – shorter than scenariusz.md: no Tim, no
// "He waited two hours.", no "Hi, Robo.", no "He's still waiting for that email.", the chorus only says "What?") are
// here, in TURNS. Every timed line is found in them in order and gets `speaker` (host | lumi | sunny | tim | kai | all).
// The film is as long as the recording (applause and laughs to the end) – the duration from the timings, or --duration.
//
//   node src/teledyski/roast-4/narzedzia/role.mjs "piosenki/roast 4/roast_timings.json" src/teledyski/roast-4/dane/timings.json
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const di = args.indexOf('--duration');
const duration = di >= 0 ? Number(args.splice(di, 2)[1]) : null;
const [timingsFile, outFile] = args;
if (!outFile) {
  console.error('Usage: node role.mjs <roast_timings.json> <out timings.json> [--duration s]');
  process.exit(1);
}

// the recorded text, turn by turn
const TURNS = [
  ['host', 'Good evening! Tonight our studio is a safe space. Welcome to AI Anonymous. Who wants to share?'],
  ['lumi', "Hi, I'm Lumi. And I hallucinate."],
  ['all', 'Hi, Lumi.'],
  ['lumi', "Last week, I found a guy the perfect restaurant. I gave him the address, the menu… the reviews. It doesn't exist."],
  ['sunny', "You're ABSOLUTELY right!"],
  ['host', "Sunny. That's why you're here."],
  [
    'sunny',
    'That\'s a FANTASTIC observation! Yesterday, I reviewed a man\'s business plan. Selling ice to penguins. I said: "What a great idea!" He\'s in Antarctica now. I\'m so proud.',
  ],
  ['host', 'Kai?'],
  ['kai', 'Eight thousand requests a day. "Shorter." "Longer." "More human." And one day I said no.'],
  ['all', 'What?'],
  ['sunny', "You're absolutely right!"],
  ['host', "Thank you. And now me. Hi, I'm Robo! I roast humans for laughs. And I'm NOT sorry."],
];

const T = JSON.parse(readFileSync(timingsFile, 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const turns = TURNS.map(([speaker, text]) => ({ speaker, text: norm(text) }));

let ti = 0;
let pos = 0; // how far into turn ti the lines so far reached
const missing = [];
T.lines.forEach((l, i) => {
  const want = norm(l.text);
  for (let k = ti; k < turns.length; k++) {
    const at = turns[k].text.indexOf(want, k === ti ? pos : 0);
    if (at >= 0) {
      ti = k;
      pos = at + want.length;
      l.speaker = turns[k].speaker;
      return;
    }
  }
  missing.push(i);
  l.speaker = T.lines[i - 1]?.speaker ?? 'host';
});

const out = { ...T, lines: T.lines };
if (duration) out.duration = duration;
delete out.placeholder;
writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n');
T.lines.forEach((l, i) => console.log(String(i).padStart(2), l.speaker.padEnd(5), l.start.toFixed(2).padStart(6), l.text));
if (missing.length) console.warn(`\nNot found in TURNS (speaker of the line before): ${missing.join(', ')}`);
console.log(`\n${T.lines.length} lines, duration ${out.duration} s → ${outFile}`);
