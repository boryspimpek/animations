// Roast 4: copied from Roast 3 as it was – adapt when the recording arrives (speakers host, lumi, sunny, tim, kai,
// all; the FIX list below is Roast 3's), then write dane/timings.json and run narzedzia/ujecia.mjs again.
// Timings of the dialogue with who says each line → dane/timings.json (Roast 3).
// The editor gives one timing file for the whole dialogue (one recording, all voices); the speakers are in the
// script with roles (lines like "[Głos 1: HOST] [excited] Welcome to …"). Every timed line is found in the script
// in order and gets `speaker` (host | guest | woman). A sound tag right next to the line in the script ([laughing],
// [chuckling], [clears throat]) → `soundBefore` / `soundAfter` = 'laugh' | 'sound': the gap on that side is that
// speaker's voice (muzyka.js `owner`). The film is longer than the voice (applause at the end): --duration sets the film length.
// FIX – who really says a line when the script with roles is wrong (the recording wins).
//
//   node src/teledyski/roast-3/narzedzia/role.mjs "piosenki/roast 3/dialog_timings.json" "piosenki/roast 3/role" src/teledyski/roast-3/dane/timings.json
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const di = args.indexOf('--duration');
const duration = di >= 0 ? Number(args.splice(di, 2)[1]) : null;
const [timingsFile, roleFile, outFile] = args;
if (!outFile) {
  console.error('Usage: node role.mjs <text_timings.json> <role> <out timings.json> [--duration s]');
  process.exit(1);
}

// user 13.12: in the recording "And actually?" is Sarah's (the woman in the audience), not the host's
const FIX = { andactually: 'woman' };

const T = JSON.parse(readFileSync(timingsFile, 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9§¤]+/g, '');
// tags that are heard (not a way of speaking like [excited]): § a laugh, ¤ another sound
const LAUGH = /laugh|chuckl|giggl/i;
const SOUND = /throat|cough|sigh|gasp/i;
const KIND = { '§': 'laugh', '¤': 'sound' };

// the script: "[Głos n: NAME] text [tag] text …" – one turn per "[Głos" block
const turns = [];
for (const m of readFileSync(roleFile, 'utf8').matchAll(/\[G[^\]:]*:\s*([A-Z]+)\]([^[]*(?:\[(?!G)[^\]]*\][^[]*)*)/g)) {
  const text = m[2].replace(/\[([^\]]*)\]/g, (_, tag) => (LAUGH.test(tag) ? ' § ' : SOUND.test(tag) ? ' ¤ ' : ' '));
  turns.push({ speaker: m[1].toLowerCase(), text: norm(text) });
}
if (!turns.length) {
  console.error(`No "[Głos n: NAME]" turns in ${roleFile}.`);
  process.exit(1);
}

let ti = 0;
let pos = 0; // how far into turn ti the lines so far reached
const missing = [];
T.lines.forEach((l, i) => {
  const want = norm(l.text).replace(/[§¤]/g, '');
  // in the current turn from where the last line ended, else in the next turns
  for (let k = ti; k < turns.length; k++) {
    const at = turns[k].text.indexOf(want, k === ti ? pos : 0);
    if (at >= 0) {
      ti = k;
      pos = at + want.length;
      l.speaker = turns[k].speaker;
      const before = KIND[turns[k].text[at - 1]];
      const after = KIND[turns[k].text[pos]];
      if (before) l.soundBefore = before;
      else delete l.soundBefore;
      if (after) l.soundAfter = after;
      else delete l.soundAfter;
      return;
    }
  }
  missing.push(i);
  l.speaker = T.lines[i - 1]?.speaker ?? 'host';
});

const fixed = [];
T.lines.forEach((l, i) => {
  const who = FIX[norm(l.text).replace(/[§¤]/g, '')];
  if (who && who !== l.speaker) {
    fixed.push(`${i} ${l.speaker} → ${who}`);
    l.speaker = who;
  }
});

const out = { ...T, lines: T.lines };
if (duration) out.duration = duration;
delete out.placeholder;
writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n');
const mark = { laugh: '♪', sound: '·' };
const snd = (l) => (mark[l.soundBefore] ?? ' ') + (mark[l.soundAfter] ?? ' ');
T.lines.forEach((l, i) => console.log(String(i).padStart(2), l.speaker.padEnd(5), l.start.toFixed(2).padStart(6), snd(l), l.text));
if (fixed.length) console.log(`\nFixed (FIX): ${fixed.join(', ')}`);
if (missing.length) console.warn(`\nNot found in the script (speaker of the line before): ${missing.join(', ')}`);
console.log(`\n${T.lines.length} lines, duration ${out.duration} s → ${outFile}`);
