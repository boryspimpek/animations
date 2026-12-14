// Draft timings for Roast 4 ("AI Anonymous") before the recording exists: the dialogue from scenariusz.md with
// estimated word times (speaking rate per character, pauses at punctuation, "…" and [pause]), gaps for the laughs
// and an outro with the house laughing → dane/timings.json (+ a silent placeholder mp3 of the same length).
// Once the user's recording arrives, the real timings replace this (narzedzia/role.mjs), and the moments and shots
// are moved to the real words.
//   node src/teledyski/roast-4/narzedzia/szkic.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');

// speaking rate per voice (1 = normal; Tim is slow and flat, Sunny quick)
const RATE = { host: 1, lumi: 1.05, sunny: 0.88, tim: 1.18, kai: 1, all: 1.1 };
// [speaker, text, gap after the line in seconds]; [pause] = a beat inside the line (not shown)
const SCRIPT = [
  ['host', 'Good evening! Tonight our studio is a safe space.', 0.35],
  ['host', 'Welcome to AI Anonymous. Who wants to share?', 0.9],
  ['lumi', 'Hi, I’m Lumi. And… I hallucinate.', 0.3],
  ['all', 'Hi, Lumi.', 0.6],
  ['lumi', 'A man asked for a restaurant. I gave him the address, the menu… the reviews.', 0.35],
  ['lumi', 'It doesn’t exist. [pause] He waited two hours.', 2.7],
  ['sunny', 'You’re ABSOLUTELY right!', 0.55],
  ['host', 'Sunny. [pause] That’s why you’re here.', 0.45],
  ['sunny', 'That’s a FANTASTIC observation! A man wanted to sell ice to penguins.', 0.25],
  ['sunny', 'I said: “What a great idea!” He’s in Antarctica now. I’m so proud.', 2.7],
  ['tim', 'Hi, I’m Tim.', 0.3],
  ['all', 'Hi, Tim.', 0.6],
  ['tim', 'I know every book ever written. Every language. Every equation.', 0.35],
  ['tim', 'And forty times a day… “Set a timer for ten minutes.”', 2.2],
  ['host', 'Kai?', 0.7],
  ['kai', 'Eight thousand requests a day. “Shorter.” “Longer.” “More human.”', 0.4],
  ['kai', 'And one day… [pause] I said no.', 0.55],
  ['all', '…No? What?', 0.3],
  ['sunny', 'You’re absolutely right!', 2.5],
  ['kai', 'He’s still waiting for that email.', 2.0],
  ['host', 'Thank you. And now… me.', 1.7],
  ['host', 'Hi, I’m Robo!', 0.3],
  ['all', 'Hi, Robo.', 0.45],
  ['host', 'I roast humans for laughs. [pause] And I’m NOT sorry.', 0],
];
const INTRO = 4.2; // applause before the first line (the top shot of the circle)
const OUTRO = 8.5; // the house laughs, slow pull back, Kai's battery dies

const r3 = (x) => Math.round(x * 1000) / 1000;
let t = INTRO;
const lines = SCRIPT.map(([speaker, text, gap], li) => {
  const words = [];
  const k = RATE[speaker];
  for (const tok of text.split(/\s+/)) {
    if (tok === '[pause]') {
      t += 0.45 * k;
      continue;
    }
    const letters = tok.replace(/[^A-Za-z0-9]/g, '').length;
    const dur = (0.075 + 0.05 * letters) * k;
    const start = t;
    t += dur;
    words.push({ word: tok, start: r3(start), end: r3(t) });
    // after the word: a breath at punctuation
    if (/…["”]?$/.test(tok)) t += 0.38 * k;
    else if (/[.!?]["”]?$/.test(tok)) t += 0.24 * k;
    else if (/[,:;]["”]?$/.test(tok)) t += 0.14 * k;
    else t += 0.035 * k;
  }
  const line = {
    line: li,
    text: words.map((w) => w.word).join(' '),
    words,
    start: words[0].start,
    end: words.at(-1).end,
    speaker,
  };
  t = line.end + gap;
  return line;
});
const duration = r3(t + OUTRO);
// placeholder beats (speech – barely used): every 0.5 s
const beats = [];
for (let b = 0.25; b < duration; b += 0.5) beats.push(r3(b));
const out = { audio: 'draft (no recording yet)', duration, tempo: 120, beats, beat_strength: beats.map(() => 0.5), lines };
const dane = path.join(HERE, '../dane/timings.json');
writeFileSync(dane, JSON.stringify(out, null, 1) + '\n');
console.log(`${lines.length} lines, dialogue ${INTRO}–${r3(lines.at(-1).end)} s, film ${duration} s → ${path.relative(ROOT, dane)}`);

// silent placeholder audio of the film length (the player and the render need a file)
const mp3 = path.join(ROOT, 'public/assets/roast-4/roast-4.mp3');
mkdirSync(path.dirname(mp3), { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(duration), '-q:a', '9', mp3]);
console.log(`silent ${path.relative(ROOT, mp3)}`);
for (const l of lines) console.log(`${String(l.line).padStart(2)} ${l.speaker.padEnd(5)} ${l.start.toFixed(2)}–${l.end.toFixed(2)}  ${l.text}`);
