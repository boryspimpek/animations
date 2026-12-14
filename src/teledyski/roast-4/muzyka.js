// "Roast 4" (AI Anonymous) audio: public/assets/roast-4/roast-4.mp3 = the user's finished mix (piosenki/roast 4/
// nagranie.MP3: voices, laughs, applause; npm run mix -- --song roast-4), dane/timings.json from the recording's
// timings with the speakers (narzedzia/role.mjs). A dialogue of four voices and a chorus – host (Robo, the robot), the
// phones lumi, sunny and kai, and "all" (the group: "Hi, Lumi.", "What?"); Tim sits in the group and says nothing
// (in the recording he has no lines). Each line in dane/timings.json has `speaker`.
// Voice loudness: dane/wokal.json (scripts/obwiednia.py on the voice-only file), split by `owner` like in Roast 3:
// a line belongs to its speaker, the gap after it too. A separate dane/wokal-<speaker>.json wins. Without any – the
// mouth / screen pulse comes from the words.
// Screen words: what the phones show on their screens instead of saying it in a bubble – the chorus lines, Sunny's
// "You're absolutely right!", quoted words (“Shorter.”, “What a great idea!”) and Kai's whispered
// "I said no." – get `screen: true` (dymki.js leaves them out, telefony show them).
import timings from './dane/timings.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/roast-4/roast-4.mp3') });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, markers, createAudioSync } = song;

// stretched words for the voice generator ("greeeat") read as normal words on screen (as in Roast 3)
const plain = (s) => s.replace(/([a-z])\1{2,}/gi, '$1');
for (const l of LINES) {
  l.text = plain(l.text);
  for (const w of l.words) w.word = plain(w.word);
}

export const PHONES = ['tim', 'lumi', 'sunny', 'kai']; // seated left to right (seen from the house); Robo between Lumi and Sunny
export const SPEAKERS = ['host', ...PHONES, 'all'];
/** who says line i */
export const SPEAKER = timings.lines.map((l) => l.speaker ?? 'host');
LINES.forEach((l, i) => (l.speaker = SPEAKER[i]));

// ------------------------------------------------------------ screen words
const OPEN = /^["“„]/;
const CLOSE = /["”]$/;
const RIGHT = /^you.?re absolutely right!?$/i;
for (const l of LINES) {
  const whole = l.speaker === 'all' || (l.speaker === 'sunny' && RIGHT.test(l.text.replace(/\s+/g, ' ').trim()));
  let quote = false;
  l.words.forEach((w, k) => {
    if (OPEN.test(w.word)) quote = true;
    const said = l.words.slice(k).map((x) => x.word.toLowerCase().replace(/[^a-z ]/g, '')).join(' ');
    // Kai's whispered refusal: "I said no."
    const no = l.speaker === 'kai' && /^i said no$/.test(said);
    if (no) l.no = w.start;
    w.screen = whole || quote || l.no !== undefined;
    if (CLOSE.test(w.word)) quote = false;
  });
  l.screenOnly = l.words.every((w) => w.screen);
}
// whom the chorus answers: "Hi, Lumi." → lumi, "Hi, Robo." → host, "What?" → the one who spoke before
LINES.forEach((l, i) => {
  if (l.speaker !== 'all') return;
  const m = /hi,?\s+(\w+)/i.exec(l.text);
  const name = m ? m[1].toLowerCase() : null;
  l.to = name === 'robo' ? 'host' : SPEAKERS.includes(name) ? name : (LINES.slice(0, i).reverse().find((x) => x.speaker !== 'all')?.speaker ?? null);
});

const envelopes = import.meta.glob('./dane/wokal*.json', { eager: true, import: 'default' });
const ALL = envelopes['./dane/wokal.json'] ?? null;
const OWN = Object.fromEntries(SPEAKERS.map((s) => [s, envelopes[`./dane/wokal-${s}.json`] ?? null]));

// where each gap changes hands; the gap after the last line belongs to its speaker
const SPLIT = LINES.map((l, i) => {
  const n = LINES[i + 1];
  if (!n) return Infinity;
  if (n.soundBefore && l.soundAfter) return (l.end + n.start) / 2;
  if (n.soundBefore) return l.end + 0.05;
  return n.start - 0.08;
});
/** line index whose voice it is at t (its words or the gap it owns), -1 before the dialogue */
function ownerIndex(t) {
  if (t < LINES[0].start) return LINES[0].soundBefore && t > LINES[0].start - 1.5 ? 0 : -1;
  let k = 0;
  while (k < LINES.length - 1 && t >= SPLIT[k]) k++;
  return k;
}
/** whose voice it is at t (host | lumi | sunny | tim | kai | all | null) */
export function owner(t) {
  const k = ownerIndex(t);
  return k >= 0 ? SPEAKER[k] : null;
}
/** the heard sound in a gap at t from the script: { who, kind: 'laugh' | 'sound' } or null (in a line – null) */
export function gapSound(t) {
  const k = ownerIndex(t);
  if (k < 0) return null;
  const l = LINES[k];
  if (t >= l.start - 0.05 && t <= l.end + 0.05) return null;
  const kind = t < l.start ? l.soundBefore : l.soundAfter;
  return kind ? { who: SPEAKER[k], kind } : null;
}

/** loudness from the words of one speaker (soft in and out, a little wobble) */
function fromWords(who, t) {
  for (const l of LINES) {
    if (l.speaker !== who || t < l.start - 0.05 || t > l.end + 0.05) continue;
    for (const w of l.words) {
      if (t < w.start || t > w.end) continue;
      const a = Math.min(1, (t - w.start) / 0.06, (w.end - t) / 0.06);
      return Math.max(0, a) * (0.75 + 0.25 * Math.sin((t - w.start) * 30));
    }
  }
  return 0;
}

function sample(e, t) {
  const x = t * e.fps;
  const i = Math.floor(x);
  if (i < 0 || i >= e.data.length - 1) return 0;
  const f = x - i;
  return (e.data[i] * (1 - f) + e.data[i + 1] * f) / 255;
}

/** the chorus line at t (its words), or null */
function chorusAt(t) {
  for (const l of LINES) if (l.speaker === 'all' && t >= l.start - 0.05 && t <= l.end + 0.05) return l;
  return null;
}
/** loudness 0..1 of one speaker's voice at t (everyone but the addressee joins the chorus) */
export function voice(who, t) {
  if (OWN[who]) return sample(OWN[who], t);
  const ch = who !== 'all' ? chorusAt(t) : null;
  const inChorus = ch && ch.to !== who;
  if (ALL) {
    const o = owner(t);
    return o === who || (o === 'all' && inChorus) ? sample(ALL, t) : 0;
  }
  return inChorus ? Math.max(fromWords(who, t), fromWords('all', t)) : fromWords(who, t);
}

/** all voices together (the PA speaker cones) */
export const vocal = (t) => (ALL && !Object.values(OWN).some(Boolean) ? sample(ALL, t) : Math.max(...SPEAKERS.map((s) => (OWN[s] ? sample(OWN[s], t) : fromWords(s, t)))));
